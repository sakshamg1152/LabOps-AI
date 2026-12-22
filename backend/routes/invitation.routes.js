import express from "express";

import {
    createInvitation,
    getInvitations,
    revokeInvitation
} from "../controllers/invitation.controller.js";

import { verifyJWT } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = express.Router();

router.use(verifyJWT);
router.use(authorizeRoles("administrator"));

router.post("/", createInvitation);

router.get("/", getInvitations);

router.patch("/:invitationId/revoke", revokeInvitation);

export default router;