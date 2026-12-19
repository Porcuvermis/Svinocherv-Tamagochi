// ================= ЛЕНЬ: ПЕРЕХОД — ОБЛАКА СМЫКАЮТСЯ И РАСХОДЯТСЯ =================
// Покров окна (src/core/mg-veil.js) для шкурки лени (garden-clouds.js).
// Вход: кучевые облака наплывают с боков к середине и смыкаются — экран
// становится облачным небом (cover), под ним сад собирается, потом облака
// расходятся от середины в стороны и тают, остаётся рамка (reveal). Выход —
// то же (close / clear). В забеге крестик набрасывает треть облаков за
// нажатие (burst), не нажал дальше — они уплывают (pop), третье нажатие
// досыпает остальное (finish).
//
// Облака покрова — ряды со сдвигом через один, нижний ряд поверх верхнего:
// его бугристый верх ложится на затенённый низ ряда выше, и экран читается
// как облачное небо, а не куча шаров. Каждое облако в своём
// состоянии: нет / наплывает / стоит / уплывает. Кадр считается по ЧАСАМ
// (performance.now), а не по доле хода: нажатия в забеге и переход могут
// перебить друг друга посреди движения, и облако продолжает с того места,
// где было. Подложки нет: облаков (с добором в щели) столько, что стоящие
// закрывают экран сплошь (docs/traps.md, п. 166; проверка —
// GardenClouds.veilHoles()).
//
// ДЁШЕВО (traps, п. 175): облако рисуется один раз в атлас (восемь форм),
// дальше покров только ставит картинки. Стоящие копятся в холсте-«куче»,
// севшее рисуется в неё ОДИН раз, уплывающее — вырезается (destination-out).
// Кадр — копия кучи и только движущиеся облака. Издалека плывёт лишь
// четверть (DRIFT_SHARE), остальные проявляются на месте с коротким
// подплывом за POP_IN мс, когда к ним подходит фронт.

