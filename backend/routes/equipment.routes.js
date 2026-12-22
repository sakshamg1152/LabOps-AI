import express from "express";

import {
    createEquipment,
    getEquipment,
    updateEquipment,
    allocateEquipment,
    unallocateEquipment,
    updateEquipmentStatus,
    retireEquipment,
    generateEquipmentQR,
    getEquipmentByQR
} from "../controllers/equipment.controller.js";

import { verifyJWT } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = express.Router();

// Authentication for all equipment routes
router.use(verifyJWT);

// QR identification for all authenticated roles
router.get(
    "/scan/:qrToken",
    authorizeRoles(
        "administrator",
        "student",
        "faculty",
        "lab_assistant",
        "technician"
    ),
    getEquipmentByQR
);

// Administrator-only routes
router.use(authorizeRoles("administrator"));

// Equipment management
router.post("/", createEquipment);
router.get("/", getEquipment);

router.patch("/:equipmentId", updateEquipment);

// Laboratory allocation
router.patch("/:equipmentId/allocate", allocateEquipment);
router.patch("/:equipmentId/unallocate", unallocateEquipment);

// Status management
router.patch("/:equipmentId/status", updateEquipmentStatus);
router.patch("/:equipmentId/retire", retireEquipment);

// QR generation
router.get("/:equipmentId/qr", generateEquipmentQR);

export default router;