import React, { useEffect, useState, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import api from '../../api/axios';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { Input, Select, Textarea } from '../../components/common/FormField';

const STAGES = ['New Lead', 'Proposal Sent', 'Negotiating', 'Won', 'Lost'];

const STAGE_COLORS = {
  'New Lead': '#e8f4fd',
  'Proposal Sent': '#fef3cd',
  'Negotiating': '#e8f1ff',
  'Won': '#e6f4ea',
  'Lost': '#fdecea',
};

const STAGE_HEADER_COLORS = {
  'New Lead': 'var(--accent)',
  'Proposal Sent': 'var(--warning)',
  'Negotiating': '#6c63ff',
  'Won': 'var(--success)',
  'Lost': 'var(--danger)',
};

function LeadCard({ lead, index, onClick }) {
  const isOverdue = lead.days_in_stage >= 7 && !['Won', 'Lost'].includes(lead.stage);
  return (
    <Draggable draggableId={lead.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onClick(lead)}
          style={{
            background: 'white',
            borderRadius: 'var(--radius)',
            padding: '12px',
            marginBottom: 8,
            boxShadow: snapshot.isDragging ? 'var(--shadow-lg)' : 'var(--shadow-sm)',
            border: isOverdue ? '1px solid var(--warning)' : '1px solid var(--gray-200)',
            cursor: 'pointer',
            ...provided.draggableProps.style,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span className="ref-number">{lead.ref_number}</span>
            {isOverdue && <span style={{ fontSize: 10, color: 'var(--warning)', fontWeight: 600 }}>⚠ {lead.days_in_stage}d</span>}
          </div>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--gray-800)', marginBottom: 4 }}>{lead.project_name}</p>
          <p style={{ fontSize: 12, color: 'var(--gray-500)', marginBottom: 8 }}>{lead.client_name || 'No client'}</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>
              ${Number(lead.value).toLocaleString()}
            </span>
            <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>{lead.days_in_stage}d in stage</span>
          </div>
        </div>
      )}
    </Draggable>
  );
}

function AddLeadForm({ clients, onSave, onClose }) {
  const [form, setForm] = useState({ project_name: '', client_id: '', value: '', stage: 'New Lead', source: '', notes: '' });
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try { await onSave(form); onClose(); }
    finally { setLoading(false); }
  }

  return (
    <form onSubmit={handleSubmit}>
      <Input label="Project / Opportunity Name" required value={form.project_name} onChange={set('project_name')} />
      <Select label="Client" value={form.client_id} onChange={set('client_id')}>
        <option value="">— Select client —</option>
        {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}{c.company_name ? ` (${c.company_name})` : ''}</option>)}
      </Select>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Input label="Estimated Value ($)" type="number" value={form.value} onChange={set('value')} />
        <Select label="Stage" value={form.stage} onChange={set('stage')}>
          {STAGES.map(s => <option key={s}>{s}</option>)}
        </Select>
      </div>
      <Textarea label="Notes" value={form.notes} onChange={set('notes')} rows={2} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
        <Button variant="ghost" onClick={onClose} type="button">Cancel</Button>
        <Button type="submit" disabled={loading}>{loading ? 'Saving…' : 'Add Lead'}</Button>
      </div>
    </form>
  );
}

