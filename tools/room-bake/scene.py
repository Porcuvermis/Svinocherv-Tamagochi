# ================= КАЗАРМА ГНЕВА: СЦЕНА =================
# Настоящая объёмная комната: Blender (модулем bpy) честно считает свет — солнце
# сквозь ворота, фонарь в лавке, тени, отсветы. Игре достаются готовые картинки.
#   uv venv --python 3.13 bl && uv pip install --python bl/bin/python bpy numpy pillow
#   bl/bin/python tools/room-bake/scene.py <папка> [размер] [лучей] [слои]
#   bl/bin/python tools/room-bake/grade.py <папка>       — свести в картинки игры
# Каждый источник света считается отдельным слоем: силу и цвет крутит grade.py,
# пересчитывать комнату ради «потеплее» не нужно.
# Места — WRATH_ROOM (wrath/wrath-room.js), сюда переписаны числами экрана.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT = os.path.abspath(sys.argv[1]); SC = float(sys.argv[2]) if len(sys.argv) > 2 else 1; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 48
WANT = sys.argv[4].split(',') if len(sys.argv) > 4 else ['cold', 'sun', 'lamp', 'dusk', 'sunshut', 'lines', 'grid', 'bag']
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
P = 'wrathRoom.'; Q = 'wrathScene.'
# С арены волокли к капельнице. Лужи у стойки нет нарочно: она ложилась под места
# вешалки и спорила с ними.
TRAIL = (1.52, .27, .0, .22, .9, -2.5, None)

# ---------- МАТЕРИАЛЫ ----------
M = dict(
    wall=stone('wall', col(P + 'warm.300'), col(P + 'warm.500'), col(P + 'warm.700')),
    ring=stone('ring', dark(col(Q + 'sand.100'), 1.0), col(Q + 'sand.300'), col(Q + 'sand.700')),
    flag=stone('flag', col(Q + 'sand.300'), col(Q + 'sand.500'), col(P + 'warm.700'), wet=.9, blood=True, trail=TRAIL),
    mortar=stone('mortar', col(P + 'warm.700'), col(P + 'warm.900'), dark(col(P + 'warm.900'), .6)),
    wx=wood('wx', col(Q + 'wood.300'), col(Q + 'wood.500'), col(Q + 'wood.700'), 'x'), wz=wood('wz', col(Q + 'wood.300'), col(Q + 'wood.500'), col(Q + 'wood.700'), 'z'),
    wy=wood('wy', col(Q + 'wood.300'), col(Q + 'wood.500'), col(Q + 'wood.700'), 'y'), dz=wood('dz', col(Q + 'wood.500'), col(Q + 'wood.700'), col(Q + 'wood.900'), 'z'),
    iron=iron('iron', col(Q + 'iron.300'), col(Q + 'iron.700'), (.32, .11, .035, 1), .55), steel=iron('steel', (.62, .64, .66, 1), col(Q + 'iron.300'), (.32, .11, .035, 1), .2, .26),
    pot=iron('pot', (.30, .29, .29, 1), (.16, .15, .15, 1), (.32, .11, .035, 1), .2, .62),   # сталь котелка глухая: зеркальная сияла на полке ярче жетонов
    red=cloth('red', col(Q + 'cloth.500'), col(Q + 'cloth.700'), (col(Q + 'cloth.pale'), 2.6)), robe=cloth('robe', dark(col(Q + 'pit.500'), 1.5), col(Q + 'pit.700')), rag=cloth('rag', col(Q + 'cloth.pale'), dark(col(Q + 'cloth.pale'), .45)),
    hide=leather('hide', col(Q + 'wood.300'), dark(col(Q + 'wood.500'), .9), col(Q + 'wood.900')), paper=cloth('paper', col(P + 'paper.500'), dark(col(P + 'paper.500'), .55)),
    straw=plain('straw', (.52, .34, .12, 1), .7), rope=plain('rope', (.36, .25, .13, 1), .95), void=plain('void', (.004, .003, .003, 1), 1), scratch=plain('scratch', (.62, .47, .3, 1), .9),
    eye=glow('eye', col(Q + 'fire.300'), 22), flame=glow('flame', (1, .55, .16, 1), 60))

# ---------- СТЕНА ----------
A = dict(gate=(1.78, .92, 3.41), path=(-1.745, .975, 3.495))   # проёмы: середина, полуширина, высота пяты
def cutter(grow):
    b = Build()
    for cx, q, h in A.values():
        q += grow; b.poly([(cx - q, -.3), (cx + q, -.3)] + [(cx + q * math.cos(t), h + q * math.sin(t)) for t in (math.pi * i / 24 for i in range(25))], -1, 2)
    o = b.done('cut', M['void'], smooth=False); o.hide_render = True; return o
b = Build(); z = -.1
while z < 6:
    hh = R(.34, .5); x = -4.2 + R(-.4, 0)
    while x < 4.2:
        w = R(.5, 1.05); b.box((x + w / 2, .25 - R(0, .05), z + hh / 2), (w - .022, .5, hh - .022), jit=.012); x += w
    z += hh
