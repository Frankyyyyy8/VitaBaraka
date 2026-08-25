/** Order business logic: validate cart input, trust server prices, reduce stock, and save snapshots. */
import mongoose from "mongoose";
import OrderModel from "../schema/Order.model";
import SupplementModel from "../schema/Supplement.model";
import AppError, { HttpCode, Message } from "../libs/Errors";
import { OrderStatus } from "../libs/enums/order.enum";

// The browser intentionally submits no price fields: the database is authoritative.
interface OrderInput { items?: Array<{ supplement: string; quantity: number }>; shippingAddress?: string }
// Delivery policy belongs in the service because both UI and API consumers use it.
const FREE_DELIVERY_THRESHOLD = 75;
const STANDARD_DELIVERY_FEE = 5;

class OrderService {
  /**
   * Validates a cart, snapshots trusted catalog data, reserves inventory, and
   * creates the order. Use this only after authentication supplies memberId.
   */
  async create(memberId: string, input: OrderInput) {
    // An order is meaningless without at least one item and a delivery address.
    if (!input.items?.length || !input.shippingAddress) throw new AppError(HttpCode.BAD_REQUEST, Message.ORDER_DETAILS_REQUIRED);
    const shippingAddress = input.shippingAddress.trim();
    if (shippingAddress.length < 5 || shippingAddress.length > 300)
      throw new AppError(HttpCode.BAD_REQUEST, Message.SHIPPING_ADDRESS_INVALID);
    const invalidRequestedItem = input.items.find(
      (item) => !Number.isInteger(item.quantity) || item.quantity < 1,
    );
    if (invalidRequestedItem)
      throw new AppError(
        HttpCode.BAD_REQUEST,
        Message.INVALID_QUANTITY_OR_STOCK(invalidRequestedItem.supplement),
      );
    // Merge duplicate product IDs before validating and decrementing stock.
    const requestedItems = Array.from(
      input.items.reduce((items, item) => {
        items.set(item.supplement, (items.get(item.supplement) || 0) + item.quantity);
        return items;
      }, new Map<string, number>()),
      ([supplement, quantity]) => ({ supplement, quantity }),
    );
    // Reject malformed IDs before sending them into a MongoDB query.
    const ids = requestedItems.map((item) => item.supplement);
    if (ids.some((id) => !mongoose.isValidObjectId(id))) throw new AppError(HttpCode.BAD_REQUEST, Message.INVALID_SUPPLEMENT_ID);
    // Load trusted catalog records in one query; never trust prices sent by the browser.
    const products = await SupplementModel.find({ _id: { $in: ids }, status: "ACTIVE" });
    // A map provides quick product lookup while converting each requested cart item.
    const map = new Map(products.map((product) => [product.id, product]));
    const items = requestedItems.map((requested) => {
      const product = map.get(requested.supplement);
      if (!product || !Number.isInteger(requested.quantity) || requested.quantity < 1 || product.stock < requested.quantity)
        throw new AppError(HttpCode.BAD_REQUEST, Message.INVALID_QUANTITY_OR_STOCK(String(requested.supplement)));
      // Snapshot name and current price so historical orders do not change with the catalog.
      return { supplement: product._id, name: product.name, quantity: requested.quantity, price: product.discountPrice ?? product.price };
    });
    // Track successful reservations so a later failure can compensate without a replica-set transaction.
    const reserved: typeof items = [];
    try {
      for (const item of items) {
        // The stock condition and decrement happen atomically, preventing negative stock races.
        const updated = await SupplementModel.updateOne({ _id: item.supplement, stock: { $gte: item.quantity } }, { $inc: { stock: -item.quantity } });
        if (!updated.modifiedCount) throw new AppError(HttpCode.CONFLICT, Message.STOCK_CHANGED(item.name));
        reserved.push(item);
      }
      // Calculate totals on the server to prevent price manipulation in browser tools.
      const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const shippingPrice = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
      const totalPrice = subtotal + shippingPrice;
      return await OrderModel.create({ member: memberId, items, subtotal, shippingPrice, totalPrice, shippingAddress });
    } catch (error) {
      // Compensate every completed stock reservation if a later reservation or save fails.
      await Promise.all(reserved.map((item) =>
        SupplementModel.updateOne({ _id: item.supplement }, { $inc: { stock: item.quantity } }),
      ));
      throw error;
    }
  }

