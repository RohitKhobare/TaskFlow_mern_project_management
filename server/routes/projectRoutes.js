import { Router } from 'express';
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from '../controllers/projectController.js';
import { protect } from '../middleware/authMiddleware.js';
import { handleValidation, validateObjectId } from '../middleware/validationMiddleware.js';
import {
  validateCreateProject,
  validateProjectQuery,
  validateUpdateProject,
} from '../validators/projectValidator.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(validateProjectQuery, handleValidation, listProjects)
  .post(validateCreateProject, handleValidation, createProject);

router
  .route('/:id')
  .all(validateObjectId('id', 'project'))
  .get(getProject)
  .put(validateUpdateProject, handleValidation, updateProject)
  .delete(deleteProject);

export default router;
