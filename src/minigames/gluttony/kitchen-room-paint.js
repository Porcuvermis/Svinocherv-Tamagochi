// ================= КУХНЯ: РИСУНОК ПОВЕРХ КАРКАСА =================
// Мягкий полуреализм (решение игрока, план 35, разд. 0): объём держит
// перепад света, а не контур; тени тёплые и размытые; у дерева, кафеля и
// стены есть фактура. Геометрию берём из KITCHEN_ROOM и через его камеру —
// ни одного числа «на глаз» в координатах экрана.
//
// ---------- КАК ПЕЧЁТСЯ ----------
// Неподвижная кухня рисуется в холст ОДИН раз под кадр камеры: render()
// получает прямоугольник сцены и холст в пикселях экрана. Всё описано в
// мире, а не в экране, поэтому общий вид и крупный план совпадают до
// пикселя, и холст кадра можно подменять плавно. Печь весь мир один раз
// в огромный холст нельзя: крупный план кастрюли — это 4× общего вида, и
// холст под него весил бы сотни мегабайт (алчность уже падала от памяти,
// traps п. 186). Холст под экран — два по ~12 МБ: общий вид и текущий кадр.
//
// ---------- ЧТО ЖИВОЕ ----------
// Кастрюля, бутыли, доска и головка крана в игре двигаются, поэтому в выпечку
// под игрой (opts.game) не попадают: тот же художник рисует их по одному в
// спрайты (kitchen-room-sprites.js), и они живут в svg поверх. Двери
// холодильника — живой слой (renderLive). Продукты пока старые, svg.
//
// Свет один на всю кухню: окно на задней стене (дневной, холодноватый) и
// лампа над столом (тёплая). Тень — тёплый тёмно-коричневый.
const KitchenRoomPaint = {
    ctx: null,
    k: 1,

    // opts.game — кухня под игрой: без того, что в игре живое (кастрюля,
    // бутыли, доска на столе, головка крана — они спрайтами в svg).
    // opts.doors — закрытые двери холодильника прямо в выпечке; в кадре
    // холодильника их нет: там двери живые (renderLive).
    render(canvas, view, opts) {
        this.begin(canvas, view, opts);
        const o = this.opts, skip = o.game ? this.LIVE : [];
        this.layers.forEach(name => {
            if (skip.indexOf(name) !== -1) return;
            this.ctx.save(); this[name](); this.ctx.restore();
            if (name === 'fridgePaint' && o.doors) { this.ctx.save(); this.fridgeDoors(0); this.ctx.restore(); }
        });
    },
    LIVE: ['potPaint', 'bottlesPaint'],

    // Живой слой: то, что двигается поверх выпечки (двери холодильника).
    // Тот же мир и та же камера — поэтому стык с выпечкой не виден.
    // state: { door, doorHi: 0…1 — нижняя и верхняя дверь; lamp: 0…1 }.
    renderLive(canvas, view, state) {
        this.begin(canvas, view);
        const s = state || {};
        const lamp = s.lamp == null ? 1 : s.lamp;
        this.ctx.save(); this.fridgeLight(lamp, s.door || 0); this.ctx.restore();
        this.ctx.save(); this.fridgeDoors(s.door || 0, s.doorHi); this.ctx.restore();
    },

    begin(canvas, view, opts) {
        const ctx = canvas.getContext('2d');
        this.ctx = ctx;
        this.view = view;
        this.k = canvas.width / view.w;
        this.opts = opts || {};
        this.roundAt = null;
        this.C = PALETTE.kitchenRoom;
        this.R = KITCHEN_ROOM;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(this.k, 0, 0, this.k, -view.x * this.k, -view.y * this.k);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
    },

    // Порядок — от дальнего к ближнему (как у болванки).
    // Тень стола — сразу после пола: всё, что за столом, ляжет поверх её
    // размытого края, и тень не заползёт на фасады.
    // Холодильник — ДО шкафа и столешницы у задней стены: его лицо стоит
    // ближе них, но с ними не пересекается на экране, а бок (камера правее)
    // уходит ЗА их левые края. Рисованный после них, бок закрашивал край
    // столешницы и шкафа — «у столешницы всё поломано» (игрок, 12.2026).
    // Правило: порядок решают те грани, что перекрываются на экране, а не
    // «ближний предмет» целиком.
    layers: ['shell', 'floorPaint', 'tableShadow', 'apron', 'windowPaint', 'fridgePaint',
             'uppersFar', 'backRun', 'sinkPaint', 'bottlesPaint',
             'wingRun', 'ovenPaint', 'cooktopPaint', 'hoodPaint', 'uppersNear',
             'potPaint', 'tablePaint', 'lampPaint', 'lightPass'],

    // ---------- ЦВЕТ ----------
    rgb(hex) {
        const n = parseInt(hex.slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    },
    A(hex, a) { const c = this.rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; },
    // Смесь отдаёт hex, а не rgb(): её результат снова идёт в A() и mix().
    // Первая версия возвращала «rgb(…)», A() разбирал его как hex и получал
    // чёрный — сад за окном вышел чёрными кляксами.
    mix(h1, h2, t) {
        const a = this.rgb(h1), b = this.rgb(h2);
        return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
    },

    // Детерминированный случай: каждая выпечка кадра обязана повторить
    // общий вид до доски, иначе подмена холста видна скачком.
    rng(seed) {
        let s = seed >>> 0;
        return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    },

    // ---------- ГЕОМЕТРИЯ ----------
    P(p) {
        const o = this.roundAt;
        return o ? this.R.projectRound(p[0], p[1], p[2], o.x, o.z) : this.R.project(p[0], p[1], p[2]);
    },
    // Круглую вещь с серединой o = {x, z} рисует «прямо перед камерой»
    // (KITCHEN_ROOM.projectRound): всё, что внутри draw, идёт через P.
    roundAt: null,
    round(o, draw) {
        const was = this.roundAt;
        this.roundAt = o;
        try { draw(); } finally { this.roundAt = was; }
    },
    path(pts) {
        const c = this.ctx;
        c.beginPath();
        pts.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
        c.closePath();
    },
    fill(pts, style) { this.path(pts); this.ctx.fillStyle = style; this.ctx.fill(); },
    // Выпуклая оболочка точек объёма на экране — силуэт тела (цилиндр,
    // брусок) одним контуром.
    hullPath(pts3) {
        const pts = pts3.map(p => this.P(p));
        pts.sort((a, b) => a.x - b.x || a.y - b.y);
        const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
        const lo = [], up = [];
        pts.forEach(p => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
        pts.slice().reverse().forEach(p => { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
        const h = lo.slice(0, -1).concat(up.slice(0, -1)), c = this.ctx;
        c.beginPath();
        h.forEach((p, i) => { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
        c.closePath();
    },
    // Тонкий тёплый контур — «рисованность», как у сада. Толщина в МЕТРАХ
    // (через камеру), а не в пикселях: общий вид и крупный план пекутся
    // отдельно, и экранная толщина скакала бы при подмене холста.
    edge(pts, z, alpha, m) {
        this.path(pts);
        this.ctx.strokeStyle = this.A(this.C.shadow, alpha == null ? 0.45 : alpha);
        this.ctx.lineWidth = this.lw(this.rz(m || 0.006, z));
        this.ctx.stroke();
    },
    lin(a, b, stops) {
        const A = this.P(a), B = this.P(b);
        const g = this.ctx.createLinearGradient(A.x, A.y, B.x, B.y);
        stops.forEach(s => g.addColorStop(s[0], s[1]));
        return g;
    },
    rad(p, r, stops, r0) {
        const q = this.P(p);
        const g = this.ctx.createRadialGradient(q.x, q.y, r0 || 0, q.x, q.y, r);
        stops.forEach(s => g.addColorStop(s[0], s[1]));
        return g;
    },
    // Сколько единиц сцены занимает m метров на глубине z.
    rz(m, z) { return this.R.CAM.f * m / Math.max(z - this.R.CAM.z, 0.05); },
    // Толщина линии не тоньше 0.7 пикселя экрана: иначе на общем виде
    // волосяные линии пропадают целиком, а не становятся тоньше.
    lw(u) { return Math.max(u, 0.7 / this.k); },

    // Плоскость: (a, b) в метрах → точка в объёме.
    face(o, u, v) { return (a, b) => [o[0] + a * u[0] + b * v[0], o[1] + a * u[1] + b * v[1], o[2] + a * u[2] + b * v[2]]; },
    front(z) { return this.face([0, 0, z], [1, 0, 0], [0, 1, 0]); },   // a = x, b = y
    side(x) { return this.face([x, 0, 0], [0, 0, 1], [0, 1, 0]); },    // a = z, b = y
    top(y) { return this.face([0, y, 0], [1, 0, 0], [0, 0, 1]); },     // a = x, b = z

    quad(F, a0, b0, a1, b1) { return [F(a0, b0), F(a1, b0), F(a1, b1), F(a0, b1)]; },

    // Видна ли камере грань в точке p с наружной нормалью n. Грань,
    // повёрнутая от камеры, не рисуется вовсе: нарисованная, она ложится
    // поверх соседей клином (торец столешницы у холодильника).
    facing(p, n) {
        const c = this.R.CAM;
        return (c.x - p[0]) * n[0] + (c.y - p[1]) * n[1] + (c.z - p[2]) * n[2] > 0;
    },

    // Скруглённый прямоугольник на плоскости — точками, каждая через камеру:
    // скругление ложится в перспективу, а не остаётся экранным кружком.
    rr(F, a0, b0, a1, b1, r, n) {
        const out = [], m = n || 5;
        r = Math.min(r, (a1 - a0) / 2, (b1 - b0) / 2);
        const arc = (ca, cb, s) => { for (let i = 0; i <= m; i++) { const t = s + (Math.PI / 2) * i / m; out.push(F(ca + r * Math.cos(t), cb + r * Math.sin(t))); } };
        arc(a0 + r, b0 + r, Math.PI);
        arc(a1 - r, b0 + r, Math.PI * 1.5);
        arc(a1 - r, b1 - r, 0);
        arc(a0 + r, b1 - r, Math.PI / 2);
        return out;
    },

    ellipse(F, ca, cb, ra, rb, n) {
        const out = [], m = n || 32;
        for (let i = 0; i < m; i++) { const t = 2 * Math.PI * i / m; out.push(F(ca + ra * Math.cos(t), cb + rb * Math.sin(t))); }
        return out;
    },

    // Мягкая тень без ctx.filter (его нет в Safari): фигура рисуется за
    // краем кадра, а её размытая тень сдвигается ровно на место.
    // Сдвиг считается по самой фигуре: фигура обязана целиком уйти ЛЕВЕЕ
    // кадра. С постоянным сдвигом на ширину кадра тени предметов, стоящих
    // далеко правее кадра, въезжали в него сплошными тёмными плашками
    // (кадр холодильника ловил тени вытяжки и шкафов).
    soft(pts, color, blur) {
        const c = this.ctx;
        let xmax = -Infinity;
        pts.forEach(p => { xmax = Math.max(xmax, this.P(p).x); });
        const off = xmax - this.view.x + blur * 3 + 20;
        c.save();
        c.shadowColor = color;
        c.shadowBlur = blur * this.k;
        c.shadowOffsetX = off * this.k;
        c.translate(-off, 0);
        this.fill(pts, this.C.shadow);
        c.restore();
    },

    // Затенение у стыка (угол комнаты, низ шкафа): полоса от ребра внутрь
    // плоскости, сходящая на нет.
    // Градиент идёт ПОПЕРЁК ребра, от которого тень, — по нормали к нему
    // на экране, и гаснет до того, как дойдёт до дальнего края полосы.
    // Раньше он шёл вдоль нижней кромки полосы: на стене в перспективе это
    // наклонная линия, полосы равной тени ложились косо к ребру, и у
    // дальнего края полосы оставалась ступенька тени с жёстким краем —
    // вертикальная «грязная» полоса на стене и кафеле у плиты.
    ao(F, a0, b0, a1, b1, along, alpha) {
        const pts = this.quad(F, a0, b0, a1, b1);
        const P = (u, v) => this.P(F(u, v));
        const e = along === 'a0' ? [P(a0, b0), P(a0, b1), P(a1, b0), P(a1, b1)]
            : along === 'a1' ? [P(a1, b0), P(a1, b1), P(a0, b0), P(a0, b1)]
            : along === 'b0' ? [P(a0, b0), P(a1, b0), P(a0, b1), P(a1, b1)]
            : [P(a0, b1), P(a1, b1), P(a0, b0), P(a1, b0)];
        const m = { x: (e[0].x + e[1].x) / 2, y: (e[0].y + e[1].y) / 2 };
        let nx = e[0].y - e[1].y, ny = e[1].x - e[0].x;
        const len = Math.hypot(nx, ny) || 1;
        nx /= len; ny /= len;
        const d2 = (e[2].x - m.x) * nx + (e[2].y - m.y) * ny, d3 = (e[3].x - m.x) * nx + (e[3].y - m.y) * ny;
        const s = d2 + d3 < 0 ? -1 : 1, d = Math.max(1e-3, Math.min(d2 * s, d3 * s));
        const g = this.ctx.createLinearGradient(m.x, m.y, m.x + nx * s * d, m.y + ny * s * d);
        g.addColorStop(0, this.A(this.C.shadow, alpha));
        g.addColorStop(1, this.A(this.C.shadow, 0));
        this.fill(pts, g);
    },

    // Зерно: мелкий шум поверх больших плоскостей — «бумага» под рисунком.
    // Шаблон живёт в пикселях экрана, а не сцены: на крупном плане зерно
    // не раздувается в кляксы.
    grain(pts, alpha) {
        if (!this._noise) {
            const n = document.createElement('canvas');
            n.width = n.height = 96;
            const g = n.getContext('2d'), d = g.createImageData(96, 96), r = this.rng(7);
            for (let i = 0; i < d.data.length; i += 4) {
                const v = r() < 0.5 ? 0 : 255;
                d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
                d.data[i + 3] = Math.round(r() * 255);
            }
            g.putImageData(d, 0, 0);
            this._noise = n;
        }
        const c = this.ctx, pat = c.createPattern(this._noise, 'repeat');
        if (pat.setTransform && typeof DOMMatrix !== 'undefined') pat.setTransform(new DOMMatrix().scale(1 / this.k));
        c.save();
        c.globalAlpha = alpha;
        this.fill(pts, pat);
        c.restore();
    },

    // ---------- КОМНАТА ----------
    shell() {
        const R = this.R, M = R.ROOM, C = this.C;
        const { x0, x1, z0, z1, h } = M;
        const back = this.front(z1), L = this.side(x0), Rt = this.side(x1), ceil = this.top(h);

        // Потолок: ближе к лампе светлее, к задней стене — темнее.
        this.fill(this.quad(ceil, x0, z0, x1, z1), this.lin([0, h, z0], [0, h, z1], [[0, C.ceiling.hi], [1, C.ceiling.lo]]));

        // Задняя стена: обои в мягкую полоску поверх тона.
        const wallG = this.lin([0, h, z1], [0, 0, z1], [[0, C.wall.lo], [0.35, C.wall[500]], [1, C.wall.hi]]);
        this.fill(this.quad(back, x0, 0, x1, h), wallG);
        for (let x = x0, i = 0; x < x1; x += 0.11, i++) {
            if (i % 2) continue;
            this.fill(this.quad(back, x, 0, x + 0.045, h), this.A(C.wall.stripe, 0.55));
        }
        this.grain(this.quad(back, x0, 0, x1, h), 0.05);

        // Боковые стены — в тени: окно на задней стене светит вдоль них.
        this.fill(this.quad(L, z0, 0, z1, h), this.lin([x0, h, z1], [x0, h, z0], [[0, C.wall.lo], [1, C.wall.deep]]));
        this.fill(this.quad(Rt, z0, 0, z1, h), this.lin([x1, h, z1], [x1, h, z0], [[0, C.wall[500]], [1, C.wall.lo]]));
        this.grain(this.quad(Rt, z0, 0, z1, h), 0.05);

        // Карниз под потолком — тонкая светлая полоса по стыку.
        this.fill(this.quad(back, x0, h - 0.06, x1, h), C.ceiling.hi);
        this.fill(this.quad(Rt, z0, h - 0.06, z1, h), C.ceiling[500]);

        // Затенения в углах.
        this.ao(back, x0, 0, x0 + 0.35, h, 'a0', 0.22);
        this.ao(back, x1 - 0.35, 0, x1, h, 'a1', 0.2);
        this.ao(back, x0, h - 0.4, x1, h - 0.06, 'b1', 0.14);
        this.ao(Rt, z1 - 0.5, 0, z1, h, 'a1', 0.18);
        this.ao(ceil, x0, z1 - 0.6, x1, z1, 'b1', 0.12);
    },

    floorPaint() {
        const R = this.R, M = R.ROOM, C = this.C, F = this.top(0);
        const { x0, x1, z0, z1 } = M;
        this.fill(this.quad(F, x0, z0, x1, z1), C.floor[500]);
        // Доски вдоль глубины: свой тон у каждой, торцевые стыки вразбежку,
        // волокна — тонкими волнами. Сход досок в одну точку — та же
        // проверка камеры глазом, что и у болванки.
        const W = 0.13, r = this.rng(31);
        for (let x = x0, i = 0; x < x1; x += W, i++) {
            let z = z0 - r() * 1.2;
            while (z < z1) {
                const len = 0.9 + r() * 1.1, za = Math.max(z, z0), zb = Math.min(z + len, z1);
                const tone = this.mix(C.floor.lo, C.floor.hi, 0.25 + r() * 0.55);
                this.fill(this.quad(F, x, za, x + W, zb), tone);
                // волокна
                this.ctx.strokeStyle = this.A(C.floor.grain, 0.55);
                this.ctx.lineWidth = this.lw(0.6);
                for (let g = 0; g < 3; g++) {
                    const gx = x + W * (0.2 + 0.3 * g + r() * 0.1), ph = r() * 6, amp = 0.006 + r() * 0.01;
                    this.ctx.beginPath();
                    for (let t = 0; t <= 12; t++) {
                        const zz = za + (zb - za) * t / 12;
                        const q = this.P([gx + Math.sin(ph + zz * 7) * amp, 0, zz]);
                        if (t) this.ctx.lineTo(q.x, q.y); else this.ctx.moveTo(q.x, q.y);
                    }
                    this.ctx.stroke();
                }
                // торцевой стык
                if (zb < z1) this.line([x, 0, zb], [x + W, 0, zb], C.floor.gap, 0.9, 0.7);
                z += len;
            }
            this.line([x, 0, z0], [x, 0, z1], C.floor.gap, 1.2, 0.85);
        }
        this.grain(this.quad(F, x0, z0, x1, z1), 0.06);

        // Блик окна на лаке пола — мягкая полоса от задней стены к камере.
        const W0 = R.WINDOW;
        this.soft([[W0.x0 + 0.1, 0, z1 - 0.7], [W0.x1 - 0.1, 0, z1 - 0.7], [W0.x1 + 0.1, 0, z0 + 0.9], [W0.x0 - 0.1, 0, z0 + 0.9]],
            this.A(C.sun, 0.22), 40);

        // Тень у плинтусов и под гарнитуром.
        this.ao(F, x0, z0, x0 + 0.3, z1, 'a0', 0.3);
        this.ao(F, R.BACK.x0 - 0.5, R.BACK.z0 - 0.35, x1, R.BACK.z0, 'b1', 0.42);
        this.ao(F, R.WING.x0 - 0.3, R.WING.z0, R.WING.x0, R.BACK.z0, 'a1', 0.4);
        const Fr = R.FRIDGE;
        this.soft(this.quad(F, Fr.x0, Fr.z0 - 0.12, Fr.x1 + 0.08, Fr.z0 + 0.1), this.A(C.shadow, 0.45), 14);
    },

    line(a, b, color, w, alpha) {
        const c = this.ctx, A = this.P(a), B = this.P(b);
        c.strokeStyle = alpha == null ? color : this.A(color, alpha);
        c.lineWidth = this.lw(w);
        c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke();
    },

    // ---------- КАФЕЛЬ ----------
    // Квадратная плитка с глазурью: у каждой свой лёгкий перелив и блик в
    // верхнем углу; верхний ряд — бирюзовый поясок в цвет фасадов.
    apron() {
        const R = this.R, A = R.APRON, C = this.C, z1 = R.ROOM.z1, x1 = R.ROOM.x1;
        const back = this.front(z1 - 0.001), Rt = this.side(x1 - 0.001);
        const t = A.tile, g = 0.005, r = this.rng(57);
        const tiles = (F, a0, a1) => {
            this.fill(this.quad(F, a0, A.y0, a1, A.y1), C.tile.grout);
            const rows = Math.ceil((A.y1 - A.y0) / t);
            for (let j = 0; j < rows; j++) {
                const b0 = A.y0 + j * t, b1 = Math.min(b0 + t, A.y1);
                const accent = j === rows - 1;
                for (let a = a0; a < a1; a += t) {
                    const aa = Math.min(a + t, a1);
                    const base = accent ? C.tile.accent : this.mix(C.tile[500], C.tile.lo, r() * 0.35);
                    const hi = accent ? this.mix(C.tile.accent, C.tile.hi, 0.45) : C.tile.hi;
                    this.fill(this.quad(F, a + g, b0 + g, aa - g, b1 - g), this.lin(F(a, b1), F(aa, b0), [[0, hi], [0.55, base], [1, base]]));
                    // блик глазури
                    this.fill(this.quad(F, a + g * 2, b1 - g - t * 0.18, a + g * 2 + t * 0.3, b1 - g * 2), this.A(C.tile.hi, 0.5));
                }
            }
        };
        tiles(back, R.BACK.x0, x1);
        tiles(Rt, R.WING.z0, z1);
        // Тень под навесными шкафами и в углу.
        this.ao(back, R.BACK.x0, A.y1 - 0.25, x1, A.y1, 'b1', 0.12);
        this.ao(Rt, z1 - 0.3, A.y0, z1, A.y1, 'a1', 0.16);
    },

    // ---------- ОКНО ----------
    windowPaint() {
        const R = this.R, W = R.WINDOW, C = this.C, z = R.ROOM.z1 - 0.002;
        const F = this.front(z), f = W.frame, mx = (W.x0 + W.x1) / 2;
        // Свет из окна на стене вокруг — до рамы, чтобы рама легла сверху.
        this.soft(this.quad(F, W.x0 - 0.05, W.y0 - 0.05, W.x1 + 0.05, W.y1 + 0.05), this.A(C.sun, 0.55), 60);
        // За стеклом — сад: небо и мягкие кроны в дымке. Глубины нет —
        // плоская картинка за стеклом, как и должна быть даль.
        const g0 = [W.x0 + f, W.y0 + f], g1 = [W.x1 - f, W.y1 - f];
        const glass = this.quad(F, g0[0], g0[1], g1[0], g1[1]);
        this.fill(glass, this.lin(F(0, g1[1]), F(0, g0[1]), [[0, C.sky.top], [0.6, C.sky[500]], [1, C.sky.low]]));
        this.ctx.save();
        this.path(glass); this.ctx.clip();
        const r = this.rng(77);
        for (let i = 0; i < 14; i++) {
            const a = g0[0] + (g1[0] - g0[0]) * r(), b = W.y0 + 0.12 + r() * 0.22, rr = 0.08 + r() * 0.1;
            const tone = this.mix(C.sky.leafLo, C.sky.leafHi, r() * 0.8);
            this.fill(this.ellipse(F, a, b, rr * 1.2, rr, 18), this.A(tone, 0.85));
        }
        this.fill(this.quad(F, g0[0], g0[1], g1[0], g0[1] + 0.1), this.A(C.sky.leaf, 0.9));
        // Блики на стекле — две косые полосы.
        this.fill([F(g0[0] + 0.1, g1[1]), F(g0[0] + 0.22, g1[1]), F(g0[0] + 0.02, g0[1] + 0.25), F(g0[0] - 0.1, g0[1] + 0.25)], this.A(C.frame.hi, 0.28));
        this.fill([F(g0[0] + 0.28, g1[1]), F(g0[0] + 0.32, g1[1]), F(g0[0] + 0.12, g0[1] + 0.25), F(g0[0] + 0.08, g0[1] + 0.25)], this.A(C.frame.hi, 0.22));
        this.ctx.restore();
        // Рама: внешний короб, переплёт, тень внутрь от верхней планки.
        const frameRing = (a0, b0, a1, b1, th, col) => {
            this.fill(this.quad(F, a0, b1 - th, a1, b1), col.hi);
            this.fill(this.quad(F, a0, b0, a1, b0 + th), col.lo);
            this.fill(this.quad(F, a0, b0, a0 + th, b1), col[500]);
            this.fill(this.quad(F, a1 - th, b0, a1, b1), col[500]);
        };
        frameRing(W.x0, W.y0, W.x1, W.y1, f, C.frame);
        this.fill(this.quad(F, mx - f / 3, W.y0 + f, mx + f / 3, W.y1 - f), C.frame[500]);
        this.fill(this.quad(F, mx - f / 3, W.y0 + f, mx - f / 6, W.y1 - f), C.frame.hi);
        this.ao(F, g0[0], g1[1] - 0.12, g1[0], g1[1], 'b1', 0.22);
        // Подоконник.
        const sy = W.y0, sF = this.front(z - 0.09), sT = this.top(sy);
        this.fill(this.quad(sT, W.x0 - 0.05, z - 0.09, W.x1 + 0.05, z), C.frame.hi);
        this.fill(this.quad(sF, W.x0 - 0.05, sy - 0.035, W.x1 + 0.05, sy), this.lin([0, sy, z - 0.09], [0, sy - 0.035, z - 0.09], [[0, C.frame[500]], [1, C.frame.lo]]));
        this.plant(W.x0 + 0.14, z - 0.05, sy);
    },

    // Горшок с базиликом на подоконнике — единственная «жизнь» на задней
    // стене; кухня без растения читается выставочным образцом.
    plant(x, z, y) {
        const C = this.C, F = this.front(z), r = this.rng(91);
        const h = 0.09, rt = 0.05, rb = 0.038;
        this.fill([F(x - rb, y), F(x + rb, y), F(x + rt, y + h), F(x - rt, y + h)], this.lin(F(x - rt, y), F(x + rt, y), [[0, C.plant.potLo], [0.35, C.plant.pot], [1, C.plant.potLo]]));
        this.fill(this.quad(F, x - rt - 0.006, y + h - 0.018, x + rt + 0.006, y + h), C.plant.pot);
        for (let i = 0; i < 16; i++) {
            const a = (r() - 0.5) * 2.4, len = 0.06 + r() * 0.09;
            const bx = x + Math.sin(a) * len, by = y + h + Math.cos(a) * len * 0.9;
            const tone = this.mix(C.plant.lo, C.plant.hi, r());
            this.fill(this.ellipse(F, bx, by, 0.022, 0.014, 12), tone);
        }
    }
};

if (typeof window !== 'undefined') window.KitchenRoomPaint = KitchenRoomPaint;
