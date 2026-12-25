// ================= КУХНЯ: НУТРО ХОЛОДИЛЬНИКА ИЗ ПЛОТИ =================
// Грудная клетка изнутри: хребет посередине, рёбра сходятся к нему
// стрельчатыми сводами. Полки — кожа, натянутая на кость; под каждым
// продуктом мясная чашечка. Морозилка — пасть, набитая инеем. Внизу —
// земля с червями.
//
// Всё нутро нарочно тёмное и винное: продукты лежат svg-слоем поверх и
// обязаны читаться первыми. Рёбра — цвета dim, а не bone, по той же причине.
//
// Продолжение KitchenRoomPaint; корпус и приёмы — kitchen-fridge-flesh.js.
Object.assign(KitchenRoomPaint, {
    fleshCavity(G) {
        const { R, D, zp, zf, x0, x1, y0, ya, zb, cx } = G, O = this.C.fridge, c = this.ctx, B = this.front(zb - 0.002), split = D.body.split;
        c.save();
        this.clipHoles([this.fleshHole(G)]);
        this.fill(this.quad(this.front(zb), x0 - 0.05, y0 - 0.05, x1 + 0.1, ya + 0.05), this.lin([0, split, zb], [0, y0, zb], [[0, O.wine], [0.5, O.dark], [1, O.night]]));
        this.fill(this.quad(this.top(y0), x0 - 0.02, zp, x1 + 0.1, zb), this.lin([0, y0, zp], [0, y0, zb], [[0, O.mud.lo], [1, O.night]]));
        // Свет за рёбрами: в каждом отсеке свой.
        R.SHELVES.forEach(r => this.fleshShine(B, zb, cx, r.y + 0.12, 0.3, 0.34));
        this.fleshVein(B, zb, x0 + 0.05, y0 + 0.2, 1.2, 0.5, 0.007, 41, 0.6);
        this.fleshVein(B, zb, x1 - 0.06, 1.5, -1.8, 0.5, 0.007, 42, 0.6);
        // Рёбра-своды: от стенки вверх к хребту, стрелой.
        for (let y = y0 + 0.02; y < split - 0.06; y += 0.1) {
            [[x0 - 0.02, 1], [x1 + 0.03, -1]].forEach(([x, s]) => this.fleshTubeAt(B, zb, this.fleshBow([x, y], [x + s * 0.09, y + 0.15], [cx - s * 0.012, y + 0.17], 12, t => 0.0125 * (1.05 - t * 0.35)), O.dim));
        }
        this.fleshSpine(B, zb, [[cx, y0], [cx, split]], 0.047, 0.03, O.dim, [0.42, 0.42]);
        this.ao(this.front(zb - 0.003), x0, y0, x0 + 0.14, split, 'a0', 0.6);
        this.ao(this.front(zb - 0.003), x1 - 0.1, y0, x1 + 0.02, split, 'a1', 0.6);

        this.fleshSide(G);
        this.fleshHeap(G);
        R.SHELVES.slice().reverse().forEach((r, i) => this.fleshShelf(G, r.y, i));
        this.fleshMaw(G);
        // Мясо портала заворачивается внутрь: тень и мокрый край.
        const hole = this.fleshHole(G);
        this.path(hole); c.strokeStyle = this.A(O.night, 0.55); c.lineWidth = this.rz(0.03, zp); c.stroke();
        c.restore();
    },

    // Левая стенка (камера правее — видна она одна): мясо и ребристые
    // трубы, уходящие вверх.
    fleshSide(G) {
        const { D, zp, x0, y0, zb } = G, O = this.C.fridge, F = this.side(x0 + 0.001), y1 = D.body.split + 0.02;
        this.fill(this.quad(this.side(x0), zp, y0 - 0.02, zb, y1), this.lin([x0, 0, zp], [x0, 0, zb], [[0, O.red], [0.4, O.wine], [1, O.dark]]));
        this.fleshFibre(F, zp + 0.2, [zp, y0, zb, y1], 90, 51, () => Math.PI / 2, 0.8);
        [[0.09, 0.02], [0.24, 0.03], [0.4, 0.024]].forEach(([d, r], j) => {
            const p = []; for (let i = 0; i <= 40; i++) { const y = y0 - 0.02 + (y1 - y0 + 0.04) * i / 40; p.push([zp + d + Math.sin(y * 6 + j) * 0.012, y, r * 0.62]); }
            this.fleshTubeAt(F, zp + d, p, O.chitin, { rings: 1.2 });
        });
        this.fleshVein(F, zp + 0.3, zp + 0.16, y0 + 0.2, 1.4, 0.6, 0.008, 52, 0.8);
    },

    // Полка: кожа на просвет, прожилки, мясные чашечки, кромка — кость.
    fleshShelf(G, y, n) {
        const { zf, x0, x1, zb } = G, O = this.C.fridge, za = zf + 0.012, T = this.top(y), F = this.front(za), B = this.front(zb - 0.004), zm = (za + zb) / 2, r = this.rng(60 + n);
        this.fill(this.quad(B, x0, y - 0.13, x1, y), this.lin(B(x0, y), B(x0, y - 0.13), [[0, this.A(O.night, 0.75)], [1, this.A(O.night, 0)]]));
        this.fill(this.quad(T, x0 - 0.01, za, x1 + 0.02, zb), this.lin(T(0, za), T(0, zb), [[0, O.raw], [0.3, O.red], [0.75, O.wine], [1, O.dark]]));
        this.fleshFibre(T, zm, [x0, za, x1, zb], 90, 70 + n, () => (n % 2 ? 0.25 : -0.2), 1.1);
        this.fleshVein(T, zm, n % 2 ? x0 : x1, za + 0.12, n % 2 ? 0.5 : 2.6, 0.42, 0.007, 80 + n, 0.42);
        // Мокрые отсветы.
        for (let i = 0; i < 7; i++) { const a = x0 + 0.03 + r() * (x1 - x0 - 0.1), z = za + 0.03 + r() * 0.3, w = 0.012 + r() * 0.03; this.fill(this.ellipse(T, a, z, w, w * 0.35, 12), this.A(O.wet, 0.16)); }
        this.fleshPads(G).forEach((x, i) => {
            const z = zf + KITCHEN_ART.SOLE_Z + 0.012, k = this.rz(1, z), ring = [];
            this.fill(this.ellipse(T, x, z, 0.066, 0.066, 26), this.A(O.night, 0.4));
            this.fill(this.ellipse(T, x, z, 0.056, 0.056, 26), this.rad(T(x, z), this.rz(0.056, z), [[0, O.dark], [0.7, O.wine], [1, O.red]]));
            for (let j = 0; j <= 26; j++) { const t = j / 26 * 6.283 + 1.3, w = 1 + 0.05 * Math.sin(j * 2.1 + i), s = this.P(T(x + Math.cos(t) * 0.058 * w, z + Math.sin(t) * 0.058 * w)); ring.push({ x: s.x, y: s.y, r: 0.0075 * k * (0.85 + 0.25 * Math.sin(j * 1.7 + i)) }); }
            this.fleshTube(ring, O.cup, { wet: 0.7 });
        });
        // Кромка: кость, с неё свисают лоскуты и тянется слизь.
        this.fill(this.quad(F, x0, y - 0.03, x1, y - 0.008), this.lin(F(0, y - 0.008), F(0, y - 0.03), [[0, this.A(O.night, 0.7)], [1, this.A(O.night, 0)]]));
        for (let i = 0; i < 9; i++) {
            const x = x0 + 0.02 + (x1 - x0 - 0.04) * (i + r() * 0.7) / 9, l = 0.014 + r() * 0.034, w = 0.0032 + r() * 0.002, slime = r() > 0.45;
            this.fleshTubeAt(F, za, [[x, y - 0.012, w * 1.5], [x + 0.001, y - 0.014 - l * 0.4, w * 0.7], [x, y - 0.014 - l * 0.75, w * 0.8], [x, y - 0.014 - l, w * (slime ? 1.5 : 0.9)], [x, y - 0.016 - l, w * 0.7]], slime ? O.slime : O.cup, { wet: slime ? 0.8 : 0 });
        }
        // Железы гроздьями под концами кости: светят на ту полку, что ниже.
        // У самой кромки, а не в глубине: там их закрывала бы своя же полка.
        [[x0 + 0.02, 1], [x1 - 0.02, -1]].forEach(([x, s], j) => {
            this.fleshShine(F, za, x + s * 0.02, y - 0.06, 0.17, 0.7);
            [[s * 0.026, -0.04, 0.0125], [0, -0.05, 0.02], [s * 0.012, -0.083, 0.0115]].forEach(([dx, dy, q], i) => {
                this.fleshTubeAt(F, za, [[x + dx * 0.4, y - 0.005, 0.006], [x + dx * 0.8, y + dy * 0.4, 0.004], [x + dx, y + dy * 0.75, 0.006]], O.cup);
                this.fleshGland(F, za, x + dx, y + dy, q, 90 + i + j * 5);
            });
        });
        this.fleshBone(F, za, x0 + 0.004, x1 - 0.004, y - 0.006, 0.0135);
    },
    // Середины мест на полке в метрах — из гнёзд сцены (KITCHEN_ART).
    fleshPads(G) {
        const L = KITCHEN_ART.fridgeLayout().shelf, n = G.D.fixed, z = G.zf + KITCHEN_ART.SOLE_Z;
        const step = Math.min(L.gap, (L.x1 - L.x0) / (n - 1)), o = this.R.project(0, 0, z).x, k = this.R.project(1, 0, z).x - o;
        return Array.from({ length: n }, (_, i) => (L.cx + step * (i - (n - 1) / 2) - o) / k);
    },

    // Земля на дне: комья, кости, черви.
    fleshHeap(G) {
        const { zf, x0, x1, y0 } = G, O = this.C.fridge, z = zf + 0.05, F = this.front(z), r = this.rng(120), p = [F(x0 - 0.02, y0 - 0.02)];
        for (let i = 0; i <= 14; i++) p.push(F(x0 - 0.02 + (x1 - x0 + 0.06) * i / 14, y0 + 0.055 + Math.sin(i * 1.3) * 0.016 + r() * 0.02));
        p.push(F(x1 + 0.04, y0 - 0.02));
        this.fill(p, this.lin(F(0, y0 + 0.09), F(0, y0), [[0, O.mud[500]], [0.5, O.mud.lo], [1, O.mud.deep]]));
        for (let i = 0; i < 60; i++) { const a = x0 + r() * (x1 - x0), b = y0 + r() * 0.07, s = 0.005 + r() * 0.01; this.fill(this.ellipse(F, a, b, s, s * 0.7, 9), this.A(O.mud.deep, 0.7)); this.fill(this.ellipse(F, a + s * 0.15, b + s * 0.2, s * 0.75, s * 0.45, 9), r() > 0.5 ? O.mud.hi : O.mud[500]); }
        // Черви лежат кто как: дуги из одного места читались лапками.
        for (let i = 0; i < 9; i++) this.fleshCrawler(F, z, x0 + 0.03 + (x1 - x0 - 0.08) * (i + r() * 0.6) / 9, y0 + 0.035 + r() * 0.04, 0.09 + r() * 0.07, 0.007 + r() * 0.0055, (r() - 0.5) * 1.1, O.worms[(i * 3 + 1) % 4], r() * 6);
    },

    // ================= ПАСТЬ-МОРОЗИЛКА =================
    // Дёсны вокруг проёма, зубы сверху и снизу, за ними иней с нишей
    // (kitchen-ice-paint.js). Под ней костяная перемычка — на неё после
    // открытия взбирается сердце, им и закрывают.
    fleshMaw(G) {
        const { D, zf, x0, x1, ya } = G, O = this.C.fridge, c = this.ctx, I = D.ice, z = zf + 0.002, F = this.front(z), b0 = D.body.split, k = this.rz(1, z);
        const panel = this.quad(F, x0 - 0.02, b0, x1 + 0.04, ya + 0.03), open = this.rr(F, I.x0, I.y0, I.x1, I.y1, 0.05, 7);
        this.ao(this.front(zf + 0.03), x0, b0 - 0.1, x1, b0, 'b1', 0.6);
        c.save();
        this.clipHoles([open]);
        this.fill(open, PALETTE.kitchenScene.ice[1]);
        this.freezerCoat();
        this.fill(open, this.rad(F((I.x0 + I.x1) / 2, (I.y0 + I.y1) / 2), this.rz(0.31, z), [[0, this.A(O.vein, 0)], [0.62, this.A(O.vein, 0.05)], [1, this.A(O.dark, 0.6)]]));
        c.restore();
        this.fillHoles(panel, [open], this.lin(F(x1, ya), F(x0, b0), [[0, O.red], [0.35, O.raw], [0.7, O.red], [1, O.wine]]));
        c.save();
        c.beginPath();
        [panel, open].forEach(h => { h.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }); c.closePath(); });
        c.clip('evenodd');
        this.fleshFibre(F, z, [x0, b0, x1, ya], 150, 131, (a, b) => Math.atan2(b - 1.85, a - G.cx) + Math.PI, 1.1);
        this.fleshVein(F, z, x0 + 0.02, 2.02, 0.3, 0.3, 0.006, 132, 0.8);
        c.restore();
        // Десна — валик по краю, на верхнем краю бугрится над каждым зубом.
        const gum = open.concat([open[0], open[1]]).map((p, i) => { const q = this.P(p); return { x: q.x, y: q.y, r: 0.0135 * k * (1 + 0.14 * Math.sin(i * 1.9)) }; });
        const tooth = (x, y, d, l, r) => {
            this.fleshTubeAt(F, z, [[x, y + d * 0.008, r * 0.9], [x, y - d * l * 0.15, r], [x + 0.001, y - d * l * 0.5, r * 0.72], [x + 0.002, y - d * l * 0.8, r * 0.36], [x + 0.003, y - d * l, r * 0.06]], O.bone, { wet: 0.7 });
        };
        const N = 10, w = I.x1 - I.x0, lens = [0.055, 0.085, 0.064, 0.052, 0.046, 0.044, 0.05, 0.066, 0.088, 0.055];
        for (let i = 0; i < N; i++) { const x = I.x0 + w * (i + 0.5) / N, e = Math.abs(i - 4.5) / 4.5, rise = Math.pow(e, 5) * 0.02; tooth(x, I.y1 - rise, 1, lens[i], 0.0165); }
        for (let i = 0; i < N - 1; i++) { const x = I.x0 + w * (i + 1) / N, e = Math.abs(i - 4) / 4, rise = Math.pow(e, 5) * 0.012; tooth(x, I.y0 + rise, -1, lens[i] * 0.72, 0.014); }
        this.fleshTube(gum, O.cup, { wet: 0.75 });
        for (let i = 0; i < N; i++) this.fleshLump(F, z, I.x0 + w * (i + 0.5) / N, I.y1 + 0.006 - Math.pow(Math.abs(i - 4.5) / 4.5, 5) * 0.018, 0.0165, 140 + i, O.cup);
        // Перемычка и рёбра-подпорки к ней.
        this.fleshBone(F, z, x0 - 0.01, x1 + 0.012, b0 + 0.006, 0.019);
    }
});
