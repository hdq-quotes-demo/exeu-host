import { useEffect, useState, type ReactNode } from 'react';
import { egp } from '../site/money';
import { useLocation } from 'react-router-dom';
import { api, getSession } from '../lib/api';
import { nodesOf, shapeAround, textBox } from './anchors';
import type { Lang, PathNode, Scene, TextNode } from './types';

/**
 * Data bindings replace the sample text of a Figma frame with live API values, keeping the design's layout.
 * A binding returns per-node overrides; nodes are matched by their position in the design, not by text.
 */
export interface Overrides {
  text: Map<TextNode, string>;
  fill: Map<PathNode, string>;
  color: Map<TextNode, string>;
  /** Extra live layer drawn above the scene, in design coordinates. */
  layer?: ReactNode;
  pills?: { x: number; y: number; w: number; h: number; row: number; to?: string }[];
}
/** Latest API rows of each bound page, used by row actions. */
export const boundData: Record<string, unknown> = {};
export const emptyOverrides = (): Overrides => ({ text: new Map(), fill: new Map(), color: new Map() });

interface OrderRow { number: string; status: string; total: number; supplier: string; supplierAr: string; lines: { titleEn: string; titleAr: string }[] }
interface OrdersResponse { counts: { all: number; inProduction: number; shipped: number; delivered: number }; items: OrderRow[] }

const usd = (n: number) => egp(n, location.pathname.startsWith('/en') ? 'en' : 'ar');
const STATUS_LABEL = ['Shipped', 'InProduction', 'Delivered', 'Paid']; // order of the sample rows in the design

function buyerOrders(scene: Scene, lang: Lang, data: OrdersResponse): Overrides {
  const o = emptyOverrides();
  if (scene.w < 600) {
    const m = mobileCards<OrderRow>({ url: '', cells: (d) => [d.number], status: (d) => d.status, m: (d, l) => [l === 'ar' ? d.supplierAr : d.supplier, usd(d.total)] }, scene, lang, data.items);
    const nums = nodesOf(scene).filter((t): t is TextNode => t.k === 't' && /^\d+$/.test(t.c.replace(/[\u200f\u202a\u202c]/g, '')) && t.fs >= 20 && t.m[5] < 400).sort((a, b) => (Math.round(a.m[5] / 50) - Math.round(b.m[5] / 50)) || (lang === 'ar' ? b.m[4] - a.m[4] : a.m[4] - b.m[4]));
    [data.counts.all, data.counts.inProduction, data.counts.shipped, data.counts.delivered].forEach((c, i) => nums[i] && m.text.set(nums[i], String(c)));
    return m;
  }
  const texts = nodesOf(scene).filter((n): n is TextNode => n.k === 't');
  // Summary tiles: the four big numbers sit on one row under their labels.
  const nums = texts.filter((t) => /^\d+$/.test(t.c.replace(/\u200f/g, '')) && t.fs >= 20).sort((a, b) => lang === 'ar' ? b.m[4] - a.m[4] : a.m[4] - b.m[4]);
  const counts = [data.counts.all, data.counts.inProduction, data.counts.shipped, data.counts.delivered];
  nums.slice(0, 4).forEach((n, i) => o.text.set(n, String(counts[i])));
  // Table rows: group the row texts by their y position.
  const rowTexts = texts.filter((t) => /^[\u200f]?EN-\d+/.test(t.c)).sort((a, b) => a.m[5] - b.m[5]);
  const sampleStatus = new Map<string, { fill?: string; color?: string; text: string }>();
  rowTexts.forEach((numNode, idx) => {
    const y = numNode.m[5];
    const row = texts.filter((t) => Math.abs(t.m[5] - y) <= 4).sort((a, b) => lang === 'ar' ? b.m[4] - a.m[4] : a.m[4] - b.m[4]);
    const statusNode = row[row.length - 1];
    const pill = shapeAround(scene, statusNode);
    const pillNode = pill && nodesOf(scene).find((n): n is PathNode => n.k === 'p' && n.m[4] === pill.x && n.m[5] === pill.y && n.w === pill.w);
    sampleStatus.set(STATUS_LABEL[idx] ?? `x${idx}`, { fill: pillNode?.f, color: statusNode.col, text: statusNode.c });
  });
  rowTexts.forEach((numNode, idx) => {
    const y = numNode.m[5];
    const row = texts.filter((t) => Math.abs(t.m[5] - y) <= 4).sort((a, b) => lang === 'ar' ? b.m[4] - a.m[4] : a.m[4] - b.m[4]);
    const [cNum, cSup, cItems, cTotal, cStatus] = row;
    const d = data.items[idx];
    const pill = shapeAround(scene, cStatus);
    const pillNode = pill && nodesOf(scene).find((n): n is PathNode => n.k === 'p' && n.m[4] === pill.x && n.m[5] === pill.y && n.w === pill.w);
    if (!d) { for (const c of row) o.text.set(c, ''); if (pillNode) o.fill.set(pillNode, 'transparent'); return; }
    o.text.set(cNum, d.number);
    o.text.set(cSup, lang === 'ar' ? d.supplierAr : d.supplier);
    const line = d.lines[0];
    o.text.set(cItems, line ? (lang === 'ar' ? line.titleAr : line.titleEn) : '');
    o.text.set(cTotal, usd(d.total));
    const style = sampleStatus.get(d.status === 'Shipped' ? 'Shipped' : d.status === 'InProduction' ? 'InProduction' : d.status === 'Delivered' ? 'Delivered' : 'Paid');
    if (style) { const lbl = STATUS[d.status]; const known = ['Shipped', 'InProduction', 'Delivered'].includes(d.status); o.text.set(cStatus, known || !lbl ? style.text : (lang === 'ar' ? (d.status === 'Pending' ? 'قيد الانتظار' : lbl.ar) : lbl.en)); o.color.set(cStatus, style.color ?? cStatus.col); if (pillNode && style.fill) o.fill.set(pillNode, style.fill); }
  });
  return o;
}


