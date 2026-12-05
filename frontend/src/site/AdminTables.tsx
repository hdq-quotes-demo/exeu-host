import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { api } from '../lib/api';
import { toast } from './Shop';

const NAVY = '#0B2F62', ORANGE = '#C0922B', INK = '#0A2A5E', MUTED = '#4E5F7A', LINE = '#E6EAF0';
const RATE = 50;
const ST: Record<string, [string, string]> = { Pending: ['قيد الانتظار', 'Pending'], Paid: ['مدفوع', 'Paid'], InProduction: ['قيد التصنيع', 'In production'], Shipped: ['تم الشحن', 'Shipped'], Delivered: ['تم التسليم', 'Delivered'], Cancelled: ['ملغي', 'Cancelled'], Disputed: ['نزاع', 'Disputed'], Open: ['مفتوح', 'Open'], Quoted: ['تم التسعير', 'Quoted'], Closed: ['مغلق', 'Closed'], Flagged: ['مُبلَّغ عنه', 'Flagged'], Approved: ['مقبول', 'Approved'], Rejected: ['مرفوض', 'Rejected'], Completed: ['مكتمل', 'Completed'], Paid2: ['', ''] };
const COL: Record<string, [string, string]> = { quote: ['عرض السعر', 'Quote'], id: ['#', '#'], number: ['رقم الطلب', 'Order'], status: ['الحالة', 'Status'], total: ['الإجمالي', 'Total'], buyer: ['المشتري', 'Buyer'], supplier: ['المورد', 'Supplier'], createdAt: ['التاريخ', 'Date'], title: ['العنوان', 'Title'], quantity: ['الكمية', 'Quantity'], unit: ['الوحدة', 'Unit'], amount: ['المبلغ', 'Amount'], currency: ['العملة', 'Currency'], dueAt: ['الاستحقاق', 'Due'], productEn: ['المنتج', 'Product'], authorName: ['الكاتب', 'Author'], rating: ['التقييم', 'Rating'], kind: ['النوع', 'Kind'], supplierAr: ['المورد', 'Supplier'], city: ['المدينة', 'City'], productAr: ['المنتج', 'Product'], body: ['النص', 'Text'], contactName: ['اسم التواصل', 'Contact name'], contactPhone: ['هاتف التواصل', 'Contact phone'], contactEmail: ['بريد التواصل', 'Contact email'], seenAt: ['اطّلع المورد', 'Seen by supplier'] };
const fmtDate = (v: string, en: boolean) => { const d = new Date(v); return isNaN(+d) ? v : d.toLocaleString(en ? 'en-GB' : 'ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }); };
const cell = (k: string, v: unknown, en: boolean): ReactNode => {
  if (v == null || v === '') return '—';
  if (k === 'status' && typeof v === 'string') return <span style={{ background: '#EEF1F5', borderRadius: 10, padding: '2px 10px', fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{(ST[v] ?? [v, v])[en ? 1 : 0]}</span>;
  if (k === 'quote' && typeof v === 'string') return v;
  if ((k === 'total' || k === 'amount') && typeof v === 'number') return `${Math.round(v * RATE).toLocaleString('en-US')} ${en ? 'EGP' : 'ج.م'}`;
  if ((k === 'createdAt' || k === 'dueAt' || k === 'seenAt') && typeof v === 'string') return fmtDate(v, en);
  return String(v);
};
const b = (bg: string): CSSProperties => ({ background: bg, color: '#fff', border: 0, borderRadius: 8, padding: '5px 10px', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });

interface Row { id: number; [k: string]: unknown }
export function AdminTable({ path, title, en, actions, keys, filter, post }: { post?: (rows: Row[]) => Promise<Row[]>; path: string; title: string; en: boolean; keys?: string[]; filter?: string[]; actions?: (r: Row, reload: () => void, say: (m: string) => void) => ReactNode }) {
  const [rows, setRows] = useState<Row[] | null>(null); const [q, setQ] = useState(''); const [f, setF] = useState(''); const [msg, setMsg] = useState(''); const [open, setOpen] = useState<Row | null>(null); const [pg, setPg] = useState(0); const PS = 10;
  const load = () => api<Row[]>(path).then((r) => (post ? post(r) : r)).then(setRows).catch(() => setRows([]));
  useEffect(() => { setRows(null); setPg(0); void load(); }, [path]);
  useEffect(() => { setPg(0); }, [q, f]);
  const cols = keys ?? (rows?.[0] ? Object.keys(rows[0]).filter((k) => typeof rows[0][k] !== 'object').slice(0, 7) : []);
  const shown = (rows ?? []).filter((r) => (!f || r.status === f) && (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())));
  const pages = Math.max(1, Math.ceil(shown.length / PS)); const pgc = Math.min(pg, pages - 1); const pageRows = shown.slice(pgc * PS, pgc * PS + PS);
  const th: CSSProperties = { textAlign: 'start', padding: '10px 8px', color: MUTED, fontWeight: 700, borderBottom: `1px solid ${LINE}`, whiteSpace: 'nowrap' };
  return <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16 }}>
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}><h3 style={{ margin: 0 }}>{title}</h3>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={en ? 'Search…' : 'بحث…'} style={{ border: `1px solid ${LINE}`, borderRadius: 8, padding: '8px 10px', fontFamily: 'inherit', maxWidth: 220 }} />
      {filter && <select value={f} onChange={(e) => setF(e.target.value)} style={{ border: `1px solid ${LINE}`, borderRadius: 8, padding: '8px', fontFamily: 'inherit' }}><option value="">{en ? 'All statuses' : 'كل الحالات'}</option>{filter.map((s) => <option key={s} value={s}>{(ST[s] ?? [s, s])[en ? 1 : 0]}</option>)}</select>}</div>
    {msg && <div style={{ color: '#B3261E', marginBottom: 8 }}>{msg}</div>}
    {rows === null ? '…' : <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}><thead><tr>{cols.map((c) => <th key={c} style={th}>{(COL[c] ?? [c, c])[en ? 1 : 0]}</th>)}{actions && <th style={th}>{en ? 'Actions' : 'إجراءات'}</th>}</tr></thead>
      <tbody>{pageRows.map((r) => <tr key={r.id} style={{ borderBottom: `1px solid ${LINE}` }}>{cols.map((c) => <td key={c} style={{ padding: '9px 8px', verticalAlign: 'middle' }}>{cell(c, r[c], en)}</td>)}{actions && <td style={{ padding: '9px 8px' }}><span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{actions(r, () => { setMsg(''); toast(en ? 'Saved' : 'تم الحفظ'); void load(); }, setMsg)}<button style={b(NAVY)} onClick={() => setOpen(r)}>{en ? 'Details' : 'تفاصيل'}</button></span></td>}</tr>)}{!shown.length && <tr><td style={{ padding: 12, color: MUTED }}>{en ? 'Nothing to show' : 'لا توجد بيانات'}</td></tr>}</tbody></table></div>}
    {rows !== null && shown.length === 0 && <div style={{ color: MUTED, padding: 16, textAlign: 'center' }}>{en ? 'No records.' : 'لا توجد سجلات.'}</div>}
    {rows !== null && shown.length > PS && <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', marginTop: 12, fontSize: 13 }}>
      <button style={b(NAVY)} disabled={pgc === 0} onClick={() => setPg(pgc - 1)}>{en ? 'Prev' : 'السابق'}</button>
      <span>{pgc + 1} / {pages} · {shown.length} {en ? 'records' : 'سجل'}</span>
      <button style={b(NAVY)} disabled={pgc >= pages - 1} onClick={() => setPg(pgc + 1)}>{en ? 'Next' : 'التالي'}</button></div>}
    {open && <div onClick={() => setOpen(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', display: 'grid', placeItems: 'center', zIndex: 99 }}><div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 14, padding: 20, minWidth: 320, maxWidth: 560, maxHeight: '80vh', overflow: 'auto', color: INK }}><h3 style={{ marginTop: 0 }}>{title} #{open.id}</h3>{Object.entries(open).map(([k, v]) => <div key={k} style={{ padding: '5px 0', borderBottom: `1px solid ${LINE}`, fontSize: 14 }}><b>{(COL[k] ?? [k, k])[en ? 1 : 0]}: </b>{typeof v === 'object' && v ? <code style={{ fontSize: 12 }}>{JSON.stringify(v)}</code> : cell(k, v, en)}</div>)}<button style={{ ...b(ORANGE), marginTop: 12 }} onClick={() => setOpen(null)}>{en ? 'Close' : 'إغلاق'}</button></div></div>}
  </div>;
}

const FLOW = ['Pending', 'Paid', 'InProduction', 'Shipped', 'Delivered'];
export const orderActions = (en: boolean) => (r: Row, reload: () => void, say: (m: string) => void) => {
  const st = String(r.status); const set = (s: string) => api(`/admin/orders/${r.id}/status/${s}`, { method: 'PUT' }).then(reload).catch((e) => say(String((e as Error).message ?? e)));
  const i = FLOW.indexOf(st); const next = i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null;
  return <>{st === 'Pending' && <button style={b('#1B7F3B')} onClick={() => set('Paid')}>{en ? 'Accept' : 'قبول'}</button>}
    {next && st !== 'Pending' && <button style={b('#0B2F62')} onClick={() => set(next)}>{en ? 'Next: ' : 'التالي: '}{(ST[next] ?? [next, next])[en ? 1 : 0]}</button>}
    {st !== 'Cancelled' && st !== 'Delivered' && <button style={b('#B3261E')} onClick={() => confirm(en ? 'Reject / cancel this order?' : 'رفض / إلغاء هذا الطلب؟') && set('Cancelled')}>{st === 'Pending' ? (en ? 'Reject' : 'رفض') : (en ? 'Cancel' : 'إلغاء')}</button>}</>;
};
export const rfqActions = (en: boolean) => (r: Row, reload: () => void, say: (m: string) => void) => {
  const quote = () => {
    const price = prompt(en ? 'Quote price per unit (EGP)' : 'سعر العرض للوحدة (ج.م)'); if (!price || isNaN(Number(price))) return;
    const note = prompt(en ? 'Note to the buyer (optional)' : 'ملاحظة للمشتري (اختياري)') ?? '';
    api('/admin/settings', { method: 'PUT', body: { key: `rfq.quote.${r.id}`, value: JSON.stringify({ price: Number(price), note, at: new Date().toISOString() }) } })
      .then(() => api(`/admin/rfqs/${r.id}/status/Quoted`, { method: 'PUT' })).then(reload).catch((e) => say(String((e as Error).message ?? e)));
  };
  const set = (st: string) => api(`/admin/rfqs/${r.id}/status/${st}`, { method: 'PUT' }).then(reload).catch((e) => say(String((e as Error).message ?? e)));
  return <><RfqQuotesBtn id={Number(r.id)} en={en} />{r.status !== 'Closed' && <button style={b('#1B7F3B')} onClick={quote}>{en ? 'Submit quote' : 'إرسال عرض سعر'}</button>}{r.status !== 'Flagged' && r.status !== 'Closed' && <button style={b('#B35B00')} onClick={() => set('Flagged')}>{en ? 'Flag' : 'إبلاغ'}</button>}{r.status !== 'Closed' && <button style={b('#B3261E')} onClick={() => confirm(en ? 'Close this RFQ?' : 'إغلاق/رفض هذا الطلب؟') && set('Closed')}>{en ? 'Reject / close' : 'رفض / إغلاق'}</button>}{r.status === 'Closed' && <button style={b('#0B2F62')} onClick={() => set('Open')}>{en ? 'Reopen' : 'إعادة فتح'}</button>}</>;
};
export const verifActions = (en: boolean) => (r: Row, reload: () => void, say: (m: string) => void) => {
  const go = (ok: boolean) => api(`/admin/verifications/${r.id}?approve=${ok}`, { method: 'PUT' }).then(reload).catch((e) => say(String((e as Error).message ?? e)));
  return r.status === 'Pending' ? <><button style={b('#1B7F3B')} onClick={() => go(true)}>{en ? 'Approve' : 'قبول'}</button><button style={b('#B3261E')} onClick={() => confirm(en ? 'Reject this request?' : 'رفض هذا الطلب؟') && go(false)}>{en ? 'Reject' : 'رفض'}</button></> : null;
};
export const reviewActions = (en: boolean) => (r: Row, reload: () => void, say: (m: string) => void) => {
  const go = (v: string) => api(`/admin/reviews/${r.id}/${v}`, { method: 'PUT' }).then(reload).catch((e) => say(String((e as Error).message ?? e)));
  return <>{r.status !== 'Approved' && <button style={b('#1B7F3B')} onClick={() => go('approve')}>{en ? 'Approve' : 'قبول'}</button>}{r.status !== 'Rejected' && <button style={b('#B35B00')} onClick={() => go('reject')}>{en ? 'Reject' : 'رفض'}</button>}<button style={b('#B3261E')} onClick={() => confirm(en ? 'Delete this review?' : 'حذف هذا التقييم؟') && api(`/admin/reviews/${r.id}`, { method: 'DELETE' }).then(reload).catch((e) => say(String((e as Error).message ?? e)))}>{en ? 'Delete' : 'حذف'}</button></>;
};

/** Merge stored RFQ quotes (platform settings) into the RFQ rows. */
export const withQuotes = (en: boolean) => async (rows: Row[]): Promise<Row[]> => {
  const st = await api<{ key: string; value: string }[]>('/admin/settings').catch(() => []);
  const m = new Map<number, string>();
  for (const x of st) if (x.key?.startsWith('rfq.quote.')) { try { const j = JSON.parse(x.value); m.set(Number(x.key.slice(10)), `${Math.round(j.price).toLocaleString('en-US')} ${en ? 'EGP' : 'ج.م'}${j.note ? ' · ' + j.note : ''}`); } catch { /* ignore */ } }
  return rows.map((r) => ({ ...r, quote: m.get(r.id) ?? '' }));
};

/** Admin: view all supplier quotes for one RFQ, with the accepted quote highlighted. */
function RfqQuotesBtn({ id, en }: { id: number; en: boolean }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<{ rfq: { id: number; title: string; status: string; buyer: string; buyerCompany: string; buyerEmail: string }; quotes: { id: number; unitPrice: number; leadTimeDays: number; note: string; supplier: string; supplierAr: string; accepted: boolean }[] } | null>(null);
  const [err, setErr] = useState('');
  const load = () => { setOpen(true); setErr(''); api<typeof data>(`/admin/rfqs/${id}/quotes`).then(setData).catch((e) => setErr(String((e as Error).message ?? e))); };
  return <>
    <button style={b('#0B2F62')} onClick={load}>{en ? 'Quotes' : 'العروض'}</button>
    {open && <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.45)', zIndex: 999, display: 'grid', placeItems: 'center', padding: 16 }} onClick={() => setOpen(false)}>
      <div dir={en ? 'ltr' : 'rtl'} style={{ background: '#fff', borderRadius: 14, padding: 18, maxWidth: 640, width: '100%', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
        {!data && !err && <div style={{ color: '#64748B' }}>…</div>}
        {err && <div style={{ color: '#B3261E' }}>{err}</div>}
        {data && <>
          <b style={{ fontSize: 16 }}>{data.rfq.title}</b>
          <div style={{ color: '#64748B', fontSize: 13, margin: '4px 0 12px' }}>{en ? 'Buyer' : 'المشتري'}: {data.rfq.buyer}{data.rfq.buyerCompany ? ` · ${data.rfq.buyerCompany}` : ''} · {data.rfq.buyerEmail} · {en ? 'Status' : 'الحالة'}: {data.rfq.status}</div>
          {data.quotes.length === 0 && <div style={{ color: '#64748B' }}>{en ? 'No quotes yet.' : 'لا توجد عروض بعد.'}</div>}
          {data.quotes.map((q) => <div key={q.id} style={{ border: `1.5px solid ${q.accepted ? '#1B7F3B' : '#E2E8F0'}`, background: q.accepted ? '#F0FDF4' : '#fff', borderRadius: 10, padding: 12, marginBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <b>{en ? q.supplier : q.supplierAr || q.supplier}</b>
              <span style={{ fontWeight: 800 }}>{Number(q.unitPrice).toLocaleString('en-US')} {en ? 'EGP' : 'ج.م'}</span>
            </div>
            <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>{en ? 'Lead time' : 'مدة التوريد'}: {q.leadTimeDays} {en ? 'days' : 'يوم'}{q.note ? ` · ${q.note}` : ''}</div>
            {q.accepted && <div style={{ marginTop: 6, color: '#1B7F3B', fontWeight: 800, fontSize: 13 }}>✓ {en ? 'Accepted by the buyer' : 'قبَلها المشتري'}</div>}
          </div>)}
        </>}
        <div style={{ textAlign: 'center', marginTop: 10 }}><button style={b('#64748B')} onClick={() => setOpen(false)}>{en ? 'Close' : 'إغلاق'}</button></div>
      </div>
    </div>}
  </>;
}