Object.assign(GardenClouds, {
    VEIL_MS: { cover: 950, reveal: 1000, close: 950, clear: 1000, burst: 650, pop: 750, finish: 850 },
    SHAPES: 8,
    CW: 200, CH: 120,  // облако покрова: ширина и высота при масштабе 1
    ROW: 62, COL: 150, // шаг рядов и облаков в ряду
    DRIFT_IN: 440,     // далёкое облако наплывает, мс
    DRIFT_OUT: 480,    // и уплывает
    POP_IN: 150,       // ближнее проявляется на месте
    POP_OUT: 190,      // и тает
    DRIFT_SHARE: 0.25,

    // ---------- АТЛАС ----------
    // Восемь форм кучевого облака, два ряда по четыре: холст во всю ширину
    // восьми облаков вышел бы за предел размера холста старых iPhone.
    *bakeSprites(scale) {
        if (this._sprites && this._spriteScale >= scale) return;
        const lw = this.lw(), PAD = lw * 2 + 2, S = [];
        const shapes = [];
        for (let i = 0; i < this.SHAPES; i++) {
            const B = this.cumulus(this.SEED + 300 + i * 17, this.CW, this.CH);
            let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
            for (const b of B) { x0 = Math.min(x0, b.x - b.r); x1 = Math.max(x1, b.x + b.r); y0 = Math.min(y0, b.y - b.r); y1 = Math.max(y1, b.y + b.r); }
            shapes.push({ B, bx0: x0 - PAD, by0: y0 - PAD, bw: x1 - x0 + PAD * 2, bh: y1 - y0 + PAD * 2 });
        }
        const PER = 4, GAP = 2;
        const cw = Math.ceil(Math.max.apply(null, shapes.map(s => s.bw)) * scale) + GAP;
        const ch = Math.ceil(Math.max.apply(null, shapes.map(s => s.bh)) * scale) + GAP;
        const atlas = document.createElement('canvas');
        atlas.width = cw * PER; atlas.height = ch * Math.ceil(this.SHAPES / PER);
        const A = atlas.getContext('2d');
        for (let i = 0; i < shapes.length; i++) {
            const sh = shapes[i], sx = (i % PER) * cw, sy = Math.floor(i / PER) * ch;
            A.setTransform(scale, 0, 0, scale, sx - sh.bx0 * scale, sy - sh.by0 * scale);
            // Без плоского среза: в покрове облака стоят рядами, и прямые днища
            // складывались в полосы-полки через весь экран (первая проба).
            this.paintMass(A, sh.B, { tone: 'near', lw });
            S.push({ src: atlas, sx, sy, sw: sh.bw * scale, sh: sh.bh * scale, bx0: sh.bx0, by0: sh.by0, bw: sh.bw, bh: sh.bh });
            yield;
        }
        A.setTransform(1, 0, 0, 1, 0, 0);
        if (this._atlas) this._atlas.width = this._atlas.height = 0;
        this._atlas = atlas;
        this._sprites = S; this._spriteScale = scale;
    },
    // Поставить облако: середина дна в (x, y), масштаб s, форма shape.
    put(g, it) {
        const e = this._sprites[it.shape], s = it.s;
        g.drawImage(e.src, e.sx, e.sy, e.sw, e.sh, it.x + e.bx0 * s, it.y + e.by0 * s, e.bw * s, e.bh * s);
    },
    sprites() { if (!this._sprites) for (const _ of this.bakeSprites(2)) { /* до конца */ } },

    // ---------- РАСКЛАДКА ПОКРОВА ----------
    veilClouds() {
        if (this._vc) return this._vc;
        this.sprites();
        const r = gdRng(this.SEED + 101), out = [], W = STAGE_W, H = STAGE_H;
        const cloud = (x, y, s) => ({
            x, y, s, shape: Math.floor(r() * this.SHAPES),
            // Уходит к ближнему боку, оттуда и приходит.
            nx: x < W / 2 ? -1 : 1,
            order: Math.max(0, Math.min(x, W - x)) + r() * 50,
            group: 0, st: 'off', t0: 0, pile: false, drifts: false
        });
        let row = 0;
        for (let y = 30; y < H + this.CH * 0.6; y += this.ROW, row++) {
            const off = (row % 2) * this.COL / 2 + (r() - 0.5) * 24;
            for (let x = -this.COL / 2 + off; x < W + this.COL / 2; x += this.COL) {
                out.push(cloud(x + (r() - 0.5) * 26, y + (r() - 0.5) * 10, 0.92 + r() * 0.3));
            }
        }
        // Добор: три прохода, в каждом — облачко на каждую клетку 12×12 со щелью.
        const K = 0.5, cv = document.createElement('canvas');
        cv.width = W * K; cv.height = H * K;
        const g = cv.getContext('2d', { willReadFrequently: true });
        for (let pass = 0; pass < 3; pass++) {
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, cv.width, cv.height);
            g.setTransform(K, 0, 0, K, 0, 0);
            out.forEach(it => this.put(g, it));
            const d = g.getImageData(0, 0, cv.width, cv.height).data, cell = {};
            for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
                if (d[(y * cv.width + x) * 4 + 3] >= 250) continue;
                const key = Math.floor(x / K / 12) + ',' + Math.floor(y / K / 12);
                const c = cell[key] || (cell[key] = { n: 0, sx: 0, sy: 0 });
                c.n++; c.sx += x / K; c.sy += y / K;
            }
            const holes = Object.values(cell).filter(c => c.n >= 2);
            if (!holes.length) break;
            // Дыра закрывается телом облачка, а не дном: дно ставится ниже.
            holes.forEach(c => out.push(cloud(c.sx / c.n, c.sy / c.n + 30, 0.66 + r() * 0.2)));
        }
        cv.width = cv.height = 0;
        // Группы нажатий — вперемешку по экрану.
        out.forEach(it => { it.group = Math.floor(r() * 3); it.drifts = r() < this.DRIFT_SHARE; });
        // В покое (veilStill) облака кладутся сверху вниз: нижний ряд поверх.
        out.sort((a, b) => a.y - b.y);
        const byOrder = out.slice().sort((a, b) => a.order - b.order);
        byOrder.forEach((it, n) => { it.rank = n / byOrder.length; });
        return (this._vc = out);
    },
    // Атлас и раскладка считаются в простое, следом за рамкой (окно зовёт
    // prepareGen после drawGen): на входе в игру их уже не ждут.
    *prepareGen() { yield* this.bakeSprites(2); yield; this.veilClouds(); yield; },

    // ---------- ХОДЫ ----------
    durOf(it) {
        return it.st === 'in' ? (it.drifts ? this.DRIFT_IN : this.POP_IN) : (it.drifts ? this.DRIFT_OUT : this.POP_OUT);
    },
    land(it, now, delay) {
        const p = this.cloudAt(it, now);
        const far = it.drifts ? 260 : 28;
        it.from = p ? { x: p.x, y: p.y, o: p.o } : { x: it.x + it.nx * far, y: it.y, o: 0 };
        it.st = 'in';
        it.t0 = now + delay + (it.drifts ? 0 : this.DRIFT_IN - this.POP_IN);
    },
    blow(it, now, delay) {
        const p = this.cloudAt(it, now) || { x: it.x, y: it.y, o: 1 };
        const far = it.drifts ? 280 : 30;
        it.from = { x: p.x, y: p.y, o: p.o };
        it.to = { x: p.x + it.nx * far, y: p.y - (it.drifts ? 12 : 3), o: 0 };
        it.st = 'out'; it.t0 = now + delay;
    },
    // Где облако сейчас (null — его нет на экране): дно, прозрачность.
    // Состояние переводится здесь же, по часам.
    cloudAt(it, now) {
        if (it.st === 'off') return null;
        if (it.st === 'on') return { x: it.x, y: it.y, o: 1 };
        const e = (now - it.t0) / this.durOf(it), F = it.from;
        if (it.st === 'in') {
            if (e < 0) return null;
            if (e >= 1) { it.st = 'on'; return { x: it.x, y: it.y, o: 1 }; }
            const q = 1 - Math.pow(1 - e, 3);
            return { x: F.x + (it.x - F.x) * q, y: F.y + (it.y - F.y) * q, o: F.o + (1 - F.o) * Math.min(1, e * (it.drifts ? 3 : 1.6)) };
        }
        if (e < 0) return { x: F.x, y: F.y, o: F.o };
        if (e >= 1) { it.st = 'off'; return null; }
        const q = e * e, T = it.to;
        return { x: F.x + (T.x - F.x) * q, y: F.y + (T.y - F.y) * q, o: F.o * (1 - Math.pow(e, it.drifts ? 2 : 1)) };
    },
    // Наплывают с боков (rank растёт к середине), уплывают от середины.
    sweep(now, ms, fn, pick) {
        const span = Math.max(0, ms - (fn === 'land' ? this.DRIFT_IN : this.DRIFT_OUT));
        this.veilClouds().forEach(it => {
            if (pick(it)) this[fn](it, now, (fn === 'land' ? it.rank : 1 - it.rank) * span);
        });
    },

    veilStart(ctx, mode) {
        const now = performance.now(), ms = this.VEIL_MS[mode] || 800;
        const here = (it) => it.st === 'in' || it.st === 'on';
        if (mode === 'cover' || mode === 'close' || mode === 'finish') this.sweep(now, ms, 'land', it => !here(it));
        else if (mode === 'burst') {
            const g = (typeof MgVeil !== 'undefined' ? MgVeil.knocks : 1) - 1;
            this.sweep(now, ms, 'land', it => !here(it) && it.group === g % 3);
        } else this.sweep(now, ms, 'blow', here);
        this.render(ctx, now);
    },
    veil(ctx) { this.render(ctx, performance.now()); },
    veilPending() {
        return this.veilClouds().some(it => it.st === 'in' || it.st === 'out');
    },
    veilStill(ctx) {
        // Покров стоит, пока сад собирается: все облака на местах, куча
        // собрана заново (без выкусов от уплывших), и холст покрова — в
        // полном разрешении, прямо облаками, рядами сверху вниз.
        this.veilClouds().forEach(it => { if (it.st !== 'off') it.st = 'on'; });
        this.rebuildPile();
        this.clearCtx(ctx);
        this.veilClouds().forEach(it => { if (it.st === 'on') this.put(ctx, it); });
    },
    veilWarm(ctx) {
        // Атлас и куча один раз через видеокарту — за кадром.
        this.sprites();
        ctx.drawImage(this._atlas, -500, -500, 4, 4);
        ctx.drawImage(this.pileCtx().canvas, -500, -500, 4, 4);
    },
    veilHide() {
        (this._vc || []).forEach(it => { it.st = 'off'; it.pile = false; });
        if (this._pile) this._pile.clearRect(0, 0, STAGE_W, STAGE_H);
    },

    // ---------- КУЧА ----------
    // Холст 390×844 в единичном разрешении — как покров на ходу.
    pileCtx() {
        if (!this._pile) {
            const cv = document.createElement('canvas');
            cv.width = STAGE_W; cv.height = STAGE_H;
            this._pile = cv.getContext('2d');
        }
        return this._pile;
    },
    rebuildPile() {
        const g = this.pileCtx();
        g.clearRect(0, 0, STAGE_W, STAGE_H);
        this.veilClouds().forEach(it => { it.pile = it.st === 'on'; if (it.pile) this.put(g, it); });
    },
    clearCtx(ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
    },

    // ---------- КАДР ----------
    render(ctx, now) {
        this.sprites();
        const g = this.pileCtx(), moving = [];
        for (const it of this.veilClouds()) {
            const p = this.cloudAt(it, now);
            if (it.st === 'on') {
                if (!it.pile) { this.put(g, it); it.pile = true; }
                continue;
            }
            // Начало уплывать — вырезать из кучи. Вместе с ним уходят и края
            // соседей: просвет растёт от середины — так и задумано.
            if (it.pile && (it.st !== 'out' || now >= it.t0)) {
                g.globalCompositeOperation = 'destination-out';
                this.put(g, it);
                g.globalCompositeOperation = 'source-over';
                it.pile = false;
            }
            if (p && !it.pile) moving.push([it, p]);
        }
        this.clearCtx(ctx);
        ctx.drawImage(g.canvas, 0, 0, STAGE_W, STAGE_H);
        for (const [it, p] of moving) {
            ctx.globalAlpha = Math.max(0, Math.min(1, p.o));
            this.put(ctx, { x: p.x, y: p.y, s: it.s, shape: it.shape });
        }
        ctx.globalAlpha = 1;
    },

    // Для проб: сколько точек экрана не закрыто, когда встали все облака.
    veilHoles() {
        this.sprites();
        const cv = document.createElement('canvas');
        cv.width = STAGE_W; cv.height = STAGE_H;
        const g = cv.getContext('2d');
        this.veilClouds().forEach(it => this.put(g, it));
        const d = g.getImageData(0, 0, STAGE_W, STAGE_H).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] < 250) n++;
        return { holes: n, clouds: this.veilClouds().length };
    }
});

if (typeof window !== 'undefined') window.GardenClouds = GardenClouds;
