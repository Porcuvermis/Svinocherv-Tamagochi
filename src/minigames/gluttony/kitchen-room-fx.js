// ================= КУХНЯ: ДЫМКА И БЛИКИ ХОЛОДИЛЬНИКА =================
// Холодный воздух, вываливающийся из открытого холодильника, и блик,
// пробегающий по стеклу полок, когда загорается лампа (план 35, п. 1.1).
//
// ---------- ПОЧЕМУ ТАК ДЁШЕВО ----------
// Каждый клуб — div с одной заготовленной картинкой (мягкое облачко,
// нарисованное в холст один раз), и анимируются у него только transform и
// opacity через Web Animations. Это идёт на видеокарте и не трогает ни
// основной поток, ни перепечку холстов: двери в это же время рисуются по
// кадрам, и делить с ними поток дымке незачем. Размытия (filter: blur) нет
// вовсе — на iPhone оно пересчитывается каждый кадр.
//
// ---------- ГДЕ ЛЕЖИТ ----------
// В .kt-bg-cam поверх холстов (kitchen-room-layer.js): едет вместе с
// камерой, координаты — единицы сцены, как у холстов. Под svg игры:
// продукты на полках остаются поверх дымки, а доска в руках — тем более.
// Холодный воздух тяжёлый и выходит НИЗОМ каждого отсека, поэтому через
// продукты дымка почти не проходит.
const KitchenRoomFx = {
    root: null,
    group: null,

    mount(root) { this.root = root; },

    // Геометрия проёма — те же числа, что у художника холодильника.
    geo() {
        const R = KITCHEN_ROOM, Fr = R.FRIDGE, w = Fr.wall;
        return {
            R, D: KITCHEN_FRIDGES.at(), zf: Fr.z0 + KitchenRoomPaint.FRIDGE_T, ix0: Fr.x0 + w, ix1: Fr.x1 - w,
            iz1: Fr.z1 - w, upBot: KITCHEN_FRIDGES.at().ice.y0
        };
    },

    // Картинки рисуются один раз: три облачка разной формы и полоска блика.
    // Облачко нарочно крошечное (48×24): браузер растягивает его в разы, и
    // растяжка сама размывает край. Нарисованное крупно, оно читалось
    // ватными комками с бугристым краем, а размыть его в холсте нечем —
    // ctx.filter в Safari нет.
    sprites() {
        if (this._sp) return this._sp;
        const P = KitchenRoomPaint, C = PALETTE.kitchenRoom, rng = P.rng(53);
        const cloud = () => {
            const c = document.createElement('canvas');
            c.width = 48; c.height = 24;
            const g = c.getContext('2d');
            for (let i = 0; i < 9; i++) {
                const x = 14 + rng() * 20, y = 11 + rng() * 3, r = 6 + rng() * 5;
                const gr = g.createRadialGradient(x, y, 0, x, y, r);
                gr.addColorStop(0, P.A(C.frame.hi, 0.32));
                gr.addColorStop(0.55, P.A(C.cool, 0.16));
                gr.addColorStop(1, P.A(C.cool, 0));
                g.fillStyle = gr;
                g.fillRect(0, 0, 48, 24);
            }
            return c.toDataURL();
        };
        const streak = (a) => {
            const c = document.createElement('canvas');
            c.width = 64; c.height = 4;
            const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 64, 0);
            gr.addColorStop(0, P.A(C.frame.hi, 0));
            gr.addColorStop(0.5, P.A(C.frame.hi, a));
            gr.addColorStop(1, P.A(C.frame.hi, 0));
            g.fillStyle = gr;
            g.fillRect(0, 0, 64, 4);
            return c.toDataURL();
        };
        this._sp = { cloud: [cloud(), cloud(), cloud()], streak: streak(1), sheen: streak(0.55) };
        return this._sp;
    },

    div(parent, x, y, w, h, img) {
        const d = document.createElement('div');
        d.style.left = x.toFixed(1) + 'px';
        d.style.top = y.toFixed(1) + 'px';
        d.style.width = w.toFixed(1) + 'px';
        d.style.height = h.toFixed(1) + 'px';
        if (img) d.style.backgroundImage = `url(${img})`;
        parent.appendChild(d);
        return d;
    },

    // Клуб дымки: из точки from в точку to (метры), растёт и тает.
    puff(o) {
        const G = this.geo(), R = G.R, f = R.CAM.f;
        const a = R.project(o.from[0], o.from[1], o.from[2]), b = R.project(o.to[0], o.to[1], o.to[2]);
        const z = o.from[2] - R.CAM.z, W = f * o.w / z, H = f * o.h / z;
        const d = this.div(this.group, a.x - W / 2, a.y - H / 2, W, H, this.sprites().cloud[o.v % 3]);
        if (!d.animate) return;
        const dx = b.x - a.x, dy = b.y - a.y, r = o.rot || 0;
        const tf = (k, s) => `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px) rotate(${r}deg) scale(${s.toFixed(2)})`;
        const an = d.animate([
            { transform: tf(0, o.s0), opacity: 0 },
            { transform: tf(0.3, o.s0 + (o.s1 - o.s0) * 0.3), opacity: o.peak, offset: 0.22 },
            { transform: tf(1, o.s1), opacity: 0 }
        ], { duration: o.ms, delay: o.delay || 0, easing: 'cubic-bezier(0.3, 0.55, 0.45, 1)',
             iterations: o.loop ? Infinity : 1, fill: 'backwards' });
        if (!o.loop) an.onfinish = () => d.remove();
    },

    // Блик бежит слева направо внутри формы (прямоугольник или трапеция).
    glint(pts, img, width, delay, ms) {
        const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0, H = Math.max(...ys) - y0;
        const box = this.div(this.group, x0, y0, W, H);
        box.className = 'kt-fx-clip';
        box.style.clipPath = 'polygon(' + pts.map(p => `${(p.x - x0).toFixed(1)}px ${(p.y - y0).toFixed(1)}px`).join(',') + ')';
        const s = this.div(box, 0, 0, width, H, img);
        if (!s.animate) return;
        s.animate([
            { transform: `translateX(${-width}px) skewX(-30deg)` },
            { transform: `translateX(${W + width}px) skewX(-30deg)` }
        ], { duration: ms, delay, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'both' })
            .onfinish = () => box.remove();
    },

    // Дверь открылась, лампа загорелась.
    open() {
        if (!this.root) return;
        this.close();
        const g = document.createElement('div');
        g.className = 'kt-fx-group';
        this.root.appendChild(g);
        this.group = g;
        const G = this.geo(), R = G.R, S = R.SHELVES, rng = KitchenRoomPaint.rng(Math.floor(performance.now()) % 997 + 1);
        const span = G.ix1 - G.ix0, lip = G.D.floor + 0.04;
        if (G.D.wave) { this.openWave(G, rng); return; }
        // Нижний отсек: вал холодного воздуха переваливает через порог,
        // стекает по цоколю и расползается по полу к игроку.
        // Клубы широкие и внахлёст — сливаются в пелену, а не в комки.
        for (let i = 0; i < 8; i++) {
            const x = G.ix0 + span * (i + 0.5) / 8 + (rng() - 0.5) * 0.04;
            this.puff({ from: [x, lip, G.zf - 0.02], to: [x + (i - 3.5) * 0.06 + (rng() - 0.5) * 0.06, 0.01, G.zf - 0.4 - rng() * 0.25],
                w: 0.42, h: 0.17, s0: 0.5, s1: 2.0, ms: 1800 + rng() * 700, delay: i * 40 + rng() * 120,
                peak: 0.85, v: i, rot: (rng() - 0.5) * 16 });
        }
        // Морозилка: короткий холодный выдох из-под её порога.
        for (let i = 0; i < 4; i++) {
            const x = G.ix0 + span * (i + 0.5) / 4;
            this.puff({ from: [x, G.upBot + 0.03, G.zf - 0.01], to: [x + (rng() - 0.5) * 0.08, G.upBot - 0.12, G.zf - 0.1],
                w: 0.34, h: 0.13, s0: 0.5, s1: 1.6, ms: 1300 + rng() * 300, delay: 60 + i * 50, peak: 0.7, v: i + 1 });
        }
        // Пока открыто — тонкая струйка, без конца (видеокарта, без таймеров).
        [0, 1, 2].forEach(i => {
            const x = G.ix0 + span * (0.25 + i * 0.25);
            this.puff({ from: [x, lip, G.zf - 0.02], to: [x + (i - 1) * 0.08, 0.01, G.zf - 0.45],
                w: 0.4, h: 0.16, s0: 0.55, s1: 1.9, ms: 3000, delay: 900 + i * 1000, peak: 0.5, v: i, loop: true });
        });
        [0, 1].forEach(i => {
            const x = G.ix0 + span * (0.33 + i * 0.34);
            this.puff({ from: [x, G.upBot + 0.03, G.zf - 0.01], to: [x, G.upBot - 0.11, G.zf - 0.08],
                w: 0.3, h: 0.11, s0: 0.5, s1: 1.5, ms: 2600, delay: 1100 + i * 1300, peak: 0.4, v: i + 2, loop: true });
        });
        // Блик по стеклу: свет вспыхнул — по кромке и по верху каждой полки
        // пробегает отсвет, сверху вниз с задержкой.
        // У старого вместо стекла решётки — блестеть нечему.
        const zg = G.zf + 0.015, sp = this.sprites();
        if (G.D.art === 'retro') S.forEach((s, i) => {
            const y = s.y, pr = (x, yy, z) => R.project(x, yy, z);
            const edge = [pr(G.ix0, y, zg), pr(G.ix1, y, zg), pr(G.ix1, y - 0.014, zg), pr(G.ix0, y - 0.014, zg)];
            const top = [pr(G.ix0, y, zg), pr(G.ix1, y, zg), pr(G.ix1, y, G.iz1), pr(G.ix0, y, G.iz1)];
            const W = edge[1].x - edge[0].x;
            this.glint(edge, sp.streak, W * 0.35, 160 + i * 110, 620);
            this.glint(top, sp.sheen, W * 0.22, 200 + i * 110, 700);
        });
    },

    // Пищеблок оторвали от полки морозилки: из-под него выдыхает холод —
    // клубы от подошвы в стороны и к игроку, оседая (холодное тяжелее), и
    // переваливают через порог морозилки на раму. Белое на белой морозилке
    // не видно — клуб читается там, где сползает на раму и нижний отсек.
    // Клубы лежат под svg, кирпича в этот миг на полке уже нет — он в руке.
    exhale() {
        if (!this.group) return;
        const G = this.geo(), F = G.R.FRIDGE, y = G.upBot + 0.03;
        const x = (F.x0 + F.x1) / 2, z = G.zf + KITCHEN_ART.SOLE_Z;
        const rng = KitchenRoomPaint.rng(Math.floor(performance.now()) % 983 + 1);
        for (let i = 0; i < 6; i++) {
            const off = (i - 2.5) * 0.045;
            this.puff({ from: [x + off, y + 0.02, z], to: [x + off * 3 + (rng() - 0.5) * 0.05, y - 0.3 - rng() * 0.08, z - 0.3 - rng() * 0.12],
                w: 0.22, h: 0.1, s0: 0.45, s1: 2.2, ms: 1300 + rng() * 500, delay: rng() * 80,
                peak: 0.95, v: i, rot: (rng() - 0.5) * 20 });
        }
    },

    // ---------- ПЛОТЬ: ЧЕРВИ РАСПОЛЗЛИСЬ ----------
    // Холст дальше стоит, а живёт всё здесь: летят комья и брызги слизи,
    // бьётся сердце на перемычке, полки дышат светом желёз, из-за костей
    // свешиваются и покачиваются хвосты, вверх плывут споры. Только
    // transform и opacity у готовых картинок.
    openWave(G, rng) {
        const R = G.R, P = KitchenRoomPaint, S = R.SHELVES, sp = this.sprites(), fl = this.fleshSprites(), pr = (x, y, z) => R.project(x, y, z);
        const F = R.FRIDGE, k = R.CAM.f / (F.z0 - R.CAM.z), cx = (G.ix0 + G.ix1) / 2, tap = G.D.tap, loop = (d, frames, o) => { if (d.animate) d.animate(frames, Object.assign({ iterations: Infinity, easing: 'ease-in-out', fill: 'backwards' }, o)); };
        for (let i = 0; i < 26; i++) {
            const a = i / 26 * 6.283 + rng() * 0.3, d0 = 0.03 + rng() * 0.1, d1 = d0 + 0.12 + rng() * 0.3, sz = (0.014 + rng() * 0.026) * k;
            const p = pr(cx + Math.cos(a) * d0, tap + Math.sin(a) * d0, G.zf - 0.1), dx = Math.cos(a) * (d1 - d0) * k, dy = -Math.sin(a) * (d1 - d0) * k;
            const d = this.div(this.group, p.x - sz / 2, p.y - sz / 2, sz, sz, fl.bits[i % 3]);
            if (!d.animate) continue;
            // Летит вверх-вбок и падает: комья тяжёлые.
            d.animate([{ transform: 'translate(0,0) scale(0.3)', opacity: 0 },
                { transform: `translate(${(dx * 0.5).toFixed(1)}px, ${(dy * 0.7 - 12).toFixed(1)}px) scale(1) rotate(80deg)`, opacity: 1, offset: 0.3 },
                { transform: `translate(${dx.toFixed(1)}px, ${(dy + 90).toFixed(1)}px) scale(0.7) rotate(240deg)`, opacity: 0 }],
            { duration: 650 + rng() * 500, delay: rng() * 260, easing: 'cubic-bezier(0.3, 0.3, 0.7, 1)', fill: 'both' }).onfinish = () => d.remove();
        }
        // Дыхание: свет желёз набухает и спадает, полка за полкой.
        S.forEach((s, i) => [G.ix0 + 0.07, G.ix1 - 0.03].forEach((x, j) => {
            const q = pr(x, s.y - 0.09, G.iz1 - 0.04), w = 0.42 * k;
            loop(this.div(this.group, q.x - w / 2, q.y - w / 2, w, w, fl.glow), [{ opacity: 0.12, transform: 'scale(0.86)' }, { opacity: 0.8, transform: 'scale(1.06)' }, { opacity: 0.12, transform: 'scale(0.86)' }], { duration: 3600, delay: 900 + i * 380 + j * 160 });
        }));
        // Сердце — поверх нарисованного на холсте, чуть крупнее в ударе.
        const h = pr(cx, F.split + 0.004, F.z0 + 0.014), w = fl.heart.w * k, hd = this.div(this.group, h.x - w / 2, h.y - w / 2, w, w, fl.heart.url);
        loop(hd, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.17)', offset: 0.1 }, { transform: 'scale(1.02)', offset: 0.22 }, { transform: 'scale(1.12)', offset: 0.33 }, { transform: 'scale(1)', offset: 0.5 }, { transform: 'scale(1)', opacity: 1 }], { duration: 1050, delay: 1350, fill: 'none', easing: 'ease-out' });
        hd.style.opacity = 0;
        this.heart = hd;
        if (hd.animate) hd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 1250, fill: 'forwards' });
        // Хвосты из-за костей: висят корнем за рамой и покачиваются.
        [[G.ix0 - 0.012, 1.6, -52, 1, 0.17], [G.ix1 + 0.012, 1.52, 48, 0, 0.18], [G.ix0 - 0.012, 1.07, -66, 2, 0.13], [G.ix1 + 0.012, 1.0, 62, 1, 0.15], [G.ix1 + 0.012, 0.76, 40, 2, 0.13], [G.ix0 - 0.014, 0.66, -48, 0, 0.12]].forEach(([x, y, rot, v, len], i) => {
            const q = pr(x, y, F.z0 + 0.01), hh = len * k, ww = hh * 0.5, d = this.div(this.group, q.x - ww / 2, q.y - hh * 0.06, ww, hh, fl.tail[v]);
            d.style.transformOrigin = '50% 6%';
            const t = (a, sy) => `rotate(${(rot + a).toFixed(1)}deg) scaleY(${sy})`;
            if (d.animate) d.animate([{ transform: t(0, 0.05), opacity: 0 }, { transform: t(0, 1), opacity: 1 }], { duration: 520, delay: 900 + i * 110, easing: 'cubic-bezier(0.2, 0.9, 0.4, 1.2)', fill: 'backwards' })
                .onfinish = () => loop(d, [{ transform: t(0, 1) }, { transform: t(9, 0.93) }, { transform: t(-3, 1.05) }, { transform: t(-10, 0.96) }, { transform: t(0, 1) }], { duration: 2300 + i * 310 });
            d.style.transform = t(0, 1);
        });
        // Споры.
        for (let i = 0; i < 9; i++) {
            const x = G.ix0 + (G.ix1 - G.ix0) * (0.08 + rng() * 0.84), y = 0.6 + rng() * 0.75, q = pr(x, y, G.zf), sz = (0.008 + rng() * 0.009) * k, dy = -(0.18 + rng() * 0.2) * k, dx = (rng() - 0.5) * 0.12 * k;
            loop(this.div(this.group, q.x - sz / 2, q.y - sz / 2, sz, sz, fl.spore), [{ transform: 'translate(0,0) scale(0.5)', opacity: 0 }, { transform: `translate(${(dx * 0.7).toFixed(1)}px, ${(dy * 0.4).toFixed(1)}px)`, opacity: 0.95, offset: 0.4 }, { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.6)`, opacity: 0 }], { duration: 4200 + rng() * 2600, delay: 900 + i * 460, easing: 'linear' });
        }
        // Холод из пасти: выдох и тонкая пелена, пока открыто.
        const span = G.ix1 - G.ix0;
        for (let i = 0; i < 6; i++) {
            const x = G.ix0 + span * (i + 0.5) / 6;
            this.puff({ from: [x, G.upBot + 0.02, G.zf - 0.01], to: [x + (rng() - 0.5) * 0.12, G.upBot - 0.2, G.zf - 0.12], w: 0.34, h: 0.14, s0: 0.5, s1: 1.8, ms: 1400 + rng() * 400, delay: 300 + i * 40, peak: 0.6, v: i });
        }
        [0, 1, 2].forEach(i => {
            const x = G.ix0 + span * (0.22 + i * 0.28);
            this.puff({ from: [x, G.upBot + 0.02, G.zf - 0.01], to: [x + (i - 1) * 0.05, G.upBot - 0.15, G.zf - 0.08], w: 0.32, h: 0.12, s0: 0.5, s1: 1.6, ms: 3200, delay: 1300 + i * 1050, peak: 0.34, v: i, loop: true });
        });
    },
    // Картинки — теми же руками, что и сам холодильник (KitchenRoomPaint):
    // художнику на время подставляется маленький холст.
    fleshSprites() {
        if (this._fl) return this._fl;
        const P = KitchenRoomPaint, O = PALETTE.kitchenFridges.flesh;
        const make = (w, h, draw) => {
            const c = document.createElement('canvas'), was = [P.ctx, P.k, P.C]; c.width = w; c.height = h;
            P.ctx = c.getContext('2d'); P.k = 1; P.C = Object.assign({}, was[2] || PALETTE.kitchenRoom, { fridge: O });
            try { draw(P.ctx); } finally { P.ctx = was[0]; P.k = was[1]; P.C = was[2]; }
            return c.toDataURL();
        };
        const spot = (stops, r) => make(r * 2, r * 2, g => { const q = g.createRadialGradient(r, r, 0, r, r, r); stops.forEach(s => q.addColorStop(s[0], P.A(s[1], s[2]))); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); });
        const bit = (col, wet) => make(40, 40, () => P.fleshTube([[9, 24, 3], [12, 22, 8], [19, 20, 11], [27, 18, 9], [32, 17, 3]].map(q => ({ x: q[0], y: q[1], r: q[2] })), col, { wet }));
        const tail = i => make(80, 160, () => {
            const p = []; for (let j = 0; j <= 18; j++) { const u = j / 18; p.push({ x: 40 + Math.sin(u * 5.4) * 11 * u, y: 8 + u * 142, r: 15 * (1 - u * 0.62) * (u > 0.93 ? 0.6 : 1) }); }
            P.fleshTube(p, O.worms[i], { rings: 1, wet: 0.72, belt: i ? null : [4, 7] });
        });
        return this._fl = {
            bits: [bit(O.mud, 0), bit(O.slime, 0.9), bit(O.cup, 0.8)],
            glow: spot([[0, O.glow, 0.5], [0.4, O.glowLo, 0.22], [1, O.glowLo, 0]], 48),
            spore: spot([[0, O.glowHi, 1], [0.35, O.glow, 0.8], [1, O.glow, 0]], 10),
            tail: [tail(0), tail(2), tail(3)],
            // 0.048 м — размер сердца на перемычке (fleshDoors); поле вокруг —
            // под сосуды и ореол.
            heart: { w: 0.048 * 5, url: make(300, 300, () => P.fleshHeart(150, 150, 60, 0.6)) }
        };
    },

    // Новый холодильник встал на место старого: облако, как от упавшей
    // коробки, и блик по лицу сверху вниз.
    arrive() {
        if (!this.root) return;
        this.close();
        const g = document.createElement('div');
        g.className = 'kt-fx-group';
        this.root.appendChild(g);
        this.group = g;
        const R = KITCHEN_ROOM, F = R.FRIDGE, rng = KitchenRoomPaint.rng(Math.floor(performance.now()) % 991 + 1), z = F.z0 - 0.02;
        for (let i = 0; i < 16; i++) {
            const a = i / 16 * 6.283, x = (F.x0 + F.x1) / 2 + Math.cos(a) * 0.32, y = i % 3 ? 0.08 + rng() * 0.1 : F.h * (0.3 + rng() * 0.6);
            this.puff({ from: [x, y, z], to: [x + Math.cos(a) * 0.35, y + (i % 3 ? 0.05 : 0.2), z], w: 0.6, h: 0.32, s0: 0.5, s1: 1.7, ms: 900 + rng() * 500, delay: rng() * 90, peak: 0.95, v: i, rot: (rng() - 0.5) * 30 });
        }
        const pr = (x, y) => R.project(x, y, F.z0), face = [pr(F.x0, F.h), pr(F.x1, F.h), pr(F.x1, 0.07), pr(F.x0, 0.07)];
        this.glint(face, this.sprites().streak, (face[1].x - face[0].x) * 0.6, 420, 900);
        setTimeout(() => { if (this.group === g) this.close(); }, 1900);
    },

    // Дверь пошла закрываться: всё тает и убирается.
    close() {
        const g = this.group;
        this.group = null;
        if (!g) return;
        // Сердце с перемычки уезжает на холсте — здешнее убрать сразу, иначе
        // пока слой тает, их два.
        if (this.heart) { this.heart.remove(); this.heart = null; }
        if (!g.animate) { g.remove(); return; }
        g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => g.remove();
    },

    clear() {
        this.group = null;
        if (this.root) this.root.innerHTML = '';
    }
};

if (typeof window !== 'undefined') window.KitchenRoomFx = KitchenRoomFx;
