import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { api, dashboardSlug, type SessionUser } from '../lib/api';

type Lang = 'ar' | 'en';
/** The phone bottom bar of the website: navy glossy bar, always-lit, light sweep, animated icons (see .pt-* in styles.css). */
export function PhoneTabBar({ lang, session, onMenu, unread: up, height = 62 }: { lang: Lang; session: { user: SessionUser } | null; onMenu: () => void; unread?: number; height?: number }) {
  const en = lang === 'en'; const here = useLocation().pathname;
  const [own, setOwn] = useState(0);
  useEffect(() => {
    if (up !== undefined || !session) return;
    const load = () => api<{ count: number }>('/me/unread').then((r) => setOwn(r.count)).catch(() => undefined);
    load(); const iv = window.setInterval(load, 30000); window.addEventListener('exeu-unread', load);
    return () => { window.clearInterval(iv); window.removeEventListener('exeu-unread', load); };
  }, [up, session]);
  const unread = up ?? own;
  const tabs: [string, string, string, string, string][] = [
    ['الرئيسية', 'Home', `/${lang}/home`, 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', 'home'],
    ['الفئات', 'Categories', `/${lang}/categories`, 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z', 'menu'],
    ['طلب عرض', 'RFQ', `/${lang}/rfq`, 'M7 3h8l4 4v14H7zM14 3v5h5M10 13h6M10 17h6', 'rfq'],
    ['الرسائل', 'Messages', `/${lang}/messenger`, 'M4 5h16v11H9l-5 4z', 'messenger'],
    ['حسابي', 'Account', session ? `/${lang}/${dashboardSlug(session.user.role)}` : `/${lang}/welcome`, 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7', 'acct'],
  ];
  const bar = (
    <nav className="pt-bar" data-testid="phone-tabbar" style={{ height: 60, bottom: 'calc(10px + env(safe-area-inset-bottom))', direction: en ? 'ltr' : 'rtl' }}>
      {(() => { const idx = tabs.findIndex(([, , to, , k]) => k === 'home' ? /\/home\/?$/.test(here) : k === 'acct' ? false : to !== '' && here.split('/')[2] === to.split('/')[2]); return <span className="pt-orb" aria-hidden="true" style={{ insetInlineStart: `${idx * 20 + 10}%`, opacity: idx < 0 ? 0 : 1 }} />; })()}
      {tabs.map(([a, e, to, d, k], i) => {
        const on = k === 'home' ? /\/home\/?$/.test(here) : k === 'acct' ? false : to !== '' && here.split('/')[2] === to.split('/')[2];
        const ic = <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ animationDelay: `${i * 0.35}s` }}><path d={d} /></svg>;
        const cls = `pt-tab${on ? ' pt-on' : ''}`;
        return to ? <Link key={k} to={to} className={cls} aria-current={on ? 'page' : undefined}>{ic}{k === 'messenger' && unread > 0 && <span className="pt-badge" role="img" aria-label={`${unread} unread`}>{unread > 9 ? '9+' : unread}</span>}<span>{en ? e : a}</span></Link> : <button key={k} className={cls} onClick={onMenu}>{ic}<span>{en ? e : a}</span></button>;
      })}
    </nav>
  );
  return typeof document === 'undefined' ? bar : createPortal(bar, document.body);
}
