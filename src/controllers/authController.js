import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { userRepository } from '../repository/userRepository.js';

function createToken(user) {
  return jwt.sign(
    { sub: user.Id, email: user.Email },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function validateCredentials(email, password) {
  return typeof email === 'string'
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    && typeof password === 'string'
    && password.length >= 8
    && password.length <= 128;
}

export const authController = {
    
  async register(req, res) {
    try {
      const { email, password, displayName } = req.body;
      const normalizedEmail = email?.trim().toLowerCase();

      if (!validateCredentials(normalizedEmail, password)) {
        return res.status(400).json({
          error: 'El email o la contraseña no son válidos.',
        });
      }

      const existingUser = await userRepository.findByEmail(normalizedEmail);

      if (existingUser) {
        return res.status(409).json({
          error: 'El email ya está registrado.',
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = await userRepository.create({
        email: normalizedEmail,
        passwordHash,
        displayName,
      });

      return res.status(201).json({
        user: {
          id: user.Id,
          email: user.Email,
          displayName: user.DisplayName,
        },
        token: createToken(user),
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'No se pudo registrar el usuario.' });
    }
  },

  async login(req, res) {
    try {
      const { email, password } = req.body;
      const user = await userRepository.findByEmail(email?.trim().toLowerCase());

      if (!user || !user.IsActive || !(await bcrypt.compare(password, user.PasswordHash))) {
        return res.status(401).json({
          error: 'Email o contraseña incorrectos.',
        });
      }

      return res.json({
        user: {
          id: user.Id,
          email: user.Email,
          displayName: user.DisplayName,
        },
        token: createToken(user),
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'No se pudo iniciar sesión.' });
    }
  },
};