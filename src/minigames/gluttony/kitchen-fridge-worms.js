// ================= КУХНЯ: ДВЕРЬ ИЗ ЧЕРВЕЙ =================
// Проём холодильника из плоти затянут живым клубком. Нажал на сердце —
// черви расползаются от середины к краям и утягиваются за кости; часть
// голов остаётся выглядывать. Закрывают — сползаются обратно. Ещё черви
// лезут из глазниц и ноздрей свиной головы и ползают по самому корпусу.
//
// ---------- КАК ОНИ ПОЛЗУТ ----------
// У каждого червя своя ДОРОЖКА в проёме — волна, от головы за край. Тело
// занимает на ней отрезок, и открытие просто сдвигает отрезок к краю:
// червь идёт по собственному следу, как настоящий, а не переливается из
// одной формы в другую. И стоя он ёрзает по ней вперёд-назад, утолщение
// бежит по телу, а голова рыщет.
//
// ---------- ПОЧЕМУ ИХ МНОГО И ОНИ РАЗНЫЕ ----------
// Полсотни одинаковых колбас с зубастыми ртами игрок назвал
// «ультрамультяшными». Клубок держится на разнице толщин: дождевые, поверх
// них толстые, между ними нитки мотыля и опарыши.
//
// ---------- ЦЕНА ----------
// Первый заход стоил вчетверо больше прежней двери. Что сняли: хвост за
// костью не считается; кто не в кадре — тоже; слоёв у живого столько, сколько
// видно при его размере (fleshTube, live); дно клубка, голова и сердце —
// готовые картинки (fleshSheet). Кадров — 15…20 в секунду (KitchenRoomLayer.idle).
//
// Продолжение KitchenRoomPaint; кисть и цвета — kitchen-fridge-flesh.js.
Object.assign(KitchenRoomPaint, {
    WORM_OUT: 0.4,           // насколько раздвигается проём в каждую сторону, м
    WORM_LAG: 0.6,           // края отстают от середины на столько хода

    // Часы шевеления: одни на выпечку и на живой холст, иначе на подмене
    // одного другим черви прыгали бы.
    wormClock() { return performance.now() / 1000; },

    // Доля хода червя на высоте y при открытии open, рывками: подтянулся —
    // замер — подтянулся.
    wormGo(y, open) {
        const far = Math.max(this.FLESH_APEX - this.FLESH_HEART, this.FLESH_HEART - KITCHEN_FRIDGES.at().floor), d = Math.min(1, Math.abs(y - this.FLESH_HEART) / far);
        const u = Math.max(0, Math.min(1, open * (1 + this.WORM_LAG) - d * this.WORM_LAG));
        const e = u * u * (3 - 2 * u);
        return e + 0.03 * Math.sin(u * Math.PI * 6) * (1 - u) * Math.min(1, u * 6);
    },
    // Половина просвета между червями, м.
    wormGap(y, open) { return this.wormGo(y, open) * this.WORM_OUT; },

    fleshWorms() {
        if (this._worms) return this._worms;
        const G = this.fleshDim(), r = this.rng(2025), out = [], half = (G.x1 - G.x0) / 2, H = G.ya - G.y0;
        const add = w => { w.phi = r() * 6.28; w.seed = out.length + 1; w.k2 = w.k * (1.7 + r() * 0.5); w.v = 0.7 + r() * 0.7; out.push(w); };
        // Ряд за рядом, головы вразбежку: одинаковый наклон читался бы шторой.
        const rows = (n, z, f) => { for (let i = 0; i < n; i++) { const s = (i % 2) * 2 - 1, y = G.y0 - 0.02 + (H + 0.04) * (i + 0.2 + r() * 0.6) / n; add(Object.assign({ y, s, z: z + r() }, f(i, s, y))); } };
        const q = (a, b) => a + r() * (b - a), pick = L => L[Math.floor(r() * L.length)];
        // Дно клубка: тёмные, без деталей, только чтобы за ними не было пусто.
        rows(40, 0, (i, s) => ({ x: G.cx - s * q(0.02, 0.2), a: q(-0.8, 0.8), L: 0.56, R: q(0.022, 0.032), A: 0.024, k: q(10, 16), n: 12, col: pick([0, 2, 3]), dim: 1, peek: -0.06 }));
        rows(62, 1, (i, s) => ({ x: G.cx - s * q(-0.04, 0.13), a: q(-0.75, 0.75), L: q(0.36, 0.52), R: q(0.0155, 0.0245), A: q(0.018, 0.04), k: q(13, 21), n: 17, col: pick([0, 0, 0, 2, 2, 3, 1]), belt: r() < 0.6, peek: r() < 0.6 ? q(0, 0.05) : -0.05 }));
        rows(17, 2, (i, s) => ({ x: G.cx - s * q(0, 0.16), a: q(-0.6, 0.6), L: q(0.5, 0.62), R: q(0.027, 0.034), A: q(0.03, 0.055), k: q(10, 14), n: 20, col: pick([0, 1, 2, 0, 3]), belt: true, peek: r() < 0.4 ? q(0, 0.03) : -0.08 }));
        rows(48, 2.4, (i, s) => ({ x: G.cx - s * q(-0.16, 0.18), a: q(-1.1, 1.1), L: q(0.12, 0.26), R: q(0.0058, 0.0105), A: q(0.012, 0.024), k: q(24, 40), n: 12, col: pick([4, 4, 1, 5, 0]), peek: r() < 0.75 ? q(0.01, 0.09) : -0.03 }));
        // Гнездо вокруг сердца: обвивают его и уходят в стороны.
        [[1, 1, 200], [-1, -1, 190], [-1, 1, 125], [1, -1, 110]].forEach(([s, up, turn], i) =>
            add({ ring: 0.1 + i * 0.011, up, turn: turn * Math.PI / 180, x: G.cx, y: this.FLESH_HEART, s, a: 0, L: 0.6, R: 0.026 + (i % 2) * 0.005, A: 0, k: 14, n: 25, col: [0, 2, 1, 0][i], belt: true, peek: -0.08, z: 4 + i * 0.1 }));
        out.sort((a, b) => a.z - b.z);
        out.forEach(w => { w.out = Math.min(this.WORM_OUT * 1.6, (half + w.s * (w.x - G.cx) * -1 - w.peek) / Math.cos(w.a) + (w.ring ? w.ring * w.turn : 0)); });
        return this._worms = out;
    },
    wormCol(i, dim) {
        const O = this.C.fridge, W = O.worms[i]; if (!dim) return W;
        const D = this._wdim || (this._wdim = {});
        return D[i] || (D[i] = { hi: this.mix(W[500], O.wine, 0.3), 500: this.mix(W.lo, O.wine, 0.3), lo: this.mix(W.lo, O.night, 0.55), deep: O.night });
    },

    // Точка дорожки червя w на расстоянии s от того места, где лежит голова
    // закрытой двери. В метрах.
    wormTrack(w, s) {
        if (w.ring) {
            // По кругу до верхней (нижней) точки, оттуда — прямо к краю.
            const q = w.ring, arc = q * w.turn;
            if (s < arc) { const t = w.turn - s / q; return [w.x - w.s * Math.sin(t) * q, w.y + w.up * Math.cos(t) * q]; }
            const d = s - arc; return [w.x + w.s * d, w.y + w.up * (q + Math.sin(d * 13) * 0.025)];
        }
        const m = w.A * (Math.sin(w.k * s + w.phi) + 0.42 * Math.sin(w.k2 * s + w.phi * 2.3)), dx = Math.cos(w.a) * w.s, dy = Math.sin(w.a);
        return [w.x + dx * s - dy * m * w.s, w.y + dy * s + dx * m * w.s];
    },

    fleshDoors(open) {
        const G = this.fleshDim(), O = this.C.fridge, c = this.ctx, z = G.zp - 0.004, F = this.front(z), o = this.P(F(0, 0)), S = this.rz(1, z), t = this.wormClock(), heads = [];
        const X = a => o.x + a * S, Y = b => o.y - b * S, moving = open > 0.001 && open < 0.999 ? 1 : 0, half = (G.x1 - G.x0) / 2;
        c.save();
        this.clipHoles([this.fleshHole(G)]);
        c.lineJoin = c.lineCap = 'round';
        // Тьма за клубком: сквозь щели между червями нутра не видно.
        const ys = []; for (let i = 0; i <= 18; i++) ys.push(G.y0 - 0.03 + (G.ya - G.y0 + 0.07) * i / 18);
        if (open < 0.999) [-1, 1].forEach(s => {
            c.beginPath(); c.moveTo(X(G.cx + s * 0.6), Y(ys[0]));
            ys.forEach(y => { const g = this.wormGap(y, open); c.lineTo(X(G.cx + s * (g - 0.004 + (g > 0.02 ? 0.05 : 0))), Y(y)); });
            c.lineTo(X(G.cx + s * 0.6), Y(ys[18])); c.closePath(); c.fillStyle = O.night; c.fill();
        });
        const worm = w => {
            // Ёрзает по своей дорожке: вперёд быстрее, назад медленнее.
            const go = this.wormGo(w.y, open), rest = (w.ring ? 0.012 : 0.03) * w.L / 0.4 * (Math.sin(t * 0.55 * w.v + w.phi) + 0.4 * Math.sin(t * 1.3 * w.v + w.phi * 2)) * (1 - moving * 0.6), D = go * w.out + rest, h = this.wormTrack(w, D);
            if ((h[0] - G.cx) * w.s > half + w.R * 1.4) return;       // ушёл за кость целиком
            const p = [], n = w.n, thin = w.R < 0.012, sway = (thin ? 0.0075 : 0.006) + 0.004 * moving, f = thin ? 34 : 19, sp = (thin ? 3.4 : 2) * w.v + moving * 8;
            for (let i = 0, gone = 0; i < n && gone < 3; i++) {
                // К голове точки чаще: там скругление.
                const u = Math.pow(i / (n - 1), 1.3), s = D + u * w.L, q = this.wormTrack(w, s), e = this.wormTrack(w, s + 0.008);
                const l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, near = 1 - u, m = sway * Math.sin(u * w.L * f - t * sp + w.phi) + near * near * near * near * (thin ? 0.02 : 0.012) * Math.sin(t * 1.7 * w.v + w.phi * 3) * (w.ring ? 0.4 : 1);
                p.push({ x: X(q[0] - (e[1] - q[1]) / l * m), y: Y(q[1] + (e[0] - q[0]) / l * m), r: w.R * S * this.wormTaper(u) * (1 + (0.09 + moving * 0.06) * Math.sin(u * w.L * 30 - t * (2.6 + moving * 10) * w.v + w.phi)) });
                // Хвост за костью не рисуется: из полуметра тела видно треть.
                if ((q[0] - G.cx) * w.s > half + w.R) gone++;
            }
            if (p.length < 5) return;
            if (w.dim) { this.fleshTube(p, this.wormCol(w.col, 1), { n: moving ? 2 : 4 }); return; }
            // Тень (cast) на тех, кто ниже: без неё клубок — плоский узор.
            this.fleshTube(p, O.worms[w.col], { live: 1 + moving, cast: thin ? 0.36 : 0.42, rings: thin ? 0.6 : 0.95, wet: thin ? 0.8 : 0.85, seed: w.seed, belt: w.belt ? (n > 24 ? [9, 12] : n > 17 ? [6, 9] : [5, 8]) : null, gut: w.col === 1 || w.col === 5 ? 1 : w.col === 0 ? 0.5 : 0 });
            if (!w.ring && !thin) heads.push({ x: p[1].x, y: p[1].y, s: w.s });
        };
        const L = this.fleshWorms(), hx = half + 0.03;
        // Дно клубка у закрытой двери — неподвижной картинкой: сквозь верхних
        // видно клочки, и что они не ползут, не заметить. На крупном плане
        // закрытая дверь стоит доли секунды — картинка в 4 МБ там ни к чему.
        const still = open < 0.001 && this.k < 3;
        if (still) { const b = { x: X(G.cx - hx), y: Y(G.ya + 0.01), w: hx * 2 * S, h: (G.ya - G.y0 + 0.02) * S }; this.fleshPut(this.fleshSheet('back', b, () => L.forEach(w => { if (w.dim) worm(w); })), b.x, b.y, 1, 1); }
        L.forEach(w => { if (!w.dim || !still) worm(w); });
        if (moving) this.wormSlime(heads, S, open);
        // Клубок уходит под раму: у краёв и внизу темнее.
        // Открыт — плавным градиентом по бокам: на бледном сале обводка в
        // четыре слоя видна полосами.
        const edge = this.fleshHole(G), wide = Math.min(1, open * 1.4);
        if (wide < 1) [[0.12, 0.13], [0.075, 0.2], [0.04, 0.26], [0.018, 0.24]].forEach(([w, a]) => { this.path(edge); c.strokeStyle = this.A(O.night, a * (1 - wide)); c.lineWidth = w * S; c.stroke(); });
        if (wide > 0) [[G.x0, 1], [G.x1, -1]].forEach(([x, d]) => {
            const w = 0.075 * S, a = X(x), g = c.createLinearGradient(a, 0, a + d * w, 0); [[0, 0.62], [0.25, 0.4], [0.55, 0.15], [1, 0]].forEach(([u, m]) => g.addColorStop(u, this.A(O.night, m * wide)));
            c.fillStyle = g; c.fillRect(Math.min(a, a + d * w), Y(G.ya), w, (G.ya - G.y0) * S);
        });
        c.restore();
        // Голова висит ПЕРЕД клубком; в выпечке она под ним, поэтому здесь
        // ставится ещё раз — картинкой на том же месте.
        const hd = this.fleshHeadAt([0, 0]), k = hd.k, hb = { x: hd.x - 84 * k, y: hd.y - 80 * k, w: 168 * k, h: 178 * k };
        if (this.fleshSeen(hb.x, hb.y, hb.x + hb.w, hb.y + hb.h)) {
            this.fleshPut(this.fleshSheet('head', hb, () => this.fleshHead(this.front(G.zp), G.zp)), hd.x, hd.y, 1, 1);
            this.wormEyes(G, t);
        }
        this.wormStray(G, t);
        // Сердце убегает наверх первым: в проёме уже появляются продукты.
        const e = Math.min(1, open * 1.9), g = e * e * (3 - 2 * e), beat = this.heartBeat(t), hy = this.FLESH_HEART + (G.D.body.split + 0.004 - this.FLESH_HEART) * g;
        // Само сердце — картинкой, живёт её размер.
        const hr = 0.07 * S, hs = { x: -hr * 2.2, y: -hr * 2.2, w: hr * 4.4, h: hr * 4.4 }, m = (1 - 0.29 * g) * (1 + 0.075 * beat), img = this.fleshSheet('heart', hs, () => this.fleshHeart(0, 0, hr, 0.4));
        c.drawImage(img.cv, X(G.cx) - hr * 2.2 * m, Y(hy) - hr * 2.2 * m, hs.w * m, hs.h * m);
    },

    // ================= ЧЕРВИ ИЗ ГОЛОВЫ =================
    // Корень в глазнице, тело свисает и рыщет; то вылезает, то прячется.
    // Числа — в единицах головы: место, куда тянет, длина, толщина, вид.
    WORM_EYES: [
        [0, -3, 1, 1.75, 21, 2.3, 0], [0, 3, 1, 1.2, 27, 2, 2], [0, 0, -1, 2.7, 13, 1.6, 5], [0, -1, 2, 1.45, 15, 1.4, 4], [0, 5, -1, 0.1, 9, 1.5, 5], [0, 1, -2, -1.9, 8, 1.3, 5],
        [1, 2, 1, 1.3, 25, 2.3, 1], [1, -3, 1, 1.9, 18, 1.8, 0], [1, 4, 0, 0.35, 12, 1.5, 4], [1, 0, 2, 1.55, 31, 1.6, 4], [1, -4, -2, -2.3, 9, 1.4, 5], [1, 2, -2, -1.2, 8, 1.3, 5],
        [2, 0, 1, 1.7, 17, 1.5, 0], [3, 0, 1, 1.35, 21, 1.6, 4], [3, 0, 0, 1.9, 11, 1.1, 5],
        [4, -4, 2, 2.2, 15, 1.7, 5], [4, 3, 3, 1.4, 19, 1.8, 0], [4, 7, 1, 0.7, 11, 1.4, 5], [4, -6, -3, -2.6, 10, 1.4, 4]
    ],
    wormEyes(G, t) {
        const H = this.FLESH_HEAD, O = this.C.fridge, c = this.ctx, at = [H.eyes[0], H.eyes[1], H.nose[0], H.nose[1], H.gash];
        this.WORM_EYES.forEach(([j, dx, dy, dir, L, R, col], i) => {
            const o = at[j], ph = i * 1.9, out = L * (0.78 + 0.22 * Math.sin(t * (0.5 + (i % 4) * 0.13) + ph)), p = [], n = 13; let x = o[0] + dx, y = o[1] + dy, a = dir; const e = this.fleshHeadAt([x, y]), far = (L + 4) * e.k; if (!this.fleshSeen(e.x - far, e.y - far, e.x + far, e.y + far)) return;
            // Точка за точкой от корня: угол гуляет волной к концу, вниз тянет вес.
            for (let k = 0; k < n; k++) {
                const u = k / (n - 1), q = this.fleshHeadAt([x, y]); p.push({ x: q.x, y: q.y, r: R * q.k * this.wormTaper(1 - u * 0.86) });
                a = dir + (1.62 - dir) * u * 0.55 + (0.35 + 0.75 * u) * Math.sin(t * (1.5 + (i % 3) * 0.35) + ph - u * 4.2); x += Math.cos(a) * out / (n - 1); y += Math.sin(a) * out / (n - 1);
            }
            p.reverse(); this.fleshTube(p, O.worms[col], { live: 1, cast: 0.4, rings: 0.8, wet: 0.8, seed: i + 2, gut: col === 5 ? 1 : 0 });
        });
        // Корни тонут в темноте глазницы.
        H.eyes.forEach(e => { const q = this.fleshHeadAt([e[0], e[1] - 2.4]); this.fleshGlow(q.x, q.y, 8.6 * q.k, 4.6 * q.k, O.night, 0.9); });
    },

    // ================= БЕГЛЕЦЫ ПО КОРПУСУ =================
    // Ползут по замкнутой дорожке: середина, размах, наклон, длина, толщина,
    // вид, скорость. Метры.
    WORM_STRAY: [
        [-0.2, 0.47, 0.13, 0.026, 0.1, 0.11, 0.0075, 0, 0.012], [0.21, 0.5, 0.11, 0.022, -0.12, 0.1, 0.0065, 2, -0.011], [0.02, 0.1, 0.27, 0.03, 0.02, 0.13, 0.008, 3, 0.014],
        [-0.315, 1.2, 0.014, 0.2, 0, 0.1, 0.0062, 1, 0.01], [0.315, 0.95, 0.014, 0.24, 0, 0.12, 0.0068, 0, -0.012], [0.32, 1.75, 0.012, 0.13, 0, 0.09, 0.0055, 4, 0.013], [-0.26, 2.14, 0.05, 0.08, 0.6, 0.1, 0.0065, 0, 0.011], [0.1, 0.53, 0.2, 0.012, 0, 0.07, 0.0045, 5, 0.013]
    ],
    wormStray(G, t) {
        const O = this.C.fridge, c = this.ctx, F = this.front(G.zp - 0.006);
        this.WORM_STRAY.forEach(([x, y, a, b, rot, L, R, col, v], i) => {
            const per = Math.PI * 2 * Math.sqrt((a * a + b * b) / 2), n = 15, p = [], cs = Math.cos(rot), sn = Math.sin(rot);
            for (let k = 0; k < n; k++) {
                const u = k / (n - 1), s = (t * v - Math.sign(v) * u * L * (1 + 0.07 * Math.sin(t * 2.1 + i))) / per * 6.2832 + i * 1.7, w = 1 + 0.16 * Math.sin(s * 5 + i), X = Math.cos(s) * a * w, Y = Math.sin(s) * b * w, m = 0.0035 * Math.sin(u * 11 - t * 3 * Math.sign(v) + i);
                p.push([G.cx + x + X * cs - Y * sn + m, y + X * sn + Y * cs + m, R * this.wormTaper(u) * (1 + 0.1 * Math.sin(u * 14 - t * 3.4))]);
            }
            const q = this.fleshPts(F, G.zp - 0.006, p); if (!q.some(e => this.fleshSeen(e.x - 3, e.y - 3, e.x + 3, e.y + 3))) return;
            this.fleshTube(q, O.worms[col], { live: 1, cast: 0.42, rings: 0.85, wet: 0.8, seed: i + 5, belt: col < 4 ? [4, 6] : null, gut: col === 1 || col === 5 ? 1 : 0 });
        });
    },

    // Слизь тянется между расползающимися головами, провисает и рвётся.
    wormSlime(heads, S, open) {
        const c = this.ctx, O = this.C.fridge, L = heads.filter(h => h.s < 0), Rr = heads.filter(h => h.s > 0);
        c.lineCap = 'round';
        L.forEach((a, i) => {
            if (i % 2) return;
            const b = Rr.reduce((m, h) => Math.abs(h.y - a.y) < Math.abs(m.y - a.y) ? h : m, Rr[0]), g = b ? (b.x - a.x) / S : 0;
            if (g < 0.01 || g > 0.34) return;
            const k = 1 - g / 0.34, y = (a.y + b.y) / 2 + (0.02 + g * 0.3) * S, x = (a.x + b.x) / 2, M = i % 4 ? O.slime : O.blood;
            [[0.01, M.lo, 0.5], [0.0055, M[500], 0.7], [0.0018, M.hi, 0.9]].forEach(([w, col, al]) => { c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(x, y + g * 0.3 * S, b.x, b.y); c.strokeStyle = this.A(col, al * Math.min(1, k * 1.6)); c.lineWidth = Math.max(0.6, w * k * S); c.stroke(); });
            this.fleshRun(x, (a.y + b.y) / 4 + (y + g * 0.3 * S) / 2, 0.02 * S * (1 - k), 0.0055 * S * k, i + 1, M, Math.min(1, k * 1.6));
        });
    },

    // Граница видимого нутра: контур просвета в координатах сцены. С запасом
    // на головы, что торчат за границу: продукты лежат поверх холста, и
    // морковь иначе ложилась на червя.
    fleshFront(open) {
        const G = this.fleshDim(), q = this.R.project(G.cx, 0, G.zp), k = this.rz(1, G.zp), A = [], B = [];
        for (let i = 0; i <= 20; i++) {
            const y = G.y0 - 0.08 + (G.ya - G.y0 + 0.14) * i / 20, go = this.wormGo(y, open), g = Math.max(0, go * this.WORM_OUT - 0.13 + 0.09 * go) * k, Y = (q.y - y * k).toFixed(1);
            A.push(`${(q.x - g).toFixed(1)} ${Y}`); B.unshift(`${(q.x + g).toFixed(1)} ${Y}`);
        }
        return 'M' + A.concat(B).join(' L') + ' Z';
    },

    // ================= СЕРДЦЕ =================
    // Два удара и пауза.
    heartBeat(t) { const u = ((t * 0.95) % 1 + 1) % 1, b = (x, w) => Math.exp(-Math.pow((u - x) / w, 2)); return b(0.12, 0.05) + 0.7 * b(0.32, 0.06); },
    // Кнопка холодильника: открывает и закрывает. x, y, r — на экране.
    // Настоящее, а не с открытки: косой мешок желудочков, ушки предсердий,
    // дуга аорты с обрезанными сосудами, жир по борозде, венечные артерии.
    fleshHeart(x, y, r, beat) {
        const c = this.ctx, O = this.C.fridge, H = O.heart, k0 = this.k;
        const g0 = c.createRadialGradient(x, y, r * 0.5, x, y, r * 2.1);
        g0.addColorStop(0, this.A(O.glow, 0.5 + 0.3 * (beat || 0))); g0.addColorStop(0.5, this.A(O.glowLo, 0.22)); g0.addColorStop(1, this.A(O.glowLo, 0));
        c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = g0; c.beginPath(); c.arc(x, y, r * 2.1, 0, 7); c.fill(); c.restore();
        this.fleshGlow(x - r * 0.1, y + r * 0.35, r * 1.35, r * 1.2, O.night, 0.6);
        c.save(); c.translate(x, y); c.scale(r, r); this.k = k0 * r; c.lineJoin = c.lineCap = 'round';
        const T = (P, col, o) => this.fleshTube(this.fleshLine(P, 5).map(p => ({ x: p[0], y: p[1], r: p[2] })), col, Object.assign({ wet: 0.7, edge: 0.035, n: 5 }, o));
        // Срез сосуда: стенка и тёмный просвет.
        const cut = (px, py, a, w, col) => { c.save(); c.translate(px, py); c.rotate(a); c.beginPath(); c.ellipse(0, 0, w, w * 0.5, 0, 0, 7); c.fillStyle = col.hi; c.fill(); c.lineWidth = 0.035; c.strokeStyle = this.tones(col, 3).edge; c.stroke(); c.beginPath(); c.ellipse(0, 0, w * 0.66, w * 0.3, 0, 0, 7); c.fillStyle = O.night; c.fill(); c.restore(); };
        const V = { hi: O.veinHi, 500: this.mix(O.vein, O.veinHi, 0.35), lo: O.vein, deep: O.night }, AR = O.cup;
        T([[-0.42, -0.3, 0.17], [-0.5, -0.72, 0.15], [-0.52, -1.12, 0.14]], V); cut(-0.52, -1.18, 0, 0.145, V);               // полая вена
        T([[0.02, -0.4, 0.2], [-0.12, -0.92, 0.2], [0.14, -1.24, 0.185], [0.46, -1.06, 0.17], [0.52, -0.72, 0.15]], AR);           // аорта
        [[-0.05, -1.2, -0.12, -1.52, 0.075], [0.14, -1.3, 0.14, -1.62, 0.07], [0.33, -1.24, 0.42, -1.5, 0.07]].forEach(q => { T([[q[0], q[1], q[4]], [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, q[4]], [q[2], q[3], q[4]]], AR); cut(q[2], q[3] - 0.03, 0.05, q[4] * 1.05, AR); });
        T([[0.16, -0.42, 0.19], [0.3, -0.72, 0.17], [0.62, -0.86, 0.15], [0.92, -0.8, 0.13]], V); cut(0.99, -0.79, 1.5, 0.135, V);   // лёгочный ствол
        const S = [[-0.3, -0.62], [0, -0.52], [0.34, -0.62], [0.68, -0.44], [0.86, -0.06], [0.84, 0.36], [0.66, 0.78], [0.38, 1.1], [0.14, 1.16], [-0.22, 0.96], [-0.56, 0.62], [-0.8, 0.2], [-0.82, -0.22], [-0.62, -0.54]];
        this.blobPath(S); c.lineWidth = 0.09; c.strokeStyle = this.tones(H, 3).edge; c.stroke();
        const g = c.createRadialGradient(0.36, -0.2, 0.05, 0.04, 0.2, 1.15); [[0, H.hi], [0.3, this.mix(H.hi, H[500], 0.6)], [0.6, H[500]], [1, H.lo]].forEach(s => g.addColorStop(s[0], s[1])); c.fillStyle = g; c.fill();
        c.save(); this.blobPath(S); c.clip();
        this.fleshGlow(-0.62, 0.62, 0.6, 0.6, H.deep, 0.6); this.fleshGlow(0.3, 1.1, 0.5, 0.3, H.deep, 0.5);
        // Волокна косо по желудочкам.
        for (let i = 0; i < 11; i++) this.crease([[-0.85 + i * 0.17, -0.3], [-0.55 + i * 0.16, 0.3], [-0.1 + i * 0.09, 1.05]], 0.028, i % 2 ? H.hi : H.deep, 0.32);
        // Жир у основания и вдоль борозды.
        [[-0.55, -0.4, 0.15], [-0.32, -0.46, 0.12], [0.02, -0.4, 0.13], [0.3, -0.42, 0.14], [0.56, -0.34, 0.12], [0.1, -0.16, 0.09], [0.16, 0.06, 0.07], [0.22, 0.26, 0.055], [-0.7, -0.18, 0.1]].forEach(([a, b, w], i) => { const q = c.createRadialGradient(a + w * 0.3, b - w * 0.4, w * 0.1, a, b, w); q.addColorStop(0, O.fat.hi); q.addColorStop(0.6, O.fat[500]); q.addColorStop(1, O.fat.lo); c.beginPath(); c.ellipse(a, b, w, w * (0.62 + 0.1 * (i % 3)), i * 0.7, 0, 7); c.fillStyle = q; c.fill(); });
        // Венечные: артерия и вена бок о бок, ветки к верхушке.
        const cor = (dx, w, col, al) => [[[0.04, -0.42, 1], [0.1, 0, 1], [0.24, 0.42, 0.8], [0.26, 0.94, 0.4]], [[0.1, 0, 0.7], [-0.16, 0.2, 0.55], [-0.36, 0.52, 0.3]], [[0.18, 0.24, 0.6], [0.44, 0.34, 0.5], [0.62, 0.62, 0.25]], [[0.06, -0.2, 0.6], [0.4, -0.12, 0.5], [0.68, 0.12, 0.25]], [[-0.1, 0.16, 0.45], [-0.4, 0.12, 0.4], [-0.64, 0.24, 0.2]], [[0.24, 0.5, 0.45], [0.04, 0.66, 0.35], [-0.04, 0.88, 0.2]]].forEach(P => this.fleshTube(this.fleshLine(P.map(p => [p[0] + dx, p[1], p[2] * w]), 4).map(p => ({ x: p[0], y: p[1], r: p[2] })), col, { n: 3, edge: 0.014 }));
        cor(-0.07, 0.036, V); cor(0, 0.04, { hi: O.pink, 500: O.blood.hi, lo: O.artery, deep: H.deep });
        c.restore();
        // Ушки предсердий ложатся сверху.
        [[[-0.86, -0.46], [-0.58, -0.7], [-0.28, -0.6], [-0.22, -0.36], [-0.44, -0.2], [-0.74, -0.16]], [[0.42, -0.6], [0.66, -0.72], [0.9, -0.5], [0.86, -0.24], [0.64, -0.24], [0.5, -0.36]]].forEach((P, i) => { this.blobPath(P); c.lineWidth = 0.06; c.strokeStyle = this.tones(H, 3).edge; c.stroke(); const m = i ? 0.74 : -0.46, q = c.createRadialGradient(m, -0.58, 0.02, m - 0.06, -0.42, 0.4); q.addColorStop(0, H.hi); q.addColorStop(0.5, H[500]); q.addColorStop(1, H.lo); c.fillStyle = q; c.fill(); });
        // Влага.
        this.crease([[0.42, -0.2], [0.62, -0.02], [0.68, 0.3]], 0.11, O.wet, 0.85); this.crease([[0.56, 0.48], [0.5, 0.62], [0.42, 0.74]], 0.06, O.wet, 0.6); this.crease([[-0.66, -0.52], [-0.5, -0.6], [-0.36, -0.54]], 0.06, O.wet, 0.8); this.crease([[-0.68, 0.02], [-0.66, 0.16], [-0.58, 0.32]], 0.05, O.wet, 0.4);
        this.k = k0; c.restore();
    }
});
