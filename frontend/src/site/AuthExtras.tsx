import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, dashboardSlug, getSession, setSession, type SessionUser } from '../lib/api';

type Lang = 'ar' | 'en';
const NAVY = '#0F2A47', ORANGE = '#C0922B';
const inp = (en: boolean) => ({ width: '100%', boxSizing: 'border-box' as const, padding: '11px 12px', margin: '6px 0', border: '1px solid #D5DCE6', borderRadius: 10, fontSize: 15, fontFamily: 'inherit', direction: (en ? 'ltr' : 'rtl') as 'ltr' | 'rtl' });
const btnO = { width: '100%', marginTop: 8, padding: 12, border: 0, borderRadius: 10, background: ORANGE, color: '#fff', fontSize: 16, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' } as const;
const msg = (en: boolean, e: unknown, fb: string) => {
  const m = String((e as Error)?.message ?? '');
  const map: Record<string, [string, string]> = {
    mail_not_configured: ['خدمة البريد لم تُفعَّل بعد، تواصل مع support@exeu.example لإعادة تعيين كلمة المرور.', 'Email service is not set up yet. Contact support@exeu.example to reset your password.'],
    google_not_configured: ['الدخول عبر Google لم يُفعَّل بعد. استخدم البريد وكلمة المرور.', 'Google sign-in is not set up yet. Use your email and password.'],
    invalid_google_token: ['تعذّر التحقق من حساب Google، حاول مرة أخرى.', 'Could not verify your Google account. Try again.'],
    invalid_or_expired: ['الرابط غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا.', 'This link is invalid or expired. Request a new one.'],
    password_locked: ['تغيير كلمة المرور من الإدارة فقط.', 'Passwords can only be changed by the administration.'],
    wrong_current_password: ['كلمة المرور الحالية غير صحيحة.', 'Current password is incorrect.'],
  };
  if (map[m]) return map[m][en ? 1 : 0];
  return /^[\u0600-\u06FF]/.test(m) || (en && m && !/^\d+$/.test(m) && m.length < 120) ? m : fb;
};
const Overlay = ({ en, onClose, children }: { en: boolean; onClose: () => void; children: React.ReactNode }) => (
  <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,28,46,.55)', zIndex: 5000, display: 'flex', alignItems: 'center', justifyContent: 'center', direction: en ? 'ltr' : 'rtl' }}>
    <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, padding: 22, width: 'min(92vw, 380px)', fontFamily: 'Cairo, Inter, sans-serif', maxHeight: '90vh', overflow: 'auto' }}>{children}</div>
  </div>
);
const Err = ({ t }: { t: string }) => (t ? <div style={{ color: '#B91C1C', fontSize: 14, margin: '4px 0' }}>{t}</div> : null);

declare global { interface Window { google?: { accounts: { id: { initialize: (o: unknown) => void; renderButton: (el: HTMLElement, o: unknown) => void } } } } }

