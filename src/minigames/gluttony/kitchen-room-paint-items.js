// ================= КУХНЯ: РИСУНОК ПРЕДМЕТОВ =================
// Продолжение KitchenRoomPaint (kitchen-room-paint.js): гарнитур, техника,
// стол, лампа и общий свет. Правила те же: геометрия — из KITCHEN_ROOM,
// объём — перепадом, тени — тёплые и мягкие.
Object.assign(KitchenRoomPaint, {

    // ---------- ОБЩЕЕ ----------
    // Бок цилиндра одним контуром — выпуклая оболочка двух колец.
    cylPath(cx, y0, cz, r, h) {
        const pts = [];
        for (let i = 0; i < 32; i++) {
            const a = 2 * Math.PI * i / 32;
            pts.push([cx + r * Math.cos(a), y0, cz + r * Math.sin(a)], [cx + r * Math.cos(a), y0 + h, cz + r * Math.sin(a)]);
        }
        this.hullPath(pts);
    },

    // Градиент поперёк цилиндра — от левого края силуэта к правому.
    cylGrad(cx, y, cz, r, stops) {
        const A = this.P([cx - r, y, cz]), B = this.P([cx + r, y, cz]);
        const g = this.ctx.createLinearGradient(A.x, A.y, B.x, B.y);
        stops.forEach(s => g.addColorStop(s[0], s[1]));
        return g;
    },

    // Ручка-кнопка: латунь на розетке, тень вниз-вправо (свет сверху),
    // искра блика.
    knob(p3, r) {
        const c = this.ctx, q = this.P(p3), rr = this.rz(r || 0.016, p3[2]), B = this.C.brass;
        c.fillStyle = this.A(this.C.shadow, 0.3);
        c.beginPath(); c.arc(q.x + rr * 0.3, q.y + rr * 0.5, rr * 1.15, 0, Math.PI * 2); c.fill();
        c.fillStyle = B.lo;
        c.beginPath(); c.arc(q.x, q.y + rr * 0.08, rr * 1.12, 0, Math.PI * 2); c.fill();
        const g = c.createRadialGradient(q.x - rr * 0.35, q.y - rr * 0.4, rr * 0.1, q.x, q.y, rr);
        g.addColorStop(0, B.hi); g.addColorStop(0.55, B[500]); g.addColorStop(1, B.lo);
        c.fillStyle = g;
        c.beginPath(); c.arc(q.x, q.y, rr, 0, Math.PI * 2); c.fill();
        c.fillStyle = this.A(this.C.frame.hi, 0.85);
        c.beginPath(); c.arc(q.x - rr * 0.38, q.y - rr * 0.42, rr * 0.2, 0, Math.PI * 2); c.fill();
    },

    // Фасад-«шейкер»: накладная рамка и утопленная филёнка. Объём держат
    // ФАСКИ, а не контур: свет сверху (лампа и потолок), поэтому у филёнки
    // верхняя фаска в тени (смотрит вниз), нижняя светлая, боковые —
    // полутон; у самого фасада светлая верхняя кромка и тёмная нижняя.
    // Между фасадами — щель, в ней темнота корпуса (её кладёт вызывающий).
    door(F, a0, b0, a1, b1, col, knobAt) {
        const g = 0.0045, zm = F((a0 + a1) / 2, (b0 + b1) / 2)[2];
        const A0 = a0 + g, B0 = b0 + g, A1 = a1 - g, B1 = b1 - g;
        const outer = this.rr(F, A0, B0, A1, B1, 0.005, 3);
        this.fill(outer, this.lin(F(A0, B1), F(A0, B0), [[0, col.hi], [0.35, col[500]], [1, this.mix(col[500], col.lo, 0.6)]]));
        // Сатиновая краска: мягкий отлив по диагонали от света.
        this.fill(outer, this.lin(F(A0, B1), F(A1, B0), [[0, this.A(col.hi, 0.35)], [0.45, this.A(col.hi, 0)], [1, this.A(col.deep, 0.12)]]));
        const m = Math.min(0.055, (a1 - a0) * 0.2, (b1 - b0) * 0.22), bw = Math.min(0.011, m * 0.3);
        const ia0 = a0 + m, ib0 = b0 + m, ia1 = a1 - m, ib1 = b1 - m;
        // Узкая вставка (добор у торца, у плиты) — глухая планка, не
        // дверца: филёнка в 10 см читалась игрушечной дверкой.
        if (a1 - a0 >= 0.15 && ib1 - ib0 > 0.03) {
            // Филёнка: под верхней планкой — тень, книзу светлеет.
            this.fill(this.quad(F, ia0, ib0, ia1, ib1), this.lin(F(ia0, ib1), F(ia0, ib0), [[0, col.lo], [0.3, col[500]], [1, this.mix(col[500], col.hi, 0.25)]]));
            // Фаски между рамкой и филёнкой — четыре трапеции своего света.
            const P4 = (p) => p.map(([u, v]) => F(u, v));
            this.fill(P4([[ia0, ib1], [ia1, ib1], [ia1 - bw, ib1 - bw], [ia0 + bw, ib1 - bw]]), this.mix(col.lo, col.deep, 0.5));
            this.fill(P4([[ia0, ib0], [ia1, ib0], [ia1 - bw, ib0 + bw], [ia0 + bw, ib0 + bw]]), this.mix(col[500], col.hi, 0.7));
            this.fill(P4([[ia0, ib0], [ia0, ib1], [ia0 + bw, ib1 - bw], [ia0 + bw, ib0 + bw]]), this.mix(col.lo, col[500], 0.3));
            this.fill(P4([[ia1, ib0], [ia1, ib1], [ia1 - bw, ib1 - bw], [ia1 - bw, ib0 + bw]]), this.mix(col[500], col.hi, 0.35));
            // Стыки планок со стойками — волосяные швы рамки.
            [ia0, ia1].forEach(u => {
                this.line(F(u, ib1), F(u, B1), col.lo, this.rz(0.0012, zm), 0.55);
                this.line(F(u, B0), F(u, ib0), col.lo, this.rz(0.0012, zm), 0.55);
            });
        }
        // Кромки фасада: свет по верху, тень по низу и с теневого бока.
        this.line(F(A0 + 0.004, B1 - 0.0015), F(A1 - 0.004, B1 - 0.0015), col.hi, this.rz(0.0022, zm), 0.9);
        this.line(F(A0 + 0.004, B0 + 0.0015), F(A1 - 0.004, B0 + 0.0015), col.deep, this.rz(0.0022, zm), 0.6);
        this.line(F(A1 - 0.0015, B0 + 0.004), F(A1 - 0.0015, B1 - 0.004), col.deep, this.rz(0.0016, zm), 0.35);
        this.edge(outer, zm, 0.28, 0.003);
        // Кнопка — посередине стойки рамки, с той стороны, куда её
        // поставили. Числами «4 см от края» она садилась то на стойку, то на
        // фаску филёнки — у соседних дверей по-разному, и ряд ручек «гулял».
        if (knobAt) {
            const u = knobAt[0] > (a0 + a1) / 2 ? A1 - (m - g) / 2 : A0 + (m - g) / 2;
            this.knob(F(u, knobAt[1]));
        }
    },

    drawer(F, a0, b0, a1, b1, col) {
        this.door(F, a0, b0, a1, b1, col, null);
        // Ручка-скоба поперёк ящика: на двух ножках, тень на фасаде ниже —
        // скоба стоит над фасадом, а не нарисована на нём.
        const am = (a0 + a1) / 2, bm = (b0 + b1) / 2, w = Math.min(0.07, (a1 - a0) * 0.25);
        const A = this.P(F(am - w, bm)), B = this.P(F(am + w, bm)), c = this.ctx, Br = this.C.brass;
        const th = this.rz(0.011, F(am, bm)[2]);
        c.lineCap = 'round';
        c.strokeStyle = this.A(this.C.shadow, 0.28); c.lineWidth = th * 1.1;
        c.beginPath(); c.moveTo(A.x + th * 0.4, A.y + th * 1.1); c.lineTo(B.x + th * 0.4, B.y + th * 1.1); c.stroke();
        [A, B].forEach(p => { c.fillStyle = Br.lo; c.beginPath(); c.arc(p.x, p.y + th * 0.25, th * 0.62, 0, 7); c.fill(); });
        c.strokeStyle = Br.lo; c.lineWidth = th;
        c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke();
        c.strokeStyle = Br[500]; c.lineWidth = th * 0.72;
        c.beginPath(); c.moveTo(A.x, A.y - th * 0.08); c.lineTo(B.x, B.y - th * 0.08); c.stroke();
        c.strokeStyle = Br.hi; c.lineWidth = th * 0.28;
        c.beginPath(); c.moveTo(A.x + th * 0.5, A.y - th * 0.22); c.lineTo(B.x - th * 0.5, B.y - th * 0.22); c.stroke();
    },

    // Столешница, мойка, бутыли — kitchen-room-paint-sink.js.

    // ---------- ГАРНИТУР У ЗАДНЕЙ СТЕНЫ ----------
    backRun() {
        const R = this.R, B = R.BACK, K = R.COUNTER, C = this.C;
        const F = this.front(B.z0), vis = R.WING.x0;
        // Цоколь утоплен — тёмная щель с тенью.
        this.fill(this.quad(this.front(B.z0 + 0.04), B.x0, 0, vis, K.plinth), this.lin([0, K.plinth, 0], [0, 0, 0], [[0, C.cab.gap], [1, C.cab.deep]]));
        this.fill(this.quad(F, B.x0, K.plinth, vis, K.h), C.cab.gap);
        const segs = [[B.x0, -0.29, true], [-0.29, 0.0, true], [0.0, 0.25, false], [0.25, 0.5, false], [0.5, vis, false]];
        segs.forEach(([a0, a1, drawers], i) => {
            if (drawers) {
                this.drawer(F, a0, 0.7, a1, K.h, C.cab);
                this.door(F, a0, K.plinth + 0.01, a1, 0.7, C.cab, [a1 - 0.05, 0.62]);
            } else {
                const left = i === 2;
                this.door(F, a0, K.plinth + 0.01, a1, K.h, C.cab, a1 - a0 > 0.15 ? [left ? a1 - 0.04 : a0 + 0.04, 0.74] : null);
            }
        });
        this.worktop(B.x0, R.ROOM.x1, B.z0, B.z1, true, true);
        // Дневной свет из окна на столешнице.
        const W = R.WINDOW, y = K.h + K.top + 0.001;
        this.soft(this.quad(this.top(y), W.x0 + 0.05, B.z0 + 0.05, W.x1 - 0.05, B.z1 - 0.05), this.A(C.sun, 0.35), 26);
    },

    // Холодильник — в kitchen-room-paint-fridge.js.

    // ---------- КРЫЛО С ПЛИТОЙ ----------
    wingRun() {
        const R = this.R, Wg = R.WING, K = R.COUNTER, C = this.C;
        const S = this.side(Wg.x0), E = this.front(Wg.z0);
        // Торец крыла к камере — в тени.
        this.fill(this.quad(E, Wg.x0, 0, Wg.x1, K.h), this.lin([Wg.x0, 0, Wg.z0], [Wg.x1, 0, Wg.z0], [[0, C.cab.lo], [1, C.cab.deep]]));
        this.fill(this.quad(this.side(Wg.x0 + 0.04), Wg.z0, 0, R.BACK.z0, K.plinth), this.lin([0, K.plinth, 0], [0, 0, 0], [[0, C.cab.gap], [1, C.cab.deep]]));
        this.fill(this.quad(S, Wg.z0, K.plinth, R.BACK.z0, K.h), C.cab.gap);
        const St = R.STOVE;
        this.drawer(S, Wg.z0, 0.7, St.z0, K.h, C.cab);
        this.door(S, Wg.z0, K.plinth + 0.01, St.z0, 0.7, C.cab, [Wg.z0 + 0.05, 0.62]);
        this.door(S, St.z1, K.plinth + 0.01, R.BACK.z0, K.h, C.cab, null);
        this.worktop(Wg.x0, Wg.x1, Wg.z0, R.BACK.z0, true, true);
    },

    // Духовка фасадом к комнате: панель с ручками-кнопками, стекло с
    // отражением, хромовая штанга, на ней полотенце.
    ovenPaint() {
        const R = this.R, St = R.STOVE, K = R.COUNTER, C = this.C, M = PALETTE.kitchenScene.steel;
        const x = R.WING.x0 - 0.003, S = this.side(x);
        const a0 = St.z0 + 0.005, a1 = St.z1 - 0.005;
        this.fill(this.rr(S, a0, K.plinth + 0.01, a1, K.h, 0.012, 3), this.lin([x, K.h, 0], [x, K.plinth, 0], [[0, C.oven.hi], [0.15, C.oven[500]], [1, C.oven.lo]]));
        // Панель управления.
        this.fill(this.quad(S, a0 + 0.01, 0.74, a1 - 0.01, 0.84), this.lin([x, 0.84, 0], [x, 0.74, 0], [[0, M[300]], [1, M[500]]]));
        for (let i = 0; i < 4; i++) {
            const za = a0 + 0.07 + i * (a1 - a0 - 0.14) / 3;
            const q = this.P([x, 0.79, za]), rr = this.rz(0.018, za), c = this.ctx;
            const g = c.createRadialGradient(q.x - rr * 0.3, q.y - rr * 0.3, 0, q.x, q.y, rr);
            g.addColorStop(0, M[100]); g.addColorStop(1, M[700]);
            c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, rr, 0, 7); c.fill();
        }
        // Стекло.
        const gl = this.rr(S, a0 + 0.06, 0.2, a1 - 0.06, 0.6, 0.03, 4);
        this.fill(gl, this.lin([x, 0.6, 0], [x, 0.2, 0], [[0, C.glass.hi], [0.3, C.glass[500]], [1, C.glass.lo]]));
        this.fill([S(a0 + 0.12, 0.58), S(a0 + 0.2, 0.58), S(a0 + 0.12, 0.22), S(a0 + 0.06, 0.26)], this.A(C.frame.hi, 0.12));
        // Штанга и полотенце.
        const ha = this.P([x - 0.03, 0.68, a0 + 0.05]), hb = this.P([x - 0.03, 0.68, a1 - 0.05]), c = this.ctx;
        const th = this.rz(0.018, (a0 + a1) / 2);
        // Стойки штанги к дверце: без них штанга висела в воздухе и в
        // перспективе торчала за край духовки «кривой палкой».
        c.lineCap = 'round';
        [a0 + 0.05, a1 - 0.05].forEach(z => {
            const p = this.P([x, 0.68, z]), q = this.P([x - 0.03, 0.68, z]), w = this.rz(0.012, z);
            c.strokeStyle = M[700]; c.lineWidth = w;
            c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke();
            c.strokeStyle = M[300]; c.lineWidth = w * 0.4;
            c.beginPath(); c.moveTo(p.x, p.y - w * 0.2); c.lineTo(q.x, q.y - w * 0.2); c.stroke();
        });
        c.strokeStyle = this.A(C.shadow, 0.3); c.lineWidth = th * 1.2;
        c.beginPath(); c.moveTo(ha.x, ha.y + th); c.lineTo(hb.x, hb.y + th); c.stroke();
        c.strokeStyle = M[300]; c.lineWidth = th;
        c.beginPath(); c.moveTo(ha.x, ha.y); c.lineTo(hb.x, hb.y); c.stroke();
        c.strokeStyle = M[100]; c.lineWidth = th * 0.3;
        c.beginPath(); c.moveTo(ha.x, ha.y - th * 0.25); c.lineTo(hb.x, hb.y - th * 0.25); c.stroke();
        const T = this.side(x - 0.035), ta = (a0 + a1) / 2 - 0.08, tb = ta + 0.13;
        const towel = [T(ta, 0.69), T(tb, 0.69), T(tb + 0.01, 0.36), T(ta + 0.005, 0.34)];
        this.soft(towel, this.A(C.shadow, 0.4), 8);
        this.fill(towel, this.lin(T(ta, 0.5), T(tb, 0.5), [[0, C.frame.lo], [0.4, C.frame.hi], [1, C.frame[500]]]));
        [0.6, 0.45].forEach(b => this.fill([T(ta, b), T(tb + 0.005, b), T(tb + 0.006, b - 0.025), T(ta + 0.002, b - 0.025)], this.A(C.cab[500], 0.85)));
        this.fill(this.quad(T, ta, 0.66, tb, 0.69), this.A(C.frame.lo, 0.8));
    },

    cooktopPaint() {
        const R = this.R, Wg = R.WING, St = R.STOVE, K = R.COUNTER, C = this.C, P = R.POT;
        const y = K.h + K.top + 0.002, T = this.top(y);
        const x0 = Wg.x0 + 0.06, x1 = Wg.x1 - 0.05, z0 = St.z0 + 0.03, z1 = St.z1 - 0.03;
        this.fill(this.rr(T, x0, z0, x1, z1, 0.025, 4), this.lin([x0, y, 0], [x1, y, 0], [[0, C.glass.hi], [0.25, C.glass[500]], [1, C.glass.lo]]));
        // Отражение окна в чёрном стекле — косая светлая полоса.
        this.fill([T(x0 + 0.04, z1 - 0.02), T(x0 + 0.16, z1 - 0.02), T(x0 + 0.08, z0 + 0.02), T(x0 + 0.02, z0 + 0.02)], this.A(C.cool, 0.12));
        const ring = (cx, cz, r) => {
            [1, 0.62].forEach(t => {
                this.path(this.ellipse(T, cx, cz, r * t, r * t, 28));
                this.ctx.strokeStyle = this.A(C.glass.hi, 0.55); this.ctx.lineWidth = this.lw(this.rz(0.004, cz)); this.ctx.stroke();
            });
        };
        // Кольцо под кастрюлей — «прямо перед камерой», как сама кастрюля и
        // накал: иначе их овалы расходятся.
        this.round(P, () => ring(P.x, P.z, 0.11));
        ring(x0 + 0.08, z0 + 0.07, 0.06);
        ring(x0 + 0.08, z1 - 0.07, 0.06);
        this.line([x0, y, z0], [x1, y, z0], C.glass.hi, 1, 0.6);
    },

    hoodPaint() {
        const R = this.R, H = R.HOOD, x1 = R.ROOM.x1, C = this.C, M = PALETTE.kitchenScene.steel;
        // Короб до потолка.
        const cz0 = H.z0 + 0.15, cz1 = H.z1 - 0.15, cx0 = 0.98;
        this.fill(this.quad(this.side(cx0), cz0, H.y1, cz1, R.ROOM.h), this.lin([cx0, 0, cz1], [cx0, 0, cz0], [[0, M[300]], [0.6, M[100]], [1, M[500]]]));
        this.fill(this.quad(this.front(cz0), cx0, H.y1, x1, R.ROOM.h), this.lin([cx0, 0, cz0], [x1, 0, cz0], [[0, M[500]], [1, M[700]]]));
        // Купол: левая грань, передняя, низ с подсветкой.
        const S = this.side(H.x0), Fr = this.front(H.z0), B = this.top(H.y0);
        this.soft(this.quad(this.side(x1 - 0.002), H.z0, H.y0 - 0.15, H.z1, H.y0), this.A(C.shadow, 0.25), 18);
        this.fill(this.quad(S, H.z0, H.y0, H.z1, H.y1), this.lin([H.x0, H.y1, 0], [H.x0, H.y0, 0], [[0, M[100]], [0.5, M[300]], [1, M[500]]]));
        this.fill(this.quad(Fr, H.x0, H.y0, x1, H.y1), this.lin([H.x0, 0, H.z0], [x1, 0, H.z0], [[0, M[300]], [1, M[700]]]));
        this.fill(this.quad(B, H.x0, H.z0, x1, H.z1), M[700]);
        this.fill(this.quad(B, H.x0 + 0.06, H.z0 + 0.1, H.x0 + 0.16, H.z1 - 0.1), this.A(C.glow, 0.9));
        this.line([H.x0, H.y1, H.z0], [H.x0, H.y1, H.z1], M[100], 1.2);
        this.line([H.x0, H.y0, H.z0], [H.x0, H.y0, H.z1], M[700], 1);
        // Тёплый свет подсветки вытяжки на варочной панели.
        const y = R.COUNTER.h + R.COUNTER.top + 0.003;
        this.soft(this.quad(this.top(y), H.x0 + 0.02, H.z0 + 0.06, H.x0 + 0.3, H.z1 - 0.06), this.A(C.glow, 0.3), 20);
    },

    // Навесные шкафы: дальние (до вытяжки) и ближний (после).
    uppers(far) {
        const R = this.R, U = R.UPPER, x1 = R.ROOM.x1, z1 = R.ROOM.z1, C = this.C;
        if (far) {
            const zf = z1 - U.depth, F = this.front(zf);
            this.soft(this.quad(this.front(z1 - 0.002), U.back.x0 + 0.02, U.y0 - 0.05, U.back.x1 + 0.06, U.y1 - 0.05), this.A(C.shadow, 0.3), 16);
            // Банки у переднего края крыши: из глубины их съедал карниз
            // (смотрим снизу) — оставались пеньки.
            this.jars(U.back.x0, U.back.x1, U.y1, zf + 0.07);
            this.fill(this.quad(F, U.back.x0, U.y0, U.back.x1, U.y1), C.upper.deep);
            this.door(F, U.back.x0, U.y0, U.back.x1, U.y1, C.upper, [U.back.x1, U.y0 + 0.1]);
            this.upperTrim((u, v, d) => [u, v, zf - d], U.back.x0, U.back.x1, zf);
        }
        U.wing.forEach(w => {
            if ((w.z0 > R.HOOD.z0) !== !!far) return;
            const S = this.side(x1 - U.depth);
            this.soft(this.quad(this.side(x1 - 0.002), w.z0, U.y0 - 0.06, w.z1, U.y1 - 0.04), this.A(C.shadow, 0.28), 16);
            if (R.CAM.z < w.z0) this.fill(this.quad(this.front(w.z0), x1 - U.depth, U.y0, x1, U.y1), this.lin([x1 - U.depth, 0, w.z0], [x1, 0, w.z0], [[0, C.upper.lo], [1, C.upper.deep]]));
            this.fill(this.quad(S, w.z0, U.y0, w.z1, U.y1), C.upper.deep);
            // Кнопка у ближнего к камере края каждой дверцы. Парой «к
            // середине» кнопки соседних дверей на этом ракурсе (фасад почти
            // вдоль взгляда) сливались в одну двойную шишку.
            const n = Math.max(1, Math.round((w.z1 - w.z0) / 0.34));
            for (let i = 0; i < n; i++) {
                const a0 = w.z0 + (w.z1 - w.z0) * i / n, a1 = w.z0 + (w.z1 - w.z0) * (i + 1) / n;
                this.door(S, a0, U.y0, a1, U.y1, C.upper, [a0, U.y0 + 0.1]);
            }
            const xs = x1 - U.depth;
            // Карниз и планка на фасаде и на ближнем торце сходятся в
            // одной точке угла (xs − d, z0 − d): с лишним заходом за угол
            // планки торчали друг из-под друга ступенькой.
            if (R.CAM.z < w.z0) this.upperTrim((u, v, d) => [u, v, w.z0 - d], xs, x1, w.z0);
            this.upperTrim((u, v, d) => [xs - d, v, u], w.z0, w.z1, w.z0);
        });
    },
    // Карниз сверху и планка снизу у навесного шкафа: без них шкаф —
    // коробка на стене. P(u, v, d): u — вдоль фасада, v — высота, d — на
    // сколько выступает к камере.
    upperTrim(P, u0, u1, z) {
        const U = this.R.UPPER, C = this.C.upper, ya = U.y1 - 0.004, yb = U.y1 + 0.03, d = 0.014;
        const q = (va, vb, dd) => [P(u0 - dd, va, dd), P(u1 + dd, va, dd), P(u1 + dd, vb, dd), P(u0 - dd, vb, dd)];
        // тень карниза на фасаде
        this.fill([P(u0, ya - 0.05, 0), P(u1, ya - 0.05, 0), P(u1, ya, 0), P(u0, ya, 0)], this.lin(P(u0, ya, 0), P(u0, ya - 0.05, 0), [[0, this.A(this.C.shadow, 0.3)], [1, this.A(this.C.shadow, 0)]]));
        this.fill(q(ya, yb, d), this.lin(P(u0, yb, d), P(u0, ya, d), [[0, C.hi], [0.3, C[500]], [0.62, C.lo], [0.7, C.hi], [1, C.lo]]));
        this.line(P(u0 - d, yb - 0.002, d), P(u1 + d, yb - 0.002, d), C.hi, this.rz(0.002, z), 0.9);
        this.line(P(u0 - d, ya + 0.002, d), P(u1 + d, ya + 0.002, d), C.deep, this.rz(0.002, z), 0.7);
        this.edge(q(ya, yb, d), z, 0.3, 0.003);
        // планка снизу
        const y0 = U.y0 - 0.016, y1 = U.y0 + 0.002, e = 0.006;
        this.fill(q(y0, y1, e), this.lin(P(u0, y1, e), P(u0, y0, e), [[0, C.hi], [0.4, C[500]], [1, C.deep]]));
        this.edge(q(y0, y1, e), z, 0.3, 0.003);
    },
    uppersFar() { this.uppers(true); },
    uppersNear() { this.uppers(false); },

    // Банки на шкафу — силуэты против стены, чтобы верх кухни не пустовал.
    jars(x0, x1, y, z) {
        const C = this.C, cols = [C.tile.accent, C.brass[500], C.plant.pot];
        [0.25, 0.55, 0.8].forEach((t, i) => {
            const x = x0 + (x1 - x0) * t, r = 0.035 + (i % 2) * 0.01, h = 0.1 + (i % 2) * 0.05;
            this.cylPath(x, y, z, r, h);
            this.ctx.fillStyle = this.cylGrad(x, y + h / 2, z, r, [[0, this.mix(cols[i], C.shadow, 0.35)], [0.45, cols[i]], [1, this.mix(cols[i], C.shadow, 0.4)]]);
            this.ctx.fill();
        });
    },

    // ---------- КАСТРЮЛЯ (в игре живёт в svg; здесь — для этюда) ----------
    potPaint() {
        // Круглая — «прямо перед камерой» (KITCHEN_ROOM.projectRound).
        this.round(this.R.POT, () => {
            const R = this.R, P = R.POT, C = this.C, M = PALETTE.kitchenScene.steel;
            const y = R.COUNTER.h + R.COUNTER.top + 0.004, T = this.top(y);
            this.soft(this.ellipse(T, P.x + 0.015, P.z - 0.02, P.r * 1.15, P.r * 1.05, 24), this.A(C.shadow, 0.7), 10);
            // Ручки-уши по бокам.
            const ear = sx => {
                const a = this.P([P.x + sx * P.r, y + P.h * 0.78, P.z]), b = this.P([P.x + sx * (P.r + 0.035), y + P.h * 0.8, P.z]);
                const c = this.ctx, th = this.rz(0.02, P.z);
                c.strokeStyle = M[700]; c.lineWidth = th;
                c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
                c.strokeStyle = M[300]; c.lineWidth = th * 0.4;
                c.beginPath(); c.moveTo(a.x, a.y - th * 0.2); c.lineTo(b.x, b.y - th * 0.2); c.stroke();
            };
            ear(-1); ear(1);
            this.cylPath(P.x, y, P.z, P.r, P.h);
            this.ctx.fillStyle = this.cylGrad(P.x, y + P.h / 2, P.z, P.r,
                [[0, M[700]], [0.1, M[500]], [0.26, M[300]], [0.38, M[100]], [0.44, M.spec], [0.52, M[300]], [0.72, M[500]], [0.9, M[700]], [1, M[900]]]);
            this.ctx.fill();
            this.ctx.strokeStyle = this.A(C.shadow, 0.5); this.ctx.lineWidth = this.lw(this.rz(0.005, P.z)); this.ctx.stroke();
            // Тёплый рефлекс лампы и холодный — окна.
            this.cylPath(P.x, y + 0.02, P.z, P.r, P.h - 0.03);
            this.ctx.fillStyle = this.cylGrad(P.x, y + P.h / 2, P.z, P.r, [[0, this.A(C.glow, 0.3)], [0.2, this.A(C.glow, 0)], [0.75, this.A(C.cool, 0)], [0.85, this.A(C.cool, 0.25)], [1, this.A(C.cool, 0)]]);
            this.ctx.fill();
            // Низ темнее — к нему не доходит свет сверху. Не отдельным поясом:
            // пояс из оболочки двух колец — целый эллипс, и он ложился на бок
            // кастрюли тёмным «дном, видным сквозь стекло».
            this.ctx.save();
            this.cylPath(P.x, y, P.z, P.r, P.h); this.ctx.clip();
            const lb = this.P([P.x, y, P.z - P.r]), lt = this.P([P.x, y + P.h * 0.45, P.z - P.r]);
            const vg = this.ctx.createLinearGradient(0, lb.y, 0, lt.y);
            vg.addColorStop(0, this.A(M[900], 0.5)); vg.addColorStop(1, this.A(M[900], 0));
            this.ctx.fillStyle = vg; this.ctx.fillRect(lb.x - 400, lt.y, 800, lb.y - lt.y + 40);
            this.ctx.restore();
            // Верхний борт: толстый светлый обод и внутренняя стенка — дальняя
            // её половина освещена окном, ближняя уходит в тень.
            const top = this.top(y + P.h), rim = this.ellipse(top, P.x, P.z, P.r * 1.05, P.r * 1.05, 48);
            this.fill(rim, this.lin([P.x, y + P.h, P.z - P.r], [P.x, y + P.h, P.z + P.r], [[0, M.spec], [0.5, M[100]], [1, M[300]]]));
            this.edge(rim, P.z, 0.5, 0.004);
            const inner = this.ellipse(top, P.x, P.z, P.r * 0.93, P.r * 0.93, 48);
            this.fill(inner, this.lin([P.x, y + P.h, P.z + P.r], [P.x, y + P.h, P.z - P.r], [[0, M[300]], [0.35, M[500]], [0.7, M[700]], [1, M[900]]]));
            this.ctx.save();
            this.path(inner); this.ctx.clip();
            this.fill(this.ellipse(this.top(y + 0.02), P.x, P.z, P.r * 0.93, P.r * 0.93, 40), this.A(M[900], 0.55));
            this.ctx.restore();
        });
    },

    // Стол — kitchen-room-paint-table.js.
    // Доска — kitchen-room-paint-board.js.

    // ---------- ЛАМПА ----------
    lampPaint() {
        const R = this.R, L = R.LAMP, C = this.C;
        this.line([L.x, R.ROOM.h, L.z], [L.x, L.y + L.h, L.z], C.top.deep, 1.1);
        this.fill(this.ellipse(this.top(R.ROOM.h - 0.001), L.x, L.z, 0.05, 0.05, 16), C.ceiling.lo);
        // Абажур — усечённый конус; камера ниже него, поэтому видно и
        // светящееся нутро.
        const rt = 0.055, rb = L.r, yb = L.y, yt = L.y + L.h, c = this.ctx;
        const pts = [];
        for (let i = 0; i < 32; i++) {
            const a = 2 * Math.PI * i / 32;
            pts.push(this.P([L.x + rt * Math.cos(a), yt, L.z + rt * Math.sin(a)]), this.P([L.x + rb * Math.cos(a), yb, L.z + rb * Math.sin(a)]));
        }
        const cxL = this.P([L.x - rb, yb, L.z]), cxR = this.P([L.x + rb, yb, L.z]);
        pts.sort((a, b) => a.x - b.x || a.y - b.y);
        const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
        const lo = [], up = [];
        pts.forEach(p => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
        pts.slice().reverse().forEach(p => { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
        const hull = lo.slice(0, -1).concat(up.slice(0, -1));
        c.beginPath(); hull.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath();
        const g = c.createLinearGradient(cxL.x, 0, cxR.x, 0);
        g.addColorStop(0, C.shade.lo); g.addColorStop(0.35, C.shade.hi); g.addColorStop(0.6, C.shade[500]); g.addColorStop(1, C.shade.lo);
        c.fillStyle = g; c.fill();
        this.fill(this.ellipse(this.top(yb), L.x, L.z, rb, rb, 36), this.rad([L.x, yb + 0.05, L.z], this.rz(rb, L.z), [[0, C.frame.hi], [0.4, C.shade.inside], [1, C.shade[500]]]));
        this.line([L.x - rb, yb, L.z], [L.x + rb, yb, L.z], C.shade.lo, 0.8, 0.4);
    },

    // ---------- ОБЩИЙ СВЕТ ----------
    // Тёплый круг лампы на столе и вокруг, ореол абажура. Сложение
    // «screen»: светлит, не выжигая в белое.
    lightPass() {
        const R = this.R, L = R.LAMP, T = R.TABLE, C = this.C, c = this.ctx;
        c.globalCompositeOperation = 'screen';
        // Лучи из окна: два размытых клина от стекла вниз к камере. Дёшево
        // (две мягкие фигуры), а комната сразу получает воздух.
        // Кончаются на столешнице, у её кромки: доходя до высоты стола в
        // метре от стены, они ложились поверх фасадов нижних шкафов светлым
        // пятном с волнистым краем — «воздух» читался грязью на дверцах.
        const W = R.WINDOW, zw = R.ROOM.z1, yk = R.COUNTER.h + R.COUNTER.top, zk = R.BACK.z0 + 0.04;
        [[0.08, 0.38, 0.16], [0.5, 0.72, 0.12]].forEach(([a, b, al]) => {
            const xa = W.x0 + (W.x1 - W.x0) * a, xb = W.x0 + (W.x1 - W.x0) * b;
            this.soft([[xa, W.y1 - 0.1, zw], [xb, W.y1 - 0.1, zw], [xb + 0.1, yk, zk], [xa + 0.02, yk, zk]], this.A(C.sun, al), 30);
        });
        // Отсвет лампы на столе — только по столешнице: эллипс шире стола,
        // и за его краем, в воздухе на высоте стола, он ложился поверх
        // нижних шкафов светлым пятном с круглым краем.
        const tc = [(T.x0 + T.x1) / 2, T.h + T.top, (T.z0 + T.z1) / 2];
        c.save();
        this.path(this.quad(this.top(tc[1]), T.x0, T.z0, T.x1, T.z1)); c.clip();
        this.fill(this.ellipse(this.top(tc[1] + 0.001), tc[0], tc[2], 0.75, 0.55, 40), this.rad(tc, this.rz(0.75, tc[2]), [[0, this.A(C.glow, 0.32)], [0.6, this.A(C.glow, 0.1)], [1, this.A(C.glow, 0)]]));
        c.restore();
        const q = this.P([L.x, L.y, L.z]), rr = this.rz(0.7, L.z);
        const g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, rr);
        g.addColorStop(0, this.A(C.glow, 0.45)); g.addColorStop(0.3, this.A(C.glow, 0.14)); g.addColorStop(1, this.A(C.glow, 0));
        c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, rr, 0, 7); c.fill();
        // Тёплый отсвет на полу у стола — в tableShadow(), под тенями.
        c.globalCompositeOperation = 'source-over';
    }
});
