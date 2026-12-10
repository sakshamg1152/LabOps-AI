
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const testData = asyncHandler(async (req, res) => {
    const { name, department } = req.body || {};

    if (
        typeof name !== "string" ||
        typeof department !== "string" ||
        !name.trim() ||
        !department.trim()
    ) {
        throw new ApiError(
            400,
            "Valid name and department are required"
        );
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                name: name.trim(),
                department: department.trim()
            },
            "Data received successfully"
        )
    );
});

export const testServerError = asyncHandler(async (req, res) => {
    throw new Error("Simulated server error");
});