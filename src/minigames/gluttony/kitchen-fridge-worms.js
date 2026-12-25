// ================= КУХНЯ: ДВЕРЬ ИЗ ЧЕРВЕЙ =================
// Проём холодильника из плоти затянут живым клубком. Нажал на сердце —
// черви расползаются от середины к краям и утягиваются за кости; часть
// голов остаётся выглядывать. Закрывают — сползаются обратно.
//
// ---------- КАК ОНИ ПОЛЗУТ ----------
// У каждого червя своя ДОРОЖКА в проёме — волна, от головы за край. Тело
// занимает на ней отрезок, и открытие просто сдвигает отрезок к краю:
// червь идёт по собственному следу, как настоящий, а не переливается из
// одной формы в другую. Сверху — мелкое шевеление и бегущее утолщение.
//
// ---------- ЦЕНА ----------
// Полсотни червей по восемь заливок на кадр, и только пока дверь движется.
// На общем виде клубок шевелится всегда, но холст там с ладонь величиной и
// обновляется 15 раз в секунду (KitchenRoomLayer.idle). В открытом виде
// холст стоит, а живут div-ы KitchenRoomFx.
//
// Продолжение KitchenRoomPaint; трубка и цвета — kitchen-fridge-flesh.js.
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
        const G = this.fleshDim(), r = this.rng(2025), out = [], half = (G.x1 - G.x0) / 2;
        const add = w => { w.phi = r() * 6.28; w.seed = out.length; out.push(w); };
        // Ряды: голова у середины, тело к своему краю. Наклон случайный —
        // ровные ряды читались бы шторой.
        let j = 0;
        for (let y = G.y0 - 0.01; y < G.ya + 0.02; y += 0.05, j++) [-1, 1].forEach(s => {
            const over = (((j + (s > 0 ? 1 : 0)) % 2) ? 0.075 : -0.01) + r() * 0.03, a = (r() - 0.5) * 0.75;
            add({ x: G.cx - s * over, y: y + (r() - 0.5) * 0.02, s, a, L: 0.46 + r() * 0.06, R: 0.031 + r() * 0.011, A: 0.02 + r() * 0.022, k: 15 + r() * 7, n: 17,
                col: [0, 0, 1, 2, 0, 3, 2, 0][(r() * 8) | 0], belt: r() < 0.45, peek: r() < 0.55 ? 0.006 + r() * 0.03 : -0.06, z: r() });
        });
        // Толстые поверх, наискось: связывают клубок.
        [[1.98, -1, 0.5], [1.82, 1, -0.55], [1.62, -1, -0.5], [1.12, 1, 0.55], [1.02, -1, 0.35], [0.84, 1, -0.4], [0.7, -1, 0.5], [1.55, 1, 0.42]].forEach(([y, s, a], i) =>
            add({ x: G.cx - s * (0.1 + r() * 0.06), y, s, a, L: 0.62, R: 0.047 + r() * 0.009, A: 0.045, k: 11 + r() * 2, n: 21, col: [0, 1, 2, 0, 3, 0, 1, 2][i], belt: true, peek: -0.09, z: 1.2 + r() * 0.5, mouth: true }));
        // Гнездо вокруг сердца: обвивают его и уходят в стороны.
        [[1, 1, 200], [-1, -1, 190], [-1, 1, 120], [1, -1, 110]].forEach(([s, up, turn], i) =>
            add({ ring: 0.105 + i * 0.012, up, turn: turn * Math.PI / 180, x: G.cx, y: this.FLESH_HEART, s, a: 0, L: 0.6, R: 0.038 + (i % 2) * 0.006, A: 0, k: 14, n: 22, col: [0, 2, 1, 0][i], belt: i < 2, peek: -0.08, z: 2 + i * 0.1 }));
        out.sort((a, b) => a.z - b.z);
        out.forEach(w => { w.out = Math.min(this.WORM_OUT * 1.6, (half + w.s * (w.x - G.cx) * -1 - w.peek) / Math.cos(w.a) + (w.ring ? w.ring * w.turn : 0)); });
        return this._worms = out;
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
        const m = w.A * Math.sin(w.k * s + w.phi), dx = Math.cos(w.a) * w.s, dy = Math.sin(w.a);
        return [w.x + dx * s - dy * m * w.s, w.y + dy * s + dx * m * w.s];
    },

    fleshDoors(open) {
        const G = this.fleshDim(), O = this.C.fridge, c = this.ctx, z = G.zp - 0.004, F = this.front(z), o = this.P(F(0, 0)), S = this.rz(1, z), t = this.wormClock(), heads = [];
        const X = a => o.x + a * S, Y = b => o.y - b * S, moving = open > 0.001 && open < 0.999 ? 1 : 0;
        c.save();
        this.clipHoles([this.fleshHole(G)]);
        c.lineJoin = 'round';
        // Тьма за клубком: сквозь щели между червями нутра не видно.
        const ys = []; for (let i = 0; i <= 18; i++) ys.push(G.y0 - 0.03 + (G.ya - G.y0 + 0.07) * i / 18);
        [-1, 1].forEach(s => {
            c.beginPath(); c.moveTo(X(G.cx + s * 0.6), Y(ys[0]));
            ys.forEach(y => { const g = this.wormGap(y, open); c.lineTo(X(G.cx + s * (g - 0.004 + (g > 0.02 ? 0.05 : 0))), Y(y)); });
            c.lineTo(X(G.cx + s * 0.6), Y(ys[18])); c.closePath(); c.fillStyle = O.night; c.fill();
        });
        this.fleshWorms().forEach(w => {
            const go = this.wormGo(w.y, open), D = go * w.out, h = this.wormTrack(w, D);
            if ((h[0] - G.cx) * w.s > (G.x1 - G.x0) / 2 + w.R * 1.6) return;       // ушёл за кость целиком
            const p = [], sway = 0.0045 + 0.004 * moving, n = w.n;
            for (let i = 0; i < n; i++) {
                // К голове точки чаще: там скругление.
                const u = Math.pow(i / (n - 1), 1.25), s = u * w.L, q = this.wormTrack(w, D + s), e = this.wormTrack(w, D + s + 0.01);
                const l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, m = sway * Math.sin(s * 17 - t * (2.4 + moving * 9) + w.phi) * (1 - u * 0.4);
                const nose = u < 0.1 ? Math.sqrt(1 - Math.pow(1 - u / 0.1, 2) * 0.93) : 1, tail = u > 0.7 ? 1 - (u - 0.7) * 1.4 : 1;
                p.push({ x: X(q[0] - (e[1] - q[1]) / l * m), y: Y(q[1] + (e[0] - q[0]) / l * m), r: w.R * S * nose * tail * (1 + (0.07 + moving * 0.07) * Math.sin(s * 34 - t * (3 + moving * 11) + w.phi)) });
            }
            if (w.z > 1) {
                // Толстый лежит поверх остальных — роняет на них тень.
                c.beginPath(); p.forEach((q, i) => { if (i) c.lineTo(q.x - w.R * S * 0.16, q.y + w.R * S * 0.34); else c.moveTo(q.x - w.R * S * 0.16, q.y + w.R * S * 0.34); });
                c.lineCap = 'round'; c.lineWidth = w.R * S * 1.8; c.strokeStyle = this.A(O.wine, 0.4); c.stroke();
            }
            this.fleshTube(p, O.worms[w.col], { rings: 1, wet: 0.72, belt: w.belt ? [4, 7] : null });
            if (w.mouth) this.wormMouth(p, w.R * S);
            if (!w.mouth && !w.ring) heads.push({ x: p[1].x, y: p[1].y, s: w.s, w });
        });
        if (moving) this.wormSlime(heads, S, open);
        // Клубок уходит под раму: у краёв и внизу темнее.
        const edge = this.fleshHole(G);
        [[0.13, 0.07], [0.11, 0.08], [0.09, 0.09], [0.07, 0.1], [0.05, 0.12], [0.034, 0.15], [0.018, 0.22]].forEach(([w, a]) => { this.path(edge); c.strokeStyle = this.A(O.night, a); c.lineWidth = w * S; c.stroke(); });
        // Сердце убегает наверх первым: в проёме уже появляются продукты.
        const e = Math.min(1, open * 1.9), k = e * e * (3 - 2 * e), beat = this.heartBeat(t), hy = this.FLESH_HEART + (G.D.body.split + 0.004 - this.FLESH_HEART) * k;
        c.restore();
        this.fleshHeart(X(G.cx), Y(hy), (0.066 - 0.018 * k) * S * (1 + 0.07 * beat), beat);
    },

    // Рот миноги у толстых: круг зубов смотрит на игрока.
    wormMouth(p, R) {
        const c = this.ctx, O = this.C.fridge, a = p[2], b = p[4], g = Math.atan2(a.y - b.y, a.x - b.x), r = R * 0.62;
        c.save(); c.translate(a.x, a.y); c.rotate(g); c.scale(0.72, 1);
        c.beginPath(); c.arc(0, 0, r * 1.2, 0, 7); c.fillStyle = O.cup.lo; c.fill();
        c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = O.night; c.fill();
        c.beginPath();
        for (let i = 0; i < 10; i++) { const t = i / 10 * 6.283, d = 0.24; c.moveTo(Math.cos(t - d) * r, Math.sin(t - d) * r); c.lineTo(Math.cos(t) * r * 0.5, Math.sin(t) * r * 0.5); c.lineTo(Math.cos(t + d) * r, Math.sin(t + d) * r); c.closePath(); }
        c.fillStyle = O.bone.hi; c.fill();
        c.restore();
    },

    // Слизь тянется между расползающимися головами, провисает и рвётся.
    wormSlime(heads, S, open) {
        const c = this.ctx, O = this.C.fridge, L = heads.filter(h => h.s < 0), Rr = heads.filter(h => h.s > 0);
        c.lineCap = 'round';
        L.forEach((a, i) => {
            if (i % 2) return;
            const b = Rr.reduce((m, h) => Math.abs(h.y - a.y) < Math.abs(m.y - a.y) ? h : m, Rr[0]), g = (b.x - a.x) / S;
            if (g < 0.01 || g > 0.34) return;
            const k = 1 - g / 0.34, y = (a.y + b.y) / 2 + (0.02 + g * 0.3) * S, x = (a.x + b.x) / 2;
            [[0.011, O.slime[500], 0.55], [0.004, O.slime.hi, 0.9]].forEach(([w, col, al]) => { c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(x, y + g * 0.3 * S, b.x, b.y); c.strokeStyle = this.A(col, al * Math.min(1, k * 1.6)); c.lineWidth = Math.max(0.6, w * k * S); c.stroke(); });
            c.beginPath(); c.arc(x, (a.y + b.y) / 4 + (y + g * 0.3 * S) / 2, 0.007 * S * k, 0, 7); c.fillStyle = this.A(O.slime.hi, 0.85 * Math.min(1, k * 1.6)); c.fill();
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
    heartBeat(t) { const u = (t * 0.95) % 1, b = (x, w) => Math.exp(-Math.pow((u - x) / w, 2)); return b(0.12, 0.05) + 0.7 * b(0.32, 0.06); },
    // Кнопка холодильника: открывает и закрывает. x, y, r — на экране.
    fleshHeart(x, y, r, beat) {
        const c = this.ctx, O = this.C.fridge, H = O.heart;
        const g0 = c.createRadialGradient(x, y, r * 0.5, x, y, r * 2.1);
        g0.addColorStop(0, this.A(O.glow, 0.62 + 0.3 * (beat || 0))); g0.addColorStop(0.5, this.A(O.glowLo, 0.26)); g0.addColorStop(1, this.A(O.glowLo, 0));
        c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = g0; c.beginPath(); c.arc(x, y, r * 2.1, 0, 7); c.fill(); c.restore();
        const T = (pts, col) => this.fleshTube(pts.map(q => ({ x: x + q[0] * r, y: y + q[1] * r, r: q[2] * r })), col, { wet: 0.7 });
        // Сосуды: дуга аорты, лёгочный ствол, вены.
        const bow = (a, b, d, w) => this.fleshBow(a, b, d, 9, () => w);
        T(bow([-0.34, -0.45, 0], [-0.62, -1.25, 0], [-0.98, -1.15, 0], 0.15), O.worms[2]);
        T(bow([0.5, -0.4, 0], [0.75, -1.1, 0], [1.08, -0.92, 0], 0.13), { hi: O.veinHi, 500: O.vein, lo: O.dark, deep: O.night });
        T(bow([-0.02, -0.35, 0], [0.08, -1.7, 0], [0.62, -1.22, 0], 0.22), O.cup);
        c.save(); c.translate(x, y); c.scale(r, r); c.lineJoin = 'round';
        c.beginPath(); c.moveTo(-0.2, -0.72);
        c.bezierCurveTo(-0.95, -0.86, -1.08, -0.1, -0.82, 0.3); c.bezierCurveTo(-0.58, 0.72, -0.1, 1.02, 0.3, 1.14);
        c.bezierCurveTo(0.62, 1.0, 1.02, 0.4, 0.92, -0.12); c.bezierCurveTo(0.86, -0.72, 0.32, -0.84, 0.1, -0.6); c.bezierCurveTo(0, -0.7, -0.1, -0.72, -0.2, -0.72); c.closePath();
        c.lineWidth = 0.17; c.strokeStyle = H.deep; c.stroke();
        const g = c.createRadialGradient(0.3, -0.36, 0.05, 0, 0.1, 1.2);
        g.addColorStop(0, H.hi); g.addColorStop(0.35, H[500]); g.addColorStop(1, H.lo); c.fillStyle = g; c.fill();
        c.save(); c.clip();
        // Борозда между желудочками и венечные сосуды.
        c.lineCap = 'round';
        const vein = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0.02, -0.6); c.bezierCurveTo(-0.2, -0.1, 0.16, 0.4, 0.2, 1.0); c.moveTo(-0.06, -0.06); c.quadraticCurveTo(-0.44, 0.02, -0.66, 0.3); c.moveTo(0.06, 0.3); c.quadraticCurveTo(-0.2, 0.42, -0.34, 0.66); c.moveTo(0.02, 0.06); c.quadraticCurveTo(0.42, 0.06, 0.62, 0.32); c.stroke(); };
        vein(0.17, this.A(H.deep, 0.5)); vein(0.09, O.vein); vein(0.03, O.veinHi);
        c.fillStyle = this.A(H.deep, 0.32); c.beginPath(); c.ellipse(-0.5, 0.62, 0.7, 0.34, 0.75, 0, 7); c.fill();
        c.restore();
        c.fillStyle = this.A(O.wet, 0.85); c.beginPath(); c.ellipse(0.52, -0.38, 0.2, 0.1, 0.6, 0, 7); c.fill();
        c.beginPath(); c.ellipse(-0.5, -0.46, 0.17, 0.08, -0.5, 0, 7); c.fillStyle = this.A(O.wet, 0.6); c.fill();
        c.restore();
    }
});
