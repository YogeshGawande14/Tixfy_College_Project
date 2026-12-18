const API_HOST = window.location.hostname || 'localhost';
const rawEnvApiBase = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, '')
  : '';
const ENV_API_BASE = rawEnvApiBase
  ? rawEnvApiBase.endsWith('/api')
    ? rawEnvApiBase
    : `${rawEnvApiBase}/api`
  : '';

export const API_BASE =
  window.TIXIFY_API_BASE ||
  ENV_API_BASE ||
  (window.location.port === '8081'
    ? `${window.location.origin}/api`
    : `${window.location.protocol === 'https:' ? 'https:' : 'http:'}//${API_HOST}:8081/api`);

async function apiFetch(url, options = {}) {
  try {
    const headers = new Headers(options.headers || {});
    const token =
      sessionStorage.getItem('tixify_portal_token') ||
      sessionStorage.getItem('tixify_customer_token');
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return await fetch(url, { ...options, headers });
  } catch {
    throw new Error('Tixify is temporarily unavailable. Please try again shortly.');
  }
}

async function parseError(res) {
  const err = await res.json().catch(() => ({ message: res.statusText }));
  throw new Error(err.message || err.detail || err.title || 'Request failed');
}

export async function apiGet(endpoint) {
  const res = await apiFetch(`${API_BASE}${endpoint}`);
  if (!res.ok) await parseError(res);
  return res.json();
}

export async function apiPost(endpoint, data) {
  const res = await apiFetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) await parseError(res);
  if (res.status === 204) return null;
  return res.json();
}

export async function apiPut(endpoint, data) {
  const res = await apiFetch(`${API_BASE}${endpoint}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  });
  if (!res.ok) await parseError(res);
  return res.json();
}

export async function apiDelete(endpoint) {
  const res = await apiFetch(`${API_BASE}${endpoint}`, { method: 'DELETE' });
  if (!res.ok) await parseError(res);
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
