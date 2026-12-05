import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, api, dashboardSlug, getSession, setSession, type SessionUser } from '../lib/api';
import { boundData } from './bindings';
import { findText, nodesOf, shapeAround, textBox, type Box } from './anchors';
import type { Lang, Scene, TextNode } from './types';

/** A live control laid over the Figma frame, anchored to a text node of the design. */
interface FieldDef { minY?: number; name: string; anchor: Record<Lang, RegExp>; password?: boolean; multiline?: boolean }
interface ButtonDef { anchor: Record<Lang, RegExp>; action: string }
interface PageWidgets { fields: FieldDef[]; buttons: ButtonDef[]; message?: Record<Lang, RegExp> }

const WIDGETS: Record<string, PageWidgets> = {
  'sign-in': {
    fields: [
      { name: 'email', anchor: { en: /name@company\.com/, ar: /name@company\.com/ } },
      { name: 'password', anchor: { en: /•+/, ar: /•+/ }, password: true },
    ],
    buttons: [{ anchor: { en: /^Sign in$/, ar: /^.?تسجيل الدخول.?$/ }, action: 'login' }],
  },
  'buyer-messages': { fields: [{ name: 'body', anchor: { en: /^Write a message|^Type a message/i, ar: /اكتب رسالة/ } }], buttons: [] },
  'supplier-messages': { fields: [{ name: 'body', anchor: { en: /^Write a message|^Type a message/i, ar: /اكتب رسالة/ } }], buttons: [] },
  home: {
    fields: [
      { name: 'title', anchor: { en: /Product name or keywords/, ar: /اسم المنتج أو كلمات/ } },
      { name: 'quantity', anchor: { en: /^Quantity$/, ar: /^.?الكمية.?$/ } },
    ],
    buttons: [{ anchor: { en: /^Submit RFQ$/, ar: /^.?أرسل الطلب.?$/ }, action: 'submitRfq' }],
  },
  'admin-settings': {
    fields: [
      { name: 'platform_name', minY: 250, anchor: { en: /^Exeu$/, ar: /^.?إكسيو.?$/ } },
      { name: 'default_currency', minY: 250, anchor: { en: /^US dollar$/, ar: /^.?الدولار الأمريكي.?$/ } },
      { name: 'default_language', minY: 250, anchor: { en: /^Arabic$/, ar: /^.?العربية.?$/ } },
      { name: 'commission_percent', minY: 250, anchor: { en: /^3\.5%$/, ar: /3\.5%/ } },
      { name: 'support_email', minY: 250, anchor: { en: /support@exeu\.example/, ar: /support@exeu\.example/ } },
      { name: 'payout_schedule', minY: 250, anchor: { en: /^Weekly$/, ar: /^.?أسبوعي.?$/ } },
    ],
    buttons: [{ anchor: { en: /^Save settings$/, ar: /^.?حفظ الإعدادات.?$/ }, action: 'saveSettings' }],
  },
  rfq: {
    fields: [
      { name: 'title', anchor: { en: /^e\.g\. Terry bath/, ar: /مثال/ } },
      { name: 'details', anchor: { en: /^Material, size/, ar: /الخامة/ }, multiline: true },
      { name: 'quantity', anchor: { en: /^1,000 pcs$/, ar: /1,000/ } },
      { name: 'price', anchor: { en: /^EGP 175$|^175/, ar: /175/ } },
    ],
    buttons: [{ anchor: { en: /^Submit RFQ$/, ar: /أرسل الطلب/ }, action: 'submitRfq' }],
  },
};

