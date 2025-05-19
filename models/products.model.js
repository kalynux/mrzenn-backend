import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";
import { Common } from "../services/common.service.js";


const productsSchema = new mongoose.Schema({
    product_code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    price: { type: String, required: true },
    image: { type: String, required: true },
    gallery: { type: [String], default: [] },
    description: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    isAvailable: { type: Boolean, default: true },
    hasDeliveryFee: { type: Boolean, default: false }, // if set to true, the means the price already contain the delivery fee (default is false so that user will know they will have to pay the delivery fee separately)
    deliveryMethods: {
        type: [String],
        enum: ["pickup", "home_delivery"],
        default: ["home_delivery"]
    },
    paymentOptions: {
        type: [String],
        enum: ["mobile_payment", "cash_payment"],
        default: ["cash_payment"]
    },
    country: { type: String, required: true },
    region: [String],
    pickupAddress: String,
    faqs: [{ question: String, answer: String }],
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.VENDORS, required: true },
    deliveryAgentId: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.DELIVERY_AGENT },
}, { timestamps: true });

const Products = mongoose.model(COLLECTION.PRODUCTS, productsSchema);
export default Products;
