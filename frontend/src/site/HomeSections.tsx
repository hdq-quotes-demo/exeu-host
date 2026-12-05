import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useSiteDesign } from './siteContent';
import { ProductCard, type Prod, type Cat } from './pages';
import { CloseBanner } from './CloseBanner';
import { PeopleBanner } from './PeopleBanner';
import { PEOPLE_PHOTO } from './peoplePhoto';
import { SUPPLIERS, CATEGORIES, catUrl, catSrc } from './data';

type Lang = 'ar' | 'en';
const NAVY = '#0B2F62', ORANGE = '#C0922B', INK = '#0A2A5E', MUTED = '#5B6B82', LINE = '#E6EAF0', BG = '#F6F8FB';
const ROW_H = 540, BANNER_H = 190;

interface Sec { id: string; ar: string; en: string; kind: 'row' | 'look' | 'rfq' | 'trust' | 'suppliers' | 'regions' | 'app' | 'people' | 'close'; qs?: string; more?: string; h: number }
const SECS = (w: number): Sec[] => ([
  { id: 'browse', ar: 'تصفح المزيد', en: 'Browse more', kind: 'row', qs: '', more: 'products', h: w < 700 ? 540 : 500 },
  { id: 'look', ar: 'قد تبحث عن', en: 'You may be looking for', kind: 'look', h: w < 700 ? 430 : 360 },
  { id: 'ready', ar: 'جاهز للشحن', en: 'Ready to ship', kind: 'row', qs: 'sort=sold&verified=true', more: 'products?verified=1', h: w < 700 ? 540 : 500 },
  { id: 'app', ar: '', en: '', kind: 'app', h: w < 700 ? 600 : w < 1000 ? 440 : 400 },
  { id: 'rank', ar: 'الأعلى تصنيفًا', en: 'Top ranking', kind: 'row', qs: 'sort=sold', more: 'products?sort=sold', h: w < 700 ? 540 : 500 },
  { id: 'rfq', ar: '', en: '', kind: 'rfq', h: w < 700 ? 250 : BANNER_H },
  { id: 'new', ar: 'وصل حديثًا', en: 'New arrivals', kind: 'row', qs: '', more: 'products', h: w < 700 ? 540 : 500 },
  { id: 'custom', ar: 'منتجات قابلة للتخصيص', en: 'Customized products', kind: 'row', qs: 'q=custom', more: 'fast-customization', h: w < 700 ? 540 : 500 },
  { id: 'svc', ar: 'خدمات للأعمال', en: 'Business services', kind: 'row', qs: '', more: 'category/services', h: w < 700 ? 540 : 500 },
  { id: 'trust', ar: 'ضمان التجارة', en: 'Trade Assurance', kind: 'trust', h: w < 700 ? 262 : 240 },
  { id: 'sup', ar: 'موردون موثّقون', en: 'Verified suppliers', kind: 'suppliers', h: w < 700 ? 410 : 370 },
  { id: 'people', ar: '', en: '', kind: 'people', h: w < 700 ? 520 : w < 1000 ? 360 : 400 },
  { id: 'rec', ar: 'مقترح لك', en: 'Recommended for you', kind: 'row', qs: 'sort=price', more: 'products?sort=price', h: w < 700 ? 540 : 500 },
  { id: 'reg', ar: 'التوريد حسب المنطقة', en: 'Regional sourcing', kind: 'regions', h: 265 },
  { id: 'close', ar: '', en: '', kind: 'close', h: w < 700 ? 630 : w < 1000 ? 440 : 330 },
] as Sec[]).filter((x) => (x.kind !== 'people' || PEOPLE_PHOTO.ready) && (x.kind !== 'app' || w < 700));
const AUTOPLAY = true as boolean;
export const homeGap = (w: number) => SECS(w).reduce((a, s) => a + s.h, 0) + 40;