function LossReasonModal({ lead, onConfirm, onClose }) {
  const [reason, setReason] = useState('');
  return (
    <Modal open={!!lead} onClose={onClose} title="Mark Lead as Lost">
      <p style={{ fontSize: 13, color: 'var(--gray-600)', marginBottom: 16 }}>
        Why is <strong>{lead?.ref_number}</strong> being marked as lost?
      </p>
      <Textarea label="Loss Reason" value={reason} onChange={e => setReason(e.target.value)} rows={3} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
        <Button variant="ghost" onClick={onClose} type="button">Cancel</Button>
        <Button variant="danger" onClick={() => onConfirm(reason)}>Confirm Lost</Button>
      </div>
    </Modal>
  );
}

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [pendingLost, setPendingLost] = useState(null);

  const load = useCallback(() => {
    api.get('/leads').then(r => setLeads(r.data));
  }, []);

  useEffect(() => {
    load();
    api.get('/clients').then(r => setClients(r.data.clients));
  }, [load]);

  const byStage = STAGES.reduce((acc, s) => ({ ...acc, [s]: leads.filter(l => l.stage === s) }), {});

  async function onDragEnd(result) {
    const { draggableId, destination, source } = result;
    if (!destination || destination.droppableId === source.droppableId) return;

    const newStage = destination.droppableId;
    const lead = leads.find(l => l.id === draggableId);

    if (newStage === 'Lost') {
      setPendingLost({ ...lead, _dest: newStage });
      return;
    }

    // Optimistic update
    setLeads(prev => prev.map(l => l.id === draggableId ? { ...l, stage: newStage, days_in_stage: 0 } : l));

    try {
      await api.patch(`/leads/${draggableId}/stage`, { stage: newStage });
      if (newStage === 'Won') load();
    } catch {
      setLeads(prev => prev.map(l => l.id === draggableId ? { ...l, stage: source.droppableId } : l));
    }
  }

  async function confirmLost(reason) {
    const lead = pendingLost;
    setPendingLost(null);
    setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, stage: 'Lost', days_in_stage: 0 } : l));
    await api.patch(`/leads/${lead.id}/stage`, { stage: 'Lost', loss_reason: reason });
  }

  async function addLead(form) {
    await api.post('/leads', form);
    load();
  }

  const totalPipelineValue = leads
    .filter(l => !['Won', 'Lost'].includes(l.stage))
    .reduce((s, l) => s + Number(l.value || 0), 0);

  return (
    <div>
      <PageHeader
        title="Leads Pipeline"
        subtitle={`${leads.filter(l => !['Won','Lost'].includes(l.stage)).length} active leads — $${totalPipelineValue.toLocaleString()} pipeline value`}
        actions={<Button onClick={() => setShowAdd(true)}>+ Add Lead</Button>}
      />

      <DragDropContext onDragEnd={onDragEnd}>
        <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 12, minHeight: 'calc(100vh - 180px)' }}>
          {STAGES.map(stage => (
            <div key={stage} style={{ width: 240, flexShrink: 0 }}>
              <div style={{
                background: STAGE_COLORS[stage],
                borderRadius: 'var(--radius)',
                overflow: 'hidden',
              }}>
                <div style={{
                  background: STAGE_HEADER_COLORS[stage],
                  padding: '10px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'white' }}>{stage}</span>
                  <span style={{ fontSize: 12, background: 'rgba(255,255,255,0.25)', color: 'white', borderRadius: '999px', padding: '1px 8px', fontWeight: 600 }}>
                    {byStage[stage]?.length || 0}
                  </span>
                </div>

                <Droppable droppableId={stage}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      style={{
                        padding: '8px',
                        minHeight: 100,
                        background: snapshot.isDraggingOver ? 'rgba(0,0,0,0.04)' : 'transparent',
                        transition: 'background 0.15s',
                      }}
                    >
                      {(byStage[stage] || []).map((lead, index) => (
                        <LeadCard key={lead.id} lead={lead} index={index} onClick={() => {}} />
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>

                <div style={{ padding: '0 8px 8px', fontSize: 12, color: STAGE_HEADER_COLORS[stage], fontWeight: 600, textAlign: 'right' }}>
                  ${(byStage[stage] || []).reduce((s, l) => s + Number(l.value || 0), 0).toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </DragDropContext>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add New Lead">
        <AddLeadForm clients={clients} onSave={addLead} onClose={() => setShowAdd(false)} />
      </Modal>

      <LossReasonModal lead={pendingLost} onConfirm={confirmLost} onClose={() => setPendingLost(null)} />
    </div>
  );
}
