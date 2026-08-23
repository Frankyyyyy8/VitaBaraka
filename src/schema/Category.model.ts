/** Categories are reusable documents referenced by many supplements. */
import mongoose, { Schema } from "mongoose";

const categorySchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String, default: "", trim: true },
  active: { type: Boolean, default: true },
}, { timestamps: true, versionKey: false });

export default mongoose.model("Category", categorySchema);
