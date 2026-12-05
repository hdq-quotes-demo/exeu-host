import { useEffect, useRef, useState } from 'react';
import { api, getSession } from '../lib/api';

interface N { id: number; title: string; body: string; link: string; createdAt: string; isNew: boolean }
/** Floating bell for signed-in buyers and suppliers: shows notifications the admin sent (GET /api/me/notifications). */
export function UserBell({ inline = false, pos }: { inline?: boolean; pos?: { x: number; y: number; s: number } }) {
  const [d, setD] = useState<{ unread: number; items: N[] }>({ unread: 0, items: [] }); const [open, setOpen] = useState(false);
  const s = getSession(); const lang = location.pathname.startsWith('/en') ? 'en' : 'ar'; const en = lang === 'en';
  const show = !!s && s.user.role !== 'Admin' && !/\/(admin-console|sign-in)/.test(location.pathname) && (inline || /\/supplier-dashboard/.test(location.pathname));
  const load = () => { if (getSession()) api<{ unread: number; items: N[] }>('/me/notifications').then(setD).catch(() => undefined); };
  useEffect(() => { if (!show) return; load(); const i = window.setInterval(load, 30000); return () => window.clearInterval(i); }, [show, location.pathname]);
  if (!show) return null;
  const toggle = () => { const o = !open; setOpen(o); if (o && d.unread) api('/me/notifications/read', { method: 'POST' }).then(() => setTimeout(() => setD((x) => ({ ...x, unread: 0 })), 0)).catch(() => undefined); };
  return <div dir={en ? 'ltr' : 'rtl'} style={pos ? { position: 'fixed', left: pos.x, top: pos.y, width: pos.s, height: pos.s, zIndex: 900, display: 'grid', placeItems: 'center', fontFamily: 'Cairo, Inter, sans-serif' } : inline ? { position: 'relative', display: 'inline-flex', fontFamily: 'Cairo, Inter, sans-serif' } : { position: 'fixed', bottom: 70, insetInlineStart: 14, zIndex: 900, fontFamily: 'Cairo, Inter, sans-serif' }}>
    {open && <div data-testid="bell-panel" style={{ position: inline ? 'fixed' : 'absolute', ...(inline ? { top: 76, insetInlineStart: 14 } : { bottom: 54, insetInlineStart: 0 }), zIndex: 950, width: 'min(340px, calc(100vw - 28px))', maxHeight: '60vh', overflowY: 'auto', background: '#fff', border: '1px solid #E6EAF0', borderRadius: 14, boxShadow: '0 10px 30px rgba(10,50,112,.25)' }}>
      <div style={{ padding: '10px 14px', fontWeight: 800, color: '#0B2F62', borderBottom: '1px solid #E6EAF0' }}>{en ? 'Notifications' : 'الإشعارات'}</div>
      {d.items.length === 0 && <div style={{ padding: 18, color: '#6B7A90', textAlign: 'center' }}>{en ? 'No notifications yet.' : 'مفيش إشعارات لسه.'}</div>}
      {d.items.map((n) => { const inner = <><div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{n.isNew && <span style={{ width: 8, height: 8, borderRadius: 9, background: '#C0922B' }} />}<b style={{ fontSize: 14 }}>{n.title}</b></div>{n.body && <div style={{ color: '#475569', fontSize: 13, marginTop: 2 }}>{n.body}</div>}<div style={{ color: '#94A3B8', fontSize: 11.5, marginTop: 3 }}>{new Date(n.createdAt).toLocaleString(en ? 'en-GB' : 'ar-EG')}</div></>;
        const st = { display: 'block', padding: '10px 14px', borderBottom: '1px solid #F1F5F9', color: '#0A2A5E', textDecoration: 'none', background: n.isNew ? '#FDF8EA' : '#fff' } as const;
        return n.link ? <a key={n.id} href={n.link.replace(/^\/(ar|en)\//, `/${lang}/`)} style={st}>{inner}</a> : <div key={n.id} style={st}>{inner}</div>; })}
    </div>}
    <button data-testid="bell" aria-label={en ? 'Notifications' : 'الإشعارات'} onClick={toggle} style={inline ? { width: pos ? pos.s : 40, height: pos ? pos.s : 40, borderRadius: 20, border: 0, background: 'none', cursor: 'pointer', display: 'grid', placeItems: 'center', position: 'relative', padding: 0 } : { width: 46, height: 46, borderRadius: 23, border: 0, background: '#0B2F62', cursor: 'pointer', display: 'grid', placeItems: 'center', boxShadow: '0 4px 14px rgba(0,0,0,.3)', position: 'relative' }}>
      <svg width={inline && pos ? Math.min(24, pos.s - 2) : 24} height={inline && pos ? Math.min(24, pos.s - 2) : 24} viewBox="0 0 24 24" fill="none" stroke={inline ? '#0B2F62' : '#fff'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 17h12l-1.5-2V11a4.5 4.5 0 00-9 0v4zM10 20h4" /></svg>
      {d.unread > 0 && <span style={{ position: 'absolute', top: inline ? 0 : -4, insetInlineEnd: inline ? 0 : -4, minWidth: 19, height: 19, borderRadius: 10, background: '#E5392B', color: '#fff', fontSize: 11, fontWeight: 800, display: 'grid', placeItems: 'center', padding: '0 4px' }}>{d.unread}</span>}
    </button></div>;
}

/** Bell in the scene header row, next to the messages icon (phone, tablet, desktop). Only for signed-in buyer/supplier. */
export function HeaderBell() {
  const [pos, setPos] = useState<{ x: number; y: number; s: number }[]>([]);
  const corr = useRef(0);
  useEffect(() => {
    const upd = () => {
      const s = getSession(); const lang = location.pathname.startsWith('/en') ? 'en' : 'ar'; const W = window.innerWidth; const ar = lang === 'ar';
      if (!s || s.user.role === 'Admin' || /\/(admin-console|sign-in|supplier-dashboard)/.test(location.pathname)) { setPos((o) => (o.length ? [] : o)); return; }
      const out: { x: number; y: number; s: number }[] = [];
      document.querySelectorAll('a[href$="/messenger"]:not([data-site])').forEach((a) => {
        const r = a.getBoundingClientRect();
        if (r.width < 8 || r.width > 90 || r.height > 90 || r.bottom < 0 || r.top > 140 || r.top > window.innerHeight - 80) return;
        if (getComputedStyle(a).visibility === 'hidden') return;
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (top && !a.contains(top) && !(top as HTMLElement).closest('[data-fav-ok]')) return;
        let fixedLayer = false; for (let e: HTMLElement | null = a as HTMLElement; e; e = e.parentElement) { if (getComputedStyle(e).position === 'fixed') { fixedLayer = true; break; } }
        const off = W >= 1100 ? 29 : W >= 600 ? Math.round(W * 0.0196) : 0; const sz = W >= 1100 ? 30 : W >= 600 ? 20 : 32; const cy = r.top + r.height / 2 - off;
        const before = W >= 1100; /* desktop: gap between heart and messages; phone/tablet: beyond messages */
        const tab = W >= 600 && W < 1100; const right = tab ? (ar ? r.right - 2 : r.left - sz + 2) : ar ? (before ? r.left - 4 - sz : r.right + 4) : (before ? r.right + 4 : r.left - 4 - sz);
        out.push({ x: Math.round(right), y: Math.round(cy - sz / 2), s: sz });
      });
      if (W >= 600 && W < 1100) { /* tablet: anchor to the heart icon itself (header row is tight), bell sits in the gap before the search bar */
        out.length = 0;
        document.querySelectorAll('a[href$="/favorites"]').forEach((f) => {
          const r = f.getBoundingClientRect(); if (r.width < 20 || r.width > 50 || r.top < 0 || r.top > 140) return;
          const tx = Math.round(ar ? r.right + 32 : r.left - 32 - 20);
          const bl = document.querySelector('[data-testid=bell]') as HTMLElement | null;
          if (bl) { const err = Math.round(bl.getBoundingClientRect().left - tx); if (err !== 0 && Math.abs(err) < 60) corr.current += err; }
          out.push({ x: tx - corr.current, y: Math.round(r.top + (r.height - 20) / 2), s: 20 });
        });
      }
      const uniq = out.filter((p, i) => !out.slice(0, i).some((q) => Math.abs(q.x - p.x) < 20 && Math.abs(q.y - p.y) < 90));
      setPos((o) => (JSON.stringify(o) === JSON.stringify(uniq) ? o : uniq));
    };
    upd(); const iv = window.setInterval(upd, 400); window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd);
    return () => { window.clearInterval(iv); window.removeEventListener('scroll', upd); window.removeEventListener('resize', upd); };
  }, []);
  return <>{pos.map((p, i) => <UserBell key={i} inline pos={p} />)}</>;
}
