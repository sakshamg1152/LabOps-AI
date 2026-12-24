import mongoose from "mongoose";
import Laboratory from "../models/laboratory.model.js";

import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const verifyLaboratoryAccess = asyncHandler(
    async (req, res, next) => {

        const { laboratoryId } = req.params;

        if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
            throw new ApiError(400, "Invalid laboratory ID");
        }

        if (!req.membership || !req.college) {
            throw new ApiError(401, "Authentication required");
        }

        if (req.membership.role !== "lab_assistant") {
            throw new ApiError(403, "Access denied");
        }

        const laboratory = await Laboratory.findOne({
            _id: laboratoryId,
            collegeId: req.college._id,
            assignedLabAssistants: req.membership._id
        });

        if (!laboratory) {
            throw new ApiError(
                404,
                "Assigned laboratory not found"
            );
        }

        if (!laboratory.isActive) {
            throw new ApiError(
                403,
                "Laboratory is currently inactive"
            );
        }

        req.laboratory = laboratory;

        next();
    }
);