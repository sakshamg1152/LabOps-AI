import express from "express";

import {
    testData,
    testServerError
} from "../controllers/test.controller.js";

const router = express.Router();

router.post("/", testData);

router.get("/error", testServerError);

export default router;