'use strict';
/* ================= Recunoaștere: pregătirea pozei · OCR pe dispozitiv (Tesseract.js) · AI (Claude / Gemini) ================= */
const TESS_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@7/dist/tesseract.min.js';

/* fotografia → canvas orientat corect, scalat pentru OCR (lățime 1100–2000 px) */
async function loadBitmap(file) {
  if (window.createImageBitmap) { try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { } }
  return await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Imagine ilizibilă')); im.src = URL.createObjectURL(file); });
}
async function prepImage(file, rot = 0, opts = {}) {
  const bmp = await loadBitmap(file);
  let w = bmp.width, hgt = bmp.height; const swap = rot % 180 !== 0;
  const target = opts.maxW || 2000, minW = 1100, srcW = swap ? hgt : w;
  let sc = srcW > target ? target / srcW : srcW < minW ? Math.min(2, minW / srcW) : 1;
  const maxPx = 14e6; if ((w * hgt * sc * sc) > maxPx) sc = Math.sqrt(maxPx / (w * hgt));
  const cw = Math.round((swap ? hgt : w) * sc), ch = Math.round((swap ? w : hgt) * sc);
  const c = h('canvas', { width: cw, height: ch }), x = c.getContext('2d', { willReadFrequently: true });
  x.translate(cw / 2, ch / 2); x.rotate(rot * Math.PI / 180); x.drawImage(bmp, -w * sc / 2, -hgt * sc / 2, w * sc, hgt * sc); x.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}