function Head({ lang, title, more }: { lang: Lang; title: string; more?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14, position: 'relative', paddingBottom: 10 }}>
      <style>{'@keyframes hdSlide{0%{transform:translateX(-110%)}100%{transform:translateX(330%)}}@media (prefers-reduced-motion:reduce){.hd-ln i{animation:none!important}}'}</style>
      <h2 style={{ margin: 0, fontSize: 22, color: INK, fontWeight: 800, background: 'none', animation: 'none', paddingBottom: 0 }}>{title}</h2>
      {more && <Link to={`/${lang}/${more}`} style={{ color: `var(--acc, ${ORANGE})`, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>{lang === 'ar' ? 'عرض المزيد' : 'View more'}</Link>}
      <div className="hd-ln" style={{ position: 'absolute', bottom: 0, insetInlineStart: 0, width: 96, height: 4, borderRadius: 4, background: '#F1E3BD', overflow: 'hidden' }}><i style={{ position: 'absolute', top: 0, insetInlineStart: 0, width: 32, height: 4, borderRadius: 4, background: 'linear-gradient(90deg,#C0922B,#E3BC5B)', animation: 'hdSlide 2.2s ease-in-out infinite' }} /></div>
    </div>
  );
}

function mix(list: Prod[]): Prod[] {
  const by = new Map<number, Prod[]>();
  list.forEach((p) => by.set(p.categoryId, [...(by.get(p.categoryId) ?? []), p]));
  const out: Prod[] = []; const qs = [...by.values()];
  for (let i = 0; qs.some((q) => q[i]); i++) qs.forEach((q) => q[i] && out.push(q[i]));
  return out;
}
function pick(id: string, all: Prod[], cats: Cat[]): Prod[] { return mix(pick0(id, all, cats)); }
function pick0(id: string, all: Prod[], cats: Cat[]): Prod[] {
  const slugOf = (p: Prod) => cats.find((c) => c.id === p.categoryId)?.slug ?? '';
  switch (id) {
    case 'browse': return [...all];
    case 'ready': return all.filter((p) => p.verified);
    case 'rank': return [...all].sort((x, y) => y.sold - x.sold);
    case 'new': return [...all].sort((x, y) => y.id - x.id);
    case 'svc': return all.filter((p) => slugOf(p) === 'services');
    case 'custom': return all.filter((p) => ['packaging-printing', 'leather-bags', 'apparel-textiles', 'ceramics-stone', 'furniture-wood'].includes(slugOf(p)));
    default: return [...all].sort((x, y) => ((x.id * 7919) % 101) - ((y.id * 7919) % 101));
  }
}

