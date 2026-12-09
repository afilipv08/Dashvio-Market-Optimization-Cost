'use strict';
/* ================= Setări · sincronizare (GitHub Gist) · export/import · date demo · teme ================= */
const THEMES = [{ id: 'dashivo', name: 'Dashivo Red', desc: 'Meniu roșu · carduri albe', sw: ['#f6f4f2', '#c8000a', '#ffffff'] }, { id: 'midnight', name: 'Midnight Orange', desc: 'Albastru închis · portocaliu', sw: ['#0f0e0f', '#111a22', '#15202a'] }, { id: 'cream', name: 'Cream Pastel', desc: 'Crem cald · meniu negru', sw: ['#fbf3e6', '#1d1b19', '#f2eadc'] }];
function applyTheme(id) {
  const t = THEMES.find(x => x.id === id) || THEMES[0]; S.theme = t.id; document.documentElement.dataset.theme = t.id;
  const pal = { dashivo: ['#c8000a', '#1f1517', '#e5484f', '#2f6fb8', '#2b8a4b', '#b7791f', '#7b52b8', '#d9703f', '#3a9a9a', '#a0306e', '#8c8082', '#6b7280'], midnight: ['#fc9751', '#58a6ff', '#3ecf8e', '#b07cff', '#f5c451', '#ff7a7a', '#5fd0d0', '#e089c0', '#d9703f', '#b3a597', '#5b6470', '#8d95a3'], cream: ['#a0306e', '#8fa352', '#e9c545', '#7f9fdc', '#c9a98a', '#6b7280', '#9b6fd0', '#3ecf8e', '#d9703f', '#3a9a9a', '#e48fc0', '#8c8082'] }[t.id];
  CHART.splice(0, CHART.length, ...pal);
  const mc = $('meta[name=theme-color]'); if (mc) mc.content = { dashivo: '#c8000a', midnight: '#0f0e0f', cream: '#1d1b19' }[t.id];
}

