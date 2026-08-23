/** Reviews enforce rating rules and one review per member/product pair. */
import mongoose, { Schema } from "mongoose";

const reviewSchema = new Schema({
  member: { type: Schema.Types.ObjectId, ref: "Member", required: true },
  supplement: { type: Schema.Types.ObjectId, ref: "Supplement", required: true },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  comment: { type: String, required: true, trim: true, maxlength: 1000 },
}, { timestamps: true, versionKey: false });

// Compound uniqueness is enforced by MongoDB, not only frontend validation.
reviewSchema.index({ member: 1, supplement: 1 }, { unique: true });
export default mongoose.model("Review", reviewSchema);
