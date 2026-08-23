/** Review logic validates ratings, prevents duplicates, and maintains product aggregates. */
import mongoose from "mongoose";
import ReviewModel from "../schema/Review.model";
import SupplementModel from "../schema/Supplement.model";
import AppError, { HttpCode } from "../libs/Errors";

class ReviewService {
  async create(member: string, supplement: string, rating: number, comment: string) {
    // Ratings must be whole numbers from one to five and comments cannot be blank.
    if (!mongoose.isValidObjectId(supplement) || !Number.isInteger(rating) || rating < 1 || rating > 5 || !comment?.trim())
      throw new AppError(HttpCode.BAD_REQUEST, "Supplement, integer rating from 1 to 5, and comment are required");
    try {
      const review = await ReviewModel.create({ member, supplement, rating, comment });
      // Keep the supplement's summary fields synchronized for fast catalog queries.
      await this.updateRating(supplement);
      return review.populate("member", "memberNick memberImage");
    } catch (error) {
      // A compound unique index allows one review per member/product pair.
      if ((error as { code?: number }).code === 11000) throw new AppError(HttpCode.CONFLICT, "You already reviewed this supplement");
      throw error;
    }
  }
  getBySupplement(supplement: string) { return ReviewModel.find({ supplement }).populate("member", "memberNick memberImage").sort({ createdAt: -1 }); }
  private async updateRating(supplement: string) {
    // MongoDB computes the average and count across all reviews for this product.
    const [stats] = await ReviewModel.aggregate([{ $match: { supplement: new mongoose.Types.ObjectId(supplement) } }, { $group: { _id: null, rating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } }]);
    // Denormalized summary fields avoid running an aggregation for every product card.
    await SupplementModel.findByIdAndUpdate(supplement, { rating: stats?.rating || 0, reviewCount: stats?.reviewCount || 0 });
  }
}
export default ReviewService;
