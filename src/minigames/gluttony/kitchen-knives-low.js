// ================= КУХНЯ: НОЖИ, СТУПЕНИ 0–3 =================
// Продолжение KitchenKnifePaint: огрызок, штамповка, хлебный, сантоку.
// Бытовой конец лестницы: такие лежат в ящике на любой кухне. У каждого —
// один признак, по которому его узнают раньше деталей: кривизна и изолента,
// жёлтая пластмасса, зубья, широкий клинок с лунками.
Object.assign(KitchenKnifePaint, {

    // ---------- 0. ОГРЫЗОК ----------
    // Точили лет тридцать: от клинка осталась кривая полоска с вогнутой
    // кромкой, в зазубринах и ржавчине. Рукоять рассохлась, треснула и
    // замотана изолентой; стоит она под углом к клинку.
    stub: {
        box: { x: -126, y: -32, w: 218, h: 66 }, one: true, grip: 48, edge: 5, move: 'saw', ms: 400, punch: 0.1, shine: 0.16,
        blade: 'M10 -6.5 C-12 -8 -34 -4.6 -56 -6 C-78 -7.6 -98 -11.6 -116 -21 C-110 -11 -97 -4 -83 -1.2 '
            + 'L-80 -3.4 L-76.5 0.3 C-66 2 -58 2.6 -51.5 2.4 L-48.5 -0.4 L-45 2.7 C-36 3 -28 5 -21 7.2 '
            + 'L-17.6 4.6 L-14.5 8.6 C-8 10 0 10.6 10 10.6 Z',
        draw(g) {
            const S = KitchenKnifePaint.stub, k = this.C(), R = k.rust, W = k.oldWood, T = k.tape, sh = PALETTE.kitchenRoom.shadow;
            const r = this.rng(23), b = { x0: -118, x1: 10, y0: -20, y1: 11 };
            this.steel(g, S.blade, b, { hair: 26, tones: [[0, k.bladeLo], [0.45, k.bladeMid], [0.62, k.bladeLo], [1, k.bladeDk]] });
            this.inside(g, S.blade, () => {
                // Следы камня: грубые косые риски у кромки.
                for (let i = 0; i < 46; i++) {
                    const x = -100 + r() * 108;
                    g.strokeStyle = this.A(r() < 0.6 ? k.bladeHi : k.bladeDk, 0.3); g.lineWidth = 0.45;
                    g.beginPath(); g.moveTo(x, 12); g.lineTo(x + 5 + r() * 3, 1 - r() * 5); g.stroke();
                }
                // Ржавчина: пятна с рваным краем — кучка кругов, а не один.
                [[2, -3, 15], [-20, -5, 9], [-41, -5, 11], [-66, -5, 7], [-93, -10, 10], [-112, -19, 7]].forEach(([x, y, w]) => {
                    for (let i = 0; i < 9; i++) {
                        const q = w * (0.25 + r() * 0.5), px = x + (r() - 0.5) * w * 1.7, py = y + (r() - 0.5) * 8;
                        g.fillStyle = this.rad(g, px, py, q, [[0, this.A(R[500], 0.62)], [0.6, this.A(R.hi, 0.4)], [1, this.A(R.hi, 0)]]);
                        g.beginPath(); g.ellipse(px, py, q * 1.3, q * 0.8, 0, 0, 7); g.fill();
                    }
                });
                for (let i = 0; i < 70; i++) {
                    const x = -116 + r() * 126, y = -14 + r() * 20;
                    g.fillStyle = this.A(R.lo, 0.35 + r() * 0.4);
                    g.beginPath(); g.arc(x, y, 0.35 + r() * 0.7, 0, 7); g.fill();
                }
            });
            // Кромка: светлая, но рваная — штрихами между зазубринами.
            [['M8 9.8 C0 9.8 -6 9.2 -13 7.9', 0.8], ['M-22 6.2 C-30 4 -36 2.3 -44 1.9', 0.7],
             ['M-52 1.7 C-60 1.9 -67 1.2 -75 -0.4', 0.75], ['M-84 -2.2 C-96 -5 -107 -11 -113 -18', 0.6]]
                .forEach(([d, a]) => this.line(g, d, k.bladeHi, 0.9, a));
            this.line(g, 'M8 -5.7 C-12 -7.2 -34 -3.8 -56 -5.2 C-78 -6.8 -96 -10.4 -112 -18.4', k.bladeHi, 0.7, 0.45);
            this.rim(g, S.blade, 0.9, 0.7);

            // Рукоять — под углом: клинок в ней давно болтается.
            g.save(); g.translate(8, 1); g.rotate(0.12); g.translate(-8, 0);
            const H = 'M4 -9.6 C22 -12.6 44 -12 62 -11 C70 -10.6 76 -9 78.6 -6 L74 -3.4 L80 -0.6 C80.4 7 74 10.6 62 11.2 C44 12.4 22 12.6 4 11 Z';
            this.wood(g, H, { x0: 4, x1: 80, y0: -12, y1: 12 }, W, { seed: 31, grain: 20, gloss: 0.1 });
            this.inside(g, H, () => {
                // Засаленное у клинка, вытертое к торцу.
                g.fillStyle = this.lin(g, 4, 0, 26, 0, [[0, this.A(W.lo, 0.75)], [1, this.A(W.lo, 0)]]); g.fillRect(0, -14, 30, 28);
                g.fillStyle = this.rad(g, 76, 2, 16, [[0, this.A(W.hi, 0.55)], [1, this.A(W.hi, 0)]]); g.fillRect(56, -14, 28, 28);
            });
            // Трещина от торца: тёмный клин и светлая кромка под ним.
            g.fillStyle = this.A(W.lo, 0.95);
            g.fill(new Path2D('M75.5 -3 L66 -1.6 L60.5 -2.9 L54 -1.2 L60.5 -1.7 L66 -0.1 L79 -0.9 Z'));
            this.line(g, 'M78 0.2 L66 0.9 L60 -0.7', W.hi, 0.6, 0.8);
            this.rim(g, H, 0.9, 0.7);
            // Ржавая заклёпка и дырка на месте второй.
            this.rivet(g, 66, 5.2, 2.7, { hi: R.hi, 500: R[500], lo: R.lo });
            g.fillStyle = this.A(sh, 0.85); g.beginPath(); g.arc(15, 1, 2.3, 0, 7); g.fill();
            this.line(g, 'M13.4 2.7 A2.3 2.3 0 0 0 17 2', W.hi, 0.7, 0.7);
            // Изолента: витки внахлёст, каждый со своим наклоном; хвост отклеился.
            const tail = new Path2D('M41 10.5 L49.5 10 C50 15 48 19.5 51 24 L43.5 25.5 C40.5 20.5 42.5 15 41 10.5 Z');
            g.fillStyle = this.lin(g, 0, 10, 0, 26, [[0, T.lo], [0.4, T[500]], [1, T.hi]]); g.fill(tail); this.rim(g, tail, 0.7, 0.55);
            for (let i = 0; i < 5; i++) {
                const x = 21 + i * 6.2, t = (i % 2 ? 1.6 : -1.1), bow = 13.4 - i * 0.15;
                const w = new Path2D(`M${x - 1 + t} ${-bow} L${x + 8 + t} ${-bow + 0.3} C${x + 9.5} -5 ${x + 9} 5 ${x + 8 - t} ${bow} L${x - 1 - t} ${bow - 0.3} C${x} 5 ${x + 0.5} -5 ${x - 1 + t} ${-bow} Z`);
                g.fillStyle = this.lin(g, 0, -14, 0, 14, [[0, T[500]], [0.22, T.hi], [0.5, T[500]], [1, T.lo]]);
                g.fill(w);
                this.line(g, `M${x - 1 + t} ${-bow} C${x + 0.5} -5 ${x} 5 ${x - 1 - t} ${bow - 0.3}`, T.lo, 0.8, 0.9);
                this.line(g, `M${x + 0.4 + t} ${-bow + 0.6} C${x + 1.8} -5 ${x + 1.4} 5 ${x + 0.4 - t} ${bow - 0.8}`, T.hi, 0.5, 0.75);
            }
            this.line(g, 'M20 -13.3 L54 -12.6', T.lo, 0.7, 0.7);
            this.line(g, 'M20 13 L53 12.6', T.lo, 0.8, 0.8);
            g.restore();
        }
    },

    // ---------- 1. ШТАМПОВКА ----------
    // Новый, но самый дешёвый: тонкая ровная полоска стали без спуска и
    // толстая жёлтая ручка из пластмассы — глянцевая, со швом литья.
    paring: {
        box: { x: -138, y: -26, w: 236, h: 52 }, one: true, grip: 58, edge: 9, move: 'rock', ms: 330, punch: 0.15, shine: 0.8,
        blade: 'M8 -9 L-58 -10 C-94 -9.6 -116 -3 -131 5 C-106 9.4 -60 10 8 10 Z',
        draw(g) {
            const S = KitchenKnifePaint.paring, k = this.C(), P = k.plastic, sh = PALETTE.kitchenRoom.shadow;
            this.steel(g, S.blade, { x0: -131, x1: 8, y0: -10, y1: 10 }, { hair: 50, flash: { x: -62, w: 20, a: 0.75 } });
            this.inside(g, S.blade, () => {
                g.fillStyle = this.lin(g, 0, 5, 0, 10, [[0, this.A(k.bladeHi, 0.9)], [1, this.A(k.blade, 0.9)]]);
                g.fill(new Path2D('M8 6 C-60 6 -100 6 -128 3 L-131 5 C-106 9.4 -60 10 8 10 Z'));
            });
            this.line(g, 'M8 6 C-60 6 -100 6 -128 3.3', k.bladeLo, 0.5, 0.7);
            this.line(g, 'M6 -8.3 L-58 -9.3 C-92 -9 -113 -2.6 -127 4', k.bladeHi, 0.8);
            this.line(g, 'M6 9.3 C-60 9.3 -104 8.6 -127 5', k.bladeHi, 0.8);
            this.rim(g, S.blade, 0.8, 0.55);
            const H = 'M3 -11.5 C16 -14.6 28 -12 42 -12.2 C58 -12.6 76 -15 86 -9 C93 -4.6 93 7 87 12 C78 18.5 62 11.8 51 12.2 C40 12.6 34 17 21 15.6 C12 14.6 7 13 3 12.4 Q-1 0 3 -11.5 Z';
            g.fillStyle = this.lin(g, 0, -14, 0, 17, [[0, P[500]], [0.2, P.hi], [0.5, P[500]], [0.85, P.lo], [1, P[500]]]);
            g.fill(new Path2D(H));
            this.inside(g, H, () => {
                // Пальцевые выемки темнее, между ними — валики.
                [[34, 16], [66, 15]].forEach(([x, y]) => {
                    g.fillStyle = this.rad(g, x + 14, y, 15, [[0, this.A(P.lo, 0.7)], [1, this.A(P.lo, 0)]]);
                    g.beginPath(); g.arc(x + 14, y, 15, 0, 7); g.fill();
                });
                // Глянец: длинный мазок и второй короткий у торца.
                g.fillStyle = this.lin(g, 8, 0, 74, 0, [[0, this.A(k.bladeHi, 0)], [0.2, this.A(k.bladeHi, 0.95)], [0.8, this.A(k.bladeHi, 0.7)], [1, this.A(k.bladeHi, 0)]]);
                g.fill(new Path2D('M8 -8.6 C24 -11.6 48 -9.4 72 -10.6 C74 -9 72 -7.6 68 -7.4 C48 -6.4 24 -7.6 10 -5.8 Z'));
                g.fillStyle = this.A(k.bladeHi, 0.8); g.beginPath(); g.ellipse(84, -5.5, 3.2, 1.5, 0.7, 0, 7); g.fill();
            });
            // Шов литья — тонкая пара линий по середине.
            this.line(g, 'M4 2.4 C30 3 58 1.6 74 2.2', P.lo, 0.7, 0.75);
            this.line(g, 'M4 3.2 C30 3.8 58 2.4 74 3', P.hi, 0.5, 0.7);
            // Дырка под крючок.
            g.fillStyle = this.A(sh, 0.8); g.beginPath(); g.ellipse(82, 2.5, 3.6, 3.6, 0, 0, 7); g.fill();
            this.line(g, 'M79 4.8 A3.9 3.9 0 0 0 85.6 4', P.hi, 1.1, 0.95);
            this.rim(g, H, 0.9, 0.6);
        }
    },

    // ---------- 2. ХЛЕБНЫЙ ----------
    // Длинный, ровный, с тупым носом — и крупная волна зубьев по кромке.
    bread: {
        box: { x: -212, y: -24, w: 312, h: 48 }, edge: 13, move: 'saw', ms: 300, punch: 0.25, shine: 0.9,
        blade: (() => {
            let d = 'M10 -13 H-176 C-194 -13 -205 -7 -207 2 C-207.5 7 -205 11 -201 13.5';
            for (let x = -201; x < -9; x += 12) d += ` Q${x + 6} 6.5 ${x + 12} 13.5`;
            return d + ' L-6 8 L10 8 Z';
        })(),
        draw(g) {
            const S = KitchenKnifePaint.bread, k = this.C(), W = k.beech;
            this.steel(g, S.blade, { x0: -207, x1: 10, y0: -13, y1: 13 }, { flash: { x: -110, w: 26, a: 0.6 } });
            this.inside(g, S.blade, () => {
                // Каждый зуб заточен отдельно: своя светлая лунка от линии спуска.
                for (let x = -201; x < -9; x += 12) {
                    g.fillStyle = this.lin(g, x, 0, x + 12, 0, [[0, this.A(k.bladeLo, 0.75)], [0.45, k.bladeHi], [1, this.A(k.bladeMid, 0.9)]]);
                    g.fill(new Path2D(`M${x} 14 Q${x + 1} 5 ${x + 6} 2.5 Q${x + 11} 5 ${x + 12} 14 Z`));
                }
            });
            this.line(g, 'M8 2 H-190 C-198 2 -203 3 -206 4', k.bladeLo, 0.5, 0.5);
            this.line(g, 'M8 -12.3 H-176 C-192 -12.3 -203 -7 -206 1', k.bladeHi, 0.9);
            this.line(g, 'M8 -11 H-176', k.bladeLo, 0.5, 0.6);
            this.rim(g, S.blade, 0.8, 0.6);
            // Щёчки из бука, между ними сталь; низ торца — крючком под мизинец.
            const H = 'M2 -14 H66 C82 -14.6 93 -11 94 -3 C95 6 92 18 84 18.6 C75 19 74 13.6 60 13.6 H2 Z';
            const Ch = this.chrome();
            this.inside(g, H, () => {
                g.fillStyle = Ch[100]; g.fillRect(0, -16, 98, 4.6);
                g.fillStyle = Ch.lo; g.fillRect(0, 11, 98, 9);
            });
            g.save(); g.translate(0, 0.5); g.scale(1, 0.88);
            this.wood(g, H, { x0: 2, x1: 95, y0: -14, y1: 17 }, W, { seed: 9, grain: 18 });
            this.rim(g, H, 0.7, 0.4);
            g.restore();
            this.contact(g, H, 2, 9, 0.35);
            [22, 58].forEach(x => this.rivet(g, x, 0, 4, k.brass));
            this.rim(g, H, 0.9, 0.6);
        }
    },

    // ---------- 3. САНТОКУ ----------
    // Широкий японский: обух у носа опускается к кромке, над кромкой — ряд
    // лунок, чтобы не липло. Светлая круглая рукоять, втулка из рога.
    santoku: {
        box: { x: -186, y: -34, w: 286, h: 64 }, edge: 22, move: 'rock', ms: 260, punch: 0.35, shine: 1,
        blade: 'M8 -23 H-116 C-152 -22 -171 -4 -179 15 C-154 20.5 -112 22.5 -60 22.5 L-7 22 L-5 11 Q-4 8 0 8 L8 8 Z',
        draw(g) {
            const S = KitchenKnifePaint.santoku, k = this.C(), M = k.maple, N = k.horn, sh = PALETTE.kitchenRoom.shadow;
            this.steel(g, S.blade, { x0: -179, x1: 8, y0: -23, y1: 23 }, { hair: 90, flash: { x: -128, w: 22, a: 0.6 } });
            this.inside(g, S.blade, () => {
                g.fillStyle = this.lin(g, 0, 4, 0, 23, [[0, this.A(k.bladeHi, 0)], [0.25, this.A(k.bladeHi, 0.75)], [1, this.A(k.bladeMid, 0.7)]]);
                g.fillRect(-182, 4, 192, 20);
                // Лунки: вмятина — верх в тени, низ ловит свет.
                for (let i = 0; i < 11; i++) {
                    const x = -148 + i * 12.6, y = 9.5 - Math.max(0, 1 - i) * 1.5;
                    g.fillStyle = this.lin(g, 0, y - 8, 0, y + 8, [[0, this.A(k.bladeDk, 0.85)], [0.4, this.A(k.bladeLo, 0.7)], [1, k.bladeHi]]);
                    g.beginPath(); g.ellipse(x, y, 3.6, 7.6, 0.06, 0, 7); g.fill();
                    this.line(g, `M${x - 3.3} ${y + 3.5} A3.6 7.6 0 0 0 ${x + 3.3} ${y + 3.5}`, k.bladeHi, 0.7, 0.95);
                }
            });
            this.line(g, 'M-7 21.3 H-60 C-112 21.8 -152 19.8 -176 14.8', k.bladeHi, 1);
            this.line(g, 'M8 -22.2 H-116 C-150 -21.2 -169 -4 -177 13.5', k.bladeHi, 1);
            this.line(g, 'M8 -20.8 H-116', k.bladeLo, 0.5, 0.6);
            // Клеймо кузнеца: красный квадратик-печать без знаков.
            g.save(); g.translate(-30, -9); g.fillStyle = this.A(k.silk[500], 0.78); g.fill(new Path2D('M-5 -5 h10 v10 h-10 Z M-2.5 -2.5 v5 h5 v-5 Z')); g.restore();
            this.rim(g, S.blade, 0.8, 0.6);
            // Рукоять: округлая, чуть толще к торцу.
            const H = 'M20 -10.5 C44 -12 70 -12.6 90 -13 Q95 -13 95 -2 Q95 9.5 90 9.5 C70 9.5 44 8.8 20 7.6 Z';
            this.wood(g, H, { x0: 20, x1: 95, y0: -13, y1: 9.5 }, M, { seed: 12, grain: 13, gloss: 0.6 });
            this.rim(g, H, 0.8, 0.5);
            const F = 'M5 -10.8 Q3.5 -1.5 5 7.4 L22 8.2 L22 -11.2 Z';
            g.fillStyle = this.lin(g, 0, -11, 0, 8, [[0, N[500]], [0.22, N.hi], [0.45, N[500]], [1, N.lo]]);
            g.fill(new Path2D(F));
            this.line(g, 'M7 -7.4 H20', k.bladeHi, 1.1, 0.5);
            this.rim(g, F, 0.8, 0.7);
            this.contact(g, H, 22, 27, 0.4);
            g.fillStyle = this.A(sh, 0.16); g.fill(new Path2D('M90 -13 Q95 -13 95 -2 Q95 9.5 90 9.5 Q93 -2 90 -13 Z'));
        }
    }
});
KitchenKnifePaint.LIST.push(KitchenKnifePaint.stub, KitchenKnifePaint.paring, KitchenKnifePaint.bread, KitchenKnifePaint.santoku);
