# ============ СХЕМЫ КУХНИ ИЗ ОДНОЙ КАМЕРЫ (макеты на согласование) ============
# Комната и предметы — коробки в метрах, одна камера (положение, поворот,
# фокус, точка горизонта) переводит их в картинку 390×844. Перспектива верна
# по построению: старая кухня была обведена с фото по пикселям, и перекос
# фото переехал в игру (docs/plan/35-gluttony-polish.md, разд. 0).
#   python3 tools/kitchen-mock.py   → v-a.svg, v-b.svg, v-c.svg, svgs.json в текущей папке
# Каркас будущей кухни берётся отсюда же: раскладка выбранного варианта.

# Схемы кухни для согласования: комната и предметы — коробки в 3D, одна
# камера. Перспектива верна по построению: все линии сходятся сами.
import math, json, base64

W, H = 390, 844

class Cam:
    def __init__(s, pos, yaw, f, px, py):
        s.c = pos; s.yaw = math.radians(yaw); s.f = f; s.px = px; s.py = py
    def tr(s, p):
        dx, dy, dz = p[0]-s.c[0], p[1]-s.c[1], p[2]-s.c[2]
        cs, sn = math.cos(s.yaw), math.sin(s.yaw)
        x = dx*cs - dz*sn; z = dx*sn + dz*cs
        return x, dy, z
    def pr(s, p):
        x, y, z = s.tr(p)
        z = max(z, 0.05)
        return (s.px + s.f*x/z, s.py - s.f*y/z)
    def depth(s, p):
        return s.tr(p)[2]
    def vp(s, d):
        cs, sn = math.cos(s.yaw), math.sin(s.yaw)
        x = d[0]*cs - d[2]*sn; z = d[0]*sn + d[2]*cs
        if abs(z) < 1e-6: return None
        return (s.px + s.f*x/z, s.py)

def poly(cam, pts, fill, extra=''):
    P = [cam.pr(p) for p in pts]
    return '<polygon points="%s" fill="%s" %s/>' % (' '.join('%.1f,%.1f' % q for q in P), fill, extra)

def line(cam, a, b, col, w=1, extra=''):
    A, B = cam.pr(a), cam.pr(b)
    return '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="%s" %s/>' % (A[0], A[1], B[0], B[1], col, w, extra)

def box(cam, x0, x1, y0, y1, z0, z1, col):
    # col: dict top/front/back/left/right/bottom
    C = cam.c; out = []
    faces = []
    if C[2] < z0 and 'front' in col: faces.append(([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0)], col['front']))
    if C[2] > z1 and 'back' in col: faces.append(([(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)], col['back']))
    if C[0] < x0 and 'left' in col: faces.append(([(x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0)], col['left']))
    if C[0] > x1 and 'right' in col: faces.append(([(x1,y0,z0),(x1,y0,z1),(x1,y1,z1),(x1,y1,z0)], col['right']))
    if C[1] > y1 and 'top' in col: faces.append(([(x0,y1,z0),(x1,y1,z0),(x1,y1,z1),(x0,y1,z1)], col['top']))
    if C[1] < y0 and 'bottom' in col: faces.append(([(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)], col['bottom']))
    for pts, c in faces: out.append(poly(cam, pts, c))
    return ''.join(out)

def hull(pts):
    pts = sorted(set((round(x,1), round(y,1)) for x, y in pts))
    if len(pts) < 3: return pts
    def cr(o, a, b): return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]

def cyl(cam, cx, y0, cz, r, h, side, top, n=28):
    bot = [(cx + r*math.cos(2*math.pi*i/n), y0, cz + r*math.sin(2*math.pi*i/n)) for i in range(n)]
    tp = [(x, y0 + h, z) for x, _, z in bot]
    H2 = hull([cam.pr(p) for p in bot + tp])
    s = '<polygon points="%s" fill="%s"/>' % (' '.join('%.1f,%.1f' % q for q in H2), side)
    s += poly(cam, tp, top)
    return s

