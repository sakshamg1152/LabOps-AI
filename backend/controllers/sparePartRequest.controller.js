
import mongoose from "mongoose";
import SparePartRequest from "../models/sparePartRequest.model.js";
import MaintenanceTask from "../models/maintenanceTask.model.js";
import InventoryItem from "../models/inventoryItem.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import InventoryTransaction from "../models/inventoryTransaction.model.js";
import withTransaction from "../utils/withTransaction.js";

export const createSparePartRequest = asyncHandler(async (req, res) => {
    const {
        maintenanceTaskId,
        inventoryItemId,
        quantityRequested,
        reason
    } = req.body;

    if (
        !mongoose.isObjectIdOrHexString(maintenanceTaskId) ||
        !mongoose.isObjectIdOrHexString(inventoryItemId)
    ) {
        throw new ApiError(400, "Invalid maintenance task or inventory item ID");
    }

    if (
        !Number.isInteger(quantityRequested) ||
        quantityRequested < 1
    ) {
        throw new ApiError(400, "Requested quantity must be a positive integer");
    }

    if (
        typeof reason !== "string" ||
        reason.trim().length < 5 ||
        reason.trim().length > 500
    ) {
        throw new ApiError(400, "Reason must contain 5 to 500 characters");
    }

    const collegeId = req.college._id;

    const task = await MaintenanceTask.findOne({
        _id: maintenanceTaskId,
        collegeId,
        assignedTechnician: req.membership._id,
        status: { $in: ["in_progress", "blocked"] }
    });

    if (!task) {
        throw new ApiError(
            404,
            "Active maintenance task assigned to you was not found"
        );
    }

    const item = await InventoryItem.findOne({
        _id: inventoryItemId,
        collegeId,
        isActive: true
    });

    if (!item) {
        throw new ApiError(404, "Active inventory item not found");
    }

    const request = await SparePartRequest.create({
        collegeId,
        maintenanceTaskId: task._id,
        inventoryItemId: item._id,
        requestedBy: req.membership._id,
        quantityRequested,
        reason: reason.trim()
    });

    return res.status(201).json(
        new ApiResponse(
            201,
            request,
            "Spare-part request created successfully"
        )
    );
});

export const getSparePartRequests = asyncHandler(async (req, res) => {
    const { maintenanceTaskId, status } = req.query;

    const filter = {
        collegeId: req.college._id
    };

    if (maintenanceTaskId) {
        if (!mongoose.isObjectIdOrHexString(maintenanceTaskId)) {
            throw new ApiError(400, "Invalid maintenance task ID");
        }

        filter.maintenanceTaskId = maintenanceTaskId;
    }

    const validStatuses = [
        "pending",
        "approved",
        "rejected",
        "partially_issued",
        "issued",
        "cancelled"
    ];

    if (status) {
        if (!validStatuses.includes(status)) {
            throw new ApiError(400, "Invalid request status");
        }

        filter.status = status;
    }

    // Technicians may only see requests for tasks assigned to them.
    if (req.membership.role === "technician") {
        const taskFilter = {
            collegeId: req.college._id,
            assignedTechnician: req.membership._id
        };

        if (maintenanceTaskId) {
            taskFilter._id = maintenanceTaskId;
        }

        const taskIds = await MaintenanceTask.find(taskFilter)
            .distinct("_id");

        filter.maintenanceTaskId = { $in: taskIds };
    }

    const requests = await SparePartRequest.find(filter)
        .populate("maintenanceTaskId", "title status equipmentId laboratoryId")
        .populate("inventoryItemId", "name sku unit quantity")
        .populate("requestedBy", "role")
        .populate("reviewedBy", "role")
        .populate("issuedBy", "role")
        .sort({ createdAt: -1 });

    return res.status(200).json(
        new ApiResponse(
            200,
            requests,
            "Spare-part requests fetched successfully"
        )
    );
});

export const getSparePartRequest = asyncHandler(async (req, res) => {
    const { requestId } = req.params;

    if (!mongoose.isObjectIdOrHexString(requestId)) {
        throw new ApiError(400, "Invalid spare-part request ID");
    }

    const request = await SparePartRequest.findOne({
        _id: requestId,
        collegeId: req.college._id
    })
        .populate("maintenanceTaskId", "title status equipmentId laboratoryId")
        .populate("inventoryItemId", "name sku unit quantity")
        .populate("requestedBy", "role")
        .populate("reviewedBy", "role")
        .populate("issuedBy", "role");

    if (!request) {
        throw new ApiError(404, "Spare-part request not found");
    }

    if (req.membership.role === "technician") {
        const task = await MaintenanceTask.findOne({
            _id: request.maintenanceTaskId._id,
            collegeId: req.college._id,
            assignedTechnician: req.membership._id
        });

        if (!task) {
            throw new ApiError(404, "Spare-part request not found");
        }
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            request,
            "Spare-part request fetched successfully"
        )
    );
});


