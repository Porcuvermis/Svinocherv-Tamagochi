// ================= ЧРЕВОУГОДИЕ: ПЕРЕХОД — ПИРОГ КЛАДУТ И СЪЕДАЮТ =================
// Покров окна (src/core/mg-veil.js) для шкурки кухни (kitchen-pie.js).
//   cover  — полоски сырого теста: продольные сверху и снизу, потом
//            поперечные с боков, вплетаются — экран закрыт;
//   стоит  — тесто румянится (HOLD_MS), кухня под ним собирается;
//   reveal — пирог съедают от середины, остаётся корка: она и есть рамка;
//   close / finish — решётка (уже румяная) смыкается поверх кухни;
//   clear  — съедают целиком, вместе с коркой;
//   burst  — нажатие крестика посреди готовки кладёт несколько полосок,
//   pop    — не нажал дальше: полоски уезжают обратно.
//
// ---------- ПОЛОСКА НЕ ЕДЕТ, А ОТКРЫВАЕТ ГОТОВЫЙ РИСУНОК ----------
// Тесто с переплётом нельзя собрать из едущих картинок: на каждом
// перекрестье одна полоска ныряет под другую. Поэтому пирог испечён целиком, а
// полоска растёт вдоль себя и открывает его. На входе продольные идут вместе
// с вишней (raw-v) ячейками шириной в шаг решётки — ячейки вместе и есть
// экран, щелей нет по построению.
//
// Поверх кухни полоски лежат сами по себе (bars-v, bars-h — с прозрачным
// волнистым краем). Первая версия вырезала их прямоугольником из целого
// пирога: край выходил по линейке с обрезками вишни, а на поперечной
// оставались куски продольных, которых там ещё нет. Окошко решётки
// заполняется вишней, когда его обступили все четыре полоски.
//
// Рисуется только ПРИРОСТ за кадр: весь пирог заново под обрезкой по 22
// полоскам стоил 50 мс на кадр под 4× замедлением (у пены — 7).
//
// ---------- СВОИ СЛОИ ----------
// Холсты покрова пустые (кроме крошек): пирог живёт на своём холсте в двух
// точках на единицу. Он меняется только пока полоски растут и в миг укуса
// (десять раз за раскрытие), остальное время стоит — удешевлять разрешение
// ему незачем (traps, п. 167 — про холст, который рисуется каждый кадр).
// Румянец — готовая картинка поверх сырой, проявляется прозрачностью.
// Тень — тот же пирог, уменьшенный в восемь раз и растянутый обратно:
// растяжка сама даёт размытие, css-фильтр не нужен (traps, п. 164).
// Память холстов отдаётся, когда покров прячется (traps, п. 190).
Object.assign(KitchenPie, {
    VEIL_MS: { cover: 720, reveal: 1300, close: 560, clear: 1450, burst: 380, pop: 420, finish: 440 },
    HOLD_MS: 800,        // румянец — решение игрока: момент «испёкся» нужен
    BROWN_MS: 620,
    WEAVE_MS: 160,
    GROW: 260,           // полоска кладётся за столько
    PX: 2,
    BITE: { every: 82, r: 112, tooth: 13, teeth: 30, rows: 5, rowsAll: 6 },
    CRUMBS: 14,          // крошек с укуса
    // Полоски двух первых нажатий: [продольные], [поперечные].
    KNOCK: [[[1, 4], [2, 7, 11]], [[0, 2, 5], [0, 1, 3, 6, 8, 10, 12, 13]]],

    // ---------- ПОЛОСКИ ----------
    strips() {
        if (this._st) return this._st;
        const T = this.STRIP, L = [];
        for (let i = 0; i < T.NV; i++) L.push({ v: true, i, c: T.OX + i * T.S });
        for (let i = 0; i < T.NH; i++) L.push({ v: false, i, c: T.OY + i * T.S });
        L.forEach(s => { s.back = s.i % 2 === 1; s.from = s.to = s.t0 = s.d = s.j = 0; s.dur = 1; });
        return (this._st = L);
    },
    at(s, now) {
        const q = Math.max(0, Math.min(1, (now - s.t0) / s.dur));
        return s.from + (s.to - s.from) * (s.to > s.from ? 1 - (1 - q) ** 3 : q * q);
    },
    send(s, to, now, delay) {
        s.from = this.at(s, now); s.to = to; s.t0 = now + delay; s.dur = this.GROW;
    },
    moving(now) { return this.strips().some(s => now < s.t0 + s.dur); },

    // Сколько полоски лежит, единицы экрана; TAIL — запас за краем, на него
    // вишня отстаёт от теста.
    TAIL: 16,
    len(s, now) { return Math.round(this.at(s, now) * ((s.v ? STAGE_H : STAGE_W) + this.TAIL)); },
    // Кусок картинки на своё место; за край экрана не выходит.
    put(im, x0, y0, x1, y1) {
        x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(STAGE_W, x1); y1 = Math.min(STAGE_H, y1);
        if (x1 <= x0 || y1 <= y0) return;
        const k = im.naturalWidth / STAGE_W;
        this._g.drawImage(im, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, x0, y0, x1 - x0, y1 - y0);
        this._sg.fillRect(x0, y0, x1 - x0, y1 - y0);
    },
    // Кусок полоски s от a до b вдоль неё, half — полуширина.
    piece(im, s, a, b, half) {
        if (b <= a) return;
        const L = s.v ? STAGE_H : STAGE_W, p = s.back ? L - b : a, q = s.back ? L - a : b;
        if (s.v) this.put(im, s.c - half, p, s.c + half, q); else this.put(im, p, s.c - half, q, s.c + half);
    },
    // Полоска закрывает отрезок [a, b] своего направления; нет полоски — край.
    covers(s, a, b) {
        if (!s) return true;
        const L = s.v ? STAGE_H : STAGE_W;
        return s.back ? L - s.d <= Math.max(0, a) : s.d >= Math.min(L, b);
    },

    // Дорисовать прирост до мига now.
    grow(now) {
        const T = this.STRIP, M = this.imgs, st = this.strips(), V = st.slice(0, T.NV), Hs = st.slice(T.NV), was = st.map(s => s.d);
        st.forEach(s => { s.d = Math.max(s.d, this.len(s, now)); });
        if (this._raw) {
            const h = T.S / 2, t = this.TAIL;
            V.forEach((s, k) => { this.piece(M['raw-v'], s, was[k], s.d, T.HALF); this.piece(M['raw-v'], s, Math.max(0, was[k] - t), s.d - t, h); });
            const laid = V.every(s => s.d >= STAGE_H);
            Hs.forEach((s, k) => {
                // Продольная выросла под уже лежащей поперечной — вернуть её наверх.
                const from = V.some((q, n) => q.d > was[n]) ? 0 : was[T.NV + k];
                this.piece(M.raw, s, from, s.d, T.HALF);
                if (laid) { this.piece(M.raw, s, Math.max(0, s.j - 1), s.d - t, h); s.j = Math.max(0, s.d - t); }
            });
            return;
        }
        V.forEach((s, k) => this.piece(M['bars-v'], s, was[k], s.d, 24));
        Hs.forEach((s, k) => {
            this.piece(M['bars-h'], s, was[T.NV + k], s.d, 24);
            V.forEach((q, n) => {
                if (q.d === was[n]) return;
                const a = q.back ? STAGE_H - q.d : was[n], b = q.back ? STAGE_H - was[n] : q.d;
                if (b < s.c - 24 || a > s.c + 24) return;
                const x0 = Math.max(q.c - 24, s.back ? STAGE_W - was[T.NV + k] : 0), x1 = Math.min(q.c + 24, s.back ? STAGE_W : was[T.NV + k]);
                this.put(M['bars-h'], x0, Math.max(a, s.c - 24), x1, Math.min(b, s.c + 24));
            });
        });
        this.windows(V, Hs);
    },
    // Окошки решётки, которые обступили с четырёх сторон: кусок целого пирога
    // от середины полоски до середины соседней, ПОД полоски (destination-over) —
    // видна только вишня между ними. Поверх полосок он ложился заплаткой:
    // румянец у переплетённого теста другой, и шов шёл по середине полоски.
    windows(V, Hs) {
        const x = [0].concat(V.map(s => s.c), STAGE_W), y = [0].concat(Hs.map(s => s.c), STAGE_H), g = this._g;
        g.globalCompositeOperation = 'destination-over';
        for (let i = 0; i < x.length - 1; i++) for (let j = 0; j < y.length - 1; j++) {
            const k = i * 100 + j;
            if (this._win.has(k)) continue;
            if (!this.covers(V[i - 1], y[j], y[j + 1]) || !this.covers(V[i], y[j], y[j + 1]) || !this.covers(Hs[j - 1], x[i], x[i + 1]) || !this.covers(Hs[j], x[i], x[i + 1])) continue;
            this._win.add(k);
            this.put(this.imgs.gold, x[i], y[j], x[i + 1], y[j + 1]);
        }
        // Крестик — всегда поверх полосок и их тени: по нему сейчас жмут.
        const C = this.cross, R = C.size / 2 + 11, im = this.imgs.gold, k = im.naturalWidth / STAGE_W;
        g.globalCompositeOperation = 'source-over';
        g.save();
        g.beginPath(); g.arc(C.x, C.y, R, 0, 7); g.clip();
        g.drawImage(im, (C.x - R) * k, (C.y - R) * k, 2 * R * k, 2 * R * k, C.x - R, C.y - R, 2 * R, 2 * R);
        g.restore();
    },
    // Всё с чистого холста: полоски уезжают (pop) — прироста нет.
    redraw(now) {
        const T = this.STRIP, M = this.imgs, st = this.strips();
        this._g.clearRect(0, 0, STAGE_W, STAGE_H); this._sg.clearRect(0, 0, STAGE_W, STAGE_H);
        this._win.clear();
        st.forEach(s => { s.d = this.len(s, now); s.j = 0; this.piece(M[s.v ? 'bars-v' : 'bars-h'], s, 0, s.d, 24); });
        this.windows(st.slice(0, T.NV), st.slice(T.NV));
    },
    paint(now) {
        const st = this.strips();
        if (st.every(s => s.to === 1 && now >= s.t0 + s.dur)) {
            if (this._raw) this.put(this.imgs.raw, 0, 0, STAGE_W, STAGE_H);
            // Румяные полоски лежат крест-накрест; переплёт проявляется
            // поверх них, а не щёлкает подменой картинки.
            else { this.grow(now); this.topIn(this.WEAVE_MS); }
            this._full = true;
        } else if (this._mode === 'pop') this.redraw(now);
        else this.grow(now);
    },

    // ---------- УКУСЫ ----------
    // Места укусов: два столбца, от середины к верху и низу. all — весь экран
    // вместе с коркой, иначе — внутренность рамки (край укуса там заходит
    // на корку, но под ним лежит та же корка рамки).
    bitesOf(all) {
        const I = MinigameWindow.skinGeometry(this).inner, B = this.BITE;
        const a = all ? { x0: -4, y0: -6, x1: STAGE_W + 4, y1: STAGE_H + 6 } : I, n = all ? B.rowsAll : B.rows;
        const cw = (a.x1 - a.x0) / 2, ch = (a.y1 - a.y0) / n, mid = (a.y0 + a.y1) / 2, L = [];
        for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) {
            L.push({ x: a.x0 + cw * (i + 0.5) + (j % 2 ? 5 : -5), y: a.y0 + ch * (j + 0.5) + (i ? 9 : -9), a: j * 1.7 + i });
        }
        return L.sort((p, q) => Math.abs(p.y - mid) - Math.abs(q.y - mid));
    },
    biteShape(R) {
        const n = this.BITE.teeth, P = new Path2D(), u = Math.PI * 2 / n, t = R + this.BITE.tooth;
        P.moveTo(R, 0);
        for (let i = 0; i < n; i++) P.quadraticCurveTo(t * Math.cos((i + 0.5) * u), t * Math.sin((i + 0.5) * u), R * Math.cos((i + 1) * u), R * Math.sin((i + 1) * u));
        return P;
    },
    // Мякиш на срезе — крапинка из палитры, плиткой.
    crumbTile() {
        const P = PALETTE.kitchenPie, cv = document.createElement('canvas'), n = 64;
        cv.width = cv.height = n;
        const g = cv.getContext('2d'), r = this.rng(9), C = [P.sugar, P.crumbLo, P.crumb, P.raw];
        g.fillStyle = P.crumb; g.fillRect(0, 0, n, n);
        for (let i = 0; i < 260; i++) { g.fillStyle = C[i % 4]; g.beginPath(); g.arc(r() * n, r() * n, 0.7 + r() * 1.6, 0, 7); g.fill(); }
        return cv;
    },
    rng(a) {
        return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    },
    bite(b, now) {
        const g = this._g, I = MinigameWindow.skinGeometry(this).inner, P = PALETTE.kitchenPie;
        // Срез: мякиш и тёмная кайма под ним ложатся только на то, что ещё
        // не съедено (source-atop), потом сам укус вырезается насквозь.
        g.save();
        if (!this._all) { const c = new Path2D(); this.box(c, I.x0 + 4, I.y0 + 4, I.x1 - I.x0 - 8, I.y1 - I.y0 - 8, 30); g.clip(c); }
        g.translate(b.x, b.y); g.rotate(b.a);
        g.globalCompositeOperation = 'source-atop';
        g.save(); g.scale(1.03, 1.03); g.globalAlpha = 0.35; g.fillStyle = P.dark; g.fill(this._crust); g.restore();
        g.fillStyle = this._tile; g.fill(this._crust);
        g.restore();
        g.save();
        g.translate(b.x, b.y); g.rotate(b.a);
        g.globalCompositeOperation = 'destination-out';
        g.fill(this._bite);
        g.restore();
        const r = this._rnd, C = [P.gold, P.crumb, P.brown, P.cherry, P.raw];
        for (let i = 0; i < this.CRUMBS; i++) {
            const a = r() * Math.PI * 2, q = this.BITE.r * (0.55 + r() * 0.45);
            this._crumbs.push({ x: b.x + Math.cos(a) * q, y: b.y + Math.sin(a) * q, vx: Math.cos(a) * (40 + r() * 130), vy: Math.sin(a) * 90 - 120 * r(), r: 1.6 + r() * 4, a, w: (r() - 0.5) * 12, c: C[i % 5], t0: now });
        }
        this._hit = now;
    },
    crumbs(fx, now, fade) {
        const L = this._crumbs = this._crumbs.filter(c => c.y + c.vy * (now - c.t0) / 1000 + 450 * ((now - c.t0) / 1000) ** 2 < STAGE_H + 10);
        fx.globalAlpha = fade;
        for (const c of L) {
            const t = (now - c.t0) / 1000;
            fx.save();
            fx.translate(c.x + c.vx * t, c.y + c.vy * t + 450 * t * t);
            fx.rotate(c.a + c.w * t);
            fx.fillStyle = c.c;
            fx.fillRect(-c.r, -c.r * 0.7, c.r * 2, c.r * 1.4);
            fx.restore();
        }
        fx.globalAlpha = 1;
    },

    // ---------- СЛОИ ВНУТРИ ПОКРОВА ----------
    layers() {
        if (!this._box) {
            const box = this._box = document.createElement('div');
            const full = { position: 'absolute', left: '0', top: '0', width: STAGE_W + 'px', height: STAGE_H + 'px', background: 'none', zIndex: 'auto', pointerEvents: 'none' };
            Object.assign(box.style, full);
            this._shade = document.createElement('canvas');
            this._cv = document.createElement('canvas');
            Object.assign(this._shade.style, full, { left: '2px', top: '5px', opacity: '0.5' });
            Object.assign(this._cv.style, full);
            // Румяная картинка — та же, что идёт на холст.
            const im = this._top = this.imgs.gold;
            Object.assign(im.style, full, { display: 'none', opacity: '0', maxWidth: 'none' });
            box.append(this._shade, this._cv, im);
            const R = this.BITE.r;
            this._bite = this.biteShape(R);
            this._crust = this.biteShape(R + 7);
            this._crumbs = [];
            this._rnd = this.rng(31);
        }
        const host = MgVeil.el;
        if (host && this._box.parentNode !== host) host.insertBefore(this._box, host.firstChild);
        this._box.style.display = '';
        const w = STAGE_W * this.PX, h = STAGE_H * this.PX;
        if (this._cv.width !== w) {
            this._cv.width = w; this._cv.height = h;
            this._shade.width = Math.round(w / 8); this._shade.height = Math.round(h / 8);
            this._g = this._cv.getContext('2d');
            this._g.setTransform(this.PX, 0, 0, this.PX, 0, 0);
            this._sg = this._shade.getContext('2d');
            this._sg.setTransform(this.PX / 8, 0, 0, this.PX / 8, 0, 0);
            this._sg.fillStyle = PALETTE.kitchenPie.shade;
            this._win = new Set();
            this._tile = this._g.createPattern(this.crumbTile(), 'repeat');
        }
    },
    // Тень откушенного пирога: он сам, уменьшенный. (Полоски кладут тень
    // прямоугольниками по ходу, put.)
    shade() {
        const g = this._sg;
        g.clearRect(0, 0, STAGE_W, STAGE_H);
        g.drawImage(this._cv, 0, 0, STAGE_W, STAGE_H);
        g.globalCompositeOperation = 'source-in';
        g.fillRect(0, 0, STAGE_W, STAGE_H);
        g.globalCompositeOperation = 'source-over';
    },
    // Готовый пирог проявляется поверх холста за ms.
    topIn(ms) {
        const s = this._top.style;
        s.transition = 'none'; s.opacity = '0'; s.display = '';
        void this._top.offsetWidth;
        s.transition = `opacity ${ms}ms ease-in-out`;
        s.opacity = '1';
    },
    // Сколько его уже видно — на холст: дальше рисуем и кусаем по нему.
    settleBrown() {
        const im = this._top;
        if (im.style.display === 'none') return;
        const o = parseFloat(getComputedStyle(im).opacity) || 0;
        im.style.transition = 'none'; im.style.display = 'none'; im.style.opacity = '0';
        this._g.globalAlpha = o; this._g.drawImage(im, 0, 0, STAGE_W, STAGE_H); this._g.globalAlpha = 1;
    },

    // ---------- ХОДЫ ----------
    veilStart(ctx, mode) {
        if (!this.imgs.ready) { this._plainMode = mode; return; }
        // Картинки пришли, пока покров стоял: гладкое тесто с холста — долой,
        // иначе оно закроет собой весь пирог.
        if (this._plainMode) ctx.clearRect(0, 0, STAGE_W, STAGE_H);
        this._plainMode = null;
        const now = performance.now(), st = this.strips();
        this.layers();
        this._mode = mode; this._t0 = now; this._hit = -1e9;
        this._shade.style.opacity = '0.5';
        if (mode === 'reveal' || mode === 'clear') {
            // Раскрытие — всегда готовый пирог; уход — то, что успели
            // положить (передумал на входе: решётка ещё не сомкнулась).
            if (mode === 'reveal' || (this._full && !this._raw)) this._g.drawImage(this.imgs.gold, 0, 0, STAGE_W, STAGE_H);
            this.settleBrown();
            this._all = mode === 'clear';
            this._bites = this.bitesOf(this._all);
            this._bitten = 0;
            this.shade();
            return;
        }
        this._bites = [];
        if (mode === 'cover') {
            this._raw = true;
            st.forEach(s => this.send(s, 1, now, s.v ? s.i * 26 : 230 + s.i * 16));
        } else if (mode === 'pop') {
            st.forEach(s => { if (s.to) this.send(s, 0, now, (s.i % 5) * 30); });
        } else {
            this._raw = false;
            const K = mode === 'burst' ? this.KNOCK[Math.min(this.KNOCK.length, MgVeil.knocks || 1) - 1] : null;
            const go = st.filter(s => !s.to && (!K || K[s.v ? 0 : 1].includes(s.i))), gap = (K ? 110 : 280) / Math.max(1, go.length);
            go.forEach((s, k) => this.send(s, 1, now, k * gap));
        }
        this._full = false;
        this._still = false;
    },
    veil(ctx, mode, p, scale, fx) {
        if (this._plainMode) return this.plainVeil(ctx, mode, p);
        const now = performance.now();
        if (this._mode === 'reveal' || this._mode === 'clear') {
            let hit = false;
            // Опоздавшие укусы — по одному за кадр: медленный телефон
            // растянет еду (veilPending), а не проглотит её одним куском.
            if (this._bites.length && now - this._t0 >= this._bitten * this.BITE.every) {
                this.bite(this._bites.shift(), now); this._bitten++; hit = true;
            }
            if (hit) this.shade();
            const left = this.VEIL_MS[mode] * (1 - p);
            if (left < 250) this._shade.style.opacity = (0.5 * left / 250).toFixed(3);
            this.crumbs(fx, now, Math.min(1, left / 200));
            const k = Math.max(0, 1 - (now - this._hit) / 130);
            this._box.style.transform = k ? `translate3d(${(Math.sin(now * 0.09) * 2.2 * k).toFixed(2)}px,0,0)` : '';
            return;
        }
        // Полоски доехали — холст больше не трогаем.
        const go = this.moving(now);
        if (go || !this._still) { this.paint(now); this._still = !go; }
    },
    veilPending() {
        if (this._plainMode || !this._cv) return false;
        return (this._bites && this._bites.length > 0) || !this._still && this.moving(performance.now());
    },
    // Решётка сомкнулась: сырое тесто румянится. Проявление — css, оно идёт на
    // видеокарте и не замирает, пока кухня собирается.
    veilStill() {
        if (this._plainMode || !this._cv) return;
        this.paint(performance.now());
        this.topIn(this.BROWN_MS);
    },
    // Прогрев: распаковать картинки и отдать их видеокарте заранее.
    veilWarm(ctx) {
        if (!this.imgs.ready) return;
        ['raw-v', 'raw', 'bars-v', 'bars-h', 'gold'].forEach(n => ctx.drawImage(this.imgs[n], -500, -500, 4, 8));
    },
    veilHide() {
        this.strips().forEach(s => { s.from = s.to = s.t0 = s.d = s.j = 0; });
        this._full = this._still = false; this._bites = []; this._crumbs = [];
        if (!this._box) return;
        this._top.style.transition = 'none'; this._top.style.display = 'none'; this._top.style.opacity = '0';
        this._box.style.display = 'none'; this._box.style.transform = '';
        this._cv.width = this._cv.height = this._shade.width = this._shade.height = 0;
    },

    // Картинок нет (сеть не отдала): покров — ровное тесто, проявляется и
    // тает. Переход обязан работать и без красоты.
    plainVeil(ctx, mode, p) {
        const on = mode === 'cover' || mode === 'close' || mode === 'finish', off = mode === 'reveal' || mode === 'clear';
        ctx.clearRect(0, 0, STAGE_W, STAGE_H);
        const a = on ? p : off ? 1 - p : (mode === 'burst' ? 0.3 * (MgVeil.knocks || 1) : 0.3 * (1 - p));
        ctx.globalAlpha = a; ctx.fillStyle = PALETTE.kitchenPie.gold; ctx.fillRect(0, 0, STAGE_W, STAGE_H); ctx.globalAlpha = 1;
        if (mode === 'reveal') { ctx.save(); ctx.globalAlpha = 1; this.plain(ctx); ctx.restore(); }
    }
});
