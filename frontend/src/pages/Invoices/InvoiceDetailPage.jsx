import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { Input, Select, Textarea } from '../../components/common/FormField';
import { exportInvoicePdf } from '../../utils/exportPdf';

const STATUSES = ['Draft', 'Sent', 'Partially Paid', 'Paid', 'Overdue'];

function AddMilestoneForm({ invoiceTotal, onSave, onClose }) {
  const [form, setForm] = useState({ description: '', percentage: '', amount: '', due_date: '' });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  function handlePctChange(e) {
    const pct = e.target.value;
    setForm(f => ({ ...f, percentage: pct, amount: pct ? ((Number(pct) / 100) * invoiceTotal).toFixed(2) : '' }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    await onSave(form);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit}>
      <Input label="Description" required value={form.description} onChange={set('description')} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Input label="Percentage (%)" type="number" min="0" max="100" value={form.percentage} onChange={handlePctChange} />
        <Input label="Amount ($)" required type="number" min="0" step="0.01" value={form.amount} onChange={set('amount')} />
        <Input label="Due Date" type="date" value={form.due_date} onChange={set('due_date')} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
        <Button variant="ghost" onClick={onClose} type="button">Cancel</Button>
        <Button type="submit">Add Milestone</Button>
      </div>
    </form>
  );
}

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addMsOpen, setAddMsOpen] = useState(false);
  const [statusEdit, setStatusEdit] = useState(false);
  const [newStatus, setNewStatus] = useState('');

  const load = () => api.get(`/invoices/${id}`).then(r => { setInvoice(r.data); setNewStatus(r.data.status); }).finally(() => setLoading(false));
  useEffect(() => { load(); }, [id]);

  async function addMilestone(form) {
    await api.post(`/invoices/${id}/milestones`, form);
    load();
  }

  async function updateMilestone(msId, updates) {
    await api.put(`/invoices/${id}/milestones/${msId}`, updates);
    load();
  }

  async function deleteMilestone(msId) {
    if (!confirm('Delete this milestone?')) return;
    await api.delete(`/invoices/${id}/milestones/${msId}`);
    load();
  }

  async function updateStatus(e) {
    e.preventDefault();
    await api.put(`/invoices/${id}`, { ...invoice, status: newStatus, items: invoice.items });
    setStatusEdit(false);
    load();
  }

  if (loading) return <p style={{ color: 'var(--gray-400)' }}>Loading…</p>;
  if (!invoice) return <p>Invoice not found.</p>;

  const isOverdue = invoice.status === 'Overdue';
  const balance = Number(invoice.total) - Number(invoice.amount_paid);

  return (
    <div>
      <PageHeader
        title={<span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="ref-number" style={{ fontSize: 16 }}>{invoice.ref_number}</span>
          <Badge status={invoice.status} />
        </span>}
        subtitle={`${invoice.client_name}${invoice.project_ref ? ` — ${invoice.project_ref}` : ''}`}
        actions={
          <>
            <Button variant="ghost" onClick={() => setStatusEdit(true)}>Change Status</Button>
            <Button variant="secondary" onClick={() => exportInvoicePdf(invoice)}>📄 Export PDF</Button>
            <Button variant="danger" onClick={async () => {
              if (!confirm('Delete this invoice?')) return;
              await api.delete(`/invoices/${id}`);
              navigate('/invoices');
            }}>Delete</Button>
          </>
        }
      />

      {isOverdue && (
        <div style={{ background: 'var(--danger-light)', border: '1px solid var(--danger)', borderRadius: 'var(--radius)', padding: '10px 16px', marginBottom: 16, color: 'var(--danger)', fontSize: 13, fontWeight: 500 }}>
          ⚠ This invoice is overdue — due date was {new Date(invoice.due_date).toLocaleDateString()}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Card>
          <h3 style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>Invoice Details</h3>
          {[
            ['Client', invoice.client_name],
            ['Company', invoice.company_name],
            ['Project', invoice.project_ref],
            ['Date Issued', new Date(invoice.date_issued).toLocaleDateString()],
            ['Due Date', invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : '—'],
          ].filter(([, v]) => v).map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
              <span style={{ color: 'var(--gray-500)' }}>{k}</span>
              <span style={{ fontWeight: 500 }}>{v}</span>
            </div>
          ))}
        </Card>

        <Card>
          <h3 style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>Summary</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              ['Subtotal', `$${Number(invoice.subtotal).toLocaleString()}`],
              ...(Number(invoice.tax_rate) > 0 ? [[`Tax (${invoice.tax_rate}%)`, `$${Number(invoice.tax_amount).toFixed(2)}`]] : []),
              ['Total', `$${Number(invoice.total).toLocaleString()}`],
              ['Amount Paid', `$${Number(invoice.amount_paid).toLocaleString()}`],
              ['Balance Due', `$${balance.toFixed(2)}`],
            ].map(([k, v], i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: k === 'Balance Due' ? 16 : 13, fontWeight: ['Total', 'Balance Due'].includes(k) ? 700 : 400, color: k === 'Balance Due' && balance > 0 ? 'var(--danger)' : k === 'Amount Paid' ? 'var(--success)' : 'var(--gray-800)', paddingTop: k === 'Balance Due' ? 8 : 0, borderTop: k === 'Balance Due' ? '2px solid var(--gray-200)' : 'none' }}>
                <span>{k}</span><span>{v}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Line Items</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: 'var(--gray-50)', borderBottom: '1px solid var(--gray-200)' }}>
              {['Description', 'Qty', 'Unit Price', 'Amount'].map(h => (
                <th key={h} style={{ padding: '8px 12px', textAlign: h === 'Description' ? 'left' : 'right', fontSize: 11, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {invoice.items?.map(it => (
              <tr key={it.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                <td style={{ padding: '10px 12px' }}>{it.description}</td>
                <td style={{ padding: '10px 12px', textAlign: 'right' }}>{it.quantity}</td>
                <td style={{ padding: '10px 12px', textAlign: 'right' }}>${Number(it.unit_price).toFixed(2)}</td>
                <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 600 }}>${Number(it.amount).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600 }}>Payment Milestones</h3>
          <Button size="sm" onClick={() => setAddMsOpen(true)}>+ Add Milestone</Button>
        </div>
        {!invoice.milestones?.length ? (
          <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No milestones. Add a payment schedule to track installments.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--gray-50)', borderBottom: '1px solid var(--gray-200)' }}>
                {['Ref', 'Description', 'Amount', 'Due', 'Status', 'Date Paid', ''].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoice.milestones.map(ms => (
                <tr key={ms.id} style={{ borderBottom: '1px solid var(--gray-100)', background: ms.status === 'Paid' ? '#f0faf4' : 'white' }}>
                  <td style={{ padding: '10px 12px' }}><span className="ref-number">{ms.ref_number}</span></td>
                  <td style={{ padding: '10px 12px' }}>{ms.description}</td>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>${Number(ms.amount).toFixed(2)}</td>
                  <td style={{ padding: '10px 12px', color: 'var(--gray-500)' }}>{ms.due_date ? new Date(ms.due_date).toLocaleDateString() : '—'}</td>
                  <td style={{ padding: '10px 12px' }}><Badge status={ms.status} /></td>
                  <td style={{ padding: '10px 12px', color: 'var(--gray-500)' }}>{ms.date_paid ? new Date(ms.date_paid).toLocaleDateString() : '—'}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {ms.status === 'Unpaid' && (
                        <button
                          onClick={() => updateMilestone(ms.id, { ...ms, status: 'Paid', date_paid: new Date().toISOString().slice(0,10) })}
                          style={{ fontSize: 11, background: 'var(--success)', color: 'white', border: 'none', borderRadius: 4, padding: '3px 8px', cursor: 'pointer', fontWeight: 600 }}
                        >Mark Paid</button>
                      )}
                      <button onClick={() => deleteMilestone(ms.id)} style={{ background: 'none', border: 'none', color: 'var(--gray-400)', cursor: 'pointer', fontSize: 16 }}>×</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Modal open={addMsOpen} onClose={() => setAddMsOpen(false)} title="Add Payment Milestone">
        <AddMilestoneForm invoiceTotal={Number(invoice.total)} onSave={addMilestone} onClose={() => setAddMsOpen(false)} />
      </Modal>

      <Modal open={statusEdit} onClose={() => setStatusEdit(false)} title="Change Invoice Status">
        <form onSubmit={updateStatus}>
          <Select label="Status" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button variant="ghost" onClick={() => setStatusEdit(false)} type="button">Cancel</Button>
            <Button type="submit">Update Status</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
