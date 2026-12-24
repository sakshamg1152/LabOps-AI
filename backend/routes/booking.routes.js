import express from "express";

import {
    createBooking,
    getBookableLaboratories,
    getBookingAvailability,
    getMyBookings,
    getLaboratoryBookings,
    cancelBooking,
    approveBooking,
    rejectBooking
} from "../controllers/booking.controller.js";

import {
    verifyJWT
} from "../middleware/auth.middleware.js";

import {
    authorizeRoles
} from "../middleware/role.middleware.js";

import {
    verifyLaboratoryAccess
} from "../middleware/laboratoryAccess.middleware.js";

const router = express.Router();

router.use(verifyJWT);


// Student and Faculty routes

router.get(
    "/laboratories",
    authorizeRoles("student", "faculty"),
    getBookableLaboratories
);

router.get(
    "/availability",
    authorizeRoles("student", "faculty"),
    getBookingAvailability
);

router.post(
    "/",
    authorizeRoles("student", "faculty"),
    createBooking
);

router.get(
    "/my-bookings",
    authorizeRoles("student", "faculty"),
    getMyBookings
);

router.patch(
    "/:bookingId/cancel",
    authorizeRoles("student", "faculty"),
    cancelBooking
);


// Lab Assistant routes

router.get(
    "/laboratories/:laboratoryId",
    authorizeRoles("lab_assistant"),
    verifyLaboratoryAccess,
    getLaboratoryBookings
);

router.patch(
    "/laboratories/:laboratoryId/:bookingId/approve",
    authorizeRoles("lab_assistant"),
    verifyLaboratoryAccess,
    approveBooking
);

router.patch(
    "/laboratories/:laboratoryId/:bookingId/reject",
    authorizeRoles("lab_assistant"),
    verifyLaboratoryAccess,
    rejectBooking
);

export default router;