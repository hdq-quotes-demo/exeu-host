import { Link } from 'react-router-dom';
import { PEOPLE_PHOTO as P } from './peoplePhoto';
type Lang = 'ar' | 'en';
const NAVY = '#0B2F62', ORANGE = '#C0922B';

export function PeopleBanner({ lang, w }: { lang: Lang; w: number }) {
  const ar = lang === 'ar'; const mob = w < 700; const tab = w >= 700 && w < 1000;
  const t = (a: string, e: string) => (ar ? a : e);
  return (
    <div data-testid="people-banner" style={{ height: '100%', borderRadius: 22, overflow: 'hidden', background: `linear-gradient(120deg, ${NAVY}, #164a7e)`, color: '#fff', direction: ar ? 'rtl' : 'ltr', fontFamily: 'Cairo, Inter, sans-serif', display: 'flex', flexDirection: mob ? 'column' : 'row', boxSizing: 'border-box' }}>
      <div style={{ flex: mob ? '0 0 230px' : tab ? '0 0 46%' : '0 0 44%', position: 'relative', minWidth: 0, background: '#0A1A2E' }}>
        <img src={P.src} alt={ar ? P.altAr : P.altEn} loading="lazy" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: mob ? P.focalPhone : P.focalDesktop, display: 'block' }} />
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: mob ? 'linear-gradient(180deg,transparent 60%,rgba(10,50,112,.85))' : `linear-gradient(${ar ? 270 : 90}deg,transparent 65%,rgba(10,50,112,.9))` }} />
        <div aria-hidden="true" style={{ position: 'absolute', bottom: 0, insetInlineStart: 0, width: 90, height: 5, background: ORANGE }} />
      </div>
      <div style={{ flex: 1, minWidth: 0, padding: mob ? '18px 20px 20px' : tab ? '24px 28px' : '0 56px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <span style={{ alignSelf: 'flex-start', background: 'rgba(192,146,43,.2)', color: '#FFC9A8', border: '1px solid rgba(192,146,43,.5)', borderRadius: 99, padding: '3px 12px', fontSize: 13, fontWeight: 700 }}>{t('ناس حقيقية، شغل حقيقي', 'Real people, real work')}</span>
        <h2 style={{ margin: '10px 0 8px', fontSize: mob ? 22 : tab ? 25 : 32, lineHeight: 1.4, fontWeight: 800, color: '#fff', background: 'none', animation: 'none', paddingBottom: 0 }}>{t('ورا كل صفقة مصنع وناس بتشتغل', 'Behind every deal is a factory and the people who run it')}</h2>
        <p style={{ margin: 0, fontSize: mob ? 14 : 15.5, lineHeight: 1.8, color: '#D6E2F0' }}>{t('اتعامل مع موردين مصريين موثّقين، من الورشة للمصنع، وكمّل صفقتك بأمان.', 'Work with verified Egyptian suppliers, from workshop to factory, and close your deal with confidence.')}</p>
        <div style={{ marginTop: 14 }}>
          <Link to={`/${lang}/region-suppliers`} style={{ display: 'inline-block', background: ORANGE, color: '#fff', textDecoration: 'none', fontWeight: 800, fontSize: 15, padding: '11px 26px', borderRadius: 12 }}>{t('تعرّف على الموردين', 'Meet the suppliers')}</Link>
        </div>
        {P.credit ? <div style={{ marginTop: 10, fontSize: 11.5, color: '#8FA9C6' }}>{P.credit}</div> : null}
      </div>
    </div>
  );
}
