import { Router } from "express";

import {
    createProcurementRequest,
    getProcurementRequests,
    reviewProcurementRequest,
    receiveProcurementStock
} from "../controllers/procurementRequest.controller.js";

import { verifyJWT } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.use(verifyJWT);

// Lab Assistant → create procurement request
router.post(
    "/",
    authorizeRoles("lab_assistant"),
    createProcurementRequest
);

// Lab Assistant/Admin → view procurement requests
router.get(
    "/",
    authorizeRoles("lab_assistant", "administrator"),
    getProcurementRequests
);

// Administrator → approve/reject procurement request
router.patch(
    "/:requestId/review",
    authorizeRoles("administrator"),
    reviewProcurementRequest
);

// Administrator → receive purchased stock
router.patch(
    "/:requestId/receive",
    authorizeRoles("administrator"),
    receiveProcurementStock
);

export default router;