
import express from "express";
import cors from "cors";

import healthRoutes from "./routes/health.routes.js";
import testRoutes from "./routes/test.routes.js";

import {
    notFound,
    errorHandler
} from "./middleware/error.middleware.js";

const app = express();

// Request logging middleware
app.use((req, res, next) => {
    console.log(
        `[${new Date().toISOString()}] ${req.method} ${req.path}`
    );

    next();
});

// CORS middleware
app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root route
app.get("/", (req, res) => {
    res.send("Welcome to LabOps AI Backend");
});

// API routes
app.use("/api/health", healthRoutes);

// Temporary development routes
if (process.env.NODE_ENV === "development") {
    app.use("/api/test", testRoutes);
}

// Global 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

export default app;