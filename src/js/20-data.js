'use strict';
/* ================= Date: magazine · produse · salvare bonuri · index de observații ================= */
const STORE_COLORS = ['#2f6fb8', '#2b8a4b', '#b7791f', '#7b52b8', '#d9703f', '#3a9a9a', '#a0306e', '#6b7280'];
const slug = s => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'magazin';
const storeOf = id => S.stores[id] || null;
const storeName = id => (S.stores[id] || {}).name || 'Magazin necunoscut';
const prodOf = id => S.products[id] || null;
/* adresa magazinului → magazinul ales de tine (ex. Profi și Mega Image au aceeași firmă și același CIF) */
const addrKey = a => fold(a || '').replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 48);
function learnedStore(addr) {
  const k = addrKey(addr); if (k.length < 8 || !S.addr) return null;
  if (S.addr[k] && S.stores[S.addr[k]]) return S.addr[k];
  let best = null, bs = 0; Object.entries(S.addr).forEach(([a, sid]) => { const sc = similarity(a, k); if (sc > bs && S.stores[sid]) { bs = sc; best = sid; } });
  return bs >= 0.72 ? best : null;
}
function ensureStore(info) {
  const cif = (info.cif || '').toUpperCase();
  let st = info.id && S.stores[info.id] ? S.stores[info.id] : null;
  if (!st && info.chain) st = S.stores[info.chain];
  if (!st && cif && !info.chain) st = Object.values(S.stores).find(s => (s.cifs || []).includes(cif));
  if (!st && info.name) st = Object.values(S.stores).find(s => fold(s.name) === fold(info.name));
  if (!st) {
    const ch = info.chain ? CHAIN_BY[info.chain] : null, id = ch ? ch.id : 's-' + slug(info.name || 'magazin');
    st = S.stores[id] = { id, name: ch ? ch.name : (pretty(info.name) || 'Magazin nou'), chain: ch ? ch.id : '', color: ch ? ch.color : STORE_COLORS[Object.keys(S.stores).length % STORE_COLORS.length], cifs: [], updated: Date.now() };
  }
  if (cif && !(st.cifs || []).includes(cif)) { st.cifs = [...(st.cifs || []), cif]; st.updated = Date.now(); }
  return st;
}
/* leagă un rând de bon de un produs „exact” (creează produsul la prima apariție; învață denumirea) */
function linkProduct(name, forcePid) {
  const k = normKey(name);
  if (forcePid && S.products[forcePid]) { S.alias[k] = forcePid; return forcePid; }
  if (S.alias[k] && S.products[S.alias[k]]) return S.alias[k];
  const canon = canonOf(name), c = CANON_BY[canon], id = uid('p');
  S.products[id] = { id, name: pretty(name), canon, cat: c ? c.cat : 'altele', size: detectSize(name), updated: Date.now() };
  S.alias[k] = id; return id;
}
function suggestPid(name) { const k = normKey(name); return S.alias[k] && S.products[S.alias[k]] ? S.alias[k] : null; }
function similarProducts(name, limit = 6, excludeId) {
  const canon = canonOf(name);
  return Object.values(S.products).filter(p => p.id !== excludeId).map(p => ({ p, s: similarity(name, p.name) + (canon && p.canon === canon ? 0.12 : 0) })).filter(x => x.s > 0.35).sort((a, b) => b.s - a.s).slice(0, limit);
}
function saveReceipt(draft, existingId) {
  const st = ensureStore(draft.store), now = Date.now();
  const items = draft.items.filter(it => it.name && (it.total || it.total === 0)).map(it => {
    const pid = linkProduct(it.name, it.pid); const p = S.products[pid];
    if (it.cat && p && it.catEdited) { p.cat = it.cat; p.updated = now; }
    return { id: it.id || uid('i'), name: it.name, qty: +it.qty || 1, unit: it.unit || 'buc', up: it.up != null ? +it.up : round2(it.total / (+it.qty || 1)), total: round2(+it.total || 0), disc: round2(+it.disc || 0), vat: it.vat || '', pid };
  });
  const r = { id: existingId || uid('r'), storeId: st.id, date: draft.date || todayStr(), time: draft.time || '', total: round2(+draft.total || sum(items, x => x.total + x.disc)), payment: draft.payment || '', cif: draft.store.cif || '', address: draft.store.address || '', items, src: draft.src || 'manual', conf: draft.conf || null, img: !!draft.img, created: draft.created || now, updated: now };
  if (draft.demo) r.demo = true;
  if (r.address && !r.demo) { S.addr = S.addr || {}; S.addr[addrKey(r.address)] = st.id; }
  const i = S.receipts.findIndex(x => x.id === r.id); if (i >= 0) S.receipts[i] = r; else S.receipts.push(r);
  S.receipts.sort((a, b) => (a.date + a.time) < (b.date + b.time) ? 1 : -1);
  gc(); save(); return r;
}
function deleteReceipt(id) { S.receipts = S.receipts.filter(r => r.id !== id); S.del[id] = Date.now(); IDB.del(id); gc(); save(); }
/* curăță produsele / aliasurile nefolosite */
function gc() {
  const used = new Set(); S.receipts.forEach(r => r.items.forEach(it => used.add(it.pid)));
  S.list.forEach(x => x.pid && used.add(x.pid));
  Object.keys(S.products).forEach(id => { if (!used.has(id)) delete S.products[id]; });
  Object.keys(S.alias).forEach(k => { if (!S.products[S.alias[k]]) delete S.alias[k]; });
  const usedS = new Set(S.receipts.map(r => r.storeId)); Object.keys(S.stores).forEach(id => { if (!usedS.has(id) && !S.stores[id].keep) delete S.stores[id]; });
}
function mergeProducts(keepId, dropId) {
  if (keepId === dropId) return;
  S.receipts.forEach(r => r.items.forEach(it => { if (it.pid === dropId) it.pid = keepId; }));
  Object.keys(S.alias).forEach(k => { if (S.alias[k] === dropId) S.alias[k] = keepId; });
  S.list.forEach(x => { if (x.pid === dropId) x.pid = keepId; });
  delete S.products[dropId]; S.products[keepId].updated = Date.now(); save();
}
function mergeStores(keepId, dropId) {
  if (keepId === dropId) return; const k = S.stores[keepId], d = S.stores[dropId];
  S.receipts.forEach(r => { if (r.storeId === dropId) { r.storeId = keepId; r.updated = Date.now(); } });
  k.cifs = [...new Set([...(k.cifs || []), ...(d.cifs || [])])]; k.updated = Date.now(); delete S.stores[dropId]; save();
}

