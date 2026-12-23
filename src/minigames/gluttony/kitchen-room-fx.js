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
            R, zf: Fr.z0 + KitchenRoomPaint.FRIDGE_T, ix0: Fr.x0 + w, ix1: Fr.x1 - w,
            iz1: Fr.z1 - w, upBot: Fr.split + w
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
        const span = G.ix1 - G.ix0;
        // Нижний отсек: вал холодного воздуха переваливает через порог,
        // стекает по цоколю и расползается по полу к игроку.
        // Клубы широкие и внахлёст — сливаются в пелену, а не в комки.
        for (let i = 0; i < 8; i++) {
            const x = G.ix0 + span * (i + 0.5) / 8 + (rng() - 0.5) * 0.04;
            this.puff({ from: [x, 0.14, G.zf - 0.02], to: [x + (i - 3.5) * 0.06 + (rng() - 0.5) * 0.06, 0.01, G.zf - 0.4 - rng() * 0.25],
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
            this.puff({ from: [x, 0.13, G.zf - 0.02], to: [x + (i - 1) * 0.08, 0.01, G.zf - 0.45],
                w: 0.4, h: 0.16, s0: 0.55, s1: 1.9, ms: 3000, delay: 900 + i * 1000, peak: 0.5, v: i, loop: true });
        });
        [0, 1].forEach(i => {
            const x = G.ix0 + span * (0.33 + i * 0.34);
            this.puff({ from: [x, G.upBot + 0.03, G.zf - 0.01], to: [x, G.upBot - 0.11, G.zf - 0.08],
                w: 0.3, h: 0.11, s0: 0.5, s1: 1.5, ms: 2600, delay: 1100 + i * 1300, peak: 0.4, v: i + 2, loop: true });
        });
        // Блик по стеклу: свет вспыхнул — по кромке и по верху каждой полки
        // пробегает отсвет, сверху вниз с задержкой.
        const zg = G.zf + 0.015, sp = this.sprites();
        ['meat', 'veg', 'spice'].forEach((k, i) => {
            const y = S[k], pr = (x, yy, z) => R.project(x, yy, z);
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
        const G = this.geo(), R = G.R, F = R.FRIDGE, y = R.SHELVES.freezer;
        const x = (F.x0 + F.x1) / 2, z = G.zf + KITCHEN_ART.SOLE_Z;
        const rng = KitchenRoomPaint.rng(Math.floor(performance.now()) % 983 + 1);
        for (let i = 0; i < 6; i++) {
            const off = (i - 2.5) * 0.045;
            this.puff({ from: [x + off, y + 0.02, z], to: [x + off * 3 + (rng() - 0.5) * 0.05, y - 0.3 - rng() * 0.08, z - 0.3 - rng() * 0.12],
                w: 0.22, h: 0.1, s0: 0.45, s1: 2.2, ms: 1300 + rng() * 500, delay: rng() * 80,
                peak: 0.95, v: i, rot: (rng() - 0.5) * 20 });
        }
    },

    // Дверь пошла закрываться: всё тает и убирается.
    close() {
        const g = this.group;
        this.group = null;
        if (!g) return;
        if (!g.animate) { g.remove(); return; }
        g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => g.remove();
    },

    clear() {
        this.group = null;
        if (this.root) this.root.innerHTML = '';
    }
};

if (typeof window !== 'undefined') window.KitchenRoomFx = KitchenRoomFx;
