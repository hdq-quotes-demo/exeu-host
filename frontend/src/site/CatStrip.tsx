import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, catUrl, catSrc } from './data';

export const STRIP_H = 46;
/** Alibaba-style category chip strip: auto-scrolls, pauses on touch/hover, swipeable, RTL-aware, with a dropdown arrow that opens the category menu. */
export function CatStrip({ lang, onMenu }: { lang: 'ar' | 'en'; onMenu: () => void }) {
  const ar = lang === 'ar';
  const ref = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const [, force] = useState(0);
  useEffect(() => {
    let raf = 0, last = 0, acc = Math.abs(ref.current?.scrollLeft ?? 0);
    const step = (t: number) => {
      const el = ref.current;
      if (el && paused.current) acc = Math.abs(el.scrollLeft);
      if (el && !paused.current && last) {
        const d = Math.min(64, t - last) * 0.085;
        const half = el.scrollWidth / 2;
        acc += d; if (acc >= half) acc -= half;
        el.scrollLeft = ar ? -acc : acc;
      }
      last = t; raf = requestAnimationFrame(step);
    };
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [ar]);
  useEffect(() => { force(1); }, []);
  const pause = (v: boolean) => () => { paused.current = v; };
  const here = typeof location !== 'undefined' ? location.pathname : '';
  const chip = (k: string) => CATEGORIES.map((c) => {
    const on = here.includes('/' + c.slug);
    return (
      <Link key={k + c.slug} onClick={(e) => (e.currentTarget as HTMLElement).scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })} to={catUrl(lang, c.slug)}
        style={{ flex: '0 0 auto', margin: '0 5px', alignSelf: 'center', height: 34, padding: '0 14px 0 5px', display: 'flex', alignItems: 'center', gap: 8, borderRadius: 999, textDecoration: 'none', whiteSpace: 'nowrap', fontFamily: 'Cairo, Inter, sans-serif', fontWeight: 700, fontSize: 13.5,
          color: on ? '#fff' : '#0A2A5E', background: on ? 'linear-gradient(135deg,#E3BC5B,#C0922B)' : 'linear-gradient(180deg,#FDF8EA,#FFEFE4)', border: on ? '1px solid #C0922B' : '1px solid #F5C6A8', boxShadow: on ? '0 4px 10px rgba(192,146,43,.35)' : 'inset 0 -3px 0 #C0922B, 0 2px 5px rgba(20,33,61,.08)' }}>
        <img alt="" src={catSrc(c.img)} width={24} height={24} loading="lazy" style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #fff', boxShadow: '0 0 0 1px rgba(20,33,61,.12)' }} />
        {ar ? c.ar : c.en}
      </Link>
    );
  });
  return (
    <div dir={ar ? 'rtl' : 'ltr'} role="navigation" aria-label={ar ? 'الفئات' : 'Categories'} style={{ height: STRIP_H, display: 'flex', alignItems: 'center', background: '#fff', borderBottom: '1px solid #E6EAF0', boxSizing: 'border-box', width: '100%', position: 'relative', zIndex: 5 }}>
      <div ref={ref} className="cs-scroll" onMouseEnter={pause(true)} onMouseLeave={pause(false)} onTouchStart={pause(true)} onTouchEnd={() => setTimeout(pause(false), 2500)} onPointerDown={pause(true)} onPointerUp={() => setTimeout(pause(false), 2500)}
        style={{ flex: 1, display: 'flex', overflowX: 'auto', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch', direction: ar ? 'rtl' : 'ltr' }}>
        {chip('a')}{chip('b')}
      </div>
      <button onClick={onMenu} aria-label={ar ? 'كل الفئات' : 'All categories'} style={{ flex: '0 0 auto', width: 48, height: STRIP_H, border: 0, boxShadow: ar ? '8px 0 10px -6px rgba(15,35,70,.16)' : '-8px 0 10px -6px rgba(15,35,70,.16)', position: 'relative', zIndex: 1, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0A2A5E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l7 7 7-7" /></svg>
      </button>
    </div>
  );
}

/** Home (mobile): two category marquee rows moving in opposite directions. Pure CSS transform animation (GPU, linear, no JS stepping). Hold a finger on it to pause. */
export function CatMarquee({ lang, y, h }: { lang: 'ar' | 'en'; y: number; h: number }) {
  const ar = lang === 'ar';
  const [paused, setPaused] = useState(false);
  const rowH = h - 8;
  const list = (rev: boolean) => { const a = rev ? [...CATEGORIES].reverse() : CATEGORIES; return [...a, ...a].map((c, i) => (
    <Link key={c.slug + i} to={catUrl(lang, c.slug)} style={{ flex: '0 0 auto', width: 96, margin: '0 2px', height: rowH - 4, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5, textDecoration: 'none', borderRadius: 16, background: 'transparent', fontFamily: 'Cairo, Inter, sans-serif', fontWeight: 700, fontSize: 12.5, color: '#0A2A5E', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', boxSizing: 'border-box', padding: '0 4px' }}>
      <img alt="" src={catSrc(c.img)} width={64} height={64} loading="lazy" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff', boxShadow: '0 0 0 1px rgba(20,33,61,.12)' }} />
      {ar ? c.ar : c.en}
    </Link>)); };
  const dur = `${CATEGORIES.length * 2}s`;
  return (
    <div dir={ar ? 'rtl' : 'ltr'} onTouchStart={() => setPaused(true)} onTouchEnd={() => setPaused(false)} onTouchCancel={() => setPaused(false)} style={{ position: 'absolute', left: 0, top: y, width: 390, height: h, display: 'flex', flexDirection: 'column', gap: 8, background: '#f4f6f9', zIndex: 2, overflow: 'hidden' }}>
      <style>{'@keyframes mqL{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}@keyframes mqR{from{transform:translate3d(0,0,0)}to{transform:translate3d(50%,0,0)}}@media (prefers-reduced-motion: reduce){.mq-track{animation:none!important}}'}</style>
      {[0].map((i) => (
        <div key={i} className="fade-x" style={{ height: rowH, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
          <div className="mq-track" style={{ display: 'flex', width: 'max-content', flex: '0 0 auto', willChange: 'transform', animation: `${ar ? 'mqR' : 'mqL'} ${dur} linear infinite ${i === 1 ? 'reverse' : 'normal'}`, animationPlayState: paused ? 'paused' : 'running' }}>{list(i === 1)}</div>
        </div>
      ))}
    </div>
  );
}
