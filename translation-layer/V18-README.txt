Exeu source v1.8 (Dec 4 2026) - German and Swedish, one-tidy language switcher (flag + code + menu), fixed bottom nav labels, switching language keeps the current page.

deployed-live-build/   exactly what runs on the live site now (index.html + assets/1-index-xl2.js).
                       Includes today's side-menu order and the Factory / مصنع label patches, and German/Swedish.
translation-layer/     xl.tpl.js + xlsw.js (switcher) + dict.json + tr/*.tsv (en|de|sv phrases), patch.py and build.py that
                       produce the bundle from original-live-bundle-before-languages.js.
v1.6-original-source/  the last full source (v1.6). It does NOT contain today's menu order and Factory label
                       changes, those were patched into the built bundle only, so the deployed build above
                       is the only place that has everything.
