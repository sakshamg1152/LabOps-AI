import express from "express";

import {
    createInspection,
    getLaboratoryInspections,
    getInspectionDetails,
    getMyInspections
} from "../controllers/inspection.controller.js";

import {
    verifyJWT
} from "../middleware/auth.middleware.js";

import {
    authorizeRoles
} from "../middleware/role.middleware.js";

import {
    verifyLaboratoryAccess
} from "../middleware/laboratoryAccess.middleware.js";

const router = express.Router();

router.use(verifyJWT);

router.use(authorizeRoles("lab_assistant"));


// Personal inspection history

router.get(
    "/my-inspections",
    getMyInspections
);


// Laboratory inspection routes

router.post(
    "/laboratories/:laboratoryId",
    verifyLaboratoryAccess,
    createInspection
);

router.get(
    "/laboratories/:laboratoryId",
    verifyLaboratoryAccess,
    getLaboratoryInspections
);

router.get(
    "/laboratories/:laboratoryId/:inspectionId",
    verifyLaboratoryAccess,
    getInspectionDetails
);

export default router;

