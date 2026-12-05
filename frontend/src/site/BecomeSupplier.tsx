import { Link, useParams } from 'react-router-dom';
import { INK, LINE, MUTED, NAVY, ORANGE, SiteShell, type Lang } from './SiteShell';
import { useViewportWidth } from '../lib/useViewportWidth';

const I = (d: string, c = ORANGE) => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const BEN: [string, string, string, string, string][] = [
  ['M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', 'مشترون حول العالم', 'Buyers worldwide', 'اعرض منتجاتك لمشترين من عدة دول يبحثون عن مصنّعين مصريين.', 'Show your products to buyers from many countries looking for Egyptian manufacturers.'],
  ['M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3zM8.5 12l2.5 2.5L16 9.5', 'دفع مضمون', 'Protected payments', 'نظام ضمان التجارة يحمي الصفقة حتى يستلم المشتري الطلب.', 'Trade Assurance protects the deal until the buyer receives the order.'],
  ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z', 'شارة مورد موثّق', 'Verified badge', 'بعد المراجعة تظهر شارة التوثيق على ملفك وتزيد ثقة المشترين.', 'After review, a verified badge on your profile builds buyer trust.'],
  ['M7 3h8l4 4v14H7zM14 3v5h5M10 13h6M10 17h6', 'عروض أسعار ورسائل', 'RFQs and messages', 'استقبل طلبات عروض الأسعار وتواصل مع المشترين من داخل الموقع.', 'Receive quote requests and talk to buyers inside the platform.'],
  ['M3 17l6-6 4 4 8-8M15 7h6v6', 'لوحة تحكم كاملة', 'Full dashboard', 'أدر المنتجات والطلبات والتقارير من لوحة مورد واحدة.', 'Manage products, orders and reports from one supplier dashboard.'],
  ['M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.600 1.600 0 100-3.200A1.600 1.600 0 007 19zM17 19a1.600 1.600 0 100-3.200 1.600 1.600 0 000 3.200z', 'دعم الشحن', 'Shipping support', 'تتبّع الشحنات وتنسيق التسليم داخل مصر وإلى الخارج.', 'Track shipments and coordinate delivery inside Egypt and abroad.'],
];
const STEPS: [string, string, string, string][] = [
  ['اختر الباقة', 'Choose a plan', 'ابدأ بالباقة المجانية أو اختر باقة تناسب حجم منتجاتك.', 'Start free or pick the plan that fits your catalog.'],
  ['أنشئ حساب المورد', 'Create your account', 'سجّل بيانات الشركة والبريد وكلمة المرور.', 'Enter your company, email and password.'],
  ['أضف منتجاتك', 'Add products', 'ارفع الصور والأسعار.', 'Upload photos and prices.'],
  ['وثّق شركتك', 'Get verified', 'ارفع المستندات واحصل على الشارة بعد المراجعة.', 'Upload documents and get the badge after review.'],
];
const REQ: [string, string][] = [['سجل تجاري ساري', 'A valid commercial register'], ['بطاقة ضريبية', 'A tax card'], ['صور للمصنع أو المنتجات', 'Photos of the factory or products'], ['بيانات تواصل صحيحة', 'Correct contact details']];

