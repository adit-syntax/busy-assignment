import { Archive, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { RentStatusBadge, formatCurrency } from '../components/StatusBadges.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function UnitsPage() {
  const { refreshAlertCount } = useAuth();
  const [units, setUnits] = useState([]);
  const [month, setMonth] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    unitNumber: '',
    address: '',
    monthlyRent: '',
    tenantName: '',
  });
  const [saving, setSaving] = useState(false);

  const loadUnits = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/api/units?archived=${showArchived ? 'true' : 'false'}`);
      setUnits(data.units || []);
      setMonth(data.month || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [showArchived]);

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);

  async function handleCreateUnit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiRequest('/api/units', {
        method: 'POST',
        body: {
          unitNumber: form.unitNumber,
          address: form.address,
          monthlyRent: Number(form.monthlyRent),
          tenantName: form.tenantName,
        },
      });
      setForm({ unitNumber: '', address: '', monthlyRent: '', tenantName: '' });
      setShowForm(false);
      await loadUnits();
      await refreshAlertCount();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleArchive(unit) {
    setError('');
    try {
      const action = unit.isArchived ? 'restore' : 'archive';
      await apiRequest(`/api/units/${unit.id}/${action}`, { method: 'PATCH' });
      await loadUnits();
      await refreshAlertCount();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Units & Rent</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {showArchived ? 'Archived units (history preserved)' : `Active portfolio for ${month}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className="px-3.5 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            {showArchived ? 'Show active units' : 'View archived'}
          </button>
          {!showArchived && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-700 hover:bg-indigo-800 text-white transition-colors"
            >
              <Plus className="w-4 h-4" />
              {showForm ? 'Close form' : 'Add unit'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreateUnit}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">Create rental unit</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unit number</label>
              <input
                type="text"
                required
                placeholder="e.g. A-105"
                value={form.unitNumber}
                onChange={(e) => setForm({ ...form, unitNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input
                type="text"
                required
                placeholder="Building / Street"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Monthly rent (INR)</label>
              <input
                type="number"
                min="1"
                required
                placeholder="20000"
                value={form.monthlyRent}
                onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Current tenant</label>
              <input
                type="text"
                required
                placeholder="Full name"
                value={form.tenantName}
                onChange={(e) => setForm({ ...form, tenantName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save unit'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-slate-500">Loading units...</div>
        ) : units.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {showArchived
              ? 'No archived units.'
              : 'No active units yet. Click "Add unit" to create your first rental unit.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Address</th>
                  <th className="py-3 px-4">Tenant</th>
                  <th className="py-3 px-4 text-right">Monthly Rent</th>
                  <th className="py-3 px-4 text-right">Paid ({month})</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {units.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-indigo-700">
                      <Link to={`/units/${u.id}`} className="hover:underline">
                        {u.unitNumber}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{u.address}</td>
                    <td className="py-3 px-4 text-slate-800">{u.tenantName}</td>
                    <td className="py-3 px-4 text-right font-medium text-slate-900 tabular-nums">
                      {formatCurrency(u.monthlyRent)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-700 tabular-nums">
                      {formatCurrency(u.paidThisMonth)}
                    </td>
                    <td className="py-3 px-4">
                      <RentStatusBadge status={u.paymentStatus} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <Link
                        to={`/units/${u.id}`}
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-100"
                      >
                        Open
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleToggleArchive(u)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-100"
                      >
                        {u.isArchived ? (
                          <>
                            <RotateCcw className="w-3 h-3" />
                            Restore
                          </>
                        ) : (
                          <>
                            <Archive className="w-3 h-3" />
                            Archive
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
