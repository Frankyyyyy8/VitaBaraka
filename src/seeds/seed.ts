/** Repeatable development seed that upserts demo categories, products, and images. */
import mongoose from "mongoose";
import { config } from "../libs/config";
import CategoryModel from "../schema/Category.model";
import SupplementModel from "../schema/Supplement.model";

const categoryDescriptions: Record<string, string> = {
  Protein: "Protein powders for daily nutrition and training.", Vitamins: "Essential vitamin supplements.",
  Minerals: "Essential dietary minerals.", "Omega-3": "Essential fatty-acid products.", Creatine: "Creatine performance support.",
  "Gut Health": "Digestive and microbiome support.", "Sports Nutrition": "Hydration and exercise nutrition.", Wellness: "General wellness formulas.",
};

const products = [
  ["Pure Whey Isolate", "Baraka Labs", "Protein", 42.9, 45, true, ["Whey protein isolate", "Sunflower lecithin"], "Fast-digesting protein with a clean ingredient list."],
  ["Plant Protein Blend", "Green Peak", "Protein", 34.5, 38, true, ["Pea protein", "Brown rice protein"], "Balanced vegan protein blend with a smooth texture."],
  ["Creatine Monohydrate", "Peak Forge", "Creatine", 24.9, 70, true, ["Micronized creatine monohydrate"], "Simple daily creatine for strength training support."],
  ["Omega-3 Fish Oil", "Blue Current", "Omega-3", 21.5, 55, true, ["Fish oil", "Gelatin", "Glycerin"], "Purified EPA and DHA in easy-to-take softgels."],
  ["Vitamin D3", "Sunwise", "Vitamins", 12.9, 90, true, ["Vitamin D3", "Olive oil"], "Daily vitamin D3 for bone and immune health."],
  ["Vitamin C", "Citrus Way", "Vitamins", 13.5, 75, true, ["Ascorbic acid", "Rose hip powder"], "Everyday antioxidant and immune support."],
  ["Magnesium Glycinate", "Quiet Mineral", "Minerals", 19.9, 42, true, ["Magnesium bisglycinate"], "Gentle magnesium intended for evening routines."],
  ["Zinc Balance", "Core Element", "Minerals", 11.9, 61, true, ["Zinc picolinate", "Copper gluconate"], "Balanced zinc with a small amount of copper."],
  ["Vitamin B12", "Bright Day", "Vitamins", 10.5, 84, true, ["Methylcobalamin"], "Convenient B12 tablets for daily nutrition."],
  ["Daily Multivitamin", "Whole Routine", "Vitamins", 26.9, 48, true, ["Vitamin and mineral blend"], "A practical once-daily vitamin and mineral formula."],
  ["Probiotic Complex", "Inner Garden", "Gut Health", 29.5, 33, false, ["Probiotic culture blend", "Inulin"], "Shelf-stable probiotic and prebiotic combination."],
  ["Collagen Peptides", "Kindred Nutrition", "Wellness", 31.9, 40, true, ["Hydrolyzed bovine collagen peptides"], "Unflavored collagen peptides that mix easily."],
  ["Electrolyte Mix", "Flow State", "Sports Nutrition", 18.9, 67, true, ["Sodium citrate", "Potassium citrate", "Magnesium citrate"], "Lightly flavored hydration support without added sugar."],
  ["Fiber Complex", "Daily Root", "Gut Health", 17.5, 37, true, ["Psyllium husk", "Acacia fiber"], "Soluble-fiber blend for a balanced daily routine."],
  ["Curcumin Plus", "Golden Path", "Wellness", 23.9, 29, true, ["Curcumin extract", "Black pepper extract"], "Concentrated turmeric extract with black pepper."],
] as const;

async function seed(): Promise<void> {
  await mongoose.connect(config.mongoUrl);
  const categories = await Promise.all(Object.entries(categoryDescriptions).map(([name, description]) => CategoryModel.findOneAndUpdate({ name }, { name, description, active: true }, { upsert: true, new: true })));
  const ids = new Map(categories.map((category) => [category.name, category._id]));
  for (const [name, brand, category, price, stock, halalCertified, ingredients, description] of products) {
    const imageName = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    await SupplementModel.findOneAndUpdate({ name, brand }, { name, brand, category: ids.get(category), price, stock, halalCertified, ingredients, description, images: [`/uploads/supplements/demo/${imageName}.png`], servingSize: "1 serving", servingsPerContainer: 30, benefits: ["Supports a balanced nutrition routine"], warnings: ["Consult a healthcare professional before use"], certifications: halalCertified ? ["Halal"] : [], status: "ACTIVE" }, { upsert: true, new: true, runValidators: true });
  }
  console.info(`Seeded ${categories.length} categories and ${products.length} supplements.`);
  await mongoose.disconnect();
}
seed().catch((error) => { console.error(error); process.exit(1); });
