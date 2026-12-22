import express from "express";
import rateLimit from "express-rate-limit";

import {
    registerAdmin,
    registerStudent,
    registerStaff,
    verifyEmail,
    resendVerification,
    login,
    logout,
    getCurrentUser
} from "../controllers/auth.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        statusCode: 429,
        success: false,
        message: "Too many requests. Please try again later."
    }
});

router.post("/logout", logout);

router.get("/me", verifyJWT, getCurrentUser);

router.use(authLimiter);

router.post("/register/admin", registerAdmin);

router.post("/register/student", registerStudent);

router.post("/register/staff", registerStaff);

router.post("/verify-email", verifyEmail);

router.post("/resend-verification", resendVerification);

router.post("/login", login);

export default router;