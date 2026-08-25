/** Order URL map; every route requires a verified member, with extra admin guards where needed. */
import { Router } from "express";
import * as controller from "../controllers/order.controller";
import { requireAdmin, verifyAuth } from "../middleware/auth.middleware";
const router = Router();
// Every order operation requires an authenticated member identity.
router.use(verifyAuth);
// Checkout accepts only product IDs, quantities, and an address; price is server-owned.
router.post("/", controller.createOrder);
// Static paths must stay before `/:id` so Express does not treat "mine" as an ID.
router.get("/mine", controller.myOrders);
// Administrator endpoints add role authorization on top of normal authentication.
router.get("/admin/all", requireAdmin, controller.allOrders);
// Customer cancellation and history removal are deliberately separate operations.
router.post("/:id/cancel", controller.cancelOrder);
router.delete("/:id", controller.removeOrder);
// Only administrators may advance fulfilment status.
router.patch("/:id/status", requireAdmin, controller.updateOrderStatus);
// The service enforces owner-only access unless the authenticated caller is an admin.
router.get("/:id", controller.orderDetail);
export default router;
