import { useEffect, useState, type CSSProperties } from 'react';
import { api } from '../lib/api';
import { toast } from './Shop';

const NAVY = '#0B2F62', ORANGE = '#C0922B', INK = '#0A2A5E', MUTED = '#6B7A90', LINE = '#E6EAF0';
interface Camp { id: number; name: string; channel: string; budget: number; start: string; end: string; active: boolean }
const KEY = 'marketing.campaigns';
const inp: CSSProperties = { border: `1px solid ${LINE}`, borderRadius: 8, padding: '9px 10px', fontFamily: 'inherit', fontSize: 14, width: '100%', boxSizing: 'border-box' };
const btn = (bg: string): CSSProperties => ({ background: bg, color: '#fff', border: 0, borderRadius: 8, padding: '7px 12px', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' });
const CH: [string, string, string][] = [['home', 'بانر الصفحة الرئيسية', 'Home banner'], ['email', 'بريد إلكتروني', 'Email'], ['social', 'سوشيال ميديا', 'Social media'], ['search', 'إعلان بحث', 'Search ad']];

/** Campaign planner. Stored in platform settings only: it does not buy ads or send anything. */
export function AdminMarketing({ en }: { en: boolean }) {
  const t = (a: string, e: string) => (en ? e : a);
  const [list, setList] = useState<Camp[] | null>(null);
  const [f, setF] = useState({ name: '', channel: 'home', budget: '', start: '', end: '' });
  const [err, setErr] = useState('');
  const load = () => api<{ key: string; value: string }[]>('/admin/settings').then((r) => { const row = r.find((x) => x.key === KEY); try { setList(row ? JSON.parse(row.value) : []); } catch { setList([]); } }).catch(() => setList([]));
  useEffect(() => { void load(); }, []);
  const save = (next: Camp[], msg: string) => api('/admin/settings', { method: 'PUT', body: { key: KEY, value: JSON.stringify(next) } }).then(() => { setList(next); toast(msg); }).catch((e) => setErr(String((e as Error).message ?? e)));
  const add = () => {
    if (!f.name.trim()) { setErr(t('اكتب اسم الحملة', 'Enter a campaign name')); return; }
    if (f.start && f.end && f.end < f.start) { setErr(t('تاريخ النهاية قبل البداية', 'End date is before start')); return; }
    setErr(''); const id = Math.max(0, ...(list ?? []).map((c) => c.id)) + 1;
    void save([...(list ?? []), { id, name: f.name.trim(), channel: f.channel, budget: Number(f.budget) || 0, start: f.start, end: f.end, active: true }], t('تمت إضافة الحملة', 'Campaign added'));
    setF({ name: '', channel: 'home', budget: '', start: '', end: '' });
  };
  const card: CSSProperties = { background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16 };
  const total = (list ?? []).filter((c) => c.active).reduce((a, c) => a + c.budget, 0);
  return <div style={{ display: 'grid', gap: 14 }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 12 }}>
      {[[t('الحملات', 'Campaigns'), list?.length ?? 0], [t('النشطة', 'Active'), (list ?? []).filter((c) => c.active).length], [t('ميزانية النشطة (ج.م)', 'Active budget (EGP)'), total.toLocaleString('en-US')]].map(([l, v]) => <div key={String(l)} style={{ ...card, background: '#FFF4EC' }}><div style={{ color: MUTED, fontWeight: 700 }}>{l}</div><div style={{ fontSize: 26, fontWeight: 900, color: INK }}>{v}</div></div>)}
    </div>
    <div style={card}>
      <h3 style={{ marginTop: 0 }}>{t('حملة جديدة', 'New campaign')}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 10 }}>
        <input style={inp} placeholder={t('اسم الحملة', 'Campaign name')} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <select style={inp} value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value })}>{CH.map(([k, a, e]) => <option key={k} value={k}>{t(a, e)}</option>)}</select>
        <input style={inp} type="number" min={0} placeholder={t('الميزانية (ج.م)', 'Budget (EGP)')} value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} />
        <input style={inp} type="date" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
        <input style={inp} type="date" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />
        <button style={btn(ORANGE)} onClick={add}>{t('إضافة', 'Add')}</button>
      </div>
      {err && <div style={{ color: '#B3261E', marginTop: 8 }}>{err}</div>}
      <div style={{ color: MUTED, fontSize: 12.5, marginTop: 8 }}>{t('هذه الصفحة تسجّل الحملات وتخطط لها فقط. لا تشتري إعلانات ولا ترسل رسائل.', 'This page records and plans campaigns only. It does not buy ads or send messages.')}</div>
    </div>
    <div style={card}>
      <h3 style={{ marginTop: 0 }}>{t('الحملات', 'Campaigns')}</h3>
      {list === null ? '…' : list.length === 0 ? <div style={{ color: MUTED }}>{t('لا توجد حملات بعد.', 'No campaigns yet.')}</div> :
        <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}><thead><tr style={{ color: MUTED, textAlign: 'start' }}>{[t('الاسم', 'Name'), t('القناة', 'Channel'), t('الميزانية', 'Budget'), t('الفترة', 'Period'), t('الحالة', 'Status'), t('إجراءات', 'Actions')].map((h) => <th key={h} style={{ textAlign: 'start', padding: 8, borderBottom: `1px solid ${LINE}` }}>{h}</th>)}</tr></thead>
          <tbody>{list.map((c) => <tr key={c.id} style={{ borderBottom: `1px solid ${LINE}` }}>
            <td style={{ padding: 8, fontWeight: 700 }}>{c.name}</td><td style={{ padding: 8 }}>{t(CH.find((x) => x[0] === c.channel)?.[1] ?? c.channel, CH.find((x) => x[0] === c.channel)?.[2] ?? c.channel)}</td>
            <td style={{ padding: 8 }}>{c.budget.toLocaleString('en-US')} {t('ج.م', 'EGP')}</td><td style={{ padding: 8 }}>{c.start || '—'} → {c.end || '—'}</td>
            <td style={{ padding: 8 }}><span style={{ background: c.active ? '#E3F6E8' : '#EEF1F5', borderRadius: 10, padding: '2px 10px', fontWeight: 700, fontSize: 12.5 }}>{c.active ? t('نشطة', 'Active') : t('متوقفة', 'Paused')}</span></td>
            <td style={{ padding: 8 }}><span style={{ display: 'flex', gap: 6 }}>
              <button style={btn(NAVY)} onClick={() => save(list.map((x) => (x.id === c.id ? { ...x, active: !x.active } : x)), t('تم التحديث', 'Updated'))}>{c.active ? t('إيقاف', 'Pause') : t('تفعيل', 'Activate')}</button>
              <button style={btn('#B3261E')} onClick={() => confirm(t('حذف الحملة؟', 'Delete this campaign?')) && save(list.filter((x) => x.id !== c.id), t('تم الحذف', 'Deleted'))}>{t('حذف', 'Delete')}</button></span></td></tr>)}</tbody></table></div>}
    </div>
  </div>;
}
