import { Router } from 'express';
import { bulkRecordRent, exportRentRollCsv } from '../controllers/rentController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../models/User.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.MANAGER));

router.post('/bulk', bulkRecordRent);
router.get('/export', exportRentRollCsv);

export default router;
