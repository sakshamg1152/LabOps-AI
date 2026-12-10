
import mongoose from "mongoose";
import ApiResponse from "../utils/ApiResponse.js";

export const getHealth = (req, res) => {
    const databaseConnected =
        mongoose.connection.readyState === 1;

    const statusCode = databaseConnected ? 200 : 503;

    const data = {
        server: "running",
        database: databaseConnected
            ? "connected"
            : "unavailable",
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    };

    const message = databaseConnected
        ? "LabOps AI Backend is healthy"
        : "Database is unavailable";

    return res.status(statusCode).json(
        new ApiResponse(statusCode, data, message)
    );
};
