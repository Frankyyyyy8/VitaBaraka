/** Order URL map; every route requires a verified member, with extra admin guards where needed. */
import { Router } from "express";
import * as controller from "../controllers/order.controller";
import { requireAdmin, verifyAuth } from "../middleware/auth.middleware";
const router = Router();
router.use(verifyAuth);
router.post("/", controller.createOrder);
router.get("/mine", controller.myOrders);
router.get("/admin/all", requireAdmin, controller.allOrders);
router.patch("/:id/status", requireAdmin, controller.updateOrderStatus);
router.get("/:id", controller.orderDetail);
export default router;
