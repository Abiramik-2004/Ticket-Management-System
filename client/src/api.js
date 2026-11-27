const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const KEY = 'helpdesk_token';

export const session = {
  get: () => localStorage.getItem(KEY),
  set: (t) => localStorage.setItem(KEY, t),
  clear: () => localStorage.removeItem(KEY),
};

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(session.get() ? { Authorization: `Bearer ${session.get()}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fields = data.error?.details?.map((d) => `${d.field}: ${d.message}`).join(' · ');
    throw new Error(fields || data.error?.message || 'Request failed');
  }
  return data;
}

export const qs = (obj) => {
  const p = new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== '' && v != null));
  return p.toString() ? `?${p}` : '';
};
