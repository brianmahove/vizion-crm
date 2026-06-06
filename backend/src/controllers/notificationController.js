const pool = require('../db/pool');

async function list(req, res, next) {
  try {
    const { unread_only } = req.query;
    const where = unread_only === 'true' ? 'WHERE is_read = FALSE' : '';
    const { rows } = await pool.query(
      `SELECT * FROM notifications ${where} ORDER BY created_at DESC LIMIT 50`
    );
    const { rows: countRows } = await pool.query(
      'SELECT COUNT(*) FROM notifications WHERE is_read = FALSE'
    );
    res.json({ notifications: rows, unread_count: parseInt(countRows[0].count) });
  } catch (err) {
    next(err);
  }
}

async function markRead(req, res, next) {
  try {
    const { id } = req.params;
    await pool.query('UPDATE notifications SET is_read = TRUE WHERE id = $1', [id]);
    res.json({ message: 'Marked as read' });
  } catch (err) {
    next(err);
  }
}

async function markAllRead(req, res, next) {
  try {
    await pool.query('UPDATE notifications SET is_read = TRUE WHERE is_read = FALSE');
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await pool.query('DELETE FROM notifications WHERE id = $1', [req.params.id]);
    res.json({ message: 'Notification deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, markRead, markAllRead, remove };