/** Content area of an admin frame: the dark sidebar sits on the right in Arabic and on the left in English. */
const inMain = (t: TextNode, w: number, lang: Lang) => t.m[4] > 8 && (w < 600 || w >= 1000 ? (lang === 'ar' ? t.m[4] + t.w < 1200 : t.m[4] > 280) : (lang === 'ar' ? t.m[4] + t.w < 568 : t.m[4] > 200));
// ---- Generic table binder: rows and columns are located from the design's header row. ----
type Cls = 'good' | 'info' | 'warn' | 'bad';
/** Fallback pill colours when the Figma table has no pill of that kind (e.g. no red pill in the products table). */
const FALL: Partial<Record<Cls, { fill: string; col: string }>> = { bad: { fill: '#FEE2E2', col: '#B91C1C' }, warn: { fill: '#FEF3C7', col: '#B45309' }, good: { fill: '#DCFCE7', col: '#166534' }, info: { fill: '#E0ECFF', col: '#1D4ED8' } };
const hueClass = (hex: string | undefined): Cls | undefined => {
  const m = /^#?([0-9a-f]{6})/i.exec(hex ?? ''); if (!m) return undefined;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  if (r > g && r > b) return g > 0x90 ? 'warn' : 'bad';
  if (g >= r && g >= b) return 'good';
  return 'info';
};
const STATUS: Record<string, { cls: Cls; en: string; ar: string }> = {
  Active: { cls: 'good', en: 'Active', ar: 'نشط' }, Verified: { cls: 'good', en: 'Verified', ar: 'موثّق' },
  Unverified: { cls: 'warn', en: 'Unverified', ar: 'غير موثّق' }, Suspended: { cls: 'bad', en: 'Suspended', ar: 'موقوف' },
  Pending: { cls: 'warn', en: 'Pending', ar: 'قيد المراجعة' }, Approved: { cls: 'good', en: 'Approved', ar: 'تمت الموافقة' },
  Rejected: { cls: 'bad', en: 'Rejected', ar: 'مرفوض' }, Draft: { cls: 'info', en: 'Draft', ar: 'مسودة' },
  Shipped: { cls: 'good', en: 'Shipped', ar: 'تم الشحن' }, Delivered: { cls: 'good', en: 'Delivered', ar: 'تم التسليم' },
  InProduction: { cls: 'info', en: 'In production', ar: 'قيد التصنيع' }, Paid: { cls: 'info', en: 'Paid', ar: 'مدفوع' },
  Open: { cls: 'warn', en: 'Open', ar: 'مفتوح' }, Quoted: { cls: 'good', en: 'Quoted', ar: 'وصلت عروض' }, Closed: { cls: 'info', en: 'Closed', ar: 'مغلق' }, Flagged: { cls: 'bad', en: 'Flagged', ar: 'قيد المراجعة' },
  AwaitReply: { cls: 'warn', en: 'Awaiting your reply', ar: 'بانتظار ردك' }, Priced: { cls: 'info', en: 'Quoted', ar: 'تم التسعير' },
  Won: { cls: 'good', en: 'Your quote was accepted', ar: 'تم قبول عرضك' }, Lost: { cls: 'bad', en: 'Closed - another quote accepted', ar: 'أُغلق - قُبل عرض آخر' },
  Accepted: { cls: 'good', en: 'Approved', ar: 'معتمد' },
  Scheduled: { cls: 'info', en: 'Scheduled', ar: 'مجدول' }, Held: { cls: 'bad', en: 'On hold', ar: 'معلق' }, Transferred: { cls: 'good', en: 'Transferred', ar: 'تم التحويل' },
  Cancelled: { cls: 'bad', en: 'Cancelled', ar: 'ملغي' }, Disputed: { cls: 'bad', en: 'Disputed', ar: 'متنازع عليه' },
};
interface TableSpec<T> { m?: (d: T, lang: Lang) => [string, string]; y?: [number, number]; rowAction?: boolean; actionCol?: number; url: string; cells: (d: T, lang: Lang) => string[]; status?: (d: T) => string; statusCol?: number }
/** Mobile admin frames list the rows as 96px cards: title, status pill, two detail lines. */
function mobileCards<T>(spec: TableSpec<T>, scene: Scene, lang: Lang, data: T[]): Overrides {
  const o = emptyOverrides();
  if (!spec.m) return o;
  const all = nodesOf(scene);
  const pillOf = (t: TextNode) => { const p = shapeAround(scene, t); return p && all.find((n): n is PathNode => n.k === 'p' && n.m[4] === p.x && n.m[5] === p.y && n.w === p.w); };
  const texts = all.filter((t): t is TextNode => t.k === 't' && t.m[5] > 330 && t.m[5] < scene.h - 80);
  const sorted = [...texts].sort((a, b) => a.m[5] - b.m[5]);
  const cards: TextNode[][] = [];
  sorted.forEach((t) => { const last = cards[cards.length - 1]; if (last && t.m[5] - last[last.length - 1].m[5] < 36) last.push(t); else cards.push([t]); });
  for (let i = cards.length - 1; i >= 0; i--) if (cards[i].length < 4 || cards[i].length > 5) cards.splice(i, 1);
  const styles = new Map<Cls, { fill?: string; col: string }>();
  const parts = cards.map((c) => { const s = [...c].sort((a, b) => a.m[5] - b.m[5]); const top = s.slice(0, 2); const pill = top.reduce((a, b) => (lang === 'ar' ? (a.m[4] <= b.m[4] ? a : b) : (a.m[4] >= b.m[4] ? a : b))); return { pill, title: top.find((x) => x !== pill)!, l2: s[2], l3: s[3] }; }).filter((x) => x.title && x.pill);
  parts.forEach(({ pill }) => { const p = pillOf(pill); const cl = hueClass(p?.f); if (cl && !styles.has(cl)) styles.set(cl, { fill: p?.f, col: pill.col }); });
  parts.forEach((c, i) => {
    const d = data[i];
    if (!d) { [c.title, c.pill, c.l2, c.l3].forEach((t) => t && o.text.set(t, '')); const p = pillOf(c.pill); if (p) o.fill.set(p, 'transparent'); return; }
    o.text.set(c.title, spec.cells(d, lang)[0]);
    const [a, b] = spec.m!(d, lang);
    if (c.l2) o.text.set(c.l2, a);
    if (c.l3) o.text.set(c.l3, b);
    if (spec.status) {
      const st = STATUS[spec.status(d)] ?? STATUS.Pending; o.text.set(c.pill, st[lang]);
      const sty = styles.get(st.cls) ?? FALL[st.cls]; const p = pillOf(c.pill);
      if (sty) { o.color.set(c.pill, sty.col); if (p && sty.fill) o.fill.set(p, sty.fill); }
    }
  });
  return o;
}
function tableBinder<T>(spec: TableSpec<T>) {
  return (scene: Scene, lang: Lang, data: T[]): Overrides => {
    if (scene.w < 600) return mobileCards(spec, scene, lang, data);
    const o = emptyOverrides();
    const all = nodesOf(scene);
    const texts = all.filter((t): t is TextNode => t.k === 't' && t.m[5] > (spec.y?.[0] ?? (scene.w < 1000 ? 420 : 330)) && t.m[5] < (spec.y?.[1] ?? 760) && inMain(t, scene.w, lang));
    const ys = [...new Set(texts.map((t) => Math.round(t.m[5] / 8)))].sort((a, b) => a - b);
    const base = ys.map((y) => texts.filter((t) => Math.round(t.m[5] / 8) === y));
    const anchors = base.filter((g) => g.length >= 3);
    if (anchors.length < 2) return o;
    const ay = anchors.map((g) => g[0].m[5]);
    const groups: TextNode[][] = anchors.map(() => []);
    texts.forEach((t) => { let bi = 0; ay.forEach((y, i) => { if (Math.abs(y - t.m[5]) < Math.abs(ay[bi] - t.m[5])) bi = i; }); if (Math.abs(ay[bi] - t.m[5]) <= 24) groups[bi].push(t); });
    const [header, ...rows] = groups;
    const centers = header.map((t) => t.m[4] + t.w / 2);
    const colOf = (t: TextNode) => { const c = t.m[4] + t.w / 2; let best = 0; centers.forEach((x, i) => { if (Math.abs(x - c) < Math.abs(centers[best] - c)) best = i; }); return best; };
    const order = header.map((_, i) => i).sort((a, b) => lang === 'ar' ? centers[b] - centers[a] : centers[a] - centers[b]);
    const pillOf = (t: TextNode) => { const p = shapeAround(scene, t); return p && all.find((n): n is PathNode => n.k === 'p' && n.m[4] === p.x && n.m[5] === p.y && n.w === p.w); };
    const styles = new Map<Cls, { fill?: string; col: string }>();
    const sc = spec.statusCol ?? -1;
    if (sc >= 0) rows.forEach((r) => { const t = r.find((x) => order.indexOf(colOf(x)) === sc && !r.some((y) => y !== x && colOf(y) === colOf(x) && y.m[5] < x.m[5])); const p = t && pillOf(t); const cl = hueClass(p?.f); if (t && cl && !styles.has(cl)) styles.set(cl, { fill: p?.f, col: t.col }); });
    rows.forEach((r, i) => {
      const d = data[i];
      const cells = d ? spec.cells(d, lang) : [];
      r.forEach((t) => {
        const ci = order.indexOf(colOf(t));
        const isStatus = ci === sc;
        const p = isStatus ? pillOf(t) : undefined;
        if (!d) { o.text.set(t, ''); if (p) o.fill.set(p, 'transparent'); return; }
        if (isStatus && spec.status) {
          const st = STATUS[spec.status(d)] ?? STATUS.Pending;
          o.text.set(t, st[lang]);
          const sty = styles.get(st.cls) ?? FALL[st.cls];
          if (sty) { o.color.set(t, sty.col); if (p && sty.fill) o.fill.set(p, sty.fill); }
        } else if (cells[ci] !== undefined) o.text.set(t, cells[ci]);
      });
    });
    const ac = spec.actionCol ?? sc;
    if (spec.rowAction && ac >= 0) rows.forEach((r, i) => {
      if (!data[i]) return;
      const t = r.find((x) => order.indexOf(colOf(x)) === ac);
      if (t) { const b = textBox(t); (o.pills ??= []).push({ x: b.x - 14, y: b.y - 10, w: b.w + 28, h: b.h + 20, row: i }); }
    });
    return o;
  };
}
interface Prod { status?: string; rejectReason?: string; sku?: string; titleEn: string; titleAr: string; moq: number; priceMin: number; supplierNameEn: string; supplierNameAr: string; published?: boolean }
const n0 = (n: number) => n.toLocaleString('en-US');
const dateOf = (iso: string, lang: Lang) => new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { month: 'short', day: '2-digit' });
const bindSupplierProductsBase = tableBinder<Prod & { id: number }>({ rowAction: true, m: (d, l) => [`DT-${1000 + d.id} | ${n0(d.moq)}`, d.status === 'Rejected' ? (l === 'ar' ? 'سبب الرفض: ' : 'Rejected: ') + (d.rejectReason || (l === 'ar' ? 'بدون سبب' : 'no reason given')) : (l === 'ar' ? 'السعر: ' : 'Price: ') + `US$ ${d.priceMin}`], url: '/supplier/products', statusCol: 4, status: (d) => (d as { status?: string }).status ?? 'Active',
  cells: (d, l) => { const ti = l === 'ar' ? d.titleAr : d.titleEn; const why = d.status === 'Rejected' ? (l === 'ar' ? ' (السبب: ' : ' (Reason: ') + (d.rejectReason || (l === 'ar' ? 'بدون سبب' : 'none')).slice(0, 40) + ')' : ''; return [ti.slice(0, why ? 22 : 80) + why, `DT-${1000 + d.id}`, n0(d.moq), `US$ ${d.priceMin}`, '']; } });
