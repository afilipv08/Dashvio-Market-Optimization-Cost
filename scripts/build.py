#!/usr/bin/env python3
"""Construiește index.html (self-contained), manifest.webmanifest și sw.js din src/. Rulează: python3 scripts/build.py"""
import json, base64, pathlib, datetime
R = pathlib.Path(__file__).resolve().parent.parent
rd = lambda p: (R / p).read_text(encoding='utf-8')
NAME, SHORT = 'Market Cost', 'Market Cost'
css = '\n'.join(rd(f'src/{f}') for f in ['fonts.css', 'dashivo/styles.css', 'dashivo/themes.css', 'dashivo/shell.css', 'app.css', 'dashivo/standard.css'])
js = '\n'.join(rd(f'src/js/{f}') for f in sorted(p.name for p in (R / 'src/js').glob('*.js')))
png = lambda f: 'data:image/png;base64,' + base64.b64encode((R / 'src/dashivo/assets' / f).read_bytes()).decode()
dj = lambda o: json.dumps(o, ensure_ascii=False).replace('</', '<\\/')
html = f'''<!DOCTYPE html>
<html lang="ro" data-theme="dashivo"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{NAME}</title><meta name="theme-color" content="#c8000a">
<meta name="description" content="Scanează bonurile fiscale, compară prețurile între magazine și optimizează costul coșului de cumpărături.">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiByeD0iMTUiIGZpbGw9IiNjODAwMGEiLz48ZyBmaWxsPSJub25lIiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iNC41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0xOCAxMmgyOHY0MGwtNS00LTQuNSA0LTQuNTAwLTQtNC41MDAgNC00LjUwMC00LTUgNHoiLz48cGF0aCBkPSJNMjUgMjRoMTRNMjUgMzRoMTQiLz48L2c+PC9zdmc+"><link rel="apple-touch-icon" href="icons/icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="{SHORT}">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<style>{css}</style></head><body>
<div class="app"><div class="back" id="back" onclick="closeSide()"></div><aside class="side" id="side" aria-label="Navigare principală"></aside>
<div class="main"><header class="top" id="top"></header><main id="view" tabindex="-1"></main></div></div>
<script>window.__LOGO__={dj(png('logo.png'))};window.__LOGO_W__={dj(png('logo-white.png'))};</script>
<script>{js}</script></body></html>'''
(R / 'index.html').write_text(html, encoding='utf-8')
(R / '.nojekyll').write_text('')
(R / 'manifest.webmanifest').write_text(json.dumps({
  'name': NAME, 'short_name': SHORT, 'id': './', 'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#f6f4f2', 'theme_color': '#c8000a', 'lang': 'ro',
  'description': 'Bonuri fiscale → prețuri, comparații între magazine și coșul optim.',
  'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any maskable'}],
  'share_target': {'action': './share', 'method': 'POST', 'enctype': 'multipart/form-data', 'params': {'files': [{'name': 'receipt', 'accept': ['image/*']}]}},
  'shortcuts': [{'name': 'Scanează bon', 'url': './#/scan', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192'}]}, {'name': 'Coș optim', 'url': './#/optim', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192'}]}]
}, ensure_ascii=False, indent=1))
ver = datetime.datetime.utcnow().strftime('%Y%m%d%H%M')
(R / 'sw.js').write_text(f"""const C='dashivo-cost-{ver}', CDN='dashivo-cost-cdn-v1';
self.addEventListener('install',e=>{{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'])));self.skipWaiting()}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==CDN&&x!=='share-inbox').map(x=>caches.delete(x)))));self.clients.claim()}});
self.addEventListener('fetch',e=>{{const u=new URL(e.request.url);
 // poze partajate din Galerie (Android) → inbox → pagina de scanare
 if(e.request.method==='POST'&&u.origin===location.origin&&u.pathname.endsWith('/share')){{e.respondWith((async()=>{{const f=await e.request.formData(),c=await caches.open('share-inbox');let i=0;for(const file of f.getAll('receipt')){{await c.put('/inbox/'+Date.now()+'-'+(i++),new Response(file,{{headers:{{'content-type':file.type||'image/jpeg'}}}}))}}return Response.redirect('./#/scan?shared=1',303)}})());return}}
 if(e.request.method!=='GET')return;
 // OCR (Tesseract + modelul ron) de pe jsDelivr: cache-first ca să meargă și offline
 if(u.hostname==='cdn.jsdelivr.net'){{e.respondWith(caches.open(CDN).then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{{if(r.ok)c.put(e.request,r.clone());return r}}))));return}}
 if(u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))))}});
""")
print('index.html', round(len(html) / 1024), 'KB ·', len(js.splitlines()), 'linii JS')
