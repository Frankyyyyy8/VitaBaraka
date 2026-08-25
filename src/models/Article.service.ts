import mongoose from "mongoose";
import AppError, { HttpCode, Message } from "../libs/Errors";
import { ContentStatus } from "../libs/enums/content.enum";
import type { ArticleInput } from "../libs/types/article";
import ArticleModel from "../schema/Article.model";

const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export default class ArticleService {
  public async listPublic(query: Record<string, unknown>) {
    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 9, 1), 24);
    const condition: Record<string, unknown> = { status: ContentStatus.PUBLISHED, publishedAt: { $lte: new Date() } };
    if (query.category) condition.category = query.category;
    if (query.featured === "true") condition.featured = true;
    const [items, total] = await Promise.all([
      ArticleModel.find(condition).select("-content").sort({ featured: -1, publishedAt: -1 }).skip((page - 1) * limit).limit(limit),
      ArticleModel.countDocuments(condition),
    ]);
    return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
  }

  public async getPublic(slug: string) {
    const article = await ArticleModel.findOneAndUpdate(
      { slug, status: ContentStatus.PUBLISHED, publishedAt: { $lte: new Date() } },
      { $inc: { views: 1 } },
      { new: true },
    );
    if (!article) throw new AppError(HttpCode.NOT_FOUND, Message.ARTICLE_NOT_FOUND);
    return article;
  }

  public listAdmin(query: Record<string, unknown>) {
    const condition: Record<string, unknown> = {};
    if (query.status) condition.status = query.status;
    if (query.search) condition.$text = { $search: String(query.search) };
    return ArticleModel.find(condition).select("-content").sort({ updatedAt: -1 });
  }

  public getAdmin(id?: string) {
    return id && mongoose.isValidObjectId(id) ? ArticleModel.findById(id) : null;
  }

  public create(input: ArticleInput) { return ArticleModel.create(this.normalize(input)); }
  public update(id: string, input: ArticleInput) { return ArticleModel.findByIdAndUpdate(id, this.normalize(input), { new: true, runValidators: true }); }
  public archive(id: string) { return ArticleModel.findByIdAndUpdate(id, { status: ContentStatus.ARCHIVED }, { runValidators: true }); }

  private normalize(input: ArticleInput) {
    if (!input.title?.trim() || !input.excerpt?.trim() || !input.content?.trim())
      throw new AppError(HttpCode.BAD_REQUEST, Message.CONTENT_DETAILS_REQUIRED);
    const words = input.content.trim().split(/\s+/).length;
    const publishedAt = input.status === ContentStatus.PUBLISHED
      ? new Date(input.publishedAt || Date.now())
      : input.publishedAt ? new Date(input.publishedAt) : undefined;
    return {
      ...input,
      title: input.title.trim(),
      slug: slugify(input.slug || input.title),
      tags: input.tags?.map((tag) => tag.trim().toLowerCase()).filter(Boolean),
      readingMinutes: Math.max(Math.ceil(words / 220), 1),
      publishedAt,
    };
  }
}
