import { findText, nodesOf, shapeAround, textBox } from './anchors';
import type { Hotspot, ImageNode, Matrix, PathNode, Scene, SceneNode, TextNode } from './types';
import { homeGap } from '../site/HomeSections';

/** Buttons that the Figma prototype leaves unlinked but that must work on the live site. */
const key = (t: TextNode) => t.a ?? t.c;
const RULES: { slugs: string[] | '*'; re: RegExp; to: string; headerOnly?: boolean; tight?: boolean }[] = [
  { slugs: '*', re: /^\u200f?طلب عروض أسعار\u200f?$/, to: '/ar/rfq', headerOnly: true },
  { slugs: ['home'], re: /^\u200f?اطلب عرض سعر\u200f?$/, to: '/ar/rfq' },
  { slugs: ['product-detail'], re: /^\u200f?(أضف للسلة)\u200f?$/, to: 'action:cart:0:0|/ar/shopping-cart' },
  { slugs: ['product-detail'], re: /^\u200f?(اطلب عرضًا|اطلب تخصيصًا)\u200f?$/, to: '/ar/rfq' },
  { slugs: ['product-detail'], re: /^\u200f?ابدأ الطلب\u200f?$/, to: 'action:cart:0:0|/ar/shopping-cart' },
  { slugs: ['shopping-cart'], re: /متابعة إلى إتمام الطلب/, to: '/ar/checkout' },
  { slugs: ['checkout'], re: /^\u200f?تأكيد الطلب\u200f?$/, to: 'action:checkout|/ar/buyer-orders' },
  { slugs: ['search-results', 'supplier-search'], re: /(ملايات قطن|قماش قطن مسرّح|بلاط بورسلين|حقيبة جلد)/, to: '/ar/product-detail' },
  { slugs: ['supplier-storefront', 'home'], re: /(ملايات قطن|ملاءات|قماش قطن|بلاط بورسلين|حقيبة جلد|طاولة|فوط)/, to: '/ar/product-detail' },
  { slugs: ['supplier-storefront', 'home'], re: /^\u200f?منتجات مميزة\u200f?$/, to: '/ar/search-results' },
  { slugs: ['product-detail', 'search-results'], re: /^\u200f?(راسل المورد|تواصل الآن|تحدث الآن|تواصل)\u200f?$/, to: 'action:contact|#' },
  { slugs: ['buyer-dashboard'], re: /انشر طلب عرض جديد/, to: '/ar/rfq' },
  { slugs: ['buyer-my-rfqs'], re: /^\u200f?انشر طلبًا\u200f?$/, to: '/ar/rfq' },
];
const CAT_RE = /^\u200f?(ملابس ومنسوجات|ملابس|غذاء وزراعة|غذاء|سيراميك ورخام|سيراميك|جلود وحقائب|جلود|أثاث وأخشاب|أثاث|توابل وأعشاب|تمور وفاكهة|رخام وجرانيت|منسوجات منزلية|بورسلين|تغليف|معدات وآلات|معدات|مواد بناء|مواد|كيماويات وبلاط|كيماويات)\u200f?$/;
// Home hero + welcome card + feature cards (desktop and tablet scenes had no hotspots here).
const HSC = ['home'];
RULES.push({ slugs: HSC, re: /^\u200f?(تسجيل الدخول|Sign in)\u200f?$/, to: 'action:account|/ar/sign-in' });
RULES.push({ slugs: HSC, re: /^\u200f?(انضم مجانًا|Join free)\u200f?$/, to: 'action:register|#' });
RULES.push({ slugs: HSC, re: /^\u200f?(ضمان التجارة|Trade Assurance)\u200f?$/, to: '/ar/trade-assurance' });
RULES.push({ slugs: HSC, re: /^\u200f?(موثّق ومُراجع|Verified & audited)\u200f?$/, to: '/ar/supplier-search' });
RULES.push({ slugs: HSC, re: /^\u200f?(عروض خلال 24 ساعة|Quotes in 24h|طلب عروض أسعار|Request for Quotation|اطلب عرض سعر|Request a quote)\u200f?$/, to: '/ar/rfq' });
RULES.push({ slugs: HSC, re: /^\u200f?(الأعلى تقييمًا|Top ranking)\u200f?$/, to: '/ar/top-ranking' });
RULES.push({ slugs: HSC, re: /^\u200f?(تخصيص سريع|Fast customization)\u200f?$/, to: '/ar/fast-customization' });
RULES.push({ slugs: HSC, re: /^\u200f?(تصفح الموردين|Explore suppliers)\u200f?$/, to: '/ar/supplier-search' });
RULES.push({ slugs: ['sign-in'], re: /(انضم مجانًا|جديد على إكسيو)/, to: 'action:register|#', tight: true });
RULES.push({ slugs: ['sign-in'], re: /نسيت كلمة المرور/, to: 'action:forgot|#', tight: true });
RULES.push({ slugs: ['sign-in'], re: /المتابعة عبر Google/, to: 'action:google|#', tight: true });
RULES.push({ slugs: ['search-results', 'search-results-full-filters', 'no-results'], re: /^\u200f?(تصفية|ترتيب)\u200f?$/, to: '/ar/search-filters-drawer', tight: true });
RULES.push({ slugs: ['search-results'], re: /^\u200f?عرض المزيد\u200f?$/, to: '/ar/search-results-full-filters', tight: true });
const mk = (slugs: string[], re: RegExp, to: string) => RULES.push({ slugs, re, to });
mk(['supplier-dashboard', 'supplier-products'], /^\u200f?أضف منتجًا( جديدًا)?\u200f?$/, 'action:modal:product|#');
mk(['buyer-addresses'], /^\u200f?(أضف عنوانًا|حفظ العنوان)\u200f?$/, 'action:modal:address|#');
mk(['buyer-payments'], /^\u200f?أضف طريقة دفع\u200f?$/, 'action:modal:pay|#');
mk(['supplier-plan-billing'], /^\u200f?غيّر الباقة\u200f?$/, 'action:modal:plan|#');
mk(['supplier-store-settings'], /^\u200f?حفظ التغييرات\u200f?$/, 'action:modal:store|#');
mk(['admin-payouts'], /^\u200f?نفّذ دفعة تحويل\u200f?$/, 'action:modal:payouts|#');
for (const sl of ['admin-dashboard', 'admin-suppliers', 'admin-buyers']) mk([sl], /^\u200f?(تصدير|تصدير تقرير)\u200f?$/, `action:export:${sl === 'admin-dashboard' ? 'admin-suppliers' : sl}|#`);
mk(['buyer-dashboard', 'buyer-orders', 'buyer-my-rfqs'], /^\u200f?(انشر طلب عرض جديد|ابدأ طلب عرض جديد)\u200f?$/, '/ar/rfq');
mk(['supplier-search'], /^\u200f?زيارة المتجر\u200f?$/, '/ar/supplier-storefront');
mk(['supplier-search'], /^\u200f?تواصل مع المورد\u200f?$/, '/ar/buyer-messages');
const CAT_ALIAS: [string, string][] = [['apparel-textiles', 'ملابس ومنسوجات|ملابس|منسوجات'], ['food-agriculture', 'غذاء وزراعة|غذاء|توابل وأعشاب|تمور وفاكهة'], ['furniture-wood', 'أثاث وأخشاب|أثاث'], ['ceramics-stone', 'سيراميك ورخام|سيراميك|رخام وجرانيت'], ['leather-bags', 'جلود وحقائب|جلود'], ['chemicals-plastics', 'كيماويات وبلاستيك|كيماويات'], ['machinery-equipment', 'معدات وآلات|معدات|ماكينات'], ['building-materials', 'مواد بناء'], ['packaging-printing', 'تعبئة وطباعة|تعبئة وتغليف|تغليف']];
for (const [slug, names] of CAT_ALIAS) RULES.push({ slugs: ['home', 'categories', 'search-results', 'no-results'], re: new RegExp('^\\u200f?(' + names + ')\\u200f?$'), to: `/ar/category/${slug}` });
RULES.push({ slugs: '*', re: /^\u200f?(كل الفئات)\u200f?$/, to: 'action:menu|#', headerOnly: true });
RULES.push({ slugs: ['home'], re: /^\u200f?الأعلى\u200f?$/, to: '/ar/top-ranking' });
RULES.push({ slugs: ['home'], re: /^\u200f?(تخصيص)\u200f?$/, to: '/ar/fast-customization' });
RULES.push({ slugs: ['home'], re: /^\u200f?الضمان\u200f?$/, to: '/ar/trade-assurance' });
RULES.push({ slugs: ['home'], re: /^\u200f?طلب عرض\u200f?$/, to: '/ar/rfq' });
RULES.push({ slugs: ['home'], re: /^\u200f?(عرض المزيد|اقرأ المقالات)\u200f?$/, to: '/ar/categories' });

