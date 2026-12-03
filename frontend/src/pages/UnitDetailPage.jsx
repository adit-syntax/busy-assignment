import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { BackLink, PageHeader } from '../components/PageHeader.jsx';
import {
  PriorityBadge,
  RentStatusBadge,
  RequestStatusBadge,
  formatCurrency,
  formatDate,
} from '../components/StatusBadges.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function UnitDetailPage() {
  const { id } = useParams();
  const { refreshAlertCount } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    unitNumber: '',
    address: '',
    monthlyRent: '',
    tenantName: '',
  });

  const [payForm, setPayForm] = useState({
    amount: '',
    month: new Date().toISOString().slice(0, 7),
    note: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadUnit = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/api/units/${id}`);
      setData(res);
      setEditForm({
        unitNumber: res.unit.unitNumber,
        address: res.unit.address,
        monthlyRent: String(res.unit.monthlyRent),
        tenantName: res.unit.tenantName,
      });
      setPayForm((prev) => ({
        ...prev,
        amount: prev.amount || String(res.unit.monthlyRent),
        month: res.unit.currentMonth,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadUnit();
  }, [loadUnit]);

  async function handleSaveUnit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await apiRequest(`/api/units/${id}`, {
        method: 'PATCH',
        body: {
          ...editForm,
          monthlyRent: Number(editForm.monthlyRent),
        },
      });
      setEditing(false);
      await loadUnit();
      await refreshAlertCount();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRecordPayment(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await apiRequest(`/api/units/${id}/payments`, {
        method: 'POST',
        body: {
          amount: Number(payForm.amount),
          month: payForm.month,
          note: payForm.note,
        },
      });
      setPayForm((prev) => ({ ...prev, note: '' }));
      await loadUnit();
      await refreshAlertCount();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="text-sm text-ink/50">Loading unit details...</div>;
  if (!data) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error || 'Unit not found'}
      </div>
    );
  }

  const { unit, payments, requests } = data;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <BackLink to="/units">Units</BackLink>
        <PageHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              Unit {unit.unitNumber}
              <RentStatusBadge status={unit.paymentStatus} />
              {unit.isArchived && (
                <span className="rounded-md bg-cream-200 px-2 py-0.5 text-xs font-medium text-ink/70">
                  Archived
                </span>
              )}
            </span>
          }
          description={`${unit.address} · Tenant: ${unit.tenantName}`}
          actions={
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="btn-secondary"
            >
              {editing ? 'Cancel edit' : 'Edit unit'}
            </button>
          }
        />
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {editing && (
        <form onSubmit={handleSaveUnit} className="card p-5 space-y-4">
          <h2 className="text-base font-semibold text-ink">Edit unit details</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="edit-unit-number" className="label">
                Unit number
              </label>
              <input
                id="edit-unit-number"
                type="text"
                required
                value={editForm.unitNumber}
                onChange={(e) => setEditForm({ ...editForm, unitNumber: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="edit-unit-address" className="label">
                Address
              </label>
              <input
                id="edit-unit-address"
                type="text"
                required
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="edit-unit-rent" className="label">
                Monthly rent
              </label>
              <input
                id="edit-unit-rent"
                type="number"
                min="1"
                required
                value={editForm.monthlyRent}
                onChange={(e) => setEditForm({ ...editForm, monthlyRent: e.target.value })}
                className="input tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="edit-unit-tenant" className="label">
                Tenant name
              </label>
              <input
                id="edit-unit-tenant"
                type="text"
                required
                value={editForm.tenantName}
                onChange={(e) => setEditForm({ ...editForm, tenantName: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={submitting} className="btn-primary">
              Save changes
            </button>
          </div>
        </form>
      )}

      {/* Rent summary + Record payment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5 space-y-3">
          <h2 className="text-base font-semibold text-ink">Record rent payment</h2>
          <p className="text-xs text-ink/50">
            Monthly rent: <strong className="tabular-nums">{formatCurrency(unit.monthlyRent)}</strong> ·
            Paid ({unit.currentMonth}): <strong className="tabular-nums">{formatCurrency(unit.paidThisMonth)}</strong>
          </p>
          <form onSubmit={handleRecordPayment} className="space-y-3">
            <div>
              <label htmlFor="payment-month" className="label">
                Month (YYYY-MM)
              </label>
              <input
                id="payment-month"
                type="month"
                required
                value={payForm.month}
                onChange={(e) => setPayForm({ ...payForm, month: e.target.value })}
                className="input tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="payment-amount" className="label">
                Amount (INR)
              </label>
              <input
                id="payment-amount"
                type="number"
                min="1"
                required
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="input tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="payment-note" className="label">
                Note (optional)
              </label>
              <input
                id="payment-note"
                type="text"
                placeholder="NEFT / UPI ref"
                value={payForm.note}
                onChange={(e) => setPayForm({ ...payForm, note: e.target.value })}
                className="input"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              Record payment
            </button>
          </form>
        </div>

        <div className="card overflow-hidden lg:col-span-2">
          <div className="border-b border-brand-900/10 px-5 py-4">
            <h2 className="text-base font-semibold text-ink">Payment history</h2>
          </div>
          {payments.length === 0 ? (
            <div className="p-6 text-sm text-ink/50">No rent payments recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="table-head border-b border-brand-900/10">
                    <th className="px-4 py-2.5">Month</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5">Note</th>
                    <th className="px-4 py-2.5">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-900/5">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-medium tabular-nums">{p.month}</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="px-4 py-2.5 text-ink/60">{p.note || '-'}</td>
                      <td className="px-4 py-2.5 text-xs text-ink/50 tabular-nums">
                        {formatDate(p.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Maintenance requests for this unit */}
      <div className="card overflow-hidden">
        <div className="card-header">
          <h2 className="text-base font-semibold text-ink">
            Maintenance requests ({requests.length})
          </h2>
          <Link
            to={`/requests?unitId=${unit.id}`}
            className="text-sm font-medium text-brand-700 hover:underline"
          >
            View all requests
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="p-6 text-sm text-ink/50">No maintenance requests logged for this unit.</div>
        ) : (
          <div className="divide-y divide-brand-900/5">
            {requests.map((r) => (
              <Link
                key={r.id}
                to={`/requests/${r.id}`}
                className="block p-4 transition-colors hover:bg-cream-50/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-medium text-ink">{r.description}</div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={r.priority} />
                    <RequestStatusBadge status={r.status} />
                  </div>
                </div>
                <div className="mt-1.5 text-xs text-ink/50">
                  Assigned:{' '}
                  {r.assignedContractors?.length
                    ? r.assignedContractors.map((c) => c.name).join(', ')
                    : 'Unassigned'}{' '}
                  · Created {formatDate(r.createdAt)}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