export function GoogleModal({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const en = lang === 'en';
  const navigate = useNavigate();
  const [cid, setCid] = useState<string | null>(null);
  const [role, setRole] = useState('Buyer');
  const roleRef = useRef(role); roleRef.current = role;
  const [err, setErr] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { api<{ googleClientId: string }>('/auth/config').then((c) => setCid(c.googleClientId || '')).catch(() => setCid('')); }, []);
  useEffect(() => {
    if (!cid) return;
    const go = () => {
      const g = window.google?.accounts.id; if (!g || !box.current) return;
      g.initialize({ client_id: cid, callback: async (resp: { credential: string }) => {
        try { const r = await api<{ token: string; user: SessionUser; created?: boolean }>('/auth/google', { method: 'POST', body: { idToken: resp.credential, role: roleRef.current } }); setSession(r); onClose(); navigate(`/${lang}/${r.user.role === 'Supplier' ? 'supplier-welcome' : dashboardSlug(r.user.role)}${r.created ? '?registered=1' : ''}`); }
        catch (e) { setErr(msg(en, e, en ? 'Google sign-in failed.' : 'تعذّر الدخول عبر Google.')); }
      } });
      g.renderButton(box.current, { theme: 'outline', size: 'large', width: 300, text: 'continue_with', locale: lang });
    };
    if (window.google) { go(); return; }
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = go; s.onerror = () => setErr(en ? 'Could not load Google. Check your connection.' : 'تعذّر تحميل Google، تأكد من الإنترنت.'); document.head.appendChild(s);
  }, [cid]);
  return (
    <Overlay en={en} onClose={onClose}>
      <b style={{ fontSize: 20, color: NAVY }}>{en ? 'Continue with Google' : 'المتابعة عبر Google'}</b>
      {cid === null && <p style={{ color: '#667' }}>{en ? 'Loading…' : 'جارٍ التحميل…'}</p>}
      {cid === '' && <p style={{ color: '#445', lineHeight: 1.8 }}>{en ? 'Google sign-in is not set up yet. Please use your email and password for now.' : 'الدخول عبر Google لم يُفعَّل بعد. استخدم البريد وكلمة المرور حاليًا.'}</p>}
      {cid && <>
        <p style={{ color: '#445', fontSize: 14, margin: '8px 0 2px' }}>{en ? 'If you are new, create the account as:' : 'لو حسابك جديد، أنشئه كـ:'}</p>
        <select style={inp(en)} value={role} onChange={(e) => setRole(e.target.value)}><option value="Buyer">{en ? 'Buyer' : 'مشتري'}</option><option value="Supplier">{en ? 'Supplier' : 'مورد'}</option></select>
        <div ref={box} style={{ display: 'flex', justifyContent: 'center', margin: '10px 0', minHeight: 44 }} />
      </>}
      <Err t={err} />
      <button onClick={onClose} style={{ ...btnO, background: '#fff', color: NAVY, border: `1px solid ${NAVY}` }}>{en ? 'Close' : 'إغلاق'}</button>
    </Overlay>
  );
}

