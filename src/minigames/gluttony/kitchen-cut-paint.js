// ================= КУХНЯ: НАРЕЗКА — РИСУНОК СРЕЗОВ =================
// План 35, п. 2.6. Продукт снаружи нарисован KitchenFoodPaint; здесь —
// то, что видно, когда его режут: мякоть среза (у каждого своя — мраморное
// мясо с жировой каймой, крахмальная картошка, морковь с сердцевиной,
// томат с камерами и семечками, кольцо чили с семенами...), ломтик с
// ребром кожуры и кусочки второй стадии.
//
// Три картинки на продукт, все — холстом, один раз:
//   end   — торец на самом продукте (круг, игра сплющивает его по месту);
//   slice — отвалившийся ломтик: лицо среза, ребро кожуры, тень под ним;
//   chunk — кусочек (три формы), верх — мякоть, бок — кожура.
// profile(key) — силуэт продукта по столбцам: где режет нож и какой
// высоты в этом месте торец. Берётся у самого рисунка, а не руками — так
// же, как подошва (KitchenFoodPaint.toSole).
const KitchenCutPaint = {
    K: 2.5,
    R: 20,                                   // радиус среза в рисунке
    END: { x: -22, y: -22, w: 44, h: 44 },
    SLICE: { x: -27, y: -20, w: 56, h: 46 },
    CHUNK: { x: -15, y: -13, w: 30, h: 28 },
    cache: {},
    prof: {},

    F() { return PALETTE.kitchenScene.food; },
    In() { return PALETTE.kitchenScene.inside; },
    A(h, a) { return KitchenRoomPaint.A(h, a); },
    mix(a, b, t) { return KitchenRoomPaint.mix(a, b, t); },
    type(key) { return (KITCHEN.ingredients[key] || {}).type === 'meat' ? 'meat' : key; },

    canvas(B) {
        const k = this.K, c = document.createElement('canvas');
        c.width = Math.round(B.w * k); c.height = Math.round(B.h * k);
        const g = c.getContext('2d');
        g.setTransform(k, 0, 0, k, -B.x * k, -B.y * k);
        g.lineJoin = 'round'; g.lineCap = 'round';
        return { c, g };
    },
    url(id, fn) {
        if (!this.cache[id]) this.cache[id] = KitchenFoodPaint.blob(fn().toDataURL());
        return this.cache[id];
    },
    // Разметка картинки: tf — transform, в единицах продукта.
    image(kind, key, v, tf) {
        const B = this[kind.toUpperCase()], id = kind + ':' + key + ':' + (v || 0);
        const href = this.url(id, () => kind === 'chunk' ? this.chunkRaw(key, v || 0) : this[kind + 'Canvas'](key, v || 0));
        return `<image href="${href}" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}"`
            + (tf ? ` transform="${tf}"` : '') + '/>';
    },

    // ---------- СИЛУЭТ ПО СТОЛБЦАМ ----------
    // Для каждой единицы по горизонтали — верх и низ плотного рисунка.
    // xL..xR — где продукт есть (столбец выше трёх единиц: хвостик
    // чили и черешок не в счёт).
    profile(key) {
        if (this.prof[key]) return this.prof[key];
        const c = KitchenFoodPaint.draw(key), K = KitchenFoodPaint.K, B = KitchenFoodPaint.BOX;
        const w = c.width, h = c.height, px = c.getContext('2d').getImageData(0, 0, w, h).data;
        const top = [], bot = [];
        for (let u = 0; u < B.w; u++) {
            const x = Math.min(w - 1, Math.round((u + 0.5) * K));
            let t = -1, b = -1;
            for (let y = 0; y < h; y++) if (px[(y * w + x) * 4 + 3] > 128) { if (t < 0) t = y; b = y; }
            top.push(t < 0 ? 0 : B.y + t / K); bot.push(b < 0 ? 0 : B.y + b / K);
        }
        let xL = 0, xR = B.w - 1;
        while (xL < B.w - 1 && bot[xL] - top[xL] < 3) xL++;
        while (xR > 0 && bot[xR] - top[xR] < 3) xR--;
        const col = x => { const u = Math.max(0, Math.min(B.w - 1, Math.round(x - B.x))); return { t: top[u], b: bot[u] }; };
        return (this.prof[key] = { xL: B.x + xL, xR: B.x + xR + 1, col });
    },

    // ---------- ЦВЕТА ----------
    // skin — кожура по краю среза, side — бок ломтика и кусочка.
    skin(key) {
        const F = this.F(), t = this.type(key);
        if (t === 'meat') return F.meat[1];
        if (t === 'block') return this.In().shadow;
        return (F[t] || F.potato)[1];
    },
    side(key) {
        const F = this.F(), t = this.type(key);
        if (t === 'meat') return F.meat[2];
        if (t === 'block') return F.block[2];
        return (F[t] || F.potato)[2];
    },
    // Цвета брызг: [капли, крошка] — что летит из-под ножа.
    spray(key) {
        const F = this.F(), In = this.In(), t = this.type(key);
        return {
            meat:   { drop: [F.meat[4], F.meat[3]], bit: [F.fat[1]] },
            potato: { drop: [F.fat[2]], bit: [F.potato[5], F.potato[4]] },
            carrot: { drop: [F.carrot[4]], bit: [F.carrot[3], F.carrot[5]] },
            tomato: { drop: [F.tomato[3], F.tomato[4]], bit: [F.potato[5]] },
            berry:  { drop: [F.berry[3], F.berry[2]], bit: [F.berry[4]] },
            herb:   { drop: [], bit: [F.herb[3], F.herb[4], F.herb[2]], leaf: true },
            pepper: { drop: [F.pepper[3]], bit: [F.fat[1], F.potato[5]] },
            block:  { drop: [], bit: [In.frost, PALETTE.kitchenRoom.cool], ice: true }
        }[t] || { drop: [F.potato[4]], bit: [F.potato[5]] };
    },

    // ---------- МЯКОТЬ СРЕЗА ----------
    // Круг радиуса r вокруг нуля. seed разводит соседние ломтики: у
    // каждого свой мрамор и свои семечки.
    inner(g, key, r, seed) {
        const F = this.F(), In = this.In(), t = this.type(key), rng = KitchenRoomPaint.rng(seed + 3);
        const disc = (rr, fill, x, y) => { g.fillStyle = fill; g.beginPath(); g.arc(x || 0, y || 0, rr, 0, 7); g.fill(); };
        const rad = (stops, rr) => {
            const gr = g.createRadialGradient(-rr * 0.3, -rr * 0.35, rr * 0.05, 0, 0, rr);
            stops.forEach(s => gr.addColorStop(s[0], s[1]));
            return gr;
        };
        const ring = (rr, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.arc(0, 0, rr, 0, 7); g.stroke(); };
        if (t === 'meat') {
            const M = F.meat, FT = F.fat;
            disc(r, rad([[0, M[5]], [0.35, M[4]], [1, M[3]]], r));
            // Жировая кайма — дуга по краю, у каждого ломтика с своей стороны.
            const a0 = rng() * 6.28;
            g.strokeStyle = FT[1]; g.lineWidth = r * 0.2;
            g.beginPath(); g.arc(0, 0, r * 0.88, a0, a0 + 1.6 + rng()); g.stroke();
            // Мрамор: тонкие извилистые прожилки.
            g.strokeStyle = this.A(FT[1], 0.6);
            for (let i = 0; i < 5; i++) {
                const y = (rng() - 0.5) * r * 1.4, x = (rng() - 0.5) * r;
                g.lineWidth = r * (0.03 + rng() * 0.05);
                g.beginPath(); g.moveTo(x - r * 0.5, y);
                g.quadraticCurveTo(x, y + (rng() - 0.5) * r * 0.5, x + r * 0.5, y + (rng() - 0.5) * r * 0.3); g.stroke();
            }
        } else if (t === 'potato') {
            const P = F.potato;
            disc(r, rad([[0, P[5]], [0.6, this.mix(P[5], P[4], 0.4)], [1, P[4]]], r));
            // Сосудистое кольцо — бледная линия под кожурой.
            ring(r * 0.8, this.A(P[3], 0.35), r * 0.05);
            for (let i = 0; i < 9; i++) {
                const a = rng() * 6.28, d = rng() * r * 0.7;
                disc(r * (0.03 + rng() * 0.04), this.A(P[3], 0.4), Math.cos(a) * d, Math.sin(a) * d);
            }
        } else if (t === 'carrot') {
            const C = F.carrot;
            disc(r, rad([[0, C[4]], [0.7, C[3]], [1, C[2]]], r));
            ring(r * 0.55, this.A(C[2], 0.55), r * 0.07);
            const core = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.5);
            core.addColorStop(0, C[5]); core.addColorStop(1, C[4]);
            disc(r * 0.5, core);
            // Лучи сердцевины.
            g.strokeStyle = this.A(C[5], 0.45); g.lineWidth = r * 0.03;
            for (let i = 0; i < 10; i++) {
                const a = i / 10 * 6.28 + rng() * 0.3;
                g.beginPath(); g.moveTo(Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12);
                g.lineTo(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48); g.stroke();
            }
        } else if (t === 'tomato') {
            const T = F.tomato;
            disc(r, rad([[0, T[4]], [0.5, T[3]], [1, T[2]]], r));
            // Камеры с желе и семечками, между ними — перегородки цвета стенки.
            const n = 3 + (seed % 2), a0 = rng() * 6.28;
            for (let k = 0; k < n; k++) {
                const a = a0 + k / n * 6.28, cx = Math.cos(a) * r * 0.48, cy = Math.sin(a) * r * 0.48;
                g.save(); g.translate(cx, cy); g.rotate(a);
                g.fillStyle = this.A(this.mix(T[5], T[4], 0.35), 0.92);
                g.beginPath(); g.ellipse(0, 0, r * 0.3, r * 0.24, 0, 0, 7); g.fill();
                g.fillStyle = F.potato[5];
                for (let s = 0; s < 3; s++) {
                    g.beginPath(); g.ellipse(-r * 0.12 + s * r * 0.12, (rng() - 0.5) * r * 0.16, r * 0.065, r * 0.04, rng(), 0, 7); g.fill();
                }
                g.restore();
            }
            disc(r * 0.17, T[4]);
        } else if (t === 'berry') {
            const B = F.berry;
            disc(r, rad([[0, B[5]], [0.55, B[4]], [1, B[3]]], r));
            for (let i = 0; i < 6; i++) {
                const a = i / 6 * 6.28 + rng() * 0.4;
                disc(r * 0.06, this.A(B[2], 0.7), Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
            }
        } else if (t === 'herb') {
            const H = F.herb;
            disc(r, rad([[0, H[5]], [0.5, H[4]], [1, H[2]]], r));
            disc(r * 0.25, H[1]);
        } else if (t === 'pepper') {
            const P = F.pepper;
            disc(r, rad([[0, P[4]], [1, P[2]]], r));
            // Полость: тёмная внутри стенки, на перегородках — семена.
            const cav = g.createRadialGradient(0, -r * 0.1, 0, 0, 0, r * 0.72);
            cav.addColorStop(0, this.A(F.fat[1], 0.55)); cav.addColorStop(1, P[1]);
            disc(r * 0.72, cav);
            g.fillStyle = F.fat[1];
            for (let i = 0; i < 7; i++) {
                const a = rng() * 6.28, d = r * (0.1 + rng() * 0.3);
                g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, r * 0.1, r * 0.065, a, 0, 7); g.fill();
            }
        } else {                                    // пищеблок: лёд и кирпич в нём
            const Bk = F.block;
            g.fillStyle = rad([[0, In.frost], [1, this.mix(In.frost, In.shelfEdge, 0.5)]], r);
            g.fillRect(-r, -r, r * 2, r * 2);
            const s = r * 0.58;
            g.fillStyle = rad([[0, Bk[4]], [1, Bk[2]]], s);
            g.beginPath(); g.rect(-s * 0.9, -s * 0.7, s * 1.8, s * 1.4); g.fill();
            g.strokeStyle = this.A(In.shadow, 0.45); g.lineWidth = r * 0.04;
            for (let i = 0; i < 3; i++) {
                const a = rng() * 6.28;
                g.beginPath(); g.moveTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
                g.lineTo(Math.cos(a + 0.5) * r * 0.4, Math.sin(a + 0.5) * r * 0.4); g.stroke();
            }
        }
    },

    FP() { return KitchenFoodPaint; },

    // Мокрая мякоть — приёмами продуктов (kitchen-food-kit.js): фактура,
    // блик окна с ядром, край гуще с теневой стороны. Первая версия —
    // мутное белое пятно и ровная обводка — была того самого уровня
    // «шара света», от которого ушли продукты (traps, п. 187).
    finish(g, path, r, seed) {
        const F = this.FP();
        F.texture(g, path, 3, 200 + (seed || 0), 0.22, 'soft-light');
        F.spec(g, -r * 0.38, -r * 0.42, r * 0.2, r * 0.08, -0.5, 0.75);
        F.spec(g, -r * 0.1, -r * 0.5, r * 0.07, r * 0.035, -0.3, 0.6);
        F.edge(g, path, 0.6, 1.1, [-r, -r, r, r]);
    },
    // Ребро толщиной с ломтик или бок кусочка: кожура, внизу в тени.
    rind(g, path, key, r) {
        const F = this.FP();
        g.fillStyle = this.side(key); g.fill(path);
        F.crescent(g, path, -r * 0.12, -r * 0.2, r * 0.12, this.skin(key), 0.8);
        F.edge(g, path, 0.7, 1.2, [-r, -r, r, r]);
    },
    // Есть ли у продукта торец: у зелени режется пучок листьев, круглого
    // среза у него нет.
    hasEnd(key) { return this.type(key) !== 'herb'; },
    // Срез кирпича — прямоугольник: круглые ломтики льда читались монетами.
    face(key, x, y, r, ry) {
        const p = new Path2D();
        if (this.type(key) !== 'block') { p.ellipse(x, y, r, ry, 0, 0, 7); return p; }
        const k = 3;
        p.moveTo(x - r + k, y - ry); p.lineTo(x + r - k, y - ry); p.quadraticCurveTo(x + r, y - ry, x + r, y - ry + k);
        p.lineTo(x + r, y + ry - k); p.quadraticCurveTo(x + r, y + ry, x + r - k, y + ry);
        p.lineTo(x - r + k, y + ry); p.quadraticCurveTo(x - r, y + ry, x - r, y + ry - k);
        p.lineTo(x - r, y - ry + k); p.quadraticCurveTo(x - r, y - ry, x - r + k, y - ry);
        p.closePath();
        return p;
    },

    // Мягкая тень на доске под лежащим кусочком.
    shade(g, x, y, r, k) {
        const sh = g.createRadialGradient(0, 0, 0, 0, 0, r);
        sh.addColorStop(0, this.A(this.In().shadow, 0.45)); sh.addColorStop(1, this.A(this.In().shadow, 0));
        g.save(); g.translate(x, y); g.scale(1, k); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore();
    },

    // ---------- ТОРЕЦ НА ПРОДУКТЕ ----------
    endCanvas(key) {
        const { c, g } = this.canvas(this.END), r = this.R;
        const p = this.face(key, 0, 0, r, r);
        g.save(); g.clip(p); this.inner(g, key, r, 1); g.restore();
        g.strokeStyle = this.skin(key); g.lineWidth = 2.6; g.stroke(p);
        this.finish(g, p, r, 1);
        return c;
    },

    // ---------- ЛОМТИК ----------
    // Лежит, привалившись к соседу: лицо среза к камере, снизу-справа
    // ребро толщиной с ломтик (кожура), под ним мягкая тень на доске.
    // Зелень вместо ломтика — пучок листьев (круглый зелёный срез
    // читался огурцом).
    sliceCanvas(key, v) {
        const { c, g } = this.canvas(this.SLICE), r = this.R, F = this.FP();
        this.shade(g, 5, 17, 25, 0.3);
        if (this.type(key) === 'herb') {
            const rng = KitchenRoomPaint.rng(60 + v * 7);
            this.FP().stroke(g, [[-14, 8], [0, 4], [14, -2]], 2, this.F().stem[1]);
            [[-6, 8, -2.4, 22, 16, true], [2, 4, -0.5, 24, 17, false], [-4, 8, 0.8, 21, 15, false]].forEach((l, i) =>
                F.basilLeaf(g, l[0], l[1], l[2] + (rng() - 0.5) * 0.4, l[3], l[4], l[5], 150 + v * 5 + i));
            return c;
        }
        const face = this.face(key, 0, 0, r, r * 0.9);
        const edge = this.face(key, 4, 3, r, r * 0.9);
        this.rind(g, edge, key, r);
        g.save(); g.clip(face); g.scale(1, 0.9); this.inner(g, key, r, 11 + v * 7); g.restore();
        g.strokeStyle = this.skin(key); g.lineWidth = 2.2; g.stroke(face);
        this.finish(g, face, r, 11 + v);
        return c;
    },

    // ---------- КУСОЧЕК ----------
    // Кубик в три четверти: верх — мякоть, бок — кожура. Зелень режется не
    // кубиками, а листочками.
    chunkCanvas(key, v) {
        const { c, g } = this.canvas(this.CHUNK), r = 10, rng = KitchenRoomPaint.rng(40 + v * 13), F = this.FP();
        this.shade(g, 1, 8, 13, 0.35);
        if (this.type(key) === 'herb') {
            F.basilLeaf(g, -6, 2, -0.4 + v * 0.7, 11, 8, v === 1, 170 + v);
            F.basilLeaf(g, 1, 0, 2.4 - v * 0.5, 9, 7, false, 175 + v);
            return c;
        }
        // Верхняя грань — неровный пятиугольник, бок — он же ниже.
        const pts = [];
        for (let k = 0; k < 5; k++) {
            const a = k / 5 * 6.28 + rng() * 0.5;
            pts.push([Math.cos(a) * r * (0.75 + rng() * 0.3), Math.sin(a) * r * 0.62 * (0.75 + rng() * 0.3) - 2]);
        }
        const top = F.smooth(pts);
        const low = F.smooth(pts.map(p => [p[0] + 1, p[1] + 5]));
        this.rind(g, low, key, r);
        g.save(); g.clip(top); g.translate(0, -2); this.inner(g, key, r * 1.3, 30 + v); g.restore();
        F.crescent(g, top, -2.5, -2.5, 2.5, this.skin(key), 0.45);
        this.finish(g, top, r, 30 + v);
        return c;
    },

    // ---------- ГОРКА ----------
    // Финал нарезки (п. 2.7): нож сгрёб кусочки в горку. Горка — те же
    // кусочки (chunk), уложенные куполом: верхние и задние раньше, нижние
    // передние поверх, под каждым — тень холста (щели между кусками тёмные).
    // Купол целиком темнеет книзу и вправо, сверху-слева тёплый свет и
    // мокрые блики на верхних кусках. Кусочки поверх ровного купола, а не
    // купол с нарисованной фактурой: так горка из тех же кусков, что лежали
    // на доске, и читается сгребённой, а не новой вещью.
    // Начало координат — середина основания горки. keys — 'pork' или
    // 'pork+tomato' (смешанная горка).
    HEAP: { x: -76, y: -70, w: 152, h: 86 },
    // Кусочек для горки — с тенью, запечённой один раз. Тень холста на
    // каждом из шестидесяти кусков стоила 40–60 мс на горку (размытие —
    // дорогая операция), запечённая — пара миллисекунд.
    CHUNK_S: { x: -18, y: -16, w: 36, h: 36 },
    // Холст кусочка держим: из него же печётся горка, а рисовать кусочек
    // заново — до 20 мс на продукт (у зелени — листья).
    chunkRaw(key, v) {
        const id = key + ':' + v;
        this.raw = this.raw || {};
        return this.raw[id] || (this.raw[id] = this.chunkCanvas(key, v));
    },
    chunkC(key, v) {
        const id = key + ':' + v;
        this.chunkCache = this.chunkCache || {};
        if (this.chunkCache[id]) return this.chunkCache[id];
        const B = this.CHUNK, K = this.K, { c, g } = this.canvas(this.CHUNK_S);
        g.shadowColor = this.A(this.In().shadow, 0.55); g.shadowBlur = 4 * K;
        g.shadowOffsetX = 1.2 * K; g.shadowOffsetY = 2.5 * K;
        g.drawImage(this.chunkRaw(key, v), B.x, B.y, B.w, B.h);
        return (this.chunkCache[id] = c);
    },
    heapCanvas(keys, v) {
        const ks = String(keys).split('+'), F = this.FP(), In = this.In(), K = this.K, B = this.HEAP;
        const { c, g } = this.canvas(B), rng = KitchenRoomPaint.rng(91 + v * 17);
        // Купол выше прежнего (42 → 52): плоская горка на доске читалась
        // лепёшкой, «супер крошечной» (игрок). Шире не стала — на доске
        // соседние горки слипались бы.
        const W = 56, H = 52, pr = 6, CB = this.CHUNK_S;
        // Тень горки на доске: шире основания, сдвинута от окна.
        const sh = g.createRadialGradient(0, 0, 0, 0, 0, W + 12);
        sh.addColorStop(0, this.A(In.shadow, 0.55)); sh.addColorStop(0.55, this.A(In.shadow, 0.25)); sh.addColorStop(1, this.A(In.shadow, 0));
        g.save(); g.translate(5, 2); g.scale(1, 0.24); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, W + 12, 0, 7); g.fill(); g.restore();
        const top = u => -H * Math.pow(Math.max(0, 1 - u * u), 0.7);
        // Тело горки — тёмная мякоть под кусками: щели между ними читаются
        // глубиной, а не доской. Первая версия без тела, кусками вразброс,
        // вышла пустой аркой — плотным был только гребень.
        // Тело уже кусков со всех сторон: торчащее из-под них, оно читалось
        // плоской подставкой с углами.
        const body = new Path2D();
        for (let i = 0; i <= 24; i++) {
            const u = -0.9 + i * 0.075, y = Math.min(-pr * 0.6, top(u) + pr * 1.5);
            if (i) body.lineTo(u * W, y); else body.moveTo(u * W, y);
        }
        body.quadraticCurveTo(0, -pr * 0.2, -0.9 * W, -pr * 0.6); body.closePath();
        const dark = this.mix(this.side(ks[0]), In.shadow, 0.3);
        // Куски — рядами с разбежкой и дрожью: ряд через 4 единицы, кусок
        // через 7.5 — купол закрыт сплошь с одним слоем, без россыпи дыр.
        const pts = [];
        for (let y = -H + pr * 0.7, row = 0; y < -pr * 0.3; y += 4.3, row++) {
            for (let x = -W + (row % 2 ? 4 : 0); x <= W; x += 8) {
                const px = x + (rng() - 0.5) * 3, py = y + (rng() - 0.5) * 2.4;
                if (py < top(px / W) + pr * 0.6) continue;
                pts.push({ x: px, y: py });
            }
        }
        pts.forEach(p => { p.k = ks[Math.floor(rng() * ks.length)]; p.v = Math.floor(rng() * 3); p.s = pr * (0.8 + rng() * 0.45) / 10; p.r = (rng() - 0.5) * 1.4; });
        pts.sort((a, b) => a.y - b.y);
        const L = this.canvas(B), lg = L.g;
        lg.fillStyle = dark; lg.fill(body);
        const piece = (cx, p) => {
            cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(p.s, p.s);
            cx.drawImage(this.chunkC(p.k, p.v), CB.x, CB.y, CB.w, CB.h); cx.restore();
        };
        pts.forEach(p => piece(lg, p));
        // Свет купола — только по кускам (source-atop).
        lg.globalCompositeOperation = 'source-atop';
        const dk = lg.createRadialGradient(-W * 0.4, -H * 1.05, 2, -W * 0.18, -H * 0.5, W * 1.1);
        dk.addColorStop(0, this.A(In.shadow, 0)); dk.addColorStop(0.45, this.A(In.shadow, 0.08)); dk.addColorStop(1, this.A(In.shadow, 0.58));
        lg.fillStyle = dk; lg.fillRect(B.x, B.y, B.w, B.h);
        const ao = lg.createLinearGradient(0, -9, 0, 5);
        ao.addColorStop(0, this.A(In.shadow, 0)); ao.addColorStop(1, this.A(In.shadow, 0.4));
        lg.fillStyle = ao; lg.fillRect(B.x, B.y, B.w, B.h);
        const lt = lg.createRadialGradient(-W * 0.28, -H * 0.85, 0, -W * 0.28, -H * 0.85, W * 0.7);
        lt.addColorStop(0, this.A(this.F().spec, 0.42)); lt.addColorStop(1, this.A(this.F().spec, 0));
        lg.fillStyle = lt; lg.fillRect(B.x, B.y, B.w, B.h);
        g.drawImage(L.c, B.x, B.y, B.w, B.h);
        // Мокрые блики — на верхних кусках со стороны окна.
        const wet = ks[0] === 'herb' ? 0.5 : ks[0] === 'block' ? 0.95 : 0.8;
        pts.filter(p => p.x < W * 0.4 && p.y < top(p.x / W) + pr * 2.4).slice(0, 9).forEach((p, i) =>
            F.spec(g, p.x - 1.5, p.y - 2.2, 2 + (i % 3) * 0.5, 0.9, -0.5, wet * (i < 5 ? 1 : 0.6)));
        // Отбившиеся крошки у подножия.
        [[-1.04, 0.5], [0.3, 5], [1.06, 1.5]].forEach((q, i) =>
            piece(g, { x: q[0] * W + (rng() - 0.5) * 4, y: q[1] + rng() * 1.5, s: 0.3 + rng() * 0.1, r: rng() * 6, k: ks[i % ks.length], v: i % 3 }));
        return c;
    },

    // Прогрев: картинки срезов того, что лежит на доске, — пока камера едет
    // к столу, чтобы первый удар не ждал рисования.
    // Срезы — сразу (первый удар вот-вот), горки — по одной за тик: горка
    // стоит 20–50 мс, три подряд — заметная заминка ножа под пальцем.
    warm(keys) {
        keys.forEach(k => {
            this.profile(k);
            this.image('end', k); this.image('slice', k, 0); this.image('slice', k, 1);
            [0, 1, 2].forEach(v => this.image('chunk', k, v));
        });
        keys.forEach((k, i) => setTimeout(() => this.image('heap', k, i % 3), 250 + i * 120));
    }
};

if (typeof window !== 'undefined') window.KitchenCutPaint = KitchenCutPaint;
