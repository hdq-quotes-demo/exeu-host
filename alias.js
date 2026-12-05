const fs = require('fs'), path = require('path');
const root = process.argv[2], out = process.argv[3];
const fe = path.join(root, 'v1.6-original-source/exeu-app/frontend');
const dist = path.join(fe, 'dist'), dep = path.join(root, 'deployed-live-build');
fs.cpSync(dist, out, { recursive: true });
fs.cpSync(dep, out, { recursive: true });
const ph = path.join(root, 'v1.6-original-source/exeu-app/article-photos');
if (fs.existsSync(ph)) fs.cpSync(ph, path.join(out, 'article-photos'), { recursive: true });
const js = fs.readFileSync(path.join(dep, 'assets/1-index-xl2.js'), 'utf8');
const names = new Set(js.match(/[A-Za-z0-9_.\-]+\.(?:js|css|woff2?|png|svg|webp|jpg|jpeg)/g) || []);
const assets = path.join(out, 'assets');
const have = fs.readdirSync(assets);
const base = (n) => { const m = n.match(/^(.+)-[A-Za-z0-9_\-]{8}(\.[a-z0-9]+)$/); return m ? m[1] + m[2] : null; };
const by = {};
for (const h of have) { const b = base(h); if (b) by[b] = by[b] || h; }
let made = 0, miss = [];
for (const n of names) {
  if (fs.existsSync(path.join(assets, n))) continue;
  const b = base(n);
  if (b && by[b]) { fs.copyFileSync(path.join(assets, by[b]), path.join(assets, n)); made++; }
  else if (/-[A-Za-z0-9_\-]{8}\./.test(n)) miss.push(n);
}
console.log('aliases', made, 'missing', miss.length, miss.slice(0, 10));
// Patch 1: the entry gateway overlay must not cover the sign-in page (admin opens the sign-in form directly).
const ep = path.join(out, 'assets/1-index-xl2.js');
let ej = fs.readFileSync(ep, 'utf8');
const needle = '(admin|supplier-dashboard|supplier-welcome|reset-password|welcome)';
if (ej.split(needle).length !== 2) { console.error('gate pattern not found exactly once'); process.exit(1); }
ej = ej.replace(needle, '(admin|sign-in|supplier-dashboard|supplier-welcome|reset-password|welcome)');
fs.writeFileSync(ep, ej);
// Patch 2: the gateway logo file name used by the live bundle.
const img = path.join(out, 'img');
if (!fs.existsSync(path.join(img, 'footer-logo-5.png')) && fs.existsSync(path.join(img, 'footer-logo-brand.png'))) fs.copyFileSync(path.join(img, 'footer-logo-brand.png'), path.join(img, 'footer-logo-5.png'));
// Patch 3: admin sign-in shows only the login form (no registration block). Applies when the visit started from the admin console or ?admin=1.
const hp = path.join(out, 'index.html');
let html = fs.readFileSync(hp, 'utf8');
const inject = "<script>(function(){var K='exeu.adminlogin',p=location.pathname;if(/^\\/(ar|en)\\/admin-console/.test(p)||/[?&]admin=1/.test(location.search))sessionStorage.setItem(K,'1');else if(!/sign-in/.test(p)&&!/\\/admin/.test(p))sessionStorage.removeItem(K);function hide(){if(sessionStorage.getItem(K)!=='1'||!/sign-in/.test(location.pathname))return;var d=document.querySelectorAll('div');for(var i=0;i<d.length;i++){var e=d[i],t=(e.innerText||'').trim();if(t.indexOf('\\u062c\\u062f\\u064a\\u062f \\u0639\\u0644\\u0649')===0&&t.length<120&&getComputedStyle(e).position==='fixed')e.style.display='none';}}new MutationObserver(hide).observe(document.documentElement,{childList:true,subtree:true});setInterval(hide,300);})();</script>";
if (html.indexOf('</head>') < 0) { console.error('no head'); process.exit(1); }
html = html.replace('</head>', inject + '</head>');
fs.writeFileSync(hp, html);
