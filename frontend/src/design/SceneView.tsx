import { toEgpText } from '../site/money';
import { memo, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { CountUp } from '../site/Motion';
import { ServicesNavItem } from '../site/ServicesNav';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../site/siteContent';
import type { Scene, SceneNode, Matrix, PathNode, ImageNode, TextNode, Hotspot } from './types';
import { IMAGE_EXT } from './images';
import type { Overrides } from './bindings';

const matrix = (m: Matrix) => `matrix(${m.join(',')})`;

const base = (m: Matrix, w: number, h: number): CSSProperties => ({
  position: 'absolute', left: 0, top: 0, width: w, height: h, transform: matrix(m), transformOrigin: '0 0',
});

function PathView({ n, uid, ov }: { n: PathNode; uid: string; ov?: Overrides | null }) {
  const gid = n.g ? `${uid}` : undefined;
  return (
    <svg style={{ ...base(n.m, Math.max(n.w, 1), Math.max(n.h, 1)), overflow: 'visible', opacity: n.o }} width={Math.max(n.w, 1)} height={Math.max(n.h, 1)} aria-hidden>
      {n.g && (
        <defs>
          <linearGradient id={gid} gradientUnits="objectBoundingBox" x1={n.g.a[0]} y1={n.g.a[1]} x2={n.g.b[0]} y2={n.g.b[1]}>
            {n.g.s.map(([o, c], i) => <stop key={i} offset={o} stopColor={c} />)}
          </linearGradient>
        </defs>
      )}
      <path d={n.d} fill={n.g ? `url(#${gid})` : ov?.fill.get(n) ?? n.f} fillRule={n.r ? 'evenodd' : 'nonzero'} />
    </svg>
  );
}

/** Autoplaying muted hero loop. `muted` is set as a property (React does not reliably render the attribute), and play() is retried on load, visibility, first touch and scroll for Android Chrome. */
function HeroVideo() {
  const r = useRef<HTMLVideoElement>(null);
  const hero = useSiteContent()?.hero;
  const src = hero?.mode === 'video' && hero.videoUrl ? hero.videoUrl : '/media/hero.mp4'; const poster = hero?.posterUrl || '/media/poster.jpg';
  useEffect(() => {
    const v = r.current; if (!v) return;
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    const go = () => { if (v.paused) void v.play().catch(() => undefined); };
    go();
    const ev: [EventTarget, string][] = [[v, 'loadeddata'], [v, 'canplay'], [v, 'pause'], [document, 'visibilitychange'], [window, 'touchstart'], [window, 'scroll'], [window, 'click']];
    ev.forEach(([t, e]) => t.addEventListener(e, go, { passive: true } as AddEventListenerOptions));
    const iv = window.setInterval(go, 2500);
    return () => { ev.forEach(([t, e]) => t.removeEventListener(e, go)); window.clearInterval(iv); };
  }, []);
  return <video key={src} ref={r} src={src} poster={poster} autoPlay muted loop playsInline preload="auto" disablePictureInPicture controlsList="nodownload noplaybackrate nofullscreen noremoteplayback" tabIndex={-1} aria-hidden disableRemotePlayback controls={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', pointerEvents: 'none' }} />;
}
function HeroBox({ box }: { box: CSSProperties }) {
  const hero = useSiteContent()?.hero;
  return <div style={box} aria-hidden>{hero?.mode === 'image' && hero.imageUrl ? <div data-testid="hero-image" style={{ position: 'absolute', inset: 0, backgroundImage: `url(${hero.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }} /> : <HeroVideo />}<div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(15,42,71,.35),rgba(15,42,71,.55))' }} /></div>;
}
const HERO_VIDEO = /^(c771c63324|e935bdc14d)/;
function ImageView({ n, frameW }: { n: ImageNode; frameW?: number }) {
  const ext = IMAGE_EXT[n.ref] ?? 'jpg';
  const isLogo = /^(footer-logo|f32725|5d2490|a3fa9d)/.test(n.ref);
  const fref = /^footer-logo/.test(n.ref);
  const mob = typeof window !== 'undefined' && window.innerWidth < 640;
  const narrowLogo = typeof window !== 'undefined' && window.innerWidth < 1000;
  // Runtime right-edge guard: the scene can overshoot the viewport (fit cap), which crops
  // the right-pinned footer logo on desktop. Measure the rendered box and nudge it left
  // until it clears the viewport edge. Scale-invariant: converts CSS px to design px.
  const [nudge, setNudge] = useState(0);
  const elRef = useRef<HTMLDivElement | null>(null);
  const kRef = useRef(1);
  useEffect(() => {
    if (!fref || mob) return;
    const adjust = () => {
      const el = elRef.current; if (!el) return;
      const r = el.getBoundingClientRect(); if (r.width < 4) return;
      const ratio = (n.w * kRef.current) / r.width;
      const over = r.right - (window.innerWidth - 8);
      if (over > 1) setNudge((prev) => prev - over * ratio);
    };
    const raf = requestAnimationFrame(adjust);
    window.addEventListener('resize', adjust);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', adjust); };
  }, [fref, mob, n.w]);
  if (HERO_VIDEO.test(n.ref)) {
    const box: CSSProperties = { ...base(n.m, n.w, n.h), opacity: n.o, overflow: 'hidden', clipPath: n.d ? `path("${n.d}")` : undefined, backgroundImage: `url(/img/${n.ref}.${ext})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    return <HeroBox box={box} />;
  }
  const size = isLogo || n.sm === 'f' ? 'contain' : n.sm === 's' ? '100% 100%' : 'cover';
  const style: CSSProperties = {
    ...(isLogo ? (() => { const ctr = mob || (/^footer-logo/.test(n.ref) && narrowLogo); const foot = ctr ? n.h >= 40 : n.m[5] >= 110; const k = foot ? (mob ? Math.max(2, 96 / Math.max(n.h, 1)) : 2.6) : 1.75; if (foot && mob) { const bx = document.documentElement.dir === 'ltr' ? 16 : window.innerWidth - 24 - (n.w * k); const by = n.m[5] - ((k - 1) * n.h) / 2; return { ...base(n.m, n.w * k, n.h * k), transform: `matrix(1,0,0,1,${bx},${by})`, zIndex: 3 }; } if (fref && foot && !mob && !narrowLogo) { const H = 88; const W = Math.round(H * 0.771 * 10) / 10; kRef.current = W / n.w; const rtl0 = typeof document !== 'undefined' && document.documentElement.dir === 'rtl'; return { ...base(n.m, W, H), transform: `${matrix(n.m)} translate(${(rtl0 ? n.w - W + 12 : -12) + nudge}px, ${n.h - H}px)` }; } kRef.current = k; let dx = 0; if (fref && frameW) { const bx0 = n.m[4] - (k - 1) * n.w / 2; if (bx0 + n.w * k > frameW - 8) dx = (frameW - 8) - (bx0 + n.w * k); } return { ...base(n.m, n.w * k, n.h * k), transform: `${matrix(n.m)} translate(${-(k - 1) * n.w / 2 + dx + nudge}px, ${-(k - 1) * n.h / 2 - (fref && foot && narrowLogo ? n.h * k * 0.3 : 0)}px)` }; })() : base(n.m, n.w, n.h)), opacity: n.o,
    backgroundImage: isLogo ? 'url(/img/footer-logo-5.png)' : `url(/img/${n.ref}.${ext})`, backgroundSize: size, backgroundPosition: /^footer-logo/.test(n.ref) ? (typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? 'right center' : 'left center') : 'center',
    backgroundRepeat: n.sm === 't' ? 'repeat' : 'no-repeat',
    
    clipPath: isLogo ? undefined : (n.d ? `path("${n.d}")` : undefined),
  };
  return <div ref={elRef} style={style} role="img" aria-hidden />;
}

// Chrome places text ~1px higher than Figma's renderer; compensate per font (measured against Figma PNG exports).
const TC_I = -1;
const TC_C = -0.5;
const RTL_CHAR = /[\u0590-\u08FF]/;

function TextView({ n, ov }: { n: TextNode; ov?: Overrides | null }) {
  const rtl = RTL_CHAR.test(n.c);
  const plain = n.m[0] === 1 && n.m[1] === 0 && n.m[2] === 0 && n.m[3] === 1;
  const style: CSSProperties = {
    ...(plain ? { position: 'absolute' as const, left: n.m[4], top: n.m[5] - (n.ff === 'Inter' ? TC_I : TC_C), width: n.w, height: n.h } : base(n.m, n.w, n.h)),
    fontFamily: `'${n.ff}', 'Cairo', 'Inter', sans-serif`, fontWeight: n.fw, fontSize: n.fs, color: ov?.color.get(n) ?? n.col,
    lineHeight: `${n.lh}px`, letterSpacing: n.ls ? `${n.ls}px` : undefined,
    textAlign: n.al === 'R' ? 'right' : n.al === 'C' ? 'center' : n.al === 'J' ? 'justify' : 'left',
    whiteSpace: n.nw ? 'pre' : 'pre-wrap', direction: rtl ? 'rtl' : 'ltr', unicodeBidi: 'plaintext',
    margin: 0,
  };
  const clean = n.c.replace(/[\u200f\u202a\u202c]/g, '').trim();
  if (/^(12,400\+|48h|1\.2M)$/.test(clean) && typeof location !== 'undefined' && /^\/(ar|en)\/home\/?$/.test(location.pathname)) return <div style={{ ...style, direction: 'ltr', textAlign: n.al === 'C' ? 'center' : style.textAlign }}><CountUp text={clean} /></div>;
  return <div style={style}>{toEgpText(ov?.text.get(n) ?? n.c, typeof location !== 'undefined' && location.pathname.startsWith('/en') ? 'en' : 'ar')}</div>;
}

/** No minimum order quantity on the platform: static design lines like "MOQ 100 pcs" or "حد أدنى 500 طقم" are not shown. */
const NO_MOQ = /^(MOQ|Min\.? ?order|حد أدنى|الحد الأدنى)\s*[:\-]?\s*[\d٠-٩]/i;
function Nodes({ nodes, uid, w, h, hideText, ov }: { nodes: SceneNode[]; uid: string; w: number; h: number; hideText?: (n: TextNode) => boolean; ov?: Overrides | null }) {
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.k) {
          case 'p': return <PathView key={i} n={n} uid={`${uid}-${i}`} ov={ov} />;
          case 'i': return <ImageView key={i} n={n} frameW={w} />;
          case 't': return hideText?.(n) || (!ov?.text.has(n) && NO_MOQ.test(String(n.c ?? '').replace(/[\u200e\u200f\u202a\u202c]/g, '').trim())) ? null : <TextView key={i} n={n} ov={ov} />;
          case 'c': {
            const hasLogo = (ns: SceneNode[]): boolean => ns.some(x => x.k === 'c' ? hasLogo(x.n) : (x.k === 'i' && /^(footer-logo|f32725|5d2490|a3fa9d)/.test(x.ref)));
            const dropClip = typeof window !== 'undefined' && window.innerWidth >= 640 && window.innerWidth < 1000 && hasLogo(n.n);
            return (
              <div key={i} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, clipPath: dropClip ? undefined : `path("${n.d}")` }}>
                <Nodes nodes={n.n} uid={`${uid}-${i}`} w={w} h={h} hideText={hideText} ov={ov} />
              </div>
            );
          }
        }
      })}
    </>
  );
}

