// ================= КУХНЯ: НУТРО ХОЛОДИЛЬНИКА ИЗ ПЛОТИ =================
// Грудная клетка изнутри, одна от дна до арки: хребет посередине, рёбра
// сходятся к нему сводами, между ними мокрая плёнка. Полки — растянутая мышца на кости; под каждым
// продуктом присоска. Внизу — земля, кишки и черви.
//
// ---------- ПОЧЕМУ НИШИ БЛЕДНЫЕ ----------
// Сперва всё нутро было мясным, и продукты в нём терялись: красное на
// красном, пёстрое на пёстром («с первого взгляда не выделить, где декор, а
// где интерактивное», игрок). Тело хранит запасы в сале — вот и кладовая:
// ниши за продуктами выстланы нутряным салом (suet), бледным и спокойным,
// рёбра под ним только угадываются. Мясо, кровь и черви остались рамой по
// краям. Правило: за продуктом — ничего насыщенного и ничего мелкого.
//
// Вне ниш всё тёмное и винное, рёбра — цвета dim, а не bone. Шевелится это в живом слое (fleshLive, -maw.js).
//
// Продолжение KitchenRoomPaint; кисть — kitchen-fridge-flesh.js.
Object.assign(KitchenRoomPaint, {
    fleshCavity(G) {
        const { R, D, zp, x0, x1, y0, ya, zb, cx } = G, O = this.C.fridge, c = this.ctx, B = this.front(zb - 0.002), split = D.body.split;
        c.save();
        this.clipHoles([this.fleshHole(G)]);
        this.fill(this.quad(this.front(zb), x0 - 0.05, y0 - 0.05, x1 + 0.1, ya + 0.05), this.lin([0, split, zb], [0, y0, zb], [[0, O.wine], [0.55, O.dark], [1, O.night]]));
        this.fill(this.quad(this.top(y0), x0 - 0.02, zp, x1 + 0.1, zb), this.lin([0, y0, zp], [0, y0, zb], [[0, O.mud.lo], [1, O.night]]));
        // Мышцы спины веером от хребта, за рёбрами.
        for (let y = y0 + 0.05, i = 0; y < ya - 0.05; y += 0.088, i++) [[x0 - 0.02, 1], [x1 + 0.04, -1]].forEach(([x, s], j) => this.fleshMuscle(B, zb, [[cx - s * 0.02, y + 0.05, 0.01], [(cx + x) / 2, y + 0.035, 0.034], [x, y - 0.03, 0.024]], { col: O.dim, seed: 700 + i * 2 + j, wet: 0.35 }));
        this.fill(this.quad(this.front(zb), x0 - 0.05, y0 - 0.05, x1 + 0.1, ya + 0.05), this.lin([0, split, zb], [0, y0, zb], [[0, this.A(O.night, 0.2)], [1, this.A(O.night, 0.62)]]));
        // Свет за рёбрами: в каждом отсеке свой.
        R.SHELVES.forEach(r => this.fleshShine(B, zb, cx, r.y + 0.12, 0.32, 0.42));
        this.fleshVein(B, zb, x0 + 0.05, y0 + 0.2, 1.2, 0.5, 0.008, 41, 0.6, 1); this.fleshVein(B, zb, x1 - 0.06, 1.5, -1.8, 0.5, 0.008, 42, 0.6);
        // Рёбра-своды: от стенки вверх к хребту, стрелой; под каждым — тень.
        for (let y = y0 + 0.02; y < ya - 0.1; y += 0.1) {
            [[x0 - 0.02, 1], [x1 + 0.03, -1]].forEach(([x, s]) => {
                const L = this.fleshBow([x, y], [x + s * 0.09, y + 0.15], [cx - s * 0.012, y + 0.17], 14, t => 0.0135 * (1.05 - t * 0.35) * (1 + 0.08 * Math.sin(t * 13 + y * 7)));
                this.fleshTubeAt(B, zb, L, O.dim, { cast: 0.5, wet: 0.4, seed: Math.round(y * 50) });
            });
        }
        this.fleshSpine(B, zb, [[cx, y0], [cx, ya]], 0.05, 0.03, O.dim, [0.42, 0.42]);
        this.ao(this.front(zb - 0.003), x0, y0, x0 + 0.16, ya, 'a0', 0.65);
        this.ao(this.front(zb - 0.003), x1 - 0.12, y0, x1 + 0.02, ya, 'a1', 0.65);

        this.fleshSide(G);
        this.fleshSuet(G);
        this.fleshHeap(G);
        R.SHELVES.slice().reverse().forEach((r, i) => this.fleshShelf(G, r.y, i));
        this.fleshMaw(G);
        // Мясо портала заворачивается внутрь: тень и мокрый край.
        const hole = this.fleshHole(G);
        // Слоями по чуть-чуть: на бледном сале три широких видны полосами.
        for (let i = 1; i <= 14; i++) { this.path(hole); c.strokeStyle = this.A(O.night, 0.085); c.lineWidth = this.rz(0.075 * i / 14, zp); c.stroke(); }
        c.restore();
    },

    // Левая стенка (камера правее — видна она одна): мышцы вдоль, поперёк —
    // рёбра, между ними жир.
    fleshSide(G) {
        const { D, zp, x0, y0, zb } = G, O = this.C.fridge, F = this.side(x0 + 0.001), y1 = G.ya, r = this.rng(55);
        this.fill(this.quad(this.side(x0), zp, y0 - 0.02, zb, y1), this.lin([x0, 0, zp], [x0, 0, zb], [[0, O.red], [0.4, O.wine], [1, O.dark]]));
        [0.05, 0.15, 0.27, 0.4].forEach((d, i) => this.fleshMuscle(F, zp + d, [[zp + d, y0 - 0.05, 0.03], [zp + d + 0.02, (y0 + y1) / 2, 0.042], [zp + d, y1 + 0.04, 0.026]], { seed: 720 + i, wet: 0.5, col: i > 1 ? O.dim : O.meat }));
        for (let y = y0 + 0.06; y < y1; y += 0.1) {
            const p = []; for (let i = 0; i <= 10; i++) { const t = i / 10, q = this.P(F(zp + 0.02 + t * 0.5, y + 0.1 * t + 0.02 * Math.sin(t * 3))); p.push({ x: q.x, y: q.y, r: this.rz(0.011, zp + t * 0.5) * (1 + 0.15 * Math.sin(t * 9 + y * 20)) }); }
            this.fleshTube(p, O.dim, { wet: 0.4 });
        }
        for (let i = 0; i < 26; i++) this.fleshLump(F, zp + 0.1, zp + 0.03 + r() * 0.12, y0 + 0.1 + r() * (y1 - y0 - 0.14), 0.006 + r() * 0.008, 740 + i, i % 3 ? O.meat : O.fat);
        this.fill(this.quad(F, zp, y0 - 0.02, zb, y1), this.lin([x0, 0, zp], [x0, 0, zb], [[0, this.A(O.night, 0.15)], [1, this.A(O.night, 0.7)]]));
    },

    // Доля сала: мягкая подушка. Контраст нарочно слабый — фон обязан молчать.
    // x, y, полуоси — на экране; dim 0…1 — насколько она в тени.
    suetLobe(x, y, rx, ry, rot, dim) {
        const U = this.C.fridge.suet, c = this.ctx, m = (a, b) => this.mix(a, b, dim || 0);
        c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx);
        c.beginPath(); c.arc(-rx * 0.03, rx * 0.07, rx * 1.03, 0, 7); c.fillStyle = this.A(m(this.mix(U.lo, U.deep, 0.2), U.deep), 0.4); c.fill();
        const g = c.createRadialGradient(rx * 0.3, -rx * 0.4, rx * 0.1, 0, 0, rx * 1.02);
        g.addColorStop(0, m(U.hi, U.lo)); g.addColorStop(0.55, m(this.mix(U.hi, U[500], 0.7), U.lo)); g.addColorStop(0.88, m(this.mix(U[500], U.lo, 0.12), this.mix(U.lo, U.deep, 0.25))); g.addColorStop(1, m(this.mix(U[500], U.lo, 0.6), this.mix(U.lo, U.deep, 0.45)));
        c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fillStyle = g; c.fill(); c.restore();
    },
    // Сало за продуктами: дальняя стенка и левый бок, от нижней полки до
    // морозилки. Доли лежат внахлёст, верхние на нижних; угла между стенками
    // не видно — его закрывают доли же. Прямой угол и тонкие белые прожилки
    // читались мраморной плиткой. Под каждой полкой — тень: на ней видны бирки.
    fleshSuet(G) {
        const { R, D, zp, x0, x1, zb } = G, O = this.C.fridge, U = O.suet, c = this.ctx, B = this.front(zb - 0.003), W = this.side(x0 + 0.002), r = this.rng(501), top = D.body.split;
        const ys = R.SHELVES.map(q => q.y).sort((a, b) => a - b), dusk = this.mix(U.deep, O.wine, 0.5);
        const back = this.quad(B, x0 - 0.02, ys[0] - 0.02, x1 + 0.1, top), side = this.quad(W, zp, ys[0] - 0.02, zb, top);
        const lay = (F, a0, a1, step, sx, z) => {
            for (let y = ys[0] - 0.02, j = 0; y < top + 0.03; y += 0.058, j++) for (let a = a0 + (j % 2) * step * 0.5; a < a1 + step; a += step) {
                const q = this.P(F(a + (r() - 0.5) * step * 0.5, y + (r() - 0.5) * 0.024)), k = this.rz(1, z == null ? a : z), w = 0.046 + r() * r() * 0.05;
                this.suetLobe(q.x, q.y, w * sx * k, (0.032 + r() * 0.02) * k, (r() - 0.5) * 0.5);
            }
        };
        c.save(); this.path(back); c.clip(); this.fill(back, U[500]); lay(B, x0 - 0.02, x1 + 0.08, 0.098, 1.15, zb); c.restore();
        c.save(); this.path(side); c.clip(); this.fill(side, U.lo); lay(W, zp, zb, 0.13, 0.62); c.restore();
        // Угол между стенками.
        for (let y = ys[0] - 0.02; y < top; y += 0.052) { const q = this.P(B(x0 + (r() - 0.4) * 0.03, y)), k = this.rz(1, zb); this.suetLobe(q.x, q.y, (0.042 + r() * 0.02) * k, (0.034 + r() * 0.01) * k, (r() - 0.5) * 0.6, 0.18); }
        // Редкие сосудики в сале: оно живое. Бледные и у краёв.
        ys.forEach((y, i) => { this.fleshVein(B, zb, x1 + 0.06, y + 0.17, 2.9, 0.2, 0.0045, 560 + i, 0.3, 1); this.fleshVein(W, zp + 0.2, zp + 0.08, y + 0.15, -0.4, 0.2, 0.004, 570 + i, 0.28, i % 2); });
        this.fill(this.quad(B, x1 - 0.1, ys[0], x1 + 0.1, top), this.lin(B(x1 + 0.03, 1), B(x1 - 0.1, 1), [[0, this.A(dusk, 0.6)], [1, this.A(dusk, 0)]]));
        this.fill(this.quad(W, zp, ys[0], zp + 0.24, top), this.lin(W(zp, 1), W(zp + 0.24, 1), [[0, this.A(dusk, 0.8)], [1, this.A(dusk, 0)]]));
        this.suetDusk(G, top, 0.15);
        // Мясо по краям ниш: сало видно в разрезе, как в туше. От мяса в сало
        // уходят белые жилы — ими оно и держится.
        const E = this.front(G.zf + 0.03);
        ys.forEach((y, i) => { const t = i < ys.length - 1 ? ys[i + 1] : top, h = t - y; [[x0, 1], [x1, -1]].forEach(([x, s], j) => {
            this.fleshMuscle(E, G.zf + 0.03, [[x - s * 0.012, y - 0.01, 0.018], [x + s * 0.004, y + h * 0.3, 0.02], [x + s * 0.006, y + h * 0.7, 0.024], [x - s * 0.004, t + 0.01, 0.026]], { seed: 590 + i * 2 + j, wet: 0.5, cast: 0.4 });
            [[0.94, 0.13, 0.62, 0.0052], [0.8, 0.085, 0.42, 0.004], [0.55, 0.06, 0.24, 0.003]].forEach(([a, l, b, w]) => { const q = 0.8 + r() * 0.4; this.fleshTubeAt(E, G.zf + 0.03, this.fleshLine([[x - s * 0.01, y + h * a, w * 1.7], [x + s * l * 0.4 * q, y + h * (a * 0.72 + b * 0.28), w], [x + s * l * q, y + h * b, w * 0.25]], 6), U, { cast: 0.18, wet: 0.5, seed: i + j }); });
        }); });
    },

    // Тень под полкой: одна на всю нишу, поверх обеих стенок — своя у каждой
    // давала ступеньку в углу.
    suetDusk(G, y, h) {
        const O = this.C.fridge, F = this.front(G.zf + 0.012), col = this.mix(O.suet.deep, O.wine, 0.5);
        this.fill(this.quad(F, G.x0 - 0.02, y - h, G.x1 + 0.02, y), this.lin(F(0, y), F(0, y - h), [[0, this.A(col, 0.92)], [0.2, this.A(col, 0.66)], [0.45, this.A(col, 0.32)], [0.72, this.A(col, 0.1)], [1, this.A(col, 0)]]));
    },

    // Полка: пласт сала на мышце, ямки под продуктами, кромка — кость в
    // белых сухожилиях.
    fleshShelf(G, y, n) {
        const { zf, x0, x1, zb } = G, O = this.C.fridge, U = O.suet, c = this.ctx, za = zf + 0.012, T = this.top(y), F = this.front(za), B = this.front(zb - 0.004), r = this.rng(60 + n), W = x1 - x0;
        this.fill(this.quad(B, x0, y, x1 + 0.1, y + 0.03), this.lin(B(x0, y), B(x0, y + 0.03), [[0, this.A(U.deep, 0.55)], [1, this.A(U.deep, 0)]]));
        const face = this.quad(T, x0 - 0.01, za, x1 + 0.02, zb);
        this.fill(face, this.lin(T(0, za), T(0, zb), [[0, U.hi], [0.3, U[500]], [1, U.lo]]));
        c.save(); this.path(face); c.clip();
        // Подушки сала рядами от стенки к кромке: дальние мельче, глубина
        // читается по ним.
        for (let j = 0; j < 5; j++) { const z = zb - 0.02 - (zb - za) * Math.pow(j / 4, 0.8) * 0.96, k = this.rz(1, z), q0 = this.P(T(0, z)), q1 = this.P(T(0, z + 0.06)), ry = Math.max(1.2, Math.abs(q0.y - q1.y) * 1.25); for (let i = 0; i < 8; i++) { const q = this.P(T(x0 - 0.02 + (W + 0.06) * (i + (j % 2) * 0.5 + (r() - 0.5) * 0.4) / 7, z)); this.suetLobe(q.x, q.y, (0.052 + r() * 0.016) * k, ry, 0, 0.12 + 0.2 * (1 - j / 4)); } }
        c.restore();
        // Стык со стенкой — валик долей, а не черта.
        for (let i = 0; i < 10; i++) { const q = this.P(B(x0 - 0.01 + (W + 0.06) * (i + (r() - 0.5) * 0.5) / 9, y + 0.006 + r() * 0.008)), k = this.rz(1, zb); this.suetLobe(q.x, q.y, (0.036 + r() * 0.018) * k, (0.017 + r() * 0.012) * k, (r() - 0.5) * 0.4, 0.1); }
        this.fleshPads(G).forEach((x, i) => {
            const z = zf + KITCHEN_ART.SOLE_Z + 0.012, k = this.rz(1, z), ring = [], q = this.P(T(x, z)), e = this.P(T(x, z + 0.06)), ry = Math.max(1.6, Math.abs(q.y - e.y));
            this.fleshGlow(q.x, q.y + 0.6, 0.08 * k, ry * 1.5, U.deep, 0.6);
            this.fill(this.ellipse(T, x, z, 0.056, 0.056, 26), this.rad(T(x, z), this.rz(0.056, z), [[0, this.mix(U.deep, U.lo, 0.4)], [0.7, U.lo], [1, U[500]]]));
            for (let j = 0; j < 30; j++) { const t = j / 30 * 6.2832, s = this.P(T(x + Math.cos(t) * 0.058, z + Math.sin(t) * 0.058)); ring.push({ x: s.x, y: s.y, r: 0.0062 * k * (0.9 + 0.16 * Math.sin(j * 1.9 + i) + 0.22 * Math.sin(t + 3.6)) }); }
            this.fleshTube(ring, U, { loop: 1, n: 5 });
        });
        // Кромка: с неё свисают лоскуты, кровь и слизь.
        if (n) this.suetDusk(G, y - 0.004, 0.13);
        // Жировой фартук: пласт свисает из-под кости складками, в тени.
        for (let i = 0; i < 13; i++) { const q = this.P(F(x0 + 0.01 + (W - 0.02) * (i + (r() - 0.5) * 0.4) / 12, y - 0.014 - r() * 0.008)), k = this.rz(1, za); this.suetLobe(q.x, q.y, (0.026 + r() * 0.012) * k, (0.022 + r() * 0.016) * k, (r() - 0.5) * 0.3, 0.75); }
        // Потёков мало и только у концов: красные нитки посередине спорили с
        // продуктами полкой ниже.
        for (let i = 0; i < 4; i++) {
            const x = i % 2 ? x1 - 0.012 - r() * 0.05 : x0 + 0.012 + r() * 0.05, l = 0.014 + r() * 0.04, w = 0.0024 + r() * 0.0026, q = this.P(F(x, y - 0.014)), k = this.rz(1, za), t = r();
            this.fleshRun(q.x, q.y, l * k, w * k, 60 + i + n * 13, t > 0.62 ? O.slime : O.blood, t > 0.62 ? 0.88 : 0);
        }
        // Железы гроздьями под концами кости: светят на ту полку, что ниже.
        // У самой кромки, а не в глубине: там их закрывала бы своя же полка.
        [[x0 + 0.02, 1], [x1 - 0.02, -1]].forEach(([x, s], j) => {
            this.fleshShine(F, za, x + s * 0.01, y - 0.05, 0.12, 0.3);
            [[s * 0.004, -0.036, 0.0095], [-s * 0.012, -0.05, 0.013]].forEach(([dx, dy, q], i) => {
                this.fleshTubeAt(F, za, [[x + dx * 0.4, y - 0.005, 0.0055], [x + dx * 0.8, y + dy * 0.4, 0.0036], [x + dx, y + dy * 0.75, 0.0055]], O.cup);
                this.fleshGland(F, za, x + dx, y + dy, q, 90 + i + j * 5);
            });
        });
        this.fleshBone(F, za, x0 + 0.004, x1 - 0.004, y - 0.006, 0.0125);
        // Пласт держат сухожилия, перекинутые через кость.
        for (let i = 0; i < 5; i++) { const x = x0 + W * (0.12 + i * 0.19 + (r() - 0.5) * 0.05), d = (r() - 0.5) * 0.02; this.fleshMuscle(F, za, [[x - d, y + 0.006, 0.0046], [x, y - 0.007, 0.0066], [x + d, y - 0.026, 0.0028]], { seed: 780 + i + n * 7, wet: 0.5, col: U }); }
    },
    // Середины мест на полке в метрах — из гнёзд сцены (KITCHEN_ART).
    fleshPads(G) {
        const L = KITCHEN_ART.fridgeLayout().shelf, n = G.D.fixed, z = G.zf + KITCHEN_ART.SOLE_Z;
        const step = Math.min(L.gap, (L.x1 - L.x0) / (n - 1)), o = this.R.project(0, 0, z).x, k = this.R.project(1, 0, z).x - o;
        return Array.from({ length: n }, (_, i) => (L.cx + step * (i - (n - 1) / 2) - o) / k);
    },

    // Земля на дне: комья, корешки, черви.
    fleshHeap(G) {
        const { zf, x0, x1, y0 } = G, O = this.C.fridge, z = zf + 0.05, F = this.front(z), r = this.rng(120), p = [F(x0 - 0.02, y0 - 0.02)];
        for (let i = 0; i <= 22; i++) p.push(F(x0 - 0.02 + (x1 - x0 + 0.06) * i / 22, y0 + 0.058 + Math.sin(i * 0.9) * 0.012 + Math.sin(i * 2.3) * 0.006));
        p.push(F(x1 + 0.04, y0 - 0.02));
        this.fill(p, this.lin(F(0, y0 + 0.09), F(0, y0), [[0, O.mud[500]], [0.5, O.mud.lo], [1, O.mud.deep]]));
        for (let i = 0; i < 70; i++) { const a = x0 + r() * (x1 - x0), b = y0 + r() * 0.066, s = 0.004 + r() * 0.009; this.fill(this.ellipse(F, a, b, s, s * 0.7, 12), this.A(O.mud.deep, 0.7)); this.fill(this.ellipse(F, a + s * 0.15, b + s * 0.2, s * 0.78, s * 0.48, 12), r() > 0.5 ? O.mud.hi : O.mud[500]); }
        for (let i = 0; i < 18; i++) this.fleshCrawler(F, z, x0 + 0.03 + (x1 - x0 - 0.06) * (i + r() * 0.6) / 18, y0 + 0.02 + r() * 0.055, 0.07 + r() * 0.09, 0.0045 + r() * 0.0045, (r() - 0.5) * 1.6, O.worms[(i * 3 + 1) % 6], r() * 6);
    }
});
