const REQUEST_STATUS_STYLES = {
  REPORTED: 'bg-cream-100 text-ink/70 border-brand-900/10',
  TRIAGED: 'bg-amber-50 text-amber-800 border-amber-200',
  SCHEDULED: 'bg-blue-50 text-blue-800 border-blue-200',
  RESOLVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const REQUEST_STATUS_LABELS = {
  REPORTED: 'Reported',
  TRIAGED: 'Triaged',
  SCHEDULED: 'Scheduled',
  RESOLVED: 'Resolved',
};

const PRIORITY_STYLES = {
  LOW: 'bg-cream-100 text-ink/60 border-brand-900/10',
  MEDIUM: 'bg-sky-50 text-sky-700 border-sky-200',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
  URGENT: 'bg-rose-50 text-rose-700 border-rose-200',
};

const RENT_STATUS_STYLES = {
  Matched: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  matched: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Overpaid: 'bg-violet-50 text-violet-800 border-violet-200',
  overpaid: 'bg-violet-50 text-violet-800 border-violet-200',
  'Pending (Grace)': 'bg-amber-50 text-amber-800 border-amber-200',
  'Partial (Grace)': 'bg-amber-50 text-amber-800 border-amber-200',
  underpaid: 'bg-amber-50 text-amber-800 border-amber-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  'Overdue (Partial)': 'bg-rose-50 text-rose-700 border-rose-200',
  unmatched: 'bg-cream-100 text-ink/70 border-brand-900/10',
};

export function RequestStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        REQUEST_STATUS_STYLES[status] || 'bg-cream-100 text-ink/70 border-brand-900/10'
      }`}
    >
      {REQUEST_STATUS_LABELS[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
        PRIORITY_STYLES[priority] || 'bg-cream-100 text-ink/70 border-brand-900/10'
      }`}
    >
      {priority}
    </span>
  );
}

export function RentStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${
        RENT_STATUS_STYLES[status] || 'bg-cream-100 text-ink/70 border-brand-900/10'
      }`}
    >
      {status}
    </span>
  );
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
