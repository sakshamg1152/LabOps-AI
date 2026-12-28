import express from "express";

import {
    createMaintenanceTask,
    getMaintenanceTasks,
    getMaintenanceTaskDetails,
    getEligibleFaultReports,
    getEligibleTechnicians,
    assignTechnician,
    reassignTechnician,
    getMyMaintenanceTasks,
    getMyMaintenanceTaskDetails,
    startMaintenanceTask,
    blockMaintenanceTask,
    resumeMaintenanceTask,
    submitMaintenanceTask,
    approveMaintenanceTask,
    returnMaintenanceTask,
    cancelMaintenanceTask
} from "../controllers/maintenance.controller.js";

import {
    verifyJWT
} from "../middleware/auth.middleware.js";

import {
    authorizeRoles
} from "../middleware/role.middleware.js";

const router = express.Router();

router.use(verifyJWT);

// ================================
// Technician routes
// ================================

router.get(
    "/my-tasks",
    authorizeRoles("technician"),
    getMyMaintenanceTasks
);

router.get(
    "/my-tasks/:taskId",
    authorizeRoles("technician"),
    getMyMaintenanceTaskDetails
);

router.patch(
    "/my-tasks/:taskId/start",
    authorizeRoles("technician"),
    startMaintenanceTask
);

router.patch(
    "/my-tasks/:taskId/block",
    authorizeRoles("technician"),
    blockMaintenanceTask
);

router.patch(
    "/my-tasks/:taskId/resume",
    authorizeRoles("technician"),
    resumeMaintenanceTask
);

router.patch(
    "/my-tasks/:taskId/submit",
    authorizeRoles("technician"),
    submitMaintenanceTask
);

// ================================
// Administrator routes
// ================================

router.use(authorizeRoles("administrator"));

router.post(
    "/",
    createMaintenanceTask
);

router.get(
    "/",
    getMaintenanceTasks
);

router.get(
    "/technicians",
    getEligibleTechnicians
);

router.get(
    "/equipment/:equipmentId/eligible-faults",
    getEligibleFaultReports
);

router.patch(
    "/:taskId/assign",
    assignTechnician
);

router.patch(
    "/:taskId/reassign",
    reassignTechnician
);

router.patch(
    "/:taskId/approve",
    approveMaintenanceTask
);

router.patch(
    "/:taskId/return",
    returnMaintenanceTask
);

router.patch(
    "/:taskId/cancel",
    cancelMaintenanceTask
);

router.get(
    "/:taskId",
    getMaintenanceTaskDetails
);

export default router;