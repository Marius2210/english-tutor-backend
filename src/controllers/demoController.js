import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { demoSessionStore } from '../services/demoSessionStore.js';

export const demoController = {
  createSession(_, res) {
    const sessionId = crypto.randomUUID();
    demoSessionStore.create(sessionId);

    const token = jwt.sign(
      { sub: sessionId, type: 'demo' },
      config.jwtSecret,
      { expiresIn: config.demoSessionExpiresIn },
    );

    return res.status(201).json({
      token,
      mode: 'demo',
      expiresIn: config.demoSessionExpiresIn,
      maxMessages: demoSessionStore.maxMessages,
    });
  },
};