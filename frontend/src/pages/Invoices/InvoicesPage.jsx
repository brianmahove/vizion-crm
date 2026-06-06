import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { Input, Select, Textarea } from '../../components/common/FormField';

const STATUSES = ['Draft', 'Sent', 'Partially Paid', 'Paid', 'Overdue'];

function AddInvoiceForm({ clients, projects, onSave, onClose }) {
  const [form, setForm] = useState({ client_id: '', project_id: '', date_issued: new Date().toISOString().slice(0,10), due_date: '', tax_rate: 0, notes: '' });
  const [items, setItems] = useState([{ description: '', quantity: 1, unit_price: 0 }]);
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const subtotal = items.reduce((s, it) => s + (Number(it.quantity) * Number(it.unit_price)), 0);
  const tax = subtotal * (Number(form.tax_rate) / 100);
  const total = subtotal + tax;

  function updateItem(i, k, v) {
    setItems(prev => prev.map((it, j) => j === i ? { ...it, [k]: v } : it));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await onSave({ ...form, items });
      onClose();
    } finally { setLoading(false); }
  }

  const filteredProjects = form.client_id ? projects.filter(p => p.client_id === form.client_id) : projects;

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Select label="Client" required value={form.client_id} onChange={set('client_id')}>
          <option value="">— Select client —</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
        </Select>
        <Select label="Project (optional)" value={form.project_id} onChange={set('project_id')}>
          <option value="">— No project —</option>
          {filteredProjects.map(p => <option key={p.id} value={p.id}>{p.ref_number} — {p.name}</option>)}
        </Select>
        <Input label="Date Issued" type="date" required value={form.date_issued} onChange={set('date_issued')} />
        <Input label="Due Date" type="date" value={form.due_date} onChange={set('due_date')} />
      </div>

      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--gray-700)' }}>Line Items</label>
          <button type="button" onClick={() => setItems(p => [...p, { description: '', quantity: 1, unit_price: 0 }])} style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: 12, cursor: 'pointer' }}>+ Add Item</button>
        </div>
        <div style={{ border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px 80px', gap: 0, background: 'var(--gray-50)', padding: '6px 10px', fontSize: 11, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase' }}>
            <span>Description</span><span>Qty</span><span>Unit Price</span><span style={{ textAlign: 'right' }}>Amount</span>
          </div>
          {items.map((it, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px 80px auto', gap: 4, padding: '6px 10px', borderTop: '1px solid var(--gray-100)', alignItems: 'center' }}>
              <input value={it.description} onChange={e => updateItem(i, 'description', e.target.value)} placeholder="Description" style={{ padding: '5px 8px', border: '1px solid var(--gray-300)', borderRadius: 4, fontSize: 12 }} />
              <input type="number" min="0" value={it.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)} style={{ padding: '5px 8px', border: '1px solid var(--gray-300)', borderRadius: 4, fontSize: 12 }} />
              <input type="number" min="0" step="0.01" value={it.unit_price} onChange={e => updateItem(i, 'unit_price', e.target.value)} style={{ padding: '5px 8px', border: '1px solid var(--gray-300)', borderRadius: 4, fontSize: 12 }} />
              <span style={{ fontSize: 12, fontWeight: 600, textAlign: 'right' }}>${(Number(it.quantity) * Number(it.unit_price)).toFixed(2)}</span>
              <button type="button" onClick={() => setItems(p => p.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>
            </div>
          ))}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px 80px', padding: '8px 10px', borderTop: '1px solid var(--gray-200)', background: 'var(--gray-50)', fontSize: 12 }}>
            <span style={{ fontWeight: 600 }}>Subtotal</span><span /><span />
            <span style={{ fontWeight: 700, textAlign: 'right' }}>${subtotal.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Input label="Tax Rate (%)" type="number" min="0" max="100" step="0.01" value={form.tax_rate} onChange={set('tax_rate')} />
        <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary)' }}>Total: ${total.toFixed(2)}</div>
        </div>
      </div>

      <Textarea label="Notes" value={form.notes} onChange={set('notes')} rows={2} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <Button variant="ghost" onClick={onClose} type="button">Cancel</Button>
        <Button type="submit" disabled={loading}>{loading ? 'Saving…' : 'Create Invoice'}</Button>
      </div>
    </form>
  );
}

export default function InvoicesPage() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (search) params.set('search', search);
    const res = await api.get(`/invoices?${params}`);
    setInvoices(res.data);
  }, [statusFilter, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api.get('/clients').then(r => setClients(r.data.clients));
    api.get('/projects').then(r => setProjects(r.data));
  }, []);

  async function addInvoice(form) {
    await api.post('/invoices', form);
    load();
  }

  const totalOutstanding = invoices
    .filter(i => ['Sent', 'Partially Paid', 'Overdue'].includes(i.status))
    .reduce((s, i) => s + (Number(i.total) - Number(i.amount_paid)), 0);

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle={`${invoices.length} invoices — $${totalOutstanding.toLocaleString()} outstanding`}
        actions={<Button onClick={() => setShowAdd(true)}>+ New Invoice</Button>}
      />

      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <input
          placeholder="Search by ref, client…"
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

      <Card padding="0">
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--gray-200)', background: 'var(--gray-50)' }}>
              {['Ref', 'Client', 'Project', 'Issued', 'Due', 'Total', 'Paid', 'Status'].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {invoices.length === 0 && (
              <tr><td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>No invoices yet.</td></tr>
            )}
            {invoices.map(inv => {
              const isOverdue = inv.status === 'Overdue';
              return (
                <tr
                  key={inv.id}
                  onClick={() => navigate(`/invoices/${inv.id}`)}
                  style={{ borderBottom: '1px solid var(--gray-100)', cursor: 'pointer', background: isOverdue ? 'var(--danger-light)' : 'white' }}
                  onMouseEnter={e => e.currentTarget.style.background = isOverdue ? '#fad7d7' : 'var(--gray-50)'}
                  onMouseLeave={e => e.currentTarget.style.background = isOverdue ? 'var(--danger-light)' : 'white'}
                >
                  <td style={{ padding: '12px 16px' }}><span className="ref-number">{inv.ref_number}</span></td>
                  <td style={{ padding: '12px 16px', fontWeight: 500 }}>{inv.client_name}</td>
                  <td style={{ padding: '12px 16px', color: 'var(--gray-500)', fontSize: 12 }}>{inv.project_ref ? <span className="ref-number">{inv.project_ref}</span> : '—'}</td>
                  <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--gray-600)' }}>{new Date(inv.date_issued).toLocaleDateString()}</td>
                  <td style={{ padding: '12px 16px', fontSize: 12, color: isOverdue ? 'var(--danger)' : 'var(--gray-600)', fontWeight: isOverdue ? 600 : 400 }}>{inv.due_date ? new Date(inv.due_date).toLocaleDateString() : '—'}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>${Number(inv.total).toLocaleString()}</td>
                  <td style={{ padding: '12px 16px', color: 'var(--success)' }}>${Number(inv.amount_paid).toLocaleString()}</td>
                  <td style={{ padding: '12px 16px' }}><Badge status={inv.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New Invoice" width={700}>
        <AddInvoiceForm clients={clients} projects={projects} onSave={addInvoice} onClose={() => setShowAdd(false)} />
      </Modal>
    </div>
  );
}
