import mongoose from "mongoose";

import User from "../models/user.model.js";
import Membership from "../models/membership.model.js";
import College from "../models/college.model.js";

import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { verifyAccessToken } from "../utils/jwt.js";

export const verifyJWT = asyncHandler(
    async (req, res, next) => {

        const token = req.cookies?.accessToken;

        if (!token) {
            throw new ApiError(
                401,
                "Authentication required"
            );
        }

        let decodedToken;

        try {
            decodedToken = verifyAccessToken(token);
        } catch (error) {

            if (error.name === "TokenExpiredError") {
                throw new ApiError(
                    401,
                    "Session expired. Please log in again"
                );
            }

            if (
                error.name === "JsonWebTokenError" ||
                error.name === "NotBeforeError"
            ) {
                throw new ApiError(
                    401,
                    "Invalid access token"
                );
            }

            throw error;
        }

                if (
            !decodedToken ||
            typeof decodedToken !== "object" ||
            !mongoose.isObjectIdOrHexString(decodedToken.userId) ||
            !mongoose.isObjectIdOrHexString(decodedToken.collegeId) ||
            !mongoose.isObjectIdOrHexString(decodedToken.membershipId)
        ) {
            throw new ApiError(
                401,
                "Invalid token payload"
            );
        }

                const [user, membership, college] =
            await Promise.all([

                User.findById(decodedToken.userId),

                Membership.findOne({
                    _id: decodedToken.membershipId,
                    userId: decodedToken.userId,
                    collegeId: decodedToken.collegeId
                }),

                College.findById(decodedToken.collegeId)

            ]);


                    if (!user) {
            throw new ApiError(
                401,
                "Invalid authentication session"
            );
        }

        if (!user.isAccountEligible()) {
            throw new ApiError(
                403,
                "Your account is not eligible for access"
            );
        }

        if (!membership || !membership.isActiveMembership()) {
            throw new ApiError(
                403,
                "Your membership is not active"
            );
        }

        if (!college || !college.isOperational()) {
            throw new ApiError(
                403,
                "Your college is not operational"
            );
        }

        req.user = user;

        req.membership = membership;

        req.college = college;

        next();
    }
);