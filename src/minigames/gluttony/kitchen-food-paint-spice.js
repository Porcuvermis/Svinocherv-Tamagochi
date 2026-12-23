// ================= КУХНЯ: ЗЕЛЕНЬ, ЧИЛИ, ПИЩЕБЛОК — ЖИВОПИСЬ =================
// Продолжение KitchenFoodPaint (приёмы — kitchen-food-kit.js, порядок —
// kitchen-food-paint-veg.js).
Object.assign(KitchenFoodPaint, {
    // Лист базилика: две половинки по жилке — верхняя на свету, нижняя
    // в тени (лист выгнут лодочкой), боковые жилки — светлый валик с
    // тёмной ложбинкой, глянец пятнами. back — лист под стеблем: темнее.
    basilLeaf(g, x, y, ang, L, W, back, seed) {
        const H = this.F().herb, S = this.F().stem;
        g.save();
        g.translate(x, y); g.rotate(ang);
        const half = sd => {
            const p = new Path2D();
            p.moveTo(0, 0);
            p.bezierCurveTo(L * 0.2, sd * W * 0.62, L * 0.62, sd * W * 0.6, L, sd * 0.6);
            p.quadraticCurveTo(L * 0.55, sd * 0.6, 0, 0);
            p.closePath();
            return p;
        };
        const up = half(-1), dn = half(1), leaf = new Path2D();
        leaf.addPath(up); leaf.addPath(dn);
        // Мягкая тень листа на то, что под ним. Слабая и короткая: на
        // светлой полке густая тень обводила веточку грязным ореолом.
        this.soft(g, S[0], c => { c.save(); c.translate(0.8, 1.4); c.fill(leaf); c.restore(); }, 1.4, 0.2);
        const k = back ? 0.35 : 0;
        g.fillStyle = this.lin(g, 0, -W / 2, L, 0, [[0, this.mix(H[4], H[1], k)], [1, this.mix(H[3], H[1], k)]]);
        g.fill(up);
        g.fillStyle = this.lin(g, 0, 0, L, W / 2, [[0, this.mix(H[2], H[0], k)], [1, this.mix(H[3], H[1], k)]]);
        g.fill(dn);
        this.crescent(g, leaf, 0, -1.8, 2.2, this.mix(H[1], H[0], k), 0.5);
        // Жилки.
        const vein = (c, dy) => {
            c.beginPath(); c.moveTo(0, dy); c.quadraticCurveTo(L * 0.5, dy + 0.4, L * 0.95, dy + 0.6); c.stroke();
            for (let i = 1; i <= 4; i++) {
                const t = i / 5.2, vx = L * t;
                [-1, 1].forEach(sd => {
                    c.beginPath(); c.moveTo(vx, dy + 0.3);
                    c.quadraticCurveTo(vx + L * 0.1, dy + sd * W * 0.2, vx + L * 0.2, dy + sd * W * 0.33 * (1 - t * 0.5));
                    c.stroke();
                });
            }
        };
        this.soft(g, H[5], c => { c.lineWidth = 0.9; vein(c, 0); }, 0.5, back ? 0.35 : 0.7, leaf);
        this.soft(g, H[0], c => { c.lineWidth = 0.7; vein(c, 0.9); }, 0.5, 0.35, leaf);
        this.texture(g, leaf, 3, seed, 0.25, 'soft-light');
        if (!back) {
            const r = KitchenRoomPaint.rng(seed);
            for (let i = 0; i < 3; i++) this.spec(g, L * (0.2 + r() * 0.5), -W * (0.12 + r() * 0.14), 2 + r() * 1.5, 0.7, 0.1, 0.55);
        }
        // Контур плотнее, чем у остальных: зелень над бульоном сливалась
        // (audit-food: 36% контура при 0.35).
        g.strokeStyle = this.A(S[0], back ? 0.75 : 0.65); g.lineWidth = 1; g.stroke(leaf);
        g.restore();
    },

    // ---------- ЗЕЛЕНЬ: ВЕТОЧКА БАЗИЛИКА ----------
    // Лежит на боку: стебель по диагонали, листья парами веером, к макушке
    // мельче и светлее. Нижние пары частью уходят под стебель.
    herb(g) {
        const H = this.F().herb, S = this.F().stem;
        const stem = this.cubic([50, 26], [22, 16], [-8, 2], [-44, -18]);
        const pairs = [[0.16, 33, 23], [0.42, 29, 20], [0.66, 23, 16], [0.86, 16, 11]];
        // Листья под стеблем (дальние в паре).
        pairs.forEach(([t, L, W], i) => {
            const p = stem(t), q = stem(t + 0.02), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
            this.basilLeaf(g, p[0], p[1], a - 0.95, L, W, true, 120 + i);
        });
        // Стебель: цилиндр, свет по верху.
        const pts = [0, 0.2, 0.4, 0.6, 0.8, 0.95].map(stem);
        this.stroke(g, pts, 3.2, S[1]);
        this.stroke(g, pts.map(p => [p[0] - 0.3, p[1] - 0.8]), 1.2, S[3]);
        // Листья над стеблем.
        pairs.forEach(([t, L, W], i) => {
            const p = stem(t), q = stem(t + 0.02), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
            this.basilLeaf(g, p[0], p[1], a + 0.85, L * 1.05, W, false, 130 + i);
        });
        // Макушка: пучок молодых листиков.
        const tip = stem(1), tq = stem(0.97), ta = Math.atan2(tip[1] - tq[1], tip[0] - tq[0]);
        [[-0.5, 12, 9], [0.45, 11, 8.5], [0, 14, 10]].forEach(([da, L, W], i) => this.basilLeaf(g, tip[0], tip[1], ta + da, L, W, false, 140 + i));
        // Срез стебля.
        const s0 = stem(0);
        g.fillStyle = H[4]; g.beginPath(); g.ellipse(s0[0] + 0.5, s0[1] + 0.3, 1.4, 1.9, -0.5, 0, 7); g.fill();
    },

    // ---------- ЧИЛИ ----------
    // Стручок с крючком на конце: глянец — длинная полоса вдоль верхнего
    // бока и тонкая искра в ней; у плеча — морщинки, зелёная чашечка
    // обнимает плечо, хвостик загнут вверх.
    pepper(g) {
        const P = this.F().pepper, S = this.F().stem, H = this.F().herb;
        const spine = this.cubic([-38, -10], [0, -6], [34, 18], [54, 8]);
        const w = t => 19 * Math.pow(1 - t, 0.7) * (1 + 0.15 * Math.sin(Math.PI * Math.min(1, t * 4))) + 1.2;
        const { path: body, nrm } = this.root(spine, w, 36);
        g.fillStyle = P[3]; g.fill(body);
        this.glow(g, body, -18, -16, 46, P[4], 0.6);
        this.crescent(g, body, -3, -7, 5, P[1], 0.9);
        this.crescent(g, body, -1.5, -3, 2.2, P[0], 0.45);
        this.crescent(g, body, -0.8, -1.6, 1.2, P[4], 0.5);
        this.texture(g, body, 6, 151, 0.15, 'soft-light');
        // Морщинки у плеча.
        this.soft(g, P[1], c => {
            c.lineWidth = 0.9;
            [[0.06, 0.6], [0.12, 0.5], [0.18, 0.4]].forEach(([t, k]) => {
                const p = spine(t), d = nrm(t), h = w(t) / 2 * k;
                c.beginPath(); c.moveTo(p[0] + d[1] * h, p[1] - d[0] * h); c.quadraticCurveTo(p[0] + d[0] * 3, p[1] + d[1] * 3, p[0] - d[1] * h, p[1] + d[0] * h); c.stroke();
            });
        }, 0.8, 0.4, body);
        // Глянец вдоль верхнего бока.
        const band = [];
        for (let i = 0; i <= 12; i++) { const t = 0.04 + i / 12 * 0.86, p = spine(t), d = nrm(t), h = w(t) * 0.24; band.push([p[0] + d[1] * h, p[1] - d[0] * h]); }
        this.soft(g, P[5], c => c.fill(this.taper(band, 6)), 2, 0.55, body);
        this.soft(g, this.F().spec, c => c.fill(this.taper(band.slice(1, 9), 2.2)), 0.6, 0.85, body);
        this.spec(g, band[10][0], band[10][1], 2, 0.8, 0.6, 0.7);
        this.edge(g, body, 0.6, 1.2);
        // Чашечка и хвостик.
        const c0 = spine(0), d0 = nrm(0), ca = Math.atan2(d0[1], d0[0]);
        g.save(); g.translate(c0[0], c0[1]); g.rotate(ca);
        const cup = new Path2D('M-4 -11 Q2 -13 5 -9 Q3 -4 7 -2 Q3 1 7 4 Q3 6 5 10 Q2 13 -4 11 Q-8 0 -4 -11 Z');
        g.fillStyle = this.lin(g, 0, -12, 0, 12, [[0, S[3]], [0.5, S[2]], [1, S[0]]]); g.fill(cup);
        this.crescent(g, cup, -1, -2, 1.5, S[0], 0.5);
        this.soft(g, H[5], c => { c.lineWidth = 1; c.beginPath(); c.moveTo(-3, -9); c.quadraticCurveTo(3, -9, 4, -5); c.stroke(); }, 0.5, 0.6, cup);
        g.strokeStyle = this.A(S[0], 0.5); g.lineWidth = 0.7; g.stroke(cup);
        g.restore();
        const sp = this.cubic([c0[0] - d0[0] * 3, c0[1] - d0[1] * 3], [c0[0] - 12, c0[1] - 2], [c0[0] - 14, c0[1] - 14], [c0[0] - 6, c0[1] - 22]);
        const sPts = [0, 0.25, 0.5, 0.75, 1].map(sp);
        this.stroke(g, sPts, 3.4, S[1]);
        this.stroke(g, sPts.map(p => [p[0] - 0.6, p[1] - 0.3]), 1.2, S[3]);
        const e = sp(1);
        g.fillStyle = H[4]; g.beginPath(); g.ellipse(e[0], e[1], 1.9, 1.1, 0.5, 0, 7); g.fill();
    },

    // ---------- ПИЩЕБЛОК: КИРПИЧ ЕДЫ ВО ЛЬДУ ----------
    // Прошлый лёд был молочной пеленой: брикет сквозь него едва угадывался,
    // на белой морозилке всё сливалось. Теперь лёд — прозрачная толща:
    // брикет виден чётко, но холоднее и чуть сдвинут преломлением; грани
    // льда различаются тоном (верх — иней, перед — стекло, бок — глубина),
    // рёбра — яркие блики, по низу — изморозь.
    block(g) {
        const Bk = this.F().block, C = this.C(), In = PALETTE.kitchenScene.inside;
        const I = this.faces(-46, 30, -6, 36, 19, -17);
        const Kb = this.faces(-36, 20, 3, 29, 14, -12);
        const all = new Path2D(); [I.front, I.top, I.side].forEach(p => all.addPath(p));
        // ---- лёд сзади брикета: глубина ----
        g.fillStyle = this.lin(g, 0, -23, 0, 36, [[0, this.mix(C.cool, In.shelfEdge, 0.35)], [1, this.mix(C.cool, In.shadow, 0.45)]]);
        g.fill(all);
        // ---- брикет: спрессованная еда, зерно и крошки ----
        const brick = new Path2D(); [Kb.front, Kb.top, Kb.side].forEach(p => brick.addPath(p));
        g.save(); g.translate(1.5, 1);                     // преломление: брикет чуть сдвинут
        g.fillStyle = this.lin(g, 0, 3, 0, 29, [[0, Bk[4]], [1, Bk[2]]]); g.fill(Kb.front);
        g.fillStyle = this.lin(g, -22, -9, 34, 3, [[0, Bk[5]], [1, Bk[4]]]); g.fill(Kb.top);
        g.fillStyle = this.lin(g, 20, 0, 34, 0, [[0, Bk[2]], [1, Bk[1]]]); g.fill(Kb.side);
        this.texture(g, brick, 1.6, 171, 0.35, 'soft-light');
        this.texture(g, brick, 5, 172, 0.3, 'soft-light');
        [Kb.front, Kb.top, Kb.side].forEach((p, i) => {
            this.dots(g, p, 40, Bk[0], 0.4, 1.1, 0.5, 21 + i, [-36, -10, 72, 40]);
            this.dots(g, p, 18, Bk[5], 0.4, 0.9, 0.6, 31 + i, [-36, -10, 72, 40]);
        });
        g.strokeStyle = this.A(Bk[0], 0.6); g.lineWidth = 0.8;
        [Kb.front, Kb.top, Kb.side].forEach(p => g.stroke(p));
        g.restore();
        // ---- лёд перед брикетом: холодная прозрачная толща ----
        g.save(); g.clip(I.front);
        g.fillStyle = this.lin(g, 0, -6, 0, 36, [[0, this.A(C.cool, 0.3)], [0.6, this.A(C.cool, 0.18)], [1, this.A(In.shelfEdge, 0.4)]]);
        g.fillRect(-50, -10, 90, 50);
        g.restore();
        g.fillStyle = this.lin(g, 30, 0, 49, 0, [[0, this.A(In.shelfEdge, 0.55)], [1, this.A(In.shadow, 0.6)]]);
        g.fill(I.side);
        // Верх — иней: белая шуба с кристаллическим зерном.
        g.fillStyle = this.lin(g, -27, -23, 40, -6, [[0, C.frame.hi], [1, In.frost]]);
        g.fill(I.top);
        this.texture(g, I.top, 1, 173, 0.3, 'soft-light');
        // Свечение толщи у рёбер — лёд светится по краям граней.
        this.crescent(g, I.front, 5, 5, 6, C.frame.hi, 0.45);
        this.crescent(g, I.side, -4, 4, 5, C.cool, 0.4);
        // Косые отсветы по передней грани.
        g.save(); g.clip(I.front);
        [[-30, 10, 0.4], [-10, 5, 0.26], [16, 3, 0.2]].forEach(([x, w, a]) => {
            g.fillStyle = this.A(C.frame.hi, a);
            g.beginPath(); g.moveTo(x, -6); g.lineTo(x + w, -6); g.lineTo(x + w - 22, 36); g.lineTo(x - 22, 36); g.closePath(); g.fill();
        });
        g.restore();
        // Пузырьки и трещины.
        const r = KitchenRoomPaint.rng(53);
        g.save(); g.clip(all);
        for (let i = 0; i < 18; i++) {
            const x = -42 + r() * 88, y = -14 + r() * 48, rr = 0.6 + r() * 1.6;
            g.fillStyle = this.A(C.frame.hi, 0.8); g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
            g.strokeStyle = this.A(In.shadow, 0.45); g.lineWidth = 0.5;
            g.beginPath(); g.arc(x + rr * 0.2, y + rr * 0.2, rr, 0.2, 2.2); g.stroke();
        }
        this.soft(g, C.frame.hi, x => {
            x.lineWidth = 0.9;
            [[[-30, 36], [-26, 24], [-20, 20], [-21, 12]], [[18, -6], [14, 4], [19, 10]], [[30, 18], [37, 8], [44, 6]]].forEach(cr => {
                x.beginPath(); x.moveTo(cr[0][0], cr[0][1]); cr.slice(1).forEach(q => x.lineTo(q[0], q[1])); x.stroke();
            });
        }, 0.6, 0.9);
        g.restore();
        // Изморозь по низу и в углах.
        this.soft(g, C.frame.hi, x => {
            x.beginPath(); x.ellipse(-8, 36, 40, 4, 0, 0, 7); x.fill();
            [[-46, 36, 9], [30, 36, 8], [49, 19, 7]].forEach(([cx, cy, rr]) => { x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); });
        }, 4, 0.75, all);
        // Рёбра: яркие блики по переднему верхнему и вертикальному ребру.
        this.soft(g, C.frame.hi, x => {
            x.lineWidth = 1.6;
            x.beginPath(); x.moveTo(-45, -6); x.lineTo(30, -6); x.lineTo(48, -22); x.stroke();
            x.beginPath(); x.moveTo(30, -5); x.lineTo(30, 35); x.stroke();
        }, 1, 1, all);
        this.spec(g, 28, -6, 3.5, 1.4, 0, 1);
        this.spec(g, -34, -6, 2.4, 1, 0, 0.8);
        // Контур холодный и плотный: светлый лёд стоит на белой морозилке.
        g.strokeStyle = this.A(In.shadow, 0.85); g.lineWidth = 1.4;
        [I.front, I.top, I.side].forEach(p => g.stroke(p));
    }
});
