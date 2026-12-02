import { ArrowLeft, Lock, UserPlus, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import {
  PriorityBadge,
  RequestStatusBadge,
  formatDateTime,
} from '../components/StatusBadges.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const NEXT_TRANSITIONS = {
  REPORTED: [{ status: 'TRIAGED', label: 'Move to Triaged' }],
  TRIAGED: [{ status: 'SCHEDULED', label: 'Move to Scheduled' }],
  SCHEDULED: [{ status: 'RESOLVED', label: 'Mark Resolved' }],
  RESOLVED: [{ status: 'TRIAGED', label: 'Reopen (to Triaged)' }],
};

const EVENT_LABELS = {
  CREATED: 'Request created',
  DETAILS_UPDATED: 'Details edited',
  STATUS_CHANGED: 'Status changed',
  CONTRACTOR_ASSIGNED: 'Contractor assigned',
  CONTRACTOR_UNASSIGNED: 'Contractor unassigned',
  NOTE_ADDED: 'Note added',
};

export function RequestDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isManager = user?.role === 'MANAGER';

  const [request, setRequest] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [contractors, setContractors] = useState([]);
  const [selectedContractorId, setSelectedContractorId] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ description: '', priority: 'MEDIUM' });
  const [noteInput, setNoteInput] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/api/requests/${id}`);
      setRequest(data.request);
      setTimeline(data.timeline || []);
      setEditForm({
        description: data.request.description,
        priority: data.request.priority,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
    if (isManager) {
      apiRequest('/api/auth/contractors')
        .then((res) => setContractors(res.contractors || []))
        .catch(() => {});
    }
  }, [loadDetail, isManager]);

  async function handleSaveDetails(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/requests/${id}`, {
        method: 'PATCH',
        body: editForm,
      });
      setEditing(false);
      await loadDetail();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleTransition(nextStatus) {
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/requests/${id}/transition`, {
        method: 'POST',
        body: { status: nextStatus },
      });
      await loadDetail();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAssign(e) {
    e.preventDefault();
    if (!selectedContractorId) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/requests/${id}/contractors`, {
        method: 'POST',
        body: { contractorId: selectedContractorId },
      });
      setSelectedContractorId('');
      await loadDetail();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleUnassign(contractorId) {
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/requests/${id}/contractors/${contractorId}`, {
        method: 'DELETE',
      });
      await loadDetail();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (!noteInput.trim()) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/requests/${id}/notes`, {
        method: 'POST',
        body: { note: noteInput.trim() },
      });
      setNoteInput('');
      await loadDetail();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="text-sm text-slate-500">Loading maintenance request...</div>;
  if (!request) {
    return (
      <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
        {error || 'Request not found'}
      </div>
    );
  }

  const assignedIds = new Set((request.assignedContractors || []).map((c) => c.id));
  const availableContractors = contractors.filter((c) => !assignedIds.has(c.id));
  const nextMoves = NEXT_TRANSITIONS[request.status] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/requests"
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-slate-900">
                Unit {request.unit?.unitNumber} Maintenance
              </h1>
              <PriorityBadge priority={request.priority} />
              <RequestStatusBadge status={request.status} />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {request.unit?.address} · Logged {formatDateTime(request.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          >
            {editing ? 'Cancel edit' : 'Edit details'}
          </button>

          {nextMoves.map((move) => (
            <button
              key={move.status}
              type="button"
              disabled={busy}
              onClick={() => handleTransition(move.status)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-60"
            >
              {move.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Details & Edit */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            {editing ? (
              <form onSubmit={handleSaveDetails} className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900">Edit description & priority</h2>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                  <select
                    value={editForm.priority}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                    className="w-full sm:w-48 px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                  <textarea
                    rows={3}
                    required
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-700 hover:bg-indigo-800 text-white"
                  >
                    Save changes
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <h2 className="text-sm font-semibold text-slate-500 mb-2">Issue description</h2>
                <p className="text-slate-900 text-sm leading-relaxed whitespace-pre-line">
                  {request.description}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
                  Lifecycle flow: Reported → Triaged → Scheduled (requires contractor) → Resolved → Reopen to Triaged
                </div>
              </div>
            )}
          </section>

          {/* Immutable Timeline */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Audit Timeline</h2>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Lock className="w-3.5 h-3.5" />
                Immutable (cannot be edited or deleted)
              </span>
            </div>

            <div className="space-y-3 border-l-2 border-slate-200 ml-2 pl-4">
              {timeline.map((ev) => (
                <div key={ev.id} className="relative text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 absolute -left-[21px] top-1.5 ring-4 ring-white" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {EVENT_LABELS[ev.eventType] || ev.eventType}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {formatDateTime(ev.createdAt)}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 mt-0.5">
                    By <span className="font-medium text-slate-800">{ev.actorName}</span> ({ev.actorRole})
                    {ev.eventType === 'STATUS_CHANGED' && (
                      <span>
                        {' '}· {ev.fromValue} → <strong>{ev.toValue}</strong>
                      </span>
                    )}
                    {(ev.eventType === 'CONTRACTOR_ASSIGNED' ||
                      ev.eventType === 'CONTRACTOR_UNASSIGNED') && (
                      <span>
                        {' '}· <strong>{ev.targetContractorName}</strong>
                      </span>
                    )}
                  </div>

                  {ev.note && (
                    <div className="mt-1.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      {ev.note}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleAddNote} className="pt-3 border-t border-slate-200 flex gap-2">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add an immutable note to this timeline..."
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="submit"
                disabled={busy || !noteInput.trim()}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50"
              >
                Add note
              </button>
            </form>
          </section>
        </div>

        {/* Assigned Contractors */}
        <aside className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Assigned Contractors</h2>

            {request.assignedContractors?.length === 0 ? (
              <p className="text-xs text-slate-500">
                No contractors assigned yet. At least one contractor is required before scheduling.
              </p>
            ) : (
              <ul className="space-y-2">
                {request.assignedContractors.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                  >
                    <div>
                      <div className="font-medium text-slate-900">{c.name}</div>
                      <div className="text-xs text-slate-500">{c.email}</div>
                    </div>
                    {isManager && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleUnassign(c.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        title="Remove contractor"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {isManager && (
              <form onSubmit={handleAssign} className="pt-3 border-t border-slate-200 space-y-2">
                <label className="block text-xs font-medium text-slate-700">
                  Assign contractor
                </label>
                <div className="flex gap-2">
                  <select
                    value={selectedContractorId}
                    onChange={(e) => setSelectedContractorId(e.target.value)}
                    className="flex-1 px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="">Select contractor...</option>
                    {availableContractors.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={busy || !selectedContractorId}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
