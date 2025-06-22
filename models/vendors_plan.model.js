import mongoose from 'mongoose';
import { COLLECTION, PLAN_STATUS, PLAN_TYPE } from "../constants/db.constant.js";
import { Common } from "../services/common.service.js";

// const planNames = defaultPlans.map(plan => plan.name);

const vendorsPlanSchema = new mongoose.Schema({
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.VENDORS, required: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.PLANS, required: true },
    plan_type: { type: String, required: true },
    balance: {
        type: Number,
        default: 0,
        validate: {
            validator: function (v) {
                return this.plan_type === PLAN_TYPE.AUTO || v >= 0;
            },
            message: 'Balance cannot be negative for non-Zenn-Auto plans'
        }
    },
    conversations: {
        type: Number,
        default: 0
    },
    total_conversations: {
        type: Number,
        default: 0
    },
    price: {
        type: Number,
        default: 0,
        required: true
    },
    status: {
        type: String,
        enum: Object.values(PLAN_STATUS),
        default: PLAN_STATUS.INACTIVE
    },
    start_date: {
        type: Date,
        default: Date.now,
        required: true
    },
    end_date: {
        type: Date,
        required: function () {
            return this.plan_type !== PLAN_TYPE.AUTO; // Not needed for pay-as-you-go
        }
    },
    notified: {
        type: Number,
        default: 0,
    },
    availability: {
        type: Boolean,
        default: false
    },
    last_charged: {
        type: Date
    }
}, { timestamps: true });

const VendorsPlan = mongoose.model(COLLECTION.VENDORS_PLAN, vendorsPlanSchema);
export default VendorsPlan;
