# ================= КАЗАРМА ГНЕВА: СВЕСТИ В КАРТИНКИ =================
# scene.py и far.py дают слои света в линейных числах. Здесь — сколько какого
# света и какого цвета, столб пыли от солнца, дымка далей, зарево по краям
# проёмов — и готовые webp игре. Подобрать вид — это сюда: полминуты вместо счёта.
#   bl/bin/python tools/room-bake/grade.py <папка со слоями> <папка игры> [просмотр.png]
# Листы: room (поход) и arena поверх неё проявляется по ходу камеры; shut —
# тень опущенной решётки; grid, bag, blood; far-arena, far-road.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
REAL = float(os.environ.get('SVINO_REAL', .6))   # см. kit.py
import bpy, numpy as np, math, json, os
from PIL import Image, ImageFilter
SRC, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
def load(n):
    im = bpy.data.images.load(f'{SRC}/{n}.exr'); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return np.nan_to_num(a.reshape(h, w, 4)[::-1].copy())
def tone(x, sat=1.0):
    a, b, c, d, e = 2.51, .03, 2.43, .59, .14; x = np.maximum(x, 0) * .82; x = np.clip((x * (a * x + b)) / (x * (c * x + d) + e), 0, 1) ** (1 / 2.2)
    g = (x * (.3, .59, .11)).sum(-1, keepdims=True); return np.clip(g + (x - g) * sat, 0, 1)
def blur(a, r):
    # быстрый размыв: уменьшили, сгладили колоколом, вернули. Счёт в дробных: через
    # восьмибитную картинку ореол фонаря шёл квадратными ступенями.
    h, w = a.shape[:2]; k = max(1, int(r / 3)); H_, W_ = -(-h // k), -(-w // k)
    p = np.pad(a, ((0, H_ * k - h), (0, W_ * k - w), (0, 0)), 'edge').reshape(H_, k, W_, k, -1).mean((1, 3)); s = r / k; n = int(s * 3) + 1
    q = np.exp(-.5 * (np.arange(-n, n + 1) / s) ** 2); q /= q.sum()
    for ax in (0, 1): p = np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, 'edge'), q, 'valid'), ax, p)
    return np.stack([np.array(Image.fromarray(p[..., c].astype(np.float32), 'F').resize((W_ * k, H_ * k), Image.BICUBIC))[:h, :w] for c in range(p.shape[2])], -1)
def box(a, r):
    # среднее по окну (2r+1)² — через накопленные суммы
    p = np.pad(a, ((r + 1, r), (r + 1, r)) + ((0, 0),) * (a.ndim - 2), 'edge').astype(np.float64).cumsum(0).cumsum(1); k = 2 * r + 1
    return ((p[k:, k:] - p[:-k, k:] - p[k:, :-k] + p[:-k, :-k]) / k ** 2).astype(np.float32)
def paint(a, r):
    # мазок (фильтр Кувахары): каждая точка берёт цвет самого ровного из четырёх
    # соседних окон — зерно слипается в плоские пятна, а края остаются острыми
    m = box(a, r); v = np.maximum(box(a * a, r) - m * m, 0).sum(-1); best = None
    for dy in (-r, r):
        for dx in (-r, r):
            mm, vv = np.roll(m, (dy, dx), (0, 1)), np.roll(v, (dy, dx), (0, 1))
            if best is None: out, best = mm.copy(), vv.copy()
            else: q = vv < best; out[q] = mm[q]; best[q] = vv[q]
    return out
