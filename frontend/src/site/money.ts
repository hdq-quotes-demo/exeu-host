/** Fixed demo exchange rate; replace with a live rate or a setting before launch. */
export const USD_EGP = 50;
export const egp = (usd: number, lang: 'ar' | 'en', plain = false) => {
  const v = usd * USD_EGP;
  const s = v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toLocaleString('en-US', { maximumFractionDigits: 2 });
  return plain ? s : lang === 'ar' ? `${s} ج.م` : `EGP ${s}`;
};

const fmt = (usd: number) => { const v = usd * USD_EGP; return v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toLocaleString('en-US', { maximumFractionDigits: 2 }); };
const NUM = '(\\d[\\d,]*(?:\\.\\d+)?)';
const RANGE = `${NUM}(?:\\s*[-–]\\s*${NUM})?`;
const conv = (a: string, b?: string) => { const x = fmt(parseFloat(a.replace(/,/g, ''))); return b ? `${x} - ${fmt(parseFloat(b.replace(/,/g, '')))}` : x; };
const PRE = new RegExp(`(?:US\\$|\\$)\\s*${RANGE}`, 'g');
const SUF = new RegExp(`${RANGE}\\s*(?:دولار|USD)`, 'g');
/** Rewrites Figma sample prices (US$ / دولار) to EGP at the fixed demo rate. */
export function toEgpText(s: string, lang: 'ar' | 'en'): string {
  if (!/US\$|\$|دولار|USD/.test(s)) return s;
  const unit = (v: string) => (lang === 'ar' ? `${v} ج.م` : `EGP ${v}`);
  return s
    .replace(PRE, (_m, a, b) => unit(conv(a, b)))
    .replace(SUF, (_m, a, b) => unit(conv(a, b)))
    
    .replace(/الدولار الأمريكي/g, 'الجنيه المصري').replace(/US Dollar|USD \(\$\)/gi, 'Egyptian pound')
    .replace(/\(دولار\)/g, '(ج.م)').replace(/العربية - دولار/g, 'العربية - جنيه').replace(/English - USD/g, 'English - EGP').replace(/دولار/g, 'جنيه');
}
