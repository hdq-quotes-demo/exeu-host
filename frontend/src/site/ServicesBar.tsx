import { Link } from 'react-router-dom';
import { ServicesNavItem } from './ServicesNav';
import { useSiteDesign, applyLinkCfg, usePagesIndex, customDefs, pageGone, ARTICLES_NAV } from './siteContent';

type Lang = 'ar' | 'en';
const ORANGE = '#C0922B';
export const NAV_ITEMS: [string, string, string][] = [['ضمان التجارة', 'Trade Assurance', 'trade-assurance'], ['جاهز للشحن', 'Ready to ship', 'products'], ['تخصيص سريع', 'Fast customization', 'fast-customization'], ['الأعلى تقييمًا', 'Top ranking', 'top-ranking'], ['مصانع موثّقة', 'Verified factories', 'supplier-search'], ['طلب عروض أسعار', 'Request for quotation', 'rfq'], ARTICLES_NAV, ['الخدمات', 'Services', 'category/services'], ['بيع على إكسيو', 'Sell on Exeu', 'sell-plans']];
const ICON: Record<string, string> = {
  'trade-assurance': 'M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6zM9 12l2 2 4-4',
  products: 'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7.5 19a1.5 1.5 0 100-.01M17.5 19a1.5 1.5 0 100-.01',
  'fast-customization': 'M13 2L4 14h7l-1 8 9-12h-7z',
  'top-ranking': 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.100L12 17l-5.4 2.9 1-6.100L3.2 9.500l6.1-.9z',
  'supplier-search': 'M3 20V9l6 4V9l6 4V5h6v15zM8 20v-3m4 3v-3m4 3v-3',
  rfq: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  'category/services': 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  'ai-mode': 'M12 3l1.8 5.200L19 10l-5.2 1.800L12 17l-1.8-5.200L5 10l5.2-1.800zM18 16l.8 2.200L21 19l-2.2.8L18 22l-.8-2.200L15 19l2.2-.8z',
  'sell-plans': 'M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9a2.7 2.7 0 005.3 0 2.7 2.7 0 005.4 0A2.7 2.7 0 0020 9M10 20v-5h4v5',
  articles: 'M4 4h16v16H4zM8 8h8M8 12h8M8 16h5',
};
const FALLBACK_ICON = 'M6 3h9l4 4v14H6zM14 3v5h5';
const iconFor = (sl: string) => ICON[sl] ?? FALLBACK_ICON;
const Ic = ({ d, c = 'currentColor' }: { d: string; c?: string }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: '0 0 auto' }}><path d={d} /></svg>;

const CSS = `
.sb-wrap{position:relative;border-radius:16px;overflow:hidden;isolation:isolate;background:linear-gradient(110deg,#071A30 0%,#0B2F62 45%,#123E6B 100%);box-shadow:0 6px 18px rgba(10,50,112,.22), inset 0 0 0 1px rgba(255,255,255,.08)}
.sb-wrap:before,.sb-wrap:after{content:"";position:absolute;z-index:-1;width:46%;height:260%;top:-80%;border-radius:50%;filter:blur(26px);opacity:.34;will-change:transform;pointer-events:none}
.sb-wrap:before{background:radial-gradient(closest-side,#C0922B,transparent);inset-inline-start:-6%;animation:sbA 14s ease-in-out infinite alternate}
.sb-wrap:after{background:radial-gradient(closest-side,#3E8FE0,transparent);inset-inline-end:-6%;opacity:.28;animation:sbB 17s ease-in-out infinite alternate}
@keyframes sbA{from{transform:translate3d(0,0,0)}to{transform:translate3d(90%,0,0)}}
@keyframes sbB{from{transform:translate3d(0,0,0)}to{transform:translate3d(-90%,0,0)}}
[dir=rtl] .sb-wrap:before{animation-name:sbA2}[dir=rtl] .sb-wrap:after{animation-name:sbB2}
@keyframes sbA2{from{transform:translate3d(0,0,0)}to{transform:translate3d(-90%,0,0)}}
@keyframes sbB2{from{transform:translate3d(0,0,0)}to{transform:translate3d(90%,0,0)}}
.sb-row{display:flex;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding:0 20px;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 16px,#000 calc(100% - 16px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 16px,#000 calc(100% - 16px),transparent 100%)}
.sb-row::-webkit-scrollbar{display:none}
.sb-in{display:flex;align-items:center;gap:clamp(3px,.35vw,6px);margin:0 auto;width:max-content;min-width:min-content}
.sb-chip{display:inline-flex;align-items:center;gap:clamp(4px,.5vw,7px);height:34px;padding:0 clamp(6px,.8vw,13px);border-radius:999px;color:#fff;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.16);font-weight:700;font-size:clamp(11.5px,.97vw,13.5px);white-space:nowrap;text-decoration:none;font-family:inherit;cursor:pointer;transition:background .2s,transform .2s,border-color .2s;flex:0 0 auto}
.sb-chip:hover{background:rgba(255,255,255,.2);border-color:rgba(255,255,255,.4);transform:translateY(-1px)}
.sb-chip.hot{background:linear-gradient(135deg,#E3BC5B,#C0922B);border-color:#C0922B;box-shadow:0 4px 12px rgba(192,146,43,.4)}
@media (max-width:1180px) and (min-width:900px){.sb-chip svg{display:none}}
@media (prefers-reduced-motion:reduce){.sb-wrap:before,.sb-wrap:after{animation:none!important}.sb-chip{transition:none}}
`;

/** Services strip under the header: a contained navy bar with a slow glow behind evenly spaced chips. Centers when everything fits, scrolls from the edge when it does not, so nothing is ever cut. */
export function ServicesBar({ lang, onMenu, height = 52 }: { lang: Lang; onMenu: () => void; height?: number }) {
  const en = lang === 'en';
  const pg = usePagesIndex();
  const items = applyLinkCfg([...NAV_ITEMS, ...customDefs(pg, 'header')], useSiteDesign()?.headerLinks).filter(([, , sl]) => !pageGone(pg, sl));
  return (
    <div dir={en ? 'ltr' : 'rtl'} data-testid="services-bar" style={{ fontFamily: 'Cairo, Inter, sans-serif' }}>
      <style>{CSS}</style>
      <div className="sb-wrap" style={{ height }}>
        <div className="sb-row" style={{ height }}>
          <div className="sb-in">
            <button className="sb-chip" onClick={onMenu} style={{ fontFamily: 'inherit' }}><Ic d="M4 6h16M4 12h16M4 18h16" />{en ? 'All categories' : 'كل الفئات'}</button>
            {items.map(([a, e, sl]) => {
              const label = en ? e : a; const hot = sl === 'sell-plans';
              if (sl === 'category/services') return <ServicesNavItem key={sl} lang={lang} label={label} style={{ flex: '0 0 auto' }} chip icon={<Ic d={ICON[sl]} />} />;
              return <Link key={sl} to={`/${lang}/${sl}`} className={'sb-chip' + (hot ? ' hot' : '')}><Ic d={iconFor(sl)} c={hot ? '#fff' : ORANGE} />{label}</Link>;
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
