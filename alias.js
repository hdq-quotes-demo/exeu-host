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
