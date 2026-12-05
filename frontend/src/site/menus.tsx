import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSession, setSession } from '../lib/api';
import { CATEGORIES, SUPPLIERS, catUrl, catSrc } from './data';
import { useSiteDesign, applyLinkCfg, usePagesIndex, customDefs, pageGone, ARTICLES_NAV } from './siteContent';

type Lang = 'ar' | 'en';
const PAGES: [string, string, string][] = [
  ['الرئيسية', 'Home', 'home'], ['كل المنتجات', 'All products', 'products'], ['الموردون', 'Suppliers', 'supplier-search'], ['اطلب عرض سعر', 'Request a quote', 'rfq'], ['الأعلى تصنيفًا', 'Top ranking', 'top-ranking'],
  ['تخصيص سريع', 'Fast customization', 'fast-customization'], ['ضمان التجارة', 'Trade Assurance', 'trade-assurance'], ['الطلبات والتتبع', 'Orders & tracking', 'orders-tracking'], ['السلة', 'Cart', 'shopping-cart'],
  ['الرسائل', 'Messages', 'messenger'], ['من نحن', 'About us', 'about'], ['تواصل معنا', 'Contact us', 'contact'], ARTICLES_NAV, ['مركز المساعدة', 'Help Center', 'help-center'],
];

/** Pages shown first in every menu, most important first. */
const IMPORTANT: [string, string, string][] = [['الرئيسية', 'Home', 'home'], ['من نحن', 'About us', 'about'], ['تواصل معنا', 'Contact us', 'contact'], ['الباقات', 'Plans', 'sell-plans'], ['الخدمات', 'Services', 'category/services'], ['سياسة الشحن والتوصيل', 'Shipping & delivery', 'shipping'], ['سياسة الخصوصية', 'Privacy policy', 'privacy']];

