import express from "express";

import {
    getAssignedLaboratories,
    getAssignedLaboratoryDetails,
    getLaboratoryEquipment,
    getLaboratoryEquipmentDetails,
    getLaboratoryEquipmentStats
} from "../controllers/labAssistant.controller.js";

import { verifyJWT } from "../middleware/auth.middleware.js";

import {
    authorizeRoles
} from "../middleware/role.middleware.js";

import {
    verifyLaboratoryAccess
} from "../middleware/laboratoryAccess.middleware.js";

const router = express.Router();

router.use(verifyJWT);

router.use(authorizeRoles("lab_assistant"));

router.get(
    "/laboratories",
    getAssignedLaboratories
);

router.get(
    "/laboratories/:laboratoryId",
    verifyLaboratoryAccess,
    getAssignedLaboratoryDetails
);

router.get(
    "/laboratories/:laboratoryId/equipment",
    verifyLaboratoryAccess,
    getLaboratoryEquipment
);

router.get(
    "/laboratories/:laboratoryId/equipment/stats",
    verifyLaboratoryAccess,
    getLaboratoryEquipmentStats
);

router.get(
    "/laboratories/:laboratoryId/equipment/:equipmentId",
    verifyLaboratoryAccess,
    getLaboratoryEquipmentDetails
);

export default router;