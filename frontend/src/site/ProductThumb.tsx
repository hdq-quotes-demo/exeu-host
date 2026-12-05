import { CATEGORIES, catSrc } from './data';

const HUE: Record<string, [string, string, string]> = {
  'apparel-textiles': ['#FDE8F1', '#F7C6DC', '#B03A74'], 'food-agriculture': ['#E6F6E4', '#C5EBC0', '#2F8F3A'], 'furniture-wood': ['#F6EBDD', '#EBD3B6', '#8A5A2B'],
  'ceramics-stone': ['#FCEBDD', '#F6D0B0', '#B5651D'], 'leather-bags': ['#F1E6DD', '#E0C9B6', '#7A4B2A'], 'chemicals-plastics': ['#E3F0FB', '#C3DDF4', '#1C5BB5'],
  'machinery-equipment': ['#E9EDF3', '#CBD4E1', '#44546B'], 'building-materials': ['#F7F0DF', '#F0D5BC', '#A9501C'], services: ['#EAF1F8', '#D6E4F2', '#1C5BB5'], 'packaging-printing': ['#F3EBFA', '#DFCBF2', '#7A3FB0'],
};
/** Product picture. Seeded demo products have no photo of their own, so they get a neutral tile in their category colour instead of one shared (and wrong) stock photo. */
const fb = (img: string) => (e: React.SyntheticEvent<HTMLImageElement>) => { const t = e.currentTarget; if (t.dataset.fb) { t.style.visibility = 'hidden'; return; } t.dataset.fb = '1'; t.src = img === 'packaging' ? '/img/prod/packaging-1.jpg' : catSrc(img); };
const POOL: Record<string, string[]> = { ceramics: ['cceramics-1', 'cceramics-2', 'cceramics-4', 'cceramics-8', 'cceramics-9', 'cceramics-11'], clothing: ['cclothing-1', 'cclothing-4', 'cclothing-5', 'cclothing-6'], chemicals: ['chemicals-1', 'chemicals-2', 'chemicals-3'], equipment: ['equipment-1', 'equipment-3', 'equipment-5'], food: ['food-1', 'food-2', 'food-4'], furniture: ['furniture-1', 'furniture-3', 'furniture-4', 'furniture-5'], leather: ['leather-1', 'leather-3', 'leather-4'], materials: ['materials-1', 'materials-4'], services: ['cservices-1', 'cservices-3', 'cservices-4', 'cservices-5', 'cservices-6', 'cservices-13', 'cservices-14', 'cservices-15'], packaging: ['packaging-1', 'packaging-3', 'packaging-4'] };
/** Sharp (480px) category photo for covers and tiles. The small /img/cat files are 160px and blur when enlarged. */
export const catPhoto = (key: string, seed = 0): string => { if (key.startsWith('/')) return key; const l = POOL[key] ?? POOL.materials; return `/img/prod/${l[Math.abs(seed) % l.length]}.jpg`; };

