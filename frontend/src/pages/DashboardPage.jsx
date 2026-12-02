import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { formatCurrency } from '../components/StatusBadges.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const STATUS_ORDER = [
  { key: 'REPORTED', label: 'Reported', barColor: 'bg-slate-500' },
  { key: 'TRIAGED', label: 'Triaged', barColor: 'bg-amber-500' },
  { key: 'SCHEDULED', label: 'Scheduled', barColor: 'bg-blue-600' },
  { key: 'RESOLVED', label: 'Resolved', barColor: 'bg-emerald-600' },
];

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
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white border border-slate-200 rounded-xl" />
          ))}
        </div>
        <div className="h-64 bg-white border border-slate-200 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const isManager = user?.role === 'MANAGER';
  const totalStatus = Object.values(data.byStatus || {}).reduce((a, b) => a + b, 0) || 1;
  const maxWeekly = Math.max(1, ...(data.resolvedPerWeek || []).map((w) => w.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {isManager ? 'Portfolio Dashboard' : 'My Maintenance Overview'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isManager
              ? `Rent and maintenance summary for ${data.month}`
              : 'Summary of maintenance requests assigned to you'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/requests"
            className="px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-700 hover:bg-indigo-800 text-white transition-colors"
          >
            View requests
          </Link>
          {isManager && (
            <Link
              to="/rent-bulk"
              className="px-3.5 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 transition-colors"
            >
              Bulk rent & CSV
            </Link>
          )}
        </div>
      </div>

      {/* Headline KPIs */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isManager ? 'lg:grid-cols-4' : 'lg:grid-cols-2'} gap-4`}>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-sm font-medium text-slate-500">Open maintenance requests</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {data.kpis.openRequests}
          </div>
        </div>

        {isManager && (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-sm font-medium text-slate-500">Units overdue this month</div>
            <div className="mt-2 text-3xl font-semibold text-rose-700 tabular-nums">
              {data.kpis.overdueUnits}
            </div>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-sm font-medium text-slate-500">Resolved this week</div>
          <div className="mt-2 text-3xl font-semibold text-emerald-700 tabular-nums">
            {data.kpis.resolvedThisWeek}
          </div>
        </div>

        {isManager && (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-sm font-medium text-slate-500">Rent collected this month</div>
            <div className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
              {formatCurrency(data.kpis.rentCollectedThisMonth)}
            </div>
          </div>
        )}
      </div>

      {/* Breakdowns */}
      <div className={`grid grid-cols-1 ${isManager ? 'lg:grid-cols-2' : ''} gap-6`}>
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Requests by status</h2>
          <div className="space-y-3.5">
            {STATUS_ORDER.map((s) => {
              const count = data.byStatus?.[s.key] || 0;
              const pct = Math.round((count / totalStatus) * 100);
              return (
                <div key={s.key}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700">{s.label}</span>
                    <span className="text-slate-600 tabular-nums">{count}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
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

        {isManager && (
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-4">Requests by contractor</h2>
            <div className="divide-y divide-slate-100">
              {(data.byContractor || []).map((row) => (
                <div
                  key={row.contractorId || 'unassigned'}
                  className="py-2.5 flex items-center justify-between text-sm"
                >
                  <span className="font-medium text-slate-700">{row.name}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 tabular-nums">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* 8-week resolved chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-base font-semibold text-slate-900">
            Requests resolved per week (last 8 weeks)
          </h2>
          <span className="text-xs text-slate-500">Weekly UTC buckets</span>
        </div>

        <div className="grid grid-cols-8 gap-2 sm:gap-4 items-end h-48 pt-6 border-b border-slate-200 pb-2">
          {(data.resolvedPerWeek || []).map((bucket) => {
            const heightPct = Math.round((bucket.count / maxWeekly) * 100);
            return (
              <div key={bucket.week} className="flex flex-col items-center justify-end h-full">
                <span className="text-xs font-semibold text-slate-700 mb-1 tabular-nums">
                  {bucket.count}
                </span>
                <div className="w-full max-w-[40px] flex-1 flex items-end">
                  <div
                    className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-t-md transition-all"
                    style={{ height: `${Math.max(bucket.count > 0 ? 10 : 2, heightPct)}%` }}
                    title={`${bucket.week}: ${bucket.count} resolved`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-8 gap-2 sm:gap-4 mt-2">
          {(data.resolvedPerWeek || []).map((bucket) => (
            <div key={bucket.week} className="text-center text-[11px] text-slate-500 tabular-nums truncate">
              {bucket.week}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