export function ForgotModal({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const en = lang === 'en';
  const [mode, setMode] = useState<'' | 'email' | 'admin'>(''); const [email, setEmail] = useState(''); const [phone, setPhone] = useState(''); const [err, setErr] = useState(''); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  const choice = (m: 'email' | 'admin', title: string, sub: string) => (
    <button data-testid={`forgot-choice-${m}`} onClick={() => { setMode(m); setErr(''); }} style={{ display: 'block', width: '100%', textAlign: en ? 'left' : 'right', margin: '8px 0', padding: '12px 14px', borderRadius: 12, border: `1.5px solid ${mode === m ? ORANGE : '#D5DCE6'}`, background: mode === m ? '#FFF4EC' : '#fff', cursor: 'pointer', fontFamily: 'inherit', direction: en ? 'ltr' : 'rtl' }}>
      <b style={{ display: 'block', color: NAVY, fontSize: 15.5 }}>{title}</b><span style={{ color: '#5B6B7F', fontSize: 13.5, lineHeight: 1.7 }}>{sub}</span>
    </button>);
  const go = async () => {
    setErr(''); setBusy(true);
    try {
      if (mode === 'email') await api('/auth/forgot', { method: 'POST', body: { email, lang } });
      else await api('/auth/forgot-request', { method: 'POST', body: { email, phone, lang } });
      setDone(true);
    } catch (e) { setErr(msg(en, e, en ? 'Could not send. Try again.' : 'تعذّر الإرسال، حاول مرة أخرى.')); }
    setBusy(false);
  };
  return (
    <Overlay en={en} onClose={onClose}>
      <b style={{ fontSize: 20, color: NAVY }}>{en ? 'Forgot your password?' : 'نسيت كلمة المرور؟'}</b>
      {done ? <>
        <p data-testid="forgot-done" style={{ color: '#166534', fontSize: 15, lineHeight: 1.9 }}>{mode === 'email'
          ? (en ? 'If this email has an account, a reset link is on its way. It is valid for 1 hour.' : 'لو البريد ده عليه حساب، هيوصلك رابط إعادة التعيين على الإيميل. الرابط صالح لمدة ساعة.')
          : (en ? 'Your request reached the administration. We will send you a temporary password on WhatsApp.' : 'طلبك وصل للإدارة. هنبعتلك كلمة مرور مؤقتة على الواتساب.')}</p>
      </> : <>
        <p style={{ color: '#445', fontSize: 14.5, lineHeight: 1.8, margin: '6px 0' }}>{en ? 'Choose how you want to get back into your account.' : 'اختار الطريقة اللي تناسبك لاسترجاع حسابك.'}</p>
        {choice('email', en ? 'Reset link by email' : 'رابط على الإيميل', en ? 'We email you a link to set a new password.' : 'هنبعتلك رابط على بريدك تحط منه كلمة مرور جديدة.')}
        {choice('admin', en ? 'Ask the administration (WhatsApp)' : 'اطلب من الإدارة (واتساب)', en ? 'The administration sends you a temporary password on WhatsApp.' : 'الإدارة هتبعتلك كلمة مرور مؤقتة على الواتساب.')}
        {mode && <input data-testid="forgot-email" style={inp(en)} type="email" dir="ltr" placeholder={en ? 'Your account email' : 'بريدك الإلكتروني'} value={email} onChange={(e) => setEmail(e.target.value)} />}
        {mode === 'admin' && <input data-testid="forgot-phone" style={inp(en)} type="tel" dir="ltr" placeholder={en ? 'WhatsApp number (e.g. 01012345678)' : 'رقم الواتساب (مثال 01012345678)'} value={phone} onChange={(e) => setPhone(e.target.value)} />}
        <Err t={err} />
        {mode && <button data-testid="forgot-send" disabled={busy} onClick={go} style={btnO}>{mode === 'email' ? (en ? 'Send reset link' : 'ابعت الرابط') : (en ? 'Send request to administration' : 'ابعت الطلب للإدارة')}</button>}
      </>}
      <button onClick={onClose} style={{ ...btnO, background: '#fff', color: NAVY, border: `1px solid ${NAVY}` }}>{en ? 'Close' : 'إغلاق'}</button>
    </Overlay>
  );
}

export function ResetPasswordPage() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en';
  const token = new URLSearchParams(window.location.search).get('token') ?? '';
  const [p1, setP1] = useState(''); const [p2, setP2] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState(false);
  const go = async () => {
    if (p1.length < 8) { setErr(en ? 'Password must be 8+ characters.' : 'كلمة المرور 8 أحرف على الأقل.'); return; }
    if (p1 !== p2) { setErr(en ? 'Passwords do not match.' : 'كلمتا المرور غير متطابقتين.'); return; }
    try { await api('/auth/reset', { method: 'POST', body: { token, password: p1 } }); setOk(true); setErr(''); } catch (e) { setErr(msg(en, e, en ? 'Could not reset.' : 'تعذّرت إعادة التعيين.')); }
  };
  return (
    <div style={{ minHeight: '100vh', background: '#F4F6FA', display: 'flex', alignItems: 'center', justifyContent: 'center', direction: en ? 'ltr' : 'rtl', fontFamily: 'Cairo, Inter, sans-serif', padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 26, width: 'min(94vw, 400px)', boxShadow: '0 6px 24px rgba(15,42,71,.1)' }}>
        <b style={{ fontSize: 22, color: NAVY }}>{en ? 'Set a new password' : 'تعيين كلمة مرور جديدة'}</b>
        {ok ? <><p style={{ color: '#166534', lineHeight: 1.8 }}>{en ? 'Your password was changed.' : 'تم تغيير كلمة المرور بنجاح.'}</p><a href={`/${lang}/sign-in`} style={{ ...btnO, display: 'block', textAlign: 'center', textDecoration: 'none', boxSizing: 'border-box' }}>{en ? 'Sign in' : 'تسجيل الدخول'}</a></> : <>
          <input style={inp(en)} type="password" placeholder={en ? 'New password (8+ characters)' : 'كلمة المرور الجديدة (8 أحرف على الأقل)'} value={p1} onChange={(e) => setP1(e.target.value)} />
          <input style={inp(en)} type="password" placeholder={en ? 'Repeat new password' : 'أعد كتابة كلمة المرور'} value={p2} onChange={(e) => setP2(e.target.value)} />
          <Err t={err} />
          <button onClick={go} style={btnO}>{en ? 'Save password' : 'حفظ كلمة المرور'}</button>
        </>}
      </div>
    </div>
  );
}

