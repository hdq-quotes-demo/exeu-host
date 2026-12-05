import { useEffect, useRef, useState } from 'react';

const CSS = `
.uline{position:relative;padding-bottom:12px}
.uline::after{content:'';position:absolute;bottom:0;inset-inline-start:0;width:64px;height:4px;border-radius:4px;background:linear-gradient(90deg,#C0922B,#E3BC5B);transform:scaleX(0);transform-origin:left center;transition:transform .9s cubic-bezier(.2,.8,.2,1)}
[dir=rtl] .uline::after{transform-origin:right center}
.uline.in::after{transform:scaleX(1)}
@keyframes ulPulse{0%,100%{transform:scaleX(1)}50%{transform:scaleX(1.5)}}
.ftitle.in::after{animation:ulPulse 3.4s ease-in-out .9s infinite}
@media (prefers-reduced-motion: reduce){.uline::after{transition:none}.ftitle.in::after{animation:none}}
`;

/** Injects the heading-underline styles and reveals each h2 once when it scrolls into view. */
export function useHeadingUnderlines(dep: unknown) {
  useEffect(() => {
    if (!document.getElementById('uline-css')) { const s = document.createElement('style'); s.id = 'uline-css'; s.textContent = CSS; document.head.appendChild(s); }
    /* Safety net: the footer columns re-render once the menu/pages data arrives, so headings that
       appear later were never observed and their gold line stayed invisible. Mark anything on screen. */
    const mark = () => Array.from(document.querySelectorAll<HTMLElement>('h2, .ftitle')).forEach((h) => {
      if (h.closest('[data-nouline]')) return;
      h.classList.add('uline');
      if (h.classList.contains('in')) return;
      const r = h.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) h.classList.add('in');
    });
    mark();
    const hs = Array.from(document.querySelectorAll<HTMLElement>('h2, .ftitle')).filter((h) => !h.closest('[data-nouline]'));
    if (!('IntersectionObserver' in window)) { hs.forEach((h) => h.classList.add('in')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.6 });
    hs.forEach((h) => io.observe(h));
    window.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    return () => { io.disconnect(); window.removeEventListener('scroll', mark); window.removeEventListener('resize', mark); };
  }, [dep]);
}

/** Counts from 0 to the number inside `text` (keeps prefix/suffix such as + h %), once, when visible. */
export function CountUp({ text, ms = 1600 }: { text: string; ms?: number }) {
  const m = text.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  const dec = m && m[2].includes('.') ? m[2].split('.')[1].length : 0;
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(0);
  const target = m ? parseFloat(m[2].replace(/,/g, '')) : 0;
  useEffect(() => {
    if (!m || !ref.current) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) { setV(target); return; }
    let raf = 0;
    const io = new IntersectionObserver((es) => { if (!es[0].isIntersecting) return; io.disconnect(); const t0 = performance.now(); const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); setV(+(target * (1 - Math.pow(1 - p, 3))).toFixed(dec)); if (p < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }, { threshold: 0.5 });
    io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [text]);
  if (!m) return <>{text}</>;
  const shown = m[2].includes(',') ? v.toLocaleString('en-US') : v.toFixed(dec);
  return <span ref={ref} dir="ltr" style={{ display: 'inline-block', fontVariantNumeric: 'tabular-nums' }}>{m[1]}{shown}{m[3]}</span>;
}
