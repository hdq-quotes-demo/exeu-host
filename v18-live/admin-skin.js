/* Exeu admin console - presentation skin aligned with the v1.8 storefront.
   Injected only on admin routes. No markup, routes, data or behaviour changes:
   this file only sets fonts, colours, radii, borders, shadows and spacing. */
(function () {
  if (!/^\/(ar|en)\/admin/.test(location.pathname)) return;

  var CSS = [
    /* typography */
    '#root, #root *{font-family:Cairo,Inter,system-ui,-apple-system,"Segoe UI",sans-serif !important}',

    /* page canvas */
    '#root>div{background:#F5F7FA !important}',

    /* sidebar */
    '#root>div>aside:first-child{background:linear-gradient(180deg,#0B2F62 0%,#123A6B 100%) !important;box-shadow:2px 0 24px rgba(11,47,98,.10) !important;border:0 !important}',
    '#root>div>aside:first-child nav a{border-radius:12px !important;margin:3px 10px !important;padding:10px 12px !important;transition:background .15s ease,color .15s ease !important}',
    '#root>div>aside:first-child nav a:hover{background:rgba(255,255,255,.10) !important}',
    '#root>div>aside:first-child nav a[style*="192, 146, 43"]{background:linear-gradient(180deg,#E3BC5B,#C0922B) !important;color:#fff !important;box-shadow:0 6px 14px rgba(192,146,43,.35) !important;font-weight:800 !important}',

    /* top bar */
    '#root>div>main>header{position:sticky !important;top:0 !important;z-index:30 !important;background:rgba(255,255,255,.98) !important;border-bottom:1px solid #E9EDF3 !important;box-shadow:0 8px 20px rgba(11,47,98,.05) !important;backdrop-filter:saturate(1.2) blur(6px)}',
    '#root>div>main>header b{color:#0B2F62 !important;letter-spacing:.2px}',

    /* cards */
    'main div[style*="background: rgb(255, 255, 255)"]{border-radius:16px !important;border:1px solid #E9EDF3 !important;box-shadow:0 8px 20px rgba(11,47,98,.05) !important}',

    /* right-hand design panel */
    '#root>div>aside:last-child{background:#fff !important;border-inline-start:1px solid #E9EDF3 !important;box-shadow:-2px 0 20px rgba(11,47,98,.04) !important}',

    /* tables */
    'main table{border-collapse:separate !important;border-spacing:0 !important;width:100% !important}',
    'main table thead th{position:sticky !important;top:0 !important;z-index:2 !important;background:#F7F9FC !important;color:#0B2F62 !important;font-weight:800 !important;border-bottom:1px solid #E9EDF3 !important;white-space:nowrap}',
    'main table tbody tr:hover{background:#FBFCFE !important}',
    'main table td{border-bottom:1px solid #F0F3F8 !important}',

    /* buttons */
    'main button[style*="192, 146, 43"]{background:linear-gradient(180deg,#E3BC5B,#C0922B) !important;color:#fff !important;border:0 !important;border-radius:12px !important;font-weight:800 !important;box-shadow:0 6px 14px rgba(192,146,43,.28) !important}',

    /* inputs and selects inside the console */
    'main input, main select, main textarea{border-radius:10px !important}'
  ].join('\n');

  function inject() {
    if (document.getElementById('exeu-admin-skin')) return;
    var s = document.createElement('style');
    s.id = 'exeu-admin-skin';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
  else inject();
})();
