const pool = require('../db/pool');
const { generateRef, generateMilestoneRef } = require('../utils/refNumber');
const { logActivity } = require('../utils/activity');

async function list(req, res, next) {
  try {
    const { search, status, client_id, project_id } = req.query;
    const params = [];
    const conditions = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(i.ref_number ILIKE $${params.length} OR c.full_name ILIKE $${params.length})`);
    }
    if (status) { params.push(status); conditions.push(`i.status = $${params.length}`); }
    if (client_id) { params.push(client_id); conditions.push(`i.client_id = $${params.length}`); }
    if (project_id) { params.push(project_id); conditions.push(`i.project_id = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT i.*, c.full_name AS client_name, p.ref_number AS project_ref, p.name AS project_name
       FROM invoices i
       JOIN clients c ON c.id = i.client_id
       LEFT JOIN projects p ON p.id = i.project_id
       ${where}
       ORDER BY i.created_at DESC`,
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
      `SELECT i.*, c.full_name AS client_name, c.email AS client_email,
        c.company_name, c.phone AS client_phone,
        p.ref_number AS project_ref, p.name AS project_name
       FROM invoices i
       JOIN clients c ON c.id = i.client_id
       LEFT JOIN projects p ON p.id = i.project_id
       WHERE i.id = $1`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Invoice not found' });

    const [items, milestones] = await Promise.all([
      pool.query('SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY sort_order', [id]),
      pool.query('SELECT * FROM payment_milestones WHERE invoice_id = $1 ORDER BY created_at', [id]),
    ]);

    res.json({ ...rows[0], items: items.rows, milestones: milestones.rows });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const ref = await generateRef('INVOICE', db);
    const { client_id, project_id, date_issued, due_date, tax_rate, notes, items = [], milestones = [] } = req.body;

    // Calculate totals
    const subtotal = items.reduce((sum, it) => sum + (it.quantity * it.unit_price), 0);
    const taxAmount = subtotal * ((tax_rate || 0) / 100);
    const total = subtotal + taxAmount;

    const { rows } = await db.query(
      `INSERT INTO invoices (ref_number, client_id, project_id, date_issued, due_date, subtotal, tax_rate, tax_amount, total, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [ref, client_id, project_id || null, date_issued, due_date, subtotal, tax_rate || 0, taxAmount, total, notes]
    );
    const invoice = rows[0];

    // Insert line items
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      await db.query(
        'INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, sort_order) VALUES ($1,$2,$3,$4,$5)',
        [invoice.id, it.description, it.quantity, it.unit_price, i]
      );
    }

    // Insert milestones
    for (let i = 0; i < milestones.length; i++) {
      const ms = milestones[i];
      const msRef = `PAY-${String(i + 1).padStart(3, '0')}`;
      await db.query(
        `INSERT INTO payment_milestones (ref_number, invoice_id, description, percentage, amount, due_date)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [msRef, invoice.id, ms.description, ms.percentage || null, ms.amount, ms.due_date || null]
      );
    }

    await logActivity('invoice', invoice.id, ref, `Invoice ${ref} created`, null, db);
    await db.query('COMMIT');
    res.status(201).json(invoice);
  } catch (err) {
    await db.query('ROLLBACK');
    next(err);
  } finally {
    db.release();
  }
}

async function update(req, res, next) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const { id } = req.params;
    const { client_id, project_id, date_issued, due_date, tax_rate, notes, status, items = [] } = req.body;

    const subtotal = items.reduce((sum, it) => sum + (it.quantity * it.unit_price), 0);
    const taxAmount = subtotal * ((tax_rate || 0) / 100);
    const total = subtotal + taxAmount;

    const { rows } = await db.query(
      `UPDATE invoices SET client_id=$1, project_id=$2, date_issued=$3, due_date=$4,
        subtotal=$5, tax_rate=$6, tax_amount=$7, total=$8, notes=$9, status=$10, updated_at=NOW()
       WHERE id=$11 RETURNING *`,
      [client_id, project_id || null, date_issued, due_date, subtotal, tax_rate || 0, taxAmount, total, notes, status, id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Invoice not found' });

    // Replace line items
    await db.query('DELETE FROM invoice_items WHERE invoice_id = $1', [id]);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      await db.query(
        'INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, sort_order) VALUES ($1,$2,$3,$4,$5)',
        [id, it.description, it.quantity, it.unit_price, i]
      );
    }

    await logActivity('invoice', id, rows[0].ref_number, `Invoice updated — status: ${status}`, null, db);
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
    await pool.query('DELETE FROM invoices WHERE id = $1', [req.params.id]);
    res.json({ message: 'Invoice deleted' });
  } catch (err) {
    next(err);
  }
}

// --- Milestones ---
async function addMilestone(req, res, next) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const { id } = req.params;
    const { description, percentage, amount, due_date } = req.body;
    const msRef = await generateMilestoneRef(id, db);

    const { rows } = await db.query(
      `INSERT INTO payment_milestones (ref_number, invoice_id, description, percentage, amount, due_date)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [msRef, id, description, percentage || null, amount, due_date || null]
    );
    await db.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await db.query('ROLLBACK');
    next(err);
  } finally {
    db.release();
  }
}

async function updateMilestone(req, res, next) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const { msId } = req.params;
    const { description, percentage, amount, due_date, status, date_paid } = req.body;

    const { rows } = await db.query(
      `UPDATE payment_milestones SET description=$1, percentage=$2, amount=$3,
        due_date=$4, status=$5, date_paid=$6, updated_at=NOW()
       WHERE id=$7 RETURNING *`,
      [description, percentage || null, amount, due_date || null, status, date_paid || null, msId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Milestone not found' });

    // Recalculate invoice amount_paid and status
    const invoiceId = rows[0].invoice_id;
    const { rows: ms } = await db.query(
      'SELECT SUM(amount) AS paid FROM payment_milestones WHERE invoice_id = $1 AND status = $2',
      [invoiceId, 'Paid']
    );
    const amountPaid = parseFloat(ms[0].paid || 0);

    const { rows: inv } = await db.query('SELECT total FROM invoices WHERE id = $1', [invoiceId]);
    const total = parseFloat(inv[0].total);

    let newStatus;
    if (amountPaid >= total) newStatus = 'Paid';
    else if (amountPaid > 0) newStatus = 'Partially Paid';
    else newStatus = 'Sent';

    const { rows: updatedInv } = await db.query(
      'UPDATE invoices SET amount_paid=$1, status=$2, updated_at=NOW() WHERE id=$3 RETURNING ref_number',
      [amountPaid, newStatus, invoiceId]
    );

    if (status === 'Paid') {
      await logActivity('invoice', invoiceId, updatedInv[0].ref_number,
        `Milestone ${rows[0].ref_number} marked as Paid — $${amount}`, null, db);

      await db.query(
        `INSERT INTO notifications (type, title, message, ref_number, entity_type, entity_id)
         VALUES ('payment_received', 'Payment Received',
           $1, $2, 'invoice', $3)`,
        [`Invoice ${updatedInv[0].ref_number} — milestone ${rows[0].ref_number} paid`, updatedInv[0].ref_number, invoiceId]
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

async function deleteMilestone(req, res, next) {
  try {
    await pool.query('DELETE FROM payment_milestones WHERE id = $1', [req.params.msId]);
    res.json({ message: 'Milestone deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, get, create, update, remove, addMilestone, updateMilestone, deleteMilestone };
