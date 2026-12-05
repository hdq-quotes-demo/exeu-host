import { ProductModal } from './SupplierExtras';
import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useLocation, useParams } from 'react-router-dom';
import { api, getSession, setSession } from '../lib/api';
import { AdminInbox } from './Shop';
import { AdminOverview } from './AdminOverview';
import { AdminMarketing } from './AdminMarketing';
import { AdminTable, orderActions, reviewActions, rfqActions, verifActions, withQuotes } from './AdminTables';

const NAVY = '#0B2F62', ORANGE = '#C0922B', INK = '#0A2A5E', MUTED = '#4E5F7A', LINE = '#E6EAF0', BG = '#F4F6F9';
type Tab = 'overview' | 'suppliers' | 'products' | 'buyers' | 'orders' | 'rfqs' | 'reviews' | 'messages' | 'verifications' | 'settings' | 'payments' | 'shipping' | 'subs' | 'reports' | 'marketing' | 'categories' | 'notifications' | 'coupons' | 'tickets' | 'banners' | 'staff' | 'navdesign' | 'pages'
  | 'apphome' | 'apptheme' | 'appticker' | 'appbanners' | 'appsignin' | 'apppayments' | 'apptexts' | 'appstaff' | 'appnotifications' | 'appusers' | 'applogs';
interface Pending { suppliers: number; products: number; verifications: number; orders: number }
interface Sup { id: number; companyNameEn: string; companyNameAr: string; city: string; verified: boolean; suspended: boolean; userId: number; phone?: string | null; paid?: boolean; planPending?: boolean; planCode?: string; planExpires?: string | null; plan?: string; email?: string; logo?: string | null; rejectReason?: string }
interface Prod { id: number; titleEn: string; titleAr: string; supplier: string; supplierAr: string; approved: boolean; published: boolean; imageUrl?: string; rejectReason?: string }
interface Buyer { id: number; fullName: string; email: string; company: string; country: string; suspended: boolean; createdAt: string }

