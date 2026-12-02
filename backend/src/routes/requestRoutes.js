import { Router } from 'express';
import {
  addRequestNote,
  assignContractor,
  createRequest,
  getRequestById,
  listRequests,
  listUnitLookup,
  transitionRequestStatus,
  unassignContractor,
  updateRequestDetails,
} from '../controllers/requestController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../models/User.js';

const router = Router();

router.use(requireAuth);

router.get('/units-lookup', listUnitLookup);
router.get('/', listRequests);
router.post('/', createRequest);
router.get('/:id', getRequestById);
router.patch('/:id', updateRequestDetails);
router.post('/:id/transition', transitionRequestStatus);
router.post('/:id/notes', addRequestNote);

// Only Property Managers can assign or remove contractors
router.post('/:id/contractors', requireRole(ROLES.MANAGER), assignContractor);
router.delete('/:id/contractors/:contractorId', requireRole(ROLES.MANAGER), unassignContractor);

export default router;
