import mongoose from "mongoose";
import { MemberStatus } from "../libs/enums/member.enum";
import { OrderStatus } from "../libs/enums/order.enum";
import { SupplementStatus } from "../libs/enums/supplement.enum";
import type { AdminListInquiry, SupplementAdminInput } from "../libs/types/admin";
import CategoryModel from "../schema/Category.model";
import MemberModel from "../schema/Member.model";
import OrderModel from "../schema/Order.model";
import OrderService from "./Order.service";
import ReviewModel from "../schema/Review.model";
import SupplementModel from "../schema/Supplement.model";
import AppError, { HttpCode, Message } from "../libs/Errors";

/** All admin database/business operations live here to preserve controller → service → schema. */
export default class AdminService {
  private readonly orderService = new OrderService();
  public async getDashboard() {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [supplements, members, orders, pendingOrders, lowStock, reviews, revenue, monthlyRevenue, recentOrders, orderMix] = await Promise.all([
      SupplementModel.countDocuments({ status: { $ne: SupplementStatus.INACTIVE } }),
      MemberModel.countDocuments({ memberStatus: { $ne: MemberStatus.DELETED } }),
      OrderModel.countDocuments(),
      OrderModel.countDocuments({ status: OrderStatus.PENDING }),
      SupplementModel.countDocuments({ status: SupplementStatus.ACTIVE, stock: { $lte: 10 } }),
      ReviewModel.countDocuments(),
      OrderModel.aggregate([{ $match: { status: { $ne: OrderStatus.CANCELLED } } }, { $group: { _id: null, total: { $sum: "$totalPrice" } } }]),
      OrderModel.aggregate([{ $match: { status: { $ne: OrderStatus.CANCELLED }, createdAt: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: "$totalPrice" } } }]),
      OrderModel.find().populate("member", "memberNick").sort({ createdAt: -1 }).limit(6),
      OrderModel.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);

    return {
      stats: { supplements, members, orders, pendingOrders, lowStock, reviews, revenue: revenue[0]?.total || 0, monthlyRevenue: monthlyRevenue[0]?.total || 0 },
      recentOrders,
      orderMix,
    };
  }

  public async getSupplements(inquiry: AdminListInquiry) {
    const condition: Record<string, unknown> = {};
    if (inquiry.search) condition.$or = ["name", "brand"].map((key) => ({ [key]: { $regex: inquiry.search, $options: "i" } }));
    if (inquiry.status) condition.status = inquiry.status;
    return SupplementModel.find(condition).populate("category", "name").sort({ createdAt: -1 });
  }

  public async getSupplementForm(id?: string) {
    const supplement = id && mongoose.isValidObjectId(id) ? await SupplementModel.findById(id) : null;
    const categories = await CategoryModel.find({ active: true }).sort({ name: 1 });
    return { supplement, categories };
  }

  public createSupplement(input: SupplementAdminInput) { return SupplementModel.create(input); }
  public updateSupplement(id: string, input: SupplementAdminInput) { return SupplementModel.findByIdAndUpdate(id, input, { new: true, runValidators: true }); }
  public deactivateSupplement(id: string) { return SupplementModel.findByIdAndUpdate(id, { status: SupplementStatus.INACTIVE }); }

  public getOrders(inquiry: AdminListInquiry) {
    // Admin sees operational records even when a member removed one from personal history.
    const condition: Record<string, unknown> = {};
    if (inquiry.status) condition.status = inquiry.status;
    return OrderModel.find(condition).populate("member", "memberNick memberPhone").sort({ createdAt: -1 });
  }

  public updateOrderStatus(id: string, status: string) {
    // Delegate to OrderService so the EJS interface cannot bypass lifecycle rules.
    return this.orderService.updateStatus(id, status as OrderStatus);
  }

  public getMembers(inquiry: AdminListInquiry) {
    const condition: Record<string, unknown> = {};
    if (inquiry.search) condition.$or = ["memberNick", "memberPhone"].map((key) => ({ [key]: { $regex: inquiry.search, $options: "i" } }));
    if (inquiry.status) condition.memberStatus = inquiry.status;
    return MemberModel.find(condition).sort({ createdAt: -1 });
  }

  public updateMemberStatus(id: string, status: string) {
    if (!Object.values(MemberStatus).includes(status as MemberStatus)) throw new AppError(HttpCode.BAD_REQUEST, Message.INVALID_MEMBER_STATUS);
    return MemberModel.findByIdAndUpdate(id, { memberStatus: status }, { runValidators: true });
  }

  public getReviews() { return ReviewModel.find().populate("member", "memberNick").populate("supplement", "name").sort({ createdAt: -1 }); }
  public deleteReview(id: string) { return ReviewModel.findByIdAndDelete(id); }
  public getCategories() { return CategoryModel.find().sort({ name: 1 }); }
  public createCategory(input: { name: string; description?: string }) { return CategoryModel.create(input); }
  public toggleCategory(id: string, active: boolean) { return CategoryModel.findByIdAndUpdate(id, { active }, { runValidators: true }); }
}
