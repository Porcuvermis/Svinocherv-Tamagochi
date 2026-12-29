# ================= КАЗАРМА ГНЕВА: ДАЛИ ЗА ПРОЁМАМИ =================
# Арена за воротами и дорога похода. Та же камера, что в scene.py; кадр — кусок
# мира с запасом на отставание дали (0.25 хода камеры). Дымку по глубине и небо
# кладёт grade.py: ему отдаются свет и расстояние.
#   bl/bin/python tools/room-bake/far.py <папка> arena|road [размер] [лучей]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUT, WHAT = os.path.abspath(sys.argv[1]), sys.argv[2]; SC = float(sys.argv[3]) if len(sys.argv) > 3 else 1; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 32
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; P = 'wrathRoom.'; Q = 'wrathScene.'
def lamp(kind, loc, energy, look, **kw):
    d = bpy.data.lights.new(kind, kind); d.energy = energy
    for k, v in kw.items(): setattr(d, k, v)
    o = bpy.data.objects.new(kind, d); S.collection.objects.link(o); o.location = loc; o.rotation_euler = Vector(look).to_track_quat('-Z', 'Y').to_euler(); return o
sandm = stone('sand', col(Q + 'sand.100'), dark(col(Q + 'sand.100'), .8), col(Q + 'sand.300'), None, True)
if WHAT == 'arena':
    BOX = (376, 90, 256, 446); cx, cy, r0 = 7.4, 4.0, 21.0; st = stone('st', dark(col(Q + 'sand.100'), 1.1), col(Q + 'sand.300'), col(Q + 'sand.500')); pt = lambda a, r, z: Vector((cx + r * math.sin(a), cy + r * math.cos(a), z))
    b = Build(); b.grid(lambda u, v: Vector((-14 + 46 * u, -1 + 34 * v, .05 * noise.noise(Vector((u * 60, v * 50, 0))) + .02 * noise.noise(Vector((u * 260, v * 220, 0))))), 200, 160); b.done('ground', sandm)
    b = Build(); NN = 46; A0, A1 = -.75, .6; da = (A1 - A0) / NN; rot = lambda a: Matrix.Rotation(-a, 3, 'Z')
    for i in range(NN):
        a = A0 + da * (i + .5)
        b.box(pt(a, r0, .95), (r0 * da - .02, .5, 1.9), rot(a), .01); b.box(pt(a, r0 - .08, 1.98), (r0 * da - .01, .7, .16), rot(a), .008)
        for k in range(11): b.box(pt(a, r0 + .6 + k * .62, 2.0 + k * .43), (r0 * da * 1.4, .7, .5), rot(a), .01)
        b.box(pt(a, r0 + 8, 8.2), (r0 * da * 1.5 * .32, .7, 2.9), rot(a), .01); b.box(pt(a, r0 + 8, 9.9), (r0 * da * 1.5, .9, .5), rot(a), .01)
        b.tube([pt(a + da / 2 - da * .36 * math.cos(t), r0 + 7.7, 9.1 + .72 * math.sin(t)) for t in (math.pi * k / 10 for k in range(11))], .17, 6)
    b.done('stands', st, .03, 1)
    b = Build(); [b.box(pt(A0 + da * (i + .5), r0 + 10, 8), (3, .2, 5), rot(A0 + da * (i + .5))) for i in range(NN)]; b.done('behind', plain('dk', (.16, .09, .05, 1)))
    # Толпа: пятна вместо людей — дальше, чем видно лица
    # один человек на цвет, остальные — его копии: тысячи тел в одном предмете
    # собираются минутами
    for j, c in enumerate(((.30, .10, .07), (.42, .30, .18), (.16, .12, .12), (.55, .45, .32), (.22, .18, .28))):
        for arm in (0, 1):
            b = Build(); b.ball((0, 0, .24), .17, (.95, .7, 1.7), 8); b.ball((0, -.02, .62), .1, n=8)
            if arm: b.tube([(.1, 0, .4), (.2, -.05, .9)], .04, 5)
            one = b.done('man', plain('c%d' % j, c + (1,)))
            for i in range(90 if arm else 480):
                k = rnd.randrange(11); a = R(A0, A1); o = one if not i else bpy.data.objects.new('man', one.data)
                if i: S.collection.objects.link(o)
                o.location = pt(a, r0 + .75 + k * .62 + R(-.12, .12), 2.28 + k * .43); o.scale = (R(.8, 1.2),) * 3; o.rotation_euler = (0, 0, R(-.5, .5))
    b = Build()
    for i in range(3, NN, 7):
        a = A0 + da * i; o_, w_ = pt(a, r0 - .36, 1.95), .62; t = Vector((math.cos(a), -math.sin(a), 0)); b.grid(lambda u, v: o_ + t * (u - .5) * 2 * w_ + Vector((0, -.05 - .05 * math.sin(u * 11 + v * 3), -1.5 * v - .22 * v * (1 - abs(u - .5) * 2))), 14, 10)
    b.done('flags', cloth('fl', col(Q + 'cloth.300'), col(Q + 'cloth.500')))
    b = Build(); [b.box((R(3, 11), R(3, 12), .05), (R(.1, .4), .05, .04), Matrix.Rotation(R(0, 3), 3, 'Z')) for i in range(16)]; b.done('bits', wood('w', col(Q + 'wood.300'), col(Q + 'wood.500'), col(Q + 'wood.700'), 'x'))
    lamp('SUN', (0, 0, 40), 4.6, (-.8, -.12, -.52), angle=.03); lamp('SUN', (0, 0, 40), 1.1, (.45, 1, -.55), angle=.9)
