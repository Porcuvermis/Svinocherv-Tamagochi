// ================= ЛЕНЬ: ПЕРЕХОД — ОБЛАКА НАКАТЫВАЮТ И РАСХОДЯТСЯ =================
// Покров окна (src/core/mg-veil.js) для шкурки лени (garden-clouds.js).
// Вход: облака рамки разрастаются — клубы набегают от краёв экрана к
// середине и смыкаются (cover), под ними сад собирается, потом облака
// расходятся от середины к краям и тают, остаётся рамка (reveal). Выход —
// то же (close / clear). В забеге крестик набрасывает треть облаков за
// нажатие (burst), не нажал дальше — они тают (pop), третье нажатие
// досыпает остальное (finish).
//
// Клубы покрова — сетка с разбросом во весь экран, каждый в своём
// состоянии: нет / набегает / лежит / тает. Кадр считается по ЧАСАМ
// (performance.now), а не по доле хода: нажатия в забеге и переход могут
// перебить друг друга посреди движения, и клуб должен продолжить с того
// места, где был. Подложки нет: клубов столько, что лежащие закрывают экран
// сплошь (щелей быть не должно, docs/traps.md, п. 166; проверка —
// GardenClouds.veilHoles()).
//
// ДЁШЕВО — тем же приёмом, что был у листопада (traps, п. 175): лежащие
// клубы копятся в холсте-«куче», севший рисуется в неё ОДИН раз, тающий —
// вырезается (destination-out). Кадр — копия кучи и только движущиеся
// клубы. Далеко плывёт лишь шестая доля (DRIFT_SHARE), остальные
// вспухают на месте за POP_IN мс, когда к ним подходит фронт.

