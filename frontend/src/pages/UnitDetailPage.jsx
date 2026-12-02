import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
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

  if (loading) return <div className="text-sm text-slate-500">Loading unit details...</div>;
  if (!data) {
    return (
      <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
        {error || 'Unit not found'}
      </div>
    );
  }

  const { unit, payments, requests } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/units"
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold text-slate-900">Unit {unit.unitNumber}</h1>
              <RentStatusBadge status={unit.paymentStatus} />
              {unit.isArchived && (
                <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-200 text-slate-700">
                  Archived
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              {unit.address} · Tenant: {unit.tenantName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="px-3.5 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
        >
          {editing ? 'Cancel edit' : 'Edit unit'}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {editing && (
        <form onSubmit={handleSaveUnit} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Edit unit details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unit number</label>
              <input
                type="text"
                required
                value={editForm.unitNumber}
                onChange={(e) => setEditForm({ ...editForm, unitNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input
                type="text"
                required
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Monthly rent</label>
              <input
                type="number"
                min="1"
                required
                value={editForm.monthlyRent}
                onChange={(e) => setEditForm({ ...editForm, monthlyRent: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tenant name</label>
              <input
                type="text"
                required
                value={editForm.tenantName}
                onChange={(e) => setEditForm({ ...editForm, tenantName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-700 hover:bg-indigo-800 text-white"
            >
              Save changes
            </button>
          </div>
        </form>
      )}

      {/* Rent summary + Record payment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Record rent payment</h2>
          <p className="text-xs text-slate-500">
            Monthly rent: <strong className="tabular-nums">{formatCurrency(unit.monthlyRent)}</strong> ·
            Paid ({unit.currentMonth}): <strong className="tabular-nums">{formatCurrency(unit.paidThisMonth)}</strong>
          </p>
          <form onSubmit={handleRecordPayment} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Month (YYYY-MM)</label>
              <input
                type="month"
                required
                value={payForm.month}
                onChange={(e) => setPayForm({ ...payForm, month: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Amount (INR)</label>
              <input
                type="number"
                min="1"
                required
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Note (optional)</label>
              <input
                type="text"
                placeholder="NEFT / UPI ref"
                value={payForm.note}
                onChange={(e) => setPayForm({ ...payForm, note: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 px-4 rounded-lg text-sm font-medium bg-indigo-700 hover:bg-indigo-800 text-white"
            >
              Record payment
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Payment history</h2>
          </div>
          {payments.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">No rent payments recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Month</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                    <th className="py-2.5 px-4">Note</th>
                    <th className="py-2.5 px-4">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-medium tabular-nums">{p.month}</td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{p.note || '—'}</td>
                      <td className="py-2.5 px-4 text-slate-500 text-xs tabular-nums">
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
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Maintenance requests ({requests.length})
          </h2>
          <Link
            to={`/requests?unitId=${unit.id}`}
            className="text-sm font-medium text-indigo-700 hover:underline"
          >
            Filter in requests view
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No maintenance requests logged for this unit.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((r) => (
              <Link
                key={r.id}
                to={`/requests/${r.id}`}
                className="block p-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-medium text-slate-900 text-sm">{r.description}</div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={r.priority} />
                    <RequestStatusBadge status={r.status} />
                  </div>
                </div>
                <div className="mt-1.5 text-xs text-slate-500">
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
