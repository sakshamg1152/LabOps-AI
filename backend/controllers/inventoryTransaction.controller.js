import mongoose from "mongoose";
import InventoryItem from "../models/inventoryItem.model.js";
import InventoryTransaction from "../models/inventoryTransaction.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import withTransaction from "../utils/withTransaction.js";

const transactionTypes = [
    "stock_in",
    "stock_out",
    "adjustment"
];

export const createInventoryTransaction = asyncHandler(async (req, res) => {
    const {
        inventoryItemId,
        type,
        quantity,
        reason,
        referenceType,
        referenceId
    } = req.body;

    if (!mongoose.isObjectIdOrHexString(inventoryItemId)) {
        throw new ApiError(400, "Invalid inventory item ID");
    }

    if (!transactionTypes.includes(type)) {
        throw new ApiError(400, "Invalid transaction type");
    }

    if (
        typeof quantity !== "number" ||
        quantity <= 0
    ) {
        throw new ApiError(400, "Quantity must be greater than zero");
    }

    if (!reason || reason.trim().length === 0) {
        throw new ApiError(400, "Transaction reason is required");
    }

    if (
        referenceId &&
        !mongoose.isObjectIdOrHexString(referenceId)
    ) {
        throw new ApiError(400, "Invalid reference ID");
    }

    const result = await withTransaction(async (session) => {
        const item = await InventoryItem.findOne({
            _id: inventoryItemId,
            collegeId: req.college._id
        }).session(session);

        if (!item) {
            throw new ApiError(404, "Inventory item not found");
        }

        if (!item.isActive) {
            throw new ApiError(
                400,
                "Cannot create transaction for inactive inventory item"
            );
        }

        const previousQuantity = item.quantity;

        let newQuantity;

        if (type === "stock_in") {
            newQuantity = previousQuantity + quantity;
        } else if (type === "stock_out") {
            newQuantity = previousQuantity - quantity;

            if (newQuantity < 0) {
                throw new ApiError(
                    400,
                    "Insufficient inventory stock"
                );
            }
        } else {
            newQuantity = quantity;
        }

        item.quantity = newQuantity;

        await item.save({ session });

        const transaction = await InventoryTransaction.create(
            [
                {
                    collegeId: req.college._id,
                    inventoryItemId: item._id,
                    type,
                    quantity,
                    previousQuantity,
                    newQuantity,
                    reason: reason.trim(),
                    referenceType: referenceType || "manual",
                    referenceId: referenceId || null,
                    performedBy: req.membership._id
                }
            ],
            { session }
        );

        return {
            item,
            transaction: transaction[0]
        };
    });

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                result,
                "Inventory transaction recorded successfully"
            )
        );
});

export const getInventoryTransactions = asyncHandler(async (req, res) => {
    const { itemId } = req.params;

    if (!mongoose.isObjectIdOrHexString(itemId)) {
        throw new ApiError(400, "Invalid inventory item ID");
    }

    const item = await InventoryItem.findOne({
        _id: itemId,
        collegeId: req.college._id
    });

    if (!item) {
        throw new ApiError(404, "Inventory item not found");
    }

    const transactions = await InventoryTransaction.find({
        inventoryItemId: itemId,
        collegeId: req.college._id
    })
        .populate("performedBy", "role")
        .sort({ createdAt: -1 });

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                transactions,
                "Inventory transactions fetched successfully"
            )
        );
});