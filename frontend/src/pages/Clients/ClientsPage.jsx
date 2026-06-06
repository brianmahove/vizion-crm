import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import { Input, Select, Textarea } from '../../components/common/FormField';

const SOURCES = ['WhatsApp', 'Referral', 'Social Media', 'Direct', 'Other'];

function ClientForm({ initial = {}, onSave, onClose }) {
  const [form, setForm] = useState({
    full_name: '', company_name: '', phone: '', email: '',
    country: '', source: '', notes: '', ...initial,
  });
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Input label="Full Name" required value={form.full_name} onChange={set('full_name')} />
        <Input label="Company" value={form.company_name} onChange={set('company_name')} />
        <Input label="Email" type="email" value={form.email} onChange={set('email')} />
        <Input label="Phone" value={form.phone} onChange={set('phone')} />
        <Input label="Country" value={form.country} onChange={set('country')} />
        <Select label="Source" value={form.source} onChange={set('source')}>
          <option value="">— Select source —</option>
          {SOURCES.map(s => <option key={s}>{s}</option>)}
        </Select>
      </div>
      <Textarea label="Notes" value={form.notes} onChange={set('notes')} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
        <Button variant="ghost" onClick={onClose} type="button">Cancel</Button>
        <Button type="submit" disabled={loading}>{loading ? 'Saving…' : 'Save Client'}</Button>
      </div>
    </form>
  );
}

export default function ClientsPage() {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [source, setSource] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (source) params.set('source', source);
    const res = await api.get(`/clients?${params}`);
    setClients(res.data.clients);
    setTotal(res.data.total);
  }, [search, source]);

  useEffect(() => { load(); }, [load]);

  async function addClient(form) {
    await api.post('/clients', form);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle={`${total} total clients`}
        actions={<Button onClick={() => setShowAdd(true)}>+ Add Client</Button>}
      />

      <Card style={{ marginBottom: 16 }} padding="12px 16px">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <input
            placeholder="Search by name, email, ref…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, padding: '7px 12px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius)', fontSize: 13 }}
          />
          <select
            value={source}
            onChange={e => setSource(e.target.value)}
            style={{ padding: '7px 12px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius)', fontSize: 13 }}
          >
            <option value="">All Sources</option>
            {SOURCES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
      </Card>

      <Card padding="0">
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--gray-200)', background: 'var(--gray-50)' }}>
              {['Ref', 'Name', 'Company', 'Email', 'Phone', 'Source', 'Projects', 'Added'].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {clients.length === 0 && (
              <tr><td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>No clients yet. Add your first client!</td></tr>
            )}
            {clients.map(c => (
              <tr
                key={c.id}
                onClick={() => navigate(`/clients/${c.id}`)}
                style={{ borderBottom: '1px solid var(--gray-100)', cursor: 'pointer', transition: 'background 0.1s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'}
                onMouseLeave={e => e.currentTarget.style.background = 'white'}
              >
                <td style={{ padding: '12px 16px' }}><span className="ref-number">{c.ref_number}</span></td>
                <td style={{ padding: '12px 16px', fontWeight: 500 }}>{c.full_name}</td>
                <td style={{ padding: '12px 16px', color: 'var(--gray-600)' }}>{c.company_name || '—'}</td>
                <td style={{ padding: '12px 16px', color: 'var(--gray-600)' }}>{c.email || '—'}</td>
                <td style={{ padding: '12px 16px', color: 'var(--gray-600)' }}>{c.phone || '—'}</td>
                <td style={{ padding: '12px 16px', color: 'var(--gray-600)' }}>{c.source || '—'}</td>
                <td style={{ padding: '12px 16px', color: 'var(--gray-600)' }}>{c.project_count}</td>
                <td style={{ padding: '12px 16px', color: 'var(--gray-500)', fontSize: 12 }}>{new Date(c.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add New Client">
        <ClientForm onSave={addClient} onClose={() => setShowAdd(false)} />
      </Modal>
    </div>
  );
}
