import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

type Lang = 'ar' | 'en';
const NAVY = '#0B2F62', ORANGE = '#C0922B';

/** Entry page: logo + importer / buyer / visitor choice. Importers and buyers register first; visitors go straight in. */
export default function Gateway({ onDone }: { force?: boolean; onDone?: () => void }) {
  const navigate = useNavigate();
  const saved = (localStorage.getItem('exeu.lang') as Lang) || 'ar';
  const [lang, setLang] = useState<Lang>(saved === 'en' ? 'en' : 'ar');
  const en = lang === 'en';
  const pick = (l: Lang) => { setLang(l); localStorage.setItem('exeu.lang', l); };
  const cards = [
    { k: 'importer', href: `/${lang}/sign-in?signup=importer`, icon: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 0c2.5 2.4 3.8 5.4 3.8 9s-1.3 6.6-3.8 9m0-18C9.5 5.4 8.2 8.4 8.2 12s1.3 6.6 3.8 9M3.5 9h17M3.5 15h17', t: en ? 'Importer' : 'مستورد', s: en ? 'Register first' : 'سجّل حسابك أولاً' },
    { k: 'buyer', href: `/${lang}/sign-in?signup=buyer`, icon: 'M3 4h2l2.5 11h10L20 7H6.5M9 19.5a1.2 1.2 0 100 .01M17 19.5a1.2 1.2 0 100 .01', t: en ? 'Buyer' : 'مشتري', s: en ? 'Register first' : 'سجّل حسابك أولاً' },
    { k: 'visitor', href: `/${lang}/home`, icon: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-8 9c0-4.4 3.6-8 8-8s8 3.6 8 8', t: en ? 'Visitor' : 'زائر', s: en ? 'Browse and buy right away' : 'ادخل وتصفح واشترِ مباشرة' },
  ];
  const sw = (l: Lang, label: string) => (
    <button onClick={() => pick(l)} style={{ border: 0, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 800, fontSize: 14, padding: '6px 18px', borderRadius: 18, background: lang === l ? `linear-gradient(135deg,${NAVY},#1C5BB5)` : 'transparent', color: lang === l ? '#fff' : NAVY, boxShadow: lang === l ? '0 3px 8px rgba(10,50,112,.3)' : 'none' }}>{label}</button>
  );
  return (
    <div dir={en ? 'ltr' : 'rtl'} style={{ minHeight: '100vh', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 16px 40px', fontFamily: 'Cairo, Inter, sans-serif', position: 'relative', overflow: 'hidden', background: 'linear-gradient(#FFF8EA,#F1DFB8)' }}>
      <img src="/img/col.svg" alt="" style={{ position: 'absolute', left: 0, top: 0, width: 40, height: '100%', opacity: .75, pointerEvents: 'none' }} /><img src="/img/col.svg" alt="" style={{ position: 'absolute', right: 0, top: 0, width: 40, height: '100%', opacity: .75, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 28, background: 'url(/img/frieze.svg) repeat-x', backgroundSize: 'auto 28px', pointerEvents: 'none' }} />
      <img src="/img/nef.webp" alt="" style={{ position: 'absolute', left: '50%', bottom: 24, transform: 'translateX(-50%)', width: 'min(340px,80vw)', opacity: .32, pointerEvents: 'none' }} />
      <div dir="ltr" style={{ display: 'inline-flex', gap: 2, background: '#eef3fb', border: '1.5px solid #d5e0f3', borderRadius: 22, padding: 3, marginBottom: 12 }}>{sw('en', 'EN')}{sw('ar', 'عربي')}</div>
      <img src="/img/footer-logo-5.png" alt="Exeu" style={{ width: 'min(230px,40vw)', height: 'auto', position: 'relative' }} />
      <h1 style={{ color: NAVY, fontSize: 21, margin: '10px 0 16px', textAlign: 'center' }}>{en ? 'Choose how to enter' : 'اختر نوع دخولك'}</h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 440 }}>
        {cards.map((c) => (
          <a key={c.k} href={c.href} onClick={(e) => { e.preventDefault(); sessionStorage.setItem('exeu.entry', '1'); if (c.k === 'visitor') sessionStorage.setItem('exeu.visitor', '1'); onDone?.(); navigate(c.href); }} style={{ display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(255,255,255,.97)', border: '2px solid #D9B65A', borderRadius: 14, padding: '10px 16px', textDecoration: 'none', boxShadow: '0 6px 20px rgba(10,50,112,.08)' }}>
            <span style={{ width: 46, height: 46, borderRadius: 13, background: c.k === 'visitor' ? '#FFF1E4' : '#E7EFFB', display: 'grid', placeItems: 'center', flex: 'none' }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={c.k === 'visitor' ? ORANGE : NAVY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={c.icon} /></svg>
            </span>
            <span style={{ display: 'flex', flexDirection: 'column' }}><b style={{ color: NAVY, fontSize: 18 }}>{c.t}</b><small style={{ color: '#667085', fontSize: 13 }}>{c.s}</small></span>
          </a>
        ))}
      </div>
    </div>
  );
}
