import rateLimit from 'express-rate-limit';

const build = (windowMs: number, max: number, message: string) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { status: 'error', message },
  });

// Fuerza bruta de credenciales: cuenta solo los intentos fallidos.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Demasiados intentos de inicio de sesion, intente de nuevo en 15 minutos.' },
});

export const registerLimiter = build(60 * 60 * 1000, 10, 'Demasiados registros desde esta IP, intente de nuevo mas tarde.');

export const passwordResetLimiter = build(60 * 60 * 1000, 5, 'Demasiadas solicitudes de recuperacion, intente de nuevo mas tarde.');