/** Desktop: the Figma table only has 5 rows. With more products the rows are replaced by a scrollable list of ALL products. */
const SP_ST: Record<string, [string, string, string, string]> = { Active: ['نشط', 'Active', '#DCFCE7', '#166534'], Pending: ['قيد المراجعة', 'In review', '#FEF3C7', '#B45309'], Rejected: ['مرفوض', 'Rejected', '#FEE2E2', '#B91C1C'] };
function spAll(scene: Scene, lang: Lang, data: (Prod & { id: number })[]): Overrides {
  const o = emptyOverrides();
  const ar = lang === 'ar'; const mob = scene.w < 600; const strip = (x: string) => x.replace(/[\u200e\u200f]/g, '').trim();
  const hd = nodesOf(scene).filter((n): n is TextNode => n.k === 't' && (strip(n.c) === 'منتجاتك' || strip(n.c) === 'Your products') && n.m[5] > 200 && n.m[5] < 900).sort((a, b) => a.m[5] - b.m[5])[0];
  if (!hd) return (bindSupplierProductsBase as unknown as (s: Scene, l: Lang, d: unknown[]) => Overrides)(scene, lang, data);
  const cx = hd.m[4] + hd.w / 2, cy = hd.m[5] + hd.h / 2;
  const card = nodesOf(scene).filter((n): n is PathNode => n.k === 'p' && n.w > 300 && n.w < scene.w - 12 && n.h > 150 && n.m[4] < cx && n.m[4] + n.w > cx && n.m[5] < cy && n.m[5] + n.h > cy).sort((a, b) => a.w * a.h - b.w * b.h)[0];
  if (!card) return (bindSupplierProductsBase as unknown as (s: Scene, l: Lang, d: unknown[]) => Overrides)(scene, lang, data);
  const top = card.m[5]; const maxH = Math.max(360, scene.h - (mob ? 130 : 30) - top); const h = Math.min(maxH, (mob ? 70 : 100) + data.length * (mob ? 96 : 47));
  const L = ar ? 'rtl' : 'ltr';
  const open = (id: number) => window.dispatchEvent(new CustomEvent('exeu-open-modal', { detail: 'product-edit:' + id }));
  const why = (d: Prod) => d.status === 'Rejected' ? (ar ? 'السبب: ' : 'Reason: ') + (d.rejectReason || (ar ? 'بدون سبب' : 'none given')) : '';
  const pillOf = (d: Prod) => { const st = SP_ST[d.status ?? 'Active'] ?? SP_ST.Pending; return <span style={{ background: st[2], color: st[3], borderRadius: 99, padding: '4px 12px', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>{ar ? st[0] : st[1]}</span>; };
  const frame: React.CSSProperties = { position: 'absolute', left: card.m[4], top, width: card.w, height: h, background: '#fff', border: '1px solid #E6EBF2', borderRadius: 18, overflow: 'hidden', display: 'flex', flexDirection: 'column', fontFamily: 'inherit', zIndex: 5, boxSizing: 'border-box' };
  const title = <div style={{ padding: mob ? '16px 14px 8px' : '18px 22px 8px', fontSize: mob ? 17 : 19, fontWeight: 800, color: '#0B2545', flex: '0 0 auto' }}>{ar ? 'منتجاتك' : 'Your products'} <span style={{ fontSize: 13, color: '#64748B', fontWeight: 600 }}>({data.length})</span></div>;
  if (mob) { o.layer = <div data-testid="sp-all" dir={L} style={frame}>{title}<div style={{ overflowY: 'auto', flex: 1, minHeight: 0, padding: '0 14px' }}>{data.map((d) => <div key={d.id} data-testid="sp-row" onClick={() => open(d.id)} style={{ padding: '12px 0', borderTop: '1px solid #EEF1F5', cursor: 'pointer', color: '#0B2545' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 15, minWidth: 0 }}>{ar ? d.titleAr : d.titleEn}</b>{pillOf(d)}</div>
    <div style={{ fontSize: 13, color: '#64748B', marginTop: 4 }}>{`DT-${1000 + d.id}`} | {n0(d.moq)} | {usd(d.priceMin)}</div>{why(d) && <div style={{ fontSize: 13, color: '#B91C1C', marginTop: 2 }}>{why(d)}</div>}</div>)}</div></div>; return o; }
  const cols = [3.2, 1.3, 1, 1.2, 1.4];
  const cell = (i: number): React.CSSProperties => ({ flex: cols[i], minWidth: 0, padding: '0 8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'start' });
  o.layer = <div data-testid="sp-all" dir={L} style={frame}>{title}
    <div style={{ display: 'flex', alignItems: 'center', height: 36, margin: '0 8px', background: '#F6F8FB', borderRadius: 10, fontSize: 14, color: '#5B6B82', flex: '0 0 36px' }}>{(ar ? ['المنتج', 'SKU', 'الحد الأدنى', 'السعر', 'الحالة'] : ['Product', 'SKU', 'MOQ', 'Price', 'Status']).map((t, i) => <div key={i} style={cell(i)}>{t}</div>)}</div>
    <div style={{ overflowY: 'auto', flex: 1, minHeight: 0, padding: '0 8px' }}>{data.map((d) => <div key={d.id} data-testid="sp-row" onClick={() => open(d.id)} style={{ display: 'flex', alignItems: 'center', minHeight: 47, borderBottom: '1px solid #EEF1F5', cursor: 'pointer', fontSize: 15, color: '#0B2545' }}>
      <div style={{ ...cell(0), fontWeight: 700 }}><div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{ar ? d.titleAr : d.titleEn}</div>{why(d) && <div style={{ fontSize: 12.5, fontWeight: 500, color: '#B91C1C', overflow: 'hidden', textOverflow: 'ellipsis' }}>{why(d)}</div>}</div>
      <div style={cell(1)}>{`DT-${1000 + d.id}`}</div><div style={cell(2)}>{n0(d.moq)}</div><div style={cell(3)}>{usd(d.priceMin)}</div><div style={cell(4)}>{pillOf(d)}</div></div>)}</div></div>;
  return o;
}
const bindSupplierProductsRows = ((scene: Scene, lang: Lang, data: (Prod & { id: number })[]) => data.length > 5 ? spAll(scene, lang, data) : (bindSupplierProductsBase as never as (s: Scene, l: Lang, d: unknown[]) => Overrides)(scene, lang, data)) as never;
const bindSupplierProducts = withKpi(bindSupplierProductsRows, (d: { published?: boolean; status?: string }[]) => [n0(cnt(d, (x) => x.status === 'Active')), '0', '0', n0(cnt(d, (x) => x.status === 'Pending'))] as never);
const bindSupplierOrdersBase = tableBinder<{ number: string; buyer: string; status: string; total: number }>({ rowAction: true, m: (d, l) => [d.buyer, (l === 'ar' ? 'المبلغ: ' : 'Total: ') + usd(d.total)], url: '/supplier/orders', statusCol: 4, status: (d) => d.status,
  cells: (d) => [d.number, d.buyer, '', usd(d.total), ''] });

/** Stat cards above the admin tables: the big number of each card, in reading order, gets live values. */
const bindSupplierOrders = withKpi(bindSupplierOrdersBase as never, (d: { status: string }[]) => [n0(cnt(d, (x) => x.status === 'Paid')), n0(cnt(d, (x) => x.status === 'InProduction')), n0(cnt(d, (x) => x.status === 'Shipped')), n0(cnt(d, (x) => x.status === 'Delivered'))] as never);
function withKpi<T>(binder: (scene: Scene, lang: Lang, data: T[]) => Overrides, vals: (d: T[], lang: Lang) => string[]) {
  return (scene: Scene, lang: Lang, data: T[]): Overrides => {
    const o = binder(scene, lang, data);
    const nums = nodesOf(scene).filter((t): t is TextNode => t.k === 't' && t.m[5] > 150 && t.m[5] < (scene.w < 1000 ? 420 : 330) && t.fs >= 20 && inMain(t, scene.w, lang))
      .sort((a, b) => (Math.round(a.m[5] / 50) - Math.round(b.m[5] / 50)) || (lang === 'ar' ? b.m[4] - a.m[4] : a.m[4] - b.m[4]));
    const v = vals(data, lang);
    nums.forEach((t, i) => { if (v[i] !== undefined) o.text.set(t, v[i]); });
    return o;
  };
}
const cnt = <T,>(d: T[], f: (x: T) => boolean) => d.filter(f).length;
const money = (n: number, l: Lang) => (l === 'ar' ? `${n0(Math.round(n))} دولار` : `US$ ${n0(Math.round(n))}`);
const bindAdminSuppliersBase = tableBinder<{ companyNameEn: string; companyNameAr: string; city: string; verified: boolean; suspended: boolean }>({ rowAction: true, m: (d, l) => [d.city, (l === 'ar' ? 'الباقة: ' : 'Plan: ') + ((d as { plan?: string }).plan ?? '')], url: '/admin/suppliers', statusCol: 4, status: (d) => d.suspended ? 'Suspended' : d.verified ? 'Verified' : 'Pending',
  cells: (d, l) => [l === 'ar' ? d.companyNameAr : d.companyNameEn, d.city, '', '', ''] });
const bindAdminSuppliers = withKpi(bindAdminSuppliersBase as never, (d: { verified: boolean; suspended: boolean }[]) => [n0(d.length), n0(cnt(d, (x) => x.verified && !x.suspended)), n0(cnt(d, (x) => !x.verified && !x.suspended)), n0(cnt(d, (x) => x.suspended))] as never);
const bindAdminBuyersBase = tableBinder<{ company: string; country: string; suspended: boolean; createdAt: string }>({ rowAction: true, m: (d, l) => [`${d.country} | 0`, (l === 'ar' ? 'الانضمام: ' : 'Joined: ') + dateOf(d.createdAt, l)], url: '/admin/buyers', statusCol: 4, status: (d) => d.suspended ? 'Suspended' : 'Active',
  cells: (d, l) => [d.company, d.country, '0', dateOf(d.createdAt, l), ''] });
const bindAdminBuyers = withKpi(bindAdminBuyersBase as never, (d: { suspended: boolean; createdAt: string }[]) => [n0(d.length), n0(cnt(d, (x) => !x.suspended)), n0(cnt(d, (x) => Date.now() - new Date(x.createdAt).getTime() < 7 * 864e5))] as never);
const bindVerifBase = tableBinder<{ supplier: string; kind: string; createdAt: string; status: string }>({ rowAction: true, actionCol: 4, m: (d, l) => [(d as { city?: string }).city ?? '', (l === 'ar' ? 'تاريخ التقديم: ' : 'Submitted: ') + dateOf(d.createdAt, l)], url: '/admin/verifications',
  cells: (d, l) => [d.supplier, '', d.kind.startsWith('Plan:') ? (l === 'ar' ? 'ترقية الباقة' : 'Plan upgrade') : d.kind === 'Audited' ? (l === 'ar' ? 'فحص ميداني' : 'Audit') : (l === 'ar' ? 'توثيق' : 'Verification'), dateOf(d.createdAt, l), l === 'ar' ? 'مراجعة' : 'Review'] });
const bindVerif = withKpi(bindVerifBase as never, (d: { status: string }[] & { all?: { status: string }[] }) => [n0(d.length), n0(cnt(d.all ?? [], (x) => x.status === 'Approved')), n0(cnt(d.all ?? [], (x) => x.status === 'Rejected'))] as never);
const bindAdminProductsBase = tableBinder<{ titleEn: string; titleAr: string; supplier: string; supplierAr: string; approved: boolean }>({ rowAction: true, m: (d, l) => [l === 'ar' ? d.supplierAr : d.supplier, ''], url: '/admin/products', statusCol: 4, status: (d) => d.approved ? 'Approved' : 'Pending',
  cells: (d, l) => [l === 'ar' ? d.titleAr : d.titleEn, l === 'ar' ? d.supplierAr : d.supplier, '', '', ''] });

const bindAdminProducts = withKpi(bindAdminProductsBase as never, (d: { approved: boolean; published?: boolean }[]) => [n0(cnt(d, (x) => !x.approved)), '0', n0(cnt(d, (x) => x.approved && x.published === false))] as never);
const bindInboxBase = tableBinder<{ title: string; buyer: string; quantity: number; unit: string; createdAt: string; quoted: boolean; accepted?: boolean; status?: string }>({ rowAction: true, m: (d, l) => [`${d.buyer} | ${n0(d.quantity)} ${d.unit}`.trim(), (l === 'ar' ? 'الموعد: ' : 'Date: ') + dateOf(d.createdAt, l)], url: '/supplier/rfqs', statusCol: 4, status: (d) => d.accepted ? 'Won' : (d.status === 'Closed' ? 'Lost' : (d.quoted ? 'Priced' : 'AwaitReply')),
  cells: (d, l) => [l === 'en' ? (RFQ_EN[d.title] ?? d.title) : d.title, d.buyer, `${n0(d.quantity)} ${d.unit}`.trim(), dateOf(d.createdAt, l), ''] });
const bindInbox = withKpi(bindInboxBase as never, (d: { quoted: boolean }[]) => [n0(cnt(d, (x) => !x.quoted)), n0(cnt(d, (x) => x.quoted)), '0'] as never);
const bindAdminRfqsBase = tableBinder<{ title: string; buyer: string; quantity: number; unit?: string; status: string; createdAt: string }>({ rowAction: true, m: (d, l) => [`${d.buyer} | ${n0(d.quantity)} ${d.unit ?? ''}`.trim(), (l === 'ar' ? 'تاريخ النشر: ' : 'Posted: ') + dateOf(d.createdAt, l)], url: '/admin/rfqs', statusCol: 4, status: (d) => d.status === 'Flagged' ? 'Rejected' : 'Accepted',
  cells: (d, l) => [l === 'en' ? (RFQ_EN[d.title] ?? d.title) : d.title, d.buyer, n0(d.quantity), dateOf(d.createdAt, l), ''] });
const bindAdminRfqs = withKpi(bindAdminRfqsBase as never, (d: { status: string }[]) => [n0(cnt(d, (x) => x.status === 'Open')), n0(cnt(d, (x) => x.status === 'Quoted')), n0(cnt(d, (x) => x.status === 'Flagged'))] as never);
const bindDisputeTable = tableBinder<{ id: number; order: string; buyer: string; supplier: string; supplierAr: string; resolved: boolean }>({ rowAction: true, m: (d, l) => [`${d.order} | ${d.buyer}`, (l === 'ar' ? 'المورد: ' : 'Supplier: ') + (l === 'ar' ? d.supplierAr : d.supplier)], url: '/admin/disputes', statusCol: 4, status: (d) => d.resolved ? 'Approved' : 'Pending',
  cells: (d, l) => [`DS-${1000 + d.id}`, d.order, d.buyer, l === 'ar' ? d.supplierAr : d.supplier, ''] });
function bindDisputes(scene: Scene, lang: Lang, d: { list: { resolved: boolean }[]; dash: Dash }): Overrides {
  const o = bindDisputeTable(scene, lang, d.list as never);
  const tx = nodesOf(scene).filter((n): n is TextNode => n.k === 't');
  const at = (re: RegExp, v: string) => { const t = tx.find((n) => re.test(n.c.replace(/[\u200f\u202a\u202c]/g, ''))); if (t) o.text.set(t, v); };
  at(/^412$/, String(d.dash.orders)); at(/^14$/, String(d.dash.openDisputes)); at(/^31$/, String(d.dash.resolvedDisputes));
  return o;
}
const bindDashTable = tableBinder<{ supplier: string; supplierAr: string; city: string; kind: string; createdAt: string }>({ y: [680, 940], rowAction: true, actionCol: 4, url: '/admin/verifications',
  cells: (d, l) => [l === 'ar' ? d.supplierAr : d.supplier, d.city, d.kind.startsWith('Plan:') ? (l === 'ar' ? 'ترقية الباقة' : 'Plan upgrade') : (l === 'ar' ? 'توثيق' : 'Verification'), dateOf(d.createdAt, l), l === 'ar' ? 'مراجعة' : 'Review'] });
interface Dash { suppliers: number; buyers: number; pendingVerifications: number; orders: number; gmv: number; openDisputes: number; resolvedDisputes: number; productsToReview: number; flaggedRfqs: number; payoutRequests: number }
function bindAdminDashMobile(scene: Scene, lang: Lang, d: { dash: Dash; verifs: { status: string; kind: string; createdAt: string; supplier: string; supplierAr: string }[] }): Overrides {
  const o = emptyOverrides();
  const all = nodesOf(scene);
  const tx = all.filter((n): n is TextNode => n.k === 't' && n.m[5] > 90 && n.m[5] < scene.h - 70);
  const pillOf = (t: TextNode) => { const p = shapeAround(scene, t); return p && all.find((n): n is PathNode => n.k === 'p' && n.m[4] === p.x && n.m[5] === p.y && n.w === p.w); };
  const k = d.dash;
  const cardVals = [egp(k.gmv, lang), String(k.suppliers), String(k.orders), String(k.openDisputes)];
  const rank = (t: TextNode) => Math.round(t.m[5] / 100) * 1000 + (lang === 'ar' ? 400 - t.m[4] : t.m[4]);
  const big = tx.filter((t) => t.fs >= 19 && t.m[5] < 280).sort((a, b) => rank(a) - rank(b));
  big.forEach((t, i) => { if (cardVals[i] !== undefined) o.text.set(t, cardVals[i]); });
  const deltas = tx.filter((t) => t.fs === 12 && /^[+\-−]?\d+%$/.test(t.c.replace(/[\u200f\u202a\u202c]/g, '')));
  deltas.forEach((t) => o.text.set(t, ''));
  const pend = d.verifs.filter((v) => v.status === 'Pending');
  const p0 = tx.find((t) => t.fs === 11 && t.m[5] >= 343 && t.m[5] < 420); const pn0 = p0 && pillOf(p0);
  for (let i = 0; i < 4; i++) {
    const y = 345 + 76 * i;
    const row = tx.filter((t) => t.m[5] >= y - 2 && t.m[5] < y + 70);
    const name = row.find((t) => t.fs === 14); const sub = row.find((t) => t.fs === 12); const pill = row.find((t) => t.fs === 11);
    const v = pend[i];
    if (!v) { row.forEach((t) => o.text.set(t, '')); const p = pill && pillOf(pill); if (p) o.fill.set(p, 'transparent'); continue; }
    if (name) o.text.set(name, lang === 'ar' ? v.supplierAr : v.supplier);
    if (sub) o.text.set(sub, (lang === 'ar' ? 'قُدّم ' : 'Submitted ') + dateOf(v.createdAt, lang));
    if (pill && p0 && pn0) { const pn = pillOf(pill); if (pn && pn.f !== pn0.f) o.fill.set(pn, pn0.f ?? ''); o.color.set(pill, p0.col); }
    if (pill) o.text.set(pill, v.kind === 'Audited' ? (lang === 'ar' ? 'فحص ميداني' : 'Site audit') : (lang === 'ar' ? 'مراجعة' : 'Review'));
  }
  return o;
}
function bindAdminDash(scene: Scene, lang: Lang, d: { dash: Dash; verifs: { status: string }[] }): Overrides {
  if (scene.w < 600) return bindAdminDashMobile(scene, lang, d as never);
  const o = bindDashTable(scene, lang, d.verifs.filter((v) => v.status === 'Pending') as never);
  const tx = nodesOf(scene).filter((n): n is TextNode => n.k === 't');
  const at = (re: RegExp, v: string) => { const t = tx.find((n) => re.test(n.c.replace(/[\u200f\u202a\u202c]/g, ''))); if (t) o.text.set(t, v); };
  const k = d.dash;
  at(/^US\$ 2\.4M$/, egp(k.gmv, lang));
  at(/^12,410$/, String(k.suppliers)); at(/^48,220$/, String(k.buyers)); at(/^17$/, String(k.openDisputes));
  at(/^23$/, String(k.pendingVerifications)); at(/^58$/, String(k.productsToReview)); at(/^9$/, String(k.flaggedRfqs)); at(/^14$/, String(k.payoutRequests));
  at(/^\+22%$/, `${k.orders} ${lang === 'ar' ? 'طلب' : 'orders'}`);
  at(/^\+146 /, lang === 'ar' ? 'موردون مسجلون' : 'registered suppliers'); at(/^\+5\.1%$/, lang === 'ar' ? 'مشترون مسجلون' : 'registered buyers'); at(/^-4 /, lang === 'ar' ? 'بانتظار الحل' : 'awaiting resolution');
  return o;
}

// ---- Supplier and buyer dashboards ----
const strip2 = (n: TextNode) => n.c.replace(/[\u200f\u202a\u202c]/g, '').trim();
const ranked = (ts: TextNode[], lang: Lang) => [...ts].sort((a, b) => (Math.round(a.m[5] / 50) - Math.round(b.m[5] / 50)) || (lang === 'ar' ? b.m[4] - a.m[4] : a.m[4] - b.m[4]));
function pillStyles(scene: Scene) {
  const all = nodesOf(scene); const styles = new Map<Cls, { fill?: string; col: string }>();
  all.filter((t): t is TextNode => t.k === 't' && t.fs <= 12 && t.m[5] > 400).forEach((t) => { const p = shapeAround(scene, t); const pn = p && all.find((n): n is PathNode => n.k === 'p' && n.m[4] === p.x && n.m[5] === p.y && n.w === p.w); const cl = hueClass(pn?.f); if (cl && !styles.has(cl)) styles.set(cl, { fill: pn?.f, col: t.col }); });
  return { styles, pillOf: (t: TextNode) => { const p = shapeAround(scene, t); return p && all.find((n): n is PathNode => n.k === 'p' && n.m[4] === p.x && n.m[5] === p.y && n.w === p.w); } };
}
interface SupDash { company?: string; companyAr?: string; inquiries: number; newRfqs: number; orders: number; revenue: number; recent: { number: string; status: string; total: number; buyer?: string; buyerCountry?: string; productEn?: string; productAr?: string }[] }
function bindSupplierDash(scene: Scene, lang: Lang, d: SupDash): Overrides {
  const o = emptyOverrides(); const ar = lang === 'ar';
  const tx = nodesOf(scene).filter((n): n is TextNode => n.k === 't');
  tx.filter((t) => /^(أهلًا بعودتك|Welcome back)/.test(strip2(t))).forEach((t) => o.text.set(t, ar ? `أهلًا بعودتك، ${d.companyAr || d.company || ''}` : `Welcome back, ${d.company || ''}`));
  ranked(tx.filter((t) => t.fs >= 26 && t.m[5] < 400), lang).forEach((t, i) => { const v = [n0(d.inquiries), n0(d.newRfqs), n0(d.orders), egp(d.revenue, lang)][i]; if (v !== undefined) o.text.set(t, v); });
  tx.filter((t) => t.m[5] < 420 && t.fs <= 13 && /^[+\-\u2212]\d+%/.test(strip2(t))).forEach((t) => o.text.set(t, ''));
  tx.filter((t) => /^(Revenue \(USD\)|الإيرادات \(دولار\))$/.test(strip2(t))).forEach((t) => o.text.set(t, ar ? 'الإيرادات (ج.م)' : 'Revenue (EGP)'));
  const { styles, pillOf } = pillStyles(scene);
  const ids = tx.filter((t) => /EX-\d{5}/.test(strip2(t))).sort((a, b) => a.m[5] - b.m[5]);
  ids.forEach((id, i) => {
    const r = d.recent[i]; const mob = scene.w < 600;
    const row = tx.filter((t) => (mob ? t.m[5] >= id.m[5] - 2 && t.m[5] < id.m[5] + 40 : Math.abs(t.m[5] - id.m[5]) <= 8));
    const sorted = mob ? [...row].sort((a, b) => a.m[5] - b.m[5]) : [...row].sort((a, b) => (ar ? b.m[4] - a.m[4] : a.m[4] - b.m[4]));
    const status = mob ? sorted.find((t) => t.fs === 12) : sorted[sorted.length - 1];
    if (!r) { row.forEach((t) => o.text.set(t, '')); const p = status && pillOf(status); if (p) o.fill.set(p, 'transparent'); return; }
    o.text.set(id, ar ? '#' + r.number : '#' + r.number);
    const st = STATUS[r.status] ?? STATUS.Pending;
    if (mob) { const amt = sorted.find((t) => /US\$|دولار/.test(strip2(t))); if (amt) o.text.set(amt, egp(r.total, lang)); }
    else { const [, b, pr, am] = sorted; if (b) o.text.set(b, `${r.buyer ?? ''}${r.buyerCountry ? ', ' + r.buyerCountry : ''}`); if (pr) o.text.set(pr, (ar ? r.productAr : r.productEn) ?? ''); if (am) o.text.set(am, egp(r.total, lang)); }
    if (status) { o.text.set(status, st[lang]); const sty = styles.get(st.cls) ?? FALL[st.cls]; const p = pillOf(status); if (sty) { o.color.set(status, sty.col); if (p && sty.fill) o.fill.set(p, sty.fill); } }
  });
  return o;
}
interface BuyDash { orders: { counts: { all: number; inProduction: number; shipped: number; delivered: number }; items: { number: string; status: string; total: number; supplier: string; supplierAr: string }[] }; rfqs: { title: string; quantity: number; unit: string; quotes: number; status: string }[]; unread: number }
function bindBuyerDash(scene: Scene, lang: Lang, d: BuyDash): Overrides {
  const o = emptyOverrides(); const ar = lang === 'ar';
  const tx = nodesOf(scene).filter((n): n is TextNode => n.k === 't');
  const u = getSession()?.user; const first = (u?.fullName ?? '').split(' ')[0];
  const active = d.orders.items.filter((x) => x.status !== 'Delivered' && x.status !== 'Cancelled');
  const quotes = d.rfqs.reduce((a, r) => a + r.quotes, 0);
  const openR = d.rfqs.filter((r) => r.status !== 'Closed');
  const protectedAmt = active.reduce((a, x) => a + x.total, 0);
  const latest = d.orders.items[0];
  tx.forEach((t) => {
    const c = strip2(t);
    if (/^(منى حسن|Mona Hassan)$/.test(c) && u) o.text.set(t, u.fullName);
    else if (c === 'mona@company.com' && u) o.text.set(t, u.email);
    else if (/^(أهلًا، منى|Welcome, Mona)$/.test(c) && first) o.text.set(t, (ar ? 'أهلًا، ' : 'Welcome, ') + first);
    else if (/^(\d+ طلبات نشطة|\d+ active orders)$/.test(c)) o.text.set(t, ar ? `${active.length} طلبات نشطة` : `${active.length} active orders`);
    else if (/^(طلب|Order) #EX-\d+/.test(c) && latest) o.text.set(t, `${ar ? 'طلب' : 'Order'} #${latest.number}${/·/.test(c) ? ` · ${ar ? latest.supplierAr : latest.supplier}` : ''}`);
    else if (/^(تم الشحن، يصل|Shipped, arriving)/.test(c) && latest) o.text.set(t, (STATUS[latest.status] ?? STATUS.Pending)[lang]);
  });
  const nums = ranked(tx.filter((t) => t.fs >= 26 && t.m[5] > 300 && t.m[5] < 340), lang);
  [String(active.length), String(openR.length), String(d.unread), egp(protectedAmt, lang)].forEach((v, i) => nums[i] && o.text.set(nums[i], v));
  ranked(tx.filter((t) => t.fs === 12 && t.m[5] > 350 && t.m[5] < 372), lang).forEach((t, i) => { const v = [ar ? `${d.orders.counts.shipped} تم شحنها` : `${d.orders.counts.shipped} shipped`, ar ? `${quotes} عروض` : `${quotes} quotes`, ar ? 'محادثات' : 'conversations'][i]; if (v !== undefined) o.text.set(t, v); });
  // RFQ rows
  const dRows = tx.filter((t) => t.fs === 14 && t.m[5] > 700 && t.m[5] < 800 && scene.w >= 600).length > 0;
  if (dRows) {
    [725, 777].forEach((y, i) => {
      const row = ranked(tx.filter((t) => Math.abs(t.m[5] - y) <= 4 && (t.fs === 14 || t.fs === 12)), lang); const r = d.rfqs[i];
      if (!r) { row.forEach((t) => o.text.set(t, '')); return; }
      const [a, b, c] = row; if (a) o.text.set(a, r.title); if (b) o.text.set(b, `${n0(r.quantity)} ${r.unit}`.trim()); if (c) o.text.set(c, ar ? `${r.quotes} عروض` : `${r.quotes} quotes`);
    });
  } else {
    [523, 599].forEach((y, i) => {
      const r = d.rfqs[i]; const t1 = tx.find((t) => Math.abs(t.m[5] - y) <= 2 && t.fs === 14); const t2 = tx.find((t) => Math.abs(t.m[5] - (y + 24)) <= 2 && t.fs === 12);
      if (!r) { if (t1) o.text.set(t1, ''); if (t2) o.text.set(t2, ''); return; }
      if (t1) o.text.set(t1, r.title); if (t2) o.text.set(t2, ar ? `${r.quotes} عروض` : `${r.quotes} quotes`);
    });
  }
  return o;
}
interface ProdDetail { product: { id: number; titleEn: string; titleAr: string; priceMin: number; priceMax: number; moq: number; moqUnit: string; supplierNameEn: string; supplierNameAr: string; sold: number }; supplier?: { city?: string } }
function bindProductCompact(scene: Scene, lang: Lang, d: ProdDetail): Overrides {
  const o = emptyOverrides();
  const tx = nodesOf(scene).filter((n): n is TextNode => n.k === 't');
  const clean = (n: TextNode) => n.c.replace(/[\u200f\u202a\u202c]/g, '');
  const at = (re: RegExp, v: string) => { const t = tx.find((n) => re.test(clean(n))); if (t) o.text.set(t, v); };
  const p = d.product, ar = lang === 'ar', u = p.moqUnit;
  at(/^طقم ملايات قطن [٤4][٠0][٠0]|^Cotton bed sheet set/i, ar ? p.titleAr : p.titleEn);
  at(/^مصانع الدلتا للنسيج$|^Delta Textile Mills$/, ar ? p.supplierNameAr : p.supplierNameEn);
  const mid = (p.priceMin + p.priceMax) / 2; const prices = [p.priceMax, mid, p.priceMin];
  [/^12\.00 /, /^10\.20 /, /^8\.50 /].forEach((re, i) => at(re, egp(prices[i], lang)));
  at(/^500 ?- ?999/, `1 - 4 ${u}`); at(/^1000 ?- ?4999/, `5 - 19`); at(/^5000\+/, `20+`);
  at(/^(US\$|\$)? ?8\.50 ?- ?12\.00/, `${egp(p.priceMin, lang)} - ${egp(p.priceMax, lang)}`);
  const moqLine = tx.find((n) => /^(حد أدنى|Min)/.test(clean(n)) && n.m[5] > 500);
  if (moqLine) o.text.set(moqLine, '');
  const qty = tx.find((n) => /^500$/.test(clean(n)) && n.m[5] > 500 && n.m[5] < 560); if (qty) o.text.set(qty, '1');
  return o;
}
function bindProduct(scene: Scene, lang: Lang, d: ProdDetail): Overrides {
  if (scene.w < 1000) return bindProductCompact(scene, lang, d);
  const o = emptyOverrides();
  const tx = nodesOf(scene).filter((n): n is TextNode => n.k === 't');
  const clean = (n: TextNode) => n.c.replace(/[\u200f\u202a\u202c]/g, '');
  const at = (re: RegExp, v: string) => { const t = tx.find((n) => re.test(clean(n))); if (t) o.text.set(t, v); };
  const p = d.product, ar = lang === 'ar';
  at(/^طقم ملايات قطن 400 خيط|^Cotton bed sheet set/, ar ? p.titleAr : p.titleEn);
  at(/^مصانع الدلتا للنسيج$|^Delta Textile Mills$/, ar ? p.supplierNameAr : p.supplierNameEn);
  at(/^المحلة، مصر · 8 سنوات$|^Mahalla, Egypt/, `${d.supplier?.city ?? 'Egypt'}, ${ar ? 'مصر' : 'Egypt'}`);
  at(/2,400/, `${p.sold} ${ar ? 'مبيعة' : 'sold'}`);
  const mid = (p.priceMin + p.priceMax) / 2;
  const u = p.moqUnit;
  const prices = [p.priceMax, mid, p.priceMin];
  const tiers = [`1-4 ${u}`, `5-19 ${u}`, `20+ ${u}`];
  [/^12\.00 /, /^10\.20 /, /^8\.50 /].forEach((re, i) => at(re, egp(prices[i], lang)));
  [/^500-1,999 /, /^2,000-4,999 /, /^5,000\+ /].forEach((re, i) => at(re, tiers[i]));
  return o;
}
const PAY: Record<string, string> = { Scheduled: 'Scheduled', Held: 'Held', Paid: 'Transferred' };
const bindPayoutsBase = tableBinder<{ supplier: string; supplierAr: string; amount: number; status: string; dueAt: string }>({ rowAction: true, m: (d, l) => [money(d.amount, l), (l === 'ar' ? 'تاريخ التحويل: ' : 'Payout date: ') + dateOf(d.dueAt, l)], url: '/admin/payouts', statusCol: 4, status: (d) => PAY[d.status] ?? 'Scheduled',
  cells: (d, l) => [l === 'ar' ? d.supplierAr : d.supplier, '-', usd(d.amount), dateOf(d.dueAt, l), ''] });

const bindPayouts = withKpi(bindPayoutsBase as never, (d: { amount: number; status: string }[], l: Lang) => [money(d.filter((x) => x.status === 'Scheduled').reduce((a, x) => a + x.amount, 0), l), money(d.filter((x) => x.status === 'Paid').reduce((a, x) => a + x.amount, 0), l), money(d.filter((x) => x.status === 'Held').reduce((a, x) => a + x.amount, 0), l)] as never);
const RFQ_EN: Record<string, string> = { 'فوط حمام تيري 600 جم': 'Terry bath towels 600gsm', 'بلاط بورسلين 60x60': 'Porcelain tiles 60x60', 'طقم ملايات قطن 400 خيط': 'Cotton bed sheet set 400TC', 'حقيبة جلد يدوية': 'Handmade leather bag' };
const rfqTable = tableBinder<{ title: string; quantity: number; unit: string; status: string; createdAt: string; quotes: number }>({ m: (d, l) => [`${n0(d.quantity)} ${d.unit}`.trim() + ' | ' + d.quotes, (l === 'ar' ? 'تاريخ النشر: ' : 'Posted: ') + dateOf(d.createdAt, l)], url: '/buyer/rfqs', statusCol: 4, status: (d) => d.status,
  cells: (d, l) => [l === 'en' ? (RFQ_EN[d.title] ?? d.title) : d.title, `${n0(d.quantity)} ${d.unit}`.trim(), String(d.quotes), dateOf(d.createdAt, l), ''] });

type RfqRow = { title: string; quantity: number; unit: string; status: string; createdAt: string; quotes: number };
function bindBuyerRfqs(scene: Scene, lang: Lang, data: RfqRow[]): Overrides {
  const o = rfqTable(scene, lang, data);
  const stat: Record<string, number> = { 'عروض مستلمة': data.reduce((a, r) => a + r.quotes, 0), 'طلبات مفتوحة': data.filter((r) => r.status !== 'Closed').length, 'تمت الترسية': data.filter((r) => r.status === 'Closed').length };
  const tx = nodesOf(scene).filter((n): n is TextNode => n.k === 't');
  for (const lab of tx) {
    const v = stat[strip(lab.a ?? lab.c)];
    if (v === undefined || lab.m[5] > 250) continue;
    const num = tx.find((t) => /^\d+$/.test(strip(t.a ?? t.c)) && Math.abs(t.m[4] + t.w / 2 - (lab.m[4] + lab.w / 2)) < 40 && t.m[5] > lab.m[5] && t.m[5] < lab.m[5] + 60);
    if (num) o.text.set(num, String(v));
  }
  return o;
}

// ---- Cart: product rows and totals from the live cart ----
interface CartResp { items: { id: number; quantity: number; product: { titleAr: string; titleEn: string; priceMin: number; priceMax: number; moq: number; moqUnit: string; supplierNameAr: string; supplierNameEn: string } }[]; total: number }
const ar = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const strip = (t: string) => t.replace(/\u200f/g, '');
function bindCart(scene: Scene, lang: Lang, data: CartResp): Overrides {
  const o = emptyOverrides();
  const texts = nodesOf(scene).filter((n): n is TextNode => n.k === 't');
  const body = texts.filter((t) => t.m[5] > 280 && t.m[5] < 820 && (lang === 'ar' ? t.m[4] > 500 : t.m[4] < 900));
  const titles = body.filter((t) => /دولار$/.test(strip(t.a ?? t.c)) === false && /حد أدنى/.test(strip(t.a ?? t.c)) === false && t.fs >= 14 && t.fw >= 600 && (lang === 'ar' ? t.m[4] > 700 : t.m[4] < 900)).sort((a, b) => a.m[5] - b.m[5]);
  const prods = titles.filter((t) => !/^(مصانع|كليوباترا)/.test(strip(t.a ?? t.c)));
  const prices = body.filter((t) => /دولار$/.test(strip(t.a ?? t.c))).sort((a, b) => a.m[5] - b.m[5]);
  const moqs = body.filter((t) => /^حد أدنى/.test(strip(t.a ?? t.c))).sort((a, b) => a.m[5] - b.m[5]);
  const heads = titles.filter((t) => /^(مصانع|كليوباترا)/.test(strip(t.a ?? t.c)));
  const supName = (i: CartResp['items'][number]) => (lang === 'ar' ? i.product.supplierNameAr : i.product.supplierNameEn);
  const groups = new Map<string, CartResp['items']>();
  data.items.forEach((i) => groups.set(supName(i), [...(groups.get(supName(i)) ?? []), i]));
  const gl = [...groups.entries()].sort((x, y) => y[1].length - x[1].length);
  // The design has two supplier cards: slots 0-1 under the first header, slot 2 under the second.
  const slots: (CartResp['items'][number] | undefined)[] = [gl[0]?.[1][0], gl[0]?.[1][1], gl[1]?.[1][0]];
  const sups = gl.map((g) => g[0]);
  prods.forEach((t, i) => {
    const it = slots[i];
    if (!it) { o.text.set(t, ''); if (prices[i]) o.text.set(prices[i], ''); if (moqs[i]) o.text.set(moqs[i], ''); return; }
    o.text.set(t, lang === 'ar' ? it.product.titleAr : it.product.titleEn);
    if (prices[i]) o.text.set(prices[i], lang === 'ar' ? `${it.product.priceMin.toFixed(2)}-${it.product.priceMax.toFixed(2)} دولار` : `US$ ${it.product.priceMin.toFixed(2)}-${it.product.priceMax.toFixed(2)}`);
    if (moqs[i]) o.text.set(moqs[i], '');
  });
  heads.forEach((h, i) => o.text.set(h, sups[i] ?? ''));
  const money = (n: number) => `US$ ${Math.round(n).toLocaleString('en-US')}`;
  for (const t of texts) {
    const c = strip(t.a ?? t.c);
    if (/^US\$ 15,420$/.test(c)) o.text.set(t, money(data.total));
    else if (/^US\$ 840$/.test(c)) o.text.set(t, money(0));
    else if (/^US\$ 16,260$/.test(c)) o.text.set(t, money(data.total));
    else if (/^موردان، ٣ منتجات/.test(c)) o.text.set(t, lang === 'ar' ? (data.items.length ? `${ar(sups.length)} موردين، ${ar(data.items.length)} منتجات` : 'السلة فارغة') : (data.items.length ? `${sups.length} supplier${sups.length === 1 ? '' : 's'}, ${data.items.length} product${data.items.length === 1 ? '' : 's'}` : 'Your cart is empty'));
  }
  return o;
}

// ---- Messages: conversation list, thread and bubbles from the API ----
interface Conv { id: number; supplier?: string; supplierAr?: string; buyer?: string; last: string | null }
interface Msg { id: number; body: string; mine: boolean }
interface MsgData { convs: Conv[]; msgs: Msg[]; sel: number }
function bindMessages(scene: Scene, lang: Lang, data: MsgData): Overrides {
  const o = emptyOverrides();
  const tx = nodesOf(scene).filter((n): n is TextNode => n.k === 't');
  const shapes = nodesOf(scene).filter((n): n is PathNode => n.k === 'p');
  const side = (t: TextNode) => (lang === 'ar' ? t.m[4] > 870 && t.m[4] + t.w < 1180 : t.m[4] > 330 && t.m[4] < 580);
  const names = tx.filter((t) => side(t) && t.m[5] > 180 && t.m[5] < 560 && t.fs === 13).sort((a, b) => a.m[5] - b.m[5]);
  const prevs = tx.filter((t) => side(t) && t.m[5] > 180 && t.m[5] < 560 && t.fs === 11.5).sort((a, b) => a.m[5] - b.m[5]);
  const label = (c: Conv) => c.buyer ?? (lang === 'ar' ? c.supplierAr : c.supplier) ?? '';
  const cut = (x: string, n: number) => (x.length > n ? x.slice(0, n - 1) + '…' : x);
  names.forEach((t, i) => { const c = data.convs[i]; o.text.set(t, c ? cut(label(c), 20) : ''); const pv = prevs[i]; if (pv) o.text.set(pv, c ? cut(c.last ?? '', lang === 'ar' ? 22 : 17) : ''); });
  // Highlight: the design shows slot 0 as selected (tinted row); move the tint to the selected slot.
  const rowsP = shapes.filter((n) => Math.abs(n.w - 278) < 2 && Math.abs(n.h - 74) < 2).sort((a, b) => a.m[5] - b.m[5]);
  const selIdx = Math.max(0, data.convs.findIndex((c) => c.id === data.sel));
  const tint = rowsP.find((n) => n.f === '#fde8dc')?.f;
  rowsP.forEach((n, i) => o.fill.set(n, i < data.convs.length ? (i === selIdx ? (tint ?? '#fde8dc') : '#ffffff') : '#ffffff'));
  o.pills = rowsP.slice(0, data.convs.length).map((n, i) => ({ x: n.m[4], y: n.m[5], w: n.w, h: n.h, row: i, to: `${location.pathname}?c=${data.convs[i].id}` }));
  const head = tx.find((t) => !side(t) && t.fs === 15.5 && (lang === 'ar' || t.m[4] > 330));
  const cur = data.convs[selIdx];
  if (head) o.text.set(head, cur ? label(cur) : '');
  const bub = tx.filter((t) => !side(t) && t.fs === 12.5 && t.m[5] > 240 && t.m[5] < 420 && (lang === 'ar' || t.m[4] > 330)).sort((a, b) => a.m[5] - b.m[5]);
  const last = data.msgs.slice(-bub.length);
  bub.forEach((t, i) => {
    const m = last[i - (bub.length - last.length)];
    const bs = shapes.find((n) => (n.f === '#f4f6f9' || n.f === '#0B2F62') && n.h < 60 && n.w > 60 && Math.abs(n.m[5] - (t.m[5] - 12)) < 18 && n.m[4] > 20 && (lang === 'ar' ? n.m[4] < 870 : n.m[4] > 580));
    o.text.set(t, m ? (bs ? cut(m.body, Math.max(8, Math.floor((bs.w - 36) / 7))) : m.body) : '');
    if (m && bs) {
      o.fill.set(bs, m.mine ? '#0B2F62' : '#f4f6f9'); o.color.set(t, m.mine ? '#ffffff' : '#0A2A5E');
    }
  });
  return o;
}

type Binder = (scene: Scene, lang: Lang, data: never) => Overrides;
const BINDINGS: Record<string, { url: string; bind: Binder }> = {
  ...Object.fromEntries(['supplier-store-settings', 'supplier-plan-billing', 'supplier-analytics', 'supplier-trade-assurance'].map((k) => [k, { url: '/supplier/store', bind: ((): Overrides => emptyOverrides()) as Binder }])),
  'buyer-orders': { url: '/buyer/orders', bind: buyerOrders as Binder },
  'shopping-cart': { url: '/buyer/cart', bind: bindCart as Binder },
  'buyer-messages': { url: '/buyer/conversations', bind: bindMessages as Binder },
  'supplier-messages': { url: '/supplier/conversations', bind: bindMessages as Binder },
  'buyer-my-rfqs': { url: '/buyer/rfqs', bind: bindBuyerRfqs as Binder },
  'supplier-products': { url: '/supplier/products', bind: bindSupplierProducts as Binder },
  'supplier-orders': { url: '/supplier/orders', bind: bindSupplierOrders as Binder },
  'admin-suppliers': { url: '/admin/suppliers', bind: bindAdminSuppliers as Binder },
  'admin-buyers': { url: '/admin/buyers', bind: bindAdminBuyers as Binder },
  'admin-verification-queue': { url: '/admin/verifications', bind: bindVerif as Binder },
  'supplier-rfq-inbox': { url: '/supplier/rfqs', bind: bindInbox as Binder },
  'admin-rfq-moderation': { url: '/admin/rfqs', bind: bindAdminRfqs as Binder },
  'admin-payouts': { url: '/admin/payouts', bind: bindPayouts as Binder },
  'product-detail': { url: '/products', bind: bindProduct as Binder },
  'admin-orders-disputes': { url: '/admin/disputes', bind: bindDisputes as Binder },
  'admin-dashboard': { url: '/admin/dashboard', bind: bindAdminDash as Binder },
  'supplier-dashboard': { url: '/supplier/dashboard', bind: bindSupplierDash as Binder },
  'buyer-dashboard': { url: '/buyer/orders', bind: bindBuyerDash as Binder },
  'admin-products-review': { url: '/admin/products', bind: bindAdminProducts as Binder },
};

export function useBindings(slug: string, lang: Lang, scene: Scene | null, device: string): Overrides | null {
  const def = BINDINGS[slug];
  const [data, setData] = useState<unknown>(null);
  const search = useLocation().search;
  const [ident, setIdent] = useState<{ company: string; companyAr: string } | null>(null);
  useEffect(() => { if (slug.startsWith('supplier-') && getSession()?.user.role === 'Supplier') api<{ company: string; companyAr: string }>('/supplier/onboarding').then(setIdent).catch(() => undefined); }, [slug]);
  useEffect(() => {
    setData(null);
    if (!def || (!getSession() && slug !== 'product-detail')) return;
    let live = true;
    if (slug.endsWith('-messages')) {
      const base = slug.startsWith('buyer') ? '/buyer' : '/supplier';
      const want = Number(new URLSearchParams(search).get('c')) || 0;
      api<Conv[]>(base + '/conversations').then(async (convs) => {
        const sel = convs.find((c) => c.id === want)?.id ?? convs[0]?.id ?? 0;
        const msgs = sel ? await api<Msg[]>(`${base}/conversations/${sel}`) : [];
        boundData.msgSel = sel; boundData[slug] = convs;
        if (live) setData({ convs, msgs, sel });
      }).catch(() => undefined);
      return () => { live = false; };
    }
    if (slug === 'product-detail') { const id = Number(new URLSearchParams(search).get('id')); if (!id) return; api(`/products/${id}`).then((r) => { boundData.product = r; if (live) setData(r); }).catch(() => undefined); return () => { live = false; }; }
    if (slug === 'admin-orders-disputes') { Promise.all([api('/admin/disputes'), api('/admin/dashboard')]).then(([list, dash]) => { boundData[slug] = list as never; if (live) setData({ list, dash }); }).catch(() => undefined); return () => { live = false; }; }
    if (slug === 'buyer-dashboard') { Promise.all([api('/buyer/orders'), api('/buyer/rfqs'), api<{ count: number }>('/me/unread')]).then(([orders, rfqs, un]) => { if (live) setData({ orders, rfqs, unread: (un as { count: number }).count }); }).catch(() => undefined); return () => { live = false; }; }
    if (slug === 'admin-dashboard') { Promise.all([api('/admin/dashboard'), api('/admin/verifications')]).then(([dash, verifs]) => { boundData[slug] = (verifs as { status: string }[]).filter((v) => v.status === 'Pending') as never; if (live) setData({ dash, verifs }); }).catch(() => undefined); return () => { live = false; }; }
    api(def.url).then((d) => { if (slug === 'admin-verification-queue') { const all = d as { status: string }[]; d = Object.assign(all.filter((v) => v.status === 'Pending'), { all }); } boundData[slug] = d; return live && setData(d); }).catch(() => undefined);
    return () => { live = false; };
  }, [slug, search]);
  // Desktop frames are bound; tablet and mobile frames keep their sample content until their bindings are added.
  if (!def || !scene || !data || (device !== 'D' && slug !== 'product-detail' && !slug.endsWith('-dashboard') && !slug.startsWith('admin-') && !slug.startsWith('buyer-') && !slug.startsWith('supplier-'))) return null;
  const out = def.bind(scene, lang, data as never);
  if (ident && slug.startsWith('supplier-') && out) {
    const nm = lang === 'ar' ? (ident.companyAr || ident.company) : ident.company; const em = getSession()?.user.email ?? '';
    for (const t of nodesOf(scene).filter((n): n is TextNode => n.k === 't')) {
      const x = strip2(t);
      if (/Delta Textile Mills|مصانع الدلتا للنسيج/.test(x) && !/^(أهلًا بعودتك|Welcome back)/.test(x) && !out.text.has(t)) out.text.set(t, nm);
      else if (/sales@delta/i.test(x)) out.text.set(t, em);
      else if (/^\+?20.*(4567|123 40 20)|4567 123 40 20/.test(x)) out.text.set(t, '—');
    }
  }
  return out;
}
