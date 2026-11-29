"""Generates the Waraqa PDF icons (web + Android) so no binary files need to be committed by hand.
Same family as Waraqa Scan: teal tile, white page with folded corner, amber accent.
Run from the repository root: python3 waraqa-pdf-android/make_icons.py"""
import os
from PIL import Image, ImageDraw, ImageFont

TEAL = (15, 118, 110); AMBER = (245, 158, 11); WHITE = (255, 255, 255)
BACK_PAGE = (183, 226, 219); LINE = (150, 190, 184)
FONTS = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
         '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']


def font(px):
    for f in FONTS:
        if os.path.exists(f):
            return ImageFont.truetype(f, int(px))
    return ImageFont.load_default()


def page(d, x0, y0, pw, ph, fold, fill, fold_fill):
    x1, y1 = x0 + pw, y0 + ph
    d.polygon([(x0, y0), (x1 - fold, y0), (x1, y0 + fold), (x1, y1), (x0, y1)], fill=fill)
    d.polygon([(x1 - fold, y0), (x1 - fold, y0 + fold), (x1, y0 + fold)], fill=fold_fill)


def draw_mark(d, cx, cy, scale):
    pw, ph = 0.40 * scale, 0.52 * scale
    f = 0.12 * scale
    # back page (a second document: merge / organize)
    page(d, cx - pw / 2 - 0.07 * scale, cy - ph / 2 - 0.05 * scale, pw, ph, f, BACK_PAGE, (150, 205, 197))
    # front page
    x0, y0 = cx - pw / 2 + 0.03 * scale, cy - ph / 2 + 0.03 * scale
    page(d, x0, y0, pw, ph, f, WHITE, (190, 225, 220))
    lw = max(2, int(0.026 * scale))
    for i, frac in enumerate([0.26, 0.38]):
        yy = y0 + ph * frac
        xe = x0 + pw * (0.80 if i == 0 else 0.60)
        d.rounded_rectangle([x0 + pw * 0.16, yy - lw / 2, xe, yy + lw / 2], radius=lw / 2, fill=LINE)
    # amber "PDF" band
    bx0, by0 = x0 - 0.06 * scale, y0 + ph * 0.52
    bx1, by1 = x0 + pw + 0.04 * scale, y0 + ph * 0.84
    d.rounded_rectangle([bx0, by0, bx1, by1], radius=0.035 * scale, fill=AMBER)
    ft = font((by1 - by0) * 0.66)
    tw = d.textlength('PDF', font=ft)
    d.text(((bx0 + bx1) / 2 - tw / 2, (by0 + by1) / 2), 'PDF', font=ft, fill=WHITE, anchor='lm')


def make(size, maskable, out):
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if maskable:
        d.rectangle([0, 0, S, S], fill=TEAL); scale = S * 0.74
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=TEAL); scale = S * 0.98
    draw_mark(d, S / 2, S / 2, scale)
    im.resize((size, size), Image.LANCZOS).save(out)


def transparent(size, scale_frac, out):
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    draw_mark(d, S / 2, S / 2, S * scale_frac)
    im.resize((size, size), Image.LANCZOS).save(out)


W = 'waraqa-pdf/icons'; R = 'waraqa-pdf-android/app/src/main/res/drawable-nodpi'
os.makedirs(W, exist_ok=True); os.makedirs(R, exist_ok=True)
make(192, False, W + '/icon-192.png'); make(512, False, W + '/icon-512.png'); make(512, True, W + '/maskable-512.png')
make(192, False, R + '/ic_launcher.png')
transparent(432, 0.60, R + '/ic_launcher_foreground.png')
transparent(512, 0.9, R + '/splash.png')
print('icons written')
