import mongoose from 'mongoose';
import { COLLECTION, ROLE } from '../constants/db.constant.js';

const deliveryAgentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
        },
        shopName: {
            type: String,
        },
        email: {
            type: String,
            required: false,
            unique: true,
            sparse: true,
        },
        password: { type: String, required: true },
        language: { type: String, default: 'fr', enum: ['en', 'fr'] },
        agent_code: { type: String, required: true },
        region: {
            type: [String],
            required: true
        },
        agreeToTerms: {
            type: Boolean,
            required: true,
        },
        logo: {
            type: [String],
        },
        bio: {
            type: String,
            required: false,
        },
        primaryPhone: {
            type: String,
            unique: true,
            required: true
        },
        whatsapp: {
            type: String,
            required: true,
            unique: true
        },
        role: {
            type: String,
            default: ROLE.DELIVERY_AGENT,
        },
        address: {
            type: String,
            required: true,
        },
        isVerify: {
            type: Boolean,
            default: false,
        },
        isPublic: {
            type: Boolean,
            default: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        delivery_fee: {
            standard: {
                type: Number,
                default: 1000,
                min: 1
            },
            express: {
                type: Number,
                min: 1
            },
        },
    },
    { timestamps: true }
);

const DeliveryAgent = mongoose.model(COLLECTION.DELIVERY_AGENT, deliveryAgentSchema);
export default DeliveryAgent;
