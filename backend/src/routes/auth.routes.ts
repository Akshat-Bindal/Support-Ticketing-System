import { Router } from 'express';
import * as c from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { loginSchema, registerSchema } from '../validators/schemas';

const router = Router();
router.post('/register', validate({ body: registerSchema }), asyncHandler(c.register));
router.post('/login', validate({ body: loginSchema }), asyncHandler(c.login));
router.get('/me', authenticate, asyncHandler(c.me));
export default router;
