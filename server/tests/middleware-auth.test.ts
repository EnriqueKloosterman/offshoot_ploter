import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: vi.fn().mockReturnValue('mock-token'),
    verify: vi.fn(),
  },
}));

import { authMiddleware, generateToken, getJwtSecret, readCookie, setAuthCookie, clearAuthCookie, AUTH_COOKIE } from '../src/middleware/auth.js';
import jwt from 'jsonwebtoken';

function mockReq(overrides: Record<string, unknown> = {}) {
  return {
    headers: {},
    ...overrides,
  } as any;
}

function mockRes() {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

const mockNext = vi.fn();

describe('generateToken', () => {
  it('calls jwt.sign with payload and 7d expiry', () => {
    const payload = { userId: 'u1', authorId: 'a1', email: 'a@b.com' };
    const token = generateToken(payload);
    expect(token).toBe('mock-token');
    expect(jwt.sign).toHaveBeenCalledWith(payload, expect.any(String), { expiresIn: '7d' });
  });
});

describe('authMiddleware', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('calls next() when valid Bearer token is provided', () => {
    const decoded = { userId: 'u1', authorId: 'a1', email: 'a@b.com' };
    vi.mocked(jwt.verify).mockReturnValue(decoded as any);
    const req = mockReq({ headers: { authorization: 'Bearer valid-token' } });
    const res = mockRes();
    const next = mockNext;

    authMiddleware(req, res, next);

    expect(req.user).toEqual(decoded);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('returns 401 when no Authorization header', () => {
    const req = mockReq();
    const res = mockRes();
    const next = mockNext;

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Token no proporcionado' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when header does not start with Bearer', () => {
    const req = mockReq({ headers: { authorization: 'Basic xxx' } });
    const res = mockRes();
    const next = mockNext;

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 401 when token part is missing after Bearer', () => {
    const req = mockReq({ headers: { authorization: 'Bearer ' } });
    const res = mockRes();
    const next = mockNext;

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 401 when jwt.verify throws', () => {
    vi.mocked(jwt.verify).mockImplementation(() => { throw new Error('bad'); });
    const req = mockReq({ headers: { authorization: 'Bearer bad-token' } });
    const res = mockRes();
    const next = mockNext;

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Token invalido o expirado' });
    expect(next).not.toHaveBeenCalled();
  });
});

describe('getJwtSecret', () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalEnv = process.env.NODE_ENV;
  const restore = () => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    process.env.NODE_ENV = originalEnv;
  };

  beforeEach(restore);
  afterEach(restore);

  it('lee JWT_SECRET en cada llamada (no al importar el módulo)', () => {
    process.env.JWT_SECRET = 'secret-a';
    expect(getJwtSecret()).toBe('secret-a');
    process.env.JWT_SECRET = 'secret-b';
    expect(getJwtSecret()).toBe('secret-b');
  });

  it('usa un valor por defecto en desarrollo si no hay secreto', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'development';
    expect(getJwtSecret()).toEqual(expect.any(String));
  });

  it('lanza error en producción si falta el secreto', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'production';
    expect(() => getJwtSecret()).toThrow(/JWT_SECRET/);
  });

  it('lanza error en producción si se usa el valor por defecto', () => {
    process.env.JWT_SECRET = 'plotweaver-dev-secret-key-change-in-production';
    process.env.NODE_ENV = 'production';
    expect(() => getJwtSecret()).toThrow(/JWT_SECRET/);
  });

  it('acepta un secreto propio en producción', () => {
    process.env.JWT_SECRET = 'un-secreto-seguro';
    process.env.NODE_ENV = 'production';
    expect(getJwtSecret()).toBe('un-secreto-seguro');
  });
});

describe('sesión por cookie', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('readCookie extrae y decodifica el valor', () => {
    expect(readCookie('a=1; plotweaver_token=abc%2Edef; b=2', AUTH_COOKIE)).toBe('abc.def');
    expect(readCookie('a=1', AUTH_COOKIE)).toBeUndefined();
    expect(readCookie(undefined, AUTH_COOKIE)).toBeUndefined();
  });

  it('authMiddleware acepta el token de la cookie', () => {
    const decoded = { userId: 'u1', authorId: 'a1', email: 'a@b.com' };
    vi.mocked(jwt.verify).mockReturnValue(decoded as any);
    const req = mockReq({ headers: { cookie: `${AUTH_COOKIE}=cookie-token` } });
    const next = vi.fn();
    authMiddleware(req, mockRes(), next);
    expect(jwt.verify).toHaveBeenCalledWith('cookie-token', expect.any(String));
    expect(req.user).toEqual(decoded);
    expect(next).toHaveBeenCalled();
  });

  it('setAuthCookie usa httpOnly, SameSite=Lax y secure solo en producción', () => {
    const res: any = { cookie: vi.fn(), clearCookie: vi.fn() };
    const original = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'production';
      setAuthCookie(res, 'tok');
      expect(res.cookie).toHaveBeenCalledWith(AUTH_COOKIE, 'tok', expect.objectContaining({
        httpOnly: true, sameSite: 'lax', secure: true, path: '/', maxAge: 7 * 24 * 60 * 60 * 1000,
      }));
      process.env.NODE_ENV = 'development';
      setAuthCookie(res, 'tok');
      expect(res.cookie.mock.calls[1][2].secure).toBe(false);
    } finally {
      process.env.NODE_ENV = original;
    }
  });

  it('clearAuthCookie borra la cookie con las mismas opciones', () => {
    const res: any = { cookie: vi.fn(), clearCookie: vi.fn() };
    clearAuthCookie(res);
    expect(res.clearCookie).toHaveBeenCalledWith(AUTH_COOKIE, expect.objectContaining({ httpOnly: true, path: '/' }));
  });
});