def save(name, rgb, al, q=84):
    Image.fromarray((np.clip(np.concatenate([rgb, al], -1), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{OUT}/{name}.webp', quality=q, method=6, alpha_quality=90); print(name, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'КБ', rgb.shape[1], '×', rgb.shape[0])

# ---------- СТОЛБ ПЫЛИ ----------
# По лучу глаза идём точками; точка светится, если назад к солнцу её видно сквозь
# ворота мимо прутьев. То же солнце, что в scene.py.
el = math.radians(25); sd = np.array([-1.78, -4.75]); sd /= np.linalg.norm(sd); sd = np.array([sd[0] * math.cos(el), sd[1] * math.cos(el), -math.sin(el)]); GX, GQ, GH = 1.78, .92, 3.41
def beam(up, w=300, h=400, n=56):
    px, py = np.meshgrid((np.arange(w) + .5) * 600 / w, (np.arange(h) + .5) * 800 / h); d = np.stack([(px - 300) / 100, np.full_like(px, 9), -(py - 300) / 100], -1); t1 = np.minimum(np.where(d[..., 2] < 0, 2.3 / np.maximum(-d[..., 2], 1e-3), 9), 1.04)
    rs = np.random.RandomState(3); g = rs.rand(24, 24, 24).astype(np.float32); s = np.zeros((h, w), np.float32); jit = rs.rand(h, w)
    def no(p):
        q = p % 23; i = q.astype(int); f = q - i; f = f * f * (3 - 2 * f); r = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1): r = r + g[i[..., 0] + a, i[..., 1] + b, i[..., 2] + c] * np.abs(1 - a - f[..., 0]) * np.abs(1 - b - f[..., 1]) * np.abs(1 - c - f[..., 2])
        return r
    for k in range(n):
        t = t1 * (.34 + .66 * (k + jit) / n); p = d * t[..., None] + np.array([0, -9, 2.3]); ok = np.ones((h, w), bool)
        for yy in (-.09, .95):
            m = (yy - p[..., 1]) / -sd[1]; x, z = p[..., 0] - sd[0] * m, p[..., 2] - sd[2] * m; dx = x - GX; ok &= (np.abs(dx) < GQ) & (z > 0) & ((z < GH) | (dx ** 2 + (z - GH) ** 2 < GQ ** 2))
        m = (.42 - p[..., 1]) / -sd[1]; x, z = p[..., 0] - sd[0] * m, p[..., 2] - sd[2] * m; bar = (np.abs((x - GX + GQ * .93) % (GQ * 1.86 / 6) - GQ * .93 / 6 * 0) < .04) | (np.abs((x - GX + GQ * .93) % (GQ * 1.86 / 6) - GQ * 1.86 / 6) < .04) | (np.abs((z - up - .42 + .235) % .47 - .235) < .035); ok &= ~(bar & (z > up))
        q = p * (1.5, 1.1, 2.0) + 40; s += ok * (.35 + .9 * no(q) * (.5 + no(q * 2.7))) * np.exp(-np.maximum(-p[..., 1], 0) * .16) * t1 / n
    im = Image.fromarray(np.uint8(np.clip(s * 200, 0, 255))).filter(ImageFilter.GaussianBlur(1.3)); return np.array(im.resize((W, H), Image.BICUBIC), np.float32)[..., None] / 200

# ---------- КОМНАТА ----------
L = {k: load(k) for k in ('cold', 'sun', 'lamp', 'dusk', 'sunshut') if os.path.exists(f'{SRC}/{k}.exr')}
# Отблески в стали котелка — не белее самого огня: добела они перетягивали взгляд
# с прилавка на полку
L['lamp'][..., :3] = np.minimum(L['lamp'][..., :3], 1.5)
L['cold'][..., :3] = np.minimum(L['cold'][..., :3], .42)
H, W = L['cold'].shape[:2]; al = L['cold'][..., 3:]; U = W / 600
hole = 1 - al; half = (np.arange(W) < 300 * U)[None, :, None]; gate, path = blur(hole * ~half, 26 * U), blur(hole * half, 26 * U)
SUN = np.array((1.45, 1.0, .56), np.float32) * (.5 + .5 * REAL)
# Чернильный контур: где ломается нормаль или рвётся глубина. Свиночервь и вещи на
# вешалке рисованные, с обводкой; без неё комната за ними выглядит чужим фото.
def ink():
    if not os.path.exists(f'{SRC}/norm.exr'): return np.zeros_like(al)
    n, d = load('norm'), load('dist'); d = np.where(d[..., 3:] > .5, d[..., :1] / np.maximum(d[..., 3:], .01) * 100, 30); n = n[..., :3] / np.maximum(n[..., 3:], .01); r = max(1, round(.55 * U)); e = 0; g = 0
    for ax in (0, 1):
        A_, B_ = np.roll(d, r, ax), np.roll(d, -r, ax); g = np.maximum(g, np.maximum(A_, B_) - np.minimum(A_, B_) - np.abs(np.roll(d, 2 * r, ax) - np.roll(d, -2 * r, ax)) * .28); e = np.maximum(e, np.abs(np.roll(n, r, ax) - np.roll(n, -r, ax)).sum(-1, keepdims=True))
    k = np.maximum(np.clip((g - .05) / .12, 0, 1), np.clip((e - .62) / .9, 0, 1) * .55)
    # толстая линия — только по силуэту вещи; внутри тонкая, иначе фонарь и пальцы
    # торговца заплывают чернилами
    s = np.abs(IDS - blur(IDS, .9 * U)); s = np.clip((s - .10) / .22, 0, 1) * (al > .02)
    return np.maximum(blur(k, .45 * U) * (.45 * (1 - IDS) + .62 * IDS), blur(s, .3 * U) * .95) * al
INK = np.array((.137, .063, .114), np.float32) ** 1.6
def room(c, dusty, warm, cool, src='sun', up=4.33 * .46):
    x = sum(L[k][..., :3] * np.array(v, np.float32) for k, v in c.items()) + L[src][..., :3] * SUN
    x = x + dusty * beam_[src] * SUN * al + gate * np.array(warm) * al + path * np.array(cool) * al
    x = x + blur(np.maximum(L['lamp'][..., :3] * np.array(c['lamp'], np.float32) - 1.2, 0).clip(0, 14), 11 * U) * .8 * al
    return x
beam_ = dict(sun=beam(4.33 * .46), sunshut=beam(0))
AR = dict(cold=(.62, .74, .94), lamp=(1.9, .74, .22), dusk=(.34, .28, .50)); TR = dict(cold=(.52, .72, 1.02), lamp=(.24, 1.55, .72), dusk=(1.15, .66, .92))
ids = load('ids'); IDS = ids[..., :1] / np.maximum(ids[..., 3:], .01) * (ids[..., 3:] > .02)
# Фон уступает вещам: мельче перепады, бледнее цвет, чуть темнее. Вещи — мазком
# тоньше, цветом ярче, с настоящим чернильным контуром.
def calm(x):
    q = 1 - REAL; a, b = paint(x, max(1, round(2.6 * U * q))), paint(x, max(1, round(1.4 * U * q))); far_ = blur(a, 34 * U); bg = a + (far_ - a) * .75 * q; g = (bg * (.3, .59, .11)).sum(-1, keepdims=True); bg = (g + (bg - g) * (1 - .35 * q)) * (1 - .15 * q)
    g = (b * (.3, .59, .11)).sum(-1, keepdims=True); fg = np.clip((g + (b - g) * (1 + .35 * q) - .5) * (1 + .12 * q) + .52, 0, 1); return bg * (1 - IDS) + fg * IDS
LINE = ink()
arena, trail = [calm(x) * (1 - LINE) + INK * LINE for x in (tone(room(AR, .20, (.12, .07, .028), (.04, .025, .07)), 1.18), tone(room(TR, .14, (.10, .06, .024), (.12, .06, .135)), 1.12))]
save('arena', arena, al); save('room', trail, al)
if 'sunshut' in L:
    sh = tone(room(AR, .20, (.09, .055, .02), (.04, .025, .07), 'sunshut'), 1.18); sh = calm(sh) * (1 - LINE) + INK * LINE; r = (sh.mean(-1, keepdims=True) + .02) / (arena.mean(-1, keepdims=True) + .02); a = blur(np.clip(1 - r, 0, 1), 1.2 * U) * al; half_ = lambda q: np.array(Image.fromarray(np.uint8(np.clip(q[..., 0], 0, 1) * 255)).resize((W // 2, H // 2), Image.BOX), np.float32)[..., None] / 255; save('shut', np.zeros((H // 2, W // 2, 3)) + np.array((.07, .04, .03)), half_(a), 60)

# ---------- ДАЛИ ----------
def far(n, fog, dens, sky, ex, sat, near, soft):
    c, z = load(n), load(n + '-far'); a = c[..., 3:]; dist = z[..., :1] * 100 / np.maximum(z[..., 3:], .01); f = 1 - np.exp(-np.maximum(dist - 9, 0) * dens); h, w = a.shape[:2]; g = np.linspace(0, 1, h)[:, None, None]; sk = np.zeros((h, w, 3), np.float32)
    for (p0, c0), (p1, c1) in zip(sky, sky[1:]): t = np.clip((g - p0) / (p1 - p0), 0, 1); m = (g >= p0) & (g <= p1); sk = np.where(m, np.array(c0) * (1 - t) + np.array(c1) * t, sk)
    x = (c[..., :3] / np.maximum(a, .01) * (1 - f) * ex + np.array(fog) * f) * a + sk * (1 - a); x = x + blur(np.maximum(x - 1.1, 0), 7 * U) * .5
    # даль не в фокусе: чем дальше, тем мягче — глаз остаётся в комнате, а люди на
    # трибунах из колышков становятся толпой
    m = np.clip((np.where(a > .5, dist, 90) - near) / 14, 0, 1); x = x * (1 - m) + blur(x, soft * U) * m; x = tone(x, sat); x = np.where(a > .5, paint(x, max(1, round(2.6 * U * (1 - REAL)))), x)   # небо не трогать: мазок делал из перехода ступеньки
    g = blur(x, 40 * U); return x + (g - x) * .6 * (1 - REAL)
FA = far('arena', (1.35, .86, .46), .0085, [(0, (.34, .56, .66)), (.12, (1.0, .98, .8)), (.3, (1.6, 1.1, .6))], np.array((1.02, .82, .60)), 1.2, 16, 1.0); FR = far('road', (.30, .17, .38), .015, [(0, (.04, .04, .14)), (.28, (.2, .1, .28)), (.44, (1.2, .46, .28)), (1, (1.5, .8, .4))], np.array((1.15, 1.0, 1.0)), 1.15, 22, .5)
for n, x in (('far-arena', FA), ('far-road', FR)): save(n, x, np.ones_like(x[..., :1]), 93)

# ---------- РЕШЁТКА, ПАКЕТ, КРОВЬ ----------
def cut(n, box, ex=1.0, sat=1.1):
    if not os.path.exists(f'{SRC}/{n}.exr'): return None
    c = load(n); x, y, w, h = [round(v * U) for v in box]; c = c[y:y + h, x:x + w]; a = np.clip(c[..., 3:], 0, 1); rgb = tone(c[..., :3] / np.maximum(a, .02) * ex, sat); rgb = paint(rgb, max(1, round(1.4 * U * (1 - REAL)))) if REAL < 1 else rgb; a = a ** 1.35 if n == 'bag' else a; save(n, rgb, a, 88)   # сварной край пакета тоньше: серым прямоугольником он спорил с решёткой; return rgb, a, (x, y)
G = cut('grid', (380, 60, 196, 480)); B1 = cut('blood', (386, 178, 74, 136), 1.9, 1.35); B0 = cut('bag', (386, 178, 74, 136), .8)

# ---------- ПРОСМОТР ----------
if len(sys.argv) > 3:
    def comp(img, shut=0):
        o = np.zeros((H, W, 3), np.float32)
        for x, bx_, by_ in ((FA, 376, 90), (FR, -34, 76)):
            h, w = x.shape[:2]; q = Image.fromarray(np.uint8(x * 255)).resize((round(w * U / (w / (256 if bx_ > 0 else 268))), round(h * U / (h / (446 if bx_ > 0 else 460)))), Image.BICUBIC); q = np.array(q, np.float32) / 255; X, Y = round(bx_ * U), round(by_ * U); x0, x1 = max(0, X), min(W, X + q.shape[1]); o[Y:Y + q.shape[0], x0:x1] = q[:, x0 - X:x1 - X]
        def put(L_, dy=0):
            if L_ is None: return
            rgb, a, (x, y) = L_; y += dy; s = max(0, -y); h, w = rgb.shape[:2]; o[y + s:y + h, x:x + w] = o[y + s:y + h, x:x + w] * (1 - a[s:]) + rgb[s:] * a[s:]
        put(G, 0 if shut else -round(200 * U)); o[:] = o * (1 - al) + img * al
        if shut: o[:] = o * (1 - a_shut) + np.array((.07, .04, .03)) * a_shut
        put(B1); put(B0); return o
    a_shut = a if 'sunshut' in L else 0
    ims = [comp(arena), comp(trail)] + ([comp(arena, 1)] if 'sunshut' in L else []); Image.fromarray(np.uint8(np.clip(np.concatenate(ims, 1), 0, 1) * 255)).save(sys.argv[3])
