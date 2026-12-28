import mongoose from "mongoose";

import Equipment from "../models/equipment.model.js";
import Laboratory from "../models/laboratory.model.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
    generateEquipmentQRData
} from "../services/qr.service.js";

import {
    validateRequiredFields,
    validateString
} from "../utils/authValidation.js";

import {
    ensureNoActiveMaintenance
} from "../utils/maintenanceGuards.js";

import withTransaction from "../utils/withTransaction.js";

import {
    equipmentCategories,
    equipmentConditions,
    equipmentStatuses,
    validateAssetCode,
    validateSpecifications,
    validateEquipmentDate,
    validatePurchaseCost,
    allowedStatusTransitions
} from "../utils/equipmentValidation.js";

export const createEquipment = asyncHandler(async (req, res) => {

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        throw new ApiError(400, "Invalid request body");
    }

    validateRequiredFields(req.body, [
        "name",
        "assetCode",
        "category"
    ]);

    const name = validateString(
        req.body.name, "Name", 2, 100
    );

    const assetCode = validateAssetCode(req.body.assetCode);

    const { category } = req.body;

    const condition = req.body.condition ?? "good";

    if (!equipmentCategories.includes(category)) {
        throw new ApiError(400, "Invalid equipment category");
    }

    if (!equipmentConditions.includes(condition)) {
        throw new ApiError(400, "Invalid equipment condition");
    }

    const manufacturer = validateString(
        req.body.manufacturer ?? "", "Manufacturer", 0, 100
    );

    const modelNumber = validateString(
        req.body.modelNumber ?? "", "Model number", 0, 100
    );

    const serialNumber = validateString(
        req.body.serialNumber ?? "", "Serial number", 0, 100
    );

    const description = validateString(
        req.body.description ?? "", "Description", 0, 1000
    );

    const specifications = validateSpecifications(
        req.body.specifications ?? {}
    );

    const purchaseDate = validateEquipmentDate(
        req.body.purchaseDate ?? null,
        "purchase date"
    );

    const warrantyExpiryDate = validateEquipmentDate(
        req.body.warrantyExpiryDate ?? null,
        "warranty expiry date"
    );

    const purchaseCost = validatePurchaseCost(
        req.body.purchaseCost ?? null
    );

    if (
        purchaseDate &&
        warrantyExpiryDate &&
        warrantyExpiryDate < purchaseDate
    ) {
        throw new ApiError(
            400,
            "Warranty expiry date cannot precede purchase date"
        );
    }

    const laboratoryId = req.body.laboratoryId ?? null;

    if (laboratoryId !== null) {

        if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
            throw new ApiError(400, "Invalid laboratory ID");
        }

        const laboratory = await Laboratory.findOne({
            _id: laboratoryId,
            collegeId: req.college._id
        });

        if (!laboratory) {
            throw new ApiError(404, "Laboratory not found");
        }

        if (!laboratory.isActive) {
            throw new ApiError(409, "Laboratory is inactive");
        }
    }

    const existingEquipment = await Equipment.exists({
        collegeId: req.college._id,
        assetCode
    });

    if (existingEquipment) {
        throw new ApiError(409, "Asset code already exists");
    }

    const equipment = await Equipment.create({
        collegeId: req.college._id,
        laboratoryId,
        name,
        assetCode,
        category,
        manufacturer,
        modelNumber,
        serialNumber,
        specifications,
        purchaseDate,
        warrantyExpiryDate,
        purchaseCost,
        condition,
        description,
        createdBy: req.user._id
    });

    return res.status(201).json(
        new ApiResponse(
            201,
            equipment,
            "Equipment created successfully"
        )
    );
});

