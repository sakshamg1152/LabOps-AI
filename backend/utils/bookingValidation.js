import ApiError from "./ApiError.js";

export const bookingTypes = [
    "individual",
    "full_lab"
];

export const bookingStatuses = [
    "pending",
    "approved",
    "rejected",
    "cancelled",
    "completed"
];

export const validateBookingTime = (value, fieldName) => {

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
    ) {
        throw new ApiError(
            400,
            `${fieldName} must be a valid UTC ISO timestamp`
        );
    }

    const date = new Date(value);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString() !== value
    ) {
        throw new ApiError(
            400,
            `Invalid ${fieldName}`
        );
    }

    return date;
};

export const validateBookingInterval = (
    startTime,
    endTime
) => {

    if (startTime <= new Date()) {
        throw new ApiError(
            400,
            "Booking must start in the future"
        );
    }

    if (endTime <= startTime) {
        throw new ApiError(
            400,
            "End time must be after start time"
        );
    }
};