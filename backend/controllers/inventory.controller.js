import mongoose from "mongoose";
import InventoryItem from "../models/inventoryItem.model.js";
import Membership from "../models/membership.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
    inventoryCategories,
    inventoryUnits
} from "../utils/inventoryValidation.js";

const validateInventoryInput = ({
    name,
    sku,
    category,
    unit,
    quantity,
    minimumStockLevel,
    storageLocation
}) => {
    if (!name || !sku || !category || !unit || !storageLocation) {
        throw new ApiError(400, "Required inventory fields are missing");
    }

    if (!inventoryCategories.includes(category)) {
        throw new ApiError(400, "Invalid inventory category");
    }

    if (!inventoryUnits.includes(unit)) {
        throw new ApiError(400, "Invalid inventory unit");
    }

    if (
        quantity !== undefined &&
        (typeof quantity !== "number" || quantity < 0)
    ) {
        throw new ApiError(400, "Invalid quantity");
    }

    if (
        minimumStockLevel !== undefined &&
        (typeof minimumStockLevel !== "number" || minimumStockLevel < 0)
    ) {
        throw new ApiError(400, "Invalid minimum stock level");
    }
};

export const createInventoryItem = asyncHandler(async (req, res) => {
    const {
        name,
        sku,
        category,
        description,
        unit,
        quantity,
        minimumStockLevel,
        storageLocation,
        manufacturer
    } = req.body;

    validateInventoryInput({
        name,
        sku,
        category,
        unit,
        quantity,
        minimumStockLevel,
        storageLocation
    });

    const collegeId = req.college._id;

    const existingItem = await InventoryItem.findOne({
        collegeId,
        sku: sku.trim().toUpperCase()
    });

    if (existingItem) {
        throw new ApiError(409, "Inventory item with this SKU already exists");
    }

    const item = await InventoryItem.create({
        collegeId,
        name,
        sku,
        category,
        description,
        unit,
        quantity: quantity ?? 0,
        minimumStockLevel: minimumStockLevel ?? 0,
        storageLocation,
        manufacturer,
        createdBy: req.membership._id
    });

    return res
        .status(201)
        .json(new ApiResponse(201, item, "Inventory item created successfully"));
});

export const getInventoryItems = asyncHandler(async (req, res) => {
    const {
        category,
        isActive,
        lowStock,
        search
    } = req.query;

    const filter = {
        collegeId: req.college._id
    };

    if (category) {
        if (!inventoryCategories.includes(category)) {
            throw new ApiError(400, "Invalid inventory category");
        }

        filter.category = category;
    }

    if (isActive !== undefined) {
        filter.isActive = isActive === "true";
    }

    if (lowStock === "true") {
        filter.$expr = {
            $lte: ["$quantity", "$minimumStockLevel"]
        };
    }

    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: "i" } },
            { sku: { $regex: search, $options: "i" } },
            { manufacturer: { $regex: search, $options: "i" } }
        ];
    }

    const items = await InventoryItem.find(filter)
        .populate("createdBy", "role")
        .sort({ name: 1 });

    return res
        .status(200)
        .json(new ApiResponse(200, items, "Inventory items fetched successfully"));
});

export const getInventoryItem = asyncHandler(async (req, res) => {
    const { itemId } = req.params;

    if (!mongoose.isObjectIdOrHexString(itemId)) {
        throw new ApiError(400, "Invalid inventory item ID");
    }

    const item = await InventoryItem.findOne({
        _id: itemId,
        collegeId: req.college._id
    }).populate("createdBy", "role");

    if (!item) {
        throw new ApiError(404, "Inventory item not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, item, "Inventory item fetched successfully"));
});

export const updateInventoryItem = asyncHandler(async (req, res) => {
    const { itemId } = req.params;

    if (!mongoose.isObjectIdOrHexString(itemId)) {
        throw new ApiError(400, "Invalid inventory item ID");
    }

    const {
        name,
        category,
        description,
        unit,
        minimumStockLevel,
        storageLocation,
        manufacturer
    } = req.body;

    if (category && !inventoryCategories.includes(category)) {
        throw new ApiError(400, "Invalid inventory category");
    }

    if (unit && !inventoryUnits.includes(unit)) {
        throw new ApiError(400, "Invalid inventory unit");
    }

    if (
        minimumStockLevel !== undefined &&
        (typeof minimumStockLevel !== "number" || minimumStockLevel < 0)
    ) {
        throw new ApiError(400, "Invalid minimum stock level");
    }

    const item = await InventoryItem.findOneAndUpdate(
        {
            _id: itemId,
            collegeId: req.college._id
        },
        {
            $set: {
                ...(name !== undefined && { name }),
                ...(category !== undefined && { category }),
                ...(description !== undefined && { description }),
                ...(unit !== undefined && { unit }),
                ...(minimumStockLevel !== undefined && { minimumStockLevel }),
                ...(storageLocation !== undefined && { storageLocation }),
                ...(manufacturer !== undefined && { manufacturer })
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!item) {
        throw new ApiError(404, "Inventory item not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, item, "Inventory item updated successfully"));
});

export const deactivateInventoryItem = asyncHandler(async (req, res) => {
    const { itemId } = req.params;

    if (!mongoose.isObjectIdOrHexString(itemId)) {
        throw new ApiError(400, "Invalid inventory item ID");
    }

    const item = await InventoryItem.findOneAndUpdate(
        {
            _id: itemId,
            collegeId: req.college._id,
            isActive: true
        },
        {
            $set: {
                isActive: false
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!item) {
        throw new ApiError(
            404,
            "Active inventory item not found"
        );
    }

    return res
        .status(200)
        .json(new ApiResponse(200, item, "Inventory item deactivated successfully"));
});

export const reactivateInventoryItem = asyncHandler(async (req, res) => {
    const { itemId } = req.params;

    if (!mongoose.isObjectIdOrHexString(itemId)) {
        throw new ApiError(400, "Invalid inventory item ID");
    }

    const item = await InventoryItem.findOneAndUpdate(
        {
            _id: itemId,
            collegeId: req.college._id,
            isActive: false
        },
        {
            $set: {
                isActive: true
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!item) {
        throw new ApiError(
            404,
            "Inactive inventory item not found"
        );
    }

    return res
        .status(200)
        .json(new ApiResponse(200, item, "Inventory item reactivated successfully"));
});

export const getLowStockItems = asyncHandler(async (req, res) => {
    const items = await InventoryItem.find({
        collegeId: req.college._id,
        isActive: true,
        $expr: {
            $lte: ["$quantity", "$minimumStockLevel"]
        }
    }).sort({
        quantity: 1,
        name: 1
    });

    return res
        .status(200)
        .json(new ApiResponse(200, items, "Low stock items fetched successfully"));
});