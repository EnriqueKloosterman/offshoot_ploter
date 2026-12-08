import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../src/models/User.js', () => ({
  default: { findOne: vi.fn(), create: vi.fn() },
}));

vi.mock('bcryptjs', () => ({
  default: { hash: vi.fn().mockResolvedValue('hashed') },
}));

import User from '../src/models/User.js';
import bcrypt from 'bcryptjs';
import { seedDefaultUser } from '../src/config/seed.js';

const KEYS = ['NODE_ENV', 'SEED_EMAIL', 'SEED_PASSWORD'] as const;

describe('seedDefaultUser', () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    vi.clearAllMocks();
    for (const k of KEYS) { saved[k] = process.env[k]; delete process.env[k]; }
    vi.mocked(User.findOne).mockResolvedValue(null);
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    for (const k of KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
    vi.restoreAllMocks();
  });

  it('crea el usuario por defecto en desarrollo', async () => {
    process.env.NODE_ENV = 'development';
    await seedDefaultUser();
    expect(bcrypt.hash).toHaveBeenCalledWith('admin123', 10);
    expect(User.create).toHaveBeenCalledWith(expect.objectContaining({ email: 'admin@plotweaver.com' }));
  });

  it('no siembra nada en producción sin SEED_PASSWORD', async () => {
    process.env.NODE_ENV = 'production';
    await seedDefaultUser();
    expect(User.findOne).not.toHaveBeenCalled();
    expect(User.create).not.toHaveBeenCalled();
  });

  it('en producción siembra con SEED_EMAIL/SEED_PASSWORD definidos al ejecutar (no al importar)', async () => {
    process.env.NODE_ENV = 'production';
    process.env.SEED_EMAIL = 'owner@example.com';
    process.env.SEED_PASSWORD = 'una-clave-larga-y-segura';
    await seedDefaultUser();
    expect(bcrypt.hash).toHaveBeenCalledWith('una-clave-larga-y-segura', 10);
    expect(User.create).toHaveBeenCalledWith(expect.objectContaining({ email: 'owner@example.com' }));
  });

  it('nunca imprime la contraseña en el log', async () => {
    process.env.SEED_PASSWORD = 'secreto-super-privado';
    await seedDefaultUser();
    const logged = vi.mocked(console.log).mock.calls.flat().join(' ');
    expect(logged).not.toContain('secreto-super-privado');
    expect(logged).not.toContain('admin123');
  });
});
