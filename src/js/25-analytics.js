'use strict';
/* ================= Analize: cheltuieli · indice de preț pe magazin · plătit în plus · inflație personală · coș optim ================= */
const inWin = (date, days) => date >= addDays(todayStr(), -days) && date <= todayStr();
const realReceipts = () => S.receipts;
function spendByMonth(n = 12) {
  const now = new Date(), out = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1), k = d.getFullYear() + '-' + pad(d.getMonth() + 1); out.push({ k, v: 0, n: 0 }); }
  const m = Object.fromEntries(out.map(x => [x.k, x]));
  realReceipts().forEach(r => { const x = m[monthKey(r.date)]; if (x) { x.v += r.total; x.n++; } });
  return out;
}
function spendIn(days, key) {
  const res = new Map();
  index().obs.filter(o => inWin(o.date, days)).forEach(o => { const k = key(o); res.set(k, (res.get(k) || 0) + o.net); });
  return [...res.entries()].map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
}
function receiptsIn(days) { return realReceipts().filter(r => inWin(r.date, days)); }
function monthPace() {
  const t = todayStr(), mk = monthKey(t), d = parseYmd(t), dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), day = d.getDate();
  const cur = sum(realReceipts().filter(r => monthKey(r.date) === mk), r => r.total);
  const pm = new Date(d.getFullYear(), d.getMonth() - 1, 1), pk = pm.getFullYear() + '-' + pad(pm.getMonth() + 1);
  const prevSame = sum(realReceipts().filter(r => monthKey(r.date) === pk && +r.date.slice(8) <= day), r => r.total);
  const prevFull = sum(realReceipts().filter(r => monthKey(r.date) === pk), r => r.total);
  return { cur, prevSame, prevFull, pace: day ? cur / day * dim : cur, day, dim };
}
/* ultimul preț pe produs × magazin într-o fereastră */
function latestMatrix(days) {
  const m = new Map(); // pid → Map(sid → obs)
  index().obs.forEach(o => { if (!index().comparable(o) || !inWin(o.date, days)) return; if (!m.has(o.pid)) m.set(o.pid, new Map()); m.get(o.pid).set(o.sid, o); });
  return m;
}
/* indice de preț pe magazin: mediana raportului de preț pe produse IDENTICE cumpărate în ambele magazine (cel mai ieftin = 100) */
function storeIndex(days = 365) {
  const M = latestMatrix(days), cover = new Map();
  M.forEach(ms => ms.forEach((o, sid) => cover.set(sid, (cover.get(sid) || 0) + 1)));
  const sids = [...cover.keys()]; if (sids.length < 2) return { rows: [], enough: false, sids };
  const ref = sids.sort((a, b) => cover.get(b) - cover.get(a))[0], rows = [{ sid: ref, r: 1, n: cover.get(ref), ref: true }];
  sids.filter(s => s !== ref).forEach(sid => {
    const ratios = []; M.forEach(ms => { if (ms.has(sid) && ms.has(ref)) ratios.push(ms.get(sid).unitNet / ms.get(ref).unitNet); });
    rows.push({ sid, r: ratios.length ? median(ratios) : null, n: ratios.length, cover: cover.get(sid) });
  });
  const ok = rows.filter(x => x.r != null && (x.ref || x.n >= 3)), mn = Math.min(...ok.map(x => x.r));
  rows.forEach(x => { x.ok = x.r != null && (x.ref || x.n >= 3); x.idx = x.ok ? x.r / mn * 100 : null; });
  rows.sort((a, b) => (a.idx == null) - (b.idx == null) || a.idx - b.idx);
  return { rows, ref, enough: ok.length >= 2 };
}
function pairCompare(a, b, days = 365) {
  const M = latestMatrix(days), rows = [];
  M.forEach((ms, pid) => { if (ms.has(a) && ms.has(b)) { const oa = ms.get(a), ob = ms.get(b); rows.push({ pid, oa, ob, d: (ob.unitNet - oa.unitNet) / oa.unitNet }); } });
  rows.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  return { rows, med: rows.length ? median(rows.map(r => r.d)) : null, aCheaper: rows.filter(r => r.d > 0.005).length, bCheaper: rows.filter(r => r.d < -0.005).length };
}
/* cât ai plătit în plus față de cel mai mic preț văzut pentru ACELAȘI produs în alt magazin (±60 zile) */
function overpay(days = 90) {
  const I = index(), per = new Map(); let tot = 0;
  I.obs.filter(o => inWin(o.date, days) && I.comparable(o)).forEach(o => {
    let best = null;
    (I.byP.get(o.pid) || []).forEach(x => { if (x.sid === o.sid || Math.abs(daysBetween(x.date, o.date)) > 60) return; if (!best || x.unitNet < best.unitNet) best = x; });
    if (best && best.unitNet < o.unitNet - 0.005) {
      const over = round2((o.unitNet - best.unitNet) * o.qty); tot += over;
      const g = per.get(o.pid) || { pid: o.pid, over: 0, n: 0, best, paidSid: o.sid, paid: o.unitNet }; g.over = round2(g.over + over); g.n++; if (best.unitNet < g.best.unitNet) g.best = best; per.set(o.pid, g);
    }
  });
  return { tot: round2(tot), items: [...per.values()].sort((a, b) => b.over - a.over) };
}
/* cât ai fi economisit alegând varianta SIMILARĂ cea mai ieftină pe unitate (lei/kg, lei/l) */
function baseQty(o) { const p = S.products[o.pid]; if (o.unit === 'kg' || o.unit === 'l') return o.qty; if (p && p.size && o.ppu && p.size.u === o.ppu.u) return o.qty * p.size.q; return o.qty; }
function similarSavings(days = 90) {
  const I = index(), best = new Map();
  I.obs.filter(o => inWin(o.date, days) && o.canon && o.ppu && I.comparable(o)).forEach(o => { const k = o.canon + '|' + o.ppu.u, b = best.get(k); if (!b || o.ppu.v < b.ppu.v) best.set(k, o); });
  const per = new Map(); let tot = 0;
  I.obs.filter(o => inWin(o.date, days) && o.canon && o.ppu && I.comparable(o)).forEach(o => {
    const b = best.get(o.canon + '|' + o.ppu.u); if (!b || b.pid === o.pid && b.sid === o.sid) return;
    const save = round2((o.ppu.v - b.ppu.v) * baseQty(o)); if (save <= 0.01) return;
    tot += save; const g = per.get(o.canon) || { canon: o.canon, save: 0, best: b, n: 0 }; g.save = round2(g.save + save); g.n++; per.set(o.canon, g);
  });
  return { tot: round2(tot), items: [...per.values()].sort((a, b) => b.save - a.save) };
}
/* inflație personală: indice lanț lunar pe perechi produs × magazin, ponderat cu cheltuiala */
function personalInflation() {
  const I = index(), byM = groupBy(I.obs.filter(o => I.comparable(o)), o => monthKey(o.date));
  const months = [...byM.keys()].sort(); if (months.length < 2) return { months: [], enough: false };
  const out = [{ m: months[0], idx: 100, n: 0 }]; let idx = 100;
  for (let i = 1; i < months.length; i++) {
    const A = groupBy(byM.get(months[i - 1]), o => o.pid + '|' + o.sid), B = groupBy(byM.get(months[i]), o => o.pid + '|' + o.sid);
    let wsum = 0, lsum = 0, n = 0;
    A.forEach((la, k) => { if (!B.has(k)) return; const pa = sum(la, o => o.net) / sum(la, o => o.qty), lb = B.get(k), pb = sum(lb, o => o.net) / sum(lb, o => o.qty); if (pa <= 0 || pb <= 0) return; const w = sum(la, o => o.net); wsum += w; lsum += w * Math.log(pb / pa); n++; });
    if (n >= 3) idx *= Math.exp(lsum / wsum);
    out.push({ m: months[i], idx, n, weak: n < 3 });
  }
  const last = out[out.length - 1], y = out.find(x => x.m === monthKey(addDays(last.m + '-15', -365)));
  return { months: out, enough: out.filter(x => !x.weak && x.n).length >= 1, total: last.idx / 100 - 1, y12: y ? last.idx / y.idx - 1 : null, span: out.length };
}
function priceMoves(days = 365) {
  const I = index(), res = [];
  I.byP.forEach((list, pid) => {
    groupBy(list.filter(o => inWin(o.date, days) && I.comparable(o)), o => o.sid).forEach((l, sid) => { if (l.length < 2) return; const a = l[0], b = l[l.length - 1]; if (a.date === b.date) return; res.push({ pid, sid, a, b, d: (b.unitNet - a.unitNet) / a.unitNet }); });
  });
  return res.sort((x, y) => y.d - x.d);
}
/* coșul tipic lunar: ce cumperi recurent */
function typicalBasket(days = 90) {
  const I = index(), win = I.obs.filter(o => inWin(o.date, days) && I.comparable(o) && o.cat !== 'carburant');
  const span = Math.max(14, Math.min(days, I.first ? daysBetween(I.first, todayStr()) + 1 : days)), months = span / 30.44;
  const g = groupBy(win, o => o.pid), minN = span < 45 ? 1 : 2, out = [];
  g.forEach((l, pid) => { const trips = new Set(l.map(o => o.rid)).size; if (trips < minN) return; out.push({ pid, qty: Math.max(0.1, round2(sum(l, o => o.qty) / months)), trips, spent: sum(l, o => o.net) / months }); });
  return out.sort((a, b) => b.spent - a.spent);
}
function tripsPerMonth(days = 90) {
  const I = index(), span = Math.max(14, Math.min(days, I.first ? daysBetween(I.first, todayStr()) + 1 : days));
  return receiptsIn(days).length / (span / 30.44);
}
/* optimizatorul de coș: cel mai ieftin magazin / combinație de max. K magazine */
function optimize(basket, opts = {}) {
  const maxAge = opts.maxAge || S.maxAge, K = opts.maxStores || S.maxStores, est = opts.estimate != null ? opts.estimate : S.estimate;
  const I = index(), SI = storeIndex(365), idx = Object.fromEntries(SI.rows.filter(r => r.ok).map(r => [r.sid, r.idx]));
  const cover = new Map(); basket.forEach(b => S.stores && Object.keys(S.stores).forEach(sid => { if (lastAt(b.pid, sid, maxAge)) cover.set(sid, (cover.get(sid) || 0) + 1); }));
  const cand = [...cover.keys()].filter(sid => (CHAIN_BY[(S.stores[sid] || {}).chain] || {}).type !== 'fuel').sort((a, b) => cover.get(b) - cover.get(a)).slice(0, 9);
  const P = basket.map(b => {
    const known = {}; let bestKnown = null;
    cand.forEach(sid => { const o = lastAt(b.pid, sid, maxAge); if (o) { known[sid] = { v: o.unitNet, date: o.date }; if (!bestKnown || o.unitNet < bestKnown.v) bestKnown = { v: o.unitNet, sid }; } });
    const lastAny = (I.byP.get(b.pid) || []).slice(-1)[0];
    const price = sid => known[sid] ? known[sid] : (est && bestKnown && idx[sid] && idx[bestKnown.sid] ? { v: round2(bestKnown.v * idx[sid] / idx[bestKnown.sid]), est: true } : null);
    return { b, known, price, lastAny };
  });
  const evalCombo = combo => {
    let cost = 0, missing = 0, estN = 0; const assign = {};
    P.forEach(x => { let best = null, bs = null; combo.forEach(sid => { const p = x.price(sid); if (p && (!best || p.v < best.v)) { best = p; bs = sid; } }); if (!best) { missing++; return; } cost += best.v * x.b.qty; if (best.est) estN++; assign[x.b.pid] = { sid: bs, v: best.v, est: !!best.est }; });
    return { combo, cost: round2(cost), missing, estN, assign };
  };
  const combos = [];
  const rec = (start, cur) => { if (cur.length) combos.push(evalCombo(cur.slice())); if (cur.length === K) return; for (let i = start; i < cand.length; i++) { cur.push(cand[i]); rec(i + 1, cur); cur.pop(); } };
  rec(0, []);
  const rank = (a, b) => a.missing - b.missing || a.cost - b.cost;
  const single = combos.filter(c => c.combo.length === 1).sort(rank);
  const best = combos.slice().sort(rank)[0] || null;
  const bestByK = [1, 2, 3].filter(k => k <= K).map(k => combos.filter(c => c.combo.length === k).sort(rank)[0]).filter(Boolean);
  const current = round2(sum(P.filter(x => x.lastAny), x => x.lastAny.unitNet * x.b.qty));
  const curCovered = best ? round2(sum(P.filter(x => x.lastAny && best.assign[x.b.pid]), x => x.lastAny.unitNet * x.b.qty)) : 0;
  return { P, cand, single, best, bestByK, current, curCovered, saving: best ? round2(curCovered - best.cost) : 0 };
}
/* la salvarea unui bon: s-a scumpit? era mai ieftin în altă parte? */
function itemAlerts(r) {
  const I = index(), out = {};
  r.items.forEach(it => {
    const list = (I.byP.get(it.pid) || []).filter(o => o.rid !== r.id && o.date <= r.date), unit = round2((it.total + (it.disc || 0)) / (it.qty || 1));
    const prev = list.filter(o => o.sid === r.storeId).slice(-1)[0];
    let cheap = null; list.forEach(o => { if (o.sid !== r.storeId && daysBetween(o.date, r.date) <= 90 && o.unitNet < unit - 0.005 && (!cheap || o.unitNet < cheap.unitNet)) cheap = o; });
    out[it.id] = { prev, d: prev ? (unit - prev.unitNet) / prev.unitNet : null, cheap, save: cheap ? round2((unit - cheap.unitNet) * (it.qty || 1)) : 0, unit };
  });
  return out;
}
/* produse care par identice (denumiri diferite la magazine diferite) */
function mergeSuggestions(limit = 20) {
  const out = [], byC = groupBy(Object.values(S.products), p => p.canon || '-');
  byC.forEach(list => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j], key = [a.id, b.id].sort().join('|'); if (S.dismissed[key]) continue;
    if (a.size && b.size && (a.size.u !== b.size.u || Math.abs(a.size.q - b.size.q) > 1e-6)) continue;
    const s = similarity(a.name, b.name); if (s >= 0.72) out.push({ a, b, s, key });
  } });
  return out.sort((x, y) => y.s - x.s).slice(0, limit);
}
