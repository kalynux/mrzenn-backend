import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";

const cartItemSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.PRODUCTS, required: true },
  sku: { type: String },
  name: { type: String },
  qty: { type: Number, default: 1 },
  price_minor: { type: Number, required: true },
}, { _id: false });

const cartSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.USERS, index: true, required: true },
  phone: { type: String, index: true },
  currency: { type: String, default: 'XAF' },
  items: { type: [cartItemSchema], default: [] },
  total_minor: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

cartSchema.index({ user_id: 1 });

const Cart = mongoose.model(COLLECTION.CARTS, cartSchema);
export default Cart;


