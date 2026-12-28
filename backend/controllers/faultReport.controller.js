import mongoose from "mongoose";

import FaultReport from "../models/faultReport.model.js";
import Equipment from "../models/equipment.model.js";
import Laboratory from "../models/laboratory.model.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
    validateRequiredFields,
    validateString
} from "../utils/authValidation.js";

import {
    faultCategories,
    faultSeverities,
    faultStatuses
} from "../utils/faultValidation.js";
import withTransaction from "../utils/withTransaction.js";
import {
    ensureFaultNotLinkedToMaintenance
} from "../utils/maintenanceGuards.js";

const applyFaultFilters = (filter, query) => {

    const { status, category, severity } = query;

    if (status !== undefined) {

        if (!faultStatuses.includes(status)) {
            throw new ApiError(400, "Invalid fault status");
        }

        filter.status = status;
    }

    if (category !== undefined) {

        if (!faultCategories.includes(category)) {
            throw new ApiError(400, "Invalid fault category");
        }

        filter.category = category;
    }

    if (severity !== undefined) {

        if (!faultSeverities.includes(severity)) {
            throw new ApiError(400, "Invalid fault severity");
        }

        filter.reportedSeverity = severity;
    }

    return filter;
};

export const createFaultReport = asyncHandler(
    async (req, res) => {

        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            throw new ApiError(400, "Invalid request body");
        }

        validateRequiredFields(req.body, [
            "equipmentId",
            "title",
            "description",
            "category"
        ]);

        const {
            equipmentId,
            category
        } = req.body;

        if (!mongoose.isObjectIdOrHexString(equipmentId)) {
            throw new ApiError(400, "Invalid equipment ID");
        }

        const title = validateString(
            req.body.title,
            "Fault title",
            5,
            150
        );

        const description = validateString(
            req.body.description,
            "Fault description",
            10,
            2000
        );

        if (!faultCategories.includes(category)) {
            throw new ApiError(400, "Invalid fault category");
        }

        const reportedSeverity =
            req.body.reportedSeverity === undefined
                ? "medium"
                : req.body.reportedSeverity;

        if (!faultSeverities.includes(reportedSeverity)) {
            throw new ApiError(400, "Invalid fault severity");
        }

        // Find equipment within the authenticated college

        const equipment = await Equipment.findOne({
            _id: equipmentId,
            collegeId: req.college._id
        });

        if (!equipment) {
            throw new ApiError(404, "Equipment not found");
        }

        if (equipment.status === "retired") {
            throw new ApiError(
                409,
                "Cannot report faults for retired equipment"
            );
        }

        if (!equipment.laboratoryId) {
            throw new ApiError(
                409,
                "Equipment is not allocated to a laboratory"
            );
        }

        // Verify laboratory eligibility

        const laboratory = await Laboratory.findOne({
            _id: equipment.laboratoryId,
            collegeId: req.college._id
        });

        if (!laboratory || !laboratory.isActive) {
            throw new ApiError(
                409,
                "Equipment laboratory is unavailable"
            );
        }

        // Restrict lab assistants to assigned laboratories

        if (req.membership.role === "lab_assistant") {

            const isAssigned =
                laboratory.assignedLabAssistants.some(
                    id => id.equals(req.membership._id)
                );

            if (!isAssigned) {
                throw new ApiError(
                    403,
                    "You are not assigned to this laboratory"
                );
            }
        }

        // Create the fault report

        const faultReport = await FaultReport.create({

            collegeId: req.college._id,

            laboratoryId: laboratory._id,

            equipmentId: equipment._id,

            reportedBy: req.membership._id,

            title,

            description,

            category,

            reportedSeverity
        });

        return res.status(201).json(
            new ApiResponse(
                201,
                faultReport,
                "Fault report submitted successfully"
            )
        );
    }
);


export const getMyFaultReports = asyncHandler(
    async (req, res) => {

        const filter = applyFaultFilters(
            {
                collegeId: req.college._id,
                reportedBy: req.membership._id
            },
            req.query
        );

        const faultReports = await FaultReport.find(filter)

            .populate({
                path: "equipmentId",
                match: { collegeId: req.college._id },
                select: "name assetCode category status"
            })

            .populate({
                path: "laboratoryId",
                match: { collegeId: req.college._id },
                select: "name code location"
            })

            .sort({ createdAt: -1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                faultReports,
                "Your fault reports fetched successfully"
            )
        );
    }
);

