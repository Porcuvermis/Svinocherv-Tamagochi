// ================= КУХНЯ: ОТРЕЗАННАЯ СВИНАЯ ГОЛОВА =================
// Висит над аркой холодильника из плоти. Игрок: «сверху вместо черепа кабана —
// голову свиньи отрезанную, сочащуюся, чтобы у неё из глаз тоже червяки
// ползли». Глазницы, ноздри и распоротая щека здесь ПУСТЫЕ: червей в них
// сажает живой слой (kitchen-fridge-worms.js), места — FLESH_HEAD.
//
// Рисуется в своих единицах вокруг переносицы: морда ±50 по ширине, −48…42 по
// высоте. Свет — справа сверху, как на всей кухне (там окно).
//
// Продолжение KitchenRoomPaint; кисть — kitchen-fridge-flesh.js.
Object.assign(KitchenRoomPaint, {
    FLESH_HEAD: { y: 2.255, k: 0.00325, rot: -0.07, eyes: [[-21.5, -13], [21, -13.5]], nose: [[-7.4, 19], [7.4, 19]], gash: [-33, 24] },

    // Точка головы в единицах сцены.
    fleshHeadAt(p, z) {
        const H = this.FLESH_HEAD, G = this.fleshDim(), o = this.P([G.cx, H.y, z || G.zp]), k = this.rz(H.k, z || G.zp), c = Math.cos(H.rot), s = Math.sin(H.rot);
        return { x: o.x + (p[0] * c - p[1] * s) * k, y: o.y + (p[0] * s + p[1] * c) * k, k };
    },

    // Замкнутый гладкий контур через точки.
    blobPath(P) {
        const c = this.ctx, n = P.length, at = i => P[(i + n) % n]; c.beginPath(); c.moveTo(P[0][0], P[0][1]);
        for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2); c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); }
        c.closePath();
    },
    // Плавная линия (складка, вена) с тонкими концами: заливкой, а не штрихом.
    crease(P, w, col, al) {
        const c = this.ctx, A = [], B = [], n = P.length, L = this.fleshLine(P.map(p => [p[0], p[1], 0]), 4), m = L.length;
        for (let i = 0; i < m; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = w * Math.sin(Math.PI * Math.min(1, (i + 0.4) / m)) * 0.5, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; A.push([L[i][0] + nx * r, L[i][1] + ny * r]); B.unshift([L[i][0] - nx * r, L[i][1] - ny * r]); }
        c.beginPath(); A.concat(B).forEach((p, i) => { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fillStyle = this.A(col, al); c.fill();
    },

    fleshHead(F, z) {
        const H = this.FLESH_HEAD, O = this.C.fridge, c = this.ctx, o = this.fleshHeadAt([0, 0], z), S = O.skin, SN = O.snout, k0 = this.k, r = this.rng(31);
        // Тень головы на нише.
        this.fleshGlow(o.x - 4, o.y + 10, 74 * o.k, 78 * o.k, O.night, 0.85);
        c.save(); c.translate(o.x, o.y); c.rotate(H.rot); c.scale(o.k, o.k); this.k = k0 * o.k;
        const E = m => this.tones(m, 3).edge, fill = (P, st, col, w) => { this.blobPath(P); if (w) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); } c.fillStyle = st; c.fill(); };
        const lin = (x0, y0, x1, y1, s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach(q => g.addColorStop(q[0], q[1])); return g; };
        const inside = (P, draw) => { c.save(); this.blobPath(P); c.clip(); draw(); c.restore(); };
        const fold = (P, w, m, al) => { this.crease(P, w, m.deep, 0.62 * (al || 1)); this.crease(P.map(p => [p[0] + w * 0.25, p[1] + w * 0.85]), w * 0.9, m.hi, 0.5 * (al || 1)); };
        const run = (x, y, l, w, s) => this.fleshRun(x, y, l, w, s);

        // ---------- срез шеи: мясо, жир, лохмотья ----------
        const neck = [[-38, 6], [-45, 22], [-43, 36], [-39, 51], [-32, 45], [-27, 59], [-20, 50], [-13, 63], [-6, 54], [2, 63], [9, 53], [16, 66], [23, 51], [30, 57], [37, 43], [44, 29], [42, 8], [0, -4]];
        fill(neck, lin(30, 20, -20, 66, [[0, O.meat[500]], [0.5, O.meat.lo], [1, O.meat.deep]]), E(O.meat), 2.4);
        inside(neck, () => {
            for (let i = 0; i < 24; i++) { const x = -44 + i * 3.8; this.crease([[x, 26], [x + 2 * Math.sin(i), 42], [x + 3 * Math.sin(i * 2.1), 64]], 1.6, i % 3 ? O.meat.deep : O.meat.hi, 0.5); }
            for (let i = 0; i < 12; i++) this.crease([[-44 + i * 7.6, 42 + 5 * Math.sin(i * 1.9)], [-40 + i * 7.6, 45 + 5 * Math.sin(i * 1.9)], [-36 + i * 7.6, 43 + 5 * Math.sin(i * 2.3)]], 2.8, O.fat[500], 0.75);
            this.fleshGlow(0, 30, 48, 20, O.night, 0.75);
        });

        // ---------- уши: левое торчит, правое перебито и свисает ----------
        const earL = [[-13, -41], [-25, -56], [-41, -67], [-58, -72], [-75, -70], [-70, -59], [-71, -52], [-63, -45], [-58, -33], [-48, -22], [-33, -14]];
        const inL = [[-24, -34], [-34, -50], [-50, -61], [-67, -65], [-60, -51], [-51, -36], [-39, -24]];
        fill(earL, lin(-20, -64, -52, -22, [[0, S.hi], [0.5, S[500]], [1, S.lo]]), E(S), 2.2);
        fill(inL, lin(-60, -62, -32, -28, [[0, SN[500]], [0.5, SN.lo], [1, SN.deep]]));
        inside(earL, () => { [[-30, -34, -60, -60], [-35, -30, -61, -54], [-29, -40, -54, -62], [-39, -26, -58, -46]].forEach((q, i) => fold([[q[0], q[1]], [(q[0] + q[2]) / 2 - 1.5, (q[1] + q[3]) / 2 - 1.5], [q[2], q[3]]], 1.3, SN, 0.6)); this.fleshGlow(-24, -26, 20, 16, O.night, 0.6); this.fleshGlow(-73, -68, 13, 8, O.bruise, 0.75); this.fleshGlow(-66, -50, 8, 7, O.blood.lo, 0.7); });
        const earR = [[13, -42], [26, -56], [42, -60], [57, -52], [67, -35], [71, -14], [69, 6], [63, 21], [57, 14], [55, 3], [49, 6], [47, -7], [40, -14], [32, -17]];
        fill(earR, lin(52, -58, 44, 14, [[0, S.hi], [0.35, S[500]], [1, S.lo]]), E(S), 2.2);
        inside(earR, () => { [[[27, -46], [42, -46], [54, -32], [61, -8]], [[26, -36], [39, -36], [49, -20], [54, -4]], [[58, -44], [66, -20], [66, 2]]].forEach(P => fold(P, 1.8, S)); this.fleshGlow(62, 16, 13, 15, O.blood.lo, 0.7); this.fleshGlow(36, -22, 18, 12, O.night, 0.45); this.fleshGlow(48, -34, 14, 9, O.bruise, 0.35); });
        run(-64, -46, 13, 1.2, 5); run(62, 18, 17, 1.6, 6); run(57, 13, 9, 1.1, 7);

        // ---------- морда ----------
        const face = [[0, -48], [14, -47], [24, -40], [31, -28], [35, -14], [41, 0], [48, 14], [49, 27], [42, 37], [30, 41], [16, 42], [0, 43], [-16, 42], [-31, 42], [-44, 38], [-51, 27], [-49, 13], [-41, 0], [-35, -14], [-31, -28], [-24, -40], [-14, -47]];
        this.fleshGlow(-4, 20, 60, 44, O.night, 0.5);
        const g = c.createRadialGradient(16, -26, 4, 4, 2, 66); [[0, S.hi], [0.38, this.mix(S.hi, S[500], 0.65)], [0.68, S[500]], [0.9, S.lo], [1, this.mix(S.lo, S.deep, 0.4)]].forEach(s => g.addColorStop(s[0], s[1]));
        fill(face, g, E(S), 2.4);
        inside(face, () => {
            // Лепка: щёки и лоб вперёд, под скулами и у носа — провалы.
            [[36, 16, 15, 17, 0.55], [-36, 18, 15, 17, 0.4], [6, -36, 18, 9, 0.5], [2, -8, 7, 16, 0.4]].forEach(q => this.fleshGlow(q[0], q[1], q[2], q[3], S.hi, q[4]));
            [[-19, 6, 7, 18, 0.55], [20, 6, 6, 17, 0.42], [-48, 26, 14, 24, 0.55], [-30, -34, 13, 22, 0.35], [0, 42, 48, 10, 0.7]].forEach(q => this.fleshGlow(q[0], q[1], q[2], q[3], S.deep, q[4]));
            // Трупная синева и кровоподтёки.
            [[-38, 28, 14, 9, 0.5], [33, 33, 15, 8, 0.45], [-9, -42, 13, 6, 0.45], [40, 6, 8, 12, 0.4], [9, -22, 7, 6, 0.3]].forEach(q => this.fleshGlow(q[0], q[1], q[2], q[3], O.bruise, q[4]));
            H.eyes.forEach(e => { this.fleshGlow(e[0], e[1] + 1, 19, 14, O.bruise, 0.75); this.fleshGlow(e[0], e[1] + 3, 14, 12, O.blood.lo, 0.75); this.fleshGlow(e[0], e[1] + 22, 8, 22, O.blood[500], 0.35); });
            // Складки: лоб, переносица, надбровья, под глазами, щёки.
            [[-12, -40, 11, -41.5], [-16, -34.5, 15, -36], [-12, -29.5, 11, -30.5]].forEach(([a, b, x, y], i) => fold([[a, b], [a * 0.4, b + 2.4], [x * 0.4, y + 1.2 + i % 2], [x, y]], 1.7, S));
            [[-2.4, -27, -4, -14], [3, -27, 3.6, -15]].forEach(([a, b, x, y]) => fold([[a, b], [x * 1.3, (b + y) / 2], [x, y]], 1.3, S, 0.8));
            [-1, 1].forEach(s => {
                [[33, -5, 23, 1.5, 12, 0], [36, -1, 25, 7, 14, 5], [38, 5, 28, 12, 18, 10.5], [38, 11, 31, 16.5, 23, 16]].forEach(q => fold([[s * q[0], q[1]], [s * q[2], q[3]], [s * q[4], q[5]]], 1.6, S, 0.9));
                [[34, -20, 29, -24, 18, -25], [31, -27, 25, -29.5, 14, -29]].forEach(q => fold([[s * q[0], q[1]], [s * q[2], q[3]], [s * q[4], q[5]]], 1.7, S));
                [[45, 9, 46.5, 22, 38, 35], [40, 15, 40.5, 26, 32, 36]].forEach(q => fold([[s * q[0], q[1]], [s * q[2], q[3]], [s * q[4], q[5]]], 1.4, S, 0.75));
            });
            // Грязь и брызги.
            for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = Math.sqrt(r()), n = i % 3, x = [-8, -40, 38][n] + Math.cos(a) * d * [15, 9, 10][n], y = [-42, 10, 24][n] + Math.sin(a) * d * [5, 14, 14][n], q = 0.3 + r() * r() * 1.3; c.beginPath(); c.ellipse(x, y, q * 1.3, q, a, 0, 7); c.fillStyle = this.A(i % 4 ? O.grime : O.blood.lo, 0.55); c.fill(); }
        });

        // ---------- распоротая щека: жир по краю, мышца, зубы насквозь ----------
        const gash = [[-47, 12], [-41, 13.5], [-37, 9.5], [-30, 15], [-24, 17], [-20, 25], [-16, 33], [-23, 33], [-28, 36], [-35, 31], [-42, 31], [-45, 22]], lip = gash.map(([x, y], i) => [-32 + (x + 32) * (1.1 + 0.05 * (i % 3)), 23 + (y - 23) * (1.1 + 0.07 * ((i + 1) % 3))]);
        fill(lip, lin(-24, 10, -40, 36, [[0, O.fat[500]], [0.4, O.cup.hi], [1, O.cup.lo]]), E(O.meat), 1.2);
        fill(gash, lin(-24, 12, -40, 34, [[0, O.meat[500]], [0.6, O.meat.lo], [1, O.meat.deep]]), O.blood.deep, 1.1);
        inside(gash, () => { for (let i = 0; i < 9; i++) this.crease([[-48, 11 + i * 2.8], [-33, 13 + i * 2.6], [-17, 21 + i * 2.1]], 1.2, i % 2 ? O.meat.hi : O.meat.deep, 0.6); this.fleshGlow(-34, 22, 11, 7, O.night, 0.9); });
        [[-39.5, 21.5, 0.1], [-35.4, 21.8, 0.05], [-31.4, 23.4, 0], [-27.6, 26, -0.1]].forEach(([x, y, a]) => { c.save(); c.translate(x, y); c.rotate(a); this.blobPath([[-1.7, -3], [1.7, -3], [1.9, 1], [0.7, 3.4], [-0.8, 3.3], [-1.9, 1]]); c.fillStyle = lin(1, -3, -1, 3, [[0, O.bone.hi], [0.6, O.bone[500]], [1, O.bone.lo]]); c.strokeStyle = O.blood.deep; c.lineWidth = 0.7; c.stroke(); c.fill(); c.restore(); });
        [[-44, 16, -22, 31], [-39, 13, -35, 33]].forEach((q, i) => this.fleshTube(this.fleshLine([[q[0], q[1], 0.9], [(q[0] + q[2]) / 2 + 1, (q[1] + q[3]) / 2 - 1.5, 0.45], [q[2], q[3], 0.9]], 5).map(p => ({ x: p[0], y: p[1], r: p[2] })), O.cup, { wet: 0.8, n: 3 }));
        run(-36, 33, 24, 1.7, 21); run(-28, 34, 12, 1.2, 22); run(-43, 27, 16, 1.2, 23);

        // ---------- пустые глазницы ----------
        H.eyes.forEach((e, j) => {
            const s = j ? 1 : -1, q = (rx, ry, sd) => { const w = this.rng(sd), P = []; for (let i = 0; i < 14; i++) { const t = i / 14 * 6.283, k = 1 + (w() - 0.5) * 0.2; P.push([e[0] + Math.cos(t) * rx * k, e[1] + Math.sin(t) * ry * k + s * -Math.cos(t) * 1.2]); } return P; };
            const rim = q(11, 8.4, 3 + j), pit = q(8.6, 6.2, 8 + j);
            fill(rim, lin(e[0] + 6, e[1] - 8, e[0] - 5, e[1] + 8, [[0, O.cup.hi], [0.45, O.cup[500]], [1, O.cup.lo]]), E(O.meat), 1.3);
            fill(pit, c.createRadialGradient ? (() => { const v = c.createRadialGradient(e[0] - 2, e[1] - 2, 1, e[0], e[1], 9); v.addColorStop(0, O.night); v.addColorStop(0.55, O.dark); v.addColorStop(1, O.blood.lo); return v; })() : O.night, O.blood.deep, 1);
            // Обрывки века и мокрый край снизу.
            [[-7 + j, -4.6, 0.9], [j ? 5 : 2.4, -6, 1.3]].forEach(([x, y, w], i) => this.fleshTube([[x - 1.4, y - 1, 1.9 * w], [x, y + 0.5, 1.7 * w], [x + 0.9, y + 1.9, 1.1 * w], [x + 1.6, y + 3, 0.4]].map(p => ({ x: e[0] + p[0], y: e[1] + p[1], r: p[2] })), O.cup, { n: 3 }));
            this.crease([[e[0] - 6, e[1] + 5], [e[0], e[1] + 6.8], [e[0] + 6, e[1] + 4.6]], 1.1, O.wet, 0.8);
        });
        [[-27, -8, 36, 1.5], [-22.5, -6.8, 47, 2.2], [-17.6, -7.6, 24, 1.4], [15.8, -8, 28, 1.5], [20.6, -7, 49, 2.3], [26, -8.2, 27, 1.6]].forEach((q, i) => run(q[0], q[1], q[2], q[3], i + 60));

        // ---------- пасть: челюсть, язык, зубы ----------
        const jaw = [[-23, 27], [-25, 38], [-20, 48], [-9, 53], [2, 54], [14, 52], [22, 45], [25, 35], [23, 26], [0, 22]];
        fill(jaw, lin(14, 26, -8, 54, [[0, S[500]], [0.55, S.lo], [1, S.deep]]), E(S), 2);
        inside(jaw, () => { fold([[-18, 47], [0, 50.5], [17, 45.5]], 1.4, S); this.fleshGlow(0, 34, 24, 12, O.night, 0.8); this.fleshGlow(-14, 48, 10, 6, O.blood.lo, 0.7); });
        const maw = [[-20, 24], [-19.5, 34], [-11, 41.5], [0, 43], [11, 41.5], [19.5, 33], [20, 24], [0, 20]];
        fill(maw, O.night, O.cup.lo, 2.6);
        const tooth = (x, y, w, h, a) => { c.save(); c.translate(x, y); c.rotate(a); this.blobPath([[-w, h * 0.6], [-w * 0.95, -h * 0.4], [-w * 0.3, -h], [w * 0.4, -h * 0.95], [w * 0.95, -h * 0.3], [w, h * 0.6]]); c.strokeStyle = O.blood.deep; c.lineWidth = 0.8; c.stroke(); c.fillStyle = lin(w, -h, -w, h, [[0, O.bone.hi], [0.55, O.bone[500]], [1, O.bone.lo]]); c.fill(); c.restore(); };
        [[-16, 35.6, 1.7, 5, -0.35], [-12.2, 38.6, 1.7, 3.4, -0.2], [-8.4, 40.2, 1.6, 3.1, -0.1], [-4.8, 41, 1.5, 3, 0], [13, 38, 1.7, 3.4, 0.2], [16.4, 35.2, 1.7, 5.2, 0.35]].forEach(q => tooth(...q));
        const tng = this.fleshLine([[-1, 30, 5.4], [2, 39, 7.2], [6, 49, 7.8], [9.5, 60, 7], [11, 68, 5.2], [11.4, 74, 2.4]], 6);
        this.fleshTube(tng.map(p => ({ x: p[0] - 1.6, y: p[1] + 1.6, r: p[2] * 1.04 })), { hi: O.night, 500: O.night, lo: O.night, deep: O.night }, { n: 3, edge: 0 });
        this.fleshTube(tng.map(p => ({ x: p[0], y: p[1], r: p[2] })), O.tongue, { wet: 0.9, seed: 3 });
        fold([[0.4, 34], [3.4, 46], [7.6, 58], [10.6, 69]], 2, O.tongue);
        c.fillStyle = this.A(O.tongue.hi, 0.55); for (let i = 0; i < 34; i++) { const t = r(), x = 0 + t * 10 + (r() - 0.5) * 9 * (1 - t * 0.3), y = 36 + t * 32; c.beginPath(); c.arc(x, y, 0.42, 0, 7); c.fill(); }
        run(14, 66, 12, 1.4, 81); run(-9, 51, 18, 1.6, 82); run(18, 48, 20, 1.4, 83);

        // ---------- рыло ----------
        const muz = [[0, -8], [12, -6], [19, 3], [23, 16], [17, 28], [0, 30], [-17, 28], [-23, 16], [-19, 3], [-12, -6]];
        this.fleshGlow(-3, 18, 28, 20, O.night, 0.45);
        const mg = c.createRadialGradient(8, 0, 2, 0, 12, 28); [[0, S.hi], [0.5, S[500]], [1, S.lo]].forEach(s => mg.addColorStop(s[0], s[1])); fill(muz, mg);
        inside(muz, () => [[-14, -2, 14, -3], [-17, 2.5, 17, 1.5]].forEach(q => fold([[q[0], q[1]], [q[0] * 0.4, q[1] + 2.6], [q[2] * 0.4, q[3] + 2.6], [q[2], q[3]]], 1.7, S)));
        const disc = [[0, 5], [10, 6], [17.5, 11], [20.8, 19], [17.8, 27.5], [9.5, 31.5], [0, 32], [-9.5, 31.5], [-17.8, 27.5], [-20.8, 19], [-17.5, 11], [-10, 6]];
        const dg = c.createRadialGradient(7, 10, 2, 1, 18, 23); [[0, SN.hi], [0.5, SN[500]], [0.92, SN.lo], [1, this.mix(SN.lo, SN.deep, 0.4)]].forEach(s => dg.addColorStop(s[0], s[1])); fill(disc, dg, E(SN), 1.8);
        inside(disc, () => {
            this.fleshGlow(0, 19, 15, 9, SN.lo, 0.5); this.fleshGlow(0, 32, 19, 6, O.blood.lo, 0.75); this.fleshGlow(-13, 10, 8, 4, O.bruise, 0.45);
            fold([[0, 10], [0.4, 17], [-0.2, 26]], 1.3, SN, 0.8);
            c.fillStyle = this.A(SN.deep, 0.4); for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = Math.sqrt(r()); c.beginPath(); c.arc(Math.cos(a) * d * 17, 19 + Math.sin(a) * d * 11, 0.34, 0, 7); c.fill(); }
        });
        this.crease([[4, 8.4], [11, 9.6], [16.4, 14]], 1.8, O.wet, 0.8); this.crease([[-14, 27.6], [-7, 30], [0, 30.6]], 1, O.wet, 0.5);
        H.nose.forEach((n, i) => { const s = i ? 1 : -1, P = q => [[0, -5.4], [3, -3.6], [3.9, 0.6], [2.4, 4.6], [-0.6, 5.2], [-3, 3], [-3.7, -1], [-2.4, -4.4]].map(p => [n[0] + (p[0] * q + p[1] * 0.16 * s), n[1] + p[1] * q]); fill(P(1.3), lin(n[0] + 3, n[1] - 5, n[0] - 3, n[1] + 6, [[0, SN.hi], [1, SN.lo]])); fill(P(1), O.night, O.blood.deep, 0.9); });
        run(-8, 22, 17, 1.7, 91); run(-5.4, 23, 8, 1.1, 92); run(8, 22.5, 27, 1.9, 93); run(10.4, 22, 11, 1.1, 94);

        // Щетина — редкая, по росту шерсти.
        const q = this.rng(7); c.lineWidth = 0.32;
        for (let i = 0; i < 170; i++) {
            const a = q() * 6.283, d = 0.5 + q() * 0.55, x = Math.cos(a) * 45 * d, y = -3 + Math.sin(a) * 44 * d;
            if (Math.abs(x) < 24 && y > -8 || Math.hypot(Math.abs(x) - 21, y + 13) < 13 || (x < -16 && y > 6 && y < 40)) continue;
            const b = Math.atan2(y + 22, x) + (q() - 0.5) * 0.6, l = 2 + q() * 3.4; c.strokeStyle = this.A(q() < 0.5 ? S.hi : S.deep, 0.6); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(b) * l * 0.6, y + Math.sin(b) * l * 0.6, x + Math.cos(b) * l, y + Math.sin(b) * l + 1); c.stroke();
        }
        [[-28, 55, 16, 1.7], [-12, 60, 12, 1.9], [16, 63, 13, 1.7], [31, 54, 14, 1.4], [-40, 49, 10, 1.2]].forEach((v, i) => run(v[0], v[1], v[2], v[3], i + 101));
        this.k = k0; c.restore();
    }
});
