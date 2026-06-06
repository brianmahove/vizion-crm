import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';

export default function NotificationBell() {
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  async function fetchNotifications() {
    try {
      const res = await api.get('/notifications?unread_only=true');
      setNotifications(res.data.notifications.slice(0, 5));
      setUnread(res.data.unread_count);
    } catch {}
  }

  async function markAllRead() {
    await api.patch('/notifications/read-all');
    setUnread(0);
    setNotifications([]);
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          background: 'none', border: 'none', cursor: 'pointer',
          fontSize: 20, position: 'relative', padding: '4px',
          color: 'var(--gray-600)',
        }}
      >
        🔔
        {unread > 0 && (
          <span style={{
            position: 'absolute', top: 0, right: 0,
            background: 'var(--danger)', color: 'white',
            borderRadius: '999px', fontSize: 10, fontWeight: 700,
            minWidth: 16, height: 16, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            padding: '0 3px',
          }}>
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div style={{
          position: 'absolute', right: 0, top: 36,
          background: 'white', borderRadius: 'var(--radius)',
          boxShadow: 'var(--shadow-lg)', width: 320, zIndex: 100,
          border: '1px solid var(--gray-200)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid var(--gray-200)' }}>
            <strong style={{ fontSize: 13 }}>Notifications</strong>
            {unread > 0 && <button onClick={markAllRead} style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: 12, cursor: 'pointer' }}>Mark all read</button>}
          </div>
          {notifications.length === 0 ? (
            <p style={{ padding: '20px 16px', color: 'var(--gray-400)', textAlign: 'center', fontSize: 13 }}>No new notifications</p>
          ) : (
            notifications.map(n => (
              <div key={n.id} style={{ padding: '10px 16px', borderBottom: '1px solid var(--gray-100)', fontSize: 12 }}>
                <div style={{ fontWeight: 600, marginBottom: 2 }}>{n.title}</div>
                <div style={{ color: 'var(--gray-600)' }}>{n.message}</div>
              </div>
            ))
          )}
          <button
            onClick={() => { setOpen(false); navigate('/notifications'); }}
            style={{ width: '100%', padding: '10px', background: 'none', border: 'none', color: 'var(--accent)', fontSize: 12, fontWeight: 600, cursor: 'pointer', borderTop: '1px solid var(--gray-200)' }}
          >
            View all notifications
          </button>
        </div>
      )}
    </div>
  );
}
