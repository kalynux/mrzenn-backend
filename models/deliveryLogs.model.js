import mongoose from 'mongoose';
import { COLLECTION, ORDER_STATUS } from "../constants/db.constant.js";
import { Common } from "../services/common.service.js";

const deliveryLogsSchema = new mongoose.Schema({
    productId: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.PRODUCTS, required: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.VENDORS, required: true },
    deliveryAgentId: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.DELIVERY_AGENT, required: true },
    order_code: { type: String, required: true },
    userInfo: {
        name: { type: String, required: true },
        address: { type: String, required: true },
        phone: { type: String },
        quantity: { type: Number, required: true, min: 1 },
        notes: { type: String, default: null },
        whatsapp: { type: String, required: true },
        deliveryType: { type: String, required: true, default: 'standard', enum: ['standard', 'express'] }
    },
    whatsapp: { type: String, required: true }, // this for th user that placed the order on whatsapp
    status: { type: String, default: ORDER_STATUS.PENDING, required: true, enum: Object.values(ORDER_STATUS) }
}, { timestamps: true });

const DeliveryLogs = mongoose.model(COLLECTION.DELIVERY_LOGS, deliveryLogsSchema);
export default DeliveryLogs;
