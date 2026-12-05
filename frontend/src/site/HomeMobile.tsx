import { ProductThumb } from './ProductThumb';
import { FavButton } from './favs';
import { catPhoto } from './ProductThumb';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { CATEGORIES, catUrl } from './data';
import { CatMarquee } from './CatStrip';
import { addToCart } from './Shop';
import { egp } from './money';
import type { Prod, Cat } from './pages';
import { NewYear } from './NewYear';
import { useNewYear, nyActive } from './siteContent';
import { TitleLine } from './HomeDesktop';
import type { HomeRects } from '../design/extraLinks';

type Lang = 'ar' | 'en';
const NAVY = '#0B2F62', ORANGE = '#C0922B', INK = '#0A2A5E', MUTED = '#6B7A90', LINE = '#E6EAF0';
const BG = '#f4f6f9';

/** Wide slider: swipeable, snaps, grid of `rows` rows scrolling sideways. */
export function Slider({ y, h, rows, dir, children }: { y: number; h: number; rows: number; dir: 'ltr' | 'rtl'; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return; let hold = 0;
    const stop = () => { hold = Date.now() + 6000; };
    el.addEventListener('touchstart', stop, { passive: true }); el.addEventListener('pointerdown', stop, { passive: true }); el.addEventListener('wheel', stop, { passive: true });
    const iv = window.setInterval(() => {
      if (!AUTOPLAY) return;
      if (Date.now() < hold || document.hidden) return;
      const kid = el.firstElementChild?.firstElementChild as HTMLElement | null; if (!kid) return;
      const max = el.scrollWidth - el.clientWidth; if (max < 8) return;
      const abs = Math.abs(el.scrollLeft); let next = abs + kid.offsetWidth + 10; if (next >= max - 6) next = abs >= max - 6 ? 0 : max;
      el.scrollTo({ left: dir === 'rtl' ? -next : next, behavior: 'smooth' });
    }, 2200 + Math.round(y % 7) * 90);
    return () => window.clearInterval(iv);
  }, [dir, y]);
  return (
    <div ref={ref} className="fade-x" style={{ position: 'absolute', left: 0, top: y, width: 390, height: h, background: BG, zIndex: 2, direction: dir, overflowX: 'auto', overflowY: 'hidden', scrollSnapType: 'x proximity', scrollbarWidth: 'none', padding: '0 16px', boxSizing: 'border-box' }}>
      <div style={{ display: 'grid', gridAutoFlow: 'column', gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`, gridAutoColumns: 'min-content', gap: 10, height: '100%', paddingInline: 0, width: 'max-content' }}>{children}</div>
    </div>
  );
}

function TopCard({ p, lang, cats }: { p: Prod; lang: Lang; cats: Cat[] }) {
  const en = lang === 'en'; const nav = useNavigate();
  const slug = cats.find((c) => c.id === p.categoryId)?.slug;
  const service = slug === 'services';
  const img = p.imageUrl || catPhoto(CATEGORIES.find((c) => c.slug === slug)?.img ?? 'materials', typeof p.id === 'number' ? p.id : 0);
  const to = `/${lang}/product-detail?id=${p.id}`;
  return (
    <div style={{ width: 160, height: '100%', boxSizing: 'border-box', scrollSnapAlign: 'start', background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, overflow: 'hidden', display: 'flex', flexDirection: 'column', fontFamily: 'Cairo, Inter, sans-serif', color: INK, position: 'relative' }}>
      <FavButton p={p} lang={lang} size={28} />
      <Link to={to} style={{ flex: '1 1 0', minHeight: 90, display: 'block', background: BG }}>
        <ProductThumb imageUrl={p.imageUrl} slug={slug} lang={lang} title={en ? p.titleEn : p.titleAr} seed={typeof p.id === "number" ? p.id : undefined} />
      </Link>
      <div style={{ padding: '8px 9px 9px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Link to={to} style={{ textDecoration: 'none', color: INK, fontWeight: 700, fontSize: 12.5, lineHeight: 1.4, height: 35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{en ? p.titleEn : p.titleAr}</Link>
        <div style={{ color: ORANGE, fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap' }}>{egp(p.priceMin, lang)}</div>
        <button onClick={() => { void addToCart(p.id, 1, lang, nav); }} style={{ marginTop: 4, padding: '6px 6px', border: `1.5px solid ${ORANGE}`, background: '#fff', color: ORANGE, borderRadius: 9, fontWeight: 800, fontSize: 12.5, cursor: 'pointer', fontFamily: 'inherit' }}>{en ? 'Add to cart' : 'أضف للسلة'}</button>
      </div>
    </div>
  );
}

const AUTOPLAY = true as boolean;
export type Sup = { id: number; companyNameEn: string; companyNameAr: string; city?: string; verified: boolean; audited: boolean; rating: number; yearsInBusiness: number };
export function SupCard({ sp, lang, cover, i, n, prods, cw = 250, ch = 112, rowH }: { cw?: number; ch?: number; rowH?: number; sp: Sup; lang: Lang; cover: string; i: number; n: number; prods: string }) {
  const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  return (
    <div style={{ width: cw, height: rowH ?? '100%', maxHeight: rowH, boxSizing: 'border-box', scrollSnapAlign: 'start', background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column', fontFamily: 'Cairo, Inter, sans-serif', color: INK }}>
      <Link to={`/${lang}/supplier-profile?id=${sp.id}`} style={{ position: 'relative', flex: `0 0 ${ch}px`, height: ch, maxHeight: ch, display: "block", minHeight: 0 }}>
        <img alt="" src={cover} loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        <div style={{ position: 'absolute', insetInlineStart: 12, bottom: -22, width: 46, height: 46, borderRadius: 12, background: i % 2 ? '#FDE8DC' : '#E4EEF8', border: '3px solid #fff', display: 'grid', placeItems: 'center', fontWeight: 800, color: NAVY, fontSize: 20 }}>{(en ? sp.companyNameEn : sp.companyNameAr).charAt(0)}</div>
        <span style={{ position: 'absolute', insetInlineEnd: 8, top: 8, background: 'rgba(10,50,112,.85)', color: '#fff', borderRadius: 99, padding: '2px 9px', fontSize: 11.5, fontWeight: 700 }}>{i + 1}/{n}</span>
      </Link>
      <div style={{ padding: "26px 12px 12px", display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
        <Link to={`/${lang}/supplier-profile?id=${sp.id}`} style={{ textDecoration: 'none', color: INK, fontWeight: 800, fontSize: 15 }}>{en ? sp.companyNameEn : sp.companyNameAr}</Link>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {sp.verified && <span style={{ background: '#E4EEF8', color: '#1C5BB5', borderRadius: 99, padding: '1px 9px', fontWeight: 700, fontSize: 11.5 }}>✓ {t('موثّق', 'Verified')}</span>}
          {sp.audited && <span style={{ background: '#FFF3DC', color: '#9A6A00', borderRadius: 99, padding: '1px 9px', fontWeight: 700, fontSize: 11.5 }}>{t('مُراجَع', 'Audited')}</span>}
        </div>
        <div style={{ color: MUTED, fontSize: 12.5 }}>{sp.city ?? t('مصر', 'Egypt')} · {t(`${sp.yearsInBusiness} سنة`, `${sp.yearsInBusiness} yrs`)} · <span style={{ color: '#E3BC5B' }}>★</span> {Number(sp.rating).toFixed(1)}</div>
        <div style={{ color: '#2B3A52', fontSize: 12.5, lineHeight: 1.6, maxHeight: rowH && rowH < 400 ? 20 : 40, overflow: 'hidden', whiteSpace: rowH && rowH < 400 ? 'nowrap' : undefined, textOverflow: 'ellipsis' }}>{prods || t('منتجات متنوعة', 'Various products')}</div>
        <div style={{ color: '#16A34A', fontSize: 12, fontWeight: 700 }}>{t('التسليم في الموعد 98% · الرد < 6 ساعات', 'On-time delivery 98% · Reply < 6h')}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
          <Link to={`/${lang}/supplier-profile?id=${sp.id}`} style={{ flex: 1, textAlign: 'center', background: ORANGE, color: '#fff', borderRadius: 10, padding: '8px 4px', fontWeight: 800, fontSize: 13, textDecoration: 'none' }}>{t('عرض الملف', 'View profile')}</Link>
          <Link to={`/${lang}/messenger`} style={{ flex: 1, textAlign: 'center', border: `1.5px solid ${NAVY}`, color: NAVY, borderRadius: 10, padding: '7px 4px', fontWeight: 800, fontSize: 13, textDecoration: 'none' }}>{t('تواصل', 'Contact')}</Link>
        </div>
      </div>
    </div>
  );
}

export type MobFlow = { startY: number; band: (a: number, b: number) => React.ReactNode; footY: number; total: number; tail: React.ReactNode };
export function HomeMobileSections({ lang, rects, flow, cnt }: { lang: Lang; rects: HomeRects; flow?: MobFlow; cnt?: { top: number; verified: number; industry: number } }) {
  const nyCfg = useNewYear();
  const [hs, setHs] = useState<Record<string, { visible: boolean; count: number }>>({});
  useEffect(() => { if (!flow) return; api<{ homeSections?: { id: string; visible: boolean; count: number }[] }>('/app/config').then((r) => { const m: Record<string, { visible: boolean; count: number }> = {}; (r.homeSections ?? []).forEach((x) => { m[x.id] = { visible: x.visible, count: x.count }; }); setHs(m); }).catch(() => undefined); }, []);
  if (flow) {
    const on = (id: string) => hs[id]?.visible !== false;
    const cnt = (id: string, d: number) => (hs[id] && hs[id].count > 0 ? hs[id].count : d);
    const ID: Record<string, string> = { cat: 'cats', top: 'top', ind: 'industry', ver: 'verified' };
    const keys = (['cat', 'top', 'ind', 'ver'] as const).filter((k) => rects[k]).sort((a, b) => rects[a]!.y - rects[b]!.y);
    const out: React.ReactNode[] = [];
    const t0 = rects.cat?.t?.y ?? 423; const heroEnd = Math.min(316, t0 - 107); const quickEnd = t0 - 10;
    if (on('hero')) out.push(<div key="bhero">{flow.band(flow.startY, heroEnd)}</div>);
    if (on('quick')) out.push(<div key="bquick">{flow.band(heroEnd, quickEnd)}</div>);
    let cur = quickEnd;
    for (const k of keys) {
      const r = rects[k]!; const h = k === 'ver' ? 362 : k === 'ind' ? Math.min(290, r.h) + 28 : k === 'cat' ? Math.min(r.h, 124) : r.h;
      if (on(ID[k])) {
        out.push(<div key={'b' + k}>{flow.band(cur, r.y)}</div>);
        out.push(<div key={k} data-flow={k} style={{ position: 'relative', width: 390, height: h, background: BG }}><HomeMobileSections lang={lang} cnt={{ top: cnt('top', 12), verified: cnt('verified', 10), industry: cnt('industry', 99) }} rects={{ [k]: { y: k === 'ind' ? 14 - Math.max(0, (r.h - 290) / 2) : 0, h: k === 'ver' ? 362 : k === 'cat' ? Math.min(r.h, 124) : r.h } }} /></div>);
      }
      cur = r.y + r.h;
      if (k === 'cat' && nyActive(nyCfg)) out.push(<div key="ny27" style={{ position: 'relative', width: 390, padding: '6px 12px 14px', boxSizing: 'border-box', background: BG }}><NewYear lang={lang} w={366} h={188} /></div>);
    }
    if (on('rfqform')) out.push(<div key="bend">{flow.band(cur, flow.footY)}</div>);
    out.push(<div key="tail" style={{ position: 'relative', width: 390, background: '#fff' }}>{flow.tail}</div>);
    out.push(<div key="foot">{flow.band(flow.footY, flow.total)}</div>);
    return <>{out}</>;
  }
  const en = lang === 'en';
  const [sups, setSups] = useState<Sup[]>([]);
  const [items, setItems] = useState<Prod[]>([]); const [cats, setCats] = useState<Cat[]>([]);
  useEffect(() => {
    api<{ items: Prod[] }>('/products?pageSize=30').then((r) => setItems([...r.items].sort((a, b) => (b.sold ?? 0) - (a.sold ?? 0)).slice(0, 30))).catch(() => undefined);
    api<Cat[]>('/categories').then(setCats).catch(() => undefined);
    api<Sup[]>('/suppliers?verified=true').then((r) => setSups(r.slice(0, 40))).catch(() => undefined);
  }, []);
  return (
    <>
      
      {rects.cat && <CatMarquee lang={lang} y={rects.cat.y} h={rects.cat.h} />}
      {rects.top && items.length > 0 && <Slider y={rects.top.y} h={rects.top.h} rows={2} dir={en ? 'ltr' : 'rtl'}>{items.slice(0, cnt?.top ?? 12).map((p) => <TopCard key={p.id} p={p} lang={lang} cats={cats} />)}</Slider>}
      {rects.ver && sups.length > 0 && (() => { const H = Math.min(640, Math.max(300, rects.ver.h - 2)); const two = H >= 520; const rowH = two ? Math.floor((H - 10) / 2) : H; const ch = Math.min(150, Math.max(90, rowH - 222)); return (
        <Slider y={rects.ver.y} h={H} rows={two ? 2 : 1} dir={en ? 'ltr' : 'rtl'}>
          {sups.slice(0, cnt?.verified ?? 10).map((sp, i) => { const pr = items.slice(0, 12).find((x) => (x as unknown as { supplierId?: number }).supplierId === sp.id && x.imageUrl); const cover = pr?.imageUrl || catPhoto(CATEGORIES[(i * 3) % CATEGORIES.length].img, i); const prods = items.slice(0, 12).filter((x) => (x as unknown as { supplierId?: number }).supplierId === sp.id).slice(0, 3).map((x) => (en ? x.titleEn : x.titleAr)).join(' · '); return <SupCard key={sp.id} sp={sp} lang={lang} cover={cover} i={i} n={sups.length} prods={prods} ch={ch} rowH={rowH} />; })}
        </Slider>); })()}
      {rects.ind && (
        <Slider y={rects.ind.y + Math.max(0, (rects.ind.h - 290) / 2)} h={Math.min(290, rects.ind.h)} rows={1} dir={en ? 'ltr' : 'rtl'}>
          {CATEGORIES.slice(0, cnt?.industry ?? 99).map((c) => (
            <Link key={c.slug} to={catUrl(lang, c.slug)} style={{ width: 190, height: '100%', scrollSnapAlign: 'start', borderRadius: 14, overflow: 'hidden', position: 'relative', display: 'block', textDecoration: 'none', boxShadow: '0 2px 8px rgba(20,33,61,.1)' }}>
              <img alt="" src={catPhoto(c.img, c.slug.length)} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '10px 10px', background: 'linear-gradient(0deg,rgba(10,50,112,.92),rgba(10,50,112,0))', color: '#fff', fontWeight: 800, fontSize: 14, fontFamily: 'Cairo, Inter, sans-serif', textAlign: en ? 'left' : 'right', direction: en ? 'ltr' : 'rtl' }}>{en ? c.en : c.ar}</span>
            </Link>
          ))}
        </Slider>
      )}
    </>
  );
}
