'use strict';
/* ================= Pagini: Comparator · Coș optim · Evoluție · Magazine ================= */
const CF = { a: '', b: '', canon: '' };
function pageCompare() {
  const el = h('div', { class: 'page' }); el.append(demoBanner());
  const sids = Object.keys(S.stores).filter(sid => (index().byS.get(sid) || []).length);
  if (sids.length < 1) { el.append(h('div', { class: 'card' }, empty('Comparațiile apar după ce scanezi bonuri.', quickScanBtns('center')))); return { title: 'Comparator', sub: '', el }; }
  const SI = storeIndex(365), g = h('div', { class: 'grid' });
  // 1) indice
  const okRows = SI.rows.filter(r => r.ok);
  g.append(h('div', { class: 'card c5' }, cardH('Indicele de preț', 'Produse identice · cel mai ieftin magazin = 100'),
    SI.enough ? bars(SI.rows.map(r => ({ l: storeName(r.sid), v: r.idx || 0, c: (storeOf(r.sid) || {}).color, tip: tipAttr(storeName(r.sid), r.ok ? (r.ref ? 'Magazin de referință · ' + r.n + ' produse' : 'Median față de ' + storeName(SI.ref) + ': ' + pct(r.r - 1) + ' pe ' + r.n + ' produse comune') : 'Doar ' + r.n + ' produse comune — prea puține (min. 3)') })), v => v ? nf1.format(v) : 'n/a') : gate('Ai nevoie de bonuri din cel puțin două magazine, cu minimum 3 produse identice cumpărate în ambele.'),
    SI.enough && okRows.length > 1 ? impact('la același coș, ', h('b', {}, storeName(okRows[okRows.length - 1].sid)), ' te costă cu ', h('b', {}, pct(okRows[okRows.length - 1].idx / 100 - 1, false)), ' mai mult decât ', h('b', {}, storeName(okRows[0].sid)), ' — la 500 lei/lună înseamnă ~' + lei0(500 - 500 / (okRows[okRows.length - 1].idx / 100)) + '.') : null));
  // 2) A vs B
  if (sids.length >= 2) {
    if (!CF.a || !S.stores[CF.a]) CF.a = (okRows[0] || {}).sid || sids[0];
    if (!CF.b || !S.stores[CF.b] || CF.b === CF.a) CF.b = sids.find(s => s !== CF.a);
    const pc = pairCompare(CF.a, CF.b, 365), ca = sum(pc.rows, r => r.oa.unitNet), cb = sum(pc.rows, r => r.ob.unitNet);
    const sel = k => h('select', { class: 'sel', onchange: e => { CF[k] = e.target.value; render(); } }, sids.map(s => h('option', { value: s, selected: CF[k] === s }, storeName(s))));
    g.append(h('div', { class: 'card c7' }, cardH('Magazin vs. magazin', 'Ultimul preț pentru produsele cumpărate în ambele'), h('div', { class: 'row vs' }, sel('a'), h('b', { class: 'dim' }, 'vs'), sel('b')),
      pc.rows.length ? [h('div', { class: 'vs-sum' }, h('div', {}, h('small', {}, storeName(CF.a)), h('b', {}, lei(ca))), h('div', { class: 'vs-mid' }, deltaBadge(cb / ca - 1), h('small', {}, pc.rows.length + ' produse comune')), h('div', {}, h('small', {}, storeName(CF.b)), h('b', {}, lei(cb)))),
        h('div', { class: 'tbl-wrap sm' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Produs'), h('th', { class: 'r' }, storeName(CF.a)), h('th', { class: 'r' }, storeName(CF.b)), h('th', { class: 'r' }, 'Dif.'))),
          h('tbody', {}, pc.rows.map(r => h('tr', { class: 'clk', onclick: () => go('produs/' + r.pid) }, h('td', {}, (prodOf(r.pid) || {}).name), h('td', { class: 'r num' + (r.d > 0.005 ? ' good b' : '') }, n2(r.oa.unitNet)), h('td', { class: 'r num' + (r.d < -0.005 ? ' good b' : '') }, n2(r.ob.unitNet)), h('td', { class: 'r' }, deltaBadge(r.d))))))),
        impact(storeName(CF.a) + ' e mai ieftin la ', h('b', {}, pc.aCheaper), ' produse, ' + storeName(CF.b) + ' la ', h('b', {}, pc.bCheaper), '. Același coș: diferență de ', h('b', {}, lei(Math.abs(cb - ca))), ' în favoarea ' + (cb > ca ? storeName(CF.a) : storeName(CF.b)) + '.')] : gate('Niciun produs identic cumpărat în ambele magazine încă. Unifică denumirile în pagina Produse dacă e același produs.')));
  }
  // 3) produse similare
  const M = latestMatrix(365), byCanon = new Map();
  M.forEach((ms, pid) => { const p = prodOf(pid); if (!p || !p.canon) return; ms.forEach(o => { if (!o.ppu) return; if (!byCanon.has(p.canon)) byCanon.set(p.canon, []); byCanon.get(p.canon).push(o); }); });
  const canons = [...byCanon.entries()].filter(([, l]) => l.length >= 2).sort((a, b) => b[1].length - a[1].length);
  if (!CF.canon || !byCanon.has(CF.canon)) CF.canon = canons.length ? canons[0][0] : '';
  const simCard = h('div', { class: 'card c12' }, cardH('Produse similare, preț pe unitate', 'Aceeași categorie de produs (lapte, ouă, cafea…) — variante și mărci diferite, comparate pe lei/kg, lei/l sau lei/buc'));
  if (canons.length) {
    simCard.append(h('div', { class: 'chips' }, canons.map(([k, l]) => h('button', { class: 'chip' + (CF.canon === k ? ' on' : ''), onclick: () => { CF.canon = k; render(); } }, (CAT_BY[CANON_BY[k].cat] || {}).em + ' ' + CANON_BY[k].name, h('small', {}, l.length)))));
    const l = byCanon.get(CF.canon).slice().sort((a, b) => a.ppu.v - b.ppu.v), u = l[0].ppu.u, same = l.filter(o => o.ppu.u === u), best = same[0];
    const mine = index().obs.filter(o => o.canon === CF.canon && o.ppu && o.ppu.u === u && inWin(o.date, S.period));
    const months = S.period / 30.44, baseMonth = sum(mine, baseQty) / months, paid = mine.length ? sum(mine, o => o.net) / sum(mine, baseQty) : null;
    simCard.append(h('div', { class: 'tbl-wrap sm mt' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, 'Produs'), h('th', {}, 'Magazin'), h('th', { class: 'r' }, 'Preț'), h('th', { class: 'r' }, 'Pe ' + UNIT_L[u]), h('th', { class: 'r' }, 'vs. cel mai ieftin'), h('th', { class: 'hide-m' }, 'Data'))),
      h('tbody', {}, same.map((o, i) => h('tr', { class: 'clk' + (i === 0 ? ' best' : ''), onclick: () => go('produs/' + o.pid) }, h('td', {}, i === 0 ? ic('crown', 15) : i + 1), h('td', {}, (prodOf(o.pid) || {}).name), h('td', {}, storeName(o.sid)), h('td', { class: 'r num' }, n2(o.unitNet)), h('td', { class: 'r num' }, h('b', {}, n2(o.ppu.v))), h('td', { class: 'r' }, i === 0 ? badge('cel mai ieftin', 'var(--good)') : h('span', { class: 'neg' }, '+' + pct(o.ppu.v / best.ppu.v - 1, false))), h('td', { class: 'hide-m dim' }, fmtD(o.date))))))));
    simCard.append(paid && baseMonth ? impact('plătești în medie ', h('b', {}, n2(paid) + ' lei/' + UNIT_L[u]), ' pentru „' + CANON_BY[CF.canon].name + '” (' + nf1.format(baseMonth) + ' ' + UNIT_L[u] + '/lună). Cu „' + (prodOf(best.pid) || {}).name + '” de la ' + storeName(best.sid) + ' ai plăti ', h('b', {}, lei0(Math.max(0, (paid - best.ppu.v) * baseMonth)) + '/lună'), ' mai puțin (' + lei0(Math.max(0, (paid - best.ppu.v) * baseMonth * 12)) + '/an).') : impact('cea mai bună variantă: „' + (prodOf(best.pid) || {}).name + '” la ' + storeName(best.sid) + ', ' + ppuTxt(best.ppu) + '.'));
    const ss = similarSavings(S.period);
    if (ss.items.length) simCard.append(h('div', { class: 'mt' }, h('div', { class: 'up' }, 'Unde contează cel mai mult alternativa mai ieftină (' + S.period + ' zile)'), bars(ss.items.slice(0, 8).map(x => ({ l: CANON_BY[x.canon].name, v: x.save, tip: tipAttr(CANON_BY[x.canon].name, 'Cea mai ieftină: ' + (prodOf(x.best.pid) || {}).name + ' la ' + storeName(x.best.sid) + ' · ' + ppuTxt(x.best.ppu)) })), lei), impact('alegând mereu varianta cea mai ieftină pe unitate (alte mărci/ambalaje) economiseai ', h('b', {}, lei0(ss.tot)), ' în ultimele ' + S.period + ' zile.')));
  } else simCard.append(gate('Apare când ai cel puțin două variante ale aceluiași tip de produs (ex. două mărci de lapte sau același lapte în două magazine).'));
  g.append(simCard);
  el.append(g);
  return { title: 'Comparator', sub: 'Același produs între magazine · produse similare pe unitate', el };
}

