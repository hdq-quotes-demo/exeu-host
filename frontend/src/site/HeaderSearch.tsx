import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { egp } from './money';
import type { Scene, TextNode } from '../design/types';
type Lang = 'ar' | 'en';
import { nodesOf, shapeAround } from '../design/anchors';
import { CamPill } from './CamSheet';

const RE = /(ماذا تريد|ابحث عن|What do you want|Search for|Search products)/i;
interface P { id: number; titleEn: string; titleAr: string; priceMin: number }

/** A real, typeable search box laid over the Figma search pill (live suggestions, Enter opens results). */
export function HeaderSearch({ scene, lang, scale }: { scene: Scene; lang: Lang; scale: number }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [sug, setSug] = useState<P[]>([]);
  const [micOn, setMicOn] = useState(false);
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const t = nodesOf(scene).find((n): n is TextNode => n.k === 't' && n.m[5] < 200 && RE.test(n.a ?? n.c));
  const pill = t ? shapeAround(scene, t) : undefined;
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (q.trim().length < 2) { setSug([]); return; }
    timer.current = window.setTimeout(() => api<{ items: P[] }>(`/products?q=${encodeURIComponent(q.trim())}&pageSize=6`).then((r) => setSug(r.items)).catch(() => setSug([])), 200);
  }, [q]);
  if (!t || !pill) return null;
  const desktop = scene.w >= 1000;
  const ar = lang === 'ar';
  // The region between the pill's button/camera and its other end.
  const wide = scene.w >= 700;
  const left = ar ? pill.x + (desktop ? 150 : 50) : t.m[4] - (desktop ? 40 : 6);
  const right = ar ? (wide ? pill.x + pill.w - 168 : t.m[4] + t.w + 60) : (wide ? pill.x + 168 : pill.x + pill.w - (desktop ? 150 : 50));
  const bg = nodesOf(scene).find((n) => n.k === 'p' && n.m[4] === pill.x && n.m[5] === pill.y && n.w === pill.w) as { f?: string } | undefined;
  const go = () => { setOpen(false); nav(`/${lang}/products${q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''}`); };
  const voice = () => { const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition; if (!SR) return; const r = new SR(); r.lang = ar ? 'ar-EG' : 'en-US'; r.onresult = (ev: any) => { setQ(ev.results[0][0].transcript); setMicOn(false); }; r.onend = () => setMicOn(false); try { r.start(); setMicOn(true); } catch { setMicOn(false); } };
  const ph = t.c.replace(/\u200f/g, '');
  const h = Math.min(pill.h - 8, 40);
  void scale;
  const micBtn = (
    <>
      <div aria-hidden style={{ position: 'absolute', left: pill.x + 88, top: pill.y + 2, width: 58, height: pill.h - 4, background: '#fff', zIndex: 19, borderRadius: 8 }} />
      <button type="button" data-testid="hdr-mic" aria-label={ar ? 'بحث صوتي' : 'Voice search'} onClick={voice} style={{ position: 'absolute', left: pill.x + 98, top: pill.y + (pill.h - 38) / 2, width: 38, height: 38, borderRadius: '50%', border: '1.5px solid #C0922B', background: micOn ? '#F6EBCB' : '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 21, padding: 0 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C0922B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg></button>
      <div style={{ position: 'absolute', left: ar ? pill.x + pill.w - 162 : undefined, right: ar ? undefined : pill.x + pill.w - 162, top: pill.y + (pill.h - 36) / 2, zIndex: 21 }}><CamPill lang={lang} height={36} /></div>
    </>
  );
  return (
    <>
    {wide && micBtn}
    <div style={{ position: 'absolute', left, top: pill.y + (pill.h - h) / 2, width: right - left, height: h, zIndex: 20, direction: ar ? 'rtl' : 'ltr' }}>
      <input
        type="search" enterKeyHint="search" autoComplete="off" value={q} placeholder={ph} aria-label={ph}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => window.setTimeout(() => setOpen(false), 180)}
        onKeyDown={(e) => { if (e.key === 'Enter') go(); }}
        style={{ width: '100%', height: '100%', boxSizing: 'border-box', border: 0, outline: 0, background: bg?.f && bg.f !== 'transparent' ? bg.f : '#fff', fontFamily: 'Cairo, Inter, sans-serif', fontSize: 16, color: '#0A2A5E', padding: '0 6px', textAlign: ar ? 'right' : 'left', pointerEvents: 'auto' }}
      />
      {open && sug.length > 0 && (
        <div style={{ position: 'absolute', top: h + 8, [ar ? 'right' : 'left']: 0, minWidth: Math.max(260, right - left), background: '#fff', border: '1px solid #E6EAF0', borderRadius: 12, boxShadow: '0 12px 24px rgba(10,50,112,.16)', overflow: 'hidden' }}>
          {sug.map((p) => (
            <a key={p.id} href={`/${lang}/product-detail?id=${p.id}`} onMouseDown={(e) => { e.preventDefault(); setOpen(false); nav(`/${lang}/product-detail?id=${p.id}`); }} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 14px', color: '#0A2A5E', textDecoration: 'none', fontSize: 14, borderBottom: '1px solid #F0F2F6' }}>
              <span>{lang === 'ar' ? p.titleAr : p.titleEn}</span><b style={{ color: '#C0922B', whiteSpace: 'nowrap' }}>{egp(p.priceMin, lang)}</b>
            </a>
          ))}
          <a href={`/${lang}/products?q=${encodeURIComponent(q)}`} onMouseDown={(e) => { e.preventDefault(); go(); }} style={{ display: 'block', padding: '10px 14px', color: '#C0922B', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>{lang === 'ar' ? 'عرض كل النتائج' : 'See all results'}</a>
        </div>
      )}
    </div>
    </>
  );
}
