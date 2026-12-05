import { UserBell } from './UserBell';
import { useEffect, useState } from 'react';
import { Ticker } from './Ticker';
import { CamPill } from './CamSheet';
import { CatStrip } from './CatStrip';
import { ServicesBar } from './ServicesBar';
import { useHeadingUnderlines } from './Motion';
import { Link, useNavigate } from 'react-router-dom';
import { api, getSession, setSession, dashboardSlug } from '../lib/api';
import { useViewportWidth } from '../lib/useViewportWidth';
import { MegaMenu, SiteMenu } from './menus';
import { useFavs } from './favs';
import { useSiteDesign, applyLinkCfg, usePagesIndex, customDefs, pageGone, ARTICLES_NAV } from './siteContent';

import { PhoneTabBar } from './PhoneTabBar';
export type Lang = 'ar' | 'en';
export const NAVY = '#0B2F62', ORANGE = '#C0922B', INK = '#0A2A5E', MUTED = '#6B7A90', LINE = '#E6EAF0', BG = '#F4F6F9';

const FOOT: { ar: string; en: string; links: [string, string, string][] }[] = [
  { ar: 'الشركة', en: 'Company', links: [['الرئيسية', 'Home', 'home'], ['من نحن', 'About us', 'about'], ['تواصل معنا', 'Contact us', 'contact'], ARTICLES_NAV, ['الخدمات', 'Services', 'category/services'], ['البحث بالصورة', 'Search by image', 'image-search']] },
  { ar: 'للمشترين', en: 'For buyers', links: [['الفئات', 'Categories', 'categories'], ['تصفح المنتجات', 'Browse products', 'products'], ['الموردون', 'Suppliers', 'region-suppliers'], ['طلب عروض أسعار', 'Request for quotation', 'rfq'], ['ضمان التجارة', 'Trade Assurance', 'trade-assurance'], ['تتبع الطلبات', 'Track orders', 'orders-tracking']] },
  { ar: 'للموردين', en: 'For suppliers', links: [['كن موردًا', 'Become a supplier', 'become-supplier'], ['بِع على إكسيو', 'Sell on Exeu', 'sell-plans'], ['الباقات والأسعار', 'Plans & pricing', 'sell-plans'], ['التوثيق والمراجعة', 'Verification & review', 'verification'], ['لوحة المورد', 'Supplier dashboard', 'supplier-dashboard']] },
  { ar: 'الدعم', en: 'Support', links: [['مركز المساعدة', 'Help Center', 'help-center'], ['الإبلاغ عن إساءة', 'Report abuse', 'report-abuse']] },
  { ar: 'السياسات', en: 'Legal & policies', links: [['سياسة الخصوصية', 'Privacy policy', 'privacy'], ['سياسة الشحن', 'Shipping policy', 'shipping'], ['الاسترداد والإرجاع', 'Returns & refunds', 'returns'], ['الشروط والأحكام', 'Terms & conditions', 'terms']] },
];