export interface SceneViewProps {
  scene: Scene;
  /** Resolves a prototype link target (scene key) to a router path. */
  hrefFor: (sceneKey: string) => string | undefined;
  onHotspot?: (h: Hotspot, e: React.MouseEvent) => boolean | void;
  /** Live controls drawn above the design, in design coordinates. */
  overlay?: React.ReactNode;
  hideText?: (n: TextNode) => boolean;
  overrides?: Overrides | null;
}

/** Renders one Figma frame at its design size. Scaling is applied by the parent. */
function navTexts(ns: SceneNode[], out: { x: number; y: number; w: number; h: number }[] = []) { for (const n of ns) { if (n.k === 'c') navTexts(n.n, out); else if (n.k === 't' && n.m[5] >= 112 && n.m[5] < 236 && n.w > 0) out.push({ x: n.m[4], y: n.m[5], w: n.w, h: (n as TextNode & { h?: number }).h ?? 18 }); } return out; }
const navBox = (h: { x: number; y: number; w: number; h: number }, sw: number, tx?: { x: number; y: number; w: number; h: number }[]): React.CSSProperties => {
  if (sw >= 1000 && h.y >= 118 && h.y < 240 && h.h < 60) {
    const cx = h.x + h.w / 2, cy = h.y + h.h / 2; let best: { x: number; y: number; w: number; h: number } | undefined; let bd = 1e9;
    for (const t of tx ?? []) { const d = Math.abs(t.x + t.w / 2 - cx) + Math.abs(t.y + t.h / 2 - cy) * 2; if (d < bd) { bd = d; best = t; } }
    if (best && bd < 70) return { position: 'absolute', left: best.x - 12, top: best.y - 8, width: best.w + 24, height: best.h + 16, cursor: 'pointer' };
    return { position: 'absolute', left: h.x - 9, top: h.y - 4, width: h.w + 18, height: h.h + 8, cursor: 'pointer' };
  }
  return navBoxOld(h);
};
const navBoxOld = (h: { x: number; y: number; w: number; h: number }): React.CSSProperties => (false ? { position: 'absolute' } : { position: 'absolute', left: h.x, top: h.y, width: h.w, height: h.h, cursor: 'pointer' });
const TIPS: Record<string, [string, string]> = { messenger: ['الرسائل', 'Messages'], 'orders-tracking': ['تتبع الطلبات', 'Order tracking'], 'shopping-cart': ['السلة', 'Cart'], 'sign-in': ['تسجيل الدخول', 'Sign in'], 'buyer-dashboard': ['حسابي', 'My account'], 'supplier-dashboard': ['حسابي', 'My account'], 'admin-dashboard': ['حسابي', 'My account'], 'orders-details': ['تفاصيل الطلبات', 'Order details'], 'image-search': ['البحث بالصورة', 'Search by image'] };
function tipFor(href: string, h: { y: number; h: number; w: number }, scene: { w: number }): string | undefined {
  if (scene.w < 1000 || h.y > 120 || h.w > 90 || h.h > 80) return undefined;
  const m = /^\/(ar|en)\/([^?#/]+)/.exec(href); const t = m && TIPS[m[2]]; return t ? t[m[1] === 'en' ? 1 : 0] : undefined;
}
export const SceneView = memo(function SceneView({ scene, hrefFor, onHotspot, overlay, hideText, overrides }: SceneViewProps) {
  const uid = useId().replace(/:/g, '');
  const navTx = scene.w >= 1000 ? navTexts(scene.n) : undefined;
  const spots = [...scene.hs].sort((a, b) => b.w * b.h - a.w * a.h);
  return (
    <div style={{ position: 'relative', width: scene.w, height: scene.h, background: scene.bg, overflow: 'hidden' }}>
      <Nodes nodes={scene.n} uid={uid} w={scene.w} h={scene.h} hideText={hideText} ov={overrides} />
      {scene.w >= 1000 && <style>{'.scn-nav{border-radius:10px;background:transparent;box-sizing:border-box;transition:background .12s,box-shadow .12s}.scn-nav:hover{background:rgba(192,146,43,.18);box-shadow:inset 0 -4px 0 #C0922B}.scn-nav.on{background:transparent}.scn-nav:active,body.cat-open a[data-menu]{background:rgba(192,146,43,.18);box-shadow:inset 0 -4px 0 #C0922B}.scn-nav:active{background:rgba(192,146,43,.28)}.scn-hv{border-radius:10px;transition:background .12s,box-shadow .12s}.scn-hv:hover{background:rgba(192,146,43,.16);box-shadow:inset 0 -3px 0 #C0922B}.scn-ft{border-radius:8px;transition:background .15s,box-shadow .15s}.scn-ft:hover{background:rgba(255,255,255,.14);box-shadow:inset 0 -2px 0 #C0922B}'}</style>}
      {spots.map((h, i) => {
        const href = hrefFor(h.to);
        if (!href) return null;
        return (
          <Link
            key={i} data-menu={h.to.includes('action:menu') ? '1' : undefined} title={tipFor(href, h, scene)} className={href.endsWith('/image-search') ? 'scn-cam' : scene.w >= 1000 && h.y > scene.h - 460 && h.h < 44 ? 'scn-ft' : scene.w >= 1000 && h.y < 118 && h.h < 60 ? 'scn-hv' : scene.w >= 1000 && h.y < 240 && h.h < 60 && h.w >= 40 ? 'scn-nav' + (h.y > 118 && typeof location !== 'undefined' && location.pathname === href.split('?')[0] ? ' on' : '') : undefined} to={href} aria-label={href.replace(/^\/(ar|en)\//, '').replace(/[-/?=&#]+/g, ' ').trim() || 'home'}
            onClick={(e) => { if (onHotspot?.(h, e) === false) e.preventDefault(); }}
            style={navBox(h, scene.w, navTx)}
          />
        );
      })}
      {scene.svc && <div className="scn-nav" style={{ position: 'absolute', left: scene.svc.x - 6, top: scene.svc.y - 2, width: scene.svc.w + 6, height: scene.svc.h + 4, zIndex: 3 }}><ServicesNavItem lang={typeof location !== 'undefined' && location.pathname.startsWith('/en') ? 'en' : 'ar'} label={typeof location !== 'undefined' && location.pathname.startsWith('/en') ? 'Services' : 'الخدمات'} ghost style={{ width: '100%', height: '100%', display: 'flex' }} /></div>}
      {(scene.ul ?? []).map((u, i) => <FooterLine key={i} x={u.x} y={u.y} w={u.w} ar={scene.w > 0 && typeof location !== 'undefined' && location.pathname.startsWith('/ar')} />)}
      {overlay}
    </div>
  );
});

/** Accent line that draws itself once when it scrolls into view. */
function FooterLine({ x, y, w, ar }: { x: number; y: number; w: number; ar: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (!('IntersectionObserver' in window)) { setOn(true); return; }
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 1 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <div ref={ref} aria-hidden style={{ position: 'absolute', left: x, top: y, width: w, height: 3, borderRadius: 3, transform: on ? 'scaleX(1)' : 'scaleX(0)', transformOrigin: ar ? 'right center' : 'left center', transition: 'transform .9s cubic-bezier(.2,.8,.2,1)' }}><div className={on ? 'fl-pulse' : undefined} style={{ width: '100%', height: '100%', borderRadius: 3, background: 'linear-gradient(90deg,#C0922B,#E3BC5B)', transformOrigin: ar ? 'right center' : 'left center' }} /></div>;
}
