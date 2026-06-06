import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../api/axios';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';

function StatCard({ label, value, sub, color = 'var(--primary)', icon }) {
  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <p style={{ fontSize: 12, color: 'var(--gray-500)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</p>
          <p style={{ fontSize: 28, fontWeight: 700, color, marginTop: 4 }}>{value}</p>
          {sub && <p style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 4 }}>{sub}</p>}
        </div>
        <span style={{ fontSize: 28 }}>{icon}</span>
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/dashboard').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <p style={{ color: 'var(--gray-400)' }}>Loading dashboard…</p>;
  if (!data) return null;

  const revenueChart = [
    { name: 'Last Month', amount: data.revenue_last_month },
    { name: 'This Month', amount: data.revenue_this_month },
  ];

  const fmt = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 0 })}`;
  const revDiff = data.revenue_this_month - data.revenue_last_month;

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Your business at a glance" />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard label="Active Projects" value={data.active_projects} icon="📁" />
        <StatCard
          label="Leads in Pipeline"
          value={data.leads_in_pipeline.count}
          sub={`${fmt(data.leads_in_pipeline.total_value)} total value`}
          icon="🎯"
        />
        <StatCard
          label="Revenue This Month"
          value={fmt(data.revenue_this_month)}
          sub={revDiff >= 0 ? `▲ ${fmt(Math.abs(revDiff))} vs last month` : `▼ ${fmt(Math.abs(revDiff))} vs last month`}
          color={revDiff >= 0 ? 'var(--success)' : 'var(--danger)'}
          icon="💰"
        />
        <StatCard
          label="Outstanding"
          value={fmt(data.outstanding_total)}
          icon="⏳"
          color="var(--warning)"
        />
        <StatCard
          label="Overdue Invoices"
          value={data.overdue_count}
          icon="🚨"
          color={data.overdue_count > 0 ? 'var(--danger)' : 'var(--success)'}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        <Card>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Revenue Overview</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={revenueChart} barSize={40}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={12} />
              <YAxis hide />
              <Tooltip formatter={v => fmt(v)} />
              <Bar dataKey="amount" fill="var(--primary)" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Upcoming Deadlines</h3>
          {data.upcoming_deadlines.length === 0 ? (
            <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No deadlines in the next 7 days</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.upcoming_deadlines.map((d, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--gray-100)' }}>
                  <div>
                    <span className="ref-number" style={{ marginRight: 8 }}>{d.ref_number}</span>
                    <span style={{ fontSize: 13 }}>{d.title}</span>
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>{new Date(d.date).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Recent Activity</h3>
        {data.recent_activity.length === 0 ? (
          <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No recent activity</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {data.recent_activity.map(a => (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid var(--gray-100)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {a.ref_number && <span className="ref-number">{a.ref_number}</span>}
                  <span style={{ fontSize: 13, color: 'var(--gray-700)' }}>{a.action}</span>
                </div>
                <span style={{ fontSize: 12, color: 'var(--gray-400)', flexShrink: 0 }}>
                  {new Date(a.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
