import express from 'express';
import { register, login, forgotPassword, resetPassword, logout, me } from '../controllers/authController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  resetTokenParamSchema,
} from '../middleware/schemas.js';
import { loginLimiter, registerLimiter, passwordResetLimiter } from '../middleware/rateLimiters.js';

const router: express.Router = express.Router();

router.post('/register', registerLimiter, validate(registerSchema), register);
router.post('/login', loginLimiter, validate(loginSchema), login);
router.post('/forgot-password', passwordResetLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post(
  '/reset-password/:token',
  passwordResetLimiter,
  validate(resetTokenParamSchema, 'params'),
  validate(resetPasswordSchema),
  resetPassword,
);
router.post('/logout', logout);
router.get('/me', authMiddleware, me);

export default router;
