import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

const TYPE_ICONS = {
  invoice_overdue: '🚨',
  lead_stale: '⏳',
  deadline_tomorrow: '📅',
  lead_won: '🎉',
  lead_lost: '😔',
  payment_received: '💰',
  project_complete: '✅',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const navigate = useNavigate();

  const load = () => api.get('/notifications').then(r => {
    setNotifications(r.data.notifications);
    setUnread(r.data.unread_count);
  });

  useEffect(() => { load(); }, []);

  async function markRead(id) {
    await api.patch(`/notifications/${id}/read`);
    setNotifications(n => n.map(x => x.id === id ? { ...x, is_read: true } : x));
    setUnread(u => Math.max(0, u - 1));
  }

  async function markAllRead() {
    await api.patch('/notifications/read-all');
    setNotifications(n => n.map(x => ({ ...x, is_read: true })));
    setUnread(0);
  }

  async function deleteNotification(id) {
    await api.delete(`/notifications/${id}`);
    setNotifications(n => n.filter(x => x.id !== id));
  }

  function getNavTarget(n) {
    if (!n.entity_type || !n.entity_id) return null;
    if (n.entity_type === 'invoice') return `/invoices/${n.entity_id}`;
    if (n.entity_type === 'project') return `/projects/${n.entity_id}`;
    if (n.entity_type === 'lead') return `/leads`;
    return null;
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={`${unread} unread`}
        actions={unread > 0 && <Button variant="secondary" onClick={markAllRead}>Mark all read</Button>}
      />

      <Card padding="0">
        {notifications.length === 0 && (
          <p style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>No notifications.</p>
        )}
        {notifications.map(n => {
          const target = getNavTarget(n);
          return (
            <div
              key={n.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 14,
                padding: '14px 20px',
                borderBottom: '1px solid var(--gray-100)',
                background: n.is_read ? 'white' : '#f0f7ff',
                transition: 'background 0.15s',
              }}
            >
              <span style={{ fontSize: 22, flexShrink: 0, marginTop: 2 }}>{TYPE_ICONS[n.type] || '🔔'}</span>
              <div
                style={{ flex: 1, cursor: target ? 'pointer' : 'default' }}
                onClick={() => target && navigate(target)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{n.title}</span>
                  {n.ref_number && <span className="ref-number">{n.ref_number}</span>}
                </div>
                <p style={{ fontSize: 12, color: 'var(--gray-600)', lineHeight: 1.4 }}>{n.message}</p>
                <p style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 4 }}>{new Date(n.created_at).toLocaleString()}</p>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                {!n.is_read && (
                  <button onClick={() => markRead(n.id)} style={{ fontSize: 11, background: 'var(--accent)', color: 'white', border: 'none', borderRadius: 4, padding: '3px 8px', cursor: 'pointer' }}>Read</button>
                )}
                <button onClick={() => deleteNotification(n.id)} style={{ background: 'none', border: 'none', color: 'var(--gray-400)', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>
              </div>
            </div>
          );
        })}
      </Card>
    </div>
  );
}
