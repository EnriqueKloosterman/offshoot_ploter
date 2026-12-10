const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
// Clave del antiguo token en localStorage; la sesión ahora va en una cookie httpOnly.
export const LEGACY_TOKEN_KEY = 'plotweaver_token';

export const apiUrl = (path: string) => `${API_BASE_URL}${path}`;

export interface ApiAdapters {
  fetch: typeof globalThis.fetch;
  redirect: (url: string) => void;
}

const defaultAdapters: ApiAdapters = {
  fetch: globalThis.fetch.bind(globalThis),
  redirect: (url) => { window.location.href = url; },
};

let adapters: ApiAdapters = defaultAdapters;

export const setApiAdapters = (overrides: Partial<ApiAdapters>) => {
  adapters = { ...adapters, ...overrides };
};

export const resetApiAdapters = () => {
  adapters = defaultAdapters;
};

export const apiFetch = (path: string, init?: RequestInit) => {
  const headers: Record<string, string> = {};
  if (init?.headers) {
    if (Array.isArray(init.headers)) {
      for (const [key, value] of init.headers) {
        headers[key] = value;
      }
    } else if (typeof Headers !== 'undefined' && init.headers instanceof Headers) {
      init.headers.forEach((value, key) => { headers[key] = value; });
    } else if (typeof init.headers === 'object') {
      Object.assign(headers, init.headers as Record<string, string>);
    }
  }
  return adapters.fetch(apiUrl(path), { ...init, headers, credentials: 'include' }).then((res) => {
    // Las rutas de auth gestionan su propio 401 (credenciales erróneas, sesión inexistente en /me).
    if (res.status === 401 && !path.startsWith('/api/auth/')) {
      adapters.redirect('/login');
    }
    return res;
  });
};
