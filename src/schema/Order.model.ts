/** Orders store ownership plus item name/price snapshots for historical accuracy. */
import mongoose, { Schema } from "mongoose";
import { OrderStatus } from "../libs/enums/order.enum";

// Embedded snapshots keep a purchased basket together with its parent order.
// `name` and `price` are copied at checkout because later catalog edits must
// never rewrite what a customer originally ordered or what they were charged.
const orderItemSchema = new Schema({
  supplement: { type: Schema.Types.ObjectId, ref: "Supplement", required: true },
  name: { type: String, required: true }, quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 0 },
}, { _id: false });

const orderSchema = new Schema({
  // Ownership is the authorization boundary for member reads and mutations.
  member: { type: Schema.Types.ObjectId, ref: "Member", required: true },
  items: { type: [orderItemSchema], required: true },
  // Totals are calculated by the service from trusted product records, not browser input.
  subtotal: { type: Number, required: true, min: 0, default: 0 },
  shippingPrice: { type: Number, required: true, min: 0, default: 0 },
  totalPrice: { type: Number, required: true, min: 0 },
  // A plain address snapshot preserves the destination used for this order.
  shippingAddress: { type: String, required: true, trim: true },
  // PENDING is the only customer-cancellable state; later stages are admin-controlled.
  status: { type: String, enum: OrderStatus, default: OrderStatus.PENDING },
  // Member removal hides history without destroying the operational order record.
  memberDeletedAt: Date,
}, { timestamps: true, versionKey: false });

export default mongoose.model("Order", orderSchema);
