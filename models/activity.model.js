import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";
import { Common } from "../services/common.service.js";


const activitySchema = new mongoose.Schema({
    productId: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.PRODUCTS },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.VENDORS },
    user: { whatsapp: { type: String, required: true }, name: { type: String } },
    messages: [
        {
            user: String,
            bot: String,
            type: { type: String, default: null },
            createdAt: { type: Date, default: Date.now }
        }
    ],
    expiresAt: { type: Date, expires: 24 * 60 * 60 * 5 }
}, { timestamps: true });

// Create TTL index for automatic deletion
activitySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Activity = mongoose.model(COLLECTION.ACTIVITY, activitySchema);
export default Activity;
