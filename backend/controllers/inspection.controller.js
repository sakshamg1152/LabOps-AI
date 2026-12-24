import mongoose from "mongoose";

import Inspection from "../models/inspection.model.js";
import Laboratory from "../models/laboratory.model.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

import { validateString } from "../utils/authValidation.js";

import {
    inspectionTypes,
    inspectionStatuses,
    validateChecklist
} from "../utils/inspectionValidation.js";

import {
    validateBookingTime
} from "../utils/bookingValidation.js";

const applyInspectionFilters = (filter, query) => {

    const {
        overallStatus,
        inspectionType,
        followUpRequired,
        from,
        to
    } = query;

    if (overallStatus !== undefined) {

        if (!inspectionStatuses.includes(overallStatus)) {
            throw new ApiError(400, "Invalid inspection status");
        }

        filter.overallStatus = overallStatus;
    }

    if (inspectionType !== undefined) {

        if (!inspectionTypes.includes(inspectionType)) {
            throw new ApiError(400, "Invalid inspection type");
        }

        filter.inspectionType = inspectionType;
    }

    if (followUpRequired !== undefined) {

        if (!["true", "false"].includes(followUpRequired)) {
            throw new ApiError(400, "Invalid follow-up filter");
        }

        filter.followUpRequired =
            followUpRequired === "true";
    }

    if (from !== undefined || to !== undefined) {

        filter.inspectedAt = {};

        if (from !== undefined) {
            filter.inspectedAt.$gte =
                validateBookingTime(from, "From time");
        }

        if (to !== undefined) {
            filter.inspectedAt.$lt =
                validateBookingTime(to, "To time");
        }

        if (
            from !== undefined &&
            to !== undefined &&
            filter.inspectedAt.$gte >= filter.inspectedAt.$lt
        ) {
            throw new ApiError(400, "Invalid date range");
        }
    }

    return filter;
};

export const createInspection = asyncHandler(
    async (req, res) => {

        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            throw new ApiError(400, "Invalid request body");
        }

        const inspectionType =
            req.body.inspectionType === undefined
                ? "routine"
                : req.body.inspectionType;

        if (!inspectionTypes.includes(inspectionType)) {
            throw new ApiError(400, "Invalid inspection type");
        }

        const checklist = validateChecklist(
            req.body.checklist
        );

        const generalRemarks = validateString(
            req.body.generalRemarks === undefined
                ? ""
                : req.body.generalRemarks,
            "General remarks",
            0,
            2000
        );

        // Recheck laboratory access

        const laboratory = await Laboratory.findOne({
            _id: req.laboratory._id,
            collegeId: req.college._id,
            isActive: true,
            assignedLabAssistants: req.membership._id
        });

        if (!laboratory) {
            throw new ApiError(
                403,
                "Laboratory is no longer accessible"
            );
        }

        // Create inspection record

        const inspection = await Inspection.create({
            collegeId: req.college._id,
            laboratoryId: laboratory._id,
            inspectedBy: req.membership._id,
            inspectionType,
            checklist,
            generalRemarks
        });

        return res.status(201).json(
            new ApiResponse(
                201,
                inspection,
                "Laboratory inspection submitted successfully"
            )
        );
    }
);


export const getLaboratoryInspections = asyncHandler(
    async (req, res) => {

        const filter = applyInspectionFilters(
            {
                collegeId: req.college._id,
                laboratoryId: req.laboratory._id
            },
            req.query
        );

        const inspections = await Inspection.find(filter)

            .populate({
                path: "inspectedBy",
                match: {
                    collegeId: req.college._id
                },
                select: "userId role",
                populate: {
                    path: "userId",
                    select: "fullName"
                }
            })

            .sort({ inspectedAt: -1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                inspections,
                "Laboratory inspections fetched successfully"
            )
        );
    }
);


export const getInspectionDetails = asyncHandler(
    async (req, res) => {

        const { inspectionId } = req.params;

        if (!mongoose.isObjectIdOrHexString(inspectionId)) {
            throw new ApiError(400, "Invalid inspection ID");
        }

        const inspection = await Inspection.findOne({
            _id: inspectionId,
            collegeId: req.college._id,
            laboratoryId: req.laboratory._id
        })

            .populate({
                path: "laboratoryId",
                match: {
                    collegeId: req.college._id
                },
                select: "name code department location"
            })

            .populate({
                path: "inspectedBy",
                match: {
                    collegeId: req.college._id
                },
                select: "userId role",
                populate: {
                    path: "userId",
                    select: "fullName"
                }
            });

        if (!inspection) {
            throw new ApiError(404, "Inspection not found");
        }

        return res.status(200).json(
            new ApiResponse(
                200,
                inspection,
                "Inspection details fetched successfully"
            )
        );
    }
);

export const getMyInspections = asyncHandler(
    async (req, res) => {

        const filter = applyInspectionFilters(
            {
                collegeId: req.college._id,
                inspectedBy: req.membership._id
            },
            req.query
        );

        const inspections = await Inspection.find(filter)

            .populate({
                path: "laboratoryId",
                match: {
                    collegeId: req.college._id
                },
                select: "name code department location"
            })

            .sort({ inspectedAt: -1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                inspections,
                "Your inspections fetched successfully"
            )
        );
    }
);

