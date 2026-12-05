import { useEffect, useRef, useState } from 'react';
import { catPhoto } from './ProductThumb';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { CATEGORIES, catUrl } from './data';
import { ProductCard, type Prod, type Cat } from './pages';
import { SupCard, type Sup } from './HomeMobile';
import type { HomeRects } from '../design/extraLinks';

type Lang = 'ar' | 'en';
const NAVY = '#0B2F62', ORANGE = '#C0922B';
const X0 = 112, W = 1216;

/** Animated orange underline under a Figma section heading: draws in on view, then a highlight keeps sweeping. */
const AUTOPLAY = true as boolean;
export function TitleLine({ r, lang }: { r?: { x: number; y: number; w: number; h: number }; lang: Lang }) {
  const ref = useRef<HTMLDivElement>(null); const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el || typeof IntersectionObserver === 'undefined') { setOn(true); return; }
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.5 });
    io.observe(el); return () => io.disconnect();
  }, []);
  if (!r) return null;
  const w = Math.min(Math.max(r.w * 0.55, 56), 130);
  return (
    <div ref={ref} aria-hidden style={{ position: 'absolute', top: r.y + r.h + 2, left: lang === 'ar' ? r.x + r.w - w : r.x, width: w, height: 5, borderRadius: 4, background: '#FFE3D3', overflow: 'hidden', zIndex: 3, pointerEvents: 'none' }}>
      <style>{'@keyframes tlSweep{0%{transform:translateX(-120%)}100%{transform:translateX(340%)}}@media (prefers-reduced-motion:reduce){.tl-sw{animation:none!important}}'}</style>
      <div style={{ height: 5, borderRadius: 4, background: 'linear-gradient(90deg,#C0922B,#E3BC5B)', width: on ? '100%' : 0, transition: 'width .9s cubic-bezier(.2,.8,.2,1)' }} />
      <i className="tl-sw" style={{ position: 'absolute', top: 0, left: 0, width: '32%', height: 5, background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.85),rgba(255,255,255,0))', animation: 'tlSweep 2.2s ease-in-out infinite' }} />
    </div>
  );
}

/** Desktop slider: auto-advances smoothly, pauses on hover/touch, arrows both sides. */
function DSlider({ y, h, lang, step, children }: { y: number; h: number; lang: Lang; step: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null); const hold = useRef(0); const ar = lang === 'ar';
  const go = (next: boolean) => { const el = ref.current; if (!el) return; hold.current = Date.now() + 6000; const sign = (next ? 1 : -1) * (ar ? -1 : 1); el.scrollBy({ left: sign * step, behavior: 'smooth' }); };
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const iv = window.setInterval(() => {
      if (!AUTOPLAY) return;
      if (Date.now() < hold.current || document.hidden) return;
      const max = el.scrollWidth - el.clientWidth; if (max < 8) return;
      const abs = Math.abs(el.scrollLeft); let next = abs + step; if (next >= max - 6) next = abs >= max - 6 ? 0 : max;
      el.scrollTo({ left: ar ? -next : next, behavior: 'smooth' });
    }, 2200 + Math.round(y % 9) * 90);
    return () => window.clearInterval(iv);
  }, [ar, step, y]);
  const pause = () => { hold.current = Date.now() + 6000; };
  const arrow = (next: boolean) => {
    const rightSide = ar ? !next : next;
    return <button aria-label={next ? 'next' : 'previous'} onClick={() => go(next)} style={{ position: 'absolute', top: '42%', [rightSide ? 'right' : 'left']: 8, width: 42, height: 42, borderRadius: 999, border: '1px solid #E6EAF0', background: '#fff', boxShadow: '0 4px 14px rgba(15,42,71,.22)', cursor: 'pointer', zIndex: 5, fontSize: 20, color: NAVY }}>{rightSide ? '›' : '‹'}</button>;
  };
  return (
    <div onMouseEnter={pause} onMouseMove={pause} style={{ position: 'absolute', left: X0, top: y, width: W, height: h, zIndex: 2, direction: ar ? 'rtl' : 'ltr' }}>
      {arrow(false)}{arrow(true)}
      <div ref={ref} className="hd-sl" style={{ display: 'flex', gap: 16, height: '100%', overflowX: 'auto', overflowY: 'hidden', scrollSnapType: 'x proximity', scrollbarWidth: 'none' }}>
        <style>{'.hd-sl::-webkit-scrollbar{display:none}.hd-sl>*{scroll-snap-align:start;flex-shrink:0}.ind-t{transition:transform .35s}.ind-t:hover{transform:translateY(-4px)}.ind-t:hover img{transform:scale(1.06)}.ind-t img{transition:transform .5s}'}</style>
        {children}
      </div>
    </div>
  );
}

