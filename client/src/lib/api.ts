const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
// Clave del token en localStorage. En producción la sesión va solo en la cookie httpOnly;
// en desarrollo (import.meta.env.DEV) se guarda además aquí para sobrevivir a reinicios.
export const LEGACY_TOKEN_KEY = 'plotweaver_token';
const DEV_PERSIST = import.meta.env.DEV;

export const persistDevToken = (token: string | undefined) => {
  if (!DEV_PERSIST) return;
  if (token) localStorage.setItem(LEGACY_TOKEN_KEY, token);
  else localStorage.removeItem(LEGACY_TOKEN_KEY);
};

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
  const devToken = DEV_PERSIST ? localStorage.getItem(LEGACY_TOKEN_KEY) : null;
  if (devToken && !headers.Authorization) headers.Authorization = `Bearer ${devToken}`;
  return adapters.fetch(apiUrl(path), { ...init, headers, credentials: 'include' }).then((res) => {
    // Las rutas de auth gestionan su propio 401 (credenciales erróneas, sesión inexistente en /me).
    if (res.status === 401 && !path.startsWith('/api/auth/')) {
      adapters.redirect('/login');
    }
    return res;
  });
};
