import { useState } from 'react';
import { useSiteContent, useSiteDesign } from './siteContent';

export const TICKER_H = 36;
const GOLD = '#E3BC5B', ORANGE = '#C0922B';
const AR = ['مصانع مصرية موثّقة ومراجعة ميدانيًا', 'ضمان التجارة: دفعك محمي حتى تستلم طلبك', 'عروض أسعار من موردين موثّقين خلال 24 ساعة', 'طلب عرض السعر مجاني بدون التزام', 'من المصنع المصري إلى باب شركتك'];
const EN = ['Verified Egyptian factories, audited on site', 'Trade Assurance: your payment is protected until delivery', 'Quotes from verified suppliers within 24 hours', 'Request a quote for free, no commitment', 'From the Egyptian factory to your door'];

/** Animated announcement ticker above the header. Pauses on hover, focus and tap; direction follows the language. */
export function Ticker({ lang }: { lang: 'ar' | 'en' }) {
  const [paused, setPaused] = useState(false);
  const ar = lang === 'ar';
  const sc = useSiteContent();
  const sd = useSiteDesign();
  const hex = (c?: string) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : undefined);
  const tsBg = hex(sd?.tickerStyle?.bg), tsText = hex(sd?.tickerStyle?.text), tsAcc = hex(sd?.tickerStyle?.accent);
  const custom = (ar ? sc?.ticker.ar : sc?.ticker.en)?.filter((x) => !x.startsWith('__wa:'));
  const items = custom && custom.length ? custom : ar ? AR : EN;
  const run = (k: string) => (
    <div key={k} aria-hidden={k !== 'a'} style={{ display: 'flex', flex: '0 0 auto', alignItems: 'center' }}>
      {items.map((t, i) => (
        <span key={i} style={{ display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', padding: '0 18px' }}>
          <span style={{ color: i % 2 ? (tsAcc ?? '#FFD27A') : (tsText ?? '#fff'), fontWeight: 700 }}>{t}</span>
          <span style={{ marginInlineStart: 36, color: i % 2 ? (tsAcc ?? GOLD) : ORANGE, fontSize: 12 }}>◆</span>
        </span>
      ))}
    </div>
  );
  return (
    <div role="region" aria-label={ar ? 'إعلانات' : 'Announcements'} dir="ltr"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onTouchStart={() => setPaused((p) => !p)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} tabIndex={0}
      style={{ height: TICKER_H, overflow: 'hidden', background: tsBg ? `linear-gradient(90deg, ${tsBg}, ${tsBg} 50%, ${tsBg})` : 'linear-gradient(90deg, #0B2F62, #12426f 50%, #0B2F62)', borderBottom: `2px solid ${ORANGE}`, color: '#fff', fontFamily: 'Cairo, Inter, sans-serif', fontSize: 13.5, display: 'flex', alignItems: 'center', direction: 'ltr', position: 'relative', zIndex: 60, boxSizing: 'border-box' }}>
      <style>{`@keyframes exeu-tk-l{from{transform:translateX(0)}to{transform:translateX(-50%)}}@keyframes exeu-tk-r{from{transform:translateX(-50%)}to{transform:translateX(0)}}@media (prefers-reduced-motion:reduce){.exeu-tk{animation:none!important}}`}</style>
      <div className="exeu-tk" style={{ display: 'flex', width: 'max-content', direction: ar ? 'rtl' : 'ltr', animation: `${ar ? 'exeu-tk-r' : 'exeu-tk-l'} 42s linear infinite`, animationPlayState: paused ? 'paused' : 'running' }}>
        {run('a')}{run('b')}{run('c')}{run('d')}
      </div>
    </div>
  );
}
