import mongoose from 'mongoose';
import { COLLECTION, PLAN_TYPE } from "../constants/db.constant.js";
import { Common } from "../services/common.service.js";


const plansSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    type: {
        type: String,
        required: true,
        enum: Object.values(PLAN_TYPE)
    },
    actual_price: {
        type: Number,
        required: true
    },
    promotion_price: {
        type: Number,
        required: true
    },
    promotion: {
        type: Boolean,
        default: true
    },
    interaction: {
        type: Map,
        of: Number
    },
    duration: {
        type: Number,
        required: true,
        comment: 'Duration in days (0 = unlimited)'
    },
    active: {
        type: Boolean,
        default: false
    },
    conversation_limit: {
        type: Number,
        required: true,
        comment: '-1 = unlimited'
    },
    features: {
        type: [String],
        required: true
    },
    currency: {
        type: String,
        default: 'FCFA'
    }
}, { timestamps: true });

const Plans = mongoose.model(COLLECTION.PLANS, plansSchema);
export default Plans;


// // By default we will set the plans
// export const defaultPlans = [
//     { _id: 'OnTheGo-500', name: 'OnTheGo', price: 500, features: '50 conversation/day', durationLabel: 'days', duration: 30, isActive: true },
//     { _id: 'Basic-500', name: 'Basic', price: 500, features: '50 conversation/day', durationLabel: 'days', duration: 30, isActive: false },
//     { _id: 'Basic-1000', name: 'Optimum', price: 1000, features: '150 conversation/day', durationLabel: 'days', duration: 30, isActive: false },
//     { _id: 'Basic-2000', name: 'Premium', price: 2000, features: '350 conversation/day', durationLabel: 'days', duration: 30, isActive: false }
// ]
