// ================= КУХНЯ: КАСТРЮЛИ — РИСУНОК ХОЛСТОМ =================
// План 35, п. 2.10. Девять ступеней прокачки — девять разных кастрюль, от
// сколотого эмалированного ковшика до золотой с тройным дном. Здесь — общее:
// список, «тело вращения» и приёмы (эмаль, сталь, борт, ручки, сколы). Сами
// рисунки — kitchen-pots-low.js (0–4), kitchen-pots-high.js (5–8).
//
// ---------- ОДИН РИСУНОК НА ДВА ВИДА ----------
// Кастрюля живёт в двух кадрах: на плите (в проекции комнаты) и в прихватке
// на кормёжке (вид в профиль). Рисовать каждую дважды — получить две разные
// вещи. Поэтому рисунок не знает, где он: он говорит «точка на боку под
// углом a на высоте t», а куда она попадёт на холсте, решает поверхность S
// (room — проекция кухни, held — чертёж кормёжки).
//
//   a — угол от взгляда: 0 — прямо на нас, −π/2 — левый край, π/2 — правый;
//   t — высота: 0 — дно, 1 — борт.
//
// У ступени (LIST) записано то, что нужно игре:
//   r, h   — радиус и высота, м: по ним считаются горловина, уровень супа,
//            обрезка (KITCHEN_ROOM.POT подменяется, GluttonyMinigame.dressPot);
//   prof   — радиус по высоте, доли r (у борта всегда 1);
//   out    — на сколько метров ручки выходят за бок, слева и справа;
//   handle — 'long' у ковшика: прихватка берёт за конец ручки, а не за ушко;
//   move   — как мешают (GluttonyMinigame.STIR_MOVES).
const KitchenPotPaint = {
    LIST: [],
    cache: {},

    C() { return PALETTE.kitchenPots; },
    A(h, a) { return KitchenRoomPaint.A(h, a); },
    mix(a, b, t) { return KitchenRoomPaint.mix(a, b, t); },
    rng(s) { return KitchenRoomPaint.rng(s); },

    at(level) { return this.LIST[Math.max(0, Math.min(this.LIST.length - 1, level | 0))]; },
    level() { return GameState.upgradeLevel(Backend.upgradeKey('gluttony', 'pot')); },
    // Та, что сейчас на кухне: её ставит dressPot, рисуют — все остальные.
    now: 0,

    // ================= ПОВЕРХНОСТЬ =================
    // u — точек рисунка на метр, K — точек холста на точку рисунка (нужны
    // размытию: оно в css-пикселях и матрицы не слушает).
    room(kind) {
        const M = KitchenRoomPaint, R = KITCHEN_ROOM, P = R.POT, y = R.COUNTER.h + R.COUNTER.top + 0.004;
        return Object.assign(Object.create(this.SURF), { k: kind, g: M.ctx, K: M.k, u: M.rz(1, P.z), held: false,
            at: (rad, a, up) => M.P([P.x + rad * Math.sin(a), y + up, P.z - rad * Math.cos(a)]) });
    },
    HELD: { u: 428, x0: 16, flat: 0.217, sag: 0.06 },
    heldAt(kind, g, K) {
        const H = this.HELD, cx = H.x0 + kind.r * H.u;
        return Object.assign(Object.create(this.SURF), { k: kind, g, K, u: H.u, held: true,
            at: (rad, a, up) => ({ x: cx + rad * H.u * Math.sin(a), y: (kind.h - up) * H.u + rad * H.u * (H.flat + H.sag * (1 - up / kind.h)) * Math.cos(a) }) });
    },

    SURF: {
        rad(t) { return this.k.r * this.k.prof(t); },
        p(a, t, d) { return this.at(this.rad(t) + (d || 0), a, t * this.k.h); },
        // Дуга по кругу на высоте t: от a0 до a1.
        arc(t, d, a0, a1, n) {
            const out = [], m = n || 26;
            for (let i = 0; i <= m; i++) out.push(this.p(a0 + (a1 - a0) * i / m, t, d));
            return out;
        },
        // Полоса по видимой половине между высотами.
        band(t0, t1, d, a0, a1) {
            const l = a0 == null ? -Math.PI / 2 : a0, r = a1 == null ? Math.PI / 2 : a1;
            return this.arc(t1, d, l, r).concat(this.arc(t0, d, r, l));
        },
        oval(t, d, k) { const n = 56, out = []; for (let i = 0; i < n; i++) out.push(this.at((this.rad(t) + (d || 0)) * (k || 1), i / n * 2 * Math.PI, t * this.k.h)); return out; },
        // Силуэт бока — оболочка всех кругов по высоте. Собирать его из
        // боковых кромок и дуги дна нельзя: у скруглённого низа между ними
        // торчит ступенька — самая нижняя точка там не у дна, а выше.
        body(d) {
            const id = 'b' + (d || 0);
            if (this[id]) return this[id];
            const P = [], n = 20;
            for (let i = 0; i <= n; i++) P.push(...this.oval(i / n, d));
            P.sort((a, b) => a.x - b.x || a.y - b.y);
            const half = Q => { const h = []; Q.forEach(p => { while (h.length > 1 && (h[h.length - 1].x - h[h.length - 2].x) * (p.y - h[h.length - 2].y) - (h[h.length - 1].y - h[h.length - 2].y) * (p.x - h[h.length - 2].x) <= 0) h.pop(); h.push(p); }); h.pop(); return h; };
            return (this[id] = half(P).concat(half(P.reverse())));
        },

        trace(pts, open) { const g = this.g; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); if (!open) g.closePath(); },
        fill(pts, st) { this.trace(pts); this.g.fillStyle = st; this.g.fill(); },
        // w — в метрах, но не тоньше 0.7 точки холста: тонкая линия дрожит.
        lw(w) { return Math.max(w * this.u, 0.7 / this.K); },
        line(pts, col, w, a) {
            const g = this.g;
            this.trace(pts, true); g.strokeStyle = a == null ? col : KitchenRoomPaint.A(col, a); g.lineWidth = this.lw(w); g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
        },
        clip(pts, fn) { const g = this.g; g.save(); this.trace(pts); g.clip(); fn(); g.restore(); },
        inBody(fn) { this.clip(this.body(), fn); },
        // Мягкое пятно: тень фигуры, нарисованной за краем холста.
        soft(pts, col, w) {
            const g = this.g, far = 5000;
            g.save(); g.shadowColor = col; g.shadowBlur = w * this.u * this.K; g.shadowOffsetX = far * this.K;
            this.trace(pts.map(q => ({ x: q.x - far, y: q.y }))); g.fillStyle = PALETTE.kitchenRoom.shadow; g.fill(); g.restore();
        },
        // Градиент слева направо по ширине бока на высоте t.
        grad(t, stops, d) {
            const a = this.p(-Math.PI / 2, t, d), b = this.p(Math.PI / 2, t, d), q = this.g.createLinearGradient(a.x, 0, b.x, 0);
            stops.forEach(s => q.addColorStop(s[0], s[1]));
            return q;
        },
        // Сверху вниз по переднему ребру.
        fall(t0, t1, stops) {
            const a = this.p(0, t0), b = this.p(0, t1), q = this.g.createLinearGradient(0, a.y, 0, b.y);
            stops.forEach(s => q.addColorStop(s[0], s[1]));
            return q;
        },
        // Весь бок: у прямого — одной заливкой, у выпуклого — полосами,
        // каждая со своим градиентом по своей ширине (иначе блик на пузе
        // стоял бы отвесной полосой, как на трубе).
        shade(stops) {
            if (this.k.straight) { this.fill(this.body(), this.grad(1, stops)); return; }
            const n = 44;
            for (let i = 0; i < n; i++) this.fill(this.band(i / n - (i ? 0.006 : 0), Math.min(1, (i + 1) / n + 0.006)), this.grad((i + 0.5) / n, stops));
        },
        // Рисовать НА боку: ноль — точка (a, t), вправо — по кругу, вниз — к
        // дну, единица — метр. Рисунок сам ужимается к краям и гнётся.
        decal(a, t, fn, d) {
            const g = this.g, e = 0.004, r = this.rad(t) + (d || 0), o = this.p(a, t, d), x = this.p(a + e / r, t, d), y = this.p(a, t - e / this.k.h, d);
            g.save(); g.transform((x.x - o.x) / e, (x.y - o.y) / e, (y.x - o.x) / e, (y.y - o.y) / e, o.x, o.y); fn(g); g.restore();
        }
    },

    // ================= ПРИЁМЫ =================
    // Глянец по цвету c: у левого края — небо из окна, левее середины — лампа,
    // правее — провал, у правого края — отсвет кафеля.
    gloss(c, o) {
        const S = PALETTE.kitchenRoom, k = Object.assign({ spec: 0.9, sky: 0.35, tile: 0.3 }, o), m = (a, b, t) => this.mix(a, b, t);
        return [[0, c.deep], [0.04, m(c.lo, S.sky.top, k.sky * 0.6)], [0.09, m(c.hi, S.sky.top, k.sky)], [0.15, c[500]], [0.25, c.hi], [0.31, m(c.hi, c.spec || c.hi, k.spec)], [0.36, c.hi],
            [0.47, c[500]], [0.66, m(c[500], c.lo, 0.6)], [0.78, c.lo], [0.89, m(c.lo, S.tile[500], k.tile)], [0.95, c.lo], [1, c.deep]];
    },
    // Матовое: свет один, без отражений.
    matte(c) { return [[0, c.lo], [0.1, c[500]], [0.3, c.hi], [0.5, c[500]], [0.8, c.lo], [1, c.deep]]; },

    // Отражение окна на глянцевой эмали: четыре стекла, гнутые по боку.
    pane(S, a0, t0, w, h, al) {
        const C = PALETTE.kitchenRoom, g = S.g;
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
            const l = a0 + i * w * 0.54, b = t0 + j * h * 0.54;
            g.save(); g.globalAlpha = al * (j ? 1 : 0.7); S.fill(S.band(b, b + h * 0.46, 0.0005, l, l + w * 0.46), S.fall(1, 0.2, [[0, C.frame.hi], [1, C.sky.top]])); g.restore();
        }
    },

    shadow(S) {
        const C = PALETTE.kitchenRoom;
        if (S.held) return;
        const r = S.rad(0), at = (k, dx) => { const o = []; for (let i = 0; i < 28; i++) { const q = S.at(r * k, i / 28 * 2 * Math.PI, -0.002); o.push({ x: q.x + dx * S.u, y: q.y }); } return o; };
        S.soft(at(1.2, 0.01), this.A(C.shadow, 0.35), 0.03);
        S.soft(at(1.03, 0), this.A(C.shadow, 0.6), 0.006);
    },
    // Дно в тени плиты и тень под бортом — по изгибу, а не прямой полосой.
    weight(S, col, a, b) {
        S.inBody(() => {
            S.soft(S.band(-0.16, 0.16, 0.01), this.A(col, a == null ? 0.42 : a), 0.022);
            S.soft(S.band(0.94, 1.05, 0.01), this.A(col, b == null ? 0.4 : b), 0.006);
        });
    },
    outline(S, a) { S.trace(S.body()); S.g.strokeStyle = this.A(PALETTE.kitchenRoom.shadow, a || 0.5); S.g.lineWidth = S.lw(0.0035); S.g.lineJoin = 'round'; S.g.stroke(); },

    // ---------- БОРТ И ГОРЛОВИНА ----------
    // o: bead — на сколько борт шире бока, thick — его высота (м), rim —
    // цвета борта, inn — цвета нутра (hi, 500, lo, deep), wall — толщина.
    mouth(S, o) {
        const g = S.g, C = PALETTE.kitchenRoom, r = S.k.r, b = o.bead == null ? 0.007 : o.bead, th = (o.thick || 0.008) / S.k.h, c = o.rim, n = o.inn, mouth = 0.93;
        S.fill(S.band(1 - th, 1, b), S.fall(1, 1 - th, [[0, c.spec || c.hi], [0.35, c.hi], [0.72, c[500]], [1, c.lo]]));
        S.line(S.arc(1 - th, b, -Math.PI / 2, Math.PI / 2), c.deep || c.lo, 0.0016, 0.6);
        const top = S.oval(1, b);
        S.fill(top, S.fall(1, 1 - th, [[0, c.hi], [1, c.hi]]));
        S.fill(top, S.grad(1, [[0, c[500]], [0.3, c.spec || c.hi], [0.55, c.hi], [1, c[500]]]));
        S.trace(top); g.strokeStyle = this.A(C.shadow, 0.45); g.lineWidth = S.lw(0.003); g.stroke();
        // Нутро: дальняя стенка на свету, ближняя — в тени.
        const inner = S.oval(1, 0, mouth), far = S.at(r * mouth, Math.PI, S.k.h), near = S.at(r * mouth, 0, S.k.h), q = g.createLinearGradient(0, far.y, 0, near.y);
        [[0, n[500]], [0.16, n.hi], [0.42, n[500]], [0.75, n.lo], [1, n.deep]].forEach(s => q.addColorStop(s[0], s[1]));
        S.fill(inner, q);
        S.clip(inner, () => {
            // Блик на дальней стенке: сходит на нет и вниз, иначе обрезан
            // ножом поперёк нутра.
            const a = S.at(r * 0.26, -Math.PI / 2, S.k.h), w = r * 0.4 * S.u, h = near.y - far.y, l = g.createRadialGradient(0, 0, 0, 0, 0, w);
            [[0, o.shine == null ? 0.4 : o.shine], [0.5, (o.shine == null ? 0.4 : o.shine) * 0.45], [1, 0]].forEach(s => l.addColorStop(s[0], this.A(n.spec || n.hi, s[1])));
            g.save(); g.translate(a.x, far.y + h * 0.1); g.scale(1, h * 0.62 / w); g.fillStyle = l; g.beginPath(); g.arc(0, 0, w, 0, 7); g.fill(); g.restore();
            if (o.inside) o.inside(inner, far, near);
        });
        const edge = (a0, col, al) => { const pts = []; for (let i = 0; i <= 28; i++) pts.push(S.at(r * mouth, a0 + Math.PI * i / 28, S.k.h)); S.line(pts, col, 0.0024, al); };
        edge(Math.PI / 2, c.spec || c.hi, 0.85); edge(-Math.PI / 2, c.deep || c.lo, 0.55);
    },

    // ---------- РУЧКИ ----------
    // Трубка по точкам: тень, тело, свет, искра.
    tube(S, pts, w, c) {
        const g = S.g, W = w * S.u, go = (k, col, dy) => {
            g.strokeStyle = col; g.lineWidth = W * k; g.lineCap = 'round'; g.lineJoin = 'round';
            g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y + dy * W) : g.moveTo(p.x, p.y + dy * W)); g.stroke();
        };
        go(1.22, this.A(PALETTE.kitchenRoom.shadow, 0.55), 0.06); go(1, c.lo, 0); go(0.72, c[500], -0.08); go(0.42, c.hi, -0.18); go(0.14, c.spec || c.hi, -0.27);
    },
    // Петля-ушко у бока s (−1 / 1): y — высота, o.out — вынос, drop — провис.
    loop(S, s, y, o) {
        const n = 18, A = o.spread || 0.32, pts = [];
        for (let i = 0; i <= n; i++) {
            const t = i / n, bow = Math.pow(Math.sin(Math.PI * t), o.square || 1), a = s * (Math.PI / 2 - A + 2 * A * t), q = S.at(S.rad(y) * (1 - 0.02) + o.out * bow, a, y * S.k.h + (o.lift || 0) * bow);
            pts.push(q);
        }
        return pts;
    },
    // Петля дальше бока: рисуется до него целиком, а ближний конец — поверх.
    ear(S, s, y, o, near) {
        if (S.held && s > 0) return;                 // правой нет: там льют
        const pts = this.loop(S, s, y, o);
        this.tube(S, near ? pts.slice(0, 5) : pts, o.w, o.c);
        if (near && o.plate) o.plate(pts[0]);
    },
    rivet(S, q, r, c) {
        const g = S.g, R = r * S.u;
        g.fillStyle = c.lo; g.beginPath(); g.ellipse(q.x, q.y, R * 0.75, R, 0, 0, 7); g.fill();
        g.fillStyle = c.hi; g.beginPath(); g.ellipse(q.x - R * 0.14, q.y - R * 0.2, R * 0.42, R * 0.6, 0, 0, 7); g.fill();
        g.fillStyle = c.spec || c.hi; g.beginPath(); g.arc(q.x - R * 0.2, q.y - R * 0.36, R * 0.2, 0, 7); g.fill();
    },

    // Скол эмали: чёрная сталь, ржавый ободок, белёсая ступенька эмали вокруг.
    chip(S, a, t, w, seed, o) {
        const K = this.C().chip, r = this.rng(seed), n = 11, P = [], flat = (o && o.flat) || 0.75;
        for (let i = 0; i < n; i++) { const b = i / n * 6.283, q = w * (0.62 + r() * 0.5); P.push([Math.cos(b) * q, Math.sin(b) * q * flat]); }
        S.decal(a, t, g => {
            const go = k => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0] * k, p[1] * k) : g.moveTo(p[0] * k, p[1] * k)); g.closePath(); };
            g.lineJoin = 'round';
            go(1.28); g.fillStyle = this.A((o && o.edge) || this.C().white.hi, 0.75); g.fill();
            go(1.1); g.fillStyle = K.rust; g.fill();
            go(0.94); const q = g.createLinearGradient(0, -w * flat, 0, w * flat); q.addColorStop(0, K.deep); q.addColorStop(0.6, K[500]); q.addColorStop(1, K.hi); g.fillStyle = q; g.fill();
            for (let i = 0; i < 5; i++) { g.fillStyle = this.A(r() < 0.5 ? K.rust : K.rustHi, 0.65); g.beginPath(); g.arc((r() - 0.5) * w * 1.3, (r() - 0.5) * w * flat * 1.2, w * (0.08 + r() * 0.13), 0, 7); g.fill(); }
        });
    },
    // Подтёк ржавчины от скола вниз.
    streak(S, a, t0, t1, w, al) {
        const K = this.C().chip, y0 = S.p(a, t0), y1 = S.p(a, t1), q = S.g.createLinearGradient(0, y0.y, 0, y1.y);
        q.addColorStop(0, this.A(K.rust, al)); q.addColorStop(1, this.A(K.rust, 0));
        S.fill(S.band(t1, t0, 0, a - w, a + w), q);
    },
    // Носик-губа справа: только у кастрюли в прихватке, из неё льют.
    lip(S, c) {
        const g = S.g, q = S.p(Math.PI / 2, 1), x = q.x, y = q.y, e = g.createLinearGradient(0, y - 8, 0, y + 7), beak = () => { g.beginPath(); g.moveTo(x - 9, y - 7.6); g.bezierCurveTo(x - 2, y - 7, x + 4, y - 4.4, x + 7, y - 1.5); g.bezierCurveTo(x + 5, y + 0.8, x + 1.5, y + 2.6, x, y + 7.5); g.bezierCurveTo(x - 2.5, y + 6, x - 5, y + 2, x - 9, y - 7.6); };
        e.addColorStop(0, c.hi); e.addColorStop(0.55, c[500] || c.hi); e.addColorStop(1, c.lo);
        beak(); g.fillStyle = e; g.fill();
        // Контур только снаружи: по стыку с бортом линии нет — носик отогнут
        // от него, а не приклеен.
        g.strokeStyle = this.A(PALETTE.kitchenRoom.shadow, 0.5); g.lineWidth = 1; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 5, y - 7.4); g.bezierCurveTo(x, y - 6.4, x + 4, y - 4.4, x + 7, y - 1.5); g.bezierCurveTo(x + 5, y + 0.8, x + 1.5, y + 2.6, x, y + 7.5); g.stroke();
        g.strokeStyle = this.A(c.spec || c.hi, 0.8); g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - 3, y - 5.6); g.quadraticCurveTo(x + 2, y - 4, x + 4.6, y - 1.8); g.stroke();
    },

    // ================= ЦЕЛИКОМ =================
    // Кухня зовёт это вместо своей кастрюли (KitchenRoomPaint.potPaint).
    paintRoom(level) {
        const k = this.at(level == null ? this.now : level), P = KITCHEN_ROOM.POT, was = [P.r, P.h];
        P.r = k.r; P.h = k.h;
        KitchenRoomPaint.round(P, () => { const S = this.room(k); this.shadow(S); k.draw.call(this, S); });
        [P.r, P.h] = was;
    },
    // Рефлекс жара на нижней половине — по силуэту.
    paintHeat(level) {
        const k = this.at(level == null ? this.now : level), P = KITCHEN_ROOM.POT, H = PALETTE.kitchenRoom.heat;
        KitchenRoomPaint.round(P, () => {
            const S = this.room(k);
            S.inBody(() => { const a = S.p(0, 0), b = S.p(0, 0.4), q = S.g.createLinearGradient(0, a.y, 0, b.y); [[0, this.A(H.hi, 0.6)], [0.35, this.A(H[500], 0.25)], [1, this.A(H[500], 0)]].forEach(s => q.addColorStop(s[0], s[1])); S.g.fillStyle = q; S.g.fillRect(a.x - 400, b.y, 800, a.y - b.y + 40); });
        });
    },
    // В прихватке: холст и его рамка в точках чертежа кормёжки.
    held(level) {
        const id = 'held-' + level;
        if (this.cache[id]) return this.cache[id];
        const k = this.at(level), H = this.HELD, K = 4, l = k.out[0] * H.u, B = { x: H.x0 - l - 6, y: -24, w: 2 * k.r * H.u + l + 26, h: k.h * H.u + 64 }, c = document.createElement('canvas');
        c.width = Math.round(B.w * K); c.height = Math.round(B.h * K);
        const g = c.getContext('2d');
        g.setTransform(K, 0, 0, K, -B.x * K, -B.y * K);
        k.draw.call(this, this.heldAt(k, g, K));
        return (this.cache[id] = { c, B });
    },
    rimOf(k) { const C = this.C(); return { scoop: C.chip.hi, poppy: C.red.hi, canteen: C.alu.hi, kazan: C.iron.hi, steel: PALETTE.kitchenScene.steel[100], copper: C.copper.hi, cocotte: C.flame.hi, smart: PALETTE.kitchenScene.steel[100], ultra: C.gold.hi }[k.id]; },
    // Размеры для физики потока (KitchenHeldPaint.POT).
    heldGeo(level) {
        const k = this.at(level), H = this.HELD, rx = k.r * H.u, x0 = H.x0, cx = x0 + rx, x1 = x0 + 2 * rx, f = q => q * H.flat;
        return { x0, x1, cx, rx, ry: f(rx), bot: k.h * H.u, lip: { rx: rx + 1.5, ry: f(rx) + 1 }, inner: { rx: rx * 0.93, ry: f(rx * 0.93) - 1 },
                 grip: k.handle === 'long' ? { x: x0 - k.out[0] * H.u * 0.62, y: k.gripY || 12 } : { x: x0 - 18, y: (1 - (k.earY || 0.78)) * k.h * H.u - 2 },
                 spout: { x: x1 + 6, y: -1.5 }, out: { x: 1, y: -0.22 } };
    }
};

if (typeof window !== 'undefined') window.KitchenPotPaint = KitchenPotPaint;
