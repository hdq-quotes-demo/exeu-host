import { useState } from 'react';
import { Link } from 'react-router-dom';
import { nodesOf } from '../design/anchors';
import type { Scene, TextNode } from '../design/types';
import { CATEGORIES, catUrl } from './data';

/** Desktop home: each category in the hero list opens its sub-categories (hover or tap), each linking to the filtered listing. */
export function SideCats({ scene, lang }: { scene: Scene; lang: 'ar' | 'en' }) {
  const [open, setOpen] = useState<string | null>(null);
  const en = lang === 'en';
  const clean = (s: string) => s.replace(/[\u200f\u202a\u202c]/g, '').trim();
  const rows = nodesOf(scene).filter((n): n is TextNode => n.k === 't' && n.m[5] > 250 && n.m[5] < 620 && (en ? n.m[4] < 400 : n.m[4] > 1000) && CATEGORIES.some((c) => clean(n.c) === (en ? c.en : c.ar)))
    .map((n) => ({ y: n.m[5], cat: CATEGORIES.find((c) => clean(n.c) === (en ? c.en : c.ar))! }));
  if (!rows.length) return null;
  const X = en ? 120 : 1060; const W = 260;
  const cur = rows.find((r) => r.cat.slug === open);
  return (
    <div onMouseLeave={() => setOpen(null)} style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, zIndex: 20 }}>
      {rows.map((r) => <button key={r.cat.slug} aria-label={en ? r.cat.en : r.cat.ar} aria-expanded={open === r.cat.slug} onMouseEnter={() => setOpen(r.cat.slug)} onClick={() => setOpen(open === r.cat.slug ? null : r.cat.slug)} style={{ position: 'absolute', left: X, top: r.y - 8, width: W, height: 40, border: 0, borderRadius: 10, background: open === r.cat.slug ? 'rgba(192,146,43,.12)' : 'transparent', boxShadow: open === r.cat.slug ? 'inset 0 -3px 0 #C0922B' : 'none', cursor: 'pointer' }} />)}
      {cur && <div dir={en ? 'ltr' : 'rtl'} style={{ position: 'absolute', left: en ? X + W + 6 : X - 326, top: Math.max(200, cur.y - 40), width: 320, background: '#fff', border: '1px solid #E1E7F0', borderRadius: 16, boxShadow: '0 16px 40px rgba(10,50,112,.22)', padding: '12px 8px', fontFamily: 'Cairo, Inter, sans-serif' }}>
        <Link to={catUrl(lang, cur.cat.slug)} style={{ display: 'block', padding: '8px 14px', color: '#C0922B', fontWeight: 800, fontSize: 15, textDecoration: 'none' }}>{en ? `All ${cur.cat.en}` : `كل ${cur.cat.ar}`}</Link>
        {cur.cat.subs.map((s) => <Link key={s.ar} to={catUrl(lang, cur.cat.slug, en ? s.qEn : s.qAr)} className="sc-row" style={{ display: 'block', padding: '8px 14px', color: '#0B2F62', fontWeight: 700, fontSize: 14.5, textDecoration: 'none', borderRadius: 8 }}>{en ? s.en : s.ar}</Link>)}
        <style>{'.sc-row:hover{background:rgba(192,146,43,.12);color:#C0922B!important}'}</style>
      </div>}
    </div>
  );
}
