import { Router } from 'express';
import { getCurrentWorkspace } from '../controllers/workspaceController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

router.get('/current', protect, getCurrentWorkspace);

export default router;
