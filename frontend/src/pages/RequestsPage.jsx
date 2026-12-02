import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { PriorityBadge, RequestStatusBadge, formatDate } from '../components/StatusBadges.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function RequestsPage() {
  const { user } = useAuth();
  const isManager = user?.role === 'MANAGER';
  const [searchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & server-side pagination state
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [unitId, setUnitId] = useState(searchParams.get('unitId') || '');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [contractorId, setContractorId] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const limit = 8;

  // Lookup dropdowns
  const [unitsLookup, setUnitsLookup] = useState([]);
  const [contractors, setContractors] = useState([]);

  // New request form
  const [showCreate, setShowCreate] = useState(false);
  const [newForm, setNewForm] = useState({
    unitId: searchParams.get('unitId') || '',
    description: '',
    priority: 'MEDIUM',
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    apiRequest('/api/requests/units-lookup')
      .then((res) => setUnitsLookup(res.units || []))
      .catch(() => {});

    if (isManager) {
      apiRequest('/api/auth/contractors')
        .then((res) => setContractors(res.contractors || []))
        .catch(() => {});
    }
  }, [isManager]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (unitId) qs.set('unitId', unitId);
      if (status) qs.set('status', status);
      if (priority) qs.set('priority', priority);
      if (isManager && contractorId) qs.set('contractorId', contractorId);
      qs.set('sortBy', sortBy);
      qs.set('sortOrder', sortOrder);
      qs.set('page', String(page));
      qs.set('limit', String(limit));

      const data = await apiRequest(`/api/requests?${qs.toString()}`);
      setItems(data.items || []);
      setTotalMatches(data.totalMatches || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, unitId, status, priority, isManager, contractorId, sortBy, sortOrder, page]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput('');
    setSearch('');
    setUnitId('');
    setStatus('');
    setPriority('');
    setContractorId('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  }

  async function handleCreateRequest(e) {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      await apiRequest('/api/requests', {
        method: 'POST',
        body: newForm,
      });
      setNewForm({ unitId: '', description: '', priority: 'MEDIUM' });
      setShowCreate(false);
      setPage(1);
      await loadRequests();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  const startIdx = totalMatches === 0 ? 0 : (page - 1) * limit + 1;
  const endIdx = Math.min(totalMatches, page * limit);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {isManager ? 'Maintenance Requests' : 'My Assigned Requests'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isManager
              ? 'Server-side search, filters, sorting, and assignment across all units'
              : 'All maintenance requests assigned to you across units'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-700 hover:bg-indigo-800 text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          {showCreate ? 'Close form' : 'Log maintenance request'}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateRequest}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">New maintenance request</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
              <select
                required
                value={newForm.unitId}
                onChange={(e) => setNewForm({ ...newForm, unitId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">Select unit...</option>
                {unitsLookup.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.unitNumber} — {u.address}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={newForm.priority}
                onChange={(e) => setNewForm({ ...newForm, priority: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              required
              minLength={3}
              placeholder="Describe what needs repair..."
              value={newForm.description}
              onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Starts in Reported status. Only property managers can assign contractors.
            </span>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create request'}
            </button>
          </div>
        </form>
      )}

      {/* Server-side Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search descriptions (e.g. sink, AC, faucet)..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white"
          >
            Search
          </button>
          <button
            type="button"
            onClick={clearFilters}
            className="px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
          >
            Reset
          </button>
        </form>

        <div className={`grid grid-cols-2 sm:grid-cols-3 ${isManager ? 'lg:grid-cols-6' : 'lg:grid-cols-5'} gap-2.5`}>
          <select
            value={unitId}
            onChange={(e) => {
              setUnitId(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            aria-label="Filter by unit"
          >
            <option value="">All units</option>
            {unitsLookup.map((u) => (
              <option key={u.id} value={u.id}>
                Unit {u.unitNumber}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="REPORTED">Reported</option>
            <option value="TRIAGED">Triaged</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="RESOLVED">Resolved</option>
          </select>

          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            aria-label="Filter by priority"
          >
            <option value="">All priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          {isManager && (
            <select
              value={contractorId}
              onChange={(e) => {
                setContractorId(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              aria-label="Filter by contractor"
            >
              <option value="">All contractors</option>
              {contractors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            aria-label="Sort field"
          >
            <option value="createdAt">Sort: Created date</option>
            <option value="priority">Sort: Priority</option>
            <option value="status">Sort: Status</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            aria-label="Sort order"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>

      {/* Results table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-slate-500">Searching requests on server...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No matching maintenance requests found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Contractors</th>
                  <th className="py-3 px-4">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {req.unit?.unitNumber || '—'}
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <Link
                        to={`/requests/${req.id}`}
                        className="font-medium text-indigo-700 hover:underline line-clamp-2"
                      >
                        {req.description}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <PriorityBadge priority={req.priority} />
                    </td>
                    <td className="py-3 px-4">
                      <RequestStatusBadge status={req.status} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {req.assignedContractors?.length
                        ? req.assignedContractors.map((c) => c.name).join(', ')
                        : 'Unassigned'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDate(req.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-600">
          <div className="tabular-nums">
            Showing <strong>{startIdx}</strong>–<strong>{endIdx}</strong> of{' '}
            <strong>{totalMatches}</strong> total matches
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className="tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white disabled:opacity-40"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