def bbox(cam, pts):
    P = [cam.pr(p) for p in pts]
    xs = [p[0] for p in P]; ys = [p[1] for p in P]
    return min(xs), min(ys), max(xs), max(ys)

def corners(x0, x1, y0, y1, z0, z1):
    return [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]

C = dict(wall='#efe2c9', wall2='#e4d3b3', ceil='#f7f0e3', floor='#b9875a', plank='#a0703f',
         fr='#dfe4e8', frs='#c4cbd2', frt='#f1f3f5', seam='#9aa3ab',
         cab='#ebdcc3', cabs='#d8c6a6', top='#c98e57', topf='#b87c47',
         stove='#50565d', cook='#2c3035', sky='#a6d8ea', frame='#fbfbf8',
         tbl='#d49b63', tblf='#b97b46', tbls='#a96d3c', leg='#7f532f', board='#e9b67e', boardf='#d39f66',
         pot='#b9bfc6', pott='#6f777f', hood='#c9cfd5', hoods='#aeb6be', tile='#d9c9aa',
         worm='#e39aa2', wormd='#c97a84', phone='#36c98b', phoned='#1f2a30', mark='#e8493a')

def room_planes(cam, X0, X1, Z1, HT, side_left=True, side_right=True):
    s = ''
    # потолок, пол, стены
    s += poly(cam, [(X0,HT,0.3),(X1,HT,0.3),(X1,HT,Z1),(X0,HT,Z1)], C['ceil'])
    s += poly(cam, [(X0,0,0.3),(X1,0,0.3),(X1,0,Z1),(X0,0,Z1)], C['floor'])
    if side_left: s += poly(cam, [(X0,0,0.3),(X0,0,Z1),(X0,HT,Z1),(X0,HT,0.3)], C['wall2'])
    if side_right: s += poly(cam, [(X1,0,0.3),(X1,0,Z1),(X1,HT,Z1),(X1,HT,0.3)], C['wall2'])
    s += poly(cam, [(X0,0,Z1),(X1,0,Z1),(X1,HT,Z1),(X0,HT,Z1)], C['wall'])
    # доски пола — вдоль глубины: сходятся в точку схода
    x = X0
    while x < X1:
        s += line(cam, (x,0,0.3), (x,0,Z1), C['plank'], 1.2)
        x += 0.28
    return s

def construction(cam, dirs):
    s = '<g opacity="0.85">'
    s += '<line x1="0" y1="%.1f" x2="%d" y2="%.1f" stroke="%s" stroke-width="1.2" stroke-dasharray="6 5"/>' % (cam.py, W, cam.py, C['mark'])
    for d in dirs:
        v = cam.vp(d)
        if v and -60 < v[0] < W + 60:
            s += '<circle cx="%.1f" cy="%.1f" r="5" fill="%s" stroke="#fff" stroke-width="1.5"/>' % (v[0], v[1], C['mark'])
    return s + '</g>'

def station(b, n, pad=6):
    x0, y0, x1, y1 = b
    x0 -= pad; y0 -= pad; x1 += pad; y1 += pad
    s = '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="10" fill="none" stroke="#1d6fe0" stroke-width="2" stroke-dasharray="7 5"/>' % (x0, y0, x1-x0, y1-y0)
    s += badge(x0 + 4, y0 + 4, n)
    return s

def badge(x, y, n):
    return ('<circle cx="%.1f" cy="%.1f" r="11" fill="#1d6fe0" stroke="#fff" stroke-width="2"/>'
            '<text x="%.1f" y="%.1f" font-size="13" font-weight="700" fill="#fff" text-anchor="middle" font-family="sans-serif">%d</text>') % (x, y, x, y + 4.5, n)

def worm2d(x, y, k=1.0):
    return ('<g transform="translate(%.1f %.1f) scale(%.2f)">'
            '<ellipse cx="0" cy="40" rx="26" ry="38" fill="%s"/><ellipse cx="22" cy="72" rx="30" ry="16" fill="%s"/>'
            '<circle cx="0" cy="-6" r="24" fill="%s"/><ellipse cx="-12" cy="0" rx="9" ry="7" fill="%s"/></g>') % (x, y, k, C['wormd'], C['wormd'], C['worm'], C['wormd'])