export const getEquipment = asyncHandler(async (req, res) => {

    const {
        laboratoryId,
        category,
        status,
        condition,
        allocation
    } = req.query;

    const filter = {
        collegeId: req.college._id
    };

    if (category !== undefined) {

        if (!equipmentCategories.includes(category)) {
            throw new ApiError(400, "Invalid equipment category");
        }

        filter.category = category;
    }

    if (status !== undefined) {

        if (!equipmentStatuses.includes(status)) {
            throw new ApiError(400, "Invalid equipment status");
        }

        filter.status = status;
    }

    if (condition !== undefined) {

        if (!equipmentConditions.includes(condition)) {
            throw new ApiError(400, "Invalid equipment condition");
        }

        filter.condition = condition;
    }

    if (allocation !== undefined) {

        if (!["allocated", "unallocated"].includes(allocation)) {
            throw new ApiError(400, "Invalid allocation filter");
        }

        if (allocation === "allocated") {
            filter.laboratoryId = { $ne: null };
        } else {
            filter.laboratoryId = null;
        }
    }

    if (laboratoryId !== undefined) {

        if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
            throw new ApiError(400, "Invalid laboratory ID");
        }

        if (allocation === "unallocated") {
            throw new ApiError(400, "Conflicting allocation filters");
        }

        filter.laboratoryId = laboratoryId;
    }

    const equipment = await Equipment.find(filter)
        .populate({
            path: "laboratoryId",
            match: { collegeId: req.college._id },
            select: "name code department location isActive"
        })
        .populate("createdBy", "fullName email")
        .populate("retiredBy", "fullName email")
        .sort({ createdAt: -1 });

    return res.status(200).json(
        new ApiResponse(
            200,
            equipment,
            "Equipment fetched successfully"
        )
    );
});

export const updateEquipment = asyncHandler(async (req, res) => {

    const { equipmentId } = req.params;

    if (!mongoose.isObjectIdOrHexString(equipmentId)) {
        throw new ApiError(400, "Invalid equipment ID");
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        throw new ApiError(400, "Invalid request body");
    }

    const equipment = await Equipment.findOne({
        _id: equipmentId,
        collegeId: req.college._id
    });

    if (!equipment) {
        throw new ApiError(404, "Equipment not found");
    }

    const updates = {};

    if (req.body.name !== undefined) {
        updates.name = validateString(
            req.body.name, "Name", 2, 100
        );
    }

    if (req.body.assetCode !== undefined) {

        const assetCode = validateAssetCode(req.body.assetCode);

        const existingEquipment = await Equipment.exists({
            collegeId: req.college._id,
            assetCode,
            _id: { $ne: equipmentId }
        });

        if (existingEquipment) {
            throw new ApiError(409, "Asset code already exists");
        }

        updates.assetCode = assetCode;
    }

    if (req.body.category !== undefined) {

        if (!equipmentCategories.includes(req.body.category)) {
            throw new ApiError(400, "Invalid equipment category");
        }

        updates.category = req.body.category;
    }

    if (req.body.condition !== undefined) {

        if (!equipmentConditions.includes(req.body.condition)) {
            throw new ApiError(400, "Invalid equipment condition");
        }

        updates.condition = req.body.condition;
    }

    const stringFields = [
        "manufacturer",
        "modelNumber",
        "serialNumber",
        "description"
    ];

    for (const field of stringFields) {

        if (req.body[field] !== undefined) {

            updates[field] = validateString(
                req.body[field],
                field,
                0,
                field === "description" ? 1000 : 100
            );
        }
    }

    if (req.body.specifications !== undefined) {
        updates.specifications = validateSpecifications(
            req.body.specifications
        );
    }

    if (req.body.purchaseDate !== undefined) {
        updates.purchaseDate = validateEquipmentDate(
            req.body.purchaseDate,
            "purchase date"
        );
    }

    if (req.body.warrantyExpiryDate !== undefined) {
        updates.warrantyExpiryDate = validateEquipmentDate(
            req.body.warrantyExpiryDate,
            "warranty expiry date"
        );
    }

    if (req.body.purchaseCost !== undefined) {
        updates.purchaseCost = validatePurchaseCost(
            req.body.purchaseCost
        );
    }

    const purchaseDate = updates.purchaseDate !== undefined
        ? updates.purchaseDate
        : equipment.purchaseDate;

    const warrantyExpiryDate = updates.warrantyExpiryDate !== undefined
        ? updates.warrantyExpiryDate
        : equipment.warrantyExpiryDate;

    if (
        purchaseDate &&
        warrantyExpiryDate &&
        warrantyExpiryDate < purchaseDate
    ) {
        throw new ApiError(
            400,
            "Warranty expiry date cannot precede purchase date"
        );
    }

    if (Object.keys(updates).length === 0) {
        throw new ApiError(400, "No valid fields provided for update");
    }

    const updatedEquipment = await Equipment.findOneAndUpdate(
        {
            _id: equipmentId,
            collegeId: req.college._id,
            updatedAt: equipment.updatedAt
        },
        {
            $set: updates
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedEquipment) {
        throw new ApiError(409, "Equipment details have changed. Please refresh");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedEquipment,
            "Equipment updated successfully"
        )
    );
});

