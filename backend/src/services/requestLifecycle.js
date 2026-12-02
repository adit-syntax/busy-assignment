import { AppError } from '../middleware/errorHandler.js';
import { REQUEST_STATUSES } from '../models/MaintenanceRequest.js';

const ALLOWED_TRANSITIONS = Object.freeze({
  [REQUEST_STATUSES.REPORTED]: [REQUEST_STATUSES.TRIAGED],
  [REQUEST_STATUSES.TRIAGED]: [REQUEST_STATUSES.SCHEDULED],
  [REQUEST_STATUSES.SCHEDULED]: [REQUEST_STATUSES.RESOLVED],
  [REQUEST_STATUSES.RESOLVED]: [REQUEST_STATUSES.TRIAGED], // Reopen goes to Triaged, never Reported
});

export function validateStatusTransition(currentStatus, nextStatus, assignedContractorIds = []) {
  if (currentStatus === nextStatus) {
    throw new AppError(`Request is already in ${currentStatus} status.`, 400);
  }

  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      `Invalid status transition from ${currentStatus} to ${nextStatus}. Allowed next status: ${allowed.join(', ')}.`,
      400
    );
  }

  if (nextStatus === REQUEST_STATUSES.SCHEDULED && assignedContractorIds.length === 0) {
    throw new AppError(
      'Cannot move request to SCHEDULED unless at least one contractor is already assigned.',
      400
    );
  }
}
