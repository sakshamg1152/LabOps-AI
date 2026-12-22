import express from "express";

import {
    createLaboratory,
    getLaboratories,
    updateLaboratory,
    deactivateLaboratory,
    reactivateLaboratory,
    assignLabAssistant,
    removeLabAssistant
} from "../controllers/laboratory.controller.js";

import { verifyJWT } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = express.Router();

// Authentication and authorization
router.use(verifyJWT);
router.use(authorizeRoles("administrator"));

// Laboratory management
router.post("/", createLaboratory);
router.get("/", getLaboratories);

router.patch("/:laboratoryId", updateLaboratory);

router.patch(
    "/:laboratoryId/deactivate",
    deactivateLaboratory
);

router.patch(
    "/:laboratoryId/reactivate",
    reactivateLaboratory
);

// Lab assistant management
router.post(
    "/:laboratoryId/assistants",
    assignLabAssistant
);

router.delete(
    "/:laboratoryId/assistants/:membershipId",
    removeLabAssistant
);

export default router;