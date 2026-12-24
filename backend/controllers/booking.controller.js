import mongoose from "mongoose";

import Booking from "../models/booking.model.js";
import Laboratory from "../models/laboratory.model.js";
import College from "../models/college.model.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import withTransaction from "../utils/withTransaction.js";
import Membership from "../models/membership.model.js";
import User from "../models/user.model.js";

import {
    validateString,
    validateRequiredFields
} from "../utils/authValidation.js";

import {
    bookingTypes,
    bookingStatuses,
    validateBookingTime,
    validateBookingInterval
} from "../utils/bookingValidation.js";

import {
    checkBookingAvailability
} from "../services/booking.service.js";


const applyBookingFilters = (filter, query) => {

    const { status, bookingType, from, to } = query;

    if (status !== undefined) {

        if (!bookingStatuses.includes(status)) {
            throw new ApiError(400, "Invalid booking status");
        }

        filter.status = status;
    }

    if (bookingType !== undefined) {

        if (!bookingTypes.includes(bookingType)) {
            throw new ApiError(400, "Invalid booking type");
        }

        filter.bookingType = bookingType;
    }

    if (from !== undefined) {

        const fromDate = validateBookingTime(from, "From time");

        filter.endTime = { $gt: fromDate };
    }

    if (to !== undefined) {

        const toDate = validateBookingTime(to, "To time");

        filter.startTime = { $lt: toDate };
    }

    if (
        from !== undefined &&
        to !== undefined &&
        filter.endTime.$gt >= filter.startTime.$lt
    ) {
        throw new ApiError(400, "Invalid date range");
    }

    return filter;
};


export const createBooking = asyncHandler(
    async (req, res) => {

        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            throw new ApiError(400, "Invalid request body");
        }

        validateRequiredFields(req.body, [
            "laboratoryId",
            "bookingType",
            "purpose",
            "startTime",
            "endTime"
        ]);

        const { laboratoryId, bookingType } = req.body;

        if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
            throw new ApiError(400, "Invalid laboratory ID");
        }

        if (!bookingTypes.includes(bookingType)) {
            throw new ApiError(400, "Invalid booking type");
        }

        const role = req.membership.role;

        if (!["student", "faculty"].includes(role)) {
            throw new ApiError(403, "Booking is not allowed");
        }

        if (
            role === "student" &&
            bookingType === "full_lab"
        ) {
            throw new ApiError(
                403,
                "Students cannot reserve an entire laboratory"
            );
        }

        const purpose = validateString(
            req.body.purpose,
            "Booking purpose",
            5,
            500
        );

        const startTime = validateBookingTime(
            req.body.startTime,
            "Start time"
        );

        const endTime = validateBookingTime(
            req.body.endTime,
            "End time"
        );

        validateBookingInterval(startTime, endTime);

        const booking = await withTransaction(
            async (session) => {

                validateBookingInterval(startTime, endTime);

                // 1. Fetch current college policies

                const college = await College.findOne({
                    _id: req.college._id,
                    isActive: true,
                    verificationStatus: "verified"
                }).session(session);

                if (!college) {
                    throw new ApiError(
                        403,
                        "College is unavailable"
                    );
                }

                if (
                    role === "student" &&
                    !college.settings.studentBookingEnabled
                ) {
                    throw new ApiError(
                        403,
                        "Student bookings are disabled"
                    );
                }

                // 2. Acquire laboratory write conflict protection

                const laboratory =
                    await Laboratory.findOneAndUpdate(
                        {
                            _id: laboratoryId,
                            collegeId: req.college._id,
                            isActive: true
                        },
                        {
                            $inc: {
                                bookingVersion: 1
                            }
                        },
                        {
                            new: true,
                            session
                        }
                    );

                if (!laboratory) {
                    throw new ApiError(
                        404,
                        "Active laboratory not found"
                    );
                }

                // 3. Determine required seats

                const seatsRequired =
                    bookingType === "individual"
                        ? 1
                        : laboratory.capacity;

                // 4. Check availability

                const isAvailable =
                    await checkBookingAvailability({
                        collegeId: req.college._id,
                        laboratoryId: laboratory._id,
                        capacity: laboratory.capacity,
                        bookingType,
                        seatsRequired,
                        startTime,
                        endTime,
                        session
                    });

                if (!isAvailable) {
                    throw new ApiError(
                        409,
                        "Laboratory is unavailable for this time slot"
                    );
                }

                // 5. Determine booking status

                const status =
                    college.settings.bookingApprovalRequired
                        ? "pending"
                        : "approved";

                // 6. Create booking

                const newBooking = new Booking({
                    collegeId: req.college._id,
                    laboratoryId: laboratory._id,
                    bookedBy: req.membership._id,
                    bookingType,
                    seatsRequired,
                    purpose,
                    startTime,
                    endTime,
                    status
                });

                await newBooking.save({ session });

                return newBooking;
            }
        );

        return res.status(201).json(
            new ApiResponse(
                201,
                booking,
                booking.status === "approved"
                    ? "Booking confirmed successfully"
                    : "Booking request submitted for approval"
            )
        );
    }
);


