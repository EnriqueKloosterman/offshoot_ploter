import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockUser = {
  _id: 'user-id-123',
  authorId: 'auth_1234',
  name: 'Test User',
  email: 'test@test.com',
  password: '$2y$10$hashed',
  globalSettings: { theme: 'dark', canvasGrid: true },
  authorLibrary: { globalTags: [], globalCharacters: [] },
};

vi.mock('../src/models/User.js', () => ({
  default: { findOne: vi.fn(), create: vi.fn(), findById: vi.fn(), updateOne: vi.fn() },
}));

vi.mock('bcryptjs', () => ({
  default: { hash: vi.fn(), compare: vi.fn() },
}));

const { mockGenerateToken, mockSetAuthCookie, mockClearAuthCookie } = vi.hoisted(() => ({
  mockGenerateToken: vi.fn().mockReturnValue('jwt-token'),
  mockSetAuthCookie: vi.fn(),
  mockClearAuthCookie: vi.fn(),
}));
vi.mock('../src/middleware/auth.js', () => ({
  generateToken: mockGenerateToken,
  setAuthCookie: mockSetAuthCookie,
  clearAuthCookie: mockClearAuthCookie,
}));

import User from '../src/models/User.js';
import bcrypt from 'bcryptjs';
import { createHash } from 'crypto';
import { register, login, forgotPassword, resetPassword, logout, me } from '../src/controllers/authController.js';

function mockReq(overrides: Record<string, unknown> = {}) {
  return { body: {}, user: { userId: 'user-id-123', authorId: 'auth_1234', email: 'test@test.com' }, ...overrides } as any;
}
function mockRes() {
  const r: any = {};
  r.status = vi.fn().mockReturnValue(r);
  r.json = vi.fn().mockReturnValue(r);
  return r;
}

