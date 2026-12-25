// ================= КУХНЯ: НУТРО ХОЛОДИЛЬНИКА ИЗ ПЛОТИ =================
// Грудная клетка изнутри, одна от дна до арки: хребет посередине, рёбра
// сходятся к нему сводами, между ними мокрая плёнка. Полки — растянутая мышца на кости; под каждым
// продуктом присоска. Внизу — земля, кишки и черви.
//
// Всё тёмное и винное, и рёбра — цвета dim, а не bone: продукты на полках
// обязаны читаться первыми. Шевелится это в живом слое (fleshLive, -maw.js).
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
        this.fleshHeap(G);
        R.SHELVES.slice().reverse().forEach((r, i) => this.fleshShelf(G, r.y, i));
        this.fleshMaw(G);
        // Мясо портала заворачивается внутрь: тень и мокрый край.
        const hole = this.fleshHole(G);
        [[0.05, 0.22], [0.032, 0.3], [0.014, 0.5]].forEach(([w, a]) => { this.path(hole); c.strokeStyle = this.A(O.night, a); c.lineWidth = this.rz(w, zp); c.stroke(); });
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

    // Полка: растянутая мышца, присоски, кромка — кость в сухожилиях.
    fleshShelf(G, y, n) {
        const { zf, x0, x1, zb } = G, O = this.C.fridge, c = this.ctx, za = zf + 0.012, T = this.top(y), F = this.front(za), B = this.front(zb - 0.004), r = this.rng(60 + n), W = x1 - x0;
        this.fill(this.quad(B, x0, y - 0.13, x1, y), this.lin(B(x0, y), B(x0, y - 0.13), [[0, this.A(O.night, 0.75)], [1, this.A(O.night, 0)]]));
        const face = this.quad(T, x0 - 0.01, za, x1 + 0.02, zb);
        this.fill(face, this.lin(T(0, za), T(0, zb), [[0, O.meat[500]], [0.25, O.red], [0.7, O.wine], [1, O.dark]]));
        c.save(); this.path(face); c.clip();
        // Пряди от кромки вглубь: перспектива читается по ним.
        for (let i = 0; i < 30; i++) {
            const a = x0 + W * (i + r() * 0.6) / 29, w = 0.006 + r() * 0.008, A = this.P(T(a, za)), E = this.P(T(a + (r() - 0.5) * 0.03, zb)), hi = i % 3 === 0;
            c.beginPath(); const w0 = this.rz(w, za), w1 = this.rz(w * 0.6, zb); c.moveTo(A.x - w0, A.y); c.quadraticCurveTo((A.x + E.x) / 2 - w0 * 0.8 + (r() - 0.5) * 4, (A.y + E.y) / 2, E.x - w1, E.y); c.lineTo(E.x + w1, E.y); c.quadraticCurveTo((A.x + E.x) / 2 + w0 * 0.8, (A.y + E.y) / 2, A.x + w0 * 0.6, A.y); c.closePath();
            c.fillStyle = this.A(hi ? O.meat.hi : O.night, hi ? 0.16 : 0.2); c.fill();
        }
        for (let i = 0; i < 8; i++) { const q = this.P(T(x0 + 0.03 + r() * (W - 0.1), za + 0.04 + r() * 0.3)); this.fleshGlow(q.x, q.y, 5 + r() * 9, 1 + r(), O.pink, 0.22); }
        c.restore();
        this.fleshPads(G).forEach((x, i) => {
            const z = zf + KITCHEN_ART.SOLE_Z + 0.012, k = this.rz(1, z), ring = [], q = this.P(T(x, z)), e = this.P(T(x, z + 0.06)), ry = Math.max(1.6, Math.abs(q.y - e.y));
            this.fleshGlow(q.x, q.y + 0.6, 0.082 * k, ry * 1.5, O.night, 0.7);
            this.fill(this.ellipse(T, x, z, 0.056, 0.056, 26), this.rad(T(x, z), this.rz(0.056, z), [[0, O.night], [0.7, O.wine], [1, O.red]]));
            for (let j = 0; j < 30; j++) { const t = j / 30 * 6.2832, s = this.P(T(x + Math.cos(t) * 0.058, z + Math.sin(t) * 0.058)); ring.push({ x: s.x, y: s.y, r: 0.0062 * k * (0.9 + 0.16 * Math.sin(j * 1.9 + i) + 0.22 * Math.sin(t + 3.6)) }); }
            this.fleshTube(ring, O.meat, { loop: 1, wet: 0.5, rings: 0.8, seg: 0.9, seed: i + 2, n: 5 });
        });
        // Кромка: с неё свисают лоскуты, кровь и слизь.
        this.fill(this.quad(F, x0, y - 0.04, x1, y - 0.008), this.lin(F(0, y - 0.008), F(0, y - 0.04), [[0, this.A(O.night, 0.75)], [1, this.A(O.night, 0)]]));
        for (let i = 0; i < 11; i++) {
            const x = x0 + 0.02 + (W - 0.04) * (i + r() * 0.8) / 11, l = 0.014 + r() * 0.04, w = 0.0024 + r() * 0.0026, q = this.P(F(x, y - 0.014)), k = this.rz(1, za), t = r();
            this.fleshRun(q.x, q.y, l * k, w * k, 60 + i + n * 13, t > 0.62 ? O.slime : O.blood, t > 0.62 ? 0.88 : 0);
        }
        // Железы гроздьями под концами кости: светят на ту полку, что ниже.
        // У самой кромки, а не в глубине: там их закрывала бы своя же полка.
        [[x0 + 0.02, 1], [x1 - 0.02, -1]].forEach(([x, s], j) => {
            this.fleshShine(F, za, x + s * 0.02, y - 0.06, 0.18, 0.7);
            [[s * 0.027, -0.038, 0.0115], [0, -0.048, 0.019], [s * 0.021, -0.062, 0.0085], [s * 0.009, -0.081, 0.011]].forEach(([dx, dy, q], i) => {
                this.fleshTubeAt(F, za, [[x + dx * 0.4, y - 0.005, 0.0055], [x + dx * 0.8, y + dy * 0.4, 0.0036], [x + dx, y + dy * 0.75, 0.0055]], O.cup);
                this.fleshGland(F, za, x + dx, y + dy, q, 90 + i + j * 5);
            });
        });
        this.fleshBone(F, za, x0 + 0.004, x1 - 0.004, y - 0.006, 0.0125);
        // Мышца полки перекинута через кость жгутами.
        for (let i = 0; i < 5; i++) { const x = x0 + W * (0.12 + i * 0.19 + (r() - 0.5) * 0.05), d = (r() - 0.5) * 0.02; this.fleshMuscle(F, za, [[x - d, y + 0.006, 0.0046], [x, y - 0.007, 0.0066], [x + d, y - 0.026, 0.0028]], { seed: 780 + i + n * 7, wet: 0.8 }); }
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
