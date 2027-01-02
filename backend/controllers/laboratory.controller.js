import Laboratory from "../models/laboratory.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import mongoose from "mongoose";
import Membership from "../models/membership.model.js";
import User from "../models/user.model.js";

import {
    validateRequiredFields,
    validateString
} from "../utils/authValidation.js";
import withTransaction from "../utils/withTransaction.js";

import {
    ensureLaboratoryHasNoActiveMaintenance
} from "../utils/maintenanceGuards.js";

export const createLaboratory = asyncHandler(async (req, res) => {

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        throw new ApiError(400, "Invalid request body");
    }

    validateRequiredFields(req.body, [
        "name",
        "code",
        "department",
        "location",
        "capacity"
    ]);

    const name = validateString(req.body.name, "Name", 2, 100);

    const code = validateString(
        req.body.code, "Code", 1, 30
    ).toUpperCase();

    const department = validateString(
        req.body.department, "Department", 1, 100
    );

    const location = validateString(
        req.body.location, "Location", 1, 200
    );

    const { capacity } = req.body;

    const type = req.body.type ?? "computer";

    const description = req.body.description === undefined
        ? ""
        : validateString(req.body.description, "Description", 0, 1000);

    if (!/^[A-Z0-9-]+$/.test(code)) {
        throw new ApiError(400, "Invalid laboratory code");
    }

    if (!Number.isInteger(capacity) || capacity < 1) {
        throw new ApiError(400, "Capacity must be a positive integer");
    }

    if (!["computer", "other"].includes(type)) {
        throw new ApiError(400, "Invalid laboratory type");
    }

    const existingLab = await Laboratory.exists({
        collegeId: req.college._id,
        code
    });

    if (existingLab) {
        throw new ApiError(409, "Laboratory code already exists");
    }

    const laboratory = await Laboratory.create({
        collegeId: req.college._id,
        name,
        code,
        department,
        location,
        capacity,
        type,
        description,
        createdBy: req.user._id
    });

    return res.status(201).json(
        new ApiResponse(
            201,
            laboratory,
            "Laboratory created successfully"
        )
    );
});

export const getLaboratories = asyncHandler(async (req, res) => {

    const { department, type, isActive } = req.query;

    const filter = {
        collegeId: req.college._id
    };

    if (department !== undefined) {
        filter.department = validateString(
            department, "Department", 1, 100
        );
    }

    if (type !== undefined) {

        if (!["computer", "other"].includes(type)) {
            throw new ApiError(400, "Invalid laboratory type");
        }

        filter.type = type;
    }

    if (isActive !== undefined) {

        if (!["true", "false"].includes(isActive)) {
            throw new ApiError(400, "Invalid active status");
        }

        filter.isActive = isActive === "true";
    }

    const laboratories = await Laboratory.find(filter)
        .populate("createdBy", "fullName email")
        .populate({
            path: "assignedLabAssistants",
            select: "userId role status",
            populate: {
                path: "userId",
                select: "fullName email"
            }
        })
        .sort({ createdAt: -1 });

    return res.status(200).json(
        new ApiResponse(
            200,
            laboratories,
            "Laboratories fetched successfully"
        )
    );
});

export const updateLaboratory = asyncHandler(async (req, res) => {

    const { laboratoryId } = req.params;

    if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
        throw new ApiError(400, "Invalid laboratory ID");
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        throw new ApiError(400, "Invalid request body");
    }

    const laboratory = await Laboratory.findOne({
        _id: laboratoryId,
        collegeId: req.college._id
    });

    if (!laboratory) {
        throw new ApiError(404, "Laboratory not found");
    }

    const updates = {};

    if (req.body.name !== undefined) {
        updates.name = validateString(
            req.body.name, "Name", 2, 100
        );
    }

    if (req.body.code !== undefined) {

        const code = validateString(
            req.body.code, "Code", 1, 30
        ).toUpperCase();

        if (!/^[A-Z0-9-]+$/.test(code)) {
            throw new ApiError(400, "Invalid laboratory code");
        }

        const existingLab = await Laboratory.exists({
            collegeId: req.college._id,
            code,
            _id: { $ne: laboratoryId }
        });

        if (existingLab) {
            throw new ApiError(409, "Laboratory code already exists");
        }

        updates.code = code;
    }

    if (req.body.department !== undefined) {
        updates.department = validateString(
            req.body.department, "Department", 1, 100
        );
    }

    if (req.body.location !== undefined) {
        updates.location = validateString(
            req.body.location, "Location", 1, 200
        );
    }

    if (req.body.capacity !== undefined) {

        if (!Number.isInteger(req.body.capacity) || req.body.capacity < 1) {
            throw new ApiError(400, "Capacity must be a positive integer");
        }

        updates.capacity = req.body.capacity;
    }

    if (req.body.type !== undefined) {

        if (!["computer", "other"].includes(req.body.type)) {
            throw new ApiError(400, "Invalid laboratory type");
        }

        updates.type = req.body.type;
    }

    if (req.body.description !== undefined) {
        updates.description = validateString(
            req.body.description, "Description", 0, 1000
        );
    }

    if (Object.keys(updates).length === 0) {
        throw new ApiError(400, "No valid fields provided for update");
    }

    const updatedLaboratory = await Laboratory.findOneAndUpdate(
        {
            _id: laboratoryId,
            collegeId: req.college._id
        },
        { $set: updates },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedLaboratory) {
        throw new ApiError(404, "Laboratory not found");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedLaboratory,
            "Laboratory updated successfully"
        )
    );
});

