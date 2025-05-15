import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";
import { Common } from "../services/common.service.js";
import { defaultPlans } from "./plans.model.js";

const planNames = defaultPlans.map(plan => plan.name);

const vendorsPlanSchema = new mongoose.Schema({
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    planType: { type: String, enum: planNames, required: true },
    startDate: { type: Date, default: Date.now },
    dailyLimit: { type: Number },
    currentDayCount: { type: Number, default: 0 },
    lastResetDate: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

const VendorsPlan = mongoose.model(COLLECTION.VENDORS_PLAN, vendorsPlanSchema);
export default VendorsPlan;
