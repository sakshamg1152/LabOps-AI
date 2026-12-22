import mongoose from "mongoose";

import Invitation from "../models/invitation.model.js";
import User from "../models/user.model.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import withTransaction from "../utils/withTransaction.js";

import {
    validateRequiredFields,
    validateInstitutionalEmail
} from "../utils/authValidation.js";

import {
    sendInvitationEmail
} from "../services/email.service.js";


export const createInvitation = asyncHandler(async (req, res) => {

    if (
        !req.body ||
        typeof req.body !== "object" ||
        Array.isArray(req.body)
    ) {
        throw new ApiError(400, "Invalid request body");
    }

    validateRequiredFields(req.body, ["email", "role"]);

    const { role } = req.body;

    const allowedRoles = [
        "faculty",
        "lab_assistant",
        "technician"
    ];

    if (!allowedRoles.includes(role)) {
        throw new ApiError(400, "Invalid staff role");
    }

    const email = validateInstitutionalEmail(
        req.body.email,
        req.college.emailDomain
    );

    const collegeId = req.college._id;

    const existingUser = await User.exists({ email });

    if (existingUser) {
        throw new ApiError(
            409,
            "An account with this email already exists"
        );
    }

    const result = await withTransaction(async (session) => {

        const now = new Date();

        await Invitation.updateMany(
            {
                collegeId,
                email,
                status: "pending",
                expiresAt: { $lte: now }
            },
            {
                $set: {
                    status: "expired"
                }
            },
            { session }
        );

        const existingInvitation = await Invitation.findOne({
            collegeId,
            email,
            status: "pending"
        }).session(session);

        if (existingInvitation) {
            throw new ApiError(
                409,
                "A pending invitation already exists for this email"
            );
        }

        const token = Invitation.generateToken();

        const tokenHash = Invitation.hashToken(token);

        const expiresAt = new Date(
            now.getTime() + 24 * 60 * 60 * 1000
        );

        const invitation = new Invitation({
            collegeId,
            email,
            role,
            tokenHash,
            invitedBy: req.user._id,
            status: "pending",
            expiresAt
        });

        await invitation.save({ session });

        return { invitation, token };
    });

    let invitationEmailSent = false;

    try {
        const emailResult = await sendInvitationEmail(
            email,
            req.college.name,
            role,
            result.token
        );

        invitationEmailSent =
            emailResult.accepted?.length > 0;

    } catch (error) {
        console.error(
            "Invitation email failed:",
            error.code || error.name
        );
    }

    return res.status(201).json(
        new ApiResponse(
            201,
            {
                invitationId: result.invitation._id,
                email: result.invitation.email,
                role: result.invitation.role,
                status: result.invitation.status,
                expiresAt: result.invitation.expiresAt,
                invitationEmailSent
            },
            invitationEmailSent
                ? "Invitation created and submitted for email delivery"
                : "Invitation created but email delivery failed"
        )
    );
});



export const getInvitations = asyncHandler(async (req, res) => {

    const collegeId = req.college._id;
    const { status } = req.query;

    const allowedStatuses = [
        "pending",
        "accepted",
        "expired",
        "revoked"
    ];

    const filter = { collegeId };

    if (status !== undefined) {

        if (!allowedStatuses.includes(status)) {
            throw new ApiError(400, "Invalid invitation status");
        }

        filter.status = status;
    }

    await Invitation.updateMany(
        {
            collegeId,
            status: "pending",
            expiresAt: { $lte: new Date() }
        },
        {
            $set: {
                status: "expired"
            }
        }
    );

    const invitations = await Invitation.find(filter)
        .select("-tokenHash")
        .populate("invitedBy", "fullName email")
        .populate("acceptedBy", "fullName email")
        .sort({ createdAt: -1 });

    return res.status(200).json(
        new ApiResponse(
            200,
            invitations,
            "Invitations fetched successfully"
        )
    );
});


export const revokeInvitation = asyncHandler(async (req, res) => {

    const { invitationId } = req.params;

    if (!mongoose.isObjectIdOrHexString(invitationId)) {
        throw new ApiError(400, "Invalid invitation ID");
    }

    const invitation = await Invitation.findOne({
        _id: invitationId,
        collegeId: req.college._id
    });

    if (!invitation) {
        throw new ApiError(404, "Invitation not found");
    }

    if (invitation.status !== "pending") {
        throw new ApiError(
            409,
            "Only pending invitations can be revoked"
        );
    }

    if (invitation.isExpired()) {
        throw new ApiError(409, "Invitation has already expired");
    }

    const updatedInvitation = await Invitation.findOneAndUpdate(
        {
            _id: invitationId,
            collegeId: req.college._id,
            status: "pending",
            expiresAt: { $gt: new Date() }
        },
        {
            $set: {
                status: "revoked"
            }
        },
        {
            new: true,
            runValidators: true
        }
    ).select("-tokenHash");

    if (!updatedInvitation) {
        throw new ApiError(
            409,
            "Invitation status has changed or invitation has expired"
        );
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedInvitation,
            "Invitation revoked successfully"
        )
    );
});