export const deactivateLaboratory = asyncHandler(async (req, res) => {

    const { laboratoryId } = req.params;

    if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
        throw new ApiError(400, "Invalid laboratory ID");
    }

    const updatedLaboratory = await withTransaction(
        async (session) => {

            const laboratory = await Laboratory.findOne({
                _id: laboratoryId,
                collegeId: req.college._id
            }).session(session);

            if (!laboratory) {
                throw new ApiError(
                    404,
                    "Laboratory not found"
                );
            }

            if (!laboratory.isActive) {
                throw new ApiError(
                    409,
                    "Laboratory is already inactive"
                );
            }

            // Check active maintenance tasks

            await ensureLaboratoryHasNoActiveMaintenance(
                req.college._id,
                laboratory._id,
                session
            );

            const updatedLaboratory =
                await Laboratory.findOneAndUpdate(
                    {
                        _id: laboratoryId,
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
                        runValidators: true,
                        session
                    }
                );

            if (!updatedLaboratory) {
                throw new ApiError(
                    409,
                    "Laboratory status has changed"
                );
            }

            return updatedLaboratory;
        }
    );

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedLaboratory,
            "Laboratory deactivated successfully"
        )
    );
});

export const assignLabAssistant = asyncHandler(async (req, res) => {

    const { laboratoryId } = req.params;
    const membershipId = req.body?.membershipId;

    if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
        throw new ApiError(400, "Invalid laboratory ID");
    }

    if (!mongoose.isObjectIdOrHexString(membershipId)) {
        throw new ApiError(400, "Invalid membership ID");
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

    const membership = await Membership.findOne({
        _id: membershipId,
        collegeId: req.college._id,
        role: "lab_assistant"
    });

    if (!membership) {
        throw new ApiError(404, "Lab assistant not found");
    }

    if (membership.status !== "active") {
        throw new ApiError(409, "Lab assistant membership is not active");
    }

    const user = await User.findById(membership.userId);

    if (!user || !user.isAccountEligible()) {
        throw new ApiError(403, "Lab assistant account is not eligible");
    }

    const updatedLaboratory = await Laboratory.findOneAndUpdate(
        {
            _id: laboratoryId,
            collegeId: req.college._id,
            isActive: true,
            assignedLabAssistants: { $ne: membershipId }
        },
        {
            $addToSet: {
                assignedLabAssistants: membershipId
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedLaboratory) {
        throw new ApiError(
            409,
            "Assistant is already assigned or laboratory status has changed"
        );
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedLaboratory,
            "Lab assistant assigned successfully"
        )
    );
});

export const removeLabAssistant = asyncHandler(async (req, res) => {

    const { laboratoryId, membershipId } = req.params;

    if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
        throw new ApiError(400, "Invalid laboratory ID");
    }

    if (!mongoose.isObjectIdOrHexString(membershipId)) {
        throw new ApiError(400, "Invalid membership ID");
    }

    const laboratory = await Laboratory.findOne({
        _id: laboratoryId,
        collegeId: req.college._id
    });

    if (!laboratory) {
        throw new ApiError(404, "Laboratory not found");
    }

    const updatedLaboratory = await Laboratory.findOneAndUpdate(
        {
            _id: laboratoryId,
            collegeId: req.college._id,
            assignedLabAssistants: membershipId
        },
        {
            $pull: {
                assignedLabAssistants: membershipId
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedLaboratory) {
        throw new ApiError(
            409,
            "Lab assistant is not assigned to this laboratory"
        );
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedLaboratory,
            "Lab assistant removed successfully"
        )
    );
});


export const reactivateLaboratory = asyncHandler(async (req, res) => {
    const { laboratoryId } = req.params;

    if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
        throw new ApiError(400, "Invalid laboratory ID");
    }

    const laboratory = await withTransaction(async (session) => {
        const existingLaboratory = await Laboratory.findOne({
            _id: laboratoryId,
            collegeId: req.college._id
        }).session(session);

        if (!existingLaboratory) {
            throw new ApiError(404, "Laboratory not found");
        }

        if (existingLaboratory.isActive) {
            throw new ApiError(409, "Laboratory is already active");
        }

        const updatedLaboratory = await Laboratory.findOneAndUpdate(
            {
                _id: laboratoryId,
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
                runValidators: true,
                session
            }
        );

        if (!updatedLaboratory) {
            throw new ApiError(
                409,
                "Laboratory status changed; please try again"
            );
        }

        return updatedLaboratory;
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            laboratory,
            "Laboratory reactivated successfully"
        )
    );
});