else:
    BOX = (-34, 76, 268, 460)
    ss = lambda a, b_, x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b_ - a))))
    def road(y): return -1.745 * (9 + y) / 9 + (1.15 * math.sin(y * .52 + .5) * ss(1, 9, y) if y < 19 else 0) + (2.6 * math.sin(y * .21 + 1.6) if y >= 19 else 0) * ss(19, 24, y)
    def zt(x, y):
        z = -.55 * ss(2, 8, y) + 3.15 * ss(10, 19, y) - 2.6 * ss(19.5, 26, y) + 6.3 * ss(27, 45, y); side = (x - road(y)); z += .10 * min(4, abs(side)) ** 1.2 * ss(3, 9, y) * (1 - .6 * ss(24, 40, y)); return z + .16 * noise.noise(Vector((x * .55, y * .55, 0))) + .05 * noise.noise(Vector((x * 2.2, y * 2.2, 4)))
    gm = N('grass'); v = gm.coords(); at = gm.add('ShaderNodeAttribute', attribute_name='road').outputs['Fac']; g_ = gm.noise(v, 1.3, 6); f_ = gm.noise(v, 14, 5, .7)
    base = gm.ramp(gm.math('MULTIPLY_ADD', g_, .6, gm.math('MULTIPLY', f_, .4)), [(.35, dark(col(P + 'hills.near'), .7)), (.6, col(P + 'hills.near')), (.75, (.16, .2, .1, 1))]); base = gm.mix(at, base, gm.ramp(f_, [(.3, dark(col(P + 'hills.road'), .5)), (.7, col(P + 'hills.road'))])); gm.bsdf(base, .95, gm.bump(gm.math('MULTIPLY_ADD', f_, .7, g_), .12))
    b = Build(); NX, NY = 260, 380; vs = b.grid(lambda u, v: (lambda y: Vector(((-1.745 + (u - .5) * 7.4) * (9 + y) / 9, y, zt((-1.745 + (u - .5) * 7.4) * (9 + y) / 9, y))))(-.1 + 55 * v ** 1.6), NX, NY); o = b.done('land', gm.m)
    a_ = o.data.attributes.new('road', 'FLOAT', 'POINT')
    for i, q in enumerate(o.data.vertices):
        x, y = q.co.x, q.co.y; w_ = (.62 if y < 19 else .8) * (1 + .25 * noise.noise(Vector((x * 2, y * 2, 9)))); a_.data[i].value = 1 - ss(w_ * .7, w_ * 1.15, abs(x - road(y)))
    b = Build(); n = 0
    while n < 120:
        y = R(5.2, 14.0) if n < 78 else R(27, 40); x = road(y) + rnd.choice((-1, 1)) * R(1.15, 4.8) * (1 if y < 20 else 2.2); h = R(1.1, 1.9) * (1 if y < 20 else 1.25); z = zt(x, y); n += 1; b.cyl((x, y, z - .1), (x, y, z + h * .3), .05 * h, n=6)
        # ярусы рваные: лапы разной длины, концы обвисли — ровный конус читается игрушкой
        for k in range(9):
            t = k / 9; zz_ = z + h * (.14 + .86 * t); r_ = h * .25 * (1 - t) ** .85 * R(.85, 1.12) + .03; m_ = 26; turn = R(0, 6); tip = (x + R(-.03, .03), y, zz_ + h * .2)
            for v_ in b.cyl((x, y, zz_), tip, r_, .01, m_):
                if v_.co.z < zz_ + .02: a_ = math.atan2(v_.co.y - y, v_.co.x - x); q = .72 + .28 * abs(math.sin(a_ * 4.5 + turn)) + R(-.16, .2); v_.co.x = x + (v_.co.x - x) * q; v_.co.y = y + (v_.co.y - y) * q; v_.co.z -= h * .045 * q * q + R(0, .03) * h
    b.done('pines', cloth('pine', dark(col(P + 'hills.pine'), 1.5), dark(col(P + 'hills.pine'), .6)))
    b = Build()
    for i in range(34):
        y = R(14.6, 18.9); x = road(y) + rnd.choice((-1, 1)) * R(.95, 4.4); z = zt(x, y); t = Matrix.Rotation(R(-.14, .14), 3, 'Y') @ Matrix.Rotation(R(-.2, .2), 3, 'Z'); s = R(1.15, 1.7)
        if i % 3: b.box((x, y, z + .3 * s), (.34 * s, .1, .62 * s), t, .008); b.cyl((x, y - .05, z + .6 * s), (x, y + .05, z + .6 * s), .17 * s, n=16)
        else: b.box((x, y, z + .42 * s), (.1 * s, .1, .95 * s), t, .006); b.box((x, y, z + .6 * s), (.5 * s, .1, .1 * s), t, .006)
    b.done('tombs', stone('tb', col(P + 'cold.300'), col(P + 'cold.500'), col(P + 'cold.700')), .02)
    b = Build()
    for x0_, y in ((-7.9, 17.5), (1.4, 18)):
        z = zt(x0_, y); tr = [Vector((x0_ + .1 * math.sin(i), y, z + i * .34)) for i in range(7)]; b.tube(tr, lambda t: .11 - .08 * t, 7)
        for i in range(2, 7):
            for s in (-1, 1): p0 = tr[i]; p1 = p0 + Vector((s * R(.35, .7), R(-.2, .2), R(.15, .45))); p2 = p1 + Vector((s * R(.1, .35), 0, R(.1, .35))); b.tube([p0, p1, p2], lambda t: .045 - .035 * t, 5); b.tube([p1, p1 + Vector((s * .1, 0, .35))], lambda t: .022 - .015 * t, 5)
    b.done('dead', plain('dt', (.03, .022, .02, 1)))
    # Замок на дальнем холме
    cx, cy = road(46) + .2, 47; cz = zt(cx, cy) - .3; cs = stone('cs', col(P + 'hills.far'), dark(col(P + 'hills.far'), .7), dark(col(P + 'hills.mid'), .8)); b = Build(); r_ = Build(); win = Build()
    def tower(x, h, w, y=0, roof=1):
        b.cyl((cx + x, cy + y, cz), (cx + x, cy + y, cz + h), w, n=14); b.cyl((cx + x, cy + y, cz + h - .1), (cx + x, cy + y, cz + h + .35), w * 1.2, n=14)
        if roof: r_.cyl((cx + x, cy + y, cz + h + .35), (cx + x, cy + y, cz + h + .35 + w * 3.4), w * 1.28, .01, 14)
        else: [b.box((cx + x + w * 1.1 * math.cos(q), cy + y + w * 1.1 * math.sin(q), cz + h + .5), (.2, .2, .4), Matrix.Rotation(q, 3, 'Z')) for q in (math.pi * i / 4 for i in range(8))]
        for i in range(int(h / 1.7)):
            if rnd.random() < .75: win.box((cx + x + R(-.3, .3) * w, cy + y - w - .01, cz + 1.3 + i * 1.6), (.13, .12, .34))
    for x, h, w, y, q in ((0, 6.0, .8, 1, 1), (-1.9, 4.2, .58, 0, 1), (1.8, 4.9, .55, 0, 1), (-3.3, 3.0, .52, -.6, 0), (3.2, 3.2, .52, -.6, 0), (.85, 4.9, .36, .2, 1)): tower(x, h, w, y, q)
    b.box((cx, cy, cz + 1.2), (6.4, 1.3, 2.4)); [b.box((cx - 3.1 + i * .48, cy - .6, cz + 2.52), (.25, .25, .34)) for i in range(14)]; b.done('castle', cs, .02, 1); r_.done('roofs', cloth('rf', dark(col(P + 'dusk.900'), .9), dark(col(P + 'dusk.900'), .4))); win.done('windows', glow('w', (1, .5, .14, 1), 5))
    lamp('SUN', (0, 0, 40), 2.6, (-.75, -.62, -.42), angle=.05, color=(1, .62, .42)); lamp('SUN', (0, 0, 40), 1.35, (.35, 1, -.8), angle=1.4, color=(.62, .66, 1))
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); co.location = (0, -CAM, EYE); co.rotation_euler = (math.pi / 2, 0, 0); S.camera = co
# Тот же глаз, но кадр — только свой кусок: сдвигом линзы, перспектива не меняется
x, y, w, h = BOX; big = max(w, h); cam.sensor_width = 36; cam.lens = 36 * CAM / (big / 100); cam.shift_x = (x + w / 2 - 300) / big; cam.shift_y = (300 - (y + h / 2)) / big; cam.clip_end = 300
S.render.engine = 'CYCLES'; C = S.cycles; C.samples = SPP; C.use_denoising = True; C.max_bounces = 3; C.use_adaptive_sampling = True; C.adaptive_threshold = .04
S.render.resolution_x, S.render.resolution_y = round(w * SC), round(h * SC); S.render.film_transparent = True; S.view_settings.view_transform = 'Raw'
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, .86, .66, 1) if WHAT == 'arena' else (.42, .34, .62, 1); bg.inputs[1].default_value = .3 if WHAT == 'arena' else .3
S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '16'
S.render.filepath = f'{OUT}/{WHAT}.exr'; bpy.ops.render.render(write_still=True)
# Расстояние — вторым кадром: у всего один светящийся материал «сколько до глаза»
n = N('far'); cd = n.add('ShaderNodeCameraData').outputs['View Z Depth']; e = n.add('ShaderNodeEmission', {'Color': (1, 1, 1, 1), 'Strength': n.math('MULTIPLY', cd, .01)}); n.t.links.new(e.outputs[0], n.out.inputs[0])
bpy.context.view_layer.material_override = n.m; C.samples = 8; C.use_denoising = False; C.max_bounces = 0; bg.inputs[1].default_value = 0
S.render.filepath = f'{OUT}/{WHAT}-far.exr'; bpy.ops.render.render(write_still=True); print('снято', WHAT)
