import { nodesOf } from '../design/anchors';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { SceneView } from '../design/SceneView';
import { ARABIC_ONLY } from '../config';
import { loadScene, manifest, pathFor, pickScene } from '../design/scenes';
import type { Lang, Scene } from '../design/types';
import { useViewportWidth } from '../lib/useViewportWidth';
import { useWidgets } from '../design/widgets';
import { api, getSession, setSession, ensureGuest, dashboardSlug, type SessionUser } from '../lib/api';
import { ROUTE_PREFIX, signedInCard, splitTabBar, withExtraLinks } from '../design/extraLinks';
import { categoryIcons } from '../design/categoryIcons';
import { boundData, useBindings } from '../design/bindings';
import { ActionModal, exportCsv } from './Modals';
import { rowAction } from '../lib/rowActions';
import { MegaMenu, SiteMenu } from '../site/menus';
import { HeaderSearch } from '../site/HeaderSearch';
import { Ticker, TICKER_H } from '../site/Ticker';
import { HomeBanners } from '../site/HomeBanners';
import { useSiteContent, usePagesIndex, pageGone } from '../site/siteContent';
import { PageUnavailable } from '../site/Articles';
import { CatStrip, STRIP_H } from '../site/CatStrip';
import { PhoneTabBar } from '../site/PhoneTabBar';
import { TabBadge, AdminMsgPill } from '../site/TabBadge';
import { HomeSections } from '../site/HomeSections';
import { NewYear } from '../site/NewYear';
import { useNewYear, nyActive } from '../site/siteContent';
import { HomeMobileSections } from '../site/HomeMobile';
import { HomeDesktopSections } from '../site/HomeDesktop';
import { SideCats } from '../site/SideCats';
import { HeadingLines } from '../site/HeadingLines';
import { ProductModal, SupplierGuideButton, useSupplierStatus } from '../site/SupplierExtras';
import { GoogleModal, ForgotModal, ChangePasswordButton, SignUpBlock } from '../site/AuthExtras';
import { FOOT_Y, catRectOf, NAV_RE, sliceScene } from '../design/extraLinks';
import { ServicesBar } from '../site/ServicesBar';
import { MobileHeader } from '../site/MobileHeader';

/** Dashboard pages need a signed-in user of the matching role. */
function requiredRole(slug?: string): 'Buyer' | 'Supplier' | 'Admin' | null {
  if (!slug) return null;
  if (slug.startsWith('buyer-')) return 'Buyer';
  if (slug.startsWith('supplier-') && slug !== 'supplier-search' && slug !== 'supplier-storefront') return 'Supplier';
  if (slug.startsWith('admin-')) return 'Admin';
  return null;
}