type Nav = [RegExp, string];
const A = (re: string, to: string): Nav => [new RegExp('^\\u200f?(' + re + ')\\u200f?$'), to];
const MENU = 'action:menu|#';
const ACCT = 'action:account|/ar/sign-in';
const PUBLIC_NAV: Nav[] = [
  A('مركز المساعدة', '/ar/help-center'), A('تواصل معنا', '/ar/contact'), A('الإبلاغ عن إساءة', '/ar/report-abuse'), A('الشروط والخصوصية', '/ar/terms'),
  A('الباقات والأسعار|الباقات', '/ar/sell-plans'), A('التوثيق والمراجعة', '/ar/verification'), A('تصفح المنتجات|المنتجات|جاهز للشحن', '/ar/products'),
  A('من نحن', '/ar/about'), A('سياسة الخصوصية', '/ar/privacy'), A('سياسة الشحن', '/ar/shipping'), A('سياسة الارتجاع', '/ar/returns'),
  A('كل الفئات', MENU), A('المزيد', MENU), A('الفئات|الرئيسية › كل الفئات', '/ar/categories'), A('الرئيسية', '/ar/home'),
  A('ضمان التجارة|التوثيق والمراجعة', '/ar/trade-assurance'),
  A('مركز المساعدة|الدعم|تواصل معنا|الإبلاغ عن إساءة|الشروط والخصوصية', '/ar/help-center'),
  A('كن موردًا|كن مورد|Become a supplier', '/ar/become-supplier'),
  A('بِع على إكسيو|بع على إكسيو|الباقات|الباقات والأسعار', '/ar/sell-plans'),
  A('تصفح المنتجات|المنتجات|جاهز للشحن', '/ar/search-results'),
  A('الأعلى تقييمًا|الأكثر طلبًا', '/ar/top-ranking'), A('مصانع موثّقة|الموردون|مركز الموردين', '/ar/supplier-search'),
  A('تخصيص سريع', '/ar/fast-customization'), A('الرسائل', '/ar/messenger'), A('السلة', '/ar/shopping-cart'),
  A('الطلبات|تتبع الطلبات', '/ar/orders-tracking'), A('لوحة المورد', '/ar/supplier-dashboard'),
  A('دخول|حسابي|منى حسن', ACCT), A('طلب عرض|طلب عروض أسعار|انشر طلبًا', '/ar/rfq'),
];
const FAMILY: Record<string, Nav[]> = {
  'buyer-': [A('حسابي', '/ar/buyer-dashboard'), A('طلباتي', '/ar/buyer-orders'), A('تتبع الشحنات|تتبع الشحنا', '/ar/buyer-tracking'), A('طلبات عروضي', '/ar/buyer-my-rfqs'),
    A('الرسائل', '/ar/buyer-messages'), A('الموردون المحفوظون', '/ar/buyer-saved-suppliers'), A('المدفوعات', '/ar/buyer-payments'), A('العناوين', '/ar/buyer-addresses'),
    A('الفئات', '/ar/categories'), A('طلب عرض', '/ar/rfq'), A('الرئيسية', '/ar/home'), A('كل الفئات', MENU), A('المزيد', MENU)],
  'supplier-': [A('مركز الموردين|لوحة التحكم|نظرة عامة|نظرة', '/ar/supplier-dashboard'), A('المنتجات', '/ar/supplier-products'), A('الطلبات', '/ar/supplier-orders'),
    A('طلبات العروض|طلبات العرو|عروض', '/ar/supplier-rfq-inbox'), A('الرسائل', '/ar/supplier-messages'), A('ضمان التجارة', '/ar/supplier-trade-assurance'),
    A('التحليلات', '/ar/supplier-analytics'), A('الباقة والفواتير', '/ar/supplier-plan-billing'), A('إعدادات المتجر', '/ar/supplier-store-settings'), A('المزيد', MENU)],
  'admin-': [A('لوحة الإدارة|نظرة عامة|نظرة', '/ar/admin-dashboard'), A('الموردون', '/ar/admin-suppliers'), A('المشترون', '/ar/admin-buyers'), A('طابور التوثيق|طابور التوث', '/ar/admin-verification-queue'),
    A('مراجعة المنتجات', '/ar/admin-products-review'), A('الطلبات والنزاعات', '/ar/orders-details'), A('مراجعة الطلبات', '/ar/admin-rfq-moderation'),
    A('المدفوعات للموردين|التحويلات', '/ar/admin-payouts'), A('الإعدادات', '/ar/admin-settings'), A('حسابي', ACCT), A('الرسائل', '/ar/messenger'), A('طلب عرض', '/ar/rfq'), A('الفئات', '/ar/categories'), A('الرئيسية', '/ar/home'), A('المزيد', MENU)],
};
const famOf = (slug: string) => (slug === 'supplier-search' || slug === 'supplier-storefront' ? undefined : Object.keys(FAMILY).find((k) => slug.startsWith(k)));