export function SiteShell({ lang, children, active }: { lang: Lang; children: React.ReactNode; active?: string }) {
  const en = lang === 'en';
  const w = useViewportWidth();
  const mob = w < 760;
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const session = getSession();
  const [unread, setUnread] = useState(0);
  const sd = useSiteDesign();
  const pg = usePagesIndex();
  const footOrder = applyLinkCfg(FOOT.map((c, i) => [c.ar, c.en, 'col' + i] as [string, string, string]), sd?.footerCols).map((x) => Number(x[2].slice(3)));
  const footHidden = new Set(sd?.footerHidden ?? []);
  useEffect(() => {
    if (!session) { setUnread(0); return; }
    const load = () => api<{ count: number }>('/me/unread').then((r) => setUnread(r.count)).catch(() => undefined);
    load(); const iv = window.setInterval(load, 30000); window.addEventListener('exeu-unread', load);
    return () => { window.clearInterval(iv); window.removeEventListener('exeu-unread', load); };
  }, [!!session]);
  useHeadingUnderlines(lang + (typeof location !== 'undefined' ? location.pathname : ''));
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = en ? 'ltr' : 'rtl'; window.scrollTo(0, 0); }, [lang, en, active]);
  const search = (e: React.FormEvent) => { e.preventDefault(); nav(`/${lang}/products${q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''}`); };
  const other = `/${en ? 'ar' : 'en'}${window.location.pathname.replace(/^\/(ar|en)/, '')}${window.location.search}`;
  const icon = (d: string) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
  const IconLink = ({ to, d, label }: { to: string; d: string; label: string }) => <Link to={to} data-site="1" aria-label={label} title={label} style={{ display: 'flex', padding: 6 }}>{icon(d)}</Link>;
  const navItems: [string, string, string][] = [['ضمان التجارة', 'Trade Assurance', 'trade-assurance'], ['جاهز للشحن', 'Ready to ship', 'products'], ['تخصيص سريع', 'Fast customization', 'fast-customization'], ['الأعلى تقييمًا', 'Top ranking', 'top-ranking'], ['الخدمات', 'Services', 'category/services'], ['طلب عروض أسعار', 'Request for quotation', 'rfq'], ['Exeu AI', 'Exeu AI', 'ai-mode'], ['الباقات', 'Plans', 'sell-plans']];
  return (
    <div style={{ direction: en ? 'ltr' : 'rtl', fontFamily: 'Cairo, Inter, sans-serif', color: INK, background: '#fff', minHeight: '100vh' }}>
      <Ticker lang={lang} />
      {!mob && <div style={{ background: NAVY, color: '#fff', fontSize: 12, padding: mob ? '6px 14px' : '7px 24px', display: 'flex', justifyContent: 'space-between', whiteSpace: 'nowrap', overflow: 'hidden' }}>
        <span style={{ display: 'flex', gap: mob ? 14 : 16, width: mob ? '100%' : undefined, justifyContent: mob ? 'space-between' : undefined }}><Link to={`/${lang}/help-center`} style={{ color: '#fff' }}>{en ? 'Help Center' : 'مركز المساعدة'}</Link><Link to={`/${lang}/become-supplier`} style={{ color: '#fff' }}>{en ? 'Become a supplier' : 'كن موردًا'}</Link><a href={other} style={{ color: '#fff', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="#fff"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2z" /></svg>{en ? 'العربية' : 'English'}<svg width="10" height="10" viewBox="0 0 24 24" fill="#fff"><path d="M4 8l8 9 8-9z" /></svg></a></span>
      </div>}
      {mob && <>
        <div style={{ position: 'sticky', top: 0, zIndex: 30, background: '#fff' }}>
          <div style={{ height: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 14px', borderBottom: `1px solid ${LINE}` }}>
            <button aria-label="menu" onClick={() => setMenu(true)} style={{ border: 0, background: 'none', padding: 4, cursor: 'pointer' }}>{icon('M3 6h18M3 12h18M3 18h18')}</button>
            <Link to={`/${lang}/home`}><img alt="EeEu" src="/img/footer-logo-5.png" style={{ height: 72, display: 'block' }} /></Link>
            <div style={{ display: 'flex', gap: 2 }}><IconLink to={`/${lang}/shopping-cart`} label={en ? 'Cart' : 'السلة'} d="M3 4h2l2.4 11h10.2L20 7H6.2M9 20a1 1 0 1 0 0-.01M17 20a1 1 0 1 0 0-.01" /><FavIcon lang={lang} icon={icon} /><UserBell inline /><IconLink to={`/${lang}/messenger`} label={en ? 'Messages' : 'الرسائل'} d="M4 5h16v11H9l-5 4z" /></div>
          </div>
          <form onSubmit={search} style={{ background: 'linear-gradient(180deg,#FFF3E8,#fff)', padding: '10px 12px 12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#fff', border: '2.5px solid #C0922B', borderRadius: 999, height: 54, padding: '0 6px', boxShadow: '0 6px 18px rgba(192,146,43,.28)' }}>
              <CamPill lang={lang} height={38} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={en ? 'Search products or suppliers' : 'ابحث عن منتج أو مورد'} style={{ flex: 1, border: 0, background: 'none', outline: 'none', fontFamily: 'inherit', fontSize: 16, fontWeight: 600, color: INK, minWidth: 0, padding: '0 6px' }} />
              <button type="button" aria-label={en ? 'Voice search' : 'بحث صوتي'} onClick={() => { const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition; if (!SR) return; const r = new SR(); r.lang = en ? 'en-US' : 'ar-EG'; r.onresult = (ev: any) => setQ(ev.results[0][0].transcript); try { r.start(); } catch { /* already listening */ } }} style={{ border: '1.5px solid #C0922B', background: '#FFF3E8', width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C0922B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg></button>
              <button type="submit" aria-label={en ? 'Search' : 'بحث'} style={{ border: 0, background: '#C0922B', width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 auto' }}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg></button>
            </div>
          </form>
        </div>
      </>}
      <div style={{ position: 'sticky', top: 0, zIndex: 30, background: '#fff' }}>
      {!mob && <header style={{ padding: mob ? '10px 14px' : '12px 32px', display: 'flex', alignItems: 'center', gap: mob ? 10 : 24, borderBottom: `1px solid ${LINE}`, flexWrap: mob ? 'wrap' : 'nowrap' }}>
        {mob && <button aria-label="menu" onClick={() => setMenu(true)} style={{ border: 0, background: 'none', padding: 4, cursor: 'pointer' }}>{icon('M3 6h18M3 12h18M3 18h18')}</button>}
        <Link to={`/${lang}/home`}><img alt="EeEu" src="/img/footer-logo-5.png" style={{ height: mob ? 62 : 64, display: 'block' }} /></Link>
        <form onSubmit={search} style={{ flex: 1, display: 'flex', alignItems: 'center', border: `2px solid ${ORANGE}`, borderRadius: 999, background: '#fff', overflow: 'hidden', minWidth: mob ? 160 : 300, order: mob ? 5 : 0, width: mob ? '100%' : undefined }}>
          <CamPill lang={lang} height={38} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={en ? 'What do you want to import from Egypt today?' : 'ماذا تريد أن تستورد من مصر اليوم؟'} style={{ flex: 1, border: 0, outline: 0, padding: '11px 18px', fontSize: 14, fontFamily: 'inherit', minWidth: 0 }} />
          <button type="button" aria-label={en ? 'Voice search' : 'بحث صوتي'} onClick={() => { const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition; if (!SR) return; const r = new SR(); r.lang = en ? 'en-US' : 'ar-EG'; r.onresult = (ev: any) => setQ(ev.results[0][0].transcript); try { r.start(); } catch { /* noop */ } }} style={{ border: '1.5px solid #C0922B', background: '#fff', width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flex: '0 0 auto', margin: '0 4px' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C0922B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg></button>
          <button type="submit" aria-label={en ? 'Search' : 'بحث'} style={{ border: 0, background: ORANGE, color: '#fff', padding: '12px 22px', cursor: 'pointer', fontWeight: 700, fontFamily: 'inherit' }}>{en ? 'Search' : 'بحث'}</button>
        </form>
        <div style={{ display: 'flex', gap: 4, marginInlineStart: 'auto', alignItems: 'center' }}>
          <IconLink to={`/${lang}/messenger`} label={en ? 'Messages' : 'الرسائل'} d="M4 5h16v11H9l-5 4z" />
          <IconLink to={`/${lang}/orders-tracking`} label={en ? 'Orders' : 'الطلبات'} d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10" />
          <IconLink to={`/${lang}/shopping-cart`} label={en ? 'Cart' : 'السلة'} d="M3 4h2l2.4 11h10.2L20 7H6.2M9 20a1 1 0 1 0 0-.01M17 20a1 1 0 1 0 0-.01" /><FavIcon lang={lang} icon={icon} /><UserBell inline />
          {session ? <>
            <IconLink to={`/${lang}/${dashboardSlug(session.user.role)}`} label={session.user.fullName} d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
            {!mob && <button onClick={() => { setSession(null); nav(`/${lang}/home`); }} style={{ border: 0, background: 'none', color: MUTED, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13 }}>{en ? 'Sign out' : 'خروج'}</button>}
          </> : <>
            <IconLink to={`/${lang}/sign-in`} label={en ? 'Sign in' : 'تسجيل الدخول'} d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
            <IconLink to={`/${lang}/sign-in`} label={en ? 'Create account' : 'إنشاء حساب'} d="M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 21c0-4.4 3.2-7 7-7M18 8v6M15 11h6" />
          </>}
        </div>
      </header>}
      {!mob && <div style={{ borderBottom: `1px solid ${LINE}`, padding: '8px 0' }}><div style={{ width: '96%', margin: '0 auto' }}><ServicesBar lang={lang} onMenu={() => setMenu(true)} /></div></div>}
      </div>
      <CatStrip lang={lang} onMenu={() => setMenu(true)} />
      <main>{children}</main>
      <footer style={{ backgroundImage: 'url(/img/frieze.svg)', backgroundRepeat: 'repeat-x', backgroundSize: 'auto 26px', backgroundPosition: 'top', backgroundColor: NAVY, color: '#fff', marginTop: 48, padding: mob ? '44px 20px 84px' : '44px 64px 20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr 1fr' : '1.3fr repeat(5, 1fr)', gap: 28 }}>
          <div style={{ gridColumn: mob ? '1 / -1' : undefined }}>
            <Link to={`/${lang}/home`} aria-label="Home" style={{ display: 'block', width: '100%', textDecoration: 'none' }}><img alt="Exeu" src="/img/footer-logo-5.png" style={{ height: 92, width: 'auto', maxWidth: '100%', objectFit: 'contain', display: 'block', marginLeft: 'auto', marginRight: 0 }} /><div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, color: '#fff', fontWeight: 800, fontSize: 15 }}><i style={{ width: 22, height: 2, background: '#C0922B', display: 'inline-block' }} />{en ? 'The world of trade in your hands' : 'عالم التجارة بين يديك'}<i style={{ width: 22, height: 2, background: '#C0922B', display: 'inline-block' }} /></div></Link>
            <p style={{ color: '#FFFFFF', fontSize: 13, lineHeight: 1.8, marginTop: 12 }}>{en ? 'Egypt’s B2B export marketplace. Verified factories, safe trade.' : 'منصة مصر للتصدير بين الشركات. مصانع موثّقة وتجارة آمنة.'}</p>
          </div>
          {footOrder.map((ci) => { const c = FOOT[ci]; const links = [...c.links, ...customDefs(pg, ci)].filter(([, , sl]) => !footHidden.has('col' + ci + ':' + sl) && (sl.startsWith('page/') || !pageGone(pg, sl))); return (
            <div key={c.en}>
              <div className="ftitle" style={{ fontWeight: 800, marginBottom: 16, width: 'fit-content' }}>{en ? c.en : c.ar}</div>
              {links.map(([a, e, sl]) => <div key={a + sl} style={{ marginBottom: 9 }}><Link to={`/${lang}/${sl}`} style={{ color: '#FFFFFF', fontSize: 13.5, textDecoration: 'none' }}>{en ? e : a}</Link></div>)}
            </div>
          ); })}
        </div>
        <div style={{ borderTop: '1px solid rgba(255,255,255,.15)', marginTop: 26, paddingTop: 14, fontSize: 12, color: '#F2F6FB' }}>{en ? '© 2026 Exeu. All rights reserved.' : '© 2026 إكسيو. جميع الحقوق محفوظة.'}</div>
      </footer>
      {mob && <PhoneTabBar lang={lang} session={session} unread={unread} onMenu={() => setMenu(true)} />}

      {menu && (w >= 1024 ? <MegaMenu lang={lang} top={mob ? 0 : 150 + 36} onClose={() => setMenu(false)} /> : <SiteMenu lang={lang} slug={active ?? 'home'} onClose={() => setMenu(false)} />)}
    </div>
  );
}

/** Favorites heart with count, next to the cart icon in the site header. */
function FavIcon({ lang, icon }: { lang: Lang; icon: (d: string) => React.ReactNode }) {
  const n = useFavs().length; const en = lang === 'en';
  return <Link to={`/${lang}/favorites`} aria-label={en ? 'Favorites' : 'المفضلة'} title={en ? 'Favorites' : 'المفضلة'} style={{ display: 'flex', padding: 6, position: 'relative' }}>{icon('M12 20.5s-7.5-4.6-9.2-9.2C1.6 8 3.6 4.8 6.9 4.8c1.9 0 3.5 1 5.1 3 1.6-2 3.2-3 5.1-3 3.3 0 5.3 3.2 4.1 6.5-1.7 4.6-9.2 9.2-9.2 9.2z')}{n > 0 && <span style={{ position: 'absolute', top: 0, insetInlineEnd: 0, minWidth: 16, height: 16, padding: '0 4px', boxSizing: 'border-box', borderRadius: 8, background: '#E5392B', color: '#fff', fontSize: 10.5, fontWeight: 800, lineHeight: '16px', textAlign: 'center' }}>{n}</span>}</Link>;
}
