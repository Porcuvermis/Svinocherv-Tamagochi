// ================= КУХНЯ: НОЖИ, СТУПЕНИ 4–7 =================
// Продолжение KitchenKnifePaint: тесак, дамаск, катана, секира. С тесака
// лестница уходит с обычной кухни: вещи тяжелее, богаче и нелепее для
// супа — следующая за секирой уже бензопила (kitchen-saw-paint.js).
Object.assign(KitchenKnifePaint, {

    // ---------- 4. ТЕСАК ----------
    // Мясницкий: чёрная кованая плита со следами молота, широкая светлая
    // фаска, дыра под крюк. Рубит весом — доска подпрыгивает.
    cleaver: {
        box: { x: -160, y: -40, w: 262, h: 92 }, edge: 40, move: 'slam', ms: 290, punch: 0.75, shine: 0.7,
        blade: 'M8 -27 H-140 Q-151 -27 -151 -16 L-147 33 Q-146 41 -138 41.5 C-100 44 -50 43 -15 40 Q-8 39 -8 32 V15 Q-8 11 -3 11 H8 Z',
        draw(g) {
            const S = KitchenKnifePaint.cleaver, k = this.C(), F = k.forge, W = k.walnut, sh = PALETTE.kitchenRoom.shadow, r = this.rng(41);
            g.fillStyle = this.lin(g, -150, -27, -20, 42, [[0, F.hi], [0.3, F[500]], [0.75, F.lo], [1, F[500]]]);
            g.fill(new Path2D(S.blade));
            this.inside(g, S.blade, () => {
                // Следы молота: гранёные вмятины — тёмный верх, светлый низ.
                for (let i = 0; i < 74; i++) {
                    const x = -150 + r() * 158, y = -27 + r() * 48, q = 5 + r() * 6;
                    g.fillStyle = this.rad(g, x, y, q, [[0, this.A(F.lo, 0.5)], [0.7, this.A(F[500], 0.25)], [1, this.A(F.hi, 0)]], -q * 0.2, -q * 0.3);
                    g.beginPath(); g.ellipse(x, y, q, q * 0.8, r() * 3, 0, 7); g.fill();
                    g.strokeStyle = this.A(F.hi, 0.35 + r() * 0.3); g.lineWidth = 0.6;
                    g.beginPath(); g.ellipse(x, y, q * 0.86, q * 0.68, 0, 0.3, 2.1); g.stroke();
                }
                this.flash(g, { x: -96, w: 26, a: 0.2 }, { y0: -27, y1: 24 });
                // Фаска: полированная сталь, граница с чёрным — живая.
                let d = 'M12 50 L12 23';
                for (let x = 8; x >= -156; x -= 8) d += ` L${x} ${(24 + Math.sin(x * 0.13) * 0.9 + (r() - 0.5) * 1.5).toFixed(1)}`;
                d += ' L-160 50 Z';
                g.fillStyle = this.lin(g, 0, 22, 0, 43, [[0, k.bladeLo], [0.2, k.blade], [0.55, k.bladeHi], [0.8, k.bladeMid], [1, k.bladeHi]]);
                g.fill(new Path2D(d));
                g.save(); g.clip(new Path2D(d));
                for (let i = 0; i < 90; i++) {
                    const x = -152 + r() * 150;
                    g.strokeStyle = this.A(r() < 0.5 ? k.bladeLo : k.bladeHi, 0.4); g.lineWidth = 0.4;
                    g.beginPath(); g.moveTo(x, 23); g.lineTo(x - 3, 43); g.stroke();
                }
                this.flash(g, { x: -60, w: 16, a: 0.9 }, { y0: 22, y1: 44 });
                g.restore();
                this.line(g, d.replace('M12 50 L12 23', 'M8 23').replace(' L-160 50 Z', ''), sh, 0.8, 0.5);
            });
            this.line(g, 'M8 -26 H-140 Q-150 -26 -150 -16 L-146.4 30', k.bladeHi, 1.1, 0.6);
            this.line(g, 'M-16 39.2 C-50 42.2 -100 43 -137 40.7', k.bladeHi, 1.1);
            // Дыра под крюк: фаска кольцом, сквозь неё — темнота.
            g.fillStyle = this.lin(g, 0, -20, 0, -4, [[0, k.bladeDk], [1, k.bladeHi]]);
            g.beginPath(); g.arc(-134, -11, 8, 0, 7); g.fill();
            g.fillStyle = sh; g.beginPath(); g.arc(-134, -11, 6, 0, 7); g.fill();
            this.rim(g, S.blade, 0.9, 0.7);
            // Рукоять — орех, к торцу тяжелее; латунные втулка и пятка.
            const H = 'M14 -21 C34 -24 48 -18 64 -19 C76 -20 84 -23 92 -21 L93 12 C84 14 76 8 62 7.5 C46 7 32 11 14 8 Z';
            this.wood(g, H, { x0: 14, x1: 93, y0: -22, y1: 12 }, W, { seed: 77, grain: 20, gloss: 0.4 });
            this.contact(g, H, 14, 21, 0.5);
            this.rim(g, H, 0.9, 0.6);
            [32, 56].forEach(x => this.rivet(g, x, -6.5, 4, k.brass));
            const C = 'M2 -25 H15 V11 H2 Q0 -7 2 -25 Z', E = 'M88 -23.5 Q98 -24 98.5 -12 V4 Q98 15.5 88 14 Q90 -5 88 -23.5 Z';
            this.band(g, C, { y0: -25, y1: 11 }, k.brass);
            this.line(g, 'M6 -24.5 V10.6 M11 -24.5 V10.6', k.brass.lo, 0.8, 0.8);
            this.band(g, E, { y0: -24, y1: 15 }, k.brass);
        }
    },

    // ---------- 5. ДАМАСК ----------
    // Клинок-меч: обух прямой, нос срезан углом, по всей плоскости — слои
    // стали волнами, у кромки чистая закалённая полоса. Чёрное дерево
    // гранями, кольцо бирюзы между двумя латунными.
    damask: {
        box: { x: -212, y: -28, w: 316, h: 56 }, edge: 18, move: 'rock', beats: 2, ms: 150, punch: 0.4, shine: 1,
        blade: 'M8 -20 H-160 L-204 13 C-160 20 -110 20.5 -58 20 L-8 19 L-6 10 Q-5 7.5 -1 7.5 H8 Z',
        draw(g) {
            const S = KitchenKnifePaint.damask, k = this.C(), E = k.ebony, B = k.brass, T = k.stone;
            this.inside(g, S.blade, () => g.drawImage(this.layers(214, 42, 3), -205, -21, 214, 42));
            this.inside(g, S.blade, () => {
                // Закалённая полоса: волнистая граница, выше неё — дымка.
                const wave = o => { let d = `M12 ${9 + o}`; for (let x = 8; x >= -210; x -= 3) d += ` L${x} ${(9.5 + o + Math.sin(x * 0.17) * 1.3 + Math.sin(x * 0.41 + 1) * 0.7).toFixed(2)}`; return d + ' L-210 30 L12 30 Z'; };
                g.fillStyle = this.A(k.bladeHi, 0.35); g.fill(new Path2D(wave(-1.8)));
                g.fillStyle = this.lin(g, 0, 9, 0, 21, [[0, k.bladeHi], [0.45, k.blade], [0.75, k.bladeMid], [1, k.bladeHi]]);
                g.fill(new Path2D(wave(0)));
                g.fillStyle = this.lin(g, 0, -20, 0, 6, [[0, this.A(k.bladeDk, 0.35)], [0.3, this.A(k.bladeHi, 0.12)], [1, this.A(k.bladeHi, 0)]]);
                g.fillRect(-210, -20, 222, 26);
                this.flash(g, { x: -120, w: 24, a: 0.5 }, { y0: -20, y1: 21 });
                this.flash(g, { x: -40, w: 9, a: 0.35 }, { y0: -20, y1: 21 });
            });
            this.line(g, 'M8 -19.2 H-159.5 L-201 12', k.bladeHi, 1);
            this.line(g, 'M-9 18.3 L-58 19.2 C-110 19.7 -160 19.2 -201 12.8', k.bladeHi, 1);
            this.rim(g, S.blade, 0.8, 0.65);
            // Рукоять-восьмигранник: три грани — свет, тело, тень.
            const H = 'M28 -13.5 L92 -15.5 L95 -11 V7 L92 11.5 L28 9.5 Z';
            g.fillStyle = E[500]; g.fill(new Path2D(H));
            this.wood(g, H, { x0: 28, x1: 95, y0: -15, y1: 11 }, E, { seed: 3, grain: 22, gloss: 0 });
            g.fillStyle = this.lin(g, 28, 0, 95, 0, [[0, this.A(E.hi, 0.75)], [0.5, this.A(k.bladeHi, 0.5)], [1, this.A(E.hi, 0.6)]]);
            g.fill(new Path2D('M28 -13.5 L92 -15.5 L95 -11 L94 -8.8 L28 -7.6 Z'));
            g.fillStyle = this.A(E.lo, 0.65); g.fill(new Path2D('M28 4 L94.5 5 L95 7 L92 11.5 L28 9.5 Z'));
            this.line(g, 'M28 -7.6 L94 -8.8 M28 4 L94.5 5', E.hi, 0.5, 0.6);
            this.rim(g, H, 0.9, 0.7);
            // Мозаичный пин: латунь, в ней бирюза.
            this.rivet(g, 60, -2, 5, B);
            g.fillStyle = this.rad(g, 60, -2, 3, [[0, T.hi], [0.6, T[500]], [1, T.lo]], -1, -1);
            g.beginPath(); g.arc(60, -2, 3, 0, 7); g.fill();
            for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.fillStyle = B.hi; g.beginPath(); g.arc(60 + Math.cos(a) * 1.7, -2 + Math.sin(a) * 1.7, 0.55, 0, 7); g.fill(); }
            // Втулка: латунь — бирюза с прожилками — латунь.
            this.band(g, 'M4 -16 H11 V11.5 H4 Z', { y0: -16, y1: 11.5 }, B);
            const st = new Path2D('M11 -15 H23 V10.5 H11 Z');
            g.fillStyle = this.lin(g, 0, -15, 0, 10.5, [[0, T[500]], [0.22, T.hi], [0.55, T[500]], [1, T.lo]]); g.fill(st);
            this.line(g, 'M12 -6 L16 -3 L15 2 L19 5 L22 4 M17 -14 L18 -9 L22 -7 M16 -3 L22 -1', B[500], 0.7, 0.85);
            this.line(g, 'M12 -11.5 H22', k.bladeHi, 1.3, 0.75);
            this.band(g, 'M23 -16 H29 V11.5 H23 Z', { y0: -16, y1: 11.5 }, B);
            this.band(g, 'M92 -16 L97 -15.5 L99 -11 V7.5 L97 12 L92 12 Z', { y0: -16, y1: 12 }, B);
        }
    },
    // Слои стали: линии уровня волнистого поля — как у настоящего дамаска,
    // где срез идёт поперёк перемешанных слоёв. Местами — «глаза».
    layers(w, h, K) {
        const c = document.createElement('canvas'); c.width = w * K; c.height = h * K;
        const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), k = this.C(), r = this.rng(58);
        const rgb = h6 => [1, 3, 5].map(i => parseInt(h6.slice(i, i + 2), 16));
        const lo = rgb(k.bladeDk), hi = rgb(k.blade);
        const eyes = [...Array(11)].map((_, i) => ({ x: 10 + i * 19 + r() * 10, y: 6 + r() * 24, s: (r() < 0.5 ? -1 : 1) * (4 + r() * 5), q: 60 + r() * 90 }));
        for (let j = 0, n = 0; j < c.height; j++) for (let i = 0; i < c.width; i++, n += 4) {
            const x = i / K, y = j / K;
            let f = y * 0.95 + Math.sin(x * 0.055 + y * 0.09) * 3.2 + Math.sin(x * 0.13 - y * 0.16 + 2) * 1.5 + Math.sin(x * 0.31 + y * 0.3) * 0.5;
            for (const e of eyes) { const dx = x - e.x, dy = (y - e.y) * 1.7; f += e.s * Math.exp(-(dx * dx + dy * dy) / e.q); }
            const s = Math.sin(f * 2.3), t = 0.5 + 0.5 * Math.tanh(s * 2.2) + Math.sin(f * 0.7) * 0.12;
            for (let q = 0; q < 3; q++) im.data[n + q] = lo[q] + (hi[q] - lo[q]) * Math.max(0, Math.min(1, t * 0.86 + 0.08));
            im.data[n + 3] = 255;
        }
        g.putImageData(im, 0, 0);
        return c;
    },

    // ---------- 6. КАТАНА ----------
    // Изгиб обухом внутрь: оба конца чуть вверх, кромка снизу. Волна закалки,
    // латунная муфта, чёрная гарда с золотым ободом, оплётка ромбами по
    // коже ската.
    katana: {
        box: { x: -238, y: -48, w: 344, h: 80 }, edge: 6, dx: 8, move: 'slash', all: true, ms: 340, punch: 0.3, shine: 1,
        blade: 'M4 -9.5 C-70 -7.5 -150 -14 -226 -40 C-222 -29 -212 -20 -198 -14.5 C-150 1 -80 7.5 4 7 Z',
        draw(g) {
            const S = KitchenKnifePaint.katana, k = this.C(), B = k.brass, N = k.silk, Y = k.ray, I = k.forge, sh = PALETTE.kitchenRoom.shadow, r = this.rng(8);
            const bz = (t, a, b, c, d) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
            const top = t => [bz(t, 4, -70, -150, -226), bz(t, -9.5, -7.5, -14, -40)];
            const low = t => [bz(t, 4, -80, -150, -198), bz(t, 7, 7.5, 1, -14.5)];
            const at = (t, v) => { const a = top(t * 0.88), b = low(t); return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; };
            const run = (v, wob) => { let d = ''; for (let i = 0; i <= 90; i++) { const p = at(i / 90, v + (wob ? wob(i) : 0)); d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' '; } return d; };
            g.fillStyle = this.lin(g, 0, 0, -226, 0, [[0, k.bladeLo], [0.25, k.bladeMid], [0.5, k.blade], [0.75, k.bladeMid], [1, k.blade]]);
            g.fill(new Path2D(S.blade));
            this.inside(g, S.blade, () => {
                // Верхняя грань (к обуху) темнее, ребро — светлой нитью.
                const up = new Path2D(run(0.38) + 'L-240 -60 L10 -40 Z');
                g.fillStyle = this.A(k.bladeDk, 0.5); g.fill(up);
                this.line(g, run(0.39), k.bladeHi, 0.8, 0.95);
                // Закалка: белая полоса с волной «облачками».
                const w = i => Math.sin(i * 0.55) * 0.07 + Math.sin(i * 1.27 + 1) * 0.05;
                const ham = o => new Path2D(run(0.68 + o, w) + 'L-205 -10 L-150 12 L10 20 Z');
                g.fillStyle = this.A(k.bladeHi, 0.4); g.fill(ham(-0.06));
                g.fillStyle = this.A(k.bladeHi, 0.92); g.fill(ham(0));
                this.line(g, run(0.68, w), k.bladeLo, 0.4, 0.7);
                // Остриё: поперечная линия, за ней — чистая полировка.
                g.fillStyle = this.A(k.bladeHi, 0.6); g.fill(new Path2D('M-199 -31 L-197 -13 L-215 -20 L-228 -42 Z'));
                this.line(g, 'M-199 -31.5 L-196.5 -13', k.bladeLo, 0.6, 0.8);
                this.flash(g, { x: -90, w: 18, a: 0.65 }, { y0: -20, y1: 10 });
            });
            this.line(g, 'M-198 -15 C-150 0.3 -80 6.7 2 6.3', k.bladeHi, 0.9);
            this.rim(g, S.blade, 0.8, 0.65);
            this.band(g, 'M-15 -10 L4 -10.5 V8 L-15 8 Z', { y0: -10, y1: 8 }, B);
            this.line(g, 'M-12 7 L-7 -9 M-7 7 L-2 -9.5 M-2 7 L3 -9.5', B.lo, 0.5, 0.5);
            // Рукоять: кожа ската, поверх — шёлк крест-накрест.
            const H = 'M10 -11.5 C36 -11 66 -12 94 -17 L97 4 C68 9 38 9.5 10 8.5 Z';
            g.fillStyle = this.lin(g, 0, -14, 0, 9, [[0, Y[500]], [0.3, Y.hi], [0.7, Y[500]], [1, Y.lo]]); g.fill(new Path2D(H));
            this.inside(g, H, () => {
                for (let i = 0; i < 260; i++) { const x = 10 + r() * 86, y = -17 + r() * 26; g.fillStyle = this.A(r() < 0.5 ? Y.lo : Y.hi, 0.7); g.beginPath(); g.arc(x, y, 0.5 + r() * 0.4, 0, 7); g.fill(); }
                const yc = x => -1.5 - Math.max(0, x - 36) * 0.075, N2 = 7, st = 12.4;
                const strap = (x0, dir) => {
                    const x1 = x0 + st, h = 12.5, a = yc(x0) - dir * h, b = yc(x1) + dir * h, w = 5.4;
                    const p = new Path2D(`M${x0 - w / 2 - 1} ${a} L${x0 + w - 1} ${a} L${x1 + w / 2 + 1} ${b} L${x1 - w + 1} ${b} Z`);
                    g.fillStyle = this.lin(g, 0, -15, 0, 10, [[0, N[500]], [0.28, N.hi], [0.6, N[500]], [1, N.lo]]);
                    g.fill(p); this.line(g, p, N.lo, 0.8, 0.95);
                    this.line(g, `M${x0 + 1.2} ${a} L${x1 - 0.6} ${b}`, N.hi, 0.6, 0.55);
                };
                for (let i = -1; i < N2; i++) { strap(12 + i * st, 1); strap(12 + i * st, -1); }
                g.fillStyle = this.lin(g, 0, 2, 0, 10, [[0, this.A(sh, 0)], [1, this.A(sh, 0.35)]]); g.fillRect(8, 0, 92, 12);
            });
            this.rim(g, H, 0.9, 0.7);
            // Золотая накладка под оплёткой — в одном ромбе.
            g.fillStyle = this.rad(g, 49, -2.5, 5, [[0, B.hi], [0.55, B[100]], [1, B.lo]], -1.5, -1.5);
            g.beginPath(); g.ellipse(49, -2.5, 4.4, 2.5, 0, 0, 7); g.fill(); this.line(g, 'M45.5 -2.5 H52.5', B.lo, 0.5, 0.8);
            // Навершие и гарда.
            this.band(g, 'M91 -17.5 Q101 -19 102.5 -9 Q103 3 95 5.5 L92.5 5 Z', { y0: -18, y1: 5 }, B);
            this.band(g, 'M8 -13 H14 V10 H8 Z', { y0: -13, y1: 10 }, B);
            const T = 'M2.5 -27 Q6 -30 9.5 -27 L10.5 -10 V7 L9.5 24 Q6 27 2.5 24 L1.5 7 V-10 Z';
            g.fillStyle = this.lin(g, 1, 0, 11, 0, [[0, I.hi], [0.35, I[500]], [1, I.lo]]); g.fill(new Path2D(T));
            this.line(g, 'M3 -26.5 Q6 -29 9 -26.5 M3 23.5 Q6 26 9 23.5', B[100], 1.6);
            this.line(g, 'M2.8 -25 L2 -10 V7 L2.8 22', B.hi, 0.9, 0.9);
            [-18, 15].forEach(y => { g.fillStyle = B[100]; g.beginPath(); g.ellipse(6, y, 1.7, 3.2, 0, 0, 7); g.fill(); });
            this.rim(g, T, 0.8, 0.7);
        }
    },

    // ---------- 7. СЕКИРА ----------
    // Топор не режет, а рубит: голова на конце древка бьёт по одному
    // продукту. Полумесяц кромки, золотая насечка, рубин в обухе.
    axe: {
        box: { x: -178, y: -44, w: 286, h: 112 }, one: true, grip: 108, edge: 57, move: 'slam', ms: 420, punch: 1, shine: 0.9,
        // Блик — только по полотну: на рубине он читался бы бельмом.
        mask: 'M-83 14 C-77 24 -68 31 -52 38 C-68 66 -148 66 -166 38 C-150 31 -140 24 -134 14 Z',
        blade: 'M-88 -13 C-87 6 -78 24 -52 38 C-68 66 -148 66 -166 38 C-140 24 -130 6 -129 -13 Z',
        draw(g) {
            const S = KitchenKnifePaint.axe, k = this.C(), W = k.ash, B = k.brass, L = k.leather, F = k.forge, N = k.silk, sh = PALETTE.kitchenRoom.shadow;
            // Древко: чуть изогнуто, к пятке толще.
            const H = 'M-146 -8.5 C-100 -10 -40 -10 10 -9 C44 -8 72 -11 96 -10 L97 11 C72 11 44 7 10 7.5 C-40 8.5 -100 8 -146 6.5 Q-150 -1 -146 -8.5 Z';
            this.wood(g, H, { x0: -148, x1: 97, y0: -10, y1: 10 }, W, { seed: 21, grain: 14, gloss: 0.45 });
            this.rim(g, H, 0.9, 0.6);
            // Голова: обух-молоток сверху, полотно книзу.
            const poll = 'M-125 -12 L-121 -24 Q-122 -35 -113 -36 H-104 Q-95 -35 -96 -24 L-92 -12 Z';
            g.fillStyle = this.lin(g, -124, 0, -92, 0, [[0, F.hi], [0.4, F[500]], [1, F.lo]]); g.fill(new Path2D(poll));
            this.line(g, 'M-119 -34 Q-116 -35.5 -112 -35.5 H-104', k.bladeHi, 1, 0.8); this.rim(g, poll, 0.9, 0.7);
            g.fillStyle = this.lin(g, -160, 20, -60, 30, [[0, F.hi], [0.35, F[500]], [0.8, F.lo], [1, F[500]]]);
            g.fill(new Path2D(S.blade));
            this.inside(g, S.blade, () => {
                // Заточка полумесяцем: светлая сталь шириной в палец.
                const bev = new Path2D('M-175 28 C-140 52 -78 52 -43 28 L-40 75 L-178 75 Z');
                g.fillStyle = this.lin(g, 0, 36, 0, 59, [[0, k.bladeLo], [0.25, k.blade], [0.55, k.bladeHi], [0.85, k.bladeMid], [1, k.bladeHi]]);
                g.fill(bev);
                this.line(g, 'M-175 28 C-140 52 -78 52 -43 28', sh, 0.8, 0.5);
                this.line(g, 'M-175 29.2 C-140 53.2 -78 53.2 -43 29.2', k.bladeHi, 0.7, 0.9);
                const r = this.rng(4);
                g.save(); g.clip(bev);
                for (let i = 0; i < 80; i++) { const x = -165 + r() * 112, q = (x + 109) / 56; g.strokeStyle = this.A(r() < 0.5 ? k.bladeLo : k.bladeHi, 0.4); g.lineWidth = 0.4; g.beginPath(); g.moveTo(x, 30); g.lineTo(x + q * 7, 62); g.stroke(); }
                this.flash(g, { x: -128, w: 13, a: 0.8 }, { y0: 30, y1: 62 });
                g.restore();
                // Золотая насечка: сдвоенная дуга и завитки по полотну.
                const gold = (d, w) => { this.line(g, d, B.lo, w + 0.8, 0.9); this.line(g, d, B[100], w); this.line(g, d, B.hi, w * 0.35); };
                gold('M-150 32 C-128 42 -90 42 -68 32', 1.3);
                gold('M-109 12 C-109 22 -118 28 -126 26 C-133 24 -131 16 -125.5 18 C-122.5 19.5 -124 22.5 -126 22', 1.4);
                gold('M-109 12 C-109 22 -100 28 -92 26 C-85 24 -87 16 -92.5 18 C-95.5 19.5 -94 22.5 -92 22', 1.4);
                gold('M-109 14 L-105.5 21 L-109 31 L-112.5 21 Z', 1.1);
            });
            this.line(g, 'M-164 39 C-146 64.5 -70 64.5 -54 39', k.bladeHi, 1);
            this.line(g, 'M-128 -12 C-129 6 -139 23 -163.5 37', k.bladeHi, 0.9, 0.6);
            this.rim(g, S.blade, 0.9, 0.7);
            // Проушина на древке: золотые пояски, между ними рубин.
            const eye = 'M-131 -13.5 H-86 L-88 12 H-129 Z';
            g.fillStyle = this.lin(g, 0, -14, 0, 12, [[0, F[500]], [0.25, F.hi], [0.6, F[500]], [1, F.lo]]); g.fill(new Path2D(eye)); this.rim(g, eye, 0.8, 0.6);
            this.band(g, 'M-132 -14.5 H-124 L-123 13 H-130.5 Z', { y0: -14, y1: 13 }, B);
            this.band(g, 'M-93 -14.5 H-85 L-86.5 13 H-94 Z', { y0: -14, y1: 13 }, B);
            g.fillStyle = this.rad(g, -108.5, -1, 9.5, [[0, B.hi], [0.6, B[500]], [1, B.lo]], -3, -4); g.beginPath(); g.arc(-108.5, -1, 9.2, 0, 7); g.fill();
            this.line(g, 'M-117.7 -1 A9.2 9.2 0 1 0 -99.3 -1 A9.2 9.2 0 1 0 -117.7 -1', sh, 0.7, 0.6);
            g.fillStyle = this.rad(g, -108.5, -1, 6.6, [[0, N.hi], [0.5, N[500]], [1, N.lo]], 1.5, 2.5); g.beginPath(); g.arc(-108.5, -1, 6.4, 0, 7); g.fill();
            this.line(g, 'M-113 -3 L-109 -6.5 L-104 -4 L-103.5 1 L-108 4.5 L-113 2 Z', N.hi, 0.6, 0.7);
            g.fillStyle = this.A(k.bladeHi, 0.95); g.beginPath(); g.ellipse(-111, -4, 1.9, 1.1, -0.6, 0, 7); g.fill();
            this.contact(g, H, -86, -76, 0.45);
            // Кожаная обмотка, пояски, пятка с кольцом.
            const G = 'M12 -11 C40 -10 62 -12 82 -12.5 V12 C62 11 40 9.5 12 9.5 Z';
            g.fillStyle = this.lin(g, 0, -12, 0, 12, [[0, L[500]], [0.25, L.hi], [0.6, L[500]], [1, L.lo]]); g.fill(new Path2D(G));
            this.inside(g, G, () => { for (let x = 8; x < 92; x += 7.5) { this.line(g, `M${x} 13 L${x + 7} -14`, L.lo, 1.3, 0.95); this.line(g, `M${x + 1.3} 13 L${x + 8.3} -14`, L.hi, 0.7, 0.6); } });
            this.rim(g, G, 0.9, 0.7);
            this.band(g, 'M8 -12 H14 V10.5 H8 Z', { y0: -12, y1: 10.5 }, B);
            this.band(g, 'M80 -13.5 H86 V13 H80 Z', { y0: -13, y1: 13 }, B);
            this.band(g, 'M92 -13 Q104 -13 104 0 Q104 14 92 14 Z', { y0: -13, y1: 14 }, B);
        }
    }
});
KitchenKnifePaint.LIST.push(KitchenKnifePaint.cleaver, KitchenKnifePaint.damask, KitchenKnifePaint.katana, KitchenKnifePaint.axe);
