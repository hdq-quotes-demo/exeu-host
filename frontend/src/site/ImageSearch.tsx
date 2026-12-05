import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { CATEGORIES, catUrl, catSrc } from './data';
import { BG, INK, LINE, MUTED, NAVY, ORANGE, SiteShell, type Lang } from './SiteShell';
import { ProductCard, type Cat, type Prod } from './pages';

/* Free, in-browser image search: MobileNet (TensorFlow.js, bundled with the site, no external CDN or paid service) names what is in the photo;
   the names are mapped to catalog categories and keywords, then matching products and suppliers are listed. */
declare global { interface Window { tf?: unknown; mobilenet?: { load: (o: { version: number; alpha: number; modelUrl?: string }) => Promise<{ classify: (i: HTMLImageElement, k: number) => Promise<{ className: string; probability: number }[]> }> } } }
const load = (src: string) => new Promise<void>((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = () => res(); s.onerror = () => rej(new Error('load')); document.head.appendChild(s); });
/** Decode the chosen File itself (not the preview element) into a canvas the model can read. */
async function toCanvas(f: File): Promise<HTMLCanvasElement> {
  let src: CanvasImageSource & { width: number; height: number };
  try { src = await createImageBitmap(f); } catch {
    const u = URL.createObjectURL(f); const im = new Image(); im.src = u; await im.decode(); src = im; 
  }
  const sc = Math.min(1, 448 / Math.max(src.width, src.height)); const w = Math.max(1, Math.round(src.width * sc)), h = Math.max(1, Math.round(src.height * sc));
  if (!src.width || !src.height) throw new Error('Image could not be decoded');
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(src, 0, 0, w, h); return c;
}
let modelP: ReturnType<NonNullable<Window['mobilenet']>['load']> | null = null;
async function model() {
  if (!modelP) { await load('/lib/tf.min.js'); await load('/lib/mobilenet.min.js'); const T = window.tf as Record<string, (u: string, o?: unknown) => Promise<unknown>>; for (const k of ['loadGraphModel', 'loadLayersModel']) { const orig = T[k]; T[k] = (u: string, o?: unknown) => orig.call(T, /tfhub|kaggle|storage\.googleapis/.test(String(u)) ? '/model' : u, o); } modelP = window.mobilenet!.load({ version: 1, alpha: 0.75 }); }
  return modelP;
}
// ImageNet label patterns -> [category slug, keyword]
const MAP: [RegExp, string, string][] = [
  [/backpack|purse|handbag|wallet|pouch|sandal|shoe|loafer|boot|clog|sneaker|holster|leather|belt/i, 'leather-bags', 'bag'],
  [/chair|table|desk|wardrobe|sofa|couch|bookcase|bench|cabinet|drawer|crib|rocking|four-poster|chiffonier|dining|lumber|plank|wood/i, 'furniture-wood', 'table'],
  [/towel|sweatshirt|jersey|jean|shirt|suit|cloth|fabric|wool|sock|diaper|quilt|pajama|bath|cardigan|sarong|poncho|velvet|knit|blanket|bed|sheet|scarf/i, 'apparel-textiles', 'cotton'],
  [/tile|mosaic|pot|vase|porcelain|bowl|plate|teapot|cup|jar|jug|pitcher|ceramic|mortar|earthenware|china/i, 'ceramics-stone', 'tile'],
  [/pepper|lemon|orange|banana|zucchini|cucumber|mushroom|broccoli|strawberry|pomegranate|fig|apple|corn|onion|garlic|spice|date|olive|squash|artichoke|cauliflower|bean|grocery|pineapple|jackfruit/i, 'food-agriculture', 'orange'],
  [/brick|stone|wall|cement|concrete|marble|granite|tile roof|slate|pavement|bannister/i, 'building-materials', 'brick'],
  [/bottle|barrel|drum|canister|plastic|bucket|pail|can|tub|jerrycan|container|detergent|syringe/i, 'chemicals-plastics', 'plastic'],
  [/carton|box|packet|envelope|bag|crate|package|paper|wrapper/i, 'packaging-printing', 'box'],
  [/machine|tractor|forklift|crane|drill|saw|pump|engine|generator|motor|screw|hammer|tool|gear|harvester|lawn/i, 'machinery-equipment', 'machine'],
];
function normKw(raw: unknown): Map<string, string[]> {
  const m = new Map<string, string[]>(); const put = (k: unknown, v: unknown) => { const key = String(k ?? '').split(',')[0].trim().toLowerCase(); const arr = (Array.isArray(v) ? v : String(v ?? '').split(/[,،\n]/)).map((x) => String(x).trim()).filter(Boolean); if (key && arr.length) m.set(key, arr); };
  const r = raw as { map?: unknown; items?: unknown } | unknown[] | null;
  const src = r && !Array.isArray(r) && typeof r === 'object' ? ((r as { map?: unknown }).map ?? (r as { items?: unknown }).items ?? r) : r;
  if (Array.isArray(src)) src.forEach((x) => { const o = x as Record<string, unknown>; put(o.label ?? o.key ?? o.name, o.keywords ?? o.kw ?? o.words ?? o.ar); });
  else if (src && typeof src === 'object') Object.entries(src as Record<string, unknown>).forEach(([k, v]) => put(k, v));
  return m;
}
export function ImageSearchPage() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const [preview, setPreview] = useState<string | null>(null); const [state, setState] = useState<'idle' | 'model' | 'think' | 'done' | 'err'>('idle');
  const [labels, setLabels] = useState<string[]>([]); const [prods, setProds] = useState<Prod[]>([]); const [sups, setSups] = useState<{ id: number; companyNameEn: string; companyNameAr: string; city?: string }[]>([]);
  const [cats, setCats] = useState<Cat[]>([]); const [matched, setMatched] = useState<string[]>([]);
  const file = useRef<File | null>(null); const [errMsg, setErrMsg] = useState(''); const [shown, setShown] = useState(false);
  const analyse = async () => {
    try {
      setState('model'); const m = await model(); setState('think');
      const cv = await toCanvas(file.current!); const preds = await m.classify(cv as unknown as HTMLImageElement, 5); const names = preds.map((p) => p.className); setLabels(names);
      const cs = await api<Cat[]>('/categories'); setCats(cs);
      const hits: { slug: string; kw: string; w: number }[] = [];
      preds.forEach((p) => { for (const [re, slug, kw] of MAP) if (re.test(p.className)) { hits.push({ slug, kw, w: p.probability }); break; } });
      const bySlug = new Map<string, number>(); hits.forEach((h) => bySlug.set(h.slug, (bySlug.get(h.slug) ?? 0) + h.w));
      const slugs = [...bySlug.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s).slice(0, 2); setMatched(slugs);
      let list: Prod[] = [];
      for (const s of slugs) { const c = cs.find((x) => x.slug === s); if (c) { const r = await api<{ items: Prod[] }>(`/products?categoryId=${(c as unknown as { id: number }).id}&pageSize=12`).catch(() => ({ items: [] as Prod[] })); list = list.concat(r.items); } }
      // dashboard-editable map: ImageNet label -> Arabic/English keywords (GET /image-search-keywords). Tolerant of a few JSON shapes; failure just skips it.
      const kwMap = await api<unknown>('/image-search-keywords').then(normKw).catch(() => new Map<string, string[]>());
      for (const n of names.slice(0, 5)) { const low = n.toLowerCase(); const hit = [...kwMap.entries()].find(([k]) => low.includes(k)); const kws = hit ? hit[1] : [n.split(',')[0].trim()]; for (const kw of kws.slice(0, 3)) { const r = await api<{ items: Prod[] }>(`/products?q=${encodeURIComponent(kw)}&pageSize=8`).catch(() => ({ items: [] as Prod[] })); list = r.items.concat(list); } }
      for (const n of names.slice(0, 3)) { const w = n.split(',')[0].trim(); const r = await api<{ items: Prod[] }>(`/products?q=${encodeURIComponent(w)}&pageSize=8`).catch(() => ({ items: [] as Prod[] })); list = r.items.concat(list); }
      setProds(list.filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i).slice(0, 16));
      const all = await api<typeof sups>('/suppliers?verified=true').catch(() => []);
      const catSup = new Set<number>(); list.forEach((p) => catSup.add((p as unknown as { supplierId?: number }).supplierId ?? -1));
      setSups(all.filter((s) => catSup.has(s.id)).slice(0, 6));
      setState('done');
    } catch (e) { console.error('imgsearch', e); setErrMsg(String((e as Error)?.message || e)); setState('err'); }
  };
  const onFile = (f?: File) => { if (!f) return; file.current = f; setShown(false); setErrMsg(''); setPreview(URL.createObjectURL(f)); setState('idle'); setProds([]); setLabels([]); setMatched([]); };
  useEffect(() => { try { const d = sessionStorage.getItem('exeu.imgq'); if (!d) return; sessionStorage.removeItem('exeu.imgq'); fetch(d).then((r) => r.blob()).then((b) => onFile(new File([b], 'photo.jpg', { type: b.type || 'image/jpeg' }))); } catch { /* ignore */ } }, []); // eslint-disable-line
  const pill = { background: '#fff', border: `1px solid ${LINE}`, borderRadius: 99, padding: '4px 12px', fontSize: 13, color: INK } as const;
  return (
    <SiteShell lang={lang} active="image-search">
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 16px 50px' }}>
        <div style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 6px', color: NAVY }}>{t('البحث بالصورة', 'Search by image')}</h1>
          <p style={{ color: MUTED, margin: '0 0 16px' }}>{t('التقط أو حمّل صورة وسنعرض المنتجات والموردين المرتبطين بها.', 'Take or upload a photo and we show related products and suppliers.')}</p>
          <div style={{ display: 'grid', gap: 12, maxWidth: 360, margin: '0 auto' }}>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '16px 22px', borderRadius: 16, fontSize: 17, fontWeight: 800, cursor: 'pointer', color: '#fff', background: `linear-gradient(135deg,#E3BC5B,${ORANGE})` }}>
              <span aria-hidden>📷</span>{t('التقط صورة', 'Take a photo')}
              <input data-testid="img-camera" type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '16px 22px', borderRadius: 16, fontSize: 17, fontWeight: 800, cursor: 'pointer', color: NAVY, background: '#fff', border: `2px solid ${NAVY}` }}>
              <span aria-hidden>🖼️</span>{t('حمّل صورة', 'Upload a photo')}
              <input data-testid="img-gallery" type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
          </div>
          {preview && <div style={{ marginTop: 18 }}>
            <img alt="" src={preview} onLoad={() => setShown(true)} style={{ display: shown ? undefined : 'none', maxWidth: 240, maxHeight: 240, borderRadius: 14, border: `1px solid ${LINE}` }} />
            <div style={{ marginTop: 12 }}><button onClick={analyse} disabled={state === 'model' || state === 'think'} style={{ background: NAVY, color: '#fff', border: 0, borderRadius: 12, padding: '12px 28px', fontWeight: 800, fontSize: 16, cursor: 'pointer', fontFamily: 'inherit' }}>{state === 'model' ? t('جارٍ تحميل نموذج الصور…', 'Loading image model…') : state === 'think' ? t('جارٍ تحليل الصورة…', 'Analysing photo…') : t('بحث', 'Search')}</button></div>
          </div>}
        </div>
        {state === 'err' && <div style={{ textAlign: 'center', color: '#B42318', marginTop: 20 }}>{t('تعذّر تحليل الصورة. جرّب صورة أخرى (JPG أو PNG) أو ابحث بكلمة أو اختر فئة.', 'Could not analyse this photo. Try another image (JPG or PNG), a keyword, or pick a category.')}{errMsg && <div style={{ fontSize: 12, marginTop: 4, direction: 'ltr' }}>{errMsg.slice(0, 140)}</div>}</div>}
        {state === 'done' && <div style={{ marginTop: 26 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}><b>{t('ما تعرّفنا عليه:', 'We recognised:')}</b>{labels.slice(0, 3).map((l) => <span key={l} style={pill}>{l.split(',')[0]}</span>)}{matched.map((s) => { const c = CATEGORIES.find((x) => x.slug === s); return c ? <Link key={s} to={catUrl(lang, s)} style={{ ...pill, background: '#FFF0E8', color: ORANGE, textDecoration: 'none', fontWeight: 700 }}>{en ? c.en : c.ar}</Link> : null; })}</div>
          {prods.length > 0 ? <>
            <h2 style={{ fontSize: 22, color: INK }}>{t('منتجات مشابهة', 'Related products')} ({prods.length})</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 14 }}>{prods.map((p) => <ProductCard key={p.id} p={p} lang={lang} cats={cats} />)}</div>
            {sups.length > 0 && <><h2 style={{ fontSize: 22, color: INK, marginTop: 26 }}>{t('موردون مرتبطون', 'Related suppliers')}</h2>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>{sups.map((s) => <Link key={s.id} to={`/${lang}/supplier-profile?id=${s.id}`} style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: '12px 16px', textDecoration: 'none', color: INK, fontWeight: 800 }}>{en ? s.companyNameEn : s.companyNameAr}<div style={{ color: MUTED, fontSize: 12.5, fontWeight: 400 }}>{s.city}</div></Link>)}</div></>}
          </> : <div style={{ background: BG, borderRadius: 14, padding: 22, textAlign: 'center', lineHeight: 1.9 }}>{t('لم نجد منتجات مطابقة لهذه الصورة. جرّب صورة أوضح أو تصفّح الفئات أو اطلب عرض سعر.', 'We found no products matching this photo. Try a clearer photo, browse categories, or request a quote.')}<div style={{ marginTop: 10 }}><Link to={`/${lang}/rfq`} style={{ color: ORANGE, fontWeight: 800 }}>{t('اطلب عرض سعر', 'Request a quote')}</Link></div></div>}
        </div>}
        <p style={{ marginTop: 30, color: MUTED, textAlign: 'center' }}>{t('أو تصفّح الفئات:', 'Or browse categories:')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 12 }}>
          {CATEGORIES.map((c) => <Link key={c.slug} to={catUrl(lang, c.slug)} style={{ background: BG, borderRadius: 12, overflow: 'hidden', textDecoration: 'none', color: INK }}><img alt="" src={catSrc(c.img)} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover' }} /><div style={{ padding: 8, fontWeight: 700, fontSize: 13.5 }}>{en ? c.en : c.ar}</div></Link>)}
        </div>
      </div>
    </SiteShell>
  );
}
