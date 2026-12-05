import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { CATEGORIES, catUrl } from './data';
import { ProductCard, type Cat, type Prod } from './pages';
import { BG, INK, LINE, MUTED, NAVY, ORANGE, SiteShell, type Lang } from './SiteShell';
import { useViewportWidth } from '../lib/useViewportWidth';

/* Free, rule-based "Exeu AI": understands a short description with keyword/synonym rules (no paid AI service). */
const norm = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set(('i we you need want looking for a an the of to in on with from and or for me my our some any please can buy get ' + 'انا نحن عايز عاوز اريد نريد ابحث عن ابغي محتاج احتاج مطلوب في من الى علي على مع او و لي لنا ممكن لو سمحت شراء اشتري كمية قطعه قطع حوالي تقريبا').split(' '));
const stem = (w: string) => (w.startsWith('ال') && w.length > 4 ? w.slice(2) : w);

interface Rule { cat: string; words: string[]; terms: string[] }
const RULES: Rule[] = [
  { cat: 'apparel-textiles', words: ['قماش', 'اقمشه', 'قطن', 'ملاءات', 'ملايات', 'مناشف', 'فوط', 'ملابس', 'نسيج', 'تيشيرت', 'fabric', 'cotton', 'towel', 'sheet', 'textile', 'garment', 'shirt'], terms: ['قماش', 'قطن', 'fabric', 'cotton'] },
  { cat: 'food-agriculture', words: ['تمور', 'بلح', 'برتقال', 'فاكهه', 'توابل', 'كمون', 'زيت', 'غذاء', 'غذائيه', 'خضار', 'dates', 'orange', 'fruit', 'spice', 'food', 'oil', 'rice', 'vegetable'], terms: ['تمور', 'برتقال', 'dates', 'orange'] },
  { cat: 'furniture-wood', words: ['اثاث', 'خشب', 'طاوله', 'مكتب', 'كرسي', 'furniture', 'wood', 'table', 'desk', 'chair', 'sofa'], terms: ['طاولة', 'مكتب', 'table', 'desk'] },
  { cat: 'ceramics-stone', words: ['سيراميك', 'بورسلين', 'بلاط', 'رخام', 'جرانيت', 'ceramic', 'porcelain', 'tile', 'tiles', 'marble', 'granite', 'stone'], terms: ['بلاط', 'tiles'] },
  { cat: 'leather-bags', words: ['جلد', 'جلود', 'حقيبه', 'حقائب', 'شنطه', 'شنط', 'حزام', 'leather', 'bag', 'bags', 'belt', 'handbag'], terms: ['حقيبة', 'bag', 'leather'] },
  { cat: 'chemicals-plastics', words: ['بلاستيك', 'كيماويات', 'زجاجات', 'حبيبات', 'plastic', 'chemical', 'chemicals', 'bottle', 'bottles', 'granules'], terms: ['زجاجات', 'bottle'] },
  { cat: 'machinery-equipment', words: ['ماكينه', 'ماكينات', 'معدات', 'الات', 'ري', 'machine', 'machinery', 'equipment', 'irrigation', 'packing'], terms: ['ماكينة', 'machine'] },
  { cat: 'building-materials', words: ['طوب', 'اسمنت', 'لاصق', 'بناء', 'brick', 'bricks', 'cement', 'adhesive', 'construction'], terms: ['طوب', 'brick'] },
  { cat: 'packaging-printing', words: ['كراتين', 'تغليف', 'تعبئه', 'طباعه', 'اكياس', 'carton', 'cartons', 'packaging', 'printing', 'box', 'boxes'], terms: ['كراتين', 'carton'] },
  { cat: 'services', words: ['موقع', 'ووردبريس', 'wordpress', 'تصميم', 'تسويق', 'seo', 'شحن', 'تخليص', 'تمويل', 'فحص', 'ترجمه', 'تدريب', 'تصوير', 'website', 'design', 'marketing', 'shipping', 'customs', 'financing', 'inspection', 'translation', 'training', 'photography', 'logo', 'خدمه', 'خدمات', 'service', 'services'], terms: ['ووردبريس', 'seo', 'تصميم', 'شحن', 'design', 'shipping'] },
];
const COUNTRIES: [string, string, string[]][] = [['Germany', 'ألمانيا', ['المانيا', 'germany']], ['United Arab Emirates', 'الإمارات', ['الامارات', 'دبي', 'uae', 'dubai', 'emirates']], ['Saudi Arabia', 'السعودية', ['السعوديه', 'saudi', 'ksa']], ['United States', 'أمريكا', ['امريكا', 'usa', 'america', 'united states']], ['United Kingdom', 'بريطانيا', ['بريطانيا', 'uk', 'britain', 'england']], ['Italy', 'إيطاليا', ['ايطاليا', 'italy']], ['France', 'فرنسا', ['فرنسا', 'france']], ['Turkey', 'تركيا', ['تركيا', 'turkey']], ['Kuwait', 'الكويت', ['الكويت', 'kuwait']], ['Qatar', 'قطر', ['قطر', 'qatar']]];
const UNITS: [RegExp, string, string][] = [[/(طن|ton|tons|tonnes)/, 'طن', 'tons'], [/(متر|m2|sqm|meter|meters)/, 'متر', 'm'], [/(حاويه|حاويات|container|containers)/, 'حاوية', 'containers'], [/(طقم|اطقم|set|sets)/, 'طقم', 'sets'], [/(قطعه|قطع|pcs|pieces|piece|units)/, 'قطعة', 'pcs']];
const EXAMPLES: [string, string][] = [['عايز 1000 طقم ملاءات سرير قطن لفنادق في ألمانيا', 'I need 1000 cotton bed sheet sets for hotels in Germany'], ['أحتاج تصميم موقع ووردبريس لشركتي', 'I need a WordPress website for my company'], ['بلاط بورسلين 60×60 حوالي 2000 متر', 'Porcelain tiles 60x60, about 2000 m²'], ['شحن حاوية من الإسكندرية إلى هامبورغ', 'Ship a container from Alexandria to Hamburg']];

