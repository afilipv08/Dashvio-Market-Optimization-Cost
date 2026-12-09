'use strict';
/* ================= Motor: interpretarea bonului fiscal =================
   Primește textul brut (OCR sau AI) și scoate: magazin, CIF, dată, oră, produse, total, plată.
   Fără DOM — testat în Node (tests/run.js) pe bonuri sintetice trecute prin Tesseract. */

const fold = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const round2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
/* „1.234,56” · „5,49” · „5.49” · „-1,00” → număr */
function num(s) {
  if (s == null) return null;
  let t = String(s).replace(/\s/g, '').replace(/[^\d.,-]/g, '');
  if (!t) return null;
  const neg = t.startsWith('-'); t = t.replace(/-/g, '');
  const lc = Math.max(t.lastIndexOf(','), t.lastIndexOf('.'));
  if (lc >= 0) { const dec = t.slice(lc + 1); t = t.slice(0, lc).replace(/[.,]/g, '') + '.' + dec; }
  const v = parseFloat(t); return isNaN(v) ? null : (neg ? -v : v);
}

/* ---------- curățarea textului OCR ---------- */
const NUM_TOKEN = /^-?[\dOoIlSB|]*[.,][\dOoIlSB|]{2,3}$/;
function fixToken(tok) {
  if (!NUM_TOKEN.test(tok) || !/\d/.test(tok)) return tok;
  return tok.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/S/g, '5').replace(/B/g, '8');
}
function cleanLines(text) {
  return String(text || '').replace(/\r/g, '').split('\n').map(l => {
    let s = l.replace(/[××]/g, 'x').replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/[—–]/g, '-').replace(/\t/g, ' ');
    s = s.replace(/(\d)\s*([.,])\s+(\d{2})(?!\d)/g, '$1$2$3').replace(/(\d)\s+([.,])(\d{2})(?!\d)/g, '$1$2$3'); // „5 ,49” · „5, 49”
    s = s.replace(/(\d)\s*\*\s*(\d)/g, '$1 x $2');
    s = s.replace(/([x]\s*\d{1,4}):(\d{2})(?!\d)/gi, '$1,$2').replace(/(\d\s*(?:[a-z]{1,5}\.?)?\s*)x\s*[:;.]\s*(\d)/gi, '$1x $2'); // „x 7:95” · „x:7,39”
    let t = s.split(/\s+/).filter(Boolean).map(fixToken).map(w => /^[I|l!]\d*(bu[clg]|kg)\.?$/i.test(w) ? '1' + w.slice(1) : w)  // „IBUC” → „1BUC”
      .map(w => /^\d+bu[lg]\.?$/i.test(w) ? w.replace(/bu[lg]/i, 'BUC') : w);
    while (t.length > 2 && (/^([a-z]{1,2}[.,:;]?|[^\w\s]{1,3}|[a-z]{1,3}\.|[A-Z][a-z]{1,2}|[A-Za-z])$/.test(t[0]) && !/^\d/.test(t[1]))) t.shift(); // gunoi din stânga (fundalul pozei)
    for (let k = 0; k < 3 && t.length > 2; k++) {                                                           // gunoi din dreapta, după preț
      const last = t[t.length - 1], prev = t.slice(0, -1).join(' ');
      if (/^[^\w\s]{1,3}$/.test(last) || (/^[a-z]{1,3}$/i.test(last) && (/\d[.,]\d{2}\s+[a-g]$/i.test(prev) || (last.length >= 2 && /\d[.,]\d{2,3}$/.test(prev))))) t.pop(); else break;
    }
    return t.join(' ').trim();
  }).filter(s => s.length > 0);
}
/* preț ilizibil cu litera TVA lipită și citită ca cifră: „1.298” / „12,658” / „3918” = 1,29 B / 12,65 B / 3,91 B */
const RE_PRICE_GARB = /(?:^|\s)(\d{1,4})[.,]?(\d{2})[86b]\s*$/i;

