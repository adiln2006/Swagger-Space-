import { Router } from 'express';
import {
  getApiComments,
  createComment,
  deleteComment,
} from '../controllers/commentController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

// API discussion comment endpoints
router.get('/apis/:id/comments', protect, getApiComments);
router.post('/apis/:id/comments', protect, createComment);
router.delete('/comments/:commentId', protect, deleteComment);

export default router;