export const allocateEquipment = asyncHandler(async (req, res) => {

    const { equipmentId } = req.params;
    const laboratoryId = req.body?.laboratoryId;

    if (!mongoose.isObjectIdOrHexString(equipmentId)) {
        throw new ApiError(400, "Invalid equipment ID");
    }

    if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
        throw new ApiError(400, "Invalid laboratory ID");
    }

    const updatedEquipment = await withTransaction(async (session) => {

        const equipment = await Equipment.findOne({
            _id: equipmentId,
            collegeId: req.college._id
        }).session(session);

        if (!equipment) {
            throw new ApiError(404, "Equipment not found");
        }

        await ensureNoActiveMaintenance(
            req.college._id,
            equipment._id,
            session
        );

        if (equipment.status !== "operational") {
            throw new ApiError(
                409,
                "Only operational equipment can be allocated"
            );
        }

        const laboratory = await Laboratory.findOne({
            _id: laboratoryId,
            collegeId: req.college._id
        }).session(session);

        if (!laboratory) {
            throw new ApiError(404, "Laboratory not found");
        }

        if (!laboratory.isActive) {
            throw new ApiError(409, "Laboratory is inactive");
        }

        if (equipment.laboratoryId?.equals(laboratoryId)) {
            throw new ApiError(
                409,
                "Equipment is already allocated to this laboratory"
            );
        }

        const updatedEquipment = await Equipment.findOneAndUpdate(
            {
                _id: equipmentId,
                collegeId: req.college._id,
                status: "operational",
                laboratoryId: equipment.laboratoryId
            },
            {
                $set: {
                    laboratoryId
                }
            },
            {
                new: true,
                runValidators: true,
                session
            }
        );

        if (!updatedEquipment) {
            throw new ApiError(
                409,
                "Equipment status or allocation has changed"
            );
        }

        return updatedEquipment;
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedEquipment,
            "Equipment allocated successfully"
        )
    );
});

export const unallocateEquipment = asyncHandler(async (req, res) => {

    const { equipmentId } = req.params;

    if (!mongoose.isObjectIdOrHexString(equipmentId)) {
        throw new ApiError(400, "Invalid equipment ID");
    }

    const updatedEquipment = await withTransaction(async (session) => {

        const equipment = await Equipment.findOne({
            _id: equipmentId,
            collegeId: req.college._id
        }).session(session);

        if (!equipment) {
            throw new ApiError(404, "Equipment not found");
        }

        await ensureNoActiveMaintenance(
            req.college._id,
            equipment._id,
            session
        );

        if (!equipment.laboratoryId) {
            throw new ApiError(409, "Equipment is already unallocated");
        }

        if (equipment.status === "under_maintenance") {
            throw new ApiError(
                409,
                "Equipment cannot be unallocated during maintenance"
            );
        }

        const updatedEquipment = await Equipment.findOneAndUpdate(
            {
                _id: equipmentId,
                collegeId: req.college._id,
                laboratoryId: equipment.laboratoryId,
                status: { $ne: "under_maintenance" }
            },
            {
                $set: {
                    laboratoryId: null
                }
            },
            {
                new: true,
                runValidators: true,
                session
            }
        );

        if (!updatedEquipment) {
            throw new ApiError(
                409,
                "Equipment status or allocation has changed"
            );
        }

        return updatedEquipment;
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedEquipment,
            "Equipment unallocated successfully"
        )
    );
});

