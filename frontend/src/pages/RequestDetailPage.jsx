import { Lock, UserPlus, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { BackLink, PageHeader } from '../components/PageHeader.jsx';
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

  if (loading) return <div className="text-sm text-ink/50">Loading maintenance request...</div>;
  if (!request) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error || 'Request not found'}
      </div>
    );
  }

  const assignedIds = new Set((request.assignedContractors || []).map((c) => c.id));
  const availableContractors = contractors.filter((c) => !assignedIds.has(c.id));
  const nextMoves = NEXT_TRANSITIONS[request.status] || [];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <BackLink to="/requests">Requests</BackLink>
        <PageHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              Unit {request.unit?.unitNumber} maintenance
              <PriorityBadge priority={request.priority} />
              <RequestStatusBadge status={request.status} />
            </span>
          }
          description={`${request.unit?.address} · Logged ${formatDateTime(request.createdAt)}`}
          actions={
            <>
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="btn-secondary"
              >
                {editing ? 'Cancel edit' : 'Edit details'}
              </button>

              {nextMoves.map((move) => (
                <button
                  key={move.status}
                  type="button"
                  disabled={busy}
                  onClick={() => handleTransition(move.status)}
                  className="btn-primary"
                >
                  {move.label}
                </button>
              ))}
            </>
          }
        />
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Details & Edit */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5">
            {editing ? (
              <form onSubmit={handleSaveDetails} className="space-y-4">
                <h2 className="text-base font-semibold text-ink">Edit description and priority</h2>
                <div>
                  <label htmlFor="request-edit-priority" className="label">
                    Priority
                  </label>
                  <select
                    id="request-edit-priority"
                    value={editForm.priority}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                    className="input sm:w-48"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="request-edit-description" className="label">
                    Description
                  </label>
                  <textarea
                    id="request-edit-description"
                    rows={3}
                    required
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    className="input"
                  />
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={busy} className="btn-primary">
                    Save changes
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <h2 className="mb-2 text-sm font-semibold text-ink/60">Description</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
                  {request.description}
                </p>
                <div className="mt-4 border-t border-brand-900/5 pt-3 text-xs text-ink/50">
                  Reported to Triaged to Scheduled to Resolved. Reopening returns to Triaged.
                </div>
              </div>
            )}
          </section>

          <section className="card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">Timeline</h2>
              <span className="inline-flex items-center gap-1 text-xs text-ink/50">
                <Lock className="h-3.5 w-3.5" />
                Read-only
              </span>
            </div>

            <div className="ml-2 space-y-3 border-l-2 border-brand-900/10 pl-4">
              {timeline.map((ev) => (
                <div key={ev.id} className="relative text-sm">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-600 ring-4 ring-white" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">
                      {EVENT_LABELS[ev.eventType] || ev.eventType}
                    </span>
                    <span className="text-xs text-ink/50 tabular-nums">
                      {formatDateTime(ev.createdAt)}
                    </span>
                  </div>

                  <div className="mt-0.5 text-xs text-ink/60">
                    By <span className="font-medium text-ink/80">{ev.actorName}</span> ({ev.actorRole})
                    {ev.eventType === 'STATUS_CHANGED' && (
                      <span>
                        {' '}· {ev.fromValue} to <strong>{ev.toValue}</strong>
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
                    <div className="mt-1.5 rounded-lg border border-brand-900/10 bg-cream-50 p-2.5 text-xs text-ink/70">
                      {ev.note}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleAddNote} className="flex gap-2 border-t border-brand-900/10 pt-3">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add a note"
                className="input flex-1"
              />
              <button
                type="submit"
                disabled={busy || !noteInput.trim()}
                className="btn-primary"
              >
                Add note
              </button>
            </form>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="card p-5 space-y-4">
            <h2 className="text-base font-semibold text-ink">Contractors</h2>

            {request.assignedContractors?.length === 0 ? (
              <p className="text-xs text-ink/50">
                No contractors assigned. At least one is required before scheduling.
              </p>
            ) : (
              <ul className="space-y-2">
                {request.assignedContractors.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-brand-900/10 bg-cream-50 p-2.5 text-sm"
                  >
                    <div>
                      <div className="font-medium text-ink">{c.name}</div>
                      <div className="text-xs text-ink/50">{c.email}</div>
                    </div>
                    {isManager && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleUnassign(c.id)}
                        className="p-1 text-ink/40 hover:text-rose-600"
                        title="Remove contractor"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {isManager && (
              <form onSubmit={handleAssign} className="space-y-2 border-t border-brand-900/10 pt-3">
                <label htmlFor="assign-contractor" className="label">
                  Add contractor
                </label>
                <div className="flex gap-2">
                  <select
                    id="assign-contractor"
                    value={selectedContractorId}
                    onChange={(e) => setSelectedContractorId(e.target.value)}
                    className="input flex-1 text-xs"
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
                    className="btn-primary"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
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