/** The Figma bottom bar carries near-white labels (unreadable on the white bar). Recolour the labels: muted grey, the Home label orange. */
const fixBarText = (el: HTMLDivElement | null) => { if (!el) return; el.querySelectorAll<HTMLElement>('div').forEach((d) => { if (d.children.length || !d.textContent || !d.style.fontSize) return; const home = /^[\u200f\u200e]*(الرئيسية|Home)[\u200f\u200e]*$/.test(d.textContent.trim()); d.style.color = home ? '#C0922B' : '#6B7A90'; }); };
const sliceCache = new WeakMap<object, Map<string, ReturnType<typeof sliceScene>>>();
const sliceOf = (sc: Parameters<typeof sliceScene>[0], a: number, b: number) => { let m = sliceCache.get(sc); if (!m) { m = new Map(); sliceCache.set(sc, m); } const k = a + ':' + b; let r = m.get(k); if (!r) { r = sliceScene(sc, a, b); m.set(k, r); } return r; };
/** Phone home flow: children lay out in normal flow at design width; the box takes their measured height. */
function FlowScale({ fit, w, top, children }: { fit: number; w: number; top: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null); const [h, setH] = useState(0);
  useLayoutEffect(() => { const el = ref.current; if (!el) return; const f = () => setH(el.offsetHeight); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  return <><div aria-hidden style={{ height: top }} /><div data-testid="home-flow" style={{ position: 'relative', width: w * fit, height: h * fit, overflow: 'hidden' }}><div ref={ref} style={{ transform: `scale(${fit})`, transformOrigin: '0 0', width: w, direction: 'ltr', position: 'absolute', left: 0, top: 0 }}>{children}</div></div></>;
}
export default function DesignPage() {
  const { lang, slug } = useParams();
  if (ARABIC_ONLY && lang !== 'ar') return <Navigate to={`/ar/${slug}`} replace />;
  return <DesignPageInner />;
}

const MSGS = { ar: { login: 'سجّل الدخول أولاً لإكمال الطلب.', empty: 'السلة فارغة. أضف منتجًا أولاً.', fail: 'تعذّر تنفيذ الطلب، حاول مرة أخرى.' }, en: { login: 'Please sign in first to continue.', empty: 'Your cart is empty. Add a product first.', fail: 'Could not complete the request, please try again.' } };

function DesignPageInner() {
  const nyCfg = useNewYear();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false); const [menuHs, setMenuHs] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useEffect(() => { document.body.classList.toggle('cat-open', menu); return () => document.body.classList.remove('cat-open'); }, [menu]);
  useEffect(() => { const h = (e: Event) => setModal((e as CustomEvent<string>).detail); window.addEventListener('exeu-open-modal', h); if (new URLSearchParams(window.location.search).get('add') === '1' && getSession()?.user.role === 'Supplier') setModal('product'); return () => window.removeEventListener('exeu-open-modal', h); }, []);
  const supOnb = useSupplierStatus(/^supplier-/.test(useParams().slug ?? '') && getSession()?.user.role === 'Supplier');
  const [reg, setReg] = useState(() => /[?&]signup=/.test(window.location.search)); const [regRole, setRegRole] = useState('Buyer'); const [regType] = useState(() => (/[?&]signup=importer/.test(window.location.search) ? 'importer' : 'buyer')); const [gm, setGm] = useState(false); const [fg, setFg] = useState(false);
  const [modal, setModal] = useState<string | null>(null);
  const lg: Lang = useParams().lang === 'en' ? 'en' : 'ar';
  const M = MSGS[lg];
  const [scrollY, setScrollY] = useState(0);
  useEffect(() => { const f = () => setScrollY(Math.max(0, window.scrollY)); f(); const ev = ['scroll', 'resize', 'pageshow', 'touchend']; ev.forEach((e) => window.addEventListener(e, f, { passive: true })); return () => ev.forEach((e) => window.removeEventListener(e, f)); }, []);
  const runAction = async (spec: string) => {
    const [act, ...args] = spec.split('|')[0].split(':');
    const dest = spec.split('|')[1];
    if (act === 'menu') { setMenu(true); return; }
    if (act === 'register') { setRegRole('Buyer'); setReg(true); return; }
    if (act === 'forgot') { setFg(true); return; }
    if (act === 'google') { setGm(true); return; }
    if (act === 'account') { const r = getSession()?.user.role; navigate(`/${lg}/` + (r === 'Supplier' ? 'supplier-dashboard' : r === 'Admin' ? 'admin-dashboard' : r ? 'buyer-dashboard' : 'welcome')); return; }
    if (!getSession() && (act === 'cart' || act === 'checkout')) await ensureGuest();
    if (!getSession()) { window.alert(M.login); navigate(`/${lg}/sign-in`); return; }
    try {
      if (act === 'modal') { setModal(args[0]); return; }
      else if (act === 'export') { await exportCsv(args[0] || slug || '', lg); return; }
      else if (act === 'row') { if (await rowAction(args[0], Number(args[1]), lg)) window.location.reload(); return; }
      if (act === 'contact') {
        const pid = Number(new URLSearchParams(window.location.search).get('id'));
        const pr = boundData.product as { supplier?: { id: number } } | undefined;
        if (!pid || !pr?.supplier?.id) { navigate(`/${lg}/buyer-messages`); return; }
        const body = window.prompt(lg === 'en' ? 'Write your message to the supplier:' : 'اكتب رسالتك للمورد:');
        if (!body?.trim()) return;
        await api('/buyer/messages', { method: 'POST', body: { supplierId: pr.supplier.id, body: body.trim() } });
        navigate(`/${lg}/buyer-messages`); return;
      }
      if (act === 'cart') {
        const pid = Number(new URLSearchParams(window.location.search).get('id')) || Number(args[0]) || 1;
        const pm = (boundData.product as { product?: { moq: number } } | undefined)?.product?.moq;
        await api('/buyer/cart', { method: 'POST', body: { productId: pid, quantity: Number(args[1]) || 1 } });
      }
      else if (act === 'checkout') await api('/buyer/checkout', { method: 'POST', body: {} });
      if (dest && dest !== '#') navigate(dest);
    } catch (e) {
      const msg = String((e as Error).message ?? '');
      window.alert(/empty|فارغة/i.test(msg) ? M.empty : msg && !/^\d+$/.test(msg) ? msg : M.fail);
    }
  };
  const { lang, slug } = useParams();
  const width = useViewportWidth();
  const l: Lang = ARABIC_ONLY ? 'ar' : lang === 'en' ? 'en' : 'ar';
  const ref = slug ? pickScene(slug, l, width) : undefined;
  const [scene, setScene] = useState<{ key: string; data: Scene } | null>(null);

  useEffect(() => {
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
    const title = slug ? manifest.pages[slug]?.title : undefined;
    document.title = `${title ?? ''} | ${l === 'ar' ? 'إكسيو' : 'Exeu'}`;
  }, [l, slug]);

  useEffect(() => {
    if (!ref) return;
    let live = true;
    loadScene(ref.key).then((data) => live && setScene({ key: ref.key, data }));
    return () => { live = false; };
  }, [ref?.key]);

  const widgets = useWidgets(slug ?? '', l, scene?.key === ref?.key ? scene!.data : null);
  const device = ref ? (ref.key.split('-')[1] ?? 'd').toUpperCase() : 'D';
  const overrides = useBindings(slug ?? '', l, scene?.key === ref?.key ? scene!.data : null, device);
  const site = useSiteContent();
  const pgs = usePagesIndex();
  const need = requiredRole(slug);
  const session = getSession();
  const ADMIN_MAP: Record<string, string> = { 'admin-dashboard': 'overview', 'admin-suppliers': 'suppliers', 'admin-buyers': 'buyers', 'admin-verification-queue': 'verifications', 'admin-products-review': 'products', 'admin-orders-disputes': 'orders', 'admin-rfq-moderation': 'rfqs', 'admin-payouts': 'orders', 'admin-settings': 'settings' };
  if (session?.user.role === 'Admin' && /^admin-/.test(slug ?? '')) return <Navigate to={`/${l}/admin-console/${ADMIN_MAP[slug ?? ''] ?? 'overview'}`} replace />;
  if (need && (!session || (session.user.role !== need && session.user.role !== 'Admin'))) return <Navigate to={`/${l}/sign-in`} replace />;
  if (supOnb && supOnb.status !== 'Approved') return <Navigate to={`/${l}/supplier-welcome`} replace />;
  if (!ref) return <Navigate to="/ar/home" replace />;
  if (slug && pageGone(pgs, slug)) return <PageUnavailable lang={l} />;
  const icons = scene?.key === ref.key ? categoryIcons(scene.data, slug ?? '', device, overrides) : { ov: overrides, layer: null };
  const current0a = scene?.key === ref.key ? withExtraLinks(scene.data, slug ?? '', l) : null;
  const current0 = current0a && session && slug === 'home' ? signedInCard(current0a, l) : current0a;
  const current = current0 && overrides?.pills ? { ...current0, hs: [...current0.hs, ...overrides.pills.map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h, to: p.to ? ROUTE_PREFIX + p.to : ROUTE_PREFIX + `action:row:${slug}:${p.row}|#` }))] } : current0;
  const split = current && device === 'M' ? splitTabBar(current) : undefined;
  const stickyH = current && !/^(admin|buyer|supplier)-/.test(slug ?? '') && slug !== 'sign-in' ? ({ 1440: 164, 768: 120, 390: 124 } as Record<number, number>)[ref.w] ?? 0 : 0;
  const showTicker = !!current && !/^(admin|buyer|supplier)-/.test(slug ?? '');
  const tOff = showTicker ? Math.max(0, TICKER_H - scrollY) : 0;
  const onHot = (h: { to: string }, e: { preventDefault: () => void }) => { if (h.to.startsWith(ROUTE_PREFIX + 'action:')) { e.preventDefault(); if (h.to.includes('action:menu')) setMenuHs({ x: (h as unknown as { x: number }).x, y: (h as unknown as { y: number }).y, w: (h as unknown as { w: number }).w, h: (h as unknown as { h: number }).h }); void runAction(h.to.slice(ROUTE_PREFIX.length + 7)); return false; } return true; };
  const hrefF = (k: string) => { if (k.startsWith(ROUTE_PREFIX)) { const t = k.slice(ROUTE_PREFIX.length); return t.startsWith('action:') ? t.split('|')[1] ?? '/ar/home' : t; } const r = manifest.routes[k]; return pathFor(k, ARABIC_ONLY || !(r && r.slug === slug) ? l : undefined); };
  const strip = !!current && stickyH > 0;
  const SH = strip ? STRIP_H : 0;
  const navBand = (() => { if (!current || !strip || ref.w < 700 || ref.w > 1440) return null; const ys = (nodesOf(current) as { k: string; m: number[]; h: number; c?: string; a?: string }[]).filter((n) => n.k === 't' && n.m[5] > 40 && n.m[5] < stickyH && NAV_RE.test(String(n.a ?? n.c ?? '').replace(/[\u200f\u202a\u202c]/g, '').trim())); if (ys.length < 3) return null; const top = Math.min(...ys.map((n) => n.m[5])), bot = Math.max(...ys.map((n) => n.m[5] + n.h)); return { top: top - 14, bot: bot + 14 }; })();
  const bnList = slug === 'home' && strip ? site?.banners ?? [] : [];
  const bn = bnList.length ? Math.round(ref.w * (width / ref.w) * (ref.w >= 1440 ? 0.24 : ref.w >= 768 ? 0.3 : 0.48)) : 0;
  const nyH = slug === 'home' && strip && ref.w >= 700 && nyActive(nyCfg) ? Math.round(width * (ref.w >= 1440 ? 0.075 : 0.1)) : 0;
  // Desktop: the Figma frame has ~90px empty bands on each side; scale so the content fills the screen and crop the bands.
  const bounds = (() => { if (!current || ref.w < 1440) return null; let lo = 1e9, hi = -1e9; for (const n of nodesOf(current) as { w: number; m: number[]; k: string }[]) { if (n.w >= 1300 || n.w <= 0) continue; if (n.m[5] > 260 && n.k !== 't') continue; lo = Math.min(lo, n.m[4]); hi = Math.max(hi, n.m[4] + n.w); } return lo < hi ? { lo, hi } : null; })();
  const pad = bounds ? Math.max(0, Math.min(90, bounds.lo - 16, ref.w - bounds.hi - 16)) : 90;
  const dash = /^(admin|buyer|supplier)-/.test(slug ?? '');
  const fit = ref.w >= 1440 && !dash ? Math.min(1.12, (width * 0.95) / (ref.w - 2 * pad)) : width / ref.w;
  const navEl = (leftPx: number) => navBand ? <div data-testid="nav-overlay" style={{ position: 'absolute', left: leftPx, top: navBand.top * fit, width, height: Math.min(stickyH, navBand.bot) * fit - navBand.top * fit, background: '#fff', zIndex: 6, pointerEvents: 'auto', display: 'flex', alignItems: 'center', direction: 'ltr' }}><div style={{ width: '95%', margin: '0 auto' }}><ServicesBar lang={l} onMenu={() => setMenu(true)} height={Math.min(46, Math.max(36, Math.floor((Math.min(stickyH, navBand.bot) - navBand.top) * fit - 10)))} /></div></div> : null;
  const rtlDoc = typeof document !== 'undefined' && getComputedStyle(document.documentElement).direction === 'rtl';
  const offC = Math.round((width - ref.w * fit) / 2);
  const phoneFlow = slug === 'home' && !!current && current.w === 390 && stickyH > 0 && !!catRectOf(current0a!);
  const hotMain = (h: { to: string }, e: { preventDefault: () => void }) => { if (h.to.startsWith(ROUTE_PREFIX + 'action:')) { e.preventDefault(); void runAction(h.to.slice(ROUTE_PREFIX.length + 7)); return false; } return true; };
  const hrefMain = (k: string) => { if (k.startsWith(ROUTE_PREFIX)) { const t = k.slice(ROUTE_PREFIX.length); return t.startsWith('action:') ? t.split('|')[1] ?? '/ar/home' : t; } const r = manifest.routes[k]; return pathFor(k, ARABIC_ONLY || !(r && r.slug === slug) ? l : undefined); };
  const flowBase = split ? split.main : current;
  return (
    <div style={{ background: current?.bg ?? '#fff', minHeight: '100vh', overflowX: 'hidden' }}>
      {showTicker && <Ticker lang={l} />}
      <div style={{ width: '100%', direction: 'ltr', overflow: 'hidden', position: 'relative' }}>{ref.w >= 1440 && !!current && !/^(admin|buyer|supplier)-/.test(slug ?? '') && <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 33 * fit, background: '#0B2F62' }} />}{ref.w >= 1440 && !!current && !/^(admin|buyer|supplier)-/.test(slug ?? '') && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 300 * fit, background: '#0B2F62', zIndex: 0 }} />}<div style={{ width: ref.w * fit, height: phoneFlow ? undefined : ((current?.h ?? ref.h) + SH) * fit + bn + nyH, marginLeft: ref.w >= 1440 ? offC : 0, marginRight: 0, position: 'relative', direction: 'ltr' }}>
        {current && strip && <>
          <div style={{ position: 'absolute', left: 0, top: 0, width: ref.w * fit, height: stickyH * fit, overflow: 'hidden' }}><div style={{ transform: `scale(${fit})`, transformOrigin: '0 0', width: ref.w, height: current.h, direction: 'ltr', position: 'relative' }}><SceneView scene={current} onHotspot={onHot} hrefFor={hrefF} overlay={<HeaderSearch scene={current} lang={l} scale={1} />} hideText={widgets.hideText} overrides={icons.ov} /></div></div>
          {ref.w <= 500 && <div style={{ position: 'absolute', left: 0, top: 0, width: ref.w * fit, height: stickyH * fit, zIndex: 60, overflow: 'hidden', direction: 'ltr' }}><div style={{ width: ref.w, height: stickyH, transform: `scale(${fit})`, transformOrigin: '0 0' }}><MobileHeader lang={l} onMenu={() => setMenu(true)} /></div></div>}
          {navEl(-offC)}
          <div style={{ position: 'absolute', left: 0, top: stickyH * fit, width: ref.w * fit, height: STRIP_H * fit, overflow: 'hidden' }}><div style={{ transform: `scale(${fit})`, transformOrigin: '0 0', width: ref.w }}><CatStrip lang={l} onMenu={() => setMenu(true)} /></div></div>
          {ref.w <= 500 && slug === 'home' && <div aria-hidden style={{ position: 'absolute', left: 15 * fit, top: 172 * fit, width: 360 * fit, height: 188 * fit, borderRadius: 16 * fit, overflow: 'hidden', pointerEvents: 'none', zIndex: 5 }}><div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 18 * fit, background: 'url(/img/frieze.svg) repeat-x', backgroundSize: 'auto 100%' }} /></div>}
          {bn > 0 && <div style={{ position: 'absolute', left: 0, top: (stickyH + SH) * fit, width: ref.w * fit }}><HomeBanners banners={bnList} lang={l} height={bn} /></div>}
        {nyH > 0 && <div style={{ position: 'absolute', left: -offC, top: (stickyH + SH) * fit + bn, width, height: nyH, boxSizing: 'border-box', padding: `${Math.round(nyH * 0.1)}px ${Math.round(width * 0.03)}px` }}><NewYear lang={l} w={Math.round(width * 0.94)} h={nyH - 2 * Math.round(nyH * 0.1)} /></div>}
        </>}
        {current && phoneFlow && flowBase && (<>
          <FlowScale fit={fit} w={ref.w} top={(stickyH + SH) * fit + bn}>
            <HomeMobileSections lang={l} rects={catRectOf(current0a!)!} flow={{ startY: stickyH, footY: FOOT_Y[390], total: flowBase.h, tail: <HomeSections lang={l} w={390} top={0} flow />, band: (a: number, b: number) => { const a0 = Math.max(a, stickyH); return b > a0 ? <SceneView scene={sliceOf(flowBase, a0, b)} onHotspot={hotMain} hrefFor={hrefMain} overlay={<div style={{ position: 'absolute', left: 0, top: -a0, width: 390 }}>{overrides?.layer}{widgets.overlay}{icons.layer}{<HeadingLines scene={flowBase} lang={l} mob />}</div>} hideText={widgets.hideText} overrides={icons.ov} /> : null; } }} />
          </FlowScale>
          <div aria-hidden style={{ height: 184, background: '#071C33' }} />
        </>)}
        {current && !phoneFlow && (
          <div style={{ transform: `scale(${fit})`, transformOrigin: '0 0', width: ref.w, height: strip ? current.h : ref.h, direction: 'ltr', ...(strip ? { position: 'absolute', left: 0, top: 0, clipPath: `inset(${stickyH}px 0 0 0)`, marginTop: SH * fit + bn + nyH } : {}) }}>
            <SceneView scene={split ? split.main : current} onHotspot={(h: { to: string }, e: { preventDefault: () => void }) => { if (h.to.startsWith(ROUTE_PREFIX + 'action:')) { e.preventDefault(); void runAction(h.to.slice(ROUTE_PREFIX.length + 7)); return false; } return true; }} hrefFor={(k: string) => { if (k.startsWith(ROUTE_PREFIX)) { const t = k.slice(ROUTE_PREFIX.length); return t.startsWith('action:') ? t.split('|')[1] ?? '/ar/home' : t; } const r = manifest.routes[k]; return pathFor(k, ARABIC_ONLY || !(r && r.slug === slug) ? l : undefined); }} overlay={<>{overrides?.layer}{menu && menuHs && current && current.w >= 1000 && <div style={{ position: 'absolute', left: menuHs.x, top: menuHs.y, width: menuHs.w, height: menuHs.h, borderRadius: 10, background: 'rgba(192,146,43,.18)', boxShadow: 'inset 0 -4px 0 #C0922B', pointerEvents: 'none' }} />}{widgets.overlay}{icons.layer}{slug === 'home' && catRectOf(current0a!) && (current.w >= 1000 ? <HomeDesktopSections lang={l} rects={catRectOf(current0a!)!} /> : <HomeMobileSections lang={l} rects={catRectOf(current0a!)!} />)}{slug === 'home' && current.w >= 1000 && <SideCats scene={current} lang={l} />}{slug === 'home' && current.w >= 1000 && <HeadingLines scene={current} lang={l} />}{slug === 'home' && FOOT_Y[current.w] && <HomeSections lang={l} w={current.w} top={FOOT_Y[current.w]} />}</>} hideText={widgets.hideText} overrides={icons.ov} />
          </div>
        )}
        {current && stickyH > 0 && scrollY > 8 && ref.w >= 1440 && <div style={{ position: 'fixed', top: tOff, left: 0, right: 0, zIndex: 34, height: stickyH * fit, pointerEvents: 'none', background: 'linear-gradient(#0B2F62 0, #0B2F62 '+Math.round(33 * fit)+'px, #fff '+Math.round(33 * fit)+'px)' }} />}{current && stickyH > 0 && scrollY > 8 && <div style={{ position: 'fixed', top: tOff, left: 0, right: 0, zIndex: 61, height: stickyH * fit, overflow: 'hidden', pointerEvents: 'none', direction: 'ltr' }}><div style={{ width: ref.w * fit, height: stickyH * fit, margin: 0, position: 'relative', left: offC, overflow: 'hidden', pointerEvents: 'auto' }}><div style={{ transform: `scale(${fit})`, transformOrigin: '0 0', width: ref.w, height: current.h, direction: 'ltr', position: 'relative' }}><SceneView scene={current} onHotspot={(h: { to: string }, e: { preventDefault: () => void }) => { if (h.to.startsWith(ROUTE_PREFIX + 'action:')) { e.preventDefault(); void runAction(h.to.slice(ROUTE_PREFIX.length + 7)); return false; } return true; }} hrefFor={(k: string) => { if (k.startsWith(ROUTE_PREFIX)) { const t = k.slice(ROUTE_PREFIX.length); return t.startsWith('action:') ? t.split('|')[1] ?? '/ar/home' : t; } const r = manifest.routes[k]; return pathFor(k, ARABIC_ONLY || !(r && r.slug === slug) ? l : undefined); }} overlay={<><HeaderSearch scene={current} lang={l} scale={1} /></>} hideText={widgets.hideText} overrides={icons.ov} /></div></div>{ref.w <= 500 && <div style={{ position: 'absolute', left: offC, top: 0, width: ref.w * fit, height: stickyH * fit, zIndex: 60, overflow: 'hidden', pointerEvents: 'auto' }}><div style={{ width: ref.w, height: stickyH, transform: `scale(${fit})`, transformOrigin: '0 0' }}><MobileHeader lang={l} onMenu={() => setMenu(true)} /></div></div>}{navEl(0)}</div>}
        {current && split && !/^(admin|buyer|supplier)-/.test(slug ?? '') && <PhoneTabBar lang={l} session={getSession()} onMenu={() => setMenu(true)} height={68 * fit} />}
        {current && split && /^(admin|buyer|supplier)-/.test(slug ?? '') && <div ref={fixBarText} style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 40, width: ref.w * fit, margin: '0 auto', height: 68 * fit, overflow: 'hidden' }}><div style={{ transform: `scale(${fit})`, transformOrigin: '0 0', width: ref.w, height: 68, direction: 'ltr', position: 'relative' }}><SceneView scene={split.bar} onHotspot={(h: { to: string }, e: { preventDefault: () => void }) => { if (h.to.startsWith(ROUTE_PREFIX + 'action:')) { e.preventDefault(); void runAction(h.to.slice(ROUTE_PREFIX.length + 7)); return false; } return true; }} hrefFor={(k: string) => { if (k.startsWith(ROUTE_PREFIX)) { const t = k.slice(ROUTE_PREFIX.length); return t.startsWith('action:') ? t.split('|')[1] ?? '/ar/home' : t; } const r = manifest.routes[k]; return pathFor(k, ARABIC_ONLY || !(r && r.slug === slug) ? l : undefined); }} hideText={widgets.hideText} overrides={icons.ov}  overlay={<TabBadge scene={split.bar} />} /></div></div>}
      </div></div>
      {width >= 600 && width < 1100 && <a href={`/${l === 'en' ? 'ar' : 'en'}/${slug}`} style={{ position: 'fixed', bottom: 12, left: 12, zIndex: 900, background: '#0B2F62', color: '#fff', borderRadius: 16, padding: '5px 12px', fontSize: 13, fontWeight: 700, textDecoration: 'none', opacity: .92 }}>{l === 'en' ? 'AR' : 'EN'}</a>}
      {/^admin-/.test(slug ?? '') && getSession()?.user.role === 'Admin' && <a href={`/${l}/admin-approvals`} style={{ position: 'fixed', insetInlineStart: 14, bottom: split ? 190 : 120, zIndex: 950, background: '#C0922B', color: '#fff', borderRadius: 24, padding: '9px 16px', fontSize: 13.5, fontWeight: 800, textDecoration: 'none', fontFamily: 'Cairo, sans-serif' }}>{l === 'en' ? 'Registration requests' : 'طلبات التسجيل'}</a>}
      {/^admin-/.test(slug ?? '') && getSession()?.user.role === 'Admin' && <a href={`/${l}/admin-inbox`} style={{ position: 'fixed', insetInlineStart: 14, bottom: split ? 236 : 166, zIndex: 950, background: '#C0922B', color: '#fff', borderRadius: 24, padding: '9px 16px', fontSize: 13.5, fontWeight: 800, textDecoration: 'none', fontFamily: 'Cairo, sans-serif' }}>{l === 'en' ? 'Chat inbox' : 'صندوق الرسائل'}</a>}
      {/^admin-/.test(slug ?? '') && getSession()?.user.role === 'Admin' && <AdminMsgPill lang={l} bottom={split ? 130 : 64} />}
      {/^(admin|buyer|supplier)-/.test(slug ?? '') && getSession() && <a href={`/${l}/orders-details`} style={{ position: 'fixed', insetInlineEnd: 14, bottom: split ? 82 : 16, zIndex: 950, background: '#0B2F62', color: '#fff', borderRadius: 24, padding: '9px 16px', fontSize: 13.5, fontWeight: 800, textDecoration: 'none', fontFamily: 'Cairo, Inter, sans-serif', boxShadow: '0 4px 16px rgba(0,0,0,.25)' }}>{getSession()?.user.role === 'Admin' ? (l === 'en' ? 'Orders & review moderation' : 'الطلبات ومراجعة التقييمات') : (l === 'en' ? 'Order details' : 'تفاصيل الطلبات')}</a>}
      {modal && (modal === 'product' || modal.startsWith('product-edit:') ? <ProductModal kind={modal} lang={lg} onClose={() => setModal(null)} /> : <ActionModal kind={modal} lang={lg} onClose={() => setModal(null)} />)}
      {reg && <RegisterModal lang={lg} initialRole={regRole} initialType={regType} onClose={() => setReg(false)} />}
      {gm && <GoogleModal lang={lg} onClose={() => setGm(false)} />}
      {fg && <ForgotModal lang={lg} onClose={() => setFg(false)} />}
      {slug === 'sign-in' && <SignUpBlock lang={lg} mobile={width < 700} onRegister={(r) => { setRegRole(r); setReg(true); }} />}
      {/^(admin|buyer|supplier)-/.test(slug ?? '') && <ChangePasswordButton lang={lg} bottom={split ? 82 : 16} />}
      {/^supplier-/.test(slug ?? '') && <SupplierGuideButton lang={lg} bottom={(split ? 82 : 16) + 44} />}
      {menu && (width >= 1024 ? <MegaMenu lang={lg} top={Math.round(((stickyH || 164) + SH) * fit) + tOff} onClose={() => setMenu(false)} /> : <SiteMenu lang={lg} slug={slug ?? 'home'} onClose={() => setMenu(false)} />)}
    </div>
  );
}

