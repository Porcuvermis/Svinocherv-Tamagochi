# ================= КАЗАРМА ГНЕВА: НАБОР ДЛЯ СЦЕНЫ =================
# Кирпичики для scene.py: место с экрана → точка в комнате, материалы, камни,
# доски, верёвки, цепи. Цвета — из src/core/palette.js, своих тут нет.
import bpy, bmesh, math, random, json, subprocess, os
from mathutils import Vector, noise, Matrix
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
PAL = json.loads(subprocess.check_output(['node', '-e', "const b={};require('vm').runInNewContext(require('fs').readFileSync('src/core/palette.js','utf8')+';this.P=PALETTE',b);console.log(JSON.stringify(b.P))"], cwd=ROOT))
def col(path):
    v = PAL
    for k in path.split('.'): v = v[k]
    c = [int(v[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(q / 12.92 if q <= .04045 else ((q + .055) / 1.055) ** 2.4 for q in c) + (1,)

# ---------- ЭКРАН → КОМНАТА ----------
# Мир казармы 600×800 (WRATH_ROOM). Стена — плоскость Y=0, на ней 100 единиц
# экрана = 1. Глаз — на высоте 2.3 напротив x=300, в девяти шагах от стены.
CAM, EYE, HOR = 9.0, 2.3, 300
def k_at(y): return CAM / (CAM + y)
def W(px, py, y=0.0):
    s = k_at(y); return Vector(((px - 300) / 100 / s, y, EYE - (py - HOR) / 100 / s))
def F(px, py):
    s = (py - HOR) / 230; y = CAM / s - CAM; return Vector(((px - 300) / 100 / s, y, 0))

rnd = random.Random(7)
def R(a, b): return a + (b - a) * rnd.random()

# ---------- МАТЕРИАЛЫ ----------
# ---------- СКОЛЬКО ФОТОГРАФИИ ----------
# 1 — всё зерно, трещины и поры; 0 — ровная заливка. Полная фактура перетягивала
# взгляд с вещей на стену (отзывы игрока: «снизь до 60%», потом «ещё на 10%»): комната — сцена, а не
# герой. Гаснет сначала самое мелкое: крупное пятно и стёртая грань — это рисунок,
# а поры и волокна — фотография.
REAL = float(os.environ.get('SVINO_REAL', .5)); FINE = REAL ** 3
class N:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
        s.out = s.add('ShaderNodeOutputMaterial')
    def add(s, kind, inputs=None, **props):
        n = s.t.nodes.new(kind)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in (inputs or {}).items(): s.put(n, k, v)
        return n
    def put(s, n, k, v):
        i = n.inputs[k]
        if hasattr(v, 'is_output'): s.t.links.new(v, i)
        else: i.default_value = v
    def math(s, op, a, b=0.0, c=0.0, clamp=False):
        n = s.add('ShaderNodeMath', operation=op, use_clamp=clamp); s.put(n, 0, a); s.put(n, 1, b)
        if op in ('MULTIPLY_ADD', 'SMOOTH_MIN', 'WRAP'): s.put(n, 2, c)
        return n.outputs[0]
    def ramp(s, f, stops, ease='EASE'):
        n = s.add('ShaderNodeValToRGB', {'Fac': f}); r = n.color_ramp; r.interpolation = ease
        while len(r.elements) < len(stops): r.elements.new(.5)
        for e, (p, c) in zip(r.elements, stops): e.position = p; e.color = c if hasattr(c, '__len__') else (c, c, c, 1)
        return n.outputs[0]
    def noise(s, v, scale, detail=6, rough=.6, dist=0.0): return s.add('ShaderNodeTexNoise', {'Vector': v, 'Scale': scale, 'Detail': detail * REAL ** 2, 'Roughness': rough * (.55 + .45 * REAL), 'Distortion': dist}).outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.add('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        s.put(n, 0, f); s.put(n, 6, a); s.put(n, 7, b); return n.outputs[2]
    def bsdf(s, color, rough, normal=None, metal=0.0, **kw):
        n = s.add('ShaderNodeBsdfPrincipled', {'Base Color': color, 'Roughness': rough, 'Metallic': metal})
        if normal is not None: s.put(n, 'Normal', normal)
        for k, v in kw.items(): s.put(n, k.replace('_', ' '), v)
        s.t.links.new(n.outputs[0], s.out.inputs[0]); return n
    # Координаты: свои у каждого камня и доски (атрибут rnd), вытянутые вдоль axis.
    def coords(s, stretch=(1, 1, 1)):
        g = s.add('ShaderNodeNewGeometry'); a = s.add('ShaderNodeAttribute', attribute_name='rnd'); s.rnd = a.outputs['Fac']
        off = s.add('ShaderNodeCombineXYZ', {0: s.math('MULTIPLY', s.rnd, 37.0), 1: s.math('MULTIPLY', s.rnd, 91.0), 2: s.math('MULTIPLY', s.rnd, 53.0)})
        m = s.add('ShaderNodeVectorMath', operation='MULTIPLY'); s.put(m, 0, g.outputs['Position']); s.put(m, 1, stretch)
        p = s.add('ShaderNodeVectorMath', operation='ADD'); s.put(p, 0, m.outputs[0]); s.put(p, 1, off.outputs[0]); s.geo = g
        return p.outputs[0]
    # Стёртые грани: где скруглённая нормаль расходится с настоящей.
    def edge(s, r=.03):
        b = s.add('ShaderNodeBevel', {'Radius': r}, samples=6); d = s.add('ShaderNodeVectorMath', operation='DOT_PRODUCT')
        s.put(d, 0, b.outputs[0]); s.put(d, 1, s.geo.outputs['True Normal']); s.soft = b.outputs[0]
        return s.math('MULTIPLY', s.math('SUBTRACT', 1.0, d.outputs['Value']), 4.0, clamp=True)
    def ao(s, dist=.25):
        n = s.add('ShaderNodeAmbientOcclusion', {'Distance': dist}, samples=6); return n.outputs['AO']
    def bump(s, h, dist, strength=1.0, normal=None):
        n = s.add('ShaderNodeBump', {'Height': h, 'Distance': dist * REAL ** 2, 'Strength': strength})
        if normal is not None: s.put(n, 'Normal', normal)
        return n.outputs[0]

def dark(c, k): return tuple(q * k for q in c[:3]) + (1,)
# Кровавый след волочения: полоса вдоль x = a + b·y + c·y², в конце лужа. Свежая —
# темнее и мокрее засохших пятен. Отдаёт маску: цвет и блеск ставит материал.
def drag(n, a, b, c, w, y0, y1, pool):
    s_ = n.add('ShaderNodeSeparateXYZ', {0: v0(n)}).outputs; x, y = s_[0], s_[1]; mid = n.math('ADD', a, n.math('MULTIPLY', y, n.math('MULTIPLY_ADD', y, c, b)))
    st = n.noise(n.add('ShaderNodeVectorMath', {0: v0(n), 1: (13, .9, 1)}, operation='MULTIPLY').outputs[0], 1, 4, .7); big = n.noise(v0(n), 2.6, 5, .65)
    d = n.math('ADD', n.math('ABSOLUTE', n.math('SUBTRACT', x, mid)), n.math('MULTIPLY', n.math('SUBTRACT', big, .5), .34)); band = n.ramp(n.math('DIVIDE', d, w), [(.35, 1.0), (1.0, 0.0)])
    ends = n.math('MULTIPLY', n.ramp(n.math('SUBTRACT', y0, y), [(.0, 0.0), (.2, 1.0)]), n.ramp(n.math('SUBTRACT', y, y1), [(.0, 0.0), (.15, 1.0)])); m = n.math('MULTIPLY', n.math('MULTIPLY', band, ends), n.ramp(st, [(.38, 0.0), (.50, 1.0)]))
    if not pool: return m
    q = n.math('SQRT', n.math('ADD', n.math('POWER', n.math('SUBTRACT', x, pool[0]), 2.0), n.math('POWER', n.math('MULTIPLY', n.math('SUBTRACT', y, pool[1]), .8), 2.0))); q = n.math('ADD', q, n.math('MULTIPLY', n.math('SUBTRACT', big, .5), .8))
    return n.math('MAXIMUM', m, n.ramp(n.math('DIVIDE', q, pool[2]), [(.92, 1.0), (1.0, 0.0)]))
def stone(name, a, b, c, wet=None, blood=False, trail=None):
    n = N(name); v = n.coords(); e = n.edge(.035); big = n.noise(v, 2.2, 5); mid = n.noise(v, 9, 8, .68); fine = n.noise(v, 60, 4, .7)
    base = n.ramp(n.math('MULTIPLY_ADD', mid, .55, n.math('MULTIPLY', big, .45)), [(.28 - .2 * (1 - REAL), c), (.5, b), (.74 + .2 * (1 - REAL), a)])
    base = n.mix(1.0, base, n.ramp(n.rnd, [(0, 1 - .28 * REAL), (1, 1 + .18 * REAL)], 'LINEAR'), 'MULTIPLY')
    base = n.mix(n.math('MULTIPLY', e, n.ramp(mid, [(.4, 0.1), (.62, .75)])), base, dark(a, 1.35))
    pits = n.ramp(n.noise(v, 16, 3, .5), [(.30, 1.0), (.38, 0.0)])
    crack = n.add('ShaderNodeTexVoronoi', {'Vector': n.add('ShaderNodeVectorMath', {0: v, 1: n.add('ShaderNodeTexNoise', {'Vector': v, 'Scale': 2.2, 'Detail': 4.0}).outputs[1], 2: (.22, .22, .22)}, operation='MULTIPLY_ADD').outputs[0], 'Scale': 1.1}, feature='DISTANCE_TO_EDGE').outputs[0]
    cr = n.math('MULTIPLY', n.ramp(crack, [(.0, 1.0), (.012, 0.0)]), n.ramp(big, [(.56, 0.0), (.66, 1.0)]))
    base = n.mix(n.math('MULTIPLY', pits, .55 * FINE), base, dark(c, .5)); base = n.mix(n.math('MULTIPLY', cr, .85 * FINE), base, dark(c, .25))
    grime = n.ramp(n.ao(.3), [(.35, 0.0), (.85, 1.0)]); base = n.mix(1.0, base, n.mix(grime, dark(c, 1.0), (1, 1, 1, 1)), 'MULTIPLY')
    if blood:
        # засохшая кровь: пятна, у края гуще — так она и сохнет
        q = n.noise(v0(n), 1.15, 4, .62, .6); m = n.ramp(q, [(.60, 0.0), (.625, 1.0)]); rim = n.ramp(q, [(.60, 0.0), (.62, 1.0), (.66, .25)])
        base = n.mix(n.math('MULTIPLY', m, .72 * REAL ** 1.5), base, dark(col('wrathRoom.blood.700'), .42)); base = n.mix(n.math('MULTIPLY', rim, .5 * REAL ** 2), base, dark(col('wrathRoom.blood.700'), .18))
    else: base = filth(n, base, c, 1.0, .04)
    rough = n.ramp(mid, [(.3, .95), (.7, .7)])
    if wet:
        w = n.ramp(n.noise(v0(n), wet, 3, .5), [(.62, 0.0), (.68, 1.0)]); rough = n.mix(n.math('MULTIPLY', w, FINE), rough, (.12, .12, .12, 1)); base = n.mix(n.math('MULTIPLY', w, REAL), base, (.42, .4, .4, 1), 'MULTIPLY')
    flat = 1.0; kw = {}
    if trail:
        m = drag(n, *trail); clot = n.ramp(n.noise(v0(n), 5.5, 5, .65), [(.36, dark(col('wrathRoom.blood.700'), .07)), (.60, dark(col('wrathRoom.blood.700'), .30))]); base = n.mix(n.math('MULTIPLY', m, .94 * REAL), base, n.mix(n.ramp(m, [(.35, 1.0), (.95, 0.0)]), clot, dark(col('wrathRoom.blood.700'), .10))); rough = n.mix(m, rough, (.8, .8, .8, 1)); kw = dict(Specular_IOR_Level=n.math('SUBTRACT', .5, n.math('MULTIPLY', m, .5)))   # солнце светит нам в лицо: всякий блеск на крови давал белое пятно
        flat = n.math('SUBTRACT', 1.0, n.math('MULTIPLY', m, .6))
    h = n.math('ADD', n.math('MULTIPLY', mid, .8), n.math('MULTIPLY', fine, .16)); h = n.math('SUBTRACT', h, n.math('MULTIPLY', pits, .35)); h = n.math('SUBTRACT', h, n.math('MULTIPLY', cr, .8))
    n.bsdf(base, rough, n.bump(h, .035, flat, n.soft), **kw); return n.m
# Общая грязь комнаты: потёки сверху вниз, копоть и кровь брызгами, одни на всё.
# Брызги — только при полной фактуре: без зерна они слипаются в бурые овалы.
def filth(n, base, c, k=1.0, gore=.0):
    p = v0(n); s_ = n.add('ShaderNodeVectorMath', {0: p, 1: (5.5, 5.5, .55)}, operation='MULTIPLY').outputs[0]; run = n.ramp(n.noise(s_, 1, 5, .6), [(.52, 0.0), (.7, 1.0)]); soot = n.ramp(n.noise(p, .8, 5, .65), [(.45, 0.0), (.72, 1.0)])
    base = n.mix(n.math('MULTIPLY', run, .55 * k * REAL ** 2), base, dark(c, .45)); base = n.mix(n.math('MULTIPLY', soot, .5 * k * REAL), base, dark(c, .35))
    if gore and REAL > .7: q = n.noise(n.add('ShaderNodeVectorMath', {0: p, 1: (3, 3, 1.5)}, operation='MULTIPLY').outputs[0], 1.3, 7, .72); base = n.mix(n.ramp(q, [(.70 - gore, 0.0), (.72 - gore, .85)]), base, dark(col('wrathRoom.blood.700'), .35))
    return base
def v0(n): return n.geo.outputs['Position']
def wood(name, a, b, c, axis, gloss=.62, wear=.8):
    st = {'x': (.9, 11, 11), 'y': (11, .9, 11), 'z': (11, 11, .9)}[axis]
    n = N(name); v = n.coords(st); e = n.edge(.02); g = n.noise(v, 1.6, 7, .62, 1.4); fib = n.noise(v, 9, 4, .7); big = n.noise(v0(n), 2.4, 4)
    base = n.ramp(n.math('MULTIPLY_ADD', g, 1 - .3 * FINE, n.math('MULTIPLY', fib, .3 * FINE)), [(.30 - .15 * (1 - REAL), c), (.47, b), (.68 + .15 * (1 - REAL), a)])
    base = n.mix(1.0, base, n.ramp(n.rnd, [(0, .68), (1, 1.2)], 'LINEAR'), 'MULTIPLY')
    base = n.mix(n.math('MULTIPLY', e, wear), base, dark(a, 1.25))
    split = n.ramp(n.noise(v, 2.6, 2, .4, .8), [(.30, 1.0), (.345, 0.0)]); base = n.mix(n.math('MULTIPLY', split, .8 * REAL ** 2), base, dark(c, .25))
    base = n.mix(n.ramp(big, [(.45, 0.0), (.75, .55)]), base, dark(c, .6))
    base = n.mix(1.0, base, n.mix(n.ramp(n.ao(.2), [(.3, 0.0), (.85, 1.0)]), dark(c, .9), (1, 1, 1, 1)), 'MULTIPLY')
    h = n.math('SUBTRACT', n.math('MULTIPLY_ADD', g, .7, n.math('MULTIPLY', fib, .35)), n.math('MULTIPLY', split, .9))
    n.bsdf(base, n.ramp(g, [(.3, .85), (.7, gloss)]), n.bump(h, .018, 1.0, n.soft)); return n.m
def iron(name, a, b, rust, amount=.5, rough=.38):
    n = N(name); v = n.coords(); e = n.edge(.018); m = n.noise(v, 7, 7, .66); f = n.noise(v, 34, 5, .7)
    r = n.ramp(n.math('MULTIPLY_ADD', m, .75, n.math('MULTIPLY', f, .25)), [(.62 - amount * .28 * REAL, 0.0), (.72 - amount * .22 * REAL, 1.0)])
    r = n.math('MULTIPLY', r, n.math('SUBTRACT', 1.0, n.math('MULTIPLY', e, .7)))
    base = n.mix(e, n.ramp(m, [(.3, b), (.7, a)]), dark(a, 1.5)); rc = n.ramp(f, [(.3, dark(rust, .35)), (.7, rust)])
    n.bsdf(n.mix(r, base, rc), n.mix(r, (rough,) * 3 + (1,), (.92, .92, .92, 1)), n.bump(n.math('MULTIPLY_ADD', r, .5, n.math('MULTIPLY', f, .6)), .012, 1.0, n.soft), n.math('SUBTRACT', 1.0, r)); return n.m
def leather(name, a, b, c):
    n = N(name); v = n.coords(); e = n.edge(.03); big = n.noise(v, 3, 6, .65); cell = n.add('ShaderNodeTexVoronoi', {'Vector': v, 'Scale': 46.0}).outputs[0]
    base = n.mix(n.math('MULTIPLY', e, .8), n.ramp(big, [(.3 - .45 * (1 - REAL), c), (.5, b), (.72 + .45 * (1 - REAL), a)]), dark(a, 1.4)); base = n.mix(1.0, base, n.mix(n.ramp(n.ao(.15), [(.3, 0.0), (.85, 1.0)]), dark(c, .8), (1, 1, 1, 1)), 'MULTIPLY')
    n.bsdf(base, n.ramp(big, [(.3, 1 - .38 * REAL ** 2), (.7, 1 - .1 * REAL)]), n.bump(n.math('MULTIPLY_ADD', cell, .10, n.math('MULTIPLY_ADD', n.noise(v, 14, 6, .7), .5, big)), .014, .8, n.soft)); return n.m
def cloth(name, a, b, stripe=None):
    n = N(name); v = n.coords(); big = n.noise(v, 3.2, 5); weave = n.noise(v, 90, 2)
    base = n.ramp(big, [(.3, b), (.65, a)])
    if stripe:
        x = n.add('ShaderNodeSeparateXYZ', {0: v0(n)}).outputs[0]
        base = n.mix(n.ramp(n.math('FRACT', n.math('MULTIPLY_ADD', x, stripe[1], .31)), [(.46, 0.0), (.5, 1.0), (.96, 1.0), (1.0, 0.0)], 'LINEAR'), base, n.ramp(big, [(.3, dark(stripe[0], .55)), (.65, stripe[0])]))
    base = n.mix(n.ramp(n.noise(v, 1.7, 6, .7), [(.5, 0.0), (.72, .7)]), base, dark(b, .3))
    if stripe: base = filth(n, base, dark(b, .6), 1.25, .07)
    base = n.mix(1.0, base, n.mix(n.ramp(n.ao(.18), [(.3, 0.0), (.9, 1.0)]), dark(b, .9), (1, 1, 1, 1)), 'MULTIPLY')
    n.bsdf(base, .92, n.bump(weave, .004, .8)); return n.m
def glow(name, c, k):
    n = N(name); e = n.add('ShaderNodeEmission', {'Color': c, 'Strength': k}); n.t.links.new(e.outputs[0], n.out.inputs[0]); return n.m
def plain(name, c, rough=.8): n = N(name); n.bsdf(c, rough); return n.m

# ---------- ТЕЛА ----------
# Собиратель: много кусков — один предмет, у каждого куска своё число rnd.
class Build:
    def __init__(s): s.bm = bmesh.new(); s.lay = s.bm.faces.layers.float.new('rnd')
    def _new(s, geom, m=None, jit=0.0, r=None):
        vs = [g for g in geom if isinstance(g, bmesh.types.BMVert)]
        if m is not None: bmesh.ops.transform(s.bm, matrix=m, verts=vs)
        if jit:
            for v in vs: v.co += Vector((R(-jit, jit), R(-jit, jit), R(-jit, jit)))
        q = rnd.random() if r is None else r
        for f in {f for v in vs for f in v.link_faces}: f[s.lay] = q
        return vs
    def box(s, c, size, rot=None, jit=0.0, r=None):
        m = Matrix.Translation(Vector(c)) @ (rot.to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*size, 1))
        return s._new(bmesh.ops.create_cube(s.bm, size=1)['verts'], m, jit, r)
    def cyl(s, a, b, r1, r2=None, n=16, caps=True, r=None):
        a, b = Vector(a), Vector(b); d = b - a; m = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        return s._new(bmesh.ops.create_cone(s.bm, cap_ends=caps, segments=n, radius1=r1, radius2=r1 if r2 is None else r2, depth=d.length)['verts'], m, 0, r)
    def ball(s, c, r, sc=(1, 1, 1), n=20):
        return s._new(bmesh.ops.create_uvsphere(s.bm, u_segments=n, v_segments=n // 2, radius=1)['verts'], Matrix.Translation(Vector(c)) @ Matrix.Diagonal((r * sc[0], r * sc[1], r * sc[2], 1)))
    def poly(s, pts, y0, y1, jit=0.0):
        a = [s.bm.verts.new((x, y0, z)) for x, z in pts]; b = [s.bm.verts.new((x, y1, z)) for x, z in pts]; n = len(pts)
        fs = [s.bm.faces.new(a), s.bm.faces.new(b[::-1])] + [s.bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n])) for i in range(n)]
        return s._new(a + b, None, jit)
    def grid(s, fn, nu, nv, r=None):
        g = [[s.bm.verts.new(fn(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
        for j in range(nv):
            for i in range(nu): s.bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        s.cells = [q for q in g]; return s._new([v for q in g for v in q], None, 0, r)
    # Рвань: выкинуть клетки последней сетки, где fn(u, v) — истина
    def tear(s, fn):
        g = s.cells; nv, nu = len(g) - 1, len(g[0]) - 1; out = [f for j in range(nv) for i in range(nu) if fn((i + .5) / nu, (j + .5) / nv) for f in set(g[j][i].link_faces) & set(g[j + 1][i + 1].link_faces)]; bmesh.ops.delete(s.bm, geom=out, context='FACES')
    def tube(s, pts, rad, n=10, r=None):
        pts = [Vector(p) for p in pts]; N_ = len(pts); f = rad if callable(rad) else (lambda t: rad); up = Vector((.13, .97, .2)); rings = []
        for i, p in enumerate(pts):
            d = (pts[min(N_ - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); u = d.cross(up).normalized(); w = d.cross(u); q = f(i / (N_ - 1))
            rings.append([s.bm.verts.new(p + (u * math.cos(a) + w * math.sin(a)) * q) for a in (2 * math.pi * j / n for j in range(n))])
        for A, B in zip(rings, rings[1:]):
            for j in range(n): s.bm.faces.new((A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]))
        s.bm.faces.new(rings[0][::-1]); s.bm.faces.new(rings[-1]); return s._new([v for q in rings for v in q], None, 0, r)
    def ring(s, c, rad, r, axis, sq=1.0, n=22, a0=0, a1=2 * math.pi):
        ax = Vector(axis).normalized(); u = ax.orthogonal().normalized(); w = ax.cross(u); c = Vector(c); closed = a1 - a0 > 6.2; pts = [c + u * math.cos(t) * rad + w * math.sin(t) * rad * sq for t in (a0 + (a1 - a0) * i / n for i in range(n + 1))]
        return s.tube(pts, r, 8)
    def chain(s, pts, size, thick):
        pts = [Vector(p) for p in pts]
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            d = (b - a).normalized(); side = d.orthogonal().normalized(); side = Matrix.Rotation(i * math.pi / 2 + .3, 3, d) @ side; c = (a + b) / 2
            s.tube([c + d * math.cos(t) * size * .78 + side.cross(d) * math.sin(t) * size * .45 for t in (2 * math.pi * k / 14 for k in range(15))], thick, 6)
    def done(s, name, mat, bevel=0.0, seg=2, smooth=True, sub=0):
        bmesh.ops.recalc_face_normals(s.bm, faces=s.bm.faces); me = bpy.data.meshes.new(name); s.bm.to_mesh(me); s.bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat)
        if smooth:
            for p in me.polygons: p.use_smooth = True
        if bevel:
            m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = .5; m.harden_normals = False
        if sub: m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = sub
        return o
def lathe(b, c, prof, n=36, fold=None, r=None):
    c = Vector(c); m = len(prof) - 1
    def f(u, v):
        i = min(m - 1, int(v * m)); t = v * m - i; q = prof[i][0] * (1 - t) + prof[i + 1][0] * t; z = prof[i][1] * (1 - t) + prof[i + 1][1] * t; a = u * 2 * math.pi
        if fold: q *= fold(a, v)
        return c + Vector((q * math.cos(a), q * math.sin(a), z))
    return b.grid(f, n, m * 3, r)
