import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiFetch, apiUrl, persistDevToken, LEGACY_TOKEN_KEY, setApiAdapters, resetApiAdapters } from '../src/lib/api';

beforeEach(() => {
  resetApiAdapters();
});

describe('apiUrl', () => {
  it('appends path to base URL', () => {
    const url = apiUrl('/api/test');
    expect(url).toMatch(/http:\/\/localhost:5000\/api\/test$/);
  });
});

describe('apiFetch', () => {
  it('sends GET request with correct URL', async () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response('ok', { status: 200 }));
    setApiAdapters({ fetch: mockFetch });

    await apiFetch('/api/projects');

    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toContain('/api/projects');
    expect(init?.method).toBeUndefined();
  });

  it('envía siempre las cookies (credentials: include) y no añade Authorization', async () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response('ok', { status: 200 }));
    setApiAdapters({ fetch: mockFetch });

    await apiFetch('/api/projects');

    const [, init] = mockFetch.mock.calls[0];
    expect(init?.credentials).toBe('include');
    expect((init?.headers as Record<string, string>)?.Authorization).toBeUndefined();
  });

  it('en desarrollo envía el token guardado en localStorage como Bearer', async () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response('ok', { status: 200 }));
    setApiAdapters({ fetch: mockFetch });
    persistDevToken('abc');
    try {
      await apiFetch('/api/projects');
      const [, init] = mockFetch.mock.calls[0];
      expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer abc');
    } finally {
      persistDevToken(undefined);
    }
    expect(localStorage.getItem(LEGACY_TOKEN_KEY)).toBeNull();
  });

  it('redirige a /login en 401 de una ruta protegida', async () => {
    const redirect = vi.fn();
    const mockFetch = vi.fn().mockResolvedValue(new Response('unauthorized', { status: 401 }));
    setApiAdapters({ fetch: mockFetch, redirect });

    await apiFetch('/api/projects');

    expect(redirect).toHaveBeenCalledWith('/login');
  });

  it('preserves custom headers from init', async () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response('ok', { status: 200 }));
    setApiAdapters({ fetch: mockFetch });

    await apiFetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'val' }),
    });

    const [, init] = mockFetch.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({
      'Content-Type': 'application/json',
    });
    expect(init?.body).toBe(JSON.stringify({ key: 'val' }));
  });

  it('no redirige en 401 de rutas de auth (login con credenciales erróneas, /me sin sesión)', async () => {
    const redirect = vi.fn();
    const mockFetch = vi.fn().mockImplementation(() => Promise.resolve(new Response('unauthorized', { status: 401 })));
    setApiAdapters({ fetch: mockFetch, redirect });

    await apiFetch('/api/auth/login', { method: 'POST' });
    await apiFetch('/api/auth/me');

    expect(redirect).not.toHaveBeenCalled();
  });
});