const SK_CSS = '@keyframes skp{0%{background-position:200% 0}100%{background-position:-200% 0}}.sk{background:linear-gradient(90deg,#EEF1F5 25%,#F8FAFC 50%,#EEF1F5 75%);background-size:200% 100%;animation:skp 1.4s linear infinite}';
function Row({ sec, lang, cats, w, all, count = 16 }: { sec: Sec; lang: Lang; cats: Cat[]; w: number; all: Prod[] | null; count?: number }) {
  const items = all ? pick(sec.id, all, cats).slice(0, count) : null;
  const cw = w < 700 ? 168 : 214;
  const ref = useRef<HTMLDivElement>(null);
  const ar = lang === 'ar';
  const [edge, setEdge] = useState({ start: true, end: false });
  const sync = () => { const el = ref.current; if (!el) return; const pos = Math.abs(el.scrollLeft); setEdge({ start: pos < 4, end: pos + el.clientWidth >= el.scrollWidth - 4 }); };
  useEffect(() => { const t = setTimeout(sync, 60); return () => clearTimeout(t); }, [items?.length, w]);
  const go = (next: boolean) => { const el = ref.current; if (!el) return; const sign = (next ? 1 : -1) * (ar ? -1 : 1); el.scrollBy({ left: sign * (cw + 14) * (w < 700 ? 2 : 3), behavior: 'smooth' }); };
  const arrow = (side: 'start' | 'end') => {
    const next = side === 'end'; const dis = next ? edge.end : edge.start;
    if (dis) return null;
    const left = (ar ? !next : next) ? undefined : 4; const right = (ar ? !next : next) ? 4 : undefined;
    return <button aria-label={next ? 'next' : 'previous'} onClick={() => go(next)} style={{ position: 'absolute', top: '38%', left, right, width: 40, height: 40, borderRadius: 999, border: '1px solid #E6EAF0', background: '#fff', boxShadow: '0 4px 14px rgba(15,42,71,.2)', cursor: 'pointer', zIndex: 4, fontSize: 18, color: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{(ar ? !next : next) ? '›' : '‹'}</button>;
  };
  return (
    <>
      <Head lang={lang} title={ar ? sec.ar : sec.en} more={sec.more} />
      <div style={{ position: 'relative' }}>
        {arrow('start')}{arrow('end')}
        <div ref={ref} onScroll={sync} className="hs-slider" style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 20, alignItems: 'stretch', WebkitOverflowScrolling: 'touch', scrollSnapType: 'x proximity', scrollbarWidth: 'none' }}>
          <style>{'.hs-slider::-webkit-scrollbar{display:none}.hs-slider>div{scroll-snap-align:start}'}</style>
          {!items && [0, 1, 2, 3, 4].map((i) => <div key={'sk' + i} style={{ flex: `0 0 ${cw}px`, height: 300, borderRadius: 14, border: '1px solid #E6EAF0', overflow: 'hidden', background: '#fff' }}><style>{SK_CSS}</style><div className="sk" style={{ height: 170 }} /><div className="sk" style={{ height: 14, margin: '14px 12px 8px', borderRadius: 6 }} /><div className="sk" style={{ height: 14, width: '50%', margin: '0 12px', borderRadius: 6 }} /></div>)}
          {(items ?? []).map((p) => <div key={p.id} style={{ flex: `0 0 ${cw}px`, display: 'flex' }}><div style={{ flex: 1, minWidth: 0 }}><ProductCard p={p} lang={lang} cats={cats} eager /></div></div>)}
          {items && items.length === 0 && <div style={{ color: MUTED }}>{ar ? 'لا توجد منتجات بعد.' : 'No products yet.'}</div>}
        </div>
      </div>
    </>
  );
}