/* ---------------- COȘ OPTIM ---------------- */
function addToList(pid, qty = 1) {
  const ex = S.list.find(x => x.pid === pid && !x.done); if (ex) ex.qty = round2(ex.qty + qty); else S.list.push({ id: uid('l'), pid, qty, done: false, updated: Date.now() });
  save(); toast('Adăugat în coș: ' + ((prodOf(pid) || {}).name || ''), { label: 'Vezi coșul', fn: () => go('optim') });
}
let OPT_MODE = '';
function pageOptim() {
  const el = h('div', { class: 'page' }); el.append(demoBanner());
  const tb = typicalBasket(S.period), hasList = S.list.some(x => !x.done && x.pid);
  if (!OPT_MODE) OPT_MODE = hasList ? 'list' : 'typ';
  if (!Object.keys(S.products).length) { el.append(h('div', { class: 'card' }, empty('Optimizatorul are nevoie de prețuri: scanează câteva bonuri din magazinele unde mergi.', quickScanBtns('center')))); return { title: 'Coș optim', sub: '', el }; }
  const basket = OPT_MODE === 'list' ? S.list.filter(x => !x.done && x.pid && prodOf(x.pid)).map(x => ({ pid: x.pid, qty: x.qty })) : tb.map(x => ({ pid: x.pid, qty: x.qty }));
  const R = basket.length ? optimize(basket) : null;
  const controls = h('div', { class: 'card' }, h('div', { class: 'opt-ctl' },
    h('div', { class: 'fld' }, h('label', {}, 'Ce optimizez'), h('div', { class: 'seg' }, [['typ', 'Coșul tipic lunar (' + tb.length + ')'], ['list', 'Lista mea (' + S.list.filter(x => !x.done && x.pid).length + ')']].map(([k, l]) => h('button', { class: OPT_MODE === k ? 'on' : '', onclick: () => { OPT_MODE = k; render(); } }, l)))),
    h('div', { class: 'fld' }, h('label', {}, 'Max. magazine'), h('div', { class: 'seg' }, [1, 2, 3].map(k => h('button', { class: S.maxStores === k ? 'on' : '', onclick: () => { S.maxStores = k; save({ noSync: true }); render(); } }, k)))),
    h('div', { class: 'fld' }, h('label', { 'data-tip': tipAttr('Vechimea prețurilor', 'Se folosesc doar prețuri văzute pe bonuri în ultimele N zile.') }, 'Prețuri din ultimele'), h('select', { class: 'sel', onchange: e => { S.maxAge = +e.target.value; save({ noSync: true }); render(); } }, [30, 60, 120, 365].map(d => h('option', { value: d, selected: S.maxAge === d }, d + ' zile')))),
    h('label', { class: 'tgl-l', 'data-tip': tipAttr('Estimează prețurile lipsă', 'Dacă un produs nu a fost cumpărat într-un magazin, prețul se estimează din cel mai mic preț cunoscut × indicele de preț al magazinului. Marcat cu ~.') }, h('input', { type: 'checkbox', class: 'ck', checked: S.estimate, onchange: e => { S.estimate = e.target.checked; save({ noSync: true }); render(); } }), 'Estimează prețurile lipsă')));
  el.append(controls);
  const g = h('div', { class: 'grid mt' });
  // lista
  g.append(listCard());
  // rezultate
  const res = h('div', { class: 'c8 col-st' });
  if (!R || !R.best) res.append(h('div', { class: 'card' }, gate(OPT_MODE === 'list' ? 'Adaugă produse în listă (din stânga sau din pagina unui produs).' : 'Coșul tipic apare după ce cumperi aceleași produse de cel puțin două ori.')));
  else {
    const perMonth = OPT_MODE === 'typ', unit = perMonth ? '/lună' : ' / coș';
    res.append(h('div', { class: 'opt-cards' }, R.bestByK.map((c, i) => h('div', { class: 'card oc' + (c === R.best ? ' win' : '') }, h('div', { class: 'up' }, c.combo.length === 1 ? 'Un singur magazin' : c.combo.length + ' magazine'),
      h('div', { class: 'oc-st' }, c.combo.map(sid => h('span', { class: 'chip sm' }, storeDot(storeOf(sid)), storeName(sid)))), h('div', { class: 'oc-v' }, lei(c.cost)), h('small', { class: 'muted' }, (c.missing ? c.missing + ' produse fără preț · ' : '') + (c.estN ? c.estN + ' estimate · ' : '') + 'vs. acum ' + lei(R.curCovered)),
      c === R.best ? badge('recomandat', 'var(--good)') : null))));
    res.append(h('div', { class: 'card mt' }, impact(R.saving > 0.5 ? ['față de prețurile plătite ultima dată, combinația ', h('b', {}, R.best.combo.map(storeName).join(' + ')), ' te costă cu ', h('b', {}, lei(R.saving)), ' mai puțin' + unit + (perMonth ? ' — adică ' : '.'), perMonth ? h('b', {}, lei0(R.saving * 12) + ' pe an') : null, perMonth ? '.' : null] : 'cumperi deja aproape optim pentru acest coș.'),
      R.best.missing ? gate(R.best.missing + ' produse nu au preț în magazinele recomandate (nicio cumpărare în ultimele ' + S.maxAge + ' zile). Activează estimarea sau mărește perioada.') : null));
    // clasament magazine
    res.append(h('div', { class: 'card mt' }, cardH('Tot coșul într-un singur magazin', 'Cost estimat' + unit), h('div', { class: 'tbl-wrap sm' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Magazin'), h('th', { class: 'r' }, 'Cost'), h('th', { class: 'r' }, 'Fără preț'), h('th', { class: 'r' }, 'Estimate'), h('th', { class: 'r' }, 'vs. cel mai bun'))),
      h('tbody', {}, R.single.map((c, i) => h('tr', { class: i === 0 ? 'best' : '' }, h('td', {}, h('span', { class: 'pl' }, storeDot(storeOf(c.combo[0])), storeName(c.combo[0]))), h('td', { class: 'r num' }, h('b', {}, lei(c.cost))), h('td', { class: 'r num' }, c.missing || '—'), h('td', { class: 'r num' }, c.estN || '—'), h('td', { class: 'r' }, i === 0 ? badge('cel mai ieftin', 'var(--good)') : c.missing === R.single[0].missing ? h('span', { class: 'neg' }, '+' + lei(c.cost - R.single[0].cost)) : '—'))))))));
    // plan
    const plan = groupBy(Object.entries(R.best.assign).map(([pid, a]) => Object.assign({ pid }, a)), a => a.sid);
    const txt = [...plan.entries()].map(([sid, l]) => storeName(sid).toUpperCase() + '\n' + l.map(a => '☐ ' + (prodOf(a.pid) || {}).name + ' × ' + nf1.format((basket.find(b => b.pid === a.pid) || {}).qty || 1) + ' — ' + (a.est ? '~' : '') + n2(a.v) + ' lei').join('\n')).join('\n\n');
    res.append(h('div', { class: 'card mt' }, cardH('Planul de cumpărături', 'Ce iei de unde', h('button', { class: 'btn sm', onclick: () => shareText('Plan de cumpărături', txt) }, ic('share'), 'Trimite')),
      h('div', { class: 'plan' }, [...plan.entries()].map(([sid, l]) => h('div', { class: 'pg', style: { '--c': (storeOf(sid) || {}).color } }, h('h4', {}, storeDot(storeOf(sid)), storeName(sid), h('small', {}, lei(sum(l, a => a.v * ((basket.find(b => b.pid === a.pid) || {}).qty || 1))))),
        l.map(a => { const b = basket.find(x => x.pid === a.pid) || { qty: 1 }; return h('label', { class: 'pi' }, h('input', { type: 'checkbox', class: 'ck' }), h('span', { class: 'grow' }, (prodOf(a.pid) || {}).name), h('small', { class: 'muted' }, nf1.format(b.qty) + ' × ' + (a.est ? '~' : '') + n2(a.v))); }))))));
  }
  g.append(res); el.append(g);
  return { title: 'Coș optim', sub: 'Cel mai mic cost pentru ce cumperi de obicei', el };
}
function listCard() {
  const card = h('div', { class: 'card c4' }), inp = h('input', { class: 'in', type: 'search', placeholder: 'Adaugă produs…' }), sug = h('div', { class: 'pick sm' });
  const drawSug = () => { const q = fold(inp.value.trim()); if (!q) { sug.replaceChildren(); return; } sug.replaceChildren(Object.values(S.products).filter(p => fold(p.name).includes(q)).slice(0, 7).map(p => h('button', { class: 'pk', onclick: () => { addToList(p.id); inp.value = ''; render(); } }, h('b', {}, p.name), h('small', {}, (CAT_BY[p.cat] || CAT_BY.altele).l)))); };
  inp.addEventListener('input', drawSug);
  const items = S.list.filter(x => x.pid && prodOf(x.pid));
  card.append(cardH('Lista mea', items.length + ' produse'), inp, sug,
    h('div', { class: 'tl mt' }, items.length ? items.map(x => h('div', { class: 'ti li' + (x.done ? ' done' : '') }, h('input', { type: 'checkbox', class: 'ck', checked: x.done, onchange: e => { x.done = e.target.checked; x.updated = Date.now(); save(); render(); } }), h('div', { class: 'nm' }, (prodOf(x.pid) || {}).name),
      h('input', { class: 'in num qty', type: 'number', step: '0.5', min: '0', value: x.qty, onchange: e => { x.qty = num(e.target.value) || 1; x.updated = Date.now(); save(); render(); } }),
      h('button', { class: 'ib sm', 'aria-label': 'Elimină', onclick: () => { S.list = S.list.filter(y => y !== x); S.del[x.id] = Date.now(); save(); render(); } }, ic('x')))) : h('p', { class: 'muted small' }, 'Lista e goală.')),
    h('div', { class: 'row mt' }, h('button', { class: 'btn sm', onclick: () => { typicalBasket(S.period).forEach(b => { if (!S.list.some(x => x.pid === b.pid && !x.done)) S.list.push({ id: uid('l'), pid: b.pid, qty: Math.max(1, Math.round(b.qty)), done: false, updated: Date.now() }); }); OPT_MODE = 'list'; save(); render(); } }, ic('spark'), 'Umple cu coșul tipic'),
      items.length ? h('button', { class: 'btn sm ghost', onclick: async () => { if (await ask('Golești lista?', 'Golește')) { S.list.forEach(x => S.del[x.id] = Date.now()); S.list = []; save(); render(); } } }, 'Golește') : null));
  return card;
}

