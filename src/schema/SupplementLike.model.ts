import mongoose, { Schema } from "mongoose";

const supplementLikeSchema = new Schema({
  member: { type: Schema.Types.ObjectId, ref: "Member", required: true },
  supplement: { type: Schema.Types.ObjectId, ref: "Supplement", required: true },
}, { timestamps: true, versionKey: false });

// Database-level uniqueness makes repeated clicks and concurrent requests safe.
supplementLikeSchema.index({ member: 1, supplement: 1 }, { unique: true });
supplementLikeSchema.index({ supplement: 1, createdAt: -1 });
export default mongoose.model("SupplementLike", supplementLikeSchema);
