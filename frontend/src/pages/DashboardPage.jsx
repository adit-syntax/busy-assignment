import {
  ArrowRight,
  Bell,
  CalendarCheck,
  CheckCircle2,
  CircleDollarSign,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { PageHeader } from '../components/PageHeader.jsx';
import { formatCurrency } from '../components/StatusBadges.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const STATUS_ORDER = [
  { key: 'REPORTED', label: 'Reported', barColor: 'bg-brand-300' },
  { key: 'TRIAGED', label: 'Triaged', barColor: 'bg-amber-400' },
  { key: 'SCHEDULED', label: 'Scheduled', barColor: 'bg-sky-500' },
  { key: 'RESOLVED', label: 'Resolved', barColor: 'bg-emerald-500' },
];

function KpiCard({ icon: Icon, label, value, hint, tone = 'default' }) {
  const tones = {
    default: 'bg-brand-50 text-brand-700',
    danger: 'bg-rose-50 text-rose-600',
    success: 'bg-emerald-50 text-emerald-600',
    gold: 'bg-amber-50 text-amber-600',
  };
  const valueTone = {
    default: 'text-ink',
    danger: 'text-rose-700',
    success: 'text-emerald-700',
    gold: 'text-ink',
  };
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-ink/60">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-4 w-4" strokeWidth={1.75} />
        </span>
      </div>
      <p className={`mt-3 text-3xl font-semibold tabular-nums tracking-tight ${valueTone[tone]}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink/40">{hint}</p>}
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/dashboard')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-9 w-56 rounded-lg bg-brand-900/10" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 rounded-xl border border-brand-900/10 bg-white" />
          ))}
        </div>
        <div className="h-64 rounded-xl border border-brand-900/10 bg-white" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const isManager = user?.role === 'MANAGER';
  const totalStatus = Object.values(data.byStatus || {}).reduce((a, b) => a + b, 0) || 1;
  const maxWeekly = Math.max(1, ...(data.resolvedPerWeek || []).map((w) => w.count));

  return (
    <div className="space-y-7">
      <PageHeader
        title={isManager ? 'Dashboard' : 'Overview'}
        description={
          isManager
            ? `Rent and maintenance summary for ${data.month}.`
            : 'Maintenance requests assigned to you.'
        }
        actions={
          <>
            <Link to="/requests" className="btn-primary">
              View requests
              <ArrowRight className="h-4 w-4" />
            </Link>
            {isManager && (
              <Link to="/rent-bulk" className="btn-secondary">
                Bulk rent
              </Link>
            )}
          </>
        }
      />

      <div
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
          isManager ? 'lg:grid-cols-4' : 'lg:grid-cols-2'
        }`}
      >
        <KpiCard
          icon={Wrench}
          label="Open requests"
          value={data.kpis.openRequests}
          hint="Reported, triaged, or scheduled"
        />
        {isManager && (
          <KpiCard
            icon={Bell}
            label="Units overdue"
            value={data.kpis.overdueUnits}
            hint={`Past grace for ${data.month}`}
            tone="danger"
          />
        )}
        <KpiCard
          icon={CheckCircle2}
          label="Resolved this week"
          value={data.kpis.resolvedThisWeek}
          hint="Since Monday"
          tone="success"
        />
        {isManager && (
          <KpiCard
            icon={CircleDollarSign}
            label="Collected this month"
            value={formatCurrency(data.kpis.rentCollectedThisMonth)}
            hint={`Payments logged in ${data.month}`}
            tone="gold"
          />
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 8-week trend */}
        <section className="card p-5 lg:col-span-2">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Requests resolved per week</h2>
              <p className="text-xs text-ink/45">Last 8 weeks.</p>
            </div>
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
              8 weeks
            </span>
          </div>

          <div className="mt-6 grid h-48 grid-cols-8 items-end gap-2 border-b border-brand-900/10 pb-2 sm:gap-3">
            {(data.resolvedPerWeek || []).map((bucket) => {
              const heightPct = Math.round((bucket.count / maxWeekly) * 100);
              return (
                <div key={bucket.week} className="flex h-full flex-col items-center justify-end">
                  <span className="mb-1 text-xs font-semibold tabular-nums text-ink/70">
                    {bucket.count}
                  </span>
                  <div className="flex w-full max-w-[44px] flex-1 items-end">
                    <div
                      className="w-full rounded-t-md bg-brand-600 transition-colors hover:bg-brand-700"
                      style={{ height: `${Math.max(bucket.count > 0 ? 10 : 3, heightPct)}%` }}
                      title={`${bucket.week}: ${bucket.count} resolved`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2 grid grid-cols-8 gap-2 sm:gap-3">
            {(data.resolvedPerWeek || []).map((bucket) => (
              <div
                key={bucket.week}
                className="truncate text-center text-[11px] tabular-nums text-ink/40"
              >
                {bucket.week}
              </div>
            ))}
          </div>
        </section>

        {/* Status breakdown */}
        <section className="card p-5">
          <h2 className="text-base font-semibold text-ink">By status</h2>
          <p className="text-xs text-ink/45">Current requests by status.</p>
          <div className="mt-5 space-y-4">
            {STATUS_ORDER.map((s) => {
              const count = data.byStatus?.[s.key] || 0;
              const pct = Math.round((count / totalStatus) * 100);
              return (
                <div key={s.key}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-ink/70">{s.label}</span>
                    <span className="tabular-nums text-ink/50">{count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-brand-900/5">
                    <div
                      className={`h-full rounded-full ${s.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {isManager && (
        <section className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">By contractor</h2>
              <p className="text-xs text-ink/45">Assignments by contractor.</p>
            </div>
            <CalendarCheck className="h-5 w-5 text-brand-600" />
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(data.byContractor || []).map((row) => (
              <div
                key={row.contractorId || 'unassigned'}
                className="flex items-center justify-between rounded-xl border border-brand-900/10 bg-cream-50/60 px-4 py-3"
              >
                <span className="truncate text-sm font-medium text-ink/70">{row.name}</span>
                <span className="ml-2 inline-flex min-w-[28px] justify-center rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-brand-700">
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
