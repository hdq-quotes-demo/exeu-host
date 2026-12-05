import { useEffect, useState } from 'react';

/**
 * Adds a show/hide eye button inside every password field on the site (sign-in card, sign-up, change password,
 * admin user forms). Works on any <input type="password"> by overlaying a button, so Figma-generated fields are covered too.
 */
interface Eye { el: HTMLInputElement; x: number; y: number; h: number; shown: boolean }
export function PasswordEyes() {
  const [eyes, setEyes] = useState<Eye[]>([]);
  useEffect(() => {
    const upd = () => {
      const out: Eye[] = [];
      document.querySelectorAll<HTMLInputElement>('input[data-eye="1"], input[type="password"]').forEach((el) => {
        const r = el.getBoundingClientRect(); if (r.width < 90 || r.height < 18 || r.bottom < 0 || r.top > window.innerHeight) return;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return;
        el.setAttribute('data-eye', '1'); if (el.style.paddingInlineEnd !== '40px') el.style.paddingInlineEnd = '40px';
        const rtl = cs.direction === 'rtl';
        out.push({ el, x: Math.round(rtl ? r.left + 6 : r.right - 36), y: Math.round(r.top + (r.height - 30) / 2), h: 30, shown: el.type === 'text' });
      });
      setEyes((o) => (o.length === out.length && o.every((e, i) => e.el === out[i].el && e.x === out[i].x && e.y === out[i].y && e.shown === out[i].shown) ? o : out));
    };
    upd(); const iv = window.setInterval(upd, 350); window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd);
    return () => { window.clearInterval(iv); window.removeEventListener('scroll', upd); window.removeEventListener('resize', upd); };
  }, []);
  const en = location.pathname.startsWith('/en');
  return <>{eyes.map((e, i) => <button key={i} type="button" data-testid="pw-eye" aria-label={e.shown ? (en ? 'Hide password' : 'إخفاء كلمة المرور') : (en ? 'Show password' : 'إظهار كلمة المرور')} title={e.shown ? (en ? 'Hide password' : 'إخفاء') : (en ? 'Show password' : 'إظهار')}
    onMouseDown={(ev) => ev.preventDefault()} onClick={() => { e.el.type = e.el.type === 'password' ? 'text' : 'password'; setEyes((o) => o.map((q) => (q.el === e.el ? { ...q, shown: e.el.type === 'text' } : q))); }}
    style={{ position: 'fixed', left: e.x, top: e.y, width: 30, height: e.h, zIndex: 2000, border: 0, background: 'transparent', cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 0 }}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" /><circle cx="12" cy="12" r="3" />{e.shown && <path d="M3 3l18 18" stroke="#E5392B" />}</svg></button>)}</>;
}