interface Understood { keywords: string[]; cats: string[]; qty: number | null; unit: string; country: [string, string] | null }
function understand(text: string): Understood {
  const n = norm(text);
  const qtyM = text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/(\d),(\d{3})/g, '$1$2').match(/(\d{2,9})/);
  const qty = qtyM ? parseInt(qtyM[1], 10) : null;
  let unit = ''; for (const [re, ar] of UNITS) if (re.test(n)) { unit = ar; break; }
  const country = COUNTRIES.find(([, , keys]) => keys.some((k) => n.includes(k)));
  const tokens = n.split(' ').filter((w) => w && !STOP.has(w) && !/^\d+$/.test(w)).map(stem);
  const cats = new Set<string>(); const kws = new Set<string>();
  for (const r of RULES) { for (const t of tokens) if (r.words.some((w) => stem(norm(w)) === t || (t.length > 3 && stem(norm(w)).startsWith(t)))) { cats.add(r.cat); kws.add(t); } }
  tokens.forEach((t) => { if (t.length > 2 && !country?.[2].includes(t)) kws.add(t); });
  return { keywords: [...kws].slice(0, 8), cats: [...cats], qty, unit, country: country ? [country[0], country[1]] : null };
}

function score(p: Prod, u: Understood, cats: Cat[]): number {
  const hay = norm(`${p.titleAr} ${p.titleEn} ${p.supplierNameAr} ${p.supplierNameEn}`);
  const slug = cats.find((c) => c.id === p.categoryId)?.slug ?? '';
  let s = u.cats.includes(slug) ? 2 : 0;
  for (const k of u.keywords) if (hay.includes(k)) s += k.length > 2 ? 3 : 1;
  for (const r of RULES) if (u.cats.includes(r.cat) && r.cat === slug) for (const t of r.terms) if (u.keywords.some((k) => norm(t).includes(k) || k.includes(norm(t)))) s += 1;
  return s + (p.verified ? 0.5 : 0);
}