/** Desktop Home: native sliders drawn in the rects freed from the Figma static cards. */
export function HomeDesktopSections({ lang, rects }: { lang: Lang; rects: HomeRects }) {
  const en = lang === 'en';
  const [items, setItems] = useState<Prod[]>([]); const [cats, setCats] = useState<Cat[]>([]); const [sups, setSups] = useState<Sup[]>([]);
  useEffect(() => {
    api<{ items: Prod[] }>('/products?pageSize=40').then((r) => setItems([...r.items].sort((a, b) => (b.sold ?? 0) - (a.sold ?? 0)).slice(0, 14))).catch(() => undefined);
    api<Cat[]>('/categories').then(setCats).catch(() => undefined);
    api<Sup[]>('/suppliers?verified=true').then((r) => setSups(r.slice(0, 10))).catch(() => undefined);
  }, []);
  return (
    <>
      
      {rects.top && items.length > 0 && <DSlider y={rects.top.y} h={Math.min(rects.top.h, 400)} lang={lang} step={720}>{items.map((p) => <div key={p.id} style={{ flex: '0 0 236px', height: '100%' }}><ProductCard p={p} lang={lang} cats={cats} eager /></div>)}</DSlider>}
      {rects.ind && <DSlider y={rects.ind.y} h={Math.min(rects.ind.h, 250)} lang={lang} step={640}>
        {CATEGORIES.map((c) => (
          <Link key={c.slug} className="ind-t" to={catUrl(lang, c.slug)} style={{ flex: '0 0 232px', height: '100%', borderRadius: 16, overflow: 'hidden', position: 'relative', display: 'block', textDecoration: 'none', boxShadow: '0 3px 12px rgba(20,33,61,.12)' }}>
            <img alt="" src={catPhoto(c.img, c.slug.length)} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '28px 14px 12px', background: 'linear-gradient(0deg,rgba(10,50,112,.92),rgba(10,50,112,0))', color: '#fff', fontWeight: 800, fontSize: 17, fontFamily: 'Cairo, Inter, sans-serif', textAlign: en ? 'left' : 'right', direction: en ? 'ltr' : 'rtl' }}>{en ? c.en : c.ar}</span>
          </Link>
        ))}
      </DSlider>}
      {rects.ver && sups.length > 0 && <DSlider y={rects.ver.y} h={Math.min(rects.ver.h, 372)} lang={lang} step={640}>
        {sups.map((sp, i) => {
          const sid = (x: Prod) => (x as unknown as { supplierId?: number }).supplierId === sp.id;
          const pr = items.find((x) => sid(x) && x.imageUrl); const cover = pr?.imageUrl || catPhoto(CATEGORIES[(i * 3) % CATEGORIES.length].img, i);
          const prods = items.filter(sid).slice(0, 3).map((x) => (en ? x.titleEn : x.titleAr)).join(' · ');
          return <SupCard key={sp.id} sp={sp} lang={lang} cover={cover} i={i} n={sups.length} prods={prods} cw={300} />;
        })}
      </DSlider>}
    </>
  );
}
