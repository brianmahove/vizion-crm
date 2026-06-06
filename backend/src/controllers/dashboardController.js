const pool = require('../db/pool');

async function summary(req, res, next) {
  try {
    const [
      activeProjects,
      leadsInPipeline,
      revenueThisMonth,
      revenueLastMonth,
      outstandingTotal,
      overdueCount,
      upcomingDeadlines,
      recentActivity,
    ] = await Promise.all([
      // Active projects count
      pool.query("SELECT COUNT(*) FROM projects WHERE status = 'Active'"),

      // Leads in pipeline (not won/lost) and their total value
      pool.query(
        `SELECT COUNT(*) AS count, COALESCE(SUM(value), 0) AS total_value
         FROM leads WHERE stage NOT IN ('Won', 'Lost')`
      ),

      // Revenue this month (paid milestones)
      pool.query(
        `SELECT COALESCE(SUM(pm.amount), 0) AS total
         FROM payment_milestones pm
         WHERE pm.status = 'Paid'
           AND date_trunc('month', pm.date_paid::date) = date_trunc('month', CURRENT_DATE)`
      ),

      // Revenue last month
      pool.query(
        `SELECT COALESCE(SUM(pm.amount), 0) AS total
         FROM payment_milestones pm
         WHERE pm.status = 'Paid'
           AND date_trunc('month', pm.date_paid::date) = date_trunc('month', CURRENT_DATE - INTERVAL '1 month')`
      ),

      // Outstanding payments (sent + partially paid invoices)
      pool.query(
        `SELECT COALESCE(SUM(total - amount_paid), 0) AS total
         FROM invoices WHERE status IN ('Sent', 'Partially Paid', 'Overdue')`
      ),

      // Overdue invoices count
      pool.query(
        `SELECT COUNT(*) FROM invoices
         WHERE status NOT IN ('Paid', 'Draft') AND due_date < CURRENT_DATE`
      ),

      // Upcoming deadlines (projects + phases in next 7 days)
      pool.query(
        `SELECT 'project' AS type, ref_number, name AS title, deadline AS date
         FROM projects
         WHERE deadline BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
           AND status = 'Active'
         UNION ALL
         SELECT 'phase' AS type, pp.id::text AS ref_number,
           p.ref_number || ' — ' || pp.name AS title, pp.deadline AS date
         FROM project_phases pp
         JOIN projects p ON p.id = pp.project_id
         WHERE pp.deadline BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
           AND pp.status != 'Completed'
         ORDER BY date ASC
         LIMIT 10`
      ),

      // Recent activity
      pool.query(
        `SELECT * FROM activity_log ORDER BY created_at DESC LIMIT 15`
      ),
    ]);

    // Mark overdue invoices
    await pool.query(
      `UPDATE invoices SET status = 'Overdue'
       WHERE status NOT IN ('Paid', 'Draft', 'Overdue')
         AND due_date < CURRENT_DATE`
    );

    res.json({
      active_projects: parseInt(activeProjects.rows[0].count),
      leads_in_pipeline: {
        count: parseInt(leadsInPipeline.rows[0].count),
        total_value: parseFloat(leadsInPipeline.rows[0].total_value),
      },
      revenue_this_month: parseFloat(revenueThisMonth.rows[0].total),
      revenue_last_month: parseFloat(revenueLastMonth.rows[0].total),
      outstanding_total: parseFloat(outstandingTotal.rows[0].total),
      overdue_count: parseInt(overdueCount.rows[0].count),
      upcoming_deadlines: upcomingDeadlines.rows,
      recent_activity: recentActivity.rows,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { summary };
