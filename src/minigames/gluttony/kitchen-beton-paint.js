// ================= КУХНЯ: РИСУНКИ РАЗГРОМА У ПЛИТЫ =================
// План 35, п. 2.10. Что строительный миксер выбивает из кадра плиты и чем
// при этом заливает. Приёмы — общие с бензопилой (KitchenWreckPaint: обломок
// выкалывается из самого фона, на его месте — дыра), свои тут места и то,
// чего пила не умеет: вмятины, трещины варочного стекла, следы венчика
// кольцом, суп.
//
// Координаты — стейдж (390×844) в кадре плиты.
const KitchenBetonPaint = Object.assign(Object.create(KitchenWreckPaint), {
    cache: {},

    // ================= МЕСТА =================
    PARTS: {
        // Верхние шкафы: пробоина в дверце, щербины в карнизах.
        cabR:  { mat: 'upper', P: [[312, 82], [322, 58], [336, 66], [350, 44], [364, 62], [380, 60], [374, 86], [383, 108], [362, 112], [350, 132], [336, 116], [318, 120], [322, 100]] },
        cabL:  { mat: 'upper', P: [[98, 112], [110, 98], [120, 106], [134, 94], [142, 110], [152, 122], [140, 136], [128, 132], [118, 146], [108, 134], [96, 130]] },
        trimR: { mat: 'upper', P: [[318, 192], [336, 197], [352, 194], [368, 198], [362, 217], [346, 214], [330, 216], [322, 208]] },
        trimL: { mat: 'upper', P: [[92, 182], [108, 185], [122, 182], [139, 186], [133, 197], [114, 195], [98, 197]] },
        // Бирюзовый поясок — плитками подряд, как их сшибает венчик.
        b2: { mat: 'tile', P: [[72, 235], [109, 240], [109, 273], [72, 267]] },
        b3: { mat: 'tile', P: [[112, 240], [152, 244], [152, 278], [112, 273]] },
        b4: { mat: 'tile', P: [[156, 244], [201, 248], [201, 284], [156, 278]] },
        b5: { mat: 'tile', P: [[205, 249], [256, 253], [256, 291], [205, 285]] },
        b6: { mat: 'tile', P: [[261, 254], [318, 258], [318, 298], [261, 292]] },
        // Белый кафель: одни вылетают целиком, у других отбит угол.
        w6: { mat: 'tile', P: [[263, 397], [319, 411], [318, 507], [263, 489]] },
        w5: { mat: 'tile', P: [[207, 475], [258, 492], [258, 560], [238, 548], [226, 526], [207, 522]] },
        w4: { mat: 'tile', P: [[263, 300], [319, 308], [319, 404], [292, 397], [286, 366], [263, 352]] },
        w3: { mat: 'tile', P: [[112, 277], [153, 284], [153, 322], [136, 334], [112, 318]] },
        w2: { mat: 'tile', P: [[323, 517], [390, 538], [390, 604], [352, 590], [344, 560], [323, 552]] },
        // Ручка духовки.
        dial: { mat: 'dial', P: [[29, 786], [34, 781], [43, 783], [52, 790], [54, 803], [50, 811], [43, 811], [36, 803], [31, 795]] }
    },
    // Есть ли тут кафель: между пояском и плинтусом.
    onTiles(x, y) { return x > 46 && y > 232 + (x - 46) * 0.08 && y < 490 + (x - 46) * 0.42; },
    MAT(m) {
        const C = this.C(), U = C.upper;
        if (m === 'upper') return { thick: 5, side: [U.hi, U.deep], rim: this.mix(U.hi, this.fresh(), 0.5), deep: 7, wall: [this.fresh(), U.lo] };
        if (m === 'dial') return { thick: 5, side: [this.S().steel[300], this.S().steel[900]], rim: this.S().steel[100], deep: 3, wall: [this.S().steel[500], this.S().steel[900]] };
        return KitchenWreckPaint.MAT.call(this, m);
    },
    outline(name) { return this.PARTS[name].mat === 'dial' ? this.PARTS[name].P : KitchenWreckPaint.outline.call(this, name); },
    // Плитка тут вдвое выше, чем у стола: колется на куски.
    bgShards(name, bg) {
        const D = this.PARTS[name];
        if (D.mat !== 'tile') return KitchenWreckPaint.bgShards.call(this, name, bg);
        return this.memo('bg-' + name, () => {
            const line = D.P, b = this.boundsOf(line), k = bg.width / 390, rng = KitchenRoomPaint.rng(Math.round(b.x + b.y));
            const draw = g => { this.trace(g, line); g.clip(); g.drawImage(bg, b.x * k, b.y * k, b.w * k, b.h * k, b.x, b.y, b.w, b.h); };
            return this.grid((u, v) => [b.x + b.w * u, b.y + b.h * v], { rows: b.h > 50 ? [0, 0.45, 1] : [0, 1], cols: 2, amp: 0.06, wave: 0.07 }, rng).map(q => this.shard(draw, q.poly, this.MAT('tile')));
        });
    },
    mark(g, name) {
        const D = this.PARTS[name], rng = KitchenRoomPaint.rng(name.length * 17 + D.P[0][0]);
        if (D.mat === 'dial') return this.stem(g, D.P);
        this.hole(g, this.outline(name), D.mat, rng);
    },
    // Ручка отлетела — торчит шток.
    stem(g, P) {
        const b = this.boundsOf(P), x = b.x + b.w / 2, y = b.y + b.h / 2, St = this.S().steel, el = (rx, ry, c, dx) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + (dx || 0), y + (dx || 0) * 0.4, rx, ry, 0.35, 0, 7); g.fill(); };
        el(14, 17, St[500]); el(8, 10, St[900]); el(4.4, 5.4, St[700]); el(3.4, 4.2, St[100], 3); el(1.4, 1.8, St[900], 3.4);
    },

    // ================= ВМЯТИНА =================
    // Металл вытяжки и бок шкафа: ямка темнее, на нижнем крае — свет.
    dent(g, x, y, rx, ry, r) {
        const q = g.createRadialGradient(-0.12, -0.2, 0.05, 0, 0, 1), sh = this.C().shadow, hi = this.S().steel.spec;
        g.save(); g.translate(x, y); g.rotate(r || 0); g.scale(rx, ry);
        [[0, this.A(sh, 0.62)], [0.45, this.A(sh, 0.4)], [0.78, this.A(sh, 0.12)], [1, this.A(sh, 0)]].forEach(s => q.addColorStop(s[0], s[1]));
        g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill();
        g.lineCap = 'round';
        [[0.13, 0.3], [0.05, 0.85]].forEach(([w, a]) => { g.strokeStyle = this.A(hi, a); g.lineWidth = w; g.beginPath(); g.arc(0.04, 0.02, 0.84, 0.35, 2.3); g.stroke(); });
        g.restore();
    },
    // Царапины металлом по чему угодно: пучок из середины.
    scratch(g, x, y, a, l, n) {
        const R = KitchenRoomPaint.rng(Math.round(x + y));
        g.save(); g.translate(x, y); g.rotate(a); g.lineCap = 'round';
        for (let i = 0; i < n; i++) {
            const o = (R() - 0.5) * 16, s = (R() - 0.5) * l * 0.4, e = l * (0.5 + R() * 0.5), b = (R() - 0.5) * 10;
            [[this.dark(), 1.5, 0], [this.C().sun, 0.7, 1]].forEach(([c, w, d]) => { g.strokeStyle = this.A(c, 0.7); g.lineWidth = w; g.beginPath(); g.moveTo(s - e / 2, o + d); g.quadraticCurveTo(s, o + b + d, s + e / 2, o + d); g.stroke(); });
        }
        g.restore();
    },
    // Лампа вытяжки лопнула.
    lamp(g, x, y) {
        g.save(); g.translate(x, y); g.rotate(-0.04);
        g.fillStyle = this.dark(); g.beginPath(); g.ellipse(0, 0, 18, 2.6, 0, 0, 7); g.fill();
        g.fillStyle = this.S().steel[100]; [-11, -4, 3, 9].forEach((u, i) => { g.beginPath(); g.moveTo(u, -2); g.lineTo(u + 3, -1.6); g.lineTo(u + 1, i % 2 ? 2.4 : 1.2); g.fill(); });
        g.restore();
    },

    // ================= ВАРОЧНОЕ СТЕКЛО =================
    // Кастрюля приземляется — стекло звездой: лучи и ломаные кольца, всё
    // сплюснуто, потому что стекло лежит.
    HOB: [[-4, 595], [228, 595], [242, 599], [394, 663], [394, 700], [112, 700], [98, 694], [-4, 630]],
    star(g, x, y, R, seed) {
        const rng = KitchenRoomPaint.rng(seed), n = 15, rays = Array.from({ length: n }, (_, i) => ({ a: (i + (rng() - 0.5) * 0.7) / n * 6.283, l: R * (0.6 + rng() * 0.65), j: rng() * 0.2 - 0.1 }));
        const at = (q, d) => [x + Math.cos(q.a + q.j * d / R) * d, y + Math.sin(q.a + q.j * d / R) * d * 0.4], St = this.S().steel;
        g.save(); this.trace(g, this.HOB); g.clip(); g.lineJoin = 'bevel';
        const lines = [];
        rays.forEach(q => { const L = [[x, y]]; for (let k = 1; k <= 6; k++) { const p = at(q, q.l * k / 6); L.push([p[0] + (rng() - 0.5) * 3, p[1] + (rng() - 0.5) * 1.6]); } lines.push(L); });
        [0.22, 0.42, 0.68].forEach(f => rays.forEach((q, i) => { const p = rays[(i + 1) % n]; if (rng() < 0.5 && q.l > R * f && p.l > R * f) lines.push([at(q, R * f), at(p, R * f * (0.9 + rng() * 0.2))]); }));
        // Осколки между лучами ловят свет каждый по-своему.
        rays.forEach((q, i) => { if (rng() < 0.45) { const p = rays[(i + 1) % n], a = R * (0.2 + rng() * 0.2), b = a + R * 0.25; g.fillStyle = this.A(rng() < 0.5 ? St.spec : this.C().shadow, 0.13); this.trace(g, [at(q, a), at(q, b), at(p, b), at(p, a)]); g.fill(); } });
        [[this.C().shadow, 2.6, 0.7, 1.2], [St[100], 1, 0.85, 0], [St.spec, 0.45, 1, -0.3]].forEach(([c, w, a, d]) => { g.strokeStyle = this.A(c, a); g.lineWidth = w; lines.forEach(L => { g.beginPath(); L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1] + d)); g.stroke(); }); });
        g.restore();
    },

    // ================= СЛЕД ВЕНЧИКА В ДЕРЕВЕ =================
    // Кольцом: венчик скачет по столешнице стоймя. Выбоина тёмная, дальний
    // край в тени, ближний — свежая светлая древесина.
    bite(g, x, y, r, seed) {
        const rng = KitchenRoomPaint.rng(seed), ring = (dy, w, c, a0, a1) => {
            g.strokeStyle = c; g.lineCap = 'round';
            for (let i = 0; i < 26; i++) { const t = a0 + (a1 - a0) * i / 26, e = r * (1 + (rng() - 0.5) * 0.07); g.lineWidth = w * (0.6 + rng() * 0.8); g.beginPath(); g.moveTo(x + Math.cos(t) * e, y + Math.sin(t) * e * 0.4 + dy); g.lineTo(x + Math.cos(t + 0.26) * e, y + Math.sin(t + 0.26) * e * 0.4 + dy); g.stroke(); }
        };
        g.save();
        // Внутри кольца дерево размочалено.
        for (let i = 0; i < 26; i++) { const a = rng() * 6.283, d = Math.sqrt(rng()) * r * 0.92, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.4, l = 4 + rng() * 9; g.strokeStyle = this.A(i % 2 ? this.fresh() : this.C().table.edge, 0.75); g.lineWidth = 1 + rng() * 1.6; g.beginPath(); g.moveTo(X - l, Y - l * 0.18); g.lineTo(X + l, Y + l * 0.18); g.stroke(); }
        ring(2.2, 10.5, this.fresh(), 0, 6.283); ring(0, 6.4, this.C().table.edge, 0, 6.283); ring(-0.8, 3.8, this.dark(), 2.9, 6.5); ring(0.6, 2, this.dark(), 0.3, 2.8);
        for (let i = 0; i < 9; i++) { const a = rng() * 6.283, l = 8 + rng() * 12, c = Math.cos(a), s = Math.sin(a) * 0.4, X = x + c * r, Y = y + s * r; g.strokeStyle = i % 3 ? this.fresh() : this.dark(); g.lineWidth = 1 + rng() * 1.4; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + c * l + (rng() - 0.5) * 8, Y + s * l); g.stroke(); }
        g.restore();
        for (let i = 0; i < 8; i++) { const a = rng() * 6.283; this.dab(g, KitchenWreckPaint.chips('table')[i % 6], x + Math.cos(a) * r * (1.3 + rng()), y + Math.sin(a) * r * (0.6 + rng() * 0.4), rng() * 6, 0.45 + rng() * 0.35); }
    },

    // ================= СУП =================
    // Капли, кляксы с потёками, лужи — цвета того, что варится: C — тройка
    // GluttonyMinigame.soupTint.
    soup(C) {
        return this.memo('soup-' + C.mid, () => {
            const sp = this.C().frame.hi, lo = this.mix(C.lo, this.C().shadow, 0.16);
            const drops = [0, 1, 2, 3, 4].map(i => this.dot(22, g => {
                const r = 3.4 + i * 0.75; g.fillStyle = lo; g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(-1, -r - 0.4, 3, -r * 0.94); g.arc(3.4, 0, r, -1.45, 1.45); g.quadraticCurveTo(-1, r + 0.4, -9, 0); g.fill();
                g.fillStyle = C.mid; g.beginPath(); g.ellipse(2.8, -0.5, r * 0.86, r * 0.76, 0, 0, 7); g.fill(); g.fillStyle = C.hi; g.beginPath(); g.ellipse(2.6, -r * 0.36, r * 0.56, r * 0.32, -0.2, 0, 7); g.fill();
                g.fillStyle = this.A(sp, 0.85); g.beginPath(); g.ellipse(3.6, -r * 0.46, r * 0.26, r * 0.15, -0.4, 0, 7); g.fill();
            }));
            const splats = [0, 1, 2, 3].map(v => this.dot(130, g => this.splash(g, C, lo, sp, v), 1.6));
            return { drops, splats };
        });
    },
    // Клякса с объёмом: тёмный край, тело, свет слева сверху. Не «солнышко» с
    // ровными лучами: удар косой, поэтому брызги тянутся в одну сторону и
    // чем дальше, тем мельче; вниз — потёки разной длины.
    splash(g, C, lo, sp, v) {
        const rng = KitchenRoomPaint.rng(41 + v * 13), P = [], add = (x, y, r) => P.push([x, y, r]), dir = [-0.6, -2.5, -1.3, 0.1][v];
        // Тело: гроздь кругов разного размера — край бухтами.
        for (let i = 0; i < 9; i++) { const a = rng() * 6.283, d = Math.sqrt(rng()) * 15; add(Math.cos(a) * d * 1.25, Math.sin(a) * d - 12, 8 + rng() * 7); }
        for (let i = 0; i < 13; i++) {
            const main = i < 9, a = main ? dir + (rng() - 0.5) * 1.7 : rng() * 6.283, l = main ? 26 + rng() * rng() * 34 : 18 + rng() * 9, r = main ? 1.6 + rng() * 2.6 : 1.2 + rng() * 1.6, n = Math.round(l), cut = rng() < 0.55 ? 0.62 : 1;
            for (let k = 6; k < n * cut; k++) { const u = k / n; add(Math.cos(a) * l * u, Math.sin(a) * l * u - 12, r * (1.5 - 1.25 * u)); }
            add(Math.cos(a) * l, Math.sin(a) * l - 12, r * (0.8 + rng() * 0.5));
        }
        for (let i = 0; i < 4; i++) { const x = -15 + i * 9.5 + rng() * 4, l = 8 + rng() * rng() * 46, r = 1.7 + rng() * 1.3; for (let y = -8; y < l; y += 1.6) add(x + Math.sin(y * 0.12 + i) * 0.7, y, r * (1.25 - 0.55 * Math.max(0, y) / l)); add(x, l, r * 1.35); add(x, l - 2.4, r * 1.05); }
        const pass = (c, dx, dy, k, a) => { g.fillStyle = c; g.globalAlpha = a; g.beginPath(); P.forEach(p => { const r = p[2] * k - (k < 1 ? 0.7 : 0); if (r <= 0.15) return; g.moveTo(p[0] + dx + r, p[1] + dy); g.arc(p[0] + dx, p[1] + dy, r, 0, 7); }); g.fill(); g.globalAlpha = 1; };
        pass(this.C().shadow, 1.4, 2, 1.03, 0.2); pass(lo, 0, 0.3, 1, 1); pass(C.mid, -0.4, -0.6, 0.9, 1); pass(this.mix(C.mid, C.hi, 0.55), -1.6, -2.6, 0.62, 0.8);
        g.fillStyle = this.A(sp, 0.75); [[-7, -21, 5.5, 1.7, -0.5], [6, -17, 2.6, 1, -0.3], [-13, -11, 1.6, 0.9, -0.8]].forEach(q => { g.beginPath(); g.ellipse(q[0], q[1], q[2], q[3], q[4], 0, 7); g.fill(); });
    },

    // ================= МИКСЕР =================
    // Тот же рисунок, что в кастрюле (KitchenStirrers.beton), но холстами:
    // корпус и венчик в восьми поворотах, девятый — смазанный.
    BK: 4.4,
    tool() {
        return this.memo('tool', () => {
            const S = KitchenStirrers, T = S.beton, shot = (B, fn) => { const q = S.canvas(B, this.BK); fn(q.g); return q.c; };
            return { T, body: shot(T.box, g => T.draw.call(S, g)), pads: [0, 1, 2, 3, 4, 5, 6, 7, 'blur'].map(f => shot(T.paddle, g => T.blade.call(S, g, f, T.FR, f === 'blur'))) };
        });
    },
    // Миксер на холсте: начало координат — кончик венчика. cut — сколько
    // единиц снизу закрыто супом.
    drawTool(g, f, cut) {
        const Q = this.tool(), one = (c, B) => { const h = Math.min(B.h, -(cut || 0) - B.y); if (h > 0) g.drawImage(c, 0, 0, c.width, h * this.BK, B.x, B.y, B.w, h); };
        one(Q.pads[f], Q.T.paddle); one(Q.body, Q.T.box);
    },
    // Пламя подгазовки: язык вниз, складывается светом.
    jet() {
        return this.memo('jet', () => { const { c, g } = this.canvas({ x: -14, y: -4, w: 28, h: 64 }), J = PALETTE.kitchenPots.jet; [[13, 58, J.edge, 0.5], [9.5, 44, J.lo, 0.75], [6.5, 31, J[500], 0.9], [3.6, 19, J.core, 1]].forEach(([w, h, c1, a]) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, this.A(c1, a)); q.addColorStop(0.6, this.A(c1, a * 0.7)); q.addColorStop(1, this.A(c1, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(-w * 0.45, 0); g.bezierCurveTo(-w * 1.2, h * 0.4, -w * 0.3, h * 0.7, 0, h); g.bezierCurveTo(w * 0.3, h * 0.7, w * 1.2, h * 0.4, w * 0.45, 0); g.fill(); }); return c; });
    },

    // ================= ПРОГРЕВ =================
    // Исподволь, пока закипает: иначе первый же удар дёрнет кадр.
    warm(keys, C, bg) {
        clearTimeout(this._w);
        const W = KitchenWreckPaint, J = [() => this.tool(), () => this.soup(C()), () => { W.spark(); W.flare(); W.ring(); W.knob(); this.jet(); }];
        ['table', 'upper', 'tile'].forEach(m => J.push(() => W.chips(m)));
        ['smoke', 'lime', 'dust'].forEach(m => J.push(() => W.puffs(m)));
        keys.forEach(k => J.push(() => W.food(k)));
        Object.keys(this.PARTS).forEach(n => J.push(() => { if (bg()) this.bgShards(n, bg()); }));
        const step = () => { const j = J.shift(); if (!j) return; j(); this._w = setTimeout(step, 24); };
        this._w = setTimeout(step, 60);
    },
    drop() { clearTimeout(this._w); this.cache = {}; }
});

if (typeof window !== 'undefined') window.KitchenBetonPaint = KitchenBetonPaint;
