// Плита: стеклокерамика в столешнице крыла и духовка под ней.
// Продолжение KitchenRoomPaint. Места те же, что были: панель
// x ∈ [WING.x0 + 0.06, WING.x1 − 0.05], z ∈ [STOVE.z0 + 0.03, STOVE.z1 − 0.03];
// большая зона — под кастрюлей (накал рисует -heat.js по ней же).
Object.assign(KitchenRoomPaint, {
    // Градиент строго по вертикали экрана: на горизонтальной плоскости
    // линии z = const — горизонтали экрана, а lin по двум точкам одной x
    // идёт наискось (линия x = const сходится к горизонту) и кладёт полосы
    // косо к краю панели (ловушка 194).
    vlin(a, b, stops) {
        const A = this.P(a), B = this.P(b), g = this.ctx.createLinearGradient(A.x, A.y, A.x, B.y);
        stops.forEach(s => g.addColorStop(s[0], s[1]));
        return g;
    },

    cookGeo() {
        const R = this.R, Wg = R.WING, St = R.STOVE, K = R.COUNTER;
        return { y: K.h + K.top + 0.002, x0: Wg.x0 + 0.06, x1: Wg.x1 - 0.05, z0: St.z0 + 0.03, z1: St.z1 - 0.03,
                 // Малые зоны — в передних углах: ближе к кастрюле их круги
                 // пересекали круг большой зоны.
                 small: [[Wg.x0 + 0.12, St.z0 + 0.095], [Wg.x0 + 0.12, St.z1 - 0.095]] };
    },

    // Стеклокерамика: почти чёрная. Чем дальше от камеры, тем светлее —
    // под скользящим взглядом стекло отражает больше (дальний край ловит
    // светлый кафель). Конфорки — тонкие круги с рисками, у переднего края —
    // сенсоры: ползунок точками и кружки, ни одного знака.
    cooktopPaint() {
        const R = this.R, C = this.C, G = PALETTE.kitchenScene.cook, H = C.heat, c = this.ctx;
        const g = this.cookGeo(), y = g.y, T = this.top(y), rc = 0.02;
        // Шов вокруг стекла в столешнице.
        this.fill(this.rr(this.top(y - 0.001), g.x0 - 0.004, g.z0 - 0.004, g.x1 + 0.004, g.z1 + 0.004, rc + 0.004, 4), this.A(C.shadow, 0.6));
        const glass = this.rr(T, g.x0, g.z0, g.x1, g.z1, rc, 4);
        this.fill(glass, this.vlin([g.x0, y, g.z0], [g.x0, y, g.z1], [[0, this.mix(G.glass, C.shadow, 0.2)], [0.5, G.glass], [1, this.mix(G.glass, G.glassHi, 0.6)]]));
        c.save();
        this.path(glass); c.clip();
        // Дальний край отражает кафель, правый — стену рядом.
        this.fill(glass, this.vlin([g.x0, y, g.z1 - 0.14], [g.x0, y, g.z1], [[0, this.A(C.tile.hi, 0)], [1, this.A(C.tile.hi, 0.16)]]));
        this.fill(glass, this.hlin([g.x1 - 0.12, y, (g.z0 + g.z1) / 2], [g.x1, y, (g.z0 + g.z1) / 2], [[0, this.A(C.tile[500], 0)], [1, this.A(C.tile[500], 0.1)]]));
        // Косой отблеск окна — мягкая полоса.
        this.soft([T(g.x0 + 0.05, g.z1), T(g.x0 + 0.14, g.z1), T(g.x0 + 0.08, g.z0), T(g.x0 + 0.01, g.z0)], this.A(C.cool, 0.1), this.rz(0.02, g.z0));
        // Конфорки.
        const ring = (cx, cz, r, al, w) => {
            this.path(this.ellipse(T, cx, cz, r, r, 40));
            c.strokeStyle = this.A(G.ring, al); c.lineWidth = this.lw(this.rz(w || 0.0022, cz)); c.stroke();
        };
        const ticks = (cx, cz, r) => {
            [0, 1, 2, 3].forEach(k => {
                const a = k * Math.PI / 2, u = Math.cos(a), v = Math.sin(a);
                this.line([cx + u * r, y, cz + v * r], [cx + u * (r + 0.012), y, cz + v * (r + 0.012)], G.ring, this.rz(0.0022, cz), 0.6);
            });
        };
        // Большая — «прямо перед камерой», как кастрюля и накал: иначе их
        // овалы расходятся. Внешний круг шире кастрюли — его видно вокруг дна.
        const P = R.POT;
        this.round(P, () => {
            ring(P.x, P.z, 0.165, 0.55, 0.0024);
            ring(P.x, P.z, 0.11, 0.4);
            ticks(P.x, P.z, 0.165);
        });
        g.small.forEach(([sx, sz]) => { ring(sx, sz, 0.05, 0.55, 0.0024); ring(sx, sz, 0.03, 0.35); });
        // Сенсоры у переднего края: ползунок из точек и два кружка, у
        // большой зоны — красная точка «включено».
        const xs = g.x0 + 0.022, zs0 = g.z0 + 0.14, zs1 = g.z1 - 0.14;
        this.line([xs, y, zs0], [xs, y, zs1], G.ring, this.rz(0.0016, zs0), 0.45);
        for (let i = 0; i <= 8; i++) {
            const z = zs0 + (zs1 - zs0) * i / 8, q = this.P([xs, y, z]), r = this.rz(0.0028, z);
            c.fillStyle = this.A(G.ring, 0.7); c.beginPath(); c.ellipse(q.x, q.y, r, r * 0.5, 0, 0, Math.PI * 2); c.fill();
        }
        [[zs0 - 0.02, false], [zs1 + 0.02, true]].forEach(([z, on]) => {
            this.path(this.ellipse(T, xs, z, 0.011, 0.011, 18));
            c.strokeStyle = this.A(G.ring, 0.65); c.lineWidth = this.lw(this.rz(0.0018, z)); c.stroke();
            if (on) this.fill(this.ellipse(T, xs, z, 0.004, 0.004, 12), this.A(H.hi, 0.9));
        });
        c.restore();
        // Грани стекла: ближняя и передняя (к камере и к комнате) — светлая
        // шлифованная фаска, дальние — тёмный шов.
        const edgeLine = (a, b, col, al, w) => this.line(a, b, col, this.rz(w, a[2]), al);
        edgeLine([g.x0 + rc, y, g.z0], [g.x1 - rc, y, g.z0], G.trim, 0.75, 0.0026);
        edgeLine([g.x0, y, g.z0 + rc], [g.x0, y, g.z1 - rc], G.trim, 0.6, 0.0022);
        edgeLine([g.x0 + rc, y, g.z1], [g.x1 - rc, y, g.z1], C.shadow, 0.5, 0.002);
        this.edge(glass, g.z0, 0.35, 0.002);
    },

    // Духовка фасадом к комнате (боковая плоскость крыла): стальная
    // рамка, панель с ручками-цилиндрами и табло, дверца чёрного стекла с
    // окном в тёплую темноту камеры, штанга на стойках, полотенце.
    ovenPaint() {
        const R = this.R, St = R.STOVE, K = R.COUNTER, C = this.C, c = this.ctx;
        const M = PALETTE.kitchenScene.steel, Ch = PALETTE.kitchenScene.chrome, G = PALETTE.kitchenScene.cook, O = PALETTE.kitchenScene.oven;
        const x = R.WING.x0 - 0.003, S = this.side(x);
        const a0 = St.z0 + 0.005, a1 = St.z1 - 0.005, yb = K.plinth + 0.01, yt = K.h, zm = (a0 + a1) / 2;
        // Корпус-рамка.
        const body = this.rr(S, a0, yb, a1, yt, 0.008, 3);
        this.fill(body, this.lin([x, yt, zm], [x, yb, zm], [[0, M[300]], [0.2, M[500]], [1, M[700]]]));
        // Панель управления: шлифованная сталь, швы сверху и снизу.
        const p0 = 0.735, p1 = yt - 0.008;
        this.fill(this.quad(S, a0 + 0.006, p0, a1 - 0.006, p1), this.lin([x, p1, zm], [x, p0, zm], [[0, M[100]], [0.5, M[300]], [1, M[500]]]));
        this.line([x, p0, a0 + 0.006], [x, p0, a1 - 0.006], M[900], this.rz(0.002, zm), 0.6);
        this.line([x, p1, a0 + 0.006], [x, p1, a1 - 0.006], Ch[100], this.rz(0.0016, zm), 0.7);
        const r = this.rng(81);
        for (let i = 0; i < 8; i++) {
            const yy = p0 + 0.008 + (p1 - p0 - 0.016) * r();
            this.line([x - 0.0004, yy, a0 + 0.01], [x - 0.0004, yy, a1 - 0.01], r() < 0.5 ? M[100] : M[700], this.rz(0.001, zm), 0.12);
        }
        // Табло: чёрное стекло и тёплые точки.
        const d0 = a0 + 0.2, d1 = a1 - 0.2, dy = (p0 + p1) / 2;
        this.fill(this.rr(S, d0, dy - 0.016, d1, dy + 0.016, 0.006, 3), this.lin([x, dy + 0.016, zm], [x, dy - 0.016, zm], [[0, G.glassHi], [0.3, G.glass], [1, C.shadow]]));
        [0.2, 0.35, 0.5, 0.65, 0.8].forEach((t, i) => {
            const q = this.P([x - 0.001, dy, d0 + (d1 - d0) * t]), rr = this.rz(i === 2 ? 0.0018 : 0.0032, zm);
            c.fillStyle = this.A(C.glow, i === 2 ? 0.7 : 0.9); c.beginPath(); c.arc(q.x, q.y, rr, 0, Math.PI * 2); c.fill();
        });
        // Ручки — цилиндры, торчат к комнате; торец — эллипс на боковой
        // плоскости (на экране сжат по ширине), риска указывает режим.
        [a0 + 0.06, a0 + 0.13, a1 - 0.13, a1 - 0.06].forEach((za, i) => {
            // Короткие и тёмные: светлые длинные цилиндры на этом ракурсе
            // (смотрим почти вдоль фасада) читались рулончиками.
            const kr = 0.016, kd = 0.012, ky = dy;
            this.soft(this.ellipse(S, za + 0.004, ky - 0.012, kr, kr * 0.8, 16), this.A(C.shadow, 0.35), this.rz(0.006, za));
            const back = this.ellipse(S, za, ky, kr, kr, 20), face = this.ellipse(this.side(x - kd), za, ky, kr, kr, 20);
            this.hullPath(back.concat(face));
            c.fillStyle = this.hlin([x - kd, ky, za - kr], [x - kd, ky, za + kr], [[0, M[700]], [0.4, M[500]], [1, M[900]]]); c.fill();
            this.fill(face, this.rad([x - kd, ky + kr * 0.3, za - kr * 0.3], this.rz(kr * 1.4, za), [[0, M[300]], [0.6, M[500]], [1, M[700]]]));
            this.path(this.ellipse(this.side(x - kd), za, ky, kr * 0.8, kr * 0.8, 20));
            c.strokeStyle = this.A(Ch[100], 0.5); c.lineWidth = this.lw(this.rz(0.0012, za)); c.stroke();
            this.edge(face, za, 0.35, 0.0015);
            const ang = [-0.6, 0.4, 1.1, -0.2][i];
            this.line([x - kd - 0.0005, ky, za], [x - kd - 0.0005, ky + Math.cos(ang) * kr * 0.85, za + Math.sin(ang) * kr * 0.85], Ch[100], this.rz(0.0024, za), 0.85);
        });
        // Дверца: стальная рамка, чёрное стекло, окно камеры.
        const e0 = a0 + 0.012, e1 = a1 - 0.012, f0 = yb + 0.02, f1 = p0 - 0.012;
        const door = this.rr(S, e0, f0, e1, f1, 0.01, 3);
        this.fill(door, this.lin([x, f1, zm], [x, f0, zm], [[0, G.glassHi], [0.2, G.glass], [1, this.mix(G.glass, C.shadow, 0.3)]]));
        const win = this.rr(S, a0 + 0.06, 0.2, a1 - 0.06, 0.58, 0.03, 4);
        this.fill(win, this.lin([x, 0.58, zm], [x, 0.2, zm], [[0, O.glassWarm], [0.5, O.glass], [1, O.glassLo]]));
        c.save();
        this.path(win); c.clip();
        // Решётки в камере — две тёмные полосы; внутри темно, но тепло.
        [0.31, 0.44].forEach(yy => this.line([x, yy, a0 + 0.06], [x, yy, a1 - 0.06], O.cavity, this.rz(0.004, zm), 0.5));
        c.restore();
        this.edge(win, zm, 0.45, 0.0025);
        // Отражение окна в стекле — две косые полосы.
        c.save();
        this.path(door); c.clip();
        [[a0 + 0.1, 0.07, 0.12], [a0 + 0.22, 0.03, 0.08]].forEach(([z, w, al]) => {
            this.fill([S(z, f1), S(z + w, f1), S(z + w - 0.06, f0), S(z - 0.06, f0)], this.A(C.cool, al));
        });
        c.restore();
        this.line([x, f1 - 0.003, e0 + 0.01], [x, f1 - 0.003, e1 - 0.01], Ch[100], this.rz(0.0018, zm), 0.6);
        this.edge(door, zm, 0.5, 0.0025);
        this.edge(body, zm, 0.4, 0.003);
        this.ovenBar(x, a0, a1);
    },

    // Штанга на стойках и полотенце, переброшенное через неё.
    ovenBar(x, a0, a1) {
        const C = this.C, c = this.ctx, M = PALETTE.kitchenScene.steel;
        const yh = 0.68, off = 0.03, zm = (a0 + a1) / 2;
        // Стойки штанги к дверце: без них штанга висела в воздухе и в
        // перспективе торчала за край духовки «кривой палкой».
        c.lineCap = 'round';
        [a0 + 0.05, a1 - 0.05].forEach(z => {
            const p = this.P([x, yh, z]), q = this.P([x - off, yh, z]), w = this.rz(0.012, z);
            c.strokeStyle = M[700]; c.lineWidth = w;
            c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke();
            c.strokeStyle = M[300]; c.lineWidth = w * 0.4;
            c.beginPath(); c.moveTo(p.x, p.y - w * 0.2); c.lineTo(q.x, q.y - w * 0.2); c.stroke();
        });
        const ha = this.P([x - off, yh, a0 + 0.05]), hb = this.P([x - off, yh, a1 - 0.05]), th = this.rz(0.018, zm);
        const bar = (w, col, dy) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(ha.x, ha.y + dy); c.lineTo(hb.x, hb.y + dy); c.stroke(); };
        bar(th * 1.2, this.A(C.shadow, 0.3), th);
        bar(th, M[500], 0); bar(th * 0.55, M[300], -th * 0.15); bar(th * 0.2, M.spec, -th * 0.3);
        // Полотенце: льняное, две бирюзовые полосы, складки — тенью поперёк.
        const T = this.side(x - off - 0.006), ta = zm - 0.09, tb = ta + 0.13;
        const cloth = [T(ta, yh + 0.012), T(tb, yh + 0.012), T(tb + 0.008, 0.36), T(ta + 0.004, 0.345)];
        this.soft(cloth, this.A(C.shadow, 0.35), this.rz(0.012, zm));
        this.fill(cloth, this.hlin([x, 0.5, ta], [x, 0.5, tb], [[0, C.frame.lo], [0.25, C.frame.hi], [0.5, C.frame[500]], [0.7, C.frame.hi], [1, this.mix(C.frame.lo, C.shadow, 0.15)]]));
        [0.6, 0.45].forEach(b => this.fill([T(ta + 0.001, b), T(tb + 0.006, b), T(tb + 0.006, b - 0.022), T(ta + 0.002, b - 0.022)], this.A(C.cab[500], 0.85)));
        // Перегиб через штангу — скруглённый валик сверху.
        this.fill(this.quad(T, ta, yh - 0.008, tb, yh + 0.014), this.lin([x, yh + 0.014, zm], [x, yh - 0.008, zm], [[0, C.frame.hi], [0.6, C.frame[500]], [1, C.frame.lo]]));
        // Бахрома снизу.
        for (let i = 0; i <= 8; i++) {
            const z = ta + 0.006 + (tb - ta) * i / 8;
            this.line([x - off - 0.006, 0.35 + (z - ta) * 0.1, z], [x - off - 0.006, 0.335 + (z - ta) * 0.1, z], C.frame.lo, this.rz(0.0016, zm), 0.8);
        }
        this.edge(cloth, zm, 0.3, 0.002);
    }
});