/** Alibaba-style Home sections, laid out in scene coordinates so the Figma page keeps its pixels. */
export function HomeSections({ lang, w, top, flow }: { lang: Lang; w: number; top: number; flow?: boolean }) {
  const [cats, setCats] = useState<Cat[]>([]);
  const [all, setAll] = useState<Prod[] | null>(null);
  const [allSups, setAllSups] = useState<{ city?: string }[]>([]);
  const [sups, setSups] = useState<{ id: number; companyNameEn: string; companyNameAr: string; city?: string; verified: boolean; audited: boolean; rating: number; yearsInBusiness: number }[]>([]);
  // home sections come from the dashboard (app/config): which blocks show, and how many products each carries
  const [hs, setHs] = useState<Record<string, { visible: boolean; count: number; titleAr?: string; titleEn?: string; accent?: string; bgColor?: string }>>({});
  const [order, setOrder] = useState<string[]>([]);
  const sd = useSiteDesign();
  useEffect(() => { const m: Record<string, { visible: boolean; count: number; titleAr?: string; titleEn?: string; accent?: string; bgColor?: string }> = {}; (sd?.homeSections ?? []).forEach((x) => { m[x.id] = { visible: x.visible, count: x.count, titleAr: x.titleAr, titleEn: x.titleEn, accent: x.accent, bgColor: x.bgColor }; }); setHs(m); setOrder((sd?.homeSections ?? []).map((x) => x.id)); }, [sd]);
  useEffect(() => { api<typeof sups>('/suppliers?verified=true').then((r) => { setSups(r.slice(0, 10)); setAllSups(r); }).catch(() => undefined); api<Cat[]>('/categories').then(setCats).catch(() => undefined); api<{ items: Prod[] }>('/products?pageSize=60').then((r) => setAll(r.items)).catch(() => setAll([])); }, []);
  const ar = lang === 'ar'; const mob = w < 700;
  useEffect(() => {
    // every native slider auto-advances smoothly, pauses 6s after hover/touch/wheel
    const held = new WeakMap<Element, number>(); let k = 0;
    const iv = window.setInterval(() => {
      if (!AUTOPLAY) return;
      if (document.hidden) return; k++;
      document.querySelectorAll<HTMLElement>('.hs-slider').forEach((el, idx) => {
        if ((k + idx) % 2) return;
        if (!el.dataset.auto) { el.dataset.auto = '1'; const h = () => held.set(el, Date.now() + 6000); ['mouseenter', 'touchstart', 'pointerdown', 'wheel'].forEach((ev) => el.addEventListener(ev, h, { passive: true })); }
        if ((held.get(el) ?? 0) > Date.now()) return;
        const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) return;
        const max = el.scrollWidth - el.clientWidth; if (max < 8) return;
        const kid = el.firstElementChild?.nextElementSibling as HTMLElement | null; const step = (kid?.offsetWidth ?? 200) + 14;
        const abs = Math.abs(el.scrollLeft); let next = abs + step; if (next >= max - 6) next = abs >= max - 6 ? 0 : max;
        el.scrollTo({ left: ar ? -next : next, behavior: 'smooth' });
      });
    }, 1100);
    return () => window.clearInterval(iv);
  }, [ar]);
  const pad = mob ? 16 : w < 1000 ? 24 : 120;
  const t = (a: string, e: string) => (ar ? a : e);
  const ttl = (id: string, a: string, e: string) => (ar ? hs[id]?.titleAr?.trim() || a : hs[id]?.titleEn?.trim() || e);
  const secs0 = SECS(w).filter((s) => hs[s.id]?.visible !== false);
  const secs = order.length ? [...secs0].sort((a, b) => { const ia = order.indexOf(a.id), ib = order.indexOf(b.id); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); }) : secs0;
  let y = top + 20;
  return (
    <div style={flow ? { position: 'relative', width: '100%', direction: ar ? 'rtl' : 'ltr', fontFamily: 'Cairo, Inter, sans-serif' } : { position: 'absolute', left: 0, top: 0, width: w, height: 0, zIndex: 2, direction: ar ? 'rtl' : 'ltr', fontFamily: 'Cairo, Inter, sans-serif' }}>
      {secs.map((s) => {
        const at = y; y += s.h;
        const box0: React.CSSProperties = flow ? (mob ? { position: 'relative', width: 'calc(100% - 32px)', marginInline: 16, marginBottom: 20, boxSizing: 'border-box', ...(['row', 'look', 'trust', 'suppliers', 'regions'].includes(s.kind) ? {} : { height: s.h - 16 }) } : { position: 'relative', width: '100%', height: s.h - 16, marginBottom: 16, overflow: 'hidden', boxSizing: 'border-box' }) : { position: 'absolute', top: at, left: pad, width: w - pad * 2, height: s.h - 16, overflow: 'hidden', boxSizing: 'border-box' };
        const hv = hs[s.id]; const hexOk = (c?: string) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : undefined);
        const box: React.CSSProperties = { ...box0, ...(hexOk(hv?.accent) ? { ['--acc' as string]: hexOk(hv?.accent) } : {}), ...(hexOk(hv?.bgColor) ? { background: hexOk(hv?.bgColor), borderRadius: 18, padding: mob ? 14 : 20, boxSizing: 'border-box' as const } : {}) };
        if (s.kind === 'look') {
          const pills = CATEGORIES.flatMap((c) => c.subs.slice(0, 2).map((sb) => ({ c, sb })));
          const cards = Array.from({ length: 6 }, (_, i) => pills.slice(i * 4, i * 4 + 4)).filter((g) => g.length);
          return (
            <section key={s.id} style={box} data-sec="look">
              <Head lang={lang} title={t('قد تبحث عن', 'You may be looking for')} />
              <div className="hs-slider" style={{ display: 'flex', gap: 14, overflowX: 'auto', scrollbarWidth: 'none', scrollSnapType: 'x proximity', WebkitOverflowScrolling: 'touch' }}>
                {cards.map((g, i) => (
                  <div key={i} style={{ flex: `0 0 ${mob ? 250 : 290}px`, scrollSnapAlign: 'start', background: 'linear-gradient(180deg,#F8EBDD,#F4EFEA)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 10, boxSizing: 'border-box' }}>
                    
                    {g.map(({ c, sb }) => (
                      <Link key={c.slug + sb.en} to={catUrl(lang, c.slug)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, background: '#fff', borderRadius: 999, padding: '6px 8px 6px 16px', paddingInlineStart: 16, paddingInlineEnd: 8, textDecoration: 'none', color: INK, fontWeight: 600, fontSize: 14.5, minHeight: 44, boxSizing: 'border-box' }}>
                        <span>{ar ? sb.ar : sb.en}</span>
                        <img alt="" src={catSrc(c.img)} style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', flex: '0 0 auto' }} />
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          );
        }
        if (s.kind === 'close') return <section key={s.id} style={box} data-sec="close"><CloseBanner lang={lang} w={w} /></section>;
        if (s.kind === 'people') return <section key={s.id} style={box} data-sec="people"><PeopleBanner lang={lang} w={w} /></section>;
        if (s.kind === 'app') return null; // Exeu is web-only: no app download banner
        if (s.kind === 'row') return <section key={s.id} style={box} data-sec={s.id}><Row sec={{ ...s, ar: ttl(s.id, s.ar, s.en), en: hs[s.id]?.titleEn?.trim() || s.en }} lang={lang} cats={cats} w={w} all={all} count={hs[s.id]?.count ?? 16} /></section>;
        if (s.kind === 'rfq') return (
          <section key={s.id} style={{ ...box, background: `linear-gradient(120deg, ${NAVY}, #164a7e)`, borderRadius: 18, color: '#fff', padding: mob ? 20 : '28px 36px', display: 'flex', flexDirection: mob ? 'column' : 'row', alignItems: mob ? 'flex-start' : 'center', justifyContent: 'space-between', gap: 14 }} data-sec="rfq">
            <div><div style={{ fontSize: mob ? 20 : 26, fontWeight: 800 }}>{t('اطلب عرض سعر واحصل على عروض من موردين موثّقين', 'Post one request, get quotes from verified suppliers')}</div><div style={{ opacity: 0.85, marginTop: 6, fontSize: 14 }}>{t('أخبرنا بما تحتاج وسيصلك أكثر من عرض خلال 24 ساعة.', 'Tell us what you need and receive multiple offers within 24 hours.')}</div></div>
            <Link to={`/${lang}/rfq`} style={{ background: ORANGE, color: '#fff', textDecoration: 'none', padding: '12px 26px', borderRadius: 12, fontWeight: 800, whiteSpace: 'nowrap' }}>{t('اطلب عرض سعر', 'Request a quote')}</Link>
          </section>
        );
        if (s.kind === 'trust') {
          const ICON = ['M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3zM8.5 12l2.5 2.5L16 9.5', 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z', 'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.6 1.6 0 100-3.2A1.6 1.6 0 007 19zM17 19a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2z', 'M9 12l2 2 4-4M12 3a9 9 0 100 18 9 9 0 000-18z'];
          const COL = ['#C0922B', '#E3BC5B', '#1C5BB5', '#16A34A'];
          const items = [[t('دفع محمي', 'Protected payment'), t('أموالك محفوظة حتى تستلم الطلب.', 'Your money is held until you receive the order.')], [t('جودة مضمونة', 'Quality guaranteed'), t('استرداد إذا لم يطابق الطلب المواصفات.', 'Refund if the order does not match specs.')], [t('شحن في الموعد', 'On-time shipping'), t('تعويض عند التأخير عن الموعد المتفق.', 'Compensation for delays past the agreed date.')], [t('موردون موثّقون', 'Verified suppliers'), t('مراجعة السجل التجاري والمصنع.', 'Business registration and factory checks.')]];
          return (
            <section key={s.id} style={box} data-sec="trust">
              <style>{'@keyframes taUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes taPulse{0%,100%{box-shadow:0 0 0 0 rgba(192,146,43,.28)}50%{box-shadow:0 0 0 9px rgba(192,146,43,0)}}.ta-card{transition:transform .25s,box-shadow .25s}.ta-card:hover{transform:translateY(-4px);box-shadow:0 10px 24px rgba(15,42,71,.12)}@media (prefers-reduced-motion:reduce){.ta-card,.ta-ic{animation:none!important}}'}</style>
              <Head lang={lang} title={ttl('trust', 'ضمان التجارة', 'Trade Assurance')} more="trade-assurance" />
              <div className="hs-slider" style={{ display: mob ? 'flex' : 'grid', gridTemplateColumns: w < 1000 ? '1fr 1fr' : 'repeat(4, 1fr)', gap: 12, overflowX: mob ? 'auto' : 'visible', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch', paddingBottom: 4 }}>
                {items.map(([a, b], i) => (
                  <div key={a} className="ta-card" style={{ flex: mob ? '0 0 78%' : undefined, scrollSnapAlign: 'start', background: `linear-gradient(160deg,#fff,${COL[i]}12)`, border: `1px solid ${LINE}`, borderRadius: 16, padding: 16, minHeight: 112, display: 'flex', gap: 14, alignItems: 'flex-start', animation: `taUp .6s ${i * 0.1}s both`, boxSizing: 'border-box' }}>
                    <div className="ta-ic" style={{ flex: '0 0 auto', width: 48, height: 48, borderRadius: 14, background: `${COL[i]}1F`, display: 'grid', placeItems: 'center', animation: `taPulse 3s ${i * 0.4}s infinite` }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={COL[i]} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[i]} /></svg></div>
                    <div><div style={{ fontWeight: 800, color: INK, fontSize: 16 }}>{a}</div><div style={{ color: MUTED, fontSize: 13.5, marginTop: 6, lineHeight: 1.6 }}>{b}</div></div>
                  </div>
                ))}
              </div>
            </section>
          );
        }
        if (s.kind === 'suppliers') return (
          <section key={s.id} style={box} data-sec="suppliers">
            <Head lang={lang} title={ttl('sup', 'مصانع وموردون موثّقون', 'Verified factories & suppliers')} more="supplier-search" />
            <div className="hs-slider" style={{ display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', paddingBottom: 6 }}>
              {sups.length === 0 && [0, 1, 2].map((i) => <div key={'ss' + i} className="sk" style={{ flex: `0 0 ${mob ? 270 : 290}px`, height: 150, borderRadius: 16 }}><style>{SK_CSS}</style></div>)}
              {sups.slice(0, hs.sup?.count ?? 10).map((sp, i) => (
                <div key={sp.id} className="ta-card" style={{ flex: `0 0 ${mob ? 270 : 290}px`, scrollSnapAlign: 'start', background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 16, boxSizing: 'border-box' }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: i % 2 ? '#FDE8DC' : '#E4EEF8', display: 'grid', placeItems: 'center', fontWeight: 800, color: NAVY, fontSize: 20 }}>{(ar ? sp.companyNameAr : sp.companyNameEn).charAt(0)}</div>
                    <div><div style={{ fontWeight: 800, fontSize: 15, color: INK }}>{ar ? sp.companyNameAr : sp.companyNameEn}</div><div style={{ color: MUTED, fontSize: 12.5 }}>{sp.city ?? t('مصر', 'Egypt')} · ★ {Number(sp.rating).toFixed(1)}</div></div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, margin: '10px 0', flexWrap: 'wrap' }}>
                    {sp.verified && <span style={{ background: '#E4EEF8', color: '#1C5BB5', borderRadius: 99, padding: '2px 10px', fontWeight: 700, fontSize: 12 }}>✓ {t('موثّق', 'Verified')}</span>}
                    {sp.audited && <span style={{ background: '#FFF3DC', color: '#9A6A00', borderRadius: 99, padding: '2px 10px', fontWeight: 700, fontSize: 12 }}>{t('مُراجَع', 'Audited')}</span>}
                    <span style={{ color: MUTED, fontSize: 12 }}>{t(`${sp.yearsInBusiness} سنة`, `${sp.yearsInBusiness} yrs`)}</span>
                  </div>
                  <div style={{ color: '#2B3A52', fontSize: 13, lineHeight: 1.6, minHeight: 42 }}>{((all ?? []).filter((x) => (x as unknown as { supplierId?: number }).supplierId === sp.id).slice(0, 3).map((x) => (ar ? x.titleAr : x.titleEn)).join(' · ')) || t('منتجات متنوعة', 'Various products')}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <Link to={`/${lang}/supplier-profile?id=${sp.id}`} style={{ flex: 1, textAlign: 'center', background: ORANGE, color: '#fff', borderRadius: 10, padding: '10px 6px', fontWeight: 800, fontSize: 13.5, textDecoration: 'none' }}>{t('عرض الملف', 'View profile')}</Link>
                    <Link to={`/${lang}/messenger`} style={{ flex: 1, textAlign: 'center', border: `1.5px solid ${NAVY}`, color: NAVY, borderRadius: 10, padding: '9px 6px', fontWeight: 800, fontSize: 13.5, textDecoration: 'none' }}>{t('تواصل', 'Contact')}</Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
        const regions: [string, string, string][] = [['القاهرة الكبرى', 'Greater Cairo', 'cairo'], ['الإسكندرية', 'Alexandria', 'alexandria'], ['المنصورة والدلتا', 'Mansoura & Delta', 'delta'], ['دمياط', 'Damietta', 'damietta'], ['العاشر من رمضان', '10th of Ramadan', 'ramadan'], ['أسوان', 'Aswan', 'aswan']];
        return (
          <section key={s.id} style={box} data-sec="regions">
            <Head lang={lang} title={ttl('reg', 'التوريد حسب المنطقة', 'Regional sourcing')} />
            <div className="hs-slider" style={{ display: mob ? 'flex' : 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 14, overflowX: mob ? 'auto' : 'visible', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', paddingBottom: 6 }}>
              {regions.map(([a, e, k], i) => {
                const col = ['#C0922B', '#1C5BB5', '#16A34A', '#9333EA', '#E3BC5B', '#0E9AA7'][i % 6];
                const kw: Record<string, RegExp> = { cairo: /cairo|giza|القاهرة|الجيزة/i, alexandria: /alex|الإسكندرية/i, delta: /mansoura|delta|المنصورة|الدلتا|المحلة|mahalla|tanta|طنطا/i, damietta: /damietta|دمياط/i, ramadan: /ramadan|رمضان/i, aswan: /aswan|أسوان/i };
                const cnt = allSups.filter((x) => kw[k].test(x.city ?? '')).length;
                return (
                  <Link key={k} className="ta-card" to={`/${lang}/region-suppliers?region=${k}`} style={{ flex: `0 0 ${mob ? 200 : 190}px`, scrollSnapAlign: 'start', background: `linear-gradient(150deg,#fff,${col}26)`, border: `1px solid ${col}33`, borderTop: `4px solid ${col}`, borderRadius: 16, padding: 18, textDecoration: 'none', color: INK, boxSizing: 'border-box', minHeight: 140, boxShadow: '0 2px 10px rgba(15,42,71,.06)' }}>
                    <div style={{ width: 44, height: 44, borderRadius: 14, background: `${col}22`, display: 'grid', placeItems: 'center' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.800-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg></div>
                    <div style={{ fontWeight: 800, fontSize: 16, marginTop: 12 }}>{ar ? a : e}</div>
                    <div style={{ color: MUTED, fontSize: 13, marginTop: 4 }}>{cnt > 0 ? t(`${cnt} مورد موثّق`, `${cnt} verified suppliers`) : t('اعرض الموردين', 'Browse suppliers')} ›</div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
