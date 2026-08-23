/** Client REST routes grouped by visible business domain, following the Burak standard. */
import { Router } from "express";
import categoryRouter from "./routes/category.routes";
import memberRouter from "./routes/member.routes";
import orderRouter from "./routes/order.routes";
import reviewRouter from "./routes/review.routes";
import supplementRouter from "./routes/supplement.routes";

const router = Router();

/** MEMBER **/
router.use("/auth", memberRouter);
/** SUPPLEMENT **/
router.use("/supplements", supplementRouter);
/** CATEGORY **/
router.use("/categories", categoryRouter);
/** ORDER **/
router.use("/orders", orderRouter);
/** REVIEW **/
router.use("/supplements/:supplementId/reviews", reviewRouter);

export default router;