export const ROUTE_PREFIX = 'route:';

const memo = new WeakMap<Scene, Scene>();
export const FOOT_Y: Record<number, number> = { 1440: 2136, 768: 1524, 390: 2872 };
function shiftPath(d: string, dy: number): string {
  let isY = false;
  return d.replace(/[MLCZ]|-?\d+(?:\.\d+)?/g, (t) => { if (/[A-Z]/.test(t)) { isY = false; return t; } const v = parseFloat(t); const r = isY ? String(v + dy) : t; isY = !isY; return r; });
}
function shiftNodes(ns: SceneNode[], y0: number, dy: number): SceneNode[] {
  return ns.map((n) => n.k === 'c' ? (n.n.some((c) => c.k !== 'c' && c.m[5] >= y0) ? { ...n, d: shiftPath(n.d, dy), n: shiftNodes(n.n, y0, dy) } : n) : n.m[5] >= y0 ? { ...n, m: [n.m[0], n.m[1], n.m[2], n.m[3], n.m[4], n.m[5] + dy] as Matrix } : n);
}
export function homeShift(scene: Scene, slug: string): { scene: Scene; y0: number; gap: number } | undefined {
  const y0 = FOOT_Y[scene.w]; if (slug !== 'home' || !y0) return undefined;
  const gap = homeGap(scene.w);
  return { scene: { ...scene, h: scene.h + gap, n: shiftNodes(scene.n, y0, gap), hs: scene.hs.map((h) => (h.y >= y0 ? { ...h, y: h.y + gap } : h)) }, y0, gap };
}
const minY = (n: SceneNode): number => (n.k === 'c' ? Math.min(...n.n.map(minY)) : n.m[5]);
const moveY = (n: SceneNode, dy: number): SceneNode => (n.k === 'c' ? { ...n, d: shiftPath(n.d, dy), n: n.n.map((c) => moveY(c, dy)) } : { ...n, m: [n.m[0], n.m[1], n.m[2], n.m[3], n.m[4], n.m[5] + dy] });
/** Home: the "Tell us what you need" request block moves from the top to the bottom of the Figma part (just above the native sections / footer). */
export function moveRfqForTest(s: Scene, slug: string): Scene { return moveRfq(s, slug); }
function moveRfq(scene: Scene, slug: string): Scene {
  const y0 = FOOT_Y[scene.w]; if (slug !== 'home' || !y0) return scene;
  const flat = nodesOf(scene);
  const title = flat.find((n): n is TextNode => n.k === 't' && n.m[5] > 400 && n.m[5] < y0 && /أخبرنا بما تحتاجه|Tell us what you need/.test(n.c + (n.a ?? '')) && n.fs >= 20);
  if (!title) return scene;
  const box = flat.filter((n): n is PathNode => n.k === 'p' && n.h > 120 && n.h < 400 && n.w > 300 && n.m[5] <= title.m[5] && n.m[5] + n.h >= title.m[5] + title.h).sort((a, b) => a.h - b.h)[0];
  if (!box) return scene;
  const a = box.m[5] - 12; const c = box.m[5] + box.h + 36; const L = c - a;
  const nodes = scene.n.map((n) => { const y = minY(n); if (y >= a && y < c) return moveY(n, y0 - c); if (y >= c && y < y0) return moveY(n, -L); return n; });
  const hs = scene.hs.map((h) => (h.y >= a && h.y < c ? { ...h, y: h.y + (y0 - c) } : h.y >= c && h.y < y0 ? { ...h, y: h.y - L } : h));
  return { ...scene, n: nodes, hs };
}
type HR = { y: number; h: number; t?: { x: number; y: number; w: number; h: number } };
export type HomeRects = { cat?: HR; top?: HR; ind?: HR; ver?: HR };
const catRects = new WeakMap<Scene, HomeRects>();
export const catRectOf = (s: Scene) => catRects.get(s);
const SEC_TITLES: [keyof HomeRects, RegExp][] = [
  ['cat', /^\u200f?(الفئات|Categories)\u200f?$/],
  ['top', /^\u200f?(منتجات الأعلى تقييمًا|Top-ranking products)\u200f?$/],
  ['ind', /^\u200f?(تسوّق حسب الصناعة|Source by industry)\u200f?$/],
  ['ver', /^\u200f?(مصانع موثّقة|Verified manufacturers)\u200f?$/],
];
/** Mobile Home: blank the static Categories / Top rated / Shop by industry cards; native sliders are drawn in the freed rects. */
export function catCut(scene: Scene, slug: string): { scene: Scene; rect: HomeRects } | undefined {
  if (slug !== 'home' || (scene.w !== 390 && scene.w !== 1440)) return undefined;
  let cur = scene; const rect: HomeRects = {};
  for (const [key, re] of SEC_TITLES) {
    if (scene.w === 1440 && key === 'cat') continue;
    const flat = nodesOf(cur);
    const t = flat.find((n): n is TextNode => n.k === 't' && n.fs >= 19 && n.m[5] > 380 && re.test(n.c));
    if (!t) continue;
    let c = 0;
    if (key === 'ver') {
      const rt = flat.find((n): n is TextNode => n.k === 't' && n.m[5] > t.m[5] && /أخبرنا بما تحتاجه|Tell us what you need/.test(n.c) && n.fs >= 19);
      const bx = rt && flat.filter((n): n is PathNode => n.k === 'p' && n.h > 120 && n.h < 400 && n.w > 300 && n.m[5] <= rt.m[5] && n.m[5] + n.h >= rt.m[5] + rt.h).sort((x, y) => x.h - y.h)[0];
      if (!bx) continue; c = bx.m[5] - 24;
    } else {
      const next = flat.filter((n): n is TextNode => n.k === 't' && n.fs >= 19 && n.m[5] > t.m[5] + 100).sort((x, y) => x.m[5] - y.m[5])[0];
      if (!next) continue; c = next.m[5] - 16;
    } const y1 = t.m[5] + 12;
    const cut = (ns: SceneNode[]): SceneNode[] => ns.flatMap((n): SceneNode[] => {
      if (n.k === 'c') {
        const dd = (n as { d?: string }).d; const mm = dd && /^\s*M\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(dd);
        if (mm) { const cy = parseFloat(mm[2]); return cy >= y1 && cy < c ? [] : [n]; }
        const k = cut(n.n); return k.length ? [{ ...n, n: k }] : []; }
      const y = n.m[5]; return y >= y1 && y < c ? [] : [n];
    });
    cur = { ...cur, n: cut(cur.n), hs: cur.hs.filter((h) => !(h.y >= t.m[5] + t.h + 4 && h.y < c)) };
    rect[key] = { y: t.m[5] + t.h + 12, h: c - (t.m[5] + t.h + 12), t: { x: t.m[4], y: t.m[5], w: t.w, h: t.h } };
  }
  return Object.keys(rect).length ? { scene: cur, rect } : undefined;
}

