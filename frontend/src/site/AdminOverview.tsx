import { useViewportWidth } from '../lib/useViewportWidth';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

const NAVY = '#0B2F62', ORANGE = '#C0922B', INK = '#0A2A5E', MUTED = '#4E5F7A', LINE = '#E6EAF0';
const RATE = 50; // fixed demo EGP rate, same as the storefront
interface Ord { id: number; number: string; status: string; total: number; buyer: string; supplier: string; createdAt: string }
interface Rfq { id: number; title: string; quantity: number; status: string; buyer: string; unit: string; createdAt: string }
interface Dash { suppliers: number; buyers: number; orders: number; gmv: number }
interface Sup { id: number; companyNameEn: string; companyNameAr: string; verified: boolean }
interface Prod { id: number; titleEn: string; titleAr: string; supplier: string }

const egp = (n: number) => `${Math.round(n * RATE).toLocaleString('en-US')} ج.م`;
const C = ({ children, style }: { children: ReactNode; style?: React.CSSProperties }) => <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16, minWidth: 0, overflowX: 'auto', ...style }}>{children}</div>;
const stPill = (s: string) => { const m: Record<string, [string, string]> = { Delivered: ['#E3F6E8', '#1B7F3B'], Completed: ['#E3F6E8', '#1B7F3B'], Shipped: ['#E6EBF3', '#0B2F62'], Paid: ['#E6EBF3', '#0B2F62'], Pending: ['#FFF1E0', '#B35B00'], Open: ['#FFF1E0', '#B35B00'] }; const [bg, fg] = m[s] ?? ['#EEF1F5', '#445']; return <span style={{ background: bg, color: fg, borderRadius: 10, padding: '2px 9px', fontSize: 12, fontWeight: 700 }}>{s}</span>; };

