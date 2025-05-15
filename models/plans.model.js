import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";
import { Common } from "../services/common.service.js";


const plansSchema = new mongoose.Schema({
    name: { type: String, enum: ['50', '150', '350'], required: true },
    price: { type: Number, required: true },
    features: { type: String, enum: ['50', '150', '350'], required: true },
    durationLabel: { type: String, enum: ['days', 'weeks', 'month', 'year'], required: true },
    duration: { type: Number, default: 30, required: true },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

const Plans = mongoose.model(COLLECTION.PLANS, plansSchema);
export default Plans;


// By default we will set the plans
export const defaultPlans = [
    { _id: 'Basic-500', name: 'Basic', price: 500, features: '50 conversation/day', durationLabel: 'days', duration: 30, isActive: true },
    { _id: 'Basic-1000', name: 'Optimum', price: 1000, features: '150 conversation/day', durationLabel: 'days', duration: 30, isActive: true },
    { _id: 'Basic-2000', name: 'Premium', price: 2000, features: '350 conversation/day', durationLabel: 'days', duration: 30, isActive: true }
]
