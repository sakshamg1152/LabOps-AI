
import ApiError from "../utils/ApiError.js";

export const notFound = (req, res, next) => {
    next(
        new ApiError(
            404,
            `Route not found: ${req.method} ${req.path}`
        )
    );
};

export const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = 500;
    let message = "Internal Server Error";

    if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;

} else if (err.code === 11000) {
    statusCode = 409;
    message = "A record with these details already exists";

} else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Invalid document data";

} else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid data format";

} else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON request body";

} else if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body is too large";
}

    if (
        !Number.isInteger(statusCode) ||
        statusCode < 400 ||
        statusCode > 599
    ) {
        statusCode = 500;
        message = "Internal Server Error";
    }

    const response = {
        statusCode,
        success: false,
        message
    };

    if (
    process.env.NODE_ENV === "development" &&
    statusCode >= 500
) {
    response.stack = err.stack;
}

    if (statusCode >= 500) {
        console.error(err.name, err.stack);
    }

    return res.status(statusCode).json(response);
};