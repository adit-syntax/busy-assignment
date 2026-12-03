import { CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { PageHeader } from '../components/PageHeader.jsx';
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
      <PageHeader
        title="Rent alerts"
        description={`Unpaid or underpaid rent after the grace period for ${
          data.month || 'the current month'
        }. Dismissed alerts return next month if rent is still unpaid.`}
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-ink/50">Checking rent alerts...</div>
        ) : data.alerts.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-600" />
            <div className="text-sm font-medium text-ink">No active rent alerts</div>
            <p className="mt-1 text-xs text-ink/50">
              All active units are matched or dismissed for {data.month}.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-brand-900/5">
            {data.alerts.map((alert) => (
              <div
                key={alert.unitId}
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/units/${alert.unitId}`}
                      className="text-base font-semibold text-brand-700 hover:underline"
                    >
                      Unit {alert.unitNumber}
                    </Link>
                    <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 tabular-nums">
                      Shortfall {formatCurrency(alert.shortfall)}
                    </span>
                  </div>
                  <div className="mt-1 text-sm text-ink/60">
                    {alert.tenantName} · {alert.address}
                  </div>
                  <div className="mt-1 text-xs text-ink/50 tabular-nums">
                    Monthly rent: {formatCurrency(alert.monthlyRent)} · Paid so far:{' '}
                    {formatCurrency(alert.paidAmount)}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    to={`/units/${alert.unitId}`}
                    className="inline-flex items-center rounded-lg border border-brand-900/15 bg-white px-3 py-1.5 text-xs font-medium text-ink/70 hover:bg-brand-50"
                  >
                    Record payment
                  </Link>
                  <button
                    type="button"
                    disabled={dismissingId === alert.unitId}
                    onClick={() => handleDismiss(alert.unitId)}
                    className="inline-flex items-center rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-medium text-cream-50 hover:bg-brand-800 disabled:opacity-60"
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
