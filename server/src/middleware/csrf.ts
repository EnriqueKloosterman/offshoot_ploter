import type { Request, Response, NextFunction } from 'express';
import { AUTH_COOKIE, readCookie } from './auth.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Defensa CSRF para la sesión por cookie: las peticiones que modifican datos y llevan la cookie
// de sesión solo se aceptan si el Origin es uno de los orígenes permitidos (los mismos de CORS).
export const csrfOriginCheck = (allowedOrigins: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (SAFE_METHODS.has(req.method) || !readCookie(req.headers.cookie, AUTH_COOKIE)) {
      return next();
    }
    const origin = req.headers.origin;
    if (!origin || !allowedOrigins.includes(origin)) {
      return res.status(403).json({ status: 'error', message: 'Origen no permitido' });
    }
    next();
  };
