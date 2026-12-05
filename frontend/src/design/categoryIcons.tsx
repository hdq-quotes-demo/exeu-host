import type { ReactNode } from 'react';
import { catSrc } from '../site/data';
import { nodesOf } from './anchors';
import { emptyOverrides, type Overrides } from './bindings';
import type { PathNode, Scene } from './types';

/**
 * Polished multi-color icons (owner's request, overrides the Figma's single-color glyphs).
 * The Figma glyphs are hidden and a flat two-tone icon is drawn at the same position, centered in the same circle or tile.
 */
const sw = (c: string, w = 2.4) => ({ stroke: c, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' });

const CATEGORY: ReactNode[] = [
  // clothing
  <g key="c1"><path d="M11 4 3 8l3 6 3-1.5V28h14V12.5l3 1.5 3-6-8-4c-.5 2-2.5 3.5-5 3.5S11.5 6 11 4z" fill="#3B82F6" /><path d="M3 8l3 6 3-1.5-1.5-6.4zM29 8l-3 6-3-1.5 1.5-6.4z" fill="#1D4ED8" /><path d="M11 4c.5 2 2.5 3.5 5 3.5S20.5 6 21 4l-2.5-1.2h-5z" fill="#DBEAFE" /></g>,
  // food and agriculture
  <g key="c2"><g transform="translate(3 2) scale(.95)"><path d="M23 6c2.800 0 4 2 3.400 5.500L24.600 25c-.3 2-3 2-3.200 0L19.600 11.500C19 8 20.200 6 23 6z" fill="#C0922B" /><path d="M20 13h6M20.600 17.500h5M21.200 22h3.600" stroke="#8A6414" strokeWidth="1.200" strokeLinecap="round" /><path d="M21.500 6.500c-.8-2.500-2.200-3.500-3.500-3.800M23 6c0-2.500.2-4 1.200-5M24.500 6.500c1-2 2.500-2.800 4-3" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" fill="none" /></g><g transform="translate(0 6) scale(.8)"><path d="M12 11.500c-4.500 0-8 3.500-8 8.500 0 5.500 4 9 8 9 1.300 0 1.600-.7 2.600-.7s1.300.7 2.600.7c4 0 7-3.500 7-9 0-5-3-8.500-7-8.500-1.600 0-2.400.8-2.600.8s-1-.8-2.600-.8z" fill="#EF4444" /><path d="M9 14c-2 .8-3.500 3-3.500 5.500" stroke="#FCA5A5" strokeWidth="1.800" strokeLinecap="round" fill="none" /><path d="M14.500 11.500c0-2 .8-3.500 2.500-4.500" stroke="#7C2D12" strokeWidth="1.800" strokeLinecap="round" fill="none" /><path d="M16.500 8.500c2.500-2.500 5.500-2 6-1.500-.5 3-3.500 3.500-6 1.500z" fill="#22C55E" /></g></g>,
  // furniture
  <g key="c3"><rect x="6" y="6" width="20" height="12" rx="4" fill="#D4A62E" /><rect x="2.500" y="14" width="27" height="9" rx="3.500" fill="#D97706" /><rect x="7" y="16" width="18" height="5" rx="2" fill="#FCD34D" /><rect x="6" y="23" width="3" height="5" rx="1" fill="#78350F" /><rect x="23" y="23" width="3" height="5" rx="1" fill="#78350F" /></g>,
  // ceramics
  <g key="c4"><path d="M12 5h8v3c4 2 6 6 6 11 0 5.500-4 9.500-10 9.500S6 24.500 6 19c0-5 2-9 6-11z" fill="#14B8A6" /><rect x="10.500" y="2.500" width="11" height="4" rx="2" fill="#0F766E" /><path d="M6.300 17h19.400l.2 3H6.100z" fill="#FDE68A" /></g>,
  // leather
  <g key="c5"><path d="M11 12V9.500a5 5 0 0 1 10 0V12" {...sw('#7C2D12')} /><path d="M5 11h22l2 17H3z" fill="#8A6414" /><path d="M5 11h22l.6 6H4.400z" fill="#8A6414" /><circle cx="16" cy="17.500" r="2.200" fill="#FCD34D" /></g>,
  // chemicals and plastics
  <g key="c6"><path d="M12.500 3h7v9.500l7.300 12.500a2.600 2.600 0 0 1-2.200 3.900H7.400A2.600 2.600 0 0 1 5.200 25l7.300-12.500z" fill="#EDE9FE" stroke="#6D28D9" strokeWidth="1.800" strokeLinejoin="round" /><path d="M8.800 20h14.400l3.200 5.500a2 2 0 0 1-1.700 3H7.300a2 2 0 0 1-1.700-3z" fill="#8B5CF6" /><circle cx="14" cy="24" r="1.600" fill="#F5D0FE" /><circle cx="19.500" cy="22.800" r="1.100" fill="#F5D0FE" /></g>,
  // machinery
  <g key="c7"><circle cx="16" cy="16" r="11.500" fill="none" stroke="#475569" strokeWidth="4.200" strokeDasharray="4.020 4.020" /><circle cx="16" cy="16" r="9" fill="#64748B" /><circle cx="16" cy="16" r="4.500" fill="#D4A62E" /><circle cx="16" cy="16" r="1.800" fill="#FFFBEB" /></g>,
  // building materials
  <g key="c8"><rect x="3" y="7" width="26" height="19" rx="2.500" fill="#EF4444" /><path d="M3 13.300h26M3 19.700h26M12.500 7v6.300M21.500 13.300v6.400M8 19.700V26M17 19.700V26M26 19.700V26" stroke="#FEE2E2" strokeWidth="1.600" /><rect x="3" y="26" width="26" height="3" rx="1.500" fill="#B91C1C" /></g>,
];
const QUICK: ReactNode[] = [
  // request for quotation
  <g key="q1"><path d="M7 3h12l7 7v19H7z" fill="#C0922B" /><path d="M19 3l7 7h-7z" fill="#E8CB87" /><path d="M11 16h11M11 20.500h11M11 25h6" {...sw('#fff', 2)} /></g>,
  // top ranking
  <g key="q2"><path d="M16 3l3.900 8 8.800 1.200-6.400 6.100 1.600 8.800L16 22.800 8.100 27l1.600-8.700-6.400-6.100 8.800-1.200z" fill="#D4A62E" /><path d="M16 3v19.800L8.100 27l1.600-8.700-6.400-6.100 8.800-1.200z" fill="#FBBF24" /></g>,
  // fast customization
  <g key="q3"><path d="M5 9h22M5 16h22M5 23h22" {...sw('#0F766E', 2.200)} /><circle cx="11" cy="9" r="3.800" fill="#D4A62E" stroke="#fff" strokeWidth="1.500" /><circle cx="21" cy="16" r="3.800" fill="#14B8A6" stroke="#fff" strokeWidth="1.500" /><circle cx="13" cy="23" r="3.800" fill="#C0922B" stroke="#fff" strokeWidth="1.500" /></g>,
  // trade assurance
  <g key="q4"><path d="M16 3l11 4v8c0 7-4.700 11.500-11 14C9.700 26.500 5 22 5 15V7z" fill="#D4A62E" /><path d="M16 3v26C9.700 26.500 5 22 5 15V7z" fill="#D97706" /><path d="M10.500 15.500l4 4 7.500-8" {...sw('#fff', 2.800)} /></g>,
];

const PHOTOS = ['clothing', 'food', 'furniture', 'ceramics', 'leather', 'chemicals', 'equipment', 'materials'];
const usePhotos = () => true; // photo tiles are the approved default; the SVG icons stay below as a fallback
const cache = new WeakMap<Scene, { ov: Overrides; layer: ReactNode }>();
type Box = { x: number; y: number; w: number; h: number };
const glyph = (b: Box, size: number, art: ReactNode, key: string) => (
  <svg key={key} aria-hidden viewBox="0 0 32 32" width={size} height={size} style={{ position: 'absolute', left: b.x + b.w / 2 - size / 2, top: b.y + b.h / 2 - size / 2, pointerEvents: 'none' }}>{art}</svg>
);

export function categoryIcons(scene: Scene, slug: string, _device: string, base: Overrides | null): { ov: Overrides | null; layer: ReactNode } {
  if (slug !== 'home') return { ov: base, layer: null };
  const hit = cache.get(scene);
  if (hit && !base && !usePhotos()) return hit;
  const ov = base ?? emptyOverrides();
  const all = nodesOf(scene).filter((n): n is PathNode => n.k === 'p');
  const out: ReactNode[] = [];
  // Category circles on the mobile Home: eight identical 18px glyphs.
  const cats = all.filter((n) => n.w === 18 && n.h === 18 && n.d.length === 793 && n.m[5] > 150).sort((a, b) => (a.m[5] - b.m[5]) || (b.m[4] - a.m[4]));
  const photos = usePhotos();
  cats.forEach((n, i) => { if (scene.w === 390) return; ov.fill.set(n, 'transparent'); if (photos) { out.push(<img key={'p' + i} alt="" src={catSrc(PHOTOS[i % PHOTOS.length])} style={{ position: 'absolute', left: n.m[4] + 9 - 26, top: n.m[5] + 9 - 26, width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', pointerEvents: 'none', boxShadow: '0 1px 4px rgba(10,50,112,.18)' }} />); return; } out.push(glyph({ x: n.m[4], y: n.m[5], w: 18, h: 18 }, 32, CATEGORY[i % CATEGORY.length], 'c' + i)); });
  // Quick-action tiles: 48px tinted squares with a glyph inside.
  const tiles = all.filter((n) => n.w === 48 && n.h === 48 && n.d.length === 114 && (n.f ?? '').startsWith('rgba'));
  const rows = [...new Set(tiles.map((t) => Math.round(t.m[5])))];
  rows.forEach((ry) => {
    tiles.filter((t) => Math.round(t.m[5]) === ry).sort((a, b) => b.m[4] - a.m[4]).forEach((t, i) => {
      const b = { x: t.m[4], y: t.m[5], w: 48, h: 48 };
      all.filter((n) => n !== t && n.w < 30 && n.h < 30 && n.m[4] >= b.x && n.m[4] + n.w <= b.x + 48 && n.m[5] >= b.y && n.m[5] + n.h <= b.y + 48).forEach((n) => ov.fill.set(n, 'transparent'));
      out.push(glyph(b, 32, QUICK[i % QUICK.length], `q${ry}-${i}`));
    });
  });
  const res = { ov, layer: <>{out}</> };
  if (!base && !usePhotos()) cache.set(scene, res);
  return res;
}
