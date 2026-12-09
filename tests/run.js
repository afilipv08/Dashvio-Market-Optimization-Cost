// Teste pentru motorul de parsare: node tests/run.js DIR  (DIR conține *.txt, *.ocr.txt și expected.json din make_receipts.py)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', 'src', 'js');
const ctx = { console, module: undefined }; vm.createContext(ctx);
for (const f of ['05-catalog.js', '10-parse.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^'use strict';/, ''), ctx, { filename: f });
const P = vm.runInContext('({ parseReceiptText, detectSize, canonOf, normKey, similarity, ppu })', ctx);
const dir = process.argv[2] || '/tmp/receipts';
const exp = JSON.parse(fs.readFileSync(path.join(dir, 'expected.json'), 'utf8'));
let fail = 0;
const check = (cond, msg) => { if (!cond) { fail++; console.log('   ✗ ' + msg); } };
for (const [name, e] of Object.entries(exp)) {
  for (const kind of ['txt', 'ocr.txt']) {
    const f = path.join(dir, name + '.' + kind); if (!fs.existsSync(f)) continue;
    const r = P.parseReceiptText(fs.readFileSync(f, 'utf8'));
    console.log(`\n== ${name} [${kind}] magazin=${r.store.name}/${r.store.chain} cif=${r.store.cif} data=${r.date} ${r.time} total=${r.total} sumă=${r.sum} dif=${r.diff} plată=${r.payment} încredere=${r.conf}%`);
    r.items.forEach(it => { const c = P.canonOf(it.name), s = P.detectSize(it.name); console.log(`   · ${it.name.padEnd(30)} ${String(it.qty).padStart(6)} ${it.unit.padEnd(3)} × ${String(it.up).padStart(6)} = ${String(it.total).padStart(7)} ${it.vat || ' '} ${it.disc ? 'red ' + it.disc : ''} → ${c || '?'} ${s ? s.q + s.u : ''} ${it.flag || ''}`); });
    r.warnings.forEach(w => console.log('   ! ' + w));
    check(r.store.chain === e.chain, 'lanț ' + r.store.chain + ' ≠ ' + e.chain);
    check(Math.abs(r.total - e.total) < 0.01, 'total ' + r.total + ' ≠ ' + e.total);
    check(r.date === e.date, 'dată ' + r.date + ' ≠ ' + e.date);
    if (kind === 'txt' || kind === 'ocr.txt' && e.strict) { check(r.items.length === e.n, 'produse ' + r.items.length + ' ≠ ' + e.n); check(Math.abs(r.diff) < 0.01, 'diferență ' + r.diff); }
  }
}
// unități
const sz = [['LAPTE ZUZU 3,5% 1L', 1, 'l'], ['IAURT 140G', 0.14, 'kg'], ['APA 6X0,5L', 3, 'l'], ['OUA M 10BUC', 10, 'buc'], ['BERE URSUS 0,5L', 0.5, 'l'], ['CAFEA 500 G', 0.5, 'kg'], ['DETERGENT 2,5L', 2.5, 'l'], ['CIOCOLATA 4X100G', 0.4, 'kg']];
sz.forEach(([n, q, u]) => { const s = P.detectSize(n); check(s && Math.abs(s.q - q) < 1e-6 && s.u === u, 'gramaj ' + n + ' → ' + JSON.stringify(s)); });
const cn = [['Lapte UHT 3,5% 1L', 'lapte'], ['PIEPT PUI CAROLI', 'piept-pui'], ['Garantie SGR', 'sgr'], ['APA PLATA 0,5L', 'apa-plata'], ['Apa minerala 2L', 'apa-minerala'], ['MAXXMOTION DIESEL', 'motorina'], ['HARTIE IGIENICA ZEWA 10 ROLE', 'hartie-igienica'], ['ULEI FLOAREA SOARELUI 1L', 'ulei'], ['ROSII CHERRY 250G', 'rosii'], ['Ciocolata Milka 100g', 'ciocolata'], ['LAPTE PRAF APTAMIL 800G', 'lapte-praf'], ['BRANZA TELEMEA VACA', 'telemea'], ['TELEMEA DE VACA', 'telemea']];
cn.forEach(([n, c]) => check(P.canonOf(n) === c, 'categorie ' + n + ' → ' + P.canonOf(n) + ' (așteptat ' + c + ')'));
check(P.similarity('LAPTE ZUZU 1,5% 1L', 'Lapte Zuzu 1.5% 1 L') > 0.8, 'similaritate lapte');
check(P.similarity('LAPTE ZUZU 1,5% 1L', 'CAFEA JACOBS 500G') < 0.3, 'similaritate diferită');
console.log(fail ? `\n${fail} verificări picate` : '\nToate verificările au trecut ✓'); process.exit(fail ? 1 : 0);
