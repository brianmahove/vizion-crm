const pool = require('../db/pool');

async function generateRef(entityType, client = null) {
  const db = client || pool;
  const year = new Date().getFullYear();

  // Entities that don't use year in their ref
  const noYear = entityType === 'CLIENT';
  const yearKey = noYear ? 0 : year;

  const { rows } = await db.query(
    `INSERT INTO ref_sequences (entity_type, year, last_seq)
     VALUES ($1, $2, 1)
     ON CONFLICT (entity_type, year)
     DO UPDATE SET last_seq = ref_sequences.last_seq + 1
     RETURNING last_seq`,
    [entityType, yearKey]
  );

  const seq = rows[0].last_seq;
  const padded = String(seq).padStart(3, '0');

  switch (entityType) {
    case 'CLIENT':  return `CLT-${padded}`;
    case 'LEAD':    return `LEAD-${year}-${padded}`;
    case 'PROJECT': return `PRJ-${year}-${padded}`;
    case 'INVOICE': return `INV-${year}-${padded}`;
    default:        return `${entityType}-${padded}`;
  }
}

async function generateMilestoneRef(invoiceId, client = null) {
  const db = client || pool;
  const { rows } = await db.query(
    'SELECT COUNT(*) AS cnt FROM payment_milestones WHERE invoice_id = $1',
    [invoiceId]
  );
  const next = parseInt(rows[0].cnt, 10) + 1;
  return `PAY-${String(next).padStart(3, '0')}`;
}

module.exports = { generateRef, generateMilestoneRef };
