import express from "express";

import {
    getAdminDashboard
} from "../controllers/dashboard.controller.js";

import { verifyJWT } from "../middleware/auth.middleware.js";

import {
    authorizeRoles
} from "../middleware/role.middleware.js";

import {
    getAdminDashboard,
    getLabAssistantDashboard,
    getStudentDashboard,
    getFacultyDashboard
} from "../controllers/dashboard.controller.js";

const router = express.Router();

router.use(verifyJWT);

router.get(
    "/admin",
    authorizeRoles("administrator"),
    getAdminDashboard
);

router.get(
    "/lab-assistant",
    authorizeRoles("lab_assistant"),
    getLabAssistantDashboard
);

router.get(
    "/student",
    authorizeRoles("student"),
    getStudentDashboard
);

router.get(
    "/faculty",
    authorizeRoles("faculty"),
    getFacultyDashboard
);

export default router;