export function BecomeSupplierPage() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const mob = useViewportWidth() < 760;
  const btn: React.CSSProperties = { background: ORANGE, color: '#fff', borderRadius: 12, padding: '14px 28px', fontWeight: 800, fontSize: 16, textDecoration: 'none', display: 'inline-block' };
  const to = `/${lang}/sell-plans`;
  return (
    <SiteShell lang={lang}>
      <style>{'.bs-c{transition:transform .25s,box-shadow .25s}.bs-c:hover{transform:translateY(-4px);box-shadow:0 12px 26px rgba(15,42,71,.13)}.bs-h{position:relative;display:inline-block;padding-bottom:10px}.bs-h:after{content:"";position:absolute;bottom:0;inset-inline-start:0;width:56px;height:4px;border-radius:4px;background:linear-gradient(90deg,#C0922B,#E3BC5B)}'}</style>
      <div style={{ fontFamily: 'Cairo, Inter, sans-serif', direction: en ? 'ltr' : 'rtl', color: INK }}>
        <section style={{ background: `linear-gradient(120deg, ${NAVY}, #164a7e)`, color: '#fff', padding: mob ? '36px 18px' : '64px 8%' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: mob ? '1fr' : '1.3fr 1fr', gap: 28, alignItems: 'center' }}>
            <div>
              <div style={{ color: '#FFC9A8', fontWeight: 700, fontSize: 14 }}>{t('للمصانع والموردين المصريين', 'For Egyptian factories and suppliers')}</div>
              <h1 style={{ fontSize: mob ? 28 : 44, margin: '10px 0', lineHeight: 1.25 }}>{t('كن موردًا على إكسيو وصدّر منتجاتك للعالم', 'Become a supplier on Exeu and export to the world')}</h1>
              <p style={{ color: '#D4DFEE', fontSize: mob ? 15 : 17, lineHeight: 1.8, maxWidth: 560 }}>{t('سجّل مجانًا، أضف منتجاتك واستقبل طلبات عروض الأسعار من مشترين موثوقين.', 'Register free, add your products and receive quote requests from trusted buyers.')}</p>
              <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}><Link to={to} style={btn}>{t('ابدأ الآن', 'Get started')}</Link><a href="#how" style={{ ...btn, background: 'transparent', border: '1.5px solid #fff' }}>{t('كيف يعمل؟', 'How it works')}</a></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[['0', t('رسوم تسجيل', 'sign-up fee')], ['24h', t('متوسط الرد على المراجعة', 'typical review reply')], ['6', t('أنواع دفع', 'payment methods')], ['AR / EN', t('موقع بلغتين', 'bilingual site')]].map(([a, b]) => <div key={b} style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)', borderRadius: 16, padding: 18, textAlign: 'center' }}><div style={{ fontSize: 28, fontWeight: 800, color: '#FFB782' }}>{a}</div><div style={{ fontSize: 13, color: '#D4DFEE', marginTop: 4 }}>{b}</div></div>)}
            </div>
          </div>
        </section>
        <section style={{ maxWidth: 1180, margin: '0 auto', padding: mob ? '32px 16px' : '56px 16px' }}>
          <h2 className="bs-h" style={{ fontSize: 28, margin: '0 0 22px' }}>{t('لماذا تبيع على إكسيو؟', 'Why sell on Exeu?')}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr' : 'repeat(3, 1fr)', gap: 16 }}>
            {BEN.map(([d, a, e, b, f]) => <div key={e} className="bs-c" style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 20 }}><div style={{ width: 50, height: 50, borderRadius: 14, background: '#FBF3DC', display: 'grid', placeItems: 'center' }}>{I(d)}</div><div style={{ fontWeight: 800, fontSize: 18, marginTop: 12 }}>{t(a, e)}</div><div style={{ color: MUTED, fontSize: 14.5, lineHeight: 1.8, marginTop: 6 }}>{t(b, f)}</div></div>)}
          </div>
        </section>
        <section id="how" style={{ background: '#fff', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, padding: mob ? '32px 16px' : '56px 16px' }}>
          <div style={{ maxWidth: 1180, margin: '0 auto' }}>
            <h2 className="bs-h" style={{ fontSize: 28, margin: '0 0 22px' }}>{t('ابدأ في 4 خطوات', 'Start in 4 steps')}</h2>
            <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr' : 'repeat(4, 1fr)', gap: 16 }}>
              {STEPS.map(([a, e, b, f], i) => <div key={e} style={{ background: '#F6F8FB', borderRadius: 16, padding: 20, position: 'relative' }}><div style={{ width: 38, height: 38, borderRadius: 99, background: ORANGE, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{i + 1}</div><div style={{ fontWeight: 800, fontSize: 17, marginTop: 10 }}>{t(a, e)}</div><div style={{ color: MUTED, fontSize: 14, lineHeight: 1.8, marginTop: 4 }}>{t(b, f)}</div></div>)}
            </div>
          </div>
        </section>
        <section style={{ maxWidth: 1180, margin: '0 auto', padding: mob ? '32px 16px' : '56px 16px', display: 'grid', gridTemplateColumns: mob ? '1fr' : '1fr 1fr', gap: 20 }}>
          <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 22 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 22 }}>{t('مستندات التوثيق', 'Verification documents')}</h2>
            {REQ.map(([a, e]) => <div key={e} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderTop: `1px solid ${LINE}` }}><span style={{ color: '#16A34A', fontWeight: 800 }}>✓</span>{t(a, e)}</div>)}
            <Link to={`/${lang}/verification`} style={{ color: ORANGE, fontWeight: 800, textDecoration: 'none', display: 'inline-block', marginTop: 10 }}>{t('تفاصيل التوثيق ›', 'Verification details ›')}</Link>
          </div>
          <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 22 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 22 }}>{t('أسئلة شائعة', 'Common questions')}</h2>
            {[[t('هل التسجيل مجاني؟', 'Is registration free?'), t('نعم، الباقة المجانية متاحة للبدء.', 'Yes, a free plan is available to start.')], [t('كم يستغرق التوثيق؟', 'How long does verification take?'), t('عادةً خلال يوم إلى 3 أيام عمل.', 'Usually one to three business days.')], [t('متى أستلم أموالي؟', 'When do I get paid?'), t('بعد تأكيد المشتري للاستلام في الدفع المضمون.', 'After the buyer confirms receipt on protected payments.')]].map(([q, a]) => <details key={q} style={{ borderTop: `1px solid ${LINE}`, padding: '10px 0' }}><summary style={{ cursor: 'pointer', fontWeight: 700 }}>{q}</summary><div style={{ color: MUTED, marginTop: 6, lineHeight: 1.8 }}>{a}</div></details>)}
          </div>
        </section>
        <section style={{ maxWidth: 1180, margin: '0 auto 8px', padding: '0 16px' }}>
          <div style={{ background: `linear-gradient(120deg, ${NAVY}, #164a7e)`, borderRadius: 20, color: '#fff', padding: mob ? 22 : '30px 40px', display: 'flex', flexDirection: mob ? 'column' : 'row', gap: 16, alignItems: mob ? 'flex-start' : 'center', justifyContent: 'space-between' }}>
            <div><div style={{ fontSize: 24, fontWeight: 800 }}>{t('جاهز لبدء التصدير؟', 'Ready to start exporting?')}</div><div style={{ color: '#D4DFEE', marginTop: 4 }}>{t('اختر باقتك وأنشئ حساب المورد الآن.', 'Pick your plan and create your supplier account now.')}</div></div>
            <Link to={to} style={btn}>{t('اختر باقتك', 'Choose your plan')}</Link>
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
