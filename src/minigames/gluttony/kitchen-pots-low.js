// ================= КУХНЯ: КАСТРЮЛИ, СТУПЕНИ 0–4 =================
// Продолжение KitchenPotPaint: сколотый ковшик, эмаль с маками, столовский
// алюминий, казан, нержавейка. У каждой — один признак, по которому её
// узнают раньше деталей: длинная ручка с изолентой, маки, мятый бок с
// номером краской, чёрное пузо, зеркальный цилиндр.
Object.assign(KitchenPotPaint, {
    // Скруглённый низ: b — радиус дна, tr — на какой высоте бок становится
    // прямым, top — сужение прямой части к низу.
    bowl(b, tr, top) {
        return t => (top + (1 - top) * t) * (t < tr ? b + (1 - b) * Math.sqrt(Math.max(0, 1 - Math.pow(1 - t / tr, 2))) : 1);
    },
    // Ручка-черенок влево. Рисуют её в своей системе: ноль — у бока, вправо —
    // ВДОЛЬ ручки наружу, вниз — вниз, единица — метр.
    stick(S, y, lift, fn) {
        const a = -Math.PI / 2 + 0.16, p = S.at(S.rad(y) * 0.98, a, y * S.k.h), q = S.at(S.rad(y) + 0.1, a, y * S.k.h + lift), g = S.g, l = 0.1 + S.rad(y) * 0.02;
        g.save(); g.transform((q.x - p.x) / l, (q.y - p.y) / l, 0, S.u, p.x, p.y); fn(g); g.restore();
    },

    // ---------- 0. КОВШИК ----------
    // Синяя эмаль в крапинку, какая была у каждой бабушки: сколы до чёрной
    // стали, ржавые подтёки, дно в копоти, внутри накипь. Ручку сто раз
    // чинили — держится на чёрной изоленте.
    scoop: {
        id: 'scoop', r: 0.104, h: 0.125, prof: t => KitchenPotPaint.bowl(0.72, 0.24, 0.9)(t), out: [0.138, 0.012], handle: 'long', gripY: 9, move: 'rattle',
        draw(S) {
            const C = this.C(), B = C.blue, W = C.white, K = C.chip, g = S.g, T = { hi: K.hi, 500: K[500], lo: K.deep }, r = this.rng(41);
            // Черенок — за боком: приварен к нему изнутри накладки.
            this.stick(S, 0.8, 0.012, h => {
                h.scale(0.86, 1);            // короче: конец с дыркой должен войти в кадр плиты
                const box = new Path2D('M-0.004 -0.009 L0.05 -0.0085 C0.09 -0.009 0.12 -0.0125 0.143 -0.0125 C0.153 -0.0125 0.157 -0.007 0.157 0 C0.157 0.007 0.153 0.0125 0.143 0.0125 C0.12 0.0125 0.09 0.0085 0.05 0.0085 L-0.004 0.009 Z');
                h.save(); h.translate(0.002, 0.004); h.fillStyle = this.A(PALETTE.kitchenRoom.shadow, 0.35); h.fill(box); h.restore();
                const q = h.createLinearGradient(0, -0.0125, 0, 0.0125); [[0, B.lo], [0.18, B.hi], [0.3, B.spec], [0.42, B.hi], [0.7, B[500]], [1, B.deep]].forEach(s => q.addColorStop(s[0], s[1]));
                h.fillStyle = q; h.fill(box);
                h.save(); h.clip(box);
                for (let i = 0; i < 40; i++) { h.fillStyle = this.A(B.speck, 0.5 + r() * 0.4); h.beginPath(); h.arc(r() * 0.155, (r() - 0.5) * 0.024, 0.0004 + r() * 0.0006, 0, 7); h.fill(); }
                // Облезший конец с дыркой под гвоздь.
                h.fillStyle = K[500]; h.beginPath(); h.moveTo(0.16, -0.014); h.lineTo(0.137, -0.014); h.lineTo(0.141, -0.006); h.lineTo(0.134, 0.001); h.lineTo(0.14, 0.006); h.lineTo(0.136, 0.014); h.lineTo(0.16, 0.014); h.fill();
                h.strokeStyle = K.rust; h.lineWidth = 0.0016; h.beginPath(); h.moveTo(0.137, -0.014); h.lineTo(0.141, -0.006); h.lineTo(0.134, 0.001); h.lineTo(0.14, 0.006); h.lineTo(0.136, 0.014); h.stroke();
                h.restore();
                h.fillStyle = K.deep; h.beginPath(); h.ellipse(0.147, 0, 0.0036, 0.0048, 0, 0, 7); h.fill();
                h.strokeStyle = K.hi; h.lineWidth = 0.001; h.beginPath(); h.ellipse(0.147, 0, 0.0036, 0.0048, 0, 0.4, 2.8); h.stroke();
                // Изолента: витки внахлёст, хвост отклеился.
                for (let i = 0; i < 6; i++) {
                    const x = 0.046 + i * 0.0088, w = 0.0106, bow = 0.0112 + (i % 2) * 0.0004, k = i % 2 ? 0.0016 : -0.0012, v = new Path2D(`M${x + k} ${-bow} L${x + w + k} ${-bow} Q${x + w + 0.002} 0 ${x + w - k} ${bow} L${x - k} ${bow} Q${x + 0.002} 0 ${x + k} ${-bow} Z`);
                    const c = h.createLinearGradient(0, -bow, 0, bow); [[0, T.lo], [0.2, T.hi], [0.42, T[500]], [1, T.lo]].forEach(s => c.addColorStop(s[0], s[1]));
                    h.fillStyle = c; h.fill(v); h.strokeStyle = this.A(T.lo, 0.9); h.lineWidth = 0.0009; h.stroke(v);
                }
                h.fillStyle = T[500]; h.beginPath(); h.moveTo(0.05, 0.01); h.lineTo(0.0595, 0.0105); h.quadraticCurveTo(0.06, 0.018, 0.064, 0.0225); h.lineTo(0.0555, 0.0245); h.quadraticCurveTo(0.052, 0.017, 0.05, 0.01); h.fill();
                h.strokeStyle = T.lo; h.lineWidth = 0.0008; h.stroke();
            });
            S.fill(S.body(), B[500]);
            S.shade(this.gloss(B, { spec: 0.55, sky: 0.25 }));
            S.inBody(() => {
                for (let i = 0; i < 260; i++) {
                    const a = (r() - 0.5) * 3, t = r(), q = S.p(a, t), k = (0.0006 + r() * r() * 0.0013) * S.u;
                    g.fillStyle = this.A(B.speck, 0.35 + r() * 0.5); g.beginPath(); g.ellipse(q.x, q.y, k * Math.max(0.3, Math.cos(a)), k, 0, 0, 7); g.fill();
                }
                this.pane(S, -0.78, 0.46, 0.3, 0.4, 0.4);
                // Копоть снизу: языками, гуще у дна.
                S.soft(S.band(-0.2, 0.1, 0.01), this.A(K.deep, 0.85), 0.012);
                for (let i = 0; i < 14; i++) { const a = -1.4 + i * 0.22 + r() * 0.1, h = 0.12 + r() * 0.2; S.soft(S.band(-0.1, h, 0, a - 0.09, a + 0.09), this.A(K.deep, 0.28), 0.01); }
                this.streak(S, 0.42, 0.78, 0.4, 0.05, 0.75); this.streak(S, -0.2, 0.3, 0.02, 0.07, 0.5); this.streak(S, 0.95, 0.5, 0.2, 0.05, 0.5);
            });
            this.chip(S, 0.4, 0.8, 0.0135, 3); this.chip(S, -0.24, 0.34, 0.019, 8); this.chip(S, 0.93, 0.5, 0.0085, 12); this.chip(S, -0.95, 0.68, 0.007, 15); this.chip(S, 0.62, 0.12, 0.017, 21); this.chip(S, -0.62, 0.1, 0.012, 29);
            // Волосяные трещины эмали от сколов.
            [[0.4, 0.8, 0.75, 0.62], [0.4, 0.8, 0.1, 0.66], [-0.24, 0.34, -0.55, 0.46], [-0.24, 0.34, 0.08, 0.2]].forEach(q => {
                const P = []; for (let i = 0; i <= 6; i++) { const u = i / 6; P.push(S.p(q[0] + (q[2] - q[0]) * u + (r() - 0.5) * 0.05, q[1] + (q[3] - q[1]) * u + (r() - 0.5) * 0.04)); }
                S.line(P, K.deep, 0.0009, 0.7); S.line(P.map(p => ({ x: p.x + 0.4, y: p.y + 0.5 })), B.spec, 0.0006, 0.35);
            });
            this.weight(S, K.deep, 0.3, 0.45);
            this.outline(S, 0.6);
            // Накладка черенка: ржавая пластина на двух заклёпках.
            const m = S.p(-Math.PI / 2 + 0.24, 0.8), e = S.p(-Math.PI / 2 + 0.24, 0.72);
            g.fillStyle = B.lo; g.beginPath(); g.ellipse(m.x, (m.y + e.y) / 2 - 1, 0.0075 * S.u, 0.017 * S.u, 0, 0, 7); g.fill();
            g.strokeStyle = this.A(B.hi, 0.7); g.lineWidth = S.lw(0.0014); g.beginPath(); g.ellipse(m.x, (m.y + e.y) / 2 - 1, 0.0075 * S.u, 0.017 * S.u, 0, 3, 5); g.stroke();
            [m, e].forEach(q => this.rivet(S, { x: q.x, y: q.y - 1 }, 0.004, { hi: K.rustHi, lo: K.deep, spec: K.rustHi }));
            this.mouth(S, { bead: 0.0055, thick: 0.007, rim: { spec: K.hi, hi: K[500], 500: K[500], lo: K.deep, deep: K.deep }, inn: { spec: W.spec, hi: W[500], 500: W.lo, lo: W.deep, deep: K.hi }, shine: 0.55,
                inside: (P, far, near) => {
                    // Накипь кольцом и ржавая точка: внутри он не лучше.
                    const h = near.y - far.y;
                    S.soft(P.map(q => ({ x: q.x, y: q.y + h * 0.34 })), this.A(K.rust, 0.3), 0.006);
                } });
            // Оббитый борт: чёрный, с ржавыми и белыми щербинами.
            [[-0.5, 0.05], [0.25, 0.07], [0.7, 0.04], [2.4, 0.08], [-2.6, 0.06], [-1.2, 0.04]].forEach(([a, w], i) => S.line(S.arc(1, 0.004, a - w, a + w, 6), i % 2 ? W[500] : K.rustHi, 0.0034, 0.85));
            if (S.held) this.lip(S, { hi: K[500], lo: K.deep, deep: K.deep });
        }
    },

    // ---------- 1. С МАКАМИ ----------
    // Белая эмаль, красный борт, букет маков на боку. Целая, но эмаль уже
    // пошла сколами у дна и на ручке.
    poppy: {
        id: 'poppy', r: 0.132, h: 0.168, prof: t => KitchenPotPaint.bowl(0.8, 0.16, 0.985)(t), out: [0.042, 0.042], move: 'dig',
        draw(S) {
            const C = this.C(), W = C.white, R = C.red, g = S.g, E = { w: 0.0105, out: 0.036, lift: -0.004, square: 0.75, c: { spec: R.hi, hi: R.hi, 500: R[500], lo: R.lo }, plate: q => { this.rivet(S, q, 0.012, { spec: R.hi, hi: R[500], lo: R.lo }); } };
            [-1, 1].forEach(s => this.ear(S, s, 0.78, E));
            S.fill(S.body(), W[500]);
            S.shade([[0, W.deep], [0.05, this.mix(W.lo, PALETTE.kitchenRoom.sky.top, 0.35)], [0.12, W[500]], [0.24, W.hi], [0.42, W.hi], [0.6, W[500]], [0.8, W.lo], [0.9, this.mix(W.lo, PALETTE.kitchenRoom.tile.hi, 0.5)], [1, W.deep]]);
            S.inBody(() => {
                // Красная отводка у борта и у дна.
                S.fill(S.band(0.905, 0.925, 0.0004), R[500]);
                S.fill(S.band(0.06, 0.075, 0.0004), R[500]);
                this.bouquet(S, -0.02, 0.47, 1);
                this.bouquet(S, 1.22, 0.5, 0.8); this.bouquet(S, -1.25, 0.5, 0.8);
                this.pane(S, -0.86, 0.5, 0.24, 0.32, 0.5);
                S.fill(S.band(0.02, 0.9, 0.0002, 0.62, 1.5), S.grad(0.5, [[0.76, this.A(W.deep, 0)], [0.9, this.A(W.deep, 0.35)], [1, this.A(W.deep, 0.1)]]));
            });
            this.chip(S, 0.52, 0.1, 0.0105, 5); this.chip(S, -0.7, 0.2, 0.0075, 9); this.streak(S, 0.52, 0.07, 0.0, 0.05, 0.6);
            this.weight(S, C.chip.deep, 0.34, 0.3);
            this.outline(S, 0.45);
            [-1, 1].forEach(s => this.ear(S, s, 0.78, E, true));
            this.mouth(S, { rim: { spec: C.poppy.hi, hi: R.hi, 500: R[500], lo: R.lo, deep: R.lo }, inn: { spec: W.spec, hi: W.hi, 500: W[500], lo: W.lo, deep: W.deep }, shine: 0.6 });
            [[0.5, 0.05], [2.2, 0.06]].forEach(([a, w]) => S.line(S.arc(1, 0.004, a - w, a + w, 6), C.chip[500], 0.0032, 0.9));
            if (S.held) this.lip(S, { hi: R[500], lo: R.lo });
        }
    },
    // Букет: три мака, бутон, листья. Единицы рисунка — миллиметры.
    bouquet(S, a, t, k) {
        const P = this.C().poppy;
        S.decal(a, t, g => {
            g.scale(0.001 * k, 0.001 * k); g.lineCap = 'round'; g.lineJoin = 'round';
            const stem = (d, w) => { g.strokeStyle = P.leafLo; g.lineWidth = w + 1; const p = new Path2D(d); g.stroke(p); g.strokeStyle = P.leaf; g.lineWidth = w; g.stroke(p); };
            const leaf = (x, y, r, l) => { g.save(); g.translate(x, y); g.rotate(r); const p = new Path2D(`M0 0 C${l * 0.3} ${-l * 0.3} ${l * 0.75} ${-l * 0.26} ${l} 0 C${l * 0.7} ${l * 0.16} ${l * 0.3} ${l * 0.2} 0 0 Z`), q = g.createLinearGradient(0, -l * 0.25, 0, l * 0.2); q.addColorStop(0, P.leafHi); q.addColorStop(1, P.leaf); g.fillStyle = q; g.fill(p); g.strokeStyle = this.A(P.leafLo, 0.7); g.lineWidth = 0.7; g.beginPath(); g.moveTo(1, 0); g.quadraticCurveTo(l * 0.5, -l * 0.06, l * 0.94, 0); g.stroke(); g.restore(); };
            stem('M2 44 C0 28 -4 14 -4 -6', 1.5); stem('M4 44 C8 28 20 16 25 2', 1.4); stem('M0 44 C-6 30 -20 22 -27 10', 1.4); stem('M3 44 C8 20 12 -14 17 -29', 1.2);
            leaf(1, 38, -2.5, 27); leaf(3, 36, -0.55, 28); leaf(-5, 24, -2.75, 17); leaf(8, 25, -0.4, 17);
            const flower = (x, y, r, s, rot) => {
                g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s * 0.92);
                [[2.4, 0.9], [0.75, 0.9], [3.9, 1.04], [5.5, 1.04]].forEach(([b, w], i) => {
                    g.save(); g.rotate(b);
                    const p = new Path2D(`M0 0 C${-9 * w} -4 ${-12 * w} -13 ${-5 * w} -16.5 C${-2 * w} -15.2 ${2 * w} -18 ${5.5 * w} -16 C${12 * w} -12 ${9 * w} -4 0 0 Z`), q = g.createRadialGradient(0, 0, 1, 0, -8, 13);
                    q.addColorStop(0, P.lo); q.addColorStop(0.45, P[500]); q.addColorStop(1, i > 1 ? P.hi : P[500]); g.fillStyle = q; g.fill(p);
                    g.strokeStyle = this.A(P.lo, 0.65); g.lineWidth = 0.7; g.stroke(p);
                    g.strokeStyle = this.A(P.lo, 0.35); g.lineWidth = 0.5; [-4, 0, 4].forEach(u => { g.beginPath(); g.moveTo(0, -3); g.quadraticCurveTo(u * 0.7, -8, u, -14); g.stroke(); });
                    g.restore();
                });
                g.fillStyle = P.core; g.beginPath(); g.ellipse(0, 0, 4.3, 4, 0, 0, 7); g.fill();
                for (let i = 0; i < 12; i++) { const b = i * 0.52; g.fillStyle = P.core; g.beginPath(); g.arc(Math.cos(b) * 6.2, Math.sin(b) * 5.8, 0.75, 0, 7); g.fill(); }
                g.fillStyle = P.leafHi; g.beginPath(); g.ellipse(-0.4, -0.5, 1.9, 1.7, 0, 0, 7); g.fill();
                g.restore();
            };
            flower(-27, 7, 0, 0.92, -0.35); flower(26, -1, 0, 0.98, 0.4); flower(-3, -14, 0, 1.22, 0);
            // Бутон.
            g.fillStyle = P[500]; g.beginPath(); g.ellipse(17.6, -35, 3, 4.6, 0.25, 0, 7); g.fill();
            g.fillStyle = P.leaf; g.beginPath(); g.moveTo(13.4, -34); g.quadraticCurveTo(16, -27, 19.6, -29.4); g.quadraticCurveTo(22, -32, 21, -35.4); g.quadraticCurveTo(18, -31, 13.4, -34); g.fill();
        });
    },

    // ---------- 2. СТОЛОВСКАЯ ----------
    // Мятый алюминий из школьной столовой: матовый, исцарапанный, бок в
    // вмятинах, инвентарный номер красной краской с подтёком.
    canteen: {
        id: 'canteen', r: 0.15, h: 0.162, prof: t => KitchenPotPaint.bowl(0.84, 0.12, 0.955)(t), out: [0.05, 0.05], earY: 0.8, move: 'ladle',
        draw(S) {
            const C = this.C(), A = C.alu, R = C.red, g = S.g, r = this.rng(77), E = { w: 0.0085, out: 0.04, lift: 0.004, spread: 0.36, square: 0.6, c: A, plate: null };
            [-1, 1].forEach(s => this.ear(S, s, 0.8, E));
            S.fill(S.body(), A[500]);
            S.shade([[0, A.deep], [0.06, A.lo], [0.14, A[500]], [0.3, A.hi], [0.4, A.hi], [0.56, A[500]], [0.76, A.lo], [0.88, this.mix(A[500], PALETTE.kitchenRoom.tile[500], 0.35)], [0.96, A.lo], [1, A.deep]]);
            S.inBody(() => {
                // Токарные риски по кругу и царапины тёркой.
                for (let i = 0; i < 46; i++) { const t = r(); S.line(S.arc(t, 0, -1.5, 1.5, 14), r() < 0.5 ? A.spec : A.deep, 0.0006, 0.1 + r() * 0.14); }
                for (let i = 0; i < 60; i++) { const a = (r() - 0.5) * 2.6, t = 0.1 + r() * 0.8, d = (r() - 0.5) * 0.5, l = 0.05 + r() * 0.13; S.line([S.p(a, t), S.p(a + l, t + d * 0.3)], r() < 0.6 ? A.spec : A.deep, 0.0006, 0.22); }
                // Вмятины: сверху тень, снизу свет — ямка, а не шишка.
                [[-0.62, 0.34, 0.03], [0.86, 0.52, 0.026], [0.3, 0.16, 0.022], [-1.05, 0.7, 0.018]].forEach(([a, t, w]) => S.decal(a, t, q => {
                    let e = q.createLinearGradient(0, -w, 0, w); [[0, this.A(A.deep, 0)], [0.25, this.A(A.deep, 0.55)], [0.5, this.A(A.lo, 0.2)], [0.78, this.A(A.spec, 0.8)], [1, this.A(A.spec, 0)]].forEach(s => e.addColorStop(s[0], s[1]));
                    q.save(); q.beginPath(); q.ellipse(0, 0, w * 1.25, w * 0.8, 0.2, 0, 7); q.clip(); q.fillStyle = e; q.fillRect(-w * 2, -w, w * 4, w * 2); q.restore();
                    e = q.createRadialGradient(0, 0, w * 0.6, 0, 0, w * 1.25); e.addColorStop(0, this.A(A[500], 0)); e.addColorStop(1, this.A(A[500], 0.6));
                }));
                S.soft(S.band(-0.2, 0.06, 0.01), this.A(C.chip.deep, 0.75), 0.014);
                // Номер: кистью, от руки, с подтёком.
                S.decal(0.02, 0.5, q => {
                    q.scale(0.001, 0.001); q.lineCap = 'round'; q.lineJoin = 'round';
                    const N = new Path2D('M13 -27 L-11 -26 L-13 -4 C-4 -10 14 -10 15 7 C16 25 -6 30 -16 19');
                    q.strokeStyle = this.A(R.lo, 0.9); q.lineWidth = 8.4; q.stroke(N); q.strokeStyle = R[500]; q.lineWidth = 7; q.stroke(N);
                    q.strokeStyle = this.A(R.hi, 0.7); q.lineWidth = 1.6; q.stroke(new Path2D('M11 -28.6 L-12 -27.6 L-14.6 -6 M2 -9.6 C10 -8.4 16.6 -3 16.6 8'));
                    q.strokeStyle = R[500]; q.lineWidth = 2.6; q.stroke(new Path2D('M-6 24 L-6.4 38')); q.beginPath(); q.arc(-6.4, 39, 2.2, 0, 7); q.fillStyle = R[500]; q.fill();
                    // Краска местами стёрлась до металла.
                    for (let i = 0; i < 26; i++) { q.strokeStyle = this.A(A.hi, 0.75); q.lineWidth = 0.6 + r() * 0.8; const x = -16 + r() * 34, y = -30 + r() * 56; q.beginPath(); q.moveTo(x, y); q.lineTo(x + 3 + r() * 5, y + (r() - 0.5) * 3); q.stroke(); }
                });
            });
            this.weight(S, A.deep, 0.3, 0.42);
            this.outline(S, 0.5);
            // Уши на пластинах с парой заклёпок.
            [-1, 1].forEach(s => {
                if (S.held && s > 0) return;
                const a = s * (Math.PI / 2 - 0.34);
                S.fill([S.p(a - 0.06, 0.87), S.p(a + 0.06, 0.87), S.p(a + 0.06, 0.72), S.p(a - 0.06, 0.72)], S.fall(0.87, 0.72, [[0, A.hi], [1, A.lo]]));
                this.ear(S, s, 0.8, E, true);
                [0.845, 0.745].forEach(t => this.rivet(S, S.p(a, t), 0.0042, A));
            });
            this.mouth(S, { bead: 0.006, thick: 0.007, rim: A, inn: { spec: A.spec, hi: A.hi, 500: A[500], lo: A.lo, deep: A.deep }, shine: 0.25 });
            if (S.held) this.lip(S, A);
        }
    },

    // ---------- 3. КАЗАН ----------
    // Чугун: чёрный, шершавый, пузатый, вековой нагар с масляным блеском.
    // Литые уши с дырками, ободок-рёбрышко.
    kazan: {
        id: 'kazan', r: 0.145, h: 0.165, prof: t => t > 0.78 ? 1 - 0.018 * Math.sin((1 - t) / 0.22 * Math.PI) : 0.6 + 0.43 * Math.pow(Math.sin(Math.min(1, t / 0.74) * Math.PI / 2), 0.8) - 0.03 * Math.max(0, (t - 0.5) / 0.28), out: [0.05, 0.05], earY: 0.8, move: 'skim',
        draw(S) {
            const C = this.C(), I = C.iron, g = S.g, r = this.rng(13);
            const lug = s => {
                if (S.held && s > 0) return;
                const O = [], N = [], n = 16;
                for (let i = 0; i <= n; i++) { const u = i / n, a = s * (Math.PI / 2 - 0.36 + 0.72 * u), b = Math.pow(Math.sin(Math.PI * u), 0.5); O.push(S.at(S.rad(0.86) - 0.006 + 0.046 * b, a, 0.86 * S.k.h + 0.003 * b)); if (i > 2 && i < n - 2) N.push(S.at(S.rad(0.86) + 0.006 + 0.02 * Math.pow(Math.sin(Math.PI * (i - 3) / (n - 6)), 0.6), a, 0.86 * S.k.h + 0.003)); }
                const th = 0.0095 * S.u;
                S.fill(O.map(q => ({ x: q.x, y: q.y + th })).concat(O.slice().reverse()), I.deep);
                const y0 = Math.min(...O.map(q => q.y)), y1 = Math.max(...O.map(q => q.y)), q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, I.hi); q.addColorStop(0.5, I[500]); q.addColorStop(1, I.lo);
                S.fill(O, q); S.line(O, I.spec, 0.0014, 0.5);
                S.fill(N, this.A(PALETTE.kitchenRoom.shadow, 0.85));
            };
            lug(-1); lug(1);
            S.fill(S.body(), I[500]);
            S.shade([[0, I.deep], [0.07, I.lo], [0.17, I[500]], [0.29, I.hi], [0.36, this.mix(I.hi, I.spec, 0.45)], [0.43, I.hi], [0.58, I[500]], [0.78, I.lo], [0.9, this.mix(I.lo, PALETTE.kitchenRoom.cab[500], 0.3)], [1, I.deep]]);
            S.inBody(() => {
                // Литьё: зерно — светлая крапина и тёмная ямка рядом.
                for (let i = 0; i < 900; i++) {
                    const a = (r() - 0.5) * 3.1, t = r(), q = S.p(a, t), k = (0.0006 + r() * 0.0011) * S.u, w = Math.max(0.3, Math.cos(a));
                    g.fillStyle = this.A(I.deep, 0.32); g.beginPath(); g.ellipse(q.x + k * 0.5, q.y + k * 0.5, k * w, k * 0.8, 0, 0, 7); g.fill();
                    g.fillStyle = this.A(I.spec, 0.1 + r() * 0.12); g.beginPath(); g.ellipse(q.x, q.y, k * w * 0.8, k * 0.6, 0, 0, 7); g.fill();
                }
                // Свет сходит на нет к дну: пузо уходит под себя.
                const f = S.fall(0.62, 0, [[0, this.A(I.deep, 0)], [1, this.A(I.deep, 0.8)]]); S.fill(S.body(), f);
                // Масляный отблеск окна на выпуклости.
                S.soft(S.band(0.56, 0.72, 0, -0.75, -0.42), this.A(I.spec, 0.75), 0.006);
                S.soft(S.band(0.46, 0.52, 0, -0.7, -0.45), this.A(I.spec, 0.4), 0.005);
                // Старый жир потёками у борта — бурый, почти чёрный.
                [[-0.3, 0.55], [0.22, 0.45], [0.66, 0.6], [1.0, 0.5]].forEach(([a, t]) => { S.soft(S.band(t, 0.86, 0, a - 0.05, a + 0.05), this.A(C.chip.rust, 0.3), 0.006); });
                S.fill(S.band(0.775, 0.8, 0.0012), S.grad(0.8, [[0, I.lo], [0.32, I.spec], [0.5, I.hi], [1, I.lo]]));
                S.fill(S.band(0.755, 0.775, 0.0008), this.A(I.deep, 0.7));
            });
            this.weight(S, I.deep, 0.5, 0.5);
            this.outline(S, 0.7);
            this.mouth(S, { bead: 0.008, thick: 0.013, rim: { spec: I.spec, hi: I.hi, 500: I[500], lo: I.lo, deep: I.deep }, inn: { spec: I.spec, hi: I.hi, 500: I[500], lo: I.lo, deep: I.deep }, shine: 0.45 });
            if (S.held) this.lip(S, { hi: I[500], lo: I.deep });
        }
    },

    // ---------- 4. НЕРЖАВЕЙКА ----------
    // Прежняя кастрюля кухни, без изменений: на плите её рисует
    // kitchen-room-paint-pot.js, в прихватке — KitchenHeldPaint.
    steel: {
        id: 'steel', r: 0.14, h: 0.2, prof: () => 1, straight: true, out: [0.06, 0.06], move: 'whirl',
        draw(S) { if (S.held) KitchenHeldPaint.steelPot(S.g); else KitchenRoomPaint.steelPot(); }
    }
});
KitchenPotPaint.LIST.push(KitchenPotPaint.scoop, KitchenPotPaint.poppy, KitchenPotPaint.canteen, KitchenPotPaint.kazan, KitchenPotPaint.steel);
