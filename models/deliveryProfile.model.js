import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";

const deliveryProfileSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.USERS, required: true, index: true },
  vehicle: { type: String, default: null },
  available: { type: Boolean, default: true },
  earnings: {
    total_paid: { type: Number, default: 0 },
    pending: { type: Number, default: 0 },
    currency: { type: String, default: 'XAF' }
  },
  current_assignments: [{ type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.ORDERS }],
  kyc_status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

const DeliveryProfile = mongoose.model(COLLECTION.DELIVERY_PROFILES, deliveryProfileSchema);
export default DeliveryProfile;


