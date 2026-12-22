import ApiError from "../utils/ApiError.js";

export const verifyOrigin = (req, res, next) => {

    const safeMethods = ["GET", "HEAD", "OPTIONS"];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    const origin = req.get("Origin");

    const allowedOrigin = new URL(
        process.env.CLIENT_URL
    ).origin;

    if (origin !== allowedOrigin) {
        return next(
            new ApiError(403, "Request origin is not allowed")
        );
    }

    next();
};