export const NAV_RE = /^\u200f?(ضمان التجارة|جاهز للشحن|تخصيص سريع|الأعلى تقييمًا|الأعلى تقييما|مصانع موثّقة|طلب عروض أسعار|الخدمات|Trade Assurance|Ready to ship|Fast customization|Top ranking|Verified manufacturers|Request for Quotation|Services)\u200f?$/;
/** Desktop header: even gaps between the nav links (Figma spacing is uneven). Links and hotspots move together. */
function evenNav(scene: Scene, lang: 'ar' | 'en'): Scene {
  if (scene.w < 1000 || typeof document === 'undefined') return scene;
  const flat = nodesOf(scene);
  const row = flat.filter((n): n is TextNode => n.k === 't' && n.fs <= 18 && n.m[5] < 260 && n.m[5] > 100 && NAV_RE.test(n.c));
  if (row.length < 5) return scene;
  const y0 = row[0].m[5]; const same = row.filter((n) => Math.abs(n.m[5] - y0) < 8);
  if (same.length < 5) return scene;
  const ctx = document.createElement('canvas').getContext('2d'); if (!ctx) return scene;
  const tw = (n: TextNode) => { ctx.font = `${n.fw} ${n.fs}px ${n.ff}, Cairo, Inter, sans-serif`; return ctx.measureText(n.c.replace(/\u200f/g, '')).width; };
  const rtl = lang === 'ar'; const GAP = 30;
  const sorted = [...same].sort((a, b) => (rtl ? b.m[4] - a.m[4] : a.m[4] - b.m[4]));
  const dx = new Map<TextNode, number>(); const ranges: { x0: number; x1: number; d: number }[] = [];
  const anchor = rtl ? sorted[0].m[4] + sorted[0].w : sorted[0].m[4];
  let edge = anchor;
  for (const n of sorted) {
    const w = tw(n); const left = rtl ? edge - w : edge; const boxLeft = rtl ? left + w - n.w : left;
    const d = boxLeft - n.m[4]; dx.set(n, d); ranges.push({ x0: n.m[4] - 6, x1: n.m[4] + n.w + 6, d });
    edge = rtl ? left - GAP : left + w + GAP;
  }
  const mv = (ns: SceneNode[]): SceneNode[] => ns.map((n) => {
    if (n.k === 'c') return { ...n, n: mv(n.n) } as SceneNode;
    if (n.k === 't' && dx.has(n as TextNode)) { const t = n as TextNode; const m = [...t.m] as typeof t.m; m[4] += dx.get(t)!; return { ...t, m }; }
    return n;
  });
  const hs = scene.hs.map((h) => { if (Math.abs(h.y - y0) > 30) return h; const r = ranges.find((q) => h.x >= q.x0 - 4 && h.x + h.w <= q.x1 + 4); return r ? { ...h, x: h.x + r.d } : h; });
  return { ...scene, n: mv(scene.n), hs };
}
/** Home footer: every text below the footer line is white (secondary lines slightly softer). */
function whiteFooter(ns: SceneNode[], from: number): SceneNode[] {
  return ns.map((n) => n.k === 'c' ? { ...n, n: whiteFooter(n.n, from) } : n.k === 't' && n.m[5] >= from ? { ...n, col: n.fs <= 13 ? '#F2F6FB' : '#FFFFFF' } : n);
}
export function withExtraLinks(scene: Scene, slug: string, lang: 'ar' | 'en' = 'ar'): Scene {
  const hit = memo.get(scene);
  if (hit) return hit;
  const rq = moveRfq(scene, slug);
  const cr = catCut(rq, slug);
  const base = cr ? cr.scene : rq;
  const phoneFlow = slug === 'home' && base.w === 390 && !!cr;
  const sh = phoneFlow ? undefined : homeShift(base, slug);
  const built = build(sh ? sh.scene : base, slug, lang);
  const out = evenNav(langIcon(sh ? { ...built, n: whiteFooter(built.n, sh.y0 + sh.gap) } : phoneFlow ? { ...built, n: whiteFooter(built.n, FOOT_Y[390]) } : built), lang);
  if (cr) catRects.set(out, cr.rect);
  memo.set(scene, out);
  return out;
}

const USER = 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-4.400 0-8 2.200-8 5v1h16v-1c0-2.800-3.600-5-8-5z';
const USER_PLUS = 'M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-4.400 0-8 2.200-8 5v1h16v-1c0-2.800-3.600-5-8-5zM19 5h2v3h3v2h-3v3h-2v-3h-3V8h3z';
/** Footer logo without its white box, and header sign-in as icons only. */
/** The "Get the app" link is removed everywhere: there is no app. */
const APP_RE = /(حمّل التطبيق|حمل التطبيق|Get the app)\s*/g;
function stripApp(ns: SceneNode[], desk = false): SceneNode[] {
  return ns.map((n) => {
    if (n.k === 'c') return { ...n, n: stripApp(n.n, desk) };
    if (n.k === 't' && /^\u200f?(التوصيل إلى مصر|Deliver to Egypt)/.test(n.c)) return { ...n, c: '', a: '' };
    if (n.k === 't' && APP_RE.test(n.c)) { APP_RE.lastIndex = 0; return { ...n, c: n.c.replace(APP_RE, ''), a: n.a ? n.a.replace(APP_RE, '') : n.a }; }
    APP_RE.lastIndex = 0;
    if (desk && n.k === 't' && n.m[5] < 20 && n.col === '#c7d2e0' && n.fs === 12 && !/^\u200f?(التوصيل|Deliver)/.test(n.c)) return { ...n, fs: 13.5, fw: 700, col: '#ffffff', w: Math.round(n.w * 1.14) };
    return n;
  });
}

