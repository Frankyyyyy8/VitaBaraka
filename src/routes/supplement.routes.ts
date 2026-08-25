/** Public catalog reads and administrator-protected catalog mutations. */
import { Router } from "express";
import * as controller from "../controllers/supplement.controller";
import { optionalAuth, requireAdmin, verifyAuth } from "../middleware/auth.middleware";
import uploader from "../libs/utils/uploader";
const router = Router();
router.get("/", controller.list);
router.get("/:id", optionalAuth, controller.detail);
router.put("/:id/like", verifyAuth, controller.setLike);
router.post("/", verifyAuth, requireAdmin, uploader("supplements").array("images", 5), controller.create);
router.patch("/:id", verifyAuth, requireAdmin, uploader("supplements").array("images", 5), controller.update);
router.delete("/:id", verifyAuth, requireAdmin, controller.deactivate);
export default router;
