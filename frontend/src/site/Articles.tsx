import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { BG, LINE, MUTED, NAVY, ORANGE, SiteShell, type Lang } from './SiteShell';
import { pageGone, usePagesIndex } from './siteContent';
import { useViewportWidth } from '../lib/useViewportWidth';

export interface Article { id: number; slug: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string; image: string; excerptAr: string; excerptEn: string; published: boolean; createdAt: string }
interface CustomPage { slug: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string }

const useLang = (): Lang => (useParams().lang === 'en' ? 'en' : 'ar');
const wrap: React.CSSProperties = { maxWidth: 1100, margin: '0 auto', padding: '0 24px' };

/** Shown instead of a built-in page the admin switched off or deleted. */
export function PageUnavailable({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  return (
    <SiteShell lang={lang}>
      <div style={{ ...wrap, textAlign: 'center', padding: '80px 24px' }}>
        <div style={{ fontSize: 54, marginBottom: 12 }}>🚧</div>
        <h1 style={{ color: NAVY, fontSize: 26, fontWeight: 800 }}>{en ? 'This page is not available right now' : 'هذه الصفحة غير متاحة حاليًا'}</h1>
        <p style={{ color: MUTED, lineHeight: 1.9 }}>{en ? 'It may have been moved or temporarily hidden. Please browse the rest of the site.' : 'ربما نُقلت أو أُخفيت مؤقتًا. تصفّح باقي صفحات الموقع.'}</p>
        <Link to={`/${lang}/home`} style={{ display: 'inline-block', background: ORANGE, color: '#fff', padding: '12px 26px', borderRadius: 12, fontWeight: 800, fontSize: 15, textDecoration: 'none', marginTop: 8 }}>{en ? 'Back to home' : 'العودة للرئيسية'}</Link>
      </div>
    </SiteShell>
  );
}

/** Wraps a built-in page route: renders PageUnavailable when the admin switched it off or deleted it. */
export function PageGate({ slug, children }: { slug: string; children: ReactNode }) {
  const lang = useLang();
  const pgs = usePagesIndex();
  if (pageGone(pgs, slug)) return <PageUnavailable lang={lang} />;
  return <>{children}</>;
}

/** Articles list (/ar/articles). */
export function ArticlesPage() {
  const lang = useLang(); const en = lang === 'en'; const w = useViewportWidth(); const mob = w < 760;
  const [list, setList] = useState<Article[] | null>(null);
  useEffect(() => { api<Article[]>('/articles').then(setList).catch(() => setList([])); }, []);
  useEffect(() => { document.title = `${en ? 'Articles' : 'المقالات'} | ${en ? 'Exeu' : 'إكسيو'}`; }, [en]);
  return (
    <SiteShell lang={lang} active="articles">
      <section style={{ background: `linear-gradient(135deg, ${NAVY}, #12426f)`, color: '#fff', padding: mob ? '36px 0' : '56px 0' }}>
        <div style={wrap}>
          <div style={{ display: 'inline-block', background: '#E3BC5B', color: NAVY, fontWeight: 800, fontSize: 13, padding: '5px 14px', borderRadius: 999 }}>{en ? 'Articles' : 'المقالات'}</div>
          <h1 style={{ fontSize: mob ? 28 : 40, fontWeight: 800, margin: '14px 0 10px' }}>{en ? 'Guides for smarter importing from Egypt' : 'أدلة عملية للاستيراد من مصر بذكاء'}</h1>
          <p style={{ fontSize: 16, color: '#C9D4E3', maxWidth: 680, lineHeight: 1.9 }}>{en ? 'Practical articles on sourcing, quote requests, verification and shipping, written for buyers and suppliers.' : 'مقالات عملية عن التوريد وطلبات عروض الأسعار والتوثيق والشحن، مكتوبة للمشترين والموردين.'}</p>
        </div>
      </section>
      <section style={{ ...wrap, padding: '40px 24px' }}>
        {list === null ? <div style={{ textAlign: 'center', color: MUTED, padding: 40 }}>…</div> : list.length === 0 ? (
          <div style={{ textAlign: 'center', color: MUTED, padding: 40 }}>{en ? 'No articles yet.' : 'لا توجد مقالات بعد.'}</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr' : 'repeat(3, 1fr)', gap: 20 }}>
            {list.map((a) => (
              <Link key={a.id} to={`/${lang}/articles/${a.slug}`} style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, overflow: 'hidden', textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column' }}>
                {a.image && <img src={a.image} alt="" style={{ width: '100%', height: 170, objectFit: 'cover', display: 'block', background: BG }} />}
                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                  <b style={{ color: NAVY, fontSize: 17, lineHeight: 1.6 }}>{en ? a.titleEn : a.titleAr}</b>
                  <span style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8, flex: 1 }}>{(en ? a.excerptEn || a.bodyEn : a.excerptAr || a.bodyAr).slice(0, 140)}</span>
                  <span style={{ color: ORANGE, fontWeight: 800, fontSize: 13.5 }}>{en ? 'Read more ›' : 'اقرأ المزيد ›'}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </SiteShell>
  );
}

/** One article (/ar/articles/:slug). */
export function ArticlePage() {
  const lang = useLang(); const en = lang === 'en'; const { slug } = useParams();
  const [a, setA] = useState<Article | null | 'missing'>(null);
  useEffect(() => { setA(null); api<Article>(`/articles/${encodeURIComponent(slug ?? '')}`).then(setA).catch(() => setA('missing')); }, [slug]);
  useEffect(() => { if (a && a !== 'missing') document.title = `${en ? a.titleEn : a.titleAr} | ${en ? 'Exeu' : 'إكسيو'}`; }, [a, en]);
  return (
    <SiteShell lang={lang} active="articles">
      {a === null ? <div style={{ textAlign: 'center', color: MUTED, padding: 60 }}>…</div> : a === 'missing' ? <PageUnavailable lang={lang} /> : (
        <article style={{ ...wrap, maxWidth: 820, padding: '40px 24px' }}>
          <Link to={`/${lang}/articles`} style={{ color: ORANGE, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>{en ? '‹ All articles' : 'كل المقالات ›'}</Link>
          <h1 style={{ color: NAVY, fontSize: 32, fontWeight: 800, lineHeight: 1.5, margin: '14px 0 18px' }}>{en ? a.titleEn : a.titleAr}</h1>
          {a.image && <img src={a.image} alt="" style={{ width: '100%', maxHeight: 380, objectFit: 'cover', borderRadius: 16, display: 'block', marginBottom: 22, background: BG }} />}
          <div style={{ color: '#334155', fontSize: 16.5, lineHeight: 2.1, whiteSpace: 'pre-wrap' }}>{en ? a.bodyEn : a.bodyAr}</div>
        </article>
      )}
    </SiteShell>
  );
}

/** One custom page (/ar/page/:slug). */
export function CustomPageView() {
  const lang = useLang(); const en = lang === 'en'; const { slug } = useParams();
  const [p, setP] = useState<CustomPage | null | 'missing'>(null);
  useEffect(() => { setP(null); api<CustomPage>(`/pages/${encodeURIComponent(slug ?? '')}`).then(setP).catch(() => setP('missing')); }, [slug]);
  useEffect(() => { if (p && p !== 'missing') document.title = `${en ? p.titleEn : p.titleAr} | ${en ? 'Exeu' : 'إكسيو'}`; }, [p, en]);
  if (p === 'missing') return <PageUnavailable lang={lang} />;
  return (
    <SiteShell lang={lang} active={slug}>
      {p === null ? <div style={{ textAlign: 'center', color: MUTED, padding: 60 }}>…</div> : (
        <article style={{ ...wrap, maxWidth: 820, padding: '40px 24px' }}>
          <h1 style={{ color: NAVY, fontSize: 32, fontWeight: 800, lineHeight: 1.5, margin: '0 0 18px' }}>{en ? p.titleEn : p.titleAr}</h1>
          <div style={{ color: '#334155', fontSize: 16.5, lineHeight: 2.1, whiteSpace: 'pre-wrap' }}>{en ? p.bodyEn : p.bodyAr}</div>
        </article>
      )}
    </SiteShell>
  );
}
