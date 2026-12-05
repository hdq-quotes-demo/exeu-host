import { ProductThumb } from './ProductThumb';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { CATEGORIES, catUrl, catSrc } from './data';
import { BG, INK, LINE, MUTED, NAVY, ORANGE, SiteShell, type Lang } from './SiteShell';
import { egp } from './money';
import { CountUp } from './Motion';
import { useViewportWidth } from '../lib/useViewportWidth';
import { addToCart } from './Shop';
import { FavButton } from './favs';

const useLang = (): Lang => (useParams().lang === 'en' ? 'en' : 'ar');
const wrap: React.CSSProperties = { maxWidth: 1280, margin: '0 auto', padding: '0 24px' };
const h1: React.CSSProperties = { fontSize: 32, fontWeight: 800, color: NAVY, margin: '0 0 8px' };
const btn: React.CSSProperties = { display: 'inline-block', background: ORANGE, color: '#fff', padding: '12px 26px', borderRadius: 12, fontWeight: 800, fontSize: 15, textDecoration: 'none', border: 0, cursor: 'pointer', fontFamily: 'inherit' };
const btn2: React.CSSProperties = { ...btn, background: '#fff', color: NAVY, border: `1.5px solid ${NAVY}` };

/* ---------------- About ---------------- */
export function AboutPage() {
  const lang = useLang(); const en = lang === 'en'; const w = useViewportWidth(); const mob = w < 760;
  const t = (a: string, e: string) => (en ? e : a);
  const grid = (n: number): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: mob ? '1fr' : `repeat(${n}, 1fr)`, gap: 18 });
  const card: React.CSSProperties = { background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 22 };
  const steps = [[t('انشر طلبك', 'Post your request'), t('اكتب ما تحتاجه من منتجات وكميات في دقيقتين.', 'Describe the products and quantities you need in two minutes.')], [t('قارن العروض', 'Compare quotes'), t('تصلك عروض من مصانع موثّقة خلال 24 ساعة.', 'Verified factories reply with quotes within 24 hours.')], [t('ادفع بأمان', 'Pay safely'), t('يبقى المبلغ في الضمان حتى يصلك الطلب مطابقًا.', 'Your payment is held in escrow until the order arrives as agreed.')], [t('استلم وتابع الشحن', 'Receive and track'), t('تابع الشحنة من المصنع حتى باب مخزنك.', 'Track the shipment from the factory to your warehouse.')]];
  const offers = [[t('طلبات عروض الأسعار', 'Request for quotation'), t('انشر طلبك مرة واحدة وتصلك عروض من عدة مصانع موثّقة.', 'Post once and receive quotes from several verified factories.'), '📝'], [t('ضمان التجارة', 'Trade Assurance'), t('يبقى المبلغ في الضمان حتى تتأكد من مطابقة الشحنة.', 'Funds stay in escrow until you confirm the shipment matches.'), '🛡️'], [t('موردون موثّقون', 'Verified suppliers'), t('مراجعة السجل التجاري والبطاقة الضريبية وفحص ميداني اختياري.', 'Commercial register and tax card review, with optional on-site audit.'), '✅'], [t('تخصيص سريع', 'Fast customization'), t('شعارك وتغليفك ومواصفاتك على المنتج بخطوات واضحة.', 'Your logo, packaging and specs on the product in clear steps.'), '🎨'], [t('تتبّع الشحنات', 'Shipment tracking'), t('تابع حالة الطلب من التصنيع حتى التسليم.', 'Follow the order from production to delivery.'), '🚚'], [t('رسائل مباشرة', 'Direct messaging'), t('تحدّث مع المورد داخل المنصة وتفاوض على السعر والكمية.', 'Chat with the supplier on the platform and negotiate price and quantity.'), '💬']];
  const journey = [['2025', t('فكرة المنصة', 'The idea'), t('بدأنا من سؤال بسيط: كيف نجعل المصانع المصرية مرئية للمشتري العالمي؟', 'We started with one question: how do we make Egyptian factories visible to global buyers?')], ['2026', t('بناء المنصة', 'Building the platform'), t('تصميم تجربة المشتري والمورد ولوحة الإدارة وبناء النسخة الأولى.', 'Designing the buyer, supplier and admin experience and building the first version.')], [t('قريبًا', 'Next'), t('الإطلاق مع أول المصانع', 'Launch with the first factories'), t('ضم مصانع موثّقة وفتح الطلبات للمشترين.', 'Onboarding verified factories and opening requests to buyers.')]];
  const team = [[t('الإدارة', 'Leadership'), t('الرؤية والشراكات', 'Vision and partnerships')], [t('العمليات', 'Operations'), t('التوثيق والشحن', 'Verification and shipping')], [t('دعم العملاء', 'Customer support'), t('مساعدة المشترين والموردين', 'Helping buyers and suppliers')], [t('التقنية', 'Technology'), t('تطوير المنصة وأمانها', 'Platform and security')]];
  const aboutFaq = [[t('هل التسجيل مجاني؟', 'Is registration free?'), t('نعم، التسجيل كمشتري مجاني. للموردين باقات مختلفة تجدها في صفحة الباقات والأسعار.', 'Yes, registering as a buyer is free. Suppliers can choose from several plans on the plans and pricing page.')], [t('كيف تتأكدون من المصانع؟', 'How do you verify factories?'), t('نراجع السجل التجاري والبطاقة الضريبية وبيانات التواصل، ويمكن طلب فحص ميداني.', 'We review the commercial register, tax card and contact details, and an on-site audit can be requested.')], [t('إلى أي دول تشحنون؟', 'Which countries do you ship to?'), t('يمكن الشحن إلى أغلب دول العالم حسب المورد وشركة الشحن.', 'Shipping is possible to most countries, depending on the supplier and carrier.')], [t('كيف أتواصل مع الدعم؟', 'How do I reach support?'), t('من صفحة تواصل معنا أو على support@exeu.example.', 'From the Contact page or at support@exeu.example.')]];
  const nums = [['12,400+', t('مورد موثّق', 'verified suppliers')], ['180+', t('دولة نشحن إليها', 'countries we ship to')], ['48h', t('متوسط وقت أول عرض', 'average time to first quote')], ['98%', t('طلبات وصلت مطابقة', 'orders delivered as agreed')]];
  const values = [[t('الشفافية', 'Transparency'), t('أسعار وشروط واضحة قبل أي التزام.', 'Clear prices and terms before any commitment.')], [t('الجودة', 'Quality'), t('نفحص المصانع ونراجع المنتجات قبل نشرها.', 'We audit factories and review products before they go live.')], [t('الأمان', 'Safety'), t('ضمان التجارة يحمي المشتري والمورد.', 'Trade Assurance protects both buyer and supplier.')], [t('النمو', 'Growth'), t('نفتح الأسواق العالمية أمام الصناعة المصرية.', 'We open global markets to Egyptian industry.')]];
  return (
    <SiteShell lang={lang} active="about">
      <section style={{ background: `linear-gradient(135deg, ${NAVY}, #12426f)`, color: '#fff', padding: mob ? '44px 0' : '72px 0' }}>
        <div style={wrap}>
          <div style={{ display: 'inline-block', background: '#E3BC5B', color: NAVY, fontWeight: 800, fontSize: 13, padding: '5px 14px', borderRadius: 999 }}>{t('من نحن', 'About us')}</div>
          <h1 style={{ fontSize: mob ? 30 : 46, fontWeight: 800, margin: '16px 0 12px', maxWidth: 760, lineHeight: 1.3 }}>{t('نربط المصانع المصرية بالمشترين حول العالم', 'We connect Egyptian factories with buyers around the world')}</h1>
          <p style={{ fontSize: 17, color: '#C9D4E3', maxWidth: 700, lineHeight: 1.9 }}>{t('إكسيو سوق إلكتروني بين الشركات يجعل التصدير من مصر أبسط وأسرع وأكثر أمانًا، من أول طلب عرض سعر حتى وصول الشحنة.', 'Exeu is a B2B marketplace that makes exporting from Egypt simpler, faster and safer, from the first quote request to the delivered shipment.')}</p>
          <div style={{ display: 'flex', gap: 12, marginTop: 24, flexWrap: 'wrap' }}><Link to={`/${lang}/rfq`} style={btn}>{t('اطلب عرض سعر', 'Request a quote')}</Link><Link to={`/${lang}/sell-plans`} style={{ ...btn2, background: 'transparent', color: '#fff', borderColor: '#fff' }}>{t('انضم كمورد', 'Join as a supplier')}</Link></div>
        </div>
      </section>
      <section style={{ ...wrap, ...grid(2), padding: '48px 24px', alignItems: 'center' }}>
        <div><h2 style={{ ...h1, fontSize: 26 }}>{t('قصتنا', 'Our story')}</h2><p style={{ lineHeight: 2, color: '#3B4A60' }}>{t('مصر بها آلاف المصانع الممتازة في النسيج والسيراميك والجلود والأثاث والصناعات الغذائية، لكن كثيرًا منها لا يصل إلى المشتري الأجنبي بسهولة. بدأ إكسيو ليحل هذه المشكلة: واجهة واحدة، موردون تم فحصهم، وعملية شراء واضحة.', 'Egypt has thousands of excellent factories in textiles, ceramics, leather, furniture and food, yet many struggle to reach foreign buyers. Exeu started to fix that: one place, vetted suppliers and a clear buying process.')}</p></div>
        <div><h2 style={{ ...h1, fontSize: 26 }}>{t('رسالتنا', 'Our mission')}</h2><p style={{ lineHeight: 2, color: '#3B4A60' }}>{t('أن يصبح التصدير المصري خيارًا أول للمشترين في كل مكان، وأن يحصل كل مصنع جاد على فرصة عادلة للوصول إلى الأسواق العالمية.', 'To make Egyptian exports a first choice for buyers everywhere, and to give every serious factory a fair chance to reach global markets.')}</p></div>
      </section>
      <section style={{ background: BG, padding: '44px 0' }}><div style={wrap}>
        <h2 style={{ ...h1, fontSize: 26, marginBottom: 20 }}>{t('كيف يعمل إكسيو', 'How Exeu works')}</h2>
        <div style={grid(4)}>{steps.map(([a, b], i) => <div key={a} style={card}><div style={{ width: 36, height: 36, borderRadius: 10, background: '#FDE8DC', color: ORANGE, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>{i + 1}</div><b>{a}</b><p style={{ color: MUTED, fontSize: 14, lineHeight: 1.8, marginBottom: 0 }}>{b}</p></div>)}</div>
      </div></section>
      <section style={{ ...wrap, padding: '44px 24px' }}>
        <h2 style={{ ...h1, fontSize: 26 }}>{t('الثقة والتوثيق', 'Trust and verification')}</h2>
        <p style={{ color: '#3B4A60', lineHeight: 2, maxWidth: 820 }}>{t('كل مورد يمر بمراجعة السجل التجاري والبطاقة الضريبية، ويمكنه طلب فحص ميداني للمصنع. المنتجات تُراجع قبل ظهورها، وضمان التجارة يحتفظ بالمبلغ حتى تأكيد الاستلام. وإن حدث خلاف، يتدخل فريق المنصة.', 'Every supplier goes through commercial-register and tax-card checks, and can request an on-site factory audit. Products are reviewed before they appear, and Trade Assurance holds the payment until delivery is confirmed. If a dispute arises, our team steps in.')}</p>
        <Link to={`/${lang}/verification`} style={{ ...btn2, marginTop: 8 }}>{t('تعرّف على التوثيق', 'Learn about verification')}</Link>
      </section>
      <section style={{ background: NAVY, color: '#fff', padding: '40px 0' }}><div style={{ ...wrap, ...grid(4), textAlign: 'center' }}>{nums.map(([n, l]) => <div key={l}><div style={{ fontSize: 38, fontWeight: 800, color: '#E3BC5B' }}><CountUp text={n} /></div><div style={{ color: '#C9D4E3' }}>{l}</div></div>)}</div></section>
      <section style={{ ...wrap, padding: '44px 24px' }}>
        <h2 style={{ ...h1, fontSize: 26, marginBottom: 20 }}>{t('قيمنا', 'Our values')}</h2>
        <div style={grid(4)}>{values.map(([a, b]) => <div key={a} style={card}><b style={{ color: NAVY }}>{a}</b><p style={{ color: MUTED, fontSize: 14, lineHeight: 1.8, marginBottom: 0 }}>{b}</p></div>)}</div>
      </section>
      <section style={{ ...wrap, padding: '44px 24px 8px' }}>
        <h2 style={{ ...h1, fontSize: 26 }}>{t('ماذا نقدّم', 'What we offer')}</h2>
        <p style={{ color: MUTED, maxWidth: 760, lineHeight: 1.9, marginTop: 0 }}>{t('أدوات عملية تغطي رحلة التصدير كاملة، للمشتري وللمورد.', 'Practical tools that cover the whole export journey, for buyers and suppliers.')}</p>
        <div style={grid(3)}>{offers.map(([a, b, ic]) => <div key={a} style={card}><div style={{ fontSize: 26 }}>{ic}</div><b style={{ color: NAVY, display: 'block', margin: '8px 0 4px' }}>{a}</b><p style={{ color: MUTED, fontSize: 14, lineHeight: 1.8, margin: 0 }}>{b}</p></div>)}</div>
      </section>
      <section style={{ ...wrap, padding: '36px 24px 8px' }}>
        <h2 style={{ ...h1, fontSize: 26 }}>{t('القطاعات التي نخدمها', 'Industries we serve')}</h2>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>{CATEGORIES.map((k) => <Link key={k.slug} to={catUrl(lang, k.slug)} style={{ border: `1px solid ${LINE}`, borderRadius: 999, padding: '8px 18px', background: '#F7F9FC', color: NAVY, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>{en ? k.en : k.ar}</Link>)}</div>
      </section>
      <section style={{ ...wrap, padding: '44px 24px 8px' }}>
        <h2 style={{ ...h1, fontSize: 26, marginBottom: 20 }}>{t('رحلتنا', 'Our journey')}</h2>
        <div style={{ display: 'grid', gap: 0, borderInlineStart: `3px solid ${ORANGE}`, paddingInlineStart: 22 }}>{journey.map(([y, a, b]) => <div key={y} style={{ marginBottom: 20 }}><div style={{ color: ORANGE, fontWeight: 800 }}>{y}</div><b style={{ color: NAVY }}>{a}</b><div style={{ color: MUTED, fontSize: 14, lineHeight: 1.8 }}>{b}</div></div>)}</div>
        <div style={{ color: '#8A97AB', fontSize: 12 }}>{t('* المحتوى توضيحي ويُحدَّث قبل الإطلاق.', '* Illustrative content, to be updated before launch.')}</div>
      </section>
      <section style={{ background: BG, padding: '44px 0', marginTop: 28 }}><div style={wrap}>
        <h2 style={{ ...h1, fontSize: 26, marginBottom: 20 }}>{t('فريقنا', 'Our team')}</h2>
        <div style={grid(4)}>{team.map(([a, b]) => <div key={a} style={{ ...card, textAlign: 'center' }}><div style={{ width: 64, height: 64, borderRadius: 999, background: '#FDE8DC', margin: '0 auto 10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>👤</div><b style={{ color: NAVY }}>{a}</b><div style={{ color: MUTED, fontSize: 13, marginTop: 4 }}>{b}</div></div>)}</div>
        <div style={{ color: '#8A97AB', fontSize: 12, marginTop: 10 }}>{t('* الأسماء والصور تُضاف لاحقًا.', '* Names and photos to be added.')}</div>
      </div></section>
      <section style={{ ...wrap, padding: '44px 24px 8px' }}>
        <h2 style={{ ...h1, fontSize: 26, marginBottom: 12 }}>{t('أسئلة شائعة', 'Frequently asked questions')}</h2>
        {aboutFaq.map(([q, a]) => <details key={q} style={{ borderTop: `1px solid ${LINE}`, padding: '12px 0' }}><summary style={{ cursor: 'pointer', fontWeight: 700, color: NAVY }}>{q}</summary><div style={{ color: MUTED, marginTop: 8, lineHeight: 1.9 }}>{a}</div></details>)}
      </section>
      <section style={{ ...wrap, paddingBottom: 12 }}>
        <div style={{ background: '#FDE8DC', borderRadius: 20, padding: mob ? 24 : 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div><h2 style={{ ...h1, fontSize: 24 }}>{t('جاهز تبدأ؟', 'Ready to start?')}</h2><div style={{ color: '#5B6B82' }}>{t('انشر طلبك أو سجّل مصنعك اليوم.', 'Post your request or register your factory today.')}</div></div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}><Link to={`/${lang}/rfq`} style={btn}>{t('اطلب عرض سعر', 'Request a quote')}</Link><Link to={`/${lang}/contact`} style={btn2}>{t('تواصل معنا', 'Contact us')}</Link></div>
        </div>
      </section>
    </SiteShell>
  );
}

/* ---------------- Contact / report abuse ---------------- */
export function ContactPage({ abuse }: { abuse?: boolean }) {
  const lang = useLang(); const en = lang === 'en'; const mob = useViewportWidth() < 760;
  const t = (a: string, e: string) => (en ? e : a);
  const [f, setF] = useState({ name: '', email: '', subject: abuse ? t('إبلاغ عن إساءة', 'Report abuse') : '', message: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'done' | string>('idle');
  const set = (k: string) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !/.+@.+/.test(f.email) || !f.message.trim()) { setState(t('اكتب الاسم وبريدًا صحيحًا والرسالة.', 'Enter your name, a valid email and a message.')); return; }
    setState('busy');
    try { await api('/contact', { method: 'POST', body: f }); setState('done'); } catch { setState(t('تعذّر الإرسال، حاول مرة أخرى.', 'Could not send. Please try again.')); }
  };
  const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '12px 14px', border: `1px solid ${LINE}`, borderRadius: 10, fontSize: 15, fontFamily: 'inherit', margin: '6px 0 12px', direction: en ? 'ltr' : 'rtl' };
  const grid = (n: number): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: mob ? '1fr' : `repeat(${n}, 1fr)`, gap: 18 });
  const card: React.CSSProperties = { background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 22 };
  const infoCards = [['✉️', t('البريد الإلكتروني', 'Email'), 'support@exeu.example'], ['☎️', t('الهاتف', 'Phone'), '+20 100 000 0000'], ['🕘', t('ساعات العمل', 'Working hours'), t('السبت إلى الخميس، 9 ص إلى 6 م', 'Sat to Thu, 9 AM to 6 PM')], ['📍', t('العنوان', 'Address'), t('المنصورة، مصر', 'Mansoura, Egypt')]];
  const faq = [[t('كم يستغرق الرد على الرسائل؟', 'How fast do you reply?'), t('نرد خلال يوم عمل واحد في الغالب.', 'We usually reply within one business day.')], [t('كيف أتابع طلبي؟', 'How do I track my order?'), t('من صفحة تتبع الطلبات داخل حسابك.', 'From the order tracking page in your account.')], [t('كيف أصبح موردًا؟', 'How do I become a supplier?'), t('سجّل حسابًا كمورد ثم اطلب التوثيق من لوحة المورد.', 'Register as a supplier, then request verification from the supplier dashboard.')], [t('كيف أقدّم شكوى أو أبلّغ عن مشكلة؟', 'How do I file a complaint or report a problem?'), t('استخدم صفحة الإبلاغ عن إساءة أو اكتب لنا هنا مع رقم الطلب.', 'Use the Report abuse page or write to us here with the order number.')], [t('هل يمكنني طلب عرض سعر مخصص؟', 'Can I ask for a custom quote?'), t('نعم، من صفحة طلب عروض الأسعار اكتب المنتج والكمية وسيصلك الرد من الموردين.', 'Yes. On the Request for quotation page, describe the product and quantity and suppliers will reply.')], [t('هل بياناتي آمنة؟', 'Is my data safe?'), t('نحمي حسابك ولا نشارك بياناتك مع أي طرف خارج الصفقة. التفاصيل في سياسة الخصوصية.', 'We protect your account and do not share your data outside the deal. See the privacy policy for details.')]];
  return (
    <SiteShell lang={lang} active={abuse ? 'report-abuse' : 'contact'}>
      <div style={{ background: BG, padding: '40px 0 28px' }}><div style={wrap}><h1 style={h1}>{abuse ? t('الإبلاغ عن إساءة', 'Report abuse') : t('تواصل معنا', 'Contact us')}</h1>{!abuse && <Link to={`/${lang}/support`} style={{ display: 'inline-block', marginTop: 10, background: ORANGE, color: '#fff', borderRadius: 10, padding: '9px 18px', fontWeight: 800, textDecoration: 'none', fontSize: 14.5 }}>{t('تقديم شكوى أو استفسار ومتابعته', 'File a complaint or inquiry, or track one')}</Link>}<div style={{ color: MUTED }}>{abuse ? t('أخبرنا عن أي منتج أو مورد أو رسالة مخالفة وسنراجعها.', 'Tell us about any product, supplier or message that breaks the rules and we will review it.') : t('فريق الدعم جاهز لمساعدتك. اكتب لنا وسنرد في أقرب وقت.', 'Our support team is here to help. Write to us and we will reply soon.')}</div></div></div>
      <div style={{ ...wrap, ...grid(4), padding: '28px 24px 0' }}>{infoCards.map(([ic, a, b]) => <div key={a} style={{ ...card, textAlign: 'center' }}><div style={{ fontSize: 26 }}>{ic}</div><b style={{ color: NAVY, display: 'block', margin: '6px 0 2px' }}>{a}</b><div style={{ color: MUTED, fontSize: 14, direction: 'ltr' }}>{b}</div></div>)}</div>
      <div style={{ ...wrap, display: 'grid', gridTemplateColumns: mob ? '1fr' : '1.4fr 1fr', gap: 32, padding: '32px 24px' }}>
        <form onSubmit={submit} style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 24 }}>
          {state === 'done' ? <div style={{ padding: '30px 0', textAlign: 'center' }}><div style={{ fontSize: 40 }}>✓</div><b style={{ fontSize: 20, color: NAVY }}>{t('وصلتنا رسالتك', 'We received your message')}</b><p style={{ color: MUTED }}>{t('سنرد على بريدك قريبًا.', 'We will reply to your email soon.')}</p></div> : <>
            <label>{t('الاسم', 'Name')}<input style={inp} value={f.name} onChange={set('name')} /></label>
            <label>{t('البريد الإلكتروني', 'Email')}<input style={inp} value={f.email} onChange={set('email')} /></label>
            <label>{t('الموضوع', 'Subject')}<input style={inp} value={f.subject} onChange={set('subject')} /></label>
            <label>{t('الرسالة', 'Message')}<textarea style={{ ...inp, height: 130 }} value={f.message} onChange={set('message')} /></label>
            {state !== 'idle' && state !== 'busy' && <div style={{ color: '#B91C1C', marginBottom: 10 }}>{state}</div>}
            <button type="submit" disabled={state === 'busy'} style={btn}>{state === 'busy' ? '...' : t('إرسال', 'Send')}</button>
          </>}
        </form>
        <div>
          <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 22, marginBottom: 18 }}>
            <b style={{ color: NAVY }}>{t('قنوات الدعم', 'Support channels')}</b>
            <p style={{ lineHeight: 2.1, color: '#3B4A60', marginBottom: 0 }}>✉ support@exeu.example<br />☎ +20 100 000 0000<br />💬 {t('الرسائل داخل حسابك', 'In-account messages')}<br />🕘 {t('السبت إلى الخميس، 9 ص إلى 6 م', 'Sat to Thu, 9 AM to 6 PM')}<br />📍 {t('المنصورة، مصر', 'Mansoura, Egypt')}</p>
          </div>
          <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 22 }}>
            <b style={{ color: NAVY }}>{t('أسئلة سريعة', 'Quick answers')}</b>
            {faq.map(([q, a]) => <details key={q} style={{ borderTop: `1px solid ${LINE}`, padding: '10px 0', marginTop: 8 }}><summary style={{ cursor: 'pointer', fontWeight: 700 }}>{q}</summary><div style={{ color: MUTED, marginTop: 6, fontSize: 14 }}>{a}</div></details>)}
          </div>
        </div>
      </div>
      <section style={{ ...wrap, padding: '0 24px 24px' }}><div style={{ background: '#FDE8DC', borderRadius: 20, padding: mob ? 22 : 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div><b style={{ color: NAVY, fontSize: 20 }}>{t('تحتاج عروض أسعار بدل الانتظار؟', 'Need quotes instead of waiting?')}</b><div style={{ color: '#5B6B82', marginTop: 4 }}>{t('انشر طلبك وسيصلك الرد من موردين موثّقين.', 'Post your request and verified suppliers will reply.')}</div></div>
        <Link to={`/${lang}/rfq`} style={btn}>{t('اطلب عرض سعر', 'Request a quote')}</Link>
      </div></section>
    </SiteShell>
  );
}

/* ---------------- Policies ---------------- */
type Sec = [string, string, string, string]; // titleAr, titleEn, bodyAr, bodyEn
const POLICIES: Record<string, { ar: string; en: string; introAr: string; introEn: string; secs: Sec[] }> = {
  returns: { ar: 'سياسة الارتجاع والاسترداد', en: 'Returns and refunds policy', introAr: 'نص إرشادي، يُراجع قبل الإطلاق الرسمي.', introEn: 'Guideline text, to be reviewed before the official launch.', secs: [
    ['متى يمكن الارتجاع؟', 'When can I return an order?', 'يمكن للمشتري طلب الارتجاع خلال 7 أيام من الاستلام إذا كان المنتج مخالفًا للمواصفات المتفق عليها أو وصل تالفًا أو ناقصًا.', 'The buyer can request a return within 7 days of receipt if the goods differ from the agreed specifications, arrive damaged or arrive incomplete.'],
    ['ما لا يمكن ارتجاعه', 'What cannot be returned', 'المنتجات المصنّعة حسب الطلب (المخصصة) وبعض الأغذية سريعة التلف لا تُرتجع إلا عند وجود عيب مثبت.', 'Custom-made products and perishable food cannot be returned unless a defect is proven.'],
    ['كيف أقدّم الطلب؟', 'How do I request a return?', 'افتح الطلب من صفحة الطلبات، اختر «فتح نزاع»، وأرفق الصور والوصف. يراجع فريقنا الطلب خلال 3 أيام عمل.', 'Open the order from the orders page, choose "Open a dispute", and attach photos and a description. Our team reviews it within 3 business days.'],
    ['الاسترداد', 'Refunds', 'عند قبول الطلب يُردّ المبلغ المحتجز في ضمان التجارة إلى وسيلة الدفع الأصلية خلال 7 إلى 14 يوم عمل.', 'When a request is approved, the amount held in Trade Assurance is returned to the original payment method within 7 to 14 business days.'],
    ['تكلفة الشحن', 'Return shipping', 'يتحمل المورد تكلفة الشحن إذا كان الخطأ منه، ويتحملها المشتري في غير ذلك ما لم يُتفق على غير ذلك.', 'The supplier covers return shipping when at fault; otherwise the buyer does, unless agreed differently.'],
  ] },
  shipping: { ar: 'سياسة الشحن', en: 'Shipping policy', introAr: 'نص إرشادي، يُراجع قبل الإطلاق الرسمي.', introEn: 'Guideline text, to be reviewed before the official launch.', secs: [
    ['طرق الشحن', 'Shipping methods', 'شحن عادي أو شحن سريع حسب احتياجك. التكلفة التقديرية بتظهر في صفحة المنتج، والمورد بيأكدها في عرض السعر.', 'Normal or fast shipping, as you need. The estimated cost shows on the product page and the supplier confirms it in the quote.'],
    ['مدة التجهيز والتسليم', 'Lead and delivery times', 'تظهر مدة التجهيز في كل عرض. تبدأ مدة الشحن بعد تسليم الطلب لشركة الشحن وتتغير حسب الوجهة.', 'The lead time appears in each quote. Transit time starts once the carrier collects the goods and varies by destination.'],
    ['التتبع', 'Tracking', 'تتابع الشحنة خطوة بخطوة من صفحة تتبع الشحنات في حسابك.', 'Follow each shipment step by step from the shipment tracking page in your account.'],
    ['الجمارك والرسوم', 'Customs and duties', 'رسوم الاستيراد والضرائب في بلد الوجهة على المشتري ما لم يذكر عرض السعر غير ذلك.', 'Import duties and taxes in the destination country are the buyer’s responsibility unless the quote says otherwise.'],
  ] },
  privacy: { ar: 'سياسة الخصوصية', en: 'Privacy policy', introAr: 'نص إرشادي، يُراجع قبل الإطلاق الرسمي.', introEn: 'Guideline text, to be reviewed before the official launch.', secs: [
    ['البيانات التي نجمعها', 'Data we collect', 'الاسم والبريد الإلكتروني والشركة والبلد وبيانات الطلبات والرسائل التي تنشئها على المنصة.', 'Your name, email, company, country, and the orders and messages you create on the platform.'],
    ['كيف نستخدمها', 'How we use it', 'لتشغيل حسابك وربطك بالموردين وتحسين الخدمة ومنع الاحتيال. لا نبيع بياناتك.', 'To run your account, connect you with suppliers, improve the service and prevent fraud. We do not sell your data.'],
    ['المشاركة', 'Sharing', 'نشارك البيانات اللازمة فقط مع الطرف الآخر في الصفقة ومقدمي خدمات الدفع والشحن.', 'We share only what is needed with the other party in a deal and with payment and shipping providers.'],
    ['حقوقك', 'Your rights', 'يمكنك طلب نسخة من بياناتك أو تصحيحها أو حذف حسابك بمراسلة support@exeu.example.', 'You can request a copy of your data, correct it or delete your account by writing to support@exeu.example.'],
    ['ملفات الارتباط', 'Cookies', 'نستخدم تخزينًا محليًا لحفظ جلسة الدخول واللغة المفضلة.', 'We use local storage to keep your session and preferred language.'],
  ] },
  terms: { ar: 'شروط الاستخدام', en: 'Terms of use', introAr: 'نص إرشادي، يُراجع قبل الإطلاق الرسمي.', introEn: 'Guideline text, to be reviewed before the official launch.', secs: [
    ['قبول الشروط', 'Acceptance', 'باستخدامك إكسيو فإنك توافق على هذه الشروط. إن لم توافق فلا تستخدم الخدمة.', 'By using Exeu you agree to these terms. If you do not agree, please do not use the service.'],
    ['الحسابات', 'Accounts', 'أنت مسؤول عن صحة بياناتك وسرية كلمة المرور. يجب أن يكون المورد جهة تجارية قائمة.', 'You are responsible for accurate details and for keeping your password secret. Suppliers must be registered businesses.'],
    ['المحتوى والمنتجات', 'Content and products', 'يلتزم المورد بدقة بيانات المنتجات والأسعار. نحتفظ بحق إزالة أي محتوى مخالف أو مضلل.', 'Suppliers must keep product data and prices accurate. We may remove misleading or non-compliant content.'],
    ['الدفع وضمان التجارة', 'Payment and Trade Assurance', 'تتم المدفوعات المؤهلة عبر ضمان التجارة. تفاصيل الرسوم تظهر قبل تأكيد الطلب.', 'Eligible payments run through Trade Assurance. Fee details appear before you confirm an order.'],
    ['المسؤولية', 'Liability', 'إكسيو منصة وساطة، ولا تتحمل مسؤولية جودة أو توريد السلع خارج نطاق ضمان التجارة.', 'Exeu is an intermediary platform and is not liable for goods quality or supply outside Trade Assurance coverage.'],
    ['القانون الواجب التطبيق', 'Governing law', 'تخضع هذه الشروط لقوانين جمهورية مصر العربية.', 'These terms are governed by the laws of the Arab Republic of Egypt.'],
  ] },
  verification: { ar: 'التوثيق والمراجعة', en: 'Verification and review', introAr: 'كيف نتأكد من موثوقية الموردين والمنتجات.', introEn: 'How we check suppliers and products.', secs: [
    ['توثيق المورد', 'Supplier verification', 'نراجع السجل التجاري والبطاقة الضريبية وبيانات التواصل قبل منح علامة «موثّق».', 'We check the commercial register, tax card and contact details before awarding the "Verified" badge.'],
    ['الفحص الميداني', 'On-site audit', 'يمكن للمورد طلب فحص ميداني للمصنع ليحصل على شارة «مفحوص».', 'Suppliers can request an on-site factory audit to earn the "Audited" badge.'],
    ['مراجعة المنتجات', 'Product review', 'تُراجع المنتجات الجديدة من فريق المنصة قبل ظهورها في البحث.', 'New products are reviewed by our team before they appear in search.'],
    ['كيف أطلب التوثيق؟', 'How to apply', 'من لوحة المورد اختر «التوثيق» ثم أرسل الطلب. تظهر الحالة في حسابك.', 'In the supplier dashboard choose "Verification" and submit the request. The status appears in your account.'],
  ] },
};
export function PolicyPage({ kind }: { kind: string }) {
  const lang = useLang(); const en = lang === 'en'; const p = POLICIES[kind];
  const other = Object.keys(POLICIES).filter((k) => k !== kind);
  return (
    <SiteShell lang={lang} active={kind}>
      <div style={{ background: BG, padding: '40px 0 28px' }}><div style={wrap}><h1 style={h1}>{en ? p.en : p.ar}</h1><div style={{ color: MUTED }}>{en ? p.introEn : p.introAr}</div></div></div>
      <div style={{ ...wrap, padding: '28px 24px', maxWidth: 860 }}>
        {p.secs.map(([a, e, ba, be], i) => <section key={a} style={{ marginBottom: 22 }}><h2 style={{ fontSize: 19, color: NAVY, margin: '0 0 6px' }}>{i + 1}. {en ? e : a}</h2><p style={{ lineHeight: 2, color: '#3B4A60', margin: 0 }}>{en ? be : ba}</p></section>)}
        <div style={{ borderTop: `1px solid ${LINE}`, paddingTop: 16, display: 'flex', gap: 14, flexWrap: 'wrap' }}>{other.map((k) => <Link key={k} to={`/${lang}/${k}`} style={{ color: ORANGE, fontWeight: 700 }}>{en ? POLICIES[k].en : POLICIES[k].ar}</Link>)}<Link to={`/${lang}/contact`} style={{ color: ORANGE, fontWeight: 700 }}>{en ? 'Contact us' : 'تواصل معنا'}</Link></div>
      </div>
    </SiteShell>
  );
}

/* ---------------- Product listing (category / search / image search) ---------------- */
export interface Prod { id: number; titleEn: string; titleAr: string; priceMin: number; priceMax: number; moq: number; moqUnit: string; imageUrl?: string | null; categoryId: number; supplierNameEn: string; supplierNameAr: string; verified: boolean; sold: number }
export interface Cat { id: number; slug: string }
export function ProductCard({ p, lang, cats, eager }: { p: Prod; lang: Lang; cats: Cat[]; eager?: boolean }) {
  const en = lang === 'en'; const nav = useNavigate();
  const slug = cats.find((c) => c.id === p.categoryId)?.slug;
  const img = p.imageUrl || catSrc(CATEGORIES.find((c) => c.slug === slug)?.img ?? 'materials');
  return (
    <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, overflow: 'hidden', color: INK, display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
    <FavButton p={p} lang={lang} />
    <Link to={`/${lang}/product-detail?id=${p.id}`} style={{ textDecoration: 'none', color: INK, display: 'block', flex: 1 }}>
      <div style={{ aspectRatio: '4 / 3', background: BG }}><ProductThumb imageUrl={p.imageUrl} slug={slug} lang={lang} title={en ? p.titleEn : p.titleAr} seed={typeof p.id === 'number' ? p.id : undefined} /></div>
      <div style={{ padding: 12 }}>
        <div style={{ fontWeight: 700, fontSize: 14, lineHeight: 1.5, height: 42, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{en ? p.titleEn : p.titleAr}</div>
        <div style={{ color: ORANGE, fontWeight: 800, fontSize: 16, marginTop: 6 }}>{egp(p.priceMin, lang)} - {egp(p.priceMax, lang, true)}</div>
        <div style={{ fontSize: 12.5, marginTop: 6, color: '#3B4A60' }}>{en ? p.supplierNameEn : p.supplierNameAr}{p.verified && <span style={{ color: '#16A34A', fontWeight: 700 }}> ✓ {en ? 'Verified' : 'موثّق'}</span>}</div>
      </div>
    </Link>
    <button onClick={() => { void addToCart(p.id, 1, lang, nav); }} style={{ margin: '0 12px 12px', padding: '9px 10px', border: `1.5px solid ${ORANGE}`, background: '#fff', color: ORANGE, borderRadius: 10, fontWeight: 800, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' }}>{en ? 'Add to cart' : 'أضف للسلة'}</button>
    </div>
  );
}
export function ProductGrid({ items, lang, cats }: { items: Prod[]; lang: Lang; cats: Cat[] }) {
  const w = useViewportWidth();
  return <div style={{ display: 'grid', gridTemplateColumns: `repeat(${w < 520 ? 2 : w < 900 ? 3 : 4}, 1fr)`, gap: 16 }}>{items.map((p) => <ProductCard key={p.id} p={p} lang={lang} cats={cats} />)}</div>;
}
export function ListingPage({ mode }: { mode: 'category' | 'all' }) {
  const lang = useLang(); const en = lang === 'en'; const { slug } = useParams(); const [sp, setSp] = useSearchParams(); const nav = useNavigate();
  const [cats, setCats] = useState<Cat[]>([]); const [items, setItems] = useState<Prod[] | null>(null); const [total, setTotal] = useState(0);
  const cat = mode === 'category' ? CATEGORIES.find((c) => c.slug === slug) : undefined;
  const q = sp.get('q') ?? ''; const sort = sp.get('sort') ?? 'new'; const verified = sp.get('verified') === '1'; const moq = sp.get('moq') ?? '';
  const mob = useViewportWidth() < 760;
  useEffect(() => { api<Cat[]>('/categories').then(setCats).catch(() => undefined); }, []);
  useEffect(() => {
    if (mode === 'category' && !cats.length) return;
    const id = cat ? cats.find((c) => c.slug === cat.slug)?.id : undefined;
    const qs = new URLSearchParams({ pageSize: '60', sort: sort === 'new' ? '' : sort });
    if (id) qs.set('categoryId', String(id)); if (q) qs.set('q', q); if (verified) qs.set('verified', 'true');
    setItems(null);
    api<{ total: number; items: Prod[] }>(`/products?${qs}`).then((r) => { setItems(r.items); setTotal(r.total); }).catch(() => setItems([]));
  }, [slug, q, sort, verified, moq, cats.length, mode]);
  const upd = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }); };
  const title = cat ? (en ? cat.en : cat.ar) : q ? (en ? `Results for "${q}"` : `نتائج البحث عن «${q}»`) : en ? 'All products' : 'كل المنتجات';
  const chip = (on: boolean): React.CSSProperties => ({ border: `2px solid ${on ? ORANGE : '#C9D3E0'}`, background: on ? ORANGE : '#fff', color: on ? '#fff' : NAVY, borderRadius: 999, padding: mob ? '7px 13px' : '10px 20px', fontSize: mob ? 13.5 : 16, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap', flex: '0 0 auto', boxShadow: on ? '0 4px 12px rgba(192,146,43,.35)' : '0 1px 3px rgba(20,33,61,.08)', transition: 'transform .12s, box-shadow .12s, background .12s' });
  const ico = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
  return (
    <SiteShell lang={lang} active={mode === 'category' ? `category/${slug}` : 'products'}>
      <div style={{ background: BG, padding: '26px 0 18px' }}><div style={wrap}>
        <div style={{ color: MUTED, fontSize: 13, marginBottom: 6 }}><Link to={`/${lang}/home`} style={{ color: MUTED }}>{en ? 'Home' : 'الرئيسية'}</Link> › <Link to={`/${lang}/categories`} style={{ color: MUTED }}>{en ? 'Categories' : 'الفئات'}</Link>{cat && <> › {en ? cat.en : cat.ar}</>}</div>
        <h1 style={h1}>{title}</h1>
        <div style={{ color: MUTED }}>{items ? (en ? `${total} products` : `${total} منتج`) : '...'}</div>
        <style>{`.lf-chip:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(192,146,43,.28)!important;border-color:#C0922B!important}.lf-chip:active{transform:scale(.97)}.lf-row{scrollbar-width:none}.lf-row::-webkit-scrollbar{display:none}`}</style>
        {cat && <div className="lf-row" style={{ display: 'flex', gap: 10, flexWrap: mob ? 'nowrap' : 'wrap', overflowX: mob ? 'auto' : 'visible', margin: mob ? '14px -16px 0' : '16px 0 0', padding: mob ? '4px 16px 8px' : 0 }}>{cat.subs.map((s) => { const v = en ? s.qEn : s.qAr; return <button key={s.ar} className="lf-chip" onClick={() => upd('q', q === v ? '' : v)} style={chip(q === v)}>{ico('M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01')}{en ? s.en : s.ar}</button>; })}</div>}
      </div></div>
      <div style={{ ...wrap, padding: '18px 24px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button className="lf-chip" onClick={() => upd('verified', verified ? '' : '1')} style={chip(verified)}>{ico('M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5L16 9.5')} {en ? 'Verified suppliers' : 'موردون موثقون'}</button>
        
        <select className="lf-chip" value={sort} onChange={(e) => upd('sort', e.target.value === 'new' ? '' : e.target.value)} style={{ ...chip(sort !== 'new' && !!sort), appearance: 'auto', marginInlineStart: mob ? 0 : 'auto' }}><option value="new">{en ? 'Newest' : 'الأحدث'}</option><option value="price">{en ? 'Lowest price' : 'الأقل سعرًا'}</option><option value="sold">{en ? 'Best selling' : 'الأكثر مبيعًا'}</option></select>
      </div>
      <div style={{ ...wrap, padding: '0 24px' }}>
        {items === null ? <div style={{ padding: 60, textAlign: 'center', color: MUTED }}>...</div> : items.length === 0 ? (
          <div style={{ padding: '50px 0', textAlign: 'center' }}><b style={{ fontSize: 20, color: NAVY }}>{en ? 'No products match yet' : 'لا توجد منتجات مطابقة بعد'}</b><p style={{ color: MUTED }}>{en ? 'Tell suppliers what you need and receive quotes.' : 'اطلب ما تحتاجه واستلم عروضًا من الموردين.'}</p><Link to={`/${lang}/rfq`} style={btn}>{en ? 'Request a quote' : 'اطلب عرض سعر'}</Link> <button style={btn2} onClick={() => nav(`/${lang}/products`)}>{en ? 'All products' : 'كل المنتجات'}</button></div>
        ) : <ProductGrid items={items} lang={lang} cats={cats} />}
      </div>
    </SiteShell>
  );
}

/* ---------------- Search by image ---------------- */
export function ImageSearchPage() {
  const lang = useLang(); const en = lang === 'en'; const nav = useNavigate();
  const [preview, setPreview] = useState<string | null>(null);
  const [kw, setKw] = useState('');
  const t = (a: string, e: string) => (en ? e : a);
  const onFile = (f?: File) => { if (!f) return; setPreview(URL.createObjectURL(f)); };
  const samples = useMemo(() => CATEGORIES.map((c) => ({ ...c })), []);
  return (
    <SiteShell lang={lang} active="image-search">
      <div style={{ maxWidth: 640, margin: '0 auto', padding: '36px 24px', textAlign: 'center' }}>
        <h1 style={h1}>{t('البحث بالصورة', 'Search by image')}</h1>
        <p style={{ color: MUTED }}>{t('التقط أو حمّل صورة للبحث عن منتجات مشابهة', 'Take or upload a photo to find similar products')}</p>
        <label style={{ ...btn, display: 'block', padding: '18px 24px', borderRadius: 16, fontSize: 17, cursor: 'pointer', background: `linear-gradient(135deg, #E3BC5B, ${ORANGE})` }}>
          {t('التقط أو حمّل صورة من معرض الصور', 'Take or upload a photo from your gallery')}
          <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {preview && <div style={{ marginTop: 22 }}>
          <img alt="" src={preview} style={{ maxWidth: 220, maxHeight: 220, borderRadius: 14, border: `1px solid ${LINE}` }} />
          <p style={{ color: MUTED, fontSize: 14 }}>{t('اختر الفئة الأقرب لصورتك أو اكتب كلمة للبحث. (مطابقة الصور البصرية الكاملة تحتاج خدمة خارجية، وهذه نسخة مبسطة تعتمد على الفئة والكلمة.)', 'Pick the category closest to your photo or type a keyword. (True visual matching needs an external service; this simple version matches by category and keyword.)')}</p>
          <form onSubmit={(e) => { e.preventDefault(); nav(`/${lang}/products?q=${encodeURIComponent(kw)}`); }} style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder={t('كلمة للبحث', 'Keyword')} style={{ padding: '10px 14px', border: `1px solid ${LINE}`, borderRadius: 10, fontFamily: 'inherit', fontSize: 15 }} /><button style={btn}>{t('بحث', 'Search')}</button>
          </form>
        </div>}
        <p style={{ marginTop: 28, color: MUTED }}>{t('ما عندك صورة؟ جرّب إحدى هذه الفئات:', 'No photo? Try one of these categories:')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {samples.map((c) => <Link key={c.slug} to={catUrl(lang, c.slug)} style={{ background: BG, borderRadius: 12, overflow: 'hidden', textDecoration: 'none', color: INK }}><img alt="" src={catSrc(c.img)} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block' }} /><div style={{ padding: 8, fontSize: 13, fontWeight: 700 }}>{en ? c.en : c.ar}</div></Link>)}
        </div>
      </div>
    </SiteShell>
  );
}

/* ---------------- Categories (Alibaba-style: rail + pane) ---------------- */
export function CategoriesPage() {
  const lang = useLang(); const en = lang === 'en'; const mob = useViewportWidth() < 760; const [sp, setSp] = useSearchParams();
  const cur = CATEGORIES.find((c) => c.slug === sp.get('c')) ?? CATEGORIES[0];
  const q = sp.get('q') ?? '';
  const [cats, setCats] = useState<Cat[]>([]); const [items, setItems] = useState<Prod[] | null>(null); const [total, setTotal] = useState(0);
  useEffect(() => { api<Cat[]>('/categories').then(setCats).catch(() => undefined); }, []);
  useEffect(() => {
    if (!cats.length) return;
    const id = cats.find((c) => c.slug === cur.slug)?.id;
    const qs = new URLSearchParams({ pageSize: '24' });
    if (id) qs.set('categoryId', String(id)); if (q) qs.set('q', q);
    setItems(null);
    api<{ total: number; items: Prod[] }>(`/products?${qs}`).then((r) => { setItems(r.items); setTotal(r.total); }).catch(() => setItems([]));
  }, [cur.slug, q, cats.length]);
  const pick = (slug: string, sq = '') => { const n = new URLSearchParams(); n.set('c', slug); if (sq) n.set('q', sq); setSp(n, { replace: true }); };
  const railW = mob ? 88 : 264;
  return (
    <SiteShell lang={lang} active="categories">
      <style>{'.cp-rail{scrollbar-width:thin}.cp-row{transition:background .15s,color .15s}.cp-row:hover{background:rgba(192,146,43,.1)}.cp-sub{transition:transform .15s,box-shadow .15s}.cp-sub:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(10,50,112,.14)}'}</style>
      <div style={{ ...wrap, padding: mob ? '12px 10px 24px' : '22px 24px 40px' }}>
        <div style={{ color: MUTED, fontSize: 13, marginBottom: 10 }}><Link to={`/${lang}/home`} style={{ color: MUTED }}>{en ? 'Home' : 'الرئيسية'}</Link> › {en ? 'All categories' : 'كل الفئات'}</div>
        <div data-testid="cat-layout" style={{ display: 'flex', gap: mob ? 10 : 24, alignItems: 'flex-start' }}>
          <nav data-testid="cat-rail" aria-label={en ? 'Categories' : 'الفئات'} className="cp-rail" style={{ flex: `0 0 ${railW}px`, width: railW, position: 'sticky', top: mob ? 64 : 150, maxHeight: mob ? 'calc(100vh - 140px)' : 'calc(100vh - 170px)', overflowY: 'auto', background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: mob ? 6 : 8, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: mob ? 4 : 4 }}>
            {CATEGORIES.map((c) => {
              const on = c.slug === cur.slug;
              return (
                <button key={c.slug} className="cp-row" data-active={on ? '1' : '0'} aria-current={on ? 'true' : undefined} onClick={() => pick(c.slug)} style={{ display: 'flex', flexDirection: mob ? 'column' : 'row', alignItems: 'center', gap: mob ? 4 : 12, textAlign: mob ? 'center' : 'start', border: 0, cursor: 'pointer', fontFamily: 'inherit', borderRadius: 12, padding: mob ? '8px 2px' : '9px 12px', background: on ? ORANGE : 'transparent', color: on ? '#fff' : NAVY, fontWeight: on ? 800 : 700, fontSize: mob ? 11.5 : 15, lineHeight: 1.3, boxShadow: on ? '0 6px 14px rgba(192,146,43,.32)' : 'none' }}>
                  <img alt="" src={catSrc(c.img)} style={{ width: mob ? 40 : 40, height: mob ? 40 : 40, borderRadius: '50%', objectFit: 'cover', flex: '0 0 auto', border: on ? '2px solid #fff' : `1px solid ${LINE}` }} />
                  <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{en ? c.en : c.ar}</span>
                </button>
              );
            })}
          </nav>
          <section data-testid="cat-pane" style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              <h1 style={{ ...h1, fontSize: mob ? 20 : 28, margin: 0 }}>{en ? cur.en : cur.ar}</h1>
              <Link to={catUrl(lang, cur.slug)} style={{ color: ORANGE, fontWeight: 800, fontSize: mob ? 13 : 15, textDecoration: 'none' }}>{en ? 'View all →' : 'عرض الكل ←'}</Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: mob ? 'repeat(2, minmax(0,1fr))' : 'repeat(auto-fill, minmax(190px, 1fr))', gap: mob ? 8 : 12, marginBottom: 20 }}>
              <button className="cp-sub" onClick={() => pick(cur.slug)} style={{ border: `1.5px solid ${!q ? ORANGE : LINE}`, background: !q ? 'rgba(192,146,43,.1)' : '#fff', color: NAVY, borderRadius: 12, padding: mob ? '10px 8px' : '12px 14px', fontWeight: 800, fontSize: mob ? 13 : 14.5, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center' }}>{en ? 'All' : 'الكل'}</button>
              {cur.subs.map((s) => { const sq = en ? s.qEn : s.qAr; const on = q === sq; return (
                <button key={s.ar} className="cp-sub" onClick={() => pick(cur.slug, sq)} style={{ border: `1.5px solid ${on ? ORANGE : LINE}`, background: on ? 'rgba(192,146,43,.1)' : '#fff', color: NAVY, borderRadius: 12, padding: mob ? '10px 8px' : '12px 14px', fontWeight: 700, fontSize: mob ? 13 : 14.5, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', overflowWrap: 'anywhere' }}>{en ? s.en : s.ar}</button>
              ); })}
            </div>
            <div style={{ color: MUTED, fontSize: 13, marginBottom: 10 }}>{items ? (en ? `${total} products` : `${total} منتج`) : '...'}</div>
            {items === null ? <div style={{ padding: 40, textAlign: 'center', color: MUTED }}>...</div> : items.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center' }}><b style={{ fontSize: 18, color: NAVY }}>{en ? 'No products match yet' : 'لا توجد منتجات مطابقة بعد'}</b></div>
            ) : <ProductGrid items={items} lang={lang} cats={cats} />}
          </section>
        </div>
      </div>
    </SiteShell>
  );
}
