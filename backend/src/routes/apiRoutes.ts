import { Router } from 'express';
import {
  getApis,
  getApiById,
  createApi,
  updateApi,
  duplicateApi,
  deleteApi,
  createApiVersion,
  getApiVersions,
  rollbackApiVersion,
  createApiSchema,
  updateApiSchema,
} from '../controllers/apiController';
import { protect } from '../middleware/authMiddleware';
import { restrictTo } from '../middleware/roleMiddleware';
import { validateRequest } from '../middleware/validationMiddleware';

const router = Router();

// Retrieve all APIs or individual API cards - open to all authenticated roles
router.get('/', protect, getApis);
router.get('/:id', protect, getApiById);
router.get('/:id/versions', protect, getApiVersions);

// Create, Edit, Duplicate, and Save Version APIs - restricted to Admins and Editors
router.post('/', protect, restrictTo('Admin', 'Editor'), validateRequest(createApiSchema), createApi);
router.put('/:id', protect, restrictTo('Admin', 'Editor'), validateRequest(updateApiSchema), updateApi);
router.post('/:id/duplicate', protect, restrictTo('Admin', 'Editor'), duplicateApi);
router.post('/:id/versions', protect, restrictTo('Admin', 'Editor'), createApiVersion);

// Admin-only Rollback & Delete
router.post('/:id/versions/:versionId/rollback', protect, restrictTo('Admin'), rollbackApiVersion);
router.delete('/:id', protect, restrictTo('Admin'), deleteApi);

export default router;