/* ---------- index de observații (recalculat doar când se schimbă datele) ---------- */
let IX = null, IX_REV = 0;
function index() {
  if (IX && IX_REV === REV) return IX;
  const obs = [];
  S.receipts.forEach(r => r.items.forEach(it => {
    const p = S.products[it.pid]; if (!p) return;
    const c = CANON_BY[p.canon], net = round2(it.total + (it.disc || 0)), q = it.qty || 1;
    const unitNet = round2(net / q);
    obs.push({ rid: r.id, date: r.date, sid: r.storeId, pid: it.pid, canon: p.canon, cat: p.cat, qty: q, unit: it.unit, up: it.up, net, unitNet,
      ppu: ppu({ up: unitNet, unit: it.unit, qty: 1, total: unitNet }, c ? c.unit : null, p.size), demo: !!r.demo });
  }));
  obs.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const byP = groupBy(obs, o => o.pid), byS = groupBy(obs, o => o.sid);
  const comparable = o => !['sgr', 'ambalaje'].includes(o.cat);
  IX = { obs, byP, byS, comparable, last: obs.length ? obs[obs.length - 1].date : null, first: obs.length ? obs[0].date : null };
  IX_REV = REV; return IX;
}
const refDate = () => todayStr();
/* ultimul preț (unitar, net de reducere) al produsului la un magazin, într-o fereastră de zile */
function lastAt(pid, sid, maxAge, before) {
  const list = index().byP.get(pid) || [], ref = before || refDate();
  for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; if (o.sid !== sid || o.date > ref) continue; if (maxAge && daysBetween(o.date, ref) > maxAge) return null; return o; }
  return null;
}
function priceStats(pid) {
  const list = index().byP.get(pid) || []; if (!list.length) return null;
  const vals = list.map(o => o.unitNet), bySid = {};
  list.forEach(o => { const b = bySid[o.sid] || (bySid[o.sid] = { sid: o.sid, n: 0, min: Infinity, max: -Infinity, last: null, lastDate: '', qty: 0, spent: 0 }); b.n++; b.min = Math.min(b.min, o.unitNet); b.max = Math.max(b.max, o.unitNet); b.last = o.unitNet; b.lastDate = o.date; b.lastPpu = o.ppu; b.qty += o.qty; b.spent += o.net; });
  const last = list[list.length - 1], first = list[0];
  return { n: list.length, min: Math.min(...vals), max: Math.max(...vals), med: median(vals), last, first, bySid, stores: Object.keys(bySid).length, spent: sum(list, o => o.net), qty: sum(list, o => o.qty) };
}
