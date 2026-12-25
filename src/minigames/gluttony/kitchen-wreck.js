// ================= КУХНЯ: ДВИГАТЕЛЬ РАЗГРОМА =================
// План 35, п. 2.9. Холсты, частицы, тряска, замедление, повреждения фона.
// ЧТО и КОГДА ломается — kitchen-wreck-show.js, рисунки — -paint.js.
//
// ---------- ХОЛСТЫ ----------
// over  — поверх svg кухни: пила, обломки, пыль, искры. Живёт, пока идёт
//         разгром. Один, во весь стейдж: пока он работает, svg под ним стоит
//         неподвижно и не перекрашивается — это и делает разгром дешёвым.
// dust  — два крошечных холста под ним и над ним: пыль и дым. Мутному
//         чёткость не нужна, а во весь размер одни клубы стоили дороже всего
//         остального вместе (замер: 20–50 мс из 70 программной заливкой).
// under — в узле фона (.kt-bg-cam), то есть едет вместе с камерой: дыры,
//         разрезы, осевшая стружка, переломленный стол. Рисуется только когда
//         что-то сломалось. Живёт, пока камера у стола; дальше разгром
//         рисует сама выпечка кухни (kitchen-wreck-room.js) — до следующей
//         готовки.
//
// ---------- ЗАПЕЧЁННОЕ И ЖИВОЕ ----------
// Обломки, дыры и путь пилы готовы заранее; вживую считается только полёт —
// баллистика без столкновений. Кусок, летящий в камеру (vz), растёт от
// середины кадра: перспектива вместо третьего измерения.
const KitchenWreck = {
    K: 2,                    // точек холста на точку стейджа, не гуще экрана
    MAX: 280,
    G: 1500,
    EYE: { x: 195, y: 440, d: 620 },     // куда сходится полёт в камеру
    low: 696, high: 738,     // между этими линиями щепа оседает: дальше — ещё доска
    lies: null,              // лежит ли упавшее в (x, y); null — на столе нарезки
    DUST: 0.4,               // плотность холстов пыли
    LAG: 0.036,              // кадр длиннее — телефон не успевает (30 к/с в
                             // режиме экономии сюда не попадают)
    list: [], sparks: [], glass: [], board: [],
    on: false,

    mount(svg) {
        this.svg = svg;
        if (this.cv && this.cv.isConnected) return;
        [this.dustA, this.cv, this.dustB] = ['kt-wreck-dust', 'kt-wreck', 'kt-wreck-dust'].map(n => {
            const c = document.createElement('canvas');
            c.className = 'kt-ice-fx ' + n;
            c.style.display = 'none';
            return c;
        });
        svg.after(this.dustA, this.cv, this.dustB);
        this.g = this.cv.getContext('2d');
    },

    // ---------- НАЧАЛО И КОНЕЦ ----------
    open() {
        if (this.on) return;
        this.on = true;
        this.list = []; this.sparks = []; this.glass = []; this.board = []; this.later = [];
        this.done = 0; this.broken = false; this.low = 696; this.high = 738; this.lies = null;
        this.power = 0; this.zoom = 0; this.tilt = 0; this.slow = 1; this.slowTo = 1; this.white = 0; this.ph = 0; this.lag = 0;
        const c = this.cv, host = c.parentNode, p = SvgSpace.toLocal(this.svg, 0, 0, host), q = SvgSpace.toLocal(this.svg, 390, 844, host);
        const w = q.x - p.x, h = q.y - p.y, k = Math.min(this.K, Math.max(1, (window.devicePixelRatio || 1) * w / 390));
        this.size(k);
        [this.dustA, this.dustB].forEach(d => { d.width = Math.round(390 * this.DUST); d.height = Math.round(844 * this.DUST); });
        [this.dustA, c, this.dustB].forEach(n => Object.assign(n.style, { left: p.x.toFixed(1) + 'px', top: p.y.toFixed(1) + 'px', width: w.toFixed(1) + 'px', height: h.toFixed(1) + 'px', display: 'block',
            transformOrigin: `${(host.clientWidth / 2 - p.x).toFixed(1)}px ${(host.clientHeight / 2 - p.y).toFixed(1)}px` }));
        this.shakers = [KitchenRoomLayer.el, this.svg, this.dustA, c, this.dustB];
        this.shakers.forEach(n => { n.style.willChange = 'transform'; });
        this.underOpen();
        this.run();
    },
    size(k) { this.cv.width = Math.round(390 * k); this.cv.height = Math.round(844 * k); this.k = this.cv.width / 390; },
    underOpen() {
        const L = KitchenRoomLayer, bg = L.keep;
        if (!bg) return;
        const u = this.under = this.under || document.createElement('canvas');
        u.width = bg.width; u.height = bg.height;
        u.style.display = '';
        L.camEl.insertBefore(u, L.camEl.querySelector('.kt-bg-fx'));
        L.place(u, bg.view);
        this.ug = u.getContext('2d');
        this.ug.setTransform(u.width / 390, 0, 0, u.width / 390, 0, 0);
        this.bg = bg;
    },
    // Занавес: пила отработала, живого больше нет. Следы на фоне остаются.
    rest() {
        this.on = false;
        cancelAnimationFrame(this._raf); this._raf = 0;
        this.list = []; this.sparks = []; this.glass = []; this.board = []; this.later = []; this.tick = null;
        [this.dustA, this.cv, this.dustB].forEach(c => { if (c) { c.style.display = 'none'; c.width = 0; c.height = 0; } });
        // Стол уже упал — его картинки больше не нужны.
        ['behind', 'fallen'].forEach(n => { const q = KitchenWreckPaint.cache[n]; if (q) q.c.width = q.c.height = 0; delete KitchenWreckPaint.cache[n]; });
        (this.shakers || []).forEach(n => { n.style.transform = ''; n.style.willChange = ''; });
        this.shakers = null;
        this.tableNow = null;
    },
    // Камера ушла от стола: разгром теперь в самой выпечке (scene), холст
    // следов — в ноль. Общий вид перепекается, пока его не видно.
    fold() {
        if (!KitchenRoomPaint.wreck || !this.ug) return;
        this.wipe();
        KitchenRoomLayer.bakeBase();
    },
    // Плита после строительного миксера (kitchen-beton-show.js). Там ничего не
    // меняет формы — только следы поверх фона, поэтому холст следов и есть
    // картинка: ужатый вдвое, он ложится в выпечку любого кадра на своё место.
    keepMess() {
        const u = this.under, v = this.bg && this.bg.view;
        if (!u || !v) return;
        const c = document.createElement('canvas');
        c.width = 390; c.height = 844;
        c.getContext('2d').drawImage(u, 0, 0, 390, 844);
        KitchenRoomPaint.mess = { c, v };
        KitchenRoomLayer.bakeBase();
    },
    // Всё как было: новая готовка (resetAll сразу печёт общий вид заново) или
    // уход с кухни.
    clear() {
        this.rest();
        KitchenRoomPaint.wreck = null;
        KitchenRoomPaint.mess = null;
        this.wipe();
    },
    wipe() {
        if (this.under) { this.under.style.display = 'none'; this.under.width = 0; this.under.height = 0; }
        this.ug = this.bg = null;
    },

    // ---------- ЧАСТИЦЫ ----------
    add(o) {
        if (!this.on) return null;
        // Телефон не успевает — реже сыплем то, чего не хватятся.
        if (this.lag > this.LAG && o.soft && Math.random() < 0.5) return null;
        if (this.list.length >= this.MAX) {
            const i = this.list.findIndex(p => !p.keep);
            this.list.splice(Math.max(0, i), 1);
        }
        const p = Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, vr: 0, s: 1, grow: 0, ttl: 1, t: 0, a: 1, g: this.G, drag: 0, flip: 0, ph: Math.random() * 6 }, o);
        this.list.push(p);
        return p;
    },
    // Обломок (KitchenWreckPaint.shard) — в полёт со своего места.
    fly(q, v) {
        return this.add(Object.assign({ img: q.img, box: q.box, x: q.x + (q.dx || 0), y: q.y + (q.dy || 0), r: q.rot || 0, ttl: 1.7, keep: 1 }, v));
    },
    // n картинок из набора — веером dir ± spread. o: v, s, w, h, land — оседает.
    spray(imgs, n, x, y, o) {
        const R = Math.random, K = KitchenWreckPaint.K;
        if (this.lag > this.LAG) n = Math.ceil(n * 0.55);
        for (let i = 0; i < n; i++) {
            const a = o.dir + (R() - 0.5) * 2 * o.spread, v = o.v * (0.35 + R() * 0.8), im = imgs[Math.floor(R() * imgs.length)], s = (o.s || 1) * (0.55 + R() * 0.75);
            this.add({ img: im, w: im.width / K, h: im.height / K, x: x + (R() - 0.5) * (o.w || 0), y: y + (R() - 0.5) * (o.h || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v,
                vz: o.vz ? R() * R() * o.vz : 0, r: R() * 6.3, vr: (R() - 0.5) * 26, flip: 5 + R() * 12, s, g: o.g || this.G, drag: o.drag || 0.5, ttl: (o.ttl || 1.3) * (0.7 + R() * 0.6),
                floor: o.land && R() < o.land ? this.low + R() * (this.high - this.low) : 0 });
        }
    },
    puff(kind, n, x, y, o) {
        const sp = KitchenWreckPaint.puffs(kind), R = Math.random;
        for (let i = 0; i < n; i++) {
            const a = o.dir + (R() - 0.5) * 2 * (o.spread == null ? 3.2 : o.spread), v = o.v * (0.3 + R() * 0.8);
            this.add({ img: sp[i % 3], w: 1, h: 1, x: x + (R() - 0.5) * (o.w || 0), y: y + (R() - 0.5) * (o.h || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.75, r: R() * 6, vr: (R() - 0.5) * 1.6,
                s: (o.s || 40) * (0.7 + R() * 0.7), grow: o.grow || 1.5, drag: 3, g: o.g == null ? -20 : o.g, a: o.a || 0.85, soft: 1, ttl: (o.ttl || 0.9) * (0.7 + R() * 0.6) });
        }
    },
    fire(n, x, y, o) {
        const R = Math.random;
        for (let i = 0; i < n && this.sparks.length < 90; i++) {
            const a = o.dir + (R() - 0.5) * 2 * o.spread, v = o.v * (0.3 + R() * R() * 1.1);
            this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, ttl: (o.ttl || 0.5) * (0.5 + R()), hop: R() < 0.5 });
        }
        this.add({ img: KitchenWreckPaint.flare(), w: 1, h: 1, x, y, s: 60 + n * 1.5, a: 0.8, g: 0, ttl: 0.09, soft: 1 });
    },
    wave(x, y, s, ttl) { this.add({ img: KitchenWreckPaint.ring(), w: 1, h: 0.62, x, y, s: s * 0.25, grow: 3, a: 1, g: 0, ttl: ttl || 0.38, wave: 1 }); },
    // Шлёпнулось в стекло камеры: само сползает и тает.
    smear(img, x, y, s) { this.glass.push({ img, x, y, s, r: (Math.random() - 0.5) * 0.9, t: 0 }); if (this.glass.length > 7) this.glass.shift(); },
    at(sec, fn) { this.later.push({ t: sec, fn }); },

    // ---------- УДАР ----------
    // power — тряска в точках, zoom — наезд, stop — стоп-кадр в секундах.
    hit(power, o) {
        o = o || {};
        this.power = Math.max(this.power, power);
        this.zoom = Math.max(this.zoom, o.zoom || 0);
        if (o.tilt) this.tilt = o.tilt;
        if (o.white) this.white = o.white;
        if (o.stop) this.stop = o.stop;
        if (typeof Haptics !== 'undefined') Haptics.impact(power > 6 ? 'heavy' : 'rigid', power > 6);
    },
    quiver(p) { this.power = Math.max(this.power, p); },

    // ---------- СЛЕДЫ НА ФОНЕ ----------
    stamp(img, x, y, r, sx, sy, w, h, a) {
        const g = this.ug;
        if (!g) return;
        g.save(); g.globalAlpha = a == null ? 1 : a; g.translate(x, y); g.rotate(r); g.scale(sx, sy); g.drawImage(img, -w / 2, -h / 2, w, h); g.restore();
    },
    // Очередной след из KitchenWreckPaint.ORDER. Стены и шкафы — не ниже
    // дальней кромки стола: он стоит перед ними.
    mark(name) {
        const P = KitchenWreckPaint, g = this.ug;
        this.done = P.ORDER.indexOf(name) + 1;
        if (!g) return;
        const table = (P.CUTS[name] || P.PARTS[name]).mat === 'table';
        g.save();
        if (!table) { g.beginPath(); g.rect(-200, 0, 800, this.TABLE.y); g.clip(); }
        P.mark(g, name, table ? P.behind(this.bg.width / 390) : null);
        g.restore();
    },

    // ---------- СТОЛ ПОПОЛАМ ----------
    // Обе половины и то, что под ними, — готовые картинки (fallen, behind),
    // те же, что потом у выпечки. Каждая проседает к середине вокруг своей
    // ножки.
    TABLE: { y: 565, h: 279, crack: [[196, 565], [190, 580], [198, 592], [188, 606], [203, 622], [192, 634], [183, 650], [200, 668], [194, 684], [180, 704], [189, 716], [197, 733], [184, 752], [198, 780], [187, 802], [194, 846]] },
    breakTable() {
        if (!this.ug) return;
        const P = KitchenWreckPaint, k = this.bg.width / 390;
        this.tableNow = { back: P.behind(k), top: P.fallen(k), t: 0 };
        this.broken = true;
    },
    tableStep(dt) {
        const N = this.tableNow, T = this.TABLE, g = this.ug;
        if (!N || !g) return;
        N.t += dt;
        // Рухнул и отыграл: падение с двумя затухающими отскоками.
        const u = N.t / 0.26, a = u < 1 ? u * u : 1 - 0.2 * Math.exp(-(u - 1) * 2.2) * Math.abs(Math.sin((u - 1) * 3.4)), end = u > 3.2;
        g.save();
        g.beginPath(); g.rect(-2, T.y - 1, 394, 300); g.clip();
        g.drawImage(N.back.c, N.back.x, N.back.y, N.back.w, N.back.h);
        KitchenWreckPaint.halves(g, N.top, end ? 1 : a);
        g.restore();
        if (end) this.tableNow = null;
    },

    // ================= ЦИКЛ =================
    run() {
        if (this._raf || !this.on) return;
        this._last = 0;
        const step = now => {
            this._raf = 0;
            if (!this.on) return;
            const dt = this._last ? Math.min(0.04, (now - this._last) / 1000) : 1 / 60;
            this._last = now;
            this.lag = (this.lag || dt) * 0.88 + dt * 0.12;
            // Стойко не успевает — холст грубее: размытый разгром лучше рваного.
            if (this.lag > this.LAG && this.k > 1.01 && now - (this._thin || 0) > 400) { this._thin = now; this.size(Math.max(1, this.k * 0.72)); }
            this.frame(dt);
            if (this.on) this._raf = requestAnimationFrame(step);
        };
        this._raf = requestAnimationFrame(step);
    },
    // Один кадр: отдельно от rAF, чтобы прогон мог вести время руками.
    frame(dt) {
        if (this.stop > 0) { this.stop -= dt; dt *= 0.04; }
        this.slow += (this.slowTo - this.slow) * (1 - Math.exp(-dt * 14));
        const d = dt * this.slow;
        const due = this.later.filter(l => (l.t -= d) <= 0);
        this.later = this.later.filter(l => l.t > 0);
        due.forEach(l => l.fn());
        if (this.tick) this.tick(d, dt);
        if (!this.on) return;
        this.tableStep(d);
        this.shake(dt);
        this.draw(d, dt);
    },
    // Тряска — сумма синусов, а не случайные скачки: случайные на 60 кадрах
    // читаются помехой, а не ударом.
    shake(dt) {
        this.ph += dt;
        const p = this.power, t = this.ph, x = p * (Math.sin(t * 71) + 0.6 * Math.sin(t * 113 + 1)) * 0.6, y = p * (Math.sin(t * 83 + 2) + 0.6 * Math.sin(t * 127)) * 0.6;
        const r = p * 0.028 * Math.sin(t * 59 + 1) + this.tilt * 0.4, z = 1 + this.zoom;
        this.power *= Math.exp(-dt * 7); this.zoom *= Math.exp(-dt * 6); this.tilt *= Math.exp(-dt * 5);
        const tf = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${z.toFixed(4)})`;
        this.shakers.forEach(n => { n.style.transform = tf; });
    },

    draw(d, dt) {
        let g = this.g, k = this.k;
        const E = this.EYE, H = this.cv.height, W = this.cv.width;
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
        g.clearRect(0, 0, W, H);
        // Доска, пока держится: расшатанные куски дрожат на местах.
        const j = Math.min(3, this.power * 0.35);
        this.board.forEach(q => {
            const e = q.loose ? j * q.loose : 0, x = q.x + (q.dx || 0) + (Math.random() - 0.5) * e, y = q.y + (q.dy || 0) + (Math.random() - 0.5) * e, r = q.rot || 0, c = Math.cos(r) * k, s = Math.sin(r) * k;
            g.setTransform(c, s, -s, c, x * k, y * k); g.drawImage(q.img, q.box.x, q.box.y, q.box.w, q.box.h);
        });
        const soft = [], hard = [];
        this.list = this.list.filter(p => {
            p.t += d;
            if (p.t >= p.ttl) return false;
            const dr = p.drag ? Math.exp(-d * p.drag) : 1;
            p.vx *= dr; p.vy = p.vy * dr + p.g * d;
            p.x += p.vx * d; p.y += p.vy * d; p.z += p.vz * d; p.r += p.vr * d;
            if (p.z > E.d * 0.86) return false;
            if (p.floor && p.y > p.floor && p.vy > 0) {
                // Долетело до стола — а там дыра: провалилось. У сломанного
                // дальняя кромка осела, ей лететь ещё немного.
                if (this.lies ? !this.lies(p.x, p.y) : !KitchenWreckPaint.onWood(p.x, p.y, this.done, this.broken)) { if (!this.broken || p.floor > 776) return false; p.floor += 14; hard.push(p); return true; }
                p.y = p.floor; p.vy *= -0.3; p.vx *= 0.5; p.vr *= 0.4;
                if (Math.abs(p.vy) < 60) { this.stamp(p.img, p.x, p.y, p.r, p.s, p.s * 0.8, p.w, p.h); return false; }
            }
            if (p.y > 900 && p.vy > 0) return false;
            (p.soft ? soft : hard).push(p);
            return true;
        });
        const put = p => {
            const u = p.t / p.ttl, z = p.z ? E.d / (E.d - p.z) : 1, X = (E.x + (p.x - E.x) * z) * k, Y = (E.y + (p.y - E.y) * z) * k, S = p.s * (1 + p.grow * u) * z * k;
            g.globalAlpha = Math.max(0, Math.min(1, p.a * (p.soft ? Math.min(1, u * 9) * (1 - u) * (1.3 - 0.3 * u) : p.wave ? 1 - u * u : Math.min(1, (1 - u) * 5) * (z > 3 ? Math.max(0, 1 - (z - 3) / 3) : 1))));
            const f = p.flip ? Math.cos(p.t * p.flip + p.ph) : 1, fx = p.flip ? (Math.abs(f) < 0.25 ? 0.25 : f) : 1, c = Math.cos(p.r) * S, s = Math.sin(p.r) * S;
            g.setTransform(c * fx, s * fx, -s, c, X, Y);
            const B = p.box;
            if (B) g.drawImage(p.img, B.x, B.y, B.w, B.h); else g.drawImage(p.img, -p.w / 2, -p.h / 2, p.w, p.h);
        };
        // Клубы: половина за пилой и обломками, половина перед ними.
        const mid = soft.length >> 1;
        k = this.DUST;
        [[this.dustA, 0, mid], [this.dustB, mid, soft.length]].forEach(([c, a, b]) => {
            g = c.getContext('2d');
            g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
            for (let i = a; i < b; i++) put(soft[i]);
        });
        g = this.g; k = this.k;
        if (this.actors) this.actors(g, k);
        hard.forEach(put);
        // Искры — сложением света.
        if (this.sparks.length) {
            const im = KitchenWreckPaint.spark();
            g.globalCompositeOperation = 'lighter';
            this.sparks = this.sparks.filter(p => {
                p.t += d;
                if (p.t >= p.ttl) return false;
                p.vy += 1100 * d; p.x += p.vx * d; p.y += p.vy * d;
                if (p.hop && p.y > 742 && p.vy > 0) { p.vy *= -0.45; p.hop = 0; }
                const v = Math.hypot(p.vx, p.vy) || 1, l = Math.min(2.2, 0.35 + v / 420) * k, c = p.vx / v, s = p.vy / v;
                g.globalAlpha = Math.min(1, (1 - p.t / p.ttl) * 2);
                g.setTransform(c * l, s * l, -s * k * 0.8, c * k * 0.8, p.x * k, p.y * k); g.drawImage(im, -16, -3, 32, 6);
                return true;
            });
            g.globalCompositeOperation = 'source-over';
        }
        // Стекло камеры: своё, не трясётся вместе с кухней и не замедляется.
        this.glass = this.glass.filter(p => {
            p.t += dt;
            if (p.t > 1.9) return false;
            const s = p.s * Math.min(1, 0.55 + p.t * 9) * k, c = Math.cos(p.r) * s, n = Math.sin(p.r) * s;
            g.globalAlpha = Math.min(1, (1.9 - p.t) * 1.6);
            g.setTransform(c, n, -n, c, p.x * k, (p.y + p.t * p.t * 9) * k); g.drawImage(p.img, -55, -55, 110, 110);
            return true;
        });
        if (this.white > 0.01) {
            g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.min(1, this.white); g.fillStyle = PALETTE.kitchenRoom.sun; g.fillRect(0, 0, W, H);
            this.white *= Math.exp(-dt * 13);
        }
        g.globalAlpha = 1;
    }
};

if (typeof window !== 'undefined') window.KitchenWreck = KitchenWreck;