const MSG: Record<string, Record<Lang, string>> = {
  loginFailed: { en: 'Wrong email or password.', ar: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' },
  needLogin: { en: 'Please sign in first.', ar: 'سجّل الدخول أولا.' },
  rfqSent: { en: 'Your request was sent to verified suppliers.', ar: 'تم إرسال طلبك إلى الموردين الموثّقين.' },
  missing: { en: 'Please fill in the fields.', ar: 'من فضلك املأ الحقول.' },
};

export interface WidgetLayer { overlay: ReactNode; hideText: (n: TextNode) => boolean }

export function useWidgets(slug: string, lang: Lang, scene: Scene | null): WidgetLayer {
  const def = WIDGETS[slug];
  const nav = useNavigate();
  const [values, setValues] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (slug !== 'rfq' || typeof window === 'undefined') return;
    const q = new URLSearchParams(window.location.search); const pre: Record<string, string> = {};
    if (q.get('title')) pre.title = q.get('title')!; if (q.get('quantity')) pre.quantity = q.get('quantity')!; if (q.get('details')) pre.details = q.get('details')!;
    if (Object.keys(pre).length) setValues((v) => ({ ...pre, ...v }));
  }, [slug]);
  useEffect(() => {
    if (slug !== 'admin-settings') return;
    api<{ key: string; value: string }[]>('/admin/settings').then((r) => setValues((v) => ({ ...Object.fromEntries(r.map((x) => [x.key, x.value])), ...v }))).catch(() => undefined);
  }, [slug]);
  if (!def || !scene) return { overlay: null, hideText: () => false };

  const anchors = new Map<string, TextNode>();
  const hidden = new Set<TextNode>();
  const fieldEls = def.fields.map((f) => {
    const t = f.minY ? nodesOf(scene).find((n): n is TextNode => n.k === 't' && n.m[5] > f.minY! && f.anchor[lang].test(n.c)) : findText(scene, f.anchor[lang]);
    if (!t) return null;
    anchors.set(f.name, t);
    const box: Box = shapeAround(scene, t, 120) ?? { x: t.m[4] - 16, y: t.m[5] - 10, w: t.w + 32, h: t.h + 20 };
    if (values[f.name]) hidden.add(t);
    const style: CSSProperties = {
      position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, boxSizing: 'border-box', border: 0, outline: 'none', background: 'transparent',
      paddingLeft: lang === 'ar' ? 0 : t.m[4] - box.x, paddingRight: lang === 'ar' ? box.x + box.w - (t.m[4] + t.w) : 0, textAlign: lang === 'ar' ? 'right' : 'left', paddingTop: f.multiline ? t.m[5] - box.y : 0, fontFamily: `'${t.ff}', 'Cairo', sans-serif`, fontSize: t.fs,
      color: '#0A2A5E', resize: 'none', direction: lang === 'ar' ? 'rtl' : 'ltr',
    };
    const common = { key: f.name, style, onKeyDown: (e: { key: string }) => { if (e.key === 'Enter' && f.name === 'body') void run('sendMsg'); else if (e.key === 'Enter' && (f.name === 'email' || f.name === 'password')) void run('login'); }, value: values[f.name] ?? '', 'aria-label': f.name, onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [f.name]: e.target.value })) };
    if (f.name === 'body' && slug.endsWith('-messages')) {
      const sz = Math.min(box.h, 64); const sx = lang === 'ar' ? box.x : box.x + box.w - sz;
      return [<input {...common} type="text" />, <button key="send" aria-label="send" disabled={busy} onClick={() => run('sendMsg')} style={{ position: 'absolute', left: sx, top: box.y + (box.h - sz) / 2, width: sz, height: sz, background: 'transparent', border: 0, borderRadius: 999, cursor: 'pointer' }} />];
    }
    return f.multiline ? <textarea {...common} /> : <input {...common} type={f.password ? 'password' : 'text'} autoComplete={f.password ? 'current-password' : f.name} />;
  });

  const run = async (action: string) => {
    setStatus(null); setBusy(true);
    try {
      if (action === 'login') {
        if (!values.email || !values.password) return setStatus({ text: MSG.missing[lang], ok: false });
        const r = await api<{ token: string; user: SessionUser }>('/auth/login', { body: { email: values.email, password: values.password } });
        setSession(r); nav(`/${lang}/${dashboardSlug(r.user.role)}`);
      } else if (action === 'saveSettings') {
        for (const f of def.fields) { const v = (values[f.name] ?? '').trim(); if (v) await api('/admin/settings', { method: 'PUT', body: { key: f.name, value: v } }); }
        setStatus({ text: lang === 'ar' ? 'تم حفظ الإعدادات.' : 'Settings saved.', ok: true });
      } else if (action === 'sendMsg') {
        const body = (values.body ?? '').trim(); const sel = boundData.msgSel as number;
        if (!body) return setStatus({ text: lang === 'ar' ? 'اكتب رسالتك أولاً.' : 'Type your message first.', ok: false });
        // Open WhatsApp with the message prefilled (opened first, inside the tap, so the browser allows it).
        window.open(`https://wa.me/201009891335?text=${encodeURIComponent(body)}`, '_blank', 'noopener');
        if (sel) {
          if (getSession()?.user.role === 'Supplier') await api(`/supplier/conversations/${sel}/messages`, { method: 'POST', body: { body } });
          else await api('/buyer/messages', { method: 'POST', body: { conversationId: sel, body } });
          setValues({}); window.location.reload();
        } else { setValues({}); setStatus({ text: lang === 'ar' ? 'تم فتح واتساب برسالتك.' : 'WhatsApp opened with your message.', ok: true }); }
      } else if (action === 'submitRfq') {
        if (!getSession()) { setStatus({ text: MSG.needLogin[lang], ok: false }); return nav(`/${lang}/sign-in`); }
        const qty = parseInt((values.quantity ?? '').replace(/[^0-9]/g, ''), 10);
        if (!values.title || !qty) return setStatus({ text: MSG.missing[lang], ok: false });
        await api('/buyer/rfqs', { body: { title: values.title, quantity: qty, unit: lang === 'ar' ? 'قطعة' : 'pcs', details: (values.details ?? '') + (values.price ? (lang === 'ar' ? ' | السعر المستهدف: ' : ' | Target price: ') + values.price : '') } });
        setStatus({ text: MSG.rfqSent[lang], ok: true }); setValues({});
      }
    } catch (e) {
      const m = e instanceof ApiError && e.status === 401 ? MSG.loginFailed[lang] : (e as Error).message;
      setStatus({ text: m, ok: false });
    } finally { setBusy(false); }
  };

  let statusPos: Box | null = null;
  const buttonEls = def.buttons.map((b, i) => {
    const t = findText(scene, b.anchor[lang]);
    if (!t) return null;
    const box = shapeAround(scene, t, 80) ?? { ...textBox(t) };
    statusPos = { x: box.x, y: box.y + box.h + 8, w: box.w, h: 24 };
    return <button key={i} disabled={busy} aria-label={b.action} onClick={() => run(b.action)}
      style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, background: 'transparent', border: 0, cursor: 'pointer' }} />;
  });

  const overlay = (
    <>
      {fieldEls}{buttonEls}
      {status && statusPos && (
        <div role="status" style={{ position: 'absolute', left: (statusPos as Box).x, top: (statusPos as Box).y, width: (statusPos as Box).w, textAlign: 'center', direction: lang === 'ar' ? 'rtl' : 'ltr', fontFamily: 'Cairo, Inter, sans-serif', fontSize: 13, color: status.ok ? '#15803d' : '#b91c1c' }}>
          {status.text}
        </div>
      )}
    </>
  );
  return { overlay, hideText: (n) => hidden.has(n) };
}
