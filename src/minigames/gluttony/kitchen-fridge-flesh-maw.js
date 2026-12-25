// ================= КУХНЯ: МОРОЗИЛКА ИЗ ПЛОТИ =================
// Лёд нарос ВНУТРИ груди. Та же клетка, что ниже: своды рёбер идут от дна до
// самой арки, а здесь они держат глыбу инея с вмёрзшим пищеблоком
// (kitchen-ice-paint.js).
//
// ---------- ОТКУДА ЧТО РАСТЁТ ----------
// Первая морозилка была кольцом: два валика складок вокруг льда. Нарисовано
// ладно, а игрок сказал: «будто кто-то это туда поставил, ни из чего не
// вырастает». Поэтому теперь у каждой вещи здесь есть начало в теле:
//   * жилы шеи спускаются от свиной головы и крепятся к хребтам по бокам;
//   * грудные мышцы идут от хребтов под лёд, к сердцу, и дальше через кость
//     вниз, в нутро; проём — просвет между ними, а не отдельная рамка;
//   * рёбра выходят из хребтов и впились в лёд;
//   * сосуды поднимаются от сердца и вмёрзли.
// К холоду мясо синеет, белеет и уходит под иней; наледь сползает по рёбрам и
// по кости вниз.
//
// ---------- КАК ЭТО ЖИВЁТ ----------
// Дорого выглядит — дёшево стоит: слои нарисованы один раз каждый на своём
// холсте (fleshSheet), в живом слое картинки только растягиваются: край у льда
// сжимается сильнее, мышцы — слабее и позже, рёбра подаются от хребта внутрь.
// Под ними в выпечке то же в покое, щели не остаётся. Рёбер в выпечке нет:
// тонкое, сдвинувшись, двоилось бы.
//
// Сжиматься дальше MAW_IN нельзя: пищеблок лежит в svg поверх холста, и края
// уходили бы под него.
//
// Продолжение KitchenRoomPaint; кисть — kitchen-fridge-flesh.js.
Object.assign(KitchenRoomPaint, {
    MAW_IN: 0.11,
    // Середина и полуоси проёма, м.
    mawDim(G) { const I = G.D.ice; return { x: (I.x0 + I.x1) / 2, y: (I.y0 + I.y1) / 2, rx: 0.198, ry: 0.12 }; },
    // Точка края: угол и отступ наружу. Рваный, неровный: ровный овал — это
    // деталь, а не рана.
    mawAt(Q, t, d) {
        const f = v => Math.sign(v) * Math.pow(Math.abs(v), 0.84), w = d + 0.009 * Math.sin(2 * t + 0.7) + 0.007 * Math.sin(3 * t + 2.2) + 0.005 * Math.sin(5 * t + 1) + 0.0028 * Math.sin(11 * t);
        return [Q.x + (Q.rx + w) * f(Math.cos(t)), Q.y + (Q.ry + w) * f(Math.sin(t))];
    },
    // Мышцы: точки от середины проёма [dx, dy, толщина], в порядке укладки —
    // переплетены, у каждой свои начало и конец. Начала жил — выше арки, за
    // головой: при сжатии слой сползает вниз, и обрубки выглядывали.
    MAW_STRAPS: [
        // Глубокие: от хребтов под лёд и через кость.
        [[-0.33, 0.0, 0.016], [-0.275, -0.07, 0.028], [-0.2, -0.145, 0.03], [-0.1, -0.2, 0.022], [-0.05, -0.262, 0.012], [-0.026, -0.312, 0.003]],
        [[0.33, 0.03, 0.016], [0.28, -0.05, 0.03], [0.21, -0.135, 0.031], [0.11, -0.195, 0.023], [0.06, -0.265, 0.012], [0.03, -0.325, 0.003]],
        // Жилы шеи, наружные.
        [[0.03, 0.45, 0.02], [-0.09, 0.265, 0.036], [-0.2, 0.175, 0.037], [-0.285, 0.075, 0.026], [-0.335, 0.0, 0.012]],
        [[0.02, 0.45, 0.02], [0.13, 0.26, 0.034], [0.225, 0.165, 0.036], [0.295, 0.06, 0.026], [0.34, -0.03, 0.012]],
        // Грудные: поверх них, к сердцу.
        [[-0.335, 0.13, 0.013], [-0.265, 0.045, 0.027], [-0.215, -0.055, 0.03], [-0.13, -0.142, 0.027], [-0.025, -0.186, 0.016]],
        [[0.34, 0.12, 0.013], [0.27, 0.02, 0.026], [0.218, -0.065, 0.029], [0.14, -0.145, 0.026], [0.03, -0.186, 0.016]],
        // Внутренние жилы шеи: легли поверх грудных.
        [[0.06, 0.43, 0.018], [0.03, 0.31, 0.021], [-0.035, 0.225, 0.027], [-0.14, 0.152, 0.029], [-0.226, 0.075, 0.023], [-0.285, -0.025, 0.018], [-0.335, -0.085, 0.01]],
        [[-0.03, 0.42, 0.018], [0.0, 0.3, 0.021], [0.07, 0.205, 0.027], [0.16, 0.145, 0.028], [0.23, 0.05, 0.022], [0.29, -0.05, 0.017], [0.34, -0.11, 0.01]]
    ],
    // Рёбра: сторона, корень и конец по высоте, насколько впилось.
    MAW_RIBS: [[-1, 0.115, 0.075, 0.03, 0.0135], [-1, 0.012, -0.012, 0.045, 0.0145], [-1, -0.09, -0.078, 0.028, 0.0125], [1, 0.09, 0.062, 0.04, 0.0135], [1, -0.02, -0.03, 0.03, 0.0145], [1, -0.115, -0.09, 0.03, 0.012]],

    fleshMaw(G) {
        const { D, zf, x0, x1, ya, cx } = G, O = this.C.fridge, c = this.ctx, z = zf + 0.002, F = this.front(z), b0 = D.body.split, k = this.rz(1, z), Q = this.mawDim(G);
        const panel = this.quad(F, x0 - 0.02, b0 - 0.02, x1 + 0.04, ya + 0.03), open = Array.from({ length: 64 }, (_, i) => { const p = this.mawAt(Q, i / 64 * 6.2832, 0.004); return F(p[0], p[1]); });
        c.save();
        this.clipHoles([open]);
        this.fill(open, PALETTE.kitchenScene.ice[1]);
        this.freezerCoat();
        c.restore();
        // Клетка сзади та же, что внизу; здесь её только глушит тень, а от
        // льда тянет холодным светом.
        c.save();
        c.beginPath();
        [panel, open].forEach(h => { h.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }); c.closePath(); });
        c.clip('evenodd');
        const o = this.P(F(Q.x, Q.y)); this.fleshGlow(o.x, o.y, 0.4 * k, 0.3 * k, O.night, 0.62); this.fleshGlow(o.x, o.y, 0.32 * k, 0.24 * k, O.frost.deep, 0.5);
        c.restore();
        // Кость под морозилкой — на неё после открытия взбирается сердце.
        // Мышцы перекинуты через неё, как через кости полок.
        this.ao(this.front(zf + 0.03), x0, b0 - 0.12, x1, b0, 'b1', 0.6);
        this.fleshBone(F, z, x0 - 0.01, x1 + 0.012, b0 + 0.002, 0.0165);
        this.mawDrips(F, z, x0, x1, b0);
        [2, 1, 0].forEach(j => this.mawFlesh(F, z, Q, j));
    },
    // Холод стекает вниз: сосульки и наледь на кости, между ними слизь.
    mawDrips(F, z, x0, x1, y) {
        const O = this.C.fridge, r = this.rng(161), k = this.rz(1, z);
        for (let i = 0; i < 15; i++) {
            const x = x0 + 0.02 + (x1 - x0 - 0.04) * (i + r() * 0.7) / 15, q = this.P(F(x, y - 0.012)), l = (0.018 + r() * r() * 0.07) * k;
            if (i % 5 === 3) { this.fleshRun(q.x, q.y, l, 1.5, 160 + i, i % 2 ? O.slime : O.blood); continue; }
            this.icicle(q.x, q.y, l, (0.004 + r() * 0.0035) * k);
        }
        const L = []; for (let i = 0; i < 80; i++) { const q = this.P(F(x0 + r() * (x1 - x0), y + 0.012 + (r() - 0.6) * 0.014)); L.push([q.x, q.y, k * (0.003 + r() * 0.005)]); }
        this.frostMass(L);
    },
    icicle(x, y, l, w) { this.fleshTube([[0, -w * 0.4, 1], [0.12, l * 0.35, 0.72], [-0.05, l * 0.7, 0.4], [0, l, 0.06]].map(p => ({ x: x + p[0] * w, y: y + p[1], r: p[2] * w })), this.C.fridge.frost, { wet: 0.9 }); },
