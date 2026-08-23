/** Nested review routes use mergeParams to receive :supplementId from the parent router. */
import { Router } from "express";
import { createReview, listReviews } from "../controllers/review.controller";
import { verifyAuth } from "../middleware/auth.middleware";
const router = Router({ mergeParams: true });
router.get("/", listReviews);
router.post("/", verifyAuth, createReview);
export default router;