const btn = (bg: string, fg = '#fff'): CSSProperties => ({ background: bg, color: fg, border: 0, borderRadius: 8, padding: '6px 11px', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const inp: CSSProperties = { border: `1px solid ${LINE}`, borderRadius: 8, padding: '9px 10px', fontFamily: 'inherit', fontSize: 14, width: '100%', boxSizing: 'border-box' };
const badge = (n: number) => (n > 0 ? <span style={{ background: '#E5392B', color: '#fff', borderRadius: 10, minWidth: 18, height: 18, padding: '0 5px', fontSize: 11, fontWeight: 800, display: 'inline-grid', placeItems: 'center', marginInlineStart: 'auto' }}>{n}</span> : null);

import { ChangePasswordModal } from './AuthExtras';
import { SetPasswordBtn } from './AdminExtras';
import { CouponsAdmin, TicketsAdmin, BannersAdmin, StaffAdmin, NotificationsAdmin, ShippingAdmin, MenuIcon, MenuOrderAdmin, SiteHomeSectionsAdmin, SiteNavAdmin, PagesAdmin, ArticlesAdmin } from './AdminExtras';
import { AppHomeSectionsAdmin, AppThemeAdmin, AppTickerAdmin, AppBannersAdmin, AppSignInAdmin, AppPaymentsAdmin, AppTextsAdmin, AppStaffAdmin, AppNotificationsAdmin, AppUsersAdmin, AppLogsAdmin } from './AppAdmin';
import { useViewportWidth } from '../lib/useViewportWidth';
export default function AdminConsole() {
  const { lang: lp, tab: tp } = useParams(); const lang = lp === 'en' ? 'en' : 'ar'; const en = lang === 'en';
  const t = (a: string, e: string) => (en ? e : a);
  const s = getSession(); const nav = useNavigate(); const loc = useLocation();
  const [pend, setPend] = useState<Pending>({ suppliers: 0, products: 0, verifications: 0, orders: 0 }); const [unread, setUnread] = useState(0);
  const vw = useViewportWidth(); const mob = vw < 768; const [drawer, setDrawer] = useState(false);
  useEffect(() => { setDrawer(false); }, [loc.pathname, loc.search]);
  const [photo, setPhoto] = useState('');
  useEffect(() => { const l = () => api<{ photo: string }>('/admin/profile').then((r) => setPhoto(r.photo)).catch(() => undefined); l(); window.addEventListener('exeu-profile', l); return () => window.removeEventListener('exeu-profile', l); }, []);
  const [me, setMe] = useState<{ owner: boolean; readOnly: boolean; title: string; perms: string[] } | null>(null);
  useEffect(() => { api<{ owner: boolean; readOnly: boolean; title: string; perms: string[] }>('/admin/me').then(setMe).catch(() => undefined); }, []);
  const [menuOrder, setMenuOrder] = useState<string[]>([]);
  useEffect(() => { api<string[]>('/admin/menu').then(setMenuOrder).catch(() => undefined); }, []);
  const refresh = useCallback(() => { api<Pending>('/admin/pending').then(setPend).catch(() => undefined); api<{ count: number }>('/me/unread').then((r) => setUnread(r.count)).catch(() => undefined); }, []);
  useEffect(() => { refresh(); const i = window.setInterval(refresh, 20000); window.addEventListener('exeu-unread', refresh); return () => { window.clearInterval(i); window.removeEventListener('exeu-unread', refresh); }; }, [refresh]);
  useEffect(() => { document.documentElement.dir = en ? 'ltr' : 'rtl'; document.documentElement.lang = lang; }, [en, lang]);
  if (!s || s.user.role !== 'Admin') return <Navigate to={`/${lang}/sign-in`} replace />;
  const tab = (tp as Tab) || 'overview';
  const items: [Tab, string, string, number, string?][] = [
    ['overview', 'نظرة عامة', 'Overview', 0], ['suppliers', 'الموردون والمصانع', 'Suppliers & factories', pend.suppliers], ['products', 'المنتجات', 'Products', pend.products], ['categories', 'الفئات', 'Categories', 0], ['buyers', 'المشترون', 'Buyers', 0],
    ['orders', 'الطلبات', 'Orders', pend.orders], ['rfqs', 'طلبات عروض الأسعار', 'RFQs', 0], ['reviews', 'التقييمات', 'Reviews', 0], ['messages', 'الرسائل', 'Messages', unread], ['payments', 'المدفوعات', 'Payments', 0], ['shipping', 'الشحن وشركات الشحن', 'Shipping and carriers', 0], ['subs', 'الاشتراكات والباقات', 'Subscriptions & plans', 0], ['reports', 'التقارير والإحصائيات', 'Reports', 0], ['verifications', 'طلبات التوثيق', 'Verification queue', pend.verifications],
  ];
  items.push(['notifications', 'الإشعارات', 'Notifications', 0], ['coupons', 'الكوبونات', 'Coupons', 0], ['apppayments', 'طرق الدفع (الموقع والتطبيق)', 'Payment methods', 0], ['tickets', 'الشكاوى والاستفسارات', 'Complaints', 0], ['staff', 'المستخدمون والصلاحيات', 'Users & permissions', 0], ['settings', 'الإعدادات', 'Settings', 0]);
  // mobile app dashboard: same console, same login, one area per app screen
  items.push(['banners', 'بانرات وصور وفيديو الرئيسية', 'Home banners, images & video', 0, 'app'], ['marketing', 'الأقسام والعروض على الرئيسية', 'Home sections & offers', 0, 'app'], ['navdesign', 'الهيدر والقوائم والفوتر', 'Header, menus & footer', 0, 'app'], ['pages', 'الصفحات والمقالات', 'Pages & articles', 0, 'app']);
  const allowed = (k: string) => !me || me.owner || k === 'overview' || me.perms.includes(k);
  // saved personal order; unknown/new tabs keep their default place after the known ones; Settings is always last
  const ordered = [...items].sort((a, b) => { if (a[0] === 'settings') return 1; if (b[0] === 'settings') return -1; const ia = menuOrder.indexOf(a[0]), ib = menuOrder.indexOf(b[0]); if (ia < 0 && ib < 0) return items.indexOf(a) - items.indexOf(b); if (ia < 0) return 1; if (ib < 0) return -1; return ia - ib; });
  const menuItems = ordered.filter((x) => allowed(x[0]) && (mob || x[4] !== 'app'));
  const designItems = ordered.filter((x) => allowed(x[0]) && x[4] === 'app');
  const signOut = () => { setSession(null); nav(`/${lang}/home`); };
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: BG, fontFamily: 'Cairo, Inter, sans-serif', color: INK, direction: en ? 'ltr' : 'rtl', flexDirection: mob ? 'column' : 'row' }}>
      {mob && drawer && <div onClick={() => setDrawer(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 59 }} />}
      <aside data-testid="admin-aside" style={{ direction: en ? 'ltr' : 'rtl', width: 250, flex: '0 0 250px', background: NAVY, color: '#fff', display: 'flex', flexDirection: 'column', ...(mob ? { position: 'fixed', top: 0, bottom: 0, ...(en ? { left: 0 } : { right: 0 }), height: '100dvh', zIndex: 60, transform: drawer ? 'none' : `translateX(${en ? '-' : ''}105%)`, transition: 'transform .22s', width: 'min(82vw, 290px)', boxShadow: drawer ? '0 0 30px rgba(0,0,0,.4)' : 'none' } : { position: 'sticky', top: 0, height: '100vh' }) }}>
        <Link to={`/${lang}/home`} style={{ padding: '14px 16px', color: '#fff', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}><img alt="Exeu" src="/img/footer-logo-5.png" style={{ height: 84, width: 'auto', maxWidth: '70%', objectFit: 'contain' }} /><small style={{ fontWeight: 800, color: '#E3BC5B', fontSize: 12 }}>{t('لوحة الإدارة', 'Admin')}</small></Link>
        {mob && <div data-testid="quick-actions" style={{ padding: '0 14px 10px' }}><div style={{ fontSize: 12, opacity: .7, marginBottom: 6 }}>{t('إجراءات سريعة', 'Quick actions')}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>{([['+ ' + t('إرسال إشعار', 'Send notification'), `/${lang}/admin-console/notifications?new=1`], ['+ ' + t('كوبون جديد', 'New coupon'), `/${lang}/admin-console/coupons`], [t('الشكاوى', 'Complaints'), `/${lang}/admin-console/tickets`], [t('الموقع', 'Open site'), `/${lang}/home`]] as [string, string][]).map(([l, to]) => <Link key={to} to={to} style={{ background: 'rgba(255,255,255,.12)', color: '#fff', textDecoration: 'none', borderRadius: 10, padding: '9px 6px', textAlign: 'center', fontSize: 13, fontWeight: 700 }}>{l}</Link>)}</div>
</div>}
        <nav style={{ flex: 1, overflowY: 'auto' }}>
          {menuItems.map(([k, ar, e, n, g], i) => <div key={k}>
            {g === 'app' && menuItems[i - 1]?.[4] !== 'app' && <div data-testid="nav-group-app" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 20px 6px', fontSize: 12, fontWeight: 800, letterSpacing: '.04em', color: '#E3BC5B', borderTop: '1px solid rgba(255,255,255,.16)', marginTop: 6 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2.4" /><path d="M11 18.5h2" /></svg>
              {t('تصميم الموقع', 'Site design')}
            </div>}
            <Link to={`/${lang}/admin-console/${k}`} style={{ display: 'flex', alignItems: 'center', padding: g === 'app' ? '9px 20px 9px 34px' : '11px 20px', color: '#fff', textDecoration: 'none', fontSize: g === 'app' ? 13.8 : 14.5, fontWeight: tab === k ? 800 : 500, background: tab === k ? ORANGE : 'transparent', borderInlineStart: `4px solid ${tab === k ? '#fff' : 'transparent'}` }}><MenuIcon k={k} size={g === 'app' ? 17 : 19} color="#fff" /><span style={{ flex: 1, marginInlineStart: 12 }}>{t(ar, e)}</span>{badge(n)}</Link>
          </div>)}
        </nav>
        <div data-testid="lang-switch" style={{ margin: '8px 12px 6px', padding: '8px 10px', borderRadius: 14, background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.25)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, opacity: .85, marginBottom: 6 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></svg>{t('اللغة', 'Language')}</div>
          <div dir="ltr" style={{ display: 'flex', borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(255,255,255,.35)' }}>
            {([['ar', 'AR', 'العربية'], ['en', 'EN', 'English']] as const).map(([k, c, n]) => <Link key={k} to={`/${k}/admin-console/${tab}`} aria-label={n} style={{ flex: 1, textAlign: 'center', padding: '8px 0', textDecoration: 'none', fontWeight: 800, fontSize: 14, background: lang === k ? ORANGE : 'transparent', color: '#fff' }}>{c} <span style={{ fontWeight: 500, fontSize: 11.5, opacity: .9 }}>{n}</span></Link>)}
          </div></div>
        <div style={{ margin: '0 12px 10px', padding: 10, borderRadius: 14, background: 'rgba(255,255,255,.08)', textAlign: 'center' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"><path d="M4 14v-2a8 8 0 0116 0v2M4 14h3v5H4zM17 14h3v5h-3zM20 19c0 1.5-2 2-5 2" /></svg><b style={{ fontSize: 14 }}>{t('مركز المساعدة', 'Help center')}</b>
          <div style={{ fontSize: 12, opacity: .75, margin: '4px 0 10px' }}>{t('دعم فني على مدار الساعة', 'Support around the clock')}</div>
          <a href="mailto:support@exeu.example" style={{ display: 'block', background: '#1F4E8C', color: '#fff', borderRadius: 10, padding: '8px 0', fontWeight: 800, fontSize: 13, textDecoration: 'none' }}>{t('تواصل معنا', 'Contact us')}</a>
        </div>
        <div style={{ padding: 14, borderTop: '1px solid rgba(255,255,255,.15)' }}>
          <div style={{ fontSize: 12.5, opacity: 0.75, marginBottom: 8 }}>{s.user.fullName ?? s.user.email}</div>
          <button onClick={signOut} style={{ ...btn(ORANGE, '#fff'), width: '100%', padding: '10px 0', fontSize: 15, fontWeight: 800 }}>{t('تسجيل الخروج', 'Sign out')}</button>
        </div>
      </aside>
      <main style={{ flex: 1, minWidth: 0, overflowX: 'auto', direction: en ? 'ltr' : 'rtl' }}>
        <header style={{ background: '#fff', borderBottom: `1px solid ${LINE}`, padding: mob ? '10px 12px' : '12px 24px', display: 'flex', alignItems: 'center', gap: 12, position: mob ? 'sticky' : 'static', top: 0, zIndex: 40 }}>
          {mob && <button data-testid="admin-menu" aria-label={t('القائمة', 'Menu')} onClick={() => setDrawer(true)} style={{ ...btn(NAVY), padding: '8px 11px', fontSize: 18, lineHeight: 1 }}>☰</button>}
          <b style={{ fontSize: 18 }}>{t(items.find((i) => i[0] === tab)?.[1] ?? '', items.find((i) => i[0] === tab)?.[2] ?? '')}</b>
          {!mob && <form onSubmit={(e) => { e.preventDefault(); const q = new FormData(e.currentTarget).get('q'); if (q) nav(`/${lang}/admin-console/products?q=${encodeURIComponent(String(q))}`); }} style={{ flex: 1, maxWidth: 420, marginInline: 16 }}>
            <input name="q" placeholder={t('ابحث عن منتجات أو موردين أو طلبات…', 'Search products, suppliers or orders…')} style={{ width: '100%', boxSizing: 'border-box', border: `1px solid ${LINE}`, background: '#F4F6F9', borderRadius: 999, padding: '9px 16px', fontFamily: 'inherit', fontSize: 14 }} />
          </form>}
          <Link to={`/${lang}/admin-console/verifications`} title={t('طلبات بانتظار المراجعة', 'Pending review')} style={{ position: 'relative', color: NAVY, textDecoration: 'none', display: 'inline-flex' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={NAVY} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 17h12l-1.5-2V11a4.5 4.5 0 00-9 0v4zM10 20h4" /></svg>
            {(pend.suppliers + pend.products + pend.orders + unread) > 0 && <span style={{ position: 'absolute', top: -6, insetInlineEnd: -8, background: '#E53935', color: '#fff', borderRadius: 10, fontSize: 11, fontWeight: 800, padding: '1px 6px' }}>{pend.suppliers + pend.products + pend.orders + unread}</span>}
          </Link>
          {!mob && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>{photo ? <img alt="" src={photo} style={{ width: 34, height: 34, borderRadius: 17, objectFit: 'cover' }} /> : <span style={{ width: 34, height: 34, borderRadius: 17, background: NAVY, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{(s.user.fullName ?? s.user.email).charAt(0).toUpperCase()}</span>}<span style={{ lineHeight: 1.2 }}><b style={{ fontSize: 13 }}>{s.user.fullName ?? s.user.email}</b><br /><small style={{ color: MUTED }}>{t('مدير المنصة', 'Platform admin')}</small></span></span>}
          {!mob && <span style={{ marginInlineStart: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
            <button onClick={signOut} style={btn(ORANGE)}>{t('تسجيل الخروج', 'Sign out')}</button>
          </span>}
        </header>
        <div style={{ padding: mob ? '12px 12px 76px' : 24 }}>
          {tab === 'notifications' && <NotificationsAdmin t={t} en={en} />}
          {tab === 'overview' && <><AdminOverview t={t} en={en} lang={lang} /><div style={{ height: 14 }} /><Overview t={t} pend={pend} unread={unread} lang={lang} /></>}
          {tab === 'suppliers' && <Suppliers t={t} en={en} onChange={refresh} />}
          {tab === 'products' && <Products key={loc.search} t={t} en={en} onChange={refresh} />}
          {tab === 'buyers' && <Buyers t={t} />}
          {tab === 'categories' && <Categories t={t} en={en} />}
          {tab === 'orders' && <AdminTable path="/admin/orders" en={en} title={t('كل الطلبات', 'All orders')} keys={['number', 'buyer', 'supplier', 'total', 'status', 'seenAt', 'createdAt']} filter={['Pending', 'Paid', 'InProduction', 'Shipped', 'Delivered', 'Cancelled']} actions={orderActions(en)} />}
          {tab === 'rfqs' && <AdminTable path="/admin/rfqs" en={en} title={t('طلبات عروض الأسعار', 'RFQs')} keys={['id', 'title', 'quantity', 'unit', 'buyer', 'contactName', 'contactPhone', 'contactEmail', 'quote', 'status', 'createdAt']} post={withQuotes(en)} filter={['Open', 'Quoted', 'Closed', 'Flagged']} actions={rfqActions(en)} />}
          {tab === 'reviews' && <AdminTable path="/admin/reviews" en={en} title={t('التقييمات', 'Reviews')} keys={['productEn', 'authorName', 'rating', 'title', 'status', 'createdAt']} filter={['Pending', 'Approved', 'Rejected']} actions={reviewActions(en)} />}
          {tab === 'verifications' && <AdminTable path="/admin/verifications" en={en} title={t('طلبات التوثيق', 'Verification requests')} keys={['supplierAr', 'city', 'kind', 'status', 'createdAt']} filter={['Pending', 'Approved', 'Rejected']} actions={verifActions(en)} />}
          {tab === 'messages' && <AdminInbox bare />}
          {tab === 'payments' && <AdminTable path="/admin/payouts" en={en} title={t('المدفوعات والتحويلات للموردين', 'Payments and payouts')} keys={['id', 'supplier', 'amount', 'status', 'dueAt']} />}
          {tab === 'shipping' && <ShippingAdmin t={t} en={en} />}
          {tab === 'subs' && <PlansAdmin t={t} en={en} />}
          {tab === 'coupons' && <CouponsAdmin t={t} en={en} />}
          {tab === 'tickets' && <TicketsAdmin t={t} en={en} />}
          {tab === 'banners' && <BannersAdmin t={t} en={en} />}
          {tab === 'staff' && <StaffAdmin t={t} en={en} />}
          {tab === 'reports' && <AdminOverview t={t} en={en} lang={lang} />}
          {tab === 'marketing' && <div style={{ display: 'grid', gap: 14 }}><SiteHomeSectionsAdmin t={t} en={en} /><AdminMarketing en={en} /></div>}
          {tab === 'navdesign' && <SiteNavAdmin t={t} en={en} />}
          {tab === 'pages' && <div style={{ display: 'grid', gap: 14 }}><PagesAdmin t={t} en={en} /><ArticlesAdmin t={t} en={en} /></div>}
          {tab === 'apphome' && <AppHomeSectionsAdmin t={t} en={en} />}
          {tab === 'apptheme' && <AppThemeAdmin t={t} en={en} />}
          {tab === 'appticker' && <AppTickerAdmin t={t} en={en} />}
          {tab === 'appbanners' && <AppBannersAdmin t={t} en={en} />}
          {tab === 'appnotifications' && <AppNotificationsAdmin t={t} en={en} />}
          {tab === 'apptexts' && <AppTextsAdmin t={t} en={en} />}
          {tab === 'appsignin' && <AppSignInAdmin t={t} en={en} />}
          {tab === 'apppayments' && <AppPaymentsAdmin t={t} en={en} />}
          {tab === 'appusers' && <AppUsersAdmin t={t} en={en} />}
          {tab === 'appstaff' && <AppStaffAdmin t={t} en={en} />}
          {tab === 'applogs' && <AppLogsAdmin t={t} en={en} />}
          {tab === 'settings' && <><NotifyEmailCard t={t} /><div style={{ height: 14 }} /><AdminAccount t={t} lang={lang} /><div style={{ height: 14 }} /><MenuOrderAdmin t={t} items={ordered.filter((x) => allowed(x[0]) && x[0] !== 'settings').map((x) => [x[0], x[1], x[2]] as [string, string, string])} order={ordered.filter((x) => allowed(x[0]) && x[0] !== 'settings').map((x) => x[0])} onSaved={setMenuOrder} /><div style={{ height: 14 }} /><PlatformLinks t={t} lang={lang} /></>}
        </div>
      </main>
      {designItems.length > 0 && <aside data-testid="design-panel" style={mob ? { background: '#fff', borderTop: `1px solid ${LINE}`, padding: '16px 14px' } : { width: 236, flex: '0 0 236px', position: 'sticky', top: 0, height: '100vh', overflowY: 'auto', background: '#fff', borderInlineStart: `1px solid ${LINE}`, padding: '16px 14px', boxSizing: 'border-box' }}>
        <div style={{ background: `linear-gradient(135deg, ${NAVY}, #164a7e)`, borderRadius: 14, padding: '14px 14px 12px', color: '#fff', borderBottom: `3px solid ${ORANGE}`, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E3BC5B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M4 20h16" /></svg>
            <b style={{ fontSize: 16.5 }}>{t('تصميم الموقع', 'Site design')}</b>
          </div>
          <div style={{ fontSize: 11.5, opacity: .8, marginTop: 5, lineHeight: 1.7 }}>{t('كل أدوات شكل الموقع في مكان واحد', 'Every site-appearance tool in one place')}</div>
        </div>
        <nav style={{ display: 'grid', gap: 6 }}>
          {designItems.map(([k, ar, e, n]) => <Link key={k} to={`/${lang}/admin-console/${k}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, textDecoration: 'none', fontSize: 13.8, fontWeight: tab === k ? 800 : 600, color: tab === k ? '#fff' : NAVY, background: tab === k ? `linear-gradient(135deg, ${ORANGE}, #D9B35A)` : '#F4F6F9', border: `1px solid ${tab === k ? ORANGE : LINE}`, boxShadow: tab === k ? '0 4px 12px rgba(192,146,43,.35)' : 'none' }}>
            <MenuIcon k={k} size={17} color={tab === k ? '#fff' : ORANGE} /><span style={{ flex: 1 }}>{t(ar, e)}</span>{badge(n)}
          </Link>)}
        </nav>
      </aside>}
    </div>
  );
}

function Card({ children, style }: { children: ReactNode; style?: CSSProperties }) { return <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16, ...style }}>{children}</div>; }

function Overview({ t, pend, unread, lang }: { t: (a: string, e: string) => string; pend: Pending; unread: number; lang: string }) {
  const cards: [string, string, number, string][] = [['موردون بانتظار الموافقة', 'Suppliers pending', pend.suppliers, 'suppliers'], ['منتجات بانتظار الموافقة', 'Products pending', pend.products, 'products'], ['طلبات توثيق', 'Verification requests', pend.verifications, 'verifications'], ['طلبات جديدة', 'New orders', pend.orders, 'orders'], ['رسائل غير مقروءة', 'Unread messages', unread, 'messages']];
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 14 }}>{cards.map(([a, e, n, k]) => <Link key={k} to={`/${lang}/admin-console/${k}`} style={{ textDecoration: 'none', color: INK }}><Card><div style={{ color: MUTED, fontSize: 13.5 }}>{t(a, e)}</div><div style={{ fontSize: 34, fontWeight: 900, color: n ? ORANGE : NAVY }}>{n}</div></Card></Link>)}</div>;
}

function Table({ cols, rows }: { cols: string[]; rows: ReactNode[][] }) {
  return <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}><thead><tr>{cols.map((c) => <th key={c} style={{ textAlign: 'start', padding: '10px 8px', color: MUTED, fontWeight: 700, borderBottom: `1px solid ${LINE}`, whiteSpace: 'nowrap' }}>{c}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={{ padding: '10px 8px', borderBottom: `1px solid ${LINE}`, verticalAlign: 'middle' }}>{c}</td>)}</tr>)}</tbody></table>{rows.length === 0 && <div style={{ padding: 16, color: MUTED }}>—</div>}</div>;
}
const pill = (txt: string, ok: boolean) => <span style={{ background: ok ? '#E3F6E8' : '#FFF1E0', color: ok ? '#1B7F3B' : '#B35B00', borderRadius: 12, padding: '3px 10px', fontSize: 12.5, fontWeight: 700 }}>{txt}</span>;

function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string, number?][] }) {
  return <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>{items.map(([k, l, n]) => <button key={k} onClick={() => onChange(k)} style={{ ...btn(value === k ? NAVY : '#fff', value === k ? '#fff' : NAVY), border: `1px solid ${NAVY}`, padding: '7px 14px' }}>{l}{n ? ` (${n})` : ''}</button>)}</div>;
}

/** Normalize a phone to international format for wa.me links (Egypt default). */
const waNum = (ph: string) => { let d = ph.replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = '20' + d.slice(1); else if (d.length === 10 && d.startsWith('1')) d = '20' + d; return d; };

function Suppliers({ t, en, onChange }: { t: (a: string, e: string) => string; en: boolean; onChange: () => void }) {
  const [payFor, setPayFor] = useState<Sup | null>(null);
  const [cred, setCred] = useState<{ email: string; password: string | null; phone: string } | null>(null);
  const [rows, setRows] = useState<Sup[]>([]); const [f, setF] = useState<'all' | 'pending' | 'approved' | 'suspended'>('all'); const [q, setQ] = useState(''); const [form, setForm] = useState<Partial<Sup> & { email?: string; desc?: string; password?: string } | null>(null); const [msg, setMsg] = useState('');
  const load = () => api<Sup[]>('/admin/suppliers').then(setRows).catch(() => undefined); useEffect(() => { void load(); }, []);
  const act = (p: Promise<unknown>) => p.then(() => { setMsg(''); void load(); onChange(); }).catch((e) => setMsg(String((e as Error).message ?? e)));
  const shown = rows.filter((r) => (f === 'all' || (f === 'pending' && !r.verified && (r.rejectReason === null || r.rejectReason === undefined)) || (f === 'approved' && r.verified && !r.suspended) || (f === 'suspended' && r.suspended)) && (!q || (r.companyNameEn + r.companyNameAr + r.city).toLowerCase().includes(q.toLowerCase())));
  const save = () => { if (!form) return; const body = { email: form.email ?? '', companyNameEn: form.companyNameEn ?? '', companyNameAr: form.companyNameAr ?? '', city: form.city ?? '', descriptionAr: form.desc ?? '', descriptionEn: form.desc ?? '', verified: !!form.verified, yearsInBusiness: 0, phone: form.phone ?? '', password: form.password ?? '', logoUrl: form.logo ?? null };
    if (!form.id && !(form.email ?? '').includes('@')) { setMsg(t('اكتب بريدًا إلكترونيًا صحيحًا لتسجيل الدخول.', 'Enter a valid login email.')); return; }
    if (form.id && !(form.email ?? '').includes('@')) { setMsg(t('اكتب بريدًا إلكترونيًا صحيحًا لتسجيل الدخول.', 'Enter a valid login email.')); return; }
    act(form.id ? api(`/admin/suppliers/${form.id}`, { method: 'PUT', body: body }) : api<{ initialPassword?: string }>('/admin/suppliers', { method: 'POST', body: body }).then((r) => { setCred({ email: form.email ?? '', password: r.initialPassword ?? (form.password || null), phone: form.phone ?? '' }); })); setForm(null); };
  return <Card>
    <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}><input placeholder={t('بحث…', 'Search…')} value={q} onChange={(e) => setQ(e.target.value)} style={{ ...inp, maxWidth: 260 }} /><button style={{ ...btn(ORANGE), marginInlineStart: 'auto' }} onClick={() => setForm({ verified: true })}>+ {t('إضافة مورد / مصنع', 'Add supplier / factory')}</button></div>
    <Tabs value={f} onChange={setF} items={[['all', t('الكل', 'All'), rows.length], ['pending', t('بانتظار الموافقة', 'Pending'), rows.filter((r) => !r.verified && (r.rejectReason === null || r.rejectReason === undefined)).length], ['approved', t('مقبول', 'Approved')], ['suspended', t('موقوف', 'Suspended')]]} />
    {msg && <div style={{ color: '#B3261E', marginBottom: 8 }}>{msg}</div>}
    <Table cols={[t('المصنع', 'Factory'), t('للتواصل', 'Contact'), t('الباقة والدفع', 'Plan and payment'), t('المدينة', 'City'), t('الحالة', 'Status'), t('إجراءات', 'Actions')]} rows={shown.map((r) => [<span key="n" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{r.logo && <img src={r.logo} alt="" style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover', border: `1px solid ${LINE}` }} />}<b>{en ? r.companyNameEn : r.companyNameAr}</b></span>, <span key="c" style={{ display: 'grid', gap: 3, direction: 'ltr', textAlign: en ? 'left' : 'right', fontSize: 13 }}>{r.phone ? <><span>{r.phone}</span><a href={`https://wa.me/${waNum(r.phone)}`} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#25D366', color: '#fff', fontWeight: 700, textDecoration: 'none', borderRadius: 8, padding: '4px 12px', fontSize: 12.5, width: 'fit-content' }}>✆ {t('واتساب', 'WhatsApp')}</a></> : <span style={{ color: '#B35B00' }}>{t('بدون رقم', 'No phone')}</span>}{r.email && <a href={`mailto:${r.email}`} style={{ color: NAVY }}>{r.email}</a>}</span>, <span key="cm" style={{ display: 'grid', gap: 4, justifyItems: 'start' }}><span style={{ fontSize: 12.5, color: '#475569' }}>{r.plan ?? r.planCode}{r.planExpires && r.planCode !== 'free' ? ` · ${new Date(r.planExpires).toLocaleDateString(en ? 'en-GB' : 'ar-EG-u-nu-latn')}` : ''}</span>{r.planPending && pill(t('اشتراك قيد الانتظار', 'Subscription pending'), false)}<button style={{ ...btn(r.planPending ? '#B35B00' : r.paid ? '#1B7F3B' : '#6B7A90') }} onClick={() => setPayFor(r)}>{r.planPending ? t('راجع التحويل وفعّل', 'Review transfer and activate') : r.paid ? t('الدفع / الاشتراك', 'Payment / subscription') : t('عرض إثبات الدفع', 'View payment proof')}</button></span>, r.city, <span key="s" style={{ display: 'flex', gap: 6 }}>{pill(r.verified ? t('مقبول', 'Approved') : r.rejectReason !== null && r.rejectReason !== undefined ? t('مرفوض', 'Rejected') : t('بانتظار الموافقة', 'Pending'), r.verified)}{r.suspended && pill(t('موقوف', 'Suspended'), false)}</span>,
      <span key="a" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {!r.verified && <button style={btn('#1B7F3B')} onClick={() => api(`/admin/suppliers/${r.id}/verify/true`, { method: 'PUT' }).then(() => { setMsg(''); load(); onChange(); }).catch((e) => { if (String((e as Error).message ?? e).includes('payment_not_confirmed')) { if (window.confirm(t('المورد ده لسه ماتأكدش دفعه. تقبله بدون دفع؟', 'This supplier has no confirmed payment. Accept without payment?'))) act(api(`/admin/suppliers/${r.id}/verify/true?force=true`, { method: 'PUT' })); } else setMsg(String((e as Error).message ?? e)); })}>{t('قبول', 'Approve')}</button>}
        {!r.verified && (r.rejectReason === null || r.rejectReason === undefined) && <button style={btn('#B3261E')} onClick={() => { const why = window.prompt(t('سبب الرفض (يظهر للمورد):', 'Reason for rejection (shown to the supplier):')); if (why !== null) act(api(`/admin/suppliers/${r.id}/reject`, { method: 'PUT', body: { reason: why } })); }}>{t('رفض', 'Reject')}</button>}
        {r.verified && <button style={btn('#6B7A90')} onClick={() => act(api(`/admin/suppliers/${r.id}/verify/false`, { method: 'PUT' }))}>{t('إلغاء القبول', 'Unapprove')}</button>}
        <button style={btn('#B35B00')} onClick={() => act(api(`/admin/users/${r.userId}/suspend/${!r.suspended}`, { method: 'PUT' }))}>{r.suspended ? t('تفعيل', 'Activate') : t('إيقاف', 'Suspend')}</button>
        <SetPasswordBtn userId={r.userId} t={t} name={en ? r.companyNameEn : r.companyNameAr} />
        <button style={btn(NAVY)} onClick={() => setForm({ ...r, desc: '' })}>{t('تعديل', 'Edit')}</button>
        <Link to={`/${en ? 'en' : 'ar'}/supplier-profile?id=${r.id}`} style={{ ...btn('#fff', NAVY), border: `1px solid ${NAVY}`, textDecoration: 'none' }}>{t('عرض', 'View')}</Link>
        <button style={btn('#fff', '#B3261E')} onClick={() => confirm(t('حذف نهائي؟', 'Delete permanently?')) && act(api(`/admin/suppliers/${r.id}`, { method: 'DELETE' }))}>{t('حذف', 'Delete')}</button>
      </span>])} />
    {cred && <Modal onClose={() => setCred(null)} title={t('بيانات دخول المورد', 'Supplier login credentials')}>
      <p style={{ color: MUTED, fontSize: 13, margin: '0 0 10px' }}>{t('انسخ البيانات وأرسلها للمورد. كلمة المرور تظهر هنا مرة واحدة فقط.', 'Copy and send these to the supplier. The password is shown here once only.')}</p>
      <div dir="ltr" style={{ background: '#F8FAFC', border: `1px solid ${LINE}`, borderRadius: 10, padding: 12, fontSize: 14, display: 'grid', gap: 6 }}>
        <div><b>Login:</b> {window.location.origin}/ar/sign-in</div>
        <div><b>Email:</b> {cred.email}</div>
        {cred.password && <div><b>Password:</b> {cred.password}</div>}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <button style={btn(NAVY)} onClick={() => { void navigator.clipboard?.writeText(`Exeu supplier account\nLogin: ${window.location.origin}/ar/sign-in\nEmail: ${cred.email}${cred.password ? `\nPassword: ${cred.password}` : ''}`); }}>{t('نسخ البيانات', 'Copy credentials')}</button>
        {cred.phone && <a href={`https://wa.me/${waNum(cred.phone)}?text=${encodeURIComponent(`حسابك كمورد على Exeu جاهز:\nرابط الدخول: ${window.location.origin}/ar/sign-in\nالبريد: ${cred.email}${cred.password ? `\nكلمة المرور: ${cred.password}` : ''}\nيمكنك تغيير كلمة المرور بعد أول دخول.`)}`} target="_blank" rel="noreferrer" style={{ ...btn('#25D366'), textDecoration: 'none' }}>{t('إرسال واتساب للمورد', 'Send via WhatsApp')} ↗</a>}
      </div>
    </Modal>}
    {payFor && <PayProof sup={payFor} t={t} en={en} onClose={() => setPayFor(null)} onDone={() => { setPayFor(null); void load(); onChange(); }} />}
    {form && <Modal onClose={() => setForm(null)} title={form.id ? t('تعديل مورد', 'Edit supplier') : t('إضافة مورد / مصنع', 'Add supplier / factory')}>
      <Field label={t('اسم المستخدم (البريد الإلكتروني)', 'Username (email)')}><input dir="ltr" style={inp} value={form.email ?? ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
      <Field label={t('اسم المصنع (عربي)', 'Factory name (Arabic)')}><input style={inp} value={form.companyNameAr ?? ''} onChange={(e) => setForm({ ...form, companyNameAr: e.target.value })} /></Field>
      <Field label={t('اسم المصنع (إنجليزي)', 'Factory name (English)')}><input style={inp} value={form.companyNameEn ?? ''} onChange={(e) => setForm({ ...form, companyNameEn: e.target.value })} /></Field>
      <Field label={t('المدينة', 'City')}><input style={inp} value={form.city ?? ''} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
      <Field label={t('رقم الهاتف / واتساب', 'Phone / WhatsApp')}><input dir="ltr" style={inp} value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01xxxxxxxxx" /></Field>
      <Field label={t('صورة / لوجو المصنع', 'Factory photo / logo')}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {form.logo && <img src={form.logo} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', border: `1px solid ${LINE}` }} />}
          <input type="file" accept="image/*" onChange={async (e) => { const f0 = e.target.files?.[0]; if (!f0) return; const fd = new FormData(); fd.append('file', f0); try { const res = await fetch('/api/admin/upload', { method: 'POST', headers: { Authorization: `Bearer ${getSession()?.token ?? ''}` }, body: fd }); const j = await res.json().catch(() => ({})); if (res.ok && (j as { url?: string }).url) setForm({ ...form, logo: (j as { url: string }).url }); else setMsg(t('فشل رفع الصورة.', 'Image upload failed.')); } catch { setMsg(t('فشل رفع الصورة.', 'Image upload failed.')); } e.target.value = ''; }} style={{ fontSize: 13 }} />
        </div>
      </Field>
      {!form.id && <Field label={t('كلمة المرور', 'Password')}><input dir="ltr" style={inp} value={form.password ?? ''} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={t('اتركها فارغة لتوليد كلمة تلقائيًا', 'Leave blank to auto-generate')} /></Field>}
      <label style={{ display: 'flex', gap: 8, margin: '8px 0' }}><input type="checkbox" checked={!!form.verified} onChange={(e) => setForm({ ...form, verified: e.target.checked })} />{t('مقبول ويظهر للعامة', 'Approved (publicly visible)')}</label>
      <button style={btn(ORANGE)} onClick={save}>{t('حفظ', 'Save')}</button>
    </Modal>}
  </Card>;
}

function Products({ t, en, onChange }: { t: (a: string, e: string) => string; en: boolean; onChange: () => void }) {
  const [apiCats, setApiCats] = useState<{ id: number; nameAr: string; nameEn: string }[]>([]); useEffect(() => { api<typeof apiCats>('/categories').then(setApiCats).catch(() => undefined); }, []);
  const [rows, setRows] = useState<Prod[]>([]); const [f, setF] = useState<'all' | 'pending' | 'approved'>('all'); const [q, setQ] = useState(new URLSearchParams(window.location.search).get('q') ?? ''); const [sups, setSups] = useState<Sup[]>([]); const [form, setForm] = useState<Record<string, string | number | boolean> | null>(null); const [msg, setMsg] = useState('');
  const load = () => { api<Prod[]>('/admin/products').then(setRows).catch(() => undefined); api<Sup[]>('/admin/suppliers').then(setSups).catch(() => undefined); }; useEffect(() => { load(); }, []);
  const act = (p: Promise<unknown>) => p.then(() => { setMsg(''); load(); onChange(); }).catch((e) => setMsg(String((e as Error).message ?? e)));
  const shown = rows.filter((r) => (f === 'all' || (f === 'pending' && !r.approved && (r.rejectReason === null || r.rejectReason === undefined)) || (f === 'approved' && r.approved)) && (!q || (r.titleEn + r.titleAr + r.supplier).toLowerCase().includes(q.toLowerCase())));
  const up = async (file?: File) => { if (!file) return; const fd = new FormData(); fd.append('file', file); const s = getSession(); const r = await fetch('/api/admin/upload', { method: 'POST', headers: { Authorization: `Bearer ${s?.token}` }, body: fd }); const j = await r.json(); if (j.url) setForm((x) => ({ ...(x ?? {}), imageUrl: j.url })); else setMsg(j.error ?? 'upload failed'); };
  const save = () => { if (!form) return; const body = { supplierId: Number(form.supplierId), categoryId: Number(form.categoryId || 1), titleEn: String(form.titleEn ?? ''), titleAr: String(form.titleAr ?? ''), descriptionEn: String(form.desc ?? ''), descriptionAr: String(form.desc ?? ''), priceMin: Number(form.priceMin || 0), priceMax: Number(form.priceMax || form.priceMin || 0), currency: 'USD', moq: 1, moqUnit: 'pcs', imageUrl: String(form.imageUrl ?? ''), approved: !!form.approved, published: true };
    act(form.id ? api(`/admin/products/${form.id}`, { method: 'PUT', body: body }) : api('/admin/products', { method: 'POST', body: body })); setForm(null); };
  const set = (k: string, v: string | number | boolean) => setForm({ ...(form ?? {}), [k]: v });
  return <Card>
    <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}><input placeholder={t('بحث…', 'Search…')} value={q} onChange={(e) => setQ(e.target.value)} style={{ ...inp, maxWidth: 260 }} /><button style={{ ...btn(ORANGE), marginInlineStart: 'auto' }} onClick={() => setForm({ approved: true, supplierId: sups[0]?.id ?? 1, categoryId: 1 })}>+ {t('إضافة منتج', 'Add product')}</button></div>
    <Tabs value={f} onChange={setF} items={[['all', t('الكل', 'All'), rows.length], ['pending', t('بانتظار الموافقة', 'Pending'), rows.filter((r) => !r.approved && (r.rejectReason === null || r.rejectReason === undefined)).length], ['approved', t('مقبول', 'Approved')]]} />
    {msg && <div style={{ color: '#B3261E', marginBottom: 8 }}>{msg}</div>}
    <Table cols={[t('المنتج', 'Product'), t('المورد', 'Supplier'), t('الحالة', 'Status'), t('إجراءات', 'Actions')]} rows={shown.map((r) => [<b key="n">{en ? r.titleEn : r.titleAr}</b>, en ? r.supplier : r.supplierAr, pill(r.approved ? t('مقبول', 'Approved') : r.rejectReason !== null && r.rejectReason !== undefined ? t('مرفوض', 'Rejected') : t('بانتظار الموافقة', 'Pending'), r.approved),
      <span key="a" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {!r.approved && <button style={btn('#1B7F3B')} onClick={() => act(api(`/admin/products/${r.id}/approve/true`, { method: 'PUT' }))}>{t('قبول', 'Approve')}</button>}
        {!r.approved && (r.rejectReason === null || r.rejectReason === undefined) && <button style={btn('#B3261E')} onClick={() => { const why = window.prompt(t('سبب الرفض (إجباري، يظهر للمورد):', 'Reason for rejection (required, shown to the supplier):')); if (why !== null && why.trim().length < 3) { window.alert(t('لازم تكتب سبب الرفض.', 'A rejection reason is required.')); return; } if (why !== null) act(api(`/admin/products/${r.id}/reject`, { method: 'PUT', body: { reason: why } })); }}>{t('رفض', 'Reject')}</button>}
        {r.approved && <button style={btn('#6B7A90')} onClick={() => act(api(`/admin/products/${r.id}/approve/false`, { method: 'PUT' }))}>{t('إخفاء', 'Unapprove')}</button>}
        <button style={btn(NAVY)} onClick={() => setForm({ id: r.id })}>{t('تعديل', 'Edit')}</button>
        <Link to={`/${en ? 'en' : 'ar'}/product-detail?id=${r.id}`} style={{ ...btn('#fff', NAVY), border: `1px solid ${NAVY}`, textDecoration: 'none' }}>{t('عرض', 'View')}</Link>
        <button style={btn('#fff', '#B3261E')} onClick={() => confirm(t('حذف نهائي؟', 'Delete permanently?')) && act(api(`/admin/products/${r.id}`, { method: 'DELETE' }))}>{t('حذف', 'Delete')}</button>
      </span>])} />
    {form && <ProductModal kind={form.id ? 'product-edit:' + form.id : 'product'} lang={en ? 'en' : 'ar'} onClose={() => setForm(null)} admin={{ suppliers: sups.map((x) => ({ id: x.id, name: en ? x.companyNameEn : x.companyNameAr || x.companyNameEn })), reload: () => { load(); onChange(); } }} />}
  </Card>;
}

function Buyers({ t }: { t: (a: string, e: string) => string }) {
  const [rows, setRows] = useState<Buyer[]>([]); const [q, setQ] = useState(''); const [msg, setMsg] = useState('');
  const load = () => api<Buyer[]>('/admin/buyers').then(setRows).catch(() => undefined); useEffect(() => { void load(); }, []);
  const act = (p: Promise<unknown>) => p.then(() => { setMsg(''); void load(); }).catch((e) => setMsg(String((e as Error).message ?? e)));
  const shown = rows.filter((r) => !q || (r.fullName + r.email + r.company).toLowerCase().includes(q.toLowerCase()));
  return <Card><input placeholder={t('بحث…', 'Search…')} value={q} onChange={(e) => setQ(e.target.value)} style={{ ...inp, maxWidth: 260, marginBottom: 12 }} />{msg && <div style={{ color: '#B3261E', marginBottom: 8 }}>{msg}</div>}
    <Table cols={[t('الاسم', 'Name'), t('البريد', 'Email'), t('الشركة', 'Company'), t('تاريخ التسجيل', 'Joined'), t('الحالة', 'Status'), t('إجراءات', 'Actions')]} rows={shown.map((r) => [<b key="n">{r.fullName}</b>, r.email, r.company, new Date(r.createdAt).toLocaleDateString(), pill(r.suspended ? t('موقوف', 'Suspended') : t('نشط', 'Active'), !r.suspended),
      <span key="a" style={{ display: 'flex', gap: 6 }}><button style={btn('#B35B00')} onClick={() => act(api(`/admin/users/${r.id}/suspend/${!r.suspended}`, { method: 'PUT' }))}>{r.suspended ? t('تفعيل', 'Activate') : t('إيقاف', 'Suspend')}</button><SetPasswordBtn key="pw" userId={r.id} t={t} name={r.fullName} /><button style={btn('#fff', '#B3261E')} onClick={() => confirm(t('حذف المشتري؟', 'Delete buyer?')) && act(api(`/admin/users/${r.id}`, { method: 'DELETE' }))}>{t('حذف', 'Delete')}</button></span>])} /></Card>;
}

function Simple({ t, path, title }: { t: (a: string, e: string) => string; path: string; title: string }) {
  const [d, setD] = useState<unknown>(null); useEffect(() => { setD(null); api(path).then(setD).catch(() => setD([])); }, [path]);
  const arr = Array.isArray(d) ? (d as Record<string, unknown>[]) : d && typeof d === 'object' ? [d as Record<string, unknown>] : [];
  const cols = arr[0] ? Object.keys(arr[0]).filter((k) => typeof arr[0][k] !== 'object').slice(0, 7) : [];
  return <Card><h3 style={{ margin: '0 0 10px' }}>{title}</h3>{d === null ? '…' : <Table cols={cols} rows={arr.map((r) => cols.map((c) => String(r[c] ?? '')))} />}</Card>;
}

function Field({ label, children }: { label: string; children: ReactNode }) { return <label style={{ display: 'block', marginBottom: 10, flex: 1 }}><div style={{ fontSize: 13, color: MUTED, marginBottom: 4 }}>{label}</div>{children}</label>; }
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(10,50,112,.45)', display: 'grid', placeItems: 'center', zIndex: 1000, padding: 16 }}><div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, padding: 20, width: 'min(520px,100%)', maxHeight: '90vh', overflowY: 'auto' }}><div style={{ display: 'flex', marginBottom: 12 }}><b style={{ fontSize: 17 }}>{title}</b><button onClick={onClose} style={{ marginInlineStart: 'auto', border: 0, background: 'none', fontSize: 20, cursor: 'pointer' }}>×</button></div>{children}</div></div>;
}

interface CatRow { id: number; slug: string; nameAr: string; nameEn: string; imageUrl: string; hidden: boolean; products: number }
function Categories({ t, en }: { t: (a: string, e: string) => string; en: boolean }) {
  const [rows, setRows] = useState<CatRow[]>([]); const [msg, setMsg] = useState(''); const [edit, setEdit] = useState<(Partial<CatRow> & { id?: number }) | null>(null); const [busy, setBusy] = useState(false);
  const load = () => api<CatRow[]>('/admin/categories').then(setRows).catch(() => undefined);
  useEffect(() => { void load(); }, []);
  const act = async (p: Promise<unknown>, ok: string) => { try { await p; setMsg(ok); await load(); } catch (e) { setMsg(String((e as Error).message || t('تعذّر التنفيذ', 'Failed'))); } };
  const up = async (file?: File) => {
    if (!file) return; setBusy(true);
    try { const fd = new FormData(); fd.append('file', file); const r = await fetch('/api/admin/upload', { method: 'POST', headers: { Authorization: `Bearer ${getSession()?.token ?? ''}` }, body: fd }); const j = (await r.json()) as { url?: string; error?: string }; if (!r.ok || !j.url) throw new Error(j.error); setEdit((v) => ({ ...v, imageUrl: j.url })); } catch { setMsg(t('فشل رفع الصورة (JPG أو PNG أو WebP أقل من 5 ميجا).', 'Upload failed (JPG, PNG or WebP under 5 MB).')); } finally { setBusy(false); }
  };
  const save = () => {
    if (!edit) return;
    if (!edit.id && !edit.imageUrl) { window.alert(t('ارفع صورة للفئة الجديدة الأول.', 'Upload an image for the new category first.')); return; }
    const body = { nameAr: edit.nameAr ?? '', nameEn: edit.nameEn ?? '', imageUrl: edit.imageUrl ?? '' };
    void act(edit.id ? api(`/admin/categories/${edit.id}`, { method: 'PUT', body }) : api('/admin/categories', { method: 'POST', body }), t('تم الحفظ. التغيير بيظهر في الموقع بعد تحديث الصفحة.', 'Saved. The site shows it after a page refresh.')).then(() => setEdit(null));
  };
  const [mv, setMv] = useState<{ row: CatRow; to: string } | null>(null);
  const del = (r: CatRow) => {
    if (r.products > 0) { const other = rows.find((x) => x.id !== r.id); setMv({ row: r, to: other ? String(other.id) : '' }); return; }
    if (!window.confirm(t(`حذف فئة «${r.nameAr}» نهائيًا؟`, `Delete "${r.nameEn}" permanently?`))) return;
    void act(api(`/admin/categories/${r.id}`, { method: 'DELETE' }), t('تم الحذف.', 'Deleted.'));
  };
  const delMove = () => { if (!mv || !mv.to) return; const id = mv.row.id; const to = mv.to; setMv(null); void act(api(`/admin/categories/${id}?moveTo=${to}`, { method: 'DELETE' }), t('تم نقل المنتجات وحذف الفئة.', 'Products moved and the category deleted.')); };
  return <Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
      <b style={{ fontSize: 18 }}>{t('الفئات (كل أقسام الموقع)', 'Categories (all site sections)')}</b>
      <button style={btn(ORANGE)} onClick={() => setEdit({ nameAr: '', nameEn: '', imageUrl: '' })}>+ {t('إضافة فئة', 'Add category')}</button>
    </div>
    {msg && <div style={{ background: '#FFF7F1', border: '1px solid #F7D9C6', borderRadius: 8, padding: '8px 12px', marginBottom: 10, fontSize: 14 }}>{msg}</div>}
    <Table cols={[t('الصورة', 'Image'), t('الاسم (عربي)', 'Name (Arabic)'), t('الاسم (إنجليزي)', 'Name (English)'), t('المنتجات', 'Products'), t('الحالة', 'Status'), t('إجراءات', 'Actions')]} rows={rows.map((r) => [
      r.imageUrl ? <img key="i" alt="" src={r.imageUrl} style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover' }} /> : <span key="i" style={{ color: MUTED, fontSize: 12 }}>{t('افتراضية', 'Default')}</span>,
      r.nameAr, r.nameEn, String(r.products),
      <span key="s" style={{ color: r.hidden ? '#B45309' : '#1B7F3B', fontWeight: 700 }}>{r.hidden ? t('مخفية', 'Hidden') : t('ظاهرة', 'Visible')}</span>,
      <span key="a" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button style={btn(NAVY)} onClick={() => setEdit(r)}>{t('تعديل', 'Edit')}</button>
        <button style={btn('#6B7A90')} onClick={() => void act(api(`/admin/categories/${r.id}/hidden/${!r.hidden}`, { method: 'PUT' }), r.hidden ? t('الفئة ظاهرة دلوقتي.', 'Category is visible.') : t('الفئة اتخفت من الموقع وقائمة الموردين.', 'Category hidden from the site and the supplier list.'))}>{r.hidden ? t('إظهار', 'Show') : t('إخفاء', 'Hide')}</button>
        <button style={btn('#fff', '#B3261E')} onClick={() => void del(r)}>{t('حذف', 'Delete')}</button>
      </span>])} />
    <div style={{ color: MUTED, fontSize: 13, marginTop: 8 }}>{t('لو الفئة فيها منتجات هتختار فئة تانية تتنقل لها المنتجات قبل الحذف (أو استخدم «إخفاء»). الفئة الجديدة بتظهر في قائمة المورد وفي الموقع بعد تحديث الصفحة.', 'If a category has products you pick another category to move them to before deleting (or use Hide). A new category appears in the supplier list and on the site after a refresh.')}</div>
    {mv && <Modal onClose={() => setMv(null)} title={t('حذف فئة فيها منتجات', 'Delete a category that has products')}>
      <div style={{ lineHeight: 1.9, marginBottom: 8 }}>{t(`فئة «${mv.row.nameAr}» فيها ${mv.row.products} منتج/طلب. اختار الفئة اللي هتتنقل لها المنتجات قبل الحذف:`, `"${mv.row.nameEn}" has ${mv.row.products} product(s)/RFQ(s). Pick the category to move them to before deleting:`)}</div>
      <select style={inp} value={mv.to} onChange={(e) => setMv({ ...mv, to: e.target.value })}>{rows.filter((x) => x.id !== mv.row.id).map((x) => <option key={x.id} value={x.id}>{en ? x.nameEn : x.nameAr}</option>)}</select>
      <button style={{ ...btn('#B3261E'), padding: '10px 18px', marginTop: 10 }} disabled={!mv.to} onClick={delMove}>{t('انقل المنتجات واحذف الفئة', 'Move products and delete')}</button>
    </Modal>}
    {edit && <Modal onClose={() => setEdit(null)} title={edit.id ? t('تعديل فئة', 'Edit category') : t('إضافة فئة', 'Add category')}>
      <Field label={t('الاسم بالعربي', 'Name (Arabic)')}><input style={inp} value={edit.nameAr ?? ''} onChange={(e) => setEdit({ ...edit, nameAr: e.target.value })} /></Field>
      <Field label={t('الاسم بالإنجليزي', 'Name (English)')}><input style={inp} value={edit.nameEn ?? ''} onChange={(e) => setEdit({ ...edit, nameEn: e.target.value })} /></Field>
      <Field label={t(edit?.id ? 'صورة الفئة' : 'صورة الفئة (مطلوبة)', edit?.id ? 'Category image' : 'Category image (required)')}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>{edit.imageUrl ? <img alt="" src={edit.imageUrl} style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover' }} /> : <span style={{ color: MUTED, fontSize: 13 }}>{t('الصورة الافتراضية', 'Default image')}</span>}
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => void up(e.target.files?.[0])} />
          {edit.imageUrl && <button style={btn('#fff', '#B3261E')} onClick={() => setEdit({ ...edit, imageUrl: '' })}>{t('إزالة', 'Remove')}</button>}</div>
      </Field>
      <button style={{ ...btn(ORANGE), padding: '10px 18px', marginTop: 8 }} disabled={busy} onClick={save}>{t('حفظ', 'Save')}</button>
    </Modal>}
  </Card>;
}

interface PayDetail { trial?: boolean; state: string; requestId?: number; detail?: { code: string; months: number; amount: number; method: string; reference: string; proofUrl: string; at: string } | null }
function PayProof({ sup, t, en, onClose, onDone }: { sup: Sup; t: (a: string, e: string) => string; en: boolean; onClose: () => void; onDone: () => void }) {
  const [d, setD] = useState<PayDetail | null>(null); const [msg, setMsg] = useState('');
  useEffect(() => { api<PayDetail>(`/admin/suppliers/${sup.id}/payment`).then(setD).catch(() => setD({ state: 'none' })); }, [sup.id]);
  const decide = (ok: boolean) => { if (!d?.requestId) return; let note = ''; if (!ok) { const w = window.prompt(t('سبب رفض الإثبات (يظهر للمورد):', 'Why is the proof rejected? (shown to the supplier)')); if (w === null) return; note = w; }
    api(`/admin/verifications/${d.requestId}?approve=${ok}&note=${encodeURIComponent(note)}`, { method: 'PUT' }).then(onDone).catch((e) => setMsg(String((e as Error).message ?? e))); };
  const wa = sup.phone ? `https://wa.me/${sup.phone.replace(/\D/g, '')}` : '';
  const det = d?.detail; const row = (a: string, b: string, v: ReactNode) => <div style={{ display: 'flex', gap: 8, padding: '5px 0', borderBottom: `1px solid ${LINE}` }}><span style={{ color: '#6B7A90', minWidth: 110 }}>{t(a, b)}</span><b>{v}</b></div>;
  return <Modal onClose={onClose} title={t('إثبات دفع الباقة', 'Plan payment proof')}>
    <div style={{ lineHeight: 1.8, fontSize: 14 }}>
      {row('الشركة', 'Company', en ? sup.companyNameEn : sup.companyNameAr)}
      {row('واتساب', 'WhatsApp', sup.phone ? <span style={{ direction: 'ltr', display: 'inline-flex', gap: 10 }}>{sup.phone}<a href={wa} target="_blank" rel="noreferrer" style={{ color: '#128C7E', textDecoration: 'none' }}>{t('افتح واتساب', 'Open WhatsApp')} ↗</a></span> : t('لا يوجد رقم', 'No phone'))}
      {row('البريد', 'Email', sup.email ?? '—')}
      {d === null && <div>…</div>}
      {d && d.state === 'none' && !d.trial && <div style={{ padding: '14px 0', color: '#B35B00' }}>{t('المورد لسه ما أرسلش إثبات الدفع.', 'The supplier has not sent a payment proof yet.')}</div>}
      {d?.trial && <div style={{ padding: '10px 0', color: '#1B7F3B' }}>{t('طلب تجربة مجانية 7 أيام. مفيش دفع. اضغط «قبول» في صف المورد لتفعيلها.', 'Free 7-day trial request. No payment. Press "Approve" on the supplier row to start it.')}</div>}
      {det && <>
        {row('الباقة', 'Plan', det.code)}
        {row('المدة', 'Period', t(`${det.months} شهر`, `${det.months} month(s)`))}
        {row('المبلغ', 'Amount', `${det.amount.toLocaleString('en-US')} ${t('ج.م', 'EGP')}`)}
        {row('طريقة الدفع', 'Method', det.method || '—')}
        {row('رقم العملية', 'Reference', det.reference || '—')}
        {row('الحالة', 'Status', d?.state === 'confirmed' ? t('تم تأكيد الاستلام', 'Receipt confirmed') : d?.state === 'rejected' ? t('تم رفض الإثبات', 'Proof rejected') : t('بانتظار تأكيدك', 'Waiting for you'))}
        <div style={{ margin: '10px 0 4px', color: '#6B7A90' }}>{t('صورة التحويل (اضغط للتكبير)', 'Transfer screenshot (click to enlarge)')}</div>
        <a href={det.proofUrl} target="_blank" rel="noreferrer"><img alt="" src={det.proofUrl} style={{ maxWidth: '100%', maxHeight: 340, borderRadius: 10, border: `1px solid ${LINE}` }} /></a>
      </>}
      {msg && <div style={{ color: '#B3261E', marginTop: 8 }}>{msg}</div>}
      {d?.state === 'submitted' && !d.trial && <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}><button style={{ ...btn('#1B7F3B'), padding: '10px 16px' }} onClick={() => decide(true)}>{t('تأكيد استلام الدفع', 'Confirm payment received')}</button><button style={{ ...btn('#B3261E'), padding: '10px 16px' }} onClick={() => decide(false)}>{t('رفض الإثبات', 'Reject proof')}</button></div>}
      {d?.state === 'confirmed' && !sup.verified && <div style={{ marginTop: 10, color: '#1B7F3B' }}>{t('تم تأكيد الدفع. اضغط «قبول» في صف المورد لتفعيل حسابه.', 'Payment confirmed. Press "Approve" on the supplier row to activate the account.')}</div>}
    </div>
  </Modal>;
}

interface PlanRow { days?: number; popular?: boolean; code: string; nameAr: string; nameEn: string; maxProducts: number; prices: { m1: number; m3: number; m6: number; m12: number }; featuresAr: string[]; featuresEn: string[] }
function PlansAdmin({ t, en }: { t: (a: string, e: string) => string; en: boolean }) {
  const [plans, setPlans] = useState<PlanRow[]>([]); const [isDef, setIsDef] = useState(false); const [msg, setMsg] = useState(''); const [ok, setOk] = useState(''); const [vf, setVf] = useState(''); const [counts, setCounts] = useState<Record<string, number>>({});
  const load = () => { api<{ plans: PlanRow[]; isDefault: boolean; suppliers: { code: string; n: number }[] }>('/admin/plans').then((r) => { setPlans(r.plans); setIsDef(r.isDefault); setCounts(Object.fromEntries(r.suppliers.map((x) => [x.code, x.n]))); }).catch(() => undefined); api<{ vodafone: string }>('/payment-info').then((r) => setVf(r.vodafone)).catch(() => undefined); };
  useEffect(load, []);
  const upd = (i: number, patch: Partial<PlanRow>) => setPlans((v) => v.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const price = (i: number, k: 'm1' | 'm3' | 'm6' | 'm12', v: string) => upd(i, { prices: { ...plans[i].prices, [k]: Number(v) || 0 } });
  const save = () => { setMsg(''); setOk(''); api('/admin/plans', { method: 'PUT', body: plans }).then(() => api('/admin/payment-info', { method: 'PUT', body: { vodafone: vf } })).then(() => { setOk(t('تم الحفظ. الباقات الجديدة بتظهر في صفحة الباقات فورًا.', 'Saved. The plans page shows the changes right away.')); load(); }).catch((e) => setMsg(String((e as Error).message ?? e))); };
  const add = () => setPlans((v) => [...v, { code: 'plan' + (v.length + 1), nameAr: 'باقة جديدة', nameEn: 'New plan', maxProducts: 50, prices: { m1: 1000, m3: 2500, m6: 4500, m12: 8000 }, featuresAr: [], featuresEn: [] }]);
  return <Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}><b style={{ fontSize: 18 }}>{t('باقات الموردين (دخلك من الاشتراكات)', 'Supplier plans (your income comes from subscriptions)')}</b><button style={btn(ORANGE)} onClick={add}>+ {t('إضافة باقة', 'Add plan')}</button></div>
    <div style={{ background: '#FFF8E8', border: '1px solid #F3D9A0', borderRadius: 10, padding: '8px 12px', margin: '10px 0', fontSize: 13.5, lineHeight: 1.8 }}>{t('الدفع يدوي: المورد بيحوّل فودافون كاش ويرفع صورة التحويل، وإنت بتأكد الاستلام من صفحة الموردين. مفيش بوابة دفع إلكتروني متوصلة.', 'Payment is manual: the supplier sends a Vodafone Cash transfer and uploads the screenshot, and you confirm receipt from the Suppliers page. No online payment gateway is connected.')}{isDef && <div style={{ color: '#B35B00' }}>{t('الأسعار الحالية قيم افتراضية (1000 / 2500 / 4500 / 8000 ج.م) لحد ما تحفظها.', 'Current prices are defaults (1000 / 2500 / 4500 / 8000 EGP) until you save.')}</div>}</div>
    <Field label={t('رقم فودافون كاش اللي المورد بيحوّل عليه', 'Vodafone Cash number suppliers pay to')}><input style={{ ...inp, maxWidth: 260, direction: 'ltr' }} value={vf} onChange={(e) => setVf(e.target.value)} /></Field>
    <div style={{ display: 'grid', gap: 12 }}>{plans.map((p, i) => <div key={i} style={{ border: `1px solid ${LINE}`, borderRadius: 12, padding: 12 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Field label={t('الاسم (عربي)', 'Name (Arabic)')}><input style={inp} value={p.nameAr} onChange={(e) => upd(i, { nameAr: e.target.value })} /></Field>
        <Field label={t('الاسم (إنجليزي)', 'Name (English)')}><input style={inp} value={p.nameEn} onChange={(e) => upd(i, { nameEn: e.target.value })} /></Field>
        <Field label={t('أيام التجربة (0 = باقة مدفوعة)', 'Trial days (0 = paid plan)')}><input style={inp} type="number" value={p.days ?? 0} onChange={(e) => upd(i, { days: Number(e.target.value) || 0 })} /></Field>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '18px 0' }}><input type="checkbox" checked={!!p.popular} onChange={(e) => upd(i, { popular: e.target.checked })} />{t('الأكثر طلبًا', 'Most popular')}</label>
        <Field label={t('أقصى عدد منتجات', 'Max products')}><input style={inp} type="number" value={p.maxProducts} onChange={(e) => upd(i, { maxProducts: Number(e.target.value) || 1 })} /></Field>
      </div>
      {p.code !== 'free' && !((p.days ?? 0) > 0) ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{([['m1', 'شهر', '1 month'], ['m3', '3 شهور', '3 months'], ['m6', '6 شهور', '6 months'], ['m12', 'سنة', '1 year']] as const).map(([k, a, b]) => <Field key={k} label={t(`السعر ${a} (ج.م)`, `Price ${b} (EGP)`)}><input style={inp} type="number" value={p.prices[k]} onChange={(e) => price(i, k, e.target.value)} /></Field>)}</div>
        : <div style={{ color: '#6B7A90', fontSize: 13, marginBottom: 8 }}>{p.code === 'free' ? t('الباقة المجانية هي الافتراضية للحسابات الجديدة ولا تظهر للاختيار عند التسجيل.', 'The free plan is the default for new accounts and is not offered at sign-up.') : t('باقة تجربة مجانية: بدون سعر.', 'Free trial plan: no price.')}</div>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Field label={t('المميزات بالعربي (سطر لكل ميزة)', 'Features, Arabic (one per line)')}><textarea style={inp} rows={3} value={p.featuresAr.join('\n')} onChange={(e) => upd(i, { featuresAr: e.target.value.split('\n') })} /></Field>
        <Field label={t('المميزات بالإنجليزي', 'Features, English')}><textarea style={inp} rows={3} value={p.featuresEn.join('\n')} onChange={(e) => upd(i, { featuresEn: e.target.value.split('\n') })} /></Field>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6B7A90', fontSize: 13 }}><span>{t('كود', 'Code')}: {p.code} · {counts[p.code] ?? 0} {t('مورد', 'suppliers')}</span>{p.code !== 'free' && <button style={btn('#fff', '#B3261E')} onClick={() => setPlans((v) => v.filter((_, j) => j !== i))}>{t('حذف الباقة', 'Remove plan')}</button>}</div>
    </div>)}</div>
    {msg && <div style={{ color: '#B3261E', margin: '8px 0' }}>{msg}</div>}{ok && <div style={{ color: '#1B7F3B', margin: '8px 0' }}>{ok}</div>}
    <button style={{ ...btn(ORANGE), padding: '10px 20px', marginTop: 12 }} onClick={save}>{t('حفظ الباقات', 'Save plans')}</button>
    <div style={{ color: '#6B7A90', fontSize: 13, marginTop: en ? 8 : 8 }}>{t('طلبات الدفع المعلّقة بتظهر في صفحة الموردين (زر «عرض إثبات الدفع») وفي «طلبات التوثيق».', 'Pending payments show on the Suppliers page ("View payment proof") and under Verifications.')}</div>
  </Card>;
}

/** Everything about the signed-in admin's own account, inside Settings: name, email, phone, photo, password. */
/** Dashboard-editable notification recipient: a copy of every new order/RFQ is emailed here (SMTP must be configured on the host). */
function NotifyEmailCard({ t }: { t: (a: string, e: string) => string }) {
  const [v, setV] = useState(''); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { api<{ key: string; value: string }[]>('/admin/settings').then((rows) => { const r = rows.find((x) => x.key === 'notify.email'); if (r) setV(r.value); }).catch(() => undefined); }, []);
  const save = () => { setOk(''); setErr(''); api('/admin/settings', { method: 'PUT', body: { key: 'notify.email', value: v.trim() } }).then(() => setOk(t('تم الحفظ.', 'Saved.'))).catch((e) => setErr(String((e as Error).message || ''))); };
  return <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16 }}>
    <b style={{ fontSize: 17 }}>{t('إيميل إشعارات الطلبات وعروض الأسعار', 'Order & RFQ notification email')}</b>
    <p style={{ color: MUTED, fontSize: 13, margin: '6px 0 10px' }}>{t('توصل نسخة من كل طلب جديد وطلب عرض سعر جديد إلى هذا البريد. اتركيه فارغًا لإيقاف الإشعارات.', 'A copy of every new order and RFQ goes to this address. Leave empty to turn notifications off.')}</p>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <input dir="ltr" type="email" value={v} onChange={(e) => setV(e.target.value)} placeholder="you@example.com" style={{ ...inp, maxWidth: 320 }} />
      <button style={btn(ORANGE)} onClick={save}>{t('حفظ', 'Save')}</button>
    </div>
    {ok && <div style={{ color: '#166534', marginTop: 8 }}>{ok}</div>}{err && <div role="alert" style={{ color: '#991B1B', marginTop: 8 }}>{err}</div>}
  </div>;
}

