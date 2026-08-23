/** Category URL map: everyone may read; only administrators may create. */
import { Router } from "express";
import {
  createCategory,
  listCategories,
} from "../controllers/category.controller";
import { requireAdmin, verifyAuth } from "../middleware/auth.middleware";
const router = Router();
router.get("/", listCategories);
router.post("/", verifyAuth, requireAdmin, createCategory);
export default router;