export function AiModePage() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en';
  const mob = useViewportWidth() < 760; const nav = useNavigate();
  const t = (a: string, e: string) => (en ? e : a);
  const [text, setText] = useState(''); const [done, setDone] = useState<string | null>(null);
  const [all, setAll] = useState<Prod[]>([]); const [cats, setCats] = useState<Cat[]>([]);
  useEffect(() => { api<{ items: Prod[] }>('/products?pageSize=100').then((r) => setAll(r.items)).catch(() => undefined); api<Cat[]>('/categories').then(setCats).catch(() => undefined); }, []);
  const u = useMemo(() => (done ? understand(done) : null), [done]);
  const results = useMemo(() => (u ? all.map((p) => [p, score(p, u, cats)] as const).filter(([, s]) => s >= 3).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([p]) => p) : []), [u, all, cats]);
  const suppliers = useMemo(() => [...new Map(results.map((p) => [p.supplierNameEn, p])).values()].slice(0, 6), [results]);
  const catName = (slug: string) => { const c = CATEGORIES.find((x) => x.slug === slug); return c ? (en ? c.en : c.ar) : slug; };
  const rfqUrl = () => { const q = new URLSearchParams(); const title = (done ?? '').slice(0, 120); q.set('title', title); if (u?.qty) q.set('quantity', String(u.qty)); q.set('details', `${done ?? ''}${u?.country ? (en ? ` | Destination: ${u.country[0]}` : ` | الوجهة: ${u.country[1]}`) : ''}`); return `/${lang}/rfq?${q.toString()}`; };
  const run = () => { if (text.trim().length >= 3) setDone(text.trim()); };
  const card: React.CSSProperties = { background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 20 };
  const chip: React.CSSProperties = { display: 'inline-block', background: '#F1F5FA', color: NAVY, borderRadius: 999, padding: '5px 14px', fontSize: 13.5, fontWeight: 700 };
  return (
    <SiteShell lang={lang} active="ai-mode">
      <section style={{ background: `linear-gradient(135deg, ${NAVY}, #12426f)`, color: '#fff', padding: mob ? '34px 0' : '56px 0' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 20px' }}>
          <div style={{ display: 'inline-block', background: '#E3BC5B', color: NAVY, fontWeight: 800, fontSize: 13, padding: '4px 14px', borderRadius: 999 }}>{t('Exeu AI', 'Exeu AI')}</div>
          <h1 style={{ fontSize: mob ? 26 : 38, margin: '14px 0 8px', fontWeight: 800, lineHeight: 1.35 }}>{t('اوصف ما تحتاجه، ونقترح لك المنتجات والموردين', 'Describe what you need and we suggest products and suppliers')}</h1>
          <p style={{ color: '#C9D4E3', margin: '0 0 18px', lineHeight: 1.9 }}>{t('اكتب بكلماتك: المنتج والكمية والوجهة. نفهم الكلمات المفتاحية، ونعرض أنسب النتائج، وبضغطة واحدة تحوّلها إلى طلب عرض سعر.', 'Write in your own words: the product, quantity and destination. We pick out the keywords, show the best matches, and turn it into a quote request in one click.')}</p>
          <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run(); }} rows={3} placeholder={t('مثال: عايز 1000 طقم ملاءات سرير قطن لفنادق في ألمانيا', 'Example: I need 1000 cotton bed sheet sets for hotels in Germany')} style={{ width: '100%', boxSizing: 'border-box', borderRadius: 14, border: 0, padding: 16, fontSize: 16, fontFamily: 'inherit', direction: en ? 'ltr' : 'rtl', color: INK }} />
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
            <button onClick={run} style={{ background: ORANGE, color: '#fff', border: 0, borderRadius: 12, padding: '12px 28px', fontWeight: 800, fontSize: 16, cursor: 'pointer', fontFamily: 'inherit' }}>{t('اقترح لي', 'Suggest')}</button>
            {EXAMPLES.map(([a, e]) => <button key={a} onClick={() => { setText(en ? e : a); setDone(en ? e : a); }} style={{ background: 'rgba(255,255,255,.12)', color: '#fff', border: '1px solid rgba(255,255,255,.3)', borderRadius: 999, padding: '6px 14px', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>{en ? e : a}</button>)}
          </div>
        </div>
      </section>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '28px 20px 12px' }}>
        {!done && <div style={{ ...card, color: MUTED, lineHeight: 1.9 }}>{t('نقطة مهمة: هذه الخاصية تعتمد على مطابقة ذكية للكلمات والمرادفات داخل كتالوج المنصة، وليست نموذج ذكاء اصطناعي توليديًا مدفوعًا.', 'Note: this feature uses smart keyword and synonym matching over the marketplace catalog. It is not a paid generative AI model.')}</div>}
        {u && <>
          <div style={{ ...card, marginBottom: 20 }}>
            <b style={{ color: NAVY }}>{t('ما فهمناه من طلبك', 'What we understood')}</b>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
              {u.cats.map((c) => <Link key={c} to={catUrl(lang, c)} style={{ ...chip, background: '#FDE8DC', color: '#B4470F', textDecoration: 'none' }}>{catName(c)}</Link>)}
              {u.keywords.map((k) => <span key={k} style={chip}>{k}</span>)}
              {u.qty && <span style={{ ...chip, background: '#E7F6EC', color: '#166534' }}>{t('الكمية', 'Quantity')}: {u.qty.toLocaleString('en-US')} {u.unit}</span>}
              {u.country && <span style={{ ...chip, background: '#E8F0FE', color: '#1D4ED8' }}>{t('الوجهة', 'Destination')}: {en ? u.country[0] : u.country[1]}</span>}
              {u.keywords.length === 0 && <span style={{ color: MUTED }}>{t('لم نجد كلمات واضحة، جرّب وصفًا أطول.', 'No clear keywords found, try a longer description.')}</span>}
            </div>
          </div>
          <h2 style={{ fontSize: 22, color: NAVY, margin: '0 0 12px' }}>{results.length ? t('منتجات مقترحة', 'Suggested products') : t('لا توجد نتائج مطابقة تمامًا', 'No exact matches')}</h2>
          {results.length > 0 && <div style={{ display: 'grid', gridTemplateColumns: mob ? 'repeat(2, 1fr)' : 'repeat(auto-fill, minmax(210px, 1fr))', gap: 14 }}>{results.map((p) => <ProductCard key={p.id} p={p} lang={lang} cats={cats} />)}</div>}
          {suppliers.length > 0 && <div style={{ marginTop: 22 }}><b style={{ color: NAVY }}>{t('موردون مناسبون', 'Matching suppliers')}</b><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>{suppliers.map((p) => <Link key={p.supplierNameEn} to={`/${lang}/supplier-search`} style={{ ...chip, background: '#fff', border: `1px solid ${LINE}`, textDecoration: 'none' }}>{en ? p.supplierNameEn : p.supplierNameAr}{p.verified ? ' ✓' : ''}</Link>)}</div></div>}
          <div style={{ marginTop: 26, background: '#FDE8DC', borderRadius: 20, padding: mob ? 20 : 30, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div><b style={{ color: NAVY, fontSize: 20 }}>{t('لم تجد ما تريد بالضبط؟', 'Not exactly what you need?')}</b><div style={{ color: '#5B6B82', marginTop: 4 }}>{t('حوّل وصفك إلى طلب عرض سعر وسيصلك الرد من موردين موثّقين.', 'Turn your description into a quote request and verified suppliers will reply.')}</div></div>
            <button onClick={() => nav(rfqUrl())} style={{ background: ORANGE, color: '#fff', border: 0, borderRadius: 12, padding: '13px 28px', fontWeight: 800, fontSize: 16, cursor: 'pointer', fontFamily: 'inherit' }}>{t('أرسل طلب عرض سعر', 'Send a quote request')}</button>
          </div>
        </>}
      </div>
      <div style={{ background: BG, height: 1 }} />
    </SiteShell>
  );
}
