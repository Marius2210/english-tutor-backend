import express from 'express';
import { authController } from '../controllers/authController.js';
import { demoController } from '../controllers/demoController.js';

const router = express.Router();

router.post('/api/auth/register', authController.register);
router.post('/api/auth/login', authController.login);
router.post('/api/demo/session', demoController.createSession);

export default router;