def phone2d():
    return ('<g transform="translate(318 760) rotate(-24)"><rect x="-34" y="-58" width="68" height="124" rx="12" fill="%s"/>'
            '<rect x="-28" y="-50" width="56" height="106" rx="8" fill="%s"/></g>') % (C['phoned'], C['phone'])

def svg(body):
    return '<svg viewBox="0 0 %d %d" xmlns="http://www.w3.org/2000/svg"><rect width="%d" height="%d" fill="%s"/>%s</svg>' % (W, H, W, H, C['ceil'], body)


def lamp(cam, x, z, HT):
    s = line(cam, (x, HT, z), (x, 2.35, z), '#7a6a58', 1.5)
    s += cyl(cam, x, 2.2, z, 0.2, 0.16, '#3d6b5a', '#2b4d41', 24)
    return s

def kitchen_back(cam, L, Z1):
    """Задняя стена: окно и, по желанию, фартук/гарнитур — по раскладке L."""
    s = ''
    wx0, wx1 = L['win']
    s += poly(cam, [(wx0,1.45,Z1),(wx1,1.45,Z1),(wx1,2.4,Z1),(wx0,2.4,Z1)], C['frame'])
    s += poly(cam, [(wx0+0.07,1.52,Z1),(wx1-0.07,1.52,Z1),(wx1-0.07,2.33,Z1),(wx0+0.07,2.33,Z1)], C['sky'])
    s += line(cam, ((wx0+wx1)/2,1.52,Z1), ((wx0+wx1)/2,2.33,Z1), C['frame'], 3)
    return s

def fridge(cam, x0, x1, z0, z1):
    s = box(cam, x0, x1, 0, 1.92, z0, z1, dict(front=C['fr'], right=C['frs'], left=C['frs'], top=C['frt']))
    s += line(cam, (x0,1.3,z0), (x1,1.3,z0), C['seam'], 2)
    hx = x1 - 0.08
    s += line(cam, (hx,1.0,z0), (hx,1.22,z0), C['seam'], 3)
    s += line(cam, (hx,1.4,z0), (hx,1.7,z0), C['seam'], 3)
    return s

def table(cam, x0, x1, z0, z1):
    s = ''
    for lx, lz in ((x0+0.04,z0+0.04),(x1-0.1,z0+0.04),(x0+0.04,z1-0.1),(x1-0.1,z1-0.1)):
        s += box(cam, lx, lx+0.06, 0, 0.8, lz, lz+0.06, dict(front=C['leg'], left=C['leg'], right=C['leg']))
    s += box(cam, x0, x1, 0.8, 0.86, z0, z1, dict(front=C['tblf'], left=C['tbls'], right=C['tbls'], top=C['tbl']))
    bx = (x0 + x1) / 2
    s += box(cam, bx-0.33, bx+0.3, 0.86, 0.89, z0+0.12, z1-0.14, dict(front=C['boardf'], top=C['board'], left=C['boardf'], right=C['boardf']))
    return s

