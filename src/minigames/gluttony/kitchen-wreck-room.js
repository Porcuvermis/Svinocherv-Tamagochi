// ================= КУХНЯ: СЛЕДЫ РАЗГРОМА =================
// Продолжение KitchenWreckPaint. План 35, п. 2.9.
//
// ---------- ОДИН ПОРЯДОК НА ДВОИХ ----------
// Следы рисуют двое: живой разгром — по одному, на свой холст в кадре
// нарезки (KitchenWreck.mark), и сама выпечка кухни — все разом, для любой
// камеры (scene). Пока у каждого был свой порядок, порез на шкафчике ложился
// поверх дыры, а на отъезде к раковине «исправлялся» сам (игрок, 25.12.2026).
// Теперь порядок один — ORDER, рисует один mark(): новый след обходит уже
// открытые дыры, а стол пополам и всё, что под ним, — одни и те же картинки
// (fallen, behind). Подмена холста выпечкой не видна.
//
// Почему выпечка вообще умеет разгром: холст кадра нарезки для других камер
// не годится — с общего плана он был прямоугольной заплаткой посреди целого
// стола. Поэтому KitchenRoomPaint вместо tablePaint зовёт scene().
//
// Места — PARTS, в точках сцены кадра нарезки (KITCHEN_ROOM.chopFrame).
Object.assign(KitchenWreckPaint, {
    // В порядке ударов (KitchenWreckShow.script).
    ORDER: ['cabA', 'cut0', 'door', 'cabB', 't1', 't2', 't5', 't6', 't4', 't3', 'edgeR', 'cut1', 'edgeM', 'cut2', 'edgeL', 'plank'],
    CUTS: {
        cut0: { mat: 'cab', w: 5.5, a: [282, 444], b: [176, 503] },
        cut1: { mat: 'table', w: 4, a: [322, 724], b: [226, 698] },
        cut2: { mat: 'table', w: 4, a: [185, 724], b: [104, 692] }
    },
    KNOBS: [[163, 483], [183, 483], [69, 528]],
    // Половина стола проседает вокруг своей ножки: где она, на сколько
    // повернулась и отъехала.
    HALVES: [{ x: -108, a: 0.125, dx: -15 }, { x: 498, a: -0.125, dx: 15 }],
    TOP: [570, 740],          // столешница по высоте кадра; ниже — отвесный торец

    // ================= СЛЕД =================
    mark(g, name, through) {
        const cut = this.CUTS[name], D = this.PARTS[name], at = this.ORDER.indexOf(name);
        g.save();
        // Мимо дыр, открытых раньше: по пустоте не пилят и не трескаются.
        g.beginPath(); g.rect(-3000, -3000, 7000, 7000);
        this.ORDER.slice(0, at).forEach(n => { if (this.PARTS[n]) { this.outline(n).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); } });
        g.clip('evenodd');
        if (cut) this.slash(g, cut.a, cut.b, cut.w, cut.mat, KitchenRoomPaint.rng(Math.round(cut.a[0] + cut.b[1])));
        else if (name === 'door') this.doorway(g, D.P);
        else this.hole(g, this.outline(name), D.mat, KitchenRoomPaint.rng(name.length * 17 + 3), D.mat === 'table' ? through : null);
        g.restore();
    },
    marks(g, table, through) {
        this.ORDER.forEach(n => { if (((this.CUTS[n] || this.PARTS[n]).mat === 'table') === table) this.mark(g, n, through); });
    },

    // Лежит ли на столе то, что упало в (x, y): не в дыре, не в трещине и не
    // на отвесном торце. n — сколько следов из ORDER уже есть, broken — стол
    // пополам.
    onWood(x, y, n, broken) {
        if (broken) {
            const L = KitchenWreck.TABLE.crack, left = x < 195, H = this.HALVES[left ? 0 : 1], c = Math.cos(H.a), s = Math.sin(H.a), X = x - H.x - H.dx, Y = y - 690;
            x = X * c + Y * s + H.x; y = Y * c - X * s + 690;
            let i = 0; while (i < L.length - 2 && L[i + 1][1] < y) i++;
            const u = (y - L[i][1]) / (L[i + 1][1] - L[i][1]), e = L[i][0] + (L[i + 1][0] - L[i][0]) * u;
            if (left ? x > e - 10 : x < e + 10) return false;
        }
        if (y < this.TOP[0] || y > this.TOP[1]) return false;
        return !this.ORDER.slice(0, n).some(k => {
            const D = this.PARTS[k];
            return D && D.mat === 'table' && [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]].some(o => this.inside(this.outline(k), x + o[0], y + o[1]));
        });
    },
    inside(P, x, y) {
        let r = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r;
        return r;
    },

    // ================= КУХНЯ БЕЗ СТОЛА =================
    // Точки кадра нарезки → точки общего вида.
    frame() { const F = KITCHEN_ROOM.chopFrame(); return { x: F.x, y: F.y, q: F.w / 390 }; },
    // Кусок кухни B (в точках кадра нарезки), испечённый с чужим «столом».
    // Состояние живописца возвращается: печь могут и посреди другой выпечки.
    bake(B, k, scene) {
        const P = KitchenRoomPaint, F = this.frame(), c = document.createElement('canvas'), was = { ctx: P.ctx, view: P.view, k: P.k, opts: P.opts, wreck: P.wreck, roundAt: P.roundAt };
        c.width = Math.ceil(B.w * k); c.height = Math.ceil(B.h * k);
        P.wreck = { scene, legShift: (p, side) => this.legShift(p, side) };
        try { P.render(c, { x: F.x + B.x * F.q, y: F.y + B.y * F.q, w: B.w * F.q, h: B.h * F.q }, { game: true, doors: true }); } finally { Object.assign(P, was); }
        return c;
    },
    bare(B, k) { return this.bake(B, k, () => {}); },
    // Что видно под столом и в его пробоины.
    behind(k) {
        return this.memo('behind', () => { const B = { x: 0, y: KitchenWreck.TABLE.y - 5, w: 390, h: 284 }; return Object.assign(B, { c: this.bake(B, k, P => this.backdrop(P)) }); });
    },
    backdrop(P) {
        const g = P.ctx, F = this.frame(), R = KitchenRoomPaint.rng(77), T = KITCHEN_ROOM.TABLE;
        g.save(); g.transform(F.q, 0, 0, F.q, F.x, F.y);
        this.marks(g, false);
        this.KNOBS.slice(1).forEach(k => this.screw(g, k[0], k[1]));
        const door = this.bgShards('door', { width: P.k * F.q * 390 })[0];
        this.drawDoor(g, door, this.doorAt(9));
        // Пол: доски, щепа, осколки кафеля — лежат плашмя, сплюснуты.
        const lay = (im, x, y, s, w, h) => { g.save(); g.translate(x, y); g.scale(1, 0.5); g.rotate(R() * 6.3); g.scale(s, s); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); };
        const bits = this.chips('board').concat(this.chips('table'), this.curls(), this.chips('tile'), this.chips('cab'));
        for (let i = 0; i < 90; i++) { const im = bits[Math.floor(R() * bits.length)]; lay(im, 195 + (R() - 0.5) * 760, 1010 + R() * 330, 0.8 + R() * 0.9, im.width / this.K, im.height / this.K); }
        this.boardShards().forEach((s, i) => { if (i % 2) lay(s.img, 195 + (R() - 0.5) * 560, 1050 + R() * 240, 0.9, s.box.w, s.box.h); });
        g.restore();
        // Под столешницей темно: в щели и дыры видно шкафы и пол, но в тени —
        // иначе разлом читался не провалом, а нарисованной полоской.
        // Тень нарастает вниз от дальней кромки и тает у пола: с ровным краем
        // она лежала на шкафах полосой.
        const y = T.h + T.top, A = a => this.A(this.C().shadow, a), sy = v => F.y + v * F.q, d = g.createLinearGradient(0, sy(562), 0, sy(850));
        [[0, 0], [0.05, 0.3], [0.17, 0.6], [0.72, 0.6], [1, 0]].forEach(q => d.addColorStop(q[0], A(q[1])));
        P.fill([[T.x0, y, T.z1], [T.x1, y, T.z1], [T.x1, y, T.z0], [T.x1 - 0.03, y - 0.3, T.z0], [T.x0 + 0.03, y - 0.3, T.z0], [T.x0, y, T.z0]], d);
    },

    // ================= СТОЛ ПОПОЛАМ =================
    // Стол отдельной картинкой: дыры прорезаны насквозь, щепа, излом по
    // трещине. Половины из неё вырезает halves().
    tableShot(B, k) {
        const P = KitchenRoomPaint, F = this.frame(), R = P.rng(5), c = document.createElement('canvas'), was = { ctx: P.ctx, view: P.view, k: P.k, opts: P.opts };
        c.width = Math.ceil(B.w * k); c.height = Math.ceil(B.h * k);
        try {
            P.begin(c, { x: F.x + B.x * F.q, y: F.y + B.y * F.q, w: B.w * F.q, h: B.h * F.q }, { game: true });
            const t = P.ctx;
            t.save(); P.tablePaint(); P.tableGlow(); t.restore();
            t.transform(F.q, 0, 0, F.q, F.x, F.y);
            this.marks(t, true, 'cut');
            const S = this.chips('board').concat(this.chips('table'), this.curls(), this.curls()), n = this.ORDER.length;
            for (let i = 0; i < 300; i++) {
                const im = S[Math.floor(R() * S.length)], x = 195 + (R() - 0.5) * 560, y = 572 + Math.sqrt(R()) * 168, r = R() * 6, s = 0.45 + R() * 0.55;
                if (this.onWood(x, y, n)) this.dab(t, im, x, y, r, s);
            }
            t.globalCompositeOperation = 'source-atop';          // излом — только по дереву, не по дырам
            this.crackEdge(t, KitchenWreck.TABLE.crack);
        } finally { Object.assign(P, was); }
        return Object.assign({ c }, B);
    },
    fallen(k) { return this.memo('fallen', () => this.tableShot({ x: -70, y: 540, w: 530, h: 360 }, k)); },
    // g — в точках кадра нарезки; u — доля падения.
    halves(g, S, u) {
        const L = KitchenWreck.TABLE.crack;
        this.HALVES.forEach((H, i) => {
            const X = i ? 3000 : -3000;
            g.save();
            g.translate(H.x + H.dx * u, 690); g.rotate(H.a * u); g.translate(-H.x, -690);
            this.trace(g, [[L[0][0], 300]].concat(L, [[L[L.length - 1][0], 3000], [X, 3000], [X, 300]])); g.clip();
            g.drawImage(S.c, S.x, S.y, S.w, S.h);
            g.restore();
        });
    },
    // Излом: светлая рваная древесина вдоль трещины.
    crackEdge(g, L) {
        const C = this.C();
        [[13, C.table.lo], [8, this.fresh()], [2.4, C.sun]].forEach(([w, col]) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); });
    },

    // Вместо tablePaint, пока кухня разгромлена.
    scene(P) {
        const F = this.frame(), g = P.ctx, v = P.view, m = 70;
        this.backdrop(P);
        // С запасом по краям: половины повернутся, и из-за рамки кадра
        // покажется то, что было за ней.
        const S = this.tableShot({ x: (v.x - F.x) / F.q - m, y: (v.y - F.y) / F.q - m, w: v.w / F.q + 2 * m, h: v.h / F.q + 2 * m }, P.k * F.q);
        g.save(); g.transform(F.q, 0, 0, F.q, F.x, F.y); this.halves(g, S, 1); g.restore();
        S.c.width = S.c.height = 0;
    },
    // Куда уехал низ ножки: p — где стояла (точка общего вида), side −1/1.
    legShift(p, side) {
        const F = this.frame(), H = this.HALVES[side < 0 ? 0 : 1], x = (p.x - F.x) / F.q - H.x, y = (p.y - F.y) / F.q - 690, c = Math.cos(H.a), s = Math.sin(H.a);
        return { x: (x * c - y * s - x + H.dx) * F.q, y: (x * s + y * c - y) * F.q };
    },

    // ================= ДВЕРЦА =================
    // На верхней петле: угол со временем и рисунок. table — стол ещё цел и
    // закрывает её низ.
    doorAt(t) { return 0.36 * (1 - Math.exp(-2.6 * t) * Math.cos(10 * t)); },
    drawDoor(g, q, a, table) {
        const D = this.boundsOf(q.poly), x = D.x + 3, y = D.y + 6;
        g.save();
        if (table) { g.beginPath(); g.rect(-200, 0, 800, KitchenWreck.TABLE.y); g.clip(); }
        g.translate(x, y); g.rotate(a); g.translate(-x, -y); g.drawImage(q.img, q.x + q.box.x, q.y + q.box.y, q.box.w, q.box.h);
        g.restore();
    }
});
