import { describe, it, expect, vi } from 'vitest';
import { csrfOriginCheck } from '../src/middleware/csrf.js';
import { AUTH_COOKIE } from '../src/middleware/auth.js';

const check = csrfOriginCheck(['http://localhost:5173']);
const run = (req: any) => {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  const next = vi.fn();
  check(req, res, next);
  return { res, next };
};
const cookie = `${AUTH_COOKIE}=t`;

describe('csrfOriginCheck', () => {
  it('deja pasar GET con cookie', () => {
    expect(run({ method: 'GET', headers: { cookie } }).next).toHaveBeenCalled();
  });
  it('deja pasar POST sin cookie de sesión (login, register)', () => {
    expect(run({ method: 'POST', headers: {} }).next).toHaveBeenCalled();
  });
  it('acepta POST con cookie y Origin permitido', () => {
    expect(run({ method: 'POST', headers: { cookie, origin: 'http://localhost:5173' } }).next).toHaveBeenCalled();
  });
  it('rechaza PUT con cookie y Origin ajeno', () => {
    const { res, next } = run({ method: 'PUT', headers: { cookie, origin: 'http://evil.example' } });
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });
  it('rechaza DELETE con cookie y sin Origin', () => {
    const { res, next } = run({ method: 'DELETE', headers: { cookie } });
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });
});
