import ApiError from "../utils/ApiError.js";

export const authorizeRoles = (...allowedRoles) => {

    return (req, res, next) => {

        if (!req.user || !req.membership || !req.college) {
            return next(
                new ApiError(401, "Authentication required")
            );
        }

        if (!req.membership.hasRole(...allowedRoles)) {
            return next(
                new ApiError(
                    403,
                    "You do not have permission to perform this action"
                )
            );
        }

        next();
    };
};