export const getLaboratoryFaultReports = asyncHandler(
    async (req, res) => {

        const filter = applyFaultFilters(
            {
                collegeId: req.college._id,
                laboratoryId: req.laboratory._id
            },
            req.query
        );

        const faultReports = await FaultReport.find(filter)

            .populate({
                path: "equipmentId",
                match: { collegeId: req.college._id },
                select: "name assetCode category status"
            })

            .populate({
                path: "reportedBy",
                match: { collegeId: req.college._id },
                select: "userId role",
                populate: {
                    path: "userId",
                    select: "fullName"
                }
            })

            .sort({ createdAt: -1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                faultReports,
                "Laboratory fault reports fetched successfully"
            )
        );
    }
);


export const getLaboratoryFaultReportDetails = asyncHandler(
    async (req, res) => {

        const { faultReportId } = req.params;

        if (!mongoose.isObjectIdOrHexString(faultReportId)) {
            throw new ApiError(400, "Invalid fault report ID");
        }

        const faultReport = await FaultReport.findOne({
            _id: faultReportId,
            collegeId: req.college._id,
            laboratoryId: req.laboratory._id
        })

            .populate({
                path: "equipmentId",
                match: { collegeId: req.college._id },
                select:
                    "name assetCode category manufacturer " +
                    "modelNumber status condition laboratoryId"
            })

            .populate({
                path: "reportedBy reviewedBy resolvedBy",
                match: { collegeId: req.college._id },
                select: "userId role",
                populate: {
                    path: "userId",
                    select: "fullName"
                }
            });

        if (!faultReport) {
            throw new ApiError(404, "Fault report not found");
        }

        return res.status(200).json(
            new ApiResponse(
                200,
                faultReport,
                "Fault report details fetched successfully"
            )
        );
    }
);


export const verifyFaultReport = asyncHandler(
    async (req, res) => {

        const { faultReportId } = req.params;

        if (!mongoose.isObjectIdOrHexString(faultReportId)) {
            throw new ApiError(400, "Invalid fault report ID");
        }

        const verifiedSeverity = req.body?.verifiedSeverity;

        if (!faultSeverities.includes(verifiedSeverity)) {
            throw new ApiError(400, "Invalid verified severity");
        }

        const reviewNotes =
            req.body?.reviewNotes === undefined
                ? ""
                : validateString(
                    req.body.reviewNotes,
                    "Review notes",
                    0,
                    1000
                );

        const result = await withTransaction(
            async (session) => {

                // Find the fault report

                const faultReport = await FaultReport.findOne({
                    _id: faultReportId,
                    collegeId: req.college._id,
                    laboratoryId: req.laboratory._id
                }).session(session);

                if (!faultReport) {
                    throw new ApiError(
                        404,
                        "Fault report not found"
                    );
                }

                if (faultReport.status !== "pending") {
                    throw new ApiError(
                        409,
                        "Only pending reports can be verified"
                    );
                }

                // Find equipment in its expected laboratory

                const equipment = await Equipment.findOne({
                    _id: faultReport.equipmentId,
                    collegeId: req.college._id,
                    laboratoryId: req.laboratory._id
                }).session(session);

                if (!equipment) {
                    throw new ApiError(
                        409,
                        "Equipment is no longer in this laboratory"
                    );
                }

                if (equipment.status === "retired") {
                    throw new ApiError(
                        409,
                        "Cannot verify faults for retired equipment"
                    );
                }

                // Update the fault report

                faultReport.status = "verified";

                faultReport.verifiedSeverity =
                    verifiedSeverity;

                faultReport.reviewNotes = reviewNotes;

                faultReport.reviewedBy = req.membership._id;

                faultReport.reviewedAt = new Date();

                await faultReport.save({ session });

                // Synchronize equipment status

                if (equipment.status === "operational") {
                    equipment.status = "faulty";
                }

                // Touch the equipment document even if its
                // status has not changed, for write conflicts.

                equipment.markModified("status");

                await equipment.save({ session });

                return {
                    faultReport,
                    equipment: {
                        _id: equipment._id,
                        name: equipment.name,
                        assetCode: equipment.assetCode,
                        status: equipment.status
                    }
                };
            }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                result,
                "Fault report verified successfully"
            )
        );
    }
);