export function ChangePasswordModal({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const en = lang === 'en';
  const [cur, setCur] = useState(''); const [p1, setP1] = useState(''); const [p2, setP2] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState(false);
  const go = async () => {
    if (p1.length < 8) { setErr(en ? 'New password must be 8+ characters.' : 'كلمة المرور الجديدة 8 أحرف على الأقل.'); return; }
    if (p1 !== p2) { setErr(en ? 'Passwords do not match.' : 'كلمتا المرور غير متطابقتين.'); return; }
    try { await api('/auth/change-password', { method: 'POST', body: { currentPassword: cur, newPassword: p1 } }); setOk(true); setErr(''); } catch (e) { setErr(msg(en, e, en ? 'Could not change the password.' : 'تعذّر تغيير كلمة المرور.')); }
  };
  return (
    <Overlay en={en} onClose={onClose}>
      <b style={{ fontSize: 20, color: NAVY }}>{en ? 'Change password' : 'تغيير كلمة المرور'}</b>
      {ok ? <p style={{ color: '#166534', lineHeight: 1.8 }}>{en ? 'Password changed.' : 'تم تغيير كلمة المرور.'}</p> : <>
        <input style={inp(en)} type="password" placeholder={en ? 'Current password' : 'كلمة المرور الحالية'} value={cur} onChange={(e) => setCur(e.target.value)} />
        <input style={inp(en)} type="password" placeholder={en ? 'New password (8+ characters)' : 'كلمة المرور الجديدة (8 أحرف على الأقل)'} value={p1} onChange={(e) => setP1(e.target.value)} />
        <input style={inp(en)} type="password" placeholder={en ? 'Repeat new password' : 'أعد كتابة كلمة المرور الجديدة'} value={p2} onChange={(e) => setP2(e.target.value)} />
        <Err t={err} />
        <button onClick={go} style={btnO}>{en ? 'Save' : 'حفظ'}</button>
      </>}
      <button onClick={onClose} style={{ ...btnO, background: '#fff', color: NAVY, border: `1px solid ${NAVY}` }}>{en ? 'Close' : 'إغلاق'}</button>
    </Overlay>
  );
}

/** Small floating button on every signed-in dashboard. */
export function ChangePasswordButton({ lang, bottom = 16 }: { lang: Lang; bottom?: number }) {
  const [open, setOpen] = useState(false); const [owner, setOwner] = useState(false);
  useEffect(() => { if (getSession()?.user.role === 'Admin') api<{ owner: boolean }>('/admin/me').then((r) => setOwner(r.owner)).catch(() => undefined); }, []);
  if (!getSession() || !owner) return null;
  return <>
    <button onClick={() => setOpen(true)} style={{ position: 'fixed', insetInlineStart: 14, bottom, zIndex: 950, background: '#fff', color: NAVY, border: `1px solid ${NAVY}`, borderRadius: 24, padding: '8px 14px', fontSize: 13.5, fontWeight: 800, fontFamily: 'Cairo, Inter, sans-serif', cursor: 'pointer' }}>{lang === 'en' ? 'Change password' : 'تغيير كلمة المرور'}</button>
    {open && <ChangePasswordModal lang={lang} onClose={() => setOpen(false)} />}
  </>;
}

/** Clear sign-up option under the sign-in card (buyer and supplier). */
export function SignUpBlock({ lang, onRegister, mobile }: { lang: Lang; onRegister: (role: 'Buyer' | 'Supplier') => void; mobile?: boolean }) {
  const en = lang === 'en';
  const b = { flex: 1, padding: '10px 8px', borderRadius: 10, fontSize: 15, fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' } as const;
  return (
    <div style={{ position: 'fixed', left: 0, right: 0, bottom: mobile ? 82 : 0, zIndex: 960, direction: en ? 'ltr' : 'rtl', fontFamily: 'Cairo, Inter, sans-serif', background: '#fff', borderTop: '1px solid #E3E8EF', boxShadow: '0 -4px 16px rgba(15,42,71,.12)', padding: '10px 14px' }}>
      <div style={{ maxWidth: 620, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <b style={{ color: NAVY, fontSize: 15, flex: '1 1 100%', textAlign: 'center' }}>{en ? 'New to Exeu? Create a free account' : 'جديد على إكسيو؟ أنشئ حسابًا مجانًا'}</b>
        <button onClick={() => onRegister('Buyer')} style={{ ...b, background: ORANGE, color: '#fff', border: 0 }}>{en ? 'Sign up as buyer' : 'تسجيل كمشتري'}</button>
        <button onClick={() => onRegister('Supplier')} style={{ ...b, background: '#fff', color: NAVY, border: `2px solid ${NAVY}` }}>{en ? 'Sign up as supplier' : 'تسجيل كمورد'}</button>
      </div>
    </div>
  );
}
