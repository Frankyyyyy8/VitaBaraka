/** Orders store ownership plus item name/price snapshots for historical accuracy. */
import mongoose, { Schema } from "mongoose";
import { OrderStatus } from "../libs/enums/order.enum";

// Embedded items keep each purchased basket together with its parent order.
const orderItemSchema = new Schema({
  supplement: { type: Schema.Types.ObjectId, ref: "Supplement", required: true },
  name: { type: String, required: true }, quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 0 },
}, { _id: false });

const orderSchema = new Schema({
  member: { type: Schema.Types.ObjectId, ref: "Member", required: true },
  items: { type: [orderItemSchema], required: true },
  subtotal: { type: Number, required: true, min: 0, default: 0 },
  shippingPrice: { type: Number, required: true, min: 0, default: 0 },
  totalPrice: { type: Number, required: true, min: 0 },
  shippingAddress: { type: String, required: true, trim: true },
  status: { type: String, enum: OrderStatus, default: OrderStatus.PENDING },
}, { timestamps: true, versionKey: false });

export default mongoose.model("Order", orderSchema);
