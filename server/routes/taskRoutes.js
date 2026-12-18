import { Router } from 'express';
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
} from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';
import { handleValidation, validateObjectId } from '../middleware/validationMiddleware.js';
import {
  validateCreateTask,
  validateTaskQuery,
  validateUpdateTask,
} from '../validators/taskValidator.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(validateTaskQuery, handleValidation, listTasks)
  .post(validateCreateTask, handleValidation, createTask);

router
  .route('/:id')
  .all(validateObjectId('id', 'task'))
  .get(getTask)
  .put(validateUpdateTask, handleValidation, updateTask)
  .delete(deleteTask);

export default router;
