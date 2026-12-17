# Dashivo Market Cost

Aplicație web + mobil (PWA) în stil Dashivo: **fotografiezi bonul fiscal → aplicația citește magazinul, data și fiecare produs cu prețul lui → compari prețurile între magazine și în timp → afli combinația de magazine cu cel mai mic cost pe lună.**

## Ce face
- **Scanare bon**: OCR direct pe telefon (Tesseract.js, gratuit, offline după prima folosire) cu îndreptare automată a pozei, decupare pe bon și curățarea umbrelor; sau **AI** (Claude / Gemini) cu cheia ta, pentru poze din unghi sau bonuri șifonate. Alternativ: text lipit (Google Lens / Live Text) sau introducere manuală.
- **Interpretare bonuri românești**: Lidl, Kaufland, Carrefour, Auchan, Profi (firma tipărită e „MEGA IMAGE SRL”), Mega Image, Penny, benzinării etc.; CIF, dată, oră, produse cântărite, reduceri, Garanție SGR, pungi.
- **Control automat**: suma rândurilor trebuie să dea TOTALUL; dacă nu, aplicația caută cele mai puține corecturi (preț citit ↔ cantitate × preț unitar) care dau exact totalul și marchează rândurile suspecte.
- **Produse**: același produs cu denumiri diferite la magazine diferite se unifică (sugestii automate + legare manuală, ținută minte); gramaj/volum detectat → **preț pe kg / litru / bucată**.
- **Comparator**: indicele de preț pe magazin (produse identice, cel mai ieftin = 100), magazin vs. magazin, produse similare pe unitate.
- **Coș optim**: coșul tău tipic lunar (sau lista ta) calculat în fiecare magazin; cea mai ieftină combinație de 1–3 magazine, economia pe lună/an și planul „ce iei de unde”.
- **Evoluție**: inflația ta personală (indice lanț pe aceleași produse la același magazin), scumpiri / ieftiniri.
- Fiecare cifră are explicația la hover/tap și **impactul** ei în lei.

## Date și confidențialitate
Totul stă local pe dispozitiv (localStorage + pozele în IndexedDB). Opțional: sincronizare telefon ↔ calculator printr-un **Gist secret** din contul tău GitHub, criptat AES-GCM cu o parolă. Cheile API și tokenul rămân doar pe dispozitiv. Datele demo sunt fictive și marcate ca atare.

## Dezvoltare
- Construire: `python3 scripts/build.py` → `index.html` (self-contained), `manifest.webmanifest`, `sw.js`
- Teste parser: `python3 tests/make_receipts.py /tmp/receipts && node tests/run.js /tmp/receipts && node tests/run.js tests/fixtures`
- Surse: `src/js/` (00 nucleu · 05 catalog · 10 parser · 15 OCR/AI · 20 date · 25 analize · 30–60 pagini · 90 pornire), `src/app.css` peste sistemul `src/dashivo/`
- Publicare: workflow-ul copiază `main` pe `gh-pages` la fiecare push (GitHub Pages)

## v1.1 (2026-12-17)

Standard vizual Dashivo: logo fin în meniu, meniu îngust, iconițe mici, fără texte tăiate, favicon propriu și doar numele aplicației în tab (`standard.css`).
