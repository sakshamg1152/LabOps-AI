import express from "express";

import {
    getCollegeProfile,
    updateCollegeProfile,
    updateCollegeSettings
} from "../controllers/college.controller.js";

import { verifyJWT } from "../middleware/auth.middleware.js";

import {
    authorizeRoles
} from "../middleware/role.middleware.js";

const router = express.Router();

router.use(verifyJWT);

router.use(authorizeRoles("administrator"));

router.get("/profile", getCollegeProfile);

router.patch("/profile", updateCollegeProfile);

router.patch("/settings", updateCollegeSettings);

export default router;