function RegisterModal({ lang, onClose, initialRole = 'Buyer', initialType = 'buyer' }: { lang: Lang; onClose: () => void; initialRole?: string; initialType?: string }) {
  const en = lang === 'en';
  const navigate = useNavigate();
  const [f, setF] = useState({ fullName: '', email: '', password: '', company: '', phone: '', role: initialRole, accountType: initialType });
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const submit = async () => {
    if (!f.fullName || !f.email || f.password.length < 8) { setErr(en ? 'Fill in your name, email and a password of 8+ characters.' : 'اكتب الاسم والبريد وكلمة مرور من 8 أحرف على الأقل.'); return; }
    if (f.role === 'Supplier' && f.phone.replace(/\D/g, '').length < 8) { setErr(en ? 'Enter your WhatsApp phone number (required for suppliers).' : 'اكتب رقم الواتساب (مطلوب للمورد).'); return; }
    setBusy(true); setErr('');
    try {
      const r = await api<{ token: string; user: SessionUser; pending?: boolean }>('/auth/register', { method: 'POST', body: f });
      if (r.pending) { setDone(true); return; }
      setSession(r); onClose(); navigate(`/${lang}/${r.user.role === 'Supplier' ? 'supplier-welcome' : dashboardSlug(r.user.role)}?registered=1`);
    } catch (e) { setErr(String((e as Error).message || (en ? 'Could not create the account.' : 'تعذّر إنشاء الحساب.'))); } finally { setBusy(false); }
  };
  const inp = { width: '100%', boxSizing: 'border-box' as const, padding: '11px 12px', margin: '6px 0', border: '1px solid #D5DCE6', borderRadius: 10, fontSize: 15, fontFamily: 'inherit', direction: (en ? 'ltr' : 'rtl') as 'ltr' | 'rtl' };
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,28,46,.55)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', direction: en ? 'ltr' : 'rtl' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, padding: 22, width: 'min(92vw, 380px)', fontFamily: 'Cairo, Inter, sans-serif' }}>
        {done ? <div style={{ textAlign: 'center', padding: '10px 0' }}><b style={{ fontSize: 20, color: '#0B2F62' }}>{en ? 'Request received' : 'تم استلام طلبك'}</b><p style={{ color: '#44546B', lineHeight: 1.8 }}>{en ? 'Your account will be activated after admin approval. You can sign in once it is approved.' : 'سيتم تفعيل حسابك بعد موافقة الإدارة. تقدر تسجل دخولك بعد الموافقة.'}</p><button onClick={onClose} style={{ width: '100%', padding: 12, border: 0, borderRadius: 10, background: '#C0922B', color: '#fff', fontSize: 16, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' }}>{en ? 'OK' : 'تمام'}</button></div> : <>
        <b style={{ fontSize: 20, color: '#0F2A47' }}>{en ? 'Create your account' : 'أنشئ حسابك'}</b>
        <input style={inp} placeholder={en ? 'Full name' : 'الاسم الكامل'} value={f.fullName} onChange={set('fullName')} />
        <input style={inp} placeholder={en ? 'Company (optional)' : 'الشركة (اختياري)'} value={f.company} onChange={set('company')} />
        <input style={inp} placeholder={en ? 'Email' : 'البريد الإلكتروني'} value={f.email} onChange={set('email')} />
        <input style={inp} type="password" placeholder={en ? 'Password (8+ characters)' : 'كلمة المرور (8 أحرف على الأقل)'} value={f.password} onChange={set('password')} />
        {f.role === 'Supplier' && <input style={{ ...inp, direction: 'ltr' }} type="tel" inputMode="tel" placeholder={en ? 'WhatsApp phone, e.g. +20 100 000 0000 (required)' : 'رقم الواتساب مثال: ‎+20 100 000 0000 (مطلوب)'} value={f.phone} onChange={set('phone')} />}
        {f.role !== 'Supplier' && <select style={inp} value={f.accountType} onChange={set('accountType')}><option value="importer">{en ? 'Importer' : 'مستورد'}</option><option value="buyer">{en ? 'Buyer' : 'مشتري'}</option></select>}
        <select style={inp} value={f.role} onChange={set('role')}><option value="Buyer">{en ? 'Buyer' : 'مشتري'}</option><option value="Supplier">{en ? 'Supplier' : 'مورد'}</option></select>
        {err && <div style={{ color: '#B91C1C', fontSize: 14, margin: '4px 0' }}>{err}</div>}
        <button disabled={busy} onClick={submit} style={{ width: '100%', marginTop: 8, padding: 12, border: 0, borderRadius: 10, background: '#C0922B', color: '#fff', fontSize: 16, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' }}>{en ? 'Create account' : 'إنشاء الحساب'}</button>
      </>}
      </div>
    </div>
  );
}