export const getBookableLaboratories = asyncHandler(
    async (req, res) => {

        const laboratories = await Laboratory.find({
            collegeId: req.college._id,
            isActive: true
        })
            .select("name code department location type capacity")
            .sort({ name: 1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    laboratories,
                    timezone: req.college.settings.timezone,
                    studentBookingEnabled:
                        req.college.settings.studentBookingEnabled,
                    bookingApprovalRequired:
                        req.college.settings.bookingApprovalRequired
                },
                "Bookable laboratories fetched successfully"
            )
        );
    }
);



export const getBookingAvailability = asyncHandler(
    async (req, res) => {

        const {
            laboratoryId,
            bookingType
        } = req.query;

        if (!mongoose.isObjectIdOrHexString(laboratoryId)) {
            throw new ApiError(400, "Invalid laboratory ID");
        }

        if (!bookingTypes.includes(bookingType)) {
            throw new ApiError(400, "Invalid booking type");
        }

        if (req.membership.role === "student") {

            if (!req.college.settings.studentBookingEnabled) {
                throw new ApiError(
                    403,
                    "Student bookings are disabled"
                );
            }

            if (bookingType === "full_lab") {
                throw new ApiError(
                    403,
                    "Students cannot reserve an entire laboratory"
                );
            }
        }

        const startTime = validateBookingTime(
            req.query.startTime,
            "Start time"
        );

        const endTime = validateBookingTime(
            req.query.endTime,
            "End time"
        );

        validateBookingInterval(startTime, endTime);

        const laboratory = await Laboratory.findOne({
            _id: laboratoryId,
            collegeId: req.college._id,
            isActive: true
        });

        if (!laboratory) {
            throw new ApiError(404, "Active laboratory not found");
        }

        const seatsRequired =
            bookingType === "individual"
                ? 1
                : laboratory.capacity;

        const isAvailable = await checkBookingAvailability({
            collegeId: req.college._id,
            laboratoryId: laboratory._id,
            capacity: laboratory.capacity,
            bookingType,
            seatsRequired,
            startTime,
            endTime
        });

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    laboratoryId: laboratory._id,
                    capacity: laboratory.capacity,
                    bookingType,
                    seatsRequired,
                    startTime,
                    endTime,
                    isAvailable
                },
                isAvailable
                    ? "Requested time slot is available"
                    : "Requested time slot is unavailable"
            )
        );
    }
);


export const getMyBookings = asyncHandler(
    async (req, res) => {

        const filter = applyBookingFilters(
            {
                collegeId: req.college._id,
                bookedBy: req.membership._id
            },
            req.query
        );

        const bookings = await Booking.find(filter)

            .populate({
                path: "laboratoryId",
                match: { collegeId: req.college._id },
                select: "name code department location capacity"
            })

            .sort({ startTime: -1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                bookings,
                "Your bookings fetched successfully"
            )
        );
    }
);

export const getLaboratoryBookings = asyncHandler(
    async (req, res) => {

        const filter = applyBookingFilters(
            {
                collegeId: req.college._id,
                laboratoryId: req.laboratory._id
            },
            req.query
        );

        const bookings = await Booking.find(filter)

            .populate({
                path: "bookedBy",
                match: { collegeId: req.college._id },
                select: "userId role department",
                populate: {
                    path: "userId",
                    select: "fullName"
                }
            })

            .sort({ startTime: 1 });

        return res.status(200).json(
            new ApiResponse(
                200,
                bookings,
                "Laboratory bookings fetched successfully"
            )
        );
    }
);

export const cancelBooking = asyncHandler(
    async (req, res) => {

        const { bookingId } = req.params;

        if (!mongoose.isObjectIdOrHexString(bookingId)) {
            throw new ApiError(400, "Invalid booking ID");
        }

        const cancellationReason =
            req.body?.cancellationReason === undefined
                ? ""
                : validateString(
                    req.body.cancellationReason,
                    "Cancellation reason",
                    0,
                    500
                );

        const result = await withTransaction(
            async (session) => {

                const booking = await Booking.findOne({
                    _id: bookingId,
                    collegeId: req.college._id,
                    bookedBy: req.membership._id
                }).session(session);

                if (!booking) {
                    throw new ApiError(404, "Booking not found");
                }

                if (
                    !["pending", "approved"].includes(booking.status)
                ) {
                    throw new ApiError(
                        409,
                        "This booking cannot be cancelled"
                    );
                }

                // Coordinate with other reservation operations

                const laboratory =
                    await Laboratory.findOneAndUpdate(
                        {
                            _id: booking.laboratoryId,
                            collegeId: req.college._id
                        },
                        {
                            $inc: {
                                bookingVersion: 1
                            }
                        },
                        {
                            new: true,
                            session
                        }
                    );

                if (!laboratory) {
                    throw new ApiError(404, "Laboratory not found");
                }

                const now = new Date();

                if (booking.startTime <= now) {
                    throw new ApiError(
                        409,
                        "Booking has already started"
                    );
                }

                booking.status = "cancelled";

                booking.cancelledBy = req.membership._id;

                booking.cancelledAt = now;

                booking.cancellationReason = cancellationReason;

                await booking.save({ session });

                return booking;
            }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                result,
                "Booking cancelled successfully"
            )
        );
    }
);




