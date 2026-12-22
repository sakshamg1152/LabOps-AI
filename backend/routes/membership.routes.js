import express from "express";

import {
    getStudents,
    approveStudent,
    rejectStudent,
    suspendStudent,
    reactivateStudent,
    getStaff,
    suspendStaff,
    reactivateStaff
} from "../controllers/membership.controller.js";

import { verifyJWT } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = express.Router();

router.use(verifyJWT);
router.use(authorizeRoles("administrator"));

// Student management routes

router.get("/students", getStudents);

router.patch("/students/:membershipId/approve", approveStudent);

router.patch("/students/:membershipId/reject", rejectStudent);

router.patch("/students/:membershipId/suspend", suspendStudent);

router.patch("/students/:membershipId/reactivate", reactivateStudent);

// Staff management routes

router.get("/staff", getStaff);

router.patch("/staff/:membershipId/suspend", suspendStaff);

router.patch("/staff/:membershipId/reactivate", reactivateStaff);

export default router;