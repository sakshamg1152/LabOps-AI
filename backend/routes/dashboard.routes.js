import express from "express";

import {
    getAdminDashboard
} from "../controllers/dashboard.controller.js";

import { verifyJWT } from "../middleware/auth.middleware.js";

import {
    authorizeRoles
} from "../middleware/role.middleware.js";

const router = express.Router();

router.use(verifyJWT);

router.get(
    "/admin",
    authorizeRoles("administrator"),
    getAdminDashboard
);

export default router;