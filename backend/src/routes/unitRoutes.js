import { Router } from 'express';
import {
  archiveUnit,
  createUnit,
  getUnitById,
  listUnits,
  recordUnitPayment,
  restoreUnit,
  updateUnit,
} from '../controllers/unitController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../models/User.js';

const router = Router();

// Only Property Managers can view or manage units and rent data
router.use(requireAuth, requireRole(ROLES.MANAGER));

router.get('/', listUnits);
router.post('/', createUnit);
router.get('/:id', getUnitById);
router.patch('/:id', updateUnit);
router.patch('/:id/archive', archiveUnit);
router.patch('/:id/restore', restoreUnit);
router.post('/:id/payments', recordUnitPayment);

export default router;
