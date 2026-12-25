// ================= КУХНЯ: КАСТРЮЛИ, СТУПЕНИ 5–8 =================
// Продолжение KitchenPotPaint: кованая медь, красный чугун, чёрная
// керамика с подсветкой и последняя — парящая, с тройным дном.
Object.assign(KitchenPotPaint, {
    // ---------- 5. МЕДЬ ----------
    // Ручная ковка: бок в гранях от молотка, лужёное нутро, литые латунные
    // ручки на трёх заклёпках. Такая висит у шефа над плитой.
    copper: {
        id: 'copper', r: 0.15, h: 0.158, prof: t => KitchenPotPaint.bowl(0.88, 0.1, 0.985)(t), out: [0.054, 0.054], earY: 0.76, move: 'beat',
        draw(S) {
            const C = this.C(), U = C.copper, B = PALETTE.kitchenScene.knife.brass, Br = { spec: B.hi, hi: B[100], 500: B[500], lo: B.lo }, g = S.g, r = this.rng(5);
            const E = { w: 0.0125, out: 0.043, lift: 0.012, spread: 0.36, square: 0.62, c: Br };
            [-1, 1].forEach(s => this.ear(S, s, 0.76, E));
            S.fill(S.body(), U[500]);
            S.shade([[0, U.deep], [0.05, U.lo], [0.1, this.mix(U.hi, PALETTE.kitchenRoom.sky.top, 0.3)], [0.16, U[500]], [0.27, U.hi], [0.33, U.spec], [0.38, U.hi], [0.5, U[500]], [0.68, U.lo], [0.8, this.mix(U.lo, U.deep, 0.4)], [0.9, this.mix(U[500], PALETTE.kitchenRoom.tile.hi, 0.35)], [0.96, U.lo], [1, U.deep]]);
            S.inBody(() => {
                // Чеканка: ряды граней внахлёст; у каждой светлый верх слева и
                // тень справа снизу — вогнутая лунка.
                const rows = 12;
                for (let j = 0; j < rows; j++) {
                    const t = 0.05 + (j + 0.5) / rows * 0.86, w = 0.0132;
                    for (let a = -1.5 + (j % 2) * 0.046; a < 1.5; a += 0.092) S.decal(a + (r() - 0.5) * 0.012, t + (r() - 0.5) * 0.008, q => {
                        const k = 0.85 + r() * 0.25, x = w * 0.52 * k;
                        let e = q.createRadialGradient(x * 0.25, x * 0.3, 0, 0, 0, x * 1.05); e.addColorStop(0, this.A(U.spec, 0.32 + r() * 0.16)); e.addColorStop(0.6, this.A(U.hi, 0.12)); e.addColorStop(1, this.A(U.deep, 0));
                        q.fillStyle = e; q.beginPath(); q.arc(0, 0, x, 0, 7); q.fill();
                        q.strokeStyle = this.A(U.deep, 0.34); q.lineWidth = 0.0009; q.beginPath(); q.arc(0, 0, x, 3.5, 5.6); q.stroke();
                        q.strokeStyle = this.A(U.spec, 0.4); q.beginPath(); q.arc(0, 0, x, 0.4, 2.3); q.stroke();
                    });
                }
                S.fill(S.band(0, 1, 0, -0.66, -0.36), S.grad(0.5, [[0.2, this.A(U.spec, 0)], [0.29, this.A(U.spec, 0.38)], [0.36, this.A(U.spec, 0)]]));
                // Побежалость у дна: медь на огне радужится.
                S.fill(S.band(0, 0.3), S.fall(0.3, 0, [[0, this.A(C.jet.edge, 0)], [0.6, this.A(C.jet.edge, 0.2)], [1, this.A(C.jet.lo, 0.32)]]));
                S.fill(S.band(0.93, 0.965, 0.0005), S.grad(0.9, [[0, U.lo], [0.31, U.spec], [0.5, U.hi], [0.8, U.lo], [1, U.deep]]));
            });
            this.weight(S, U.deep, 0.35, 0.4);
            this.outline(S, 0.5);
            [-1, 1].forEach(s => {
                if (S.held && s > 0) return;
                const a = s * (Math.PI / 2 - 0.36);
                S.decal(a, 0.76, q => {
                    const p = new Path2D('M0 -0.026 C0.013 -0.024 0.016 -0.01 0.0135 0 C0.016 0.01 0.013 0.024 0 0.026 C-0.013 0.024 -0.016 0.01 -0.0135 0 C-0.016 -0.01 -0.013 -0.024 0 -0.026 Z'), e = q.createLinearGradient(0, -0.026, 0, 0.026);
                    e.addColorStop(0, Br.hi); e.addColorStop(0.5, Br[500]); e.addColorStop(1, Br.lo); q.fillStyle = this.A(PALETTE.kitchenRoom.shadow, 0.4); q.save(); q.translate(0.002, 0.003); q.fill(p); q.restore(); q.fillStyle = e; q.fill(p); q.strokeStyle = this.A(Br.lo, 0.8); q.lineWidth = 0.001; q.stroke(p);
                });
                this.ear(S, s, 0.76, E, true);
                [0.87, 0.65].forEach(t => this.rivet(S, S.p(a, t), 0.0046, U));
            });
            this.mouth(S, { bead: 0.006, thick: 0.009, rim: U, inn: { spec: C.tin.hi, hi: C.tin.hi, 500: C.tin[500], lo: C.tin.lo, deep: C.tin.deep }, shine: 0.5 });
            if (S.held) this.lip(S, U);
        }
    },

    // ---------- 6. КРАСНЫЙ ЧУГУН ----------
    // Жаровня под эмалью: огонь снизу — алый кверху; пузатая, с широкими
    // ушами, отлитыми вместе с боком. Мешает сама — механизмом на борту.
    cocotte: {
        id: 'cocotte', r: 0.146, h: 0.17, prof: t => KitchenPotPaint.bowl(0.78, 0.3, 0.99)(t), out: [0.05, 0.05], earY: 0.84, move: 'crank',
        draw(S) {
            const C = this.C(), F = C.flame, W = C.white, g = S.g;
            const lug = s => {
                if (S.held && s > 0) return;
                const O = [], N = [], n = 18, y = 0.84;
                for (let i = 0; i <= n; i++) { const u = i / n, a = s * (Math.PI / 2 - 0.42 + 0.84 * u), b = Math.pow(Math.sin(Math.PI * u), 0.42); O.push(S.at(S.rad(y) - 0.004 + 0.044 * b, a, y * S.k.h + 0.004 * b)); if (i > 3 && i < n - 3) N.push(S.at(S.rad(y) + 0.008 + 0.019 * Math.pow(Math.sin(Math.PI * (i - 4) / (n - 8)), 0.5), a, y * S.k.h + 0.003)); }
                const th = 0.012 * S.u, y0 = Math.min(...O.map(q => q.y)), y1 = Math.max(...O.map(q => q.y)), q = g.createLinearGradient(0, y0, 0, y1);
                S.fill(O.map(p => ({ x: p.x, y: p.y + th })).concat(O.slice().reverse()), F.deep); S.fill(O.map(p => ({ x: p.x, y: p.y + th * 0.6 })), F.lo);
                q.addColorStop(0, F.hi); q.addColorStop(0.45, F[500]); q.addColorStop(1, F.lo); S.fill(O, q); S.line(O.slice(1, -1), F.spec, 0.0018, 0.7);
                S.fill(N, this.A(PALETTE.kitchenRoom.shadow, 0.75));
            };
            lug(-1); lug(1);
            S.fill(S.body(), F[500]);
            S.shade(this.gloss(F, { spec: 0.75, sky: 0.3, tile: 0.35 }));
            S.inBody(() => {
                // Огонь: низ и верх темнее, середина горит оранжевым.
                S.fill(S.body(), S.fall(1, 0, [[0, this.A(F.lo, 0.62)], [0.3, this.A(F.lo, 0.12)], [0.55, this.A(F.hi, 0.3)], [0.8, this.A(F.lo, 0.15)], [1, this.A(F.deep, 0.75)]]));
                this.pane(S, -0.8, 0.44, 0.27, 0.36, 0.62);
                S.soft(S.band(0.2, 0.3, 0, -0.75, -0.3), this.A(F.spec, 0.3), 0.008);
                // Рёбрышки у борта и у дна.
                [[0.9, 0.022], [0.12, 0.018]].forEach(([t, w]) => { S.fill(S.band(t - w, t, 0.001), S.grad(0.9, [[0, F.lo], [0.31, F.spec], [0.45, F.hi], [0.7, F[500]], [1, F.deep]])); S.line(S.arc(t - w - 0.008, 0, -1.55, 1.55), F.deep, 0.0018, 0.45); });
                // Латунный медальон.
                S.decal(0.02, 0.52, q => {
                    const B = PALETTE.kitchenScene.knife.brass, disc = (r, a, b) => { const e = q.createLinearGradient(-r, -r, r, r); e.addColorStop(0, a); e.addColorStop(1, b); q.fillStyle = e; q.beginPath(); q.arc(0, 0, r, 0, 7); q.fill(); };
                    q.fillStyle = this.A(F.deep, 0.5); q.beginPath(); q.arc(0.001, 0.003, 0.0265, 0, 7); q.fill();
                    disc(0.0255, B.hi, B.lo); disc(0.0215, B[500], B[100]); disc(0.0198, B[100], B[500]);
                    // На нём — язык пламени.
                    const p = new Path2D('M0 -0.014 C0.003 -0.008 0.0105 -0.004 0.0105 0.004 C0.0105 0.01 0.006 0.0135 0 0.0135 C-0.006 0.0135 -0.0105 0.01 -0.0105 0.004 C-0.0105 0 -0.008 -0.002 -0.0065 -0.005 C-0.005 -0.002 -0.0035 -0.001 -0.0025 -0.0015 C-0.004 -0.006 -0.003 -0.011 0 -0.014 Z');
                    q.fillStyle = B.lo; q.fill(p); q.save(); q.translate(-0.0006, -0.0008); q.fillStyle = B.hi; q.fill(p); q.restore();
                });
            });
            this.weight(S, F.deep, 0.4, 0.45);
            this.outline(S, 0.55);
            this.mouth(S, { bead: 0.008, thick: 0.013, rim: F, inn: { spec: W.spec, hi: F.cream, 500: this.mix(F.cream, W.lo, 0.5), lo: W.lo, deep: W.deep }, shine: 0.5 });
            if (S.held) this.lip(S, F);
        }
    },

    // ---------- 7. УМНАЯ ----------
    // Чёрная керамика, зеркальный пояс, дуга подсветки и сенсорная панель:
    // градусник и язычки нагрева — без единого слова.
    smart: {
        id: 'smart', r: 0.142, h: 0.192, prof: t => KitchenPotPaint.bowl(0.9, 0.1, 1)(t), out: [0.048, 0.048], earY: 0.84, move: 'mixer',
        draw(S) {
            const C = this.C(), M = C.smart, St = PALETTE.kitchenScene.steel, Cr = { spec: St.spec, hi: St[100], 500: St[500], lo: St[900] }, g = S.g;
            const E = { w: 0.0165, out: 0.038, spread: 0.34, square: 0.45, c: { spec: M.hi, hi: M.hi, 500: M[500], lo: M.deep } };
            [-1, 1].forEach(s => this.ear(S, s, 0.84, E));
            S.fill(S.body(), M[500]);
            S.shade([[0, M.deep], [0.04, M.hi], [0.075, this.mix(M.hi, PALETTE.kitchenRoom.sky.top, 0.55)], [0.1, M[500]], [0.2, M[500]], [0.27, M.hi], [0.3, this.mix(M.hi, M.spec, 0.6)], [0.33, M.hi], [0.4, M[500]], [0.7, M.lo], [0.86, M[500]], [0.92, this.mix(M.hi, PALETTE.kitchenRoom.tile[500], 0.4)], [0.95, M.lo], [1, M.deep]]);
            S.inBody(() => {
                this.pane(S, -0.84, 0.5, 0.2, 0.3, 0.5);
                // Зеркальные пояса.
                [[0.1, 0.16], [0.86, 0.885]].forEach(([a, b]) => { S.fill(S.band(a, b, 0.0008), S.grad(0.5, [[0, St[900]], [0.08, St[100]], [0.18, St[500]], [0.3, St.spec], [0.42, St[300]], [0.6, St[700]], [0.8, St[100]], [0.92, St[500]], [1, St[900]]])); S.line(S.arc(a, 0.0008, -1.55, 1.55), M.deep, 0.0016, 0.8); });
                // Светящаяся дуга над нижним поясом.
                S.soft(S.band(0.195, 0.235, 0), this.A(M.led, 0.75), 0.014);
                S.fill(S.band(0.205, 0.222, 0.0006), S.grad(0.2, [[0, M.ledLo], [0.2, M.led], [0.32, M.spec], [0.45, M.led], [0.8, M.led], [1, M.ledLo]]));
                // Панель: стекло, градусник, три язычка, кольцо-ползунок.
                S.decal(0.04, 0.54, q => {
                    q.scale(0.001, 0.001); q.lineCap = 'round'; q.lineJoin = 'round';
                    const box = new Path2D('M-35 -20 h70 a8 8 0 0 1 8 8 v24 a8 8 0 0 1 -8 8 h-70 a8 8 0 0 1 -8 -8 v-24 a8 8 0 0 1 8 -8 Z'), e = q.createLinearGradient(-40, -20, 40, 20);
                    e.addColorStop(0, M.lo); e.addColorStop(1, M.deep); q.fillStyle = e; q.fill(box); q.strokeStyle = this.A(M.hi, 0.9); q.lineWidth = 1.1; q.stroke(box);
                    const glow = (p, col, w) => { q.save(); q.strokeStyle = this.A(col, 0.28); q.lineWidth = w + 3.4; q.stroke(p); q.strokeStyle = col; q.lineWidth = w; q.stroke(p); q.restore(); };
                    glow(new Path2D('M-30 -11 v11.5 M-30 6 m-3.6 0 a3.6 3.6 0 1 0 7.2 0 a3.6 3.6 0 1 0 -7.2 0'), M.led, 2);
                    [-14, 0, 14].forEach((x, i) => { const p = new Path2D(`M${x} -11 C${x + 3} -5 ${x + 7} -2 ${x + 6} 5 C${x + 5} 11 ${x - 5} 11 ${x - 6} 5 C${x - 6.4} 1 ${x - 3} -1 ${x - 2} -4 C${x} -5 ${x} -8 ${x} -11 Z`); if (i < 2) { q.fillStyle = this.A(M.led, 0.3); q.fill(p); } glow(p, i < 2 ? M.led : M.ledLo, 1.5); });
                    glow(new Path2D('M36.5 0 a7.5 7.5 0 1 1 -7.5 -7.5'), M.ok, 2.2); q.fillStyle = M.spec; q.beginPath(); q.arc(29, -7.5, 1.8, 0, 7); q.fill();
                    q.fillStyle = this.A(M.spec, 0.1); q.beginPath(); q.moveTo(-43, -20); q.lineTo(-8, -20); q.lineTo(-24, 20); q.lineTo(-43, 20); q.fill();
                });
            });
            this.weight(S, M.deep, 0.4, 0.5);
            this.outline(S, 0.6);
            [-1, 1].forEach(s => { this.ear(S, s, 0.84, E, true); if (!(S.held && s > 0)) { const q = S.p(s * (Math.PI / 2 - 0.34), 0.84); g.fillStyle = Cr[500]; g.beginPath(); g.ellipse(q.x, q.y, 0.008 * S.u, 0.012 * S.u, 0, 0, 7); g.fill(); this.rivet(S, q, 0.007, Cr); } });
            this.mouth(S, { bead: 0.006, thick: 0.01, rim: { spec: St.spec, hi: St[100], 500: St[500], lo: St[700], deep: St[900] }, inn: { spec: M.spec, hi: M.hi, 500: M[500], lo: M.lo, deep: M.deep }, shine: 0.6 });
            if (S.held) this.lip(S, { hi: St[100], lo: St[700] });
        }
    },

    // ---------- 8. ПОСЛЕДНЯЯ ----------
    // Из будущего и до неприличия дорогая: перламутровый корпус, золото,
    // самоцветы по борту. Тройное дно — три кольца, парящие друг над другом
    // на плазме. Двойная подгазовка — по баллону с каждого бока, с трубками
    // под дно. Ставят в неё, для смеха, строительный миксер (gluttony-beton.js).
    ultra: {
        id: 'ultra', r: 0.15, h: 0.205, out: [0.06, 0.06], earY: 0.66, move: 'beton',
        // Корпус начинается с t = 0.27: ниже — кольца дна.
        prof: t => t < 0.26 ? 0.86 : 0.9 + 0.1 * Math.pow(Math.min(1, (t - 0.26) / 0.5), 0.6), base: 0.27,
        draw(S) {
            const C = this.C(), G = C.gold, J = C.jet, W = C.white, N = C.nos, g = S.g, St = PALETTE.kitchenScene.steel, H = S.k.h;
            const gold = [[0, G.deep], [0.06, G.lo], [0.13, G.hi], [0.2, G[500]], [0.3, G.spec], [0.38, G.hi], [0.54, G[500]], [0.74, G.lo], [0.88, G.hi], [0.95, G.lo], [1, G.deep]];
            // Свечение под всем и между кольцами.
            S.soft(S.oval(0.02, 0.012), this.A(J.lo, 0.9), 0.02);
            S.fill(S.band(0, 0.27, -0.022), S.grad(0.1, [[0, J.lo], [0.2, J[500]], [0.35, J.core], [0.6, J.hi], [0.85, J[500]], [1, J.edge]]));
            [0.045, 0.125, 0.205].forEach(t => S.soft(S.band(t - 0.012, t + 0.012, 0), this.A(J.hi, 0.9), 0.006));
            // Три дна: сталь, медь, золото — снизу вверх всё дороже.
            const ring = (t0, t1, d, c) => { S.fill(S.oval(t1, d), S.grad(t1, c)); S.fill(S.band(t0, t1, d), S.grad(t0, c)); S.line(S.arc(t0, d, -1.57, 1.57), PALETTE.kitchenRoom.shadow, 0.0016, 0.6); S.line(S.arc(t1, d, -1.4, 1.4), G.spec, 0.0012, 0.7); };
            const U = C.copper;
            ring(0, 0.036, 0.012, [[0, St[900]], [0.12, St[100]], [0.3, St.spec], [0.5, St[500]], [0.8, St[700]], [0.9, St[100]], [1, St[900]]]);
            ring(0.08, 0.116, 0.006, [[0, U.deep], [0.12, U.hi], [0.3, U.spec], [0.5, U[500]], [0.8, U.lo], [0.9, U.hi], [1, U.deep]]);
            ring(0.16, 0.196, 0, gold);
            // Подгазовка: баллон с каждого бока, на хомутах.
            const tank = s => {
                if (S.held && s > 0) return;
                const o = S.at(S.rad(0.6) + 0.024, s * (Math.PI / 2 - 0.1), 0.6 * H), u = S.u, w = 0.0185 * u, h = 0.05 * u;
                g.save(); g.translate(o.x, o.y);
                // Трубка под дно, в самую плазму.
                const e = S.at(S.rad(0.1) + 0.004, s * (Math.PI / 2 - 0.35), 0.12 * H), pipe = (c, k) => { g.strokeStyle = c; g.lineWidth = k * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, h * 0.9); g.bezierCurveTo(0, h * 1.5, (e.x - o.x) * 0.3, e.y - o.y, e.x - o.x, e.y - o.y); g.stroke(); };
                pipe(St[900], 0.0085); pipe(St[300], 0.006); pipe(St.spec, 0.0018);
                const b = new Path2D(`M${-w} ${-h * 0.62} C${-w} ${-h * 1.02} ${w} ${-h * 1.02} ${w} ${-h * 0.62} L${w} ${h * 0.72} C${w} ${h * 1.02} ${-w} ${h * 1.02} ${-w} ${h * 0.72} Z`), q = g.createLinearGradient(-w, 0, w, 0);
                [[0, N.lo], [0.16, N[500]], [0.32, N.hi], [0.4, W.spec], [0.48, N.hi], [0.68, N[500]], [1, N.lo]].forEach(t => q.addColorStop(t[0], t[1]));
                g.fillStyle = St[700]; g.fillRect(-w * 0.34, -h * 1.22, w * 0.68, h * 0.34); g.fillStyle = N.cap; g.beginPath(); g.ellipse(0, -h * 1.24, w * 0.62, w * 0.3, 0, 0, 7); g.fill(); g.fillStyle = this.A(W.spec, 0.6); g.beginPath(); g.ellipse(-w * 0.2, -h * 1.27, w * 0.2, w * 0.09, 0, 0, 7); g.fill();
                g.fillStyle = q; g.fill(b); g.strokeStyle = this.A(PALETTE.kitchenRoom.shadow, 0.5); g.lineWidth = S.lw(0.002); g.stroke(b);
                // Язык пламени на баллоне и золотые хомуты.
                g.save(); g.clip(b); g.fillStyle = J.hi; g.beginPath(); g.moveTo(0, -h * 0.36); g.bezierCurveTo(w * 0.3, -h * 0.1, w * 0.62, 0, w * 0.5, h * 0.22); g.bezierCurveTo(w * 0.36, h * 0.42, -w * 0.36, h * 0.42, -w * 0.5, h * 0.22); g.bezierCurveTo(-w * 0.6, h * 0.05, -w * 0.2, 0, 0, -h * 0.36); g.fill();
                [-0.52, 0.5].forEach(y => { const m = g.createLinearGradient(-w, 0, w, 0); gold.forEach(t => m.addColorStop(t[0], t[1])); g.fillStyle = m; g.fillRect(-w * 1.1, h * y, w * 2.2, h * 0.13); });
                g.restore(); g.restore();
            };
            tank(-1); tank(1);
            // Корпус.
            const B0 = S.k.base, side = d => { const L = [], R = []; for (let i = 0; i <= 20; i++) { const t = B0 + (1 - B0) * i / 20; L.push(S.p(-Math.PI / 2, t, d)); R.unshift(S.p(Math.PI / 2, t, d)); } return L.concat(S.arc(1, d, -Math.PI / 2, -Math.PI * 1.5), R, S.arc(B0, d, Math.PI / 2, -Math.PI / 2)); }, B = side(0);
            const pearl = [[0, this.mix(W.deep, J.edge, 0.45)], [0.05, this.mix(W.lo, J.edge, 0.3)], [0.11, this.mix(W.hi, J.hi, 0.55)], [0.2, W[500]], [0.29, W.spec], [0.36, W.spec], [0.5, this.mix(W[500], C.gem[1], 0.1)], [0.64, this.mix(W.lo, C.gem[3], 0.3)], [0.78, this.mix(W.lo, J.lo, 0.22)], [0.88, this.mix(W.hi, C.gem[2], 0.22)], [0.95, W.lo], [1, this.mix(W.deep, J.edge, 0.5)]];
            for (let i = 0; i < 30; i++) { const a = B0 + (1 - B0) * i / 30; S.fill(S.band(a - (i ? 0.005 : 0), Math.min(1, a + (1 - B0) / 30 + 0.005)), S.grad(a, pearl)); }
            S.clip(B, () => {
                this.pane(S, -0.86, 0.58, 0.2, 0.26, 0.45);
                // Плазма светит на низ корпуса.
                S.fill(S.band(B0, 0.5), S.fall(0.5, B0, [[0, this.A(J[500], 0)], [0.7, this.A(J[500], 0.25)], [1, this.A(J.lo, 0.6)]]));
                S.fill(S.band(B0, B0 + 0.03, 0.001), S.grad(0.5, gold));
                S.fill(S.band(0.865, 0.955, 0.0012), S.grad(0.9, gold));
                S.line(S.arc(0.865, 0.0012, -1.56, 1.56), G.deep, 0.0014, 0.6);
                // Самоцветы по золотому поясу: огранка — светлый верх, тёмный низ.
                for (let i = -5; i <= 5; i++) S.decal(i * 0.27, 0.91, q => {
                    const c = C.gem[(i + 8) % 4], k = 0.0068, P = [[-k, -k * 0.35], [-k * 0.55, -k], [k * 0.55, -k], [k, -k * 0.35], [0, k]], poly = (p, f) => { q.beginPath(); p.forEach((v, j) => j ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])); q.closePath(); q.fillStyle = f; q.fill(); };
                    q.fillStyle = G.deep; q.beginPath(); q.arc(0, 0, k * 1.3, 0, 7); q.fill();
                    poly(P, c); poly([P[0], P[1], [-k * 0.3, -k * 0.35]], this.mix(c, W.spec, 0.7)); poly([P[1], P[2], [k * 0.3, -k * 0.35], [-k * 0.3, -k * 0.35]], this.mix(c, W.spec, 0.45)); poly([[k * 0.3, -k * 0.35], P[3], P[4]], this.mix(c, J.lo, 0.45)); poly([P[0], [-k * 0.3, -k * 0.35], P[4]], this.mix(c, J.lo, 0.2));
                    q.fillStyle = W.spec; q.beginPath(); q.arc(-k * 0.45, -k * 0.62, k * 0.2, 0, 7); q.fill();
                });
                // Тахометр: у «подгазовки» должна быть стрелка.
                S.decal(0.02, 0.57, q => {
                    q.scale(0.001, 0.001); q.lineCap = 'round';
                    const e = q.createLinearGradient(-26, -26, 26, 26); gold.forEach(t => e.addColorStop(t[0], t[1]));
                    q.fillStyle = this.A(PALETTE.kitchenRoom.shadow, 0.3); q.beginPath(); q.arc(1, 3, 27, 0, 7); q.fill();
                    q.fillStyle = e; q.beginPath(); q.arc(0, 0, 26, 0, 7); q.fill();
                    const f = q.createRadialGradient(0, 4, 2, 0, 0, 22); f.addColorStop(0, C.smart[500]); f.addColorStop(1, C.smart.deep); q.fillStyle = f; q.beginPath(); q.arc(0, 0, 21.5, 0, 7); q.fill();
                    for (let i = 0; i <= 10; i++) { const a = 2.45 + i * 0.439, w = i > 7; q.strokeStyle = w ? N.cap : J.hi; q.lineWidth = i % 2 ? 1.1 : 2; q.beginPath(); q.moveTo(Math.cos(a) * 18.6, Math.sin(a) * 18.6); q.lineTo(Math.cos(a) * (i % 2 ? 15.6 : 13.6), Math.sin(a) * (i % 2 ? 15.6 : 13.6)); q.stroke(); }
                    q.strokeStyle = this.A(N.cap, 0.55); q.lineWidth = 2.4; q.beginPath(); q.arc(0, 0, 11.4, 5.6, 6.9); q.stroke();
                    q.strokeStyle = N.cap; q.lineWidth = 2.4; q.beginPath(); q.moveTo(2, 1.6); q.lineTo(-12.5, -8.6); q.stroke();
                    q.fillStyle = G.hi; q.beginPath(); q.arc(0, 0, 3.4, 0, 7); q.fill(); q.fillStyle = G.lo; q.beginPath(); q.arc(0.6, 0.8, 1.6, 0, 7); q.fill();
                    q.fillStyle = this.A(W.spec, 0.18); q.beginPath(); q.ellipse(-6, -10, 13, 8, -0.6, 0, 7); q.fill();
                });
                // Светящиеся швы от тахометра к бокам.
                [-1, 1].forEach(s => { const P = [S.p(s * 0.28, 0.57), S.p(s * 0.5, 0.57), S.p(s * 0.62, 0.45), S.p(s * 1.4, 0.45)]; S.line(P, J.lo, 0.005, 0.3); S.line(P, J[500], 0.0024, 0.95); S.line(P, J.core, 0.0008, 0.9); });
                S.soft(S.band(0.96, 1.05, 0.01), this.A(G.deep, 0.5), 0.005);
            });
            S.trace(B); g.strokeStyle = this.A(PALETTE.kitchenRoom.shadow, 0.45); g.lineWidth = S.lw(0.003); g.stroke();
            this.mouth(S, { bead: 0.007, thick: 0.011, rim: G, inn: { spec: G.spec, hi: G.hi, 500: G[500], lo: G.lo, deep: G.deep }, shine: 0.7 });
            if (S.held) this.lip(S, G);
        }
    }
});
KitchenPotPaint.LIST.push(KitchenPotPaint.copper, KitchenPotPaint.cocotte, KitchenPotPaint.smart, KitchenPotPaint.ultra);
