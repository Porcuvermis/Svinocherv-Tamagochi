// ================= КУХНЯ: ПРОДУКТЫ — ПРИЁМЫ ЖИВОПИСИ =================
// Продолжение KitchenFoodPaint. Первая версия продуктов держала объём
// одной радиальной заливкой и ровным контуром — и читалась плейсхолдером:
// у шара и у куска мяса одинаковый «пузырь» света, край везде одной
// толщины. Здесь — приёмы, которыми пишут полуреалистично и мягко:
//
//   • серп (crescent) — форма минус она же, сдвинутая и размытая. Сдвиг к
//     свету даёт собственную тень с мягкой границей у любой формы — у
//     шара, у изогнутого чили, у куска мяса — без подбора градиентов;
//     маленький сдвиг от света — отражённый свет узкой полосой у края;
//   • фактура — шум, наложенный режимом смешения (overlay / soft-light /
//     multiply): мелкое зерно и крупные пятна, у каждого материала своя;
//   • край — тень по контуру гуще с теневой стороны и пропадает на свету;
//   • размытие — тенью холста (shadowBlur): ctx.filter в Safari нет.
//
// Слой (layer) — холст той же геометрии, что и продукт: на нём пишут без
// оглядки на края, а в форму его загоняет маска (put).
Object.assign(KitchenFoodPaint, {
    // Слой с тем же преобразованием, что у src: пути в единицах src (в
    // том числе внутри повёрнутого листа) ложатся на своё место. Первая
    // версия брала голые единицы продукта — у повёрнутых листьев базилика
    // и чашечки чили тени ложились пятнами посреди картинки.
    layer(src) {
        const L = this.canvas();
        if (src) L.g.setTransform(src.getTransform());
        return L;
    },

    // Слой → на холст продукта, обрезанный формой path (если дана).
    put(g, L, path, alpha, mode) {
        if (path) {
            L.g.save();
            L.g.globalCompositeOperation = 'destination-in';
            L.g.fillStyle = this.C().shadow;          // маска: важна только непрозрачность
            L.g.fill(path);
            L.g.restore();
        }
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = alpha == null ? 1 : alpha;
        if (mode) g.globalCompositeOperation = mode;
        g.drawImage(L.c, 0, 0);
        g.restore();
    },

    // Размытая тень того, что рисует draw(x) (в единицах src), сдвинутая
    // на (dx, dy) тех же единиц. Сам рисунок уходит за край холста, на
    // место ложится только тень. Слой возвращается с преобразованием src.
    shadowed(src, draw, color, blur, dx, dy) {
        const L = this.canvas(), x = L.g, m = src.getTransform(), off = L.c.width + 64;
        const s = Math.hypot(m.a, m.b) || this.K;
        x.save();
        x.setTransform(new DOMMatrix().translate(-off, 0).multiply(m));
        x.translate(dx || 0, dy || 0);
        x.shadowColor = color;
        x.shadowBlur = blur * s;
        x.shadowOffsetX = off;
        x.fillStyle = color; x.strokeStyle = color;
        x.lineCap = 'round'; x.lineJoin = 'round';
        draw(x);
        x.restore();
        x.setTransform(m);
        return L;
    },
    blurred(src, path, dx, dy, blur) {
        return this.shadowed(src, x => x.fill(path), this.C().shadow, blur, dx, dy);
    },

    // Мягкий мазок одним цветом: draw(x) рисует контуры в единицах продукта.
    soft(g, color, draw, blur, alpha, path, mode) {
        this.put(g, this.shadowed(g, draw, color, blur, 0, 0), path, alpha, mode);
    },

    // Серп: заливка fill там, где форма НЕ накрыта своей копией, сдвинутой
    // на (dx, dy). Граница серпа мягкая (blur), наружный край — край формы.
    crescent(g, path, dx, dy, blur, fill, alpha, mode) {
        const L = this.layer(g);
        L.g.fillStyle = fill;
        L.g.fill(path);
        this.cut(L, this.blurred(g, path, dx, dy, blur));
        this.put(g, L, path, alpha, mode);
    },
    // Вычесть слой B из слоя L (по непрозрачности B).
    cut(L, B) {
        L.g.save();
        L.g.setTransform(1, 0, 0, 1, 0, 0);
        L.g.globalCompositeOperation = 'destination-out';
        L.g.drawImage(B.c, 0, 0);
        L.g.restore();
    },

    // Свечение пятном внутри формы (свет, подповерхностное тепло).
    glow(g, path, x, y, r, color, a, mode, sy) {
        g.save();
        g.clip(path);
        if (mode) g.globalCompositeOperation = mode;
        g.translate(x, y); g.scale(1, sy || 1);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, this.A(color, a));
        gr.addColorStop(0.5, this.A(color, a * 0.45));
        gr.addColorStop(1, this.A(color, 0));
        g.fillStyle = gr;
        g.fillRect(-r, -r, r * 2, r * 2);
        g.restore();
    },

    // ---------- ФАКТУРА ----------
    // Шум: cell — размер зерна в единицах. Крупное зерно растягивается с
    // сглаживанием и становится пятнами (cell 5–8), мелкое — зерном (0.6).
    noise(cell, seed) {
        this._noise = this._noise || {};
        const id = cell + ':' + seed;
        if (this._noise[id]) return this._noise[id];
        const B = this.BOX, w = Math.max(2, Math.round(B.w / cell)), h = Math.max(2, Math.round(B.h / cell));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const x = c.getContext('2d'), im = x.createImageData(w, h), r = KitchenRoomPaint.rng(seed);
        for (let i = 0; i < w * h; i++) {
            const v = Math.round(r() * 255);
            im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v;
            im.data[i * 4 + 3] = 255;
        }
        x.putImageData(im, 0, 0);
        return (this._noise[id] = c);
    },
    texture(g, path, cell, seed, alpha, mode) {
        const B = this.BOX;
        g.save();
        g.clip(path);
        g.globalCompositeOperation = mode || 'overlay';
        g.globalAlpha = alpha;
        g.imageSmoothingEnabled = cell > 1.5;
        g.drawImage(this.noise(cell, seed), B.x, B.y, B.w, B.h);
        g.restore();
    },

    // Край: тень по контуру, густая снизу справа и прозрачная слева сверху.
    edge(g, path, a, w, box) {
        const b = box || [-50, -40, 50, 40];
        g.save();
        g.strokeStyle = this.lin(g, b[0], b[1], b[2], b[3], [[0, this.A(this.C().shadow, a * 0.15)],
            [0.55, this.A(this.C().shadow, a * 0.6)], [1, this.A(this.C().shadow, a)]]);
        g.lineWidth = w || 1.2;
        g.stroke(path);
        g.restore();
    },

    // Блик окна: мягкое пятно и в нём чёткое ядро. rot — наклон (рад).
    spec(g, x, y, rx, ry, rot, a, core) {
        this.gloss(g, x, y, rx * 1.9, ry * 1.9, rot, a * 0.35);
        g.save(); g.translate(x, y); g.rotate(rot || 0);
        g.fillStyle = this.A(this.F().spec, a * (core == null ? 0.95 : core));
        g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill();
        g.restore();
    },

    // Сглаженная кривая по точкам — открытая (для мазков, жилок, швов).
    stroke(g, pts, w, color) {
        g.strokeStyle = color; g.lineWidth = w;
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length - 1; i++) {
            const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
            g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
        }
        const l = pts[pts.length - 1]; g.lineTo(l[0], l[1]);
        g.stroke();
    },

    // Мазок, сужающийся к концам: заливка между двумя сторонами хребта.
    taper(pts, w) {
        const L = [], R = [], n = pts.length;
        for (let i = 0; i < n; i++) {
            const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
            const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
            const h = w / 2 * Math.sin(Math.PI * (i / (n - 1)) * 0.98 + 0.01);
            L.push([pts[i][0] - dy / len * h, pts[i][1] + dx / len * h]);
            R.push([pts[i][0] + dy / len * h, pts[i][1] - dx / len * h]);
        }
        return this.smooth(L.concat(R.reverse()));
    },

    // Замкнутый контур по точкам с шумом радиуса — «рука», а не циркуль.
    wobble(cx, cy, rx, ry, n, jit, seed, flat) {
        const r = KitchenRoomPaint.rng(seed), pts = [];
        for (let i = 0; i < n; i++) {
            const t = i / n * Math.PI * 2;
            const k = 1 + (r() - 0.5) * jit;
            let y = Math.sin(t) * ry * k;
            if (flat && y > 0) y *= flat;                // приплюснутое дно
            pts.push([cx + Math.cos(t) * rx * k, cy + y]);
        }
        return this.smooth(pts);
    }
});
