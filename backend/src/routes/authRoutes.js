import { Router } from 'express';
import { getMe, listContractors, login } from '../controllers/authController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../models/User.js';

const router = Router();

router.post('/login', login);
router.get('/me', requireAuth, getMe);
router.get('/contractors', requireAuth, requireRole(ROLES.MANAGER), listContractors);

export default router;
