const cron = require('node-cron');
const pool = require('../db/pool');

// Run every day at 08:00 — generate notifications for overdue invoices, stale leads, upcoming deadlines
cron.schedule('0 8 * * *', async () => {
  try {
    // 1. Mark overdue invoices
    const { rows: overdueInvoices } = await pool.query(
      `UPDATE invoices SET status = 'Overdue'
       WHERE status NOT IN ('Paid', 'Draft', 'Overdue') AND due_date < CURRENT_DATE
       RETURNING id, ref_number`
    );
    for (const inv of overdueInvoices) {
      const exists = await pool.query(
        `SELECT 1 FROM notifications WHERE entity_id = $1 AND type = 'invoice_overdue' AND is_read = FALSE`,
        [inv.id]
      );
      if (!exists.rows.length) {
        await pool.query(
          `INSERT INTO notifications (type, title, message, ref_number, entity_type, entity_id)
           VALUES ('invoice_overdue', 'Invoice Overdue', $1, $2, 'invoice', $3)`,
          [`Invoice ${inv.ref_number} is overdue`, inv.ref_number, inv.id]
        );
      }
    }

    // 2. Leads stale > 7 days
    const { rows: staleLeads } = await pool.query(
      `SELECT id, ref_number, project_name FROM leads
       WHERE stage NOT IN ('Won', 'Lost')
         AND stage_entered_at < NOW() - INTERVAL '7 days'`
    );
    for (const lead of staleLeads) {
      const exists = await pool.query(
        `SELECT 1 FROM notifications WHERE entity_id = $1 AND type = 'lead_stale' AND is_read = FALSE`,
        [lead.id]
      );
      if (!exists.rows.length) {
        await pool.query(
          `INSERT INTO notifications (type, title, message, ref_number, entity_type, entity_id)
           VALUES ('lead_stale', 'Lead Sitting Too Long', $1, $2, 'lead', $3)`,
          [`Lead ${lead.ref_number} (${lead.project_name}) has been in the same stage for 7+ days`, lead.ref_number, lead.id]
        );
      }
    }

    // 3. Project deadlines tomorrow
    const { rows: deadlines } = await pool.query(
      `SELECT id, ref_number, name FROM projects
       WHERE deadline = CURRENT_DATE + INTERVAL '1 day' AND status = 'Active'`
    );
    for (const proj of deadlines) {
      await pool.query(
        `INSERT INTO notifications (type, title, message, ref_number, entity_type, entity_id)
         VALUES ('deadline_tomorrow', 'Deadline Tomorrow', $1, $2, 'project', $3)
         ON CONFLICT DO NOTHING`,
        [`${proj.ref_number} — ${proj.name} deadline is tomorrow`, proj.ref_number, proj.id]
      );
    }

    console.log('Scheduled jobs ran successfully');
  } catch (err) {
    console.error('Scheduler error:', err.message);
  }
});
