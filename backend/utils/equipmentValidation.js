import ApiError from "./ApiError.js";

import {
    validateString
} from "./authValidation.js";

export const equipmentCategories = [
    "computer",
    "monitor",
    "keyboard",
    "mouse",
    "printer",
    "router",
    "switch",
    "projector",
    "ups",
    "other"
];

export const equipmentConditions = [
    "excellent",
    "good",
    "fair",
    "poor"
];

export const equipmentStatuses = [
    "operational",
    "faulty",
    "under_maintenance",
    "retired"
];

export const validateAssetCode = (value) => {

    const code = validateString(
        value, "Asset code", 1, 50
    ).toUpperCase();

    if (!/^[A-Z0-9-]+$/.test(code)) {
        throw new ApiError(400, "Invalid asset code");
    }

    return code;
};

export const validateSpecifications = (value) => {

    if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new ApiError(400, "Invalid specifications");
    }

    const entries = Object.entries(value);

    if (entries.length > 30) {
        throw new ApiError(400, "Maximum 30 specifications allowed");
    }

    const specifications = {};

    for (const [key, val] of entries) {

        if (
            !/^[a-zA-Z][a-zA-Z0-9_ -]{0,49}$/.test(key) ||
            ["constructor", "prototype", "__proto__"].includes(key)
        ) {
            throw new ApiError(400, "Invalid specification key");
        }

        specifications[key] = validateString(
            val, key, 1, 200
        );
    }

    return specifications;
};

export const validateEquipmentDate = (value, fieldName) => {

    if (value === null) {
        return null;
    }

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        throw new ApiError(400, `Invalid ${fieldName}`);
    }

    const date = new Date(value);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
    ) {
        throw new ApiError(400, `Invalid ${fieldName}`);
    }

    return date;
};

export const validatePurchaseCost = (value) => {

    if (value === null) {
        return null;
    }

    if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0
    ) {
        throw new ApiError(400, "Invalid purchase cost");
    }

    return value;
};

export const allowedStatusTransitions = {
    operational: ["faulty"],
    faulty: ["under_maintenance"],
    under_maintenance: ["operational", "faulty"],
    retired: []
};