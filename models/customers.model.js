import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";
import { Common } from "../services/common.service.js";


const customersSchema = new mongoose.Schema({
    name: { type: String },
    language: { type: String, enum: ['en', 'fr'] },
    whatsapp: { type: String, required: true },
    lastProduct: { type: String, default: null },
}, { timestamps: true });

const Customers = mongoose.model(COLLECTION.CUSTOMERS, customersSchema);
export default Customers;
