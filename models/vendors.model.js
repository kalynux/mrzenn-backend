import mongoose from 'mongoose';
import { COLLECTION, ROLE } from "../constants/db.constant.js";


const vendorsSchema = new mongoose.Schema({
    name: { type: String, required: true },
    shopName: { type: String, required: true },
    primaryPhone: { type: String, required: true, unique: true },
    whatsapp: { type: String, required: true, unique: true },
    email: { type: String, unique: true },
    language: { type: String, default: 'fr', enum: ['en', 'fr'], required: true },
    role: { type: String, default: ROLE.VENDOR },
    address: { type: String, required: true },
    password: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    agreeToTerms: { type: Boolean, required: true },
    logo: { type: [String] },
}, { timestamps: true });

vendorsSchema.index({ email: 1 }, { unique: true });
vendorsSchema.index({ whatsapp: 1 }, { unique: true });

const Vendors = mongoose.model(COLLECTION.VENDORS, vendorsSchema);
export default Vendors;
