import { useEffect, useState } from 'react';
import { api, getSession } from '../lib/api';
import { nodesOf } from '../design/anchors';
import type { Scene, TextNode } from '../design/types';

/** Red count on the Messages tab: conversations waiting for this user's reply. */
export function TabBadge({ scene }: { scene: Scene }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!getSession()) return;
    const load = () => api<{ count: number }>('/me/unread').then((r) => setN(r.count)).catch(() => undefined);
    load(); const t = window.setInterval(load, 30000); return () => window.clearInterval(t);
  }, []);
  const t = nodesOf(scene).find((x): x is TextNode => x.k === 't' && /^(الرسائل|Messages)$/.test(x.c.replace(/[\u200f]/g, '')));
  if (!t || n < 1) return null;
  return <div aria-label={`${n} unread`} style={{ position: 'absolute', left: t.m[4] + t.w / 2 + 6, top: t.m[5] - 30, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8, background: '#E5484D', color: '#fff', fontSize: 10, fontWeight: 800, display: 'grid', placeItems: 'center', zIndex: 5, pointerEvents: 'none' }}>{n > 9 ? '9+' : n}</div>;
}

/** Admin: always-visible Messages shortcut (all buyer/supplier conversations + contact messages) with the unread count. */
export function AdminMsgPill({ lang, bottom }: { lang: 'ar' | 'en'; bottom: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const load = () => api<{ count: number }>('/me/unread').then((r) => setN(r.count)).catch(() => undefined);
    load(); const t = window.setInterval(load, 20000); window.addEventListener('exeu-unread', load);
    return () => { window.clearInterval(t); window.removeEventListener('exeu-unread', load); };
  }, []);
  return (
    <a href={`/${lang}/admin-messages`} style={{ position: 'fixed', insetInlineEnd: 14, bottom, zIndex: 950, background: '#C0922B', color: '#fff', borderRadius: 24, padding: '9px 16px', fontSize: 13.5, fontWeight: 800, textDecoration: 'none', fontFamily: 'Cairo, Inter, sans-serif', boxShadow: '0 4px 14px rgba(0,0,0,.25)', display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /></svg>
      {lang === 'en' ? 'Messages' : 'الرسائل'}
      {n > 0 && <span style={{ background: '#E5484D', borderRadius: 99, minWidth: 20, height: 20, padding: '0 5px', display: 'grid', placeItems: 'center', fontSize: 11.5 }}>{n > 9 ? '9+' : n}</span>}
    </a>
  );
}
