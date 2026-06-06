const pool = require('../db/pool');

async function logActivity(entityType, entityId, refNumber, action, details = null, client = null) {
  const db = client || pool;
  await db.query(
    `INSERT INTO activity_log (entity_type, entity_id, ref_number, action, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [entityType, entityId, refNumber, action, details ? JSON.stringify(details) : null]
  );
}

module.exports = { logActivity };
