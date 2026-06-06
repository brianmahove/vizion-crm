const pool = require('../db/pool');
const { generateRef } = require('../utils/refNumber');
const { logActivity } = require('../utils/activity');
const { uploadToCloudinary } = require('../config/cloudinary');

async function list(req, res, next) {
  try {
    const { search, status, client_id } = req.query;
    const params = [];
    const conditions = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(p.ref_number ILIKE $${params.length} OR p.name ILIKE $${params.length})`);
    }
    if (status) { params.push(status); conditions.push(`p.status = $${params.length}`); }
    if (client_id) { params.push(client_id); conditions.push(`p.client_id = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT p.*, c.full_name AS client_name, c.company_name,
        (SELECT COUNT(*) FROM project_phases ph WHERE ph.project_id = p.id) AS phase_total,
        (SELECT COUNT(*) FROM project_phases ph WHERE ph.project_id = p.id AND ph.status = 'Completed') AS phase_done
       FROM projects p
       LEFT JOIN clients c ON c.id = p.client_id
       ${where}
       ORDER BY p.created_at DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function get(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `SELECT p.*, c.full_name AS client_name, c.company_name
       FROM projects p LEFT JOIN clients c ON c.id = p.client_id
       WHERE p.id = $1`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Project not found' });

    const [phases, invoices, activity, docs] = await Promise.all([
      pool.query('SELECT * FROM project_phases WHERE project_id = $1 ORDER BY sort_order, created_at', [id]),
      pool.query('SELECT id, ref_number, status, total, date_issued, due_date FROM invoices WHERE project_id = $1 ORDER BY created_at DESC', [id]),
      pool.query('SELECT * FROM activity_log WHERE entity_id = $1 ORDER BY created_at DESC LIMIT 50', [id]),
      pool.query('SELECT * FROM documents WHERE project_id = $1 ORDER BY uploaded_at DESC', [id]),
    ]);

    res.json({
      ...rows[0],
      phases: phases.rows,
      invoices: invoices.rows,
      activity: activity.rows,
      documents: docs.rows,
    });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const ref = await generateRef('PROJECT', db);
    const { name, description, client_id, status, start_date, deadline, notes, phases } = req.body;

    const { rows } = await db.query(
      `INSERT INTO projects (ref_number, name, description, client_id, status, start_date, deadline, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [ref, name, description, client_id, status || 'Active', start_date, deadline, notes]
    );

    const project = rows[0];

    if (phases && phases.length) {
      for (let i = 0; i < phases.length; i++) {
        const ph = phases[i];
        await db.query(
          'INSERT INTO project_phases (project_id, name, deadline, sort_order) VALUES ($1,$2,$3,$4)',
          [project.id, ph.name, ph.deadline || null, i]
        );
      }
    }

    await logActivity('project', project.id, ref, `Project ${ref} created`, null, db);
    await db.query('COMMIT');
    res.status(201).json(project);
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
    const { name, description, client_id, status, start_date, deadline, notes } = req.body;

    const { rows } = await pool.query(
      `UPDATE projects SET name=$1, description=$2, client_id=$3, status=$4,
        start_date=$5, deadline=$6, notes=$7, updated_at=NOW()
       WHERE id=$8 RETURNING *`,
      [name, description, client_id, status, start_date, deadline, notes, id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Project not found' });

    await logActivity('project', id, rows[0].ref_number, `Project updated — status: ${status}`);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await pool.query('DELETE FROM projects WHERE id = $1', [req.params.id]);
    res.json({ message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
}

// --- Phases ---
async function addPhase(req, res, next) {
  try {
    const { id } = req.params;
    const { name, deadline, sort_order } = req.body;
    const { rows } = await pool.query(
      'INSERT INTO project_phases (project_id, name, deadline, sort_order) VALUES ($1,$2,$3,$4) RETURNING *',
      [id, name, deadline || null, sort_order || 0]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function updatePhase(req, res, next) {
  try {
    const { phaseId } = req.params;
    const { name, deadline, status, sort_order } = req.body;
    const { rows } = await pool.query(
      `UPDATE project_phases SET name=$1, deadline=$2, status=$3, sort_order=$4, updated_at=NOW()
       WHERE id=$5 RETURNING *`,
      [name, deadline, status, sort_order, phaseId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Phase not found' });

    // If all phases completed, consider notifying
    const { rows: proj } = await pool.query(
      'SELECT project_id FROM project_phases WHERE id = $1', [phaseId]
    );
    if (proj.length && status === 'Completed') {
      const { rows: allPhases } = await pool.query(
        'SELECT status FROM project_phases WHERE project_id = $1', [proj[0].project_id]
      );
      const allDone = allPhases.every(p => p.status === 'Completed');
      if (allDone) {
        const { rows: projInfo } = await pool.query('SELECT ref_number FROM projects WHERE id = $1', [proj[0].project_id]);
        if (projInfo.length) {
          await pool.query(
            `INSERT INTO notifications (type, title, message, ref_number, entity_type, entity_id)
             VALUES ('project_complete', 'All Phases Completed', $1, $2, 'project', $3)`,
            [`All phases for ${projInfo[0].ref_number} are now complete`, projInfo[0].ref_number, proj[0].project_id]
          );
        }
      }
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function deletePhase(req, res, next) {
  try {
    await pool.query('DELETE FROM project_phases WHERE id = $1', [req.params.phaseId]);
    res.json({ message: 'Phase deleted' });
  } catch (err) {
    next(err);
  }
}

async function uploadDocument(req, res, next) {
  try {
    const { id } = req.params;
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const result = await uploadToCloudinary(req.file.buffer);
    const { rows } = await pool.query(
      `INSERT INTO documents (project_id, name, cloudinary_public_id, cloudinary_url, file_type, file_size)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [id, req.file.originalname, result.public_id, result.secure_url, req.file.mimetype, req.file.size]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = { list, get, create, update, remove, addPhase, updatePhase, deletePhase, uploadDocument };
