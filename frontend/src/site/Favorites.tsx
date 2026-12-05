import { Link } from 'react-router-dom';
import { SiteShell, MUTED, NAVY, ORANGE, type Lang } from './SiteShell';
import { ProductCard, type Cat } from './pages';
import { useViewportWidth } from '../lib/useViewportWidth';
import { useFavs } from './favs';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

/** /ar/favorites and /en/favorites: every product the visitor hearted, with a heart on each card to remove it. */
export function FavoritesPage({ lang }: { lang: Lang }) {
  const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const favs = useFavs(); const w = useViewportWidth(); const [cats, setCats] = useState<Cat[]>([]);
  useEffect(() => { window.scrollTo(0, 0); api<Cat[]>('/categories').then(setCats).catch(() => undefined); }, []);
  return <SiteShell lang={lang}>
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '28px 16px 60px' }}>
      <h1 style={{ color: NAVY, margin: '0 0 6px', fontSize: 'clamp(24px, 5vw, 34px)' }}>{t('المفضلة', 'Favorites')} {favs.length > 0 && <span style={{ color: ORANGE }}>({favs.length})</span>}</h1>
      <p style={{ color: MUTED, margin: '0 0 22px' }}>{t('المنتجات اللي ضفتها للمفضلة على هذا الجهاز.', 'Products you saved on this device.')}</p>
      {favs.length === 0 ? <div style={{ textAlign: 'center', padding: '50px 10px', background: '#fff', border: '1px solid #E3E8EF', borderRadius: 16 }}>
        <div style={{ fontSize: 46 }}>♡</div><b style={{ display: 'block', color: NAVY, fontSize: 18, margin: '8px 0' }}>{t('لسه مفيش منتجات في المفضلة', 'No favorites yet')}</b>
        <div style={{ color: MUTED, marginBottom: 16 }}>{t('اضغط على القلب في أي منتج لإضافته هنا.', 'Tap the heart on any product to save it here.')}</div>
        <Link to={`/${lang}/products`} style={{ background: ORANGE, color: '#fff', borderRadius: 12, padding: '12px 24px', fontWeight: 800, textDecoration: 'none' }}>{t('تصفح المنتجات', 'Browse products')}</Link></div>
      : <div style={{ display: 'grid', gridTemplateColumns: `repeat(${w < 520 ? 2 : w < 900 ? 3 : 4}, 1fr)`, gap: 16 }}>{favs.map((p) => <ProductCard key={p.id} p={p} lang={lang} cats={cats} />)}</div>}
    </div>
  </SiteShell>;
}
