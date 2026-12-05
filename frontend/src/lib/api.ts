export interface SessionUser { id: number; email: string; fullName: string; company: string; country: string; role: 'Buyer' | 'Supplier' | 'Admin' }

const KEY = 'exeu.session';

export function getSession(): { token: string; user: SessionUser } | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; }
}
export function setSession(s: { token: string; user: SessionUser } | null) {
  if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY);
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const session = getSession();
  const res = await fetch(`/api${path}`, {
    method: init.method ?? (init.body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', 'X-Lang': localStorage.getItem('exeu.lang') || 'ar', ...(session ? { Authorization: `Bearer ${session.token}` } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const er = (data as { error?: string }).error ?? res.statusText; const en = (localStorage.getItem('exeu.lang') || 'ar') === 'en'; throw new ApiError(res.status, er === 'pending_approval' ? (en ? 'Your account is waiting for admin approval.' : 'حسابك بانتظار موافقة الإدارة.') : er); }
  return data as T;
}

export const dashboardSlug = (role: SessionUser['role']) =>
  role === 'Admin' ? 'admin-dashboard' : role === 'Supplier' ? 'supplier-dashboard' : 'buyer-dashboard';

/** Guests can shop: create an anonymous buyer session on first cart/checkout use. */
export async function ensureGuest(): Promise<boolean> {
  if (getSession()) return true;
  try {
    const r = await fetch('/api/auth/guest', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    if (!r.ok) return false;
    setSession(await r.json() as { token: string; user: SessionUser });
    return true;
  } catch { return false; }
}
