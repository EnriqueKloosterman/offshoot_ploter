import type { Request, Response, NextFunction, CookieOptions } from 'express';
import jwt from 'jsonwebtoken';

export const AUTH_COOKIE = 'plotweaver_token';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const DEV_JWT_SECRET = 'plotweaver-dev-secret-key-change-in-production';

// Lectura diferida: dotenv.config() corre después de las importaciones ESM,
// así que process.env.JWT_SECRET no está disponible al cargar este módulo.
export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (secret && secret !== DEV_JWT_SECRET) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET debe configurarse con un valor seguro en producción');
  }
  return DEV_JWT_SECRET;
};

export interface JwtPayload {
  userId: string;
  authorId: string;
  email: string;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

// Lectura mínima de la cabecera Cookie (evita añadir cookie-parser).
export const readCookie = (header: string | undefined, name: string): string | undefined => {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(idx + 1).trim());
    } catch {
      return undefined;
    }
  }
  return undefined;
};

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

export const setAuthCookie = (res: Response, token: string) => {
  res.cookie(AUTH_COOKIE, token, { ...cookieOptions(), maxAge: TOKEN_TTL_MS });
};

export const clearAuthCookie = (res: Response) => {
  res.clearCookie(AUTH_COOKIE, cookieOptions());
};

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  // La cookie httpOnly es el método principal; Bearer se mantiene para clientes no-navegador.
  const token = readCookie(req.headers.cookie, AUTH_COOKIE)
    ?? (header?.startsWith('Bearer ') ? header.split(' ')[1] : undefined);
  if (!token) {
    return res.status(401).json({ status: 'error', message: 'Token no proporcionado' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ status: 'error', message: 'Token invalido o expirado' });
  }
};

export const generateToken = (payload: JwtPayload): string => {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
};
