import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, getSession } from '../lib/api';

interface P { id: number; fullName: string; email: string; company: string; country: string; accountType: string; createdAt: string; phone?: string }
const NAVY = '#0B2F62', ORANGE = '#C0922B';

/** Admin: approve or reject new importer / buyer registrations. */
export default function AdminApprovals() {
  const { lang } = useParams(); const en = lang === 'en';
  const [rows, setRows] = useState<P[] | null>(null); const [err, setErr] = useState('');
  const load = () => api<P[]>('/admin/pending-users').then(setRows).catch((e) => setErr(String(e.message)));
  useEffect(() => { void load(); }, []);
  const act = async (id: number, what: 'approve' | 'reject') => { await api(`/admin/users/${id}/${what}`, { method: 'PUT' }); void load(); };
  if (getSession()?.user.role !== 'Admin') return <div dir="rtl" style={{ padding: 40, fontFamily: 'Cairo,sans-serif' }}>{en ? 'Admin only.' : 'للإدارة فقط.'} <a href={`/${lang}/sign-in`}>{en ? 'Sign in' : 'تسجيل الدخول'}</a></div>;
  const tp = (t: string) => t === 'importer' ? (en ? 'Importer' : 'مستورد') : (en ? 'Buyer' : 'مشتري');
  return (
    <div dir={en ? 'ltr' : 'rtl'} style={{ maxWidth: 760, margin: '0 auto', padding: '18px 14px 40px', fontFamily: 'Cairo, Inter, sans-serif' }}>
      <h1 style={{ color: NAVY, fontSize: 22 }}>{en ? 'Registration requests' : 'طلبات التسجيل'}</h1>
      <a href={`/${lang}/admin-dashboard`} style={{ color: ORANGE, fontWeight: 700 }}>{en ? 'Back to dashboard' : 'رجوع للوحة التحكم'}</a>
      {err && <p style={{ color: '#B91C1C' }}>{err}</p>}
      {rows && rows.length === 0 && <p style={{ color: '#667085', marginTop: 20 }}>{en ? 'No pending requests.' : 'لا توجد طلبات معلّقة.'}</p>}
      {(rows ?? []).map((r) => (
        <div key={r.id} style={{ background: '#fff', border: '1px solid #E3E8EF', borderRadius: 14, padding: 14, margin: '12px 0', boxShadow: '0 4px 14px rgba(10,50,112,.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><b style={{ color: NAVY, fontSize: 17 }}>{r.fullName}</b><span style={{ background: '#E7EFFB', color: NAVY, borderRadius: 12, padding: '2px 12px', fontWeight: 700, fontSize: 13 }}>{tp(r.accountType)}</span></div>
          <div style={{ color: '#44546B', fontSize: 14, margin: '6px 0' }}>{r.email}{r.phone ? ` · ${r.phone}` : ''}{r.company ? ` · ${r.company}` : ''} · {r.country}</div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => act(r.id, 'approve')} style={{ flex: 1, padding: 10, border: 0, borderRadius: 10, background: ORANGE, color: '#fff', fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer' }}>{en ? 'Approve' : 'موافقة'}</button>
            <button onClick={() => act(r.id, 'reject')} style={{ flex: 1, padding: 10, borderRadius: 10, background: '#fff', color: NAVY, border: `2px solid ${NAVY}`, fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer' }}>{en ? 'Reject' : 'رفض'}</button>
          </div>
        </div>
      ))}
    </div>
  );
}