Object.assign(GardenClouds, {
    VEIL_MS: { cover: 950, reveal: 1000, close: 950, clear: 1000, burst: 650, pop: 750, finish: 850 },
    CELL: 60,
    RAD: [50, 18],    // радиус клуба покрова: от и сверх того
    DRIFT_IN: 420,    // далёкий клуб плывёт на место, мс
    DRIFT_OUT: 460,   // и прочь
    POP_IN: 130,      // ближний вспухает на месте
    POP_OUT: 180,     // и тает
    DRIFT_SHARE: 0.16,
    VEIL_TONES: ['soft', 'soft', 'warm', 'pale', 'deep'],

    // Клубы покрова. Сетка по клубу на клетку, потом добор туда, где
    // осталась щель: проверяется закраской всех клубов в маленький холст.
    veilPuffs() {
        if (this._vp) return this._vp;
        if (!this._sprites) for (const _ of this.bakeSprites(2)) { /* до конца */ }
        const r = gdRng(this.SEED + 101), out = [], C = this.CELL, TN = this.VEIL_TONES;
        const W = STAGE_W, H = STAGE_H;
        const puff = (x, y, rad) => {
            // Ближний край экрана: туда клуб уходит, оттуда приходит.
            const d = [x, W - x, y, H - y], m = Math.min.apply(null, d), i = d.indexOf(m);
            const nx = i === 0 ? -1 : i === 1 ? 1 : 0, ny = i === 2 ? -1 : i === 3 ? 1 : 0;
            return {
                x, y, r: rad, tone: TN[Math.floor(r() * TN.length)], nx, ny,
                order: Math.max(0, m) + r() * 60,
                group: 0, st: 'off', t0: 0, pile: false, drifts: false
            };
        };
        const cols = Math.ceil((W + 40) / C), rows = Math.ceil((H + 40) / C);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
            const x = -20 + (i + 0.5 + (r() - 0.5) * 0.8) * C, y = -20 + (j + 0.5 + (r() - 0.5) * 0.8) * C;
            out.push(puff(x, y, this.RAD[0] + r() * this.RAD[1]));
        }
        // Добор: три прохода, в каждом — клуб на каждую клетку 12×12 со щелью.
        const K = 0.5, cv = document.createElement('canvas');
        cv.width = W * K; cv.height = H * K;
        const g = cv.getContext('2d', { willReadFrequently: true });
        for (let pass = 0; pass < 3; pass++) {
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, cv.width, cv.height);
            g.setTransform(K, 0, 0, K, 0, 0);
            out.forEach(it => this.put(g, it, 0));
            const d = g.getImageData(0, 0, cv.width, cv.height).data, cell = {};
            for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
                if (d[(y * cv.width + x) * 4 + 3] >= 250) continue;
                const key = Math.floor(x / K / 12) + ',' + Math.floor(y / K / 12);
                const c = cell[key] || (cell[key] = { n: 0, sx: 0, sy: 0 });
                c.n++; c.sx += x / K; c.sy += y / K;
            }
            const holes = Object.values(cell).filter(c => c.n >= 2);
            if (!holes.length) break;
            holes.forEach(c => out.push(puff(c.sx / c.n, c.sy / c.n, 32 + r() * 12)));
        }
        cv.width = cv.height = 0;
        // Группы нажатий — вперемешку по экрану: каждое нажатие набрасывает
        // облака повсюду, а не одной полосой.
        out.forEach(it => { it.group = Math.floor(r() * 3); it.drifts = r() < this.DRIFT_SHARE; });
        // В покое (veilStill) клубы кладутся сверху вниз: нижний поверх
        // верхнего, как в рамке.
        out.sort((a, b) => a.y - b.y);
        const byOrder = out.slice().sort((a, b) => a.order - b.order);
        byOrder.forEach((it, n) => { it.rank = n / byOrder.length; });
        return (this._vp = out);
    },
    // Раскладка покрова считается в простое, следом за рамкой (окно зовёт
    // prepareGen после drawGen): на входе в игру её уже не ждут.
    *prepareGen() { yield; this.veilPuffs(); yield; },

    // ---------- ХОДЫ ----------
    durOf(it) {
        return it.st === 'in' ? (it.drifts ? this.DRIFT_IN : this.POP_IN) : (it.drifts ? this.DRIFT_OUT : this.POP_OUT);
    },
    // Клуб приходит на место: далёкий — с края экрана, маленьким и
    // прозрачным; ближний — вспухает чуть со стороны края.
    land(it, now, delay) {
        const p = this.puffAt(it, now);
        const far = it.drifts ? 120 : 16;
        it.from = p ? { x: p.x, y: p.y, s: p.s, o: p.o }
                    : { x: it.x + it.nx * far, y: it.y + it.ny * far, s: it.drifts ? 0.5 : 0.62, o: 0 };
        it.st = 'in';
        it.t0 = now + delay + (it.drifts ? 0 : this.DRIFT_IN - this.POP_IN);
    },
    // Тает: растёт, светлеет до прозрачности и уходит к своему краю.
    blow(it, now, delay) {
        const p = this.puffAt(it, now) || { x: it.x, y: it.y, s: 1, o: 1 };
        const far = it.drifts ? 130 : 18;
        it.from = { x: p.x, y: p.y, s: p.s, o: p.o };
        it.to = { x: p.x + it.nx * far, y: p.y + it.ny * far, s: p.s * (it.drifts ? 1.35 : 1.16), o: 0 };
        it.st = 'out'; it.t0 = now + delay;
    },
    // Где клуб сейчас (null — его нет на экране): центр, масштаб, прозрачность.
    // Состояние переводится здесь же, по часам.
    puffAt(it, now) {
        if (it.st === 'off') return null;
        if (it.st === 'on') return { x: it.x, y: it.y, s: 1, o: 1 };
        const e = (now - it.t0) / this.durOf(it), F = it.from;
        if (it.st === 'in') {
            if (e < 0) return null;
            if (e >= 1) { it.st = 'on'; return { x: it.x, y: it.y, s: 1, o: 1 }; }
            // Вспухание с лёгким перехлёстом: облако «пыхает», а не въезжает.
            const q = 1 - Math.pow(1 - e, 3), b = 1 + 2.2 * Math.pow(e - 1, 3) + 1.2 * Math.pow(e - 1, 2);
            return { x: F.x + (it.x - F.x) * q, y: F.y + (it.y - F.y) * q,
                     s: F.s + (1 - F.s) * b, o: F.o + (1 - F.o) * Math.min(1, e * 2.4) };
        }
        if (e < 0) return { x: F.x, y: F.y, s: F.s, o: F.o };
        if (e >= 1) { it.st = 'off'; return null; }
        const q = e * e, T = it.to;
        return { x: F.x + (T.x - F.x) * q, y: F.y + (T.y - F.y) * q,
                 s: F.s + (T.s - F.s) * e, o: F.o * (1 - e) * (1 - e * 0.4) };
    },
    // Набегают от краёв (rank растёт к середине), тают от середины.
    sweep(now, ms, fn, pick) {
        const span = Math.max(0, ms - (fn === 'land' ? this.DRIFT_IN : this.DRIFT_OUT));
        this.veilPuffs().forEach(it => {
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
        return this.veilPuffs().some(it => it.st === 'in' || it.st === 'out');
    },
    veilStill(ctx) {
        // Покров стоит, пока сад собирается: все клубы на местах, куча
        // собрана заново (без выкусов от растаявших), и холст покрова — в
        // полном разрешении, прямо клубами, а не копией кучи.
        this.veilPuffs().forEach(it => { if (it.st !== 'off') it.st = 'on'; });
        this.rebuildPile();
        this.clearCtx(ctx);
        this.veilPuffs().forEach(it => { if (it.st === 'on') this.put(ctx, it, 0); });
    },
    veilWarm(ctx) {
        // Атлас и куча один раз через видеокарту — за кадром.
        if (!this._sprites) for (const _ of this.bakeSprites(2)) { /* до конца */ }
        ctx.drawImage(this._atlas, -500, -500, 4, 4);
        ctx.drawImage(this.pileCtx().canvas, -500, -500, 4, 4);
    },
    veilHide() {
        (this._vp || []).forEach(it => { it.st = 'off'; it.pile = false; });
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
        this.veilPuffs().forEach(it => { it.pile = it.st === 'on'; if (it.pile) this.put(g, it, 0); });
    },
    clearCtx(ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
    },

    // ---------- КАДР ----------
    render(ctx, now) {
        if (!this._sprites) for (const _ of this.bakeSprites(2)) { /* до конца */ }
        const g = this.pileCtx(), moving = [];
        for (const it of this.veilPuffs()) {
            const p = this.puffAt(it, now);
            if (it.st === 'on') {
                if (!it.pile) { this.put(g, it, 0); it.pile = true; }
                continue;
            }
            // Начал таять — вырезать из кучи. Вместе с ним уходят и края
            // соседей: облака расходятся, просвет растёт от середины — так и
            // задумано.
            if (it.pile && (it.st !== 'out' || now >= it.t0)) {
                g.globalCompositeOperation = 'destination-out';
                this.put(g, it, 0);
                g.globalCompositeOperation = 'source-over';
                it.pile = false;
            }
            if (p && !it.pile) moving.push([it, p]);
        }
        this.clearCtx(ctx);
        ctx.drawImage(g.canvas, 0, 0, STAGE_W, STAGE_H);
        for (const [it, p] of moving) {
            ctx.globalAlpha = Math.max(0, Math.min(1, p.o));
            this.put(ctx, { x: p.x, y: p.y, r: it.r * p.s, tone: it.tone }, 0);
        }
        ctx.globalAlpha = 1;
    },

    // Для проб: сколько точек экрана не закрыто, когда легли все клубы.
    veilHoles() {
        if (!this._sprites) for (const _ of this.bakeSprites(2)) { /* до конца */ }
        const cv = document.createElement('canvas');
        cv.width = STAGE_W; cv.height = STAGE_H;
        const g = cv.getContext('2d');
        this.veilPuffs().forEach(it => this.put(g, it, 0));
        const d = g.getImageData(0, 0, STAGE_W, STAGE_H).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] < 250) n++;
        return { holes: n, puffs: this.veilPuffs().length };
    }
});

if (typeof window !== 'undefined') window.GardenClouds = GardenClouds;