/* ---------- sincronizare prin GitHub Gist (secret), opțional criptat ---------- */
const GIST_FILE = 'dashivo-market-cost.json';
const syncPick = s => ({ receipts: s.receipts, stores: s.stores, products: s.products, alias: s.alias, addr: s.addr || {}, list: s.list, del: s.del, dismissed: s.dismissed });
const b64 = u8 => btoa(String.fromCharCode(...u8)), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function deriveKey(pass, salt) { const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
async function encryptObj(o, pass) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), k = await deriveKey(pass, salt); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(o)))); return { enc: 'aes-gcm', salt: b64(salt), iv: b64(iv), data: b64(ct) }; }
async function decryptObj(o, pass) { if (!pass) throw new Error('Datele din Gist sunt criptate — introdu parola de criptare.'); const k = await deriveKey(pass, unb64(o.salt)); const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, k, unb64(o.data)); return JSON.parse(new TextDecoder().decode(pt)); }
async function gh(path, opts = {}) {
  const r = await fetch('https://api.github.com' + path, Object.assign({}, opts, { headers: { Authorization: 'Bearer ' + SEC.ghToken, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' } }));
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error('GitHub ' + r.status + ': ' + (j.message || '')); return j;
}
function mergeData(a, b) {
  const del = Object.assign({}, b.del || {}); Object.entries(a.del || {}).forEach(([k, v]) => { del[k] = Math.max(v, del[k] || 0); });
  const byId = (x, y) => { const m = new Map(); [...(y || []), ...(x || [])].forEach(o => { const c = m.get(o.id); if (!c || (o.updated || 0) > (c.updated || 0)) m.set(o.id, o); }); return [...m.values()].filter(o => !(del[o.id] && del[o.id] >= (o.updated || 0))); };
  const byKey = (x, y) => { const m = Object.assign({}, y || {}); Object.entries(x || {}).forEach(([k, o]) => { if (!m[k] || (o.updated || 0) >= (m[k].updated || 0)) m[k] = o; }); return m; };
  const stores = byKey(a.stores, b.stores); Object.keys(stores).forEach(k => { const x = (a.stores || {})[k], y = (b.stores || {})[k]; stores[k].cifs = [...new Set([...((x || {}).cifs || []), ...((y || {}).cifs || [])])]; });
  return { receipts: byId(a.receipts, b.receipts).sort((p, q) => (p.date + p.time) < (q.date + q.time) ? 1 : -1), stores, products: byKey(a.products, b.products), alias: Object.assign({}, b.alias || {}, a.alias || {}), addr: Object.assign({}, b.addr || {}, a.addr || {}), list: byId(a.list, b.list), del, dismissed: Object.assign({}, b.dismissed || {}, a.dismissed || {}) };
}
let syncing = false, syncT = 0;
function scheduleSync() { if (!SEC.ghToken || !SEC.autoSync) return; clearTimeout(syncT); syncT = setTimeout(() => syncNow(true).catch(e => toast('Sincronizare eșuată: ' + e.message)), 6000); }
async function syncNow(quiet) {
  if (!SEC.ghToken) throw new Error('Adaugă tokenul GitHub în Setări.'); if (syncing) return; syncing = true; setSyncDot('run');
  try {
    let remote = null;
    if (SEC.gistId) {
      const g = await gh('/gists/' + SEC.gistId), f = g.files && g.files[GIST_FILE];
      if (f) { let txt = f.content; if (f.truncated) txt = await (await fetch(f.raw_url)).text(); let o = JSON.parse(txt); if (o.enc) o = await decryptObj(o, SEC.syncPass); remote = o.data || o; }
    }
    const merged = remote ? mergeData(syncPick(S), remote) : syncPick(S);
    const beforeN = S.receipts.length; Object.assign(S, merged); gc(); REV++; lsSet(KEY, JSON.stringify(S));
    const payload = { app: 'dashivo-market-cost', v: 1, at: new Date().toISOString(), data: syncPick(S) }, body = SEC.syncPass ? await encryptObj(payload, SEC.syncPass) : payload;
    const files = { [GIST_FILE]: { content: JSON.stringify(body) } };
    if (SEC.gistId) await gh('/gists/' + SEC.gistId, { method: 'PATCH', body: JSON.stringify({ files }) });
    else { const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'Dashivo Market Cost — date sincronizate (nu șterge)', public: false, files }) }); SEC.gistId = g.id; }
    SEC.lastSync = Date.now(); saveSec(); setSyncDot('ok');
    const got = S.receipts.length - beforeN; if (!quiet || got) toast('Sincronizat ✓' + (got > 0 ? ' · ' + got + ' bonuri noi de pe celălalt dispozitiv' : ''));
    if (got) render();
  } catch (e) { setSyncDot('err'); throw e; } finally { syncing = false; }
}
function setSyncDot(st) { const d = $('#sync-dot'); if (d) { d.className = 'sync-dot ' + st; d.title = { run: 'Se sincronizează…', ok: 'Sincronizat ' + (SEC.lastSync ? new Date(SEC.lastSync).toLocaleTimeString('ro-RO') : ''), err: 'Eroare la sincronizare' }[st]; } }

