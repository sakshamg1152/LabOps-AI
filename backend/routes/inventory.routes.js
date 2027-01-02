import { Router } from "express";
import {
    createInventoryItem,
    getInventoryItems,
    getInventoryItem,
    updateInventoryItem,
    deactivateInventoryItem,
    reactivateInventoryItem,
    getLowStockItems
} from "../controllers/inventory.controller.js";

const router = Router();

router.post("/", createInventoryItem);

router.get("/", getInventoryItems);

router.get("/low-stock", getLowStockItems);

router.get("/:itemId", getInventoryItem);

router.patch("/:itemId", updateInventoryItem);

router.patch("/:itemId/deactivate", deactivateInventoryItem);

router.patch("/:itemId/reactivate", reactivateInventoryItem);

export default router;