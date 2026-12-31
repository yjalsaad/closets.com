"""The four faces of the member card, made from the YAS boards the factory really uses: one board per door, the second one mirrored
(book-matched, the way a joiner lays veneer), enlarged with fine pores drawn on top. python3 scripts/account/card-faces.py [out]"""
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps
W, H, D, out = 1360, 858, 'public/yas-bloom/collections/collection-2023-2025/', (sys.argv[1] if len(sys.argv) > 1 else 'public/account')
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)

def grain(nx, ny, seed):
    g = np.random.default_rng(seed).random((ny, nx)).astype(np.float32)
    return np.asarray(Image.fromarray(g).resize((W, H), Image.BICUBIC)) - .5

def board(name, contrast=1.12, match=True):
    a = Image.open(D + name + '-small.webp').convert('RGB').resize((W // 2, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(5, 90, 1))
    im = Image.new('RGB', (W, H)); im.paste(a, (0, 0)); im.paste(ImageOps.mirror(a) if match else a, (W // 2, 0))
    v = np.asarray(im).astype(np.float32); m = v.mean((0, 1)); return (v - m) * contrast + m

def pores(img, k, seed):
    f = 1 + k * (grain(900, 14, seed) * .55 + grain(420, 7, seed + 1) * .45); d = grain(680, 34, seed + 2) > .43
    return img * f[..., None] * (1 - k * 1.1 * d[..., None])

def light(img, top=.1, edge=.3):
    l = 1 + top * (1 - Y / H * 1.6) - edge * np.clip(np.hypot((X / W - .4) * 1.05, (Y / H - .25) * .9) - .3, 0, 1); return img * l[..., None]

def save(img, n):
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(f'{out}/card-{n}.webp', quality=86, method=6)

save(light(pores(board('kaiser-walnut-102019-tx04') * .92, .2, 3)), 'bronze')
save(light(pores(board('eskimo-ss1502', 1.35) * .98, .1, 7), .05, .22), 'silver')
u = (X / W * 40) % 1; flute = .5 + .56 * np.sin(np.pi * u) ** .7 + .1 * np.exp(-((u - .32) / .12) ** 2)
save(light(pores(board('shelter-oak-298017-tx04') * np.array([.93, .95, .84]), .14, 11) * flute[..., None], .1, .3), 'gold')
save(light(board('history-parlor-18100-tx03', 1.25) * .82 + (grain(1360, 858, 5) * 5)[..., None], .12, .3), 'platinum')
