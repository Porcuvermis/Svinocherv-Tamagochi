// ================= КУХНЯ: ПРОДУКТЫ — РИСУНОК ХОЛСТОМ =================
// Продукты тем же языком, что вся новая кухня (KitchenRoomPaint): мягкий
// объём, свет слева сверху (там лампа холодильника и окно), отражённый
// свет снизу. Рисуются в холст один раз и идут в svg игры картинкой
// (<image>), как кастрюля и бутыли.
//
// Здесь — основа: холст, адрес картинки, подошва, инеевый силуэт, прогрев.
// Приёмы живописи — kitchen-food-kit.js; сами продукты —
// kitchen-food-paint-meat.js (мясо), -veg.js (овощи, черника),
// -spice.js (базилик, чили, пищеблок). Первая версия держала объём одной
// радиальной заливкой и ровным контуром и читалась плейсхолдером — её
// переписали целиком (план 35, п. 1.2а).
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
    // Что рисуется заранее: продукты, открытые купленным холодильником.
    keys() { return Object.keys(KITCHEN.ingredients).filter(k => Backend.foodOpen(k)); },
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
        if (!this.cache[id]) this.cache[id] = this.blob((ghost ? this.ghostCanvas(key) : this.art(key)).toDataURL());
        return this.cache[id];
    },
    blob(data) {
        try {
            const bin = atob(data.slice(data.indexOf(',') + 1)), n = bin.length, a = new Uint8Array(n);
            for (let i = 0; i < n; i++) a[i] = bin.charCodeAt(i);
            return URL.createObjectURL(new Blob([a], { type: 'image/png' }));
        } catch (e) { return data; }
    },

    // more — открылись новые продукты: дорисовать недостающее.
    prepare(more) {
        if (this._prep && !more) return;
        this._prep = true;
        const queue = [], keys = this.keys();
        keys.forEach(k => { queue.push([k, false]); });
        keys.forEach(k => { queue.push([k, true]); });
        const tick = () => {
            const job = queue.shift();
            if (!job) return;
            this.url(job[0], job[1]);
            setTimeout(tick, 30);
        };
        setTimeout(tick, 400);
    },

    // Нарисованный продукт держится, пока по нему не снят инеевый силуэт:
    // живопись стоит 10–40 мс, и рисовать её дважды подряд незачем.
    art(key) {
        this._art = this._art || {};
        return this._art[key] || (this._art[key] = this.draw(key));
    },

    draw(key) {
        const { c, g } = this.canvas();
        const item = KITCHEN.ingredients[key], fn = this[key] || this.potato;
        g.save();
        if (item && item.stub) this.stub(g, item); else fn.call(this, g);
        g.restore();
        return this.toSole(c);
    },

    // ---------- ЗАГЛУШКА ----------
    // Продукт, который ещё не придуман: свёрток в крафтовой бумаге с
    // бечёвкой. Наклейка — цвета типа, точек на ней — какой по счёту:
    // одинаковых на полке нет, а нарисованным продуктом он не притворяется.
    stub(g, item) {
        const B = PALETTE.kitchenRoom.board, F = this.F(), col = { meat: F.meat, veg: F.herb, spice: F.potato }[item.type] || F.block;
        const P = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
        const face = P([[-36, -14], [28, -14], [27, 34], [-35, 34]]), top = P([[-36, -14], [-24, -27], [38, -27], [28, -14]]), side = P([[28, -14], [38, -27], [37, 19], [27, 34]]);
        g.fillStyle = this.lin(g, 0, -27, 0, -14, [[0, B.hi], [1, B[500]]]); g.fill(top);
        g.fillStyle = this.lin(g, 28, 0, 38, 0, [[0, B.lo], [1, B.edge]]); g.fill(side);
        g.fillStyle = this.lin(g, -36, -14, 20, 34, [[0, B.hi], [0.5, B[500]], [1, B.lo]]); g.fill(face);
        // Заломы бумаги.
        g.strokeStyle = this.A(B.edge, 0.55); g.lineWidth = 1.2;
        [[[-36, -14], [-20, 4], [-35, 22]], [[28, -14], [14, 0]], [[27, 34], [12, 22]], [[-24, -27], [-14, -14]]].forEach(l => { g.beginPath(); l.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); });
        // Бечёвка крестом и бантик.
        g.strokeStyle = B.edge; g.lineWidth = 2.6;
        g.beginPath(); g.moveTo(-15, 34); g.lineTo(-15, -14); g.lineTo(-4, -27); g.stroke();
        g.strokeStyle = this.A(B.hi, 0.7); g.lineWidth = 0.9; g.stroke();
        g.strokeStyle = B.edge; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(-10, -20); g.bezierCurveTo(-24, -34, -28, -22, -10, -20); g.bezierCurveTo(4, -34, 10, -22, -10, -20); g.stroke();
        // Наклейка.
        g.fillStyle = this.A(B.edge, 0.4); g.beginPath(); g.arc(8.5, 12, 14, 0, 7); g.fill();
        g.fillStyle = this.lin(g, -4, -2, 18, 24, [[0, col[4]], [0.5, col[3]], [1, col[2]]]); g.beginPath(); g.arc(7, 10, 14, 0, 7); g.fill();
        g.strokeStyle = PALETTE.kitchenRoom.frame.hi; g.lineWidth = 1.6; g.beginPath(); g.arc(7, 10, 11.4, 0, 7); g.stroke();
        const at = [[], [[0, 0]], [[-4, 0], [4, 0]], [[-4, 3], [4, 3], [0, -4]], [[-4, -4], [4, -4], [-4, 4], [4, 4]]][item.stub] || [[0, 0]];
        g.fillStyle = PALETTE.kitchenRoom.frame.hi;
        at.forEach(q => { g.beginPath(); g.arc(7 + q[0], 10 + q[1], 2.7, 0, 7); g.fill(); });
        this.line(g, face, 0.4); this.line(g, top, 0.3); this.line(g, side, 0.35);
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
        const C = this.C(), food = this.art(key);
        delete this._art[key];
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

    // ---------- ПРОСТЫЕ ПРИЁМЫ ----------
    // Живопись — kitchen-food-kit.js (серп, фактура, мягкий мазок).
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

    // Грани кирпича (пищеблок): front, top, side — по передней грани
    // [x0, x1, y0, y1] и уводу верха (dx, dy).
    faces(x0, x1, y0, y1, dx, dy) {
        return {
            front: new Path2D(`M${x0} ${y0} H${x1} V${y1} H${x0} Z`),
            top: new Path2D(`M${x0} ${y0} L${x0 + dx} ${y0 + dy} H${x1 + dx} L${x1} ${y0} Z`),
            side: new Path2D(`M${x1} ${y0} L${x1 + dx} ${y0 + dy} V${y1 + dy} L${x1} ${y1} Z`)
        };
    }
};

if (typeof window !== 'undefined') window.KitchenFoodPaint = KitchenFoodPaint;
