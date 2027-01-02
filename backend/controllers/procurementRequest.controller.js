import mongoose from "mongoose";
import ProcurementRequest from "../models/procurementRequest.model.js";
import InventoryItem from "../models/inventoryItem.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import InventoryTransaction from "../models/inventoryTransaction.model.js";
import  withTransaction  from "../utils/withTransaction.js";

// Create a procurement request
export const createProcurementRequest = asyncHandler(
    async (req, res) => {
        const {
            inventoryItemId,
            quantityRequested,
            reason
        } = req.body;

        const collegeId = req.college._id;
        const requestedBy = req.membership._id;

        // Validate inventory item ID
        if (!mongoose.isObjectIdOrHexString(inventoryItemId)) {
            throw new ApiError(400, "Invalid inventory item ID");
        }

        // Validate quantity
        if (
            !Number.isInteger(quantityRequested) ||
            quantityRequested < 1
        ) {
            throw new ApiError(
                400,
                "Requested quantity must be a positive integer"
            );
        }

        // Validate reason
        if (
            typeof reason !== "string" ||
            !reason.trim() ||
            reason.trim().length > 1000
        ) {
            throw new ApiError(
                400,
                "A valid procurement reason is required"
            );
        }

        // Confirm the inventory item belongs to this college
        const inventoryItem = await InventoryItem.findOne({
            _id: inventoryItemId,
            collegeId,
            isActive: true
        });

        if (!inventoryItem) {
            throw new ApiError(
                404,
                "Active inventory item not found"
            );
        }

        // Create the request
        const procurementRequest = await ProcurementRequest.create({
            collegeId,
            inventoryItemId,
            requestedBy,
            quantityRequested,
            reason: reason.trim()
        });

        return res.status(201).json(
            new ApiResponse(
                201,
                procurementRequest,
                "Procurement request created successfully"
            )
        );
    }
);

// Get procurement requests
export const getProcurementRequests = asyncHandler(
    async (req, res) => {
        const filter = {
            collegeId: req.college._id
        };

        const { status } = req.query;

        if (status) {
            const allowedStatuses = [
                "pending",
                "approved",
                "rejected",
                "ordered",
                "partially_received",
                "received",
                "cancelled"
            ];

            if (!allowedStatuses.includes(status)) {
                throw new ApiError(
                    400,
                    "Invalid procurement request status"
                );
            }

            filter.status = status;
        }

        // Lab assistants see their own requests.
        // Administrators can see all requests for their college.
        if (req.membership.role === "lab_assistant") {
            filter.requestedBy = req.membership._id;
        }

        const requests = await ProcurementRequest.find(filter)
            .populate("inventoryItemId", "name sku category unit quantity")
            .populate("requestedBy", "user role")
            .populate("reviewedBy", "user role")
            .sort({ createdAt: -1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                requests,
                "Procurement requests fetched successfully"
            )
        );
    }
);

export const reviewProcurementRequest = asyncHandler(
    async (req, res) => {
        const { requestId } = req.params;
        const { decision, quantityApproved, reviewNotes } = req.body;

        if (!mongoose.isObjectIdOrHexString(requestId)) {
            throw new ApiError(400, "Invalid procurement request ID");
        }

        if (!["approved", "rejected"].includes(decision)) {
            throw new ApiError(
                400,
                "Decision must be approved or rejected"
            );
        }

        if (
            decision === "approved" &&
            (!Number.isInteger(quantityApproved) || quantityApproved < 1)
        ) {
            throw new ApiError(
                400,
                "Approved quantity must be a positive integer"
            );
        }

        if (
            reviewNotes !== undefined &&
            (typeof reviewNotes !== "string" || reviewNotes.length > 1000)
        ) {
            throw new ApiError(400, "Invalid review notes");
        }

        const request = await ProcurementRequest.findOne({
            _id: requestId,
            collegeId: req.college._id
        });

        if (!request) {
            throw new ApiError(404, "Procurement request not found");
        }

        if (request.status !== "pending") {
            throw new ApiError(
                409,
                "Only pending requests can be reviewed"
            );
        }

        if (
            decision === "approved" &&
            quantityApproved > request.quantityRequested
        ) {
            throw new ApiError(
                400,
                "Approved quantity cannot exceed requested quantity"
            );
        }

        request.status = decision;
        request.quantityApproved =
            decision === "approved" ? quantityApproved : 0;
        request.reviewedBy = req.membership._id;
        request.reviewedAt = new Date();
        request.reviewNotes = reviewNotes?.trim() || "";

        await request.save();

        return res.status(200).json(
            new ApiResponse(
                200,
                request,
                `Procurement request ${decision} successfully`
            )
        );
    }
);

export const receiveProcurementStock = asyncHandler(
    async (req, res) => {
        const { requestId } = req.params;
        const { quantityReceived } = req.body;

        if (!mongoose.isObjectIdOrHexString(requestId)) {
            throw new ApiError(400, "Invalid procurement request ID");
        }

        if (
            !Number.isInteger(quantityReceived) ||
            quantityReceived < 1
        ) {
            throw new ApiError(
                400,
                "Received quantity must be a positive integer"
            );
        }

        const result = await withTransaction(async (session) => {
            const request = await ProcurementRequest.findOne({
                _id: requestId,
                collegeId: req.college._id
            }).session(session);

            if (!request) {
                throw new ApiError(404, "Procurement request not found");
            }

            if (!["approved", "ordered", "partially_received"].includes(request.status)) {
                throw new ApiError(
                    409,
                    "This request is not ready to receive stock"
                );
            }

            const remaining =
                request.quantityApproved - request.quantityReceived;

            if (quantityReceived > remaining) {
                throw new ApiError(
                    400,
                    "Received quantity exceeds the remaining approved quantity"
                );
            }

            const item = await InventoryItem.findOneAndUpdate(
                {
                    _id: request.inventoryItemId,
                    collegeId: req.college._id,
                    isActive: true
                },
                {
                    $inc: { quantity: quantityReceived }
                },
                {
                    new: false,
                    session
                }
            );

            if (!item) {
                throw new ApiError(404, "Active inventory item not found");
            }

            const previousQuantity = item.quantity;
            const newQuantity = previousQuantity + quantityReceived;

            await InventoryTransaction.create(
                [{
                    collegeId: req.college._id,
                    inventoryItemId: item._id,
                    type: "stock_in",
                    quantity: quantityReceived,
                    previousQuantity,
                    newQuantity,
                    reason: `Procurement request ${request._id}`,
                    referenceType: "procurement",
                    referenceId: request._id,
                    performedBy: req.membership._id
                }],
                { session }
            );

            request.quantityReceived += quantityReceived;

            request.status =
                request.quantityReceived === request.quantityApproved
                    ? "received"
                    : "partially_received";

            await request.save({ session });

            return request;
        });

        return res.status(200).json(
            new ApiResponse(
                200,
                result,
                "Procurement stock received successfully"
            )
        );
    }
);