/** Supplement document plus optional embedded nutrition data for catalog/admin features. */
import mongoose, { Schema } from "mongoose";
import { SupplementStatus } from "../libs/enums/supplement.enum";

// Nutrition is embedded because it belongs exclusively to one supplement.
const nutritionSchema = new Schema({
  calories: { type: Number, min: 0 }, protein: { type: Number, min: 0 },
  carbohydrates: { type: Number, min: 0 }, fat: { type: Number, min: 0 },
  sugar: { type: Number, min: 0 }, sodium: { type: Number, min: 0 },
}, { _id: false });

const supplementSchema = new Schema({
  name: { type: String, required: true, trim: true },
  brand: { type: String, required: true, trim: true },
  category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
  description: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  discountPrice: { type: Number, min: 0 },
  stock: { type: Number, required: true, min: 0, default: 0 },
  status: { type: String, enum: SupplementStatus, default: SupplementStatus.ACTIVE },
  images: { type: [String], default: [] }, ingredients: { type: [String], default: [] },
  servingSize: { type: String, default: "" }, servingsPerContainer: { type: Number, min: 0 },
  benefits: { type: [String], default: [] }, warnings: { type: [String], default: [] },
  halalCertified: { type: Boolean, default: false }, certifications: { type: [String], default: [] },
  nutrition: { type: nutritionSchema }, rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0, min: 0 },
  likes: { type: Number, default: 0, min: 0 },
  views: { type: Number, default: 0, min: 0 },
}, { timestamps: true, versionKey: false });

// Text search supports catalog queries; compound uniqueness avoids duplicate products.
supplementSchema.index({ name: "text", brand: "text", description: "text" });
supplementSchema.index({ name: 1, brand: 1 }, { unique: true });
export default mongoose.model("Supplement", supplementSchema);
