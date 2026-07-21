import { Router } from 'express';
import { getActivityLogs } from '../controllers/activityController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

router.get('/', protect, getActivityLogs);

export default router;