wall = b.done('wall', M['wall']); m = wall.modifiers.new('c', 'BOOLEAN'); m.object = cutter(.16); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
m = wall.modifiers.new('b', 'BEVEL'); m.width = .03; m.segments = 3; m.limit_method = 'ANGLE'; m.angle_limit = .6
b = Build(); b.box((0, .32, 3), (9, .5, 7)); mor = b.done('mortar', M['mortar'], smooth=False); m = mor.modifiers.new('c', 'BOOLEAN'); m.object = cutter(.02); m.solver = 'EXACT'
# Обрамление проёмов: клинчатые камни дугой, под пятой — косяки в перевязку.
b = Build()
for cx, q, h in A.values():
    n = 13
    for i in range(n):
        a0, a1 = math.pi * i / n + .006, math.pi * (i + 1) / n - .006; o = q + (.36 if i == n // 2 else .27 + R(-.02, .03)); am = (a0 + a1) / 2
        b.poly([(cx + r * math.cos(a), h + r * math.sin(a)) for r, a in ((q, a0), (o, a0), (o, am), (o, a1), (q, a1), (q * .999, am))], -.09 - R(0, .03) - (.05 if i == n // 2 else 0), .95, .006)
    for s in (-1, 1):
        zz = 0; k = 0
        while zz < h - .02:
            hh = min(R(.36, .5), h - zz); hh = h - zz if h - zz - hh < .2 else hh; w = (.33, .2)[k % 2]; b.box((cx + s * (q + w / 2), .43 - R(0, .03), zz + hh / 2), (w, 1.04, hh - .014), jit=.007); zz += hh; k += 1
b.done('ring', M['ring'], .028, 3)
# Балка под сводом с кольцами и цепями
b = Build(); b.tube([(x, -1.3, 5.0 + .02 * math.sin(x * 2)) for x in [i * .35 - 4.2 for i in range(25)]], lambda t: .155, 12); b.done('beam', M['wx'])
b = Build()
for x, l in ((-3.0, .9), (-.62, .62), (.95, .5), (3.05, 1.3)):
    b.ring((x, -1.3, 4.98), .185, .025, (1, 0, 0)); b.chain([(x + .012 * math.sin(i * 1.7), -1.48, 4.86 - i * .088) for i in range(int(l / .088))], .062, .0125)
b.done('chain', M['iron'])

# ---------- ПОЛ ----------
b = Build(); y = .95
while y > -6.4:
    d = R(.62, .95); x = -5 + R(-.6, 0)
    while x < 5:
        w = R(.7, 1.35); q = R(-.018, .012); b.box((x + w / 2, y - d / 2, -.1 + q), (w - .025, d - .025, .2), Matrix.Rotation(R(-.008, .008), 3, 'X') @ Matrix.Rotation(R(-.008, .008), 3, 'Y'), .014); x += w
    y -= d
b.done('flag', M['flag'], .03, 3)
b = Build(); b.box((0, -2.5, -.2), (12, 9, .28)); b.done('under', M['mortar'], smooth=False)
# Песок, нанесённый с арены: язык от ворот внутрь
b = Build()
def sand(u, v):
    x, y = -1.6 + 5.2 * u, .95 - 3.6 * v; d = math.hypot((x - 1.78 + (.95 - y) * .16) / 1.05, (y - .7) / 1.9); h = .075 * math.exp(-d * d * 1.5) + .03 * (noise.noise(Vector((x * 1.7, y * 1.7, 0))) + .4 * noise.noise(Vector((x * 6, y * 6, 3)))) - .022
    return Vector((x, y, h))
b.grid(sand, 150, 110); b.done('sand', stone('sand', col(Q + 'sand.100'), col(Q + 'sand.300'), col(Q + 'sand.500'), trail=TRAIL))
# Солома
b = Build()
for cx, cy, sx, sy, n in ((.05, -1.25, .75, .3, 330), (-2.7, -1.6, .8, .9, 300), (1.75, -4.0, .5, .3, 260), (2.9, -2.2, .5, 1.0, 220), (.8, -2.6, 1.6, 1.3, 110)):
    for i in range(round(n * REAL ** 2)):
        x, y = rnd.gauss(cx, sx), rnd.gauss(cy, sy)
        if y > -.75 and abs(x - .05) < .7 or y > -.05: continue
        a = R(0, math.pi); l = R(.05, .15); z = R(.012, .05); u = Vector((math.cos(a), math.sin(a), R(-.12, .12))) * l; b.tube([Vector((x, y, z)) - u, Vector((x, y, z + R(0, .012))), Vector((x, y, z)) + u], .0042 + .006 * (1 - REAL), 4)
b.done('straw', M['straw'])

# ---------- ЛАВКА ----------
# Ларёк перед простенком: стойки, прилавок, навес, внутри — хозяин и товар.
YF = -.85; kf = k_at(YF); X0, X1 = W(243, 0, YF).x, W(367, 0, YF).x; zc = W(0, 392, YF).z; zt = W(0, 178, YF).z; zu = W(0, 146, YF).z; XM = (X0 + X1) / 2
b = Build()
for x in (X0 + .045, X1 - .045):
    b.box((x, YF + .06, zu / 2 - .12), (.1, .1, zu - .24), jit=.006); b.box((x, -.12, zu / 2), (.1, .1, zu), jit=.006)
b.done('posts', M['wz'], .012)
b = Build(); n = 7
for i in range(n): w = (X1 - X0 - .18) / n; b.box((X0 + .09 + w * (i + .5), YF + .07 + R(0, .012), zc / 2 - .02), (w - .008, .035, zc - .06 - R(0, .05)), jit=.004)
b.done('front', M['wz'], .006)
b = Build()
for i in range(3): b.box((XM, YF - .1 + i * .19, zc + .02 + R(-.004, .004)), (X1 - X0 + .16 + R(-.03, .03), .185, .055), jit=.006)
b.box((XM, YF + .045, zc * .56), (X1 - X0 - .1, .04, .11), Matrix.Rotation(.02, 3, 'Y'), .004); b.box((XM, YF + .045, .16), (X1 - X0 - .1, .04, .1), jit=.004)
zs = W(0, 252, -.35).z; b.box((XM, -.3, zs), (X1 - X0 - .1, .3, .035), jit=.004); b.box((XM, YF + .06, zu - .27), (X1 - X0 + .04, .09, .08), jit=.005); b.box((XM, -.35, .1), (X1 - X0, .9, .04))
b.done('counter', M['wx'], .009)
b = Build()
for i in range(9): w = (X1 - X0) / 9; b.box((X0 + w * (i + .5), -.1, zu / 2 - .02), (w - .006, .03, zu - .1), jit=.003)
for s in (X0, X1):
    for i in range(5): b.box((s, -.17 - i * .15, zu / 2 - .05), (.022, .14, zu - .1), jit=.003)
b.done('back', M['dz'], .004)
# Навес: полотно провисло складками, край зубцами, внизу истрепан
b = Build(); xa, xb = X0 - .1, X1 + .1
def awning(u, v):
    x = xa + (xb - xa) * u; sag = math.sin(u * math.pi * 3) ** 2 * .035; y = -.1 - .98 * min(1, v / .72); z = zu + .13 - .3 * min(1, v / .72) - sag * min(1, v / .72)
    if v > .72: t = (v - .72) / .28; z -= t * (.2 + .035 * abs(math.sin(u * math.pi * 7)) + .02 * noise.noise(Vector((u * 30, 0, 1)))); y += .018 * math.sin(u * 40) * t + .02 * math.sin(u * 17 + 1) * t
    return Vector((x, y + .012 * math.sin(u * 25 + v * 5), z + .008 * math.sin(u * 21)))
b.grid(awning, 260, 110)
rag_ = lambda u, v: noise.noise(Vector((u * 9, 3, 2))) * .55 + noise.noise(Vector((u * 34, 1, 7))) * .25 + noise.noise(Vector((u * 90, v * 9, 5))) * .12
b.tear(lambda u, v: v > .93 + rag_(u, v) * .5 or any(((u - a) / p) ** 2 + ((v - c_) / q) ** 2 < 1 + 1.4 * noise.noise(Vector((u * 40, v * 25, a * 9))) for a, c_, p, q in ((.71, .55, .035, .13), (.27, .83, .02, .06), (.44, .3, .025, .05))))
o = b.done('awning', M['red']); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .012
# Хозяин: балахон складками, капюшон, под ним темнота и два уголька
b = Build(); c = (XM, -.42, zc - .34); fold = lambda a, v: 1 + .10 * math.sin(a * 9 + 2 * math.sin(a * 2) + v * 2) * (1.1 - v) + .045 * math.sin(a * 17 - v * 5) + .06 * noise.noise(Vector((math.cos(a) * 3, math.sin(a) * 3, v * 5)))
vs = lathe(b, c, [(.54, 0), (.53, .3), (.47, .55), (.33, .72), (.22, .8)], 90, fold)
for q in vs: q.co.y = c[1] + (q.co.y - c[1]) * .62
zh = zc + .62
def hood(u, v):
    a, t = u * 2 * math.pi, v * math.pi; r = .325 * (1 + .04 * math.sin(a * 6 + t * 3) + .16 * noise.noise(Vector((math.sin(a) * 2.2, math.cos(a) * 2.2, t * 2.4))) + .05 * noise.noise(Vector((math.sin(a) * 8, math.cos(a) * 8, t * 7)))); d = Vector((math.sin(t) * math.sin(a) * .92, -math.sin(t) * math.cos(a), math.cos(t) * 1.14))
    if t < 1.2: d.z += .1 * (1.2 - t); d.y += .12 * (1.2 - t)
    open_ = max(0, 1 - math.hypot(d.x / .66, (d.z + .02) / .84)); p = Vector((XM, -.42, zh)) + d * r
    if d.y < 0 and open_ > 0: p.y += .5 * open_ ** .55 * .69
    return p
b.grid(hood, 150, 90)
for s in (-1, 1): b.tube([(XM + s * .43, -.42, zc + .26), (XM + s * .36, YF + .2, zc + .16), (XM + s * .29, YF - .0, zc + .115)], lambda t: .115 - .02 * math.sin(t * 9) - .015 * t, 18)
b.done('robe', M['robe'])
b = Build(); b.ball((XM, -.44, zh - .01), .228, (1, .8, 1.2)); b.done('void', M['void'])
b = Build(); [b.ball((XM + s * .084, -.645, zh + .03), .021, (1.25, .6, .8)) for s in (-1, 1)]; b.done('eyes', M['eye'])
# Фонарь: клетка, стекло не рисуем — огонь и свет от него
LX, LY, LZ = X1 - .2, YF - .06, W(0, 236, YF - .06).z
b = Build(); b.ring((LX, LY, LZ + .17), .035, .006, (0, 1, 0)); b.cyl((LX, LY, LZ + .1), (LX, LY, LZ + .15), .075, .02); b.cyl((LX, LY, LZ - .1), (LX, LY, LZ - .075), .07); b.chain([(LX, LY, LZ + .19 + i * .05) for i in range(int((zu - LZ - .36) / .05) + 1)], .034, .007)
for i in range(6): a = i * math.pi / 3; b.cyl((LX + .062 * math.cos(a), LY + .062 * math.sin(a), LZ - .08), (LX + .062 * math.cos(a), LY + .062 * math.sin(a), LZ + .1), .006, n=6)
b.done('lantern', M['iron'])
b = Build(); lathe(b, (LX, LY, LZ - .06), [(.004, 0), (.026, .025), (.022, .06), (.002, .12)], 12); flame = b.done('flame', M['flame'])
# Товар: котелок, крышка-щит, пила и крюки
b = Build(); lathe(b, (X0 + .3, -.32, zs + .02), [(.0, .29), (.12, .28), (.175, .23), (.18, .03), (.2, .008), (.2, 0), (.17, .012)], 36); b.ring((X0 + .105, -.32, zs + .17), .035, .011, (0, 1, 0)); b.ring((X0 + .5, -.32, zs + .17), .035, .011, (0, 1, 0))
b.done('pot', M['pot']); b = Build()
b.poly([(XM + .1, zs + .56), (XM + .5, zs + .5), (XM + .5, zs + .37)] + [(XM + .48 - i * .038, zs + (.36 if i % 2 else .32)) for i in range(11)], -.2, -.192)
for x, l in ((X0 + .2, .3), (XM + .02, .22)): b.cyl((x, -.6, zu - .05), (x, -.6, zu - .05 - l), .006, n=6); b.ring((x, -.6 + .001, zu - .09 - l), .045, .009, (0, 1, 0), a0=-2.4, a1=1.4)
b.done('goods', M['steel'])
b = Build(); b.cyl((XM + .14, -.2, zs + .2), (XM + .14, -.165, zs + .2), .19, n=30); b.done('lid', M['wz'], .008)
b = Build(); b.ring((XM + .14, -.2, zs + .2), .19, .014, (0, 1, 0)); b.ball((XM + .14, -.215, zs + .2), .045, (1, .6, 1)); b.done('rim', M['iron'])
# Зарубки на прилавке — счёт, по пять
b = Build()
for g in range(2):
    gx, gz = X0 + .25 + g * .3, zc * .35 - .02 * g
    for i in range(4): b.box((gx + i * .042 + R(-.004, .004), YF + .049, gz + R(-.01, .01)), (.009, .012, .15 + R(-.02, .02)), Matrix.Rotation(R(-.08, .08), 3, 'Y'))
    b.box((gx + .062, YF + .048, gz), (.21, .012, .009), Matrix.Rotation(-.42, 3, 'Y'))
b.done('tally', M['scratch'], smooth=False)

# Костлявые руки вцепились в край прилавка
b = Build()
for s in (-1, 1):
    hx_ = XM + s * .28; b.ball((hx_, YF - .05, zc + .088), .075, (1, .95, .42), 16)
    for i in range(4):
        f = (i - 1.5) * .04; o_ = f * 1.25 + R(-.004, .004); lz_ = R(-.012, .012); p_ = [(hx_ + f, YF - .09, zc + .1), (hx_ + o_, YF - .155, zc + .122 + lz_), (hx_ + o_ * 1.05, YF - .213, zc + .075 + lz_), (hx_ + o_ * 1.03, YF - .222, zc - .03 + lz_)]
        b.tube(p_, lambda t: .0155 - .007 * t, 8); [b.ball(q, .0195, n=10) for q in p_[1:3]]
    b.tube([(hx_ - s * .06, YF - .05, zc + .09), (hx_ - s * .115, YF - .11, zc + .085), (hx_ - s * .12, YF - .17, zc + .068)], lambda t: .017 - .007 * t, 8)
b.done('hands', stone('bone', (.50, .40, .28, 1), (.34, .25, .16, 1), (.12, .07, .045, 1)))
# Кровавая ладонь съехала по прилавку
b = Build(); px_, pz_ = X1 - .30, zc * .36; yb = YF + .047   # выше нельзя: там жетоны
LOW = .5
b.ball((px_, yb, pz_), .062, (1, .06, 1.05), 18)
for i in range(4): a = -.42 + .27 * i; l = (.115, .135, .13, .105)[i]; b.tube([(px_ + math.sin(a) * .05, yb, pz_ + math.cos(a) * .05), (px_ + math.sin(a) * (.05 + l), yb, pz_ + math.cos(a) * (.05 + l))], .0155, 8)
b.tube([(px_ - .05, yb, pz_ - .01), (px_ - .125, yb, pz_ + .035)], .017, 8)
for x_, l in ((-.045, .30), (-.015, .44), (.02, .36), (.05, .22)): b.tube([(px_ + x_, yb, pz_ - .02), (px_ + x_ * 1.1 + .006, yb, pz_ - .05 - l * .6 * LOW), (px_ + x_ * 1.2, yb, pz_ - .05 - l * LOW)], lambda t: .017 - .013 * t, 8)
for v_ in b.bm.verts: v_.co.y = yb + (v_.co.y - yb) * .25 - .004
gore = N('gore'); gore.bsdf(dark(col(P + 'blood.700'), .8), .22); b.done('palm', gore.m)

# ---------- КАПЕЛЬНИЦА: СТОЙКА ----------
D = F(391, 634); yd = D.y; dx = D.x; hook = W(423, 184, yd); top = W(391, 166, yd).z
b = Build(); b.tube([(dx + .014 * math.sin(i * .9), yd, top * i / 24) for i in range(25)] + [(dx + .02 + .13 * (1 - math.cos(t)), yd, top + .13 * math.sin(t)) for t in (math.pi * i / 10 * .9 for i in range(1, 11))], lambda t: .046 - .02 * t, 12)
for a in (.6, 2.7, 4.6): b.tube([(dx, yd, .42), (dx + .2 * math.cos(a), yd + .2 * math.sin(a), .2), (dx + .36 * math.cos(a), yd + .36 * math.sin(a), .012)], lambda t: .034 - .006 * t, 10)
b.done('pole', M['wz'])
b = Build(); [b.ring((dx, yd, z_ + q * .022), .05, .011, (0, .1, 1)) for z_ in (.4, top * .62) for q in range(5)]; b.done('lash', M['rope'])
b = Build(); hx = dx + .28; hr = hx - hook.x; b.tube([(hx, yd, top + .03)] + [(hook.x + hr * math.cos(t), yd, hook.z + hr - hr * math.sin(t)) for t in (math.pi * 1.12 * i / 16 for i in range(17))], .01, 8); b.done('hook', M['iron'])   # крючок раскрыт вверх и дном ровно над серединой пакета: на нём висит петля

# ---------- ВЕШАЛКА ----------
G = F(488, 760); gy, gx = G.y, G.x; kg = k_at(gy); u = lambda px: (px - 300) / 100 / kg; zz = lambda py: EYE - (py - 300) / 100 / kg
b = Build(); b.box((gx, gy, zz(528) / 2), (.075, .075, zz(528)), jit=.004); b.done('rack', M['wz'], .012)
b = Build(); b.box((gx, gy - .02, zz(604)), (u(578) - u(398), .065, .075), Matrix.Rotation(.012, 3, 'Y'), .004); b.done('arm', M['wx'], .012)
b = Build()
for a in (.5, 2.64, 4.2, 5.2): b.tube([(gx, gy, .26), (gx + .3 * math.cos(a), gy + .26 * math.sin(a), .02)], .03, 8)
for px, py in ((426, 604), (549, 604), (426, 690)): b.cyl((u(px), gy - .03, zz(py) + .0), (u(px), gy - .13, zz(py) + .03), .013, .016, 10)
b.done('legs', M['wz'])
b = Build(); b.box(((gx + u(426)) / 2, gy - .01, zz(690)), (gx - u(426) + .08, .05, .055), jit=.003); b.done('arm2', M['wx'], .01)
b = Build(); [b.ring((gx, gy, zz(604) + q * .02 - .03), .058, .0095, (.25, 0, 1)) for q in range(4)]; b.done('lash2', M['rope'])
# Дощечки под числа: у вешалки и у рюкзака (места — WRATH_ROOM.plates)
b = Build(); b2 = Build()
for x0 in (414, 52):
    g = F(x0 + 73, 780); k = k_at(g.y); w_, h_ = 1.46 / k, .32 / k; c = Vector((g.x, g.y - .02, h_ / 2 + .005)); tilt = Matrix.Rotation(-.16, 3, 'X') @ Matrix.Rotation(R(-.012, .012), 3, 'Y')
    for i in range(2): b.box(c + tilt @ Vector((0, 0, (i - .5) * h_ * .52)), (w_ + R(0, .03), .03, h_ * .5), tilt, .003)
    b2.grid(lambda u_, v: c + tilt @ Vector(((u_ - .5) * w_ * .93, -.036 - .003 * math.sin(u_ * 9 + v * 4), (v - .5) * h_ * .86 + .004 * math.sin(u_ * 23))), 30, 8)
b.done('signs', M['wx'], .006); b2.done('sheets', M['paper'])
# Рюкзак и посох — своя половина похода
g = F(113, 752); k = k_at(g.y); pw, ph = 1.36 / k, 1.25 / k; px_, py_ = g.x, g.y
def bulge(x0, y0, z0, wx, wy, hz, e=.5):
    def f(u_, v):
        a, t = u_ * 2 * math.pi, (v - .5) * math.pi; sp = lambda q: math.copysign(abs(q) ** e, q); return Vector((x0 + wx * sp(math.cos(t)) * sp(math.cos(a)) * (1 + .03 * math.sin(a * 5 + v * 7)), y0 + wy * sp(math.cos(t)) * sp(math.sin(a)), z0 + hz * sp(math.sin(t)) * (1 + .02 * math.sin(a * 3))))
    return f
b = Build(); b.grid(bulge(px_, py_ + .16, ph * .5, pw * .5, .2, ph * .5), 72, 36); b.grid(bulge(px_, py_ - .04, ph * .3, pw * .33, .07, ph * .19), 48, 20); b.done('pack', M['hide'])
b = Build(); b.grid(lambda u_, v: Vector((px_ + (u_ - .5) * pw * (1.04 - .1 * max(0, v - .5)), py_ + .16 - .215 * math.sin(min(1, v * 1.5) * math.pi / 2) - .03 * v, ph * (1.02 - .06 * (1 - v) ** 2) - ph * .5 * max(0, v - .25) * 1.3 - .03 * math.sin(u_ * math.pi) * v)), 40, 24); o = b.done('flap', M['hide']); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .022
b = Build()
for s in (-1, 1): b.box((px_ + s * pw * .25, py_ - .112, ph * .5), (.045, .016, ph * .5), jit=.002); b.tube([(px_ + s * pw * .3, py_ + .3, ph * .95), (px_ + s * pw * .52, py_ + .3, ph * .7), (px_ + s * pw * .5, py_ + .26, ph * .2)], .02, 8)
b.done('straps', M['dz'], .004)
b = Build(); [b.ring((px_ + s * pw * .25, py_ - .126, ph * .4), .03, .007, (0, 1, 0), 1.2) for s in (-1, 1)]; b.done('buckle', M['steel'])
b = Build(); b.cyl((px_ - pw * .5, py_ + .17, ph * 1.08), (px_ + pw * .5, py_ + .17, ph * 1.08), .085, n=28); b.done('roll', cloth('blanket', dark(col(Q + 'cloth.500'), .8), dark(col(Q + 'cloth.700'), .7)), .02)
b = Build(); [b.ring((px_ + s * pw * .27, py_ + .17, ph * 1.08), .089, .011, (1, 0, 0)) for s in (-1, 1)]; b.done('tie', M['rope'])
sx = u(44); sz = zz(596); b = Build(); b.tube([(sx + .012 * math.sin(i * .8), py_ + .3 + .2 * i / 16, sz * i / 16) for i in range(17)] + [(sx + .065 * (1 - math.cos(t)), py_ + .5, sz + .065 * math.sin(t)) for t in (.4 * i for i in range(1, 12))], lambda t: .026 - .009 * t, 10); b.done('staff', M['wz'])

# ---------- РЕШЁТКА ----------
b = Build(); cx, q, h = A['gate']; gyy = .42; n = 6; zlow = .02
for i in range(n + 1):
    x = cx - q * .93 + 2 * q * .93 * i / n; b.box((x, gyy, 2.45), (.062, .05, 4.6), jit=.002); b.cyl((x, gyy, .16), (x, gyy, zlow), .05, .003, 4)
for z in [.42 + i * .47 for i in range(9)]:
    b.box((cx, gyy - .035, z), (2 * q, .028, .062), jit=.002)
    for i in range(n + 1): b.ball((cx - q * .93 + 2 * q * .93 * i / n, gyy - .055, z), .019, n=10)
grille = b.done('grille', M['iron'], .006, 1)

# ---------- ПАКЕТ ----------
bagY = yd; B0, B1 = W(392, 200, bagY), W(454, 298, bagY); bx, bw, bz0, bz1 = (B0.x + B1.x) / 2, (B1.x - B0.x) / 2, B1.z, B0.z
def bag(grow, z0, z1, thick):
    def f(u_, v):
        a = u_ * 2 * math.pi; t = v; hz = z0 + (z1 - z0) * t; e = min(1, min(t, 1 - t) / .13); e = math.sqrt(max(0, 1 - (1 - e) ** 2)); cs, sn = math.cos(a), math.sin(a)
        return Vector((bx + (bw - grow) * (.80 + .2 * e) * math.copysign(abs(cs) ** .55, cs), bagY + thick * e * (.35 + .65 * math.sin(math.pi * min(1, .16 + .84 * (1 - t))) ** .6) * math.copysign(abs(sn) ** .85, sn), hz))
    return f

b = Build(); b.grid(bag(0, bz0, bz1, .085), 64, 40)
# Плоского сварного края вокруг пакета нет нарочно: в игре он читался бледным
# прямоугольником под картинкой. Средний носик — под трубку, она начинается от него.
for s in (0, .42): b.cyl((bx + s * bw, bagY, bz0 + .01), (bx + s * bw, bagY, bz0 - .075), .02, n=12)
pl = N('plastic'); v = pl.coords(); g_ = pl.add('ShaderNodeBsdfGlossy', {'Color': (1, .97, .93, 1), 'Roughness': .16, 'Normal': pl.bump(pl.noise(v, 5, 4), .05)}); t_ = pl.add('ShaderNodeBsdfTransparent', {'Color': (.93, .9, .87, 1)}); d_ = pl.add('ShaderNodeBsdfDiffuse', {'Color': (.86, .82, .78, 1)})
fr = pl.add('ShaderNodeLayerWeight', {'Blend': .35}).outputs['Facing']; m1 = pl.add('ShaderNodeMixShader', {0: pl.math('MULTIPLY_ADD', fr, .42, .015), 1: t_.outputs[0], 2: d_.outputs[0]}); m2 = pl.add('ShaderNodeMixShader', {0: pl.math('MULTIPLY_ADD', fr, .42, .035), 1: m1.outputs[0], 2: g_.outputs[0]}); pl.t.links.new(m2.outputs[0], pl.out.inputs[0])
plastic = [b.done('plastic', pl.m)]
b = Build(); lt, lb = hook.z + .014, bz1 - .012; b.tube([(bx + .04 * math.sin(t), bagY, (lt + lb) / 2 + (lt - lb) / 2 * math.cos(t)) for t in (2 * math.pi * i / 24 for i in range(25))], .011, 8); plastic.append(b.done('loop', M['rope']))
b = Build(); [b.box((bx + bw * .84 - w_ / 2, bagY - .092, bz0 + (bz1 - bz0) * (.16 + .1 * i)), (w_, .003, .008)) for i, w_ in enumerate((.11, .065) * 4)]; plastic.append(b.done('ticks', plain('ticks', (.12, .05, .05, 1)), smooth=False))
b = Build(); lz = W(0, 249, bagY).z; b.grid(lambda u_, v: Vector((bx + (u_ - .5) * bw * 1.72, bagY - .098 + .012 * (2 * u_ - 1) ** 4, lz + (v - .5) * .27 + .004 * math.sin(u_ * 11))), 24, 6); plastic.append(b.done('label', M['paper']))
b = Build(); b.grid(bag(.014, bz0 + .012, bz1 - .012, .078), 64, 40); bl = N('blood'); lw = bl.add('ShaderNodeLayerWeight', {'Blend': .4}).outputs['Facing']
bl.bsdf(bl.mix(lw, (.42, .008, .006, 1), (.16, .003, .003, 1)), .12, Emission_Color=(.8, .02, .01, 1), Emission_Strength=.10); blood = b.done('blood', bl.m)

# ---------- КАДР ----------
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); co.location = (0, -CAM, EYE); co.rotation_euler = (math.pi / 2, 0, 0); cam.sensor_width = 36; cam.lens = 36 * CAM / 8; cam.shift_y = -.125; S.camera = co
S.render.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.samples = SPP; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.max_bounces = 5; C.diffuse_bounces = 3; C.glossy_bounces = 3; C.sample_clamp_indirect = 6; C.use_adaptive_sampling = True; C.adaptive_threshold = .03; C.caustics_reflective = C.caustics_refractive = False
S.render.resolution_x, S.render.resolution_y = round(600 * SC), round(800 * SC); S.render.film_transparent = True; S.view_settings.view_transform = 'Raw'
S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '16'; S.render.use_persistent_data = True
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 0
def lamp(kind, loc, energy, look=None, **kw):
    d = bpy.data.lights.new(kind, kind); d.energy = energy
    for k, v in kw.items(): setattr(d, k, v)
    o = bpy.data.objects.new(kind, d); S.collection.objects.link(o); o.location = loc
    if look is not None: o.rotation_euler = Vector(look).to_track_quat('-Z', 'Y').to_euler()
    return o
el = math.radians(25); sd = Vector((-1.78, -4.75, 0)).normalized(); sd = Vector((sd.x * math.cos(el), sd.y * math.cos(el), -math.sin(el)))
L = dict(
    # мягкий свет спереди-сверху: без него всё, что смотрит на нас, — чёрное
    cold=[lamp('AREA', (-2.4, -7.6, 4.7), 330, (2.0, 7.6, -3.4), size=3.2), lamp('AREA', (2.6, -6.5, 5.0), 90, (-1.5, 6, -3.2), size=3)],
    sun=[lamp('SUN', (0, 0, 9), 7.5, sd, angle=math.radians(1.6 + 8 * (1 - REAL))), lamp('AREA', (1.78, 1.25, 2.2), 95, (-.25, -1, -.25), shape='RECTANGLE', size=1.7, size_y=3.6)],
    lamp=[lamp('POINT', (LX, LY, LZ + .02), 42, shadow_soft_size=.035)],
    dusk=[lamp('AREA', (-1.745, 1.25, 2.4), 95, (.3, -1, -.45), shape='RECTANGLE', size=1.8, size_y=3.4)])
rim = lamp('AREA', (bx + .7, bagY + 1.3, W(0, 230, bagY).z + .5), 26, (-.5, -1, -.35), size=.9); rim.hide_render = True
def only(k):
    for g, ls in L.items():
        for o in ls: o.hide_render = g != k
    flame.hide_render = k != 'lamp'; bpy.data.materials['eye'].node_tree.nodes['Emission'].inputs[1].default_value = 2.6 if k == 'lamp' else 0
# SVINO_REGION=x,y,w,h (единицы комнаты) — пересчитать только кусок и вклеить его в
# уже готовые слои: подвинуть вещь стоит минуту вместо пятнадцати.
REGION = [float(v) for v in os.environ['SVINO_REGION'].split(',')] if os.environ.get('SVINO_REGION') else None
if REGION:
    x, y, w_, h_ = REGION; S.render.use_border = True; S.render.border_min_x, S.render.border_max_x = x / 600, (x + w_) / 600; S.render.border_min_y, S.render.border_max_y = 1 - (y + h_) / 800, 1 - y / 800
def shoot(name):
    path = f'{OUT}/{name}.exr'; S.render.filepath = path if not REGION else f'{OUT}/_part.exr'; bpy.ops.render.render(write_still=True)
    if REGION:
        import numpy as np
        ims = [bpy.data.images.load(p) for p in (path, S.render.filepath)]; W_, H_ = ims[0].size; a, b = [np.empty(W_ * H_ * 4, np.float32) for _ in ims]
        for im, q in zip(ims, (a, b)): im.pixels.foreach_get(q)
        a, b = a.reshape(H_, W_, 4), b.reshape(H_, W_, 4); r = 6; x0, x1, y0, y1 = [round(v) for v in (S.render.border_min_x * W_ + r, S.render.border_max_x * W_ - r, S.render.border_min_y * H_ + r, S.render.border_max_y * H_ - r)]
        a[y0:y1, x0:x1] = b[y0:y1, x0:x1]; ims[0].pixels.foreach_set(a.ravel()); ims[0].update(); ims[0].filepath_raw = path; ims[0].file_format = 'OPEN_EXR'; ims[0].save(); [bpy.data.images.remove(im) for im in ims]; os.remove(S.render.filepath)
    print('снято', name, flush=True)
# Солнце идёт сквозь решётку: поднята на 46% — в поле зрения низ, тень ложится дальше
UP = 4.33 * .46
grille.visible_camera = False; grille.location.z = UP
for o in (*plastic, blood): o.hide_render = True
for k in ('cold', 'sun', 'lamp', 'dusk'):
    if k in WANT: only(k); shoot(k)
if 'sunshut' in WANT: only('sun'); grille.location.z = 0; shoot('sunshut'); grille.location.z = UP
# Решётка и пакет — отдельными листами: решётка ездит, пакет качается, крови в нём
# бывает по-разному. Остальная комната в эти кадры светит, но сама не видна.
room = [o for o in S.objects if o.type == 'MESH' and o is not grille and o not in (*plastic, blood)]
def alone(name, show, lights, tint):
    for o in room: o.visible_camera = False
    for g, ls in L.items():
        for o in ls: o.hide_render = g not in lights; o.data.color = tint.get(g, (1, 1, 1))
    for o in show: o.hide_render = False; o.visible_camera = True
    shoot(name)
    for o in room: o.visible_camera = True
BACK = ('wall', 'mortar', 'ring', 'beam', 'chain', 'flag', 'under', 'sand', 'straw')
if 'lines' in WANT:
    # только форма, без света: из этих двух кадров grade.py выводит контур
    n = N('norm'); g_ = n.add('ShaderNodeNewGeometry'); e = n.add('ShaderNodeEmission', {'Color': n.add('ShaderNodeVectorMath', {0: g_.outputs['Normal'], 1: (.5, .5, .5), 2: (.5, .5, .5)}, operation='MULTIPLY_ADD').outputs[0], 'Strength': 1.0}); n.t.links.new(e.outputs[0], n.out.inputs[0])
    d = N('dist'); e = d.add('ShaderNodeEmission', {'Color': (1, 1, 1, 1), 'Strength': d.math('MULTIPLY', d.add('ShaderNodeCameraData').outputs['View Z Depth'], .01)}); d.t.links.new(e.outputs[0], d.out.inputs[0])
    grille.hide_render = True; C.use_denoising = False; C.samples = 12; straw = S.objects['straw']; straw.hide_render = True   # тысяча былинок обводкой — грязь
    # вещи и фон порознь: вещам grade.py даёт контур и цвет, фону — тишину
    k = N('ids'); e = k.add('ShaderNodeEmission', {'Color': k.add('ShaderNodeObjectInfo').outputs['Color'], 'Strength': 1.0}); k.t.links.new(e.outputs[0], k.out.inputs[0])
    for o in room: q = 0 if o.name in BACK else 1; o.color = (q, q, q, 1)
    for name, q in (('norm', n.m), ('dist', d.m), ('ids', k.m)): bpy.context.view_layer.material_override = q; shoot(name)
    bpy.context.view_layer.material_override = None; grille.hide_render = straw.hide_render = False; C.use_denoising = True; C.samples = SPP
T = dict(cold=(.78, .92, 1.1), sun=(1, .74, .46), lamp=(1, .42, .14))
if 'grid' in WANT: grille.location.z = 0; alone('grid', [grille], ('cold', 'sun'), T); grille.visible_camera = False; grille.location.z = UP
if 'bag' in WANT:
    grille.hide_render = True; rim.hide_render = False; C.samples = SPP * 6; C.use_adaptive_sampling = False; alone('bag', plastic, ('cold', 'sun', 'lamp'), T)
    for o in plastic: o.hide_render = True
    alone('blood', [blood], ('cold', 'sun', 'lamp'), T)
