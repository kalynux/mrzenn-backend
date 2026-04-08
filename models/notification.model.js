import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";

const notificationSchema = new mongoose.Schema({
    vendorId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: COLLECTION.VENDORS, 
        required: true 
    },
    type: { 
        type: String, 
        enum: ['product_inactive', 'product_unavailable', 'product_not_in_country'], 
        required: true 
    },
    message: { 
        type: String, 
        required: true 
    },
    productIds: [{ 
        type: mongoose.Schema.Types.ObjectId, 
        ref: COLLECTION.PRODUCTS 
    }],
    searchCountry: { 
        type: String, 
        required: true 
    },
    inquiryIntention: { 
        type: String, 
        enum: ['single', 'multiple'], 
        required: true 
    },
    sent: { 
        type: Boolean, 
        default: false 
    },
    sentAt: { 
        type: Date 
    },
    metadata: {
        totalProductsRequested: { type: Number },
        activeProductsFound: { type: Number }
    }
}, { timestamps: true });

// Index for efficient querying
notificationSchema.index({ vendorId: 1, sent: 1 });
notificationSchema.index({ createdAt: 1 });

const Notifications = mongoose.model(COLLECTION.NOTIFICATIONS, notificationSchema);
export default Notifications;