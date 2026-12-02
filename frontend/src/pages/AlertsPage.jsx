import { CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { formatCurrency } from '../components/StatusBadges.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function AlertsPage() {
  const { refreshAlertCount } = useAuth();
  const [data, setData] = useState({ month: '', alerts: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dismissingId, setDismissingId] = useState('');

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/api/alerts');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  async function handleDismiss(unitId) {
    setDismissingId(unitId);
    setError('');
    try {
      await apiRequest(`/api/alerts/${unitId}/dismiss`, {
        method: 'POST',
        body: { month: data.month },
      });
      await loadAlerts();
      await refreshAlertCount();
    } catch (err) {
      setError(err.message);
    } finally {
      setDismissingId('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Rent Alerts</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Active units with unpaid or underpaid rent after the grace period for{' '}
          <span className="font-medium text-slate-700">{data.month || 'current month'}</span>.
          Dismissed alerts stay hidden for this month and return next month if rent remains unmatched.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-slate-500">Checking overdue rent alerts...</div>
        ) : data.alerts.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <div className="text-sm font-medium text-slate-900">No active rent alerts</div>
            <p className="text-xs text-slate-500 mt-1">
              All active units are matched or dismissed for {data.month}.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.alerts.map((alert) => (
              <div
                key={alert.unitId}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <Link
                      to={`/units/${alert.unitId}`}
                      className="text-base font-semibold text-indigo-700 hover:underline"
                    >
                      Unit {alert.unitNumber}
                    </Link>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-medium tabular-nums">
                      Shortfall {formatCurrency(alert.shortfall)}
                    </span>
                  </div>
                  <div className="text-sm text-slate-600 mt-1">
                    {alert.tenantName} · {alert.address}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    Monthly rent: {formatCurrency(alert.monthlyRent)} · Paid so far:{' '}
                    {formatCurrency(alert.paidAmount)}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/units/${alert.unitId}`}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
                  >
                    Record payment
                  </Link>
                  <button
                    type="button"
                    disabled={dismissingId === alert.unitId}
                    onClick={() => handleDismiss(alert.unitId)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-60"
                  >
                    {dismissingId === alert.unitId ? 'Dismissing...' : 'Dismiss for month'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
