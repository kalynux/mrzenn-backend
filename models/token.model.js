import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";

const tokenSchema = new mongoose.Schema({
  token: { type: String, required: true, index: true, unique: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.USERS, required: true, index: true },
  phone: { type: String, required: true },
  purpose: { type: String, enum: ['cart_link', 'auth_bind', 'password_reset', 'wa_bind', 'orders_view'], required: true },
  payload: { type: mongoose.Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: true },
  used: { type: Boolean, default: false },
  usedAt: { type: Date }
});

// TTL index for automatic cleanup of expired tokens
tokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Token = mongoose.model(COLLECTION.TOKENS, tokenSchema);
export default Token;


