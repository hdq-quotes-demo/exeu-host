export interface Sub { ar: string; en: string; qAr: string; qEn: string }
export interface Cat { slug: string; ar: string; en: string; img: string; subs: Sub[] }
const s = (ar: string, en: string, qAr: string, qEn: string): Sub => ({ ar, en, qAr, qEn });
export const CATEGORIES: Cat[] = [
  { slug: 'apparel-textiles', ar: 'ملابس ومنسوجات', en: 'Apparel & Textiles', img: 'clothing', subs: [s('أقمشة قطن', 'Cotton fabrics', 'قماش', 'fabric'), s('ملاءات سرير', 'Bed sheets', 'ملاءات', 'sheet'), s('مناشف', 'Towels', 'مناشف', 'towel')] },
  { slug: 'food-agriculture', ar: 'غذاء وزراعة', en: 'Food & Agriculture', img: 'food', subs: [s('تمور', 'Dates', 'تمور', 'dates'), s('توابل', 'Spices', 'كمون', 'spice'), s('برتقال وفاكهة', 'Fresh fruit', 'برتقال', 'orange')] },
  { slug: 'furniture-wood', ar: 'أثاث وأخشاب', en: 'Furniture & Wood', img: 'furniture', subs: [s('طاولات', 'Tables', 'طاولة', 'table'), s('مكاتب', 'Desks', 'مكتب', 'desk')] },
  { slug: 'ceramics-stone', ar: 'سيراميك ورخام', en: 'Ceramics & Stone', img: 'ceramics', subs: [s('بلاط بورسلين', 'Porcelain tiles', 'بلاط', 'tiles'), s('جرانيت', 'Granite', 'جرانيت', 'granite'), s('أطقم أطباق', 'Dinnerware', 'أطباق', 'dinnerware')] },
  { slug: 'leather-bags', ar: 'جلود وحقائب', en: 'Leather & Bags', img: 'leather', subs: [s('حقائب', 'Bags', 'حقيبة', 'bag'), s('أحزمة', 'Belts', 'أحزمة', 'belt')] },
  { slug: 'chemicals-plastics', ar: 'كيماويات وبلاستيك', en: 'Chemicals & Plastics', img: 'chemicals', subs: [s('زجاجات', 'Bottles', 'زجاجات', 'bottle'), s('حبيبات بلاستيك', 'Plastic granules', 'حبيبات', 'granules')] },
  { slug: 'machinery-equipment', ar: 'معدات وآلات', en: 'Machinery & Equipment', img: 'equipment', subs: [s('ماكينات تعبئة', 'Packaging machines', 'ماكينة', 'machine'), s('ري بالتنقيط', 'Irrigation', 'ري', 'irrigation')] },
  { slug: 'building-materials', ar: 'مواد بناء', en: 'Building Materials', img: 'materials', subs: [s('طوب', 'Bricks', 'طوب', 'brick'), s('لاصق بلاط', 'Tile adhesive', 'لاصق', 'adhesive')] },
  { slug: 'services', ar: 'خدمات', en: 'Services', img: 'services', subs: [s('تصميم وتطوير المواقع (ووردبريس والمتاجر)', 'Web design & development (WordPress, stores)', 'ووردبريس', 'WordPress'), s('تسويق رقمي وSEO', 'Digital marketing & SEO', 'SEO', 'SEO'), s('تصوير المنتجات والفيديو', 'Product photography & video', 'تصوير', 'photography'), s('تصميم العبوات والهوية', 'Packaging & brand design', 'تصميم', 'design'), s('فحص الجودة وتدقيق المصانع', 'Quality inspection & factory audits', 'فحص', 'inspection'), s('الشحن والتخليص الجمركي', 'Logistics, shipping & customs', 'شحن', 'shipping'), s('التمويل', 'Financing', 'تمويل', 'financing'), s('التوظيف والتدريب والاستشارات', 'Hiring, training & consulting', 'تدريب', 'training')] },
  { slug: 'packaging-printing', ar: 'تعبئة وطباعة', en: 'Packaging & Printing', img: 'materials', subs: [s('كراتين', 'Cartons', 'كراتين', 'carton'), s('أكياس ورق', 'Paper bags', 'أكياس', 'bag')] },
];
export const SUPPLIERS: [string, string][] = [['مصانع دلتا للنسيج', 'Delta Textile Mills'], ['كليوباترا للسيراميك', 'Cleopatra Ceramics'], ['دمياط للأثاث', 'Damietta Furniture'], ['خان للمصنوعات الجلدية', 'Khan Leather'], ['أسوان للتوابل', 'Aswan Spices'], ['واحة سيوة للأغذية', 'Siwa Oasis Foods']];
export const catUrl = (lang: string, slug: string, q?: string, extra = '') => `/${lang}/category/${slug}${q || extra ? '?' : ''}${[q ? 'q=' + encodeURIComponent(q) : '', extra].filter(Boolean).join('&')}`;

export const catSrc = (img: string): string => (img.startsWith('/') ? img : `/img/cat/${img}.jpg`);

/** Merges the admin-managed categories (names, images, new ones; hidden and deleted ones disappear) into CATEGORIES before the app renders. */
export async function syncCategories(): Promise<void> {
  try {
    const r = await fetch('/api/categories');
    if (!r.ok) return;
    const list = (await r.json()) as { slug: string; nameAr: string; nameEn: string; imageUrl?: string }[];
    if (!Array.isArray(list) || list.length === 0) return;
    const bySlug = new Map(list.map((c) => [c.slug, c]));
    for (let i = CATEGORIES.length - 1; i >= 0; i--) if (!bySlug.has(CATEGORIES[i].slug)) CATEGORIES.splice(i, 1);
    for (const c of list) {
      const ex = CATEGORIES.find((k) => k.slug === c.slug);
      if (ex) { ex.ar = c.nameAr; ex.en = c.nameEn; if (c.imageUrl) ex.img = c.imageUrl; }
      else CATEGORIES.push({ slug: c.slug, ar: c.nameAr, en: c.nameEn, img: c.imageUrl || 'materials', subs: [] });
    }
  } catch { /* keep the built-in list */ }
}
