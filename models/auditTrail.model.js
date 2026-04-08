import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";

const auditSchema = new mongoose.Schema({
  entity: { type: String, required: true },
  entity_id: { type: mongoose.Schema.Types.ObjectId, required: true },
  actor_type: { type: String, enum: ['system', 'user', 'vendor', 'delivery_agent'], default: 'system' },
  actor_id: { type: mongoose.Schema.Types.ObjectId, default: null },
  action: { type: String, required: true },
  old: { type: mongoose.Schema.Types.Mixed },
  new: { type: mongoose.Schema.Types.Mixed },
  reason: { type: String, default: null },
  meta: { type: mongoose.Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now }
});

auditSchema.index({ entity: 1, entity_id: 1, createdAt: -1 });

const AuditTrail = mongoose.model(COLLECTION.AUDIT_TRAILS, auditSchema);
export default AuditTrail;


