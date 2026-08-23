/** Authentication/profile URL map. Middleware is placed before protected controllers. */
import { Router } from "express";
import * as controller from "../controllers/member.controller";
import { verifyAuth } from "../middleware/auth.middleware";
import uploader from "../libs/utils/uploader";
const router = Router();
router.post("/signup", controller.signup);
router.post("/login", controller.login);
router.post("/logout", controller.logout);
router.get("/me", verifyAuth, controller.current);
router.patch(
  "/me",
  verifyAuth,
  uploader("members", {
    maxFileSize: 2 * 1024 * 1024,
    maxFiles: 1,
  }).single("memberImage"),
  controller.update,
);
router.delete("/me/image", verifyAuth, controller.removeImage);
router.patch("/me/password", verifyAuth, controller.changePassword);
export default router;