function AdminAccount({ t, lang }: { t: (a: string, e: string) => string; lang: 'ar' | 'en'; name?: string; email?: string }) {
  const [f, setF] = useState({ fullName: '', email: '', phone: '', photo: '', currentPassword: '' }); const [orig, setOrig] = useState(''); const [open, setOpen] = useState(false);
  const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [owner, setOwner] = useState(true);
  useEffect(() => { api<{ owner: boolean }>('/admin/me').then((r) => setOwner(r.owner)).catch(() => undefined); }, []);
  useEffect(() => { api<{ fullName: string; email: string; phone: string; photo: string }>('/admin/profile').then((r) => { setF((v) => ({ ...v, fullName: r.fullName, email: r.email, phone: r.phone, photo: r.photo })); setOrig(r.email); }).catch(() => undefined); }, []);
  const up = async (file?: File) => { if (!file) return; const fd = new FormData(); fd.append('file', file); try { const r = await fetch('/api/admin/upload', { method: 'POST', headers: { Authorization: `Bearer ${getSession()?.token ?? ''}` }, body: fd }); const j = (await r.json()) as { url?: string }; if (j.url) setF((v) => ({ ...v, photo: j.url! })); else setErr(t('تعذّر رفع الصورة.', 'Photo upload failed.')); } catch { setErr(t('تعذّر رفع الصورة.', 'Photo upload failed.')); } };
  const save = () => { setOk(''); setErr(''); api<{ fullName: string; email: string }>('/admin/profile', { method: 'PUT', body: f }).then((r) => { const ses = getSession(); if (ses) setSession({ ...ses, user: { ...ses.user, fullName: r.fullName, email: r.email } }); setOrig(r.email); setF((v) => ({ ...v, currentPassword: '' })); window.dispatchEvent(new Event('exeu-profile')); setOk(t('تم حفظ بيانات حسابك.', 'Your account details were saved.')); }).catch((e) => setErr(String((e as Error).message || ''))); };
  const inpS: CSSProperties = { ...inp, marginTop: 4 };
  const lab = (a: string, e: string) => <span style={{ fontSize: 12.5, color: MUTED }}>{t(a, e)}</span>;
  return <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16 }}>
    <b style={{ fontSize: 17 }}>{t('حساب المدير', 'Admin account')}</b>
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: 12 }}>
      <div style={{ textAlign: 'center' }}>
        {f.photo ? <img alt="" src={f.photo} style={{ width: 92, height: 92, borderRadius: 46, objectFit: 'cover', border: `2px solid ${LINE}` }} /> : <span style={{ width: 92, height: 92, borderRadius: 46, background: NAVY, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 34 }}>{(f.fullName || '?').charAt(0).toUpperCase()}</span>}
        <label style={{ ...btn('#fff', NAVY), border: `1px solid ${NAVY}`, display: 'inline-block', marginTop: 8 }}>{t('تغيير الصورة', 'Change photo')}<input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(e) => void up(e.target.files?.[0])} /></label>
        {f.photo && <div><button style={{ ...btn('#fff', '#B91C1C'), marginTop: 6 }} onClick={() => setF({ ...f, photo: '' })}>{t('إزالة', 'Remove')}</button></div>}
      </div>
      <div style={{ flex: 1, minWidth: 240, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 10 }}>
        <label>{lab('الاسم', 'Name')}<input data-testid="prof-name" style={inpS} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></label>
        <label>{lab('البريد الإلكتروني (اسم الدخول)', 'Email (login name)')}<input data-testid="prof-email" dir="ltr" style={inpS} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label>{lab('رقم الهاتف', 'Phone')}<input data-testid="prof-phone" dir="ltr" style={inpS} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        {f.email.trim().toLowerCase() !== orig.toLowerCase() && orig !== '' && <label>{lab('كلمة المرور الحالية (مطلوبة لتغيير البريد)', 'Current password (needed to change email)')}<input dir="ltr" type="password" autoComplete="current-password" style={inpS} value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></label>}
      </div></div>
    {ok && <div style={{ background: '#DCFCE7', color: '#166534', padding: '8px 12px', borderRadius: 8, marginTop: 10 }}>{ok}</div>}{err && <div role="alert" style={{ background: '#FEE2E2', color: '#991B1B', padding: '8px 12px', borderRadius: 8, marginTop: 10 }}>{err}</div>}
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}><button data-testid="prof-save" onClick={save} style={{ ...btn(ORANGE), padding: '10px 20px', fontSize: 14 }}>{t('حفظ بيانات الحساب', 'Save account details')}</button>
      {owner ? <button data-testid="change-pw" onClick={() => setOpen(true)} style={{ ...btn(NAVY), padding: '10px 20px', fontSize: 14 }}>{t('تغيير كلمة المرور', 'Change password')}</button> : <span data-testid="pw-locked" style={{ color: MUTED, fontSize: 13.5, alignSelf: 'center' }}>{t('كلمة المرور بتتغير من المدير الرئيسي فقط.', 'Your password can only be changed by the main administrator.')}</span>}</div>
    {open && <ChangePasswordModal lang={lang} onClose={() => setOpen(false)} />}
  </div>;
}

