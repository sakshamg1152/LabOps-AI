import ApiError from "./ApiError.js";
import { validateString } from "./authValidation.js";

export const inspectionCategories = [
    "computer_functionality",
    "network_connectivity",
    "cleanliness",
    "peripheral_availability",
    "electrical_safety",
    "furniture_condition"
];

export const inspectionItemStatuses = [
    "satisfactory",
    "needs_attention",
    "unsatisfactory",
    "not_applicable"
];

export const inspectionTypes = [
    "routine",
    "follow_up",
    "special"
];

export const inspectionStatuses = [
    "satisfactory",
    "needs_attention",
    "unsatisfactory"
];

export const validateChecklist = (checklist) => {

    if (
        !Array.isArray(checklist) ||
        checklist.length !== inspectionCategories.length
    ) {
        throw new ApiError(
            400,
            "All inspection categories are required"
        );
    }

    const categories = new Set();
    const validatedChecklist = [];

    for (const item of checklist) {

        if (
            !item ||
            typeof item !== "object" ||
            Array.isArray(item)
        ) {
            throw new ApiError(400, "Invalid checklist item");
        }

        if (!inspectionCategories.includes(item.category)) {
            throw new ApiError(400, "Invalid inspection category");
        }

        if (categories.has(item.category)) {
            throw new ApiError(400, "Duplicate inspection category");
        }

        if (!inspectionItemStatuses.includes(item.status)) {
            throw new ApiError(400, "Invalid inspection item status");
        }

        categories.add(item.category);

        const remarks = validateString(
            item.remarks === undefined ? "" : item.remarks,
            "Inspection remarks",
            0,
            500
        );

        if (
            ["needs_attention", "unsatisfactory"].includes(item.status) &&
            remarks.length < 5
        ) {
            throw new ApiError(
                400,
                "Remarks are required for problematic checklist items"
            );
        }

        validatedChecklist.push({
            category: item.category,
            status: item.status,
            remarks
        });
    }

    if (
        validatedChecklist.every(
            item => item.status === "not_applicable"
        )
    ) {
        throw new ApiError(
            400,
            "At least one category must be applicable"
        );
    }

    return validatedChecklist;
};