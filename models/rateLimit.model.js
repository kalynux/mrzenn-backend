import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";

const rateLimitSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.USERS, required: true, index: true, unique: true },
  tokens: { type: Number, default: 60 },
  capacity: { type: Number, default: 60 },
  refill_rate_per_sec: { type: Number, default: 60 / 3600 },
  last_refill: { type: Date, default: Date.now },
  heavy_calls_remaining_hour: { type: Number, default: 20 },
  heavy_reset_at: { type: Date, default: () => new Date(Date.now() + 3600 * 1000) },
  daily_count: { type: Number, default: 0 },
  daily_reset_at: { type: Date, default: () => {
    const d = new Date();
    d.setUTCHours(0,0,0,0);
    return d;
  } }
});

const RateLimit = mongoose.model(COLLECTION.RATE_LIMITS, rateLimitSchema);
export default RateLimit;


