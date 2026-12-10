import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import http from 'node:http';
import type { AddressInfo } from 'node:net';

vi.mock('../src/controllers/authController.js', () => {
  const ok = (_req: any, res: any) => res.status(200).json({ status: 'success' });
  const fail = (_req: any, res: any) => res.status(401).json({ status: 'error' });
  return { register: ok, login: fail, forgotPassword: ok, resetPassword: ok, logout: ok, me: ok };
});

import authRoutes from '../src/routes/authRoutes.js';
import { registerSchema, loginSchema, resetPasswordSchema, resetTokenParamSchema } from '../src/middleware/schemas.js';

async function post(path: string, body: unknown) {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  const server = http.createServer(app).listen(0);
  const { port } = server.address() as AddressInfo;
  const send = async (b: unknown = body) => {
    const r = await fetch(`http://127.0.0.1:${port}/api/auth${path}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b),
    });
    return r.status;
  };
  return { send, close: () => server.close() };
}

describe('esquemas de auth', () => {
  it('register exige contraseña de al menos 6 y email válido', () => {
    expect(registerSchema.safeParse({ email: 'a@b.com', password: '12345', name: 'A' }).success).toBe(false);
    expect(registerSchema.safeParse({ email: 'nope', password: '123456', name: 'A' }).success).toBe(false);
    const ok = registerSchema.safeParse({ email: ' A@B.com ', password: '123456', name: ' A ' });
    expect(ok.success && ok.data.email).toBe('a@b.com');
  });
  it('login rechaza tipos no string (inyección NoSQL)', () => {
    expect(loginSchema.safeParse({ email: { $ne: '' }, password: { $ne: '' } }).success).toBe(false);
  });
  it('reset valida contraseña y formato del token', () => {
    expect(resetPasswordSchema.safeParse({ password: '123' }).success).toBe(false);
    expect(resetTokenParamSchema.safeParse({ token: 'x' }).success).toBe(false);
    expect(resetTokenParamSchema.safeParse({ token: 'a'.repeat(64) }).success).toBe(true);
  });
});

describe('rutas de auth', () => {
  beforeEach(() => vi.clearAllMocks());

  it('devuelve 400 con cuerpo inválido sin llegar al controlador', async () => {
    const { send, close } = await post('/register', {});
    expect(await send()).toBe(400);
    close();
  });

  it('login se bloquea con 429 tras 10 intentos fallidos', async () => {
    const { send, close } = await post('/login', { email: 'a@b.com', password: 'x' });
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push(await send());
    close();
    expect(statuses.slice(0, 10).every((s) => s === 401)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});
