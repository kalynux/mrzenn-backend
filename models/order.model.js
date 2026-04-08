import mongoose from 'mongoose';
import { COLLECTION, ORDER_STATUS, SHIPPING_METHOD } from "../constants/db.constant.js";

const orderItemSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.PRODUCTS, required: true },
  sku: { type: String },
  name: { type: String },
  qty: { type: Number, default: 1 },
  price_minor: { type: Number, required: true },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  order_code: { type: String, index: true, unique: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.USERS, index: true, required: true },
  phone: { type: String, index: true },
  currency: { type: String, default: 'XAF' },
  items: { type: [orderItemSchema], default: [] },
  subtotal_minor: { type: Number, default: 0 },
  delivery_fee_minor: { type: Number, default: 0 },
  total_minor: { type: Number, default: 0 },
  shipping_method: { type: String, enum: Object.values(SHIPPING_METHOD), default: SHIPPING_METHOD.STANDARD },
  status: { type: String, enum: Object.values(ORDER_STATUS), default: ORDER_STATUS.PENDING },
  meta: { type: Object },
}, { timestamps: true });

orderSchema.index({ user_id: 1, createdAt: -1 });

const Order = mongoose.model(COLLECTION.ORDERS, orderSchema);
export default Order;


