'use strict';
/* ================= Pagini: Panou · Scanare ================= */
const isDemo = () => S.receipts.some(r => r.demo);
function demoBanner() {
  return isDemo() ? h('div', { class: 'banner demo' }, ic('info', 18), h('span', {}, h('b', {}, 'Date DEMO (fictive)'), ' — doar ca să vezi cum arată analizele. Nu sunt prețuri reale.'), h('span', { class: 'sp' }),
    h('button', { class: 'btn sm', onclick: async () => { if (await ask('Ștergi toate bonurile demo? Bonurile tale reale rămân.', 'Șterge demo', true)) { clearDemo(); render(); } } }, ic('trash'), 'Șterge datele demo')) : null;
}
function quickScanBtns(cls = '') {
  return h('div', { class: 'row qs ' + cls },
    h('label', { class: 'btn pri lg' }, ic('camera'), 'Fotografiază bonul', h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: e => { startScan([...e.target.files]); } })),
    h('label', { class: 'btn lg' }, ic('image'), 'Din galerie', h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: e => { startScan([...e.target.files]); } })));
}

/* ---------------- PANOU ---------------- */
function pageHome() {
  const el = h('div', { class: 'page' });
  if (!S.receipts.length) { el.append(onboarding()); return { title: 'Panou', sub: 'Scanează bonuri · compară prețuri · optimizează coșul', el }; }
  el.append(demoBanner());
  const mp = monthPace(), SI = storeIndex(365), basket = typicalBasket(S.period), opt = basket.length ? optimize(basket) : null, infl = personalInflation();
  const trips = tripsPerMonth(S.period), ov = overpay(S.period), nProd = Object.keys(S.products).length;
  const cheapest = SI.enough ? SI.rows.find(r => r.ok) : null, priciest = SI.enough ? SI.rows.filter(r => r.ok).slice(-1)[0] : null;
  const dPrev = mp.prevSame ? (mp.cur - mp.prevSame) / mp.prevSame : null;
  el.append(h('div', { class: 'kpis' },
    kpi('Cheltuit luna aceasta', lei0(mp.cur), dPrev != null ? h('span', {}, deltaBadge(dPrev), ' vs. aceeași perioadă luna trecută') : 'ziua ' + mp.day + ' din ' + mp.dim, {
      tip: tipAttr('Cheltuit luna aceasta', 'Suma totalurilor bonurilor din luna curentă. Comparația e cu zilele 1–' + mp.day + ' ale lunii trecute (' + lei0(mp.prevSame) + ').'),
      impact: 'Ritm: ~' + lei0(mp.pace) + ' până la final de lună' }),
    kpi('Economie posibilă', opt && opt.saving > 0 ? lei0(opt.saving * 1) + '/lună' : '—', opt && opt.best ? 'cu ' + opt.best.combo.map(storeName).join(' + ') : 'scanează bonuri din ≥2 magazine', {
      hot: !!(opt && opt.saving > 0), tip: tipAttr('Economie posibilă pe lună', 'Coșul tău tipic lunar (produse cumpărate recurent în ultimele ' + S.period + ' zile) calculat la ultimele prețuri văzute în fiecare magazin, față de cât ai plătit ultima dată. Max. ' + S.maxStores + ' magazine.'),
      impact: opt && opt.saving > 0 ? '≈ ' + lei0(opt.saving * 12) + ' pe an' : 'apare după primele comparații' }),
    kpi('Cel mai ieftin magazin', cheapest ? storeName(cheapest.sid) : '—', priciest && cheapest && priciest.sid !== cheapest.sid ? storeName(priciest.sid) + ' e cu ' + pct(priciest.idx / 100 - 1, false) + ' mai scump' : 'necesită produse comune', {
      tip: tipAttr('Indicele de preț', 'Mediana raportului de preț pe produse IDENTICE cumpărate în ambele magazine (min. 3 produse comune). Cel mai ieftin = 100.'),
      impact: cheapest && priciest && priciest.sid !== cheapest.sid ? 'La 100 lei cheltuiți la ' + storeName(priciest.sid) + ', ~' + lei0(100 - 100 / (priciest.idx / 100)) + ' rămân în buzunar la ' + storeName(cheapest.sid) : 'date insuficiente' }),
    kpi('Inflația ta', infl.enough ? pct(infl.y12 != null ? infl.y12 : infl.total) : '—', infl.enough ? (infl.y12 != null ? 'ultimele 12 luni' : 'din ' + fmtMonth(infl.months[0].m)) : 'necesită ≥2 luni de bonuri', {
      tip: tipAttr('Inflație personală', 'Indice lanț lunar: aceleași produse, la același magazin, lună de lună, ponderate cu cât cheltui pe ele. Doar luni cu ≥3 produse repetate.'),
      impact: infl.enough ? 'La ' + lei0(mp.prevFull || mp.pace) + '/lună ≈ ' + lei0(Math.abs((mp.prevFull || mp.pace) * (infl.y12 != null ? infl.y12 : infl.total))) + (((infl.y12 != null ? infl.y12 : infl.total) >= 0) ? ' în plus' : ' în minus') + ' față de început' : 'apare din luna a doua' }),
    kpi('Plătit în plus', lei0(ov.tot), 'ultimele ' + S.period + ' zile · ' + ov.items.length + ' produse', {
      tip: tipAttr('Plătit în plus', 'Pentru fiecare produs cumpărat: diferența față de cel mai mic preț văzut pentru ACELAȘI produs în alt magazin (±60 de zile), × cantitatea.'),
      impact: ov.tot > 0 ? '≈ ' + lei0(ov.tot / (S.period / 30.44)) + '/lună recuperabili' : 'nimic de recuperat — bravo' })));

  const hero = h('div', { class: 'card hero-c mt' }, h('div', { class: 'hero-in' },
    h('div', {}, h('div', { class: 'eyebrow' }, greet() + ', Filip'), h('h2', {}, 'Ai un bon nou?'), h('p', { class: 'muted' }, 'Fă o poză — textul se citește direct pe telefon, gratuit. Verifici, salvezi, iar comparațiile se actualizează singure.'), quickScanBtns()),
    h('div', { class: 'hero-stats' }, [['receipt', S.receipts.length, 'bonuri'], ['box', nProd, 'produse'], ['store', Object.keys(S.stores).length, 'magazine'], ['cart', nf1.format(trips), 'drumuri/lună']].map(([i, v, l]) => h('div', {}, ic(i, 18), h('b', {}, v), h('small', {}, l))))));
  el.append(hero);

  const g = h('div', { class: 'grid mt' });
  const months = spendByMonth(12), avg = sum(months.filter(m => m.v), m => m.v) / (months.filter(m => m.v).length || 1);
  g.append(h('div', { class: 'card c8' }, cardH('Cheltuieli pe lună', 'Totalul bonurilor · ultimele 12 luni', h('a', { class: 'btn sm', href: '#/bonuri' }, 'Bonuri')),
    columns(months.map(m => ({ l: fmtMonth(m.k), v: m.v, hot: m.k === monthKey(todayStr()), tip: tipAttr(fmtMonthLong(m.k), lei(m.v) + ' · ' + m.n + ' bonuri') }))),
    impact('media lunilor cu bonuri e ', h('b', {}, lei0(avg)), '; luna asta ești pe ritm de ', h('b', {}, lei0(mp.pace)), mp.pace > avg * 1.08 ? ' — peste medie cu ' + lei0(mp.pace - avg) + '.' : mp.pace < avg * 0.92 ? ' — sub medie cu ' + lei0(avg - mp.pace) + '.' : ' — în linie cu media.')));
  const bySt = spendIn(S.period, o => o.sid);
  g.append(h('div', { class: 'card c4' }, cardH('Pe magazine', 'Ultimele ' + S.period + ' zile'), bySt.length ? donut(bySt.slice(0, 7).map(x => ({ l: storeName(x.k), v: x.v, c: (storeOf(x.k) || {}).color })), lei0(sum(bySt, x => x.v)), 'cheltuit') : gate('Fără bonuri în perioadă'),
    (() => { const groc = bySt.filter(x => (CHAIN_BY[(storeOf(x.k) || {}).chain] || {}).type !== 'fuel'); if (!groc.length || !cheapest) return null; const top = groc[0];
      return impact(storeName(top.k) + ' are ' + pct(top.v / sum(groc, x => x.v), false) + ' din cumpărăturile de magazin' + (top.k !== cheapest.sid ? '; mutarea unei părți din ele la ' + storeName(cheapest.sid) + ' (cel mai ieftin) contează cel mai mult.' : ' și e chiar cel mai ieftin magazin — strategie bună.')); })()));
  const byC = spendIn(S.period, o => o.cat);
  g.append(h('div', { class: 'card c6' }, cardH('Pe categorii', 'Unde se duc banii · ' + S.period + ' zile', h('a', { class: 'btn sm', href: '#/produse' }, 'Produse')),
    byC.length ? bars(byC.slice(0, 8).map(x => ({ l: (CAT_BY[x.k] || CAT_BY.altele).em + ' ' + (CAT_BY[x.k] || CAT_BY.altele).l, v: x.k === 'sgr' ? x.v : x.v, k: x.k })), lei0, x => go('produse?cat=' + x.k)) : gate('Fără date'),
    byC.length ? impact('primele 3 categorii = ' + pct(sum(byC.slice(0, 3), x => x.v) / sum(byC, x => x.v), false) + ' din coș; acolo un preț mai bun cântărește cel mai mult.') : null));
  const ovCard = h('div', { class: 'card c6' }, cardH('Unde ai plătit prea mult', 'Același produs, mai ieftin în alt magazin', h('a', { class: 'btn sm', href: '#/compara' }, 'Comparator')));
  if (ov.items.length) {
    ovCard.append(h('div', { class: 'tl' }, ov.items.slice(0, 6).map(x => { const p = prodOf(x.pid); return h('a', { class: 'ti', href: '#/produs/' + x.pid, style: { '--c': 'var(--bad)' } }, h('div', { class: 'nm' }, p ? p.name : '?', h('div', { class: 'sub' }, 'plătit ' + lei(x.paid) + ' la ' + storeName(x.paidSid) + ' · ' + storeName(x.best.sid) + ': ' + lei(x.best.unitNet))), h('div', { class: 'meta' }, h('b', { class: 'neg' }, '+' + lei(x.over)), h('span', {}, x.n + '×'))); })));
    ovCard.append(impact('cumpărând aceste produse unde sunt mai ieftine recuperezi ', h('b', {}, lei0(ov.tot)), ' la fiecare ' + S.period + ' zile.'));
  } else ovCard.append(gate('Încă nimic: apare când același produs e cumpărat în cel puțin două magazine.'));
  g.append(ovCard);
  const moves = priceMoves(365).filter(m => Math.abs(m.d) >= 0.03), up = moves.slice(0, 5), dn = moves.slice().reverse().filter(m => m.d < 0).slice(0, 3);
  g.append(h('div', { class: 'card c6' }, cardH('Alerte de preț', 'Același produs, același magazin — prima vs. ultima cumpărare', h('a', { class: 'btn sm', href: '#/evolutie' }, 'Evoluție')),
    moves.length ? h('div', { class: 'tl' }, [...up, ...dn].map(m => { const p = prodOf(m.pid); return h('a', { class: 'ti', href: '#/produs/' + m.pid, style: { '--c': m.d > 0 ? 'var(--bad)' : 'var(--good)' } }, h('div', { class: 'nm' }, p ? p.name : '?', h('div', { class: 'sub' }, storeName(m.sid) + ' · ' + lei(m.a.unitNet) + ' (' + fmtDs(m.a.date) + ') → ' + lei(m.b.unitNet) + ' (' + fmtDs(m.b.date) + ')')), h('div', { class: 'meta' }, deltaBadge(m.d))); })) : gate('Apare după ce cumperi același produs de două ori în același magazin.'),
    up.length ? impact('cea mai mare scumpire: ' + (prodOf(up[0].pid) || {}).name + ' ' + pct(up[0].d) + ' la ' + storeName(up[0].sid) + ' — merită verificat în alt magazin.') : null));
  g.append(h('div', { class: 'card c6' }, cardH('Ultimele bonuri', '', h('a', { class: 'btn sm', href: '#/bonuri' }, 'Toate')), h('div', { class: 'tl' }, S.receipts.slice(0, 6).map(receiptRow))));
  el.append(g);
  return { title: 'Panou', sub: S.receipts.length + ' bonuri · ' + fmtLong(todayStr()), el };
}
const greet = () => { const hr = new Date().getHours(); return hr < 11 ? 'Bună dimineața' : hr < 18 ? 'Bună ziua' : 'Bună seara'; };
function receiptRow(r) {
  const st = storeOf(r.storeId);
  return h('a', { class: 'ti rrow', href: '#/bon/' + r.id, style: { '--c': st ? st.color : 'var(--accent)' } }, storeDot(st), h('div', { class: 'nm' }, storeName(r.storeId), h('div', { class: 'sub' }, fmtD(r.date) + (r.time ? ' · ' + r.time : '') + ' · ' + r.items.length + ' produse' + (r.demo ? ' · demo' : ''))), h('div', { class: 'meta' }, h('b', {}, lei(r.total)), r.conf != null ? h('span', {}, 'încredere ' + r.conf + '%') : null));
}
function onboarding() {
  return h('div', { class: 'onb' },
    h('div', { class: 'card hero-c onb-hero' }, h('div', { class: 'eyebrow' }, greet() + ', Filip'), h('h2', {}, 'Bonurile tale, transformate în decizii de cumpărare'),
      h('p', { class: 'muted' }, 'Fotografiezi bonul fiscal → aplicația citește magazinul, data și fiecare produs cu prețul lui → vezi unde e mai ieftin același produs, cum evoluează prețurile și care e combinația de magazine care îți dă cel mai mic cost pe lună.'), quickScanBtns(),
      h('div', { class: 'row', style: { marginTop: '10px' } }, h('a', { class: 'btn ghost', href: '#/scan?mod=text' }, ic('text'), 'Lipește textul bonului'), h('a', { class: 'btn ghost', href: '#/scan?mod=manual' }, ic('edit'), 'Introdu manual'),
        h('button', { class: 'btn ghost', onclick: () => { loadDemo(); render(); toast('Am încărcat date demo (fictive). Le poți șterge oricând.'); } }, ic('play'), 'Vezi cu date demo'))),
    h('div', { class: 'grid mt' }, [
      ['camera', '1 · Scanezi', 'OCR pe telefon cu Tesseract (gratuit, offline după prima folosire) sau AI (Claude / Gemini) cu cheia ta, pentru bonuri șifonate.'],
      ['check', '2 · Verifici', 'Suma produselor trebuie să dea TOTALUL de pe bon — controlul e automat; liniile suspecte sunt marcate.'],
      ['scale', '3 · Compari', 'Același produs între magazine, produse similare la preț pe kg/litru, aceleași produse lună de lună.'],
      ['target', '4 · Optimizezi', 'Coșul tău lunar tipic, calculat în fiecare magazin; cea mai ieftină combinație de 1–3 magazine și cât economisești pe an.']
    ].map(([i, t, d]) => h('div', { class: 'card c3 step' }, h('div', { class: 'st-ic' }, ic(i, 20)), h('h3', {}, t), h('p', { class: 'muted' }, d)))));
}