/* ---------- export / import ---------- */
function exportJson() { download('dashivo-market-cost-' + todayStr() + '.json', JSON.stringify({ app: 'dashivo-market-cost', v: 1, at: new Date().toISOString(), data: syncPick(S) }, null, 1), 'application/json'); }
function exportCsv() {
  const q = v => { const s = String(v == null ? '' : v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = [['data', 'ora', 'magazin', 'bon_id', 'produs', 'denumire_bon', 'categorie', 'tip_produs', 'cantitate', 'um', 'pret_unitar', 'reducere', 'total_net', 'pret_pe_unitate', 'unitate_baza']];
  S.receipts.slice().reverse().forEach(r => r.items.forEach(it => { const p = prodOf(it.pid) || {}, net = round2(it.total + it.disc), c = CANON_BY[p.canon], pp = ppu({ up: net / (it.qty || 1), unit: it.unit, qty: 1, total: net / (it.qty || 1) }, c ? c.unit : null, p.size);
    rows.push([r.date, r.time, storeName(r.storeId), r.id, p.name, it.name, (CAT_BY[p.cat] || {}).l, c ? c.name : '', it.qty, it.unit, it.up, it.disc, net, pp ? pp.v : '', pp ? pp.u : '']); }));
  download('dashivo-market-cost-' + todayStr() + '.csv', '﻿' + rows.map(r => r.map(q).join(',')).join('\n'), 'text/csv');
}
function importJson(file) {
  const fr = new FileReader(); fr.onload = () => { try { const o = JSON.parse(fr.result), d = o.data || o; if (!Array.isArray(d.receipts)) throw new Error('fișier necunoscut'); const n0 = S.receipts.length; Object.assign(S, mergeData(syncPick(S), d)); gc(); save(); toast('Importat: ' + (S.receipts.length - n0) + ' bonuri noi'); render(); } catch (e) { toast('Import eșuat: ' + e.message); } }; fr.readAsText(file);
}

/* ---------- date demo (fictive, deterministe) ---------- */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function loadDemo() {
  const R = rng(20261209), P = [
    ['Lapte UHT 1,5% 1L', 7.1, 'b', .9], ['Oua M 10buc', 12.9, 'b', .7], ['Paine feliata 500g', 4.7, 'b', .85], ['Iaurt grecesc 400g', 7.4, 'b', .6], ['Cascaval 400g', 22.4, 'b', .35], ['Unt 82% 200g', 10.8, 'b', .4],
    ['Smantana 20% 400g', 7.8, 'b', .3], ['Telemea vaca', 31.5, 'k', .25], ['Piept pui file', 26.5, 'k', .55], ['Pulpe pui', 15.2, 'k', .3], ['Carne tocata porc 500g', 16.4, 'b', .3], ['Sunca presata 150g', 8.4, 'b', .3],
    ['Banane', 6.4, 'k', .8], ['Mere golden', 5.1, 'k', .5], ['Rosii', 11.2, 'k', .5], ['Castraveti', 8.1, 'k', .4], ['Cartofi', 3.1, 'k', .35], ['Ceapa', 2.9, 'k', .3], ['Morcovi', 3.4, 'k', .25], ['Portocale', 6.4, 'k', .3],
    ['Ulei floarea soarelui 1L', 8.8, 'b', .2], ['Zahar 1kg', 5.1, 'b', .12], ['Faina alba 1kg', 4.1, 'b', .12], ['Orez bob lung 1kg', 7.4, 'b', .15], ['Paste spaghete 500g', 5.4, 'b', .3], ['Cafea macinata 500g', 33, 'b', .2], ['Ceai fructe 20 plicuri', 6.4, 'b', .1],
    ['Apa minerala 2L', 2.8, 'b', .55], ['Apa plata 2L', 2.3, 'b', .4], ['Suc portocale 1L', 7.4, 'b', .25], ['Bere blonda 0,5L', 4.3, 'b', .25], ['Ciocolata lapte 100g', 5.1, 'b', .35], ['Biscuiti cu unt 200g', 5.9, 'b', .3],
    ['Hartie igienica 10 role', 20.9, 'b', .15], ['Detergent rufe gel 2,5L', 41.9, 'b', .08], ['Detergent vase 900ml', 12.4, 'b', .12], ['Pasta de dinti 75ml', 8.9, 'b', .1],
    ['Scutece marimea 4 52buc', 61.9, 'b', .2], ['Servetele umede 72buc', 8.4, 'b', .35], ['Piure fructe 190g', 5.4, 'b', .3]
  ];
  const ST = { lidl: [0.93, 7, 0.9], kaufland: [1.0, 10, 0.75], carrefour: [1.06, 24, 0.6], profi: [1.1, 14, 0.25] }, noise = {};
  P.forEach(p => Object.keys(ST).forEach(s => { noise[p[0] + s] = 0.95 + R() * 0.1; }));
  const names = { kaufland: n => n.toUpperCase(), carrefour: n => n.replace(/(\d),(\d)/, '$1.$2').toUpperCase(), lidl: n => n, profi: n => n };
  names.carrefour = n => n === 'Lapte UHT 1,5% 1L' ? 'LAPTE UHT 1.5% 1 L' : n === 'Cafea macinata 500g' ? 'CAFEA MACINATA 500 G' : n.toUpperCase();
  const end = todayStr(), start = addDays(end, -165);
  Object.entries(ST).forEach(([sid, [mult, every, share]]) => {
    for (let d = addDays(start, Math.floor(R() * every)); d <= end; d = addDays(d, every + Math.floor(R() * 4) - 1)) {
      const months = daysBetween(start, d) / 30.44, items = [];
      P.forEach(([n, base, u, prob]) => {
        if (R() > prob * share * (sid === 'profi' ? 0.6 : 1)) return;
        let price = base * mult * noise[n + sid] * (1 + 0.006 * months); if (R() < 0.1) price *= 0.8; price = Math.round(price * 100) / 100 - (R() < 0.5 ? 0.01 : 0);
        const qty = u === 'k' ? Math.round((0.35 + R() * 1.2) * 1000) / 1000 : (R() < 0.18 ? 2 : 1);
        items.push({ name: names[sid](n), qty, unit: u === 'k' ? 'kg' : 'buc', up: round2(price), total: round2(qty * price), disc: 0 });
        if (/apa|bere|suc/i.test(n)) items.push({ name: sid === 'lidl' ? 'Garantie SGR' : 'GARANTIE SGR', qty, unit: 'buc', up: 0.5, total: round2(qty * 0.5), disc: 0 });
      });
      if (items.length < 2) continue;
      if (sid === 'lidl' && R() < 0.4) items[0].disc = -1;
      const tot = round2(sum(items, it => it.total + it.disc));
      saveReceiptQuiet({ store: { chain: sid, name: CHAIN_BY[sid].name }, date: d, time: pad(9 + Math.floor(R() * 11)) + ':' + pad(Math.floor(R() * 60)), total: tot, payment: R() < 0.8 ? 'card' : 'numerar', items, src: 'demo', conf: 100, demo: true });
    }
  });
  for (let d = addDays(start, 3); d <= end; d = addDays(d, 13 + Math.floor(R() * 4))) { const up = round2(7.2 + daysBetween(start, d) / 165 * 0.35 + R() * 0.12), q = round2(30 + R() * 15); saveReceiptQuiet({ store: { chain: 'omv', name: 'OMV' }, date: d, time: '08:' + pad(Math.floor(R() * 60)), total: round2(q * up), payment: 'card', items: [{ name: 'MOTORINA DIESEL', qty: q, unit: 'l', up, total: round2(q * up), disc: 0 }], src: 'demo', conf: 100, demo: true }); }
  gc(); save();
}
function saveReceiptQuiet(d) { const st = ensureStore(d.store); const items = d.items.map(it => Object.assign({ id: uid('i'), vat: '' }, it, { pid: linkProduct(it.name) })); S.receipts.push({ id: uid('r'), storeId: st.id, date: d.date, time: d.time, total: d.total, payment: d.payment, cif: '', address: '', items, src: d.src, conf: d.conf, img: false, created: Date.now(), updated: Date.now(), demo: true }); S.receipts.sort((a, b) => (a.date + a.time) < (b.date + b.time) ? 1 : -1); }
function clearDemo() { S.receipts.filter(r => r.demo).forEach(r => { S.del[r.id] = Date.now(); }); S.receipts = S.receipts.filter(r => !r.demo); gc(); save(); toast('Datele demo au fost șterse'); }

/* ---------- pagina Setări ---------- */
let installEvt = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
function pageSettings() {
  const el = h('div', { class: 'page' }), g = h('div', { class: 'grid' }), rr = () => { const y = scrollY; render(); scrollTo(0, y); };
  const secIn = (k, ph, type = 'password') => h('input', { class: 'in', type, value: SEC[k] || '', placeholder: ph, autocomplete: 'off', onchange: e => { SEC[k] = e.target.value.trim(); if (/Key$/.test(k)) { delete SEC.model_anthropic; delete SEC.model_gemini; } saveSec(); } });
  g.append(h('div', { class: 'card c12' }, cardH('Design', 'Aceleași trei teme ca în celelalte proiecte Dashivo'),
    h('div', { class: 'themes' }, THEMES.map(t => h('button', { class: 'th-card' + (S.theme === t.id ? ' on' : ''), onclick: () => { applyTheme(t.id); save({ noSync: true }); buildShell(); rr(); } }, h('span', { class: 'th-prev' }, h('i', { class: 's', style: { background: t.sw[1] } }), h('i', { class: 'm', style: { background: t.sw[0] } }, h('i', { style: { background: t.sw[2] } }), h('i', { style: { background: t.sw[2] } }))), h('b', {}, t.name), h('small', {}, t.desc))))));
  // recunoaștere
  const prov = SEC.aiProvider || 'anthropic', testOut = h('span', { class: 'muted small' });
  g.append(h('div', { class: 'card c6' }, cardH('Recunoaștere bon', 'Cum se citește textul de pe poză'),
    h('div', { class: 'fld' }, h('label', {}, 'Metoda implicită'), h('div', { class: 'seg' }, [['ocr', 'Pe dispozitiv (gratuit)'], ['ai', 'AI (cheia ta)']].map(([k, l]) => h('button', { class: S.engine === k ? 'on' : '', onclick: () => { S.engine = k; save({ noSync: true }); rr(); } }, l)))),
    h('p', { class: 'muted small' }, 'Pe dispozitiv: Tesseract.js, modelul de limba română se descarcă o dată (~3 MB) și apoi merge offline; poza nu pleacă de pe telefon. AI: poza e trimisă direct de pe telefon la furnizorul ales, cu cheia ta; mai precis la bonuri șifonate sau decolorate.'),
    h('div', { class: 'fgrid mt' }, h('div', { class: 'fld' }, h('label', {}, 'Furnizor AI'), h('select', { class: 'sel', onchange: e => { SEC.aiProvider = e.target.value; saveSec(); rr(); } }, [['anthropic', 'Claude (Anthropic)'], ['gemini', 'Gemini (Google)']].map(([v, l]) => h('option', { value: v, selected: prov === v }, l)))),
      h('div', { class: 'fld' }, h('label', {}, 'Mod'), h('select', { class: 'sel', onchange: e => { SEC.aiTier = e.target.value; delete SEC.model_anthropic; delete SEC.model_gemini; saveSec(); } }, [['rapid', 'Rapid & ieftin'], ['precis', 'Precis']].map(([v, l]) => h('option', { value: v, selected: (SEC.aiTier || 'rapid') === v }, l)))),
      h('div', { class: 'fld w2' }, h('label', {}, prov === 'anthropic' ? 'Cheie API Anthropic' : 'Cheie API Gemini'), prov === 'anthropic' ? secIn('anthropicKey', 'sk-ant-…') : secIn('geminiKey', 'AIza…')),
      h('div', { class: 'fld w2' }, h('label', {}, 'Model (opțional)'), secIn('aiModel', 'gol = ales automat (cel mai nou)', 'text'))),
    h('div', { class: 'row mt' }, h('button', { class: 'btn sm', onclick: async () => { testOut.textContent = 'verific…'; try { const m = await pickModel(prov); testOut.textContent = 'OK · model: ' + m; } catch (e) { testOut.textContent = 'Eroare: ' + e.message; } } }, ic('key'), 'Testează cheia'), testOut),
    h('p', { class: 'dim small' }, 'Cheile rămân doar pe acest dispozitiv (nu se sincronizează). ', prov === 'gemini' ? 'Nivelul gratuit Gemini are limite și condiții diferite în UE; verifică în Google AI Studio.' : 'Costul e per bon, din contul tău Anthropic.'),
    h('label', { class: 'tgl-l mt' }, h('input', { type: 'checkbox', class: 'ck', checked: S.thresh, onchange: e => { S.thresh = e.target.checked; save({ noSync: true }); } }), 'OCR: curăță umbrele de pe poză (prag adaptiv)'),
    h('label', { class: 'tgl-l mt' }, h('input', { type: 'checkbox', class: 'ck', checked: S.keepImg, onchange: e => { S.keepImg = e.target.checked; save({ noSync: true }); } }), 'Păstrează poza bonului pe dispozitiv (comprimată)')));
  // sincronizare
  g.append(h('div', { class: 'card c6' }, cardH('Sincronizare telefon ↔ calculator', 'Datele tale, într-un Gist secret din contul tău GitHub', h('span', { id: 'sync-dot', class: 'sync-dot' + (SEC.lastSync ? ' ok' : '') })),
    h('ol', { class: 'muted small steps-l' }, h('li', {}, 'Creează un token cu dreptul „gist”: ', h('a', { href: 'https://github.com/settings/tokens/new?scopes=gist&description=Dashivo%20Market%20Cost', target: '_blank', rel: 'noopener' }, 'github.com/settings/tokens', ic('ext', 12)), '.'), h('li', {}, 'Pune același token (și aceeași parolă, dacă o folosești) pe telefon și pe calculator.'), h('li', {}, 'Primul dispozitiv creează Gist-ul; pe al doilea copiază ID-ul Gist-ului.')),
    h('div', { class: 'fgrid' }, h('div', { class: 'fld w2' }, h('label', {}, 'Token GitHub'), secIn('ghToken', 'ghp_… / github_pat_…')), h('div', { class: 'fld w2' }, h('label', {}, 'ID Gist'), secIn('gistId', 'gol = se creează automat', 'text')),
      h('div', { class: 'fld w2' }, h('label', { 'data-tip': tipAttr('Criptare', 'Datele se criptează AES-GCM pe dispozitiv înainte de urcare. Fără parolă, Gist-ul secret e accesibil oricui are linkul.') }, 'Parolă de criptare (recomandat)'), secIn('syncPass', 'opțional'))),
    h('label', { class: 'tgl-l mt' }, h('input', { type: 'checkbox', class: 'ck', checked: !!SEC.autoSync, onchange: e => { SEC.autoSync = e.target.checked; saveSec(); } }), 'Sincronizează automat după fiecare modificare'),
    h('div', { class: 'row mt' }, h('button', { class: 'btn pri', onclick: async () => { try { await syncNow(); rr(); } catch (e) { toast(e.message, null, 7000); } } }, ic('sync'), 'Sincronizează acum'), h('span', { class: 'muted small' }, SEC.lastSync ? 'Ultima: ' + new Date(SEC.lastSync).toLocaleString('ro-RO') : 'Niciodată'),
      SEC.gistId ? h('button', { class: 'btn sm ghost', onclick: async () => { toast((await copyText(SEC.gistId)) ? 'ID Gist copiat' : SEC.gistId); } }, ic('copy'), 'Copiază ID') : null)));
  // analize
  g.append(h('div', { class: 'card c6' }, cardH('Analize', 'Fereastra de timp folosită pentru coșul tipic, „plătit în plus” etc.'),
    h('div', { class: 'seg' }, [30, 60, 90, 180, 365].map(d => h('button', { class: S.period === d ? 'on' : '', onclick: () => { S.period = d; save({ noSync: true }); rr(); } }, d + ' zile'))),
    h('p', { class: 'muted small mt' }, 'Toate cifrele se calculează din bonurile tale: nimic estimat din alte surse. Pentru prețuri oficiale pe zone, vezi și ', h('a', { href: 'https://monitorulpreturilor.info', target: '_blank', rel: 'noopener' }, 'Monitorul Prețurilor', ic('ext', 12)), ' (Consiliul Concurenței).')));
  // date
  const imp = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: e => e.target.files[0] && importJson(e.target.files[0]) });
  g.append(h('div', { class: 'card c6' }, cardH('Datele tale', S.receipts.length + ' bonuri · ' + Object.keys(S.products).length + ' produse · ' + Object.keys(S.stores).length + ' magazine'),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: exportCsv }, ic('down'), 'Export CSV (Excel / pandas)'), h('button', { class: 'btn', onclick: exportJson }, ic('down'), 'Backup JSON'), h('label', { class: 'btn' }, ic('up'), 'Import JSON', imp)),
    h('div', { class: 'row mt' }, isDemo() ? h('button', { class: 'btn', onclick: () => { clearDemo(); rr(); } }, ic('trash'), 'Șterge datele demo') : h('button', { class: 'btn', onclick: () => { loadDemo(); toast('Date demo încărcate (fictive)'); rr(); } }, ic('play'), 'Încarcă date demo (fictive)'),
      h('button', { class: 'btn danger', onclick: async () => { if (await ask('Ștergi TOATE datele de pe acest dispozitiv? (Gist-ul rămâne neatins.)', 'Șterge tot', true)) { S.receipts.forEach(r => { S.del[r.id] = Date.now(); IDB.del(r.id); }); Object.assign(S, { receipts: [], stores: {}, products: {}, alias: {}, list: [] }); save({ noSync: true }); toast('Toate datele locale au fost șterse'); go(''); } } }, ic('trash'), 'Șterge tot'))));
  // instalare
  g.append(h('div', { class: 'card c12' }, cardH('Aplicația pe telefon', 'Funcționează ca aplicație instalată (PWA), și offline'),
    h('div', { class: 'grid' }, h('div', { class: 'c6 guide' }, h('h4', {}, 'Android (Chrome)'), h('ul', {}, h('li', {}, 'Deschide site-ul → meniul ⋮ → „Instalează aplicația”.'), h('li', {}, 'Din Galerie poți trimite direct poza bonului: Partajează → Market Cost.')), installEvt ? h('button', { class: 'btn pri mt', onclick: async () => { installEvt.prompt(); installEvt = null; } }, ic('down'), 'Instalează acum') : null),
      h('div', { class: 'c6 guide' }, h('h4', {}, 'iPhone (Safari)'), h('ul', {}, h('li', {}, 'Deschide site-ul în Safari → butonul Partajează → „Adaugă pe ecranul principal”.'), h('li', {}, 'Camera se deschide direct din butonul „Fotografiază bonul”.')))),
    h('p', { class: 'dim small mt' }, 'Dashivo Market Cost · v1.0 · date stocate local pe dispozitiv' + (SEC.ghToken ? ' + Gist' : ''))));
  el.append(g);
  return { title: 'Setări', sub: 'Design · recunoaștere · sincronizare · date', el };
}
