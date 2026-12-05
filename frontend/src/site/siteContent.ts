import { useEffect, useState } from 'react';
import { api } from '../lib/api';

/** Home banners and ticker texts edited in the admin dashboard (GET /api/site-content). Empty = built-in defaults. */
export interface BannerT { id: number; imageUrl: string; titleAr: string; titleEn: string; subAr: string; subEn: string; buttonAr: string; buttonEn: string; link: string; active: boolean; textColor?: string; bgColor?: string; overlay?: number }
export interface HeroT { mode: "video" | "image"; videoUrl: string; imageUrl: string; posterUrl: string; titleAr?: string; titleEn?: string; subAr?: string; subEn?: string; btn1Ar?: string; btn1En?: string; btn1Link?: string; btn2Ar?: string; btn2En?: string; btn2Link?: string }
export interface SiteContent { banners: BannerT[]; ticker: { ar: string[]; en: string[] }; hero?: HeroT | null; whatsapp?: string }
let cache: SiteContent | null = null;
export function useSiteContent(): SiteContent | null {
  const [c, setC] = useState<SiteContent | null>(cache);
  useEffect(() => { if (cache) return; api<SiteContent>('/site-content').then((r) => { cache = r; setC(r); }).catch(() => undefined); }, []);
  return c;
}

/** New Year 2027 home section settings (GET /api/new-year). Missing endpoint = built-in defaults. */
export interface NewYearT { enabled: boolean; titleAr: string; titleEn: string; btnAr: string; btnEn: string; link: string; endDate: string; textColor?: string; bgColor?: string }
export const NY_DEFAULT: NewYearT = { enabled: true, titleAr: 'استقبل 2027 بعروض إكسيو', titleEn: 'Welcome 2027 with Exeu', btnAr: 'اطلب عرض سعر', btnEn: 'Request a quote', link: '/ar/rfq', endDate: '' };
let nyCache: NewYearT | null = null;
export function nyActive(c: NewYearT): boolean { if (!c.enabled) return false; if (!c.endDate) return true; const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }); return today <= c.endDate; }
export function useNewYear(): NewYearT {
  const [c, setC] = useState<NewYearT>(nyCache ?? NY_DEFAULT);
  useEffect(() => { if (nyCache) return; api<Partial<NewYearT>>('/new-year').then((r) => { nyCache = { ...NY_DEFAULT, ...r }; setC(nyCache); }).catch(() => undefined); }, []);
  return c;
}

/** Site design settings (ticker colours, home section order/counts, header/menu/footer order). GET /api/site-design. Missing = built-in defaults. */
export interface HomeSecCfg { id: string; visible: boolean; count: number; titleAr?: string; titleEn?: string; accent?: string; bgColor?: string }
export interface DesignLink { id: string; visible: boolean }
export interface SiteDesign { tickerStyle?: { bg?: string; text?: string; accent?: string }; homeSections?: HomeSecCfg[]; headerLinks?: DesignLink[]; menuLinks?: DesignLink[]; footerCols?: DesignLink[]; footerHidden?: string[] }

/** Order + visibility-filter a [ar, en, slug] list by a stored DesignLink config (id = slug). Unknown slugs keep their default place at the end. */
export function applyLinkCfg<T extends [string, string, string]>(defs: T[], cfg: DesignLink[] | undefined): T[] {
  if (!cfg || !cfg.length) return defs;
  const pos = new Map(cfg.map((c, i) => [c.id, i]));
  const hidden = new Set(cfg.filter((c) => !c.visible).map((c) => c.id));
  return [...defs].sort((a, b) => {
    const ia = pos.has(a[2]) ? pos.get(a[2])! : 1000 + defs.indexOf(a);
    const ib = pos.has(b[2]) ? pos.get(b[2])! : 1000 + defs.indexOf(b);
    return ia - ib;
  }).filter(([, , sl]) => !hidden.has(sl));
}
let dCache: SiteDesign | null = null;
export function useSiteDesign(): SiteDesign | null {
  const [c, setC] = useState<SiteDesign | null>(dCache);
  useEffect(() => { if (dCache) return; api<SiteDesign>('/site-design').then((r) => { dCache = r; setC(r); }).catch(() => undefined); }, []);
  return c;
}

/** Public custom pages + built-in page switches (GET /api/pages). Missing = no custom pages, nothing hidden. */
export interface CustomPageNav { slug: string; titleAr: string; titleEn: string; showHeader: boolean; showMenu: boolean; footerCol: number }
export interface PagesIndex { custom: CustomPageNav[]; off: string[]; deleted: string[] }
export const ARTICLES_NAV: [string, string, string] = ['المقالات', 'Articles', 'articles'];
export const pageGone = (p: PagesIndex | null, slug: string) => !!p && (p.off.includes(slug) || p.deleted.includes(slug));
/** Custom pages as [ar, en, link-slug] defs for one placement: header strip, side menu, or a footer column. */
export const customDefs = (p: PagesIndex | null, where: 'header' | 'menu' | number): [string, string, string][] =>
  (p?.custom ?? []).filter((c) => (where === 'header' ? c.showHeader : where === 'menu' ? c.showMenu : c.footerCol === where)).map((c) => [c.titleAr, c.titleEn, 'page/' + c.slug] as [string, string, string]);
let pgCache: PagesIndex | null = null;
export function usePagesIndex(): PagesIndex | null {
  const [c, setC] = useState<PagesIndex | null>(pgCache);
  useEffect(() => { if (pgCache) return; api<PagesIndex>('/pages').then((r) => { pgCache = { custom: r.custom ?? [], off: r.off ?? [], deleted: r.deleted ?? [] }; setC(pgCache); }).catch(() => undefined); }, []);
  return c;
}
