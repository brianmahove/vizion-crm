import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { Input, Select, Textarea } from '../../components/common/FormField';

const STATUSES = ['Active', 'On Hold', 'Completed', 'Cancelled'];

function AddProjectForm({ clients, onSave, onClose }) {
  const [form, setForm] = useState({ name: '', description: '', client_id: '', status: 'Active', start_date: '', deadline: '', notes: '' });
  const [phases, setPhases] = useState([{ name: 'Discovery', deadline: '' }, { name: 'Development', deadline: '' }]);
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try { await onSave({ ...form, phases: phases.filter(p => p.name.trim()) }); onClose(); }
    finally { setLoading(false); }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Input label="Project Name" required value={form.name} onChange={set('name')} />
        <Select label="Client" value={form.client_id} onChange={set('client_id')}>
          <option value="">— Select client —</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
        </Select>
        <Input label="Start Date" type="date" value={form.start_date} onChange={set('start_date')} />
        <Input label="Deadline" type="date" value={form.deadline} onChange={set('deadline')} />
        <Select label="Status" value={form.status} onChange={set('status')}>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </Select>
      </div>
      <Textarea label="Description" value={form.description} onChange={set('description')} rows={2} />

      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--gray-700)' }}>Phases</label>
          <button type="button" onClick={() => setPhases(p => [...p, { name: '', deadline: '' }])} style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: 12, cursor: 'pointer' }}>+ Add Phase</button>
        </div>
        {phases.map((ph, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 8, marginBottom: 8, alignItems: 'center' }}>
            <input
              placeholder="Phase name"
              value={ph.name}
              onChange={e => setPhases(p => p.map((x, j) => j === i ? { ...x, name: e.target.value } : x))}
              style={{ padding: '7px 10px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius)', fontSize: 13 }}
            />
            <input
              type="date"
              value={ph.deadline}
              onChange={e => setPhases(p => p.map((x, j) => j === i ? { ...x, deadline: e.target.value } : x))}
              style={{ padding: '7px 10px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius)', fontSize: 13 }}
            />
            <button type="button" onClick={() => setPhases(p => p.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 18 }}>×</button>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <Button variant="ghost" onClick={onClose} type="button">Cancel</Button>
        <Button type="submit" disabled={loading}>{loading ? 'Saving…' : 'Create Project'}</Button>
      </div>
    </form>
  );
}

function ProgressBar({ done, total }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>Progress</span>
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--primary)' }}>{pct}%</span>
      </div>
      <div style={{ height: 5, background: 'var(--gray-200)', borderRadius: 999 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: 'var(--primary)', borderRadius: 999, transition: 'width 0.3s' }} />
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (search) params.set('search', search);
    const res = await api.get(`/projects?${params}`);
    setProjects(res.data);
  }, [statusFilter, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.get('/clients').then(r => setClients(r.data.clients)); }, []);

  async function addProject(form) {
    await api.post('/projects', form);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} projects`}
        actions={<Button onClick={() => setShowAdd(true)}>+ New Project</Button>}
      />

      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <input
          placeholder="Search projects…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: 1, padding: '7px 12px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius)', fontSize: 13 }}
        />
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          style={{ padding: '7px 12px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius)', fontSize: 13 }}
        >
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
        {projects.length === 0 && (
          <p style={{ color: 'var(--gray-400)', gridColumn: '1/-1' }}>No projects found.</p>
        )}
        {projects.map(p => (
          <Card
            key={p.id}
            style={{ cursor: 'pointer', transition: 'box-shadow 0.15s' }}
            onClick={() => navigate(`/projects/${p.id}`)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="ref-number">{p.ref_number}</span>
              <Badge status={p.status} />
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{p.name}</h3>
            <p style={{ fontSize: 12, color: 'var(--gray-500)', marginBottom: 8 }}>{p.client_name || 'No client'}</p>
            {p.deadline && (
              <p style={{ fontSize: 12, color: new Date(p.deadline) < new Date() ? 'var(--danger)' : 'var(--gray-500)' }}>
                Deadline: {new Date(p.deadline).toLocaleDateString()}
              </p>
            )}
            <ProgressBar done={Number(p.phase_done)} total={Number(p.phase_total)} />
          </Card>
        ))}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New Project" width={600}>
        <AddProjectForm clients={clients} onSave={addProject} onClose={() => setShowAdd(false)} />
      </Modal>
    </div>
  );
}
