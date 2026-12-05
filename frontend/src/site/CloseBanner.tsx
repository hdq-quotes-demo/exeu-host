import { Link } from 'react-router-dom';
type Lang = 'ar' | 'en';
const NAVY = '#0B2F62', ORANGE = '#C0922B';

/** Closing section of the home page: one clear call to action plus the trust points used elsewhere on the site. */
export function CloseBanner({ lang, w }: { lang: Lang; w: number }) {
  const ar = lang === 'ar'; const mob = w < 700; const tab = w >= 700 && w < 1000;
  const t = (a: string, e: string) => (ar ? a : e);
  const pts: [string, string, string][] = [
    ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5L16 9.5', t('مصانع موثّقة', 'Verified factories'), t('نراجع السجل التجاري والمصنع قبل الاعتماد.', 'We check the commercial register and the factory first.')],
    ['M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z', t('ضمان التجارة', 'Trade Assurance'), t('فلوسك محمية لحد ما تستلم طلبك مطابق.', 'Your payment is held until the order matches.')],
    ['M12 6v6l4 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', t('عروض خلال 24 ساعة', 'Quotes within 24 hours'), t('انشر طلبك مرة واحدة وتصلك عروض من أكتر من مصنع.', 'Post once and get offers from several factories.')],
  ];
  return (
    <div data-testid="close-banner" style={{ height: '100%', borderRadius: 22, overflow: 'hidden', position: 'relative', background: `radial-gradient(circle at ${ar ? '85%' : '15%'} 0%, #1E5A96 0, ${NAVY} 58%, #071A30 100%)`, color: '#fff', direction: ar ? 'rtl' : 'ltr', fontFamily: 'Cairo, Inter, sans-serif', padding: mob ? '26px 20px' : tab ? '28px 32px' : '0 64px', boxSizing: 'border-box', display: 'flex', flexDirection: mob || tab ? 'column' : 'row', alignItems: mob || tab ? 'stretch' : 'center', justifyContent: 'center', gap: mob ? 18 : 28 }}>
      <div aria-hidden="true" style={{ position: 'absolute', width: 240, height: 240, borderRadius: '50%', background: 'rgba(192,146,43,.16)', top: -110, insetInlineStart: -70 }} />
      <div style={{ position: 'relative', flex: mob || tab ? '0 0 auto' : '0 0 40%', minWidth: 0 }}>
        <h2 style={{ margin: '0 0 8px', fontSize: mob ? 24 : tab ? 28 : 32, lineHeight: 1.35, fontWeight: 800, color: '#fff' }}>{t('ابدأ التوريد من مصانع مصر بثقة', 'Start sourcing from Egyptian factories with confidence')}</h2>
        <p style={{ margin: '0 0 16px', fontSize: mob ? 14.5 : 16, lineHeight: 1.8, color: '#D6E2F0' }}>{t('قارن العروض، كلّم المورد، وكمّل صفقتك بأمان من مكان واحد.', 'Compare quotes, talk to the supplier and close your deal safely in one place.')}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link to={`/${lang}/rfq`} style={{ flex: mob ? '1 1 100%' : '0 0 auto', textAlign: 'center', background: ORANGE, color: '#fff', textDecoration: 'none', fontWeight: 800, fontSize: 16, padding: '12px 26px', borderRadius: 13, boxShadow: '0 6px 18px rgba(192,146,43,.35)' }}>{t('اطلب عرض سعر', 'Request a quote')}</Link>
          <Link to={`/${lang}/region-suppliers`} style={{ flex: mob ? '1 1 100%' : '0 0 auto', textAlign: 'center', border: '1.5px solid rgba(255,255,255,.7)', color: '#fff', textDecoration: 'none', fontWeight: 800, fontSize: 16, padding: '11px 26px', borderRadius: 13 }}>{t('تصفّح الموردين', 'Browse suppliers')}</Link>
        </div>
      </div>
      <div style={{ position: 'relative', flex: 1, minWidth: 0, display: 'grid', gridTemplateColumns: mob ? '1fr' : 'repeat(3, minmax(0,1fr))', gap: mob ? 10 : 14 }}>
        {pts.map(([d, h, s]) => (
          <div key={h} style={{ background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.14)', borderRadius: 16, padding: mob ? '12px 14px' : '16px', display: 'flex', flexDirection: mob ? 'row' : 'column', gap: mob ? 12 : 8, alignItems: mob ? 'center' : 'flex-start' }}>
            <span style={{ flex: '0 0 40px', width: 40, height: 40, borderRadius: 12, background: 'rgba(192,146,43,.2)', display: 'grid', placeItems: 'center' }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg></span>
            <span style={{ minWidth: 0 }}><b style={{ display: 'block', fontSize: 15.5 }}>{h}</b><span style={{ display: 'block', fontSize: 13, lineHeight: 1.6, color: '#C5D5E8', marginTop: 2 }}>{s}</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}
