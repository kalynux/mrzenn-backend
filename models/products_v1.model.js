import mongoose, { Schema } from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";

const productSchema = new mongoose.Schema({
    product_type: { type: String, enum: ['physical', 'digital', 'service'], required: true },
    category: { type: [String], default: [], required: true },
    tags: { type: [String], default: [] },
    product_code: { type: String, unique: true, required: true, index: true, trim: true },
    name: { type: String, required: true, trim: true },
    ads_enable: { type: Number, enum: [0, 1], default: 1 },
    price: { type: Number, required: true, min: 0 },
    negotiable: { type: Number, enum: [0, 1], default: 0 },
    image: { type: [String], default: ["https://firebasestorage.googleapis.com/v0/b/finhome-clara99legacy.appspot.com/o/jovi-mall%2FCompany_image_representation.png?alt=media&token=1e853197-bf39-4e8e-b656-a35564a08694"], validate: [arr => arr.length > 0, "At least one image is required"] },
    gallery: { type: [String], default: [] },
    description: { type: String, trim: true },
    is_active: { type: Number, enum: [0, 1], default: 1 },
    is_available: { type: Map, of: { type: Number, enum: [0, 1] }, default: {} },
    has_delivery_fee: { type: Map, of: { type: Number, enum: [0, 1] }, default: {} },
    delivery_methods: { type: Map, of: [{ type: String, enum: ["pickup", "home_delivery"] }], default: {} },
    payment_options: { type: [String], enum: ["cash_payment", "mobile_payment"], default: ["mobile_payment"] },
    country: { type: String, required: true, trim: true },
    regions: { type: [String], required: true },
    faqs: [{
        question: { type: String, required: true },
        answer: { type: String, required: true },
    }],
    vendor_id: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.VENDORS, required: true },
    vendor_name: { type: String, required: true, trim: true },
    link: { type: String, default: null },
    delivery_agents: [{ region: { type: String, required: true }, agents: [{ type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.DELIVERY_AGENT }] }],
    store_address: { type: Map, of: [String], default: {} },
    open_hrs: { type: Map, of: { type: Map, of: { start: { type: String }, end: { type: String }, }, }, default: {} },
    additional_fields: { type: Map, of: Schema.Types.Mixed, default: {} }
}, { timestamps: true });


productSchema.index({ name: "text", tags: "text", category: "text" });
productSchema.index({ product_code: 1, vendor_name: 1 });
productSchema.index({ country: 1, regions: 1 });

const Products_v1 = mongoose.model(COLLECTION.PRODUCTS_V1, productSchema);
export default Products_v1;
