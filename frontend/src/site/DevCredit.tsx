import { useLocation } from 'react-router-dom';

/** Site-wide author credit under the footer. Hidden inside dashboards and the admin console. */
export function DevCredit() {
  const { pathname } = useLocation();
  const en = pathname.startsWith('/en');
  if (pathname === '/' || /^\/(ar|en)\/welcome/.test(pathname)) return null;
  if (/^\/(ar|en)\/(admin|buyer|supplier|messenger)/.test(pathname)) return null;
  const mobile = typeof window !== 'undefined' && window.innerWidth < 700;
  return (
    <div dir="ltr" style={{ background: '#071C33', position: 'relative', marginTop: mobile ? -66 : 0, padding: `18px 16px ${mobile ? 180 : 20}px`, textAlign: 'center', fontFamily: 'Cairo, Inter, sans-serif' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'linear-gradient(90deg, transparent, #C0922B 30%, #E3BC5B 50%, #C0922B 70%, transparent)' }} />
      <a href="https://wa.me/201009891335" target="_blank" rel="noopener noreferrer" aria-label="Shahy Gamal on WhatsApp" title="WhatsApp" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 10, padding: '8px 22px', borderRadius: 40, border: '1px solid rgba(192,146,43,.55)', background: 'linear-gradient(180deg, rgba(192,146,43,.16), rgba(192,146,43,.05))', boxShadow: '0 0 22px rgba(192,146,43,.18)', cursor: 'pointer' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C0922B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" /></svg>
        <span style={{ color: '#B9C7DA', fontSize: 14, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 600 }}>{en ? 'Developed by' : 'Developed by'}</span>
        <span style={{ fontSize: 18, fontWeight: 900, letterSpacing: .5, background: 'linear-gradient(90deg, #E3BC5B, #C0922B)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Shahy Gamal</span>
      </a>
    </div>
  );
}
