'use strict';
/* ================= Dashivo Market Cost · nucleu: DOM · iconițe · stare · formatare · grafice ================= */
['append', 'replaceChildren', 'prepend'].forEach(m => { const o = Element.prototype[m]; Element.prototype[m] = function (...a) { return o.apply(this, a.flat(Infinity).filter(x => x != null && x !== false)); }; });
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k]; if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') { for (const p in v) { if (p.startsWith('--')) e.style.setProperty(p, v[p]); else e.style[p] = v[p]; } }
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'checked' || k === 'value' || k === 'disabled' || k === 'selected') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  (function add(list) { for (const c of list) { if (c == null || c === false) continue; if (Array.isArray(c)) add(c); else e.append(c.nodeType ? c : document.createTextNode(String(c))); } })(kids);
  return e;
}
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pad = n => String(n).padStart(2, '0');
const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---- iconițe (stroke 24×24) ---- */
const ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
  receipt: '<path d="M5 3h14v18l-2.3-1.5L14.3 21 12 19.5 9.7 21l-2.4-1.5L5 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
  scale: '<path d="M12 3v18M5 21h14M7 7h10"/><path d="M7 7l-3 7a3 3 0 006 0zM17 7l-3 7a3 3 0 006 0z"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.4 12.2a2 2 0 002 1.6h8.2a2 2 0 002-1.5L21 8H6"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>', down2: '<path d="M3 7l6 6 4-4 8 8"/><path d="M14 17h7v-7"/>',
  store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0"/><path d="M5 12v8h14v-8M10 20v-5h4v5"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  check: '<path d="M20 6L9 17l-5-5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>', menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  left: '<path d="M15 18l-6-6 6-6"/>', right: '<path d="M9 5l7 7-7 7"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>', link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  merge: '<path d="M6 3v6a6 6 0 006 6h6"/><path d="M15 12l3 3-3 3M6 21v-6"/>', rotate: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>',
  sync: '<path d="M20 12a8 8 0 01-14.3 4.9M4 12A8 8 0 0118.3 7.1"/><path d="M18 3v4.5h-4.5M6 21v-4.5h4.5"/>', cloud: '<path d="M7 18a5 5 0 01-.6-10A6 6 0 0118 9a4.5 4.5 0 01-.5 9z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>', down: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', up: '<path d="M12 16V4M6 9l6-6 6 6M4 20h16"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 100 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4a4.6 4.6 0 004.6-4.6C22 6 17.5 2 12 2z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1"/>', text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  wallet: '<path d="M3 7a2 2 0 012-2h13v4"/><path d="M3 7v11a2 2 0 002 2h15V9H5a2 2 0 01-2-2z"/><circle cx="16" cy="14.5" r="1.3"/>',
  percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>', play: '<path d="M7 4l13 8-13 8z"/>', ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',
  tag: '<path d="M3 12V4a1 1 0 011-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>', crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>'
};
function ic(name, size) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICONS[name] || '';
  if (size) { s.style.width = size + 'px'; s.style.height = size + 'px'; }
  return s;
}

/* ---- stare (localStorage + fallback în memorie) ---- */
const KEY = 'dashivo-cost-v1', KEY_SEC = 'dashivo-cost-secrets';
const DEF = () => ({ v: 1, receipts: [], stores: {}, products: {}, alias: {}, addr: {}, list: [], del: {}, dismissed: {}, theme: 'dashivo', engine: 'ocr', thresh: true, maxAge: 120, maxStores: 2, estimate: true, keepImg: true, period: 90, seenIntro: false });
let S = DEF(), SEC = {}, memStore = {}, REV = 1;
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return memStore[k] || null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { memStore[k] = v; } }
function loadState() {
  const raw = lsGet(KEY); if (raw) { try { S = Object.assign(DEF(), JSON.parse(raw)); } catch (e) { S = DEF(); } }
  const sec = lsGet(KEY_SEC); if (sec) { try { SEC = JSON.parse(sec) || {}; } catch (e) { SEC = {}; } }
}
let saveT = 0;
function save(opts) {
  REV++; clearTimeout(saveT);
  saveT = setTimeout(() => { lsSet(KEY, JSON.stringify(S)); if (!(opts && opts.noSync) && typeof scheduleSync === 'function') scheduleSync(); }, 150);
}
const saveSec = () => lsSet(KEY_SEC, JSON.stringify(SEC));
loadState();

