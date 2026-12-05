import { useSiteContent } from './siteContent';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SiteShell, NAVY, ORANGE, INK, MUTED, LINE, type Lang } from './SiteShell';
import { HomeSections } from './HomeSections';
import { CATEGORIES } from './data';
import { getSession } from '../lib/api';
import { useViewportWidth } from '../lib/useViewportWidth';
import DesignPage from '../pages/DesignPage';

const cardS = { background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16 } as const;

function Hero({ lang }: { lang: Lang }) {
  const hero = useSiteContent()?.hero;
  const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const s = getSession(); const [open, setOpen] = useState<string | null>(null);
  const L = (p: string) => `/${lang}/${p}`;
  const tiles: [string, string, string, string, string][] = [
    ['طلب عروض أسعار', 'Request quotes', 'طلب واحد وعروض كثيرة', 'One request, many offers', 'rfq'],
    ['الأعلى تقييمًا', 'Top ranking', 'الأكثر مبيعًا في كل فئة', 'Best sellers per category', 'top-ranking'],
    ['تخصيص سريع', 'Fast customization', 'شعارك وتغليفك', 'Your logo and packaging', 'fast-customization'],
    ['ضمان التجارة', 'Trade Assurance', 'حماية الدفع حتى التسليم', 'Payment protected until delivery', 'trade-assurance'],
  ];
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(210px,1fr) minmax(0,3fr) minmax(240px,1.1fr)', gap: 16, marginTop: 16, alignItems: 'stretch' }}>
        <div style={{ ...cardS, padding: '8px 0' }} onMouseLeave={() => setOpen(null)}>
          {CATEGORIES.map((c) => (
            <div key={c.slug} style={{ position: 'relative' }}>
              <Link to={`/${lang}/category/${c.slug}`} onMouseEnter={() => setOpen(c.slug)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 16px', color: INK, textDecoration: 'none', fontWeight: 700, fontSize: 14.5, background: open === c.slug ? '#FFF3EC' : 'transparent' }}><span>{en ? c.en : c.ar}</span><span style={{ color: MUTED }}>{en ? '›' : '‹'}</span></Link>
              {open === c.slug && <div style={{ position: 'absolute', top: 0, [en ? 'left' : 'right']: '100%', zIndex: 20, ...cardS, padding: 12, minWidth: 190, boxShadow: '0 8px 24px rgba(0,0,0,.12)' }}>{c.subs.map((sb) => <Link key={sb.en} to={`/${lang}/category/${c.slug}`} style={{ display: 'block', padding: '6px 8px', color: INK, textDecoration: 'none', fontSize: 14 }}>{en ? sb.en : sb.ar}</Link>)}</div>}
            </div>
          ))}
        </div>
        <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', minHeight: 400, background: NAVY, color: '#fff', display: 'flex', alignItems: 'center' }}>
          {hero?.mode === 'image' && hero.imageUrl ? <img alt="" src={hero.imageUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /> : <video key={hero?.videoUrl} src={hero?.mode === 'video' && hero.videoUrl ? hero.videoUrl : '/media/hero.mp4'} poster={hero?.posterUrl || '/media/poster.jpg'} autoPlay muted loop playsInline preload="auto" disablePictureInPicture controlsList="nodownload noplaybackrate" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} />}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg,rgba(10,50,112,.35),rgba(10,50,112,.8))' }} />
          <div style={{ position: 'relative', padding: '32px clamp(24px,4vw,64px)', maxWidth: 640, textAlign: 'start' }}>
            <span style={{ display: 'inline-block', background: '#E3BC5B', color: NAVY, fontWeight: 800, fontSize: 13, padding: '5px 14px', borderRadius: 999 }}>{t('من مصر إلى العالم', 'From Egypt to the world')}</span>
            <h1 style={{ margin: '16px 0 10px', fontSize: 'clamp(28px,2.6vw,42px)', lineHeight: 1.35, background: 'none', animation: 'none', padding: 0, color: '#fff' }}>{t(hero?.titleAr || 'استورد مباشرة من مصانع مصرية موثّقة', hero?.titleEn || 'Import directly from verified Egyptian factories')}</h1>
            <p style={{ margin: '0 0 22px', fontSize: 16, opacity: 0.9 }}>{t(hero?.subAr || 'قارن العروض وتواصل مع الموردين وادفع بأمان مع ضمان التجارة', hero?.subEn || 'Compare offers, talk to suppliers and pay safely with Trade Assurance')}</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to={(hero?.btn1Link || `/${lang}/rfq`).replace(/^\/(ar|en)\//, `/${lang}/`)} style={{ background: ORANGE, color: '#fff', padding: '12px 26px', borderRadius: 10, fontWeight: 800, textDecoration: 'none' }}>{t(hero?.btn1Ar || 'اطلب عرض سعر', hero?.btn1En || 'Request a quote')}</Link>
              <Link to={(hero?.btn2Link || `/${lang}/products`).replace(/^\/(ar|en)\//, `/${lang}/`)} style={{ background: '#fff', color: NAVY, padding: '12px 26px', borderRadius: 10, fontWeight: 800, textDecoration: 'none' }}>{t(hero?.btn2Ar || 'تصفح الموردين', hero?.btn2En || 'Browse suppliers')}</Link>
            </div>
          </div>
        </div>
        <div style={{ ...cardS, padding: 18, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'stretch' }}>
          <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 17, color: INK }}>{s ? s.user.fullName : t('أهلًا بك في إكسيو', 'Welcome to Exeu')}</div>
          {!s && <><Link to={L('sign-in')} style={{ background: ORANGE, color: '#fff', textAlign: 'center', padding: '11px 0', borderRadius: 999, fontWeight: 800, textDecoration: 'none' }}>{t('تسجيل الدخول', 'Sign in')}</Link>
          <Link to={L('sign-in')} style={{ border: `2px solid ${NAVY}`, color: NAVY, textAlign: 'center', padding: '9px 0', borderRadius: 999, fontWeight: 800, textDecoration: 'none' }}>{t('انضم مجانًا', 'Join free')}</Link></>}
          {[['ضمان التجارة', 'Trade Assurance', 'ادفع بأمان واستلم طلبك', 'Pay safely, receive your order'], ['موثّق وفراجع', 'Verified and audited', 'مصانع تم فحصها ميدانيًا', 'Factories inspected on site'], ['عروض خلال 24 ساعة', 'Offers within 24h', 'اطلب مرة واحدة', 'Request once']].map(([a, e, sa, se]) => <div key={e} style={{ borderTop: `1px solid ${LINE}`, paddingTop: 10 }}><div style={{ fontWeight: 800, fontSize: 14 }}>{en ? e : a}</div><div style={{ color: MUTED, fontSize: 12.5 }}>{en ? se : sa}</div></div>)}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 16, marginTop: 16 }}>
        {tiles.map(([a, e, sa, se, to]) => <Link key={to} to={L(to)} style={{ ...cardS, padding: '16px 18px', textDecoration: 'none', color: INK, display: 'block' }}><div style={{ fontWeight: 800, fontSize: 16 }}>{en ? e : a}</div><div style={{ color: MUTED, fontSize: 13, marginTop: 4 }}>{en ? se : sa}</div></Link>)}
      </div>
    </>
  );
}

export default function HomeRoute() {
  const { lang: lp } = useParams(); const lang: Lang = lp === 'en' ? 'en' : 'ar'; const w = useViewportWidth();
  if (w < 1024) return <DesignPage />;
  return (
    <SiteShell lang={lang} active="home">
      <div style={{ width: '96%', margin: '0 auto', paddingBottom: 24 }}>
        <Hero lang={lang} />
        <div style={{ marginTop: 24 }}><HomeSections lang={lang} w={Math.round(w * 0.96)} top={0} flow /></div>
      </div>
    </SiteShell>
  );
}