const ICO: Record<string, string> = { store: 'M4 9l1-5h14l1 5M5 9v10h14V9M9 19v-5h6v5', users: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 11a2.5 2.5 0 100-5M18 14c2.2.5 3.5 2.4 3.5 5', cart: 'M3 4h3l2 11h10l2-8H7M10 20h.01M17 20h.01', truck: 'M2 6h11v10H2zM13 9h4l3 3v4h-7M6 19h.01M17 19h.01', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z' };
const Ic = ({ k, c }: { k: string; c: string }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICO[k] ?? ICO.star} /></svg>;
export function AdminOverview({ t, en, lang }: { t: (a: string, e: string) => string; en: boolean; lang: string }) {
  const mob = useViewportWidth() < 900;
  const [d, setD] = useState<Dash | null>(null); const [orders, setO] = useState<Ord[]>([]); const [rfqs, setR] = useState<Rfq[]>([]); const [sups, setS] = useState<Sup[]>([]); const [prods, setP] = useState<Prod[]>([]);
  useEffect(() => {
    api<Dash>('/admin/dashboard').then(setD).catch(() => undefined);
    api<Ord[]>('/admin/orders').then(setO).catch(() => undefined);
    api<Rfq[]>('/admin/rfqs').then(setR).catch(() => undefined);
    api<Sup[]>('/admin/suppliers').then(setS).catch(() => undefined);
    api<{ items: Prod[] }>('/products?sort=sold&pageSize=3').then((r) => setP(r.items ?? [])).catch(() => undefined);
  }, []);
  const delivered = orders.filter((o) => /deliver|complete/i.test(o.status)).length;
  const kpis: [string, string, string, string, string, string][] = [
    [t('عدد الموردين', 'Suppliers'), String(d?.suppliers ?? '…'), '#E4EDF6', '#2F5F8F', 'suppliers', 'store'],
    [t('عدد المشترين', 'Buyers'), String(d?.buyers ?? '…'), '#E6EBF3', '#0B2F62', 'buyers', 'users'],
    [t('إجمالي الطلبات', 'Total orders'), String(d?.orders ?? '…'), '#F5E9C8', '#C0922B', 'orders', 'cart'],
    [t('الشحنات المنجزة', 'Delivered shipments'), String(delivered), '#F1E7CC', '#8A6414', 'orders', 'truck'],
    [t('إجمالي المبيعات', 'Total sales'), d ? egp(d.gmv) : '…', '#E6EBF3', '#0B2F62', 'orders', 'star'],
  ];
  const mser = (f: (o: Ord) => number) => { const ms = Array.from({ length: 12 }, (_, i) => { const x = new Date(new Date().getFullYear(), new Date().getMonth() - 11 + i, 1); return { y: x.getFullYear(), m: x.getMonth(), v: 0 }; }); for (const o of orders) { const x = new Date(o.createdAt); const b = ms.find((k) => k.y === x.getFullYear() && k.m === x.getMonth()); if (b) b.v += f(o); } return ms.map((k) => k.v); };
  const series: (number[] | null)[] = [null, null, mser(() => 1), mser((o) => (/deliver|complete/i.test(o.status) ? 1 : 0)), mser((o) => o.total * RATE)];
  const spark = (v: number[] | null, fg: string) => { const w = 120, h = 34; const mx = Math.max(1, ...(v ?? [0])); const pts = (v ?? [0, 0, 0, 0, 0, 0]).map((y, i, a) => `${(i / (a.length - 1)) * w},${h - 3 - (y / mx) * (h - 8)}`).join(' '); return <svg width="100%" height="34" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ display: 'block', marginTop: 6 }}><polygon points={`0,${h} ${pts} ${w},${h}`} fill={fg} opacity=".18" /><polyline points={pts} fill="none" stroke={fg} strokeWidth="1.6" /></svg>; };
  const trend = (v: number[] | null) => { if (!v) return null; const a = v[10], b = v[11]; if (!a) return null; const pc = Math.round(((b - a) / a) * 100); return <span style={{ fontSize: 12, fontWeight: 800, color: pc >= 0 ? '#1B7F3B' : '#C0392B' }}>{pc >= 0 ? '↑' : '↓'} {Math.abs(pc)}%</span>; };
  // 12-month sales from real orders
  const now = new Date(); const months = Array.from({ length: 12 }, (_, i) => { const x = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1); return { y: x.getFullYear(), m: x.getMonth(), v: 0 }; });
  for (const o of orders) { const x = new Date(o.createdAt); const b = months.find((k) => k.y === x.getFullYear() && k.m === x.getMonth()); if (b) b.v += o.total * RATE; }
  const max = Math.max(1, ...months.map((m) => m.v)); const W = 640, H = 200;
  const pts = months.map((m, i) => `${(i / 11) * (W - 40) + 20},${H - 20 - (m.v / max) * (H - 50)}`).join(' ');
  const mn = en ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const paid = orders.filter((o) => /paid|deliver|ship|complete/i.test(o.status)).length; const pct = orders.length ? Math.round((paid / orders.length) * 100) : 0;
  const circ = 2 * Math.PI * 54;
  const bySup = new Map<string, number>(); orders.forEach((o) => bySup.set(o.supplier, (bySup.get(o.supplier) ?? 0) + o.total * RATE));
  const topSup = [...bySup.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'grid', gridTemplateColumns: mob ? 'repeat(2,minmax(0,1fr))' : 'repeat(5,minmax(0,1fr))', gap: 12 }}>
        {kpis.map(([l, v, bg, fg, to, ic], ki) => <Link key={l} to={`/${lang}/admin-console/${to}`} style={{ textDecoration: 'none' }}><div style={{ background: bg, borderRadius: 14, padding: 14, minHeight: 120 }}><div style={{ display: 'flex', justifyContent: 'space-between', color: fg, fontWeight: 800, fontSize: 14 }}><span>{l}</span><Ic k={ic} c={fg} /></div><div style={{ fontSize: 26, fontWeight: 900, color: INK, marginTop: 8 }}>{v} {trend(series[ki])}</div>{spark(series[ki], fg)}</div></Link>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: mob ? 'minmax(0,1fr)' : '2fr 1fr', gap: 14 }}>
        <C><b>{t('المبيعات خلال آخر 12 شهر (ج.م)', 'Sales, last 12 months (EGP)')}</b>
          <svg viewBox={`0 0 ${W} ${H + 8}`} style={{ width: '100%', marginTop: 8 }} direction="ltr"><polyline points={pts} fill="none" stroke="#0B2F62" strokeWidth="3" />{months.map((m, i) => <g key={i}><circle cx={(i / 11) * (W - 40) + 20} cy={H - 20 - (m.v / max) * (H - 50)} r="4" fill="#0B2F62" /><text x={(i / 11) * (W - 40) + 20} y={H + 4} fontSize="10" textAnchor="middle" fill={MUTED}>{mn[m.m]}</text></g>)}</svg>
          <div style={{ color: MUTED, fontSize: 12 }}>{t('من الطلبات الفعلية في قاعدة البيانات.', 'Computed from real orders in the database.')}</div></C>
        <C><b>{t('حالة الطلبات', 'Order completion')}</b>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 10 }}><svg width="150" height="150" viewBox="0 0 150 150"><circle cx="75" cy="75" r="54" fill="none" stroke="#E3BC5B" strokeWidth="20" /><circle cx="75" cy="75" r="54" fill="none" stroke="#0B2F62" strokeWidth="20" strokeDasharray={`${(pct / 100) * circ} ${circ}`} transform="rotate(-90 75 75)" /><text x="75" y="80" textAnchor="middle" fontSize="22" fontWeight="900" fill={INK}>{pct}%</text></svg></div>
          <div style={{ textAlign: 'center', fontSize: 13, color: MUTED }}>{t('مدفوعة / مشحونة / مكتملة', 'Paid / shipped / completed')} · {paid}/{orders.length}</div></C>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: mob ? 'minmax(0,1fr)' : '1fr 1fr', gap: 14 }}>
        <C><div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{t('أحدث الطلبات', 'Latest orders')}</b><Link to={`/${lang}/admin-console/orders`} style={{ color: '#0B2F62', fontSize: 13 }}>{t('عرض الكل', 'View all')}</Link></div>
          <table style={{ width: '100%', fontSize: 13.5, marginTop: 8, borderCollapse: 'collapse' }}><tbody>{orders.slice(0, 5).map((o) => <tr key={o.id} style={{ borderTop: `1px solid ${LINE}` }}><td style={{ padding: '7px 4px' }}>{o.number}</td><td>{o.supplier}</td><td>{egp(o.total)}</td><td>{stPill(o.status)}</td></tr>)}{!orders.length && <tr><td style={{ color: MUTED, padding: 8 }}>{t('لا طلبات بعد', 'No orders yet')}</td></tr>}</tbody></table></C>
        <C><div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{t('طلبات عروض الأسعار (RFQ)', 'Latest RFQs')}</b><Link to={`/${lang}/admin-console/rfqs`} style={{ color: '#0B2F62', fontSize: 13 }}>{t('عرض الكل', 'View all')}</Link></div>
          <table style={{ width: '100%', fontSize: 13.5, marginTop: 8, borderCollapse: 'collapse' }}><tbody>{rfqs.slice(0, 5).map((r) => <tr key={r.id} style={{ borderTop: `1px solid ${LINE}` }}><td style={{ padding: '7px 4px' }}>RFQ-{r.id}</td><td>{r.title}</td><td>{r.quantity} {r.unit}</td><td>{stPill(r.status)}</td></tr>)}{!rfqs.length && <tr><td style={{ color: MUTED, padding: 8 }}>{t('لا طلبات بعد', 'No RFQs yet')}</td></tr>}</tbody></table></C>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: mob ? 'minmax(0,1fr)' : '1fr 1fr 1fr', gap: 14 }}>
        <C><b>{t('أداء المنصة', 'Platform performance')}</b>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 10, textAlign: 'center' }}>
            {[[t('الموردون الموثقون', 'Verified suppliers'), String(sups.filter((s) => s.verified).length)], [t('طلبات RFQ', 'RFQs'), String(rfqs.length)], [t('نسبة الإتمام', 'Completion'), `${pct}%`]].map(([a, b]) => <div key={a} style={{ background: '#F4F6F9', borderRadius: 10, padding: 10 }}><div style={{ fontSize: 12, color: MUTED }}>{a}</div><div style={{ fontSize: 20, fontWeight: 900 }}>{b}</div></div>)}</div></C>
        <C><b>{t('أكثر المنتجات مبيعًا', 'Top selling products')}</b>
          {prods.map((p) => <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: `1px solid ${LINE}`, fontSize: 13.5 }}><span>{en ? p.titleEn : p.titleAr}</span><span style={{ color: MUTED }}>{p.supplier}</span></div>)}</C>
        <C><b>{t('أكثر الموردين نشاطًا', 'Most active suppliers')}</b>
          {topSup.map(([n, v]) => <div key={n} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: `1px solid ${LINE}`, fontSize: 13.5 }}><span>{n}</span><b>{Math.round(v).toLocaleString('en-US')} ج.م</b></div>)}{!topSup.length && <div style={{ color: MUTED, padding: 8 }}>{t('لا طلبات بعد', 'No orders yet')}</div>}</C>
      </div>
      <div style={{ color: NAVY, fontSize: 12, opacity: 0.6 }}>{t('الأرقام من قاعدة البيانات الفعلية. سعر الصرف 50 ج.م تجريبي ثابت.', 'Figures come from the live database. The EGP rate of 50 is a fixed demo rate.')}</div>
      <span style={{ display: 'none', color: ORANGE }} />
    </div>
  );
}