/* ---------------- EVOLUȚIE ---------------- */
function pageEvolution() {
  const el = h('div', { class: 'page' }); el.append(demoBanner());
  if (!S.receipts.length) { el.append(h('div', { class: 'card' }, empty('Evoluția prețurilor apare după câteva bonuri.', quickScanBtns('center')))); return { title: 'Evoluție prețuri', sub: '', el }; }
  const inf = personalInflation(), g = h('div', { class: 'grid' }), mp = monthPace();
  g.append(h('div', { class: 'card c8' }, cardH('Inflația ta personală', 'Aceleași produse, același magazin, lună de lună · prima lună = 100'),
    inf.months.length >= 2 ? lines([{ name: 'Indice', pts: inf.months.map(m => ({ x: m.m + '-15', y: m.idx, tip: tipAttr(fmtMonthLong(m.m), 'Indice ' + nf1.format(m.idx) + (m.n ? ' · ' + m.n + ' perechi produs×magazin' : '') + (m.weak ? ' · prea puține date, luna nu modifică indicele' : '')) })) }], v => nf1.format(v), { base: 100, yfmt: v => nf0.format(v) }) : gate('Ai nevoie de bonuri din cel puțin două luni, cu produse repetate.'),
    inf.enough ? impact('prețurile produselor tale au variat cu ', h('b', {}, pct(inf.total)), ' din ' + fmtMonth(inf.months[0].m) + '. La ~' + lei0(mp.prevFull || mp.pace) + '/lună înseamnă ', h('b', {}, lei0(Math.abs((mp.prevFull || mp.pace) * inf.total)) + '/lună'), inf.total >= 0 ? ' în plus pentru același coș.' : ' mai puțin pentru același coș.') : null));
  const months = spendByMonth(12);
  g.append(h('div', { class: 'card c4' }, cardH('Cheltuieli lunare', '12 luni'), columns(months.map(m => ({ l: RO_M3[+m.k.slice(5) - 1], v: m.v, hot: m.k === monthKey(todayStr()) })), lei0, { h: 220, short: v => v >= 1000 ? nf1.format(v / 1000) + 'k' : nf0.format(v) })));
  const mv = priceMoves(365), up = mv.filter(m => m.d > 0.005).slice(0, 12), dn = mv.filter(m => m.d < -0.005).reverse().slice(0, 12);
  const mvTable = (l, title, sub) => h('div', { class: 'card c6' }, cardH(title, sub), l.length ? h('div', { class: 'tbl-wrap sm' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Produs'), h('th', {}, 'Magazin'), h('th', { class: 'r' }, 'Înainte'), h('th', { class: 'r' }, 'Acum'), h('th', { class: 'r' }, 'Dif.'))),
    h('tbody', {}, l.map(m => h('tr', { class: 'clk', onclick: () => go('produs/' + m.pid) }, h('td', {}, (prodOf(m.pid) || {}).name), h('td', {}, storeName(m.sid)), h('td', { class: 'r num' }, n2(m.a.unitNet), h('small', { class: 'dim db' }, fmtDs(m.a.date))), h('td', { class: 'r num' }, n2(m.b.unitNet), h('small', { class: 'dim db' }, fmtDs(m.b.date))), h('td', { class: 'r' }, deltaBadge(m.d))))))) : gate('Nimic încă.'));
  g.append(mvTable(up, 'S-au scumpit', 'același magazin · ultimele 12 luni'), mvTable(dn, 'S-au ieftinit', 'același magazin · ultimele 12 luni'));
  if (up.length) g.append(h('div', { class: 'card c12' }, impact('dacă mai cumperi o dată din fiecare produs scumpit la aceeași cantitate, plătești cu ', h('b', {}, lei(sum(up, m => (m.b.unitNet - m.a.unitNet) * m.b.qty))), ' mai mult decât prima oară; verifică alternativele în Comparator.')));
  // top produse — prețul în timp
  const top = [...index().byP.entries()].filter(([, l]) => l.length >= 2).sort((a, b) => b[1].length - a[1].length).slice(0, 8);
  if (top.length) g.append(h('div', { class: 'card c12' }, cardH('Cele mai cumpărate produse', 'preț unitar în timp, toate magazinele'), h('div', { class: 'mini-g' }, top.map(([pid, l]) => { const p = prodOf(pid), a = l[0].unitNet, b = l[l.length - 1].unitNet; return h('a', { class: 'mg', href: '#/produs/' + pid }, h('b', {}, p.name), h('div', { class: 'row nw' }, spark(l.map(o => o.unitNet)), h('span', { class: 'num' }, n2(b)), deltaBadge(b / a - 1)), h('small', { class: 'muted' }, l.length + ' cumpărări · ' + new Set(l.map(o => o.sid)).size + ' magazine')); }))));
  el.append(g);
  return { title: 'Evoluție prețuri', sub: 'Inflația ta, scumpiri și ieftiniri', el };
}

