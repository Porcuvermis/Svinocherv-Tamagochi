// ================= КУХНЯ: ПРОДУКТЫ — РИСУНОК ХОЛСТОМ =================
// Продукты тем же языком, что вся новая кухня (KitchenRoomPaint): мягкий
// объём перепадом, свет слева сверху (там лампа холодильника и окно),
// отражённый свет снизу, тонкий тёплый контур. Рисуются в холст один раз
// и идут в svg игры картинкой (<image>), как кастрюля и бутыли.
//
// ---------- ПОЧЕМУ НЕ SVG, КАК РАНЬШЕ ----------
// Старые продукты — плоский вектор с одной радиальной заливкой: на полке
// нового холодильника они читались наклейками рядом с нарисованными
// стенками и стеклом (план 35, п. 1.2). В холсте доступны вещи, ради
// которых всё и затевалось: толщина куска мяса боком, отражённый свет,
// влажный блик, крапинки на картошке, глянцевая полоса вдоль чили.
//
// ---------- КООРДИНАТЫ ----------
// Единицы — те же, что у старых svg-продуктов: середина в нуле, подошва на
// y = SOLE. Поэтому гнёзда на полках и доске, масштабы и зоны захвата
// остались прежними — сменилась только картинка.
//
// ---------- КОГДА РИСУЕТСЯ ----------
// prepare() при входе в кухню раскладывает рисование по одному продукту на
// тик: девять картинок и девять силуэтов подряд — это 150–250 мс основного
// потока, и на открытии холодильника они дёрнули бы переезд камеры. Если
// продукт понадобился раньше — рисуется сразу.
const KitchenFoodPaint = {
    // Точек холста на единицу рисунка. Крупнее всего продукт в руке:
    // 0.52 · GRAB_ZOOM 2 · ITEM 0.78 ≈ 0.8 точки стейджа на единицу, на
    // экране ×3 — 2.4. Больше — лишние точки в каждой отрисовке svg.
    K: 2.6,
    BOX: { x: -72, y: -76, w: 144, h: 122 },  // общий для всех: проще ставить
    SOLE: 34,
    KEYS: ['pork', 'rib', 'potato', 'carrot', 'tomato', 'berry', 'herb', 'pepper', 'block'],
    cache: {},

    F() { return PALETTE.kitchenScene.food; },
    C() { return PALETTE.kitchenRoom; },
    A(hex, a) { return KitchenRoomPaint.A(hex, a); },
    mix(a, b, t) { return KitchenRoomPaint.mix(a, b, t); },

    canvas() {
        const B = this.BOX, K = this.K, c = document.createElement('canvas');
        c.width = Math.round(B.w * K);
        c.height = Math.round(B.h * K);
        const g = c.getContext('2d');
        g.setTransform(K, 0, 0, K, -B.x * K, -B.y * K);
        g.lineJoin = 'round';
        g.lineCap = 'round';
        return { c, g };
    },

    // Картинка продукта (ghost — инеевый силуэт) для svg, в единицах продукта.
    image(key, ghost) {
        const B = this.BOX;
        return `<image href="${this.url(key, ghost)}" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}"/>`;
    },

    // Адрес картинки — короткий blob:, а не data: на сотню килобайт. Те же
    // продукты висят на грядках сада (garden-art-plant.js), а сад
    // пересобирает разметку раз в секунду: строка в 150 КБ на каждый плод
    // разбиралась бы парсером каждую секунду.
    url(key, ghost) {
        const id = (ghost ? '~' : '') + key;
        if (!this.cache[id]) this.cache[id] = this.blob((ghost ? this.ghostCanvas(key) : this.draw(key)).toDataURL());
        return this.cache[id];
    },
    blob(data) {
        try {
            const bin = atob(data.slice(data.indexOf(',') + 1)), n = bin.length, a = new Uint8Array(n);
            for (let i = 0; i < n; i++) a[i] = bin.charCodeAt(i);
            return URL.createObjectURL(new Blob([a], { type: 'image/png' }));
        } catch (e) { return data; }
    },

    prepare() {
        if (this._prep) return;
        this._prep = true;
        const queue = [];
        this.KEYS.forEach(k => { queue.push([k, false]); });
        this.KEYS.forEach(k => { queue.push([k, true]); });
        const tick = () => {
            const job = queue.shift();
            if (!job) return;
            this.url(job[0], job[1]);
            setTimeout(tick, 30);
        };
        setTimeout(tick, 400);
    },

    draw(key) {
        const { c, g } = this.canvas();
        const fn = this[key] || this.potato;
        g.save(); fn.call(this, g); g.restore();
        return this.toSole(c);
    },

    // Подошва — по самому рисунку: нижний плотный ряд точек встаёт на SOLE.
    // Рисовать каждый продукт ровно в линию руками не вышло: у мяса низ —
    // бок куска, у чили — изгиб, и разброс по audit-food был 11 при
    // допуске 5 (продукты на доске стояли кто в воздухе, кто в доске).
    toSole(c) {
        const w = c.width, h = c.height, px = c.getContext('2d').getImageData(0, 0, w, h).data;
        let low = -1;
        for (let y = h - 1; y >= 0 && low < 0; y--) {
            let n = 0;
            for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 160) n++;
            if (n >= 3) low = y;
        }
        const dy = Math.round((this.SOLE - this.BOX.y) * this.K) - low;
        if (low < 0 || Math.abs(dy) < 1) return c;
        const out = document.createElement('canvas');
        out.width = w; out.height = h;
        out.getContext('2d').drawImage(c, 0, dy);
        return out;
    },

    // ---------- ИНЕЕВЫЙ СИЛУЭТ ----------
    // Взятый продукт оставляет на стекле отпечаток в инее: силуэт той же
    // формы, морозно-белый, с тёмной кромкой снизу-справа — вдавлен, а не
    // нарисован. Форма берётся у самого рисунка (source-in), поэтому
    // силуэт не расходится с продуктом ни на точку.
    ghostCanvas(key) {
        const C = this.C(), food = this.draw(key);
        const tint = (fill) => {
            const t = this.canvas();
            t.g.setTransform(1, 0, 0, 1, 0, 0);
            t.g.drawImage(food, 0, 0);
            t.g.globalCompositeOperation = 'source-in';
            t.g.fillStyle = fill;
            t.g.fillRect(0, 0, t.c.width, t.c.height);
            return t.c;
        };
        const out = this.canvas(), g = out.g, K = this.K, B = this.BOX;
        const edge = tint(this.A(PALETTE.kitchenScene.inside.shelfEdge, 0.8));
        const fr = this.canvas().g.createLinearGradient(0, 0, 0, out.c.height);
        fr.addColorStop(0, C.frame.hi);
        fr.addColorStop(1, C.cool);
        const body = tint(fr);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(edge, 1.4 * K, 1.8 * K);
        g.drawImage(body, 0, 0);
        // Крупинки инея поверх силуэта.
        g.setTransform(K, 0, 0, K, -B.x * K, -B.y * K);
        g.globalCompositeOperation = 'source-atop';
        const r = KitchenRoomPaint.rng(key.length * 7 + 3);
        for (let i = 0; i < 90; i++) {
            g.fillStyle = this.A(C.frame.hi, 0.4 + r() * 0.6);
            g.beginPath(); g.arc(B.x + r() * B.w, B.y + r() * B.h, 0.3 + r() * 0.9, 0, 7); g.fill();
        }
        g.fillStyle = this.lin(g, 0, -40, 0, this.SOLE, [[0, this.A(C.frame.hi, 0)], [1, this.A(PALETTE.kitchenScene.inside.shelfEdge, 0.3)]]);
        g.fillRect(B.x, B.y, B.w, B.h);
        return out.c;
    },

    // ---------- ПРИЁМЫ ----------
    // Тело: радиальный перепад от света слева сверху к тени справа снизу.
    // ramp — ступени палитры от тёмной к светлой.
    body(g, path, ramp, cx, cy, r) {
        const gr = g.createRadialGradient(cx - r * 0.38, cy - r * 0.45, r * 0.05, cx, cy, r * 1.3);
        gr.addColorStop(0, ramp[5]);
        gr.addColorStop(0.22, ramp[4]);
        gr.addColorStop(0.5, ramp[3]);
        gr.addColorStop(0.78, ramp[2]);
        gr.addColorStop(1, ramp[1]);
        g.fillStyle = gr;
        g.fill(path);
    },
    lin(g, x0, y0, x1, y1, stops) {
        const gr = g.createLinearGradient(x0, y0, x1, y1);
        stops.forEach(s => gr.addColorStop(s[0], s[1]));
        return gr;
    },
    // Внутренняя тень по краю: форма скругляется к краю, а не обрывается.
    rim(g, path, dark, w, a) {
        g.save(); g.clip(path);
        g.strokeStyle = this.A(dark, a); g.lineWidth = w; g.stroke(path);
        g.restore();
    },
    // Отражённый свет: снизу-справа от полки или доски.
    bounce(g, path, color, x, y, r, a) {
        g.save(); g.clip(path);
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, this.A(color, a));
        gr.addColorStop(1, this.A(color, 0));
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
        g.restore();
    },
    // Блик: мягкое белое пятно (rot — наклон, радианы).
    gloss(g, x, y, rx, ry, rot, a) {
        g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        gr.addColorStop(0, this.A(this.F().spec, a));
        gr.addColorStop(0.55, this.A(this.F().spec, a * 0.35));
        gr.addColorStop(1, this.A(this.F().spec, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill();
        g.restore();
    },
    // Тонкий тёплый контур — та же «рисованность», что у стен и мебели.
    line(g, path, a) {
        g.strokeStyle = this.A(this.C().shadow, a == null ? 0.34 : a);
        g.lineWidth = 1.1;
        g.stroke(path);
    },
    dots(g, path, n, color, r0, r1, a, seed, box) {
        const r = KitchenRoomPaint.rng(seed), b = box || [-50, -40, 100, 80];
        g.save(); g.clip(path);
        for (let i = 0; i < n; i++) {
            g.fillStyle = this.A(color, a * (0.5 + r() * 0.5));
            g.beginPath(); g.arc(b[0] + r() * b[2], b[1] + r() * b[3], r0 + r() * (r1 - r0), 0, 7); g.fill();
        }
        g.restore();
    },
    // Замкнутая кривая по точкам (сглаженная через середины отрезков).
    smooth(pts) {
        const p = new Path2D(), n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const s = m(pts[n - 1], pts[0]);
        p.moveTo(s[0], s[1]);
        for (let i = 0; i < n; i++) { const q = m(pts[i], pts[(i + 1) % n]); p.quadraticCurveTo(pts[i][0], pts[i][1], q[0], q[1]); }
        p.closePath();
        return p;
    },
    // Комок: эллипс с бугорками (картошка, кусок мяса).
    lump(cx, cy, rx, ry, waves) {
        const pts = [];
        for (let i = 0; i < 28; i++) {
            const t = i / 28 * Math.PI * 2;
            let k = 1;
            waves.forEach(w => { k += w[0] * Math.sin(w[1] * t + w[2]); });
            pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
        }
        return this.smooth(pts);
    },
    // Трубка вдоль хребта (морковь, чили): spine(t) → [x, y], ширина w(t).
    tube(spine, w, n) {
        const L = [], Rr = [], N = n || 24;
        for (let i = 0; i <= N; i++) {
            const t = i / N, p = spine(t), q = spine(Math.min(1, t + 0.01)), o = spine(Math.max(0, t - 0.01));
            const dx = q[0] - o[0], dy = q[1] - o[1], len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len, ny = dx / len, h = w(t) / 2;
            L.push([p[0] + nx * h, p[1] + ny * h]);
            Rr.push([p[0] - nx * h, p[1] - ny * h]);
        }
        return this.smooth(L.concat(Rr.reverse()));
    },

    // ---------- МЯСО ----------
    // Кусок толщиной: бок темнее и виден снизу, верх — срез с прожилками и
    // жировой каймой. Влажный блик — несколько мелких пятен, а не одно.
    pork(g) {
        const F = this.F(), M = F.meat, FT = F.fat;
        const top = this.lump(4, -6, 50, 33, [[0.06, 2, 0.6], [0.04, 3, 2.1], [0.025, 5, 0.3]]);
        // Бок: тот же контур ниже на толщину куска.
        g.save(); g.translate(0, 9);
        g.fillStyle = this.lin(g, 0, -20, 0, 30, [[0, M[2]], [1, M[0]]]);
        g.fill(top);
        this.line(g, top, 0.4);
        g.restore();
        // Жир на боку снизу слева.
        g.save(); g.translate(0, 9); g.clip(top);
        g.fillStyle = this.lin(g, -50, 0, 10, 30, [[0, FT[1]], [1, this.A(FT[0], 0)]]);
        g.fillRect(-60, 0, 70, 40);
        g.restore();
        // Верх.
        this.body(g, top, M, 4, -8, 52);
        // Жировая кайма вдоль нижнего левого края среза.
        g.save(); g.clip(top);
        const fat = new Path2D('M16 30 Q-44 34 -48 -14 Q-40 17 16 25 Z');
        g.fillStyle = this.lin(g, -44, -10, 10, 30, [[0, FT[2]], [0.6, FT[1]], [1, FT[0]]]);
        g.fill(fat);
        // Прожилки: тонкие сужающиеся мазки вдоль волокна.
        g.strokeStyle = this.A(M[5], 0.55);
        [[-32, -24, 0, -32, 26, -18, 2.4], [-36, -6, 2, -16, 34, 4, 2], [-20, 10, 10, 2, 34, 16, 1.6], [6, -32, 26, -32, 40, -14, 1.4]].forEach(s => {
            g.lineWidth = s[6]; g.beginPath(); g.moveTo(s[0], s[1]); g.quadraticCurveTo(s[2], s[3], s[4], s[5]); g.stroke();
        });
        g.restore();
        this.rim(g, top, M[0], 7, 0.35);
        this.bounce(g, top, M[4], 30, 22, 26, 0.28);
        [[-18, -24, 7, 3, -0.5, 0.75], [-4, -30, 4, 2, -0.3, 0.7], [-28, -12, 3, 2, -0.8, 0.6], [12, -26, 3, 1.6, 0, 0.5]].forEach(s => this.gloss(g, s[0], s[1], s[2], s[3], s[4], s[5]));
        this.line(g, top);
    },

    // Кусок на кости: та же мякоть, из неё торчит кость с двумя шишками.
    rib(g) {
        const F = this.F(), M = F.meat, FT = F.fat;
        // Кость — под мякотью.
        g.save();
        g.translate(30, -16); g.rotate(-0.55);
        const shaft = new Path2D('M-4 -5 L30 -4 L30 4 L-4 5 Z');
        g.fillStyle = this.lin(g, 0, -5, 0, 5, [[0, FT[2]], [0.5, FT[1]], [1, FT[0]]]);
        g.fill(shaft); this.line(g, shaft, 0.3);
        [[33, -6], [33, 6]].forEach(([x, y]) => {
            const k = new Path2D(); k.arc(x, y, 7, 0, 7);
            this.body(g, k, [FT[0], FT[0], FT[0], FT[1], FT[2], FT[2]], x, y, 7);
            this.line(g, k, 0.3);
        });
        g.restore();
        const top = this.lump(-6, 2, 40, 30, [[0.05, 2, 1.3], [0.04, 3, 0.2]]);
        g.save(); g.translate(0, 8);
        g.fillStyle = this.lin(g, 0, -20, 0, 30, [[0, M[2]], [1, M[0]]]);
        g.fill(top); this.line(g, top, 0.4);
        g.restore();
        this.body(g, top, M, -8, 0, 42);
        g.save(); g.clip(top);
        g.strokeStyle = this.A(M[5], 0.5);
        [[-34, -12, -10, -24, 18, -12, 2.2], [-38, 6, -12, -4, 22, 8, 1.8], [-28, 20, -6, 12, 14, 22, 1.4]].forEach(s => {
            g.lineWidth = s[6]; g.beginPath(); g.moveTo(s[0], s[1]); g.quadraticCurveTo(s[2], s[3], s[4], s[5]); g.stroke();
        });
        // Срез кости в мякоти — светлый кружок.
        const cut = new Path2D(); cut.ellipse(18, -10, 6, 5, 0, 0, 7);
        g.fillStyle = FT[1]; g.fill(cut);
        g.fillStyle = this.A(FT[0], 0.8); g.beginPath(); g.ellipse(19, -9, 2.6, 2, 0, 0, 7); g.fill();
        g.restore();
        this.rim(g, top, M[0], 7, 0.35);
        this.bounce(g, top, M[4], 18, 26, 22, 0.25);
        [[-24, -16, 6, 3, -0.5, 0.75], [-12, -22, 3.5, 2, -0.3, 0.65], [-32, -2, 3, 2, -1, 0.5]].forEach(s => this.gloss(g, s[0], s[1], s[2], s[3], s[4], s[5]));
        this.line(g, top);
    },

    // ---------- ОВОЩИ ----------
    potato(g) {
        const P = this.F().potato;
        const body = this.lump(0, 2, 47, 31, [[0.045, 3, 1], [0.03, 5, 2.2], [0.02, 7, 0.4]]);
        this.body(g, body, P, 0, 2, 47);
        this.dots(g, body, 46, P[1], 0.4, 1.2, 0.5, 11, [-48, -30, 96, 64]);
        this.dots(g, body, 26, P[5], 0.4, 1.0, 0.55, 12, [-48, -30, 96, 64]);
        // Глазки: ямка тёмная, над ней светлый серпик — вмятина, а не грязь.
        // Три вразнобой: симметричная пара пятен на овале становится лицом.
        [[19, -4, 5.5, 4], [-5, 15, 4, 3], [-26, -6, 3.2, 2.4]].forEach(([x, y, rx, ry]) => {
            const gr = g.createRadialGradient(x + 1, y + 1, 0, x, y, rx);
            gr.addColorStop(0, P[0]); gr.addColorStop(1, this.A(P[1], 0));
            g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
            g.strokeStyle = this.A(P[5], 0.8); g.lineWidth = 1.4;
            g.beginPath(); g.ellipse(x, y - 1, rx * 0.9, ry * 0.8, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        });
        this.rim(g, body, P[0], 8, 0.4);
        this.bounce(g, body, P[4], 22, 26, 30, 0.3);
        this.gloss(g, -18, -14, 16, 9, -0.35, 0.28);
        this.line(g, body);
    },

    carrot(g) {
        const Cc = this.F().carrot, S = this.F().stem;
        const a = [-38, -26], b = [50, 26];
        const spine = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 4];
        const body = this.tube(spine, t => 25 * Math.pow(1 - t, 0.7) + 2.5, 26);
        // Ботва — за толстым концом.
        [[-0.9, 30, S[2]], [-1.35, 34, S[3]], [-1.8, 26, S[1]]].forEach(([ang, len, col], i) => {
            const x0 = a[0] - 2, y0 = a[1] - 2, x1 = x0 + Math.cos(ang - 1.2) * len, y1 = y0 + Math.sin(ang - 1.2) * len;
            g.strokeStyle = col; g.lineWidth = 2.6;
            g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 5, (y0 + y1) / 2, x1, y1); g.stroke();
            for (let k = 1; k <= 4; k++) {
                const t = k / 4.6, px = x0 + (x1 - x0) * t + 2, py = y0 + (y1 - y0) * t;
                [-1, 1].forEach(sd => {
                    const lf = new Path2D(); lf.ellipse(px + sd * 4, py - 2, 5.5 - k * 0.6, 2.4, ang - 1.2 + sd * 0.9, 0, 7);
                    g.fillStyle = k % 2 ? S[3] : S[2]; g.fill(lf);
                });
            }
        });
        // Цилиндр: свет полосой вдоль верхнего края, тень вдоль нижнего.
        const nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny), ux = nx / nl, uy = ny / nl;
        g.fillStyle = this.lin(g, -ux * 14, -uy * 14, ux * 14, uy * 14,
            [[0, Cc[3]], [0.22, Cc[5]], [0.45, Cc[4]], [0.75, Cc[2]], [1, Cc[0]]]);
        g.fill(body);
        // Кольца-бороздки поперёк.
        g.save(); g.clip(body);
        for (let k = 0; k < 7; k++) {
            const t = 0.12 + k * 0.12, p = spine(t), h = (25 * Math.pow(1 - t, 0.7) + 2.5) / 2 * (0.5 + (k % 3) * 0.15);
            g.strokeStyle = this.A(Cc[1], 0.55); g.lineWidth = 1.2;
            g.beginPath(); g.moveTo(p[0] + ux * h, p[1] + uy * h); g.quadraticCurveTo(p[0] + 2, p[1] + 2, p[0] - ux * h * 0.3, p[1] - uy * h * 0.3); g.stroke();
            g.strokeStyle = this.A(Cc[5], 0.45); g.lineWidth = 0.9;
            g.beginPath(); g.moveTo(p[0] + ux * h - 1, p[1] + uy * h - 1.4); g.quadraticCurveTo(p[0] + 1, p[1], p[0] - ux * h * 0.3 - 1, p[1] - uy * h * 0.3 - 1.4); g.stroke();
        }
        g.restore();
        // audit-food считает край моркови слитым с доской на 13%, с
        // бульоном — на 25%: аудит растягивает картинку крупнее K, и край
        // мягчает. В игре она мельче, и край читается (кадры доски). Темнее
        // кромку не делать: пробовал 0.5 — контур тяжелеет, число то же.
        this.rim(g, body, Cc[0], 5, 0.3);
        this.gloss(g, -14, -20, 14, 3.5, 0.53, 0.45);
        // Срез у ботвы.
        g.fillStyle = Cc[4]; g.beginPath(); g.ellipse(a[0] + 1, a[1] + 1, 4.5, 11, 0.53 + 1.57, 0, 7); g.fill();
        g.fillStyle = this.A(S[1], 0.8); g.beginPath(); g.ellipse(a[0] + 1, a[1] + 1, 2, 5, 0.53 + 1.57, 0, 7); g.fill();
        this.line(g, body);
    },

    tomato(g) {
        const T = this.F().tomato, S = this.F().stem;
        const body = this.lump(0, 1, 38, 33, [[0.025, 5, 1.6]]);
        this.body(g, body, T, 0, 1, 40);
        // Дольки: две мягкие складки от плодоножки.
        g.save(); g.clip(body);
        g.strokeStyle = this.A(T[1], 0.25); g.lineWidth = 3;
        [[-1, -14, -30, 6], [1, 14, 30, 6]].forEach(([s, x, x2, y2]) => {
            g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(x, -22, x2, y2); g.stroke();
        });
        g.restore();
        this.rim(g, body, T[0], 8, 0.45);
        this.bounce(g, body, T[4], 12, 30, 26, 0.4);
        this.gloss(g, -15, -13, 14, 8, -0.6, 0.45);
        this.gloss(g, -18, -16, 4, 2.6, -0.6, 1);
        this.gloss(g, 22, 12, 5, 2.4, 0.9, 0.3);
        // Чашелистик: пять заострённых листиков звездой и хвостик.
        g.save(); g.translate(0, -30);
        for (let i = 0; i < 5; i++) {
            const t = -Math.PI / 2 + i * Math.PI * 2 / 5 + 0.3;
            const lf = new Path2D();
            lf.moveTo(0, 0);
            lf.quadraticCurveTo(Math.cos(t - 0.5) * 9, Math.sin(t - 0.5) * 5, Math.cos(t) * 17, Math.sin(t) * 8 + 3);
            lf.quadraticCurveTo(Math.cos(t + 0.5) * 9, Math.sin(t + 0.5) * 5, 0, 0);
            g.fillStyle = this.lin(g, 0, -6, 0, 8, [[0, S[3]], [1, S[1]]]);
            g.fill(lf); this.line(g, lf, 0.25);
        }
        const st = new Path2D('M-2 0 Q-3 -8 1 -12 L4 -11 Q1 -7 2 0 Z');
        g.fillStyle = S[2]; g.fill(st); this.line(g, st, 0.25);
        g.restore();
        this.line(g, body);
    },

    // Горсть черники: дальние сначала, ближние поверх. Налёт — голубоватая
    // пыль сверху; без него черника читается чёрными шариками.
    berry(g) {
        const B = this.F().berry, C = this.C();
        [[-2, -8, 16], [24, -6, 13], [-18, 15, 18], [14, 17, 17]].forEach(([x, y, r], i) => {
            const p = new Path2D(); p.arc(x, y, r, 0, 7);
            this.body(g, p, B, x, y, r);
            this.bounce(g, p, C.cool, x - r * 0.2, y - r * 0.5, r, 0.28);
            this.rim(g, p, B[0], r * 0.3, 0.45);
            this.gloss(g, x - r * 0.4, y - r * 0.45, r * 0.32, r * 0.2, -0.5, 0.75);
            // Коронка — тёмная звёздочка со светлым ободком.
            const cx = x + r * 0.25, cy = y - r * 0.15, cr = r * 0.22;
            g.fillStyle = this.A(B[0], 0.85); g.beginPath();
            for (let k = 0; k < 10; k++) { const t = k * Math.PI / 5, rr = k % 2 ? cr * 0.45 : cr; g.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr); }
            g.closePath(); g.fill();
            g.strokeStyle = this.A(B[4], 0.6); g.lineWidth = 0.8; g.stroke();
            this.line(g, p, 0.3);
        });
    },

    // ---------- СПЕЦИИ ----------
    // Веточка базилика: глянцевые листья с жилкой, младшие наверху светлее.
    herb(g) {
        const H = this.F().herb, S = this.F().stem;
        const stem = new Path2D('M-1 34 Q-4 0 4 -40 L7 -39 Q1 0 3 34 Z');
        g.fillStyle = this.lin(g, -3, 0, 5, 0, [[0, S[1]], [1, S[3]]]);
        g.fill(stem); this.line(g, stem, 0.3);
        const leaf = (x, y, ang, len, wd, lo, hi) => {
            g.save(); g.translate(x, y); g.rotate(ang);
            const p = new Path2D();
            p.moveTo(0, 0);
            p.quadraticCurveTo(len * 0.35, -wd, len, 0);
            p.quadraticCurveTo(len * 0.35, wd, 0, 0);
            g.fillStyle = this.lin(g, 0, -wd, 0, wd, [[0, hi], [0.45, this.mix(hi, lo, 0.35)], [1, lo]]);
            g.fill(p);
            g.strokeStyle = this.A(H[1], 0.55); g.lineWidth = 0.9;
            g.beginPath(); g.moveTo(1, 0); g.quadraticCurveTo(len * 0.5, -wd * 0.12, len * 0.92, 0); g.stroke();
            this.gloss(g, len * 0.4, -wd * 0.35, len * 0.22, wd * 0.18, 0, 0.45);
            this.line(g, p, 0.3);
            g.restore();
        };
        leaf(0, 18, Math.PI + 0.35, 30, 11, H[1], H[3]);
        leaf(2, 14, -0.3, 32, 12, H[1], H[3]);
        leaf(1, -2, Math.PI + 0.6, 28, 10, H[2], H[4]);
        leaf(3, -6, -0.6, 27, 10, H[2], H[4]);
        leaf(3, -22, Math.PI + 0.9, 20, 8, H[2], H[5]);
        leaf(5, -24, -0.9, 20, 8, H[2], H[5]);
        leaf(5, -38, -Math.PI / 2 - 0.15, 14, 6, H[3], H[5]);
    },

    // Чили: изогнутая трубка, глянец — длинной узкой полосой по верху.
    pepper(g) {
        const P = this.F().pepper, S = this.F().stem;
        const spine = t => [-28 + 62 * t + Math.sin(t * 3.2) * 4, -22 + 44 * Math.sin(t * 1.4) + t * t * 6 - Math.pow(t, 6) * 14];
        const w = t => 18 * Math.pow(1 - t, 0.55) + 1.5;
        const body = this.tube(spine, w, 30);
        this.body(g, body, P, -8, -6, 40);
        this.rim(g, body, P[0], 5, 0.4);
        this.bounce(g, body, P[4], 14, 24, 20, 0.35);
        // Глянцевая полоса вдоль верхнего края: сужается к кончику.
        g.save(); g.clip(body);
        for (let i = 0; i < 18; i++) {
            const t0 = 0.08 + i * 0.045, t1 = t0 + 0.05, p0 = spine(t0), p1 = spine(t1);
            const off = w(t0) * 0.22;
            g.strokeStyle = this.A(this.F().spec, 0.85 * (1 - i / 20));
            g.lineWidth = 2.6 * (1 - i / 22);
            g.beginPath(); g.moveTo(p0[0] + 2 - off * 0.2, p0[1] - off); g.lineTo(p1[0] + 2 - off * 0.2, p1[1] - w(t1) * 0.22); g.stroke();
        }
        g.restore();
        this.gloss(g, -14, -18, 10, 4, 0.4, 0.4);
        // Чашечка и хвостик.
        const cap = new Path2D('M-36 -30 Q-30 -36 -20 -30 Q-18 -20 -26 -16 Q-36 -18 -36 -30 Z');
        g.fillStyle = this.lin(g, -34, -34, -22, -18, [[0, S[3]], [1, S[1]]]);
        g.fill(cap); this.line(g, cap, 0.3);
        g.strokeStyle = S[2]; g.lineWidth = 3;
        g.beginPath(); g.moveTo(-30, -32); g.quadraticCurveTo(-34, -44, -26, -50); g.stroke();
        g.strokeStyle = this.A(S[3], 0.8); g.lineWidth = 1;
        g.beginPath(); g.moveTo(-31, -33); g.quadraticCurveTo(-35, -44, -27, -49); g.stroke();
        this.line(g, body);
    },

    // ---------- ПИЩЕБЛОК ----------
    // Ледяной кирпич: брикет прессованной еды вморожен в лёд, лёд в инее
    // (план 35, п. 1.3). Брикет виден сквозь лёд мутно и холоднее — так и
    // понятно, что внутри еда, а не камень. Лёд — те же три грани, что у
    // брикета, но шире; на верхней грани шуба инея свисает за ребро, в
    // углах передней грани иней гуще, внутри — пузырьки и трещины.
    // Грани: front, top, side — по передней грани [x0, x1, y0, y1] и
    // уводу верха (dx, dy).
    faces(x0, x1, y0, y1, dx, dy) {
        return {
            front: new Path2D(`M${x0} ${y0} H${x1} V${y1} H${x0} Z`),
            top: new Path2D(`M${x0} ${y0} L${x0 + dx} ${y0 + dy} H${x1 + dx} L${x1} ${y0} Z`),
            side: new Path2D(`M${x1} ${y0} L${x1 + dx} ${y0 + dy} V${y1 + dy} L${x1} ${y1} Z`)
        };
    },

    block(g) {
        const Bk = this.F().block, C = this.C(), In = PALETTE.kitchenScene.inside;
        const I = this.faces(-46, 30, -6, 36, 19, -17);   // лёд
        const K = this.faces(-37, 21, 2, 29, 15, -13);    // брикет внутри
        const all = new Path2D(); [I.front, I.top, I.side].forEach(p => all.addPath(p));

        // Тело льда: холодная толща, к низу и в боковой грани темнее.
        g.fillStyle = this.lin(g, 0, -6, 0, 36, [[0, this.mix(C.cool, In.shelfEdge, 0.25)], [1, this.mix(C.cool, In.shelfEdge, 0.55)]]);
        g.fill(I.front);
        g.fillStyle = this.lin(g, 30, 0, 49, 0, [[0, this.mix(C.cool, In.shelfEdge, 0.7)], [1, this.mix(C.cool, In.shadow, 0.75)]]);
        g.fill(I.side);
        g.fillStyle = this.lin(g, -30, -23, 30, -6, [[0, C.frame.hi], [1, C.cool]]);
        g.fill(I.top);

        // Брикет сквозь лёд: свои цвета, но приглушены и охлаждены.
        g.save(); g.globalAlpha = 0.78;
        g.fillStyle = this.lin(g, 0, 2, 0, 29, [[0, Bk[3]], [1, Bk[1]]]); g.fill(K.front);
        g.fillStyle = this.lin(g, -24, -11, 30, 2, [[0, Bk[5]], [1, Bk[3]]]); g.fill(K.top);
        g.fillStyle = this.lin(g, 21, 0, 36, 0, [[0, Bk[2]], [1, Bk[0]]]); g.fill(K.side);
        [K.front, K.top, K.side].forEach((p, i) => {
            this.dots(g, p, 50, i === 1 ? Bk[2] : Bk[0], 0.4, 1.2, 0.55, 21 + i, [-38, -12, 76, 42]);
            this.dots(g, p, 20, Bk[5], 0.4, 0.9, 0.5, 31 + i, [-38, -12, 76, 42]);
        });
        g.restore();
        // Толща льда перед брикетом: молочная пелена, гуще к краям граней.
        g.save(); g.clip(all);
        g.fillStyle = this.lin(g, 0, -6, 0, 36, [[0, this.A(C.frame.hi, 0.42)], [0.5, this.A(C.cool, 0.22)], [1, this.A(C.cool, 0.4)]]);
        g.fill(I.front);
        g.fillStyle = this.A(C.cool, 0.3); g.fill(I.side);
        g.restore();
        this.rim(g, I.front, C.frame.hi, 6, 0.55);
        this.rim(g, I.side, C.cool, 5, 0.5);

        // Пузырьки и трещины во льду.
        const r = KitchenRoomPaint.rng(53);
        g.save(); g.clip(all);
        for (let i = 0; i < 16; i++) {
            const x = -42 + r() * 88, y = -14 + r() * 48, rr = 0.6 + r() * 1.6;
            g.fillStyle = this.A(C.frame.hi, 0.7); g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
            g.strokeStyle = this.A(In.shelfEdge, 0.45); g.lineWidth = 0.5;
            g.beginPath(); g.arc(x + rr * 0.2, y + rr * 0.2, rr, 0.2, 2.2); g.stroke();
        }
        g.strokeStyle = this.A(C.frame.hi, 0.75); g.lineWidth = 0.8;
        [[[-30, 36], [-26, 24], [-20, 20], [-21, 12]], [[18, -6], [14, 4], [19, 10]], [[30, 18], [37, 8], [44, 6]]].forEach(cr => {
            g.beginPath(); g.moveTo(cr[0][0], cr[0][1]);
            cr.slice(1).forEach(q => g.lineTo(q[0], q[1])); g.stroke();
        });
        g.restore();

        // Косые отсветы по передней грани — как на стекле полок.
        g.save(); g.clip(I.front);
        [[-30, 9, 0.5], [-10, 5, 0.32]].forEach(([x, w, a]) => {
            g.fillStyle = this.A(C.frame.hi, a);
            g.beginPath(); g.moveTo(x, -6); g.lineTo(x + w, -6); g.lineTo(x + w - 22, 36); g.lineTo(x - 22, 36); g.closePath(); g.fill();
        });
        g.restore();

        // Иней: в углах передней грани и шубой по верху, свисая за ребро.
        g.save(); g.clip(all);
        [[-46, 36, 22], [30, 36, 18], [-46, -6, 16], [49, -23, 16]].forEach(([x, y, rr]) => {
            const gr = g.createRadialGradient(x, y, 0, x, y, rr);
            gr.addColorStop(0, this.A(C.frame.hi, 0.9)); gr.addColorStop(1, this.A(C.frame.hi, 0));
            g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
        });
        g.restore();
        const crust = [];
        for (let i = 0; i <= 20; i++) {
            const t = i / 20, x = -46 + 76 * t;
            crust.push([x, -6 + 2.2 + Math.sin(t * 17) * 1.4 + r() * 1.8]);
        }
        const shuba = new Path2D();
        shuba.moveTo(-46, -6); shuba.lineTo(-46 + 19, -23); shuba.lineTo(30 + 19, -23); shuba.lineTo(30 + 19, -23 + 4);
        shuba.lineTo(30 + 2, -6 + 3);
        for (let i = crust.length - 1; i >= 0; i--) shuba.lineTo(crust[i][0], crust[i][1]);
        shuba.closePath();
        g.fillStyle = this.lin(g, 0, -23, 0, -2, [[0, C.frame.hi], [1, In.frost]]);
        g.fill(shuba);
        this.dots(g, shuba, 60, In.shelfEdge, 0.3, 0.9, 0.35, 61, [-46, -24, 96, 22]);
        this.dots(g, all, 70, C.frame.hi, 0.3, 1.0, 0.9, 62, [-46, -24, 96, 62]);
        // Кристаллы — крошечные звёздочки по инею.
        g.strokeStyle = this.A(C.frame.hi, 0.95); g.lineWidth = 0.7;
        [[-20, -15], [8, -18], [34, -14], [-40, 30], [41, 3]].forEach(([x, y]) => {
            for (let k = 0; k < 3; k++) {
                const a = k * Math.PI / 3;
                g.beginPath(); g.moveTo(x - Math.cos(a) * 2.6, y - Math.sin(a) * 2.6); g.lineTo(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6); g.stroke();
            }
        });
        // Рёбра: светлое по верху, контур холодный, а не тёплый — это лёд.
        g.strokeStyle = this.A(C.frame.hi, 0.9); g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(-45, -6); g.lineTo(30, -6); g.lineTo(48, -22); g.stroke();
        // Контур плотнее, чем у остальных: светлый лёд стоит на белой
        // морозилке, и с контуром 0.5 кирпич там терялся.
        g.strokeStyle = this.A(In.shadow, 0.8); g.lineWidth = 1.4;
        [I.front, I.top, I.side].forEach(p => g.stroke(p));
    }
};

if (typeof window !== 'undefined') window.KitchenFoodPaint = KitchenFoodPaint;
