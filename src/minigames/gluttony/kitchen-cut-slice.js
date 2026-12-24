// ================= КУХНЯ: НАРЕЗКА — ТОРЕЦ И ЛОМТИК =================
// Продолжение KitchenCutPaint. Лицо среза (cutFace) у каждого продукта
// своё — по нему ломтик и узнаётся: корейка с толстой жировой шапкой,
// окорок с костью посередине, морковь с сердцевиной-звездой, томат с
// камерами, колечко чили, половинки черники, ледяная плита с брикетом.
//
// Лицо рисуется анфас, в круге радиуса R. Дальше его ставят в ракурс:
//   end   — торец на самом продукте (игра сплющивает его по месту);
//   slice — ломтик: завалился вправо, лицом к камере, у него есть
//           ТОЛЩИНА — ребро, вытянутое из того же контура, и тень на
//           соседа справа. Ребро из двух эллипсов со сдвигом (было)
//           оставляло перехват в углах — «две монеты», а не ломоть.
Object.assign(KitchenCutPaint, {
    // Контур лица, анфас.
    faceShape(key) {
        const F = this.FP(), r = this.R;
        if (key === 'pork') return F.smooth([[-19, -5], [-17, -15], [-6, -20.5], [8, -20.5], [18, -15], [21, -3], [18, 9], [9, 16], [0, 15], [-9, 19.5], [-18, 12]]);
        if (key === 'rib') return F.smooth([[-20, -2], [-17, -14], [-6, -21], [8, -20], [18, -12], [21, 1], [17, 13], [6, 20], [-7, 20], [-17, 12]]);
        if (key === 'potato') return F.smooth([[-20, 0], [-18, -13], [-7, -20.5], [7, -20], [18, -13], [21, 0], [18, 13], [7, 20.5], [-7, 20], [-18, 13]]);
        if (key === 'tomato') {
            const pts = [];
            for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, q = r * (1 + 0.035 * Math.cos(a * 5 + 0.6)); pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
            return F.smooth(pts);
        }
        const p = new Path2D(); p.ellipse(0, 0, r, r, 0, 0, 7); return p;
    },

    cutFace(g, key, p, v) {
        const F = this.FP(), C = this.F(), r = this.R, t = this.type(key), rng = KitchenRoomPaint.rng(17 + v * 31);
        const fill = c => { g.fillStyle = c; g.fill(p); };
        const disc = (x, y, rx, ry, c, rot) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 7); g.fill(); };
        if (t === 'meat') {
            const M = C.flesh, FT = C.fat, ham = key === 'rib';
            fill(this.mix(M[2], M[3], 0.75));
            F.glow(g, p, -6, -5, 24, M[4], 0.75);
            F.crescent(g, p, -6, -6, 7, M[1], 0.55);
            // Мышцы разного тона, между ними — плёнки жира.
            F.soft(g, M[1], x => { x.beginPath(); x.ellipse(7, 4 + v, 8, 6.5, 0.5, 0, 7); x.fill(); }, 4, 0.35, p);
            F.soft(g, FT[1], x => {
                if (ham) [0.4, 1.9, 3.3, 4.9].forEach((a, i) => {
                    const b = a + v * 0.35;
                    x.fill(F.taper([[Math.cos(b) * 5, Math.sin(b) * 5], [Math.cos(b + 0.25) * 11, Math.sin(b + 0.25) * 11], [Math.cos(b + 0.1) * 18, Math.sin(b + 0.1) * 18]], 2 + i % 2));
                });
                else {
                    x.fill(F.taper([[-17, 6 - v], [-7, 1], [1, 4 + v], [10, 13]], 2.6));
                    x.fill(F.taper([[1, 4 + v], [6, -4], [16, -6]], 2));
                }
                for (let i = 0; i < 13; i++) {
                    const a = rng() * 6.28, d = 4 + rng() * 11, x0 = Math.cos(a) * d, y0 = Math.sin(a) * d + 1, q = rng() * 3.14, l = 2 + rng() * 4;
                    x.fill(F.taper([[x0, y0], [x0 + Math.cos(q) * l / 2, y0 + Math.sin(q) * l / 2 + 0.8], [x0 + Math.cos(q) * l, y0 + Math.sin(q) * l]], 0.8 + rng() * 0.8));
                }
            }, 0.5, 0.85, p);
            F.texture(g, p, 1.3, 211 + v, 0.12, 'soft-light');
            // Жир: у корейки толстая шапка сверху и справа, у окорока — кайма.
            const L = F.layer(g);
            L.g.fillStyle = F.lin(L.g, 0, -20, 0, 14, [[0, FT[2]], [0.6, FT[1]], [1, FT[0]]]);
            L.g.fill(p);
            F.cut(L, F.blurred(g, p, ham ? -1 : -2.6, ham ? 1.4 : 5.4, 0.7));
            F.put(g, L, p);
            if (ham) { g.save(); g.clip(p); g.strokeStyle = FT[1]; g.lineWidth = 3.4; g.stroke(p); g.restore(); }
            F.soft(g, M[2], x => { x.lineWidth = 0.9; x.save(); x.translate(ham ? -0.4 : -3, ham ? 0.8 : 6.2); x.stroke(p); x.restore(); }, 0.7, ham ? 0 : 0.5, p);
            if (ham) {
                // Кость: светлое кольцо, внутри розовый мозг.
                disc(-0.6, 0.9, 6.4, 6, this.A(M[0], 0.55));
                disc(-1, 0, 5.9, 5.5, FT[0]); disc(-1.3, -0.4, 5.3, 4.9, FT[2]);
                disc(-1, 0, 3, 2.8, M[3]); disc(-1.4, -0.5, 2, 1.7, M[5]);
            }
            F.glow(g, p, -7, -7, 14, C.spec, 0.28, 'screen');
            [[-9, -8, 3.2, 1.1], [-3.5, -11, 1.5, 0.7], [-11, 3, 1.6, 0.6], [8, 9, 1.5, 0.6]].forEach(s => F.spec(g, s[0], s[1] + (ham ? 0 : 2), s[2], s[3], -0.5, 0.85));
        } else if (t === 'potato') {
            const P = C.potato;
            fill(P[5]);
            F.crescent(g, p, -5, -5, 7, P[4], 0.95);
            F.glow(g, p, -6, -6, 16, C.fat[2], 0.8);
            // Сосудистое кольцо и редкие глазки мякоти.
            F.soft(g, P[3], x => { x.lineWidth = 0.9; x.save(); x.scale(0.8, 0.8); x.stroke(p); x.restore(); }, 0.8, 0.4, p);
            for (let i = 0; i < 9; i++) { const a = rng() * 6.28, d = rng() * 12; disc(Math.cos(a) * d, Math.sin(a) * d, 0.7 + rng() * 0.8, 0.5 + rng() * 0.4, this.A(P[3], 0.35), a); }
            F.texture(g, p, 1.6, 221 + v, 0.22, 'soft-light');
            g.save(); g.clip(p); g.strokeStyle = P[2]; g.lineWidth = 2.6; g.stroke(p); g.restore();
            F.spec(g, -8, -9, 4, 1.4, -0.55, 0.7); F.spec(g, -1, -13, 1.4, 0.7, -0.2, 0.6);
        } else if (t === 'carrot') {
            const K = C.carrot;
            fill(K[3]);
            F.glow(g, p, -5, -6, 20, K[4], 0.85);
            F.crescent(g, p, -5, -5, 6, K[2], 0.8);
            // Лучи коры и сердцевина звездой, на границе — светлое кольцо.
            F.soft(g, K[2], x => { x.lineWidth = 0.8; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + v * 0.2; x.beginPath(); x.moveTo(Math.cos(a) * 10.5, Math.sin(a) * 10.5); x.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); x.stroke(); } }, 0.4, 0.5, p);
            const star = [];
            for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + v * 0.3, q = i % 2 ? 7.6 : 10; star.push([Math.cos(a) * q, Math.sin(a) * q]); }
            const s = F.smooth(star);
            g.save(); g.strokeStyle = this.A(K[2], 0.9); g.lineWidth = 1.6; g.stroke(s);
            g.fillStyle = K[4]; g.fill(s); g.restore();
            F.glow(g, s, -1.5, -2, 8, K[5], 0.95);
            F.texture(g, p, 1.6, 231 + v, 0.14, 'soft-light');
            F.spec(g, -9, -10, 4.2, 1.5, -0.65, 0.85); F.spec(g, -14, -3, 1.4, 0.8, -1.1, 0.7); F.spec(g, 8, 11, 1.8, 0.7, -0.6, 0.5);
        } else if (t === 'tomato') {
            const T = C.tomato, P = C.potato;
            fill(T[3]);
            F.glow(g, p, -5, -6, 22, T[4], 0.75);
            F.crescent(g, p, -4, -4, 5, T[2], 0.8);
            // Пять камер: мокрое желе темнее стенок, в нём семечки.
            for (let k = 0; k < 5; k++) {
                g.save(); g.rotate(k / 5 * 6.283 + 0.35 + v * 0.45);
                const c = F.smooth([[5.2, 0], [8.5, -4.6], [13.4, -5.2], [15.8, 0], [13.4, 5.2], [8.5, 4.6]]);
                g.fillStyle = T[1]; g.fill(c);
                F.glow(g, c, 10, 0.5, 6, T[3], 0.95);
                g.strokeStyle = this.A(T[5], 0.75); g.lineWidth = 0.7; g.stroke(c);
                [[8.6, -1.7, 0.4], [11.8, -2.6, -0.3], [12.8, 1.6, 0.6], [9.4, 1.9, -0.5]].forEach(q => {
                    disc(q[0] + 0.3, q[1] + 0.35, 1.7, 1.15, this.A(T[0], 0.55), q[2]);
                    disc(q[0], q[1], 1.6, 1.05, P[4], q[2]); disc(q[0] - 0.3, q[1] - 0.2, 0.9, 0.55, P[5], q[2]);
                });
                g.restore();
            }
            F.glow(g, p, 0, 0, 5.5, T[5], 0.8);
            g.save(); g.clip(p); g.strokeStyle = T[2]; g.lineWidth = 2.6; g.stroke(p); g.restore();
            F.glow(g, p, -8, -8, 13, C.spec, 0.26, 'screen');
            F.spec(g, -10, -11, 4.4, 1.5, -0.7, 0.95); F.spec(g, -15.5, -4, 1.4, 0.8, -1.2, 0.8); F.spec(g, 9, 12, 2.2, 0.8, -0.6, 0.6);
        } else {                                       // чили: колечко
            const P = C.pepper, FT = C.fat;
            fill(P[3]);
            F.glow(g, p, -6, -7, 20, P[4], 0.7);
            F.crescent(g, p, -4, -4, 5, P[2], 0.7);
            const h = F.smooth([[-11, -1], [-8, -9], [1, -12], [9, -8], [12, 1], [7, 10], [-2, 12], [-9, 8]]);
            g.fillStyle = P[0]; g.fill(h);
            F.crescent(g, h, -3, -3, 4, P[2], 0.8);
            // Белёсая перегородка и семена на ней.
            F.soft(g, FT[1], x => { x.lineWidth = 2.6; x.beginPath(); x.moveTo(-9, 4); x.quadraticCurveTo(0, -1, 10, -3); x.moveTo(0, 0); x.lineTo(1, 10); x.stroke(); }, 0.8, 0.9, h);
            [[-6, 0, 0.3], [-1.5, -4.5, -0.4], [4.5, 1.6, 0.5], [4.5, -5, 0.1], [-2.5, 5, -0.3]].forEach(q => {
                const a = q[2] + v;
                disc(q[0] + 0.4, q[1] + 0.6, 2.9, 2.2, this.A(P[0], 0.7), a); disc(q[0], q[1], 2.8, 2.1, FT[1], a); disc(q[0] - 0.5, q[1] - 0.4, 1.4, 0.9, FT[2], a);
            });
            g.strokeStyle = this.A(P[5], 0.6); g.lineWidth = 0.8; g.stroke(h);
            F.spec(g, -11, -11.5, 3.4, 1.3, -0.75, 0.95); F.spec(g, -15.5, -5, 1.2, 0.7, -1.2, 0.8);
        }
    },

    // Ребро: свет слева снизу к тени справа. У корейки справа жир — он
    // идёт и по толщине, иначе шапка читалась белой каёмкой, а не салом.
    rimFill(g, key) {
        const F = this.FP(), C = this.F(), t = this.type(key);
        if (t === 'meat') return F.lin(g, 24, -14, 2, 22, key === 'rib'
            ? [[0, C.fat[1]], [0.6, C.fat[0]], [1, C.fat[1]]]
            : [[0, C.fat[2]], [0.42, C.fat[0]], [0.6, C.flesh[2]], [1, C.flesh[1]]]);
        const c = C[t] || C.potato;
        return F.lin(g, -4, 20, 24, -4, [[0, this.mix(c[2], c[3], 0.6)], [0.45, c[2]], [1, c[1]]]);
    },

    // ---------- ТОРЕЦ НА ПРОДУКТЕ ----------
    endCanvas(key) {
        if (key === 'block') return this.blockCrop(true);
        const { c, g } = this.canvas(this.END, 4), p = this.faceShape(key);
        this.cutFace(g, key, p, 0);
        this.outline(g, p, key, 1.6, 0.9);
        return c;
    },

    // ---------- ЛОМТИК ----------
    TH: 6.5,                                 // толщина ломтя на рисунке
    sliceCanvas(key, v) {
        if (key === 'block') return this.blockCrop(false);
        if (key === 'herb') return this.herbBunch(v);
        if (key === 'berry') return this.berryHalves(v);
        const { c, g } = this.canvas(this.SLICE, 4), F = this.FP(), p = this.faceShape(key), D = this.dark(key);
        this.shade(g, 5, 20, 24, 0.24, 0.5);
        // Ракурс: сплюснут по горизонтали и завален вправо.
        g.transform(0.8, 0.05, -0.13, 1, -1.5, 0);
        const N = 16, dx = this.TH / 0.8, dy = 1.6, at = k => [dx * k / N, dy * k / N];
        // Тень на соседа справа — мягкая, своим тёмным цветом.
        F.soft(g, D, x => { x.save(); x.translate(dx + 2.5, dy + 1); x.fill(p); x.restore(); }, 3, 0.5);
        // Контур раньше заливки: заливка прячет внутреннюю половину линий.
        g.strokeStyle = this.A(D, 0.85); g.lineWidth = 2.2;
        for (let k = N; k >= 0; k -= 2) { const q = at(k); g.save(); g.translate(q[0], q[1]); g.stroke(p); g.restore(); }
        g.fillStyle = this.rimFill(g, key);
        for (let k = N; k >= 0; k--) { const q = at(k); g.save(); g.translate(q[0], q[1]); g.fill(p); g.restore(); }
        // Мокрый блик по ребру.
        g.save(); g.strokeStyle = this.A(this.F().spec, 0.4); g.lineWidth = 1.1;
        g.beginPath(); g.arc(dx * 0.62, 1, this.R, -0.35, 0.25); g.stroke(); g.restore();
        this.cutFace(g, key, p, v);
        // Кромка среза ловит свет — лицо отделяется от ребра.
        g.save(); g.clip(p); g.strokeStyle = this.A(this.F().spec, 0.45); g.lineWidth = 1.1; g.stroke(p); g.restore();
        return c;
    },

    // Зелень: пучок рубленых листьев веером, срезанные черешки вниз.
    herbBunch(v) {
        const { c, g } = this.canvas(this.SLICE, 4), F = this.FP(), S = this.F().stem;
        this.shade(g, 3, 19, 22, 0.24, 0.45);
        const fan = [[-2.55, 21, 14, true], [-0.55, 21, 14, true], [-2.05, 26, 17, false], [-1.05, 26, 17, false], [-1.55, 28, 18, false]];
        F.stroke(g, [[2, 20], [1, 13], [0, 5]], 2.8, S[1]); F.stroke(g, [[1.4, 19.5], [0.5, 13], [-0.4, 5]], 1, S[3]);
        fan.forEach((l, i) => F.basilLeaf(g, 0.5, 13 - (l[3] ? 2 : 0), l[0] + (v ? 0.12 : -0.06), l[1], l[2], l[3], 150 + v * 5 + i));
        g.fillStyle = this.F().herb[5]; g.beginPath(); g.ellipse(2, 20.3, 1.7, 1.1, 0, 0, 7); g.fill();
        return c;
    },

    // Черника: ягода пополам — одна половинка лицом, другая спинкой.
    berryHalves(v) {
        const { c, g } = this.canvas(this.SLICE, 4);
        this.shade(g, 2, 15, 24, 0.28, 0.5);
        const back = () => this.berryDome(g, v ? -9 : 11, 0, 13), face = () => this.berryFace(g, v ? 6 : -5, 5, 13.5, v);
        back(); face();
        return c;
    },
    berryDome(g, x, y, r) {
        const F = this.FP(), B = this.F().berry, p = new Path2D();
        p.ellipse(x, y, r, r * 0.94, 0, 0, 7);
        g.fillStyle = B[2]; g.fill(p);
        F.glow(g, p, x - r * 0.35, y - r * 0.4, r * 1.2, B[4], 0.9);
        F.crescent(g, p, -r * 0.4, -r * 0.4, r * 0.3, B[0], 0.8);
        F.crescent(g, p, -r * 0.1, -r * 0.12, r * 0.08, B[4], 0.5);
        F.glow(g, p, x - r * 0.2, y - r * 0.5, r, PALETTE.kitchenRoom.cool, 0.3, 'screen');
        F.spec(g, x - r * 0.4, y - r * 0.46, r * 0.22, r * 0.1, -0.6, 0.9);
        g.strokeStyle = this.A(B[0], 0.7); g.lineWidth = 1; g.stroke(p);
    },
    berryFace(g, x, y, r, v) {
        const F = this.FP(), B = this.F().berry, FT = this.F().fat, rim = new Path2D(), p = new Path2D();
        rim.ellipse(x + 1.4, y + 1.8, r, r * 0.95, 0, 0, 7); p.ellipse(x, y, r, r * 0.92, 0, 0, 7);
        g.fillStyle = B[1]; g.fill(rim); g.strokeStyle = this.A(B[0], 0.8); g.lineWidth = 1; g.stroke(rim);
        g.fillStyle = B[4]; g.fill(p);
        g.save(); g.clip(p); g.translate(x, y); g.scale(1, 0.92);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
        [[0, FT[2]], [0.32, B[5]], [0.72, this.mix(B[5], B[4], 0.6)], [0.88, B[3]], [1, B[1]]].forEach(s => gr.addColorStop(s[0], s[1]));
        g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2);
        for (let k = 0; k < 6; k++) {
            g.save(); g.rotate(k / 6 * 6.283 + v * 0.4);
            g.fillStyle = this.A(B[2], 0.75); g.beginPath(); g.ellipse(r * 0.42, 0, r * 0.17, r * 0.085, 0, 0, 7); g.fill();
            g.strokeStyle = this.A(FT[2], 0.6); g.lineWidth = 0.7; g.beginPath(); g.moveTo(r * 0.14, r * 0.16); g.lineTo(r * 0.66, r * 0.34); g.stroke();
            g.restore();
        }
        g.restore();
        F.spec(g, x - r * 0.4, y - r * 0.48, r * 0.26, r * 0.1, -0.6, 0.9);
    },

    // Черника убывает по ягоде: картинка тех, что остались (n штук слева).
    // Резать горсть одной линией нельзя — выходил разрезанный насквозь
    // воздух между ягодами.
    REST_ORDER: [28, 17, 5, -9, -22],        // середины ягод, как их снимает нож
    restUrl(n) {
        return this.url('rest:berry:' + n, () => {
            const { c, g } = KitchenFoodPaint.canvas();
            g.translate(0, 1.7);                       // подошва полной горсти (toSole)
            KitchenFoodPaint.berry(g, n);
            return c;
        });
    },

    // ---------- КОСТЬ ----------
    // Рулька: первым ударом отваливается кость — кусок той же картинки,
    // лежит рядом, а в горке торчит сверху.
    BONE: { x: -22, y: -14, w: 48, h: 28 },
    boneCanvas(key) {
        const { c, g } = this.canvas(this.BONE, 4), B = KitchenFoodPaint.BOX, M = this.F().flesh, FT = this.F().fat;
        this.shade(g, 0, 8, 20, 0.25, 0.45);
        // В продукте кость идёт под 40° вверх; здесь — почти лежит.
        g.save(); g.rotate(0.55); g.translate(-39, 14);
        g.beginPath(); g.moveTo(26, -10); g.lineTo(37, 4); g.lineTo(76, -20); g.lineTo(50, -50); g.closePath(); g.clip();
        g.drawImage(KitchenFoodPaint.art(key), B.x, B.y, B.w, B.h);
        g.restore();
        g.fillStyle = M[1]; g.beginPath(); g.ellipse(-13.2, 1.6, 3, 5.6, 0.1, 0, 7); g.fill();
        g.fillStyle = FT[1]; g.beginPath(); g.ellipse(-13.6, 1.4, 2.6, 5, 0.1, 0, 7); g.fill();
        g.fillStyle = M[3]; g.beginPath(); g.ellipse(-13.8, 1.4, 1.4, 2.8, 0.1, 0, 7); g.fill();
        return c;
    },

    // ---------- ПИЩЕБЛОК ----------
    // Брусок льда в три четверти: рез параллелен его правой грани. Торец —
    // эта грань, плита — брусок толщиной SLAB, обе вырезаны из самой
    // картинки, поэтому лёд и трещины те же. На срезе виден брикет.
    SLAB: 12,
    blockCrop(end) {
        const B = end ? this.END : this.SLICE, { c, g } = this.canvas(B, 6), FB = KitchenFoodPaint.BOX;
        const Bk = this.F().block, In = this.In(), C = PALETTE.kitchenRoom, F = this.FP();
        const w = end ? 0 : this.SLAB, k = 0.72;       // вписать в рамку картинки
        g.scale(k, k); g.translate(end ? -39.5 : -33.5, -4.5);
        const box = [[30 - w, 34], [30 - w, -8], [49 - w, -25], [49, -25], [49, 17], [30, 34]];
        const side = [[30, 34], [30, -8], [49, -25], [49, 17]];
        const path = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
        if (!end) this.shade(g, 36, 33, 26, 0.22, 0.45);
        g.save(); g.clip(path(box)); g.drawImage(KitchenFoodPaint.art('block'), FB.x, FB.y, FB.w, FB.h); g.restore();
        const p = path(side), core = path([[33.6, 26], [33.6, -1.5], [45.4, -12], [45.4, 15.4]]);
        g.fillStyle = F.lin(g, 30, -20, 49, 30, [[0, C.frame.hi], [0.5, In.frost], [1, In.shelfEdge]]); g.fill(p);
        g.fillStyle = F.lin(g, 34, -10, 45, 24, [[0, Bk[4]], [1, Bk[2]]]); g.fill(core);
        F.texture(g, core, 1.6, 171, 0.4, 'soft-light');
        F.dots(g, core, 26, Bk[0], 0.4, 1, 0.55, 23, [33, -12, 13, 40]); F.dots(g, core, 16, Bk[5], 0.4, 1, 0.8, 24, [33, -12, 13, 40]);
        g.strokeStyle = this.A(Bk[0], 0.55); g.lineWidth = 0.8; g.stroke(core);
        g.strokeStyle = this.A(C.frame.hi, 0.9); g.lineWidth = 1.1;
        g.beginPath(); g.moveTo(31, 30); g.lineTo(31, -7.4); g.lineTo(47.5, -22.5); g.stroke();
        g.strokeStyle = this.A(In.seal, 0.75); g.lineWidth = 1.3; g.stroke(path(end ? side : box)); g.stroke(p);
        return c;
    }
});