/** Mobile / tablet drawer (Amazon style): tap a category to drill into its sub-categories. */
export function SiteMenu({ onClose, lang, slug: cur }: { onClose: () => void; lang: Lang; slug: string }) {
  const en = lang === 'en';
  const navigate = useNavigate();
  const session = getSession();
  const role = session?.user.role;
  const [sub, setSub] = useState<number | null>(null);
  const [svc, setSvc] = useState(false);
  const sd = useSiteDesign();
  const pg = usePagesIndex();
  const menuCfg = (prefix: string) => sd?.menuLinks?.filter((c) => c.id.startsWith(prefix)).map((c) => ({ id: c.id.slice(prefix.length), visible: c.visible }));
  const topItems = applyLinkCfg(IMPORTANT, menuCfg('top:')).filter(([, , sl]) => !pageGone(pg, sl));
  const progItems = applyLinkCfg([...PAGES, ...customDefs(pg, 'menu')], menuCfg('prog:')).filter(([, , sl]) => !pageGone(pg, sl) && !['home', 'about', 'contact'].includes(sl));
  const [shown, setShown] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShown(true), 10); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => { clearTimeout(t); window.removeEventListener('keydown', k); }; }, [onClose]);
  const dash = role === 'Supplier' ? 'supplier-dashboard' : role === 'Admin' ? 'admin-dashboard' : 'buyer-dashboard';
  const goTo = (url: string) => { onClose(); navigate(url); };
  const dir = en ? 'ltr' : 'rtl';
  const side = en ? 'left' : 'right';
  const chev = en ? '›' : '‹';
  const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', boxSizing: 'border-box', padding: '13px 24px', fontSize: 15, color: '#0A2A5E', background: 'none', border: 0, textAlign: en ? 'left' : 'right', fontFamily: 'inherit', cursor: 'pointer', textDecoration: 'none' };
  const head: React.CSSProperties = { padding: '16px 24px 6px', fontSize: 17, fontWeight: 800, color: '#0F2A47' };
  const hr = <div style={{ height: 1, background: '#E6EAF0', margin: '8px 0' }} />;
  const A = (t: string, url: string, st: React.CSSProperties = {}) => <a key={url + t} href={url} onClick={(e) => { e.preventDefault(); goTo(url); }} className="sm-row" style={{ ...row, ...st }}>{t}</a>;
  const c = sub === null ? null : CATEGORIES[sub];
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: shown ? 'rgba(15,28,46,.7)' : 'rgba(15,28,46,0)', transition: 'background .25s', zIndex: 1000, direction: dir }}>
      <style>{'.sm-row{transition:background .12s}.sm-row:hover{background:rgba(192,146,43,.22)!important}'}</style>
      <button aria-label={en ? 'Close' : 'إغلاق'} onClick={onClose} style={{ position: 'absolute', top: 14, [side]: 'min(86vw, 365px)', margin: '0 14px', border: 0, background: 'none', color: '#fff', fontSize: 34, lineHeight: 1, cursor: 'pointer' }}>×</button>
      <nav onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', top: 0, [side]: 0, bottom: 0, width: 'min(86vw, 365px)', background: '#FFFFFF', overflowY: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch', height: '100dvh', maxHeight: '100%', fontFamily: 'Cairo, Inter, sans-serif', transform: shown ? 'none' : `translateX(${en ? '-100%' : '100%'})`, transition: 'transform .25s ease-out' }}>
        <div style={{ background: '#0B2F62', padding: '18px 24px 10px', display: 'flex', justifyContent: 'center', borderBottom: '3px solid #C0922B' }}><img src="/img/footer-logo-5.png" alt="Exeu" style={{ height: 90, width: 'auto', maxWidth: '80%', objectFit: 'contain' }} /></div>
        <div style={{ background: '#0B2F62', color: '#fff', padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 12, fontSize: 18, fontWeight: 800 }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>
          {session ? (en ? `Hello, ${session.user.fullName.split(' ')[0]}` : `أهلاً، ${session.user.fullName.split(' ')[0]}`) : <a href={`/${lang}/sign-in`} onClick={(e) => { e.preventDefault(); goTo(`/${lang}/sign-in`); }} style={{ color: '#fff', textDecoration: 'none' }}>{en ? 'Hello, sign in' : 'أهلاً، سجّل دخولك'}</a>}
        </div>
        {c === null ? (
          <div>
            
            {topItems.filter(([, , sl]) => sl !== 'category/services').slice(0, 3).map(([a, e, sl]) => A(en ? e : a, `/${lang}/${sl}`, { fontWeight: 700 }))}
            <button className="sm-row" onClick={() => setSvc((v) => !v)} aria-expanded={svc} style={{ ...row, fontWeight: 700 }}><span>{en ? 'Services' : 'الخدمات'}</span><span style={{ color: '#8A97AB', fontSize: 14 }}>{svc ? '▴' : '▾'}</span></button>
            {svc && <div style={{ background: '#F3E6C6' }}>
              {A(en ? 'All services' : 'كل الخدمات', `/${lang}/category/services`, { color: '#C0922B', fontWeight: 700, paddingInlineStart: 40 })}
              {CATEGORIES.find((k) => k.slug === 'services')!.subs.map((x) => A(en ? x.en : x.ar, catUrl(lang, 'services', en ? x.qEn : x.qAr), { paddingInlineStart: 40, fontSize: 14 }))}
            </div>}
            {topItems.filter(([, , sl]) => sl !== 'category/services').slice(3).map(([a, e, sl]) => A(en ? e : a, `/${lang}/${sl}`, { fontWeight: 700 }))}
            {hr}
            {session ? <>
              <div style={head}>{en ? 'My account' : 'حسابي'}</div>
              {A(en ? 'Dashboard' : 'لوحة التحكم', `/${lang}/${dash}`, { fontWeight: 700 })}
              {A(en ? 'My orders' : 'طلباتي', `/${lang}/orders-details`)}
              {A(en ? 'Favorites' : 'المفضلة', `/${lang}/favorites`)}
              {A(en ? 'Messages' : 'الرسائل', `/${lang}/messenger`)}
            </> : <>
              <div style={head}>{en ? 'My account' : 'حسابي'}</div>
              {A(en ? 'Sign in' : 'تسجيل الدخول', `/${lang}/welcome`, { fontWeight: 700 })}
              {A(en ? 'Create account' : 'إنشاء حساب جديد', `/${lang}/sign-in?signup=buyer`)}
              {A(en ? 'Favorites' : 'المفضلة', `/${lang}/favorites`)}
            </>}
            {hr}
            <div style={head}>{en ? 'Shop by category' : 'تسوّق حسب الفئة'}</div>
            {CATEGORIES.map((k, i) => k.slug === 'services' ? null : <button key={k.slug} className="sm-row" onClick={() => setSub(i)} style={row}><span>{en ? k.en : k.ar}</span><span style={{ color: '#8A97AB', fontSize: 20 }}>{chev}</span></button>)}
            {A(en ? 'See all categories' : 'عرض كل الفئات', `/${lang}/categories`, { color: '#C0922B', fontWeight: 700 })}
            {hr}
            <div style={head}>{en ? 'Programs & features' : 'البرامج والمزايا'}</div>
            {progItems.filter(([, , sl]) => sl !== 'help-center').map(([a, e, sl]) => A(en ? e : a, `/${lang}/${sl}`, { fontWeight: sl === 'rfq' ? 700 : 500, color: sl === 'rfq' ? '#C0922B' : '#0A2A5E' }))}
            {hr}
            <div style={head}>{en ? 'Help & settings' : 'المساعدة والإعدادات'}</div>
            {A(en ? 'Help Center' : 'مركز المساعدة', `/${lang}/help-center`)}
            {A(en ? 'Return policy' : 'سياسة الارتجاع', `/${lang}/returns`)}
            {A(en ? 'Terms of use' : 'شروط الاستخدام', `/${lang}/terms`)}
            {hr}
            <div style={{ padding: '6px 20px 4px' }}>
              <div dir="ltr" style={{ display: 'flex', gap: 10 }}>
                {([['ar', 'العربية'], ['en', 'English']] as const).map(([k, n]) => <a key={k} href={`/${k}/${cur}`} style={{ flex: 1, textAlign: 'center', textDecoration: 'none', padding: '12px 0', borderRadius: 14, fontWeight: 800, fontSize: 16, fontFamily: 'inherit', border: '2px solid ' + (lang === k ? '#C0922B' : '#0B2F62'), background: lang === k ? 'linear-gradient(135deg,#C0922B,#D9B35A)' : '#fff', color: lang === k ? '#fff' : '#0B2F62', boxShadow: lang === k ? '0 6px 14px rgba(192,146,43,.4)' : 'none' }}>{n}</a>)}
              </div>
              {session && <button onClick={() => { setSession(null); onClose(); navigate(`/${lang}/welcome`); }} style={{ width: '100%', marginTop: 12, border: 0, borderRadius: 14, padding: '14px 16px', background: 'linear-gradient(135deg,#0B2F62,#1B54A8)', color: '#fff', fontWeight: 800, fontSize: 16, fontFamily: 'inherit', cursor: 'pointer', borderBottom: '3px solid #C0922B' }}>{en ? 'Log out' : 'تسجيل خروج'}</button>}
            </div>
            <div style={{ height: 24 }} />
          </div>
        ) : (
          <div>
            <button className="sm-row" onClick={() => setSub(null)} style={{ ...row, fontWeight: 700, borderBottom: '1px solid #E6EAF0' }}><span>{en ? '‹ Main menu' : 'القائمة الرئيسية ›'}</span></button>
            <div style={head}>{en ? c.en : c.ar}</div>
            {A(en ? `All in ${c.en}` : `كل ${c.ar}`, catUrl(lang, c.slug), { color: '#C0922B', fontWeight: 700 })}
            {c.subs.map((x) => A(en ? x.en : x.ar, catUrl(lang, c.slug, en ? x.qEn : x.qAr)))}
          </div>
        )}
      </nav>
    </div>
  );
}