# ---------------- ВАРИАНТ А: прямо на стену, одна точка в центре ----------------
def var_a():
    cam = Cam((0, 1.62, 0), 0, 400, 195, 290)
    X0, X1, Z1, HT = -1.35, 1.35, 3.4, 3.0
    s = room_planes(cam, X0, X1, Z1, HT)
    s += poly(cam, [(-0.62,0.92,Z1),(X1,0.92,Z1),(X1,1.5,Z1),(-0.62,1.5,Z1)], C['tile'])
    for k in range(1, 4): s += line(cam, (-0.62,0.92+k*0.145,Z1), (X1,0.92+k*0.145,Z1), C['wall'], 1)
    x = -0.62
    while x < X1: s += line(cam, (x,0.92,Z1), (x,1.5,Z1), C['wall'], 1); x += 0.18
    s += kitchen_back(cam, dict(win=(-0.5, 0.42)), Z1)
    s += box(cam, 0.55, 1.2, 1.85, 2.12, 3.0, Z1, dict(front=C['hood'], left=C['hoods'], bottom=C['hoods']))
    s += box(cam, -0.62, X1, 0, 0.88, 2.82, Z1, dict(front=C['cab'], left=C['cabs'], top=C['top']))
    s += box(cam, -0.65, X1, 0.88, 0.93, 2.78, Z1, dict(front=C['topf'], left=C['topf'], top=C['top']))
    s += box(cam, 0.55, 1.15, 0.1, 0.8, 2.76, 2.78, dict(front=C['stove']))
    s += box(cam, 0.58, 1.12, 0.93, 0.94, 2.92, 3.3, dict(top=C['cook']))
    s += box(cam, -0.4, 0.1, 0.93, 0.935, 2.92, 3.25, dict(top=C['pott']))
    for bx in (0.2, 0.31, 0.42): s += cyl(cam, bx, 0.93, 3.22, 0.035, 0.24, '#c9a46a', '#8a6a3a')
    s += cyl(cam, 0.85, 0.94, 3.1, 0.16, 0.21, C['pot'], C['pott'])
    s += fridge(cam, -1.32, -0.7, 2.82, Z1)
    s += lamp(cam, 0.0, 2.0, HT)
    s += table(cam, -0.75, 0.4, 1.35, 1.95)
    s += construction(cam, [(0,0,1)])
    s += station(bbox(cam, corners(-1.32,-0.7,0,1.92,2.82,3.4)), 1)
    s += station(bbox(cam, corners(-0.75,0.4,0.8,0.9,1.35,1.95)), 2)
    s += station(bbox(cam, corners(0.55,1.15,0.93,1.18,2.92,3.3)), 3)
    s += worm2d(312, 500, 1.0) + badge(292, 458, 4)
    s += phone2d() + badge(296, 708, 5)
    return svg(s)

# ---------------- ВАРИАНТ Б: угол как в комнате — точка схода слева ----------------
def var_b():
    cam = Cam((-0.45, 1.62, 0), 0, 400, 140, 290)
    X0, X1, Z1, HT = -1.35, 1.4, 3.4, 3.0
    s = room_planes(cam, X0, X1, Z1, HT)
    s += kitchen_back(cam, dict(win=(-0.45, 0.5)), Z1)
    s += poly(cam, [(X1,0.92,1.6),(X1,0.92,Z1),(X1,1.5,Z1),(X1,1.5,1.6)], C['tile'])
    for k in range(1, 4): s += line(cam, (X1,0.92+k*0.145,1.6), (X1,0.92+k*0.145,Z1), C['wall2'], 1)
    z = 1.6
    while z < Z1: s += line(cam, (X1,0.92,z), (X1,1.5,z), C['wall2'], 1); z += 0.18
    s += box(cam, 0.85, X1, 1.85, 2.12, 2.25, 2.9, dict(left=C['hood'], bottom=C['hoods'], front=C['hoods']))
    s += box(cam, 0.82, X1, 0, 0.88, 1.6, Z1, dict(left=C['cab'], front=C['cabs'], top=C['top']))
    s += box(cam, 0.78, X1, 0.88, 0.93, 1.56, Z1, dict(left=C['topf'], front=C['topf'], top=C['top']))
    s += box(cam, 0.8, 0.82, 0.1, 0.8, 2.3, 2.85, dict(left=C['stove']))
    s += box(cam, 0.92, 1.3, 0.93, 0.94, 2.32, 2.85, dict(top=C['cook']))
    s += cyl(cam, 1.1, 0.94, 2.58, 0.16, 0.21, C['pot'], C['pott'])
    for bz in (1.75, 1.88, 2.0): s += cyl(cam, 1.22, 0.93, bz, 0.035, 0.24, '#c9a46a', '#8a6a3a')
    s += fridge(cam, -1.32, -0.7, 2.82, Z1)
    s += lamp(cam, -0.2, 2.0, HT)
    s += table(cam, -0.95, 0.2, 1.35, 1.95)
    s += construction(cam, [(0,0,1)])
    s += station(bbox(cam, corners(-1.32,-0.7,0,1.92,2.82,3.4)), 1)
    s += station(bbox(cam, corners(-0.95,0.2,0.8,0.9,1.35,1.95)), 2)
    s += station(bbox(cam, corners(0.85,1.35,0.93,1.18,2.32,2.85)), 3)
    s += worm2d(262, 500, 1.0) + badge(242, 458, 4)
    s += phone2d() + badge(296, 708, 5)
    return svg(s)

