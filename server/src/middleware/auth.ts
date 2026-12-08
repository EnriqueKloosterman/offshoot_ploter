import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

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

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ status: 'error', message: 'Token no proporcionado' });
  }

  const token = header.split(' ')[1];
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
