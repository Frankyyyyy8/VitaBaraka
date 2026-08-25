/** Catalog query logic: filters, search, sorting, pagination, views, and admin mutations. */
import { FilterQuery, Types } from "mongoose";
import SupplementModel from "../schema/Supplement.model";
import CategoryModel from "../schema/Category.model";
import AppError, { HttpCode, Message } from "../libs/Errors";
import { SupplementStatus } from "../libs/enums/supplement.enum";
import SupplementLikeModel from "../schema/SupplementLike.model";

interface Inquiry { page?: string; limit?: string; search?: string; category?: string; minPrice?: string; maxPrice?: string; halal?: string; sort?: string }

class SupplementService {
  async getSupplements(query: Inquiry) {
    // Protect the database by clamping page size between 1 and 100.
    const page = Math.max(Number(query.page) || 1, 1), limit = Math.min(Math.max(Number(query.limit) || 12, 1), 100);
    // Public catalog queries never expose inactive products.
    const filter: FilterQuery<object> = { status: SupplementStatus.ACTIVE };
    if (query.search) filter.$text = { $search: query.search };
    if (query.category) {
      // Accept either MongoDB category IDs or human-readable names from category links.
      filter.category = Types.ObjectId.isValid(query.category)
        ? query.category : (await CategoryModel.findOne({ name: new RegExp(`^${query.category}$`, "i") }))?._id;
    }
    if (query.halal === "true") filter.halalCertified = true;
    if (query.minPrice || query.maxPrice) filter.price = { ...(query.minPrice && { $gte: Number(query.minPrice) }), ...(query.maxPrice && { $lte: Number(query.maxPrice) }) };
    // A whitelist prevents clients from sorting on arbitrary/internal fields.
    const sorts: Record<string, Record<string, 1 | -1>> = { priceAsc: { price: 1 }, priceDesc: { price: -1 }, rating: { rating: -1 }, newest: { createdAt: -1 } };
    const sort = sorts[query.sort || "newest"] || sorts.newest;
    // Fetch the page and total count concurrently because neither depends on the other.
    const [items, total] = await Promise.all([
      SupplementModel.find(filter).populate("category", "name").sort(sort).skip((page - 1) * limit).limit(limit),
      SupplementModel.countDocuments(filter),
    ]);
    return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
  }

  async getSupplement(id: string, memberId?: string) {
    // Validate IDs to return a helpful 400 rather than a Mongoose cast error.
    if (!Types.ObjectId.isValid(id)) throw new AppError(HttpCode.BAD_REQUEST, Message.INVALID_SUPPLEMENT_ID);
    // Increment views and return the updated document in one database operation.
    const item = await SupplementModel.findOneAndUpdate({ _id: id, status: SupplementStatus.ACTIVE }, { $inc: { views: 1 } }, { new: true }).populate("category", "name");
    if (!item) throw new AppError(HttpCode.NOT_FOUND, Message.SUPPLEMENT_NOT_FOUND);
    const liked = memberId
      ? Boolean(await SupplementLikeModel.exists({ supplement: id, member: memberId }))
      : false;
    return { ...item.toObject(), liked };
  }
  async setLike(id: string, memberId: string, liked: boolean) {
    if (!Types.ObjectId.isValid(id)) throw new AppError(HttpCode.BAD_REQUEST, Message.INVALID_SUPPLEMENT_ID);
    if (!await SupplementModel.exists({ _id: id, status: SupplementStatus.ACTIVE }))
      throw new AppError(HttpCode.NOT_FOUND, Message.SUPPLEMENT_NOT_FOUND);
    if (liked) {
      await SupplementLikeModel.updateOne(
        { supplement: id, member: memberId },
        { $setOnInsert: { supplement: id, member: memberId } },
        { upsert: true },
      );
    } else {
      await SupplementLikeModel.deleteOne({ supplement: id, member: memberId });
    }
    // Recounting makes the cached counter self-healing after retries or concurrency.
    const likes = await SupplementLikeModel.countDocuments({ supplement: id });
    await SupplementModel.updateOne({ _id: id }, { $set: { likes } });
    return { liked, likes };
  }
  async create(input: Record<string, unknown>) { return SupplementModel.create(input); }
  async update(id: string, input: Record<string, unknown>) {
    const item = await SupplementModel.findByIdAndUpdate(id, input, { new: true, runValidators: true });
    if (!item) throw new AppError(HttpCode.NOT_FOUND, Message.SUPPLEMENT_NOT_FOUND);
    return item;
  }
  // Soft deletion preserves order history and lets an administrator restore a product later.
  async deactivate(id: string) { return this.update(id, { status: SupplementStatus.INACTIVE }); }
}
export default SupplementService;