function tweak(scene0: Scene, lang: 'ar' | 'en'): Scene {
  const scene: Scene = { ...scene0, n: stripApp(scene0.n, scene0.w >= 1000) };
  const flat = nodesOf(scene);
  const imgs = flat.filter((n): n is ImageNode => n.k === 'i' && (n.ref.startsWith('b0ced0f') || n.ref.startsWith('a3fa9dfc')) && n.m[5] > scene.h * 0.5);
  const boxes = flat.filter((n): n is PathNode => n.k === 'p' && n.f === '#ffffff' && imgs.some((i) => n.m[4] <= i.m[4] + 1 && n.m[5] <= i.m[5] + 1 && n.m[4] + n.w >= i.m[4] + i.w - 1 && n.m[5] + n.h >= i.m[5] + i.h - 1 && n.w < 300 && n.h < 120));
  const logins = flat.filter((n): n is TextNode => n.k === 't' && n.m[5] < 110 && /^\u200f?(دخول|تسجيل الدخول|تسجيل)\u200f?$/.test(key(n)));
  if (!imgs.length && !logins.length) return scene;
  const map = (ns: SceneNode[]): SceneNode[] => ns.map((n) => {
    if (n.k === 'c') return { ...n, n: map(n.n) };
    if (imgs.includes(n as ImageNode)) return { ...(n as ImageNode), ref: (n as ImageNode).ref.startsWith('a3fa9dfc') ? 'footer-logo-2-v3' : 'footer-logo-v3' };
    if (boxes.includes(n as PathNode)) return { ...(n as PathNode), f: 'transparent' };
    if (logins.includes(n as TextNode)) return { ...(n as TextNode), c: '' };
    return n;
  });
  const add: SceneNode[] = [];
  const hs = [...scene.hs];
  logins.forEach((t) => {
    const y = scene.w >= 1000 ? 56 : t.m[5] + t.h / 2 - 12; const x = t.m[4] + t.w / 2 - 12;
    add.push({ k: 'p', m: [1, 0, 0, 1, x, y], w: 24, h: 24, d: USER, f: '#1b2733' });
    hs.push({ x: x - 6, y: y - 6, w: 36, h: 36, to: ROUTE_PREFIX + ACCT.replace('/ar/', `/${lang}/`) });
    if (scene.w >= 1000) {
      const px = lang === 'en' ? x + 40 : x - 40;
      add.push({ k: 'p', m: [1, 0, 0, 1, px, y], w: 24, h: 24, d: USER_PLUS, f: '#1b2733' });
      hs.push({ x: px - 6, y: y - 6, w: 36, h: 36, to: ROUTE_PREFIX + `action:account|/${lang}/sign-in` });
    }
  });
  return { ...scene, n: [...map(scene.n), ...add], hs };
}

/** Tablet/mobile footers: add the Company column (main pages) as an extra block under the link groups. */
const COMPANY: [string, string, string][] = [['الرئيسية', 'Home', 'home'], ['من نحن', 'About us', 'about'], ['تواصل معنا', 'Contact us', 'contact'], ['الخدمات', 'Services', 'category/services'], ['سياسة الشحن', 'Shipping policy', 'shipping'], ['سياسة الارتجاع', 'Return policy', 'returns'], ['سياسة الخصوصية', 'Privacy policy', 'privacy']];
function footerGrow(scene: Scene, lang: 'ar' | 'en'): Scene {
  if (scene.w >= 1000) return scene;
  const ar = lang === 'ar';
  const tn = nodesOf(scene).filter((n): n is TextNode => n.k === 't' && n.m[5] > scene.h * 0.6 && n.m[5] < scene.h - 60);
  const clean = (n: TextNode) => (n.a ?? n.c).replace(/[\u200f\u202a\u202c]/g, '').trim();
  const mob = scene.w < 600;
  const head = tn.filter((n) => (mob ? /^(الدعم|Support)$/ : /^(للموردين|Suppliers|For suppliers)$/).test(clean(n))).sort((a, b) => b.m[5] - a.m[5])[0];
  const buyers = tn.find((n) => /^(للمشترين|Buyers|For buyers)$/.test(clean(n))) ?? head;
  const link = tn.find((n) => n.m[5] > (head?.m[5] ?? 1e9) && n.m[5] < (head?.m[5] ?? 0) + 60);
  if (!head || !link || !buyers) return scene;
  const lastY = Math.max(...tn.filter((n) => n.m[5] > head.m[5] && n.m[5] < head.m[5] + 135).map((n) => n.m[5]));
  const y0 = lastY + 30;
  // Phone: lay the four link columns out 2x2 (Buyers | Suppliers, Support | Company) instead of one long list.
  const DX = ar ? -185 : 185; const ROW1 = mob ? 30 + COMPANY.length * 26 + 16 : 152;
  const gap = mob ? (buyers.m[5] + ROW1 + (lastY - head.m[5]) + 30 + 18) - y0 : 30 + Math.ceil(COMPANY.length / 2) * 26 + 18;
  const heads = mob ? tn.filter((n) => n.fs === 14 && n.m[5] >= buyers.m[5] - 2 && n.m[5] < y0).sort((x, y) => x.m[5] - y.m[5]) : [];
  const colOf = (y: number) => { let i = -1; heads.forEach((h, k) => { if (y >= h.m[5] - 3) i = k; }); return i; };
  const EDGE = ar && mob ? -23 : 0;
  const place = (y: number): [number, number] => { const i = colOf(y); if (i < 0 || y >= y0) return [0, 0]; const rowTop = buyers.m[5] + (i >= 1 ? ROW1 : 0); return [i === 0 || i === 2 ? DX : EDGE, rowTop - heads[i].m[5]]; };
  const moveCols = (ns: SceneNode[]): SceneNode[] => !mob ? ns : ns.map((n) => { if (n.k === 'c') return { ...n, n: moveCols(n.n) }; if (n.k !== 't' || n.m[5] < buyers.m[5] - 2) return n; const [dx, dy] = place(n.m[5]); return dx || dy ? { ...n, m: [n.m[0], n.m[1], n.m[2], n.m[3], n.m[4] + dx, n.m[5] + dy] as Matrix } : n; });
  const movedHs = (h: Hotspot): Hotspot => { if (!mob || h.y < buyers.m[5] - 8) return h; const [dx, dy] = place(h.y + 6); return { ...h, x: h.x + dx, y: h.y + dy }; };
  const mk = (src: TextNode, c: string, x: number, y: number, w: number): TextNode => ({ ...src, c: ar ? '\u200f' + c + '\u200f' : c, w, m: [src.m[0], src.m[1], src.m[2], src.m[3], x, y] as Matrix, a: c });
  const right = (src: TextNode, w: number) => (ar ? src.m[4] + src.w - w : src.m[4]);
  const W = mob ? link.w + 20 : 120;
  const cy = mob ? buyers.m[5] : y0; const cx = mob ? right(head, W) + (ar ? -23 : 0) : right(buyers, W);
  const nodes: TextNode[] = [mk(buyers, ar ? 'الشركة' : 'Company', cx, cy, W)];
  const hs: Hotspot[] = [];
  const colX = [mob ? cx : right(buyers, W), mob ? 0 : right(head, W)];
  COMPANY.forEach(([a, e, sl], i) => {
    const per = Math.ceil(COMPANY.length / 2); const col = mob ? 0 : i < per ? 0 : 1; const row = mob ? i : i % per;
    const x = colX[col]; const y = cy + 30 + row * 26;
    nodes.push(mk(link, ar ? a : e, x, y, W));
    hs.push({ x: x - 4, y: y - 6, w: W + 8, h: 28, to: ROUTE_PREFIX + `/${lang}/${sl}` });
  });
  const grow = (ns: SceneNode[]): SceneNode[] => ns.map((n) => n.k === 'p' && n.w >= scene.w - 2 && n.m[5] < y0 && n.m[5] + n.h > y0 + 20 ? { ...n, m: [n.m[0], n.m[1], n.m[2], n.m[3] * (n.h + gap) / n.h, n.m[4], n.m[5]] as Matrix, h: n.h + gap } : n.k === 'c' ? { ...n, n: grow(n.n) } : n);
  const shifted = grow(shiftNodes(moveCols(scene.n), y0, gap));
  return { ...scene, h: scene.h + gap, n: [...shifted, ...nodes], hs: [...scene.hs.map((h) => (h.y >= y0 ? { ...h, y: h.y + gap } : movedHs(h))), ...hs] };
}

