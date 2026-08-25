import mongoose, { Schema } from "mongoose";
import { ContentStatus } from "../libs/enums/content.enum";

const articleSchema = new Schema({
  title: { type: String, required: true, trim: true, minlength: 4, maxlength: 160 },
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
  excerpt: { type: String, required: true, trim: true, maxlength: 320 },
  content: { type: String, required: true, trim: true, minlength: 80 },
  category: { type: String, required: true, trim: true, maxlength: 60 },
  tags: { type: [String], default: [] },
  coverImage: { type: String, default: "" },
  featured: { type: Boolean, default: false },
  status: { type: String, enum: ContentStatus, default: ContentStatus.DRAFT, index: true },
  publishedAt: { type: Date },
  readingMinutes: { type: Number, min: 1, default: 1 },
  views: { type: Number, min: 0, default: 0 },
}, { timestamps: true, versionKey: false });

articleSchema.index({ status: 1, publishedAt: -1 });
articleSchema.index({ title: "text", excerpt: "text", content: "text", tags: "text" });
export default mongoose.model("Article", articleSchema);