/* ---------- clasificarea liniilor ---------- */
const RE_PRICE_END = /(-?\d{1,5}[.,]\d{2})(?:\d(?=\s*[a-g]\s*$))?\s*(?:lei|ron)?\s*\*?\s*([a-g])?\s*$/i;
const RE_QTY = /(\d{1,4}(?:[.,]\d{1,3})?)\s*([a-z]{1,6})?\.?\s*[x]\s*(\d{1,5}[.,]\d{2,3})(?!\d)(?!\s?(?:ml|cl|g|gr)\b)(?:\s*(?:lei|ron))?(?:\s*\/\s*(?:kg|buc|l|k|bc))?/i;
const RE_QTY_LOOSE = /^\s*[\d.,%]{1,7}\s*[a-z]{0,6}\.?\s*x+\b/i;
const RE_PRICE_ONLY = /^\s*-?\d{1,5}[.,]\d{2}\s*\*?\s*[a-g]?\s*$/i;
const RE_DISC = /\b(reducere|reduc|red\.|discount|disc\.|promo|promotie|cupon|voucher|lidl plus|economie|economisit|avantaj|bonus|storno|anulare|rabat|card fidelitate|my clubcard)\b/i;
const RE_TOTAL = /^\s*(?:\S{1,3}\s+){0,2}(t[o0]ta[l1i]|suma totala|total de plata|de plata|total lei|total ron)\b/i;
const RE_META = [
  /^\s*(?:\S{1,3}\s+){0,2}sub\s*-?\s*t[o0]tal/i, /\btva|\bt\.v\.a\b|\bbaza\b.*\bimpoz/i, /\bbon fiscal\b|\bnr\.?\s*bon\b|\bbon nr\b|\bbon\s*:\s*\d/i,
  /\bcasier|\boperator\b|\bcasa\s*(nr|:|\d)|\bcasa\s*de\s*marcat/i, /\bid unic\b|\bz\s*:\s*\d|\bnr\.?\s*z\b|\braport z/i,
  /\bc\.?\s?i\.?\s?f\b|\bc\.?\s?u\.?\s?i\b|cod fiscal|cod identificare|\bro\s?\d{6,10}\b|\bcif\s*:/i,
  /\bnumerar\b|\bcard\b|\bvisa\b|\bmastercard\b|\bmaestro\b|\brest\b|\bplata\s*(cu|card|numerar|:)|\bmod(alitate)?\s*(de\s*)?plata|\bcontactless\b|\btichet|\bpos\b|\bnr\.? ?tranz|\bautorizare|\brrn\b/i,
  /\bwww\.|http|\.ro\b|@/i, /multumim|va asteptam|o zi buna|reveniti|pastrati bonul|va rugam/i,
  /\bsat\b|\bcomuna\b|\bstr\.|\bstrada\b|\bbd\.|\bbulevardul|\bcalea\b|\bjud\.|\bjudet|\bmun\.|\bmunicipiul|\boras\b|\bcom\.|\bloc\.|\bsc\.\s|\bap\.\s|\bsos\.|\bsoseaua|\bnr\.\s?\d+\s*$/i,
  /\bj\d{1,2}\s*\/\s*\d+|\bf\d{1,2}\s*\/\s*\d+|reg\.?\s*com|\bcapital social|\bs\.?r\.?l\.?\s*$|\bs\.?c\.?s\.?\s*$/i, /\btel\.?\s*[:\d]|\btelefon|\bfax\b/i,
  /\bdata\b\s*:?\s*\d|\bora\b\s*:?\s*\d|^\d{2}[.\/-]\d{2}[.\/-]\d{2,4}\b/i, /\barticole\b|\bnr\.?\s*art|\bpozitii\b/i,
  /\bserie\b|\bamef\b|\bfiscal\b|\bnefiscal|\bcopie\b|\bduplicat/i, /^[-=*_.\s]{3,}$/, /^\s*lei\s*$/i
];
const isMeta = s => RE_META.some(r => r.test(s));
const letters = s => (s.match(/[a-zăâîșțA-ZĂÂÎȘȚ]/g) || []).length;

