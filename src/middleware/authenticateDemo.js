import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { demoSessionStore } from '../services/demoSessionStore.js';

export function authenticateDemo(req, res, next) {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ error: 'Token de demo no proporcionado.' });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);

    if (payload.type !== 'demo' || !demoSessionStore.getHistory(payload.sub)) {
      return res.status(401).json({ error: 'Sesión demo inválida o expirada.' });
    }

    req.demoSessionId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: 'Sesión demo inválida o expirada.' });
  }
}