describe('register', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('creates user, returns 201 and sets the session cookie', async () => {
    vi.mocked(User.findOne).mockResolvedValue(null);
    vi.mocked(bcrypt.hash).mockResolvedValue('$2y$10$hashed' as never);
    vi.mocked(User.create).mockResolvedValue(mockUser as any);

    const req = mockReq({ body: { email: 'test@test.com', password: 'pass123', name: 'Test' } });
    const res = mockRes();
    await register(req, res);

    expect(User.create).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
    expect(mockSetAuthCookie).toHaveBeenCalledWith(res, 'jwt-token');
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      status: 'success',
      data: expect.not.objectContaining({ token: expect.anything() }),
    }));
  });

  it('returns 400 when fields missing', async () => {
    const req = mockReq({ body: {} });
    const res = mockRes();
    await register(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('returns 409 when email already exists', async () => {
    vi.mocked(User.findOne).mockResolvedValue(mockUser as any);
    const req = mockReq({ body: { email: 'test@test.com', password: 'pass123', name: 'T' } });
    const res = mockRes();
    await register(req, res);
    expect(res.status).toHaveBeenCalledWith(409);
  });

  it('returns 500 on error', async () => {
    vi.mocked(User.findOne).mockRejectedValue(new Error('db'));
    const req = mockReq({ body: { email: 'test@test.com', password: 'pass123', name: 'T' } });
    const res = mockRes();
    await register(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('login', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('pone la cookie de sesión y no devuelve el token en el cuerpo', async () => {
    vi.mocked(User.findOne).mockResolvedValue(mockUser as any);
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);

    const req = mockReq({ body: { email: 'test@test.com', password: 'pass123' } });
    const res = mockRes();
    await login(req, res);

    expect(mockSetAuthCookie).toHaveBeenCalledWith(res, 'jwt-token');
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      status: 'success',
      data: expect.not.objectContaining({ token: expect.anything() }),
    }));
  });

  it('returns 400 when email or password missing', async () => {
    const req = mockReq({ body: {} });
    const res = mockRes();
    await login(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('returns 401 when user not found', async () => {
    vi.mocked(User.findOne).mockResolvedValue(null);
    const req = mockReq({ body: { email: 'x@y.com', password: 'pass' } });
    const res = mockRes();
    await login(req, res);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 401 when password is wrong', async () => {
    vi.mocked(User.findOne).mockResolvedValue(mockUser as any);
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never);
    const req = mockReq({ body: { email: 'test@test.com', password: 'wrong' } });
    const res = mockRes();
    await login(req, res);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 500 on error', async () => {
    vi.mocked(User.findOne).mockRejectedValue(new Error('db'));
    const req = mockReq({ body: { email: 'test@test.com', password: 'pass' } });
    const res = mockRes();
    await login(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('register - contraseña corta', () => {
  it('returns 400 when password < 6 chars', async () => {
    const res = mockRes();
    await register(mockReq({ body: { email: 'a@b.com', password: '12345', name: 'A' } }), res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(User.create).not.toHaveBeenCalled();
  });
});

describe('forgotPassword', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('returns success and saves token when user exists', async () => {
    const saveMock = vi.fn().mockResolvedValue(undefined);
    vi.mocked(User.findOne).mockResolvedValue({ ...mockUser, save: saveMock } as any);

    const req = mockReq({ body: { email: 'test@test.com' } });
    const res = mockRes();
    await forgotPassword(req, res);

    expect(saveMock).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      status: 'success',
      message: expect.any(String),
      resetLink: expect.stringContaining('/reset-password/'),
    }));
  });

  it('guarda solo el hash SHA-256 del token, no el token en claro', async () => {
    const user: any = { ...mockUser, save: vi.fn().mockResolvedValue(undefined) };
    vi.mocked(User.findOne).mockResolvedValue(user);

    const res = mockRes();
    await forgotPassword(mockReq({ body: { email: 'test@test.com' } }), res);

    const raw = res.json.mock.calls[0][0].resetLink.split('/reset-password/')[1] as string;
    expect(raw).toMatch(/^[a-f0-9]{64}$/);
    expect(user.resetPasswordToken).not.toBe(raw);
    expect(user.resetPasswordToken).toBe(createHash('sha256').update(raw).digest('hex'));
  });

  it('no expone resetLink en producción', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const saveMock = vi.fn().mockResolvedValue(undefined);
      vi.mocked(User.findOne).mockResolvedValue({ ...mockUser, save: saveMock } as any);
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      const req = mockReq({ body: { email: 'test@test.com' } });
      const res = mockRes();
      await forgotPassword(req, res);

      expect(saveMock).toHaveBeenCalled();
      const payload = res.json.mock.calls[0][0];
      expect(payload.status).toBe('success');
      expect(payload).not.toHaveProperty('resetLink');
      expect(JSON.stringify(payload)).not.toContain('/reset-password/');
      expect(logSpy).not.toHaveBeenCalled();
      logSpy.mockRestore();
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it('returns 400 when email missing', async () => {
    const req = mockReq({ body: {} });
    const res = mockRes();
    await forgotPassword(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('does not reveal if email does not exist', async () => {
    vi.mocked(User.findOne).mockResolvedValue(null);
    const req = mockReq({ body: { email: 'nonexistent@test.com' } });
    const res = mockRes();
    await forgotPassword(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      status: 'success',
      message: expect.any(String),
    }));
    expect(res.status).not.toHaveBeenCalledWith(404);
  });

  it('returns 500 on error', async () => {
    vi.mocked(User.findOne).mockRejectedValue(new Error('db'));
    const req = mockReq({ body: { email: 'test@test.com' } });
    const res = mockRes();
    await forgotPassword(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('resetPassword', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('updates password with valid token', async () => {
    const saveMock = vi.fn().mockResolvedValue(undefined);
    vi.mocked(User.findOne).mockResolvedValue({ ...mockUser, save: saveMock } as any);
    vi.mocked(bcrypt.hash).mockResolvedValue('$2y$10$newhashed' as never);

    const req = mockReq({ params: { token: 'valid-token' }, body: { password: 'newpass123' } });
    const res = mockRes();
    await resetPassword(req, res);

    expect(bcrypt.hash).toHaveBeenCalledWith('newpass123', 10);
    expect(saveMock).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      status: 'success',
      message: 'Contrasena actualizada correctamente',
    }));
  });

  it('busca al usuario por el hash del token recibido', async () => {
    vi.mocked(User.findOne).mockResolvedValue({ ...mockUser, save: vi.fn() } as any);
    await resetPassword(mockReq({ params: { token: 'abc' }, body: { password: 'newpass123' } }), mockRes());
    expect(User.findOne).toHaveBeenCalledWith(expect.objectContaining({
      resetPasswordToken: createHash('sha256').update('abc').digest('hex'),
    }));
  });

  it('returns 400 when password too short', async () => {
    const req = mockReq({ params: { token: 'token' }, body: { password: '12345' } });
    const res = mockRes();
    await resetPassword(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('returns 400 when token invalid or expired', async () => {
    vi.mocked(User.findOne).mockResolvedValue(null);
    const req = mockReq({ params: { token: 'bad-token' }, body: { password: 'newpass123' } });
    const res = mockRes();
    await resetPassword(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('returns 500 on error', async () => {
    vi.mocked(User.findOne).mockRejectedValue(new Error('db'));
    const req = mockReq({ params: { token: 'token' }, body: { password: 'newpass123' } });
    const res = mockRes();
    await resetPassword(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('me', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('returns user data', async () => {
    vi.mocked(User.findById).mockResolvedValue(mockUser as any);
    const req = mockReq();
    const res = mockRes();
    await me(req, res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      status: 'success',
      data: expect.objectContaining({ email: 'test@test.com' }),
    }));
  });

  it('returns 401 when not authenticated', async () => {
    const req = mockReq({ user: undefined });
    const res = mockRes();
    await me(req, res);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 404 when user not found', async () => {
    vi.mocked(User.findById).mockResolvedValue(null);
    const req = mockReq();
    const res = mockRes();
    await me(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('returns 500 on error', async () => {
    vi.mocked(User.findById).mockRejectedValue(new Error('db'));
    const req = mockReq();
    const res = mockRes();
    await me(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('logout', () => {
  it('borra la cookie de sesión', () => {
    const res = mockRes();
    logout(mockReq(), res);
    expect(mockClearAuthCookie).toHaveBeenCalledWith(res);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success' }));
  });
});
