import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CamPill } from './CamSheet';
import { useFavs } from './favs';

type Lang = 'ar' | 'en';
const NAVY = '#0B2F62', ORANGE = '#C0922B';
const ico = (d: string, s = 22) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={NAVY} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

/** Phone header: full logo (with tagline), icons, and a prominent search pill with voice and camera. Fits 112px. */
export function MobileHeader({ lang, onMenu }: { lang: Lang; onMenu: () => void }) {
  const en = lang === 'en'; const nav = useNavigate(); const [q, setQ] = useState(''); const favs = useFavs();
  const go = (e: React.FormEvent) => { e.preventDefault(); nav(`/${lang}/products${q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''}`); };
  const voice = () => { const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition; if (!SR) return; const r = new SR(); r.lang = en ? 'en-US' : 'ar-EG'; r.onresult = (ev: any) => setQ(ev.results[0][0].transcript); try { r.start(); } catch { /* already listening */ } };
  const round = (bg: string, bd: string): React.CSSProperties => ({ border: bd, background: bg, width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto', padding: 0 });
  return (
    <div dir={en ? 'ltr' : 'rtl'} style={{ background: '#fff', height: '100%', width: '100%', overflow: 'hidden', boxSizing: 'border-box', fontFamily: 'Cairo, Inter, sans-serif' }}>
      <div style={{ height: 66, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px' }}>
        <button aria-label="menu" onClick={onMenu} style={{ border: 0, background: 'none', padding: 4 }}>{ico('M3 6h18M3 12h18M3 18h18')}</button>
        <Link to={`/${lang}/home`}><img alt="EeEu" src="/img/footer-logo-5.png" style={{ height: 62, display: 'block' }} /></Link>
        <div dir="ltr" style={{ display: 'flex', gap: 4 }}>
          <Link to={`/${lang}/shopping-cart`} data-site="1" aria-label="cart" style={{ padding: 5, display: 'flex' }}>{ico('M3 4h2l2.4 11h10.2L20 7H6.2M9 20a1 1 0 1 0 0-.01M17 20a1 1 0 1 0 0-.01')}</Link>
          <Link to={`/${lang}/favorites`} aria-label="favorites" style={{ padding: 5, display: 'flex', position: 'relative' }}>{ico('M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z')}{favs.length > 0 && <span style={{ position: 'absolute', top: -2, insetInlineEnd: -4, minWidth: 16, height: 16, padding: '0 4px', boxSizing: 'border-box', borderRadius: 8, background: '#E5392B', color: '#fff', fontSize: 10.5, fontWeight: 800, lineHeight: '16px', textAlign: 'center' }}>{favs.length}</span>}</Link>
          <Link to={`/${lang}/messenger`} aria-label="messages" style={{ padding: 5, display: 'flex' }}>{ico('M4 5h16v11H9l-5 4z')}</Link>
        </div>
      </div>
      <form onSubmit={go} style={{ padding: '3px 10px 7px', height: 56, boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#fff', border: `2.5px solid ${ORANGE}`, borderRadius: 999, height: 46, padding: '0 5px', boxShadow: '0 4px 14px rgba(192,146,43,.28)' }}>
          <CamPill lang={lang} height={34} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={en ? 'Search products or suppliers' : 'ابحث عن منتج أو مورد'} style={{ flex: 1, border: 0, background: 'none', outline: 'none', fontFamily: 'inherit', fontSize: 15, fontWeight: 600, color: '#0A2A5E', minWidth: 0, padding: '0 4px' }} />
          <button type="button" onClick={voice} aria-label={en ? 'Voice search' : 'بحث صوتي'} style={round('#FFF3E8', `1.5px solid ${ORANGE}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg></button>
          <button type="submit" aria-label={en ? 'Search' : 'بحث'} style={round(ORANGE, '0')}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg></button>
        </div>
      </form>
    </div>
  );
}
