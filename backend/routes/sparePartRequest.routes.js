import { Router } from "express";

import {
    createSparePartRequest,
    getSparePartRequests,
    getSparePartRequest
} from "../controllers/sparePartRequest.controller.js";
import {
    reviewSparePartRequest,
    issueSpareParts
} from "../controllers/sparePartRequest.controller.js";

const router = Router();

router.post("/", createSparePartRequest);
router.get("/", getSparePartRequests);
router.get("/:requestId", getSparePartRequest);
router.patch("/:requestId/review", reviewSparePartRequest);
router.patch("/:requestId/issue", issueSpareParts);

export default router;