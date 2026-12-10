import ApiResponse from "../utils/ApiResponse.js";

export const getHealth = (req, res) => {
    return res.status(200).json(
        new ApiResponse(
            200,
            {
                timestamp: new Date().toISOString()
            },
            "LabOps AI Backend is running"
        )
    );
};