// ================= КУХНЯ: ВИТРИНА БУДУЩЕГО =================
// Последняя ступень холодильника: дальше прокачивать нечего, поэтому она
// обязана радовать каждый раз. Дверей нет — фасад собран из шестигранников.
// Нажал: из середины расходится волна, плитки переворачиваются золотой
// изнанкой и гаснут, за ними по одной загораются полки. Закрывается той же
// волной обратно.
//
// ---------- ПОЧЕМУ ЭТО НЕДОРОГО ----------
// Плитки — плоские шестиугольники с двумя штрихами фаски, их чуть больше
// сотни; рисует их тот же живой холст, что и двери прочих ступеней, и только
// пока идёт волна. Поворот — косинусом поперёк направления волны, без 3D.
// Всё, что светится и пульсирует при открытом, — div-ы KitchenRoomFx.
//
// Продолжение KitchenRoomPaint; общее — kitchen-room-paint-fridge.js, цвета —
// PALETTE.kitchenFridges.hex (на время рисунка стоят в C.fridge).
Object.assign(KitchenRoomPaint, {
    HEX_R: 0.05,             // радиус плитки, м
    HEX_W: 0.34,             // ширина волны, м: на ней плитка успевает перевернуться
    HEX_Y: 1.36,             // откуда идёт волна (по высоте)
    HEX_TOP: 2.03,           // верх проёма

    hexDim() {
        const R = this.R, Fr = R.FRIDGE, D = KITCHEN_FRIDGES.at(), zp = Fr.z0 + 0.018;
        return { R, Fr, D, zp, zf: Fr.z0 + this.FRIDGE_T, x0: Fr.x0 + Fr.wall, x1: Fr.x1 - Fr.wall, y0: D.floor, y1: this.HEX_TOP, zb: Fr.z1 - Fr.wall, cx: (Fr.x0 + Fr.x1) / 2 };
    },
    hexHole(G) { return this.rr(this.front(G.zp), G.x0, G.y0, G.x1, G.y1, 0.04, 6); },

    // Светящаяся линия: ореол тенью холста (только в выпечке), сердцевина —
    // почти белая.
    hexGlow(pts, w, blur, open) {
        const c = this.ctx, H = this.C.fridge, z = pts[0][2];
        const trace = () => { c.beginPath(); pts.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }); if (!open) c.closePath(); };
        c.save();
        c.lineCap = c.lineJoin = 'round';
        c.shadowColor = H.led; c.shadowBlur = blur * this.k; c.shadowOffsetX = c.shadowOffsetY = 0;
        trace(); c.strokeStyle = H.led; c.lineWidth = this.lw(this.rz(w, z)); c.stroke(); c.stroke();
        c.shadowBlur = 0;
        c.strokeStyle = H.ledHi; c.lineWidth = this.lw(this.rz(w * 0.45, z)); c.stroke();
        c.restore();
    },
    // Золотая кайма: тёмная подложка, золото с переливом, тонкий блик.
    hexGold(pts, w) {
        const c = this.ctx, H = this.C.fridge, z = pts[0][2], q = pts.map(p => this.P(p));
        const xs = q.map(p => p.x), ys = q.map(p => p.y), g = c.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
        [[0, H.goldHi], [0.18, H.gold], [0.34, H.goldLo], [0.5, H.goldHi], [0.66, H.gold], [0.84, H.goldLo], [1, H.goldHi]].forEach(s => g.addColorStop(s[0], s[1]));
        const trace = () => { c.beginPath(); q.forEach((p, i) => { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }); c.closePath(); };
        c.lineJoin = 'round';
        trace(); c.strokeStyle = this.A(H.goldDeep, 0.75); c.lineWidth = this.lw(this.rz(w * 1.35, z)); c.stroke();
        c.strokeStyle = g; c.lineWidth = this.lw(this.rz(w, z)); c.stroke();
        c.save(); c.translate(-this.rz(w * 0.16, z), -this.rz(w * 0.16, z));
        trace(); c.strokeStyle = this.A(H.hi, 0.75); c.lineWidth = this.lw(this.rz(w * 0.2, z)); c.stroke();
        c.restore(); c.lineJoin = 'miter';
    },

    // ---------- КОРПУС (выпечка) ----------
    hexFridge() {
        const G = this.hexDim(), { Fr, zp } = G, C = this.C, H = C.fridge, Rr = this.FRIDGE_R, ft = 0.055;
        const side = this.side(Fr.x1), F = this.front(zp);
        this.soft(this.quad(this.front(Fr.z1 - 0.01), Fr.x0, 0.1, Fr.x1 + 0.07, Fr.h + 0.04), this.A(C.shadow, 0.3), 18);
        // Он не стоит, а парит: под днищем — свет, а не ножки.
        this.fill(this.quad(this.top(0.001), Fr.x0, zp + 0.02, Fr.x1, Fr.z1), this.A(H.night, 0.6));
        const T = this.top(0.001);
        this.soft(this.ellipse(T, G.cx, zp + 0.02, 0.34, 0.2, 30), this.A(H.led, 0.35), 22);
        this.soft(this.ellipse(T, G.cx, zp + 0.05, 0.3, 0.1, 30), this.A(H.led, 0.6), 9);
        this.soft(this.ellipse(T, G.cx, zp + 0.05, 0.27, 0.035, 30), this.A(H.ledHi, 0.8), 4);
        this.sweep(this.rr2(F, Fr.x0, ft, Fr.x1, Fr.h, Rr.bot, Rr.top, 9), [0, 0, Fr.z1 - zp], { fade: 0.45 });
        this.ao(side, zp, ft, Fr.z1, 0.3, 'b0', 0.22);
        const kt = this.R.COUNTER.h + this.R.COUNTER.top;
        this.fill(this.quad(side, zp, ft, Fr.z1, kt), this.lin([Fr.x1, 0, zp], [Fr.x1, 0, Fr.z1], [[0, this.A(C.shadow, 0.08)], [1, this.A(C.shadow, 0.36)]]));
        // Световая нить и золото вдоль бока.
        this.fill(this.quad(side, zp + 0.045, ft + 0.04, zp + 0.06, Fr.h - 0.09), H.gold);
        this.fill(this.quad(side, zp + 0.05, ft + 0.04, zp + 0.054, Fr.h - 0.09), H.goldHi);
        this.hexCavity(G);
        this.hexFrame(G, F, ft);
    },

    // Лицо: перламутровая рама вокруг проёма, сверху табло, снизу ящик.
    hexFrame(G, F, ft) {
        const { Fr, zp } = G, C = this.C, H = C.fridge, Rr = this.FRIDGE_R, c = this.ctx, hole = this.hexHole(G);
        const outer = this.rr2(F, Fr.x0, ft, Fr.x1, Fr.h, Rr.bot, Rr.top, 9);
        const P = H.pearl;
        this.fillHoles(outer, [hole], this.lin(F(Fr.x0, Fr.h), F(Fr.x1, ft), [[0, P[1]], [0.2, P[0]], [0.38, P[2]], [0.55, P[3]], [0.72, P[0]], [0.88, P[4]], [1, H.lo]]));
        c.save();
        this.path(outer); c.clip();
        this.ao(F, Fr.x0, ft, Fr.x1, 0.4, 'b0', 0.16);
        // Соты проступают рельефом: гуще к проёму, к краям сходят на нет.
        this.hexCells(Fr.x0, 0.1, Fr.x1, G.y0 - 0.03).concat(this.hexCells(Fr.x0, G.y1 + 0.03, Fr.x1, Fr.h)).forEach(t => {
            const d = t.y < 1 ? (G.y0 - t.y) / 0.42 : (t.y - G.y1) / 0.24, a = Math.max(0, 1 - d) * 0.8;
            if (a < 0.04) return;
            this.hexTrace(F, t.x, t.y, this.HEX_R * 0.9);
            c.lineWidth = this.lw(this.rz(0.004, zp));
            c.strokeStyle = this.A(H.deep, a * 0.55); c.stroke();
            c.save(); c.translate(this.rz(0.003, zp), this.rz(0.003, zp)); c.strokeStyle = this.A(H.hi, a); c.stroke(); c.restore();
        });
        c.restore();
        // Ящик под проёмом: шов и золотая ручка-полоса.
        const y1 = G.y0 - 0.07, m = G.cx, seam = this.rr(F, Fr.x0 + 0.03, ft + 0.05, Fr.x1 - 0.03, y1, 0.025, 5);
        this.path(seam); c.strokeStyle = this.A(H.deep, 0.7); c.lineWidth = this.lw(this.rz(0.005, zp)); c.stroke();
        this.soft(this.rr(F, m - 0.11, y1 - 0.055, m + 0.11, y1 - 0.035, 0.01, 4), this.A(C.shadow, 0.4), 3);
        this.fill(this.rr(F, m - 0.11, y1 - 0.052, m + 0.11, y1 - 0.03, 0.011, 4), this.lin(F(m, y1 - 0.03), F(m, y1 - 0.052), [[0, H.goldHi], [0.4, H.gold], [1, H.goldLo]]));
        this.hexBoard(F, zp, m, (G.y1 + Fr.h) / 2 + 0.005);
        this.hexGold(this.rr2(F, Fr.x0 + 0.009, ft + 0.009, Fr.x1 - 0.009, Fr.h - 0.009, Rr.bot, Rr.top, 9), 0.011);
        this.hexGold(hole, 0.014);
    },

    // Табло: тёмное стекло, снежинка и градусы (цифры — не слова).
    hexBoard(F, z, x, y) {
        const H = this.C.fridge, c = this.ctx, w = 0.17, h = 0.052;
        const box = this.rr(F, x - w, y - h, x + w, y + h, h, 8);
        this.fill(box, this.lin(F(x, y + h), F(x, y - h), [[0, H.nightHi], [0.5, H.nightMid], [1, H.night]]));
        this.hexGold(box, 0.007);
        const s = F(x - 0.1, y), r = 0.03;
        for (let i = 0; i < 3; i++) {
            const a = i * Math.PI / 3 + Math.PI / 6, dx = Math.cos(a) * r, dy = Math.sin(a) * r;
            this.hexGlow([F(s[0] - dx, y - dy), F(s[0] + dx, y + dy)], 0.007, 3, true);
        }
        // «−18» семью чёрточками каждая цифра.
        const seg = { 1: 'bc', 8: 'abcdefg' }, sw = 0.028, sh = 0.03;
        this.hexGlow([F(x - 0.03, y), F(x - 0.008, y)], 0.008, 3, true);
        [['1', 0.01], ['8', 0.06]].forEach(([n, ox]) => {
            const a = x + ox, L = { a: [0, 1, 1, 1], b: [1, 1, 1, 0], c: [1, 0, 1, -1], d: [0, -1, 1, -1], e: [0, 0, 0, -1], f: [0, 1, 0, 0], g: [0, 0, 1, 0] };
            seg[n].split('').forEach(k => { const q = L[k]; this.hexGlow([F(a + q[0] * sw, y + q[1] * sh), F(a + q[2] * sw, y + q[3] * sh)], 0.007, 3, true); });
        });
        this.fill(this.rr(F, x - w + 0.03, y + h * 0.42, x + w - 0.03, y + h * 0.72, 0.008, 4), this.A(H.hi, 0.12));
    },

    // ---------- НУТРО (выпечка) ----------
    hexCavity(G) {
        const { R, Fr, D, zp, zf, x0, x1, y0, y1, zb } = G, C = this.C, H = C.fridge, c = this.ctx;
        c.save();
        this.clipHoles([this.hexHole(G)]);
        const back = this.quad(this.front(zb), x0, y0, x1, y1);
        this.fill(back, this.lin([0, y1, zb], [0, y0, zb], [[0, H.nightHi], [0.5, H.nightMid], [1, H.night]]));
        this.fill(this.quad(this.side(x0), zp, y0, zb, y1), this.lin([x0, 0, zp], [x0, 0, zb], [[0, H.shelf], [0.5, H.nightHi], [1, H.night]]));
        this.fill(this.quad(this.top(y0), x0, zp, x1, zb), this.lin([0, y0, zp], [0, y0, zb], [[0, H.nightHi], [1, H.night]]));
        // Соты на задней стенке — еле видны, ярче у световых нитей.
        const B = this.front(zb - 0.002);
        this.hexCells(x0, y0, x1, D.body.split).forEach(t => {
            const k = Math.min(1, Math.abs(t.x - G.cx) / 0.3);
            this.hexTrace(B, t.x, t.y, this.HEX_R * 0.92);
            c.strokeStyle = this.A(H.led, 0.06 + 0.16 * k * k); c.lineWidth = this.lw(this.rz(0.003, zb)); c.stroke();
        });
        // Нити в задних углах.
        [x0 + 0.02, x1 - 0.02].forEach(x => this.hexGlow([B(x, y0 + 0.04), B(x, D.body.split - 0.05)], 0.008, 12, true));
        this.hexDrawer(G);
        R.SHELVES.slice().reverse().forEach((r, i) => this.hexShelf(G, r.y, i));
        this.hexCryo(G);
        // Отсвет нитей на боковой стенке у проёма.
        this.fill(this.quad(this.side(x0 + 0.001), zp, y0, zf + 0.12, y1), this.lin([x0, 0, zp], [x0, 0, zf + 0.12], [[0, this.A(H.led, 0.3)], [1, this.A(H.led, 0)]]));
        c.restore();
    },

    // Полка: дымчатое стекло на светящейся кромке, на нём четыре места —
    // круги света. Продукт стоит ровно на своём (KITCHEN_FRIDGES, fixed).
    hexShelf(G, y, n) {
        const { R, D, zf, x0, x1, zb } = G, C = this.C, H = C.fridge, za = zf + 0.012, T = this.top(y), th = 0.02;
        // Свет из-под кромки ложится на заднюю стенку ниже.
        const B = this.front(zb - 0.004);
        this.fill(this.quad(B, x0, y - 0.17, x1, y - 0.004), this.lin(B(x0, y), B(x0, y - 0.17), [[0, this.A(H.led, 0.42)], [0.4, this.A(H.ledLo, 0.2)], [1, this.A(H.ledLo, 0)]]));
        this.fill(this.quad(T, x0, za, x1, zb), this.lin(T(0, za), T(0, zb), [[0, this.A(H.ledLo, 0.75)], [0.35, this.A(H.shelf, 0.82)], [1, this.A(H.nightHi, 0.75)]]));
        // Косые отблески на стекле.
        [[0.12, 0.1], [0.27, 0.035], [0.5, 0.06]].forEach(([a, w]) => this.fill([T(x0 + a, za), T(x0 + a + w, za), T(x0 + a + w + 0.1, zb), T(x0 + a + 0.1, zb)], this.A(H.ledHi, 0.07)));
        this.hexPads(G).forEach(x => {
            const z = zf + KITCHEN_ART.SOLE_Z + 0.012, e = this.ellipse(T, x, z, 0.062, 0.062, 30), q = this.P(T(x, z));
            this.fill(this.ellipse(T, x, z, 0.075, 0.08, 30), this.rad(T(x, z), this.rz(0.078, z), [[0, this.A(H.ledHi, 0.6)], [0.55, this.A(H.led, 0.3)], [1, this.A(H.led, 0)]]));
            this.hexGlow(e, 0.0045, 5);
        });
        // Кромка — самая яркая линия холодильника: под ней висят табло.
        const F = this.front(za);
        this.fill(this.quad(F, x0, y - th, x1, y), this.lin(F(0, y), F(0, y - th), [[0, H.led], [0.5, H.ledLo], [1, H.night]]));
        this.hexGlow([F(x0 + 0.004, y - 0.003), F(x1 - 0.004, y - 0.003)], 0.0075, 10, true);
    },
    // Середины мест на полке в метрах — из гнёзд сцены (KITCHEN_ART).
    hexPads(G) {
        const L = KITCHEN_ART.fridgeLayout().shelf, n = G.D.fixed, cam = this.R.CAM, z = G.zf + KITCHEN_ART.SOLE_Z;
        const step = Math.min(L.gap, (L.x1 - L.x0) / (n - 1)), o = this.R.project(0, 0, z).x, k = this.R.project(1, 0, z).x - o;
        return Array.from({ length: n }, (_, i) => (L.cx + step * (i - (n - 1) / 2) - o) / k);
    },

    // Ящик под нижней полкой: дымчатое стекло с золотой кромкой.
    hexDrawer(G) {
        const { R, zf, x0, x1, y0, zb } = G, H = this.C.fridge, low = R.SHELVES[R.SHELVES.length - 1].y, z = zf + 0.03, F = this.front(z), b1 = low - 0.04;
        this.fill(this.quad(this.top(b1), x0 + 0.015, z, x1 - 0.015, zb), this.A(H.night, 0.8));
        const f = this.rr(F, x0 + 0.012, y0 + 0.01, x1 - 0.012, b1, 0.015, 4);
        this.fill(f, this.lin(F(x0, b1), F(x1, y0), [[0, H.shelf], [0.4, H.nightMid], [0.55, H.shelf], [1, H.night]]));
        this.hexGold(f, 0.005);
    },

    // Криокамера: рама из тёмного стекла, светящийся проём, внутри — иней.
    hexCryo(G) {
        const { D, zf, x0, x1, y1 } = G, H = this.C.fridge, c = this.ctx, I = D.ice, F = this.front(zf + 0.002), b0 = D.body.split;
        const panel = this.quad(F, x0 - 0.02, b0, x1 + 0.04, y1 + 0.02), open = this.rr(F, I.x0, I.y0, I.x1, I.y1, 0.022, 5);
        this.ao(this.front(zf + 0.03), x0, b0 - 0.1, x1, b0, 'b1', 0.5);
        c.save();
        this.clipHoles([open]);
        this.fill(open, PALETTE.kitchenScene.ice[1]);
        this.freezerCoat();
        // Холодный отсвет рамки на инее.
        this.fill(open, this.rad(F((I.x0 + I.x1) / 2, (I.y0 + I.y1) / 2), this.rz(0.34, zf), [[0, this.A(H.led, 0)], [0.6, this.A(H.led, 0.05)], [1, this.A(H.led, 0.42)]]));
        c.restore();
        this.fillHoles(panel, [open], this.lin(F(x0, y1), F(x1, b0), [[0, H.shelf], [0.3, H.nightMid], [0.5, H.nightHi], [0.62, H.nightMid], [1, H.night]]));
        this.hexGlow(open, 0.009, 9);
        this.fill(this.quad(F, x0 - 0.02, b0, x1 + 0.04, b0 + 0.008), this.lin(F(x0, 0), F(x1, 0), [[0, H.goldLo], [0.3, H.goldHi], [0.6, H.gold], [1, H.goldLo]]));
        // Плитка-кнопка: та же, что в середине фасада. Дверей нет, и без неё
        // было бы непонятно, чем закрывать.
        const p = this.P(F(G.cx, b0 + 0.004)), r = 0.036;
        this.soft(this.ellipse(F, G.cx, b0 + 0.004, r * 1.1, r * 1.1, 24), this.A(H.led, 0.7), 7);
        this.hexTrace(F, G.cx, b0 + 0.004, r); c.fillStyle = H.night; c.fill();
        const h = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; h.push(F(G.cx + r * Math.cos(a), b0 + 0.004 + r * Math.sin(a))); }
        this.hexGold(h, 0.007);
        this.hexCore(p.x, p.y, this.rz(r, zf), 1);
    },

    // ---------- СОТЫ ----------
    // Клетки, чьи середины в прямоугольнике. Решётка одна на весь фасад: от
    // середины проёма, поэтому рельеф рамы продолжает плитки.
    hexCells(x0, y0, x1, y1) {
        const Fr = this.R.FRIDGE, r = this.HEX_R, dx = r * Math.sqrt(3), dy = r * 1.5, cx = (Fr.x0 + Fr.x1) / 2, out = [];
        for (let j = Math.ceil((y0 - this.HEX_Y) / dy); this.HEX_Y + j * dy <= y1; j++) {
            const off = (j & 1) ? 0.5 : 0;
            for (let i = Math.ceil((x0 - cx) / dx - off); cx + (i + off) * dx <= x1; i++) out.push({ x: cx + (i + off) * dx, y: this.HEX_Y + j * dy, i, j });
        }
        return out;
    },
    hexTrace(F, x, y, r) {
        const c = this.ctx;
        c.beginPath();
        for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, q = this.P(F(x + r * Math.cos(a), y + r * Math.sin(a))); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
        c.closePath();
    },

    // Плитки проёма и их цвет — один раз на размер холодильника.
    hexTiles() {
        const G = this.hexDim(), r = this.HEX_R;
        if (this._tiles) return this._tiles;
        const H = PALETTE.kitchenFridges.hex, P = H.pearl, list = this.hexCells(G.x0 - r, G.y0 - r, G.x1 + r, G.y1 + r);
        let far = 0;
        list.forEach(t => {
            const rnd = this.rng((t.i + 40) * 97 + (t.j + 40) * 1013), a = rnd(), b = rnd();
            const dx = t.x - G.cx, dy = t.y - this.HEX_Y;
            t.d = Math.hypot(dx, dy); far = Math.max(far, t.d);
            t.ux = t.d ? dx / t.d : 1; t.uy = t.d ? dy / t.d : 0;
            // Перламутр: два соседних оттенка, к низу и к петлям темнее.
            const hue = (t.x * 3.1 + t.y * 2.3 + a * 1.2) % P.length, k = Math.floor(Math.abs(hue)) % P.length;
            const base = this.mix(P[k], P[(k + 1) % P.length], b), shade = Math.max(0, 0.34 - (dx + dy * 0.45) * 0.4 + (a - 0.5) * 0.3);
            t.col = this.mix(base, H.lo, Math.min(0.75, shade));
            // Золотая россыпь — косой лентой через фасад.
            t.gold = a < 0.62 * Math.max(0, 1 - Math.abs(dy - dx * 1.5 + 0.16) / 0.3) && !(t.i === 0 && t.j === 0);
            if (t.gold) t.col = this.mix(H.gold, b > 0.5 ? H.goldHi : H.goldLo, Math.abs(b - 0.5) * 0.9);
            t.core = t.i === 0 && t.j === 0;
        });
        return this._tiles = { list, far: far + r };
    },

    // Фронт волны в сцене: круг, внутри которого плиток уже нет.
    hexFront(open) {
        const G = this.hexDim(), T = this.hexTiles(), q = this.R.project(G.cx, this.HEX_Y, G.zp), k = this.rz(1, G.zp);
        return { x: q.x, y: q.y, r: Math.max(0, open * (T.far + this.HEX_W) - this.HEX_W * 0.8) * k };
    },

    // ---------- СВЕТ (живой слой) ----------
    // Полки загораются по очереди сверху вниз: на тёмную ложится вуаль.
    hexLight(lamp, open) {
        const G = this.hexDim(), H = this.C.fridge, c = this.ctx, S = this.R.SHELVES, F = this.front(G.zp);
        const ys = [G.y1, G.D.body.split].concat(S.map(s => s.y - 0.02)); ys.push(G.y0);
        c.save();
        this.clipHoles([this.hexHole(G)]);
        const n = ys.length - 1;
        for (let i = 0; i < n; i++) {
            const k = Math.max(0, Math.min(1, lamp * (n + 1) - i));
            if (k < 1) this.fill(this.quad(F, G.x0 - 0.02, ys[i + 1] - 0.002, G.x1 + 0.02, ys[i] + (i ? 0 : 0.02)), this.A(H.night, 0.86 * (1 - k)));
            // Вспышка в миг, когда полка загорелась.
            if (k > 0 && k < 1) this.fill(this.quad(F, G.x0 - 0.02, ys[i + 1], G.x1 + 0.02, ys[i]), this.A(H.led, 0.35 * Math.sin(k * Math.PI)));
        }
        c.restore();
        const g = lamp * open;
        if (g > 0.02) this.soft(this.quad(this.top(0.002), G.x0, G.Fr.z0 - 0.55, G.x1 + 0.1, G.Fr.z0), this.A(H.led, 0.24 * g), 24);
    },

    // ---------- ФАСАД (живой слой) ----------
    hexDoors(open) {
        if (open >= 0.999) return;
        const G = this.hexDim(), { list, far } = this.hexTiles(), H = this.C.fridge, c = this.ctx, z = G.zp - 0.004, F = this.front(z);
        const o = this.P(F(0, 0)), S = this.rz(1, z), R0 = this.HEX_R, front = open * (far + this.HEX_W), lwE = this.lw(R0 * 0.09 * S);
        const pt = [];
        for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; pt.push([Math.cos(a), Math.sin(a)]); }
        c.save();
        this.clipHoles([this.hexHole(G)]);
        c.lineJoin = 'round';
        // Подложка под стыками: у каждой плитки своя, уходит вместе с ней.
        c.fillStyle = H.goldDeep;
        c.beginPath();
        list.forEach(t => {
            if (front > t.d) return;
            pt.forEach((p, i) => { const x = o.x + (t.x + p[0] * R0 * 1.03) * S, y = o.y - (t.y + p[1] * R0 * 1.03) * S; if (i) c.lineTo(x, y); else c.moveTo(x, y); });
            c.closePath();
        });
        c.fill();
        // Перевёрнутые рисуются поверх лежащих: они приподняты.
        const up = [];
        const draw = t => {
            const u = Math.max(0, Math.min(1, (front - t.d) / this.HEX_W));
            if (u >= 1) return;
            const th = u * Math.PI, cs = Math.cos(th), sn = Math.sin(th);
            const s = R0 * 0.965 * (u < 0.55 ? 1 + sn * 0.2 : (1 + sn * 0.2) * (1 - Math.pow((u - 0.55) / 0.45, 1.6)));
            const X = o.x + t.x * S, Y = o.y - (t.y + sn * 0.012) * S;
            const v = pt.map(([a, b]) => {
                // Поворот вокруг касательной к волне: сжимается только доля
                // вдоль её хода; край, что ближе к глазу, чуть крупнее.
                const l = a * t.ux + b * t.uy, k = 1 + l * sn * 0.16;
                return [X + (a - t.ux * l * (1 - cs)) * s * S * k, Y - (b - t.uy * l * (1 - cs)) * s * S * k];
            });
            const back = u > 0.5, face = back ? this.mix(H.gold, H.goldHi, sn * 0.8) : (u > 0.02 ? this.mix(t.col, t.gold ? H.goldHi : H.hi, sn * 0.7) : t.col);
            c.globalAlpha = u > 0.85 ? (1 - u) / 0.15 : 1;
            c.beginPath(); v.forEach((q, i) => { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath();
            c.fillStyle = t.core && !back ? H.night : face; c.fill();
            // Фаска: свет сверху справа, тень снизу слева (окно справа).
            const w = lwE * Math.max(0.35, Math.abs(cs)), e = (a, col, al) => {
                c.beginPath(); a.forEach((i, n) => { const q = v[i]; const x = q[0] + (X - q[0]) * 0.07, y = q[1] + (Y - q[1]) * 0.07; if (n) c.lineTo(x, y); else c.moveTo(x, y); });
                c.strokeStyle = this.A(col, al); c.lineWidth = w; c.stroke();
            };
            e([5, 0, 1, 2], H.hi, t.gold || back ? 0.75 : 0.95);
            e([2, 3, 4, 5], back || t.gold ? H.goldDeep : H.deep, 0.5);
            if (u === 0 && !t.core) {
                // Блик-лепесток в верхней половине — перламутр, а не бумага.
                c.beginPath(); c.moveTo(X + (v[1][0] - X) * 0.72, Y + (v[1][1] - Y) * 0.72); c.lineTo(X + (v[0][0] - X) * 0.72, Y + (v[0][1] - Y) * 0.72); c.lineTo(X, Y - s * S * 0.08); c.lineTo(X + (v[2][0] - X) * 0.72, Y + (v[2][1] - Y) * 0.72); c.closePath();
                c.fillStyle = this.A(H.hi, t.gold ? 0.34 : 0.42); c.fill();
            }
            if (t.core && !back) this.hexCore(X, Y, s * S, Math.abs(cs));
            c.globalAlpha = 1;
        };
        list.forEach(t => { if (front > t.d) up.push(t); else draw(t); });
        up.sort((a, b) => b.d - a.d).forEach(draw);
        // Гребень волны светится.
        if (open > 0.01) {
            const q = this.P(F(G.cx, this.HEX_Y)), r = (front - this.HEX_W * 0.62) * S;
            c.globalCompositeOperation = 'screen';
            if (r > 0) [[0.16, 0.12], [0.07, 0.22], [0.02, 0.6]].forEach(([w, a]) => { c.beginPath(); c.arc(q.x, q.y, r, 0, 7); c.strokeStyle = this.A(H.led, a * (1 - open * 0.5)); c.lineWidth = w * S; c.stroke(); });
        }
        c.restore();
    },
    // Середина фасада: тёмная плитка со светящимся кольцом — «жми сюда».
    hexCore(x, y, r, k) {
        const H = this.C.fridge, c = this.ctx;
        c.save(); c.translate(x, y); c.scale(k, 1);
        [[0.62, 0.3, 0.25], [0.62, 0.16, 0.9]].forEach(([q, w, a]) => { c.beginPath(); c.arc(0, 0, r * q, 0, 7); c.strokeStyle = this.A(H.led, a); c.lineWidth = r * w; c.stroke(); });
        c.beginPath(); c.arc(0, 0, r * 0.62, 0, 7); c.strokeStyle = H.ledHi; c.lineWidth = r * 0.06; c.stroke();
        c.beginPath(); c.arc(0, 0, r * 0.24, 0, 7); c.fillStyle = H.ledHi; c.fill();
        c.restore();
    }
});
