// ================= КУХНЯ: СТАРЫЙ ХОЛОДИЛЬНИК =================
// Нулевая ступень: маленький советский, на ножках, с одной дверью и ручкой-
// рычагом. Эмаль пожелтела, сколы в ржавчине, угол двери держит изолента,
// под короткой ножкой — сложенная картонка, сверху салфетка и приёмник.
// Внутри — алюминиевая коробочка морозилки, проволочные решётки и лампочка,
// которая загорается с третьего раза.
//
// Продолжение KitchenRoomPaint; общее (sweep, doorBasis, doorInner, шуба
// инея) — kitchen-room-paint-fridge.js, цвета — PALETTE.kitchenFridges.old:
// на время рисунка они стоят в C.fridge.
Object.assign(KitchenRoomPaint, {
    OLD_FOOT: 0.075,         // корпус на ножках: под ним видно пол

    // Точка p, сдвинутая от плоскости двери наружу на m.
    oldOff(out, p, m) { return [p[0] + out[0] * m, p[1], p[2] + out[1] * m]; },

    // ---------- КОРПУС (выпечка) ----------
    oldFridge() {
        const R = this.R, Fr = R.FRIDGE, C = this.C, O = C.fridge, t = this.FRIDGE_T, zf = Fr.z0 + t, ft = this.OLD_FOOT, Rr = this.FRIDGE_R;
        const side = this.side(Fr.x1);
        this.soft(this.quad(this.front(Fr.z1 - 0.01), Fr.x0, 0.1, Fr.x1 + 0.06, Fr.h + 0.03), this.A(C.shadow, 0.3), 16);
        // Под корпусом темно, а у ножек — резкая тень.
        this.soft([[Fr.x0, 0.001, zf - 0.01], [Fr.x1 + 0.02, 0.001, zf - 0.01], [Fr.x1 + 0.05, 0.001, Fr.z1], [Fr.x0, 0.001, Fr.z1]], this.A(C.shadow, 0.65), 7);
        this.fill(this.quad(this.top(0.002), Fr.x0 + 0.02, zf + 0.03, Fr.x1 - 0.02, Fr.z1), this.A(C.shadow, 0.55));
        // Ножки: крашеный металл, сужаются книзу. Правая передняя коротка —
        // под ней картонка.
        const leg = (x, z, y0) => {
            const F = this.front(z);
            this.fill([F(x - 0.022, ft + 0.01), F(x + 0.022, ft + 0.01), F(x + 0.013, y0), F(x - 0.013, y0)],
                this.lin(F(x - 0.022, 0), F(x + 0.022, 0), [[0, O.wireLo], [0.35, O.wire], [1, this.mix(O.wireLo, C.shadow, 0.5)]]));
        };
        leg(Fr.x0 + 0.07, Fr.z1 - 0.06, 0); leg(Fr.x1 - 0.06, Fr.z1 - 0.06, 0);
        const cb = [Fr.x1 - 0.115, Fr.x1 - 0.015, zf + 0.0, zf + 0.085];
        [0, 0.008].forEach((y, i) => {
            const e = i * 0.007;
            this.fill(this.quad(this.top(y + 0.008), cb[0] + e, cb[2], cb[1] - e, cb[3]), this.mix(C.board.hi, C.board.lo, 0.35 + i * 0.1));
            this.fill(this.quad(this.front(cb[2]), cb[0] + e, y, cb[1] - e, y + 0.007), this.mix(C.board.lo, C.board.edge, 0.5));
        });
        leg(Fr.x0 + 0.05, zf + 0.03, 0); leg(Fr.x1 - 0.06, zf + 0.03, 0.017);

        // Тело: крыша почти круглая — штампованная бочка, а не шкаф.
        this.sweep(this.rr2(this.front(zf), Fr.x0, ft, Fr.x1, Fr.h, Rr.bot, Rr.top, 10), [0, 0, Fr.z1 - zf]);
        this.ao(side, zf, ft, Fr.z1, 0.34, 'b0', 0.3);
        this.ao(side, zf, 0.1, zf + 0.07, Fr.h - Rr.top, 'a0', 0.14);
        this.grain(this.quad(side, zf, ft, Fr.z1, Fr.h - Rr.top), 0.05);
        // Бок: потёки, скол у низа и вмятина — его двигали через дверь.
        const S = (z, y) => [Fr.x1 + 0.001, y, z];
        this.oldRust((a, b) => S(a, b), zf + 0.16, 0.2, 0.05, 11);
        this.oldRust((a, b) => S(a, b), zf + 0.42, 0.13, 0.036, 12);
        this.oldDent((a, b) => S(a, b), zf + 0.3, 0.74, 0.07, 0.1);

        this.oldCavity();
        this.oldTop();
    },

    // Скол эмали: голый металл, ржавая кайма и потёк вниз.
    oldRust(F, a, b, r, seed) {
        const C = this.C, O = C.fridge, rnd = this.rng(seed), n = 9, blob = k => {
            const p = [], q = this.rng(seed * 7);
            for (let i = 0; i < n; i++) { const t = i / n * 6.283, d = r * k * (0.65 + q() * 0.5); p.push(F(a + Math.cos(t) * d * 0.9, b + Math.sin(t) * d)); }
            return p;
        };
        const w = r * (0.35 + rnd() * 0.25), len = r * (2 + rnd() * 2.4);
        this.fill([F(a - w, b), F(a + w, b), F(a + w * 0.4, b - len), F(a - w * 0.2, b - len * 1.1)], this.lin(F(a, b), F(a, b - len), [[0, this.A(O.rust, 0.5)], [1, this.A(O.rust, 0)]]));
        this.soft(blob(1.25), this.A(O.rustHi, 0.75), 3);
        this.fill(blob(1), O.rust);
        this.fill(blob(0.72), this.mix(O.bare, O.rust, 0.35));
        const hi = blob(0.98), c = this.ctx;
        c.strokeStyle = this.A(O.hi, 0.75); c.lineWidth = this.lw(this.rz(0.0035, hi[0][2]));
        c.beginPath();
        for (let i = 0; i <= 4; i++) { const q = this.P(hi[(i + n - 1) % n]); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
        c.stroke();
    },
    // Вмятина: тень сверху-слева, отсвет снизу-справа.
    oldDent(F, a, b, rx, ry) {
        const C = this.C, z = F(a, b)[2];
        [[1, 0.1], [0.74, 0.12], [0.46, 0.14]].forEach(([k, al]) => this.fill(this.ellipse(F, a - rx * 0.1 * (1 - k), b + ry * 0.2 * (1 - k), rx * k, ry * k, 24),
            this.lin(F(a - rx * 0.5 * k, b + ry * k), F(a + rx * 0.5 * k, b - ry * k), [[0, this.A(C.shadow, al * 1.6)], [0.6, this.A(C.shadow, al * 0.3)], [1, this.A(C.frame.hi, al * 2)]])));
        // Отсвет на нижнем крае сходит на нет к концам.
        for (let i = 0; i < 9; i++) {
            const t = -2.2 + i * 0.2, e = Math.sin((i + 0.5) / 9 * Math.PI), q = u => F(a + rx * Math.cos(u), b + ry * Math.sin(u));
            this.line(q(t), q(t + 0.21), C.frame.hi, this.rz(0.005, z), 0.5 * e);
        }
    },

    // ---------- ЧТО СТОИТ СВЕРХУ ----------
    // Вязаная салфетка углом свисает с края, на ней приёмник с антенной.
    oldTop() {
        const Fr = this.R.FRIDGE, C = this.C, O = C.fridge, h = Fr.h + 0.001, T = this.top(h), z0 = Fr.z0 + 0.13, z1 = Fr.z1 - 0.1;
        const x0 = Fr.x0 + 0.1, x1 = Fr.x1 - 0.09, c = this.ctx;
        this.soft(this.quad(T, x0 - 0.01, z0 - 0.02, x1 + 0.01, z1), this.A(C.shadow, 0.3), 4);
        this.fill(this.quad(T, x0, z0, x1, z1), O.lace);
        // Зубчики кружева по переднему краю.
        const n = 9, dx = (x1 - x0) / n;
        for (let i = 0; i < n; i++) this.fill(this.ellipse(T, x0 + dx * (i + 0.5), z0, dx * 0.5, 0.018, 14), O.lace);
        for (let i = 0; i < n; i++) this.fill(this.ellipse(T, x0 + dx * (i + 0.5), z0 + 0.004, dx * 0.2, 0.008, 10), this.A(O.stain, 0.55));

        // Приёмник: деревянный ящик, сетка динамика, шкала и две ручки.
        const a0 = Fr.x0 + 0.13, a1 = a0 + 0.27, b0 = h, b1 = h + 0.15, zr = z0 + 0.12, zb = zr + 0.1;
        const F = this.front(zr);
        this.soft(this.quad(T, a0 - 0.01, zr - 0.03, a1 + 0.02, zb), this.A(C.shadow, 0.45), 4);
        const an = [this.P([a1 - 0.03, b1, zb]), this.P([a1 + 0.13, b1 + 0.3, zb])];
        c.strokeStyle = O.wireLo; c.lineWidth = this.lw(this.rz(0.008, zb)); c.beginPath(); c.moveTo(an[0].x, an[0].y); c.lineTo(an[1].x, an[1].y); c.stroke();
        c.strokeStyle = O.wireHi; c.lineWidth = this.lw(this.rz(0.003, zb)); c.stroke();
        c.fillStyle = O.wireHi; c.beginPath(); c.arc(an[1].x, an[1].y, this.rz(0.009, zb), 0, 7); c.fill();
        this.fill(this.quad(this.side(a1), zr, b0, zb, b1), this.lin([a1, b1, zr], [a1, b1, zb], [[0, O.radio], [1, O.radioLo]]));
        if (this.R.CAM.y > b1) this.fill(this.quad(this.top(b1), a0, zr, a1, zb), O.radioHi);
        const box = this.rr(F, a0, b0, a1, b1, 0.018, 4);
        this.fill(box, this.lin(F(a0, b1), F(a1, b0), [[0, O.radioHi], [0.5, O.radio], [1, O.radioLo]]));
        this.edge(box, zr, 0.45, 0.004);
        const g0 = a0 + 0.015, g1 = a0 + 0.165;
        this.fill(this.rr(F, g0, b0 + 0.02, g1, b1 - 0.02, 0.01, 3), O.cloth);
        for (let x = g0 + 0.012; x < g1 - 0.004; x += 0.013) this.line(F(x, b0 + 0.026), F(x, b1 - 0.026), O.stain, this.rz(0.004, zr), 0.7);
        const d0 = g1 + 0.014, d1 = a1 - 0.014;
        this.fill(this.rr(F, d0, b0 + 0.078, d1, b1 - 0.022, 0.006, 3), O.bulb);
        this.line(F(d0 + (d1 - d0) * 0.62, b0 + 0.08), F(d0 + (d1 - d0) * 0.62, b1 - 0.024), O.star, this.rz(0.005, zr));
        [d0 + 0.02, d1 - 0.02].forEach(x => {
            this.fill(this.ellipse(F, x + 0.002, b0 + 0.042, 0.018, 0.018, 14), this.A(C.shadow, 0.5));
            this.fill(this.ellipse(F, x, b0 + 0.045, 0.016, 0.016, 14), O.lace);
            this.line(F(x, b0 + 0.047), F(x + 0.008, b0 + 0.057), O.radioLo, this.rz(0.004, zr));
        });
        // Угол салфетки свисает с правого бока.
        const Sd = this.side(Fr.x1 + 0.003), zm = (z0 + z1) / 2 + 0.03;
        this.fill([T(Fr.x1 - 0.1, z0 + 0.12), T(Fr.x1 - 0.03, zm - 0.05), T(Fr.x1 - 0.03, zm + 0.12), T(Fr.x1 - 0.1, z1)], O.lace);
        this.fill([Sd(zm - 0.12, Fr.h - 0.05), Sd(zm + 0.17, Fr.h - 0.05), Sd(zm + 0.03, Fr.h - 0.2)], O.lace);
        this.fill([T(Fr.x1 - 0.04, zm - 0.12), T(Fr.x1 - 0.04, zm + 0.17), Sd(zm + 0.17, Fr.h - 0.048), Sd(zm - 0.12, Fr.h - 0.048)], O.lace);
        [[-0.04, 0.09], [0.05, 0.09], [0.01, 0.135]].forEach(q => this.fill(this.ellipse(Sd, zm + q[0] + 0.02, Fr.h - q[1], 0.017, 0.013, 12), this.A(O.stain, 0.5)));
    },

    // ---------- НУТРО (выпечка) ----------
    oldCavity() {
        const R = this.R, Fr = R.FRIDGE, C = this.C, O = C.fridge, D = KITCHEN_FRIDGES.at(), t = this.FRIDGE_T, w = Fr.wall, c = this.ctx;
        const zf = Fr.z0 + t, ix0 = Fr.x0 + w, ix1 = Fr.x1 - w, iz1 = Fr.z1 - w, y0 = D.floor, y1 = Fr.h - w, F = this.front(zf);
        const hole = this.rr2(F, ix0, y0, ix1, y1, 0.04, 0.085, 7), dim = this.mix(O.inside, O.deep, 0.42);
        c.save();
        this.clipHoles([hole]);
        // Стальная эмалированная ванна: углы скруглены, поэтому стыки мягкие.
        const back = this.quad(this.front(iz1), ix0, y0, ix1, y1);
        this.fill(back, this.lin([0, y1, iz1], [0, y0, iz1], [[0, O.inside], [0.6, O.back], [1, dim]]));
        this.fill(this.quad(this.side(ix0), zf, y0, iz1, y1), this.lin([ix0, 0, zf], [ix0, 0, iz1], [[0, dim], [0.85, O.inside], [1, O.back]]));
        this.fill(this.quad(this.top(y0), ix0, zf, ix1, iz1), this.lin([0, y0, zf], [0, y0, iz1], [[0, O.back], [1, dim]]));
        this.ao(this.front(iz1 - 0.001), ix0, y0, ix0 + 0.12, y1, 'a0', 0.3);
        this.ao(this.front(iz1 - 0.001), ix1 - 0.1, y0, ix1, y1, 'a1', 0.18);
        this.ao(this.front(iz1 - 0.001), ix0, y0, ix1, y0 + 0.14, 'b0', 0.3);
        // Подтёки на задней стенке — ржавые, от винтов.
        const B = this.front(iz1 - 0.002);
        [[ix0 + 0.13, y1 - 0.36, 0.24], [ix1 - 0.12, y1 - 0.42, 0.3], [ix0 + 0.27, y1 - 0.62, 0.15]].forEach(([x, y, l], i) => {
            this.fill([B(x - 0.007, y), B(x + 0.007, y), B(x + 0.003, y - l), B(x - 0.002, y - l)], this.lin(B(x, y), B(x, y - l), [[0, this.A(O.rust, 0.42)], [1, this.A(O.rust, 0)]]));
            this.fill(this.ellipse(B, x, y, 0.009, 0.009, 12), O.wireLo); this.fill(this.ellipse(B, x - 0.002, y + 0.002, 0.004, 0.004, 8), O.wireHi);
        });
        this.grain(back, 0.05);

        this.oldTray(ix0, ix1, zf, iz1, y0);
        R.SHELVES.slice().reverse().forEach((r, i) => this.oldShelf(r.y, ix0, ix1, zf, iz1, i));
        this.oldLamp(ix0, ix1, zf, y0);
        this.oldFreezer(ix0, ix1, zf, iz1, y1);
        c.restore();

        // Обод: одна фигура с проёмом, резинка на нём тёмная.
        const ft = this.OLD_FOOT, Rr = this.FRIDGE_R, outer = this.rr2(F, Fr.x0, ft, Fr.x1, Fr.h, Rr.bot, Rr.top, 10);
        this.fillHoles(outer, [hole], this.lin(F(Fr.x0, 1), F(Fr.x1, 1), [[0, O.lo], [0.35, O[500]], [0.8, O.hi], [1, O.lo]]));
        this.edge(this.rr2(F, ix0 - 0.018, y0 - 0.018, ix1 + 0.018, y1 + 0.018, 0.05, 0.095, 7), zf, 0.22, 0.004);
        this.edge(hole, zf, 0.5, 0.005);
        this.edge(outer, zf, 0.35, 0.004);
        this.oldRust(F, ix1 + 0.024, y0 + 0.1, 0.017, 21);
        this.oldRust(F, ix0 - 0.022, y0 + 0.3, 0.013, 22);
    },

    // Решётка: прутья вглубь на двух поперечинах, спереди — толстый пруток.
    // Правый конец прогнулся: на ней двадцать лет стояла кастрюля.
    oldShelf(y, ix0, ix1, zf, iz1, n) {
        const C = this.C, O = C.fridge, za = zf + 0.018, zb = iz1 - 0.01, T = this.top(y), c = this.ctx;
        const rod = (a, b, m, z) => {
            this.line(a, b, O.wireLo, this.rz(m, z));
            this.line([a[0], a[1] + m * 0.22, a[2]], [b[0], b[1] + m * 0.22, b[2]], O.wire, this.rz(m * 0.62, z));
        };
        // Тень решётки на задней стенке и на том, что ниже.
        this.ao(this.front(iz1 - 0.003), ix0, y - 0.08, ix1, y - 0.004, 'b1', 0.28);
        // Крючки в стенках.
        [ix0 + 0.004, ix1 - 0.004].forEach(x => this.fill(this.quad(this.front(za - 0.004), x - 0.008, y - 0.024, x + 0.008, y - 0.004), O.wireLo));
        rod([ix0, y, zb], [ix1, y, zb], 0.007, zb);
        const N = 13;
        for (let i = 0; i <= N; i++) { const x = ix0 + 0.012 + (ix1 - ix0 - 0.024) * i / N; rod(T(x, zb), T(x, za), 0.0065, (za + zb) / 2); }
        rod([ix0, y - 0.004, (za + zb) / 2], [ix1, y - 0.004, (za + zb) / 2], 0.006, zb);
        // Передний пруток: хром облез до ржавчины у концов.
        const f = [[ix0, y - 0.003, za], [ix1, y - 0.003, za]], th = 0.017;
        this.line(f[0], f[1], this.mix(O.wireLo, C.shadow, 0.3), this.rz(th, za));
        this.line([ix0, y, za], [ix1, y, za], O.wire, this.rz(th * 0.7, za));
        this.line([ix0 + 0.03, y + 0.004, za], [ix1 - 0.05, y + 0.004, za], O.wireHi, this.rz(th * 0.22, za));
        const r = n % 2 ? [ix1 - 0.055, ix1] : [ix0, ix0 + 0.045];
        this.line([r[0], y - 0.002, za], [r[1], y - 0.002, za], O.rust, this.rz(th * 0.62, za), 0.75);
        c.lineCap = 'round';
    },

    // Эмалированный поддон под нижней решёткой — с крышкой-стеклом и сколом.
    oldTray(ix0, ix1, zf, iz1, y0) {
        const C = this.C, O = C.fridge, low = this.R.SHELVES[this.R.SHELVES.length - 1].y, z = zf + 0.04, a0 = ix0 + 0.02, a1 = ix1 - 0.02, b0 = y0 + 0.008, b1 = low - 0.045, F = this.front(z);
        this.fill(this.quad(this.top(b1), a0, z, a1, iz1 - 0.03), this.mix(O.back, C.shadow, 0.35));
        const f = this.rr2(F, a0, b0, a1, b1, 0.03, 0.008, 5);
        this.fill(f, this.lin(F(a0, b1), F(a0, b0), [[0, O.lace], [0.25, O.hi], [1, O.lo]]));
        this.edge(f, z, 0.4, 0.004);
        this.fill(this.rr(F, a0 - 0.006, b1 - 0.014, a1 + 0.006, b1 + 0.002, 0.007, 3), PALETTE.kitchenPots.blue[500]);
        this.line(F(a0, b1 - 0.002), F(a1, b1 - 0.002), PALETTE.kitchenPots.blue.hi, this.rz(0.003, z), 0.9);
        this.oldRust(F, a1 - 0.06, b0 + 0.05, 0.015, 31);
        // Ручка — гнутая проволока.
        const m = (a0 + a1) / 2, c = this.ctx, q = [F(m - 0.05, b1 - 0.035), F(m - 0.045, b1 - 0.055), F(m + 0.045, b1 - 0.055), F(m + 0.05, b1 - 0.035)].map(p => this.P(p));
        [[O.wireLo, 0.013], [O.wireHi, 0.005]].forEach(([col, w]) => { c.strokeStyle = col; c.lineWidth = this.lw(this.rz(w, z)); c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); });
    },

    // Лампочка голая, без плафона: он разбился. Свет жёлтый и слабый — до
    // углов не достаёт.
    oldLamp(ix0, ix1, zf, y0) {
        const C = this.C, O = C.fridge, c = this.ctx, D = KITCHEN_FRIDGES.at(), top = D.body.split - 0.03;
        const lp = [ix0 + 0.03, top - 0.05, zf + 0.12], hole = this.quad(this.front(zf), ix0, y0, ix1, top);
        c.save();
        c.globalCompositeOperation = 'multiply';
        this.fill(hole, this.rad(lp, this.rz(0.95, lp[2]), [[0, this.A(O.bulb, 0.55)], [0.5, this.A(O.bulb, 0.5)], [1, this.A(O.deep, 0.62)]]));
        c.globalCompositeOperation = 'screen';
        this.fill(hole, this.rad(lp, this.rz(0.34, lp[2]), [[0, this.A(O.bulb, 0.85)], [0.35, this.A(O.bulb, 0.3)], [1, this.A(O.bulb, 0)]]));
        c.restore();
        // Патрон на стенке, в нём груша.
        const q = this.P(lp), r = this.rz(0.024, lp[2]);
        c.fillStyle = O.gum; c.fillRect(q.x - r * 1.5, q.y - r * 0.62, r * 1.1, r * 1.24);
        c.fillStyle = O.wireLo; c.fillRect(q.x - r * 0.75, q.y - r * 0.5, r * 0.5, r);
        c.fillStyle = O.bulb; c.beginPath(); c.arc(q.x + r * 0.55, q.y, r, 0, 7); c.fill();
        c.fillStyle = C.frame.hi; c.beginPath(); c.arc(q.x + r * 0.62, q.y, r * 0.62, 0, 7); c.fill();
    },

    // ---------- МОРОЗИЛКА-КОРОБОЧКА (выпечка) ----------
    // Алюминиевый короб под потолком, без своей дверцы: отломалась, остались
    // петли. Иней давно вылез из него наружу.
    oldFreezer(ix0, ix1, zf, iz1, y1) {
        const C = this.C, O = C.fridge, I = KITCHEN_FRIDGES.at().ice, F = this.front(zf + 0.002), e = 0.022, c = this.ctx;
        const a0 = I.x0 - e, a1 = I.x1 + e, b0 = I.y0 - e, b1 = I.y1 + 0.012;
        this.ao(this.front(zf + 0.03), ix0, b0 - 0.09, ix1, b0, 'b1', 0.3);
        // Поддон-капельник под коробом: жёлтый пластик с талой водой.
        const T = this.front(zf + 0.006), ty = b0 - 0.034;
        this.fill(this.rr2(T, a0 + 0.02, ty, a1 - 0.02, b0 - 0.004, 0.012, 0.003, 3), this.lin(T(a0, b0), T(a0, ty), [[0, this.A(O.lace, 0.9)], [0.4, this.A(O.cloth, 0.85)], [1, this.A(O.stain, 0.8)]]));
        this.line(T(a0 + 0.03, b0 - 0.007), T(a1 - 0.03, b0 - 0.007), O.lace, this.rz(0.004, zf), 0.9);
        const rim = this.rr(F, a0, b0, a1, b1, 0.02, 4), open = this.rr(F, I.x0, I.y0, I.x1, I.y1, 0.012, 4);
        c.save();
        this.clipHoles([open]);
        this.fill(open, PALETTE.kitchenScene.ice[1]);
        this.freezerCoat();
        c.restore();
        this.fillHoles(rim, [open], this.lin(F(a0, b1), F(a1, b0), [[0, O.aluHi], [0.3, O.alu], [0.5, O.aluHi], [0.75, O.alu], [1, O.aluLo]]));
        this.edge(rim, zf, 0.45, 0.004);
        this.edge(open, zf, 0.4, 0.004);
        // Петли от дверцы, которой нет.
        [I.y0 + 0.045, I.y1 - 0.05].forEach(y => {
            this.fill(this.rr(F, a0 + 0.003, y - 0.014, a0 + 0.02, y + 0.014, 0.004, 3), O.wireLo);
            this.fill(this.ellipse(F, a0 + 0.011, y + 0.004, 0.003, 0.003, 8), O.wireHi);
        });
        // Иней перевалил через раму: снизу и по углам — рыхлые наплывы.
        const rnd = this.rng(71), ice = PALETTE.kitchenScene.ice, puff = (x, y, r) => {
            this.fill(this.ellipse(F, x + r * 0.12, y - r * 0.2, r, r * 0.72, 16), this.A(ice[2], 0.8));
            this.fill(this.ellipse(F, x, y, r, r * 0.7, 16), this.lin(F(x, y + r), F(x, y - r), [[0, ice[5]], [0.6, ice[4]], [1, ice[3]]]));
        };
        for (let i = 0; i < 26; i++) {
            const k = rnd(), edge = Math.pow(Math.abs(k * 2 - 1), 0.6), x = I.x0 + (I.x1 - I.x0) * k;
            if (rnd() > 0.35 + edge * 0.65) continue;
            puff(x, I.y0 + 0.004 - rnd() * 0.012 * (0.5 + edge), 0.007 + rnd() * 0.011 * (0.5 + edge));
        }
        [[I.x0, 1], [I.x1, -1]].forEach(([x]) => { for (let i = 0; i < 8; i++) { const k = rnd(); puff(x + (rnd() - 0.5) * 0.012, I.y0 + k * k * 0.12, 0.006 + rnd() * 0.009 * (1 - k)); } });
    },

    // ---------- СВЕТ (живой слой) ----------
    oldLight(lamp, open) {
        const Fr = this.R.FRIDGE, C = this.C, w = Fr.wall, zf = Fr.z0 + this.FRIDGE_T, ix0 = Fr.x0 + w, ix1 = Fr.x1 - w;
        if (lamp < 1) this.fill(this.rr2(this.front(zf), ix0, KITCHEN_FRIDGES.at().floor, ix1, Fr.h - w, 0.04, 0.085, 7), this.A(C.glass.lo, 0.55 * (1 - lamp)));
        const k = lamp * Math.min(1, open * 1.4);
        if (k > 0.02) this.soft([[ix0, 0.002, Fr.z0], [ix1, 0.002, Fr.z0], [ix1 + 0.2, 0.002, Fr.z0 - 0.5], [ix0 - 0.05, 0.002, Fr.z0 - 0.5]], this.A(C.glow, 0.28 * k), 22);
    },

    // ---------- ДВЕРЬ (живой слой) ----------
    oldDoors(open) {
        const R = this.R, Fr = R.FRIDGE, C = this.C, cam = R.CAM, Rr = this.FRIDGE_R;
        const sees = (p, n) => (cam.x - p[0]) * n[0] + (cam.z - p[2]) * n[1] > 0;
        const d = { b0: this.OLD_FOOT + 0.02, b1: Fr.h, rb: Rr.bot, rt: Rr.top, low: true, bins: [0.3, 0.66, 1.0] };
        const { Fo, Fi, dx, dz, nx, nz } = this.doorBasis(open);
        if (open > 0.05) {
            const fl = a => { const p = Fo(a, 0); return [p[0] + 0.03, 0.001, p[2]]; };
            this.soft([fl(Fr.x0), fl(Fr.x1), [Fo(Fr.x1, 0)[0] + 0.1, 0.001, Fo(Fr.x1, 0)[2] + 0.06], [Fr.x0 + 0.1, 0.001, Fr.z0 + 0.06]], this.A(C.shadow, 0.3 * Math.min(1, open)), 18);
        }
        const outline = this.rr2(Fo, Fr.x0, d.b0, Fr.x1, d.b1, d.rb, d.rt, 10);
        this.sweep(outline, [Fi(Fr.x0, 0)[0] - Fo(Fr.x0, 0)[0], 0, Fi(Fr.x0, 0)[2] - Fo(Fr.x0, 0)[2]], { fade: 0.2 });
        if (sees(Fo(Fr.x0, d.b0), Fo.out)) this.oldFace(Fo, d);
        else {
            this.doorInner(Fi, d, [nx, nz], [dx, dz], sees);
            // Обшивка пожелтела к низу.
            this.fill(this.quad(Fi, Fr.x0 + 0.05, d.b0 + 0.05, Fr.x1 - 0.05, d.b0 + 0.5), this.lin(Fi(Fr.x0, d.b0 + 0.5), Fi(Fr.x0, d.b0), [[0, this.A(C.fridge.stain, 0)], [1, this.A(C.fridge.stain, 0.4)]]));
        }
    },

    oldFace(F, d) {
        const Fr = this.R.FRIDGE, C = this.C, O = C.fridge, c = this.ctx, z = F(Fr.x1, d.b0)[2], out = F.out, off = (p, m) => this.oldOff(out, p, m);
        const shape = this.rr2(F, Fr.x0, d.b0, Fr.x1, d.b1, d.rb, d.rt, 10), W = Fr.x1 - Fr.x0;
        this.fill(shape, this.lin(F(Fr.x0, 1), F(Fr.x1, 1), [[0, O.lo], [0.14, O[500]], [0.62, O.hi], [0.86, O[500]], [1, O.deep]]));
        c.save();
        this.path(shape); c.clip();
        // Низ темнее и желтее: его моют реже.
        this.fill(this.quad(F, Fr.x0, d.b0, Fr.x1, d.b0 + 0.5), this.lin(F(Fr.x0, d.b0 + 0.5), F(Fr.x0, d.b0), [[0, this.A(O.stain, 0)], [1, this.A(O.stain, 0.5)]]));
        this.oldDent(F, Fr.x0 + W * 0.33, 0.42, 0.085, 0.06);
        this.oldDent(F, Fr.x0 + W * 0.68, 0.27, 0.045, 0.035);
        // Выштамповка по периметру.
        const inner = this.rr2(F, Fr.x0 + 0.035, d.b0 + 0.035, Fr.x1 - 0.035, d.b1 - 0.035, d.rb, d.rt - 0.02, 10);
        this.edge(inner, z, 0.16, 0.008);
        c.save(); c.translate(-this.rz(0.003, z), this.rz(0.004, z)); this.path(inner); c.strokeStyle = this.A(C.frame.hi, 0.6); c.lineWidth = this.lw(this.rz(0.004, z)); c.stroke(); c.restore();
        // Глянец — узкой полосой, с прорехой: эмаль выцвела.
        const hx = Fr.x0 + W * 0.6;
        [[d.b0 + 0.62, d.b1 - 0.1], [d.b0 + 0.3, d.b0 + 0.54]].forEach(([y0, y1]) => this.fill(this.rr(F, hx, y0, hx + 0.035, y1, 0.017, 4), this.A(C.frame.hi, 0.5)));
        this.grain(shape, 0.06);
        // Сколы: у края под ручкой, у низа, у петель.
        this.oldRust(F, Fr.x1 - 0.022, 0.62, 0.021, 41);
        this.oldRust(F, Fr.x0 + 0.05, 0.2, 0.03, 42);
        this.oldRust(F, Fr.x0 + W * 0.55, 0.125, 0.026, 43);
        this.oldRust(F, Fr.x0 + 0.028, 0.93, 0.014, 44);
        // Царапины.
        [[0.62, 0.5, 0.74, 0.55], [0.64, 0.46, 0.72, 0.49]].forEach(q => this.line(F(Fr.x0 + W * q[0], q[1]), F(Fr.x0 + W * q[2], q[3]), O.deep, this.rz(0.003, z), 0.6));
        c.restore();
        this.edge(shape, z, 0.45);

        // Синяя изолента: держит нижний угол двери.
        const tape = (a0, b0, a1, b1, w) => {
            const l = Math.hypot(a1 - a0, b1 - b0), nx = -(b1 - b0) / l * w, ny = (a1 - a0) / l * w;
            const q = [F(a0 + nx, b0 + ny), F(a1 + nx, b1 + ny), F(a1 - nx, b1 - ny), F(a0 - nx, b0 - ny)];
            this.soft(q, this.A(C.shadow, 0.35), 2);
            this.fill(q, this.lin(q[0], q[3], [[0, O.tapeHi], [0.3, O.tape], [1, O.tapeLo]]));
            this.line(F(a0 + nx * 0.4, b0 + ny * 0.4), F(a1 + nx * 0.4, b1 + ny * 0.4), O.tapeHi, this.rz(0.003, z), 0.6);
        };
        const ex = Fr.x1 - 0.004, ey = d.b0 + 0.006;
        tape(ex - 0.13, ey + 0.012, ex, ey + 0.15, 0.021);
        tape(ex - 0.17, ey + 0.05, ex - 0.004, ey + 0.075, 0.019);

        // Шильдик: хромовая планка со звёздочкой.
        const px = Fr.x0 + 0.075, py = d.b1 - 0.16;
        this.fill(this.rr(F, px, py - 0.004, px + 0.17, py + 0.022, 0.01, 4), this.A(C.shadow, 0.35));
        this.fill(this.rr(F, px, py, px + 0.17, py + 0.026, 0.01, 4), this.lin(F(px, py + 0.026), F(px, py), [[0, O.wireHi], [0.45, O.wire], [0.55, O.wireLo], [1, O.aluHi]]));
        const st = this.P(F(px + 0.028, py + 0.013)), sr = this.rz(0.02, z);
        c.fillStyle = O.star; c.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? sr * 0.42 : sr; c.lineTo(st.x + Math.cos(a) * q, st.y + Math.sin(a) * q); }
        c.closePath(); c.fill();
        // Магнит-арбуз и бумажка под ним.
        const mx = Fr.x0 + 0.17, my = 0.93, pp = [F(mx - 0.06, my - 0.13), F(mx + 0.06, my - 0.12), F(mx + 0.055, my + 0.02), F(mx - 0.055, my + 0.012)];
        this.soft(pp, this.A(C.shadow, 0.3), 3);
        this.fill(pp, O.lace);
        [0.03, 0.05, 0.07, 0.09].forEach((v, i) => this.line(F(mx - 0.04, my - v), F(mx + (i % 2 ? 0.02 : 0.038), my - v + 0.003), O.stain, this.rz(0.004, z), 0.7));
        const T = PALETTE.kitchen.tomato, m = this.P(F(mx, my + 0.012)), mr = this.rz(0.026, z);
        c.fillStyle = C.plant.lo; c.beginPath(); c.arc(m.x, m.y - mr * 0.2, mr, 0, Math.PI); c.fill();
        c.fillStyle = T[500]; c.beginPath(); c.arc(m.x, m.y - mr * 0.2, mr * 0.78, 0, Math.PI); c.fill();

        // Ручка-рычаг: литая накладка, на ней хромовый рычаг, как у машины.
        const hx0 = Fr.x1 - 0.085, hy = 0.8, plate = this.rr(F, hx0 - 0.02, hy - 0.05, hx0 + 0.032, hy + 0.15, 0.024, 5);
        this.soft(plate, this.A(C.shadow, 0.4), 4);
        this.fill(plate, this.lin(F(hx0 - 0.02, hy), F(hx0 + 0.032, hy), [[0, O.wireHi], [0.4, O.wire], [1, O.wireLo]]));
        this.edge(plate, z, 0.4, 0.004);
        const H = (a, b, m2) => this.P(off(F(a, b), m2)), hp = [H(hx0 + 0.006, hy + 0.115, 0.02), H(hx0 + 0.004, hy + 0.06, 0.045), H(hx0, hy - 0.05, 0.05), H(hx0 - 0.004, hy - 0.135, 0.036)];
        const curve = (dx, w, col) => { c.strokeStyle = col; c.lineWidth = this.lw(this.rz(w, z)); c.beginPath(); c.moveTo(hp[0].x + dx, hp[0].y); c.bezierCurveTo(hp[1].x + dx, hp[1].y, hp[2].x + dx, hp[2].y, hp[3].x + dx, hp[3].y); c.stroke(); };
        c.lineCap = 'round';
        curve(this.rz(0.012, z), 0.036, this.A(C.shadow, 0.3));
        curve(0, 0.034, O.wireLo); curve(-this.rz(0.002, z), 0.026, O.wire); curve(-this.rz(0.006, z), 0.008, O.wireHi);
        c.fillStyle = O.wireLo; c.beginPath(); c.arc(hp[0].x, hp[0].y, this.rz(0.017, z), 0, 7); c.fill();
        c.fillStyle = O.wireHi; c.beginPath(); c.arc(hp[0].x - this.rz(0.003, z), hp[0].y - this.rz(0.004, z), this.rz(0.007, z), 0, 7); c.fill();
    }
});
