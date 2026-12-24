import Laboratory from "../models/laboratory.model.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import mongoose from "mongoose";
import Equipment from "../models/equipment.model.js";
import ApiError from "../utils/ApiError.js";

import {
    equipmentCategories,
    equipmentStatuses,
    equipmentConditions
} from "../utils/equipmentValidation.js";


export const getAssignedLaboratories = asyncHandler(
    async (req, res) => {

        const laboratories = await Laboratory.find({
            collegeId: req.college._id,
            assignedLabAssistants: req.membership._id,
            isActive: true
        })
            .select(
                "name code department location " +
                "type capacity description isActive"
            )
            .sort({ name: 1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                laboratories,
                "Assigned laboratories fetched successfully"
            )
        );
    }
);

export const getAssignedLaboratoryDetails = asyncHandler(
    async (req, res) => {

        const laboratory = req.laboratory;

        const laboratoryDetails = {
            _id: laboratory._id,
            name: laboratory.name,
            code: laboratory.code,
            department: laboratory.department,
            location: laboratory.location,
            type: laboratory.type,
            capacity: laboratory.capacity,
            description: laboratory.description,
            isActive: laboratory.isActive
        };

        return res.status(200).json(
            new ApiResponse(
                200,
                laboratoryDetails,
                "Laboratory details fetched successfully"
            )
        );
    }
);


export const getLaboratoryEquipment = asyncHandler(
    async (req, res) => {

        const { category, status, condition } = req.query;

        const filter = {
            collegeId: req.college._id,
            laboratoryId: req.laboratory._id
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

        const equipment = await Equipment.find(filter)
            .select(
                "name assetCode category manufacturer " +
                "modelNumber specifications status " +
                "condition description laboratoryId"
            )
            .sort({ name: 1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                equipment,
                "Laboratory equipment fetched successfully"
            )
        );
    }
);

export const getLaboratoryEquipmentDetails = asyncHandler(
    async (req, res) => {

        const { equipmentId } = req.params;

        if (!mongoose.isObjectIdOrHexString(equipmentId)) {
            throw new ApiError(400, "Invalid equipment ID");
        }

        const equipment = await Equipment.findOne({
            _id: equipmentId,
            collegeId: req.college._id,
            laboratoryId: req.laboratory._id
        }).select(
            "name assetCode category manufacturer " +
            "modelNumber serialNumber specifications " +
            "status condition description laboratoryId " +
            "warrantyExpiryDate"
        );

        if (!equipment) {
            throw new ApiError(404, "Equipment not found");
        }

        return res.status(200).json(
            new ApiResponse(
                200,
                equipment,
                "Equipment details fetched successfully"
            )
        );
    }
);

export const getLaboratoryEquipmentStats = asyncHandler(
    async (req, res) => {

        const equipmentStats = await Equipment.aggregate([
            {
                $match: {
                    collegeId: req.college._id,
                    laboratoryId: req.laboratory._id
                }
            },
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 }
                }
            }
        ]);

        const stats = {
            total: 0,
            operational: 0,
            faulty: 0,
            underMaintenance: 0,
            retired: 0
        };

        for (const item of equipmentStats) {

            stats.total += item.count;

            if (item._id === "operational") {
                stats.operational = item.count;
            }

            else if (item._id === "faulty") {
                stats.faulty = item.count;
            }

            else if (item._id === "under_maintenance") {
                stats.underMaintenance = item.count;
            }

            else if (item._id === "retired") {
                stats.retired = item.count;
            }
        }

        stats.operationalPercentage = stats.total === 0
            ? 0
            : Number(
                ((stats.operational / stats.total) * 100)
                    .toFixed(2)
            );

        return res.status(200).json(
            new ApiResponse(
                200,
                stats,
                "Laboratory equipment statistics fetched successfully"
            )
        );
    }
);


