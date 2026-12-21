// ================= ЛЕНЬ: ПЕРЕХОД — ОБЛАЧНЫЙ ЗАНАВЕС =================
// Покров окна (src/core/mg-veil.js) для шкурки лени (garden-clouds.js).
// Два облачных берега, слева и справа. Вход: берега наплывают из-за краёв
// экрана, смыкаются от середины к верху и низу (cover), под ними сад
// собирается, потом берега расходятся по сторонам — остаётся рамка
// (reveal). Выход — то же (close / clear). В забеге крестик сдвигает
// занавес на треть за нажатие (burst), не нажал дальше — он расходится
// (pop), третье нажатие закрывает до конца (finish).
//
// ---------- ПОЧЕМУ ЗАНАВЕС (вторая версия покрова) ----------
// Первая: сотня облаков по всему экрану, каждое в своём состоянии, ближние
// проявлялись на месте прозрачностью, уходящие вырезались из общей кучи
// (destination-out). На записи: полупрозрачное облако поверх облака —
// грязная муть, комната сквозь неё серая; вырезы — дыры-трафареты в форме
// облаков, сквозь которые видна сцена; направления нет — облака возникали
// вразнобой. Закрытый экран — ровная «вата» одинаковых облачков.
// Теперь у движения одна мысль: облака ПЛЫВУТ, непрозрачные, из-за края и
// за край, и ничего не проявляется и не вырезается. Глубина — два слоя:
// дальний (ряды облаков, чуть сиреневее) и ближний (крупные светлые облака с
// тенью на дальних), ближний ходит дальше и позже — параллакс. Ряды идут
// волной (середина раньше), а не жёстким листом; соседние ряды на стыке
// заходят друг на друга «молнией».
//
// Всё движение — одна величина: насколько занавес закрыт (у каждой полосы
// своя, с задержкой волны). Ход меняет только цель, начиная с того места,
// где полоса сейчас: нажатия в забеге и переход перебивают друг друга
// посреди движения без скачка.
//
// ДЁШЕВО (traps, п. 175 — платит закрашенная площадь): полосы облаков
// пекутся ОДИН раз в простое в свои маленькие холсты и кладутся внутрь
// покрова; на ходу кадр только сдвигает их transform — это работа
// видеокарты, перекраски нет вовсе. Холст покрова пустой.