export const rejectFaultReport = asyncHandler(
    async (req, res) => {

        const { faultReportId } = req.params;

        if (!mongoose.isObjectIdOrHexString(faultReportId)) {
            throw new ApiError(400, "Invalid fault report ID");
        }

        const reviewNotes = validateString(
            req.body?.reviewNotes,
            "Rejection reason",
            5,
            1000
        );

        const faultReport = await FaultReport.findOne({
            _id: faultReportId,
            collegeId: req.college._id,
            laboratoryId: req.laboratory._id
        });

        if (!faultReport) {
            throw new ApiError(
                404,
                "Fault report not found"
            );
        }

        if (faultReport.status !== "pending") {
            throw new ApiError(
                409,
                "Only pending reports can be rejected"
            );
        }

        const updatedFaultReport =
            await FaultReport.findOneAndUpdate(
                {
                    _id: faultReportId,
                    collegeId: req.college._id,
                    laboratoryId: req.laboratory._id,
                    status: "pending"
                },
                {
                    $set: {
                        status: "rejected",
                        reviewNotes,
                        reviewedBy: req.membership._id,
                        reviewedAt: new Date()
                    }
                },
                {
                    new: true,
                    runValidators: true
                }
            );

        if (!updatedFaultReport) {
            throw new ApiError(
                409,
                "Fault report has already been reviewed"
            );
        }

        return res.status(200).json(
            new ApiResponse(
                200,
                updatedFaultReport,
                "Fault report rejected successfully"
            )
        );
    }
);


export const resolveFaultReport = asyncHandler(
    async (req, res) => {

        const { faultReportId } = req.params;

        if (!mongoose.isObjectIdOrHexString(faultReportId)) {
            throw new ApiError(400, "Invalid fault report ID");
        }

        const resolutionNotes = validateString(
            req.body?.resolutionNotes,
            "Resolution notes",
            10,
            2000
        );

        const result = await withTransaction(
            async (session) => {

                // 1. Find the fault report

                const faultReport = await FaultReport.findOne({
                    _id: faultReportId,
                    collegeId: req.college._id,
                    laboratoryId: req.laboratory._id
                }).session(session);

                if (!faultReport) {
                    throw new ApiError(
                        404,
                        "Fault report not found"
                    );
                }

                if (faultReport.status !== "verified") {
                    throw new ApiError(
                        409,
                        "Only verified faults can be resolved"
                    );
                }

                // Check whether the fault is linked to active maintenance

                await ensureFaultNotLinkedToMaintenance(
                    req.college._id,
                    faultReport._id,
                    session
                );

                // 2. Find the equipment

                const equipment = await Equipment.findOne({
                    _id: faultReport.equipmentId,
                    collegeId: req.college._id,
                    laboratoryId: req.laboratory._id
                }).session(session);

                if (!equipment) {
                    throw new ApiError(
                        409,
                        "Equipment is no longer in this laboratory"
                    );
                }

                if (equipment.status === "retired") {
                    throw new ApiError(
                        409,
                        "Equipment has been retired"
                    );
                }

                if (equipment.status === "under_maintenance") {
                    throw new ApiError(
                        409,
                        "Equipment is currently under maintenance"
                    );
                }

                // 3. Resolve the fault report

                faultReport.status = "resolved";

                faultReport.resolutionNotes = resolutionNotes;

                faultReport.resolvedBy = req.membership._id;

                faultReport.resolvedAt = new Date();

                await faultReport.save({ session });

                // 4. Count remaining confirmed faults

                const remainingFaults =
                    await FaultReport.countDocuments({
                        collegeId: req.college._id,
                        equipmentId: equipment._id,
                        status: {
                            $in: ["verified", "in_progress"]
                        }
                    }).session(session);

                // 5. Synchronize equipment status

                if (remainingFaults > 0) {
                    equipment.status = "faulty";
                }

                equipment.markModified("status");

                await equipment.save({ session });

                return {
                    faultReport,

                    equipment: {
                        _id: equipment._id,
                        name: equipment.name,
                        assetCode: equipment.assetCode,
                        status: equipment.status
                    },

                    remainingFaults,

                    eligibleForOperationalReview:
                        remainingFaults === 0
                };
            }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                result,
                "Fault report resolved successfully"
            )
        );
    }
);