/** Header actions (cart, messages, orders, account, sign in) are icon-only everywhere: drop their text labels, the icon tap areas stay. */
const ACTION_LABEL = /^[\u200f\u202a\u202c]*(السلة|الرسائل|الطلبات|دخول|حسابي|تسجيل الدخول|تسجيل|Cart|Messages|Orders|Sign in|Sign up|Account|Register)[\u200f\u202a\u202c]*$/;
function stripHeaderLabels(ns: SceneNode[]): SceneNode[] {
  return ns.filter((n) => !(n.k === 't' && n.m[5] < 100 && ACTION_LABEL.test(n.a ?? n.c))).map((n) => (n.k === 'c' ? { ...n, n: stripHeaderLabels(n.n) } : n));
}
/** Desktop header: adds a "Services" item (with dropdown) to the nav row, between the RFQ link and "Sell on Exeu". */
function withServicesNav(scene: Scene, lang: 'ar' | 'en'): Scene {
  if (scene.w < 1000) return scene;
  const rfq = nodesOf(scene).find((n): n is TextNode => n.k === 't' && n.m[5] < 240 && /^(طلب عروض أسعار|Request for Quotation)$/i.test((n.a ?? n.c).replace(/[\u200f\u202a\u202c]/g, '').trim()));
  if (!rfq) return scene;
  const label = lang === 'ar' ? 'الخدمات' : 'Services';
  const w = lang === 'ar' ? 44 : 62;
  const x = lang === 'ar' ? rfq.m[4] - 28 - w : rfq.m[4] + rfq.w + 28;
  const node: TextNode = { ...rfq, c: lang === 'ar' ? '\u200f' + label + '\u200f' : label, a: label, w, m: [rfq.m[0], rfq.m[1], rfq.m[2], rfq.m[3], x, rfq.m[5]] as Matrix };
  const help = nodesOf(scene).find((n): n is TextNode => n.k === 't' && n.m[5] < 50 && /^(مركز المساعدة|Help Center)$/.test((n.a ?? n.c).replace(/[\u200f\u202a\u202c]/g, '').trim()));
  const nodes: SceneNode[] = [node]; const hs: Hotspot[] = [];
  if (help) {
    const al = lang === 'ar' ? 'Exeu AI' : 'Exeu AI'; const aw = 84;
    const ax = lang === 'ar' ? 1000 : 345;
    nodes.push({ ...help, c: lang === 'ar' ? '\u200f' + al + '\u200f' : al, a: al, w: aw, col: '#E3BC5B', fw: 700, m: [help.m[0], help.m[1], help.m[2], help.m[3], ax, help.m[5]] as Matrix } as TextNode);
    hs.push({ x: ax - 6, y: 4, w: aw + 12, h: 30, to: ROUTE_PREFIX + `/${lang}/ai-mode` });
  }
  return { ...scene, n: [...scene.n, ...nodes], hs: [...scene.hs, ...hs], svc: { x: x - 6, y: rfq.m[5] - 6, w: w + 24, h: rfq.h + 12 } };
}
/** Animated accent line under each footer column title (drawn by SceneView when it scrolls into view). */
function footerUnderlines(scene: Scene, lang: 'ar' | 'en'): Scene {
  const re = /^(للمشترين|للموردين|الدعم|الشركة|Buyers|For buyers|Suppliers|For suppliers|Support|Company)$/;
  const ul = nodesOf(scene).filter((n): n is TextNode => n.k === 't' && n.m[5] > scene.h * 0.6 && re.test((n.a ?? n.c).replace(/[\u200f\u202a\u202c]/g, '').trim()))
    .map((n) => ({ x: lang === 'ar' ? n.m[4] + n.w - 34 : n.m[4], y: n.m[5] + n.h + 1, w: 34 }));
  return ul.length ? { ...scene, ul } : scene;
}
function build(scene0: Scene, slug: string, lang: 'ar' | 'en'): Scene {
  const isSite = !famOf(slug) && slug !== 'sign-in' && !/^(admin|buyer|supplier)-/.test(slug);
  const scene = isSite ? withServicesNav(footerUnderlines(footerGrow(scene0, lang), lang), lang) : scene0;
  const L = (to: string) => to.replace(/\/ar\//g, `/${lang}/`);
  const extra: Hotspot[] = [];
  for (const r of RULES) {
    if (r.slugs !== '*' && !r.slugs.includes(slug)) continue;
    const cands = nodesOf(scene).filter((n): n is TextNode => n.k === 't' && r.re.test(key(n)) && (!r.headerOnly || n.m[5] < 240));
    for (const t of cands.length ? cands : (nodesOf(scene).filter((n): n is TextNode => n.k === 't' && r.re.test(key(n))).slice(0, 1))) {
      if (r.headerOnly && t.m[5] >= 240) continue;
      const b = (r.tight ? undefined : shapeAround(scene, t)) ?? (() => { const x = textBox(t); return { x: x.x - 8, y: x.y - 6, w: x.w + 16, h: x.h + 12 }; })();
      let bb = b;
      if (slug === 'home' && scene.w < 1000 && t.m[5] > 350 && t.m[5] < 760 && r.slugs !== '*') { const cx = t.m[4] + t.w / 2; const x0 = Math.min(b.x, cx - 44); const x1 = Math.max(b.x + b.w, cx + 44); bb = { x: x0, y: t.m[5] - 92, w: x1 - x0, h: t.h + 104 }; }
      extra.push({ ...bb, to: ROUTE_PREFIX + L(r.to) });
    }
  }
  // Mobile/tablet header cart + messages icons (no text in the Figma, so no text hotspot existed).
  if (scene.w < 1000 && !famOf(slug) && slug !== 'sign-in') {
    if (scene.w < 600) extra.push(lang === 'en' ? { x: scene.w - 66, y: 6, w: 58, h: 46, to: ROUTE_PREFIX + L('/ar/shopping-cart') } : { x: 8, y: 6, w: 58, h: 46, to: ROUTE_PREFIX + L('/ar/shopping-cart') }, lang === 'en' ? { x: scene.w - 114, y: 6, w: 46, h: 46, to: ROUTE_PREFIX + L('/ar/messenger') } : { x: 68, y: 6, w: 46, h: 46, to: ROUTE_PREFIX + L('/ar/messenger') });
    else { const cx = lang === 'ar' ? 98 : 652, ax = lang === 'ar' ? 40 : 710; extra.push({ x: cx - 14, y: 6, w: 46, h: 52, to: ROUTE_PREFIX + L('/ar/shopping-cart') }, { x: ax - 14, y: 6, w: 46, h: 52, to: ROUTE_PREFIX + ACCT.replace('/ar/', `/${lang}/`) }); }
  }
  const covered = (t: TextNode) => { const cx = t.m[4] + t.w / 2, cy = t.m[5] + t.h / 2; return [...scene.hs, ...extra].some((h) => cx >= h.x && cx <= h.x + h.w && cy >= h.y && cy <= h.y + h.h); };
  const fam = famOf(slug);
  const big = scene.w >= 1000;
  for (const t of nodesOf(scene)) {
    if (t.k !== 't') continue;
    const txt = key(t).trim();
    let navs: Nav[] | undefined; let ok = false;
    if (fam) {
      navs = FAMILY[fam];
      ok = big ? t.m[4] > 1190 && t.m[5] < 640 : scene.w > 600 ? (t.m[4] > 590 && t.m[5] < 640) || t.m[5] < 110 : t.m[5] > scene.h - 70;
    } else {
      navs = PUBLIC_NAV;
      ok = t.m[5] < (big ? 160 : 110) || t.m[5] > scene.h - (big ? 340 : 480);
    }
    if (!ok || !navs || (covered(t) && !(big && !fam && t.m[5] < 160 && t.m[5] > 120))) continue;
    const hit = navs.find(([re]) => re.test(txt));
    if (!hit) continue;
    const b = textBox(t);
    const tab = !big && scene.w < 600 && t.m[5] > scene.h - 70;
    extra.push(tab ? { x: b.x + b.w / 2 - 36, y: t.m[5] - 34, w: 72, h: 52, to: ROUTE_PREFIX + L(hit[1]) } : { x: b.x - 8, y: b.y - 8, w: b.w + 16, h: b.h + 16, to: ROUTE_PREFIX + L(hit[1]) });
  }
  // The Figma has no menu frame: the mobile/tablet hamburger (three 18px bars in the header) opens the site menu.
  const bars = nodesOf(scene).filter((n): n is PathNode => n.k === 'p' && Math.abs(n.w - 18) < 1.5 && n.h < 2 && n.m[5] > 10 && n.m[5] < 60 && (lang === 'en' ? n.m[4] < scene.w * 0.5 : n.m[4] > scene.w * 0.5));
  if (bars.length >= 3) {
    const x = Math.min(...bars.map((b) => b.m[4])); const y = Math.min(...bars.map((b) => b.m[5]));
    extra.push({ x: x - 14, y: y - 14, w: 46, h: 44, to: ROUTE_PREFIX + 'action:menu|#' });
  }
  // Language pill in the desktop header.
  for (const t of nodesOf(scene)) {
    if (t.k !== 't' || t.m[5] > 40 || covered(t)) continue;
    const k = key(t).trim();
    if (k === 'EN' || k === 'AR') { const b = textBox(t); extra.push({ x: b.x - 8, y: b.y - 4, w: b.w + 16, h: b.h + 8, to: ROUTE_PREFIX + `/${k.toLowerCase()}/${slug}` }); }
  }
  const out = tweak({ ...scene, hs: [...scene.hs, ...extra] }, lang);
  const home = ROUTE_PREFIX + `/${lang}/home`;
  const logos = nodesOf(out).filter((n): n is ImageNode => n.k === 'i' && /^(f32725|5d2490|a3fa9d|footer-logo)/.test(n.ref));
  const camera = nodesOf(out).filter((n): n is PathNode => n.k === 'p' && Math.abs(n.w - 18) < 1 && Math.abs(n.h - 13) < 1 && n.m[5] < 110);
  const extraCol = (() => {
    const NO = { n: [] as TextNode[], hs: [] as Hotspot[], ul: undefined as { x: number; y: number; w: number } | undefined };
    if (out.w < 1000) return NO;
    const tn = nodesOf(out).filter((n): n is TextNode => n.k === 't' && n.m[5] > 1500);
    const clean = (n: TextNode) => n.c.replace(/[\u200f\u202a\u202c]/g, '');
    const title = tn.find((n) => /^(للمشترين|Buyers)$/.test(clean(n)));
    const link = tn.find((n) => /^(تصفح المنتجات|Browse products)$/.test(clean(n)));
    if (!title || !link) return NO;
    const ar = lang === 'ar';
    const items: [string, string, string][] = ar
      ? [['الرئيسية', 'home', ''], ['من نحن', 'about', ''], ['تواصل معنا', 'contact', ''], ['سياسة الشحن', 'shipping', ''], ['سياسة الارتجاع', 'returns', ''], ['سياسة الخصوصية', 'privacy', '']]
      : [['Home', 'home', ''], ['About us', 'about', ''], ['Contact us', 'contact', ''], ['Shipping policy', 'shipping', ''], ['Return policy', 'returns', ''], ['Privacy policy', 'privacy', '']];
    const W = 190, x = ar ? 1080 - W : 360;
    const mk = (src: TextNode, c: string, y: number): TextNode => ({ ...src, c: ar ? '\u200f' + c + '\u200f' : c, w: W, m: [src.m[0], src.m[1], src.m[2], src.m[3], x, y] as Matrix, a: c });
    const nodes = [mk(title, ar ? 'الشركة' : 'Company', title.m[5]), ...items.map(([c], i) => mk(link, c, link.m[5] + 25 * i))];
    return { n: nodes, hs: items.map(([, to], i) => ({ x: x - 4, y: link.m[5] + 25 * i - 6, w: W + 8, h: 28, to: ROUTE_PREFIX + `/${lang}/${to}` })), ul: { x: ar ? x + W - 34 : x, y: title.m[5] + title.h + 1, w: 34 } };
  })();
  const res = { ...out, ul: [...(out.ul ?? []), ...(extraCol.ul ? [extraCol.ul] : [])], n: [...out.n, ...extraCol.n], hs: [...out.hs, ...extraCol.hs, ...logos.map((n) => ({ x: n.m[4], y: n.m[5], w: n.w, h: n.h, to: home })), ...camera.map((n) => ({ x: n.m[4] - 8, y: n.m[5] - 8, w: 34, h: 30, to: ROUTE_PREFIX + `/${lang}/image-search` }))] };
  const CART = 'M1 3L5 3L5.6 5L22 5L19.5 13.5L8.2 13.5L8.8 15.5L20 15.5L20 17.5L6.8 17.5L3.4 5L1 5ZM9.5 19L10.5 19L12 20.5L12 21.5L10.5 23L9.5 23L8 21.5L8 20.5ZM17.5 19L18.5 19L20 20.5L20 21.5L18.5 23L17.5 23L16 21.5L16 20.5Z';
  // Tablet header: the Figma draws two empty boxes with text labels. Make them real cart / account icons.
  const tabletIcons = res.w >= 600 && res.w < 1000 ? res.n.map((n) => {
    if (n.k !== 'p' || n.w !== 18 || n.h !== 16 || n.m[5] !== 20) return n;
    const cartX = lang === 'ar' ? 98 : 652;
    return { ...n, m: [1, 0, 0, 1, n.m[4] - 3, 16] as Matrix, w: 24, h: 24, d: n.m[4] === cartX ? CART : USER, f: '#1b2733' };
  }) : res.n;
  return { ...res, n: stripHeaderLabels(tabletIcons) };
}

/** Mobile frames end with a 68px tab bar. Split it off so the page can pin it to the bottom of the screen. */
export function splitTabBar(scene: Scene): { main: Scene; bar: Scene } | undefined {
  const y0 = scene.h - 68;
  const isBar = (n: SceneNode): boolean => n.k === 'c' ? n.n.length > 0 && n.n.every(isBar) : n.m[5] >= y0 - 0.5 && n.m[5] >= scene.h - 70;
  const barNodes = scene.n.filter(isBar);
  if (scene.w > 500 || barNodes.length < 6) return undefined;
  const sh = (ns: SceneNode[]): SceneNode[] => ns.map((n) => n.k === 'c' ? { ...n, d: shiftPath(n.d, -y0), n: sh(n.n) } : { ...n, m: [n.m[0], n.m[1], n.m[2], n.m[3], n.m[4], n.m[5] - y0] as Matrix });
  return {
    main: { ...scene, n: scene.n.filter((n) => !isBar(n)), hs: scene.hs.filter((h) => h.y < y0) },
    bar: { ...scene, h: 68, n: sh(barNodes), hs: scene.hs.filter((h) => h.y >= y0).map((h) => ({ ...h, y: h.y - y0 })) },
  };
}

/** Home welcome card for a signed-in visitor: "Sign in / Join free" become "My account / My orders". */
export function signedInCard(scene: Scene, lang: 'ar' | 'en'): Scene {
  const flat = nodesOf(scene);
  const hit = flat.filter((n): n is TextNode => n.k === 't' && n.m[5] > 110 && /^\u200f?(تسجيل الدخول|انضم مجانًا|Sign in|Join free)\u200f?$/.test(key(n)));
  if (!hit.length) return scene;
  const isIn = (n: TextNode) => /تسجيل الدخول|Sign in/.test(key(n));
  const map = (ns: SceneNode[]): SceneNode[] => ns.map((n) => {
    if (n.k === 'c') return { ...n, n: map(n.n) };
    if (hit.includes(n as TextNode)) { const t = n as TextNode; return { ...t, c: lang === 'en' ? (isIn(t) ? 'My account' : 'My orders') : (isIn(t) ? 'حسابي' : 'طلباتي'), a: isIn(t) ? 'My account' : 'My orders' }; }
    return n;
  });
  const hs = scene.hs.map((h) => {
    const t = hit.find((x) => h.x <= x.m[4] + x.w && h.x + h.w >= x.m[4] && h.y <= x.m[5] + x.h && h.y + h.h >= x.m[5]);
    return t ? { ...h, to: ROUTE_PREFIX + (isIn(t) ? `action:account|/${lang}/sign-in` : `/${lang}/orders-details`) } : h;
  });
  return { ...scene, n: map(scene.n), hs };
}

const GLOBE = 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm6.93 6h-2.95a15.65 15.65 0 00-1.38-3.56A8.03 8.03 0 0118.92 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.987 7.987 0 015.08 16zm2.95-8H5.08a7.987 7.987 0 014.33-3.56A15.65 15.65 0 008.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 01-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z';
/** Language link in the dark utility bar: globe icon + small arrow so it reads as a language switcher. */
function langIcon(scene: Scene): Scene {
  const t = nodesOf(scene).find((n): n is TextNode => n.k === 't' && n.m[5] < 70 && /^\u200f?(English|العربية)\u200f?$/.test(key(n)));
  if (!t) return scene;
  const left = t.m[4] + t.w / 2 < scene.w / 2; const sz = 16; const y = t.m[5] + t.h / 2 - sz / 2;
  const gx = left ? t.m[4] + t.w + 6 : t.m[4] - sz - 6;
  const cx = left ? gx + sz + 2 : gx - 12;
  const add: SceneNode[] = [
    { k: 'p', m: [sz / 24, 0, 0, sz / 24, gx, y], w: 24, h: 24, d: GLOBE, f: '#ffffff' },
    { k: 'p', m: [0.5, 0, 0, 0.5, cx, y + 2], w: 24, h: 24, d: 'M7 10l5 5 5-5z', f: '#ffffff' },
  ];
  return { ...scene, n: [...scene.n, ...add] };
}

const extent = (n: SceneNode): [number, number] => {
  if (n.k === 'c') { let a = 1e9, b = -1e9; for (const c of n.n) { const [x, y] = extent(c); a = Math.min(a, x); b = Math.max(b, y); } return [a, b]; }
  const hh = Math.max(n.h || 0, 1) * Math.max(Math.abs(n.m[3]), Math.abs(n.m[1]), 0.01) + (n.w || 0) * Math.abs(n.m[2]);
  return [n.m[5] - 4, n.m[5] + hh + 4];
};
/** Cut a horizontal band [y0,y1) out of a scene (phone home flow). Nodes crossing the band edge are kept and clipped by the band. */
export function sliceScene(s: Scene, y0: number, y1: number): Scene {
  const keep = s.n.filter((n) => { const [a, b] = extent(n); return b >= y0 && a < y1; }).map((n) => moveY(n, -y0));
  const hs = s.hs.filter((h) => h.y + h.h > y0 && h.y < y1).map((h) => ({ ...h, y: h.y - y0 }));
  const ul = s.ul?.filter((u) => u.y + 3 > y0 && u.y < y1).map((u) => ({ ...u, y: u.y - y0 }));
  return { ...s, h: y1 - y0, n: keep, hs, ul };
}