Object.assign(GardenClouds, {
    VEIL_MS: { cover: 850, reveal: 1000, close: 850, clear: 950, burst: 600, pop: 800, finish: 750 },
    SHAPES: 8,
    SPRITE_PX: 1.5,    // точек атласа на единицу сцены
    CW: 200, CH: 120,  // облако при масштабе 1: ширина и высота огибающей

    // ---------- АТЛАС ----------
    // Форма кучевого облака — гладкое объединение бугров (башня, брюхо,
    // плечи), а не круги: бугры задают только огибающую, край и клубы лепит
    // шум (garden-clouds.js, bake). (x, y) — от середины дна, y вверх минус.
    cloudBlobs(seed) {
        const r = gdRng(seed), H = this.CH, B = [];
        const tx = (r() - 0.5) * 22, tr = H * (0.36 + r() * 0.08);
        B.push({ x: tx, y: -tr * (1.22 + r() * 0.12), r: tr });
        B.push({ x: tx + (r() - 0.5) * 24, y: -tr * 0.55, r: tr * 0.84 });
        [-1, 1].forEach(sd => {
            const r1 = tr * (0.62 + r() * 0.16), x1 = tx + sd * (tr * 0.8 + r1 * 0.4);
            B.push({ x: x1, y: -r1 * (0.92 + r() * 0.2), r: r1 });
            const r2 = r1 * (0.55 + r() * 0.15), x2 = x1 + sd * (r1 * 0.75 + r2 * 0.4);
            B.push({ x: x2, y: -r2 * (0.82 + r() * 0.2), r: r2 });
        });
        return B;
    },
    spriteOpts(B, n) {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9;
        for (const b of B) { x0 = Math.min(x0, b.x - b.r); x1 = Math.max(x1, b.x + b.r); y0 = Math.min(y0, b.y - b.r); }
        // Шум пучит клубы на треть радиуса за огибающую: запас, и у края
        // коробки плотность гасится — иначе облако обрезалось бы прямой.
        const P = 20, box = { x: Math.floor(x0 - P), y: Math.floor(y0 - P), w: 0, h: 0 };
        box.w = Math.ceil(x1 + P) - box.x; box.h = 18 - box.y;
        return {
            box,
            o: {
                env: (x, y) => {
                    let s = 0;
                    for (const b of B) s += Math.exp((1 - Math.hypot(x - b.x, y - b.y) / b.r) * 6);
                    let e = Math.log(s) / 6;
                    // Мягко плоское дно: кучевое сидит на своём уровне конденсации.
                    if (y > -8) e -= (y + 8) * 0.04;
                    return e;
                },
                cap: (x, y, v) => Math.min(v, (Math.min(x - box.x, box.x + box.w - x, y - box.y, box.y + box.h - y) - 1) / 5),
                low: (x, y) => Math.max(0, Math.min(1, (y + 40) / 40)),
                f1: 0.024, relief: 18, ox: n * 37.3, oy: n * 19.7
            }
        };
    },
    // Формы облаков в атлас, два ряда: холст во всю ширину всех облаков вышел
    // бы за предел размера холста старых iPhone. px — точек на единицу:
    // облако мягкое, растяжку при дорисовке глаз не видит.
    *bakeSprites(px) {
        if (this._sprites && this._spriteScale >= px) return;
        const set = {};
        yield* this.bakeAtlas(px, this.SHAPES, 300, 0, set);
        if (this._atlas) this._atlas.width = this._atlas.height = 0;
        this._atlas = set.atlas;
        this._sprites = set.S; this._spriteScale = px;
    },
    // Крупные облака занавеса — свой атлас в высоком разрешении: растянутые
    // картинки общего атласа (первая проба, масштаб 2,15) на телефоне
    // мылились и шли штриховкой. Три формы, у каждой свой шум.
    BIG_SHAPES: 3,
    BIG_PX: 2,         // ≈ fs × VEIL_PX: столько точек нужно на экране
    *bakeBig() {
        if (this._big) return;
        const set = {};
        yield* this.bakeAtlas(this.BIG_PX, this.BIG_SHAPES, 900, 20, set);
        this._bigAtlas = set.atlas; this._big = set.S;
    },
    *bakeAtlas(px, n, seedOff, noiseOff, set) {
        const S = [], cvs = [];
        for (let i = 0; i < n; i++) {
            const { box, o } = this.spriteOpts(this.cloudBlobs(this.SEED + seedOff + i * 17), noiseOff + i), out = {};
            yield* this.bake(box, px, o, out);
            cvs.push({ box, cv: out.cv, ext: out.ext });
        }
        const PER = Math.ceil(n / 2), GAP = 2;
        const cw = Math.max.apply(null, cvs.map(c => c.cv.width)) + GAP, ch = Math.max.apply(null, cvs.map(c => c.cv.height)) + GAP;
        const atlas = document.createElement('canvas');
        atlas.width = cw * PER; atlas.height = ch * 2;
        const A = atlas.getContext('2d');
        cvs.forEach((c, i) => {
            const sx = (i % PER) * cw, sy = Math.floor(i / PER) * ch;
            A.drawImage(c.cv, sx, sy);
            S.push({ src: atlas, sx, sy, sw: c.cv.width, sh: c.cv.height, bx0: c.box.x, by0: c.box.y, bw: c.cv.width / px, bh: c.cv.height / px, ext: c.ext });
            c.cv.width = c.cv.height = 0;
        });
        set.atlas = atlas; set.S = S;
        yield;
    },
    // Поставить облако: середина дна в (x, y), масштаб s, форма shape
    // (big — из атласа крупных).
    spriteOf(it) { return (it.big ? this._big : this._sprites)[it.shape]; },
    put(g, it) {
        const e = this.spriteOf(it), s = it.s;
        g.drawImage(e.src, e.sx, e.sy, e.sw, e.sh, it.x + e.bx0 * s, it.y + e.by0 * s, e.bw * s, e.bh * s);
    },
    sprites() { if (!this._sprites) for (const _ of this.bakeSprites(this.SPRITE_PX)) { /* до конца */ } },

    // ---------- ЗАНАВЕС: РАСКЛАДКА ----------
    // Ряды дальнего слоя: шаг row, нахлёст берегов за серединой seam, масштаб s0..s1 —
    // не крупнее 1,35: дальше картинка атласа уже растянута. Полоса — два
    // ряда одной стороны (у полосы на ряд холсты перекрывались вдвое с
    // лишним, память зря). Ближний слой — front облаков на берег, fs.
    BANK: { row: 64, seam: 44, s0: 1.05, s1: 1.35, band: 2, front: 3, fs: 1.6 },
    LAG: 0.36,         // доля хода на волну задержек (у полосы ход короче)
    VEIL_PX: 1.35,     // точек на единицу у полос (не больше экрана)
    *veilGen() {
        if (this._vs) return;
        this.sprites();
        if (!this._big) for (const _ of this.bakeBig()) { /* до конца */ }
        const r = gdRng(this.SEED + 101), B = this.BANK, W = STAGE_W, H = STAGE_H, S = this._sprites, half = W / 2;
        const strip = (side, front) => ({ side, front, clouds: [], e: 0, from: 0, to: 0, t0: 0, dur: 1,
                                          dy: (r() - 0.5) * (front ? 34 : 22), wave: r() });
        const back = [];
        let row = 0, L = null, R = null;
        for (let y = 26; y < H + 60; y += B.row * (0.92 + r() * 0.16), row++) {
            if (row % B.band === 0) {
                L = strip(-1, false); R = strip(1, false);
                L.row = R.row = row / B.band; L.ry = R.ry = y;
                back.push(L, R);
            }
            // Каждый берег — от стыка наружу: крайнее облако заходит за
            // середину на seam ± разброс. Раскладка общим рядом с делением по
            // середине облака (первая проба) давала нахлёст в полэкрана — на
            // раскрытии сад показывался только через треть секунды.
            [L, R].forEach(st => {
                const sd = st.side;
                let edge = half - sd * (B.seam + (r() - 0.5) * 30), first = true;
                while (sd < 0 ? edge > -40 : edge < W + 40) {
                    const it = { x: 0, y: y + (r() - 0.5) * 30, s: B.s0 + r() * (B.s1 - B.s0), shape: Math.floor(r() * S.length) };
                    const e = S[it.shape].ext;
                    // Край формы (ext) — в edge, дальше шаг наружу.
                    it.x = sd < 0 ? edge - e.r * it.s : edge - e.l * it.s;
                    st.clouds.push(it);
                    const w = (e.r - e.l) * it.s;
                    edge += sd * w * (first ? 0.55 : 0.62 + r() * 0.12);
                    first = false;
                }
            });
        }
        back.forEach(st => { st.ry = st.clouds.reduce((a, it) => a + it.y, 0) / Math.max(1, st.clouds.length); });
        yield;
        // Добор: на закрытом занавесе не должно быть ни одной щели
        // (traps, п. 166). Облачко — в полосу ближайшего ряда своей стороны.
        // Проверка в полном разрешении: в половинном щель в точку-две
        // пропадала, а на экране светилась.
        const cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const g = cv.getContext('2d', { willReadFrequently: true });
        for (let pass = 0; pass < 4; pass++) {
            g.clearRect(0, 0, W, H);
            back.forEach(st => st.clouds.forEach(it => this.put(g, it)));
            yield;
            const d = g.getImageData(0, 0, W, H).data, cell = {};
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
                if (d[(y * W + x) * 4 + 3] >= 250) continue;
                const key = Math.floor(x / 14) + ',' + Math.floor(y / 14);
                const c = cell[key] || (cell[key] = { n: 0, sx: 0, sy: 0 });
                c.n++; c.sx += x; c.sy += y;
            }
            const holes = Object.values(cell);
            if (!holes.length) break;
            holes.forEach(c => {
                const x = c.sx / c.n, y = c.sy / c.n + 34;
                let best = null;
                back.forEach(st => { if ((x < half) === (st.side < 0) && (!best || Math.abs(st.ry - y) < Math.abs(best.ry - y))) best = st; });
                best.clouds.push({ x, y, s: 0.8 + r() * 0.25, shape: Math.floor(r() * S.length) });
            });
            yield;
        }
        cv.width = cv.height = 0;
        // Ближний слой: крупные облака по высоте экрана, ближе к стыку.
        const front = [];
        [-1, 1].forEach(side => {
            for (let i = 0; i < B.front; i++) {
                // Правые — на полшага ниже левых: плоские донья крупных облаков
                // на одной высоте слева и справа тянулись линией через весь экран.
                const st = strip(side, true), y = 110 + (i + (side > 0 ? 0.5 : 0)) * (H - 110) / B.front + (r() - 0.5) * 50;
                const x = side < 0 ? 60 + r() * 90 : W - 60 - r() * 90;
                st.clouds.push({ x, y, s: B.fs * (0.9 + r() * 0.2), shape: (i + (side > 0 ? 1 : 0)) % this.BIG_SHAPES, big: true });
                st.ry = y;
                front.push(st);
            }
        });
        // Глубина: дальние ряды сверху вниз (нижний поверх), на стыке
        // через ряд то левая, то правая полоса поверх — «молния»; ближние
        // поверх всех.
        back.sort((a, b) => a.row - b.row || ((a.side < 0) === (a.row % 2 === 0) ? -1 : 1));
        front.sort((a, b) => a.ry - b.ry);
        const all = back.concat(front);
        all.forEach(st => {
            let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
            st.clouds.forEach(it => {
                const e = this.spriteOf(it).ext;
                x0 = Math.min(x0, it.x + e.l * it.s); x1 = Math.max(x1, it.x + e.r * it.s);
                y0 = Math.min(y0, it.y + e.t * it.s); y1 = Math.max(y1, it.y + e.b * it.s);
            });
            // Запас за краем формы: ext считан по заметной плотности, а
            // слабая дымка за ним, обрезанная прямой, проступала линией.
            const pad = st.front ? 22 : 7;
            // За краем экрана облако не видно никогда: туда полоса только уходит.
            if (st.side < 0) x0 = Math.max(x0 - pad, -6); else x0 -= pad;
            if (st.side > 0) x1 = Math.min(x1 + pad, W + 6); else x1 += pad;
            st.x0 = x0; st.x1 = x1; st.y0 = y0 - pad; st.y1 = y1 + pad * 1.4;
            // Ход до полной скрытости за своим краем.
            st.travel = st.side < 0 ? -(st.x1 + 6) : (W - st.x0) + 6;
            // Середина экрана по высоте смыкается первой и расходится первой.
            st.mid = Math.min(1, Math.abs((st.y0 + st.y1) / 2 - H / 2) / (H / 2));
        });
        this._vs = all;
    },

    // Полоса в свой холст: облака, у дальних — сиреневая дымка поверх, у
    // ближних — мягкая тень на дальние (печётся один раз, тут фильтр можно).
    bakeStrip(st, px) {
        if (st.cv && st.px === px) return;
        const k = PALETTE.garden, w = st.x1 - st.x0, h = st.y1 - st.y0;
        const cv = st.cv || document.createElement('canvas');
        cv.width = Math.ceil(w * px); cv.height = Math.ceil(h * px);
        const g = cv.getContext('2d');
        g.setTransform(px, 0, 0, px, -st.x0 * px, -st.y0 * px);
        if (st.front) {
            // Тень не подчиняется матрице — её размер в точках холста.
            // Мягкая и почти без сдвига: со сдвигом вниз плоские донья крупных
            // облаков ложились на дальние тёмными полосами поперёк экрана.
            g.shadowColor = gdA(gdMix(k.cloud.shade, k.dusk.zenith, 0.6), 0.3);
            g.shadowBlur = 22 * px; g.shadowOffsetX = 3 * px; g.shadowOffsetY = 5 * px;
        }
        st.clouds.forEach(it => this.put(g, it));
        g.shadowColor = 'transparent';
        if (!st.front) {
            g.globalCompositeOperation = 'source-atop';
            g.fillStyle = gdA(gdMix(k.cloud.shade, k.dusk.zenith, 0.35), 0.13);
            g.fillRect(st.x0, st.y0, w, h);
            g.globalCompositeOperation = 'source-over';
        }
        st.cv = cv; st.px = px;
        Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: w + 'px', height: h + 'px',
            background: 'none', zIndex: 'auto', pointerEvents: 'none', willChange: 'transform', display: 'none' });
    },

    // Атлас, раскладка и полосы — в простое, следом за рамкой (окно зовёт
    // prepareGen после drawGen): на входе в игру их уже не ждут.
    *prepareGen(scale) {
        yield* this.bakeSprites(this.SPRITE_PX);
        yield;
        yield* this.bakeBig();
        yield* this.veilGen();
        yield;
        const px = Math.min(this.VEIL_PX, scale || 1);
        for (const st of this._vs) {
            this.bakeStrip(st, px);
            yield;
        }
    },
    veilStrips() {
        if (!this._vs || this._vs.some(st => !st.cv)) for (const _ of this.prepareGen(this._scaleGuess())) { /* до конца */ }
        return this._vs;
    },
    _scaleGuess() {
        const st = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--stage-scale')) || 1;
        return Math.min(2, (window.devicePixelRatio || 1) * st);
    },

    // Слой полос внутри покрова: под его холстами (они пустые).
    veilMount() {
        const all = this.veilStrips();
        if (!this._vbox) {
            const box = document.createElement('div');
            Object.assign(box.style, { position: 'absolute', left: '0', top: '0', width: STAGE_W + 'px', height: STAGE_H + 'px',
                overflow: 'hidden', pointerEvents: 'none' });
            all.forEach(st => box.appendChild(st.cv));
            this._vbox = box;
        }
        const host = typeof MgVeil !== 'undefined' ? MgVeil.el : null;
        if (host && this._vbox.parentNode !== host) host.insertBefore(this._vbox, host.firstChild);
        this._vbox.style.display = '';
    },

    // ---------- ХОДЫ ----------
    targetOf(mode) {
        if (mode === 'burst') return Math.min(2, Math.max(1, typeof MgVeil !== 'undefined' ? MgVeil.knocks : 1)) / 3;
        return mode === 'cover' || mode === 'close' || mode === 'finish' ? 1 : 0;
    },
    // Задержка волны, доля хода: середина раньше краёв, ближний слой
    // смыкается последним (накатывает на дальний) и расходится первым.
    delayOf(st, closing) {
        if (st.front) return closing ? 0.18 + 0.1 * st.wave : 0.04 * st.wave;
        return closing ? 0.03 + 0.18 * st.mid + 0.07 * st.wave : 0.05 + 0.18 * st.mid + 0.08 * st.wave;
    },
    // Сходятся — быстро из-за края и мягко садятся. Расходятся — плавно
    // трогаются и разгоняются: берега заходят друг на друга, и при вялом
    // начале (первая проба, «медленный синус») просвет появлялся только
    // через полхода — секунда занавеса без движения.
    eAt(st, now) {
        const q = (now - st.t0) / st.dur;
        if (q <= 0) return st.from;
        if (q >= 1) return st.to;
        const k = st.to > st.from ? 1 - Math.pow(1 - q, 3) : 0.5 - 0.5 * Math.cos(q * Math.PI);
        return st.from + (st.to - st.from) * k;
    },
    veilStart(ctx, mode) {
        const now = performance.now(), ms = this.VEIL_MS[mode] || 800, to = this.targetOf(mode);
        this.veilStrips().forEach(st => {
            const cur = this.eAt(st, now);
            st.from = cur; st.to = to;
            st.t0 = now + this.delayOf(st, to > cur) * ms;
            st.dur = ms * (1 - this.LAG);
        });
        this.veilMount();
        this.place(now);
    },
    // Где полоса: сдвиг от закрытого места на (1 − e) хода, с лёгким
    // косым подплывом (dy) — облака идут не по линейке.
    posOf(st, e) { return { x: st.x0 + (1 - e) * st.travel, y: st.y0 + (1 - e) * st.dy }; },
    place(now) {
        for (const st of this._vs) {
            const e = this.eAt(st, now), cv = st.cv;
            if (e <= 0.0005) { if (cv.style.display !== 'none') cv.style.display = 'none'; continue; }
            if (cv.style.display === 'none') cv.style.display = '';
            const p = this.posOf(st, e), tr = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0)`;
            if (st._tr !== tr) { cv.style.transform = tr; st._tr = tr; }
        }
    },
    veil() { this.place(performance.now()); },
    veilPending() {
        const now = performance.now();
        return (this._vs || []).some(st => now < st.t0 + st.dur);
    },
    // Покров стоит, пока сад собирается: полосы на местах. Полное
    // разрешение не нужно — полосы и так испечены в своём.
    veilStill() {
        (this._vs || []).forEach(st => { st.from = st.to; st.t0 = 0; });
        this.place(performance.now());
    },
    veilWarm(ctx) {
        // Полосы один раз через видеокарту — за кадром.
        this.veilStrips().forEach(st => ctx.drawImage(st.cv, -500, -500, 4, 4));
    },
    veilHide() {
        (this._vs || []).forEach(st => { st.e = st.from = st.to = 0; st.t0 = 0; st._tr = null; if (st.cv) st.cv.style.display = 'none'; });
        if (this._vbox) this._vbox.style.display = 'none';
    },

    // ---------- ДЛЯ ПРОБ ----------
    // Кадр занавеса на обычный холст (съёмка, tools/shot-garden.js).
    render(g, now) {
        this.clearCtx(g);
        this.veilStrips().forEach(st => {
            const e = this.eAt(st, now);
            if (e <= 0.0005) return;
            const p = this.posOf(st, e);
            g.drawImage(st.cv, p.x, p.y, st.x1 - st.x0, st.y1 - st.y0);
        });
    },
    clearCtx(ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
    },
    // Сколько точек экрана не закрыто дальним слоем на закрытом занавесе
    // и сколько памяти держат полосы.
    veilHoles() {
        const all = this.veilStrips(), cv = document.createElement('canvas');
        cv.width = STAGE_W; cv.height = STAGE_H;
        const g = cv.getContext('2d');
        all.forEach(st => { if (!st.front) g.drawImage(st.cv, st.x0, st.y0, st.x1 - st.x0, st.y1 - st.y0); });
        const d = g.getImageData(0, 0, STAGE_W, STAGE_H).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] < 250) n++;
        const mb = all.reduce((a, st) => a + st.cv.width * st.cv.height * 4, 0) / 1048576;
        return { holes: n, strips: all.length, clouds: all.reduce((a, st) => a + st.clouds.length, 0), mb: +mb.toFixed(2) };
    }
});

if (typeof window !== 'undefined') window.GardenClouds = GardenClouds;
