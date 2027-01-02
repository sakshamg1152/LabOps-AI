import { Router } from "express";

import {
    createInventoryTransaction,
    getInventoryTransactions
} from "../controllers/inventoryTransaction.controller.js";

const router = Router();

router.post("/", createInventoryTransaction);

router.get("/:itemId", getInventoryTransactions);

export default router;