export const updateEquipmentStatus = asyncHandler(async (req, res) => {

    const { equipmentId } = req.params;
    const status = req.body?.status;

    if (!mongoose.isObjectIdOrHexString(equipmentId)) {
        throw new ApiError(400, "Invalid equipment ID");
    }

    if (!equipmentStatuses.includes(status)) {
        throw new ApiError(400, "Invalid equipment status");
    }

    if (status === "retired") {
        throw new ApiError(
            400,
            "Use the retirement endpoint to retire equipment"
        );
    }

    const updatedEquipment = await withTransaction(async (session) => {

        const equipment = await Equipment.findOne({
            _id: equipmentId,
            collegeId: req.college._id
        }).session(session);

        if (!equipment) {
            throw new ApiError(404, "Equipment not found");
        }

        await ensureNoActiveMaintenance(
            req.college._id,
            equipment._id,
            session
        );

        if (equipment.status === status) {
            throw new ApiError(
                409,
                "Equipment already has this status"
            );
        }

        const allowedStatuses =
            allowedStatusTransitions[equipment.status] || [];

        if (!allowedStatuses.includes(status)) {
            throw new ApiError(
                409,
                `Cannot change status from ${equipment.status} to ${status}`
            );
        }

        const updatedEquipment = await Equipment.findOneAndUpdate(
            {
                _id: equipmentId,
                collegeId: req.college._id,
                status: equipment.status
            },
            {
                $set: { status }
            },
            {
                new: true,
                runValidators: true,
                session
            }
        );

        if (!updatedEquipment) {
            throw new ApiError(
                409,
                "Equipment status has changed. Please refresh"
            );
        }

        return updatedEquipment;
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedEquipment,
            "Equipment status updated successfully"
        )
    );
});

export const retireEquipment = asyncHandler(async (req, res) => {

    const { equipmentId } = req.params;

    if (!mongoose.isObjectIdOrHexString(equipmentId)) {
        throw new ApiError(400, "Invalid equipment ID");
    }

    const retirementReason = validateString(
        req.body?.retirementReason,
        "Retirement reason",
        5,
        500
    );

    const retiredEquipment = await withTransaction(async (session) => {

        const equipment = await Equipment.findOne({
            _id: equipmentId,
            collegeId: req.college._id
        }).session(session);

        if (!equipment) {
            throw new ApiError(404, "Equipment not found");
        }

        await ensureNoActiveMaintenance(
            req.college._id,
            equipment._id,
            session
        );

        if (equipment.status === "retired") {
            throw new ApiError(409, "Equipment is already retired");
        }

        const retiredEquipment = await Equipment.findOneAndUpdate(
            {
                _id: equipmentId,
                collegeId: req.college._id,
                status: equipment.status
            },
            {
                $set: {
                    status: "retired",
                    retiredAt: new Date(),
                    retiredBy: req.user._id,
                    retirementReason
                }
            },
            {
                new: true,
                runValidators: true,
                session
            }
        );

        if (!retiredEquipment) {
            throw new ApiError(
                409,
                "Equipment status has changed. Please refresh"
            );
        }

        return retiredEquipment;
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            retiredEquipment,
            "Equipment retired successfully"
        )
    );
});

export const generateEquipmentQR = asyncHandler(async (req, res) => {

    const { equipmentId } = req.params;

    if (!mongoose.isObjectIdOrHexString(equipmentId)) {
        throw new ApiError(400, "Invalid equipment ID");
    }

    const equipment = await Equipment.findOne({
        _id: equipmentId,
        collegeId: req.college._id
    });

    if (!equipment) {
        throw new ApiError(404, "Equipment not found");
    }

    const { scanURL, qrCode } = await generateEquipmentQRData(
        equipment.qrToken
    );

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                equipmentId: equipment._id,
                name: equipment.name,
                assetCode: equipment.assetCode,
                scanURL,
                qrCode
            },
            "Equipment QR code generated successfully"
        )
    );
});

export const getEquipmentByQR = asyncHandler(async (req, res) => {

    const { qrToken } = req.params;

    if (
        typeof qrToken !== "string" ||
        !/^[a-f0-9]{32}$/.test(qrToken)
    ) {
        throw new ApiError(400, "Invalid QR token");
    }

    const equipment = await Equipment.findOne({
        qrToken,
        collegeId: req.college._id
    })
        .select(
            "name assetCode category manufacturer " +
            "modelNumber specifications status condition " +
            "description laboratoryId"
        )
        .populate({
            path: "laboratoryId",
            match: {
                collegeId: req.college._id
            },
            select: "name code department location isActive"
        });

    if (!equipment) {
        throw new ApiError(404, "Equipment not found");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            equipment,
            "Equipment identified successfully"
        )
    );
});

