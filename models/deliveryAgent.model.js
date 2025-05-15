import mongoose from 'mongoose';
import { COLLECTION, ROLE } from '../constants/db.constant.js';

const deliveryAgentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
        },
        email: {
            type: String,
            required: false,
            unique: true,
            sparse: true,
        },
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
        // paymentNumber: {
        //     type: String,
        //     required: false,
        //     unique: true,
        //     sparse: true,
        // },
        // otherPhones: {
        //     type: [String],
        //     required: false,
        // },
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
        // cardId: {
        //     type: String,
        //     required: true,
        // },
        isVerify: {
            type: Boolean,
            default: false,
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
        // ratings: {
        //     type: Number,
        //     default: 0,
        //     min: 0,
        //     max: 5,
        // },
        // notchRecipientId: {
        //     type: String,
        //     required: false,
        // },
        // totalCashin: {
        //     type: Number,
        //     default: 0,
        // },
        // totalCashout: {
        //     type: Number,
        //     default: 0,
        // }
    },
    { timestamps: true }
);

const DeliveryAgent = mongoose.model(COLLECTION.DELIVERY_AGENT, deliveryAgentSchema);
export default DeliveryAgent;
