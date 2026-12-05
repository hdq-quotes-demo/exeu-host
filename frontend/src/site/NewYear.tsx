import { Link } from 'react-router-dom';
import { useNewYear, nyActive } from './siteContent';

type Lang = 'ar' | 'en';
/** New Year 2027 band for the home page. Navy/orange site style, CSS-only sparkle, no images, no offers. */
export function NewYear({ lang, w, h }: { lang: Lang; w: number; h: number }) {
  const cfg = useNewYear(); const en = lang === 'en';
  if (!nyActive(cfg)) return null;
  const title = (en ? cfg.titleEn || cfg.titleAr : cfg.titleAr || cfg.titleEn); const btn = en ? cfg.btnEn || cfg.btnAr : cfg.btnAr || cfg.btnEn; const link = (cfg.link || '/ar/rfq').replace(/^\/(ar|en)\//, `/${lang}/`); const phone = w <= 430;
  const spark: [number, number, number, number][] = [[8, 22, 9, 0], [20, 70, 6, 0.9], [33, 30, 7, 1.7], [47, 76, 5, 0.4], [61, 18, 8, 1.3], [74, 66, 6, 2.1], [88, 28, 9, 0.7], [95, 74, 5, 1.9]];
  const ctaStyle: React.CSSProperties = { position: 'relative', zIndex: 1, flex: '0 0 auto', background: '#C0922B', color: '#fff', textDecoration: 'none', fontWeight: 800, fontSize: phone ? 12.5 : Math.round(h * 0.24), padding: phone ? '9px 14px' : `${Math.round(h * 0.18)}px ${Math.round(h * 0.4)}px`, borderRadius: 999, whiteSpace: 'nowrap', boxShadow: '0 0 0 0 rgba(192,146,43,.5)' };
  if (phone && h >= 150) {
    const sub = en ? 'Browse verified Egyptian suppliers and request a quote for what you need.' : 'تصفح منتجات الموردين الحقيقيين واطلب عرض سعر لاحتياجك.';
    const b2 = { flex: 1, textAlign: 'center' as const, textDecoration: 'none', fontWeight: 800, fontSize: 14, padding: '11px 8px', borderRadius: 12 };
    return (
      <section data-testid="new-year-2027" dir={en ? 'ltr' : 'rtl'} aria-label="2027" className="ny-band" style={{ position: 'relative', width: w, boxSizing: 'border-box', padding: '16px 16px 16px', overflow: 'hidden', background: cfg.bgColor || 'linear-gradient(135deg,#0A2447 0%,#123C72 60%,#0F3363 100%)', borderRadius: 18, fontFamily: 'Cairo, Inter, sans-serif', color: cfg.textColor || '#fff', boxShadow: '0 8px 22px rgba(10,36,71,.25), inset 0 0 0 1px rgba(255,255,255,.1)' }}>
        {spark.map(([x, y, s2, d], i) => <span key={i} aria-hidden="true" className="ny-spark" style={{ left: `${x}%`, top: `${y}%`, width: s2, height: s2, animationDelay: `${d}s` }} />)}
        <span style={{ display: 'inline-block', position: 'relative', border: '1.5px solid rgba(192,146,43,.7)', color: '#E3BC5B', fontWeight: 900, fontSize: 15, padding: '3px 16px', borderRadius: 999, background: 'rgba(192,146,43,.1)' }}>2027</span>
        <div style={{ position: 'relative', fontWeight: 800, fontSize: 21, lineHeight: 1.4, margin: '10px 0 6px' }}>{title}</div>
        <div style={{ position: 'relative', opacity: .85, fontSize: 13.5, lineHeight: 1.7, marginBottom: 14 }}>{sub}</div>
        <div style={{ position: 'relative', display: 'flex', gap: 10 }}>
          <Link to={`/${lang}/products`} style={{ ...b2, background: 'linear-gradient(135deg,#C0922B,#D9B35A)', color: '#fff', boxShadow: '0 6px 14px rgba(192,146,43,.4)' }}>{en ? 'Browse products' : 'تصفح المنتجات'}</Link>
          {link && btn && <Link to={link} style={{ ...b2, border: '1.5px solid rgba(255,255,255,.45)', color: '#fff' }}>{btn}</Link>}
        </div>
      </section>
    );
  }
  return (
    <section data-testid="new-year-2027" dir={en ? 'ltr' : 'rtl'} aria-label="2027" className="ny-band" style={{ position: 'relative', width: w, height: h, boxSizing: 'border-box', padding: phone ? '0 16px' : '0 6%', display: 'flex', alignItems: 'center', gap: phone ? 12 : 28, overflow: 'hidden', background: cfg.bgColor || 'linear-gradient(120deg,#0A2447 0%,#123C72 60%,#0F3363 100%)', borderRadius: phone ? 16 : 18, fontFamily: 'Cairo, Inter, sans-serif', color: cfg.textColor || '#fff', boxShadow: '0 8px 22px rgba(10,36,71,.25), inset 0 0 0 1px rgba(255,255,255,.1)' }}>
      {spark.map(([x, y, s, d], i) => <span key={i} aria-hidden="true" className="ny-spark" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${d}s` }} />)}
      <div aria-hidden="true" className="ny-year" style={{ fontSize: phone ? 40 : Math.round(h * 0.62), lineHeight: 1, fontWeight: 900, letterSpacing: 1, direction: 'ltr', flex: '0 0 auto', background: 'linear-gradient(180deg,#F2DFA6 0%,#E3BC5B 55%,#C0922B 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>2027</div>
      <div style={{ flex: 1, minWidth: 0, position: 'relative', zIndex: 1 }}>
        <div style={{ fontWeight: 800, fontSize: phone ? 14 : Math.round(h * 0.3), lineHeight: 1.35 }}>{title}</div>
        {!phone && <div style={{ opacity: .8, fontSize: Math.round(h * 0.18), marginTop: 3, lineHeight: 1.4 }}>{en ? 'Verified Egyptian factories, direct quotes' : 'مصانع مصرية موثّقة وعروض أسعار مباشرة'}</div>}
      </div>
      {link && btn && (/^https?:/.test(link) ? <a href={link} style={ctaStyle} className="ny-cta">{btn}</a> : <Link to={link} style={ctaStyle} className="ny-cta">{btn}</Link>)}
    </section>
  );
}
