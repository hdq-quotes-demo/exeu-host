import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { api, getSession } from '../lib/api';
import { useSiteContent } from './siteContent';

const NAVY = '#0B2F62', ORANGE = '#C0922B';
interface Row { from: string; name: string; body: string; at: string }
function visitorKey() {
  let k = localStorage.getItem('exeu.vk');
  if (!k) { k = 'v' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('exeu.vk', k); }
  return k;
}

/** Floating chat with the Exeu team. Works for importers, buyers and visitors without registration. */
export function SupportChatWidget() {
  const loc = useLocation(); const parts = loc.pathname.split('/'); const lang = parts[1] === 'en' ? 'en' : 'ar'; const en = lang === 'en';
  const [open, setOpen] = useState(false); const [rows, setRows] = useState<Row[]>([]); const [text, setText] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const hide = loc.pathname === '/' || /^\/(ar|en)\/welcome/.test(loc.pathname) || /^\/(ar|en)\/(admin|sign-in|messenger)/.test(loc.pathname) || (parts[1] !== 'ar' && parts[1] !== 'en');
  const load = () => api<Row[]>(`/support/messages?visitorKey=${visitorKey()}`).then(setRows).catch(() => undefined);
  useEffect(() => { if (!open) return; void load(); const iv = window.setInterval(load, 8000); return () => window.clearInterval(iv); }, [open]);
  useEffect(() => { box.current?.scrollTo(0, 99999); }, [rows, open]);
  const sc = useSiteContent(); const wa = ((sc?.ticker.en.find((x) => x.startsWith('__wa:')) || '').slice(5) || '201000000000').replace(/\D/g, '');
  if (hide) return null;
  const send = async () => {
    const b = text.trim(); if (!b) return; setText('');
    await api('/support/messages', { body: { visitorKey: visitorKey(), name: getSession()?.user.fullName, body: b } }).catch(() => undefined);
    void load();
  };
  const time = (d: string) => { try { return new Date(d).toLocaleTimeString(en ? 'en-GB' : 'ar-EG', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  return (
    <>
      <style>{`@keyframes exGlow{0%,100%{box-shadow:0 0 0 0 rgba(192,146,43,.55),0 0 18px 3px rgba(192,146,43,.45),0 8px 22px rgba(10,50,112,.45)}50%{box-shadow:0 0 0 12px rgba(192,146,43,0),0 0 30px 8px rgba(192,146,43,.7),0 8px 22px rgba(10,50,112,.45)}}@keyframes exWa{0%{box-shadow:0 0 0 0 rgba(37,211,102,.7),0 6px 16px rgba(0,0,0,.3)}70%{box-shadow:0 0 0 16px rgba(37,211,102,0),0 6px 16px rgba(0,0,0,.3)}100%{box-shadow:0 0 0 0 rgba(37,211,102,0),0 6px 16px rgba(0,0,0,.3)}}@keyframes exRing{0%{transform:scale(1);opacity:.75}100%{transform:scale(1.75);opacity:0}}.exwa::before,.exwa::after{content:'';position:absolute;inset:-3px;border-radius:999px;border:3px solid #25D366;animation:exRing 1.8s ease-out infinite;pointer-events:none}.exwa::after{animation-delay:.9s}@keyframes exIn{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}`}</style>
      <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="exwa" style={{ position: 'fixed', left: 14, bottom: 112, zIndex: 60, width: 62, height: 62, borderRadius: 999, background: 'linear-gradient(145deg,#4ADE80,#16A34A)', border: '3px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 20px rgba(0,0,0,.35)' }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="#fff"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.8h-.01a9.9 9.9 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 7c0 5.45-4.44 9.88-9.89 9.88zM20.52 3.45A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.05 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.4z"/></svg>
      </a>
      <div dir={en ? 'ltr' : 'rtl'} style={{ position: 'fixed', right: 14, bottom: 112, zIndex: 60, fontFamily: 'Cairo, Inter, sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
        {open && (
          <div style={{ width: 'min(330px, calc(100vw - 28px))', height: 'min(430px, calc(100vh - 190px))', background: '#fff', borderRadius: 24, boxShadow: '0 18px 50px rgba(10,50,112,.38)', display: 'flex', flexDirection: 'column', marginBottom: 12, overflow: 'hidden', border: '1px solid #E3E8EF', animation: 'exIn .25s ease-out' }}>
            <div style={{ background: `linear-gradient(135deg,${NAVY},#1B54A8)`, color: '#fff', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `3px solid ${ORANGE}` }}>
              <span style={{ width: 40, height: 40, borderRadius: 999, background: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0, overflow: 'hidden', border: '2px solid #E7C46A' }}><img src="/img/footer-logo-5.png" alt="" style={{ width: 34, height: 34, objectFit: 'contain' }} /></span>
              <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block', fontSize: 15 }}>{en ? 'Exeu team' : 'فريق إكسيو'}</b><small style={{ opacity: .85, display: 'flex', alignItems: 'center', gap: 5 }}><i style={{ width: 8, height: 8, borderRadius: 99, background: '#34D399', display: 'inline-block' }} />{en ? 'Online, we reply fast' : 'متاحين ونرد بسرعة'}</small></span>
              <button onClick={() => setOpen(false)} aria-label="close" style={{ background: 'rgba(255,255,255,.15)', border: 0, color: '#fff', width: 30, height: 30, borderRadius: 99, fontSize: 18, cursor: 'pointer' }}>×</button>
            </div>
            <div ref={box} style={{ flex: 1, overflowY: 'auto', padding: 12, background: 'linear-gradient(#FBF6EA,#F6F8FC)' }}>
              {rows.length === 0 && <div style={{ textAlign: 'center', marginTop: 34, color: '#667085', fontSize: 14 }}><div style={{ fontSize: 34 }}>💬</div>{en ? 'Write your question. No sign-up needed.' : 'اكتب سؤالك، من غير تسجيل.'}</div>}
              {rows.map((r, i) => { const me = r.from === 'user'; return <div key={i} style={{ display: 'flex', justifyContent: me ? 'flex-start' : 'flex-end', margin: '7px 0' }}><span style={{ maxWidth: '82%', padding: '9px 13px', borderRadius: 18, borderEndStartRadius: me ? 4 : 18, borderEndEndRadius: me ? 18 : 4, fontSize: 14, lineHeight: 1.6, background: me ? `linear-gradient(135deg,${ORANGE},#D9B35A)` : '#fff', color: me ? '#fff' : NAVY, border: me ? 0 : '1px solid #E3E8EF', boxShadow: '0 2px 6px rgba(10,50,112,.08)', whiteSpace: 'pre-wrap' }}>{r.body}<small style={{ display: 'block', fontSize: 10.5, opacity: .7, marginTop: 2 }}>{time(r.at)}</small></span></div>; })}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); void send(); }} style={{ display: 'flex', gap: 8, padding: 10, borderTop: '1px solid #E3E8EF', background: '#fff' }}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder={en ? 'Type a message' : 'اكتب رسالة'} style={{ flex: 1, minWidth: 0, border: '1px solid #D0D7E2', borderRadius: 999, padding: '10px 15px', fontFamily: 'inherit', fontSize: 14, outline: 0, background: '#F6F8FC' }} />
              <button type="submit" aria-label="send" style={{ border: 0, background: `linear-gradient(135deg,${ORANGE},#D9B35A)`, color: '#fff', borderRadius: 999, width: 42, height: 42, cursor: 'pointer', fontSize: 18, transform: en ? 'none' : 'scaleX(-1)' }}>➤</button>
            </form>
          </div>
        )}
        <button aria-label="chat" onClick={() => setOpen(!open)} style={{ height: 54, minWidth: 54, padding: open ? 0 : '0 18px 0 14px', borderRadius: 999, border: '2px solid #E7C46A', background: `linear-gradient(135deg,#1B54A8,${NAVY})`, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit', fontWeight: 800, fontSize: 14, animation: 'exGlow 2.2s ease-in-out infinite' }}>
          {open ? <span style={{ fontSize: 22 }}>×</span> : <><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /></svg>{en ? 'Chat' : 'راسلنا'}</>}
        </button>
      </div>
    </>
  );
}

interface T { key: string; name: string; last: string; lastFrom: string; at: string; count: number }
/** Admin inbox: every chat from importers, buyers and visitors, with replies. */
export function AdminInbox() {
  const { lang } = useParams(); const en = lang === 'en';
  const [th, setTh] = useState<T[]>([]); const [sel, setSel] = useState(''); const [rows, setRows] = useState<Row[]>([]); const [text, setText] = useState('');
  const loadT = () => api<T[]>('/admin/support/threads').then(setTh).catch(() => undefined);
  const loadOne = (k: string) => api<Row[]>(`/admin/support/${k}`).then(setRows).catch(() => undefined);
  useEffect(() => { void loadT(); const iv = window.setInterval(() => { void loadT(); if (sel) void loadOne(sel); }, 8000); return () => window.clearInterval(iv); }, [sel]);
  if (getSession()?.user.role !== 'Admin') return <div dir="rtl" style={{ padding: 40, fontFamily: 'Cairo,sans-serif' }}>{en ? 'Admin only.' : 'للإدارة فقط.'} <a href={`/${lang}/sign-in`}>{en ? 'Sign in' : 'تسجيل الدخول'}</a></div>;
  const reply = async () => { const b = text.trim(); if (!b || !sel) return; setText(''); await api(`/admin/support/${sel}/reply`, { body: { body: b } }); void loadOne(sel); void loadT(); };
  return (
    <div dir={en ? 'ltr' : 'rtl'} style={{ maxWidth: 760, margin: '0 auto', padding: '18px 14px 40px', fontFamily: 'Cairo, Inter, sans-serif' }}>
      <h1 style={{ color: NAVY, fontSize: 22 }}>{en ? 'Chat inbox' : 'صندوق الرسائل'}</h1>
      <a href={`/${lang}/admin-dashboard`} style={{ color: ORANGE, fontWeight: 700 }}>{en ? 'Back to dashboard' : 'رجوع للوحة التحكم'}</a>
      {th.length === 0 && <p style={{ color: '#667085', marginTop: 20 }}>{en ? 'No chats yet.' : 'لا توجد رسائل بعد.'}</p>}
      {th.map((t) => <div key={t.key} onClick={() => { setSel(t.key); void loadOne(t.key); }} style={{ cursor: 'pointer', background: sel === t.key ? '#FFF4EA' : '#fff', border: '1px solid #E3E8EF', borderRadius: 12, padding: 12, margin: '8px 0' }}><b style={{ color: NAVY }}>{t.name}</b> <span style={{ color: '#667085', fontSize: 12 }}>({t.count}){t.lastFrom === 'user' ? ' •' : ''}</span><div style={{ color: '#44546B', fontSize: 14 }}>{t.last}</div></div>)}
      {sel && <div style={{ marginTop: 14, background: '#F6F8FC', border: '1px solid #E3E8EF', borderRadius: 14, padding: 10 }}>
        {rows.map((r, i) => <div key={i} style={{ display: 'flex', justifyContent: r.from === 'user' ? 'flex-start' : 'flex-end', margin: '6px 0' }}><span style={{ maxWidth: '80%', padding: '8px 12px', borderRadius: 14, fontSize: 14, background: r.from === 'user' ? '#fff' : ORANGE, color: r.from === 'user' ? NAVY : '#fff', border: '1px solid #E3E8EF', whiteSpace: 'pre-wrap' }}>{r.body}</span></div>)}
        <form onSubmit={(e) => { e.preventDefault(); void reply(); }} style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={en ? 'Reply' : 'اكتب الرد'} style={{ flex: 1, border: '1px solid #D0D7E2', borderRadius: 999, padding: '9px 14px', fontFamily: 'inherit' }} />
          <button type="submit" style={{ border: 0, background: ORANGE, color: '#fff', borderRadius: 999, padding: '0 18px', fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer' }}>{en ? 'Send' : 'إرسال'}</button>
        </form>
      </div>}
    </div>
  );
}
