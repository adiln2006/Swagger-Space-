import { Router } from 'express';
import {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  updateSelfProfile,
  createUserSchema,
  updateUserSchema,
  updateProfileSchema,
} from '../controllers/userController';
import { protect } from '../middleware/authMiddleware';
import { restrictTo } from '../middleware/roleMiddleware';
import { validateRequest } from '../middleware/validationMiddleware';

const router = Router();

// Self profile update - available to all logged-in roles
router.put('/profile', protect, validateRequest(updateProfileSchema), updateSelfProfile);

// User list access - available to Admin, Editor, and Viewer roles
router.get('/', protect, restrictTo('Admin', 'Editor', 'Viewer'), getUsers);

// Admin-restricted routes for user administration
router.post('/', protect, restrictTo('Admin'), validateRequest(createUserSchema), createUser);
router.put('/:id', protect, restrictTo('Admin'), validateRequest(updateUserSchema), updateUser);
router.delete('/:id', protect, restrictTo('Admin'), deleteUser);
router.patch('/:id/status', protect, restrictTo('Admin'), toggleUserStatus);

export default router;
