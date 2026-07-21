import { Router } from 'express';
import {
  getUserNotifications,
  markAsRead,
  markAllAsRead,
} from '../controllers/notificationController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

router.get('/notifications', protect, getUserNotifications);
router.patch('/notifications/read-all', protect, markAllAsRead);
router.patch('/notifications/:id/read', protect, markAsRead);

export default router;
