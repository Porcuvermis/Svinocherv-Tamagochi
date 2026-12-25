// ================= КУХНЯ: РИСУНКИ РАЗГРОМА =================
// План 35, п. 2.9. Всё, что разлетается от бензопилы. Игрок: «расшвыривает
// и ингредиенты, и доску, и стол, всё в стружке, полный хаос».
//
// ---------- ПОЧЕМУ КУСКИ, А НЕ ЧАСТИЦЫ «ВООБЩЕ» ----------
// Разгром убеждает, когда летит именно то, что лежало: обломок доски — с её
// волокном и кромкой, дверца — с её филёнкой. Поэтому обломки не рисуются, а
// выкалываются из готовых картинок (shard): доска — из своего рисунка, стол,
// шкаф и кафель — из холста фона. На их месте в фоне остаётся дыра (hole).
// Колется всё один раз, исподволь (warm); в кадре — только drawImage.
//
// Координаты — стейдж (390×844) в кадре нарезки, как у переднего плана.
const KitchenWreckPaint = {
    K: 2,
    cache: {},

    C() { return PALETTE.kitchenRoom; },
    S() { return PALETTE.kitchenScene; },
    A(h, a) { return KitchenRoomPaint.A(h, a); },
    mix(a, b, t) { return KitchenRoomPaint.mix(a, b, t); },
    memo(id, fn) { return this.cache[id] || (this.cache[id] = fn()); },
    // Свежий скол: дерево внутри светлее и желтее, чем снаружи.
    fresh() { return this.mix(this.C().board.hi, this.C().sun, 0.45); },
    dark() { return this.mix(this.S().floor.seam, this.C().shadow, 0.35); },

    canvas(B, k) {
        const K = k || this.K, c = document.createElement('canvas');
        c.width = Math.max(1, Math.ceil(B.w * K)); c.height = Math.max(1, Math.ceil(B.h * K));
        const g = c.getContext('2d');
        g.setTransform(K, 0, 0, K, -B.x * K, -B.y * K);
        g.lineJoin = 'round'; g.lineCap = 'round';
        return { c, g };
    },
    trace(g, P, dx, dy) {
        g.beginPath();
        P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] + (dx || 0), p[1] + (dy || 0)));
        g.closePath();
    },
    boundsOf(P) {
        const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys);
        return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
    },

    // ================= ОБЛОМОК =================
    // draw(g) рисует источник в стейдже, P — контур куска. Толщина — стопка
    // силуэтов того же куска вниз, кромка — светлым сколом. Силуэт берётся с
    // рисунка, а не с контура: у скруглённых углов и у прорези ручки контур
    // шире самой доски.
    // o: thick, side [светлый, тёмный], rim. Ответ — картинка вокруг середины.
    shard(draw, P, o) {
        const b = this.boundsOf(P), t = o.thick, B = { x: b.x - 2, y: b.y - 2, w: b.w + 5, h: b.h + 4 + t }, K = o.K || this.K;
        const a = this.canvas(B, K), g = a.g;
        g.save(); this.trace(g, P); g.clip(); draw(g); g.restore();
        g.globalCompositeOperation = 'source-atop';
        g.strokeStyle = o.rim; g.lineWidth = 2.4; g.globalAlpha = 0.9; this.trace(g, P); g.stroke();
        const s = this.canvas(B, K), f = this.canvas(B, K);
        s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.drawImage(a.c, 0, 0);
        s.g.globalCompositeOperation = 'source-in';
        const gr = s.g.createLinearGradient(0, 0, 0, s.c.height);
        gr.addColorStop(0, o.side[0]); gr.addColorStop(1, o.side[1]);
        s.g.fillStyle = gr; s.g.fillRect(0, 0, s.c.width, s.c.height);
        f.g.setTransform(1, 0, 0, 1, 0, 0);
        for (let d = t; d > 0; d -= 1.5) f.g.drawImage(s.c, d * 0.3 * K, d * K);
        f.g.drawImage(a.c, 0, 0);
        const x = b.x + b.w / 2, y = b.y + b.h / 2;
        return { img: f.c, x, y, box: { x: B.x - x, y: B.y - y, w: B.w, h: B.h }, poly: P };
    },

    // Сетка обломков с общими рваными кромками: map(u, v) → стейдж. Вдоль
    // волокна (ряды) раскол ровный, поперёк — щепой, зубцами. o: rows —
    // границы рядов по v, cols, amp — длина щепы в долях ширины.
    grid(map, o, rng) {
        const L = o.rows.map((v, i) => { const e = i === 0 || i === o.rows.length - 1, p = rng() * 6, k = e ? 0 : o.wave || 0.03; return u => v + k * Math.sin(u * 9 + p) + k * 0.6 * Math.sin(u * 23 + p * 2); });
        const out = [];
        for (let r = 0; r + 1 < L.length; r++) {
            const off = (r % 2 ? 0.5 : 0) / o.cols, us = [0];
            for (let c = 1; c <= o.cols; c++) { const u = c / o.cols - off + (rng() - 0.5) * 0.35 / o.cols; if (u > 0.05 && u < 0.95) us.push(u); }
            us.push(1);
            const edge = us.map((u, i) => {
                // Зубцы разной длины и шага, изредка длинная щепа: ровная
                // «пилка» читается вырезанным картоном, а не сломом.
                const n = 9, E = [], tilt = (rng() - 0.5) * o.amp * 1.6;
                for (let k = 0; k <= n; k++) {
                    const mid = i && i < us.length - 1, z = mid && k && k < n, far = rng() < 0.25 ? 1.9 : 0.75, w = z ? (k % 2 ? 1 : -1) * o.amp * rng() * far : 0;
                    E.push([u + w + (mid ? tilt * (k / n - 0.5) : 0), L[r](u) + (L[r + 1](u) - L[r](u)) * (k + (z ? (rng() - 0.5) * 0.7 : 0)) / n]);
                }
                return E;
            });
            for (let i = 0; i + 1 < us.length; i++) {
                const P = [], a = us[i], b = us[i + 1], n = Math.max(2, Math.round((b - a) * 24));
                for (let k = 0; k < n; k++) { const u = a + (b - a) * k / n; P.push([u, L[r](u)]); }
                edge[i + 1].forEach(p => P.push(p));
                for (let k = 1; k < n; k++) { const u = b + (a - b) * k / n; P.push([u, L[r + 1](u)]); }
                edge[i].slice().reverse().forEach(p => P.push(p));
                out.push({ r, u: (a + b) / 2, poly: P.map(p => map(p[0], p[1])) });
            }
        }
        return out;
    },

    // ================= ДОСКА =================
    BOARD: { x: -176, y: -52, w: 392, h: 134 },    // рамка рисунка вокруг середины доски
    boardSrc() {
        return this.memo('board', () => {
            const R = KITCHEN_ROOM, { s, c } = R.chopCam(), B = this.BOARD, P = KitchenRoomPaint, cv = document.createElement('canvas');
            cv.width = B.w * this.K; cv.height = B.h * this.K;
            P.begin(cv, { x: c.x + B.x / s, y: c.y + B.y / s, w: B.w / s, h: B.h / s });
            P.ctx.save(); P.boardPaint(R.BOARD, R.TABLE.h + R.TABLE.top, false); P.ctx.restore();
            return cv;
        });
    },
    drawBoard(g, x, y) { const B = this.BOARD; g.drawImage(this.boardSrc(), B.x + x, B.y + y, B.w, B.h); },
    // Доля доски → точка вокруг её середины; v от 1 до 1.24 — ближний торец.
    boardAt(u, v) {
        const H = KITCHEN_ART.FG.shape, w = Math.min(1, v), m = (a, b, t) => a + (b - a) * t;
        const l = m(H.fl.x, H.nl.x, w), r = m(H.fr.x, H.nr.x, w);
        return [m(l - 4, r + 4, u), v <= 1 ? m(H.fl.y - 2, H.nl.y, v) : H.nl.y + (v - 1) / 0.24 * (H.bl.y - H.nl.y + 2)];
    },
    boardShards() {
        return this.memo('board-shards', () => {
            const rng = KitchenRoomPaint.rng(41), at = KITCHEN_ART.FG.board.chop, C = this.C().board;
            const G = this.grid((u, v) => { const p = this.boardAt(u, v); return [p[0] + at.x, p[1] + at.y]; }, { rows: [0, 0.3, 0.6, 1.24], cols: 6, amp: 0.045 }, rng);
            return G.map(q => Object.assign(this.shard(g => this.drawBoard(g, at.x, at.y), q.poly, { thick: 11, side: [this.fresh(), C.edge], rim: this.fresh() }), { u: q.u, r: q.r }));
        });
    },

    // Что от доски осталось: обгрызенный плот под горками. Ручки нет,
    // кромки в щепе, поперёк — трещины и борозды от цепи.
    STUB: [[0.04, 0.2], [0.1, 0.05], [0.17, 0.22], [0.25, 0.1], [0.33, 0.14], [0.37, 0.3], [0.43, 0.09], [0.55, 0.13], [0.62, 0.02], [0.68, 0.2], [0.77, 0.1], [0.83, 0.26],
        [0.8, 0.42], [0.9, 0.5], [0.84, 0.62], [0.93, 0.74], [0.85, 0.88], [0.87, 1.24], [0.72, 1.24], [0.69, 1.02], [0.64, 1.24], [0.47, 1.24], [0.43, 0.98], [0.39, 1.1], [0.35, 1.24], [0.2, 1.24], [0.16, 1.05], [0.1, 1.24], [0.03, 1.24],
        [0.05, 0.92], [-0.01, 0.8], [0.06, 0.62], [0, 0.44]],
    stub() {
        return this.memo('stub', () => {
            const rng = KitchenRoomPaint.rng(7), C = this.C().board, P = [];
            // Между опорными точками — мелкая щепа.
            this.STUB.forEach((a, i) => {
                const b = this.STUB[(i + 1) % this.STUB.length];
                for (let k = 0; k < 4; k++) P.push(this.boardAt(a[0] + (b[0] - a[0]) * k / 4 + (k ? (rng() - 0.5) * 0.022 : 0), a[1] + (b[1] - a[1]) * k / 4 + (k && a[1] < 1.2 ? (rng() - 0.5) * 0.05 : 0)));
            });
            const crack = (g, q) => {
                const L = q.map(p => this.boardAt(p[0], p[1]));
                [[this.fresh(), 3.4, 0.9, 1.2], [this.dark(), 1.9, 0.85, 0]].forEach(([c, w, a, dy]) => {
                    g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = a; g.beginPath();
                    L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1] + dy)); g.stroke();
                });
                g.globalAlpha = 1;
            };
            return this.shard(g => {
                this.drawBoard(g, 0, 0);
                crack(g, [[0.36, 0.28], [0.33, 0.45], [0.37, 0.6], [0.34, 0.75]]);
                crack(g, [[0.68, 0.18], [0.7, 0.4], [0.66, 0.55], [0.69, 0.8], [0.68, 1.02]]);
                crack(g, [[0.04, 0.62], [0.12, 0.6], [0.2, 0.66]]);
                // Борозды цепи — наискось, парами.
                for (let i = 0; i < 9; i++) {
                    const u = 0.05 + rng() * 0.75, v = 0.2 + rng() * 0.7, a = this.boardAt(u, v), b = this.boardAt(u + 0.05 + rng() * 0.07, v - 0.12 - rng() * 0.1);
                    [[C.edge, 1.8, 0], [this.fresh(), 0.9, 1.4]].forEach(([c, w, d]) => { g.strokeStyle = c; g.globalAlpha = 0.75; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1] + d); g.lineTo(b[0], b[1] + d); g.stroke(); });
                }
                g.globalAlpha = 1;
                for (let i = 0; i < 26; i++) { const p = this.boardAt(rng() * 0.85, 0.15 + rng() * 0.8); this.dab(g, this.chips('board')[i % 6], p[0], p[1], rng() * 6, 0.45 + rng() * 0.3); }
            }, P, { thick: 6, side: [C.lo, C.edge], rim: this.fresh(), K: 2.5 });
        });
    },
    // Огрызок с тенью: доска и стол одного дерева, без тени она в нём тонет.
    // Стол под ней провалился — тень глубокая.
    stubRest() {
        return this.memo('stub-rest', () => {
            const s = this.stub(), b = s.box, B = { x: s.x + b.x - 10, y: s.y + b.y - 4, w: b.w + 26, h: b.h + 26 }, { c, g } = this.canvas(B, 2), m = this.canvas(B, 2);
            m.g.drawImage(s.img, s.x + b.x, s.y + b.y, b.w, b.h); m.g.globalCompositeOperation = 'source-in'; m.g.fillStyle = this.dark(); m.g.fillRect(B.x, B.y, B.w, B.h);
            for (let i = 9; i > 0; i--) { g.globalAlpha = 0.085; g.drawImage(m.c, B.x + 0.7 * i, B.y + 1.7 * i, B.w, B.h); }
            g.globalAlpha = 1; g.drawImage(s.img, s.x + b.x, s.y + b.y, b.w, b.h);
            return { c, B };
        });
    },
    dab(g, img, x, y, r, s) { g.save(); g.translate(x, y); g.rotate(r); const w = img.width / this.K * s, h = img.height / this.K * s; g.drawImage(img, -w / 2, -h / 2, w, h); g.restore(); },
    stubSvg() {
        return this.memo('stub-svg', () => { const { c, B: b } = this.stubRest(); return `<image href="${KitchenFoodPaint.blob(c.toDataURL())}" x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w.toFixed(1)}" height="${b.h.toFixed(1)}"/>`; });
    },

    // Та же обгрызенная доска вдоль — у раковины. Рисунок доски общий
    // (boardLongPaint), из него выкусаны края.
    longSvg(s) {
        return this.memo('long-' + s, () => {
            const R = KITCHEN_ROOM, S = KitchenRoomSprites, L = S.LONG, g0 = S.longShape(s), y = L.y + R.BOARD.h, sh = KitchenRoomPaint.BOARD_SHADOW;
            const pts = R.corners(L.x0, L.x1 + sh.dx, L.y - sh.dy, L.y + R.BOARD.h, L.z0, L.z1), rng = KitchenRoomPaint.rng(19);
            const at = (u, v) => { const p = R.project(L.x0 + (L.x1 - L.x0) * u, y, L.z0 + (L.z1 - L.z0) * v); return [p.x, p.y]; };
            const sp = S.shot(S.rectOf(pts, 18), P => {
                P.ctx.save(); P.boardLongPaint(L, L.y); P.ctx.restore();
                const g = P.ctx, bite = (u0, v, w, deep) => {
                    const Q = [], side = u0 < 0.5 ? 1 : -1;
                    for (let k = 0; k <= 10; k++) { const t = k / 10; Q.push(at(u0 + side * (deep * Math.sin(Math.PI * t) * (k % 2 ? 1 : 0.62) + rng() * 0.02), v + w * (t - 0.5))); }
                    const o = at(u0 - side * 0.3, v + w * 0.5), o2 = at(u0 - side * 0.3, v - w * 0.5);
                    g.globalCompositeOperation = 'destination-out'; this.trace(g, [[o2[0], o2[1] - 1]].concat(Q, [[o[0], o[1] + 1]])); g.fill();
                    g.globalCompositeOperation = 'source-atop'; g.strokeStyle = this.fresh(); g.lineWidth = 2.6; g.beginPath(); Q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke();
                };
                bite(0, 0.8, 0.2, 0.2); bite(1, 0.62, 0.24, 0.26); bite(0, 0.42, 0.16, 0.16); bite(1, 0.28, 0.14, 0.18); bite(1, 0.93, 0.16, 0.3);
                [[[0.24, 0.8], [0.42, 0.76], [0.55, 0.82]], [[0.72, 0.6], [0.55, 0.57], [0.4, 0.62]], [[0.2, 0.42], [0.36, 0.45]]].forEach(q => {
                    [[this.fresh(), 2.2, 0.9], [this.dark(), 1.2, 0]].forEach(([c, w, d]) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); q.forEach((p, i) => { const z = at(p[0], p[1]); g[i ? 'lineTo' : 'moveTo'](z[0], z[1] + d); }); g.stroke(); });
                });
            }, 2 * s);
            return S.image(sp, g0.c, s);
        });
    },

    // ================= ФОН: СТОЛ, ШКАФ, КАФЕЛЬ =================
    // Что выбивает из фона, по порядку ударов. Места — в точках СЦЕНЫ (холст
    // фона 390×844), а не по снимку экрана: окно вписано в рамку с масштабом
    // 0.887, и снятое со снимка садилось мимо швов. mat — материал (щепа, скол, дыра).
    PARTS: {
        // Стол: куски ближней кромки — вместе с торцом столешницы.
        edgeR: { mat: 'table', P: [[271, 783], [266, 749], [280, 726], [295, 738], [310, 708], [327, 724], [347, 702], [356, 729], [372, 735], [365, 783], [338, 769], [313, 785], [295, 772]] },
        edgeM: { mat: 'table', P: [[153, 785], [149, 754], [165, 729], [179, 742], [194, 715], [212, 733], [230, 724], [241, 754], [232, 784], [205, 770], [180, 785]] },
        edgeL: { mat: 'table', P: [[54, 784], [50, 749], [65, 735], [77, 706], [97, 729], [113, 717], [124, 744], [119, 785], [99, 769], [79, 783]] },
        plank: { mat: 'table', P: [[14, 668], [38, 643], [54, 659], [83, 634], [101, 652], [97, 675], [70, 668], [50, 690], [29, 679]] },
        // Дверцы: одна повисает на петле, вторая и тумба — пробоины.
        // Дверца во весь рост: за столом её не видно, но стол потом осядет.
        door:  { mat: 'cab', P: [[82, 434], [170, 434], [170, 720], [82, 720]] },
        cabA:  { mat: 'cab', P: [[193, 482], [205, 456], [219, 470], [232, 452], [247, 474], [244, 500], [252, 526], [234, 536], [222, 556], [208, 534], [196, 520]] },
        cabB:  { mat: 'cab', P: [[10, 512], [26, 502], [40, 512], [53, 506], [54, 528], [49, 544], [35, 558], [22, 544], [8, 540]] },
        // Кафель — целыми плитками, по швам.
        t1: { mat: 'tile', P: [[63, 279], [105, 278], [105, 320], [62, 320]] },
        t2: { mat: 'tile', P: [[109, 239], [151, 239], [150, 274], [107, 274]] },
        t3: { mat: 'tile', P: [[201, 324], [241, 323], [240, 364], [199, 364]] },
        t4: { mat: 'tile', P: [[197, 279], [239, 280], [239, 320], [199, 320]] },
        t5: { mat: 'tile', P: [[20, 324], [61, 323], [60, 365], [20, 365]] },
        t6: { mat: 'tile', P: [[244, 239], [285, 239], [284, 274], [243, 274]] }
    },
    // Контур пробоины: опорные точки плюс рваная щепа между ними. Один и тот
    // же у дыры и у обломков.
    outline(name) {
        return this.memo('line-' + name, () => {
            const D = this.PARTS[name], rng = KitchenRoomPaint.rng(name.length * 19 + D.P[0][0]), Q = [];
            if (D.mat === 'tile' || name === 'door') return D.P;
            D.P.forEach((a, i) => {
                const b = D.P[(i + 1) % D.P.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, n = Math.max(2, Math.round(L / 6));
                for (let k = 0; k < n; k++) {
                    const t = (k + (k ? (rng() - 0.5) * 0.7 : 0)) / n, h = k ? (k % 2 ? 1 : -1) * rng() * (rng() < 0.25 ? 6.5 : 3) : 0;
                    // Щепа тянется вдоль волокна: у стола — вбок, у дверцы — вверх.
                    Q.push([a[0] + dx * t + (D.mat === 'cab' ? h * 0.5 : h * 1.3), a[1] + dy * t + (D.mat === 'cab' ? h * 1.4 : h * 0.6)]);
                }
            });
            return Q;
        });
    },
    MAT(m) {
        const C = this.C();
        return {
            table: { thick: 12, side: [this.fresh(), C.table.edge], rim: this.fresh(), deep: 13, wall: [this.fresh(), C.table.lo] },
            cab:   { thick: 5, side: [C.cab.hi, C.cab.deep], rim: this.mix(C.cab.hi, this.fresh(), 0.6), deep: 6, wall: [this.mix(C.cab.hi, this.fresh(), 0.5), C.cab.lo] },
            tile:  { thick: 4, side: [C.tile.lo, C.tile.grout], rim: C.tile.hi, deep: 3, wall: [C.tile.lo, C.tile.grout], plaster: true }
        }[m];
    },
    // Обломки фона. bg — холст кадра нарезки (KitchenRoomLayer.keep).
    // Крупные колются ещё и пополам-натрое, чтобы летели вразнобой.
    bgShards(name, bg) {
        return this.memo('bg-' + name, () => {
            const D = this.PARTS[name], line = this.outline(name), M = this.MAT(D.mat), k = bg.width / 390, b = this.boundsOf(line), rng = KitchenRoomPaint.rng(name.length * 31 + Math.round(b.x));
            const draw = g => { const m = 16, x = Math.max(0, b.x - m), y = Math.max(0, b.y - m), w = b.w + 2 * m, h = b.h + 2 * m; g.drawImage(bg, x * k, y * k, w * k, h * k, x, y, w, h); };
            // Ручку с дверцы сорвало (knock) — на её месте дырка от винта.
            // Низ дверцы закрыт столом, поэтому она — с кухни без стола.
            if (name === 'door') { const c = this.bare(b, k); return [this.shard(g => { g.drawImage(c, b.x, b.y, b.w, b.h); this.screw(g, 163, 483); }, D.P, M)]; }
            if (D.mat === 'tile') return [this.shard(draw, D.P, M)];
            const n = Math.max(2, Math.round(b.w / 34));
            return this.grid((u, v) => [b.x + b.w * u, b.y + b.h * v], { rows: [0, 0.48, 1], cols: n, amp: 0.08, wave: 0.05 }, rng)
                .map(q => this.shard(g => { this.trace(g, line); g.clip(); draw(g); }, q.poly, M));
        });
    },
    // Дыра: видна толщина стенки, глубже — темнота, по краю щепа. Стол
    // пробит насквозь: through — что под ним (холст behind), либо 'cut' —
    // вырезать дыру из самой картинки стола.
    hole(g, P, m, rng, through) {
        const M = this.MAT(m), b = this.boundsOf(P), lin = (y0, y1, a, z) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, z); return q; };
        g.save();
        this.trace(g, P); g.clip();
        g.fillStyle = lin(b.y, b.y + b.h, M.wall[0], M.wall[1]); g.fillRect(b.x, b.y, b.w, b.h);
        if (M.plaster) {
            // Под плиткой — серый раствор с гребёнкой мастерка.
            g.strokeStyle = this.A(this.C().upper.deep, 0.7); g.lineWidth = 1.4;
            for (let y = b.y + 3; y < b.y + b.h; y += 4.5) { g.beginPath(); g.moveTo(b.x, y + rng() * 2); g.lineTo(b.x + b.w, y + rng() * 2 - 1); g.stroke(); }
            g.fillStyle = lin(b.y, b.y + 7, this.A(this.C().shadow, 0.55), this.A(this.C().shadow, 0)); g.fillRect(b.x, b.y, b.w, 7);
        } else {
            g.fillStyle = lin(b.y, b.y + b.h, this.dark(), this.C().shadow); this.trace(g, P, 2, M.deep);
            if (through === 'cut') { g.globalCompositeOperation = 'destination-out'; g.fill(); }
            else if (through) { g.clip(); g.drawImage(through.c, through.x, through.y, through.w, through.h); }
            else g.fill();
        }
        g.restore();
        g.strokeStyle = M.rim; g.lineWidth = 1.5; g.globalAlpha = 0.9; this.trace(g, P); g.stroke(); g.globalAlpha = 1;
        if (m === 'tile') {
            // От выбитой плитки по соседним — трещины.
            for (let i = 0; i < 7; i++) {
                const s = P[i % 4], q = P[(i + 1) % 4], t = 0.15 + rng() * 0.7, x = s[0] + (q[0] - s[0]) * t, y = s[1] + (q[1] - s[1]) * t, a = Math.atan2(y - b.y - b.h / 2, x - b.x - b.w / 2) + (rng() - 0.5) * 0.9, l = 9 + rng() * 17;
                const at = k => [x + Math.cos(a) * l * k + (k && k < 1 ? (rng() - 0.5) * 7 : 0), y + Math.sin(a) * l * k + (k && k < 1 ? (rng() - 0.5) * 7 : 0)], E = at(1);
                if (!this.onTiles(E[0], E[1])) continue;
                g.strokeStyle = this.A(this.C().upper.deep, 0.9); g.lineWidth = 1.1; g.beginPath(); [at(0), at(0.35), at(0.7), E].forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke();
            }
            return;
        }
        // Щепа торчит внутрь дыры.
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        P.forEach((p, i) => {
            const q = P[(i + 1) % P.length];
            for (let k = 0; k < 2; k++) {
                const t = rng(), x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, l = 5 + rng() * 9, dx = cx - x, dy = (cy - y) * 0.5, d = Math.hypot(dx, dy) || 1, w = 1.2 + rng() * 1.4;
                g.fillStyle = k ? M.rim : M.wall[1];
                g.beginPath(); g.moveTo(x - dy / d * w, y + dx / d * w); g.lineTo(x + dx / d * l, y + dy / d * l + 2); g.lineTo(x + dy / d * w, y - dx / d * w); g.fill();
            }
        });
    },
    // Есть ли тут кафель. Мимо крана: он в фоне перед плиткой, и трещина
    // поверх него читалась палкой.
    onTiles(x, y) { return y <= 364 && y >= 238 && !(x > 114 && x < 172 && y > 272); },
    screw(g, x, y) {
        const C = this.C().cab;
        g.fillStyle = C[500]; g.beginPath(); g.arc(x, y, 7.5, 0, 7); g.fill();
        g.fillStyle = this.dark(); g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill();
    },
    // Проём снятой дверцы: ровный, без щепы, внутри темно и полка.
    doorway(g, P) {
        const b = this.boundsOf(P), C = this.C(), q = g.createLinearGradient(0, b.y, 0, b.y + 130);
        q.addColorStop(0, C.shadow); q.addColorStop(1, this.dark());
        g.fillStyle = q; g.fillRect(b.x, b.y, b.w, b.h);
        g.fillStyle = this.mix(C.cab.deep, C.shadow, 0.45); g.fillRect(b.x, b.y, 4, b.h); g.fillRect(b.x + b.w - 4, b.y, 4, b.h);
        g.fillStyle = this.mix(C.cab.lo, C.shadow, 0.3); g.fillRect(b.x + 4, b.y + 92, b.w - 8, 5);
        g.fillStyle = this.A(C.shadow, 0.6); g.fillRect(b.x + 4, b.y + 97, b.w - 8, 5);
    },
    // Разрез шиной: длинная рваная щель со светлой бахромой.
    slash(g, a, b, w, m, rng) {
        const M = this.MAT(m), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, n = Math.round(L / 7);
        const edge = (s, k) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, h = w * k * Math.pow(Math.sin(Math.PI * (0.04 + t * 0.92)), 0.6) * (0.6 + rng() * 0.8) * s; return [a[0] + dx * t + nx * h, a[1] + dy * t + ny * h]; });
        g.fillStyle = M.rim; this.trace(g, edge(1, 0.95).concat(edge(-1, 0.95).reverse())); g.fill();
        g.fillStyle = this.dark(); this.trace(g, edge(1, 0.5).concat(edge(-1, 0.5).reverse())); g.fill();
    },

    // ================= МЕЛОЧЬ =================
    dot(S, fn, K) { const { c, g } = this.canvas({ x: -S / 2, y: -S / 2, w: S, h: S }, K); fn(g); return c; },
    glow(g, r, stops) { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(s => q.addColorStop(s[0], s[1])); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); },
    // Щепки: светлая грань сверху, тёмная снизу. Шесть разных на материал.
    chips(m) {
        return this.memo('chips-' + m, () => {
            const C = this.C(), rng = KitchenRoomPaint.rng(m.length * 13 + 5), T = { board: [this.fresh(), C.board[500], C.board.edge], table: [this.fresh(), C.table[500], C.table.edge], cab: [C.cab.hi, C.cab[500], C.cab.deep], upper: [C.upper.hi, C.upper[500], C.upper.deep], tile: [C.tile.hi, C.tile[500], C.tile.grout] }[m];
            return Array.from({ length: 6 }, (_, i) => this.dot(26, g => {
                const w = m === 'tile' ? 5 + rng() * 4 : 8 + rng() * 4, h = m === 'tile' ? 4 + rng() * 3 : 1.6 + rng() * 2.6;
                const P = m === 'tile' ? [[-w, -h * 0.4], [-w * 0.2, -h], [w, -h * 0.5], [w * 0.5, h], [-w * 0.6, h * 0.7]] : [[-w, -0.4], [-w * 0.5, -h], [w * 0.4, -h * 0.8], [w, 0.3], [w * 0.55, h * 0.8], [w * 0.2, h * 0.4], [-w * 0.4, h]];
                g.fillStyle = T[2]; this.trace(g, P, 0.8, 1.9); g.fill();
                g.fillStyle = T[i % 3 === 2 ? 1 : 0]; this.trace(g, P); g.fill();
                g.strokeStyle = this.A(T[1], 0.8); g.lineWidth = 0.8; g.beginPath(); g.moveTo(-w * 0.6, 0); g.lineTo(w * 0.6, -0.3); g.stroke();
            }));
        });
    },
    // Завитки стружки: лента спиралью, изнанка темнее.
    curls() {
        return this.memo('curls', () => [0, 1, 2].map(i => this.dot(34, g => {
            const C = this.C().board, n = 44, turns = [1.5, 1.9, 1.2][i], w = [4.6, 3.6, 5.4][i];
            const at = t => { const a = t * turns * 6.283 + i, r = 3.2 + 9.5 * t; return [Math.cos(a) * r, Math.sin(a) * r * 0.62 + (t - 0.5) * 6]; };
            for (let k = 0; k < n; k++) {
                const a = at(k / n), b = at((k + 1.25) / n), f = Math.sin(k / n * turns * 6.283 + i);
                g.strokeStyle = f > 0 ? this.mix(C.hi, this.fresh(), f) : this.mix(C.lo, C[500], 1 + f); g.lineWidth = w * (0.55 + 0.45 * Math.abs(f)); g.lineCap = 'butt';
                g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
            }
        })));
    },
    // Клубы: опилки, дым, кафельная пыль — одной формой, разным цветом.
    puffs(kind) {
        return this.memo('puff-' + kind, () => {
            const C = this.C(), col = { dust: [this.mix(C.board.hi, C.sun, 0.35), C.board.lo], smoke: [this.S().steel[300], this.S().steel[700]], lime: [C.tile.hi, C.tile.lo] }[kind], rng = KitchenRoomPaint.rng(23);
            return [0, 1, 2].map(() => this.dot(64, g => {
                for (let i = 0; i < 8; i++) {
                    g.save(); g.translate((rng() - 0.5) * 26, (rng() - 0.5) * 20);
                    this.glow(g, 11 + rng() * 8, [[0, this.A(col[0], 0.55)], [0.5, this.A(this.mix(col[0], col[1], 0.4), 0.3)], [0.8, this.A(col[1], 0.09)], [1, this.A(col[1], 0)]]);
                    g.restore();
                }
            }, 1));
        });
    },
    // Искра — штрих с белым ядром; тянется по скорости.
    spark() {
        return this.memo('spark', () => {
            const { c, g } = this.canvas({ x: -16, y: -3, w: 32, h: 6 }), H = this.C().heat, q = g.createLinearGradient(-16, 0, 16, 0);
            q.addColorStop(0, this.A(H.hi, 0)); q.addColorStop(0.55, this.A(H.core, 0.9)); q.addColorStop(0.9, this.C().sun); q.addColorStop(1, this.A(this.C().sun, 0));
            g.fillStyle = q; g.beginPath(); g.moveTo(-16, 0); g.quadraticCurveTo(6, -2.6, 15, 0); g.quadraticCurveTo(6, 2.6, -16, 0); g.fill();
            return c;
        });
    },
    flare() { return this.memo('flare', () => this.dot(64, g => this.glow(g, 32, [[0, this.C().sun], [0.25, this.A(this.C().glow, 0.85)], [0.6, this.A(this.C().heat.core, 0.25)], [1, this.A(this.C().heat.core, 0)]]), 1)); },
    // Ударная волна: кольцо пыли.
    ring() { return this.memo('ring', () => this.dot(128, g => this.glow(g, 64, [[0, this.A(this.C().sun, 0)], [0.62, this.A(this.C().sun, 0)], [0.82, this.A(this.C().sun, 0.85)], [0.9, this.A(this.C().board.hi, 0.5)], [1, this.A(this.C().board.hi, 0)]]), 1.5)); },
    knob() {
        return this.memo('knob', () => this.dot(18, g => { const B = this.C().brass, q = g.createRadialGradient(-2, -2.5, 0.5, 0, 0, 7); q.addColorStop(0, this.C().sun); q.addColorStop(0.3, B.hi); q.addColorStop(0.7, B[500]); q.addColorStop(1, B.lo); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 6.6, 0, 7); g.fill(); }));
    },

    // ================= ПРОДУКТ =================
    // Клочья, ломтики, кусочки и сок. Картинки берутся готовые, из нарезки;
    // грузятся как Image — свой холст на каждую стоил бы вдвое.
    img(url) { return this.memo('img-' + url, () => { const i = new Image(); i.src = url; return i; }); },
    food(key) {
        const KC = KitchenCutPaint, FP = KitchenFoodPaint, of = (kind, v) => { KC.image(kind, key, v); return { img: this.img(KC.cache[kind + ':' + key + ':' + v]), box: KC[kind.toUpperCase()] }; };
        return this.memo('food-' + key, () => ({ whole: this.img(FP.url(key)), slices: [of('slice', 0), of('slice', 1)], chunks: [0, 1, 2].map(v => of('chunk', v)), juice: this.juice(key), splat: [0, 1].map(v => this.splat(key, v)) }));
    },
    // Рваные клочья целого продукта; картинка должна быть уже загружена.
    torn(key, x, y, s) {
        return this.memo('torn-' + key, () => {
            const im = this.food(key).whole, B = KitchenFoodPaint.BOX, P = KitchenCutPaint.profile(key), J = KitchenCutPaint.spray(key), rng = KitchenRoomPaint.rng(key.length * 7);
            if (!im.complete || !im.naturalWidth) { delete this.cache['torn-' + key]; return []; }
            const c = (J.drop[1] || J.bit[1] || J.bit[0]), top = P.col((P.xL + P.end) / 2).t;
            return this.grid((u, v) => [x + (P.xL - 4 + (P.end - P.xL + 8) * u) * s, y + (top - 6 + (KITCHEN_ART.FOOD_SOLE - top + 10) * v) * s], { rows: [0, 0.5, 1], cols: 3, amp: 0.07, wave: 0.07 }, rng)
                .map(q => this.shard(g => g.drawImage(im, x + B.x * s, y + B.y * s, B.w * s, B.h * s), q.poly, { thick: 6, side: [c, this.mix(c, this.C().shadow, 0.45)], rim: this.mix(c, this.C().sun, 0.35) }));
        });
    },
    juice(key) {
        const J = KitchenCutPaint.spray(key), col = J.drop.concat(J.bit);
        return col.slice(0, 4).map((c, i) => this.dot(16, g => {
            if (J.leaf) { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 7, 3.4, 0.3, 0, 7); g.fill(); g.strokeStyle = this.mix(c, this.C().sun, 0.4); g.lineWidth = 0.9; g.beginPath(); g.moveTo(-6, -2); g.lineTo(6, 2); g.stroke(); return; }
            g.fillStyle = c; g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(0, -4.6, 4, -3.6); g.arc(3, 0, 3.7, -1.3, 1.3); g.quadraticCurveTo(0, 4.6, -7, 0); g.fill();
            g.fillStyle = this.A(this.C().frame.hi, 0.75); g.beginPath(); g.ellipse(3.6, -1.4, 1.5, 0.9, -0.4, 0, 7); g.fill();
        }));
    },
    // Клякса на стекле камеры: лужица с лучами и потёками, с бликом.
    splat(key, v) {
        const J = KitchenCutPaint.spray(key), c = J.drop[0] || J.bit[0], c2 = J.bit[0], rng = KitchenRoomPaint.rng(key.length * 11 + v * 5);
        return this.dot(110, g => {
            const blob = (x, y, r, k) => { g.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.283, q = r * (1 + (i % 18 ? (rng() - 0.5) * k : 0)); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
            g.globalAlpha = 0.86;
            if (J.leaf || J.ice) { for (let i = 0; i < 16; i++) { g.save(); g.translate((rng() - 0.5) * 80, (rng() - 0.5) * 80); g.rotate(rng() * 6); g.fillStyle = J.bit[i % J.bit.length]; g.beginPath(); g.ellipse(0, 0, 5 + rng() * 6, 2.5 + rng() * 2.5, 0, 0, 7); g.fill(); g.restore(); } return; }
            g.fillStyle = c; blob(0, -6, 17, 0.35);
            for (let i = 0; i < 13; i++) { const a = rng() * 6.283, d = 20 + rng() * 26, r = 1.6 + rng() * 4.6; blob(Math.cos(a) * d, Math.sin(a) * d - 6, r, 0.2); if (i % 2) { g.lineWidth = r * 0.7; g.strokeStyle = c; g.beginPath(); g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12 - 6); g.lineTo(Math.cos(a) * d, Math.sin(a) * d - 6); g.stroke(); } }
            [[-7, 26], [5, 38], [12, 20]].forEach(([x, l]) => { g.lineWidth = 3.4; g.strokeStyle = c; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, l - 8); g.stroke(); blob(x, l - 7, 2.9, 0.1); });
            g.fillStyle = c2; for (let i = 0; i < 6; i++) blob((rng() - 0.5) * 26, (rng() - 0.5) * 24 - 6, 1.6 + rng() * 2, 0.4);
            g.fillStyle = this.A(this.C().frame.hi, 0.6); g.beginPath(); g.ellipse(-6, -13, 6, 2.6, -0.5, 0, 7); g.fill();
        }, 1.5);
    },

    // ================= ПИЛА =================
    // На разгроме пила живёт на холсте, а не в svg: три десятка живых путей
    // цепи перекрашивали бы всю кухню каждый кадр. Четыре кадра цепи на шаг
    // зуба — и она бежит. Ещё четыре — на полном ходу: цепь смазана (две фазы
    // внахлёст), и рисовать её вторым проходом в кадре не надо.
    sawFrames() {
        return this.memo('saw', () => {
            const KP = KitchenKnifePaint, i = KP.LIST.findIndex(k => k.saw), S = KP.SAW, B = KP.at(i).box;
            const body = this.canvas(B, 2.5); KP.at(i).draw.call(KP, body.g);
            const chain = (g, at, k) => KP.chainParts().forEach(([n, d, fill, stroke, w, dash]) => {
                const P = new Path2D(n === 'teeth' ? KP.sawTeeth(at) : d);
                g.globalAlpha = k; g.lineCap = 'butt'; g.setLineDash(dash || []); g.lineDashOffset = -at;
                if (fill) { g.fillStyle = fill; g.fill(P); }
                g.strokeStyle = stroke; g.lineWidth = w; g.stroke(P);
            });
            return [0, 1, 2, 3, 4, 5, 6, 7].map(f => {
                const { c, g } = this.canvas(B, 2.5), at = f % 4 * S.gap / 4;
                g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(body.c, 0, 0); g.restore();
                chain(g, at, 1);
                if (f > 3) { chain(g, at + S.gap / 2, 0.45); chain(g, at + S.gap / 4, 0.25); }
                g.globalAlpha = 1; g.setLineDash([]); g.lineCap = 'round'; g.translate(S.cord.x, S.cord.y); KP.paintGrip(g);
                return c;
            });
        });
    },

    // ---------- ПРОГРЕВ ----------
    // Сотня картинок по одной, чтобы въезд пилы не дёрнулся. Не успели —
    // недостающее дорисуется на месте (memo), но это уже рывок.
    jobs(keys, bg) {
        const J = [() => this.sawFrames(), () => this.boardShards(), () => this.stub(), () => this.stubSvg()];
        ['board', 'table', 'cab', 'tile'].forEach(m => J.push(() => this.chips(m)));
        ['dust', 'smoke', 'lime'].forEach(m => J.push(() => this.puffs(m)));
        J.push(() => { this.curls(); this.spark(); this.flare(); this.ring(); this.knob(); });
        keys.forEach(k => J.push(() => this.food(k)));
        Object.keys(this.PARTS).forEach(n => J.push(() => this.bgShards(n, bg())));
        J.push(() => this.behind(bg().width / 390), () => this.fallen(bg().width / 390));
        return J;
    },
    warm(keys, bg) {
        clearTimeout(this._w);
        const J = this.jobs(keys, bg), step = () => { const j = J.shift(); if (!j) return; j(); this._w = setTimeout(step, 24); };
        this._w = setTimeout(step, 60);
    },
    // Ушли с кухни — картинки в ноль: в других играх кухня не должна держать
    // лишние мегабайты (план 23, разд. 0). Остаются две готовые доски — это
    // короткие адреса, а не холсты.
    drop() {
        clearTimeout(this._w);
        Object.keys(this.cache).forEach(k => { if (!/^(stub-svg|long-)/.test(k)) delete this.cache[k]; });
    }
};

if (typeof window !== 'undefined') window.KitchenWreckPaint = KitchenWreckPaint;
