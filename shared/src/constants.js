const LEAD_STAGES = {
  NEW_LEAD: 'New Lead',
  PROPOSAL_SENT: 'Proposal Sent',
  NEGOTIATING: 'Negotiating',
  WON: 'Won',
  LOST: 'Lost',
};

const PROJECT_STATUS = {
  ACTIVE: 'Active',
  ON_HOLD: 'On Hold',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

const INVOICE_STATUS = {
  DRAFT: 'Draft',
  SENT: 'Sent',
  PARTIALLY_PAID: 'Partially Paid',
  PAID: 'Paid',
  OVERDUE: 'Overdue',
};

const MILESTONE_STATUS = {
  UNPAID: 'Unpaid',
  PAID: 'Paid',
};

const CLIENT_SOURCES = {
  WHATSAPP: 'WhatsApp',
  REFERRAL: 'Referral',
  SOCIAL_MEDIA: 'Social Media',
  DIRECT: 'Direct',
  OTHER: 'Other',
};

const PHASE_STATUS = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

module.exports = {
  LEAD_STAGES,
  PROJECT_STATUS,
  INVOICE_STATUS,
  MILESTONE_STATUS,
  CLIENT_SOURCES,
  PHASE_STATUS,
};