# ---------------- ВАРИАНТ В: угол посередине, две точки схода ----------------
def var_c():
    cam = Cam((-0.6, 1.62, -0.3), 22, 330, 195, 290)
    X0, X1, Z1, HT = -2.4, 1.5, 3.3, 3.0
    s = ''
    s += poly(cam, [(X0,HT,-0.2),(X1,HT,-0.2),(X1,HT,Z1),(X0,HT,Z1)], C['ceil'])
    s += poly(cam, [(X0,0,-0.2),(X1,0,-0.2),(X1,0,Z1),(X0,0,Z1)], C['floor'])
    x = X0
    while x < X1: s += line(cam, (x,0,-0.2), (x,0,Z1), C['plank'], 1.2); x += 0.28
    s += poly(cam, [(X0,0,Z1),(X1,0,Z1),(X1,HT,Z1),(X0,HT,Z1)], C['wall'])
    s += poly(cam, [(X1,0,-0.2),(X1,0,Z1),(X1,HT,Z1),(X1,HT,-0.2)], C['wall2'])
    s += kitchen_back(cam, dict(win=(-0.05, 0.95)), Z1)
    s += poly(cam, [(X1,0.92,0.4),(X1,0.92,Z1),(X1,1.5,Z1),(X1,1.5,0.4)], C['tile'])
    for k in range(1, 4): s += line(cam, (X1,0.92+k*0.145,0.4), (X1,0.92+k*0.145,Z1), C['wall2'], 1)
    s += box(cam, 0.95, X1, 1.85, 2.12, 1.75, 2.4, dict(left=C['hood'], bottom=C['hoods'], front=C['hoods']))
    s += box(cam, 0.92, X1, 0, 0.88, 0.4, Z1, dict(left=C['cab'], front=C['cabs'], top=C['top']))
    s += box(cam, 0.88, X1, 0.88, 0.93, 0.36, Z1, dict(left=C['topf'], front=C['topf'], top=C['top']))
    s += box(cam, 0.9, 0.92, 0.1, 0.8, 1.8, 2.35, dict(left=C['stove']))
    s += box(cam, 1.02, 1.4, 0.93, 0.94, 1.82, 2.35, dict(top=C['cook']))
    s += cyl(cam, 1.2, 0.94, 2.08, 0.16, 0.21, C['pot'], C['pott'])
    s += fridge(cam, -0.95, -0.3, 2.68, Z1)
    s += lamp(cam, -0.2, 1.6, HT)
    s += table(cam, -1.1, 0.05, 0.85, 1.45)
    s += construction(cam, [(0,0,1), (1,0,0)])
    s += station(bbox(cam, corners(-0.95,-0.3,0,1.92,2.68,3.3)), 1)
    s += station(bbox(cam, corners(-1.1,0.05,0.8,0.9,0.85,1.45)), 2)
    s += station(bbox(cam, corners(0.95,1.45,0.93,1.18,1.82,2.35)), 3)
    s += worm2d(246, 520, 1.0) + badge(226, 478, 4)
    s += phone2d() + badge(296, 708, 5)
    return svg(s)

out = {'a': var_a(), 'b': var_b(), 'c': var_c()}
json.dump(out, open('svgs.json', 'w'))
for k, v in out.items(): open('v-%s.svg' % k, 'w').write(v)
print('ok', {k: len(v) for k, v in out.items()})