export const approveBooking = asyncHandler(
    async (req, res) => {

        const { bookingId } = req.params;

        if (!mongoose.isObjectIdOrHexString(bookingId)) {
            throw new ApiError(400, "Invalid booking ID");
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

                // 1. Find the pending booking

                const booking = await Booking.findOne({
                    _id: bookingId,
                    collegeId: req.college._id,
                    laboratoryId: req.laboratory._id
                }).session(session);

                if (!booking) {
                    throw new ApiError(404, "Booking not found");
                }

                if (booking.status !== "pending") {
                    throw new ApiError(
                        409,
                        "Only pending bookings can be approved"
                    );
                }

                // 2. Check requesting membership

                const membership = await Membership.findOne({
                    _id: booking.bookedBy,
                    collegeId: req.college._id,
                    status: "active",
                    role: { $in: ["student", "faculty"] }
                }).session(session);

                if (!membership) {
                    throw new ApiError(
                        409,
                        "Requesting membership is no longer eligible"
                    );
                }

                const user = await User.findById(
                    membership.userId
                ).session(session);

                if (!user || !user.isAccountEligible()) {
                    throw new ApiError(
                        409,
                        "Requesting user is no longer eligible"
                    );
                }

                // 3. Check current college policies

                const college = await College.findOne({
                    _id: req.college._id,
                    isActive: true,
                    verificationStatus: "verified"
                }).session(session);

                if (!college) {
                    throw new ApiError(
                        403,
                        "College is unavailable"
                    );
                }

                if (membership.role === "student") {

                    if (!college.settings.studentBookingEnabled) {
                        throw new ApiError(
                            409,
                            "Student bookings are disabled"
                        );
                    }

                    if (booking.bookingType === "full_lab") {
                        throw new ApiError(
                            409,
                            "Students cannot reserve an entire laboratory"
                        );
                    }
                }

                // 4. Acquire laboratory write protection

                const laboratory =
                    await Laboratory.findOneAndUpdate(
                        {
                            _id: req.laboratory._id,
                            collegeId: req.college._id,
                            isActive: true,
                            assignedLabAssistants: req.membership._id
                        },
                        {
                            $inc: {
                                bookingVersion: 1
                            }
                        },
                        {
                            new: true,
                            session
                        }
                    );

                if (!laboratory) {
                    throw new ApiError(
                        409,
                        "Laboratory is no longer accessible"
                    );
                }

                // 5. Check booking time

                if (booking.startTime <= new Date()) {
                    throw new ApiError(
                        409,
                        "Booking start time has already passed"
                    );
                }

                // 6. Determine current required seats

                const seatsRequired =
                    booking.bookingType === "individual"
                        ? 1
                        : laboratory.capacity;

                // 7. Recheck availability

                const isAvailable =
                    await checkBookingAvailability({
                        collegeId: req.college._id,
                        laboratoryId: laboratory._id,
                        capacity: laboratory.capacity,
                        bookingType: booking.bookingType,
                        seatsRequired,
                        startTime: booking.startTime,
                        endTime: booking.endTime,
                        session
                    });

                if (!isAvailable) {
                    throw new ApiError(
                        409,
                        "Laboratory is unavailable for this time slot"
                    );
                }

                // 8. Approve booking

                booking.status = "approved";

                booking.seatsRequired = seatsRequired;

                booking.reviewedBy = req.membership._id;

                booking.reviewedAt = new Date();

                booking.reviewNotes = reviewNotes;

                await booking.save({ session });

                return booking;
            }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                result,
                "Booking approved successfully"
            )
        );
    }
);

export const rejectBooking = asyncHandler(
    async (req, res) => {

        const { bookingId } = req.params;

        if (!mongoose.isObjectIdOrHexString(bookingId)) {
            throw new ApiError(400, "Invalid booking ID");
        }

        const reviewNotes = validateString(
            req.body?.reviewNotes,
            "Rejection reason",
            5,
            1000
        );

        const booking = await Booking.findOneAndUpdate(
            {
                _id: bookingId,
                collegeId: req.college._id,
                laboratoryId: req.laboratory._id,
                status: "pending"
            },
            {
                $set: {
                    status: "rejected",
                    reviewedBy: req.membership._id,
                    reviewedAt: new Date(),
                    reviewNotes
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!booking) {
            throw new ApiError(
                409,
                "Booking not found or no longer pending"
            );
        }

        return res.status(200).json(
            new ApiResponse(
                200,
                booking,
                "Booking rejected successfully"
            )
        );
    }
);

