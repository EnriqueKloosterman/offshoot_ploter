import { describe, it, expect, vi } from 'vitest';
import { requireUser } from '../src/middleware/requireUser.js';

const mockRes = () => {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

describe('requireUser', () => {
  it('devuelve el usuario sin tocar la respuesta', () => {
    const user = { userId: 'u1', authorId: 'a1', email: 'a@b.com' };
    const res = mockRes();
    expect(requireUser({ user } as any, res)).toBe(user);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('responde 401 y devuelve null si no hay usuario', () => {
    const res = mockRes();
    expect(requireUser({} as any, res)).toBeNull();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'No autenticado' });
  });
});
