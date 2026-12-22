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
            pts.push(this.P([cx + r * Math.cos(a), y0, cz + r * Math.sin(a)]));
            pts.push(this.P([cx + r * Math.cos(a), y0 + h, cz + r * Math.sin(a)]));
        }
        pts.sort((a, b) => a.x - b.x || a.y - b.y);
        const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
        const lo = [], up = [];
        pts.forEach(p => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
        pts.slice().reverse().forEach(p => { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
        const h2 = lo.slice(0, -1).concat(up.slice(0, -1)), c = this.ctx;
        c.beginPath();
        h2.forEach((p, i) => { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
        c.closePath();
    },

    // Градиент поперёк цилиндра — от левого края силуэта к правому.
    cylGrad(cx, y, cz, r, stops) {
        const A = this.P([cx - r, y, cz]), B = this.P([cx + r, y, cz]);
        const g = this.ctx.createLinearGradient(A.x, A.y, B.x, B.y);
        stops.forEach(s => g.addColorStop(s[0], s[1]));
        return g;
    },

    knob(p3, r) {
        const c = this.ctx, q = this.P(p3), rr = this.rz(r || 0.016, p3[2]), B = this.C.brass;
        c.fillStyle = this.A(this.C.shadow, 0.35);
        c.beginPath(); c.arc(q.x + rr * 0.25, q.y + rr * 0.35, rr * 1.05, 0, Math.PI * 2); c.fill();
        const g = c.createRadialGradient(q.x - rr * 0.35, q.y - rr * 0.4, rr * 0.1, q.x, q.y, rr);
        g.addColorStop(0, B.hi); g.addColorStop(0.6, B[500]); g.addColorStop(1, B.lo);
        c.fillStyle = g;
        c.beginPath(); c.arc(q.x, q.y, rr, 0, Math.PI * 2); c.fill();
    },

    // Дверца в рамке-филёнке: рама, утопленная панель (тень под верхней
    // планкой, свет на нижней), латунная ручка.
    door(F, a0, b0, a1, b1, col, knobAt) {
        const g = 0.005, outer = this.rr(F, a0 + g, b0 + g, a1 - g, b1 - g, 0.012, 3);
        this.fill(outer, this.lin(F(a0, b1), F(a0, b0), [[0, col.hi], [0.45, col[500]], [1, col.lo]]));
        this.edge(outer, F(a0, b0)[2], 0.3, 0.004);
        const m = Math.min(0.05, (a1 - a0) * 0.2, (b1 - b0) * 0.22);
        const ia0 = a0 + m, ib0 = b0 + m, ia1 = a1 - m, ib1 = b1 - m;
        if (ia1 - ia0 > 0.03 && ib1 - ib0 > 0.03) {
            this.fill(this.quad(F, ia0, ib0, ia1, ib1), this.lin(F(ia0, ib1), F(ia0, ib0), [[0, col.lo], [0.25, col[500]], [1, col[500]]]));
            this.fill(this.quad(F, ia0, ib1 - 0.012, ia1, ib1), this.A(col.deep, 0.55));
            this.fill(this.quad(F, ia0, ib0, ia1, ib0 + 0.008), this.A(col.hi, 0.75));
            this.fill(this.quad(F, ia0, ib0, ia0 + 0.008, ib1), this.A(col.deep, 0.25));
            this.fill(this.quad(F, ia1 - 0.007, ib0, ia1, ib1), this.A(col.hi, 0.4));
        }
        if (knobAt) this.knob(F(knobAt[0], knobAt[1]));
    },

    drawer(F, a0, b0, a1, b1, col) {
        this.door(F, a0, b0, a1, b1, col, null);
        // Ручка-скоба поперёк ящика.
        const am = (a0 + a1) / 2, bm = (b0 + b1) / 2, w = Math.min(0.07, (a1 - a0) * 0.25);
        const A = this.P(F(am - w, bm)), B = this.P(F(am + w, bm)), c = this.ctx;
        const th = this.rz(0.012, F(am, bm)[2]);
        c.lineCap = 'round';
        c.strokeStyle = this.A(this.C.shadow, 0.35); c.lineWidth = th * 1.2;
        c.beginPath(); c.moveTo(A.x, A.y + th * 0.6); c.lineTo(B.x, B.y + th * 0.6); c.stroke();
        c.strokeStyle = this.C.brass[500]; c.lineWidth = th;
        c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke();
        c.strokeStyle = this.C.brass.hi; c.lineWidth = th * 0.35;
        c.beginPath(); c.moveTo(A.x, A.y - th * 0.2); c.lineTo(B.x, B.y - th * 0.2); c.stroke();
    },

    // Столешница: торец с бликом по верхней кромке, верх с волокнами.
    worktop(x0, x1, z0, z1, lipFront, lipSide) {
        const R = this.R, C = this.C, K = R.COUNTER, y0 = K.h, y1 = K.h + K.top;
        const T = this.top(y1), r = this.rng(Math.round(x0 * 100 + z0 * 10) + 300);
        const xs = x0 - (lipSide ? K.lip : 0), zs = z0 - (lipFront ? K.lip : 0);
        this.fill(this.quad(T, xs, zs, x1, z1), this.lin([xs, y1, z1], [xs, y1, zs], [[0, C.top.lo], [0.5, C.top[500]], [1, C.top.hi]]));
        this.ctx.strokeStyle = this.A(C.top.edge, 0.35);
        this.ctx.lineWidth = this.lw(0.5);
        for (let i = 0; i < 9; i++) {
            const zz = zs + (z1 - zs) * (i + 0.5) / 9 + (r() - 0.5) * 0.02;
            const A = this.P([xs, y1, zz]), B = this.P([x1, y1, zz + (r() - 0.5) * 0.03]);
            this.ctx.beginPath(); this.ctx.moveTo(A.x, A.y); this.ctx.lineTo(B.x, B.y); this.ctx.stroke();
        }
        this.grain(this.quad(T, xs, zs, x1, z1), 0.07);
        this.ao(T, xs, z1 - 0.12, x1, z1, 'b1', 0.25);
        if (lipFront) {
            const F = this.front(zs);
            this.fill(this.quad(F, xs, y0, x1, y1), this.lin([0, y1, zs], [0, y0, zs], [[0, C.top[500]], [1, C.top.edge]]));
            this.line([xs, y1, zs], [x1, y1, zs], C.top.hi, 1.2);
            this.edge(this.quad(F, xs, y0, x1, y1), zs, 0.4);
            // Тень под свесом столешницы на фасадах.
            this.ao(this.front(zs + K.lip + 0.001), xs, y0 - 0.09, x1, y0, 'b1', 0.4);
        }
        if (lipSide) {
            const S = this.side(xs);
            this.fill(this.quad(S, zs, y0, z1, y1), this.lin([xs, y1, 0], [xs, y0, 0], [[0, C.top.hi], [1, C.top.lo]]));
            this.line([xs, y1, zs], [xs, y1, z1], C.top.hi, 1.2);
            this.edge(this.quad(S, zs, y0, z1, y1), (zs + z1) / 2, 0.4);
            this.ao(this.side(xs + K.lip + 0.001), zs, y0 - 0.09, z1, y0, 'b1', 0.4);
        }
    },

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

    sinkPaint() {
        const R = this.R, S = R.SINK, T = R.TAP, K = R.COUNTER, M = PALETTE.kitchenScene.steel, C = this.C;
        const y = K.h + K.top + 0.002, F = this.top(y);
        this.fill(this.rr(F, S.x0, S.z0, S.x1, S.z1, 0.035, 4), this.lin([0, y, S.z0], [0, y, S.z1], [[0, M[100]], [1, M[300]]]));
        const m = 0.03;
        this.fill(this.rr(F, S.x0 + m, S.z0 + m, S.x1 - m, S.z1 - m, 0.03, 4), this.lin([0, y, S.z0 + m], [0, y, S.z1 - m], [[0, M[700]], [0.6, M[500]], [1, M[300]]]));
        // Дальняя внутренняя стенка видна и освещена окном.
        this.fill(this.quad(F, S.x0 + m + 0.02, S.z1 - m - 0.06, S.x1 - m - 0.02, S.z1 - m), this.A(M[100], 0.45));
        this.fill(this.ellipse(F, (S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2 + 0.02, 0.018, 0.018, 14), M[900]);
        // Смеситель — гусак из хрома: толстая линия с бликом по гребню.
        const pts = [[T.x, y, T.z], [T.x, y + T.h * 0.85, T.z]];
        for (let i = 0; i <= 8; i++) {
            const a = Math.PI * i / 8;
            pts.push([T.x, y + T.h * 0.85 + Math.sin(a) * 0.05, T.z - 0.06 + Math.cos(a) * 0.06 - 0.0]);
        }
        pts.push([T.x, y + T.h * 0.62, T.z - 0.12]);
        const c = this.ctx, th = this.rz(0.024, T.z);
        const stroke = (col, w, dy) => {
            c.strokeStyle = col; c.lineWidth = w;
            c.beginPath();
            pts.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y + dy); else c.moveTo(q.x, q.y + dy); });
            c.stroke();
        };
        stroke(this.A(C.shadow, 0.25), th * 1.1, th * 0.5);
        stroke(M[500], th, 0);
        stroke(M[100], th * 0.35, -th * 0.2);
        this.knob([T.x + 0.06, y + 0.03, T.z], 0.018);
    },

    // Бутыли: стекло с жидкостью, бумажная этикетка без букв, пробка.
    bottlesPaint() {
        const R = this.R, B = R.BOTTLE, y = R.COUNTER.h + R.COUNTER.top, C = this.C, K = PALETTE.kitchen;
        const liquids = [K.wine, K.broth, K.milk];
        R.BOTTLES.forEach((b, i) => {
            const L = liquids[i % liquids.length], body = B.h * 0.68;
            this.soft(this.ellipse(this.top(y), b.x + 0.01, b.z - 0.01, B.r * 1.3, B.r * 1.1, 16), this.A(C.shadow, 0.5), 6);
            this.cylPath(b.x, y, b.z, B.r, body);
            this.ctx.fillStyle = this.cylGrad(b.x, y + body / 2, b.z, B.r, [[0, this.mix(L[500], C.shadow, 0.45)], [0.35, L[500]], [0.55, L[300]], [0.8, L[500]], [1, this.mix(L[500], C.shadow, 0.5)]]);
            this.ctx.fill();
            this.ctx.strokeStyle = this.A(C.shadow, 0.45); this.ctx.lineWidth = this.lw(this.rz(0.004, b.z)); this.ctx.stroke();
            // плечи и горлышко
            this.cylPath(b.x, y + body, b.z, B.r * 0.42, B.h * 0.28);
            this.ctx.fillStyle = this.cylGrad(b.x, y + body, b.z, B.r * 0.42, [[0, this.mix(L[500], C.shadow, 0.4)], [0.5, L[300]], [1, this.mix(L[500], C.shadow, 0.45)]]);
            this.ctx.fill();
            this.cylPath(b.x, y + B.h * 0.94, b.z, B.r * 0.46, B.h * 0.08);
            this.ctx.fillStyle = C.top.edge; this.ctx.fill();
            // этикетка
            this.cylPath(b.x, y + body * 0.3, b.z, B.r * 1.01, body * 0.32);
            this.ctx.fillStyle = this.cylGrad(b.x, y + body * 0.45, b.z, B.r, [[0, C.frame.lo], [0.45, C.frame.hi], [1, C.frame.lo]]);
            this.ctx.fill();
            // блик стекла
            const A = this.P([b.x - B.r * 0.45, y + body * 0.9, b.z - B.r]), Z = this.P([b.x - B.r * 0.45, y + body * 0.08, b.z - B.r]);
            this.ctx.strokeStyle = this.A(C.frame.hi, 0.6); this.ctx.lineWidth = this.rz(0.007, b.z);
            this.ctx.beginPath(); this.ctx.moveTo(A.x, A.y); this.ctx.lineTo(Z.x, Z.y); this.ctx.stroke();
        });
    },

    // ---------- ХОЛОДИЛЬНИК ----------
    // Ретро: скруглённый эмалевый корпус, хромовые ручки на стойках, магниты
    // и детский рисунок. Свет из окна — справа, поэтому правый край двери
    // светлее, а левый уходит в тень у стены.
    fridgePaint() {
        const R = this.R, Fr = R.FRIDGE, C = this.C, S = PALETTE.kitchenScene.steel;
        const F = this.front(Fr.z0), side = this.side(Fr.x1);
        this.soft(this.quad(this.front(Fr.z0 + 0.02), Fr.x0 - 0.04, 0, Fr.x0 + 0.06, Fr.h), this.A(C.shadow, 0.35), 20);
        // Бок к окну.
        this.fill(this.quad(side, Fr.z0 + 0.04, 0.02, Fr.z1, Fr.h - 0.04), this.lin([Fr.x1, 0, Fr.z0], [Fr.x1, 0, Fr.z1], [[0, C.fridge.hi], [1, C.fridge.lo]]));
        this.ao(side, Fr.z0 + 0.04, 0.02, Fr.z1, 0.25, 'b0', 0.25);
        // Цоколь.
        this.fill(this.quad(this.front(Fr.z0 + 0.03), Fr.x0 + 0.04, 0, Fr.x1 - 0.04, 0.08), C.cab.gap);
        const doorG = (b0, b1) => this.lin(F(Fr.x0, b0), F(Fr.x1, b0), [[0, C.fridge.lo], [0.18, C.fridge[500]], [0.7, C.fridge.hi], [0.9, C.fridge[500]], [1, C.fridge.deep]]);
        const sp = Fr.split;
        this.fill(this.rr(F, Fr.x0, 0.07, Fr.x1, sp - 0.008, 0.06, 6), doorG(0.07, sp));
        this.fill(this.rr(F, Fr.x0, sp + 0.008, Fr.x1, Fr.h, 0.08, 6), doorG(sp, Fr.h));
        this.edge(this.rr(F, Fr.x0, 0.07, Fr.x1, sp - 0.008, 0.06, 6), Fr.z0, 0.4);
        this.edge(this.rr(F, Fr.x0, sp + 0.008, Fr.x1, Fr.h, 0.08, 6), Fr.z0, 0.4);
        // Шов между дверями.
        this.fill(this.quad(F, Fr.x0 + 0.03, sp - 0.012, Fr.x1 - 0.03, sp - 0.004), this.A(C.fridge.deep, 0.7));
        // Мягкий вертикальный блик — глянец эмали.
        const hx = Fr.x0 + (Fr.x1 - Fr.x0) * 0.66;
        this.fill(this.quad(F, hx, 0.12, hx + 0.05, Fr.h - 0.08), this.A(C.fridge.hi, 0.6));
        this.grain(this.quad(F, Fr.x0, 0.07, Fr.x1, Fr.h), 0.035);
        // Хромовые ручки на стойках.
        const handle = (b0, b1) => {
            const x = Fr.x1 - 0.06, c = this.ctx, th = this.rz(0.022, Fr.z0);
            const A = this.P([x, b0, Fr.z0 - 0.035]), Z = this.P([x, b1, Fr.z0 - 0.035]);
            [[b0 + 0.02], [b1 - 0.02]].forEach(([bb]) => {
                const p = this.P([x, bb, Fr.z0]), q = this.P([x, bb, Fr.z0 - 0.035]);
                c.strokeStyle = S[500]; c.lineWidth = th * 0.7;
                c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke();
            });
            c.strokeStyle = this.A(C.shadow, 0.25); c.lineWidth = th * 1.1;
            c.beginPath(); c.moveTo(A.x + th * 0.8, A.y); c.lineTo(Z.x + th * 0.8, Z.y); c.stroke();
            c.strokeStyle = S[300]; c.lineWidth = th;
            c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(Z.x, Z.y); c.stroke();
            c.strokeStyle = S[100]; c.lineWidth = th * 0.35;
            c.beginPath(); c.moveTo(A.x + th * 0.15, A.y); c.lineTo(Z.x + th * 0.15, Z.y); c.stroke();
        };
        handle(sp + 0.1, sp + 0.36);
        handle(sp - 0.5, sp - 0.1);
        // Эмблема-овал без букв.
        const em = this.ellipse(F, (Fr.x0 + Fr.x1) / 2, Fr.h - 0.12, 0.06, 0.022, 20);
        this.fill(em, this.lin(F(0, Fr.h - 0.1), F(0, Fr.h - 0.14), [[0, S[100]], [1, S[500]]]));
        // Магниты и детский рисунок.
        const mag = (a, b, r, col) => {
            const q = this.P(F(a, b)), rr = this.rz(r, Fr.z0), c = this.ctx;
            c.fillStyle = this.A(C.shadow, 0.3); c.beginPath(); c.arc(q.x + rr * 0.2, q.y + rr * 0.3, rr, 0, 7); c.fill();
            c.fillStyle = col; c.beginPath(); c.arc(q.x, q.y, rr, 0, 7); c.fill();
            c.fillStyle = this.A(C.frame.hi, 0.6); c.beginPath(); c.arc(q.x - rr * 0.3, q.y - rr * 0.3, rr * 0.35, 0, 7); c.fill();
        };
        const pa0 = Fr.x0 + 0.1, pb1 = sp - 0.12;
        const paper = [F(pa0, pb1 - 0.26), F(pa0 + 0.22, pb1 - 0.24), F(pa0 + 0.21, pb1 + 0.01), F(pa0 - 0.01, pb1)];
        this.soft(paper, this.A(C.shadow, 0.3), 5);
        this.fill(paper, C.frame.hi);
        const sun = this.P(F(pa0 + 0.07, pb1 - 0.06)), c = this.ctx;
        c.fillStyle = C.brass.hi; c.beginPath(); c.arc(sun.x, sun.y, this.rz(0.025, Fr.z0), 0, 7); c.fill();
        c.strokeStyle = PALETTE.flesh[500]; c.lineWidth = this.rz(0.012, Fr.z0);
        c.beginPath();
        for (let i = 0; i <= 10; i++) { const q = this.P(F(pa0 + 0.03 + i * 0.016, pb1 - 0.19 + Math.sin(i * 0.9) * 0.02)); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
        c.stroke();
        mag(pa0 + 0.1, pb1 - 0.005, 0.016, PALETTE.kitchen.tomato[500]);
        mag(Fr.x0 + 0.42, sp + 0.25, 0.018, C.cab[500]);
        mag(Fr.x0 + 0.36, sp + 0.42, 0.015, C.brass[500]);
    },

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
        ring(P.x, P.z, 0.11);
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
            const F = this.front(z1 - U.depth);
            this.soft(this.quad(this.front(z1 - 0.002), U.back.x0 + 0.02, U.y0 - 0.05, U.back.x1 + 0.06, U.y1 - 0.05), this.A(C.shadow, 0.3), 16);
            this.door(F, U.back.x0, U.y0, U.back.x1, U.y1, C.upper, [U.back.x1 - 0.04, U.y0 + 0.06]);
            this.jars(U.back.x0, U.back.x1, U.y1, z1 - U.depth / 2);
        }
        U.wing.forEach(w => {
            if ((w.z0 > R.HOOD.z0) !== !!far) return;
            const S = this.side(x1 - U.depth);
            this.soft(this.quad(this.side(x1 - 0.002), w.z0, U.y0 - 0.06, w.z1, U.y1 - 0.04), this.A(C.shadow, 0.28), 16);
            if (R.CAM.z < w.z0) this.fill(this.quad(this.front(w.z0), x1 - U.depth, U.y0, x1, U.y1), this.lin([x1 - U.depth, 0, w.z0], [x1, 0, w.z0], [[0, C.upper.lo], [1, C.upper.deep]]));
            this.fill(this.quad(S, w.z0, U.y0, w.z1, U.y1), C.upper.deep);
            const n = Math.max(1, Math.round((w.z1 - w.z0) / 0.34));
            for (let i = 0; i < n; i++) {
                const a0 = w.z0 + (w.z1 - w.z0) * i / n, a1 = w.z0 + (w.z1 - w.z0) * (i + 1) / n;
                this.door(S, a0, U.y0, a1, U.y1, C.upper, [i % 2 ? a0 + 0.04 : a1 - 0.04, U.y0 + 0.06]);
            }
        });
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
    },

    // ---------- СТОЛ ----------
    tableShadow() {
        const T = this.R.TABLE, C = this.C, F = this.top(0);
        this.soft(this.quad(F, T.x0 + 0.06, T.z0 - 0.02, T.x1 - 0.04, T.z1 + 0.02), this.A(C.shadow, 0.42), 36);
        const leg = T.leg, i = 0.05;
        [[T.x0 + i, T.z0 + i], [T.x1 - i - leg, T.z0 + i], [T.x0 + i, T.z1 - i - leg], [T.x1 - i - leg, T.z1 - i - leg]].forEach(([x, z]) => {
            this.soft(this.ellipse(F, x + leg / 2, z + leg / 2, leg, leg * 0.9, 14), this.A(C.shadow, 0.55), 6);
        });
    },

    tablePaint() {
        const R = this.R, T = R.TABLE, B = R.BOARD, C = this.C;
        const leg = T.leg, i = 0.05, ap = 0.11;
        const legBox = (x, z) => {
            const F = this.front(z);
            this.fill(this.quad(F, x, 0, x + leg, T.h), this.lin([x, 0, z], [x + leg, 0, z], [[0, C.table.lo], [0.35, C.table[500]], [1, C.table.leg]]));
            this.edge(this.quad(F, x, 0, x + leg, T.h), z, 0.4);
            if (R.CAM.x > x + leg) this.fill(this.quad(this.side(x + leg), z, 0, z + leg, T.h), C.table.leg);
            if (R.CAM.x < x) this.fill(this.quad(this.side(x), z, 0, z + leg, T.h), C.table.leg);
            this.ao(F, x, 0, x + leg, 0.12, 'b0', 0.3);
        };
        [[T.x0 + i, T.z1 - i - leg], [T.x1 - i - leg, T.z1 - i - leg]].forEach(p => legBox(p[0], p[1]));
        // Царга под столешницей.
        const Fz = this.front(T.z0 + i);
        this.fill(this.quad(Fz, T.x0 + i, T.h - ap, T.x1 - i, T.h), this.lin([0, T.h, 0], [0, T.h - ap, 0], [[0, C.table.edge], [1, C.table.lo]]));
        [[T.x0 + i, T.z0 + i], [T.x1 - i - leg, T.z0 + i]].forEach(p => legBox(p[0], p[1]));
        // Столешница из трёх досок.
        const y = T.h + T.top, Tp = this.top(y), r = this.rng(121);
        const boards = 3;
        for (let k = 0; k < boards; k++) {
            const za = T.z0 + (T.z1 - T.z0) * k / boards, zb = T.z0 + (T.z1 - T.z0) * (k + 1) / boards;
            const tone = this.mix(C.table[500], C.table.hi, 0.15 + r() * 0.4);
            this.fill(this.quad(Tp, T.x0, za, T.x1, zb), tone);
            this.ctx.strokeStyle = this.A(C.table.edge, 0.3); this.ctx.lineWidth = this.lw(0.6);
            for (let g = 0; g < 4; g++) {
                const zz = za + (zb - za) * (0.2 + g * 0.2), ph = r() * 6;
                this.ctx.beginPath();
                for (let t = 0; t <= 14; t++) {
                    const xx = T.x0 + (T.x1 - T.x0) * t / 14, q = this.P([xx, y, zz + Math.sin(ph + xx * 9) * 0.006]);
                    if (t) this.ctx.lineTo(q.x, q.y); else this.ctx.moveTo(q.x, q.y);
                }
                this.ctx.stroke();
            }
            if (k) this.line([T.x0, y, za], [T.x1, y, za], C.table.edge, 0.9, 0.6);
        }
        this.grain(this.quad(Tp, T.x0, T.z0, T.x1, T.z1), 0.06);
        const Fe = this.front(T.z0);
        this.fill(this.quad(Fe, T.x0, T.h, T.x1, y), this.lin([0, y, T.z0], [0, T.h, T.z0], [[0, C.table[500]], [1, C.table.edge]]));
        this.line([T.x0, y, T.z0], [T.x1, y, T.z0], C.table.hi, 1.3);
        this.edge([[T.x0, T.h, T.z0], [T.x1, T.h, T.z0], [T.x1, y, T.z0], [T.x1, y, T.z1], [T.x0, y, T.z1], [T.x0, y, T.z0]], T.z0, 0.45);
        // Доска для нарезки (в игре — живая, здесь для этюда).
        const by = y + B.h, Bt = this.top(by), Bf = this.front(B.z0);
        this.soft(this.quad(Tp, B.x0 + 0.01, B.z0 - 0.015, B.x1 + 0.02, B.z1 - 0.01), this.A(C.shadow, 0.45), 8);
        this.fill(this.quad(Bf, B.x0 + 0.01, y, B.x1 - 0.01, by), this.lin([0, by, B.z0], [0, y, B.z0], [[0, C.board[500]], [1, C.board.edge]]));
        this.fill(this.rr(Bt, B.x0, B.z0, B.x1, B.z1, 0.02, 4), this.lin([B.x0, by, 0], [B.x1, by, 0], [[0, C.board[500]], [0.5, C.board.hi], [1, C.board[500]]]));
        this.edge(this.rr(Bt, B.x0, B.z0, B.x1, B.z1, 0.02, 4), B.z0, 0.35, 0.004);
        this.ctx.strokeStyle = this.A(C.board.edge, 0.35); this.ctx.lineWidth = this.lw(0.5);
        for (let g = 0; g < 6; g++) {
            const zz = B.z0 + 0.03 + g * (B.z1 - B.z0 - 0.06) / 5;
            this.line([B.x0 + 0.03, by, zz], [B.x1 - 0.03, by, zz + 0.004], C.board.edge, 0.5, 0.3);
        }
        this.line([B.x0 + 0.02, by, B.z0], [B.x1 - 0.02, by, B.z0], C.board.hi, 1);
    },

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
        const W = R.WINDOW, zw = R.ROOM.z1;
        [[0.08, 0.38, 0.16], [0.5, 0.72, 0.12]].forEach(([a, b, al]) => {
            const xa = W.x0 + (W.x1 - W.x0) * a, xb = W.x0 + (W.x1 - W.x0) * b;
            this.soft([[xa, W.y1 - 0.1, zw], [xb, W.y1 - 0.1, zw], [xb + 0.25, 0.9, zw - 1.3], [xa + 0.05, 0.9, zw - 1.3]], this.A(C.sun, al), 30);
        });
        const tc = [(T.x0 + T.x1) / 2, T.h + T.top, (T.z0 + T.z1) / 2];
        this.fill(this.ellipse(this.top(tc[1] + 0.001), tc[0], tc[2], 0.75, 0.55, 40), this.rad(tc, this.rz(0.75, tc[2]), [[0, this.A(C.glow, 0.32)], [0.6, this.A(C.glow, 0.1)], [1, this.A(C.glow, 0)]]));
        const q = this.P([L.x, L.y, L.z]), rr = this.rz(0.7, L.z);
        const g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, rr);
        g.addColorStop(0, this.A(C.glow, 0.45)); g.addColorStop(0.3, this.A(C.glow, 0.14)); g.addColorStop(1, this.A(C.glow, 0));
        c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, rr, 0, 7); c.fill();
        // Пол под столом и перед ним — тёплый отсвет.
        this.fill(this.ellipse(this.top(0.001), tc[0], tc[2] - 0.2, 1.1, 0.7, 40), this.rad([tc[0], 0, tc[2] - 0.2], this.rz(1.1, tc[2]), [[0, this.A(C.glow, 0.16)], [1, this.A(C.glow, 0)]]));
        c.globalCompositeOperation = 'source-over';
    }
});
