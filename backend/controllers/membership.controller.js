import mongoose from "mongoose";
import Membership from "../models/membership.model.js";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import withTransaction from "../utils/withTransaction.js";

import {
    ensureTechnicianHasNoActiveMaintenance
} from "../utils/maintenanceGuards.js";

const staffRoles = [
    "faculty",
    "lab_assistant",
    "technician"
];

export const getStudents = asyncHandler(async (req, res) => {

    const collegeId = req.college._id;

    const { status } = req.query;

    const allowedStatuses = [
        "pending",
        "active",
        "rejected",
        "suspended",
        "revoked"
    ];

    const filter = {
        collegeId: collegeId,
        role: "student"
    };

    if (status !== undefined) {

        if (!allowedStatuses.includes(status)) {
            throw new ApiError(400, "Invalid membership status");
        }

        filter.status = status;
    }

    const students = await Membership.find(filter)
        .populate(
            "userId",
            "fullName email isEmailVerified isActive"
        )
        .sort({ createdAt: -1 });

    return res.status(200).json(
        new ApiResponse(
            200,
            students,
            "Students fetched successfully"
        )
    );
});


export const approveStudent = asyncHandler(async (req, res) => {

    const { membershipId } = req.params;

    if (!mongoose.isObjectIdOrHexString(membershipId)) {
        throw new ApiError(400, "Invalid membership ID");
    }

    const membership = await Membership.findOne({
        _id: membershipId,
        collegeId: req.college._id,
        role: "student"
    });

    if (!membership) {
        throw new ApiError(404, "Student membership not found");
    }

    if (membership.status !== "pending") {
        throw new ApiError(409, "Membership is not pending");
    }

    const student = await User.findById(membership.userId);

    if (!student || !student.isAccountEligible()) {
        throw new ApiError(
            403,
            "Student account is inactive or email is not verified"
        );
    }

    const updatedMembership = await Membership.findOneAndUpdate(
        {
            _id: membershipId,
            collegeId: req.college._id,
            role: "student",
            status: "pending"
        },
        {
            $set: {
                status: "active",
                approvedBy: req.user._id,
                joinedAt: new Date()
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedMembership) {
        throw new ApiError(409, "Membership status has changed");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedMembership,
            "Student approved successfully"
        )
    );
});

export const rejectStudent = asyncHandler(async (req, res) => {

    const { membershipId } = req.params;

    if (!mongoose.isObjectIdOrHexString(membershipId)) {
        throw new ApiError(400, "Invalid membership ID");
    }

    const membership = await Membership.findOne({
        _id: membershipId,
        collegeId: req.college._id,
        role: "student"
    });

    if (!membership) {
        throw new ApiError(404, "Student membership not found");
    }

    if (membership.status !== "pending") {
        throw new ApiError(409, "Membership is not pending");
    }

    const updatedMembership = await Membership.findOneAndUpdate(
        {
            _id: membershipId,
            collegeId: req.college._id,
            role: "student",
            status: "pending"
        },
        {
            $set: {
                status: "rejected"
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedMembership) {
        throw new ApiError(409, "Membership status has changed");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedMembership,
            "Student rejected successfully"
        )
    );
});

export const suspendStudent = asyncHandler(async (req, res) => {

    const { membershipId } = req.params;

    if (!mongoose.isObjectIdOrHexString(membershipId)) {
        throw new ApiError(400, "Invalid membership ID");
    }

    const membership = await Membership.findOne({
        _id: membershipId,
        collegeId: req.college._id,
        role: "student"
    });

    if (!membership) {
        throw new ApiError(404, "Student membership not found");
    }

    if (membership.status !== "active") {
        throw new ApiError(409, "Only active memberships can be suspended");
    }

    const updatedMembership = await Membership.findOneAndUpdate(
        {
            _id: membershipId,
            collegeId: req.college._id,
            role: "student",
            status: "active"
        },
        {
            $set: {
                status: "suspended"
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedMembership) {
        throw new ApiError(409, "Membership status has changed");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedMembership,
            "Student suspended successfully"
        )
    );
});


export const reactivateStudent = asyncHandler(async (req, res) => {

    const { membershipId } = req.params;

    if (!mongoose.isObjectIdOrHexString(membershipId)) {
        throw new ApiError(400, "Invalid membership ID");
    }

    const membership = await Membership.findOne({
        _id: membershipId,
        collegeId: req.college._id,
        role: "student"
    });

    if (!membership) {
        throw new ApiError(404, "Student membership not found");
    }

    if (membership.status !== "suspended") {
        throw new ApiError(
            409,
            "Only suspended memberships can be reactivated"
        );
    }

    const student = await User.findById(membership.userId);

    if (!student || !student.isAccountEligible()) {
        throw new ApiError(
            403,
            "Student account is inactive or email is not verified"
        );
    }

    const updatedMembership = await Membership.findOneAndUpdate(
        {
            _id: membershipId,
            collegeId: req.college._id,
            role: "student",
            status: "suspended"
        },
        {
            $set: {
                status: "active"
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedMembership) {
        throw new ApiError(409, "Membership status has changed");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedMembership,
            "Student reactivated successfully"
        )
    );
});


export const getStaff = asyncHandler(async (req, res) => {

    const { role, status } = req.query;

    const allowedStatuses = [
        "pending",
        "active",
        "suspended",
        "rejected",
        "revoked"
    ];

    const filter = {
        collegeId: req.college._id,
        role: { $in: staffRoles }
    };

    if (role !== undefined) {

        if (!staffRoles.includes(role)) {
            throw new ApiError(400, "Invalid staff role");
        }

        filter.role = role;
    }

    if (status !== undefined) {

        if (!allowedStatuses.includes(status)) {
            throw new ApiError(400, "Invalid membership status");
        }

        filter.status = status;
    }

    const staff = await Membership.find(filter)
        .populate(
            "userId",
            "fullName email isEmailVerified isActive"
        )
        .sort({ createdAt: -1 });

    return res.status(200).json(
        new ApiResponse(
            200,
            staff,
            "Staff members fetched successfully"
        )
    );
});

export const suspendStaff = asyncHandler(async (req, res) => {

    const { membershipId } = req.params;

    if (!mongoose.isObjectIdOrHexString(membershipId)) {
        throw new ApiError(400, "Invalid membership ID");
    }

    const updatedMembership = await withTransaction(
        async (session) => {

            const membership = await Membership.findOne({
                _id: membershipId,
                collegeId: req.college._id,
                role: { $in: staffRoles }
            }).session(session);

            if (!membership) {
                throw new ApiError(
                    404,
                    "Staff membership not found"
                );
            }

            if (membership.status !== "active") {
                throw new ApiError(
                    409,
                    "Only active staff memberships can be suspended"
                );
            }


            // Check active maintenance for technicians

            if (membership.role === "technician") {

                await ensureTechnicianHasNoActiveMaintenance(
                    req.college._id,
                    membership._id,
                    session
                );
            }


            const updatedMembership =
                await Membership.findOneAndUpdate(
                    {
                        _id: membershipId,
                        collegeId: req.college._id,
                        role: { $in: staffRoles },
                        status: "active"
                    },
                    {
                        $set: {
                            status: "suspended"
                        }
                    },
                    {
                        new: true,
                        runValidators: true,
                        session
                    }
                );

            if (!updatedMembership) {
                throw new ApiError(
                    409,
                    "Membership status has changed"
                );
            }

            return updatedMembership;
        }
    );

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedMembership,
            "Staff member suspended successfully"
        )
    );
});

export const reactivateStaff = asyncHandler(async (req, res) => {

    const { membershipId } = req.params;

    if (!mongoose.isObjectIdOrHexString(membershipId)) {
        throw new ApiError(400, "Invalid membership ID");
    }

    const membership = await Membership.findOne({
        _id: membershipId,
        collegeId: req.college._id,
        role: { $in: staffRoles }
    });

    if (!membership) {
        throw new ApiError(404, "Staff membership not found");
    }

    if (membership.status !== "suspended") {
        throw new ApiError(
            409,
            "Only suspended staff memberships can be reactivated"
        );
    }

    const staff = await User.findById(membership.userId);

    if (!staff || !staff.isAccountEligible()) {
        throw new ApiError(
            403,
            "Staff account is inactive or email is not verified"
        );
    }

    const updatedMembership = await Membership.findOneAndUpdate(
        {
            _id: membershipId,
            collegeId: req.college._id,
            role: { $in: staffRoles },
            status: "suspended"
        },
        {
            $set: {
                status: "active"
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedMembership) {
        throw new ApiError(409, "Membership status has changed");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedMembership,
            "Staff member reactivated successfully"
        )
    );
});

