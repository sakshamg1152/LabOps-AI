import College from "../models/college.model.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
    validateString,
    validateWebsite
} from "../utils/authValidation.js";

export const getCollegeProfile = asyncHandler(async (req, res) => {

    const college = await College.findById(req.college._id)
        .populate("createdBy", "fullName email");

    if (!college) {
        throw new ApiError(404, "College not found");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            college,
            "College profile fetched successfully"
        )
    );
});

export const updateCollegeProfile = asyncHandler(async (req, res) => {

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        throw new ApiError(400, "Invalid request body");
    }

    const updates = {};

    if (req.body.name !== undefined) {

        updates.name = validateString(
            req.body.name,
            "College name",
            2,
            200
        );
    }

    if (req.body.website !== undefined) {

        updates.website = validateWebsite(
            req.body.website
        );
    }

    if (req.body.address !== undefined) {

        const address = req.body.address;

        if (
            !address ||
            typeof address !== "object" ||
            Array.isArray(address)
        ) {
            throw new ApiError(400, "Invalid address");
        }

        if (address.city !== undefined) {

            updates["address.city"] = validateString(
                address.city,
                "City",
                1,
                100
            );
        }

        if (address.state !== undefined) {

            updates["address.state"] = validateString(
                address.state,
                "State",
                1,
                100
            );
        }
    }

    if (Object.keys(updates).length === 0) {
        throw new ApiError(400, "No valid fields provided for update");
    }

    const college = await College.findByIdAndUpdate(
        req.college._id,
        {
            $set: updates
        },
        {
            new: true,
            runValidators: true
        }
    ).populate("createdBy", "fullName email");

    if (!college) {
        throw new ApiError(404, "College not found");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            college,
            "College profile updated successfully"
        )
    );
});

export const updateCollegeSettings = asyncHandler(async (req, res) => {

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        throw new ApiError(400, "Invalid request body");
    }

    const updates = {};

    if (req.body.timezone !== undefined) {

        const timezone = validateString(
            req.body.timezone,
            "Timezone",
            1,
            100
        );

        try {

            new Intl.DateTimeFormat("en-US", {
                timeZone: timezone
            });

        } catch {

            throw new ApiError(400, "Invalid timezone");
        }

        updates["settings.timezone"] = timezone;
    }

    if (req.body.studentBookingEnabled !== undefined) {

        if (typeof req.body.studentBookingEnabled !== "boolean") {
            throw new ApiError(
                400,
                "Student booking enabled must be a boolean"
            );
        }

        updates["settings.studentBookingEnabled"] =
            req.body.studentBookingEnabled;
    }

    if (req.body.bookingApprovalRequired !== undefined) {

        if (typeof req.body.bookingApprovalRequired !== "boolean") {
            throw new ApiError(
                400,
                "Booking approval required must be a boolean"
            );
        }

        updates["settings.bookingApprovalRequired"] =
            req.body.bookingApprovalRequired;
    }

    if (Object.keys(updates).length === 0) {
        throw new ApiError(400, "No valid settings provided");
    }

    const college = await College.findByIdAndUpdate(
        req.college._id,
        {
            $set: updates
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!college) {
        throw new ApiError(404, "College not found");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            college.settings,
            "College settings updated successfully"
        )
    );
});