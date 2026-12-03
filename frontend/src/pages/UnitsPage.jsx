import { Archive, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { PageHeader } from '../components/PageHeader.jsx';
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
      <PageHeader
        title="Units"
        description={
          showArchived ? 'Archived units with preserved history.' : `Active units for ${month}.`
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="btn-secondary"
            >
              {showArchived ? 'Show active' : 'View archived'}
            </button>
            {!showArchived && (
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="btn-primary"
              >
                <Plus className="h-4 w-4" />
                {showForm ? 'Close form' : 'Add unit'}
              </button>
            )}
          </>
        }
      />

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreateUnit} className="card p-5 space-y-4">
          <h2 className="text-base font-semibold text-ink">Create rental unit</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="unit-number" className="label">
                Unit number
              </label>
              <input
                id="unit-number"
                type="text"
                required
                placeholder="e.g. A-105"
                value={form.unitNumber}
                onChange={(e) => setForm({ ...form, unitNumber: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="unit-address" className="label">
                Address
              </label>
              <input
                id="unit-address"
                type="text"
                required
                placeholder="Building / Street"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="unit-rent" className="label">
                Monthly rent (INR)
              </label>
              <input
                id="unit-rent"
                type="number"
                min="1"
                required
                placeholder="20000"
                value={form.monthlyRent}
                onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
                className="input tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="unit-tenant" className="label">
                Current tenant
              </label>
              <input
                id="unit-tenant"
                type="text"
                required
                placeholder="Full name"
                value={form.tenantName}
                onChange={(e) => setForm({ ...form, tenantName: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save unit'}
            </button>
          </div>
        </form>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-ink/50">Loading units...</div>
        ) : units.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink/50">
            {showArchived
              ? 'No archived units.'
              : 'No active units yet. Use Add unit to create the first one.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="table-head border-b border-brand-900/10">
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Address</th>
                  <th className="py-3 px-4">Tenant</th>
                  <th className="py-3 px-4 text-right">Monthly Rent</th>
                  <th className="py-3 px-4 text-right">Paid ({month})</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-900/5 text-sm">
                {units.map((u) => (
                  <tr key={u.id} className="hover:bg-cream-50/60">
                    <td className="py-3 px-4 font-semibold text-brand-700">
                      <Link to={`/units/${u.id}`} className="hover:underline">
                        {u.unitNumber}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-ink/60">{u.address}</td>
                    <td className="py-3 px-4 text-ink/80">{u.tenantName}</td>
                    <td className="py-3 px-4 text-right font-medium text-ink tabular-nums">
                      {formatCurrency(u.monthlyRent)}
                    </td>
                    <td className="py-3 px-4 text-right text-ink/70 tabular-nums">
                      {formatCurrency(u.paidThisMonth)}
                    </td>
                    <td className="py-3 px-4">
                      <RentStatusBadge status={u.paymentStatus} />
                    </td>
                    <td className="space-x-2 whitespace-nowrap px-4 py-3 text-right">
                      <Link
                        to={`/units/${u.id}`}
                        className="inline-flex items-center rounded-md border border-brand-900/15 bg-white px-2.5 py-1 text-xs font-medium text-ink/70 hover:bg-brand-50"
                      >
                        Open
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleToggleArchive(u)}
                        className="inline-flex items-center gap-1 rounded-md border border-brand-900/15 bg-white px-2.5 py-1 text-xs font-medium text-ink/70 hover:bg-brand-50"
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
