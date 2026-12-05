import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { INK, LINE, MUTED, NAVY, ORANGE, SiteShell, type Lang } from './SiteShell';

interface Sup { id: number; companyNameEn: string; companyNameAr: string; city: string; verified: boolean; audited: boolean; rating: number; yearsInBusiness: number }
const REG: Record<string, { ar: string; en: string; cities: string[] }> = {
  cairo: { ar: 'القاهرة الكبرى', en: 'Greater Cairo', cities: ['cairo', 'giza', 'القاهرة', 'الجيزة'] },
  alexandria: { ar: 'الإسكندرية', en: 'Alexandria', cities: ['alexandria', 'الإسكندرية'] },
  delta: { ar: 'المنصورة والدلتا', en: 'Mansoura & Delta', cities: ['mansoura', 'mahalla', 'tanta', 'المنصورة', 'المحلة', 'طنطا'] },
  damietta: { ar: 'دمياط', en: 'Damietta', cities: ['damietta', 'دمياط'] },
  ramadan: { ar: 'العاشر من رمضان', en: '10th of Ramadan', cities: ['10th of ramadan', 'ramadan', 'العاشر'] },
  aswan: { ar: 'أسوان', en: 'Aswan', cities: ['aswan', 'أسوان'] },
};
export function RegionSuppliersPage() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const [sp] = useSearchParams(); const key = sp.get('region') ?? ''; const reg = REG[key];
  const [all, setAll] = useState<Sup[] | null>(null);
  useEffect(() => { window.scrollTo(0, 0); api<Sup[]>('/suppliers').then(setAll).catch(() => setAll([])); }, []);
  const list = (all ?? []).filter((s) => !reg || reg.cities.some((c) => s.city.toLowerCase().includes(c)));
  return (
    <SiteShell lang={lang}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 16px 60px', minHeight: 420 }}>
        <h1 style={{ margin: 0, color: INK, fontSize: 26 }}>{t('الموردون في', 'Suppliers in')} {reg ? (en ? reg.en : reg.ar) : t('كل المناطق', 'all regions')}</h1>
        <div style={{ color: MUTED, margin: '6px 0 18px' }}>{all ? `${list.length} ${t('مورد', 'suppliers')}` : ''}</div>
        {!all && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 14 }}>{[0, 1, 2].map((i) => <div key={i} style={{ height: 260, borderRadius: 16, background: 'linear-gradient(90deg,#EEF1F5,#F8FAFC,#EEF1F5)' }} />)}</div>}
        {all && list.length === 0 && (
          <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 28, textAlign: 'center' }}>
            <div style={{ fontWeight: 800, color: INK, fontSize: 18 }}>{t('لا يوجد موردون مسجلون في هذه المنطقة بعد', 'No suppliers registered in this region yet')}</div>
            <div style={{ color: MUTED, margin: '8px 0 16px' }}>{t('اطلب عرض سعر وسنوصلك بمصانع مناسبة، أو تصفح كل الموردين.', 'Request a quote and we will match you with suitable factories, or browse all suppliers.')}</div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to={`/${lang}/rfq`} style={{ background: ORANGE, color: '#fff', padding: '11px 20px', borderRadius: 10, fontWeight: 800, textDecoration: 'none' }}>{t('اطلب عرض سعر', 'Request a quote')}</Link>
              <Link to={`/${lang}/region-suppliers`} style={{ border: `1.5px solid ${NAVY}`, color: NAVY, padding: '10px 20px', borderRadius: 10, fontWeight: 800, textDecoration: 'none' }}>{t('كل الموردين', 'All suppliers')}</Link>
            </div>
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 14 }}>
          {list.map((s) => (
            <Link key={s.id} to={`/${lang}/supplier-profile?id=${s.id}`} style={{ textDecoration: 'none', background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, overflow: 'hidden', color: INK }}>
              <div style={{ height: 110, background: `linear-gradient(135deg,#FFF1E6,#E8EEF8)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 800, color: NAVY }}>{(en ? s.companyNameEn : s.companyNameAr).trim().charAt(0)}</div>
              <div style={{ padding: 14 }}>
                <div style={{ fontWeight: 800 }}>{en ? s.companyNameEn : s.companyNameAr}</div>
                <div style={{ color: MUTED, fontSize: 13, marginTop: 4 }}>{s.city} · {s.yearsInBusiness} {t('سنة', 'yrs')} · ★ {s.rating}</div>
                {s.verified && <div style={{ color: '#1A6BD6', fontSize: 12.5, marginTop: 6, fontWeight: 700 }}>{t('موثّق', 'Verified')}</div>}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </SiteShell>
  );
}
