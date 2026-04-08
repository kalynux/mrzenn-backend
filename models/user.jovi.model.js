import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";

const CartItemSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.PRODUCTS, required: false },
  sku: { type: String, required: false },
  qty: { type: Number, default: 1 },
  price_at_intent: { type: Number }, // integer minor units
}, { _id: false });

const PersonaSchema = new mongoose.Schema({
  use_persona: { type: Boolean, default: true },
  ai_model: { type: String, default: 'deepseek/deepseek-chat-v3-0324' },
  tone: { type: String, enum: ['friendly', 'formal', 'terse', 'sarcastic', 'empathic', 'brutal', 'direct'], default: 'friendly' },
  bio: { type: String, default: '' },
  preferences: {
    prefers_short_replies: { type: Boolean, default: false },
    language: { type: String, default: 'fr' },
    compact_mode: { type: Boolean, default: false }, // whether we use buttons or list message type when sending products templates
    ads_compact_mode: { type: Boolean, default: true },
  },
  updated_at: { type: Date, default: Date.now }
}, { _id: false });

const userSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true, index: true },
  phone_verified: { type: Boolean, default: false },

  email: { type: String, index: true, sparse: true },
  email_verified: { type: Boolean, default: false },

  roles: { type: [String], default: ['customer'], index: true },

  name: { type: String, default: null },
  display_name: { type: String, default: null },
  avatar_url: { type: String, default: null },

  country: { type: String, default: 'CM' },
  region: { type: String, default: 'centre' },
  locale: { type: String, default: 'fr-CM' },
  timezone: { type: String, default: 'Africa/Douala' },
  currency: { type: String, default: 'XAF' },

  persona: { type: PersonaSchema, default: () => ({}) },

  consent: {
    analytics: { type: Boolean, default: false },
    marketing: { type: Boolean, default: false },
    data_processing_agreed_at: { type: Date }
  },

  wa_binding: {
    wa_phone_id: { type: String, required: true, unique: true, index: true },
    bound_at: { type: Date, default: null },
    last_seen_at: { type: Date, default: null }
  },

  cart_intent: {
    items: { type: [CartItemSchema], default: [] },
    prepared_at: { type: Date, default: null },
    prepared_by_bot: { type: Boolean, default: true }
  },

  wallet: {
    balance: { type: Number, default: 0 },
    currency: { type: String, default: 'XAF' },
    updated_at: { type: Date, default: null }
  },

  deleted: { type: Boolean, default: false },
  deleted_at: { type: Date, default: null },

  recent_product_code: { type: String, default: null }

}, { timestamps: true });

userSchema.index({ phone: 1 }, { unique: true });
userSchema.index({ roles: 1, country: 1 });

const Users = mongoose.model(COLLECTION.USERS, userSchema);
export default Users;


