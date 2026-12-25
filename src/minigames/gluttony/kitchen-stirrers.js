// ================= КУХНЯ: МЕШАЛКИ — РИСУНОК ХОЛСТОМ =================
// План 35, п. 2.10. У каждой кастрюли своя: гнутая алюминиевая ложка,
// обгорелая лопатка, половник, шумовка, буковая ложка (KitchenSpoonPaint),
// венчик, механизм с рукоятью на борту, ручной миксер. Строительный миксер
// последней — в kitchen-stirrers-rig.js.
//
// Единицы — рисунка кастрюли у плиты (координаты #kt-pot). Ноль — кончик,
// который в супе, ручка вверх: игра опускает мешалку, сдвигая рисунок вниз
// от линии поверхности (gluttony-stir.js), и всё, что ниже, обрезается.
//
// У мешалки: box — рамка рисунка, len — длина от кончика, men — полуширина
// колечка супа на поверхности, draw(g); parts(T) — живые части поверх
// картинки (блоки со своими id), top — части вне обрезки супом.
const KitchenStirrers = {
    K: 6,                                   // точек холста на единицу
    cache: {},

    C() { return PALETTE.kitchenPots; },
    A(h, a) { return KitchenRoomPaint.A(h, a); },
    mix(a, b, t) { return KitchenRoomPaint.mix(a, b, t); },
    // По кастрюле: одна кастрюля — одна мешалка.
    of(kind) { return this[{ scoop: 'spoon', poppy: 'spatula', canteen: 'ladle', kazan: 'skimmer', steel: 'beech', copper: 'whisk', cocotte: 'crank', smart: 'mixer', ultra: 'beton' }[kind.id]]; },

    canvas(B, k) {
        const c = document.createElement('canvas');
        c.width = Math.round(B.w * k); c.height = Math.round(B.h * k);
        const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -B.x * k, -B.y * k); g.lineCap = g.lineJoin = 'round';
        return { c, g };
    },
    url(id, B, fn, k) {
        if (!this.cache[id]) { const q = this.canvas(B, k || this.K); fn.call(this, q.g); this.cache[id] = KitchenFoodPaint.blob(q.c.toDataURL()); }
        return this.cache[id];
    },
    image(id, B, fn, o) {
        return `<image href="${this.url(id, B, fn)}" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" ${o || ''}/>`;
    },
    // Сухая и мокрая: та же картинка, темнее и с глянцем. Мокрую игра
    // открывает снизу до линии, до которой мешалка была в супе.
    dry(t) { return this.image(t.id, t.box, g => t.draw.call(this, g)); },
    wet(t) {
        return this.image(t.id + '-wet', t.box, g => {
            t.draw.call(this, g);
            g.globalCompositeOperation = 'source-in';
            const q = g.createLinearGradient(-(t.men || 3) * 2.4, 0, (t.men || 3) * 2.4, 0), sh = PALETTE.kitchenRoom.shadow;
            [[0, this.A(sh, 0.4)], [0.28, this.A(sh, 0.16)], [0.36, this.A(PALETTE.kitchenScene.food.spec, 0.55)], [0.44, this.A(sh, 0.16)], [1, this.A(sh, 0.45)]].forEach(s => q.addColorStop(s[0], s[1]));
            g.fillStyle = q; g.fillRect(t.box.x, t.box.y, t.box.w, t.box.h);
        });
    },

    // ---------- ПРИЁМЫ ----------
    lin(g, x0, y0, x1, y1, s) { return KitchenKnifePaint.lin(g, x0, y0, x1, y1, s); },
    rad(g, x, y, r, s) { return KitchenKnifePaint.rad(g, x, y, r, s); },
    // Круглый стержень поперёк: рефлекс, свет, середина, тень.
    round(g, w, c, x) { const o = x || 0; return this.lin(g, o - w, 0, o + w, 0, [[0, c.lo], [0.16, c.hi], [0.3, c.spec || c.hi], [0.48, c[500]], [0.8, c.lo], [1, c.deep || c.lo]]); },
    edge(g, p, w, a) { g.strokeStyle = this.A(PALETTE.kitchenRoom.shadow, a || 0.55); g.lineWidth = w || 0.9; g.stroke(p); },
    // Лента по ломаной: ширина от w0 до w1.
    ribbon(pts, w0, w1) {
        const L = [], R = [];
        pts.forEach((p, i) => {
            const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = w0 + (w1 - w0) * i / (pts.length - 1), nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w;
            L.push([p[0] + nx, p[1] + ny]); R.unshift([p[0] - nx, p[1] - ny]);
        });
        return { d: 'M' + L.concat(R).map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z', L, R };
    },
    curve(P, n) {
        const out = [], at = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
        for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < (n || 8); k++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], t = k / (n || 8); out.push([at(a[0], b[0], c[0], d[0], t), at(a[1], b[1], c[1], d[1], t)]); }
        out.push(P[P.length - 1]);
        return out;
    },

    // ================= 0. ГНУТАЯ ЛОЖКА =================
    // Столовая алюминиевая: сгибали и разгибали столько раз, что ручка
    // пошла волной. Матовая, в серых разводах.
    spoon: {
        id: 'spoon', box: { x: -12, y: -88, w: 24, h: 91 }, len: 85, men: 2, sub: 25,
        draw(g) {
            const A = this.C().alu, r = KitchenRoomPaint.rng(6), sh = PALETTE.kitchenRoom.shadow;
            const mid = this.curve([[0, -18], [-0.4, -30], [-3.6, -42], [-4.4, -50], [-0.6, -60], [2.6, -69], [1.4, -84]], 10), h = this.ribbon(mid, 1.3, 3.5), H = new Path2D(h.d);
            const B = new Path2D('M-1.5 -21 C-5 -19 -7.4 -14 -7.4 -8.6 C-7.4 -3 -4 0 0 0 C4 0 7.4 -3 7.4 -8.6 C7.4 -14 5 -19 1.5 -21 Z');
            this.edge(g, H, 1.3); this.edge(g, B, 1.3);
            g.fillStyle = this.lin(g, 0, -84, 0, -18, [[0, A.hi], [0.35, A[500]], [0.55, A.hi], [0.68, A.lo], [1, A[500]]]); g.fill(H);
            g.save(); g.clip(H);
            const stroke = (o, c, w, a) => { g.strokeStyle = this.A(c, a); g.lineWidth = w; g.beginPath(); mid.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] + o, p[1])); g.stroke(); };
            stroke(-1.3, A.spec, 0.7, 0.9); stroke(1.6, A.deep, 0.9, 0.5); stroke(0.4, A.deep, 0.35, 0.5);
            // Заломы — там, где её разгибали обратно.
            [[-3.9, -46], [1.4, -64]].forEach(([x, y]) => { for (let i = 0; i < 4; i++) { g.strokeStyle = this.A(i % 2 ? A.spec : A.deep, 0.65); g.lineWidth = 0.5; g.beginPath(); g.moveTo(x - 3, y - 2 + i * 1.1); g.lineTo(x + 3, y - 1.4 + i * 1.1); g.stroke(); } });
            g.restore();
            g.fillStyle = this.lin(g, -7, -18, 6, 0, [[0, A.lo], [0.35, A[500]], [0.75, A.hi], [1, A[500]]]); g.fill(B);
            g.save(); g.clip(B);
            g.fillStyle = this.rad(g, 2.4, -6, 8, [[0, this.A(A.spec, 0.9)], [0.5, this.A(A.hi, 0.4)], [1, this.A(A.hi, 0)]]); g.fillRect(-9, -22, 18, 23);
            for (let i = 0; i < 26; i++) { g.fillStyle = this.A(r() < 0.6 ? A.deep : A.spec, 0.16); g.beginPath(); g.ellipse((r() - 0.5) * 14, -r() * 20, 0.6 + r() * 1.6, 0.4 + r(), r() * 3, 0, 7); g.fill(); }
            g.strokeStyle = this.A(A.deep, 0.5); g.lineWidth = 0.5; g.translate(0, -1.8); g.scale(0.8, 0.82); g.stroke(B);
            g.restore();
            g.fillStyle = this.A(sh, 0); g.fill(B);
        }
    },

    // ================= 1. ОБГОРЕЛАЯ ЛОПАТКА =================
    // Дерево с прорезью; край обуглен, на ручке след от конфорки — на неё
    // клали.
    spatula: {
        id: 'spatula', box: { x: -12, y: -98, w: 24, h: 101 }, len: 95, men: 3, sub: 28,
        draw(g) {
            const W = PALETTE.kitchenScene.knife.beech, b = PALETTE.kitchenScene.board, K = this.C().chip, r = KitchenRoomPaint.rng(15), wood = { hi: W ? W.hi : b.hi, 500: W ? W[500] : b[500], lo: W ? W.lo : b.side };
            const B = new Path2D('M-2.2 -29 C-7.4 -27 -9 -22 -9 -15 L-9 -4 C-9 -1.2 -7.4 0 -5 -0.2 L4.6 -3 C7.8 -4 9 -5.4 9 -8.4 L9 -16 C9 -22.6 7 -27 2.2 -29 Z'), H = new Path2D('M-2.2 -28 C-2.5 -52 -3 -76 -3.4 -88 C-3.6 -93 -1.8 -95 0 -95 C1.8 -95 3.6 -93 3.4 -88 C3 -76 2.5 -52 2.2 -28 Z');
            this.edge(g, B, 1.4); this.edge(g, H, 1.4);
            g.fillStyle = this.round(g, 3.4, { hi: wood.hi, 500: wood[500], lo: wood.lo }); g.fill(H);
            g.fillStyle = this.lin(g, -9, -22, 9, -4, [[0, wood.hi], [0.45, wood[500]], [1, wood.lo]]); g.fill(B);
            [B, H].forEach((p, j) => {
                g.save(); g.clip(p);
                for (let i = 0; i < 15; i++) { const x = -9 + i * 1.3 + r(); g.strokeStyle = this.A(wood.lo, 0.5); g.lineWidth = 0.28 + r() * 0.3; g.beginPath(); for (let y = -96; y <= 0; y += 3) g.lineTo((j ? x * 0.32 : x) + Math.sin(y * 0.13 + i) * 0.35, y); g.stroke(); }
                // Гарь: от края языками вверх, плюс полумесяц на ручке.
                g.fillStyle = this.lin(g, 0, 0, 0, -19, [[0, this.A(K.deep, 1)], [0.3, this.A(K.deep, 0.85)], [0.65, this.A(K.rust, 0.42)], [1, this.A(K.rust, 0)]]); g.fillRect(-10, -19, 20, 19);
                for (let i = 0; i < 7; i++) { const x = -9 + i * 3; g.fillStyle = this.rad(g, x, -3 - r() * 4, 3.4 + r() * 3.4, [[0, this.A(K.deep, 0.75)], [1, this.A(K.deep, 0)]]); g.fillRect(x - 8, -15, 16, 16); }
                g.fillStyle = this.rad(g, 3.6, -52, 7, [[0, this.A(K.deep, 0.92)], [0.55, this.A(K.rust, 0.5)], [1, this.A(K.rust, 0)]]); g.fillRect(-5, -62, 10, 20);
                g.restore();
            });
            // Прорезь насквозь.
            const S = new Path2D('M-1.7 -20.5 C-1.7 -22.6 1.7 -22.6 1.7 -20.5 L1.7 -11 C1.7 -9 -1.7 -9 -1.7 -11 Z');
            g.globalCompositeOperation = 'destination-out'; g.fill(S); g.globalCompositeOperation = 'source-over';
            this.edge(g, S, 0.8, 0.8); g.strokeStyle = this.A(wood.hi, 0.9); g.lineWidth = 0.5; g.stroke(new Path2D('M2.2 -20 L2.2 -11.4'));
            g.strokeStyle = this.A(PALETTE.kitchenScene.food.spec, 0.55); g.lineWidth = 0.7; g.stroke(new Path2D('M-1.5 -90 L-1.2 -60 M-1.1 -46 L-0.9 -34'));
            g.fillStyle = K.deep; g.beginPath(); g.ellipse(0, -89.5, 1, 1.5, 0, 0, 7); g.fill();
        }
    },

    // ================= 2. ПОЛОВНИК =================
    // Из той же столовой. Суп в нём — отдельной картинкой: виден, только
    // когда зачерпнул.
    ladle: {
        id: 'ladle', box: { x: -15, y: -100, w: 30, h: 103 }, len: 97, men: 2.2, sub: 30, lip: { x: 12, y: -16 },
        draw(g) {
            const A = this.C().alu;
            const H = new Path2D('M-1.9 -17 L-2.1 -88 C-2.1 -96 8.6 -98.6 9.4 -90 L9.2 -86.6 L6.4 -86.8 L6.4 -89.6 C6 -93.4 2 -92.6 2.1 -88 L1.9 -17 Z');
            this.edge(g, H, 1.3); g.fillStyle = this.lin(g, -2.1, 0, 2.4, 0, [[0, A.lo], [0.25, A.spec], [0.5, A.hi], [0.8, A[500]], [1, A.lo]]); g.fill(H);
            g.strokeStyle = this.A(A.deep, 0.45); g.lineWidth = 0.5; g.stroke(new Path2D('M0.4 -84 L0.3 -30'));
            const B = new Path2D('M-12 -16 C-12 -6 -6.6 0 0 0 C6.6 0 12 -6 12 -16 Z'), O = new Path2D(); O.ellipse(0, -16, 12, 3.6, 0, 0, 7);
            this.edge(g, B, 1.4); this.edge(g, O, 1.4);
            g.fillStyle = this.round(g, 12, A); g.fill(B);
            g.save(); g.clip(B); g.fillStyle = this.lin(g, 0, -10, 0, 0, [[0, this.A(A.deep, 0)], [1, this.A(A.deep, 0.6)]]); g.fillRect(-13, -12, 26, 13);
            g.fillStyle = this.rad(g, -5, -10, 5, [[0, this.A(A.spec, 0.95)], [1, this.A(A.spec, 0)]]); g.fillRect(-12, -16, 14, 14); g.restore();
            g.fillStyle = this.lin(g, 0, -19.6, 0, -12.4, [[0, A.lo], [0.5, A.deep], [1, A[500]]]); g.fill(O);
            g.strokeStyle = A.spec; g.lineWidth = 0.9; g.beginPath(); g.ellipse(0, -16, 11.6, 3.3, 0, 0.1, 3.04); g.stroke();
            g.fillStyle = A[500]; g.beginPath(); g.ellipse(0, -18.6, 3.4, 1.7, 0, 0, 7); g.fill();
            [-1.7, 1.7].forEach(x => { g.fillStyle = A.spec; g.beginPath(); g.arc(x, -18.8, 0.6, 0, 7); g.fill(); });
        },
        parts() { return `<g id="kt-rig-fill" opacity="0"><ellipse cx="0" cy="-15.6" rx="10.6" ry="2.7" fill="url(#kt-fill-g)"/><ellipse cx="-2.6" cy="-16.2" rx="4.6" ry="0.8" fill="${PALETTE.kitchenScene.food.spec}" opacity="0.6"/></g>`; }
    },

    // ================= 3. ШУМОВКА =================
    // Тяжёлая, кованая: тарелка в дырках насквозь, ручка из дерева на
    // заклёпках, кольцо.
    skimmer: {
        id: 'skimmer', box: { x: -17, y: -104, w: 34, h: 107 }, len: 100, men: 2, sub: 30, disc: { x: 0, y: -9.4 },
        draw(g) {
            const I = this.C().iron, St = PALETTE.kitchenScene.steel, W = PALETTE.kitchenScene.knife.walnut, M = { spec: St.spec, hi: St[300], 500: St[700], lo: St[900], deep: I[500] };
            const R = new Path2D('M-1.7 -16 L-1.8 -52 L1.8 -52 L1.7 -16 Z'); this.edge(g, R, 1.2); g.fillStyle = this.round(g, 1.9, M); g.fill(R);
            const D = new Path2D(); D.ellipse(0, -9.4, 14, 9.4, 0, 0, 7); this.edge(g, D, 1.4);
            g.fillStyle = this.lin(g, -12, -17, 12, -1, [[0, M.lo], [0.3, M[500]], [0.62, M.hi], [0.8, M.spec], [1, M[500]]]); g.fill(D);
            g.strokeStyle = this.A(St.spec, 0.85); g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, -9.4, 13.4, 8.8, 0, 2.6, 5.2); g.stroke();
            g.strokeStyle = this.A(I.deep, 0.6); g.lineWidth = 0.7; g.beginPath(); g.ellipse(0, -9.4, 11.6, 7.4, 0, 0, 7); g.stroke();
            for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) {
                const x = (i + (j % 2 ? 0.5 : 0)) * 3.5, y = -9.4 + j * 2.9; if (Math.pow(x / 10.6, 2) + Math.pow((y + 9.4) / 6.8, 2) > 1) continue;
                g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(x, y, 1.15, 0.86, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
                g.strokeStyle = this.A(I.deep, 0.75); g.lineWidth = 0.4; g.beginPath(); g.ellipse(x, y, 1.2, 0.9, 0, 3, 6.4); g.stroke(); g.strokeStyle = this.A(St.spec, 0.8); g.beginPath(); g.ellipse(x, y, 1.2, 0.9, 0, 0.2, 2.9); g.stroke();
            }
            [[-2, -18], [2, -18]].forEach(([x, y]) => { g.fillStyle = St.spec; g.beginPath(); g.arc(x * 0.5, y, 0.7, 0, 7); g.fill(); });
            const H = new Path2D('M-2.2 -50 C-4 -58 -4.2 -78 -3.2 -93 C-3 -96 3 -96 3.2 -93 C4.2 -78 4 -58 2.2 -50 Z'); this.edge(g, H, 1.3);
            g.fillStyle = this.round(g, 3.9, { hi: W.hi, 500: W[500], lo: W.lo }); g.fill(H);
            g.save(); g.clip(H); for (let i = 0; i < 6; i++) { g.strokeStyle = this.A(W.lo, 0.6); g.lineWidth = 0.35; g.beginPath(); for (let y = -96; y <= -50; y += 3) g.lineTo(-3.4 + i * 1.35 + Math.sin(y * 0.1 + i * 2) * 0.4, y); g.stroke(); } g.restore();
            [-60, -72, -84].forEach(y => { g.fillStyle = this.rad(g, -0.4, y - 0.4, 1.4, [[0, St.spec], [1, St[700]]]); g.beginPath(); g.arc(0, y, 1.2, 0, 7); g.fill(); });
            g.strokeStyle = St[700]; g.lineWidth = 1.3; g.beginPath(); g.ellipse(0, -98.4, 2.6, 3.2, 0, 0, 7); g.stroke(); g.strokeStyle = St.spec; g.lineWidth = 0.4; g.beginPath(); g.ellipse(-0.2, -98.6, 2.6, 3.2, 0, 3, 5); g.stroke();
        },
        // Дождик сквозь дырки: штрихи бегут вниз (css, kitchen.css).
        top() { return `<g id="kt-rig-rain" opacity="0" fill="none" stroke-linecap="round">${[-8, -4, 0, 4, 8].map((x, i) => `<path class="kt-rain" stroke-linecap="butt" d="M${x} 0 V1" stroke-width="${1.1 + (i % 2) * 0.5}" style="animation-delay:-${i * 0.07}s"/>`).join('')}</g>`; }
    },

    // ================= 4. БУКОВАЯ ЛОЖКА =================
    beech: {
        id: 'beech', len: 92, men: 3.3, sub: 30, get box() { const B = KitchenSpoonPaint.BOX, s = KitchenSpoonPaint.S; return { x: B.x * s, y: B.y * s, w: B.w * s, h: B.h * s }; },
        draw(g) { const B = KitchenStirrers.beech.box; g.drawImage(KitchenSpoonPaint.draw(), B.x, B.y, B.w, B.h); }
    },

    // ================= 5. ВЕНЧИК =================
    whisk: {
        id: 'whisk', box: { x: -15, y: -98, w: 30, h: 101 }, len: 95, men: 10.4, sub: 24,
        wires(g, dx, a) {
            const St = PALETTE.kitchenScene.steel;
            [11.4, 8.6, 5.4, 1.8].forEach((w, i) => [-1, 1].forEach(s => {
                const p = new Path2D(`M${s * 0.8} -44 C${s * w * 0.4 + dx} -36 ${s * w * 1.06 + dx} -24 ${s * w + dx} -12 C${s * w * 0.94 + dx} -3 ${s * w * 0.5 + dx} ${-0.4 - i * 0.2} ${dx} ${-0.4 - i * 0.2}`);
                g.globalAlpha = a; g.strokeStyle = s < 0 ? St[900] : St[700]; g.lineWidth = 1.25; g.stroke(p); g.strokeStyle = s < 0 ? St[100] : St.spec; g.lineWidth = 0.5; g.save(); g.translate(-0.25, -0.1); g.stroke(p); g.restore(); g.globalAlpha = 1;
            }));
        },
        grip(g) {
            const C = this.C(), U = C.copper, W = PALETTE.kitchenScene.knife.walnut, St = PALETTE.kitchenScene.steel;
            const H = new Path2D('M-2.6 -50 C-4.4 -60 -4.2 -80 -3 -88 C-2.8 -90.6 2.8 -90.6 3 -88 C4.2 -80 4.4 -60 2.6 -50 Z'); this.edge(g, H, 1.3); g.fillStyle = this.round(g, 4.1, { hi: W.hi, 500: W[500], lo: W.lo }); g.fill(H);
            g.strokeStyle = this.A(PALETTE.kitchenScene.food.spec, 0.5); g.lineWidth = 0.8; g.stroke(new Path2D('M-1.7 -84 C-2.4 -76 -2.4 -64 -1.6 -55'));
            [[-52.6, 8.8, 3], [-43.6, 1.6, 2.5], [-89.6, 2.4, 3]].forEach(([y, h, w]) => { const p = new Path2D(`M${-w} ${y} h${w * 2} v${h} h${-w * 2} Z`); this.edge(g, p, 1); g.fillStyle = this.round(g, w, U); g.fill(p); });
            g.strokeStyle = St[500]; g.lineWidth = 1.1; g.beginPath(); g.ellipse(0, -92.6, 2.2, 2.6, 0, 0, 7); g.stroke();
        },
        draw(g) { const T = KitchenStirrers.whisk; T.wires.call(this, g, 0, 1); T.grip.call(this, g); },
        // Размытый: проволока в пяти местах разом — так глаз и видит взбивание.
        parts(T) { return this.image('whisk-blur', T.box, g => { [-3.4, -1.7, 0, 1.7, 3.4].forEach(d => T.wires.call(this, g, d, 0.34)); T.grip.call(this, g); }, 'id="kt-rig-blur" opacity="0"'); }
    },

    // ================= 7. РУЧНОЙ МИКСЕР =================
    // Чёрный глянец с хромом и той же подсветкой, что у кастрюли. Венчики —
    // отдельно: игра их «вращает», сжимая по ширине.
    mixer: {
        id: 'mixer', box: { x: -30, y: -108, w: 92, h: 66 }, len: 100, men: 4.6, sub: 21, at: [-7, 7], beater: { x: -8, y: -48, w: 16, h: 51 },
        draw(g) {
            const M = this.C().smart, St = PALETTE.kitchenScene.steel, Cr = { spec: St.spec, hi: St[100], 500: St[500], lo: St[700], deep: St[900] };
            [-7, 7].forEach(x => { const p = new Path2D(`M${x - 3.2} -52 h6.4 l-0.9 8 h-4.6 Z`); this.edge(g, p, 1); g.fillStyle = this.round(g, 3.2, Cr, x); g.fill(p); });
            const B = new Path2D('M-20 -56 C-24 -58 -25 -68 -21 -75 C-17 -82 -8 -84 4 -84 L34 -82 C46 -81 52 -76 52 -68 C52 -59 46 -52 34 -51 L-10 -51 C-15 -51 -18 -53 -20 -56 Z'), H = new Path2D('M-14 -80 C-16 -98 -8 -104 6 -104 L36 -102 C48 -101 53 -94 51 -78 L42 -78 C44 -90 42 -93 34 -94 L6 -95.4 C-4 -96 -6.6 -92 -5 -81 Z');
            this.edge(g, H, 1.6); g.fillStyle = this.lin(g, 0, -104, 0, -78, [[0, M.hi], [0.2, this.mix(M.hi, M.spec, 0.4)], [0.36, M[500]], [1, M.deep]]); g.fill(H);
            this.edge(g, B, 1.8); g.fillStyle = this.lin(g, 0, -84, 0, -51, [[0, M.hi], [0.14, this.mix(M.hi, M.spec, 0.55)], [0.28, M.hi], [0.42, M[500]], [0.72, M.lo], [0.9, M.hi], [1, M.deep]]); g.fill(B);
            g.save(); g.clip(B);
            g.fillStyle = this.lin(g, -26, 0, -6, 0, [[0, St[900]], [0.3, St.spec], [0.6, St[300]], [1, St[700]]]); g.fill(new Path2D('M-26 -86 L-14 -86 C-19 -74 -19 -62 -13 -50 L-26 -50 Z'));
            [[7, 0.22], [4, 0.4], [1.8, 1]].forEach(([w, a]) => { g.strokeStyle = this.A(M.led, a); g.lineWidth = w; g.stroke(new Path2D('M-12.4 -84 C-17 -74 -17 -62 -11.4 -51')); });
            // Решётка мотора и окошко.
            for (let i = 0; i < 6; i++) { g.strokeStyle = M.deep; g.lineWidth = 1.5; g.stroke(new Path2D(`M${30 + i * 3.2} -74 l-2 13`)); g.strokeStyle = this.A(M.hi, 0.8); g.lineWidth = 0.4; g.stroke(new Path2D(`M${31 + i * 3.2} -74 l-2 13`)); }
            g.fillStyle = M.deep; g.fill(new Path2D('M-3 -73 h22 a4 4 0 0 1 4 4 v3 a4 4 0 0 1 -4 4 h-22 a4 4 0 0 1 -4 -4 v-3 a4 4 0 0 1 4 -4 Z'));
            for (let i = 0; i < 5; i++) { g.fillStyle = i < 4 ? M.led : M.ledLo; g.fillRect(-3 + i * 4.8, -69.6 - i * 0.3, 3, 4.2 + i * 0.6); }
            g.restore();
            g.fillStyle = St[300]; g.fill(new Path2D('M6 -106.6 h12 a2 2 0 0 1 2 2 v1.6 h-16 v-1.6 a2 2 0 0 1 2 -2 Z')); g.fillStyle = M.ok; g.beginPath(); g.arc(27, -99.4, 1.6, 0, 7); g.fill();
            g.strokeStyle = this.A(M.spec, 0.5); g.lineWidth = 1; g.stroke(new Path2D('M-9.6 -92 C-7 -99 0 -100.8 8 -100.8 L22 -100'));
        },
        one(g, dx, a) {
            const St = PALETTE.kitchenScene.steel; g.globalAlpha = a;
            const p = new Path2D(`M-0.9 -47 h1.8 v24 h-1.8 Z`); g.fillStyle = this.round(g, 1.1, { spec: St.spec, hi: St[100], 500: St[500], lo: St[700] }); g.fill(p);
            [6.6, 2.6].forEach(w => [-1, 1].forEach(s => { const q = new Path2D(`M0 -25 C${s * w * 0.6} -25 ${s * w} -21 ${s * w} -14 L${s * w * 0.94} -5 C${s * w * 0.9} -1.4 ${s * w * 0.4} -0.6 0 -0.6`); g.strokeStyle = St[900]; g.lineWidth = 1.9; g.stroke(q); g.strokeStyle = s < 0 ? St.spec : St[300]; g.lineWidth = 0.9; g.stroke(q); }));
            g.globalAlpha = 1;
        },
        under(T) { return T.at.map((x, i) => `<g transform="translate(${x} 0)"><g id="kt-rig-w${i}">${this.image('beater', T.beater, g => T.one.call(this, g, 0, 1))}</g></g>`).join(''); }
    }
};

if (typeof window !== 'undefined') window.KitchenStirrers = KitchenStirrers;
