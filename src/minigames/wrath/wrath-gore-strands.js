// ================= ГНЕВ: ВОЛОКНА — КТО КУДА ТЯНЕТСЯ =================
// Хореография перехода (wrath-gore-veil.js); рисует wrath-gore-gl.js.
// Просьба игрока: плоть с разных концов тянется друг к другу, примагничивается
// и срастается в одну массу; на выходе её тянет в стороны, она растягивается на
// жилах и рвётся. Волокон много, у каждого свой план, скорость и повадка.
//
// ---------- ПАРА ----------
// Всё собрано из пар: два волокна с противоположных краёв (A и B) и место
// встречи M между ними. Одно число q ведёт пару к сращению:
//   0…0.72  тянутся рывками, шарят концами, к концу — всё спокойнее;
//   0.4…    тонкие нити с концов перекидываются на другую сторону и цепляются;
//   0.72…   нити дёрнули — концы примагнитились (рывок с ускорением);
//   0.84…1  срослись: узел вздулся, волокно натянулось и потолстело.
// Разрыв — не то же самое задом наперёд: пару растягивает, середина худеет, между
// концами остаются нити, лопаются по одной, и с последней оба конца отлетают,
// хлестнув, под рамку.
//
// ---------- СЦЕПИЛОСЬ — ЗАМЕРЛО ----------
// Сросшееся не колеблется вовсе. Сначала оно дрожало струной, узел пружинил, и
// игрок увидел «сумасшедшее желе», будто физика не может разойтись с
// коллизиями. Колебание тут читается ошибкой счёта: всё, что схватилось,
// только плавно натягивается и наливается (проверка — test-wrath-gore.js).
//
// ---------- ПОРЯДОК СЛОЁВ ----------
// Срастается от глубины к глазам: подстилка и задний план, средний, передний,
// последней — кожа (wrath-gore-skin.js). Рвётся наоборот, с кожи.
//
// ---------- ПОВАДКИ ----------
//   мышца — толстая, ползёт рывками, по ней бегут утолщения;
//   кишка — медленная, извивается, натянутая остаётся дугой;
//   жила  — выстреливает через весь экран и вцепляется в тот край;
//   сосуд — тонкий, ищет дорогу зигзагом.
const GoreStrands = {
    // Доли: где пара держится, если ход остановился на нажатии (KNOCK).
    JOIN: 0.84, GRAB: 0.72,
    LAG: [0, 0.17, 0.32], END: [0.7, 0.85, 1],      // когда план начинает и к какой доле хода обязан срастись
    PEEL: [0.32, 0.19, 0.08],                       // и когда начинает рваться
    KIND: {
        muscle: { w: 56, n: 12, wig: 9,  k: 5, sp: 0.0055, curl: 0.10, keep: 0.34, surge: 0.05, bulge: 0.24, nf: 9, slow: 1 },
        gut:    { w: 50, n: 16, wig: 17, k: 7, sp: 0.0065, curl: 0.20, keep: 0.45, surge: 0.02, bulge: 0.16, nf: 6, slow: 1.12 },
        sinew:  { w: 34, n: 14, wig: 12, k: 9, sp: 0.010, curl: 0.12, keep: 0,    surge: 0,    bulge: 0,    nf: 3, slow: 0.7 },
        vein:   { w: 19, n: 18, wig: 20, k: 11, sp: 0.008, curl: 0.16, keep: 0.3,  surge: 0.03, bulge: 0,    nf: 2, slow: 0.9 }
    },

    pairs: null,
    build() {
        if (this.pairs) return this.pairs;
        const r = WrathGore.rng(23), A = GORE_ATLAS, L = this.pairs = [], j = k => (r() - 0.5) * 2 * k;
        // lvl — с какого нажатия пара срастается; m — доля пути A→B, где встреча.
        const add = (plane, kind, a, b, m, lvl, o) => {
            const K = this.KIND[kind], rows = A[kind], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
            const P = Object.assign({ plane, kind, K, a, b, m, lvl, m2: m, w: K.w * (0.86 + r() * 0.3), rowA: rows[r() * rows.length | 0], rowB: rows[r() * rows.length | 0],
                len, dx: dx / len, dy: dy / len, off: j(16), ph: r() * 6.28, phB: r() * 6.28, cA: r() < 0.5 ? -1 : 1, cB: r() < 0.5 ? -1 : 1, late: r(), slow: K.slow * (0.85 + r() * 0.4), tl: r(), split: 0.5 + j(0.12),
                gap: 80 + r() * 60, knot: A.knot[r() * A.knot.length | 0], ks: 0.62 + r() * 0.3, tint: [1, 1, 1], q: 0, from: 0, to: 0, t0: 0, dur: 1, tear: null, tj: -1e9 }, o);
            // Свет в картинке падает сверху слева: какой бок ленты считать верхним.
            P.flip = -P.dy * 0.42 + P.dx * 0.68 >= 0 ? 1 : -1;
            const t = 0.86 + r() * 0.2; P.tint = r() < 0.25 ? [t * 0.86, t * 0.8, t * 0.95] : [t, t * (0.92 + r() * 0.08), t * (0.92 + r() * 0.08)];
            // Нити: o1, o2 — где сидят по ширине концов; at — когда бросаются; brk — когда лопнут.
            P.fib = Array.from({ length: K.nf + (r() * 2 | 0) }, (_, i, n = K.nf) => ({ o1: j(0.42), o2: j(0.5), side: i % 2, at: 0.28 + r() * 0.26, sp: 0.12 + r() * 0.1, brk: 0.42 + 0.58 * (i + r()) / (n + 1), row: A.fiber[r() * 3 | 0], w: 5 + r() * 5, ph: r() * 6.28, deep: r() * 0.12 }));
            L.push(P);
        };
        const W = STAGE_W, H = STAGE_H;
        // Задний план: тёмные мышцы, сплошной ряд, и три длинных сверху донизу.
        for (let i = 0; i < 12; i++) { const y = 96 + i * 59; const k = (i % 2 ? 1 : -1) * (24 + r() * 52); add(0, i % 5 === 3 ? 'sinew' : 'muscle', [-8, y - k], [W + 8, y + k], 0.5 + j(0.2), i % 4 === 1 ? 2 : 1); }
        [[70, 300], [196, 470], [318, 390]].forEach(([x, y], i) => add(0, 'muscle', [x, 30], [x + j(50), H - 26], y / H + j(0.08), i === 1 ? 2 : 1));
        // Средний: мышцы и кишки от края до края, у углов — наискось.
        const mid = ['muscle', 'gut', 'muscle', 'muscle', 'sinew', 'muscle', 'gut', 'muscle', 'muscle', 'sinew', 'muscle', 'gut', 'muscle'];
        mid.forEach((k, i) => { const y = 104 + i * 53, t = j(62); add(1, k, [-6, y + t + j(12)], [W + 6, y - t + j(12)], 0.5 + j(0.24), [2, 3, 2, 1, 2, 3, 2, 3, 2, 2, 1, 2, 3][i]); });
        [[-4, 250, 120, 40, 2], [W + 4, 230, 262, 42, 3], [-4, 620, 130, H - 28, 3], [W + 4, 600, 270, H - 28, 2]].forEach(([x, y, x2, y2, l]) => add(1, 'muscle', [x, y], [x2, y2], 0.5 + j(0.1), l));
        // Передний: жилы и сосуды через весь экран, быстрые, вцепляются в другой край.
        [[-6, 150, W + 6, 330, 2], [W + 6, 190, -6, 420, 3], [-6, 520, W + 6, 380, 3], [W + 6, 560, -6, 700, 2], [96, 34, 300, H - 30, 3], [300, 34, 110, H - 30, 3], [-6, 330, W + 6, 610, 3], [W + 6, 690, -6, 560, 3]]
            .forEach(([x, y, x2, y2, l], i) => add(2, i % 3 === 2 ? 'vein' : 'sinew', [x, y + j(20)], [x2, y2 + j(20)], 0.9, l, { m2: 0.3 + r() * 0.4, gap: 14, w: (i % 3 === 2 ? 17 : 24) + r() * 10, ks: 0.4, whip: 1 }));
        [[-6, 440, W + 6, 250, 3], [W + 6, 470, -6, 640, 3]].forEach(([x, y, x2, y2, l]) => add(2, 'gut', [x, y], [x2, y2], 0.5 + j(0.12), l));
        // Стяжки: короткие жилки между соседними волокнами. Срослись концы —
        // мясо стягивается ещё и поперёк, и ряды перестают быть рядами.
        const M = L.filter(P => !P.whip && Math.abs(P.dx) > 0.7);
        this.ties = Array.from({ length: 34 }, () => {
            const P = M[r() * M.length | 0], y = (P.a[1] + P.b[1]) / 2, N = M.filter(Q => Q !== P && Math.abs((Q.a[1] + Q.b[1]) / 2 - y) < 96), u = 0.14 + r() * 0.72;
            return { P, Q: N[r() * N.length | 0], u, v: Math.max(0.1, Math.min(0.9, u + j(0.12))), late: r() * 130, brk: 0.15 + r() * 0.7, w: 5 + r() * 8, row: A.fiber[r() * 3 | 0], ph: r() * 6.28 };
        });
        return L;
    },

    // ---------- ХОД ВО ВРЕМЕНИ ----------
    ease: (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x),
    // Сращивать за total мс: goal — до какого q довести каждую пару.
    close(now, goal, total) {
        for (const P of this.build()) {
            if (P.tear) this.settle(P, now);
            P.from = P.q = this.at(P, now);
            P.to = Math.max(P.from, goal(P)); P.m = P.whip ? 0.9 : P.m;
            const p = P.plane, on = P.from > 0.05 ? 0.35 : 1;
            P.t0 = now + total * (this.LAG[p] * on + 0.13 * P.late * on);
            P.dur = Math.min(now + total * this.END[p] - P.t0, Math.max(90, total * 0.52 * P.slow * Math.max(0.4, P.to - P.from)));
        }
    },
    at(P, now) { return P.from + (P.to - P.from) * Math.max(0, Math.min(1, (now - P.t0) / P.dur)); },
    // Рвать: кто сросся — растянуть и порвать, кто тянулся — отпустить назад.
    // order — насколько планы рвутся по очереди: 1 — слой за слоем, 0 — разом.
    rip(now, total, order) {
        for (const P of this.build()) {
            if (P.tear) continue;
            P.q = this.at(P, now);
            const on = P.q >= this.JOIN;
            // Середина лопается первой, у краёв ещё держится; передние жилы — последними.
            const mid = Math.abs((P.a[1] + P.b[1]) / 2 - 422) / 422, t0 = now + total * (this.PEEL[P.plane] * order + 0.08 * mid + 0.07 * P.tl);
            P.tear = { on, t0, dur: Math.min(now + total - 20 - t0, total * (P.whip ? 0.56 : 0.44 + 0.14 * P.tl)), q: P.q, hold: P.whip ? 0.58 : 0.46, cut: 0 };
            if (P.whip && on) P.m = P.m2;
        }
    },
    // Порвано не до конца, а палец снова нажал: докуда концы успели отползти.
    settle(P, now) {
        const e = Math.max(0, Math.min(0.79, (P.e || 0) * (P.whip ? P.m2 / 0.9 : 1)));
        P.from = P.to = this.GRAB * (1 - (1 - e / 0.8) ** (1 / 1.8)); P.t0 = now; P.tear = null; P.tj = -1e9;
    },
    reset() { if (this.pairs) for (const P of this.pairs) { P.q = P.from = P.to = 0; P.tear = null; P.tj = -1e9; P.e = 0; if (P.whip) P.m = 0.9; } this.drops = []; },
    // Сразу всё сросшееся (картинки пришли, пока стоял запасной покров).
    full(now) { this.reset(); for (const P of this.build()) { P.from = P.to = 1; P.t0 = now; P.tj = now - 3000; } },

    // ---------- КАПЛИ ----------
    drops: [],
    drop(x, y, vx, vy, s, now) { if (this.drops.length < 90) this.drops.push({ x, y, vx, vy, s, t0: now, c: GORE_ATLAS.drop[Math.abs(vx) + Math.abs(vy) > 160 ? (s > 0.4 ? 1 : 0) : 2] }); },
    drawDrops(R, now) {
        this.drops = this.drops.filter(d => now - d.t0 < 620);
        for (const d of this.drops) {
            const t = Math.max(0, now - d.t0) / 1000, x = d.x + d.vx * t, vy = d.vy + 1700 * t, y = d.y + d.vy * t + 850 * t * t;
            if (y > STAGE_H + 40) continue;
            const a = d.c === GORE_ATLAS.drop[2] ? 0 : Math.atan2(vy, d.vx), k = d.s * Math.min(1, 2.6 - 4.2 * t);
            if (k > 0.08) this.stamp(R, d.c, x, y, Math.cos(a), Math.sin(a), k * 1.15, k * 0.9, 1);
        }
    },
    // Картинка с листа: середина в x, y, вдоль c, s, масштабы kx и ky.
    stamp(R, [ax, ay, w, h], x, y, c, s, kx, ky, l) {
        const p = (i, j) => { const u = (i - 0.5) * w * kx, v = (j - 0.5) * h * ky; return R.v(x + u * c - v * s, y + u * s + v * c, (ax + i * w) / STAGE_W, (ay + j * h) / STAGE_H, l, l, l, 1); };
        const a = p(0, 0), b = p(1, 0), d = p(0, 1), e = p(1, 1);
        R.t(a, b, d); R.t(b, e, d);
    },

    // ---------- ЛЕНТА ----------
    // Точки — в буфере X, Y (n+1 штук), ширины — в Z; картинка — полоса листа от u0
    // до u1 (доли длины полосы, 1 — рваный конец).
    X: new Float32Array(40), Y: new Float32Array(40), Z: new Float32Array(40),
    ribbon(R, n, row, u0, u1, flip, tint, l) {
        if (!R.room(2 * n + 2)) return;
        const { X, Y, Z } = this, A = GORE_ATLAS, v0 = row[0] / STAGE_H, v1 = (row[0] + row[1]) / STAGE_H;
        let p = -1, q = -1;
        for (let i = 0; i <= n; i++) {
            const a = i ? i - 1 : 0, b = i < n ? i + 1 : n, dx = X[b] - X[a], dy = Y[b] - Y[a], k = flip * Z[i] / 2 / (Math.hypot(dx, dy) || 1), nx = -dy * k, ny = dx * k;
            const u = (A.x0 + (A.x1 - A.x0) * (u0 + (u1 - u0) * i / n)) / STAGE_W;
            const c = R.v(X[i] - nx, Y[i] - ny, u, v0, tint[0] * l, tint[1] * l, tint[2] * l, 1), d = R.v(X[i] + nx, Y[i] + ny, u, v1, tint[0] * l, tint[1] * l, tint[2] * l, 1);
            if (i) { R.t(p, c, q); R.t(c, d, q); }
            p = c; q = d;
        }
    },

    // ---------- ПОЛОВИНА ПАРЫ ----------
    // side: 0 — от A, 1 — от B. e — докуда дотянулась (1 — до встречи), over — насколько
    // зашла за неё; S — форма: loose (провис), lash (хлёст), thin (худоба середины),
    // fat (полнота).
    half(R, P, side, e, over, S, now) {
        const K = P.K, B = side ? P.b : P.a, sg = side ? -1 : 1, dx = P.dx * sg, dy = P.dy * sg, L = P.len * (side ? 1 - P.m : P.m), reach = L * e + over;
        const tip = P['tip' + side] = P['tip' + side] || [0, 0];
        if (reach < 3) { tip[0] = B[0]; tip[1] = B[1]; return; }
        const nx = -P.dy, ny = P.dx, n = K.n, { X, Y, Z } = this, ph = side ? P.phB : P.ph, cr = (side ? P.cB : P.cA) * K.curl * L, t = now;
        // Встреча чуть в стороне от прямой: волокна не лежат по линейке.
        const off = P.off * Math.min(1, e), run = (t * 0.0011 + ph) % 1.6;
        for (let i = 0; i <= n; i++) {
            const s = i / n, bow = Math.sin(Math.PI * s);
            let o = off * s + cr * bow * (K.keep + (1 - K.keep) * S.loose) * (0.4 + 0.6 * e)
                + K.wig * S.loose * Math.pow(s, 1.3) * Math.sin(K.k * s - t * K.sp + ph)
                + S.lash * Math.pow(s, 1.4) * Math.sin(5.5 * s - S.lx * 4.5 + ph);
            const d = reach * s;
            X[i] = B[0] + dx * d + nx * o; Y[i] = B[1] + dy * d + ny * o;
            // Толщина: у основания раструб, к месту разрыва худеет, по мышце бежит ком.
            const f = (1 + 0.34 * (1 - s) ** 3) * (1 - S.thin * s * s) * (1 + K.bulge * S.loose * Math.exp(-(((s - run) / 0.13) ** 2)));
            Z[i] = P.w * S.fat * f;
        }
        tip[0] = X[n]; tip[1] = Y[n]; P['tw' + side] = Z[n];
        const span = Math.min(1, L / 300) * (0.4 + 0.6 * Math.min(1, e)), l = 1;
        this.ribbon(R, n, side ? P.rowB : P.rowA, 1 - span, 1, P.flip * sg, P.tint, l);
    },
    // Нить между концами: fe — докуда перекинулась, x — как давно лопнула (0 — цела).
    fiber(R, P, F, fe, x, w, now) {
        const a = F.side ? P.tip1 : P.tip0, b = F.side ? P.tip0 : P.tip1, wa = (F.side ? P.tw1 : P.tw0) || 20, wb = (F.side ? P.tw0 : P.tw1) || 20;
        const sg = F.side ? -1 : 1, nx = -P.dy, ny = P.dx, { X, Y, Z } = this, n = 7;
        const ax = a[0] + nx * F.o1 * wa - P.dx * sg * 9, ay = a[1] + ny * F.o1 * wa - P.dy * sg * 9, bx = b[0] + nx * F.o2 * wb + P.dx * sg * 9, by = b[1] + ny * F.o2 * wb + P.dy * sg * 9;
        const piece = (x0, y0, x1, y1, f, tail) => {
            for (let i = 0; i <= n; i++) {
                const s = i / n, k = s * f, o = (1 - Math.min(1, fe)) * 13 * s * Math.sin(6 * s - now * 0.007 + F.ph) + tail * s * s * Math.sin(4 * s + F.ph);
                X[i] = x0 + (x1 - x0) * k + nx * o; Y[i] = y0 + (y1 - y0) * k + ny * o;
                Z[i] = w * (1.5 - 0.9 * Math.sin(Math.PI * Math.min(1, s * (tail ? 0.5 : 1))));
            }
            this.ribbon(R, n, F.row, F.ph / 14, F.ph / 14 + 0.45, P.flip, P.tint, 1);
        };
        if (!x) { piece(ax, ay, bx, by, Math.min(1, fe), 0); return; }
        // Лопнула: обе половинки сворачиваются к своим концам.
        const k = (1 - x) ** 2, c = 0.35 + 0.3 * F.o1;
        if (k < 0.02) return;
        piece(ax, ay, bx, by, c * k, 16 * x); piece(bx, by, ax, ay, (1 - c) * k, -16 * x);
    },

    // Стяжка: перекинулась, держит, на разрыве лопается и сворачивается к своему.
    tie(R, K, now) {
        const { P, Q } = K, at = (Z, u) => [Z.a[0] + Z.dx * Z.len * u - Z.dy * Z.off, Z.a[1] + Z.dy * Z.len * u + Z.dx * Z.off];
        let f;
        if (P.tear || Q.tear) {
            const y = Math.max(...[P, Q].map(Z => Z.tear ? (now - Z.tear.t0) / (Z.tear.dur * Z.tear.hold) : 0));
            if (!P.tj || P.tj < 0 || !Q.tj || Q.tj < 0) return;
            f = 1 - Math.max(0, y - K.brk) / 0.3;
        } else {
            if (P.tj < 0 || Q.tj < 0) return;
            f = this.ease((now - Math.max(P.tj, Q.tj) - K.late) / 130);
        }
        if (f <= 0.02) return;
        const a = at(P, K.u), b = at(Q, K.v), n = 5, dx = b[0] - a[0], dy = b[1] - a[1], { X, Y, Z } = this;
        for (let i = 0; i <= n; i++) {
            const s = i / n, o = 7 * Math.sin(Math.PI * s + K.ph) * s * (1 - 0.5 * f), k = s * Math.min(1, f);
            X[i] = a[0] + dx * k + dy * o / 60; Y[i] = a[1] + dy * k - dx * o / 60;
            Z[i] = K.w * (1.7 - 1.05 * Math.sin(Math.PI * s));
        }
        this.ribbon(R, n, K.row, K.ph / 14, K.ph / 14 + 0.25, 1, P.tint, 1);
    },

    mass: 0,
    S: { loose: 0, lash: 0, lx: 0, thin: 0, fat: 1 },
    pose(R, P, now) {
        const S = this.S, T = P.tear, ease = this.ease;
        S.lash = S.lx = S.thin = 0; S.fat = 1; S.loose = 1;
        if (T && !T.on) {                       // не дотянулся — отпускает
            const x = Math.max(0, Math.min(1, (now - T.t0) / (T.dur * 0.7)));
            const e0 = this.reach(P, T.q); P.e = e0 * (1 - ease(x));
            S.fat = 0.62; S.lash = 14 * Math.sin(Math.PI * x); S.lx = x;
            if (P.e > 0.01) { this.half(R, P, 0, P.e, 0, S, now); this.half(R, P, 1, P.e, 0, S, now); }
            return;
        }
        if (T) { this.torn(R, P, T, now); return; }
        const q = P.q = this.at(P, now);
        if (q <= 0.001) return;
        const e = P.e = this.reach(P, q), tight = ease((q - this.JOIN) / (1 - this.JOIN));
        if (q >= this.JOIN && P.tj < 0) { P.tj = now; this.squeeze(P, now); }
        const tau = Math.max(0, now - P.tj) / 1000, on = q >= this.JOIN;
        // Шарит, пока далеко; к сцепке болтанка сходит на нет сама.
        S.loose = 1 - ease((q - 0.34) / (this.GRAB - 0.34));
        // Тонкое, пока тянется; срослось — наливается.
        S.fat = (0.5 + 0.16 * Math.min(1, q * 3)) + 0.4 * tight + (P.whip ? 0 : 0.42) * tight * this.mass;
        const over = (P.whip ? 16 : 26) * ease((q - this.GRAB) / 0.16);
        this.half(R, P, 0, e, over, S, now); this.half(R, P, 1, P.whip ? Math.min(1, e * 1.1) : e, over, S, now);
        if (q > 0.28 && q < 0.95) for (const F of P.fib) {
            const fe = (q - F.at) / F.sp;
            if (fe > 0) this.fiber(R, P, F, ease(fe), 0, F.w * (0.75 + 0.4 * Math.min(1, fe)), now);
        }
        if (on) {
            const k = P.ks * P.w / 56 * (1.15 + 0.3 * tight) * (1 - Math.exp(-11 * tau));
            this.knot(R, P, 1.1 * k, k);
        }
    },
    reach(P, q) {
        const x = Math.min(1, q / this.GRAB), s = P.K.surge;
        const e = 0.8 * (1 - (1 - x) ** 1.8) + s * Math.sin(x * 15.7) * x * (1 - x) * 2;
        return q <= this.GRAB ? e : 0.8 + 0.2 * Math.min(1, (q - this.GRAB) / (this.JOIN - this.GRAB)) ** 2.5;
    },
    knot(R, P, kx, ky) {
        const L = P.len * P.m;
        this.stamp(R, P.knot, P.a[0] + P.dx * L - P.dy * P.off, P.a[1] + P.dy * L + P.dx * P.off, P.dx * P.flip, P.dy * P.flip, kx, ky, P.tint[0]);
    },

    // ---------- РАЗРЫВ ----------
    torn(R, P, T, now) {
        const S = this.S, ease = this.ease, x = Math.max(0, Math.min(1, (now - T.t0) / T.dur)), h = T.hold;
        const LA = P.len * P.m, LB = P.len * (1 - P.m), over = (P.whip ? 16 : 26);
        S.loose = 0;
        if (x < h) {
            // Тянет: сперва еле-еле, потом всё быстрее.
            const y = x / h, g = P.gap * (0.16 * Math.min(1, y * 5) + 0.84 * y ** 2.2), full = 0.62 + (0.28 + (P.whip ? 0 : 0.42) * this.mass) * ease((T.q - this.JOIN) / (1 - this.JOIN));
            const ov = over * (1 - ease(y * 2.2));
            S.thin = 0.62 * ease(y); S.fat = full * (1 - 0.18 * y);
            const ea = 1 - g * P.split / LA, eb = 1 - g * (1 - P.split) / LB;
            P.e = Math.min(ea, eb);
            this.half(R, P, 0, ea, ov, S, now); this.half(R, P, 1, eb, ov, S, now);
            if (y > 0.12) this.fibers(R, P, T, y, now, 0);
            // Узел тянет вдоль, пока не лопнет сам.
            if (y < 0.62) { const k = P.ks * P.w / 56 * 1.4; this.knot(R, P, 1.1 * k * (1 + g / 46), k * (1 - ease(y / 0.62)) + 0.02); }
            return;
        }
        const y = (x - h) / (1 - h);
        if (!T.cut) { T.cut = 1; this.snap(P, now); }
        // Отпустило: концы улетают к своим краям и хлещут.
        const back = 1 - (1 - y) ** 3, g = P.gap;
        const ea = (1 - g * P.split / LA) * (1 - back), eb = (1 - g * (1 - P.split) / LB) * (1 - back);
        P.e = Math.min(ea, eb);
        S.thin = 0.62 * (1 - y); S.fat = 0.72 + 0.2 * y; S.lash = (P.whip ? 36 : 22) * Math.sin(Math.PI * Math.min(1, y * 1.25)); S.lx = y;
        this.half(R, P, 0, ea, 0, S, now); this.half(R, P, 1, eb, 0, S, now);
        this.fibers(R, P, T, 1, now, y);
    },
    fibers(R, P, T, y, now, after) {
        for (const F of P.fib) {
            const x = y < 1 ? (y - F.brk) / 0.2 : (1 - F.brk) / 0.2 + after * 2.4;
            if (x >= 1) continue;
            if (x > 0 && F.cut !== T) { F.cut = T; if (F.ph > 3.4) continue; const a = P.tip0, b = P.tip1; this.drop((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (F.o1 - F.o2) * 160, -60 - 220 * Math.abs(F.o1), 0.2 + 0.2 * F.deep * 8, now); }
            // Чем дальше растянута, тем тоньше.
            this.fiber(R, P, F, 1, Math.max(0, x), F.w * (1.25 - 0.75 * Math.min(1, y)), now);
        }
    },
    // Срослось — из шва выдавило кровь; лопнуло — брызнуло вслед отлетающим концам.
    squeeze(P, now) {
        if (P.plane === 0) return;
        const L = P.len * P.m, x = P.a[0] + P.dx * L, y = P.a[1] + P.dy * L, r = WrathGore._rnd;
        for (let i = 0; i < 2; i++) { const a = r() * 6.28, v = 90 + r() * 170; this.drop(x, y, Math.cos(a) * v, Math.sin(a) * v - 90, 0.2 + r() * 0.22, now); }
    },
    snap(P, now) {
        if (P.plane === 0 || !P.tip0 || !P.tip1) return;
        const r = WrathGore._rnd;
        [[P.tip0, -1], [P.tip1, 1]].forEach(([p, s]) => { for (let i = 0; i < 2; i++) { const v = 240 + r() * 460; this.drop(p[0], p[1], P.dx * s * v + (r() - 0.5) * 160, P.dy * s * v - 90 - r() * 260, 0.28 + r() * 0.5, now); } });
    },

    // ---------- РАМКА СЕТКОЙ ----------
    // out(i) — насколько отодвинута наружу (0 — на месте), своя у каждого куска;
    // pull — рамку втягивает внутрь там, где за неё держатся волокна.
    // squash — кусок не выезжает из-за края целиком, а вырастает из него.
    GX: [0, 14, 28, 44, 62, 92, 140, 195], GY: [0, 20, 42, 64, 86, 116, 160, 212, 264, 316, 368, 422],
    rimMesh(R, out, pull, squash) {
        const side = (g, s) => g.concat(g.slice(0, -1).reverse().map(v => s - v)), xs = this._xs || (this._xs = side(this.GX, STAGE_W)), ys = this._ys || (this._ys = side(this.GY, STAGE_H)), n = xs.length, id = [];
        for (let j = 0; j < ys.length; j++) for (let i = 0; i < n; i++) {
            const x = xs[i], y = ys[j], a = x / STAGE_W * 2 - 1, b = y / STAGE_H * 2 - 1, h = Math.sin(i * 2.7 + j * 1.9) * 0.5 + Math.sin(i * 1.3 - j * 3.1) * 0.5;
            const o = out(h), ex = Math.min(x, STAGE_W - x), ey = Math.min(y, STAGE_H - y), k = pull * (0.6 + 0.4 * h);
            const sx = 60 * o * (1 - squash * Math.max(0, 1 - ex / 60)) * Math.min(1, a * a * 1.3), sy = 120 * o * (1 - squash * Math.max(0, 1 - ey / 120)) * Math.min(1, b * b * 1.2);
            id.push(R.v(x + Math.sign(a) * (sx - (ex && k)), y + Math.sign(b) * (sy - (ey && k)), x / STAGE_W, y / STAGE_H, 1, 1, 1, 1));
        }
        for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < n - 1; i++) {
            // Середина рамки пустая — не возим.
            if (xs[i] >= 62 && xs[i + 1] <= STAGE_W - 62 && ys[j] >= 116 && ys[j + 1] <= STAGE_H - 116) continue;
            const a = id[j * n + i], b = a + 1, c = a + n; R.t(a, b, c); R.t(b, c + 1, c);
        }
    },

    // Кадр целиком. F: bed — порог подстилки, zoom — её растяжка, rim — насколько
    // рамка снаружи (функция куска), pull — как её тянет внутрь, skin — кожа, calm — капли убрать.
    draw(R, now, F) {
        const L = this.build();
        if (F.calm) this.drops = [];
        R.clear();
        // Чем плотнее срослось, тем меньше глубины: щели светлеют, тени тают, и
        // из отдельных волокон на разных планах получается одна масса.
        const m = this.mass = F.mass;
        for (let p = 0; p < 3; p++) {
            const bed = !p && F.bed < WrathGore.BED_OFF ? [F.bed, F.zoom, 0.8 + 0.25 * m] : null;
            R.plane(() => {
                for (const P of L) if (P.plane === p) this.pose(R, P, now);
                if (p === 1) for (const K of this.ties) this.tie(R, K, now);
                if (p === 2) this.drawDrops(R, now);
            }, bed, [0.66 + 0.26 * m, 0.92 + 0.08 * m, 1.06][p], [3, 6, 12][p] * (1 - 0.45 * m), [5, 10, 19][p] * (1 - 0.45 * m), [0.5, 0.55, 0.5][p] - 0.16 * m);
        }
        if (F.rim) R.rim(() => this.rimMesh(R, F.rim, F.pull, F.squash || 0));
        // Кожа — ближе всех к глазам, и рамка под ней: [запись, насколько её нет].
        if (R.skin && F.skin && F.skin[1] < 1) R.film(() => GoreSkin.draw(R, F.skin[0], F.skin[1]), 5, 9, 0.42 * Math.min(1, F.skin[1] * 7));
    }
};