/** Product ids that have their own sourced photo in /img/products/<id>.jpg */
export const SPECIFIC = new Set<number>([4, 6, 8, 10, 11, 12, 13, 14, 16, 17, 21, 22, 24, 27, 28, 29, 31, 34, 35, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 52, 53, 54, 55, 57, 58]);
const RULES: [RegExp, string[]][] = [
  [/adhesive|لاصق|paint|دهان|detergent|منظف|olive|زيت|honey|عسل|hibiscus|كركديه|peas|بازلاء|cumin|كمون|bottle|زجاج|jar|pipe|مواسير|film|فيلم|crate|صناديق|shopping|تسوق|kraft|كرافت|dinnerware|عشاء|wardrobe|دولاب|خزانة|desk|مكتب|armchair|كرسي|towel|منشف|fabric|قماش|rebar|حديد|window|نوافذ|pallet|باليت|glove|قفاز|sanitary|صحية|seo|label|ملصق|sticker/i, []],
  [/sheet|ملاءات|polo|بولو|pajama|بيجاما|uniform|workwear|زي موحد|ملابس/i, ['cclothing-5', 'cclothing-1', 'cclothing-6']],
  [/tile|بلاط|porcelain floor|بورسلين|سيراميك/i, ['cceramics-1', 'cceramics-2', 'cceramics-8']],
  [/brick|طوب/i, ['materials-4']],
  [/dates|تمور|orange|برتقال/i, ['food-2']], [/onion|بصل/i, ['food-4']],
  [/dining|سفرة|طاولة طعام/i, ['furniture-4', 'furniture-5']],
  [/leather|جلد|handbag|حقيبة|حقائب|tote|wallet|belt/i, ['leather-1', 'leather-3', 'leather-4']],
  [/hdpe|granule|حبيبات/i, ['chemicals-1', 'chemicals-2']],
  [/mixer|عجان/i, ['equipment-1']], [/packaging machine|ماكينة تعبئة/i, ['equipment-3']],
  [/carton|كرتون/i, ['packaging-4']],
  [/warehous|مخزن|تخزين/i, ['cservices-6']],
  [/freight|شحن|customs|جمرك|تخليص|shipping/i, ['cservices-1', 'cservices-3', 'cservices-5']],
];
/** A photo that fits the product, or null so the caller draws a neutral tile. Never a wrong photo. */
export function pickPhoto(title: string, key: string, seed = 0): string | null {
  for (const [re, files] of RULES) if (re.test(title)) return files.length ? `/img/prod/${files[Math.abs(seed) % files.length]}.jpg` : null;
  return null;
}
export function ProductThumb({ imageUrl, slug, lang, title, seed }: { imageUrl?: string | null; slug?: string; lang: 'ar' | 'en'; title?: string; seed?: number }) {
  if (imageUrl) return <img alt={title ?? ''} src={imageUrl} onError={fb(CATEGORIES.find((k) => k.slug === slug)?.img ?? 'services')} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />;
  const catI = CATEGORIES.find((k) => k.slug === slug);
  const PH: Record<string, string[]> = { ceramics: ['cceramics-1', 'cceramics-2', 'cceramics-4', 'cceramics-8', 'cceramics-9', 'cceramics-11'], clothing: ['cclothing-1', 'cclothing-4', 'cclothing-5', 'cclothing-6'], chemicals: ['chemicals-1', 'chemicals-2', 'chemicals-3'], equipment: ['equipment-1', 'equipment-3', 'equipment-5'], food: ['food-1', 'food-2', 'food-4'], furniture: ['furniture-1', 'furniture-3', 'furniture-4', 'furniture-5'], leather: ['leather-1', 'leather-3', 'leather-4'], materials: ['materials-1', 'materials-4'], services: ['cservices-1', 'cservices-3', 'cservices-4', 'cservices-5', 'cservices-6', 'cservices-13', 'cservices-14', 'cservices-15'] };
  const key = slug === 'packaging-printing' ? 'packaging' : catI?.img;
  const sid = typeof seed === 'number' ? seed : undefined;
  if (sid != null && SPECIFIC.has(sid)) return <img alt={title ?? ''} src={`/img/products/${sid}.jpg`} onError={fb(key ?? 'services')} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />;
  const photo = key ? pickPhoto(title ?? '', key, seed) : null;
  if (photo) return <img alt={title ?? ''} src={photo} onError={fb(key ?? 'services')} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />;
  const pk = slug === 'packaging-printing' ? ['packaging-1', 'packaging-3', 'packaging-4'] : catI ? PH[catI.img] : undefined;
  if (pk && pk.length) {
    let h = 0; for (const ch of title ?? '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return <img alt={title ?? ''} src={`/img/prod/${pk[(seed != null ? seed : h) % pk.length]}.jpg`} onError={fb(catI?.img ?? 'services')} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />;
  }
  if (catI && slug !== 'packaging-printing') {
    let h = 0; for (const ch of title ?? '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const sc = 1.15 + (h % 7) * 0.09; const px = 15 + (h % 71); const py = 15 + ((h >> 3) % 71);
    return <img alt={title ?? ''} src={catSrc(catI.img)} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${px}% ${py}%`, transform: `scale(${sc})`, transformOrigin: `${px}% ${py}%`, display: 'block' }} />;
  }
  const [a, b, c] = HUE[slug ?? ''] ?? HUE.services; const cat = CATEGORIES.find((k) => k.slug === slug);
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, background: `linear-gradient(135deg,${a},${b})`, color: c, fontFamily: 'Cairo, Inter, sans-serif' }}>
      <span style={{ width: 96, height: 96, borderRadius: 48, background: "rgba(255,255,255,.55)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 6px 18px rgba(0,0,0,.06)" }}><svg width="62" height="62" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 4v10l-8 4-8-4V7l8-4zM4 7l8 4 8-4M12 11v10" /></svg></span>
      {cat && <span style={{ fontSize: 13, fontWeight: 800, opacity: 0.85 }}>{lang === 'en' ? cat.en : cat.ar}</span>}
    </div>
  );
}
