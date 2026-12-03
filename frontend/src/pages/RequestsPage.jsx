import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { PageHeader } from '../components/PageHeader.jsx';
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
      <PageHeader
        title={isManager ? 'Maintenance' : 'My requests'}
        description={
          isManager
            ? 'Search, filter, and assign maintenance requests.'
            : 'Requests assigned to you.'
        }
        actions={
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            {showCreate ? 'Close form' : 'Log request'}
          </button>
        }
      />

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreateRequest} className="card p-5 space-y-4">
          <h2 className="text-base font-semibold text-ink">New maintenance request</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="request-unit" className="label">
                Unit
              </label>
              <select
                id="request-unit"
                required
                value={newForm.unitId}
                onChange={(e) => setNewForm({ ...newForm, unitId: e.target.value })}
                className="input"
              >
                <option value="">Select unit...</option>
                {unitsLookup.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.unitNumber} - {u.address}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="request-priority" className="label">
                Priority
              </label>
              <select
                id="request-priority"
                value={newForm.priority}
                onChange={(e) => setNewForm({ ...newForm, priority: e.target.value })}
                className="input"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="request-description" className="label">
              Description
            </label>
            <textarea
              id="request-description"
              rows={3}
              required
              minLength={3}
              placeholder="Describe what needs repair..."
              value={newForm.description}
              onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
              className="input"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-ink/50">
              New requests start as Reported. Managers assign contractors.
            </span>
            <button type="submit" disabled={creating} className="btn-primary">
              {creating ? 'Creating...' : 'Create request'}
            </button>
          </div>
        </form>
      )}

      {/* Server-side Search & Filters */}
      <div className="card p-4 space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search descriptions (e.g. sink, AC, faucet)..."
              className="input pl-9"
            />
          </div>
          <button type="submit" className="btn-primary">
            Search
          </button>
          <button type="button" onClick={clearFilters} className="btn-secondary">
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
            className="input px-2.5 py-1.5 text-xs"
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
            className="input px-2.5 py-1.5 text-xs"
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
            className="input px-2.5 py-1.5 text-xs"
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
              className="input px-2.5 py-1.5 text-xs"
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
            className="input px-2.5 py-1.5 text-xs"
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
            className="input px-2.5 py-1.5 text-xs"
            aria-label="Sort order"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>

      {/* Results table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-ink/50">Loading requests...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink/50">
            No matching maintenance requests found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="table-head border-b border-brand-900/10">
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Contractors</th>
                  <th className="py-3 px-4">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-900/5">
                {items.map((req) => (
                  <tr key={req.id} className="hover:bg-cream-50/60">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">
                      {req.unit?.unitNumber || '-'}
                    </td>
                    <td className="max-w-md px-4 py-3">
                      <Link
                        to={`/requests/${req.id}`}
                        className="line-clamp-2 font-medium text-brand-700 hover:underline"
                      >
                        {req.description}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={req.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <RequestStatusBadge status={req.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-ink/60">
                      {req.assignedContractors?.length
                        ? req.assignedContractors.map((c) => c.name).join(', ')
                        : 'Unassigned'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-ink/50 tabular-nums">
                      {formatDate(req.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        <div className="flex flex-col gap-2 border-t border-brand-900/10 bg-cream-100/50 px-4 py-3 text-xs text-ink/60 sm:flex-row sm:items-center sm:justify-between">
          <div className="tabular-nums">
            Showing <strong>{startIdx}</strong>-<strong>{endIdx}</strong> of{' '}
            <strong>{totalMatches}</strong> matches
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-md border border-brand-900/15 bg-white px-2.5 py-1 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-md border border-brand-900/15 bg-white px-2.5 py-1 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