/** Desktop mega menu (Noon style): category bar, columns of links, promo image and top suppliers. */
export function MegaMenu({ onClose, lang, top = 164 }: { onClose: () => void; lang: Lang; top?: number }) {
  const en = lang === 'en';
  const navigate = useNavigate();
  const [cur, setCur] = useState(0);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  const c = CATEGORIES[cur];
  const L = (url: string, children: React.ReactNode, st: React.CSSProperties = {}) => <a href={url} onClick={(e) => { e.preventDefault(); onClose(); navigate(url); }} className="mg-l" style={{ textDecoration: 'none', ...st }}>{children}</a>;
  const colH: React.CSSProperties = { fontSize: 16, fontWeight: 800, color: '#0F2A47', marginBottom: 14, paddingBottom: 8, borderBottom: '3px solid #C0922B', width: 'fit-content' };
  const item: React.CSSProperties = { marginBottom: 10, fontSize: 13.5, color: '#4A5A70' };
  const base = `/${lang}/category/${c.slug}`;
  return (
    <div onClick={onClose} style={{ position: 'fixed', left: 0, right: 0, bottom: 0, top, background: 'rgba(192,146,43,.28)', zIndex: 1000, direction: en ? 'ltr' : 'rtl', fontFamily: 'Cairo, Inter, sans-serif' }}>
      <style>{'.mg-l{color:#0A2A5E}.mg-l:hover{color:#C0922B!important;text-decoration:underline!important}.mg-t:hover{color:#C0922B!important;background:#FFD9BD!important}.mg-l{padding:2px 6px;margin:-2px -6px;border-radius:6px}.mg-l:hover{background:rgba(192,146,43,.2)}'}</style>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#FDEBDD', borderBottom: '1px solid #E6EAF0', boxShadow: '0 12px 24px rgba(10,50,112,.12)' }}>
        <div style={{ background: 'linear-gradient(120deg,#0B2F62,#164a7e)', color: '#fff', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div><div style={{ fontSize: 22, fontWeight: 800 }}>{en ? 'All categories' : 'كل الفئات'}</div><div style={{ fontSize: 13, color: '#C9D8EC' }}>{en ? 'Pick a category to see its sub-categories and top suppliers.' : 'اختر فئة لتشاهد فئاتها الفرعية وأفضل الموردين.'}</div></div>
          <a href={`/${lang}/categories`} onClick={(e) => { e.preventDefault(); onClose(); navigate(`/${lang}/categories`); }} style={{ background: '#C0922B', color: '#fff', borderRadius: 999, padding: '9px 20px', fontWeight: 800, fontSize: 14, textDecoration: 'none', whiteSpace: 'nowrap' }}>{en ? 'See all categories ›' : 'عرض كل الفئات ›'}</a>
        </div>
        <div className="fade-x" style={{ display: 'flex', gap: 8, padding: '12px 32px', borderBottom: '1px solid #E6EAF0', overflowX: 'auto', background: '#F3E6C6' }}>
          {CATEGORIES.map((k, i) => (
            <button key={k.slug} className="mg-t" onClick={() => setCur(i)} style={{ border: i === cur ? '1px solid #C0922B' : '1px solid #F5C6A8', background: i === cur ? 'linear-gradient(135deg,#E3BC5B,#C0922B)' : '#FFF3EA', padding: '5px 16px 5px 6px', borderRadius: 999, fontSize: 14.5, fontWeight: 800, color: i === cur ? '#fff' : '#0F2A47', whiteSpace: 'nowrap', cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 8, flex: '0 0 auto', boxShadow: i === cur ? '0 4px 10px rgba(192,146,43,.35)' : 'inset 0 -3px 0 #C0922B' }}><img alt="" src={catSrc(k.img)} width={28} height={28} style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #fff' }} />{en ? k.en : k.ar}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 36, padding: '24px 32px 12px', alignItems: 'flex-start' }}>
          <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 28 }}>
            <div>
              <div style={colH}>{en ? 'Sub-categories' : 'الفئات الفرعية'}</div>
              {c.subs.map((x) => <div key={x.ar} style={item}>{L(catUrl(lang, c.slug, en ? x.qEn : x.qAr), en ? x.en : x.ar)}</div>)}
              <div style={item}>{L(catUrl(lang, c.slug), en ? `All ${c.en}` : `كل ${c.ar}`, { color: '#C0922B', fontWeight: 700 })}</div>
            </div>
            <div>
              <div style={colH}>{en ? 'Browse by' : 'تصفّح حسب'}</div>
              <div style={item}>{L(`${base}?sort=sold`, en ? 'Best sellers' : 'الأكثر مبيعًا')}</div>
              <div style={item}>{L(`${base}?sort=new`, en ? 'New arrivals' : 'وصل حديثًا')}</div>
              <div style={item}>{L(`${base}?sort=price`, en ? 'Lowest price' : 'الأقل سعرًا')}</div>
              <div style={item}>{L(`${base}?verified=1`, en ? 'Verified suppliers' : 'موردون موثقون')}</div>
            </div>
            <div>
              <div style={colH}>{en ? 'Services' : 'خدمات'}</div>
              <div style={item}>{L(`/${lang}/rfq`, en ? 'Request for quotation' : 'طلب عروض أسعار')}</div>
              <div style={item}>{L(`/${lang}/trade-assurance`, en ? 'Trade Assurance' : 'ضمان التجارة')}</div>
              <div style={item}>{L(`/${lang}/fast-customization`, en ? 'Fast customization' : 'تخصيص سريع')}</div>
              <div style={item}>{L(`/${lang}/top-ranking`, en ? 'Top ranking' : 'الأعلى تصنيفًا')}</div>
              <div style={item}>{L(`/${lang}/image-search`, en ? 'Search by image' : 'البحث بالصورة')}</div>
              <div style={item}>{L(`/${lang}/ai-mode`, en ? 'Exeu AI' : 'Exeu AI')}</div>
            </div>
            <div>
              <div style={colH}>{en ? 'Top suppliers' : 'أفضل الموردين'}</div>
              {SUPPLIERS.slice(0, 5).map(([a, e]) => <div key={a} style={item}>{L(`/${lang}/supplier-search`, en ? e : a)}</div>)}
            </div>
          </div>
          <div style={{ width: 280, flex: 'none', position: 'relative', borderRadius: 14, overflow: 'hidden', height: 250 }}>
            <img alt="" src={catSrc(c.img)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            <a href={catUrl(lang, c.slug)} onClick={(e) => { e.preventDefault(); onClose(); navigate(catUrl(lang, c.slug)); }} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '30px 16px 14px', background: 'linear-gradient(transparent, rgba(10,50,112,.9))', color: '#fff', fontWeight: 800, fontSize: 16, textDecoration: 'none' }}>{en ? `Browse ${c.en}` : `تصفّح ${c.ar}`}</a>
          </div>
        </div>
        <div style={{ padding: '6px 32px 14px', borderTop: '1px solid #E6EAF0', display: 'flex', gap: 22, flexWrap: 'wrap', alignItems: 'center', fontSize: 13 }}>

          {([['من نحن', 'About us', 'about'], ['تواصل معنا', 'Contact us', 'contact'], ['الخدمات', 'Services', 'category/services'], ['سياسة الشحن والتوصيل', 'Shipping & delivery', 'shipping'], ['سياسة الخصوصية', 'Privacy policy', 'privacy'], ['سياسة الارتجاع', 'Return policy', 'returns'], ['الرئيسية', 'Home', 'home']] as const).map(([a, e, sl]) => <span key={sl}>{L(`/${lang}/${sl}`, en ? e : a)}</span>)}
          <a href={location.pathname.replace(/^\/(ar|en)/, en ? '/ar' : '/en')} style={{ marginInlineStart: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, color: '#C0922B', fontWeight: 700, textDecoration: 'none' }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18" /></svg>{en ? 'العربية' : 'English'}</a>
        </div>
        <div style={{ padding: '4px 32px 18px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#6B7A90', margin: '4px 0 8px' }}>{en ? 'Popular in this category' : 'الأكثر طلبًا في هذه الفئة'}</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {c.subs.map((x) => L(catUrl(lang, c.slug, en ? x.qEn : x.qAr), en ? x.en : x.ar, { border: '1px solid #E6EAF0', borderRadius: 999, padding: '7px 16px', fontSize: 13, fontWeight: 700, background: '#F7F9FC' }))}
          </div>
        </div>
      </div>
    </div>
  );
}