/* tonuri de gri + prag adaptiv Bradley (scoate umbrele de pe bon) */
function binarize(canvas, strength = 0.15) {
  const w = canvas.width, hh = canvas.height, x = canvas.getContext('2d', { willReadFrequently: true }), img = x.getImageData(0, 0, w, hh), d = img.data;
  const g = new Uint8ClampedArray(w * hh);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) g[j] = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
  const I = new Float64Array((w + 1) * (hh + 1));
  for (let yy = 1; yy <= hh; yy++) { let row = 0; for (let xx = 1; xx <= w; xx++) { row += g[(yy - 1) * w + xx - 1]; I[yy * (w + 1) + xx] = I[(yy - 1) * (w + 1) + xx] + row; } }
  const s = Math.max(15, Math.round(w / 14)) >> 1;
  for (let yy = 0; yy < hh; yy++) {
    const y1 = Math.max(0, yy - s), y2 = Math.min(hh - 1, yy + s);
    for (let xx = 0; xx < w; xx++) {
      const x1 = Math.max(0, xx - s), x2 = Math.min(w - 1, xx + s), cnt = (x2 - x1 + 1) * (y2 - y1 + 1);
      const tot = I[(y2 + 1) * (w + 1) + x2 + 1] - I[y1 * (w + 1) + x2 + 1] - I[(y2 + 1) * (w + 1) + x1] + I[y1 * (w + 1) + x1];
      const v = g[yy * w + xx] * cnt <= tot * (1 - strength) ? 0 : 255, k = (yy * w + xx) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0); return canvas;
}
/* ---- îndreptare automată + decupare bon ---- */
function grayOf(canvas) {
  const w = canvas.width, hh = canvas.height, d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, hh).data, g = new Uint8ClampedArray(w * hh);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) g[j] = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
  return { g, w, h: hh };
}
function otsu(g) {
  const hist = new Float64Array(256); for (let i = 0; i < g.length; i++) hist[g[i]]++;
  let tot = g.length, sumAll = 0; for (let i = 0; i < 256; i++) sumAll += i * hist[i];
  let sB = 0, wB = 0, best = 0, th = 128;
  for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sumAll - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; th = t; } }
  return th;
}
function boxMean(src, w, hh, r) { // medie pe fereastră (imagine integrală)
  const I = new Float64Array((w + 1) * (hh + 1)), out = new Float32Array(w * hh);
  for (let y = 1; y <= hh; y++) { let row = 0; for (let x = 1; x <= w; x++) { row += src[(y - 1) * w + x - 1]; I[y * (w + 1) + x] = I[(y - 1) * (w + 1) + x] + row; } }
  for (let y = 0; y < hh; y++) { const y1 = Math.max(0, y - r), y2 = Math.min(hh - 1, y + r); for (let x = 0; x < w; x++) { const x1 = Math.max(0, x - r), x2 = Math.min(w - 1, x + r);
    out[y * w + x] = (I[(y2 + 1) * (w + 1) + x2 + 1] - I[y1 * (w + 1) + x2 + 1] - I[(y2 + 1) * (w + 1) + x1] + I[y1 * (w + 1) + x1]) / ((x2 - x1 + 1) * (y2 - y1 + 1)); } }
  return out;
}
/* unghiul rândurilor de text: proiecție orizontală maximă, doar pe pixelii întunecați aflați pe hârtie albă */
function estimateSkew(canvas, o = {}) {
  const PF = o.pf || 0.7, K = o.k || 0.78, DC = o.dc || 35, RG = o.range || 40;
  const sc = Math.min(1, 900 / Math.max(canvas.width, canvas.height)), sw = Math.max(1, Math.round(canvas.width * sc)), sh = Math.max(1, Math.round(canvas.height * sc));
  const c = h('canvas', { width: sw, height: sh }); c.getContext('2d').drawImage(canvas, 0, 0, sw, sh);
  const { g, w } = grayOf(c), th = otsu(g), paper = new Uint8Array(g.length); for (let i = 0; i < g.length; i++) paper[i] = g[i] > th ? 1 : 0;
  const pFrac = boxMean(paper, w, sh, 6), loc = boxMean(g, w, sh, 7), pts = [];
  for (let y = 0; y < sh; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (pFrac[i] > PF && g[i] < loc[i] * K && loc[i] - g[i] > DC && loc[i] > th) pts.push(x, y); }
  if (pts.length < 400) return 0;
  const step = Math.max(1, Math.floor(pts.length / 2 / 60000)) * 2, D = Math.ceil(Math.hypot(w, sh)), bins = new Float64Array(D * 2 + 4);
  const score = deg => { const r = deg * Math.PI / 180, s = Math.sin(r), co = Math.cos(r); bins.fill(0); for (let k = 0; k < pts.length; k += step) bins[Math.round(pts[k + 1] * co - pts[k] * s) + D]++; let v = 0; for (let i = 1; i < bins.length; i++) { const d = bins[i] - bins[i - 1]; v += d * d; } return v; }; // energia de gradient: rânduri ascuțite, nu forma bonului
  let best = 0, bs = -1; for (let a = -RG; a <= RG; a += 1) { const v = score(a); if (v > bs) { bs = v; best = a; } }
  let fine = best; for (let a = best - 1; a <= best + 1.0001; a += 0.2) { const v = score(a); if (v > bs) { bs = v; fine = a; } }
  if (Math.abs(fine) >= RG - 0.5) return 0; // la marginea intervalului = estimare nesigură
  return Math.abs(fine) < 0.4 ? 0 : fine;
}
function rotateCanvas(canvas, deg) {
  const r = deg * Math.PI / 180, s = Math.abs(Math.sin(r)), co = Math.abs(Math.cos(r)), w = canvas.width, hh = canvas.height;
  const nw = Math.round(w * co + hh * s), nh = Math.round(w * s + hh * co), c = h('canvas', { width: nw, height: nh }), x = c.getContext('2d');
  let fill = '#808080'; try { const d = canvas.getContext('2d').getImageData(0, 0, w, 1).data; let r = 0, gg = 0, b = 0, n = d.length / 4; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } fill = 'rgb(' + (r / n | 0) + ',' + (gg / n | 0) + ',' + (b / n | 0) + ')'; } catch (e) { }
  x.fillStyle = fill; x.fillRect(0, 0, nw, nh); x.translate(nw / 2, nh / 2); x.rotate(r); x.drawImage(canvas, -w / 2, -hh / 2); return c;
}
/* decupează zona de hârtie (bonul) și o scalează la ~1400 px lățime */
function cropPaper(canvas) {
  const sc = Math.min(1, 900 / Math.max(canvas.width, canvas.height)), sw = Math.round(canvas.width * sc), sh = Math.round(canvas.height * sc);
  const c = h('canvas', { width: sw, height: sh }); c.getContext('2d').drawImage(canvas, 0, 0, sw, sh);
  const { g, w } = grayOf(c), th1 = otsu(g);
  const pick = paperBox(g, w, sh, th1); if (!pick) return null;
  const { x0, x1, y0, y1 } = pick, mx = Math.round((x1 - x0) * 0.03), my = Math.round((y1 - y0) * 0.01);
  const X0 = Math.max(0, x0 - mx) / sc, X1 = Math.min(w - 1, x1 + mx) / sc, Y0 = Math.max(0, y0 - my) / sc, Y1 = Math.min(sh - 1, y1 + my) / sc;
  if ((X1 - X0) * (Y1 - Y0) > canvas.width * canvas.height * 0.93) return null;
  return { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 };
}
function paperBox(g, w, sh, th) {
  const paper = new Uint8Array(g.length); for (let i = 0; i < g.length; i++) paper[i] = g[i] > th ? 1 : 0;
  const run = (fr, min) => { let best = [0, -1], bv = 0, s0 = -1, acc = 0; for (let i = 0; i <= fr.length; i++) { if (i < fr.length && fr[i] >= min) { if (s0 < 0) { s0 = i; acc = 0; } acc += fr[i]; } else if (s0 >= 0) { if (acc > bv) { bv = acc; best = [s0, i - 1]; } s0 = -1; } } return best; };
  const col = new Float32Array(w); for (let x = 0; x < w; x++) { let n = 0; for (let y = 0; y < sh; y++) n += paper[y * w + x]; col[x] = n / sh; }
  const [x0, x1] = run(col, 0.4); if (x1 - x0 < w * 0.15) return null;
  const row = new Float32Array(sh); for (let y = 0; y < sh; y++) { let n = 0; for (let x = x0; x <= x1; x++) n += paper[y * w + x]; row[y] = n / (x1 - x0 + 1); }
  const [y0, y1] = run(row, 0.55); if (y1 - y0 < sh * 0.2) return null;
  return { x0, x1, y0, y1, area: (x1 - x0 + 1) * (y1 - y0 + 1) };
}
/* întinde contrastul (percentilele 2–98) — ajută OCR-ul fără să rupă literele subțiri */
function stretch(canvas) {
  const x = canvas.getContext('2d', { willReadFrequently: true }), img = x.getImageData(0, 0, canvas.width, canvas.height), d = img.data, hist = new Uint32Array(256), n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0; d[i] = v; hist[v]++; }
  let lo = 0, hi = 255, acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.02) { lo = v; break; } } acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.02) { hi = v; break; } }
  const r = Math.max(1, hi - lo); for (let i = 0; i < d.length; i += 4) { const v = Math.max(0, Math.min(255, (d[i] - lo) * 255 / r)); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  x.putImageData(img, 0, 0); return canvas;
}
/* încadrare strânsă pe textul bonului (pixeli de text pe hârtie, percentilele 1–99) */
function textBox(canvas) {
  const sc = Math.min(1, 900 / Math.max(canvas.width, canvas.height)), sw = Math.round(canvas.width * sc), sh = Math.round(canvas.height * sc);
  const c = h('canvas', { width: sw, height: sh }); c.getContext('2d').drawImage(canvas, 0, 0, sw, sh);
  const { g, w } = grayOf(c), th = otsu(g), paper = new Uint8Array(g.length); for (let i = 0; i < g.length; i++) paper[i] = g[i] > th ? 1 : 0;
  const pF = boxMean(paper, w, sh, 6), loc = boxMean(g, w, sh, 7), xs = [], ys = [];
  for (let y = 0; y < sh; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (pF[i] > 0.7 && g[i] < loc[i] * 0.78 && loc[i] - g[i] > 35 && loc[i] > th) { xs.push(x); ys.push(y); } }
  if (xs.length < 300) return null;
  const q = (a, p) => { const s = a.slice().sort((m, n) => m - n); return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]; };
  let x0 = q(xs, 0.01), x1 = q(xs, 0.99), y0 = q(ys, 0.003), y1 = q(ys, 0.997); const mx = (x1 - x0) * 0.05, my = (y1 - y0) * 0.02;
  x0 = Math.max(0, x0 - mx); x1 = Math.min(w - 1, x1 + mx); y0 = Math.max(0, y0 - my); y1 = Math.min(sh - 1, y1 + my);
  if ((x1 - x0) < w * 0.15 || (y1 - y0) < sh * 0.15) return null;
  return { x: x0 / sc, y: y0 / sc, w: (x1 - x0) / sc, h: (y1 - y0) / sc };
}
function autoFix(canvas, opts = {}) {
  const info = { angle: 0, crop: false };
  try {
    const a = estimateSkew(canvas); if (a) { canvas = rotateCanvas(canvas, -a); info.angle = a; }
    const b = textBox(canvas) || cropPaper(canvas);
    const src = b || { x: 0, y: 0, w: canvas.width, h: canvas.height }; info.crop = !!b;
    const target = opts.width || 1400, s = Math.max(0.6, Math.min(2.5, target / src.w)), out = h('canvas', { width: Math.round(src.w * s), height: Math.round(src.h * s) });
    const x = out.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(canvas, src.x, src.y, src.w, src.h, 0, 0, out.width, out.height);
    return { canvas: out, info };
  } catch (e) { return { canvas, info }; }
}
const canvasBlob = (c, q = 0.82) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
async function compressForStore(file, rot) { const c = await prepImage(file, rot, { maxW: 1100 }); return await canvasBlob(c, 0.72); }

