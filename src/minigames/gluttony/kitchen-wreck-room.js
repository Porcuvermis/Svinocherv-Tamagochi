// ================= КУХНЯ: РАЗГРОМ В ВЫПЕЧКЕ =================
// Продолжение KitchenWreckPaint. План 35, п. 2.9.
//
// Пока пила работает, следы копятся на отдельном холсте в кадре нарезки
// (KitchenWreck.under). Для других камер он не годится: с общего плана и от
// миски червя это была прямоугольная заплатка разгрома посреди целого стола.
// Поэтому после пилы разгром рисует сама выпечка кухни: KitchenRoomPaint
// вместо tablePaint зовёт scene() — дыры в кафеле и дверцах, щепа на полу и
// стол, сломанный целиком, с ножками. Любая камера получает его чётким, а
// холст следов освобождается (KitchenWreck.fold).
//
// Места — те же PARTS и та же трещина, что у живого разгрома, в точках сцены
// кадра нарезки (KITCHEN_ROOM.chopFrame): подмена не видна.
Object.assign(KitchenWreckPaint, {
    SLASH: { cab: [[282, 444], [176, 503]], table: [[[322, 724], [226, 698]], [[185, 724], [104, 692]]] },
    KNOBS: [[163, 483], [183, 483], [69, 528]],
    // Половина стола проседает вокруг своей ножки: где она, на сколько
    // повернулась и отъехала.
    HALVES: [{ x: -108, a: 0.125, dx: -15 }, { x: 498, a: -0.125, dx: 15 }],

    seed(name) { return KitchenRoomPaint.rng(name.length * 17 + 3); },
    seedOf(a, b) { return KitchenRoomPaint.rng(Math.round(a[0] + b[1])); },

    scene(P) {
        const g = P.ctx, T = KitchenWreck.TABLE, F = KITCHEN_ROOM.chopFrame(), q = F.w / 390, v = P.view, R = KitchenRoomPaint.rng(77);
        const stage = c => c.transform(q, 0, 0, q, F.x, F.y);
        const holes = (c, mats) => Object.keys(this.PARTS).forEach(n => { const D = this.PARTS[n]; if (mats.indexOf(D.mat) >= 0) this.hole(c, this.outline(n), D.mat, this.seed(n)); });
        g.save(); stage(g);
        // Стена и шкафы. Дверца — та же картинка, что повисла при игроке.
        this.slash(g, ...this.SLASH.cab, 5.5, 'cab', this.seedOf(...this.SLASH.cab));
        holes(g, ['tile', 'cab']);
        g.fillStyle = this.C().shadow; g.fillRect(82, T.y, 88, 60);
        const door = this.cache['bg-door'];
        if (door) this.drawDoor(g, door[0], this.doorAt(9));
        this.KNOBS.slice(1).forEach(k => this.screw(g, k[0], k[1]));
        // Пол: доски, щепа, осколки кафеля — лежат плашмя, сплюснуты.
        const lay = (im, x, y, s, w, h) => { g.save(); g.translate(x, y); g.scale(1, 0.5); g.rotate(R() * 6.3); g.scale(s, s); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); };
        const bits = this.chips('board').concat(this.chips('table'), this.curls(), this.chips('tile'), this.chips('cab'));
        for (let i = 0; i < 90; i++) { const im = bits[Math.floor(R() * bits.length)]; lay(im, 195 + (R() - 0.5) * 760, 1010 + R() * 330, 0.8 + R() * 0.9, im.width / this.K, im.height / this.K); }
        this.boardShards().forEach((s, i) => { if (i % 2) lay(s.img, 195 + (R() - 0.5) * 560, 1050 + R() * 240, 0.9, s.box.w, s.box.h); });
        g.restore();

        // Стол отдельной картинкой, с запасом по краям: половины повернутся,
        // и из-за рамки кадра покажется то, что было за ней.
        const m = 70 * q, B = { x: v.x - m, y: v.y - m, w: v.w + 2 * m, h: v.h + 2 * m }, c = document.createElement('canvas'), t = c.getContext('2d');
        c.width = Math.ceil(B.w * P.k); c.height = Math.ceil(B.h * P.k);
        t.setTransform(P.k, 0, 0, P.k, -B.x * P.k, -B.y * P.k); t.lineJoin = t.lineCap = 'round';
        P.ctx = t;
        try { t.save(); P.tablePaint(); P.tableGlow(); t.restore(); } finally { P.ctx = g; }
        t.globalCompositeOperation = 'source-atop';
        stage(t);
        holes(t, ['table']);
        this.SLASH.table.forEach(([a, b]) => this.slash(t, a, b, 4, 'table', this.seedOf(a, b)));
        const S = this.chips('board').concat(this.chips('table'), this.curls(), this.curls());
        for (let i = 0; i < 260; i++) { const im = S[Math.floor(R() * S.length)]; this.dab(t, im, 195 + (R() - 0.5) * 560, 575 + Math.sqrt(R()) * 215, R() * 6, 0.45 + R() * 0.55); }
        this.crackEdge(t, T.crack);

        this.HALVES.forEach((H, i) => {
            const X = i ? 1400 : -1000;
            g.save(); stage(g);
            g.translate(H.x + H.dx, 690); g.rotate(H.a); g.translate(-H.x, -690);
            this.trace(g, [[T.crack[0][0], 300]].concat(T.crack, [[T.crack[T.crack.length - 1][0], 2600], [X, 2600], [X, 300]])); g.clip();
            g.scale(1 / q, 1 / q); g.translate(-F.x, -F.y);
            g.drawImage(c, B.x, B.y, B.w, B.h);
            g.restore();
        });
        c.width = c.height = 0;
    },
    // Куда уехал низ ножки: p — где стояла (точка общего вида), side −1/1.
    legShift(p, side) {
        const F = KITCHEN_ROOM.chopFrame(), q = F.w / 390, H = this.HALVES[side < 0 ? 0 : 1], x = (p.x - F.x) / q - H.x, y = (p.y - F.y) / q - 690, c = Math.cos(H.a), s = Math.sin(H.a);
        return { x: (x * c - y * s - x + H.dx) * q, y: (x * s + y * c - y) * q };
    },
    // Излом: светлая рваная древесина вдоль трещины.
    crackEdge(g, L) {
        const C = this.C();
        [[13, C.table.lo], [8, this.fresh()], [2.4, C.sun]].forEach(([w, col]) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); });
    },

    // Дверца на верхней петле: угол со временем и рисунок.
    doorAt(t) { return 0.36 * (1 - Math.exp(-2.6 * t) * Math.cos(10 * t)); },
    drawDoor(g, q, a) {
        const D = this.boundsOf(q.poly), x = D.x + 3, y = D.y + 6;
        g.save();
        g.beginPath(); g.rect(0, 0, 390, KitchenWreck.TABLE.y); g.clip();          // нижний край — за столом
        g.translate(x, y); g.rotate(a); g.translate(-x, -y); g.drawImage(q.img, q.x + q.box.x, q.y + q.box.y, q.box.w, q.box.h);
        g.restore();
    }
});
