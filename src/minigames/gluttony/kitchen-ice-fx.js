// ================= КУХНЯ: КУСКИ ИНЕЯ, КРОШКА, СНЕЖНАЯ ПЫЛЬ =================
// Частицы морозилки (план 35, п. 1.3): вырвали пищеблок — кромка инея
// разлетается, вернули — снег выбивает из ниши. Ни искр, ни сияния: это
// бытовая морозилка, а не волшебный лёд (игрок).
//
// ---------- ПОЧЕМУ СВОЙ ХОЛСТ ----------
// Сотня осколков узлами svg красила бы всю кухню каждый кадр (ловушка 37).
// Здесь — один холст поверх неё: готовые картинки ставятся drawImage с
// поворотом, цикл живёт, пока есть хоть одна частица, потом холст прячется.
//
// ---------- КООРДИНАТЫ ----------
// Стейдж (390×844), как у переднего плана кухни; место холста на экране
// считает SvgSpace — по точкам svg, а не по пикселям окна.
const KitchenIceFx = {
    AREA: { x: 0, y: 70, w: 390, h: 650 },   // морозилка и всё, куда долетают осколки
    G: 1500,                                 // тяжесть, точек/с²
    K: 1.4,                                  // точек холста на точку экрана, см. place()
    MAX: 190,                                // больше частиц не заводим
    list: [],
    later: [],

    mount(svg) {
        this.svg = svg;
        if (this.cv && this.cv.isConnected) return;
        const c = this.cv = document.createElement('canvas');
        c.className = 'kt-ice-fx';
        c.style.display = 'none';
        svg.parentNode.insertBefore(c, svg.nextSibling);
        this.g = c.getContext('2d');
    },
    // Место и плотность — при каждом запуске: окно могло смениться. Плотность
    // ниже экранной нарочно: цена кадра здесь — площадь холста, а не число
    // частиц (на 2.0 кадр был вдвое дороже), а у летящего осколка кромку
    // всё равно не разглядеть.
    place() {
        const A = this.AREA, c = this.cv, host = c.parentNode;
        const p = SvgSpace.toLocal(this.svg, A.x, A.y, host), q = SvgSpace.toLocal(this.svg, A.x + A.w, A.y + A.h, host);
        const w = q.x - p.x, h = q.y - p.y, k = Math.min(this.K, window.devicePixelRatio || 1);
        const W = Math.round(w * k), H = Math.round(h * k);
        if (c.width !== W || c.height !== H) { c.width = W; c.height = H; this.dirty = null; }
        c.style.left = p.x.toFixed(1) + 'px'; c.style.top = p.y.toFixed(1) + 'px';
        c.style.width = w.toFixed(1) + 'px'; c.style.height = h.toFixed(1) + 'px';
        this.k = W / A.w;
    },

    // ---------- КАРТИНКИ ----------
    sprites() {
        if (this._sp) return this._sp;
        const I = PALETTE.kitchenScene.ice, A = (h, a) => KitchenRoomPaint.A(h, a), S = 64;
        const make = (fn) => {
            const c = document.createElement('canvas');
            c.width = c.height = S;
            const g = c.getContext('2d');
            g.translate(S / 2, S / 2);
            fn(g);
            return c;
        };
        const glow = (g, r, stops) => {
            const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
            stops.forEach(s => gr.addColorStop(s[0], s[1]));
            g.fillStyle = gr; g.fillRect(-S / 2, -S / 2, S, S);
        };
        // Клуб: белое ядро и голубая кайма. Чисто белый на белой морозилке
        // не виден — читается он каймой.
        const rnd = KitchenRoomPaint.rng(17);
        const puff = () => make(g => {
            for (let i = 0; i < 7; i++) {
                g.save();
                g.translate((rnd() - 0.5) * 24, (rnd() - 0.5) * 18);
                glow(g, 12 + rnd() * 7, [[0, A(I[5], 0.6)], [0.5, A(I[4], 0.32)], [0.8, A(I[3], 0.1)], [1, A(I[3], 0)]]);
                g.restore();
            }
        });
        const flake = make(g => {
            glow(g, 30, [[0, I[5]], [0.45, I[5]], [0.62, A(I[2], 0.85)], [0.8, A(I[2], 0.2)], [1, A(I[2], 0)]]);
        });
        const flash = make(g => glow(g, 32, [[0, I[5]], [0.35, A(I[5], 0.8)], [0.7, A(I[4], 0.3)], [1, A(I[4], 0)]]));
        return this._sp = { puff: [puff(), puff(), puff()], flake, flash };
    },

    // ---------- ЧАСТИЦЫ ----------
    // img — холст, s — размер в точках стейджа, ttl — секунды жизни.
    add(o) {
        if (!this.g) return;
        // Телефон не успевает — реже сыплем то, чего не хватятся: пыль и снег.
        if (this.lag > 0.03 && (o.soft || o.sway) && Math.random() < 0.6) return;
        if (this.list.length >= this.MAX) this.list.shift();
        this.list.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, s: 10, grow: 0, ttl: 0.7, t: 0, a: 1, g: 0, drag: 0, flip: 0, ph: Math.random() * 6 }, o));
        this.run();
    },
    // Кусок кромки (KitchenIcePaint.parts): той же картинкой, что стояла.
    piece(part, x, y, u, rot, v) {
        this.add(Object.assign({ img: part.img, box: part, x, y, s: u, r: rot, g: this.G, ttl: 1.1 }, v));
    },
    // Осколки: n штук из точки (или с отрезка w) конусом dir ± spread.
    // floor — линия полки: часть осколков об неё стучит и остаётся лежать.
    shards(n, x, y, o) {
        const sp = KitchenIcePaint.shards(), R = Math.random;
        for (let i = 0; i < n; i++) {
            const a = o.dir + (R() - 0.5) * 2 * (o.spread == null ? 0.6 : o.spread), v = o.v * (0.35 + R() * 0.85);
            this.add({ img: sp[Math.floor(R() * sp.length)], x: x + (R() - 0.5) * (o.w || 0), y: y + (R() - 0.5) * (o.h || 0),
                vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: R() * 6.3, vr: (R() - 0.5) * 22, flip: 5 + R() * 11,
                s: (o.s || 14) * (0.35 + R() * R() * 1.1), g: this.G, ttl: (o.ttl || 0.8) * (0.75 + R() * 0.5),
                floor: o.floor && R() < 0.45 ? o.floor + R() * 5 : 0 });
        }
    },
    dust(n, x, y, o) {
        const sp = this.sprites().puff, R = Math.random;
        for (let i = 0; i < n; i++) {
            const a = o.dir + (R() - 0.5) * 2 * (o.spread == null ? 3.2 : o.spread), v = o.v * (0.3 + R() * 0.8);
            this.add({ img: sp[i % 3], x: x + (R() - 0.5) * (o.w || 0), y: y + (R() - 0.5) * (o.h || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7,
                s: (o.s || 34) * (0.7 + R() * 0.6), grow: 1.45, drag: 3.4, g: 24, a: o.a || 0.8, soft: 1,
                ttl: (o.ttl || 0.8) * (0.7 + R() * 0.6) });
        }
    },
    // Снежинки-точки: вылетают и оседают медленно, покачиваясь.
    snow(n, x, y, o) {
        const im = this.sprites().flake, R = Math.random;
        for (let i = 0; i < n; i++) {
            const a = R() * 6.3, v = (o.v || 90) * (0.2 + R());
            this.add({ img: im, x: x + (R() - 0.5) * (o.w || 0), y: y + (R() - 0.5) * (o.h || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0),
                s: 2.4 + R() * 3.6, drag: 2.6, g: 150, sway: 14, ttl: (o.ttl || 1.1) * (0.6 + R() * 0.7) });
        }
    },
    flash(x, y, s, a, ttl) {
        this.add({ img: this.sprites().flash, x, y, s, grow: 0.5, a, ttl: ttl || 0.2, soft: 1 });
    },
    // Отложенное — по часам цикла, а не setTimeout: прервали — забыли всё
    // разом (hush), и крошка не сыплется из льда, которого уже нет.
    at(ms, fn) {
        this.later.push({ t: ms / 1000, fn });
        this.run();
    },
    hush() { this.later = []; },
    clear() {
        this.list = [];
        this.later = [];
        if (this.cv) this.cv.style.display = 'none';
    },

    // ---------- ЦИКЛ ----------
    run() {
        if (this._raf || !this.g) return;
        this.place();
        this.cv.style.display = 'block';
        this._last = 0;
        const step = (now) => {
            this._raf = 0;
            const dt = this._last ? Math.min(0.04, (now - this._last) / 1000) : 1 / 60;
            this._last = now;
            this.lag = (this.lag || dt) * 0.85 + dt * 0.15;
            const due = this.later.filter(l => (l.t -= dt) <= 0);
            this.later = this.later.filter(l => l.t > 0);
            due.forEach(l => l.fn());
            this.draw(dt);
            if (this.list.length || this.later.length) this._raf = requestAnimationFrame(step);
            else this.cv.style.display = 'none';
        };
        this._raf = requestAnimationFrame(step);
    },
    draw(dt) {
        const g = this.g, k = this.k, A = this.AREA;
        // Стирается только то, где рисовали в прошлый кадр.
        const D = this.dirty || [0, 0, this.cv.width, this.cv.height], N = [1e9, 1e9, -1e9, -1e9];
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(D[0], D[1], D[2] - D[0], D[3] - D[1]);
        const mark = (x, y, r) => { N[0] = Math.min(N[0], x - r); N[1] = Math.min(N[1], y - r); N[2] = Math.max(N[2], x + r); N[3] = Math.max(N[3], y + r); };
        this.list = this.list.filter(p => {
            p.t += dt;
            const u = p.t / p.ttl;
            if (u >= 1) return false;
            const drag = p.drag ? Math.exp(-dt * p.drag) : 1;
            p.vx *= drag; p.vy = p.vy * drag + p.g * dt;
            p.x += p.vx * dt + (p.sway ? Math.sin(p.t * 7 + p.ph) * p.sway * dt : 0);
            p.y += p.vy * dt;
            p.r += p.vr * dt;
            if (p.floor && p.y > p.floor && p.vy > 0) {      // стукнулся о полку
                p.y = p.floor;
                p.vy *= -0.32; p.vx *= 0.55; p.vr *= 0.4;
                if (Math.abs(p.vy) < 40) { p.vy = 0; p.g = 0; p.vx = 0; p.vr = 0; p.flip = 0; p.floor = 0; }
            }
            if (p.y > A.y + A.h + 40) return false;
            // Осколок держит цвет до конца и тает быстро, пыль — всю жизнь.
            const a = p.a * (p.soft ? Math.min(1, u * 9) * (1 - u) * (1.35 - 0.35 * u) : Math.min(1, (1 - u) * 4));
            g.globalAlpha = Math.max(0, Math.min(1, a));
            const X = (p.x - A.x) * k, Y = (p.y - A.y) * k;
            const c = Math.cos(p.r), s = Math.sin(p.r);
            // Кувыркается: сжатие поперёк — осколок поворачивается ребром.
            const f = p.flip ? Math.cos(p.t * p.flip + p.ph) : 1, fx = p.flip ? (Math.abs(f) < 0.22 ? 0.22 : f) : 1;
            if (p.box) {
                const z = p.s * (1 + p.grow * u) * k, B = p.box;
                g.setTransform(c * z, s * z, -s * z, c * z, X, Y);
                g.drawImage(p.img, B.x, B.y, B.w, B.h);
                mark(X, Y, (B.w + B.h) * z);
                return true;
            }
            const S = p.s * (1 + p.grow * u) * k;
            g.setTransform(c * fx, s * fx, -s, c, X, Y);
            g.drawImage(p.img, -S / 2, -S / 2, S, S);
            mark(X, Y, S * 0.75);
            return true;
        });
        g.globalAlpha = 1;
        this.dirty = [Math.max(0, N[0] - 2), Math.max(0, N[1] - 2), Math.min(this.cv.width, N[2] + 2), Math.min(this.cv.height, N[3] + 2)];
        if (this.dirty[2] <= this.dirty[0] || this.dirty[3] <= this.dirty[1]) this.dirty = [0, 0, 1, 1];
    }
};

if (typeof window !== 'undefined') window.KitchenIceFx = KitchenIceFx;
