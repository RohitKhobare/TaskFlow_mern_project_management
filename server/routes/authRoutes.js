import { Router } from 'express';
import {
  changePassword,
  getCsrfToken,
  getMe,
  login,
  logout,
  register,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { issueCsrfToken } from '../middleware/csrfMiddleware.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { handleValidation } from '../middleware/validationMiddleware.js';
import {
  validateChangePassword,
  validateLogin,
  validateProfileUpdate,
  validateRegister,
} from '../validators/authValidator.js';

const router = Router();

router.get('/csrf', issueCsrfToken, getCsrfToken);

router.post('/register', authLimiter, validateRegister, handleValidation, register);
router.post('/login', authLimiter, validateLogin, handleValidation, login);
router.post('/logout', logout);

router.get('/me', protect, getMe);
router.put('/profile', protect, validateProfileUpdate, handleValidation, updateProfile);
router.put(
  '/change-password',
  protect,
  authLimiter,
  validateChangePassword,
  handleValidation,
  changePassword
);

export default router;
