'use strict';
/* ================= Pagini: Bonuri · Bon · Produse · Produs ================= */
const RF = { q: '', sid: '', m: '' };
function pageReceipts() {
  const el = h('div', { class: 'page' }); el.append(demoBanner());
  if (!S.receipts.length) { el.append(h('div', { class: 'card' }, empty('Niciun bon încă.', quickScanBtns('center')))); return { title: 'Bonuri', sub: '', el }; }
  const months = [...new Set(S.receipts.map(r => monthKey(r.date)))].sort().reverse();
  const out = h('div', {});
  const draw = () => {
    const q = fold(RF.q.trim());
    const list = S.receipts.filter(r => (!RF.sid || r.storeId === RF.sid) && (!RF.m || monthKey(r.date) === RF.m) && (!q || fold(storeName(r.storeId) + ' ' + r.items.map(i => i.name).join(' ')).includes(q)));
    const tot = sum(list, r => r.total), avg = list.length ? tot / list.length : 0;
    out.replaceChildren(h('div', { class: 'kpis k3' }, kpi('Bonuri', list.length, RF.m ? fmtMonthLong(RF.m) : 'toată perioada'), kpi('Total', lei0(tot), list.length ? 'bon mediu ' + lei(avg) : '—'),
      kpi('Produse pe bon', list.length ? nf1.format(sum(list, r => r.items.length) / list.length) : '—', 'în medie', { impact: list.length ? 'Un bon mediu de ' + lei0(avg) + ' × ' + nf1.format(tripsPerMonth(S.period)) + ' drumuri/lună ≈ ' + lei0(avg * tripsPerMonth(S.period)) + '/lună' : null })),
      groupBy(list, r => monthKey(r.date)).size ? [...groupBy(list, r => monthKey(r.date)).entries()].map(([m, rs]) => h('div', { class: 'card mt' }, cardH(cap1(fmtMonthLong(m)), rs.length + ' bonuri · ' + lei(sum(rs, r => r.total))), h('div', { class: 'tl' }, rs.map(receiptRow)))) : h('div', { class: 'card mt' }, empty('Niciun bon pentru filtrele alese.')));
  };
  el.append(h('div', { class: 'tools' }, h('div', { class: 'fld w2' }, h('label', {}, 'Caută'), h('div', { class: 'srch' }, ic('search'), h('input', { class: 'in', type: 'search', placeholder: 'magazin sau produs…', value: RF.q, oninput: e => { RF.q = e.target.value; draw(); } }))),
    h('div', { class: 'fld' }, h('label', {}, 'Magazin'), h('select', { class: 'sel', onchange: e => { RF.sid = e.target.value; draw(); } }, h('option', { value: '' }, 'Toate'), Object.values(S.stores).map(s => h('option', { value: s.id, selected: RF.sid === s.id }, s.name)))),
    h('div', { class: 'fld' }, h('label', {}, 'Luna'), h('select', { class: 'sel', onchange: e => { RF.m = e.target.value; draw(); } }, h('option', { value: '' }, 'Toate'), months.map(m => h('option', { value: m, selected: RF.m === m }, fmtMonthLong(m))))),
    h('a', { class: 'btn pri', href: '#/scan' }, ic('camera'), 'Scanează')), out);
  draw();
  return { title: 'Bonuri', sub: S.receipts.length + ' bonuri salvate', el };
}
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
function receiptToDraft(r) {
  const st = storeOf(r.storeId) || {};
  return { editId: r.id, created: r.created, store: { id: r.storeId, chain: st.chain || '', name: st.name || '', cif: r.cif || '', address: r.address || '' }, date: r.date, time: r.time, total: r.total, payment: r.payment, src: r.src, conf: r.conf, img: r.img, demo: r.demo,
    items: r.items.map(it => Object.assign({}, it)), warnings: [], lines: [] };
}
function pageReceipt(id, q) {
  const r = S.receipts.find(x => x.id === id); if (!r) return { title: 'Bon negăsit', el: h('div', { class: 'page' }, h('div', { class: 'card' }, empty('Bonul nu mai există.'))) };
  const el = h('div', { class: 'page' }), st = storeOf(r.storeId), al = itemAlerts(r);
  if (q && q.get('nou')) {
    const ups = r.items.filter(it => al[it.id] && al[it.id].d > 0.005), upSum = sum(ups, it => (al[it.id].unit - al[it.id].prev.unitNet) * it.qty);
    const ch = r.items.filter(it => al[it.id] && al[it.id].cheap), chSum = sum(ch, it => al[it.id].save);
    const fresh = r.items.filter(it => (index().byP.get(it.pid) || []).length === 1);
    el.append(h('div', { class: 'card saved' }, h('div', { class: 'sv-ic' }, ic('check', 26)), h('div', {}, h('h3', {}, 'Bon salvat'),
      h('ul', {}, h('li', {}, h('b', {}, r.items.length), ' produse · ', h('b', {}, fresh.length), ' noi în istoricul tău'),
        ups.length ? h('li', { class: 'neg' }, h('b', {}, ups.length), ' produse mai scumpe decât data trecută aici: ', h('b', {}, '+' + lei(upSum))) : h('li', {}, 'Niciun produs scumpit față de data trecută aici.'),
        ch.length ? h('li', {}, h('b', {}, ch.length), ' produse erau mai ieftine în alt magazin: ', h('b', {}, lei(chSum)), ' economie posibilă') : null),
      impact(ch.length ? 'cumpărând aceste ' + ch.length + ' produse unde sunt mai ieftine, la fiecare drum similar păstrezi ~' + lei0(chSum) + '.' : 'bonul a intrat în comparații; cu cât scanezi mai multe, cu atât recomandările sunt mai precise.')),
      h('div', { class: 'row' }, h('a', { class: 'btn pri', href: '#/scan' }, ic('camera'), 'Scanează următorul'), h('a', { class: 'btn', href: '#/' }, 'Panou'))));
    history.replaceState(null, '', '#/bon/' + id);
  }
  const head = h('div', { class: 'card rhead' }, storeDot(st, true), h('div', { class: 'grow' }, h('h2', {}, storeName(r.storeId)), h('p', { class: 'muted' }, fmtLong(r.date) + (r.time ? ' · ' + r.time : '') + (r.address ? ' · ' + r.address : '') + (r.cif ? ' · CIF ' + r.cif : ''))),
    h('div', { class: 'rh-tot' }, h('b', {}, lei(r.total)), h('small', {}, (r.payment || '—') + ' · ' + ({ ocr: 'OCR', ai: 'AI', text: 'text', manual: 'manual', demo: 'demo' }[r.src] || r.src) + (r.conf != null ? ' · ' + r.conf + '%' : ''))),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { SCAN.draft = receiptToDraft(r); SCAN.stage = 'review'; go('scan'); } }, ic('edit'), 'Editează'),
      h('button', { class: 'btn', onclick: () => shareText('Bon ' + storeName(r.storeId), storeName(r.storeId) + ' · ' + fmtD(r.date) + '\n' + r.items.map(it => it.name + ' — ' + (it.qty !== 1 ? it.qty + ' × ' + n2(it.up) + ' = ' : '') + n2(it.total + it.disc)).join('\n') + '\nTOTAL ' + n2(r.total) + ' lei') }, ic('share'), 'Trimite'),
      h('button', { class: 'btn danger', onclick: async () => { if (await ask('Ștergi definitiv acest bon?', 'Șterge', true)) { deleteReceipt(r.id); go('bonuri'); toast('Bon șters'); } } }, ic('trash'), 'Șterge')));
  el.append(head);
  const g = h('div', { class: 'grid mt' });
  const s = round2(sum(r.items, it => it.total + it.disc)), diff = round2(r.total - s);
  g.append(h('div', { class: 'card c8' }, cardH('Produse', r.items.length + ' rânduri' + (Math.abs(diff) > 0.05 ? ' · ⚠ suma rândurilor diferă de total cu ' + lei(diff) : ' · suma rândurilor = total ✓')),
    h('div', { class: 'tbl-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Produs'), h('th', { class: 'r' }, 'Cant.'), h('th', { class: 'r' }, 'Preț'), h('th', { class: 'r' }, 'Total'), h('th', {}, 'Semnale'))),
      h('tbody', {}, r.items.map(it => { const p = prodOf(it.pid), a = al[it.id] || {}, c = CAT_BY[p ? p.cat : 'altele'] || CAT_BY.altele, sz = p && p.size, pp = p ? ppu({ up: a.unit, unit: it.unit, qty: 1, total: a.unit }, (CANON_BY[p.canon] || {}).unit, sz) : null;
        return h('tr', {}, h('td', {}, h('a', { href: '#/produs/' + it.pid, class: 'pl' }, h('span', { class: 'cem' }, c.em), h('span', {}, p ? p.name : it.name, h('small', { class: 'dim db' }, it.name !== (p && p.name) ? it.name : c.l))),),
          h('td', { class: 'r num' }, (it.unit === 'buc' ? nf0.format(it.qty) : String(it.qty).replace('.', ',')) + ' ' + it.unit), h('td', { class: 'r num' }, n2(it.up), pp && pp.u !== 'buc' ? h('small', { class: 'dim db' }, ppuTxt(pp)) : null),
          h('td', { class: 'r num' }, h('b', {}, n2(it.total + it.disc)), it.disc ? h('small', { class: 'good db' }, n2(it.disc)) : null),
          h('td', {}, h('span', { class: 'al' }, a.d != null && Math.abs(a.d) >= 0.01 ? h('span', { 'data-tip': tipAttr('Față de data trecută aici', lei(a.prev.unitNet) + ' pe ' + fmtD(a.prev.date)) }, deltaBadge(a.d)) : null, a.cheap ? h('span', { 'data-tip': tipAttr('Mai ieftin în altă parte', storeName(a.cheap.sid) + ': ' + lei(a.cheap.unitNet) + ' pe ' + fmtD(a.cheap.date)) }, badge(storeName(a.cheap.sid) + ' −' + lei(a.save), 'var(--info)')) : null)));
      }))))));
  const byCat = [...groupBy(r.items, it => (prodOf(it.pid) || {}).cat || 'altele').entries()].map(([k, l]) => ({ l: (CAT_BY[k] || CAT_BY.altele).em + ' ' + (CAT_BY[k] || CAT_BY.altele).l, v: sum(l, it => it.total + it.disc) })).sort((a, b) => b.v - a.v);
  const side = h('div', { class: 'c4 col-st' }, h('div', { class: 'card' }, cardH('Pe categorii', ''), bars(byCat, lei)));
  const imgBox = h('div', { class: 'card mt' }, cardH('Poza bonului', r.img ? 'salvată doar pe acest dispozitiv' : 'nu există poză'));
  side.append(imgBox);
  if (r.img) IDB.get(r.id).then(bl => { if (bl && bl.length) imgBox.append(h('div', { class: 'rimgs' }, bl.map(b => { const u = URL.createObjectURL(b); return h('a', { href: u, target: '_blank', rel: 'noopener' }, h('img', { src: u, alt: 'bon' })); }))); else imgBox.append(h('p', { class: 'muted small' }, 'Poza nu e pe acest dispozitiv (bonul a venit prin sincronizare).')); });
  g.append(side); el.append(g);
  return { title: storeName(r.storeId) + ' · ' + fmtD(r.date), sub: lei(r.total) + ' · ' + r.items.length + ' produse', el };
}

