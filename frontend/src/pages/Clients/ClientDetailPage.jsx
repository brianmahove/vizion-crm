import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../api/axios';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { Input, Select, Textarea } from '../../components/common/FormField';

const SOURCES = ['WhatsApp', 'Referral', 'Social Media', 'Direct', 'Other'];

export default function ClientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [uploadLoading, setUploadLoading] = useState(false);

  useEffect(() => {
    api.get(`/clients/${id}`).then(r => {
      setClient(r.data);
      setForm(r.data);
    }).finally(() => setLoading(false));
  }, [id]);

  async function saveEdit() {
    const res = await api.put(`/clients/${id}`, form);
    setClient(c => ({ ...c, ...res.data }));
    setEditing(false);
  }

  async function handleDelete() {
    if (!confirm(`Delete ${client.ref_number}? This cannot be undone.`)) return;
    await api.delete(`/clients/${id}`);
    navigate('/clients');
  }

  async function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    setUploadLoading(true);
    try {
      const res = await api.post(`/clients/${id}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setClient(c => ({ ...c, documents: [...(c.documents || []), res.data] }));
    } finally {
      setUploadLoading(false);
    }
  }

  async function deleteDoc(docId) {
    if (!confirm('Delete this document?')) return;
    await api.delete(`/clients/${id}/documents/${docId}`);
    setClient(c => ({ ...c, documents: c.documents.filter(d => d.id !== docId) }));
  }

  if (loading) return <p style={{ color: 'var(--gray-400)' }}>Loading…</p>;
  if (!client) return <p>Client not found.</p>;

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div>
      <PageHeader
        title={
          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="ref-number">{client.ref_number}</span>
            {client.full_name}
          </span>
        }
        subtitle={client.company_name}
        actions={
          <>
            <Button variant="ghost" onClick={() => setEditing(true)}>Edit</Button>
            <Button variant="danger" onClick={handleDelete}>Delete</Button>
          </>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card>
            <h3 style={{ fontSize: 13, fontWeight: 600, marginBottom: 14, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Contact Info</h3>
            {[
              ['Email', client.email],
              ['Phone', client.phone],
              ['Country', client.country],
              ['Source', client.source],
              ['Added', new Date(client.created_at).toLocaleDateString()],
            ].map(([k, v]) => v && (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 13 }}>
                <span style={{ color: 'var(--gray-500)' }}>{k}</span>
                <span style={{ fontWeight: 500 }}>{v}</span>
              </div>
            ))}
          </Card>

          {client.notes && (
            <Card>
              <h3 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Notes</h3>
              <p style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.6 }}>{client.notes}</p>
            </Card>
          )}

          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Documents</h3>
              <label style={{ cursor: 'pointer', fontSize: 12, color: 'var(--accent)', fontWeight: 500 }}>
                {uploadLoading ? 'Uploading…' : '+ Upload'}
                <input type="file" style={{ display: 'none' }} onChange={handleFileUpload} accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" />
              </label>
            </div>
            {(!client.documents || client.documents.length === 0) && (
              <p style={{ fontSize: 12, color: 'var(--gray-400)' }}>No documents uploaded.</p>
            )}
            {client.documents?.map(d => (
              <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <a href={d.cloudinary_url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--accent)' }}>{d.name}</a>
                <button onClick={() => deleteDoc(d.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 16 }}>×</button>
              </div>
            ))}
          </Card>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card>
            <h3 style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Projects ({client.projects?.length || 0})</h3>
            {!client.projects?.length ? (
              <p style={{ fontSize: 13, color: 'var(--gray-400)' }}>No projects yet.</p>
            ) : (
              client.projects.map(p => (
                <Link to={`/projects/${p.id}`} key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--gray-100)' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="ref-number">{p.ref_number}</span>
                    <span style={{ fontSize: 13 }}>{p.name}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <Badge status={p.status} />
                    {p.deadline && <span style={{ fontSize: 12, color: 'var(--gray-400)' }}>{new Date(p.deadline).toLocaleDateString()}</span>}
                  </div>
                </Link>
              ))
            )}
          </Card>

          <Card>
            <h3 style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Invoices ({client.invoices?.length || 0})</h3>
            {!client.invoices?.length ? (
              <p style={{ fontSize: 13, color: 'var(--gray-400)' }}>No invoices yet.</p>
            ) : (
              client.invoices.map(inv => (
                <Link to={`/invoices/${inv.id}`} key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--gray-100)' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="ref-number">{inv.ref_number}</span>
                    <Badge status={inv.status} />
                  </div>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>${Number(inv.total).toLocaleString()}</span>
                    {inv.due_date && <span style={{ fontSize: 12, color: 'var(--gray-400)' }}>Due {new Date(inv.due_date).toLocaleDateString()}</span>}
                  </div>
                </Link>
              ))
            )}
          </Card>
        </div>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit Client">
        <form onSubmit={e => { e.preventDefault(); saveEdit(); }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
            <Input label="Full Name" required value={form.full_name || ''} onChange={set('full_name')} />
            <Input label="Company" value={form.company_name || ''} onChange={set('company_name')} />
            <Input label="Email" type="email" value={form.email || ''} onChange={set('email')} />
            <Input label="Phone" value={form.phone || ''} onChange={set('phone')} />
            <Input label="Country" value={form.country || ''} onChange={set('country')} />
            <Select label="Source" value={form.source || ''} onChange={set('source')}>
              <option value="">— Select source —</option>
              {SOURCES.map(s => <option key={s}>{s}</option>)}
            </Select>
          </div>
          <Textarea label="Notes" value={form.notes || ''} onChange={set('notes')} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <Button variant="ghost" onClick={() => setEditing(false)} type="button">Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
