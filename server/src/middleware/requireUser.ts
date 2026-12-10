import type { Response } from 'express';
import type { AuthRequest, JwtPayload } from './auth.js';

// Devuelve el usuario autenticado o responde 401 y devuelve null.
// authMiddleware ya garantiza req.user; esto estrecha el tipo y centraliza el mensaje.
export const requireUser = (req: AuthRequest, res: Response): JwtPayload | null => {
  if (!req.user) {
    res.status(401).json({ status: 'error', message: 'No autenticado' });
    return null;
  }
  return req.user;
};