export const reviewSparePartRequest = asyncHandler(async (req, res) => {
    const { requestId } = req.params;
    const { decision, quantityApproved, reviewNotes } = req.body;

    if (!mongoose.isObjectIdOrHexString(requestId)) {
        throw new ApiError(400, "Invalid spare-part request ID");
    }

    if (!["approved", "rejected"].includes(decision)) {
        throw new ApiError(400, "Decision must be approved or rejected");
    }

    if (
        reviewNotes !== undefined &&
        (typeof reviewNotes !== "string" || reviewNotes.length > 500)
    ) {
        throw new ApiError(400, "Review notes cannot exceed 500 characters");
    }

    if (
        decision === "approved" &&
        (!Number.isInteger(quantityApproved) || quantityApproved < 1)
    ) {
        throw new ApiError(400, "Approved quantity must be a positive integer");
    }

    const request = await SparePartRequest.findOne({
        _id: requestId,
        collegeId: req.college._id
    });

    if (!request) {
        throw new ApiError(404, "Spare-part request not found");
    }

    if (request.status !== "pending") {
        throw new ApiError(409, "Only pending requests can be reviewed");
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

    const updatedRequest = await SparePartRequest.findOneAndUpdate(
        {
            _id: requestId,
            collegeId: req.college._id,
            status: "pending"
        },
        {
            $set: {
                status: decision,
                quantityApproved: decision === "approved" ? quantityApproved : 0,
                reviewedBy: req.membership._id,
                reviewedAt: new Date(),
                reviewNotes: reviewNotes?.trim() || ""
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedRequest) {
        throw new ApiError(409, "Request was already reviewed");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedRequest,
            `Spare-part request ${decision} successfully`
        )
    );
});


export const issueSpareParts = asyncHandler(async (req, res) => {
    const { requestId } = req.params;
    const { quantityToIssue } = req.body;

    if (!mongoose.isObjectIdOrHexString(requestId)) {
        throw new ApiError(400, "Invalid spare-part request ID");
    }

    if (
        !Number.isInteger(quantityToIssue) ||
        quantityToIssue < 1
    ) {
        throw new ApiError(400, "Issue quantity must be a positive integer");
    }

    const result = await withTransaction(async (session) => {
        const request = await SparePartRequest.findOne({
            _id: requestId,
            collegeId: req.college._id
        }).session(session);

        if (!request) {
            throw new ApiError(404, "Spare-part request not found");
        }

        if (!["approved", "partially_issued"].includes(request.status)) {
            throw new ApiError(
                409,
                "Only approved requests can have parts issued"
            );
        }

        const remainingApproved =
            request.quantityApproved - request.quantityIssued;

        if (quantityToIssue > remainingApproved) {
            throw new ApiError(
                400,
                "Issue quantity exceeds the approved remaining quantity"
            );
        }

        // Atomically deduct stock only if sufficient quantity remains.
        const item = await InventoryItem.findOneAndUpdate(
            {
                _id: request.inventoryItemId,
                collegeId: req.college._id,
                isActive: true,
                quantity: { $gte: quantityToIssue }
            },
            {
                $inc: { quantity: -quantityToIssue }
            },
            {
                new: false,
                session,
                runValidators: true
            }
        );

        if (!item) {
            throw new ApiError(
                409,
                "Inventory item is inactive or has insufficient stock"
            );
        }

        const previousQuantity = item.quantity;
        const newQuantity = previousQuantity - quantityToIssue;

        const newTotalIssued =
            request.quantityIssued + quantityToIssue;

        request.quantityIssued = newTotalIssued;
        request.issuedBy = req.membership._id;
        request.issuedAt = new Date();

        request.status =
            newTotalIssued === request.quantityApproved
                ? "issued"
                : "partially_issued";

        await request.save({ session });

        const transactions = await InventoryTransaction.create(
            [
                {
                    collegeId: req.college._id,
                    inventoryItemId: item._id,
                    type: "stock_out",
                    quantity: quantityToIssue,
                    previousQuantity,
                    newQuantity,
                    reason: `Spare parts issued for maintenance task ${request.maintenanceTaskId}`,
                    referenceType: "maintenance",
                    referenceId: request.maintenanceTaskId,
                    performedBy: req.membership._id
                }
            ],
            { session }
        );

        return {
            request,
            transaction: transactions[0],
            stock: {
                previousQuantity,
                newQuantity
            }
        };
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            result,
            "Spare parts issued and inventory updated successfully"
        )
    );
});