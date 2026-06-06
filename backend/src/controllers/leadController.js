const pool = require('../db/pool');
const { generateRef } = require('../utils/refNumber');
const { logActivity } = require('../utils/activity');
const projectController = require('./projectController');

async function list(req, res, next) {
  try {
    const { search, stage, source, min_value, max_value, from_date, to_date } = req.query;
    const params = [];
    const conditions = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(l.ref_number ILIKE $${params.length} OR l.project_name ILIKE $${params.length} OR c.full_name ILIKE $${params.length})`
      );
    }
    if (stage) { params.push(stage); conditions.push(`l.stage = $${params.length}`); }
    if (source) { params.push(source); conditions.push(`l.source = $${params.length}`); }
    if (min_value) { params.push(min_value); conditions.push(`l.value >= $${params.length}`); }
    if (max_value) { params.push(max_value); conditions.push(`l.value <= $${params.length}`); }
    if (from_date) { params.push(from_date); conditions.push(`l.created_at >= $${params.length}`); }
    if (to_date) { params.push(to_date); conditions.push(`l.created_at <= $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT l.*, c.full_name AS client_name, c.company_name,
        EXTRACT(DAY FROM NOW() - l.stage_entered_at)::INTEGER AS days_in_stage
       FROM leads l
       LEFT JOIN clients c ON c.id = l.client_id
       ${where}
       ORDER BY l.stage_entered_at ASC`,
      params
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function get(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT l.*, c.full_name AS client_name, c.company_name
       FROM leads l LEFT JOIN clients c ON c.id = l.client_id
       WHERE l.id = $1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Lead not found' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const ref = await generateRef('LEAD', db);
    const { client_id, project_name, value, stage, source, notes } = req.body;

    const { rows } = await db.query(
      `INSERT INTO leads (ref_number, client_id, project_name, value, stage, source, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [ref, client_id, project_name, value || 0, stage || 'New Lead', source, notes]
    );

    await logActivity('lead', rows[0].id, ref, `Lead ${ref} created — ${project_name}`, null, db);
    await db.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await db.query('ROLLBACK');
    next(err);
  } finally {
    db.release();
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const { client_id, project_name, value, source, notes } = req.body;

    const { rows } = await pool.query(
      `UPDATE leads SET client_id=$1, project_name=$2, value=$3, source=$4, notes=$5, updated_at=NOW()
       WHERE id=$6 RETURNING *`,
      [client_id, project_name, value, source, notes, id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Lead not found' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function updateStage(req, res, next) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const { id } = req.params;
    const { stage, loss_reason } = req.body;

    const { rows: existing } = await db.query('SELECT * FROM leads WHERE id = $1', [id]);
    if (!existing.length) return res.status(404).json({ error: 'Lead not found' });

    const lead = existing[0];

    const { rows } = await db.query(
      `UPDATE leads SET stage=$1, loss_reason=$2, stage_entered_at=NOW(), updated_at=NOW()
       WHERE id=$3 RETURNING *`,
      [stage, loss_reason || null, id]
    );

    await logActivity('lead', id, lead.ref_number, `Stage changed to ${stage}`, { from: lead.stage, to: stage }, db);

    // Auto-create project on Won
    if (stage === 'Won' && lead.stage !== 'Won') {
      const projRef = await generateRef('PROJECT', db);
      const { rows: projRows } = await db.query(
        `INSERT INTO projects (ref_number, name, client_id, lead_id, status)
         VALUES ($1,$2,$3,$4,'Active') RETURNING *`,
        [projRef, lead.project_name, lead.client_id, id]
      );

      await db.query(
        `INSERT INTO notifications (type, title, message, ref_number, entity_type, entity_id)
         VALUES ('lead_won', 'Lead Won — Project Created',
           $1, $2, 'project', $3)`,
        [`Lead ${lead.ref_number} won — Project ${projRef} created`, projRef, projRows[0].id]
      );

      await logActivity('project', projRows[0].id, projRef, `Project ${projRef} auto-created from lead ${lead.ref_number}`, null, db);
    }

    // Notification if lost
    if (stage === 'Lost') {
      await db.query(
        `INSERT INTO notifications (type, title, message, ref_number, entity_type, entity_id)
         VALUES ('lead_lost', 'Lead Marked as Lost', $1, $2, 'lead', $3)`,
        [`Lead ${lead.ref_number} (${lead.project_name}) marked as lost`, lead.ref_number, id]
      );
    }

    await db.query('COMMIT');
    res.json(rows[0]);
  } catch (err) {
    await db.query('ROLLBACK');
    next(err);
  } finally {
    db.release();
  }
}

async function remove(req, res, next) {
  try {
    await pool.query('DELETE FROM leads WHERE id = $1', [req.params.id]);
    res.json({ message: 'Lead deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, get, create, update, updateStage, remove };
