# يولّد كل أيقونات «حقيبتي» من source.png (الأيقونة التي صمّمها صاحب التطبيق)
# الاستعمال: python3 haqibati-src/icon/make_icons.py
from PIL import Image, ImageDraw, ImageFilter
import os

D = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(D))
RES = os.path.join(ROOT, 'haqibati-android/app/src/main/res')
GREEN = (2, 52, 26)  # لون حافة الخلفية الخضراء في الصورة الأصلية

src = Image.open(os.path.join(D, 'source.png')).convert('RGB')
N = src.size[0]


def full_bleed():
    """تملأ الزوايا السوداء خارج المربع المستدير بالأخضر، فتصير الصورة مربعة كاملة."""
    bg = Image.new('RGB', src.size, GREEN)
    lum = src.convert('L').point(lambda v: 255 if v > 14 else 0)
    # نوسّع القناع قليلاً ثم ننعّمه حتى لا يبقى خيط أسود عند الحافة
    mask = lum.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(2))
    return Image.composite(src, bg, mask)


def inset(img, scale, size):
    """يصغّر الأيقونة داخل مربع أخضر مع تلاشٍ ناعم للحافة، لأقنعة أندرويد والويب."""
    S = 1024
    canvas = Image.new('RGBA', (S, S), GREEN + (255,))
    k = int(S * scale)
    art = img.resize((k, k), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (k, k), 0)
    r = int(k * 0.2)
    ImageDraw.Draw(m).rounded_rectangle([int(k * .02), int(k * .02), int(k * .98), int(k * .98)], radius=r, fill=255)
    art.putalpha(m.filter(ImageFilter.GaussianBlur(k * .02)))
    canvas.alpha_composite(art, ((S - k) // 2, (S - k) // 2))
    return canvas.resize((size, size), Image.LANCZOS)


fb = full_bleed()
fb.save(os.path.join(D, 'icon-1024.png'))
for s, n in [(512, 'icon-512.png'), (192, 'icon-192.png'), (180, 'icon-180.png'), (32, 'fav-32.png')]:
    fb.resize((s, s), Image.LANCZOS).save(os.path.join(D, n))
# أيقونة الويب القابلة للقص: المنطقة الآمنة دائرة بقطر 80٪
inset(fb, 0.80, 512).convert('RGB').save(os.path.join(D, 'icon-maskable-512.png'))

# أندرويد: أيقونة تكيّفية (خلفية + واجهة 108dp، المنطقة الظاهرة 72dp)
for dpi, f in [('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)]:
    a = int(108 * f)
    fg = inset(fb, 0.64, a)
    Image.new('RGBA', (a, a), GREEN + (255,)).save(f'{RES}/mipmap-{dpi}/ic_launcher_background.png')
    fg.save(f'{RES}/mipmap-{dpi}/ic_launcher_foreground.png')
    # الأيقونة القديمة (أندرويد 7 وما قبله): مربع مستدير ودائرة
    L = int(48 * f)
    sq = fb.resize((L, L), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (L * 4, L * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, L * 4 - 1, L * 4 - 1], radius=int(L * 4 * .2), fill=255)
    sq.putalpha(m.resize((L, L), Image.LANCZOS))
    sq.save(f'{RES}/mipmap-{dpi}/ic_launcher.png')
    rd = inset(fb, 0.74, L)
    m = Image.new('L', (L * 4, L * 4), 0)
    ImageDraw.Draw(m).ellipse([0, 0, L * 4 - 1, L * 4 - 1], fill=255)
    rd.putalpha(m.resize((L, L), Image.LANCZOS))
    rd.save(f'{RES}/mipmap-{dpi}/ic_launcher_round.png')

# شاشة البداية
sp = Image.new('RGB', (1080, 1920), GREEN)
ic = fb.resize((560, 560), Image.LANCZOS)
m = Image.new('L', (560, 560), 0)
ImageDraw.Draw(m).rounded_rectangle([0, 0, 559, 559], radius=120, fill=255)
sp.paste(ic, (260, 680), m)
sp.save(f'{RES}/drawable-nodpi/splash.png')
print('ok')