/* ---------------- SCANARE ---------------- */
const SCAN = { files: [], stage: 'pick', prog: 0, msg: '', draft: null, mode: '' };
function startScan(files) { files = files.filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)); if (!files.length) return; SCAN.files = files.map(f => ({ file: f, rot: 0, url: URL.createObjectURL(f) })); SCAN.stage = 'pick'; SCAN.draft = null; SCAN.mode = ''; if (parseRoute().name === 'scan') render(); else go('scan'); }
function pageScan(arg, q) {
  const el = h('div', { class: 'page scan' });
  if (q && q.get('mod') && !SCAN.draft) { const m = q.get('mod'); if (m === 'manual') { SCAN.draft = blankDraft(); SCAN.stage = 'review'; } else if (m === 'text') { SCAN.stage = 'text'; } history.replaceState(null, '', '#/scan'); }
  const steps = h('div', { class: 'steps' }, [['pick', 'Poză'], ['work', 'Citire'], ['review', 'Verificare']].map(([k, l], i) => h('div', { class: 'stp' + (SCAN.stage === k || (SCAN.stage === 'text' && k === 'pick') ? ' on' : '') + (['work', 'review'].indexOf(SCAN.stage) > i - 1 && SCAN.stage !== k && i < ['pick', 'work', 'review'].indexOf(SCAN.stage) ? ' done' : '') }, h('b', {}, i + 1), l)));
  el.append(steps);
  if (SCAN.stage === 'review' && SCAN.draft) { el.append(reviewUI()); return { title: 'Verifică bonul', sub: 'Corectează ce e nevoie, apoi salvează', el }; }
  if (SCAN.stage === 'work') { el.append(workUI()); return { title: 'Citesc bonul…', sub: '', el }; }
  if (SCAN.stage === 'text') { el.append(textUI()); return { title: 'Lipește textul bonului', sub: '', el }; }
  // alegere poze
  const drop = h('div', { class: 'card drop' }, h('div', { class: 'drop-in' }, ic('receipt', 38), h('h2', {}, 'Fotografiază bonul fiscal'), h('p', { class: 'muted' }, 'Bon întins, lumină bună, tot bonul în cadru. Pentru bonuri lungi adaugă mai multe poze, de sus în jos.'), quickScanBtns('center'),
    h('p', { class: 'dim small' }, 'Pe calculator: trage pozele aici sau lipește cu Ctrl+V.'),
    h('div', { class: 'tips' }, [['☝️', 'Poza de sus, nu din unghi'], ['📏', 'Bonul întins, tot în cadru'], ['💡', 'Lumină uniformă, fără umbre'], ['🧾', 'Bon lung? 2–3 poze, de sus în jos']].map(([e, t]) => h('span', {}, e, ' ', t)))));
  ['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); if (ev === 'drop') startScan([...e.dataTransfer.files]); }));
  el.append(drop);
  if (SCAN.files.length) {
    el.append(h('div', { class: 'card mt' }, cardH('Pozele bonului', SCAN.files.length + (SCAN.files.length === 1 ? ' poză' : ' poze') + ' · în ordinea de sus în jos'),
      h('div', { class: 'thumbs' }, SCAN.files.map((f, i) => h('div', { class: 'thm' }, h('img', { src: f.url, alt: 'poza ' + (i + 1), style: { transform: 'rotate(' + f.rot + 'deg)' } }),
        h('div', { class: 'thm-a' }, h('button', { class: 'ib', 'aria-label': 'Rotește', title: 'Rotește 90°', onclick: () => { f.rot = (f.rot + 90) % 360; render(); } }, ic('rotate')), h('button', { class: 'ib', 'aria-label': 'Elimină', onclick: () => { SCAN.files.splice(i, 1); render(); } }, ic('x')))))),
      h('div', { class: 'eng' }, h('span', { class: 'up' }, 'Metodă de citire'), h('div', { class: 'seg' }, [['ocr', 'Pe dispozitiv · gratuit'], ['ai', 'AI · mai precis']].map(([k, l]) => h('button', { class: S.engine === k ? 'on' : '', onclick: () => { S.engine = k; save({ noSync: true }); render(); } }, l))),
        S.engine === 'ai' && !(SEC.anthropicKey || SEC.geminiKey) ? h('span', { class: 'warn-t' }, ic('alert', 14), ' Lipsește cheia API — ', h('a', { href: '#/setari' }, 'adaug-o în Setări')) : null,
        h('label', { class: 'tgl-l' }, h('input', { type: 'checkbox', class: 'ck', checked: S.thresh, onchange: e => { S.thresh = e.target.checked; save({ noSync: true }); } }), 'Curăță umbrele (recomandat)')),
      h('div', { class: 'row mt' }, h('button', { class: 'btn pri lg', onclick: () => runScan() }, ic('spark'), 'Citește bonul'), h('button', { class: 'btn ghost', onclick: () => { SCAN.files = []; render(); } }, 'Renunță'))));
  }
  el.append(h('div', { class: 'grid mt' },
    h('div', { class: 'card c6 alt' }, h('h3', {}, ic('text', 18), ' Ai deja textul?'), h('p', { class: 'muted' }, 'Sfat: Google Lens / Live Text pe iPhone citesc foarte bine bonurile. Copiază textul și lipește-l aici.'), h('a', { class: 'btn', href: '#/scan?mod=text' }, 'Lipește text')),
    h('div', { class: 'card c6 alt' }, h('h3', {}, ic('edit', 18), ' Fără poză?'), h('p', { class: 'muted' }, 'Introdu bonul de mână — util pentru piață, chioșc sau bonuri pierdute.'), h('a', { class: 'btn', href: '#/scan?mod=manual' }, 'Introdu manual'))));
  return { title: 'Scanează bon', sub: 'Poză → text → produse cu prețuri', el };
}
function blankDraft() { return { store: { chain: '', name: '', cif: '', address: '' }, date: todayStr(), time: '', total: 0, payment: 'card', items: [{ id: uid('i'), name: '', qty: 1, unit: 'buc', up: 0, total: 0, disc: 0 }], src: 'manual', conf: null, warnings: [], lines: [] }; }
function textUI() {
  const ta = h('textarea', { class: 'ta mono', rows: 16, placeholder: 'LIDL DISCOUNT SRL\nCIF: RO...\nLapte 1L        5,99 B\n...\nTOTAL          123,45' });
  return h('div', { class: 'card' }, cardH('Textul bonului', 'Un rând de bon pe un rând de text'), ta,
    h('div', { class: 'row mt' }, h('button', { class: 'btn pri', onclick: () => { if (!ta.value.trim()) return toast('Lipește textul întâi'); SCAN.draft = Object.assign(parseReceiptText(ta.value), { src: 'text' }); SCAN.stage = 'review'; render(); } }, ic('spark'), 'Interpretează'), h('button', { class: 'btn ghost', onclick: () => { SCAN.stage = 'pick'; render(); } }, 'Înapoi')));
}
function workUI() {
  return h('div', { class: 'card work' }, h('div', { class: 'spin' }), h('h2', { id: 'w-msg' }, SCAN.msg || 'Pregătesc imaginea…'), h('div', { class: 'pbar big' }, h('i', { id: 'w-bar', style: { width: (SCAN.prog * 100) + '%' } })),
    h('p', { class: 'muted small', id: 'w-sub' }, S.engine === 'ai' ? 'Trimit poza la AI cu cheia ta…' : 'Prima dată se descarcă modelul de limbă română (~3 MB); apoi merge și offline.'), h('div', { class: 'prevs', id: 'w-prev' }));
}
const setWork = (msg, prog, sub) => { SCAN.msg = msg; if (prog != null) SCAN.prog = prog; const m = $('#w-msg'), b = $('#w-bar'), s = $('#w-sub'); if (m) m.textContent = msg; if (b) b.style.width = (SCAN.prog * 100) + '%'; if (s && sub) s.textContent = sub; };
async function runScan(force) {
  if (!SCAN.files.length) return; const engine = typeof force === 'string' ? force : S.engine;
  SCAN.stage = 'work'; SCAN.prog = 0; render();
  try {
    let draft;
    if (engine === 'ai') {
      setWork('Pregătesc pozele…', 0.1);
      const blobs = []; for (const f of SCAN.files) blobs.push(await canvasBlob(autoFix(await prepImage(f.file, f.rot), { width: 1500 }).canvas, 0.85));
      setWork('AI-ul citește bonul…', 0.45, 'Poate dura 5–20 de secunde.');
      draft = await aiExtract(blobs); draft.src = 'ai';
    } else {
      const texts = []; let confs = [];
      for (let i = 0; i < SCAN.files.length; i++) {
        const f = SCAN.files[i], base = i / SCAN.files.length, span = 1 / SCAN.files.length;
        setWork('Pregătesc poza ' + (i + 1) + '…', base + span * 0.05);
        setWork('Îndrept și decupez bonul…', base + span * 0.08);
        const fx = autoFix(await prepImage(f.file, f.rot)), c = fx.canvas; if (S.thresh) binarize(c);
        const pv = $('#w-prev'); if (pv) pv.append(h('img', { src: c.toDataURL('image/jpeg', 0.5), alt: '' }));
        const r = await ocrCanvas(c, m => {
          if (m.status === 'recognizing text') setWork('Citesc textul' + (SCAN.files.length > 1 ? ' (poza ' + (i + 1) + ')' : '') + '… ' + Math.round(m.progress * 100) + '%', base + span * (0.2 + m.progress * 0.78));
          else if (/load|init/i.test(m.status)) setWork('Pregătesc OCR: ' + m.status.replace('loading', 'încarc').replace('initializing', 'inițializez').replace('language traineddata', 'modelul ron') + (m.progress ? ' ' + Math.round(m.progress * 100) + '%' : ''), base + span * 0.1 * (m.progress || 0));
        });
        texts.push(r.text); confs.push(r.conf);
      }
      setWork('Interpretez produsele…', 0.99);
      draft = parseReceiptText(texts.join('\n')); draft.src = 'ocr'; draft.ocrConf = Math.round(sum(confs) / confs.length);
    }
    draft.files = SCAN.files.slice(); SCAN.draft = draft; SCAN.stage = 'review'; render();
  } catch (e) { console.error(e); SCAN.stage = 'pick'; render(); toast('Eroare: ' + e.message, null, 7000); }
}

/* ---- verificare & corectare ---- */
function reviewUI() {
  const d = SCAN.draft; d.items.forEach(it => { if (!it.id) it.id = uid('i'); if (it.pid === undefined) it.pid = suggestPid(it.name) || null; if (it.disc == null) it.disc = 0; });
  const wrap = h('div', { class: 'review' }), chk = h('div', { class: 'chk' }), list = h('div', { class: 'ilist' });
  const known = Object.values(S.stores).sort((a, b) => a.name.localeCompare(b.name)), chains = CHAINS.filter(c => !S.stores[c.id]);
  const learned = d.store.id ? null : learnedStore(d.store.address);
  let storeVal = d.store.id || learned || d.store.chain && (S.stores[d.store.chain] ? d.store.chain : 'c:' + d.store.chain) || (known.find(s => (s.cifs || []).includes(d.store.cif)) || {}).id || (d.store.name ? 'new' : '');
  const newName = h('input', { class: 'in', placeholder: 'Numele magazinului', value: d.store.name || '', oninput: e => { d.store.name = e.target.value; } });
  const stSel = h('select', { class: 'sel', onchange: e => { storeVal = e.target.value; apply(); newName.parentNode.style.display = storeVal === 'new' ? '' : 'none'; } },
    h('option', { value: '' }, '— alege —'), known.length ? h('optgroup', { label: 'Magazinele tale' }, known.map(s => h('option', { value: s.id, selected: storeVal === s.id }, s.name))) : null,
    h('optgroup', { label: 'Lanțuri' }, chains.map(c => h('option', { value: 'c:' + c.id, selected: storeVal === 'c:' + c.id }, c.name))), h('option', { value: 'new', selected: storeVal === 'new' }, 'Alt magazin…'));
  const apply = () => { if (storeVal.startsWith('c:')) { d.store.chain = storeVal.slice(2); d.store.name = CHAIN_BY[d.store.chain].name; } else if (storeVal && storeVal !== 'new') { const s = S.stores[storeVal]; d.store.chain = s.chain || ''; d.store.name = s.name; d.store.id = s.id; } else { d.store.chain = ''; d.store.id = ''; } };
  apply();
  const fld = (l, inp, cls) => h('div', { class: 'fld ' + (cls || '') }, h('label', {}, l), inp);
  const totalIn = h('input', { class: 'in num', type: 'number', step: '0.01', inputmode: 'decimal', value: d.total || '', oninput: e => { d.total = num(e.target.value) || 0; check(); } });
  wrap.append(h('div', { class: 'card' }, cardH('Bonul', (d.src === 'ai' ? 'Citit cu AI' + (d.model ? ' (' + d.model + ')' : '') : d.src === 'ocr' ? 'Citit pe dispozitiv' + (d.ocrConf ? ' · claritate OCR ' + d.ocrConf + '%' : '') : d.src === 'text' ? 'Din text lipit' : 'Introducere manuală') + (d.conf != null ? ' · încredere interpretare ' + d.conf + '%' : '')),
    h('div', { class: 'fgrid rv' }, fld('Magazin', stSel, 'w2'), h('div', { class: 'fld w2', style: { display: storeVal === 'new' ? '' : 'none' } }, h('label', {}, 'Nume magazin nou'), newName),
      fld('Data', h('input', { class: 'in', type: 'date', value: d.date || '', onchange: e => { d.date = e.target.value; } })), fld('Ora', h('input', { class: 'in', type: 'time', value: d.time || '', onchange: e => { d.time = e.target.value; } })),
      fld('Total bon (lei)', totalIn), fld('Plată', h('select', { class: 'sel', onchange: e => { d.payment = e.target.value; } }, [['card', 'Card'], ['numerar', 'Numerar'], ['mixt', 'Mixt'], ['', '—']].map(([v, l]) => h('option', { value: v, selected: d.payment === v }, l)))),
      fld('CIF', h('input', { class: 'in', value: d.store.cif || '', placeholder: 'RO…', oninput: e => { d.store.cif = e.target.value.trim().toUpperCase(); } }))),
    d.warnings && d.warnings.length ? h('ul', { class: 'warns' }, d.warnings.map(w => h('li', {}, ic('alert', 14), w))) : null, chk, hardBanner(d)));
  const catOpts = CATS.map(c => [c.id, c.em + ' ' + c.l]);
  const drawList = () => {
    list.replaceChildren(d.items.map((it, idx) => {
      const p = it.pid ? prodOf(it.pid) : null, canon = canonOf(it.name), cat = it.cat || (p ? p.cat : (CANON_BY[canon] || {}).cat) || 'altele';
      const recalc = () => { it.total = round2((+it.qty || 0) * (+it.up || 0)); totIn.value = it.total; check(); };
      const totIn = h('input', { class: 'in num', type: 'number', step: '0.01', inputmode: 'decimal', value: it.total, oninput: e => { it.total = num(e.target.value) || 0; check(); } });
      const nameIn = h('input', { class: 'in nm', value: it.name, placeholder: 'Denumire produs', onchange: e => { it.name = e.target.value; it.pid = suggestPid(it.name) || null; drawList(); check(); } });
      const al = alertFor(it, d);
      return h('div', { class: 'irow' + (it.flag ? ' flag' : '') },
        h('div', { class: 'ir-n' }, h('span', { class: 'ir-i' }, idx + 1), nameIn),
        h('div', { class: 'ir-f' },
          h('label', {}, h('small', {}, 'Cant.'), h('input', { class: 'in num', type: 'number', step: '0.001', inputmode: 'decimal', value: it.qty, oninput: e => { it.qty = num(e.target.value) || 0; recalc(); } })),
          h('label', {}, h('small', {}, 'U.M.'), h('select', { class: 'sel', onchange: e => { it.unit = e.target.value; } }, ['buc', 'kg', 'l'].map(u => h('option', { value: u, selected: it.unit === u }, u)))),
          h('label', {}, h('small', {}, 'Preț unitar'), h('input', { class: 'in num', type: 'number', step: '0.01', inputmode: 'decimal', value: it.up, oninput: e => { it.up = num(e.target.value) || 0; recalc(); } })),
          h('label', {}, h('small', {}, 'Total'), totIn),
          h('label', {}, h('small', {}, 'Reducere'), h('input', { class: 'in num', type: 'number', step: '0.01', inputmode: 'decimal', value: it.disc || '', placeholder: '0', oninput: e => { it.disc = -Math.abs(num(e.target.value) || 0); check(); } })),
          h('label', { class: 'w-cat' }, h('small', {}, 'Categorie'), h('select', { class: 'sel', onchange: e => { it.cat = e.target.value; it.catEdited = true; } }, catOpts.map(([v, l]) => h('option', { value: v, selected: cat === v }, l)))),
          h('button', { class: 'ib', 'aria-label': 'Șterge rândul', title: 'Șterge rândul', onclick: () => { d.items.splice(idx, 1); drawList(); check(); } }, ic('trash'))),
        h('div', { class: 'ir-p' }, ic('link', 13), p ? h('span', {}, 'Produs: ', h('b', {}, p.name)) : h('span', { class: 'muted' }, 'Produs nou' + (canon ? ' · similar cu „' + CANON_BY[canon].name + '”' : '')),
          h('button', { class: 'lnk', onclick: () => pickProductDialog(it, () => { drawList(); }) }, p ? 'schimbă' : 'leagă de un produs existent'),
          it.flag ? badge(it.flag, 'var(--warn)') : null, al));
    }));
  };
  const check = () => {
    const s = round2(sum(d.items, it => (+it.total || 0) + (+it.disc || 0))), diff = round2((+d.total || 0) - s), ok = Math.abs(diff) <= 0.05;
    chk.className = 'chk ' + (ok ? 'ok' : 'bad');
    chk.replaceChildren(ic(ok ? 'check' : 'alert', 18), h('span', {}, 'Suma produselor ', h('b', {}, lei(s)), ok ? ' = totalul bonului ✓' : [' · totalul bonului ' + lei(d.total) + ' · diferență ', h('b', {}, lei(diff))]),
      ok ? null : h('button', { class: 'btn sm', onclick: () => { d.total = s; totalIn.value = s; check(); } }, 'Folosește suma ca total'));
  };
  wrap.append(h('div', { class: 'card mt' }, cardH('Produse', d.items.length + ' rânduri · corectează denumirea, cantitatea sau prețul unde e nevoie'), list,
    h('div', { class: 'row mt' }, h('button', { class: 'btn', onclick: () => { d.items.push({ id: uid('i'), name: '', qty: 1, unit: 'buc', up: 0, total: 0, disc: 0, pid: null }); drawList(); check(); } }, ic('plus'), 'Adaugă rând'))));
  if (d.lines && d.lines.length) wrap.append(h('details', { class: 'card mt raw' }, h('summary', {}, 'Textul citit de pe bon (' + d.lines.length + ' rânduri)'), h('pre', {}, d.lines.join('\n')),
    h('button', { class: 'btn sm', onclick: () => { const ta = h('textarea', { class: 'ta mono', rows: 14 }); ta.value = d.lines.join('\n'); dialog('Corectează textul și reinterpretează', ta, close => [h('button', { class: 'btn ghost', onclick: close }, 'Anulează'), h('button', { class: 'btn pri', onclick: () => { const files = d.files; SCAN.draft = Object.assign(parseReceiptText(ta.value), { src: d.src, files }); close(); render(); } }, 'Reinterpretează')]); } }, ic('edit'), 'Corectează textul')));
  wrap.append(h('div', { class: 'savebar' }, h('button', { class: 'btn ghost', onclick: async () => { if (await ask('Renunți la acest bon?', 'Renunță')) { SCAN.draft = null; SCAN.files = []; SCAN.stage = 'pick'; render(); } } }, 'Renunță'), h('span', { class: 'sp' }),
    h('button', { class: 'btn pri lg', onclick: async () => {
      if (!d.store.name && !d.store.chain) return toast('Alege magazinul');
      if (!d.items.some(it => it.name)) return toast('Adaugă cel puțin un produs');
      const r = saveReceipt(Object.assign({}, d, { img: d.img || (S.keepImg && d.files && d.files.length > 0) }), d.editId);
      if (S.keepImg && d.files && d.files.length) { const blobs = []; for (const f of d.files) { try { blobs.push(await compressForStore(f.file, f.rot)); } catch (e) { } } if (blobs.length) IDB.put(r.id, blobs); }
      SCAN.draft = null; SCAN.files = []; SCAN.stage = 'pick'; go('bon/' + r.id + '?nou=1');
    } }, ic('check'), 'Salvează bonul')));
  drawList(); check();
  return wrap;
}
function hardBanner(d) {
  const flagged = d.items.filter(it => it.flag).length, hard = d.src === 'ocr' && (d.conf < 75 || Math.abs(d.diff || 0) > 0.05 || flagged > d.items.length * 0.3 || (d.ocrConf || 100) < 60);
  if (!hard) return null;
  const hasKey = !!(SEC.anthropicKey || SEC.geminiKey);
  return h('div', { class: 'hardb' }, ic('camera', 18), h('div', { class: 'grow' }, h('b', {}, 'Bon greu de citit pe dispozitiv'), h('p', {}, 'Cele mai bune rezultate: bonul întins pe o suprafață închisă la culoare, poza de sus (nu din unghi), tot bonul în cadru, fără umbre. Pentru poze din unghi sau bonuri șifonate, AI-ul citește mult mai sigur.')),
    h('div', { class: 'row' }, d.files && d.files.length && hasKey ? h('button', { class: 'btn pri', onclick: () => { SCAN.files = d.files; runScan('ai'); } }, ic('spark'), 'Citește cu AI') : h('a', { class: 'btn', href: '#/setari' }, ic('key'), 'Activează AI'),
      h('button', { class: 'btn ghost', onclick: () => { SCAN.draft = null; SCAN.stage = 'pick'; render(); } }, ic('camera'), 'Refă poza')));
}
function alertFor(it, d) {
  if (!it.pid) return null;
  const sid = d.store.id || d.store.chain || ''; if (!sid) return null;
  const tmp = { id: '_draft', storeId: sid, date: d.date || todayStr(), items: [Object.assign({}, it, { total: +it.total || 0, disc: +it.disc || 0 })] }, a = itemAlerts(tmp)[it.id];
  if (!a) return null;
  return h('span', { class: 'al' }, a.d != null && Math.abs(a.d) >= 0.01 ? h('span', { 'data-tip': tipAttr('Față de ultima dată aici', lei(a.prev.unitNet) + ' pe ' + fmtD(a.prev.date)) }, deltaBadge(a.d)) : null,
    a.cheap ? h('span', { 'data-tip': tipAttr('Mai ieftin în altă parte', storeName(a.cheap.sid) + ': ' + lei(a.cheap.unitNet) + ' pe ' + fmtD(a.cheap.date)) }, badge(storeName(a.cheap.sid) + ' −' + lei(a.save), 'var(--info)')) : null);
}
function pickProductDialog(it, done) {
  const box = h('div', { class: 'pick' }), inp = h('input', { class: 'in', type: 'search', placeholder: 'Caută produs…', value: '' });
  const draw = () => {
    const q = fold(inp.value.trim()); let res;
    if (q) res = Object.values(S.products).filter(p => fold(p.name).includes(q)).slice(0, 12).map(p => ({ p }));
    else res = similarProducts(it.name, 10);
    box.replaceChildren(res.length ? res.map(({ p, s }) => { const st = priceStats(p.id); return h('button', { class: 'pk', onclick: () => { it.pid = p.id; close(); done(); } }, h('b', {}, p.name), h('small', {}, (CAT_BY[p.cat] || CAT_BY.altele).l + (st ? ' · ' + st.n + ' cumpărări · ultim ' + lei(st.last.unitNet) + ' la ' + storeName(st.last.sid) : '') + (s ? ' · potrivire ' + Math.round(Math.min(1, s) * 100) + '%' : ''))); }) : h('p', { class: 'muted' }, 'Niciun produs găsit.'),
      h('button', { class: 'pk new', onclick: () => { it.pid = null; close(); done(); } }, h('b', {}, '＋ Produs nou'), h('small', {}, 'Creează un produs separat din „' + it.name + '”')));
  };
  inp.addEventListener('input', draw);
  const close = dialog('Leagă „' + it.name + '” de un produs', h('div', {}, h('p', { class: 'muted small' }, 'Leagă denumiri diferite ale aceluiași produs (ex. „LAPTE ZUZU 1,5% 1L” la Kaufland și „Lapte Zuzu 1.5% 1L” la Carrefour) ca să fie comparate direct. Aplicația ține minte legătura.'), inp, box));
  draw(); setTimeout(() => inp.focus(), 50);
}
