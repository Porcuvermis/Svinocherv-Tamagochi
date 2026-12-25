// ================= КУХНЯ: НУТРО ХОЛОДИЛЬНИКА ИЗ ПЛОТИ =================
// Выращенный механизм: изнанка туши, у которой рёбра с шарнирами, вдоль
// хребта — шланги с холодом, а полки — решётки из тонких костей. Кисть
// деталей — kitchen-fridge-flesh-bio.js. Внизу — земля, кишки и черви.
//
// ---------- ПОЧЕМУ НИШИ БЛЕДНЫЕ ----------
// Нутро было мясным, и продукты терялись: красное на красном, пёстрое на
// пёстром («с первого взгляда не выделить, где декор, а где интерактивное»,
// игрок). Теперь за продуктом — кость и плёнка почти без цвета, мясо и черви —
// рамой по краям. Правило: за продуктом — ничего насыщенного.
//
// Вторая попытка была бледной россыпью долей сала: «белые овалы ни на что не
// похожи». Фон без цвета обязан держаться на УЗНАВАЕМОЙ форме — ребро, хребет,
// решётка, — а не на фактуре.
//
// Продолжение KitchenRoomPaint; кисть — kitchen-fridge-flesh.js.
Object.assign(KitchenRoomPaint, {
    fleshCavity(G) {
        const { R, D, zp, x0, x1, y0, ya, zb, cx } = G, O = this.C.fridge, c = this.ctx, B = this.front(zb - 0.002), split = D.body.split;
        c.save();
        this.clipHoles([this.fleshHole(G)]);
        // Свод над дальней стенкой: без него под аркой сквозила кухня.
        this.fill(this.quad(this.front(zp), x0 - 0.02, y0 - 0.02, x1 + 0.02, ya + 0.03), this.lin([0, ya, zp], [0, split, zp], [[0, O.dark], [1, O.night]]));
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
        this.fleshCarcass(G);
        this.fleshHeap(G);
        const S = R.SHELVES.slice().reverse();
        S.forEach((r, i) => this.fleshRack(G, r.y, i));
        this.fleshTrim(G);
        S.forEach((r, i) => this.fleshShelf(G, r.y, i));
        this.fleshMaw(G);
        // Мясо портала заворачивается внутрь: тень и мокрый край.
        const hole = this.fleshHole(G);
        // По бокам — градиентом: на бледной стенке слои видны полосками; под
        // аркой темно, там их не различить.
        const E = this.front(zp), up = split - 0.02;
        [[x0, 1], [x1, -1]].forEach(([x, s]) => this.fill(this.quad(E, Math.min(x, x + s * 0.05), y0 - 0.02, Math.max(x, x + s * 0.05), up), this.lin(E(x, 1), E(x + s * 0.05, 1), [[0, this.A(O.night, 0.72)], [0.3, this.A(O.night, 0.4)], [0.65, this.A(O.night, 0.12)], [1, this.A(O.night, 0)]])));
        c.save(); this.path(this.quad(E, x0 - 0.02, up, x1 + 0.02, ya + 0.05)); c.clip();
        for (let i = 1; i <= 14; i++) { this.path(hole); c.strokeStyle = this.A(O.night, 0.085); c.lineWidth = this.rz(0.075 * i / 14, zp); c.stroke(); }
        c.restore();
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

    // Стенка за продуктами — изнанка туши: бледные рёбра сходятся к хребту, всё
    // затянуто белой плёнкой. Рёбра идут одной дугой по левому боку, через
    // угол и по дальней стенке, поэтому угла коробки не видно.
    // Плёнка (veil) — ручка спокойствия: гуще — рёбра тише. Доли сала
    // (россыпь белых овалов) стояли здесь раньше и не читались ничем: у
    // фактуры нет силуэта, а у рёбер есть.
    // План груди сверху: от края (t = 0) к хребту (1), s — бок. Один на рёбра
    // и полки: полка обязана лечь в ту же округлость.
    chestAt(G, t, s) {
        const a = t * Math.PI / 2, X = s > 0 ? G.x0 : G.x1 + 0.03;
        return [X + (G.cx - s * 0.02 - X) * (1 - Math.pow(Math.cos(a), 0.62)), G.zp + 0.02 + (G.zb - G.zp - 0.02) * Math.pow(Math.sin(a), 0.55)];
    },
    fleshCarcass(G) {
        const { R, D, zp, x0, x1, zb, cx } = G, O = this.C.fridge, U = O.suet, c = this.ctx, B = this.front(zb - 0.003), W = this.side(x0 + 0.002), top = D.body.split;
        const y0 = Math.min(...R.SHELVES.map(q => q.y)) - 0.19, dusk = this.mix(U.deep, O.wine, 0.5), pulp = this.mix(this.mix(U.lo, U.deep, 0.28), O.pink, 0.1), dip = this.mix(U.deep, O.wine, 0.25), tube = { hi: U[500], 500: U.lo, lo: this.mix(U.lo, U.deep, 0.6), deep: U.deep }, shade = { hi: dip, 500: dip, lo: dip, deep: dip };
        const wall = [W(zp, y0), W(zb, y0), B(x1 + 0.1, y0), B(x1 + 0.1, top), W(zb, top), W(zp, top)];
        c.save(); this.path(wall); c.clip();
        this.fill(wall, pulp);
        const rib = (y, s) => {
            const L = [], n = 22;
            for (let i = 0; i <= n; i++) { const t = i / n, [x, z] = this.chestAt(G, t, s), q = this.P([x, y + 0.17 * Math.pow(t, 1.25), z - 0.004]); L.push({ x: q.x, y: q.y, r: this.rz(0.0215 * (1.06 - 0.36 * t), z) }); }
            return L;
        };
        for (let y = y0 - 0.03; y < top + 0.05; y += 0.094) [1, -1].forEach(s => {
            const L = rib(y, s);
            // Ложбина под ребром — мягкой тенью; в ней вдоль ребра — две
            // трубки: ряды одинаковых линий и делают из туши механизм.
            [[1.75, 0.2], [1.4, 0.3]].forEach(([m, al]) => { c.globalAlpha = al; this.fleshTube(L.map(q => ({ x: q.x - q.r * 0.1, y: q.y + q.r * 0.42, r: q.r * m })), shade, { n: 2, edge: 0 }); });
            c.globalAlpha = 1;
            [[1.62, 0.23], [2.2, 0.17]].forEach(([d, w]) => this.fleshTube(L.map(q => ({ x: q.x, y: q.y + q.r * d, r: q.r * w })), tube, { n: 4, edge: 0.3 }));
            this.fleshTube(L.map((q, i) => ({ x: q.x, y: q.y, r: q.r * (0.84 + 0.32 * Math.exp(-Math.pow((i - 13) / 1.5, 2))) })), U, { n: 9, edge: 0.4 });
            this.bioClamp(L.map(q => ({ x: q.x, y: q.y, r: q.r * 0.92 })), [0.53, 0.68], U, 1.12);
        });
        // Два гофрошланга вдоль хребта: по ним холод идёт вниз от морозилки.
        [-0.062, 0.058].forEach((d, i) => this.bioHoseAt(B, zb, [0, 1, 2, 3, 4].map(j => [cx + d + 0.004 * Math.sin(j * 2 + i), y0 - 0.03 + (top + 0.08 - y0) * j / 4, 0.0165]), tube, { cast: 0.3 }));
        // Хребет столбом: хрящ сплошной, позвонки вплотную.
        this.fleshTubeAt(B, zb, [0, 1, 2, 3].map(i => [cx, y0 - 0.03 + (top + 0.08 - y0) * i / 3, 0.021]), { hi: U[500], 500: U.lo, lo: dip, deep: U.deep }, { cast: 0.22, edge: 0.4 });
        this.fleshSpine(B, zb, [[cx, y0 - 0.03], [cx, top + 0.05]], 0.044, 0.034, U, [0.3, 0.3]);
        // Плёнка поверх.
        this.fill(wall, this.A(this.mix(U[500], U.hi, 0.4), 0.26));
        this.fill(this.quad(B, x1 - 0.12, y0, x1 + 0.1, top), this.lin(B(x1 + 0.03, 1), B(x1 - 0.12, 1), [[0, this.A(dusk, 0.65)], [1, this.A(dusk, 0)]]));
        // Градиент строго поперёк экрана: по точкам стенки он шёл наискось и
        // внизу обрывался вертикальной чертой.
        const a = this.P(W(zp, 1)).x, b = this.P(W(zp + 0.3, 1)).x, g = c.createLinearGradient(a, 0, b, 0);
        [[0, 0.85], [0.5, 0.3], [1, 0]].forEach(([u, m]) => g.addColorStop(u, this.A(dusk, m)));
        this.fill(this.quad(W, zp, y0, zp + 0.3, top), g);
        // Низ уходит в темноту, к кишкам.
        this.fill(wall, this.lin(B(0, y0), B(0, y0 + 0.13), [[0, O.night], [0.35, this.A(O.night, 0.7)], [1, this.A(O.night, 0)]]));
        c.restore();
        this.suetDusk(G, top, 0.15);
        // Кромка стенки: от многих слоёв под ножницами оставалась светлая нить.
        const l0 = this.P(wall[0]), l1 = this.P(wall[1]), l2 = this.P(wall[2]); c.beginPath(); c.moveTo(l0.x, l0.y); c.lineTo(l1.x, l1.y); c.lineTo(l2.x, l2.y); c.strokeStyle = O.night; c.lineWidth = 1.4; c.stroke();
    },
    // Рама ниш — у передней плоскости, поэтому поверх решёток и под балками.
    fleshTrim(G) {
        const { R, D, x0, x1 } = G, O = this.C.fridge, top = D.body.split;
        // Края ниш: шланг и костяная трубка в хомутах, из мяса рамы.
        const E = this.front(G.zf + 0.03), ys = R.SHELVES.map(q => q.y).sort((a, b) => a - b), e0 = ys[0] - 0.02;
        [[x0, 1], [x1, -1]].forEach(([x, s], j) => {
            const run = (d, w) => [0, 1, 2, 3, 4, 5].map(i => [x + s * (d + 0.0025 * Math.sin(i * 1.9 + j)), e0 + (top - 0.004 - e0) * i / 5, w]);
            this.fleshTubeAt(E, G.zf + 0.03, this.fleshLine(run(0.027, 0.006), 5), O.husk, { cast: 0.5, wet: 0.6 });
            this.bioHoseAt(E, G.zf + 0.03, run(0.002, 0.021), O.hose, { cast: 0.5 });
        });
    },

    // Тень под полкой: одна на всю нишу, поверх обеих стенок — своя у каждой
    // давала ступеньку в углу.
    suetDusk(G, y, h) {
        const O = this.C.fridge, F = this.front(G.zf + 0.012), col = this.mix(O.suet.deep, O.wine, 0.5);
        this.fill(this.quad(F, G.x0 - 0.02, y - h, G.x1 + 0.02, y), this.lin(F(0, y), F(0, y - h), [[0, this.A(col, 0.92)], [0.2, this.A(col, 0.66)], [0.45, this.A(col, 0.32)], [0.72, this.A(col, 0.1)], [1, this.A(col, 0)]]));
    },

    // Полка — решётка, какая и стоит в холодильниках, только прутья — тонкие
    // кости: от передней балки к рёбрам. Сплошные полки (сало, плёнка) были
    // пятном без смысла, а решётку узнают сразу.
    fleshRack(G, y) {
        const { zf, x0, x1, zb } = G, O = this.C.fridge, U = O.suet, c = this.ctx, za = zf + 0.012, T = this.top(y);
        const rear = [], N = 16; for (let i = 0; i <= N; i++) { const [x, z] = this.chestAt(G, i / N, 1); rear.push(T(x, z)); } for (let i = N; i >= 0; i--) { const [x, z] = this.chestAt(G, i / N, -1); rear.push(T(x, z)); }
        const face = [T(x0 - 0.01, za)].concat(rear, [T(x1 + 0.03, za)]), fold = this.mix(U.deep, O.wine, 0.3);

        this.fill(face, this.lin(T(0, za), T(0, zb), [[0, this.A(fold, 0.78)], [0.5, this.A(fold, 0.62)], [1, this.A(fold, 0.45)]]));
        const zAt = x => { for (let i = 1; i < rear.length; i++) { const a = rear[i - 1], b = rear[i]; if (x >= a[0] && x <= b[0] && b[0] > a[0]) return a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]); } return za + 0.05; };
        const bar = { hi: U.hi, 500: U[500], lo: U.lo, deep: U.deep }, stick = (L, w) => this.fleshTube(L.map(p => { const q = this.P(p); return { x: q.x, y: q.y, r: this.rz(w, p[2]) }; }), bar, { n: 5, edge: 0.3 });
        // Поперечины — под прутьями.
        // Концы — точно на задней дуге: короче — висели в воздухе.
        [0.38, 0.74].forEach(t => { const z = za + (zb - za) * t, L = []; for (let i = 0; i <= 240; i++) { const x = x0 + (x1 + 0.03 - x0) * i / 240; if (zAt(x) >= z) L.push(x); } if (L.length > 9) stick([0, 0.25, 0.5, 0.75, 1].map(u => T(L[0] + (L[L.length - 1] - L[0]) * u, z)), 0.0045); });
        for (let i = 0; i <= 20; i++) { const x = x0 + 0.004 + (x1 + 0.016 - x0) * i / 20, z = zAt(x); stick([0, 0.5, 1].map(t => T(x, za + (z - za) * t)), 0.0062); }
        // Задняя дуга, в неё прутья и вросли.
        stick(rear.filter((p, i) => i % 2 === 0 || i === rear.length - 1), 0.0085);
        this.fleshPads(G).forEach(x => {
            const z = zf + KITCHEN_ART.SOLE_Z + 0.012, k = this.rz(1, z), q = this.P(T(x, z)), e = this.P(T(x, z + 0.06)), ry = Math.max(1.6, Math.abs(q.y - e.y));
            [[0.1, 1.7, 0.3], [0.072, 1.25, 0.42]].forEach(([w, h, a]) => this.fleshGlow(q.x, q.y + 0.4, w * k, ry * h, fold, a));
        });
    },
    // Балка решётки и всё, что на ней висит.
    fleshShelf(G, y, n) {
        const { zf, x0, x1 } = G, O = this.C.fridge, za = zf + 0.012, F = this.front(za), r = this.rng(60 + n), W = x1 - x0;
        // Кромка: с неё свисают лоскуты, кровь и слизь.
        if (n) this.suetDusk(G, y - 0.004, 0.13);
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
        // Балка в хомутах, по концам — шарниры в мясе рамы.
        const beam = this.fleshPts(F, za, [0, 1, 2, 3, 4].map(i => [x0 + 0.004 + (W - 0.008) * i / 4, y - 0.006, 0.0125]));
        // Хомуты — между бирками: под биркой видна была бы одна их макушка.
        const L = this.fleshPads(G); L.slice(1).forEach((x, i) => { const t = ((x + L[i]) / 2 - x0) / W; this.bioClamp(beam, [t - 0.018, t + 0.018], O.husk, 1.2); });
        [beam[0], beam[4]].forEach(q => this.bioBall(q.x, q.y, this.rz(0.017, za)));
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