function cleanName(s) {
  s = String(s).replace(/(\s+(\d{3,5}|[^\w\s]{1,3}|[A-Z]{1,3}))+\s*$/, m => /\d{3,5}/.test(m) || /^[\s\W]+$/.test(m) ? '' : m);
  return String(s).replace(RE_PRICE_END, '').replace(/^\s*\d{4,14}\s+/, '').replace(/^[^\wăâîșț]+/i, '')
    .replace(/\s+[a-g]\s*$/i, '').replace(/[|_]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

/* ---------- câmpurile antetului / subsolului ---------- */
function findDate(text) {
  const t = fold(text); let m;
  const maxY = new Date().getFullYear() + 1, ok = (d, mo, y) => d >= 1 && d <= 31 && mo >= 1 && mo <= 12 && y >= 2015 && y <= maxY;
  const re2 = /(?<!\d)(20\d{2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{1,2})(?!\d)/g;
  while ((m = re2.exec(t))) { if (ok(+m[3], +m[2], +m[1])) return m[1] + '-' + String(+m[2]).padStart(2, '0') + '-' + String(+m[3]).padStart(2, '0'); }
  const re1 = /(?<!\d)(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{4}|\d{2})(?!\d)/g;
  while ((m = re1.exec(t))) { let y = +m[3]; if (y < 100) y += 2000; if (ok(+m[1], +m[2], y)) return y + '-' + String(+m[2]).padStart(2, '0') + '-' + String(+m[1]).padStart(2, '0'); }
  return null;
}
function findTime(text) {
  const m = /(?:^|[^\d])([01]?\d|2[0-3])\s*:\s*([0-5]\d)(?::[0-5]\d)?(?!\d)/.exec(text);
  return m ? String(+m[1]).padStart(2, '0') + ':' + m[2] : null;
}
function findCif(text) {
  const t = fold(text);
  let m = /(?:^|[^a-z0-9])r[o0]\s?(\d{6,10})(?!\d)/m.exec(t); if (m) return 'RO' + m[1];
  m = /(?:c\.?\s?i\.?\s?f|c\.?\s?u\.?\s?i|cod fiscal|cod identificare fiscala|cif)[ \t]*[:.]?[ \t]*(\d{4,10})(?!\d)/.exec(t);
  return m ? m[1] : null;
}
function findChain(text) {
  const head = fold(String(text).split('\n').slice(0, 14).join(' ')), all = fold(text);
  if (/\bprofi\b/.test(all)) return CHAIN_BY.profi; // magazinele Profi tipăresc firma „MEGA IMAGE SRL”
  return CHAINS.find(c => c.re.test(head)) || CHAINS.find(c => c.re.test(all)) || null;
}
function findPayment(lines) {
  const t = fold(lines.join(' '));
  const card = /\bcard\b|\bvisa\b|mastercard|maestro|contactless|\bpos\b/.test(t), cash = /numerar|\bcash\b/.test(t);
  return card && cash ? 'mixt' : card ? 'card' : cash ? 'numerar' : '';
}

/* ---------- parserul propriu-zis ---------- */
function parseReceiptText(text) {
  const lines = cleanLines(text), L = lines.map(fold), warn = [];
  const chain = findChain(text), cif = findCif(text), date = findDate(text), time = findTime(text);
  // 1) linia TOTAL și începutul zonei de produse
  const kinds = L.map((l, i) => {
    if (RE_TOTAL.test(l) && !/tva/.test(l)) return 'total';
    if (RE_QTY.test(l) || RE_QTY_LOOSE.test(l)) return 'qty';
    if (RE_DISC.test(l) && RE_PRICE_END.test(l)) return 'disc';
    if (isMeta(l)) return 'meta';
    if (RE_PRICE_ONLY.test(l)) return 'price';
    if (RE_PRICE_END.test(l) && letters(l) >= 2) return 'item';
    if (RE_PRICE_GARB.test(l) && letters(l) >= 3) return 'itemg';
    if (letters(l) >= 3) return 'name';
    return 'junk';
  });
  let first = kinds.findIndex(k => k === 'qty' || k === 'item');
  let totalIdx = kinds.findIndex((k, i) => k === 'total' && i > first);
  if (totalIdx < 0) totalIdx = kinds.findIndex(k => k === 'total');
  let total = null;
  if (totalIdx >= 0) {
    const m = RE_PRICE_END.exec(lines[totalIdx]) || (lines[totalIdx + 1] && RE_PRICE_END.exec(lines[totalIdx + 1]));
    if (m) total = num(m[1]);
    else for (let j = totalIdx + 1; j <= totalIdx + 3 && j < lines.length; j++) { // „TOTAL” ilizibil → suma de pe linia CARD / NUMERAR
      const mm = /(card|visa|numerar|cash|plata|de plata)/i.test(L[j]) && RE_PRICE_END.exec(lines[j].replace(/(\d):(\d{2})\s*$/, '$1,$2'));
      if (mm) { total = num(mm[1]); warn.push('Linia TOTAL ilizibilă — am luat suma de plată de pe linia „' + lines[j] + '”.'); break; }
    }
  }
  if (first < 0) first = 0;
  let start = first; while (start > 0 && (kinds[start - 1] === 'name') && first - start < 2) start--;
  const end = totalIdx > first ? totalIdx : lines.length;

  // stilul bonului: rândul cu cantitatea vine ÎNAINTE de denumire (Profi, Kaufland) sau DUPĂ (Auchan, Carrefour, Mega)?
  let qWith = 0, qWithout = 0;
  for (let i = start; i < end; i++) if (kinds[i] === 'qty') { const mm = RE_QTY.exec(L[i]); if (!mm) { qWithout++; continue; } const aft = L[i].slice(mm.index + mm[0].length); if (/\d[.,]\d{2}/.test(aft)) qWith++; else qWithout++; }
  const qtyBefore = qWithout > qWith;
  // 2) automat cu stări pe zona de produse
  const items = []; let pendName = null, pendQty = null, last = null;
  const push = it => { it.name = cleanName(it.name || ''); if (!it.name) it.name = 'Produs necunoscut'; it.raw = it.name; items.push(it); last = it; return it; };
  const qtyParts = l => { const m = RE_QTY.exec(l);
    if (!m) { const ml = RE_QTY_LOOSE.exec(l); if (!ml) return null; const pm = /x\s*(\d{1,5}[.,]\d{2})/i.exec(l), u = (/\b(k[a-z]?)\b/i.test(ml[0]) ? 'kg' : 'buc');
      return { qty: null, unit: u, up: pm ? num(pm[1]) : null, total: null, vat: '', before: '' }; }
    const after = l.slice(m.index + m[0].length), before = l.slice(0, m.index);
    const tm = /=?\s*(-?\d{1,5}[.,]\d{2})\s*\*?\s*([a-g])?\s*$/i.exec(after);
    const u0 = (m[2] || '').toLowerCase(), q0 = num(m[1]);
    const unit = /^k/.test(u0) || /\/\s*k/i.test(m[0]) || (!u0 && q0 % 1 !== 0 && /[.,]\d{3}/.test(m[1])) ? 'kg' : /^(l|ltr|litri)$/.test(u0) ? 'l' : 'buc';
    return { qty: num(m[1]), unit, up: num(m[3]), total: tm ? num(tm[1]) : null, vat: tm && tm[2] ? tm[2].toUpperCase() : '', before: letters(before) >= 3 ? before : '' }; };
  for (let i = start; i < end; i++) {
    const k = kinds[i], s = lines[i];
    if (k === 'meta' || k === 'junk' || k === 'total') { if (k === 'meta') pendName = null; continue; }
    if (k === 'disc') {
      const v = -Math.abs(num(RE_PRICE_END.exec(s)[1]));
      if (last) { last.disc = round2((last.disc || 0) + v); } else warn.push('Reducere fără produs: ' + s);
      continue;
    }
    if (k === 'qty') {
      const q = qtyParts(s); if (!q) continue;
      if (q.qty == null || q.up == null) { pendQty = Object.assign({ i, loose: true }, q, { calc: null }); if (qtyBefore) pendName = null; continue; }
      const calc = round2(q.qty * q.up), tot = q.total != null ? q.total : null;
      if (q.before) { push({ name: q.before, qty: q.qty, unit: q.unit, up: q.up, total: tot != null ? tot : calc, vat: q.vat }); pendName = null; pendQty = null; continue; }
      if (pendName && i - pendName.i <= 2 && (tot != null || !qtyBefore)) { push({ name: pendName.s, qty: q.qty, unit: q.unit, up: q.up, total: tot != null ? tot : calc, vat: q.vat, guess: tot == null || undefined }); pendName = null; continue; }
      if (tot == null) pendName = null;
      if (last && last._line === i - 1 && last.qty === 1 && Math.abs(calc - last.total) <= Math.max(0.02, last.total * 0.01)) { last.qty = q.qty; last.unit = q.unit; last.up = q.up; continue; }
      pendQty = Object.assign({ i }, q, { calc }); continue;
    }
    if (k === 'item' || k === 'itemg') {
      const g = k === 'itemg', m = g ? RE_PRICE_GARB.exec(s) : RE_PRICE_END.exec(s), tot = g ? num(m[1] + '.' + m[2]) : num(m[1]), vat = g ? 'B' : (m[2] || '').toUpperCase();
      if (g && pendQty && pendQty.calc != null && i - pendQty.i <= 2 && Math.abs(pendQty.calc - tot) > Math.max(0.02, tot * 0.01)) { // prețul ghicit nu se potrivește → cantitate × preț
        let name = s.slice(0, m.index); if (pendName && i - pendName.i === 1 && letters(name) < 3) name = pendName.s; pendName = null;
        const it = push({ name, qty: pendQty.qty, unit: pendQty.unit, up: pendQty.up, total: pendQty.calc, vat, guess: true }); it._line = i; pendQty = null; continue;
      }
      let name = s.slice(0, m.index);
      if (pendName && i - pendName.i === 1 && letters(name) < 3) name = pendName.s;
      else if (pendName && i - pendName.i === 1 && !pendQty && name.trim().split(/\s+/).length <= 2) name = pendName.s + ' ' + name;
      pendName = null;
      if (pendQty && i - pendQty.i <= 2 && (Math.abs(pendQty.calc - tot) <= Math.max(0.02, tot * 0.01) || (pendQty.total != null && Math.abs(pendQty.total - tot) <= 0.02))) {
        const it = push({ name, qty: pendQty.qty, unit: pendQty.unit, up: pendQty.up, total: tot, vat }); it._line = i; pendQty = null; continue;
      }
      if (pendQty && i - pendQty.i <= 2) { // cantitatea există dar nu se potrivește perfect: o păstrăm, totalul liniei are prioritate
        const pq = pendQty; pendQty = null;
        const qty = pq.qty != null ? pq.qty : (pq.up ? (pq.unit === 'kg' ? Math.round(tot / pq.up * 1000) / 1000 : Math.max(1, Math.round(tot / pq.up))) : 1);
        const it = push({ name, qty, unit: pq.unit, up: pq.up || round2(tot / qty), total: tot, vat, guess: g || pq.loose || undefined }); it._line = i; continue;
      }
      pendQty = null;
      const it = push({ name, qty: 1, unit: 'buc', up: tot, total: tot, vat, guess: g || undefined }); it._line = i; continue;
    }
    if (k === 'price') { // prețul a ajuns pe rândul lui (poză înclinată / coloană separată)
      const m = RE_PRICE_END.exec(s), tot = num(m[1]), vat = (m[2] || '').toUpperCase();
      if (pendName && i - pendName.i <= 2) {
        const okQ = pendQty && i - pendQty.i <= 3 && Math.abs(pendQty.calc - tot) <= Math.max(0.02, tot * 0.01);
        const it = push(okQ ? { name: pendName.s, qty: pendQty.qty, unit: pendQty.unit, up: pendQty.up, total: tot, vat } : { name: pendName.s, qty: 1, unit: 'buc', up: tot, total: tot, vat }); it._line = i; pendName = null; if (okQ) pendQty = null; continue;
      }
      if (last && last._line === i - 1 && last.total == null) { last.total = tot; continue; }
      continue;
    }
    if (k === 'name') {
      if (pendQty && pendQty.total == null && pendQty.calc != null && i - pendQty.i === 1 && qtyBefore && kinds[i + 1] !== 'price' && kinds[i + 1] !== 'item' && kinds[i + 1] !== 'itemg') {
        push({ name: s, qty: pendQty.qty, unit: pendQty.unit, up: pendQty.up, total: pendQty.calc, vat: '', guess: true }); pendQty = null; continue;
      }
      if (pendQty && pendQty.total != null && i - pendQty.i <= 2) { push({ name: s, qty: pendQty.qty, unit: pendQty.unit, up: pendQty.up, total: pendQty.total, vat: pendQty.vat }); pendQty = null; continue; }
      if (pendName && i - pendName.i === 1 && pendName.s.length < 26) pendName = { s: pendName.s + ' ' + s, i };
      else pendName = { s, i };
    }
  }
  items.forEach(it => { delete it._line; it.disc = it.disc || 0; it.total = round2(it.total); });
  if (total != null && items.length > 1) { // un „SUBTOTAL” ilizibil citit ca produs
    const lastIt = items[items.length - 1], s0 = items.reduce((a, it) => a + it.total + it.disc, 0);
    if (Math.abs(lastIt.total - total) < 0.01 && Math.abs(s0 - lastIt.total - total) < Math.abs(s0 - total)) items.pop();
  }
  if (total != null) reconcile(items, total);
  items.forEach(it => { // cantitate / preț unitar coerente cu totalul liniei
    if (!it.qty || !it.up || Math.abs(round2(it.qty * it.up) - it.total) <= Math.max(0.03, it.total * 0.02)) return;
    const r = it.total / it.up;
    if (it.unit === 'kg' && r > 0.005 && r < 50) it.qty = Math.round(r * 1000) / 1000;
    else if (Math.abs(r - Math.round(r)) < 0.03 && Math.round(r) >= 1) it.qty = Math.round(r);
    else { it.up = round2(it.total / it.qty); it.flag = 'verifică cantitatea / prețul'; }
  });
  items.forEach(it => { if (it.guess && !it.fixed) it.flag = it.flag || 'preț greu de citit — verifică'; delete it.guess; });

  // 3) magazin, adresă, verificări
  const headLines = lines.slice(0, Math.max(1, Math.min(first > 0 ? first : 8, 14)));
  const storeLine = headLines.find(l => letters(l) >= 3 && !/^\s*(bon|cif|cod|c\.i\.f|str|tel|data)/i.test(fold(l)));
  const addr = headLines.find(l => /\bsat\b|\bcomuna\b|\bstr\.|\bstrada\b|\bbd\.|\bbulevardul|\bcalea\b|\bsos\.|\bsoseaua|\bnr\.\s?\d/i.test(fold(l))) || '';
  const sum = round2(items.reduce((s, it) => s + it.total + (it.disc || 0), 0));
  if (total == null && items.length) { warn.push('Nu am găsit linia TOTAL — am folosit suma produselor.'); }
  const diff = total != null ? round2(total - sum) : 0;
  if (total != null && Math.abs(diff) > 0.05) warn.push('Suma produselor (' + sum.toFixed(2) + ') diferă de TOTAL (' + total.toFixed(2) + ') cu ' + diff.toFixed(2) + ' lei.');
  if (!date) warn.push('Nu am găsit data — verific-o.');
  let conf = 0;
  conf += items.length ? 25 : 0; conf += total != null ? 15 : 0; conf += total != null && Math.abs(diff) <= 0.05 ? 30 : total != null && Math.abs(diff) <= total * 0.05 ? 12 : 0;
  conf += date ? 10 : 0; conf += chain || cif ? 10 : 0; conf += items.length ? 10 * (items.filter(x => !x.flag).length / items.length) : 0;
  return {
    store: { chain: chain ? chain.id : '', name: chain ? chain.name : (storeLine ? cleanName(storeLine) : ''), cif: cif || '', address: addr ? addr.trim() : '' },
    date, time, total: total != null ? total : sum, sum, diff, payment: findPayment(lines.slice(end)), items, warnings: warn, conf: Math.round(conf), lines
  };
}

/* dacă suma liniilor ≠ TOTAL, caută cele mai puține corecturi (preț citit ↔ cantitate × preț ↔ variante OCR) care dau exact totalul */
function reconcile(items, total) {
  const C = x => Math.round(x * 100), target = C(total), base = items.reduce((a, it) => a + C(it.total + (it.disc || 0)), 0);
  if (target === base || items.length > 80) return 0;
  const opts = items.map(it => { const o = [[C(it.total), 0]], add = v => { const c = C(v); if (v > 0 && !o.some(x => x[0] === c)) o.push([c, 1]); };
    if (it.qty && it.up) add(round2(it.qty * it.up)); const t = Math.round(it.total * 100); if (t >= 1000) add(Math.floor(t / 10) / 100); add(it.total * 10); return o; });
  let states = new Map([[0, { cost: 0, pick: [] }]]);
  items.forEach((it, idx) => { const nx = new Map(), d = C(it.disc || 0);
    states.forEach((st, sumc) => opts[idx].forEach(([c, k], j) => { const ns = sumc + c + d, nc = st.cost + k; if (nc > 4 || ns > target + 500) return; const ex = nx.get(ns); if (!ex || ex.cost > nc) nx.set(ns, { cost: nc, pick: st.pick.concat(j) }); }));
    states = nx; });
  const sol = states.get(target); if (!sol || sol.cost === 0) return 0;
  sol.pick.forEach((j, idx) => { if (j) { items[idx].total = opts[idx][j][0] / 100; items[idx].fixed = true; items[idx].flag = 'corectat automat ca suma să dea TOTAL-ul'; } });
  return sol.cost;
}

/* ---------- normalizare produse ---------- */
function normKey(name) {
  return fold(name).replace(/^\s*\d{4,14}\s+/, '').replace(/(\d),(\d)/g, '$1.$2').replace(/[^a-z0-9%.\s]/g, ' ').replace(/\s+[a-g]$/, '').replace(/\s{2,}/g, ' ').trim();
}
const SZ_U = { kg: ['kg', 1], g: ['kg', 0.001], gr: ['kg', 0.001], grame: ['kg', 0.001], l: ['l', 1], ltr: ['l', 1], litri: ['l', 1], litru: ['l', 1], ml: ['l', 0.001], cl: ['l', 0.01] };
/* gramaj / volum / bucăți din numele produsului → { q, u } în unitatea de bază (kg · l · buc) */
function detectSize(name) {
  const t = fold(name).replace(/(\d),(\d)/g, '$1.$2');
  let m = /(\d{1,3})\s*[x*]\s*(\d+(?:\.\d+)?)\s*(kg|grame|gr|g|litri|litru|ltr|l|ml|cl)\b/.exec(t);
  if (m) { const [u, f] = SZ_U[m[3]]; return { q: round3(+m[1] * +m[2] * f), u, pack: +m[1] }; }
  const re = /(\d+(?:\.\d+)?|\.\d+)\s*(kg|grame|gr|g|litri|litru|ltr|l|ml|cl)\b(?!\s*%)/g; let best = null;
  while ((m = re.exec(t))) { const v = parseFloat(m[1]); if (v > 0) { const [u, f] = SZ_U[m[2]]; best = { q: round3(v * f), u }; } }
  if (best) { const p = /(?:^|\s)(\d{1,3})\s*(?:buc|bc|pcs|x)\b/.exec(t); if (p && +p[1] > 1 && +p[1] <= 48) { best.q = round3(best.q * +p[1]); best.pack = +p[1]; } return best; }
  m = /(\d{1,3})\s*(?:buc|bc|pcs|bucati|role|plicuri|capsule|tablete|pliculete|buc\.)\b/.exec(t) || /\bx\s?(\d{1,3})\b/.exec(t);
  if (m && +m[1] > 0) return { q: +m[1], u: 'buc' };
  return null;
}
const round3 = x => Math.round(x * 1000) / 1000;
/* tipul de produs: în română substantivul vine primul („Biscuiți cu unt” = biscuiți), mărcile contează doar fără substantiv,
   iar categoriile generice („Brânză (alte)”) cedează în fața celor specifice („Telemea”) */
function canonOf(name) {
  const t = ' ' + fold(name).replace(/[^a-z0-9%.\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const pick = key => { let best = null; CANON.forEach((c, o) => { const re = c[key]; if (!re) return; const m = re.exec(t); if (!m) return;
    const sc = [c.g ? 1 : 0, m.index, o]; if (!best || sc[0] < best.sc[0] || (sc[0] === best.sc[0] && (sc[1] < best.sc[1] || (sc[1] === best.sc[1] && sc[2] < best.sc[2])))) best = { c, sc }; }); return best; };
  const b = pick('re') || pick('br');
  return b ? b.c.id : '';
}
/* preț pe unitatea de bază (lei/kg · lei/l · lei/buc) — null dacă nu se poate calcula */
function ppu(it, canonUnit, size) {
  const up = it.up != null ? it.up : (it.qty ? it.total / it.qty : it.total);
  const net = up + (it.disc && it.qty ? it.disc / it.qty : 0);
  if (it.unit === 'kg') return canonUnit === 'kg' || !canonUnit ? { v: round2(net), u: 'kg' } : null;
  if (it.unit === 'l') return { v: round2(net), u: 'l' };
  if (size && (size.u === canonUnit || !canonUnit) && size.q > 0) return { v: round2(net / size.q), u: size.u };
  if (canonUnit === 'buc' || !canonUnit) return { v: round2(net), u: 'buc' };
  return null;
}
/* similaritate 0..1 între două denumiri (tokeni + bigrame) */
function bigrams(s) { const r = new Map(); for (let i = 0; i < s.length - 1; i++) { const b = s.slice(i, i + 2); r.set(b, (r.get(b) || 0) + 1); } return r; }
function similarity(a, b) {
  a = normKey(a); b = normKey(b); if (!a || !b) return 0; if (a === b) return 1;
  const ta = new Set(a.split(' ').filter(x => x.length > 1)), tb = new Set(b.split(' ').filter(x => x.length > 1));
  const inter = [...ta].filter(x => tb.has(x)).length, jac = inter / (new Set([...ta, ...tb]).size || 1);
  const A = bigrams(a.replace(/\s/g, '')), B = bigrams(b.replace(/\s/g, '')); let ov = 0, na = 0, nb = 0;
  A.forEach((v, k) => { na += v; if (B.has(k)) ov += Math.min(v, B.get(k)); }); B.forEach(v => nb += v);
  const dice = (2 * ov) / ((na + nb) || 1);
  return Math.round((0.55 * dice + 0.45 * jac) * 1000) / 1000;
}

if (typeof module !== 'undefined') module.exports = { parseReceiptText, cleanLines, detectSize, canonOf, normKey, ppu, similarity, num, fold, findDate, findCif };
