const pool = require('../db/pool');
const { generateRef } = require('../utils/refNumber');
const { logActivity } = require('../utils/activity');
const { cloudinary, uploadToCloudinary } = require('../config/cloudinary');

async function list(req, res, next) {
  try {
    const { search, source, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const params = [];
    const conditions = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(c.full_name ILIKE $${params.length} OR c.email ILIKE $${params.length} OR c.ref_number ILIKE $${params.length} OR c.company_name ILIKE $${params.length})`
      );
    }
    if (source) {
      params.push(source);
      conditions.push(`c.source = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(limit, offset);

    const { rows } = await pool.query(
      `SELECT c.*,
        (SELECT COUNT(*) FROM projects p WHERE p.client_id = c.id) AS project_count,
        (SELECT COUNT(*) FROM invoices i WHERE i.client_id = c.id) AS invoice_count
       FROM clients c
       ${where}
       ORDER BY c.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    const countParams = params.slice(0, params.length - 2);
    const { rows: countRows } = await pool.query(
      `SELECT COUNT(*) FROM clients c ${where}`,
      countParams
    );

    res.json({ clients: rows, total: parseInt(countRows[0].count) });
  } catch (err) {
    next(err);
  }
}

async function get(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await pool.query('SELECT * FROM clients WHERE id = $1', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Client not found' });

    const client = rows[0];

    const [projects, invoices, docs] = await Promise.all([
      pool.query('SELECT id, ref_number, name, status, deadline FROM projects WHERE client_id = $1 ORDER BY created_at DESC', [id]),
      pool.query('SELECT id, ref_number, status, total, date_issued, due_date FROM invoices WHERE client_id = $1 ORDER BY created_at DESC', [id]),
      pool.query('SELECT * FROM documents WHERE client_id = $1 ORDER BY uploaded_at DESC', [id]),
    ]);

    res.json({
      ...client,
      projects: projects.rows,
      invoices: invoices.rows,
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
    const ref = await generateRef('CLIENT', db);
    const { full_name, company_name, phone, email, country, source, notes } = req.body;

    const { rows } = await db.query(
      `INSERT INTO clients (ref_number, full_name, company_name, phone, email, country, source, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [ref, full_name, company_name, phone, email, country, source, notes]
    );

    await logActivity('client', rows[0].id, ref, `Client ${ref} created`, null, db);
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
    const { full_name, company_name, phone, email, country, source, notes } = req.body;

    const { rows } = await pool.query(
      `UPDATE clients SET
        full_name=$1, company_name=$2, phone=$3, email=$4,
        country=$5, source=$6, notes=$7, updated_at=NOW()
       WHERE id=$8 RETURNING *`,
      [full_name, company_name, phone, email, country, source, notes, id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Client not found' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM clients WHERE id = $1', [id]);
    res.json({ message: 'Client deleted' });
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
      `INSERT INTO documents (client_id, name, cloudinary_public_id, cloudinary_url, file_type, file_size)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [id, req.file.originalname, result.public_id, result.secure_url, req.file.mimetype, req.file.size]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function deleteDocument(req, res, next) {
  try {
    const { docId } = req.params;
    const { rows } = await pool.query('SELECT * FROM documents WHERE id = $1', [docId]);
    if (!rows.length) return res.status(404).json({ error: 'Document not found' });

    await cloudinary.uploader.destroy(rows[0].cloudinary_public_id, { resource_type: 'auto' });
    await pool.query('DELETE FROM documents WHERE id = $1', [docId]);
    res.json({ message: 'Document deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, get, create, update, remove, uploadDocument, deleteDocument };
