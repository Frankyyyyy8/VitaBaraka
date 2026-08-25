/** Repeatable development seed that upserts demo categories, products, and images. */
import mongoose from "mongoose";
import { config } from "../libs/config";
import CategoryModel from "../schema/Category.model";
import SupplementModel from "../schema/Supplement.model";
import ArticleModel from "../schema/Article.model";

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
  const dayFromNow = (days: number, hour: number) => {
    const date = new Date(); date.setDate(date.getDate() + days); date.setHours(hour, 0, 0, 0); return date;
  };
  const articles = [
    { title: "How to read a supplement label without feeling overwhelmed", slug: "how-to-read-a-supplement-label", category: "Nutrition basics", tags: ["labels","ingredients","servings"], excerpt: "A calm, practical framework for understanding servings, ingredient lists, and the information that deserves your attention.", content: "Start with the serving size. Every amount on the panel depends on it, so compare the suggested serving with how you actually plan to use the product.\n\nNext, read the ingredient list from beginning to end. Look for the active ingredient, its form, and any additional ingredients included for flavor, texture, or manufacturing. A longer list is not automatically worse, but every ingredient should have a clear purpose.\n\nFinally, separate useful facts from marketing language. Certifications, transparent quantities, and clear warnings are more informative than broad promises. When a product or ingredient may interact with your health needs, ask a qualified professional.", featured: true, status: "PUBLISHED", publishedAt: new Date(), readingMinutes: 2 },
    { title: "A simple way to build a consistent wellness routine", slug: "build-a-consistent-wellness-routine", category: "Daily routines", tags: ["habits","routine","consistency"], excerpt: "Why a small routine you can repeat is usually more valuable than a complicated plan you abandon.", content: "Consistency becomes easier when a routine has a clear purpose and a reliable cue. Begin with one behavior that fits naturally beside something you already do, such as breakfast or preparing for bed.\n\nKeep the first version intentionally small. You can review it after several weeks and decide whether anything genuinely needs to change. Adding several products or habits at once makes it difficult to understand what is useful.\n\nA responsible routine also includes periodic review. Needs, schedules, and professional guidance can change, so consistency should support awareness rather than automatic behavior.", featured: false, status: "PUBLISHED", publishedAt: dayFromNow(-5, 9), readingMinutes: 2 },
    { title: "Protein, recovery, and realistic expectations", slug: "protein-recovery-realistic-expectations", category: "Active living", tags: ["protein","recovery","training"], excerpt: "A straightforward look at where protein supplements can fit within food, training, rest, and recovery.", content: "Protein supports normal tissue maintenance and recovery, but a supplement is only one convenient way to reach an overall nutrition target. Food preferences, training demands, and the rest of your diet still matter.\n\nChoose a format that you tolerate and will realistically use. Check the serving amount, ingredient list, and any allergens. More is not automatically better, and a product should not replace varied meals without a specific reason.\n\nRecovery also depends on sleep, total energy intake, hydration, and an appropriate training plan. Treat protein as one useful tool inside that larger picture.", featured: false, status: "PUBLISHED", publishedAt: dayFromNow(-12, 9), readingMinutes: 2 },
  ];
  for (const article of articles) await ArticleModel.findOneAndUpdate({ slug: article.slug }, article, { upsert: true, new: true, runValidators: true });
  console.info(`Seeded ${categories.length} categories, ${products.length} supplements, and ${articles.length} articles.`);
  await mongoose.disconnect();
}
seed().catch((error) => { console.error(error); process.exit(1); });
