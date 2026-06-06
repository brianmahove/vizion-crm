import React from 'react';

const CLASS_MAP = {
  'Active': 'badge-active',
  'On Hold': 'badge-on-hold',
  'Completed': 'badge-completed',
  'Cancelled': 'badge-cancelled',
  'Draft': 'badge-draft',
  'Sent': 'badge-sent',
  'Paid': 'badge-paid',
  'Partially Paid': 'badge-partially-paid',
  'Overdue': 'badge-overdue',
  'Won': 'badge-won',
  'Lost': 'badge-lost',
  'New Lead': 'badge-new-lead',
  'Proposal Sent': 'badge-sent',
  'Negotiating': 'badge-on-hold',
  'Pending': 'badge-draft',
  'In Progress': 'badge-sent',
  'Unpaid': 'badge-draft',
};

export default function Badge({ status }) {
  const cls = CLASS_MAP[status] || 'badge-draft';
  return <span className={`badge ${cls}`}>{status}</span>;
}