  /** Populates current product imagery while retaining snapshotted names/prices. */
  getMyOrders(memberId: string) {
    return OrderModel.find({ member: memberId, memberDeletedAt: null })
      .populate("items.supplement", "name images")
      .sort({ createdAt: -1 });
  }

  /** Applies ownership at query time so another member's order never leaks. */
  async getDetail(id: string, memberId: string, admin: boolean) {
    if (!mongoose.isValidObjectId(id)) throw new AppError(HttpCode.BAD_REQUEST, Message.INVALID_ORDER_ID);
    // Normal members can only read their own order; admins may inspect any order.
    const order = await OrderModel.findOne({
      _id: id,
      ...(admin ? {} : { member: memberId, memberDeletedAt: null }),
    }).populate("items.supplement", "name images");
    if (!order) throw new AppError(HttpCode.NOT_FOUND, Message.ORDER_NOT_FOUND);
    return order;
  }
  /** Populate replaces the stored member ID with only safe admin-table fields. */
  getAll() { return OrderModel.find().populate("member", "memberNick memberPhone").sort({ createdAt: -1 }); }

  /**
   * Enforces the forward-only administrator lifecycle. Direct jumps and admin
   * cancellation are rejected; member cancellation has its own stock-safe path.
   */
  async updateStatus(id: string, status: OrderStatus) {
    if (!mongoose.isValidObjectId(id)) throw new AppError(HttpCode.BAD_REQUEST, Message.INVALID_ORDER_ID);
    // Only known lifecycle values may be stored, even if a malicious client bypasses its form.
    if (!Object.values(OrderStatus).includes(status)) throw new AppError(HttpCode.BAD_REQUEST, Message.INVALID_ORDER_STATUS);
    const current = await OrderModel.findById(id);
    if (!current) throw new AppError(HttpCode.NOT_FOUND, Message.ORDER_NOT_FOUND);
    if (status === OrderStatus.CANCELLED) throw new AppError(HttpCode.CONFLICT, Message.INVALID_ORDER_TRANSITION);
    const allowedNext: Partial<Record<OrderStatus, OrderStatus>> = {
      [OrderStatus.PENDING]: OrderStatus.CONFIRMED,
      [OrderStatus.CONFIRMED]: OrderStatus.SHIPPED,
      [OrderStatus.SHIPPED]: OrderStatus.DELIVERED,
    };
    if (allowedNext[current.status] !== status)
      throw new AppError(HttpCode.CONFLICT, Message.INVALID_ORDER_TRANSITION);
    const order = await OrderModel.findByIdAndUpdate(id, { status }, { new: true });
    return order;
  }

  /** Conditional cancellation ensures retries restore reserved stock only once. */
  async cancelPending(orderId: string, memberId: string) {
    if (!mongoose.isValidObjectId(orderId)) throw new AppError(HttpCode.BAD_REQUEST, Message.INVALID_ORDER_ID);
    const order = await OrderModel.findOneAndUpdate(
      { _id: orderId, member: memberId, status: OrderStatus.PENDING },
      { status: OrderStatus.CANCELLED },
      { new: false },
    );
    if (!order) return null;
    await Promise.all(order.items.map((item) =>
      SupplementModel.updateOne({ _id: item.supplement }, { $inc: { stock: item.quantity } }),
    ));
    return order;
  }

  /** Soft-removes terminal orders so operational and audit history remains intact. */
  async removeFromMemberHistory(orderId: string, memberId: string) {
    if (!mongoose.isValidObjectId(orderId)) throw new AppError(HttpCode.BAD_REQUEST, Message.INVALID_ORDER_ID);
    const order = await OrderModel.findOneAndUpdate(
      {
        _id: orderId,
        member: memberId,
        memberDeletedAt: null,
        status: { $in: [OrderStatus.DELIVERED, OrderStatus.CANCELLED] },
      },
      { memberDeletedAt: new Date() },
      { new: true },
    );
    if (!order) throw new AppError(HttpCode.CONFLICT, Message.ORDER_DELETE_NOT_ALLOWED);
    return { id: orderId, removed: true };
  }

}
export default OrderService;
