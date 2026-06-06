import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../api/axios';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { Input, Select, Textarea } from '../../components/common/FormField';

const STATUSES = ['Active', 'On Hold', 'Completed', 'Cancelled'];
const PHASE_STATUSES = ['Pending', 'In Progress', 'Completed'];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({});
  const [addPhaseOpen, setAddPhaseOpen] = useState(false);
  const [newPhase, setNewPhase] = useState({ name: '', deadline: '' });

  const load = () => api.get(`/projects/${id}`).then(r => { setProject(r.data); setForm(r.data); }).finally(() => setLoading(false));
  useEffect(() => { load(); }, [id]);

  async function saveEdit(e) {
    e.preventDefault();
    await api.put(`/projects/${id}`, form);
    load();
    setEditOpen(false);
  }

  async function addPhase(e) {
    e.preventDefault();
    await api.post(`/projects/${id}/phases`, newPhase);
    setAddPhaseOpen(false);
    setNewPhase({ name: '', deadline: '' });
    load();
  }

  async function updatePhase(phaseId, updates) {
    await api.put(`/projects/${id}/phases/${phaseId}`, updates);
    load();
  }

  async function deletePhase(phaseId) {
    if (!confirm('Delete this phase?')) return;
    await api.delete(`/projects/${id}/phases/${phaseId}`);
    load();
  }

  if (loading) return <p style={{ color: 'var(--gray-400)' }}>Loading…</p>;
  if (!project) return <p>Project not found.</p>;

  const phaseDone = project.phases?.filter(p => p.status === 'Completed').length || 0;
  const phaseTotal = project.phases?.length || 0;
  const pct = phaseTotal > 0 ? Math.round((phaseDone / phaseTotal) * 100) : 0;
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div>
      <PageHeader
        title={<span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="ref-number">{project.ref_number}</span>{project.name}
        </span>}
        subtitle={project.client_name}
        actions={
          <>
            <Button variant="ghost" onClick={() => setEditOpen(true)}>Edit</Button>
            <Button variant="danger" onClick={async () => {
              if (!confirm('Delete this project?')) return;
              await api.delete(`/projects/${id}`);
              navigate('/projects');
            }}>Delete</Button>
          </>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card>
            <h3 style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>Details</h3>
            {[
              ['Status', <Badge status={project.status} />],
              ['Client', project.client_name],
              ['Start', project.start_date ? new Date(project.start_date).toLocaleDateString() : '—'],
              ['Deadline', project.deadline ? new Date(project.deadline).toLocaleDateString() : '—'],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 13 }}>
                <span style={{ color: 'var(--gray-500)' }}>{k}</span>
                <span style={{ fontWeight: 500 }}>{v}</span>
              </div>
            ))}
            <div style={{ marginTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                <span style={{ color: 'var(--gray-500)' }}>Progress</span>
                <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{pct}%</span>
              </div>
              <div style={{ height: 8, background: 'var(--gray-200)', borderRadius: 999 }}>
                <div style={{ height: '100%', width: `${pct}%`, background: 'var(--primary)', borderRadius: 999, transition: 'width 0.3s' }} />
              </div>
              <p style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 4 }}>{phaseDone}/{phaseTotal} phases completed</p>
            </div>
          </Card>

          {project.notes && (
            <Card>
              <h3 style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>Notes</h3>
              <p style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.6 }}>{project.notes}</p>
            </Card>
          )}

          {project.invoices?.length > 0 && (
            <Card>
              <h3 style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 10 }}>Invoices</h3>
              {project.invoices.map(inv => (
                <Link to={`/invoices/${inv.id}`} key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--gray-100)', fontSize: 13 }}>
                  <span className="ref-number">{inv.ref_number}</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Badge status={inv.status} />
                    <span>${Number(inv.total).toLocaleString()}</span>
                  </div>
                </Link>
              ))}
            </Card>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: 14, fontWeight: 600 }}>Phases</h3>
              <Button size="sm" onClick={() => setAddPhaseOpen(true)}>+ Add Phase</Button>
            </div>
            {(!project.phases || project.phases.length === 0) && (
              <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No phases yet.</p>
            )}
            {project.phases?.map(ph => (
              <div key={ph.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--gray-100)' }}>
                <input
                  type="checkbox"
                  checked={ph.status === 'Completed'}
                  onChange={e => updatePhase(ph.id, { ...ph, status: e.target.checked ? 'Completed' : 'Pending' })}
                  style={{ width: 16, height: 16, cursor: 'pointer', flexShrink: 0 }}
                />
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, textDecoration: ph.status === 'Completed' ? 'line-through' : 'none', color: ph.status === 'Completed' ? 'var(--gray-400)' : 'var(--gray-800)' }}>{ph.name}</span>
                  {ph.deadline && <span style={{ fontSize: 11, color: 'var(--gray-400)', marginLeft: 8 }}>{new Date(ph.deadline).toLocaleDateString()}</span>}
                </div>
                <select
                  value={ph.status}
                  onChange={e => updatePhase(ph.id, { ...ph, status: e.target.value })}
                  style={{ fontSize: 12, padding: '3px 8px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius)' }}
                >
                  {PHASE_STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
                <button onClick={() => deletePhase(ph.id)} style={{ background: 'none', border: 'none', color: 'var(--gray-400)', cursor: 'pointer', fontSize: 18 }}>×</button>
              </div>
            ))}
          </Card>

          <Card>
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Activity Log</h3>
            {!project.activity?.length ? (
              <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No activity yet.</p>
            ) : (
              project.activity.map(a => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--gray-100)' }}>
                  <span style={{ fontSize: 13, color: 'var(--gray-700)' }}>{a.action}</span>
                  <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>{new Date(a.created_at).toLocaleString()}</span>
                </div>
              ))
            )}
          </Card>
        </div>
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Project">
        <form onSubmit={saveEdit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
            <Input label="Project Name" required value={form.name || ''} onChange={set('name')} />
            <Select label="Status" value={form.status || ''} onChange={set('status')}>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </Select>
            <Input label="Start Date" type="date" value={form.start_date?.slice(0,10) || ''} onChange={set('start_date')} />
            <Input label="Deadline" type="date" value={form.deadline?.slice(0,10) || ''} onChange={set('deadline')} />
          </div>
          <Textarea label="Description" value={form.description || ''} onChange={set('description')} />
          <Textarea label="Notes" value={form.notes || ''} onChange={set('notes')} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <Button variant="ghost" onClick={() => setEditOpen(false)} type="button">Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      <Modal open={addPhaseOpen} onClose={() => setAddPhaseOpen(false)} title="Add Phase">
        <form onSubmit={addPhase}>
          <Input label="Phase Name" required value={newPhase.name} onChange={e => setNewPhase(p => ({ ...p, name: e.target.value }))} />
          <Input label="Deadline" type="date" value={newPhase.deadline} onChange={e => setNewPhase(p => ({ ...p, deadline: e.target.value }))} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button variant="ghost" onClick={() => setAddPhaseOpen(false)} type="button">Cancel</Button>
            <Button type="submit">Add Phase</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