/* ---------------- MAGAZINE ---------------- */
function pageStores() {
  const el = h('div', { class: 'page' }); el.append(demoBanner());
  const st = Object.values(S.stores); if (!st.length) { el.append(h('div', { class: 'card' }, empty('Magazinele apar după primul bon.', quickScanBtns('center')))); return { title: 'Magazine', sub: '', el }; }
  const SI = storeIndex(365), idx = Object.fromEntries(SI.rows.map(r => [r.sid, r])), M = latestMatrix(365), cheapFor = {}, dearFor = {};
  M.forEach(ms => { if (ms.size < 2) return; const arr = [...ms.entries()].sort((a, b) => a[1].unitNet - b[1].unitNet), mn = arr[0][1].unitNet; cheapFor[arr[0][0]] = (cheapFor[arr[0][0]] || 0) + 1; arr.slice(1).forEach(([sid, o]) => { dearFor[sid] = (dearFor[sid] || 0) + (o.unitNet - mn); }); });
  const tot = sum(S.receipts, r => r.total), g = h('div', { class: 'stores' });
  st.map(s => ({ s, rs: S.receipts.filter(r => r.storeId === s.id) })).sort((a, b) => sum(b.rs, r => r.total) - sum(a.rs, r => r.total)).forEach(({ s, rs }) => {
    const spent = sum(rs, r => r.total), last = rs[0], ix = idx[s.id], cats = spendIn(3650, o => o.sid === s.id ? o.cat : '_').filter(x => x.k !== '_').slice(0, 3);
    g.append(h('div', { class: 'card stc', style: { '--c': s.color } }, h('div', { class: 'stc-h' }, storeDot(s, true), h('div', { class: 'grow' }, h('h3', {}, s.name), h('small', { class: 'muted' }, (s.chain ? 'lanț recunoscut' : 'magazin adăugat de tine') + ((s.cifs || []).length ? ' · CIF ' + s.cifs.join(', ') : ''))),
      h('button', { class: 'ib', 'aria-label': 'Editează', onclick: () => editStore(s) }, ic('edit'))),
      h('div', { class: 'stc-k' }, [['Cheltuit', lei0(spent)], ['Bonuri', rs.length], ['Bon mediu', rs.length ? lei0(spent / rs.length) : '—'], ['Indice', ix && ix.ok ? nf1.format(ix.idx) : 'n/a'], ['Ultima vizită', last ? fmtDs(last.date) : '—'], ['Din total', pct(spent / (tot || 1), false)]].map(([l, v]) => h('div', {}, h('small', {}, l), h('b', {}, v)))),
      cats.length ? h('div', { class: 'chips' }, cats.map(c => h('span', { class: 'chip sm' }, (CAT_BY[c.k] || CAT_BY.altele).em + ' ' + (CAT_BY[c.k] || CAT_BY.altele).l + ' · ' + lei0(c.v)))) : null,
      impact(cheapFor[s.id] ? 'aici e cel mai ieftin la ' + cheapFor[s.id] + ' produse' : 'nu e cel mai ieftin la niciun produs comparat', dearFor[s.id] ? '; pentru restul, plătești în plus ~' + lei(dearFor[s.id]) + ' la o cumpărare din fiecare.' : '.')));
  });
  el.append(g);
  return { title: 'Magazine', sub: st.length + ' magazine', el };
}
function editStore(s) {
  const nm = h('input', { class: 'in', value: s.name }), col = h('input', { type: 'color', class: 'clr', value: s.color }), others = Object.values(S.stores).filter(x => x.id !== s.id);
  const mg = h('select', { class: 'sel' }, h('option', { value: '' }, '— nu —'), others.map(o => h('option', { value: o.id }, o.name)));
  dialog('Magazin: ' + s.name, h('div', { class: 'fgrid' }, h('div', { class: 'fld w2' }, h('label', {}, 'Nume'), nm), h('div', { class: 'fld' }, h('label', {}, 'Culoare'), col), h('div', { class: 'fld w2' }, h('label', {}, 'Unifică în (același magazin, alt nume)'), mg)),
    close => [h('button', { class: 'btn ghost', onclick: close }, 'Anulează'), h('button', { class: 'btn pri', onclick: () => { s.name = nm.value.trim() || s.name; s.color = col.value; s.updated = Date.now(); if (mg.value) mergeStores(mg.value, s.id); else save(); close(); render(); } }, 'Salvează')]);
}
