import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";

const pendingCountrySchema = new mongoose.Schema({
    phone: { type: String, required: true, index: true },
    name: { type: String, default: null },
    detected_at: { type: Date, default: Date.now },
    reason: { type: String, default: 'no_country_match' }
});


const PendingCountries = mongoose.model(COLLECTION.PENDING_COUNTRIES, pendingCountrySchema);
export default PendingCountries;