/* ---------------- PRODUSE ---------------- */
const PF = { q: '', cat: '', sid: '', sort: 'spent' };
function pageProducts(arg, q) {
  if (q && q.get('cat') != null) { PF.cat = q.get('cat'); history.replaceState(null, '', '#/produse'); }
  const el = h('div', { class: 'page' }); el.append(demoBanner());
  const all = Object.values(S.products).map(p => ({ p, st: priceStats(p.id) })).filter(x => x.st);
  if (!all.length) { el.append(h('div', { class: 'card' }, empty('Produsele apar după primul bon scanat.', quickScanBtns('center')))); return { title: 'Produse', sub: '', el }; }
  const sug = mergeSuggestions(8);
  if (sug.length) el.append(h('div', { class: 'card sug' }, cardH('Par a fi același produs', 'Unifică denumirile diferite ca să fie comparate direct între magazine'),
    h('div', { class: 'tl' }, sug.map(x => h('div', { class: 'ti' }, h('div', { class: 'nm' }, x.a.name, h('span', { class: 'dim' }, '  ↔  '), x.b.name, h('div', { class: 'sub' }, 'potrivire ' + Math.round(x.s * 100) + '%')),
      h('button', { class: 'btn sm pri', onclick: () => { const sa = priceStats(x.a.id), sb = priceStats(x.b.id); const keep = (sa ? sa.n : 0) >= (sb ? sb.n : 0) ? x.a : x.b, drop = keep === x.a ? x.b : x.a; mergeProducts(keep.id, drop.id); toast('Unificat în „' + keep.name + '”'); render(); } }, ic('merge'), 'Unifică'),
      h('button', { class: 'btn sm ghost', onclick: () => { S.dismissed[x.key] = 1; save(); render(); } }, 'Nu')))),
    impact('produsele unificate intră în comparația între magazine și în coșul optim.')));
  const out = h('div', {});
  const draw = () => {
    const qq = fold(PF.q.trim());
    let list = all.filter(({ p, st }) => (!PF.cat || p.cat === PF.cat) && (!PF.sid || st.bySid[PF.sid]) && (!qq || fold(p.name).includes(qq)));
    const sorts = { spent: (a, b) => b.st.spent - a.st.spent, n: (a, b) => b.st.n - a.st.n, name: (a, b) => a.p.name.localeCompare(b.p.name), var: (a, b) => (b.st.max / b.st.min) - (a.st.max / a.st.min), recent: (a, b) => a.st.last.date < b.st.last.date ? 1 : -1 };
    list.sort(sorts[PF.sort]);
    out.replaceChildren(h('div', { class: 'tbl-wrap' }, h('table', { class: 'ptbl' }, h('thead', {}, h('tr', {}, h('th', {}, 'Produs'), h('th', { class: 'r' }, 'Cumpărări'), h('th', { class: 'r' }, 'Cheltuit'), h('th', { class: 'r' }, 'Ultimul preț'), h('th', { class: 'r hide-m' }, 'Min – max'), h('th', { class: 'r hide-m' }, 'Pe unitate'), h('th', { class: 'hide-m' }, 'Evoluție'))),
      h('tbody', {}, list.slice(0, 400).map(({ p, st }) => { const c = CAT_BY[p.cat] || CAT_BY.altele, l = st.last, vals = (index().byP.get(p.id) || []).map(o => o.unitNet);
        return h('tr', { class: 'clk', onclick: () => go('produs/' + p.id) }, h('td', {}, h('span', { class: 'pl' }, h('span', { class: 'cem' }, c.em), h('span', {}, p.name, h('small', { class: 'dim db' }, c.l + ' · ' + st.stores + (st.stores === 1 ? ' magazin' : ' magazine'))))),
          h('td', { class: 'r num' }, st.n), h('td', { class: 'r num' }, lei0(st.spent)), h('td', { class: 'r num' }, h('b', {}, n2(l.unitNet)), h('small', { class: 'dim db' }, storeName(l.sid) + ' · ' + fmtDs(l.date))),
          h('td', { class: 'r num hide-m' }, st.min === st.max ? n2(st.min) : n2(st.min) + ' – ' + n2(st.max)), h('td', { class: 'r num hide-m' }, ppuTxt(l.ppu)), h('td', { class: 'hide-m' }, spark(vals)));
      })))), list.length > 400 ? h('p', { class: 'muted small' }, 'Primele 400 din ' + list.length) : null);
  };
  el.append(h('div', { class: 'tools' }, h('div', { class: 'fld w2' }, h('label', {}, 'Caută'), h('div', { class: 'srch' }, ic('search'), h('input', { class: 'in', type: 'search', placeholder: 'produs…', value: PF.q, oninput: e => { PF.q = e.target.value; draw(); } }))),
    h('div', { class: 'fld' }, h('label', {}, 'Categorie'), h('select', { class: 'sel', onchange: e => { PF.cat = e.target.value; draw(); } }, h('option', { value: '' }, 'Toate'), CATS.filter(c => all.some(x => x.p.cat === c.id)).map(c => h('option', { value: c.id, selected: PF.cat === c.id }, c.em + ' ' + c.l)))),
    h('div', { class: 'fld' }, h('label', {}, 'Magazin'), h('select', { class: 'sel', onchange: e => { PF.sid = e.target.value; draw(); } }, h('option', { value: '' }, 'Toate'), Object.values(S.stores).map(s => h('option', { value: s.id, selected: PF.sid === s.id }, s.name)))),
    h('div', { class: 'fld' }, h('label', {}, 'Ordonează'), h('select', { class: 'sel', onchange: e => { PF.sort = e.target.value; draw(); } }, [['spent', 'Cheltuit'], ['n', 'Cumpărări'], ['var', 'Variație preț'], ['recent', 'Recente'], ['name', 'Nume']].map(([v, l]) => h('option', { value: v, selected: PF.sort === v }, l))))), out);
  draw();
  return { title: 'Produse', sub: all.length + ' produse urmărite', el };
}
function pageProduct(id) {
  const p = prodOf(id), st = p && priceStats(id); if (!p || !st) return { title: 'Produs negăsit', el: h('div', { class: 'page' }, h('div', { class: 'card' }, empty('Produsul nu mai există.'))) };
  const el = h('div', { class: 'page' }), list = index().byP.get(id), c = CAT_BY[p.cat] || CAT_BY.altele, canon = CANON_BY[p.canon];
  const months = Math.max(1, Math.min(S.period, daysBetween(st.first.date, todayStr()) + 1) / 30.44), win = list.filter(o => inWin(o.date, S.period)), perMonth = win.length ? sum(win, o => o.qty) / months : 0;
  const rows = Object.values(st.bySid).sort((a, b) => a.last - b.last), cheapest = rows[0], usual = rows.slice().sort((a, b) => b.n - a.n)[0];
  const gain = cheapest && usual && cheapest.sid !== usual.sid ? (usual.last - cheapest.last) * perMonth : 0;
  el.append(h('div', { class: 'kpis' }, kpi('Ultimul preț', lei(st.last.unitNet), storeName(st.last.sid) + ' · ' + fmtD(st.last.date)), kpi('Cel mai mic', lei(st.min), 'median ' + lei(st.med), { tip: tipAttr('Cel mai mic preț plătit', 'Prețul unitar net (după reducere) cel mai mic din toate cumpărările.') }),
    kpi('Cel mai mare', lei(st.max), st.min ? 'variație ' + pct(st.max / st.min - 1, false) : ''), kpi('Pe unitate', ppuTxt(st.last.ppu), canon ? 'comparabil cu „' + canon.name + '”' : 'fără categorie de comparație'),
    kpi('Cheltuit', lei0(st.spent), st.n + ' cumpărări · ' + nf1.format(perMonth) + ' ' + (st.last.unit === 'kg' ? 'kg' : 'buc') + '/lună', { hot: gain > 0.5, impact: gain > 0.5 ? 'Mutat la ' + storeName(cheapest.sid) + ': ~' + lei0(gain * 12) + '/an' : null })));
  const g = h('div', { class: 'grid mt' });
  const series = rows.map(b => ({ name: storeName(b.sid), color: (storeOf(b.sid) || {}).color, pts: list.filter(o => o.sid === b.sid).map(o => ({ x: o.date, y: o.unitNet, tip: tipAttr(storeName(b.sid), fmtD(o.date) + ': ' + lei(o.unitNet) + (o.qty !== 1 ? ' · ' + String(o.qty).replace('.', ',') + ' ' + o.unit : '')) })) }));
  g.append(h('div', { class: 'card c8' }, cardH('Prețul în timp', 'Preț unitar net, pe magazine', h('button', { class: 'btn sm', onclick: () => addToList(id) }, ic('cart'), 'În coș')), lines(series, lei, { legend: true }),
    impact(gain > 0.5 ? ['îl cumperi de obicei la ', h('b', {}, storeName(usual.sid)), ' (' + lei(usual.last) + '); la ', h('b', {}, storeName(cheapest.sid)), ' e ' + lei(cheapest.last) + '. La consumul tău (' + nf1.format(perMonth) + '/lună) economisești ', h('b', {}, lei0(gain) + '/lună'), '.'] : rows.length > 1 ? 'îl cumperi deja acolo unde e cel mai ieftin.' : 'cumpărat doar la ' + storeName(st.last.sid) + ' — scanează un bon din alt magazin ca să compari.')));
  g.append(h('div', { class: 'card c4' }, cardH('Pe magazine', 'ultimul preț văzut'), h('div', { class: 'tl' }, rows.map((b, i) => h('div', { class: 'ti', style: { '--c': (storeOf(b.sid) || {}).color } }, storeDot(storeOf(b.sid)), h('div', { class: 'nm' }, storeName(b.sid), h('div', { class: 'sub' }, b.n + ' cumpărări · ' + fmtDs(b.lastDate) + ' · min ' + n2(b.min))), h('div', { class: 'meta' }, h('b', {}, lei(b.last)), i === 0 && rows.length > 1 ? badge('cel mai ieftin', 'var(--good)') : i > 0 ? h('span', { class: 'neg' }, '+' + pct(b.last / rows[0].last - 1, false)) : null))))));
  // similare
  if (canon) {
    const M = latestMatrix(365), sim = [];
    M.forEach((ms, pid) => { const pp = prodOf(pid); if (!pp || pp.canon !== p.canon) return; ms.forEach(o => { if (o.ppu) sim.push(o); }); });
    sim.sort((a, b) => a.ppu.v - b.ppu.v);
    const mine = st.last.ppu, best = sim.find(o => mine && o.ppu.u === mine.u);
    g.append(h('div', { class: 'card c6' }, cardH('Produse similare', '„' + canon.name + '” · cel mai mic preț pe ' + (best ? UNIT_L[best.ppu.u] : 'unitate')),
      sim.length > 1 ? bars(sim.slice(0, 10).map(o => ({ l: (prodOf(o.pid) || {}).name + ' · ' + storeName(o.sid), v: o.ppu.v, c: o.pid === id ? 'var(--accent)' : (storeOf(o.sid) || {}).color, tip: tipAttr((prodOf(o.pid) || {}).name, storeName(o.sid) + ' · ' + lei(o.unitNet) + ' · ' + ppuTxt(o.ppu) + ' · ' + fmtD(o.date)) })), v => n2(v)) : gate('Încă nu ai cumpărat alte variante din această categorie.'),
      best && mine && best.pid !== id && best.ppu.v < mine.v ? impact('alternativa „' + (prodOf(best.pid) || {}).name + '” la ' + storeName(best.sid) + ' costă ' + ppuTxt(best.ppu) + ' față de ' + ppuTxt(mine) + ' (' + pct(best.ppu.v / mine.v - 1) + ').') : null));
  }
  g.append(h('div', { class: 'card ' + (canon ? 'c6' : 'c12') }, cardH('Toate cumpărările', list.length + ''), h('div', { class: 'tbl-wrap sm' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Data'), h('th', {}, 'Magazin'), h('th', { class: 'r' }, 'Cant.'), h('th', { class: 'r' }, 'Preț net'), h('th', { class: 'r' }, 'Total'))),
    h('tbody', {}, list.slice().reverse().map(o => h('tr', { class: 'clk', onclick: () => go('bon/' + o.rid) }, h('td', {}, fmtD(o.date)), h('td', {}, storeName(o.sid)), h('td', { class: 'r num' }, String(o.qty).replace('.', ',') + ' ' + o.unit), h('td', { class: 'r num' }, n2(o.unitNet)), h('td', { class: 'r num' }, n2(o.net)))))))));
  // setări produs
  const aliases = Object.keys(S.alias).filter(k => S.alias[k] === id);
  const nameIn = h('input', { class: 'in', value: p.name, onchange: e => { p.name = e.target.value.trim() || p.name; p.updated = Date.now(); save(); render(); } });
  g.append(h('div', { class: 'card c12' }, cardH('Detalii produs', 'Denumiri învățate: ' + aliases.length),
    h('div', { class: 'fgrid' }, h('div', { class: 'fld w2' }, h('label', {}, 'Nume afișat'), nameIn),
      h('div', { class: 'fld' }, h('label', {}, 'Categorie'), h('select', { class: 'sel', onchange: e => { p.cat = e.target.value; p.updated = Date.now(); save(); render(); } }, CATS.map(x => h('option', { value: x.id, selected: p.cat === x.id }, x.em + ' ' + x.l)))),
      h('div', { class: 'fld' }, h('label', {}, 'Tip (produse similare)'), h('select', { class: 'sel', onchange: e => { p.canon = e.target.value; if (CANON_BY[p.canon]) p.cat = CANON_BY[p.canon].cat; p.updated = Date.now(); save(); render(); } }, h('option', { value: '' }, '— fără —'), CANON.map(x => h('option', { value: x.id, selected: p.canon === x.id }, x.name)))),
      h('div', { class: 'fld' }, h('label', {}, 'Gramaj / volum'), h('div', { class: 'row nw' }, h('input', { class: 'in num', type: 'number', step: '0.001', value: p.size ? p.size.q : '', placeholder: 'ex. 0,5', onchange: e => { const v = num(e.target.value); p.size = v ? { q: v, u: (p.size && p.size.u) || (canon ? canon.unit : 'kg') } : null; p.updated = Date.now(); save(); render(); } }),
        h('select', { class: 'sel', onchange: e => { if (p.size) { p.size.u = e.target.value; p.updated = Date.now(); save(); render(); } } }, ['kg', 'l', 'buc'].map(u => h('option', { value: u, selected: p.size && p.size.u === u }, u)))))),
    h('div', { class: 'chips mt' }, aliases.map(k => h('span', { class: 'chip' }, k, aliases.length > 1 ? h('button', { class: 'x', title: 'Dezleagă această denumire (devine produs separat)', onclick: () => { unlinkAlias(k); render(); } }, '×') : null))),
    h('div', { class: 'row mt' }, h('button', { class: 'btn', onclick: () => mergeDialog(p) }, ic('merge'), 'Unifică cu alt produs'), h('button', { class: 'btn', onclick: () => addToList(id) }, ic('cart'), 'Adaugă în coș'))));
  el.append(g);
  return { title: p.name, sub: c.em + ' ' + c.l + (p.size ? ' · ' + String(p.size.q).replace('.', ',') + ' ' + p.size.u : ''), el };
}
function unlinkAlias(k) {
  const old = S.alias[k], np = linkProductFresh(k);
  S.receipts.forEach(r => r.items.forEach(it => { if (it.pid === old && normKey(it.name) === k) { it.pid = np; r.updated = Date.now(); } }));
  gc(); save(); toast('Denumirea a devenit produs separat');
}
function linkProductFresh(k) { delete S.alias[k]; return linkProduct(k); }
function mergeDialog(p) {
  const inp = h('input', { class: 'in', type: 'search', placeholder: 'Caută produsul cu care unifici…' }), box = h('div', { class: 'pick' });
  const draw = () => { const q = fold(inp.value.trim()); const res = q ? Object.values(S.products).filter(x => x.id !== p.id && fold(x.name).includes(q)).slice(0, 12).map(x => ({ p: x })) : similarProducts(p.name, 10, p.id);
    box.replaceChildren(res.length ? res.map(({ p: x }) => h('button', { class: 'pk', onclick: () => { mergeProducts(p.id, x.id); close(); toast('Unificat'); render(); } }, h('b', {}, x.name), h('small', {}, (CAT_BY[x.cat] || CAT_BY.altele).l))) : h('p', { class: 'muted' }, 'Nimic găsit.')); };
  inp.addEventListener('input', draw); const close = dialog('Unifică „' + p.name + '” cu…', h('div', {}, h('p', { class: 'muted small' }, 'Produsul ales va fi absorbit în acesta (istoricul de prețuri se combină).'), inp, box)); draw();
}
