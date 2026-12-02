import { Router } from 'express';
import { dismissAlert, getAlertsCount, listAlerts } from '../controllers/alertController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../models/User.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.MANAGER));

router.get('/', listAlerts);
router.get('/count', getAlertsCount);
router.post('/:unitId/dismiss', dismissAlert);

export default router;
