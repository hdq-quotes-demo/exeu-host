import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { BannerT } from './siteContent';

/** Rotating banner block shown on the home page under the category strip. Content comes from the admin dashboard. */
const rgba = (hex: string | undefined, a: number) => { const m = /^#([0-9a-f]{6})$/i.exec(hex ?? ''); if (!m) return `rgba(10,50,112,${a})`; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
export function HomeBanners({ banners, lang, height }: { banners: BannerT[]; lang: 'ar' | 'en'; height: number }) {
  const [i, setI] = useState(0); const [hold, setHold] = useState(false); const en = lang === 'en';
  useEffect(() => { if (banners.length < 2 || hold) return; const id = window.setInterval(() => setI((v) => (v + 1) % banners.length), 5500); return () => window.clearInterval(id); }, [banners.length, hold]);
  const b = banners[i % banners.length]; if (!b) return null;
  const title = en ? b.titleEn || b.titleAr : b.titleAr || b.titleEn; const sub = en ? b.subEn || b.subAr : b.subAr || b.subEn; const cta = en ? b.buttonEn || b.buttonAr : b.buttonAr || b.buttonEn;
  const small = height < 200; const link = b.link ? (/^https?:/.test(b.link) ? b.link : b.link.replace(/^\/(ar|en)\//, `/${lang}/`)) : '';
  return <section aria-label={en ? 'Banners' : 'البانرات'} data-testid="home-banner" dir={en ? 'ltr' : 'rtl'} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}
    style={{ position: 'relative', height, overflow: 'hidden', background: b.bgColor || '#0B2F62', color: b.textColor || '#fff', width: '100%' }}>
    <img src={b.imageUrl} alt={title} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
    <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 20, background: 'url(/img/frieze.svg) repeat-x', backgroundSize: 'auto 20px', pointerEvents: 'none' }} />
    {(title || sub || cta) && <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${rgba(b.bgColor, b.overlay ?? .78)}, ${rgba(b.bgColor, .15)} 70%)`, transform: en ? 'none' : 'scaleX(-1)' }} />}
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', padding: small ? '0 18px' : '0 6%', color: b.textColor || '#fff', gap: small ? 4 : 10, fontFamily: 'Cairo, Inter, sans-serif' }}>
      {title && <div style={{ fontSize: small ? 18 : 'clamp(22px,2.6vw,38px)', fontWeight: 800, lineHeight: 1.3, maxWidth: '70%' }}>{title}</div>}
      {sub && <div style={{ fontSize: small ? 12.5 : 'clamp(14px,1.3vw,19px)', maxWidth: '70%', opacity: 0.95 }}>{sub}</div>}
      {cta && link && (/^https?:/.test(link) ? <a href={link} style={cs(small)}>{cta}</a> : <Link to={link} style={cs(small)}>{cta}</Link>)}
    </div>
    {banners.length > 1 && <div style={{ position: 'absolute', bottom: 8, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 7 }}>{banners.map((_, k) => <button key={k} aria-label={`${k + 1}`} onClick={() => setI(k)} style={{ width: k === i ? 22 : 9, height: 9, borderRadius: 9, border: 0, padding: 0, background: k === i ? '#C0922B' : 'rgba(255,255,255,.7)', cursor: 'pointer' }} />)}</div>}
  </section>;
}
const cs = (small: boolean): React.CSSProperties => ({ background: '#C0922B', color: '#fff', borderRadius: 10, padding: small ? '5px 14px' : '10px 24px', fontWeight: 800, fontSize: small ? 12.5 : 15, textDecoration: 'none' });
