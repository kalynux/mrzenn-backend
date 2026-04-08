import AuditTrail from "../models/auditTrail.model.js";

export async function writeAudit({ entity, entityId, actorType = 'system', actorId = null, action, oldObj = null, newObj = null, reason = null, meta = {} }) {
  await AuditTrail.create({
    entity,
    entity_id: entityId,
    actor_type: actorType,
    actor_id: actorId,
    action,
    old: oldObj,
    new: newObj,
    reason,
    meta,
    createdAt: new Date()
  });
}


