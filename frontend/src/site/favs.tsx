import { useEffect, useState } from 'react';
import type { Prod } from './pages';

/**
 * Favorites (wishlist). Stored in this browser's localStorage, so it works for guests and signed-in users alike.
 * A small snapshot of each product is kept so the favorites page shows instantly. Not synced across devices.
 */
const KEY = 'exeu.favs';
export const readFavs = (): Prod[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
function favToast(added: boolean) {
  try {
    const en = location.pathname.startsWith('/en'); const d = document.createElement('div');
    d.setAttribute('role', 'status'); d.setAttribute('data-testid', 'fav-toast');
    d.textContent = added ? (en ? 'Added to favorites' : 'تمت الإضافة إلى المفضلة') : (en ? 'Removed from favorites' : 'تمت الإزالة من المفضلة');
    d.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:100000;background:#0B2F62;color:#fff;border:1.5px solid #D9B45B;border-radius:14px;padding:11px 20px;font:700 14px Cairo,Inter,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3);transition:opacity .3s;max-width:86vw;text-align:center';
    document.body.appendChild(d); setTimeout(() => { d.style.opacity = '0'; }, 1600); setTimeout(() => d.remove(), 2000);
  } catch { /* ignore */ }
}
const write = (l: Prod[]) => { localStorage.setItem(KEY, JSON.stringify(l)); window.dispatchEvent(new Event('exeu-favs')); };
export function toggleFav(p: Prod) {
  const l = readFavs();
  if (l.some((x) => x.id === p.id)) { write(l.filter((x) => x.id !== p.id)); favToast(false); }
  else { favToast(true); write([{ id: p.id, titleEn: p.titleEn, titleAr: p.titleAr, priceMin: p.priceMin, priceMax: p.priceMax, moq: p.moq, moqUnit: p.moqUnit, imageUrl: p.imageUrl ?? null, categoryId: p.categoryId, supplierNameEn: p.supplierNameEn, supplierNameAr: p.supplierNameAr, verified: p.verified, sold: p.sold }, ...l]); }
}
export function useFavs() {
  const [l, setL] = useState<Prod[]>(readFavs);
  useEffect(() => { const f = () => setL(readFavs()); window.addEventListener('exeu-favs', f); window.addEventListener('storage', f); return () => { window.removeEventListener('exeu-favs', f); window.removeEventListener('storage', f); }; }, []);
  return l;
}

const HEART = 'M12 20.5s-7.5-4.6-9.2-9.2C1.6 8 3.6 4.8 6.9 4.8c1.9 0 3.5 1 5.1 3 1.6-2 3.2-3 5.1-3 3.3 0 5.3 3.2 4.1 6.5-1.7 4.6-9.2 9.2-9.2 9.2z';
/** Heart button for a product. `floating` puts it in the top corner of a card (the card must be position:relative). */
export function FavButton({ p, floating = true, size = 34, lang }: { p: Prod; floating?: boolean; size?: number; lang: 'ar' | 'en' }) {
  const on = useFavs().some((x) => x.id === p.id);
  const label = on ? (lang === 'en' ? 'Remove from favorites' : 'إزالة من المفضلة') : (lang === 'en' ? 'Add to favorites' : 'أضف إلى المفضلة');
  return <button type="button" aria-label={label} aria-pressed={on} title={label} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFav(p); }}
    style={{ ...(floating ? { position: 'absolute', top: 8, insetInlineEnd: 8, zIndex: 3 } : {}), width: size, height: size, borderRadius: '50%', border: 0, background: 'rgba(255,255,255,.94)', boxShadow: '0 1px 6px rgba(0,0,0,.22)', display: 'grid', placeItems: 'center', cursor: 'pointer', padding: 0 }}>
    <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill={on ? '#E5392B' : 'none'} stroke={on ? '#E5392B' : '#44546B'} strokeWidth="2" strokeLinejoin="round"><path d={HEART} /></svg>
  </button>;
}

/** Heart with count, placed next to every header cart icon (scene headers and site headers). Reads the cart link position, like the cart badge. */
export function HeaderFav() {
  const favs = useFavs(); const n = favs.length;
  const [pos, setPos] = useState<{ x: number; y: number; s: number }[]>([]);
  useEffect(() => {
    const upd = () => {
      const lang = location.pathname.startsWith('/en') ? 'en' : 'ar'; const W = window.innerWidth;
      const out: { x: number; y: number; s: number }[] = [];
      document.querySelectorAll('a[href$="/shopping-cart"]:not([data-site])').forEach((a) => {
        const r = a.getBoundingClientRect();
        if (r.width < 8 || r.width > 90 || r.height > 90 || r.bottom < 0 || r.top > 140 || r.top > window.innerHeight - 80) return;
        if (getComputedStyle(a).visibility === 'hidden') return;
        { const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (top && !a.contains(top) && !(top as HTMLElement).closest('[data-fav-ok]')) return; }
        let fixedLayer = false; for (let e: HTMLElement | null = a as HTMLElement; e; e = e.parentElement) { if (getComputedStyle(e).position === 'fixed') { fixedLayer = true; break; } }
        const off = W >= 1100 ? 29 : W >= 600 ? Math.round(W * 0.0196) : 0; const cy = r.top + r.height / 2 - off; const s = W >= 1100 ? 30 : 32;
        const cx = W < 600 ? (lang === 'ar' ? r.right + 46 + 18 : r.left - 46 - 18) : W < 1100 ? (lang === 'ar' ? r.right + 18 : r.left - 22) : (lang === 'ar' ? r.right + 14 : r.left - 14);
        out.push({ x: Math.round(cx - s / 2), y: Math.round(cy - s / 2), s });
      });
      out.sort((a, b) => a.y - b.y);
      const uniq = out.filter((p, i) => !out.slice(0, i).some((q) => Math.abs(q.x - p.x) < 40 && Math.abs(q.y - p.y) < 90));
      setPos((o) => (JSON.stringify(o) === JSON.stringify(uniq) ? o : uniq));
    };
    upd(); const iv = window.setInterval(upd, 400); window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd);
    return () => { window.clearInterval(iv); window.removeEventListener('scroll', upd); window.removeEventListener('resize', upd); };
  }, []);
  const lang = location.pathname.startsWith('/en') ? 'en' : 'ar';
  const label = lang === 'en' ? 'Favorites' : 'المفضلة';
  return <>{pos.map((p, i) => <a key={i} href={`/${lang}/favorites`} aria-label={`${label} ${n}`} title={label} style={{ position: 'fixed', left: p.x, top: p.y, width: p.s, height: p.s, zIndex: 900, display: 'grid', placeItems: 'center', textDecoration: 'none' }}>
    <svg width={p.s - 6} height={p.s - 6} viewBox="0 0 24 24" fill={n ? '#E5392B' : 'none'} stroke={n ? '#E5392B' : '#0A2A5E'} strokeWidth="2" strokeLinejoin="round"><path d={HEART} /></svg>
    {n > 0 && <span style={{ position: 'absolute', top: -3, insetInlineEnd: -5, minWidth: 16, height: 16, padding: '0 4px', boxSizing: 'border-box', borderRadius: 8, background: '#0A2A5E', color: '#fff', fontSize: 10.5, fontWeight: 800, lineHeight: '16px', textAlign: 'center' }}>{n > 99 ? '99+' : n}</span>}
  </a>)}</>;
}
