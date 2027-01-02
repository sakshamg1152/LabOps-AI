
import express from "express";
import cors from "cors";

import healthRoutes from "./routes/health.routes.js";
import testRoutes from "./routes/test.routes.js";
import authRoutes from "./routes/auth.routes.js";
import cookieParser from "cookie-parser";
import { verifyOrigin } from "./middleware/origin.middleware.js";
import membershipRoutes from "./routes/membership.routes.js";
import invitationRoutes from "./routes/invitation.routes.js";
import laboratoryRoutes from "./routes/laboratory.routes.js";
import equipmentRoutes from "./routes/equipment.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import collegeRoutes from "./routes/college.routes.js";
import labAssistantRoutes from "./routes/labAssistant.routes.js";
import faultReportRoutes from "./routes/faultReport.routes.js";
import bookingRoutes from "./routes/booking.routes.js";
import inspectionRoutes from "./routes/inspection.routes.js";
import maintenanceRoutes from "./routes/maintenance.routes.js";
import inventoryRoutes from "./routes/inventory.routes.js";
import inventoryTransactionRoutes from "./routes/inventoryTransaction.routes.js";
import sparePartRequestRoutes from "./routes/sparePartRequest.routes.js";
import procurementRequestRoutes from "./routes/procurementRequest.routes.js";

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
app.use(cookieParser());
app.use(verifyOrigin);

// Root route
app.get("/", (req, res) => {
    res.send("Welcome to LabOps AI Backend");
});

// API routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/memberships", membershipRoutes);
app.use("/api/invitations", invitationRoutes);
app.use("/api/laboratories", laboratoryRoutes);
app.use("/api/equipment", equipmentRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/colleges", collegeRoutes);
app.use("/api/lab-assistant", labAssistantRoutes);
app.use("/api/fault-reports", faultReportRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/inspections", inspectionRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use(
    "/api/inventory/transactions",
    inventoryTransactionRoutes
);
app.use(
    "/api/spare-part-requests",
    sparePartRequestRoutes
);
app.use(
    "/api/procurement-requests",
    procurementRequestRoutes
);


// Temporary development routes
if (process.env.NODE_ENV === "development") {
    app.use("/api/test", testRoutes);
}

// Global 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

export default app;