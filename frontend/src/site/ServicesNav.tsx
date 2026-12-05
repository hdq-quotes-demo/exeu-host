import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { CATEGORIES, catUrl } from './data';

/** "Services" top-menu item: links to the services page and opens a dropdown of the service sub-categories on hover or focus. */
export function ServicesNavItem({ lang, label, style, ghost, chip, icon }: { lang: 'ar' | 'en'; label: string; style?: CSSProperties; ghost?: boolean; chip?: boolean; icon?: ReactNode }) {
  const en = lang === 'en';
  const cat = CATEGORIES.find((c) => c.slug === 'services')!;
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ top: number; x: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const open = () => { clearTimeout(timer.current); const r = ref.current?.getBoundingClientRect(); if (r) setPos({ top: r.bottom, x: en ? r.left : r.right }); };
  const close = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setPos(null), 160); };
  return (
    <span ref={ref} onMouseEnter={open} onMouseLeave={close} onFocus={open} onBlur={close} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, position: 'relative', ...style }}>
      {chip ? <Link to={`/${lang}/category/services`} className="sb-chip">{icon}{label}<span aria-hidden style={{ fontSize: 10, opacity: 0.8 }}>▾</span></Link> : <Link to={`/${lang}/category/services`} style={{ color: ghost ? 'transparent' : 'inherit', textDecoration: 'none', fontWeight: 'inherit', ...(ghost ? { flex: 1, height: '100%' } : {}) }}>{label}</Link>}
      {!ghost && !chip && <span aria-hidden style={{ fontSize: 10 }}>▾</span>}
      {pos && createPortal(
        <div onMouseEnter={open} onMouseLeave={close} style={{ position: 'fixed', top: pos.top, [en ? 'left' : 'right']: en ? pos.x : window.innerWidth - pos.x, zIndex: 2500, minWidth: 290, background: '#fff', border: '1px solid #E6EAF0', borderRadius: 12, boxShadow: '0 12px 32px rgba(15,42,71,.18)', padding: '8px 0', direction: en ? 'ltr' : 'rtl', fontFamily: 'Cairo, Inter, sans-serif' }}>
          <Link to={`/${lang}/category/services`} onClick={() => setPos(null)} style={{ display: 'block', padding: '10px 18px', color: '#C0922B', fontWeight: 800, fontSize: 14, textDecoration: 'none' }}>{en ? 'All services' : 'كل الخدمات'}</Link>
          {cat.subs.map((x) => <Link key={x.ar} to={catUrl(lang, 'services', en ? x.qEn : x.qAr)} onClick={() => setPos(null)} className="sv-row" style={{ display: 'block', padding: '9px 18px', color: '#0A2A5E', fontWeight: 600, fontSize: 13.5, textDecoration: 'none' }}>{en ? x.en : x.ar}</Link>)}
          <style>{'.sv-row:hover{background:#F3F5F9}'}</style>
        </div>, document.body)}
    </span>
  );
}