// Иней — одной массой: все комки сперва тенью, потом телом, потом светом.
    // Шариками по одному он читался мыльной пеной.
    frostMass(L) {
        const I = this.C.fridge.frost, c = this.ctx, pass = (g, sh, col) => { c.beginPath(); L.forEach(([x, y, R]) => { const r = R * g; c.moveTo(x + R * sh * 0.5 + r, y - R * sh * 0.866); c.arc(x + R * sh * 0.5, y - R * sh * 0.866, r, 0, 7); }); c.fillStyle = col; c.fill(); };
        pass(1.1, -0.25, this.A(I.deep, 0.55)); pass(1, 0, I.lo); pass(0.88, 0.16, this.mix(I.lo, I[500], 0.6)); pass(0.72, 0.36, I[500]); pass(0.42, 0.62, I.hi);
    },

    // Слой: 2 — плёнка и тяжи под мышцами, 1 — мышцы, 0 — сосуды и наледь.
    mawFlesh(F, z, Q, j) {
        const O = this.C.fridge, c = this.ctx, k = this.rz(1, z), r = this.rng(170 + j), v = this.view, at = (t, d) => { const q = this.P(F(...this.mawAt(Q, t, d))); return [q.x, q.y]; };
        const ring = d => { for (let i = 0; i < 90; i++) { const q = at(i / 90 * 6.2832, d); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.closePath(); };
        const out = () => { c.save(); c.beginPath(); c.rect(v.x, v.y, v.w, v.h); ring(-0.004); c.clip('evenodd'); };
        // Обморожено: чем ближе ко льду, тем синее. Частыми тонкими слоями,
        // иначе видны полосы; только по нарисованному (source-atop) — просветы
        // остаются тёмными.
        const chill = (w, col, al) => { c.save(); c.globalCompositeOperation = 'source-atop'; c.strokeStyle = this.A(col, al / 9); for (let i = 1; i <= 12; i++) { c.beginPath(); ring(0); c.lineWidth = 2 * w * k * i / 12; c.stroke(); } c.restore(); };
        out();
        if (j === 1) {
            this.MAW_STRAPS.forEach((m, i) => this.fleshMuscle(F, z, m.map(p => [Q.x + p[0], Q.y + p[1], p[2]]), { seed: 130 + i, wet: 0.75, cast: 0.5, tendon: 2 }));
            chill(0.1, O.bruise, 0.75); chill(0.05, O.frost.deep, 0.6);
        } else if (j === 2) {
            // Плёнка натянута от мышц ко льду; толщина гуляет крупной волной.
            // Наверху жилы расходятся углом — там плёнка и тяжи длиннее (up),
            // иначе в просвете видны их начала.
            const up = t => 0.1 * Math.pow(Math.max(0, Math.sin(t)), 8);
            const o = this.P(F(Q.x, Q.y)), g = c.createLinearGradient(o.x + 0.14 * k, o.y - 0.2 * k, o.x - 0.1 * k, o.y + 0.2 * k);
            g.addColorStop(0, O.meat[500]); g.addColorStop(0.5, O.raw); g.addColorStop(1, O.meat.lo);
            c.beginPath(); for (let i = 0; i < 90; i++) { const t = i / 90 * 6.2832, q = at(t, 0.05 + 0.016 * Math.sin(3 * t + 1) + 0.01 * Math.sin(7 * t) + up(t)); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.closePath(); c.fillStyle = g; c.fill();
            // Волокна в ней и тяжи потолще: начинаются под мышцами.
            for (let i = 0; i < 150; i++) { const t = r() * 6.2832, s = (r() - 0.5) * 0.24, P = [0, 1, 2, 3].map(m => at(t + s * m / 3, (0.066 + up(t)) * m / 3 - 0.004)); this.crease(P, k * (0.001 + r() * 0.0026), i % 3 ? O.meat.deep : O.pink, i % 3 ? 0.3 : 0.42); }
            for (let i = 0; i < 17; i++) {
                const t = i / 17 * 6.2832 + (r() - 0.5) * 0.24, s = (r() - 0.5) * 0.44, w = 0.004 + r() * 0.0075;
                const P = [[t + s, 0.075 + up(t) * 1.3, w * 1.5], [t + s * 0.6, 0.045 + up(t) * 0.6, w * 1.15], [t + s * 0.22, 0.018, w * 0.95], [t, -0.01, w * 1.3]].map(([a, d, q]) => { const e = this.mawAt(Q, a, d); return [e[0], e[1], q]; });
                this.fleshMuscle(F, z, P, { seed: 210 + i, wet: 0.8, cast: 0.4 });
            }
            chill(0.075, O.bruise, 0.8); chill(0.035, O.frost.lo, 0.8);
        } else {
            // Сосуды от сердца вокруг льда; концы вмёрзли.
            [[O.blood, [[0.008, -0.2, 0.0085], [-0.03, -0.158, 0.009], [-0.12, -0.143, 0.0082], [-0.2, -0.09, 0.007], [-0.232, 0.01, 0.0058], [-0.205, 0.09, 0.0046], [-0.15, 0.115, 0.003]]],
                [{ hi: O.veinHi, 500: O.vein, lo: this.mix(O.vein, O.night, 0.35), deep: O.night }, [[0.0, -0.2, 0.008], [0.04, -0.162, 0.0088], [0.13, -0.15, 0.008], [0.205, -0.1, 0.0068], [0.236, -0.01, 0.0054], [0.212, 0.085, 0.0042], [0.15, 0.118, 0.0026]]]].forEach(([col, L], i) => {
                const P = this.fleshLine(L.map(p => [Q.x + p[0], Q.y + p[1], p[2]]), 7);
                [[14, -0.02, 0.05], [21, 0.0, 0.055], [29, 0.03, 0.05], [35, 0.02, 0.04]].forEach(([n, a, l]) => { const p = P[n], d = Math.atan2(Q.y + a * 0.6 - p[1], Q.x - p[0]); this.fleshTubeAt(F, z, this.fleshLine([[p[0], p[1], p[2] * 0.7], [p[0] + Math.cos(d + 0.4) * l * 0.5, p[1] + Math.sin(d + 0.4) * l * 0.5, p[2] * 0.5], [p[0] + Math.cos(d) * l, p[1] + Math.sin(d) * l, p[2] * 0.25]], 4), col, { cast: 0.3 }); });
                this.fleshTubeAt(F, z, P, col, { cast: 0.45, wet: 0.9, seed: 3 + i });
            });
            chill(0.03, O.frost.lo, 0.8);
        }
        c.restore();
        if (!j) this.mawFrost(F, z, Q);
    },
    // Наледь лезет изо льда языками по мясу: где-то на толщину пальца, где-то
    // на два; сверху с неё сосульки.
    mawFrost(F, z, Q) {
        const k = this.rz(1, z), r = this.rng(188), c = this.ctx, reach = t => 0.008 + 0.036 * Math.max(0, 0.3 + 0.5 * Math.sin(3 * t + 0.6) + 0.35 * Math.sin(8 * t + 2) + 0.35 * Math.sin(17 * t));
        for (let i = 0; i < 13; i++) { const t = 0.5 + i * 0.165 + r() * 0.08, q = this.P(F(...this.mawAt(Q, t, 0.004))); this.icicle(q.x, q.y, (0.014 + r() * 0.034) * k, 0.0052 * k); }
        const L = []; for (let i = 0; i < 900; i++) { const t = r() * 6.2832, m = reach(t), u = r(), e = this.mawAt(Q, t, -0.01 + (m + 0.01) * u), q = this.P(F(e[0], e[1])); L.push([q.x, q.y, k * (0.0062 - 0.0042 * u) * (0.6 + r() * 0.7)]); }
        this.frostMass(L);
        c.fillStyle = this.A(this.C.fridge.frost.hi, 0.75); c.beginPath(); for (let i = 0; i < 170; i++) { const q = this.P(F(...this.mawAt(Q, r() * 6.2832, 0.01 + r() * r() * 0.09))), R = k * (0.0007 + r() * 0.0012); c.moveTo(q.x + R, q.y); c.arc(q.x, q.y, R, 0, 7); } c.fill();
    },
    // Рёбра одной стороны: корень — в хребте и обтянут мясом, конец впился в
    // лёд и обмёрз.
    mawRibs(F, z, Q, side) {
        const O = this.C.fridge, k = this.rz(1, z), r = this.rng(side > 0 ? 71 : 72);
        this.MAW_RIBS.forEach(([s, a, b, in_, w], i) => {
            if (s !== side) return;
            const X0 = Q.x + s * 0.335, t = Math.atan2(b / Q.ry, s), e = this.mawAt(Q, t, 0), tip = [e[0] - s * in_, Q.y + b], L = this.fleshBow([X0, Q.y + a], [(X0 + tip[0]) / 2 + s * 0.02, Q.y + a + 0.062], tip, 16, u => w * (1 - 0.86 * Math.pow(u, 2.2)) * (1 + 0.05 * Math.sin(u * 15 + i)));
            this.fleshTubeAt(F, z, L, O.bone, { cast: 0.6, wet: 0.5, seed: i + 4 });
            // Мясо наползло на корень двумя жгутами.
            this.fleshMuscle(F, z, [[X0, Q.y + a + 0.016, 0.014], [L[4][0], L[4][1] + 0.007, 0.0125], [L[8][0], L[8][1] + 0.004, 0.0035]], { seed: 240 + i, wet: 0.8 });
            this.fleshMuscle(F, z, [[X0, Q.y + a - 0.018, 0.013], [L[3][0], L[3][1] - 0.009, 0.0105], [L[6][0], L[6][1] - 0.006, 0.003]], { seed: 250 + i, wet: 0.8 });
            const I = []; for (let j = 0; j < 46; j++) { const u = 1 - r() * r() * 0.5, p = L[Math.round(u * 16)], q = this.P(F(p[0] + (r() - 0.5) * 0.006, p[1] + p[2] * (0.2 + r() * 0.8))); I.push([q.x, q.y, k * (0.0014 + r() * 0.0032) * (0.5 + u * 0.5)]); }
            this.frostMass(I);
        });
    },

    // ================= ЖИВОЕ НУТРО =================
    // Картинка куска плоти: рисуется один раз на масштаб, дальше — drawImage.
    // box — прямоугольник сцены, по самой вещи: пустые поля — тоже память.
    // Масштаб помнится один — тот, что на экране; прежние картинки не просто
    // забываются, а обнуляются: иначе холст держит память до сборки мусора.
    // later — может подождать: таких делается одна за кадр,
    // иначе первое открытие начиналось с рывка на всю морозилку разом (под
    // ожидающей лежит то же самое в выпечке).
    fleshSheet(key, box, draw, later) {
        if (!this._sheets || this._sheets.k !== this.k) { this.fleshForget(); this._sheets = { k: this.k }; }
        const S = this._sheets;
        if (S[key]) return S[key];
        if (later && this._made) return null;
        this._made = true;
        const cv = document.createElement('canvas'), was = [this.ctx, this.view]; cv.width = Math.ceil(box.w * this.k); cv.height = Math.ceil(box.h * this.k);
        const c = this.ctx = cv.getContext('2d'); this.view = box; c.setTransform(this.k, 0, 0, this.k, -box.x * this.k, -box.y * this.k); c.lineJoin = c.lineCap = 'round';
        try { draw(); } finally { this.ctx = was[0]; this.view = was[1]; }
        return S[key] = { cv, box };
    },
    // Поставить картинку, растянув вокруг точки (x, y).
    fleshPut(s, x, y, sx, sy) { const b = s.box; this.ctx.drawImage(s.cv, x + (b.x - x) * sx, y + (b.y - y) * sy, b.w * sx, b.h * sy); },
    fleshForget() { Object.values(this._sheets || {}).forEach(s => { if (s.cv) s.cv.width = s.cv.height = 0; }); this._sheets = null; },

    // Мешки и петли у краёв проёма: дышат в такт сердцу.
    FLESH_GUTS: [
        { at: [-0.31, 1.6], pts: [[-0.37, 1.66, 0.02], [-0.3, 1.615, 0.029], [-0.235, 1.63, 0.027], [-0.2, 1.665, 0.018]], ph: 0.2 },
        { at: [0.3, 1.58], pts: [[0.36, 1.66, 0.022], [0.3, 1.6, 0.031], [0.262, 1.55, 0.026], [0.29, 1.5, 0.024], [0.36, 1.47, 0.02]], ph: 0.5 },
        { at: [-0.3, 0.57], pts: [[-0.38, 0.66, 0.022], [-0.3, 0.63, 0.032], [-0.22, 0.585, 0.034], [-0.13, 0.6, 0.031], [-0.06, 0.55, 0.026]], ph: 0.9 },
        { at: [0.3, 0.57], pts: [[0.38, 0.69, 0.02], [0.32, 0.64, 0.03], [0.24, 0.62, 0.033], [0.17, 0.575, 0.032], [0.08, 0.59, 0.029], [0.0, 0.55, 0.024]], ph: 1.3 }
    ],
    fleshLive(G, open) {
        this._made = false;
        if (open < 0.02) return;
        const c = this.ctx, z = G.zf + 0.002, F = this.front(z), Q = this.mawDim(G), o = this.P(F(Q.x, Q.y)), t = this.wormClock(), k = this.rz(1, z), O = this.C.fridge;
        c.save(); this.clipHoles([this.fleshHole(G)]);
        // Прямоугольник слоя в метрах от середины проёма: слева, сверху, справа, снизу.
        const box = (a, b, d, e) => ({ x: o.x + a * k, y: o.y - b * k, w: (d - a) * k, h: (b - e) * k }), B = [box(-0.27, 0.17, 0.27, -0.215), box(-0.32, 0.36, 0.32, -0.34), box(-0.28, 0.36, 0.28, -0.21)];
        const sq = p => { const u = 0.5 + 0.5 * Math.sin(t * 1.5 - p); return Math.max(0, u * u * (3 - 2 * u) + 0.22 * this.heartBeat(t - p * 0.1)); };
        [2, 1, 0].forEach(j => { const s = this.MAW_IN * [1, 0.36, 1][j] * sq(j === 1 ? 0.5 : 0), r = this.fleshSheet('maw' + j, B[j], () => this.mawFlesh(F, z, Q, j), 1); if (r) this.fleshPut(r, o.x, o.y, 1 - s * 0.7, 1 - s); });
        [-1, 1].forEach((d, i) => { const r = this.fleshSheet('ribs' + i, d < 0 ? box(-0.32, 0.19, -0.13, -0.15) : box(0.13, 0.19, 0.32, -0.15), () => this.mawRibs(F, z, Q, d), 1), s = sq(0.25); if (r) this.fleshPut(r, o.x + d * 0.32 * k, o.y, 1 + 0.07 * s, 1 - 0.05 * s); });
        this.FLESH_GUTS.forEach((g, i) => {
            const P = this.fleshLine(g.pts.map(p => [G.cx + p[0], p[1], p[2]]), 7), e = this.P(F(G.cx + g.at[0], g.at[1]));
            const xs = P.map(p => this.P(F(p[0], p[1]))), m = 14, b = { x: Math.min(...xs.map(p => p.x)) - m, y: Math.min(...xs.map(p => p.y)) - m }; b.w = Math.max(...xs.map(p => p.x)) + m - b.x; b.h = Math.max(...xs.map(p => p.y)) + m - b.y;
            const s = this.fleshSheet('gut' + i, b, () => { P.forEach((p, j) => { p[2] *= 1 + 0.09 * Math.sin(j * 1.2 + i); }); this.fleshTubeAt(F, z, P, O.gut, { cast: 0.5, rings: 0.85, seg: 0.95, wet: 0.95, seed: i + 3 }); }, 1); if (!s) return;
            const v = 0.5 + 0.5 * Math.sin(t * 1.9 + g.ph * 3), q = 1 + 0.05 * v + 0.05 * this.heartBeat(t - 0.12 - g.ph * 0.1); this.fleshPut(s, e.x, e.y, q, 2 - q + 0.07 * v);
        });
        c.restore();
    }
});