/* ---------- Tesseract (gratuit, rulează în browser; modelul „ron” ~3 MB se descarcă o singură dată) ---------- */
let tessWorker = null, tessLoading = null;
function loadScript(src) { return new Promise((res, rej) => { if ([...document.scripts].some(s => s.src === src)) return res(); const s = h('script', { src, async: true }); s.onload = res; s.onerror = () => rej(new Error('Nu pot încărca ' + src + ' (ești offline?)')); document.head.append(s); }); }
async function getTess(onLog) {
  if (tessWorker) return tessWorker;
  if (!tessLoading) tessLoading = (async () => {
    await loadScript(TESS_URL);
    const w = await Tesseract.createWorker(['eng', 'ron'], 1, { logger: m => tessLog && tessLog(m) });
    await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1', user_defined_dpi: '300' });
    tessWorker = w; return w;
  })().catch(e => { tessLoading = null; throw e; });
  tessLog = onLog; return await tessLoading;
}
let tessLog = null;
async function ocrCanvas(canvas, onLog) {
  const w = await getTess(onLog); tessLog = onLog;
  const r = await w.recognize(canvas);
  return { text: r.data.text, conf: r.data.confidence };
}

/* ---------- AI: extragere structurată din poză (cheia ta, stocată doar pe acest dispozitiv) ---------- */
const AI_PROMPT = `Ești un extractor de date din bonuri fiscale românești. Citește poza (sau pozele, în ordine, ale aceluiași bon) și răspunde DOAR cu JSON valid, fără text în plus, cu forma:
{"store":{"name":"","legal_name":"","cif":"","address":""},"date":"YYYY-MM-DD","time":"HH:MM","items":[{"name":"","qty":1,"unit":"buc","unit_price":0,"total":0,"discount":0,"vat":""}],"total":0,"payment":"card|numerar|mixt","raw_text":""}
Reguli: "name" exact cum e tipărit pe bon. "unit" = "kg" pentru produse cântărite, "l" pentru carburant, altfel "buc". "total" = valoarea liniei înainte de reducere. Reducerile (Reducere, Discount, Lidl Plus, cupon) se pun ca număr negativ în "discount" la produsul la care se referă. Liniile „Garanție SGR” sunt produse separate. Folosește punct zecimal. Nu inventa: dacă un câmp e ilizibil pune null. "raw_text" = textul bonului, linie cu linie.`;
function parseJsonLoose(t) {
  t = String(t || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('Răspunsul AI nu conține JSON');
  return JSON.parse(t.slice(a, b + 1));
}
async function blobB64(blob) { return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); }); }
async function pickModel(provider) {
  const cacheKey = 'model_' + provider; if (SEC[cacheKey] && SEC[cacheKey + '_t'] > Date.now() - 7 * 864e5) return SEC[cacheKey];
  try {
    if (provider === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/models?limit=100', { headers: { 'x-api-key': SEC.anthropicKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' } });
      const j = await r.json(); const ids = (j.data || []).map(m => m.id);
      const pref = SEC.aiTier === 'precis' ? /sonnet/ : /haiku/;
      const m = ids.find(id => pref.test(id)) || ids[0]; if (m) { SEC[cacheKey] = m; SEC[cacheKey + '_t'] = Date.now(); saveSec(); return m; }
    } else {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': SEC.geminiKey } });
      const j = await r.json();
      const ok = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace('models/', ''))
        .filter(id => /^gemini-\d+(\.\d+)?-flash$/.test(id) || /^gemini-\d+(\.\d+)?-flash-lite$/.test(id));
      const ver = id => parseFloat((/gemini-(\d+(?:\.\d+)?)/.exec(id) || [])[1] || 0);
      const want = SEC.aiTier === 'precis' ? ok.filter(id => !/lite/.test(id)) : ok;
      want.sort((a, b) => ver(b) - ver(a) || (/lite/.test(a) - /lite/.test(b)));
      if (want[0]) { SEC[cacheKey] = want[0]; SEC[cacheKey + '_t'] = Date.now(); saveSec(); return want[0]; }
    }
  } catch (e) { }
  return provider === 'anthropic' ? (SEC.aiTier === 'precis' ? 'claude-sonnet-5-5' : 'claude-haiku-5-5') : 'gemini-2.5-flash';
}
async function aiExtract(blobs) {
  const provider = SEC.aiProvider || 'anthropic', key = provider === 'anthropic' ? SEC.anthropicKey : SEC.geminiKey;
  if (!key) throw new Error('Adaugă cheia API în Setări → Recunoaștere AI.');
  const imgs = await Promise.all(blobs.map(blobB64)), model = SEC.aiModel || await pickModel(provider);
  let text;
  if (provider === 'anthropic') {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model, max_tokens: 8000, messages: [{ role: 'user', content: [...imgs.map(d => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: d } })), { type: 'text', text: AI_PROMPT }] }] }) });
    const j = await r.json(); if (!r.ok) throw new Error('Claude: ' + ((j.error && j.error.message) || r.status));
    text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n');
  } else {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [...imgs.map(d => ({ inline_data: { mime_type: 'image/jpeg', data: d } })), { text: AI_PROMPT }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } }) });
    const j = await r.json(); if (!r.ok) throw new Error('Gemini: ' + ((j.error && j.error.message) || r.status));
    text = ((j.candidates || [])[0] || {}).content ? j.candidates[0].content.parts.map(p => p.text || '').join('') : '';
  }
  const o = parseJsonLoose(text);
  return fromAiJson(o, model);
}
/* JSON-ul AI → aceeași structură ca parserul local, cu aceleași verificări */
function fromAiJson(o, model) {
  const st = o.store || {}, rawTxt = String(o.raw_text || '');
  const chain = findChain([st.name, st.legal_name, rawTxt].join('\n'));
  const items = (o.items || []).filter(it => it && it.name).map(it => {
    const qty = +it.qty || 1, total = it.total != null ? +it.total : (+it.unit_price || 0) * qty;
    return { name: String(it.name).trim(), raw: String(it.name).trim(), qty, unit: /kg/i.test(it.unit) ? 'kg' : /^l/i.test(it.unit) ? 'l' : 'buc', up: it.unit_price != null ? +it.unit_price : round2(total / qty), total: round2(total), disc: it.discount ? -Math.abs(+it.discount) : 0, vat: (it.vat || '').toString().toUpperCase().slice(0, 1) };
  });
  const s = round2(items.reduce((a, it) => a + it.total + it.disc, 0)), total = o.total != null ? +o.total : s, diff = round2(total - s);
  const warnings = []; if (Math.abs(diff) > 0.05) warnings.push('Suma produselor (' + s.toFixed(2) + ') diferă de TOTAL (' + total.toFixed(2) + ') cu ' + diff.toFixed(2) + ' lei.');
  const date = o.date && /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : findDate(rawTxt);
  let conf = (items.length ? 35 : 0) + (Math.abs(diff) <= 0.05 ? 35 : 10) + (date ? 15 : 0) + (chain || st.cif ? 15 : 0);
  return { store: { chain: chain ? chain.id : '', name: chain ? chain.name : pretty(st.name || st.legal_name || ''), cif: (st.cif || findCif(rawTxt) || '').toString().replace(/\s/g, '').toUpperCase(), address: st.address || '' },
    date, time: o.time || findTime(rawTxt), total, sum: s, diff, payment: o.payment || '', items, warnings, conf, lines: rawTxt.split('\n'), model };
}
