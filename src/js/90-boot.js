'use strict';
/* ================= Pornire: rute · meniu · căutare rapidă · partajare din galerie ================= */
const ROUTES = [
  ['', 'home', 'Panou', pageHome], ['scan', 'camera', 'Scanează bon', pageScan], ['bonuri', 'receipt', 'Bonuri', pageReceipts], ['produse', 'box', 'Produse', pageProducts],
  ['compara', 'scale', 'Comparator', pageCompare], ['optim', 'target', 'Coș optim', pageOptim], ['evolutie', 'trend', 'Evoluție prețuri', pageEvolution], ['magazine', 'store', 'Magazine', pageStores], ['setari', 'cog', 'Setări', pageSettings]
];
const NAV_GROUPS = { '': 'GENERAL', compara: 'ANALIZĂ', setari: 'SISTEM' };
const SUB_ROUTES = { bon: ['bonuri', pageReceipt], produs: ['produse', pageProduct] };
function parseRoute() { const raw = location.hash.replace(/^#\/?/, ''), [path, qs] = raw.split('?'), p = path.split('/'); return { name: p[0] || '', arg: p[1] ? decodeURIComponent(p[1]) : '', q: new URLSearchParams(qs || '') }; }
function updateBadges() {
  const set = (k, n) => { const e = $('[data-badge="' + k + '"]'); if (e) { e.textContent = n || ''; e.style.display = n ? '' : 'none'; } };
  set('bonuri', S.receipts.length); set('produse', Object.keys(S.products).length); set('optim', S.list.filter(x => !x.done).length);
}
function buildShell() {
  const side = $('#side'), nav = h('nav', { class: 'nav', 'aria-label': 'Navigare' });
  ROUTES.forEach(([k, icn, lab]) => { if (k in NAV_GROUPS) nav.append(h('div', { class: 'nav-g' }, NAV_GROUPS[k])); nav.append(h('a', { href: '#/' + k, 'data-r': k, onclick: () => closeSide() }, ic(icn), h('span', {}, lab), h('span', { class: 'cnt' + (k === 'optim' ? ' hot' : ''), 'data-badge': k, style: { display: 'none' } }))); });
  side.replaceChildren(h('button', { class: 'ico-btn side-close', 'aria-label': 'Închide meniul', onclick: closeSide }, ic('x')),
    h('div', { class: 'brand' }, h('div', { class: 'brand-logo' }, h('img', { class: 'logo-red', src: window.__LOGO__, alt: 'Dashivo' }), h('img', { class: 'logo-white', src: window.__LOGO_W__, alt: 'Dashivo' })), h('div', { class: 'brand-app' }, 'MARKET COST')), nav,
    h('div', { class: 'side-foot' }, 'DASHIVO', h('br'), 'MARKET COST · v1.0'));
  const pop = h('div', { class: 'pop', id: 'theme-pop' });
  const drawPop = () => pop.replaceChildren(h('div', { class: 'pop-t' }, 'Alege designul'), THEMES.map(t => h('button', { class: 'ti' + (S.theme === t.id ? ' on' : ''), onclick: () => { applyTheme(t.id); save({ noSync: true }); pop.classList.remove('on'); render(); } }, h('b', {}, t.name), h('small', {}, t.desc))));
  $('#top').replaceChildren(h('button', { class: 'ico-btn burger', 'aria-label': 'Meniu', onclick: toggleSide }, ic('menu')),
    h('div', { class: 'ttl' }, h('h1', { id: 'ttl-h' }), h('p', { id: 'ttl-p' })),
    h('button', { class: 'ico-btn', 'aria-label': 'Caută', title: 'Căutare rapidă ( / )', onclick: openPalette }, ic('search')),
    SEC.ghToken ? h('button', { class: 'ico-btn', 'aria-label': 'Sincronizează', title: 'Sincronizează', onclick: () => syncNow().catch(e => toast(e.message)) }, ic('sync'), h('span', { id: 'sync-dot', class: 'sync-dot top' + (SEC.lastSync ? ' ok' : '') })) : null,
    h('a', { class: 'ico-btn scan-top', href: '#/scan', 'aria-label': 'Scanează bon', title: 'Scanează bon' }, ic('camera')),
    h('div', { class: 'theme-wrap' }, h('button', { class: 'ico-btn', 'aria-label': 'Alege designul', title: 'Design', onclick: e => { e.stopPropagation(); drawPop(); pop.classList.toggle('on'); } }, ic('palette')), pop));
  if (!$('#fab')) document.body.append(h('label', { id: 'fab', class: 'fab', 'aria-label': 'Fotografiază bonul', title: 'Fotografiază bonul' }, ic('camera'), h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: e => startScan([...e.target.files]) })));
}
document.addEventListener('click', e => { if (!e.target.closest('.theme-wrap')) { const p = $('#theme-pop'); if (p) p.classList.remove('on'); } });
const isMobile = () => innerWidth <= 960;
function closeSide() { $('#side').classList.remove('on'); $('#back').classList.remove('on'); }
function toggleSide() { if (isMobile()) { $('#side').classList.toggle('on'); $('#back').classList.toggle('on', $('#side').classList.contains('on')); } else document.body.classList.toggle('side-hidden'); }
function mount(res) {
  $('#view').replaceChildren(res.el); $('#ttl-h').textContent = res.title; $('#ttl-p').textContent = res.sub || '';
  document.title = (res.title || 'Panou') + ' · Dashivo Market Cost'; updateBadges();
}
function render() {
  const { name, arg, q } = parseRoute(), sub = SUB_ROUTES[name], k = sub ? sub[0] : name;
  const route = sub ? [null, null, null, sub[1]] : (ROUTES.find(r => r[0] === name) || ROUTES[0]);
  $$('.nav a').forEach(a => { const on = a.dataset.r === k; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.body.classList.toggle('on-scan', name === 'scan');
  let res; try { res = route[3](arg, q); } catch (e) { console.error(e); res = { title: 'Eroare', sub: '', el: h('div', { class: 'page' }, h('div', { class: 'card empty' }, 'A apărut o eroare: ' + e.message)) }; }
  mount(res); closeSide(); hideTip();
}
let lastPath = null;
addEventListener('hashchange', () => { const p = location.hash.split('?')[0]; const nw = p !== lastPath; lastPath = p; render(); if (nw) scrollTo(0, 0); });

/* ---- căutare rapidă ---- */
function openPalette() {
  if ($('.pal.cmd')) return;
  const back = h('div', { class: 'back on' }), list = h('div', { class: 'res' }); let idx = 0, items = [];
  const close = () => { back.remove(); box.remove(); };
  const inp = h('input', { type: 'search', placeholder: 'Caută produse, magazine, bonuri sau pagini…', 'aria-label': 'Căutare', oninput: () => { idx = 0; draw(); }, onkeydown: e => {
    if (e.key === 'ArrowDown') { idx = Math.min(items.length - 1, idx + 1); mark(); e.preventDefault(); } else if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); mark(); e.preventDefault(); }
    else if (e.key === 'Enter' && items[idx]) { close(); items[idx].fn(); } else if (e.key === 'Escape') close(); } });
  const mark = () => [...list.querySelectorAll('.it')].forEach((c, i) => c.classList.toggle('on', i === idx));
  const draw = () => {
    const q = fold(inp.value.trim());
    const pages = ROUTES.map(([k, , lab]) => ({ t: lab, s: 'pagină', fn: () => go(k) }));
    const prods = Object.values(S.products).filter(p => q && fold(p.name).includes(q)).slice(0, 8).map(p => { const st = priceStats(p.id); return { t: p.name, s: st ? lei(st.last.unitNet) + ' · ' + storeName(st.last.sid) : 'produs', fn: () => go('produs/' + p.id) }; });
    const stores = Object.values(S.stores).filter(s => q && fold(s.name).includes(q)).map(s => ({ t: s.name, s: 'magazin', fn: () => { RF.sid = s.id; go('bonuri'); } }));
    items = [...prods, ...stores, ...pages.filter(x => !q || fold(x.t).includes(q))];
    list.replaceChildren(items.length ? items.map((x, i) => h('div', { class: 'it' + (i === idx ? ' on' : ''), onclick: () => { close(); x.fn(); } }, h('b', {}, x.t), h('small', {}, x.s))) : h('div', { class: 'empty' }, 'Nimic găsit'));
  };
  const box = h('div', { class: 'modal on pal cmd' }, inp, list); back.onclick = close; document.body.append(back, box); draw(); inp.focus();
}
addEventListener('keydown', e => {
  const t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
  if (typing || e.ctrlKey || e.metaKey || e.altKey || $('.modal.on')) return;
  const k = e.key.toLowerCase(); if (k === '/') { e.preventDefault(); openPalette(); } else if (k === 's') go('scan'); else if (k === 'h') go('');
});
/* lipire imagine (Ctrl+V) oriunde → scanare */
addEventListener('paste', e => { const t = e.target; if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName)) return; const files = [...(e.clipboardData || {}).files || []].filter(f => /^image\//.test(f.type)); if (files.length) { e.preventDefault(); startScan(files); } });
/* poze trimise din Galerie (Android: Partajează → Market Cost) */
async function takeShared() {
  try { const c = await caches.open('share-inbox'), keys = await c.keys(), files = [];
    for (const k of keys) { const r = await c.match(k), b = await r.blob(); files.push(new File([b], 'bon-' + files.length + '.jpg', { type: b.type || 'image/jpeg' })); await c.delete(k); }
    if (files.length) startScan(files);
  } catch (e) { }
}

/* ---- start ---- */
applyTheme(S.theme); buildShell(); lastPath = location.hash.split('?')[0];
if (parseRoute().q.get('shared')) { history.replaceState(null, '', '#/scan'); takeShared(); }
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
if (SEC.ghToken && SEC.autoSync) setTimeout(() => syncNow(true).catch(() => setSyncDot('err')), 1500);
