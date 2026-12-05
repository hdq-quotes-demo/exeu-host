import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';

type Lang = 'ar' | 'en';
const NAVY = '#0B2F62', GOLD = '#C0922B';
const camPath = 'M4 8h3l2-2h6l2 2h3v11H4zM12 17a3.5 3.5 0 1 0 0-.01';
const imgPath = 'M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M9 9a1 1 0 1 0 0-.01';
export const IMGQ_KEY = 'exeu.imgq';

/** Labeled camera pill + bottom sheet (take photo / upload). The picked image is handed to the image-search page. */
export function CamPill({ lang, height = 36 }: { lang: Lang; height?: number }) {
  const en = lang === 'en'; const nav = useNavigate(); const [open, setOpen] = useState(false);
  const cam = useRef<HTMLInputElement>(null); const gal = useRef<HTMLInputElement>(null);
  const pick = (f?: File) => {
    if (!f) return; const r = new FileReader();
    r.onload = () => { try { sessionStorage.setItem(IMGQ_KEY, String(r.result)); } catch { /* too large: image page asks again */ } setOpen(false); nav(`/${lang}/image-search`); };
    r.readAsDataURL(f);
  };
  const row = (label: string, d: string, onClick: () => void) => (
    <button type="button" onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', border: 0, background: 'none', padding: '12px 4px', cursor: 'pointer', fontFamily: 'inherit', fontSize: 18, fontWeight: 800, color: NAVY, textAlign: 'start' }}>
      <span style={{ width: 52, height: 52, borderRadius: '50%', background: '#F6EBCB', display: 'grid', placeItems: 'center', flex: '0 0 auto' }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg></span>{label}
    </button>
  );
  return (
    <>
      <button type="button" data-testid="cam-pill" onClick={() => setOpen(true)} aria-label={en ? 'Search by image' : 'البحث بالصورة'} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height, padding: '0 12px', borderRadius: 999, border: `1.5px solid ${GOLD}`, background: '#FBF3DC', color: '#8A6414', fontFamily: 'inherit', fontWeight: 800, fontSize: 14, cursor: 'pointer', flex: '0 0 auto' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={camPath} /></svg>{en ? 'Image' : 'صورة'}
      </button>
      <input ref={cam} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={gal} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      {open && typeof document !== 'undefined' && createPortal(
        <div data-testid="cam-sheet" onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(8,24,52,.45)', zIndex: 2000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} dir={en ? 'ltr' : 'rtl'} style={{ width: '100%', maxWidth: 560, background: '#FFF9EA', borderRadius: '24px 24px 0 0', padding: '18px 22px 30px', boxSizing: 'border-box', fontFamily: 'Cairo, Inter, sans-serif', boxShadow: '0 -10px 30px rgba(8,24,52,.25)' }}>
            <div style={{ width: 44, height: 4, borderRadius: 4, background: '#E3D3A4', margin: '0 auto 12px' }} />
            <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 21, color: NAVY }}>{en ? 'Search by image' : 'البحث بالصورة'}</div>
            <div style={{ textAlign: 'center', color: '#5B6B82', fontSize: 15, margin: '6px 0 14px' }}>{en ? 'Take or upload a photo and we find similar products' : 'التقط صورة أو حمّلها ونجيب لك منتجات مشابهة'}</div>
            {row(en ? 'Take a photo' : 'التقط صورة', camPath, () => cam.current?.click())}
            {row(en ? 'Upload from device' : 'حمّل من جهازك', imgPath, () => gal.current?.click())}
          </div>
        </div>, document.body)}
    </>
  );
}