/** Friendly shortcuts to the platform settings that have their own screens (no raw internal keys are shown). */
function PlatformLinks({ t, lang }: { t: (a: string, e: string) => string; lang: 'ar' | 'en' }) {
  const L = [['', 'بيانات الدفع والاشتراكات', 'Payment details and plans', 'subs'], ['', 'الكوبونات', 'Coupons', 'coupons'], ['', 'البانرات وشريط الإعلانات', 'Banners and ticker', 'banners'], ['', 'الإشعارات', 'Notifications', 'notifications'], ['', 'المستخدمون والصلاحيات', 'Users and permissions', 'staff'], ['', 'الشحن والتوصيل', 'Shipping', 'shipping']] as const;
  return <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16 }}>
    <b style={{ fontSize: 17 }}>{t('إعدادات المنصة', 'Platform settings')}</b>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 10, marginTop: 12 }}>{L.map(([ic, ar, e, k]) => <Link key={k} to={`/${lang}/admin-console/${k}`} style={{ border: `1px solid ${LINE}`, borderRadius: 12, padding: '12px 14px', color: NAVY, textDecoration: 'none', fontWeight: 700, display: 'flex', gap: 10, alignItems: 'center' }}><span style={{ flex: 1 }}>{t(ar, e)}</span><span style={{ color: ORANGE, fontSize: 18 }}>{lang === 'en' ? '›' : '‹'}</span></Link>)}</div>
  </div>;
}
