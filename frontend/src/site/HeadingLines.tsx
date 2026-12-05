import { useEffect, useRef, useState } from 'react';
import { nodesOf } from '../design/anchors';
import type { PathNode, Scene, TextNode } from '../design/types';

function Line({ x, y, w }: { x: number; y: number; w: number }) {
  const ref = useRef<HTMLDivElement>(null); const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el || typeof IntersectionObserver === 'undefined') { setOn(true); return; }
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 1 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <div ref={ref} aria-hidden style={{ position: 'absolute', left: x, top: y, width: w, height: 4, pointerEvents: 'none', opacity: on ? 1 : 0, transition: 'opacity .5s' }}><style>{'@keyframes hdSlide{0%{transform:translateX(-110%)}100%{transform:translateX(330%)}}@media (prefers-reduced-motion:reduce){.hd-ln i{animation:none!important}}'}</style><div className="hd-ln" style={{ position: 'relative', height: 4, borderRadius: 4, background: '#F1E3BD', overflow: 'hidden' }}><i style={{ position: 'absolute', top: 0, left: 0, width: 32, height: 4, borderRadius: 4, background: 'linear-gradient(90deg,#C0922B,#E3BC5B)', animation: 'hdSlide 2.2s ease-in-out infinite' }} /></div></div>;
}

/** Desktop only: an orange line draws in under each section heading when it scrolls into view. */
export function HeadingLines({ scene, lang, mob }: { scene: Scene; lang: 'ar' | 'en'; mob?: boolean }) {
  const all = nodesOf(scene);
  const lines = all.filter((n): n is PathNode => n.k === 'p' && n.h <= 5 && n.w <= 120 && n.w >= 20);
  const heads = all.filter((n): n is TextNode => n.k === 't' && n.fs >= (mob ? 18 : 22) && n.fw >= 700 && n.m[5] > 240 && n.m[5] < scene.h - 700 && n.c.trim().length > 2 && n.w < 700 && (n.c.length < 40));
  const ar = lang === 'ar';
  return <>{heads.filter((h) => !lines.some((l) => Math.abs(l.m[5] - (h.m[5] + h.h)) < 24 && l.m[4] > h.m[4] - 140 && l.m[4] < h.m[4] + h.w + 140)).map((h, i) => <Line key={i} x={ar ? h.m[4] + h.w - 96 : h.m[4]} y={h.m[5] + h.h + 4} w={96} />)}</>;
}
