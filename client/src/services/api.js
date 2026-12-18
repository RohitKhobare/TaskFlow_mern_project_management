import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function readCookie(name) {
  const prefix = `${name}=`;
  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : null;
}

let csrfPromise = null;

/**
 * The API uses a double-submit CSRF cookie. If the cookie is missing, ask the
 * API to create it once; concurrent requests share the same pending promise.
 */
export async function ensureCsrfToken() {
  const existing = readCookie('taskflow_csrf');
  if (existing) return existing;

  if (!csrfPromise) {
    csrfPromise = api
      .get('/auth/csrf')
      .then((response) => response.data.data.csrfToken)
      .finally(() => {
        csrfPromise = null;
      });
  }

  return csrfPromise;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toUpperCase();
  if (UNSAFE_METHODS.has(method)) {
    const token = await ensureCsrfToken();
    config.headers = config.headers || {};
    config.headers['X-CSRF-Token'] = token;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');
    const isMeCheck = url.includes('/auth/me');

    // A protected request returned 401: the session ended, so tell AuthContext.
    if (status === 401 && !isAuthAttempt && !isMeCheck) {
      window.dispatchEvent(new CustomEvent('taskflow:unauthorized'));
    }

    return Promise.reject(error);
  }
);

/** Turn an Axios error into one readable sentence for the UI. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.code === 'ECONNABORTED') {
    return 'The request took too long. Please check your connection and try again.';
  }

  if (!error?.response) {
    return 'Cannot reach the server. Please check your connection and try again.';
  }

  const data = error.response.data;

  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((item) => item.message).join(' ');
  }

  return data?.message || fallback;
}

export default api;