/* ---- IndexedDB pentru pozele bonurilor (rămân doar pe dispozitiv) ---- */
const IDB = {
  db: null,
  open() { if (this.db) return Promise.resolve(this.db); return new Promise((res, rej) => { if (!window.indexedDB) return rej(new Error('fără IndexedDB')); const r = indexedDB.open('dashivo-cost', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => { this.db = r.result; res(this.db); }; r.onerror = () => rej(r.error); }); },
  async put(k, v) { try { const db = await this.open(); return await new Promise((res, rej) => { const t = db.transaction('img', 'readwrite'); t.objectStore('img').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); } catch (e) { } },
  async get(k) { try { const db = await this.open(); return await new Promise(res => { const r = db.transaction('img').objectStore('img').get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }); } catch (e) { return null; } },
  async del(k) { try { const db = await this.open(); db.transaction('img', 'readwrite').objectStore('img').delete(k); } catch (e) { } }
};

/* ---- formatare ---- */
const RO_MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const RO_M3 = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const RO_DAYS = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
const nf2 = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const lei = (x, d = 2) => x == null || isNaN(x) ? '—' : (d === 0 ? nf0 : nf2).format(x) + ' lei';
const lei0 = x => lei(x, 0);
const n2 = x => x == null || isNaN(x) ? '—' : nf2.format(x);
const pct = (x, sign = true) => x == null || !isFinite(x) ? '—' : (sign && x > 0 ? '+' : '') + nf1.format(x * 100) + '%';
const UNIT_L = { kg: 'kg', l: 'l', buc: 'buc' };
const ppuTxt = p => p ? n2(p.v) + ' lei/' + UNIT_L[p.u] : '—';
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayStr = () => ymd(new Date());
const parseYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 864e5);
const fmtD = s => { if (!s) return '—'; const d = parseYmd(s); return d.getDate() + ' ' + RO_M3[d.getMonth()] + ' ' + d.getFullYear(); };
const fmtDs = s => { if (!s) return '—'; const d = parseYmd(s); return d.getDate() + ' ' + RO_M3[d.getMonth()]; };
const fmtLong = s => { const d = parseYmd(s); return RO_DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + RO_MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
const monthKey = s => String(s).slice(0, 7);
const fmtMonth = k => { const [y, m] = k.split('-').map(Number); return RO_M3[m - 1] + ' ' + String(y).slice(2); };
const fmtMonthLong = k => { const [y, m] = k.split('-').map(Number); return RO_MONTHS[m - 1] + ' ' + y; };
function pretty(s) {
  return String(s || '').toLowerCase().split(/\s+/).map(w => {
    if (/^[\d.,]+(kg|g|gr|ml|cl|l|buc)$/.test(w)) return w.replace(/l$/, 'L');
    if (w === 'l') return 'L';
    if (/^\d/.test(w) || w.length <= 1) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join(' ');
}
const median = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
const groupBy = (a, f) => { const m = new Map(); a.forEach(x => { const k = f(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return m; };

/* ---- toast / confirmare / dialog ---- */
function toast(msg, action, ms) {
  let box = $('#toasts'); if (!box) { box = h('div', { id: 'toasts' }); document.body.append(box); }
  const t = h('div', { class: 'toast' }, h('span', {}, msg), action ? h('button', { onclick: () => { action.fn(); t.remove(); } }, action.label) : null);
  box.append(t); setTimeout(() => t.remove(), ms || (action ? 6500 : 3200));
}
function ask(msg, okLabel = 'Confirmă', danger) {
  return new Promise(res => {
    const back = h('div', { class: 'back on' });
    const done = v => { back.remove(); box.remove(); res(v); };
    const box = h('div', { class: 'modal on dlg' }, h('div', { class: 'dlg-b' }, h('p', {}, msg), h('div', { class: 'row', style: { justifyContent: 'flex-end' } },
      h('button', { class: 'btn ghost', onclick: () => done(false) }, 'Anulează'), h('button', { class: 'btn pri' + (danger ? ' dng' : ''), onclick: () => done(true) }, okLabel))));
    back.onclick = () => done(false); document.body.append(back, box);
  });
}
function dialog(title, body, actions) {
  const back = h('div', { class: 'back on' }), close = () => { back.remove(); box.remove(); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); };
  const box = h('div', { class: 'modal on dlg wide' }, h('div', { class: 'dlg-h' }, h('h3', {}, title), h('button', { class: 'ib', 'aria-label': 'Închide', onclick: close }, ic('x'))), h('div', { class: 'dlg-b' }, body),
    actions ? h('div', { class: 'dlg-f' }, actions(close)) : null);
  back.onclick = close; document.body.append(back, box); document.addEventListener('keydown', key); return close;
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const ta = h('textarea', { style: { position: 'fixed', opacity: 0 } }); ta.value = t; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { } ta.remove(); return ok;
  }
}
async function shareText(title, text) {
  if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  toast((await copyText(text)) ? 'Copiat în clipboard' : 'Nu am putut copia');
}
function download(name, content, type) {
  const a = h('a', { href: URL.createObjectURL(new Blob([content], { type })), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---- tooltip la hover / tap: data-tip="HTML" ---- */
let tipEl = null, tipFor = null;
function showTip(el, x, y) {
  if (!tipEl) { tipEl = h('div', { id: 'tip', role: 'tooltip' }); document.body.append(tipEl); }
  tipEl.innerHTML = el.dataset.tip; tipEl.style.opacity = 1; tipFor = el;
  const r = tipEl.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  let L = (x != null ? x : el.getBoundingClientRect().left) + 12, T = (y != null ? y : el.getBoundingClientRect().bottom) + 12;
  if (L + r.width > W - 8) L = W - r.width - 8; if (T + r.height > H - 8) T = (y != null ? y : el.getBoundingClientRect().top) - r.height - 10;
  tipEl.style.left = Math.max(8, L) + 'px'; tipEl.style.top = Math.max(8, T) + 'px';
}
const hideTip = () => { if (tipEl) tipEl.style.opacity = 0; tipFor = null; };
document.addEventListener('mouseover', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) showTip(t, e.clientX, e.clientY); else if (tipFor) hideTip(); });
document.addEventListener('mousemove', e => { if (tipFor && e.target.closest && e.target.closest('[data-tip]') === tipFor) showTip(tipFor, e.clientX, e.clientY); });
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t && matchMedia('(hover: none)').matches) { if (tipFor === t) hideTip(); else showTip(t); } else if (!t) hideTip(); }, true);
addEventListener('scroll', hideTip, { passive: true });
const tipAttr = (title, body) => '<b>' + esc(title) + '</b>' + (body ? '<br>' + body : '');

/* ---- blocuri UI comune ---- */
const go = p => { location.hash = '#/' + p; };
function kpi(label, value, sub, opts = {}) {
  return h('div', { class: 'card kpi' + (opts.hot ? ' hot' : ''), 'data-tip': opts.tip || null, tabindex: opts.tip ? 0 : null },
    h('div', { class: 'l' }, label, opts.tip ? h('span', { class: 'qm' }, '?') : null), h('div', { class: 'v' }, value), h('div', { class: 's' + (opts.cls ? ' ' + opts.cls : '') }, sub),
    opts.impact ? h('div', { class: 'kimp' }, opts.impact) : null);
}
function impact(...kids) { return h('div', { class: 'impact' }, ic('target', 15), h('div', {}, h('b', {}, 'Impact: '), kids)); }
function cardH(title, sub, ...right) { return h('div', { class: 'card-h' }, h('div', {}, h('h3', {}, title), sub ? h('p', {}, sub) : null), h('span', { class: 'sp' }), right); }
function empty(msg, ...kids) { return h('div', { class: 'empty' }, h('div', { class: 'em-ic' }, ic('receipt', 28)), h('p', {}, msg), kids); }
function gate(msg) { return h('div', { class: 'gate' }, ic('info', 16), h('span', {}, msg)); }
function storeDot(st, big) { const c = st ? st.color : '#8c8082'; return h('span', { class: 'sdot' + (big ? ' big' : ''), style: { '--c': c } }, st ? (st.name || '?').slice(0, big ? 2 : 1).toUpperCase() : '?'); }
function badge(text, c) { return h('span', { class: 'badge', style: { '--c': c || 'var(--muted)' } }, text); }
function deltaBadge(d, invert) { if (d == null || !isFinite(d) || Math.abs(d) < 0.0005) return badge('=', 'var(--muted)'); const bad = invert ? d < 0 : d > 0; return badge((d > 0 ? '▲ ' : '▼ ') + pct(d, false).replace('-', ''), bad ? 'var(--bad)' : 'var(--good)'); }

/* ---- grafice SVG ---- */
const CHART = ['#c8000a', '#1f1517', '#e5484f', '#2f6fb8', '#2b8a4b', '#b7791f', '#7b52b8', '#d9703f', '#3a9a9a', '#a0306e', '#8c8082', '#6b7280'];
const svgEl = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
function donut(items, centerTop, centerSub, fmt = lei0) {
  const total = sum(items, x => x.v) || 1, R = 70, C = 2 * Math.PI * R; let off = 0;
  const svg = svgEl('svg', { viewBox: '0 0 180 180' }); svg.append(svgEl('circle', { class: 'track', cx: 90, cy: 90, r: R }));
  items.forEach((x, i) => {
    const len = x.v / total * C, c = svgEl('circle', { cx: 90, cy: 90, r: R, stroke: x.c || CHART[i % CHART.length], 'stroke-dasharray': len + ' ' + (C - len), 'stroke-dashoffset': -off });
    c.setAttribute('data-tip', tipAttr(x.l, fmt(x.v) + ' · ' + pct(x.v / total, false))); off += len; svg.append(c);
  });
  return h('div', { class: 'donut-w' }, h('div', { class: 'donut' }, svg, h('div', { class: 'ctr' }, h('b', {}, centerTop), h('small', {}, centerSub))),
    h('div', { class: 'legend' }, items.map((x, i) => h('div', { 'data-tip': tipAttr(x.l, fmt(x.v) + ' · ' + pct(x.v / total, false)) }, h('i', { style: { background: x.c || CHART[i % CHART.length] } }), h('span', { class: 'lg-l' }, x.l), h('b', {}, fmt(x.v))))));
}
function bars(items, fmt = lei0, onclick) {
  const mx = Math.max(1e-9, ...items.map(x => Math.abs(x.v)));
  return h('div', { class: 'hb' }, items.map(x => h('div', { class: 'r' + (onclick ? ' clk' : ''), onclick: onclick ? () => onclick(x) : null, 'data-tip': x.tip || null },
    h('span', { title: x.l }, x.l), h('div', { class: 't' }, h('i', { style: { width: (Math.abs(x.v) / mx * 100) + '%', background: x.c || null } })), h('b', {}, fmt(x.v)))));
}
/* coloane (ex. cheltuieli pe lună) */
function columns(items, fmt = lei0, opts = {}) {
  const W = 640, H = opts.h || 200, P = { l: 8, r: 8, t: 18, b: 26 }, n = items.length || 1, mx = Math.max(1e-9, ...items.map(x => x.v));
  const bw = (W - P.l - P.r) / n, svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart-svg', preserveAspectRatio: 'none' });
  [0.25, 0.5, 0.75, 1].forEach(f => svg.append(svgEl('line', { x1: P.l, x2: W - P.r, y1: P.t + (H - P.t - P.b) * (1 - f), y2: P.t + (H - P.t - P.b) * (1 - f), class: 'grid-l' })));
  items.forEach((x, i) => {
    const bh = (H - P.t - P.b) * x.v / mx, X = P.l + i * bw + bw * 0.18, Y = H - P.b - bh;
    const r = svgEl('rect', { x: X, y: Y, width: bw * 0.64, height: Math.max(0, bh), rx: 4, class: 'col' + (x.hot ? ' hot' : '') + (x.ghost ? ' ghost' : '') });
    r.setAttribute('data-tip', x.tip || tipAttr(x.l, fmt(x.v))); svg.append(r);
    const t = svgEl('text', { x: X + bw * 0.32, y: H - 8, 'text-anchor': 'middle' }); t.textContent = x.l; svg.append(t);
    if (opts.labels !== false && x.v > 0 && n <= 14) { const v = svgEl('text', { x: X + bw * 0.32, y: Y - 5, 'text-anchor': 'middle', class: 'vl' }); v.textContent = opts.short ? opts.short(x.v) : nf0.format(x.v); svg.append(v); }
  });
  return h('div', { class: 'chart-w' }, svg);
}
/* linii multiple: series = [{name, color, pts:[{x:'2026-01-02', y, tip}]}] ; axa X = timp */
function lines(series, fmt = n2, opts = {}) {
  const all = series.flatMap(s => s.pts); if (!all.length) return gate('Nu există încă date pentru grafic.');
  const W = 640, H = opts.h || 230, P = { l: 46, r: 12, t: 14, b: 26 };
  const xs = all.map(p => +parseYmd(p.x)), x0 = Math.min(...xs), x1 = Math.max(...xs) || x0 + 1;
  let y0 = Math.min(...all.map(p => p.y)), y1 = Math.max(...all.map(p => p.y)); if (opts.base != null) { y0 = Math.min(y0, opts.base); y1 = Math.max(y1, opts.base); }
  const padY = (y1 - y0) * 0.12 || Math.abs(y1) * 0.1 || 1; y0 -= padY; y1 += padY;
  const X = v => P.l + (x1 === x0 ? (W - P.l - P.r) / 2 : (v - x0) / (x1 - x0) * (W - P.l - P.r)), Y = v => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart-svg' });
  for (let i = 0; i <= 4; i++) { const v = y0 + (y1 - y0) * i / 4, yy = Y(v); svg.append(svgEl('line', { x1: P.l, x2: W - P.r, y1: yy, y2: yy, class: 'grid-l' })); const t = svgEl('text', { x: P.l - 6, y: yy + 3, 'text-anchor': 'end' }); t.textContent = opts.yfmt ? opts.yfmt(v) : nf2.format(v); svg.append(t); }
  if (opts.base != null) svg.append(svgEl('line', { x1: P.l, x2: W - P.r, y1: Y(opts.base), y2: Y(opts.base), class: 'base-l' }));
  const ticks = Math.min(6, new Set(all.map(p => p.x)).size);
  for (let i = 0; i < ticks; i++) { const v = x0 + (x1 - x0) * (ticks === 1 ? 0.5 : i / (ticks - 1)), t = svgEl('text', { x: X(v), y: H - 8, 'text-anchor': 'middle' }); t.textContent = fmtDs(ymd(new Date(v))); svg.append(t); }
  series.forEach((s, si) => {
    const c = s.color || CHART[si % CHART.length], pts = s.pts.slice().sort((a, b) => a.x < b.x ? -1 : 1);
    if (pts.length > 1) svg.append(svgEl('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + X(+parseYmd(p.x)).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' '), stroke: c, class: 'ln' + (opts.step ? ' step' : '') }));
    pts.forEach(p => { const d = svgEl('circle', { cx: X(+parseYmd(p.x)), cy: Y(p.y), r: 4.2, fill: c, class: 'dt' }); d.setAttribute('data-tip', p.tip || tipAttr(s.name, fmtD(p.x) + ': ' + fmt(p.y))); svg.append(d); });
  });
  const leg = series.length > 1 || opts.legend ? h('div', { class: 'lg-row' }, series.map((s, si) => h('span', {}, h('i', { style: { background: s.color || CHART[si % CHART.length] } }), s.name))) : null;
  return h('div', { class: 'chart-w' }, svg, leg);
}
function spark(vals, color) {
  if (!vals || vals.length < 2) return h('span', { class: 'spk-e' }, '—');
  const W = 90, H = 26, mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'spk' });
  svg.append(svgEl('path', { d: vals.map((v, i) => (i ? 'L' : 'M') + (i / (vals.length - 1) * (W - 4) + 2).toFixed(1) + ' ' + (H - 3 - (v - mn) / r * (H - 6)).toFixed(1)).join(' '), stroke: color || 'var(--accent)' }));
  return svg;
}
