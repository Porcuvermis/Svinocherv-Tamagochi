// ================= ГНЕВ: ПЕРЕХОД — ЗАТЯНУЛО, ВЗДУЛОСЬ, РАЗОРВАЛО =================
// Покров окна (src/core/mg-veil.js) для шкурки гнева (wrath-gore.js).
//   cover  — мясо смыкается от краёв к середине рваной кромкой;
//   стоит  — вздувается двумя ударами (HOLD_MS), под ним собирается игра;
//   reveal — рвётся: дыра расходится, летят ошмётки, рамка пружинит на место;
//   close / finish — смыкается поверх игры и вздувается одним ударом;
//   clear  — рвётся вместе с рамкой, под ним комната;
//   burst  — нажатие крестика посреди боя: мясо смыкается теснее,
//   pop    — не нажал дальше: отползает.
//
// ---------- ВЗДУТИЕ — ДВЕ ГОТОВЫЕ КАРТИНКИ, А НЕ ДЕФОРМАЦИЯ В КАДРЕ ----------
// В этюде выпуклость рисовалась каждый кадр тринадцатью кольцами, одно крупнее
// другого. В игре под вздутием собирается сам гнев: поток занят сотни
// миллисекунд, и нарисованное кадрами стояло бы колом. Поэтому колец ровно
// столько же, но рисуются они один раз, по одному за кадр, пока мясо смыкается,
// в две картинки — «надулось» и «сейчас лопнет». Дальше их ведёт видеокарта
// (element.animate: прозрачность и масштаб): подмена картинки попадает на
// удар, и глаз видит толчок, а не смену кадра.
//
// ---------- СЛОИ ----------
// Мясо с дырой — на холсте покрова (кадр = одна картинка под обрезкой, а на
// разрыве — только дыра);
// вздутие и рамка — своими слоями поверх него; ошмётки и потёки — на слое fx.
// Рамка здесь своя картинка, а не та, что в окне: на выходе окно уже закрыто,
// а рамка ещё летит. Пока она пружинит на входе, оконная спрятана — иначе
// из-под отлетевшей торчала бы вторая.
//
// Ошмётки считаются формулой от начала разрыва, а не шагами: кадр можно
// нарисовать в любой миг, и заминка телефона их не сносит.
Object.assign(WrathGore, {
    VEIL_MS: {
        cover: 460, reveal: 1250, close: 780, burst: 480, pop: 420, finish: 640,
        // Передумал, пока мясо не сомкнулось, — оно просто отползает.
        get clear() { return WrathGore._r > 1 ? 420 : 1250; }
    },
    HOLD_MS: 900,
    SHUT_MS: 340,        // мясо смыкается поверх игры
    KNOCK_MS: 210,
    TEAR_MS: 300,        // дыра расходится
    FLY_MS: 340,         // рамка улетает
    OPEN: 760,           // радиус дыры, при котором мяса на экране нет
    EDGE: 640,           // первые клоки уже торчат из-за края
    KNOCK: [300, 170],   // и после первого и второго нажатия
    CX: 195, CY: 422,
    PX: 1.5,             // точек на единицу у вздутия — как в самой картинке мяса
    SWELL: { r: 250, soft: { k: 0.24, n: 8 }, hard: { k: 0.5, n: 13 } },

    // ---------- РВАНАЯ КРОМКА ----------
    // У каждого угла своя скорость: дыра рвётся клочьями, а не кругом.
    NA: 110,
    jag() {
        return this._jag || (this._jag = Array.from({ length: this.NA }, (_, i) =>
            Math.sin(i * 2.4) * 0.5 + Math.sin(i * 5.1 + 1) * 0.3 + Math.sin(i * 11.7 + 4) * 0.2 + (i % 2 ? 0.22 : -0.22) * Math.abs(Math.sin(i * 3.3))));
    },
    // Чем шире дыра, тем ровнее кромка: длинный клок при полностью открытой
    // дыре остался бы на экране и пропал бы щелчком.
    // k — во сколько раз холст увеличен на экране.
    edge(p, seen, k) {
        const J = this.jag(), n = this.NA, r = seen / (k || 1), j = seen <= 400 ? 0.45 : Math.max(0.2, 0.45 - 0.25 * (seen - 400) / (this.OPEN - 400));
        for (let i = 0; i < n; i++) {
            const a = i / n * Math.PI * 2, q = Math.max(0, r * (1 + J[i] * j)), x = this.CX + Math.cos(a) * q * 0.72, y = this.CY + Math.sin(a) * q;
            if (i) p.lineTo(x, y); else p.moveTo(x, y);
        }
        p.closePath();
    },
    // Смыкание: с первого же кадра видно, что нажалось (с замахом от открытой
    // дыры мясо появлялось через треть секунды), и к середине всё быстрее.
    shut(from, q) { return from * (1 - q ** 1.7); },
    // Мясо с дырой радиуса r. im — картинка, k — во сколько раз крупнее.
    meat(ctx, im, r, k, dx, dy) {
        ctx.clearRect(0, 0, STAGE_W, STAGE_H);
        this._r = r;
        if (r >= this.OPEN) return;
        const P = PALETTE.wrathGore.torn, X = this.CX, Y = this.CY;
        ctx.save();
        ctx.translate(dx || 0, dy || 0);
        if (r > 1) {
            const e = new Path2D(), all = new Path2D();
            this.edge(e, r);
            ctx.lineWidth = 22; ctx.strokeStyle = P.ink; ctx.stroke(e);
            ctx.lineWidth = 9; ctx.strokeStyle = P.wet; ctx.stroke(e);
            all.rect(-60, -60, STAGE_W + 120, STAGE_H + 120); all.addPath(e);
            ctx.clip(all, 'evenodd');
        }
        ctx.drawImage(im, X - X * k, Y - Y * k, STAGE_W * k, STAGE_H * k);
        ctx.restore();
    },

    // Разрыв: мясо больше не рисуется, в готовом растёт дыра, а разлетается оно
    // масштабом холста на видеокарте. Целиком заново кадр стоил 20–28 мс под
    // 4× замедлением, и это в самый занятый миг.
    tear(ctx, r, k, dx, dy) {
        const P = PALETTE.wrathGore.torn, cv = MgVeil.cv.style;
        this._r = r;
        if (r >= this.OPEN) { ctx.clearRect(0, 0, STAGE_W, STAGE_H); cv.transform = ''; return; }
        const e = new Path2D();
        this.edge(e, r, k);
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.lineWidth = 22 / k; ctx.strokeStyle = P.ink; ctx.stroke(e);
        ctx.lineWidth = 9 / k; ctx.strokeStyle = P.wet; ctx.stroke(e);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fill(e);
        ctx.restore();
        cv.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${k.toFixed(4)})`;
    },

    // ---------- ВЗДУТИЕ ----------
    // Кольцо за кольцом, к середине всё крупнее; потом выпуклость тенью и бликом.
    *swellGen(cv, S) {
        const P = PALETTE.wrathGore.swell, g = cv.getContext('2d'), im = this.imgs.core, X = this.CX, Y = this.CY, R = this.SWELL.r;
        const put = k => g.drawImage(im, X - X * k, Y - Y * k, STAGE_W * k, STAGE_H * k);
        g.setTransform(this.PX, 0, 0, this.PX, 0, 0);
        put(1);
        yield;
        for (let i = 1; i <= S.n; i++) {
            const r = R * (1 - i / (S.n + 1));
            g.save();
            g.beginPath(); g.ellipse(X, Y, r * 0.8, r, 0, 0, 7); g.clip();
            put(1 + S.k * (1 - (r / R) ** 2));
            g.restore();
            yield;
        }
        const q = g.createRadialGradient(X - 26, Y - 52, 8, X, Y, R * 0.9), a = S.k / 0.5;
        q.addColorStop(0, this.rgba(P.hi, 0.42 * a)); q.addColorStop(0.35, this.rgba(P.mid, 0.16 * a));
        q.addColorStop(0.75, this.rgba(P.lo, 0.62 * a)); q.addColorStop(1, this.rgba(P.lo, 0));
        g.fillStyle = q; g.fillRect(0, 0, STAGE_W, STAGE_H);
    },
    rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; },
    // Кольцо-другое за кадр; all — дорисовать всё, что осталось.
    inflate(all) {
        while (this._job) {
            if (this._job.next().done) this._job = null;
            if (!all) return;
        }
    },
    // Удары — на видеокарте. ms — вся длина, first и second — миги ударов в
    // долях (first = 0 — удар один).
    beat(ms, first, second) {
        if (this._anim.length) return;
        this.inflate(true);
        const [a, b] = this._sw, s = k => `scale(${k})`, o = { duration: ms, fill: 'both', easing: 'linear' };
        a.style.display = first ? '' : 'none'; b.style.display = '';
        const A = this._anim;
        if (first) A.push(a.animate([
            { opacity: 0, transform: s(1), offset: 0 }, { opacity: 0, transform: s(1.01), offset: first - 0.06 },
            { opacity: 1, transform: s(1.07), offset: first + 0.02 }, { opacity: 1, transform: s(1.01), offset: first + 0.13 },
            { opacity: 1, transform: s(1.05), offset: 1 }], o));
        A.push(b.animate([
            { opacity: 0, transform: s(0.94), offset: 0 }, { opacity: 0, transform: s(0.95), offset: second - 0.06 },
            { opacity: 1, transform: s(1.08), offset: second + 0.02 }, { opacity: 1, transform: s(1), offset: second + 0.13 },
            { opacity: 1, transform: s(1.05), offset: 1 }], o));
        // Игра ещё собирается — мясо под напором дышит, сколько понадобится.
        A.push(b.animate([{ transform: s(1.05) }, { transform: s(1) }], { delay: ms, duration: 420, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }));
    },
    still() {
        this._anim.forEach(a => a.cancel());
        this._anim = [];
        this._sw.forEach(c => { c.style.display = 'none'; });
    },

    // ---------- ОШМЁТКИ ----------
    // Лист 3×5 (tools/gore-bake/bits.js): 0–9 куски, 10–11 веер, 12–14 капли.
    LUMPS: [0, 1, 2, 6, 3, 4, 5, 9, 7, 8],
    // Рисуются со своего холста, точка на единицу, а не с картинки: слой fx сам
    // такой же, а каждый новый масштаб большой картинки браузер готовит заново —
    // десяток кусков стоил полкадра под 4× замедлением.
    CELL: [130, 168],
    bit(i, x, y, vx, vy, s, gs, rot, vr, life) { this._bits.push({ i, x, y, vx, vy, s, gs, rot, vr, life }); },
    spray(n, pow, life) {
        const r = this._rnd, X = this.CX, Y = this.CY;
        for (let k = 0; k < n; k++) {
            const a = r() * Math.PI * 2, big = k % 3 === 0, v = (big ? 650 : 1000) * (0.6 + r()) * pow;
            if (big) this.bit(this.LUMPS[r() * 10 | 0], X + Math.cos(a) * 30, Y + Math.sin(a) * 40, Math.cos(a) * v * 0.8, Math.sin(a) * v, 0.5 + r() * 0.3, 0.8 + r() * 1.1, r() * 6, (r() - 0.5) * 14, life);
            else this.bit(12 + (r() * 3 | 0), X + Math.cos(a) * 20, Y + Math.sin(a) * 30, Math.cos(a) * v, Math.sin(a) * v * 1.15, 0.25 + r() * 0.4, 1 + r(), 0, 0, life * 0.82);
        }
        for (let k = 0; k < 8 * pow; k++) {
            const a = k / 8 * Math.PI * 2 + r() * 0.5;
            this.bit(10 + k % 2, X + Math.cos(a) * 50, Y + Math.sin(a) * 70, Math.cos(a) * 620 * pow, Math.sin(a) * 860 * pow, 0.8, 3, 0, 0, 0.36);
        }
    },
    // Полёт с сопротивлением DRAG и тяжестью FALL на миг t, секунды.
    DRAG: 1.1, FALL: 900,
    fly(fx, t) {
        const [cw, ch] = this.CELL, c = this.DRAG, q = Math.exp(-c * t), d = (1 - q) / c, g = this.FALL / c, im = this._sheet;
        for (const b of this._bits) {
            if (t >= b.life) continue;
            const y = b.y + (b.vy - g) * d + g * t;
            const x = b.x + b.vx * d, s = b.s + b.gs * t, R = 100 * s;
            if (x < -R || x > STAGE_W + R || y < -R || y > STAGE_H + R) continue;
            const f = Math.max(0, Math.min(1, (t / b.life - 0.6) / 0.4));
            fx.save();
            fx.translate(x, y);
            // Веер и капли летят носом вперёд, куски кувыркаются.
            fx.rotate(b.i > 9 ? Math.atan2((b.vy - g) * q + g, b.vx * q) : b.rot + b.vr * t);
            fx.globalAlpha = 1 - f * f * (3 - 2 * f);
            // Капля лежит узкой полосой посреди ячейки — пустоту не возим.
            const h = b.i > 11 ? 50 : ch, m = (ch - h) / 2;
            fx.drawImage(im, (b.i % 3) * cw, (b.i / 3 | 0) * ch + m, cw, h, -65 * s, -h / 2 * s, cw * s, h * s);
            fx.restore();
        }
    },
    // Кровь на стекле: шлёпнулась и течёт вниз.
    drips(fx, t) {
        const [cw, ch] = this.CELL, im = this._sheet, f = Math.max(0, Math.min(1, (t - 0.6) / 0.6)), P = PALETTE.wrathGore;
        if (f >= 1) return;
        const blot = (x, y, k) => fx.drawImage(im, 2 * cw, 4 * ch, cw, ch, x - cw / 2 * k, y - ch / 2 * k, cw * k, ch * k);
        fx.save();
        fx.globalAlpha = 0.92 * (1 - f * f * (3 - 2 * f));
        fx.strokeStyle = P.drip; fx.lineCap = 'round';
        for (const s of this._drips) {
            const l = s.v * (1 - Math.exp(-1.4 * t)) / 1.4;
            fx.lineWidth = s.r * 0.62;
            fx.beginPath(); fx.moveTo(s.x, s.y); fx.lineTo(s.x, s.y + l); fx.stroke();
            blot(s.x, s.y, s.r * 0.075); blot(s.x, s.y + l, s.r * 0.05);
        }
        fx.restore();
    },

    // ---------- СЛОИ ВНУТРИ ПОКРОВА ----------
    layers() {
        if (!this._box) {
            const full = { position: 'absolute', left: '0', top: '0', width: STAGE_W + 'px', height: STAGE_H + 'px', background: 'none', zIndex: 'auto', pointerEvents: 'none' };
            const box = this._box = document.createElement('div');
            Object.assign(box.style, full, { overflow: 'hidden' });
            this._sw = [0, 1].map(() => document.createElement('canvas'));
            this._sw.forEach(c => Object.assign(c.style, full, { display: 'none' }));
            Object.assign(this.imgs.rim.style, full, { display: 'none', maxWidth: 'none' });
            box.append(...this._sw, this.imgs.rim);
            this._anim = [];
            this._sheet = document.createElement('canvas');
        }
        // Над мясом (холст покрова), под ошмётками (слой fx).
        if (MgVeil.el && this._box.parentNode !== MgVeil.el) MgVeil.el.insertBefore(this._box, MgVeil.fx);
        this._box.style.display = '';
        const w = Math.round(STAGE_W * this.PX), h = Math.round(STAGE_H * this.PX);
        if (this._sw[0].width !== w) {
            this._sw.forEach(c => { c.width = w; c.height = h; });
            this._sheet.width = 3 * this.CELL[0]; this._sheet.height = 5 * this.CELL[1];
            this._sheet.getContext('2d').drawImage(this.imgs.bits, 0, 0, this._sheet.width, this._sheet.height);
            const S = this.SWELL, self = this;
            this._job = (function* () { yield* self.swellGen(self._sw[0], S.soft); yield* self.swellGen(self._sw[1], S.hard); })();
        }
    },
    // Рамка: крупнее в k раз, прозрачность o; k = 0 — спрятать.
    rimAt(k, o) {
        const s = this.imgs.rim.style;
        this._rim = k > 0;
        s.display = k ? '' : 'none';
        s.transform = k === 1 ? '' : `scale(${k.toFixed(4)})`;
        s.opacity = o === undefined || o >= 1 ? '' : o.toFixed(3);
    },
    // Рамка окна под покровом: прячется, пока её место занимает летящая.
    ownRim(on) {
        const w = MgVeil.win, el = w && w.skin === this && w.rimEl;
        if (on) { if (this._hid) this._hid.style.visibility = ''; this._hid = null; }
        else if (el) { el.style.visibility = 'hidden'; this._hid = el; }
    },

    // ---------- ХОДЫ ----------
    _r: 760,
    veilStart(ctx, mode) {
        if (!this.imgs.ready) { this._plainMode = mode; return; }
        // Картинки пришли, пока покров стоял: гладкое мясо с холста — долой.
        if (this._plainMode) { ctx.clearRect(0, 0, STAGE_W, STAGE_H); this._r = mode === 'reveal' ? 0 : this._r; }
        this._plainMode = null;
        this.layers();
        MgVeil.cv.style.transform = '';
        this._t0 = MgVeil.now();
        this._from = this._r;
        this._bits = []; this._drips = [];
        this._rnd = this._rnd || this.rng(47);
        this._torn = (mode === 'reveal' || mode === 'clear') && this._r <= 1;
        if (mode === 'close' || mode === 'burst' || mode === 'finish') this.rimAt(1);
        if (mode === 'cover') this.rimAt(0);
        if (mode === 'burst') this.spray(10, 0.45, 0.46);
        if (this._torn) {
            this.inflate(true);
            this.still();
            ctx.clearRect(0, 0, STAGE_W, STAGE_H);
            ctx.drawImage(this._sw[1], 0, 0, STAGE_W, STAGE_H);
            this.spray(36, 1, 1.1);
            const r = this._rnd;
            for (let k = 0; k < 9; k++) { const a = r() * Math.PI * 2; this._drips.push({ x: this.CX + Math.cos(a) * (90 + r() * 60), y: this.CY + Math.sin(a) * (170 + r() * 190), r: 4 + r() * 7, v: 30 + r() * 90 }); }
            if (mode === 'reveal') { this.ownRim(false); this._rim = true; }
        }
    },
    // Тряска, единицы: от силы n гаснет за треть секунды.
    shake(n, t) { const q = n * Math.exp(-9 * t); return q < 0.15 ? [0, 0] : [Math.sin(t * 97) * q, Math.cos(t * 83) * q]; },
    veil(ctx, mode, p, scale, fx) {
        if (this._plainMode) return this.plainVeil(ctx, mode, p);
        const ms = MgVeil.now() - this._t0, t = ms / 1000, core = this.imgs.core, out = q => 1 - (1 - q) ** 3;
        if (this._torn) {
            const q = out(Math.min(1, ms / this.TEAR_MS)), [dx, dy] = this.shake(11, t);
            // Дыра разошлась — мяса больше нет, холст покрова не трогаем.
            if (this._r < this.OPEN) this.tear(ctx, 20 + (this.OPEN - 20) * q, 1.05 + 0.5 * q, dx * 0.6, dy * 0.6);
            // Рамка бьётся о край экрана, а не качается через него: мельче экрана
            // она показала бы пустоту вокруг себя.
            if (mode === 'reveal') this.rimAt(p >= 1 ? 1 : 1 + 0.2 * Math.exp(-8 * t) * Math.abs(Math.cos(14 * t)));
            else this.rimOut(ms);
            this.fly(fx, t);
            this.drips(fx, t);
            const f = 0.55 * Math.exp(-22 * t);
            if (f > 0.02) { fx.globalAlpha = f; fx.fillStyle = PALETTE.wrathGore.flash; fx.fillRect(0, 0, STAGE_W, STAGE_H); fx.globalAlpha = 1; }
            return;
        }
        if (mode === 'cover') {
            const q = Math.min(1, ms / this.VEIL_MS.cover);
            this.inflate();
            this.meat(ctx, core, p >= 1 ? 0 : this.shut(this.EDGE, q), 1);
        } else if (mode === 'close' || mode === 'finish') {
            const shut = mode === 'close' ? this.SHUT_MS : this.KNOCK_MS, q = Math.min(1, ms / shut), [dx, dy] = this.shake(7, Math.max(0, ms - shut) / 1000);
            this.inflate();
            if (q < 1 && p < 1) this.meat(ctx, core, this.shut(Math.min(this.EDGE, this._from), q), 1);
            else {
                this.meat(ctx, core, 0, 1.04, dx, dy);     // чуть крупнее экрана: тряска не покажет край
                this.beat(this.VEIL_MS[mode] - shut, mode === 'close' ? 0.2 : 0, mode === 'close' ? 0.62 : 0.4);
            }
        } else if (mode === 'burst') {
            const to = this.KNOCK[Math.min(this.KNOCK.length, MgVeil.knocks || 1) - 1], [dx, dy] = p < 1 ? this.shake(5, t) : [0, 0];
            this.inflate();
            this.meat(ctx, core, this._from + (to - this._from) * out(Math.min(1, ms / this.KNOCK_MS)), 1, dx, dy);
            this.fly(fx, t);
        } else {
            // pop, clear раньше смыкания, reveal без мяса — отползает.
            this.meat(ctx, core, this._from + (this.OPEN - this._from) * p * p, 1);
            if (mode === 'clear' && this._rim) this.rimOut(ms);
        }
    },
    rimOut(ms) {
        if (!this._rim) return;
        const q = Math.min(1, ms / this.FLY_MS), o = Math.max(0, Math.min(1, (q - 0.47) / 0.53));
        if (q >= 1) this.rimAt(0); else this.rimAt(1 + 1.1 * (1 - (1 - q) ** 2), 1 - o * o * (3 - 2 * o));
    },
    rng(a) {
        return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    },
    // Сомкнулось: вздувается, пока под ним собирается бой.
    veilStill(ctx) {
        if (this._plainMode || !this._box) return;
        this.meat(ctx, this.imgs.core, 0, 1);
        this.beat(this.HOLD_MS, 0.25, 0.6);
    },
    // Прогрев: распаковать картинки и отдать их видеокарте заранее.
    veilWarm(ctx) {
        if (this.imgs.ready) ['core', 'bits', 'rim'].forEach(n => ctx.drawImage(this.imgs[n], -500, -500, 4, 8));
    },
    veilHide() {
        this.ownRim(true);
        this._r = this.OPEN; this._torn = false; this._plainMode = null;
        this._bits = []; this._drips = []; this._job = null;
        if (!this._box) return;
        MgVeil.cv.style.transform = '';
        this.still();
        this.rimAt(0);
        this._box.style.display = 'none';
        // Память холстов отдаётся (traps, п. 190).
        [...this._sw, this._sheet].forEach(c => { c.width = c.height = 0; });
    },

    // Картинок нет (сеть не отдала): покров — тёмное мясо, проявляется и тает.
    plainVeil(ctx, mode, p) {
        const on = mode === 'cover' || mode === 'close' || mode === 'finish', off = mode === 'reveal' || mode === 'clear';
        ctx.clearRect(0, 0, STAGE_W, STAGE_H);
        ctx.globalAlpha = on ? p : off ? 1 - p : (mode === 'burst' ? 0.3 * (MgVeil.knocks || 1) : 0.3 * (1 - p));
        ctx.fillStyle = PALETTE.wrathGore.torn.wet; ctx.fillRect(0, 0, STAGE_W, STAGE_H); ctx.globalAlpha = 1;
        if (mode === 'reveal') this.plain(ctx);
    }
});
