#!/usr/bin/env python3
"""Build the closed-test landing page of one app from testers/apps.json.

    python3 testers/make_page.py waraqa-pdf

Writes <slug>/test/index.html, shot-ar/fr/en.webp (phone preview) and share.jpg (link preview for
WhatsApp / Facebook). New app: add a block to apps.json (package, colours, name, tagline, features,
storeShot) and run this script. Needs Pillow, and Playwright for share.jpg (or shareImage in apps.json).
"""
import html, json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_URL = 'https://tiloucloud.github.io'


def main(slug):
    cfg = json.load(open(os.path.join(ROOT, 'testers', 'apps.json'), encoding='utf-8'))
    app = cfg['apps'][slug]
    out = os.path.join(ROOT, slug, 'test')
    os.makedirs(out, exist_ok=True)

    # Phone preview: top of the first store screenshot, light WebP.
    for lang in ('ar', 'fr', 'en'):
        im = Image.open(os.path.join(ROOT, app['storeShot'].format(lang=lang))).convert('RGB')
        # shotCrop = [left, top, right, bottom] of the app screen inside the store image (optional).
        if app.get('shotCrop'):
            im = im.crop(tuple(app['shotCrop']))
        im = im.crop((0, 0, im.width, min(im.height, round(im.width * 1.21))))
        im = im.resize((500, round(500 * im.height / im.width)), Image.LANCZOS)
        im.save(os.path.join(out, f'shot-{lang}.webp'), 'WEBP', quality=82, method=6)

    name, tagline = app['name']['ar'], app['tagline']['ar']
    url = f'{BASE_URL}/{slug}/test/'
    title = f'{name}: جرّبه على Google Play'
    page = f'''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="{app['colorDeep']}">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(tagline)}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(tagline)}">
<meta property="og:image" content="{url}share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{html.escape(app['icon'])}">
<link rel="preload" href="../../testers/fonts/readex-pro-arabic-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../../testers/tester.css">
<style>:root {{ --c: {app['color']}; --cd: {app['colorDeep']}; --ac: {app['accent']}; }}</style>
</head>
<body>
<div id="app"><noscript><p style="padding:20px"><a href="https://play.google.com/apps/testing/{app['package']}">انضم إلى التجربة</a></p></noscript></div>
<script>window.TESTER = {json.dumps({'slug': slug, 'app': app, 'studio': cfg['studio']}, ensure_ascii=False)};</script>
<script src="../../testers/tester.js"></script>
</body>
</html>
'''
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)
    make_share(app, out)
    print('ok', out)


def make_share(app, out):
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        # No Playwright here: use the app's own link preview (shareImage in apps.json) if it has one.
        if app.get('shareImage'):
            Image.open(os.path.join(ROOT, app['shareImage'])).convert('RGB').resize((1200, 630)).save(
                os.path.join(out, 'share.jpg'), 'JPEG', quality=88)
            return
        raise
    fonts = 'file://' + os.path.join(ROOT, 'testers', 'fonts')
    icon = 'file://' + os.path.abspath(os.path.join(out, app['icon']))
    shot = 'file://' + os.path.join(out, 'shot-ar.webp')
    card = f'''<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><style>
@font-face {{ font-family: R; font-weight: 700; src: url({fonts}/readex-pro-arabic-700-normal.woff2); }}
@font-face {{ font-family: R; font-weight: 400; src: url({fonts}/readex-pro-arabic-400-normal.woff2); }}
@font-face {{ font-family: R; font-weight: 400; src: url({fonts}/readex-pro-latin-400-normal.woff2); unicode-range: U+0000-00FF; }}
@font-face {{ font-family: R; font-weight: 700; src: url({fonts}/readex-pro-latin-700-normal.woff2); unicode-range: U+0000-00FF; }}
body {{ margin:0; width:1200px; height:630px; overflow:hidden; font-family:R; color:#fff;
  background: radial-gradient(90% 120% at 25% 100%, {app['color']} 0%, {app['colorDeep']} 65%); position:relative; }}
.t {{ position:absolute; right:80px; top:90px; width:620px; }}
.t img {{ width:120px; height:120px; border-radius:28px; box-shadow:0 10px 30px rgba(0,0,0,.3); }}
h1 {{ font-size:76px; margin:34px 0 0; line-height:1.1; }}
p {{ font-size:32px; line-height:1.5; margin:18px 0 0; opacity:.9; }}
.s {{ display:inline-block; margin-top:34px; font-size:26px; padding:8px 22px; border-radius:99px; background:rgba(255,255,255,.14); }}
.ph {{ position:absolute; left:100px; top:215px; width:345px; border-radius:36px 36px 0 0; border:9px solid #0A2E2B; border-bottom:0; background:#fff;
  box-shadow:0 0 60px rgba(0,0,0,.3); }}
</style></head><body>
<div class="t"><img src="{icon}"><h1>{html.escape(app['name']['ar'])}</h1><p>{html.escape(app['tagline']['ar'])}</p>
<span class="s">تجربة مغلقة على <bdi>Google Play</bdi></span></div>
<img class="ph" src="{shot}"></body></html>'''
    tmp = os.path.join(out, '_share.html')
    open(tmp, 'w', encoding='utf-8').write(card)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1200, 'height': 630})
        pg.goto('file://' + tmp)
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(out, 'share.jpg'), type='jpeg', quality=88)
        b.close()
    os.remove(tmp)


if __name__ == '__main__':
    main(sys.argv[1])
