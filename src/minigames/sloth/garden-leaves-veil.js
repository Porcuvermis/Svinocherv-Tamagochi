// ================= ЛЕНЬ: ПЕРЕХОД — ПОРЫВ ВЕТРА С ЛИСТВОЙ =================
// Покров окна (src/core/mg-veil.js) для шкурки лени (garden-leaves.js).
// Вход: порыв ветра слева заваливает экран листвой (cover), под ней сад
// собирается, потом листву сдувает вправо вверх, остаётся рамка (reveal).
// Выход — то же наоборот (close / clear). В забеге крестик бросает на экран
// треть листвы за нажатие (burst), не нажал дальше — её сдувает (pop),
// третье нажатие доваливает остальное (finish).
//
// Листья покрова — сетка с разбросом во весь экран, по два листа на
// клетку, каждый в своём состоянии: нет / летит сюда / лежит / улетает.
// Кадр считается по ЧАСАМ (performance.now), а не по доле хода: нажатия в
// забеге и переход могут перебить друг друга посреди полёта, и лист должен
// продолжить с того места, где был, а не прыгнуть. Подложки нет: листьев
// столько, что лежащие закрывают экран сплошь (щелей в залитом покрове быть
// не должно, docs/traps.md, п. 166; проверка — GardenLeaves.veilHoles()).
//
// ДЁШЕВО. Лежащие листья копятся в отдельном холсте-«куче»: севший лист
// рисуется в неё ОДИН раз, улетающий — вырезается из неё (destination-out).
// Кадр — одна копия кучи и только те листья, что сейчас в полёте. Первая
// версия перерисовывала все две сотни листьев с тенями каждый кадр — пять
// миллионов точек, и под 4× замедлением кадр прыгал до 250 мс при пяти
// миллисекундах самого скрипта: дорого было закрашивать, а не считать.

Object.assign(GardenLeaves, {
    VEIL_MS: { cover: 950, reveal: 1000, close: 950, clear: 1000, burst: 650, pop: 750, finish: 850 },
    CELL: 48,
    PER_CELL: 1,
    LEN: [90, 24],    // длина листа покрова: от и сверх того
    FLY_IN: 340,      // полёт одного листа на место, мс
    FLY_OUT: 380,     // и прочь
    // Узкая ива в покров не идёт: щели между ивовыми листьями не закрыть.
    VEIL_SPECIES: ['oak', 'maple', 'beech', 'birch', 'linden'],

    // Листья покрова. Сетка по два листа на клетку, потом добор туда, где
    // осталась щель: проверяется закраской всех листьев в маленький холст.
    veilLeaves() {
        if (this._vl) return this._vl;
        if (!this._sprites) for (const _ of this.bakeSprites(2)) { /* до конца */ }
        const r = gdRng(this.SEED + 101), out = [], C = this.CELL, SP = this.VEIL_SPECIES;
        const leaf = (cx, cy, a, L, sp) => ({
            // Черешок ставится так, чтобы СЕРЕДИНА листа пришлась на точку:
            // иначе лист вылезает из своей клетки на всю длину.
            x: cx - Math.cos(a) * L * 0.45, y: cy - Math.sin(a) * L * 0.45, a, L, sp,
            tint: this.pickTint(r),
            // Порядок порыва: слева направо, с разбросом.
            order: cx + cy * 0.22 + r() * 90,
            group: 0, spin: (r() < 0.5 ? -1 : 1) * (2.5 + r() * 3.5),
            flut: 10 + r() * 14, ph: r() * 6.28, lift: 0.6 + r() * 0.8,
            st: 'off', t0: 0, pile: false, flies: false
        });
        const cols = Math.ceil((STAGE_W + 40) / C), rows = Math.ceil((STAGE_H + 40) / C);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
            const a0 = r() * Math.PI * 2;
            for (let n = 0; n < this.PER_CELL; n++) {
                const x = -20 + (i + 0.5 + (r() - 0.5) * 0.9) * C, y = -20 + (j + 0.5 + (r() - 0.5) * 0.9) * C;
                // Второй лист клетки — поперёк первого: два листа, лёгшие
                // вдоль, оставляли бы щель сбоку.
                out.push(leaf(x, y, a0 + n * (Math.PI / 2 + (r() - 0.5) * 0.9), this.LEN[0] + r() * this.LEN[1], SP[Math.floor(r() * SP.length)]));
            }
        }
        // Добор: три прохода, в каждом — лист на каждую клетку 12×12 со щелью.
        const K = 0.5, cv = document.createElement('canvas');
        cv.width = STAGE_W * K; cv.height = STAGE_H * K;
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
            holes.forEach(c => out.push(leaf(c.sx / c.n, c.sy / c.n, r() * Math.PI * 2, 56 + r() * 16, r() < 0.5 ? 'linden' : 'maple')));
        }
        cv.width = cv.height = 0;
        // Группы нажатий — вперемешку по экрану: каждое нажатие бросает
        // листья повсюду, а не одну полосу.
        out.forEach(it => { it.group = Math.floor(r() * 3); it.flies = r() < this.FLY_SHARE; });
        const byOrder = out.slice().sort((a, b) => a.order - b.order);
        byOrder.forEach((it, n) => { it.rank = n / byOrder.length; });
        return (this._vl = out);
    },
    // Раскладка покрова считается в простое, следом за рамкой (окно зовёт
    // prepareGen после drawGen): на входе в игру её уже не ждут.
    *prepareGen() { yield; this.veilLeaves(); yield; },

    // ---------- ХОДЫ ----------
    // ЛЕТИТ ТОЛЬКО ПЯТАЯ ЧАСТЬ (FLY_SHARE). Остальные листья «оседают» на
    // месте за SETTLE мс — короткий спуск с проявлением — ровно тогда, когда
    // над ними проходит фронт порыва, и летящие их прикрывают. Глаз видит
    // ветер с листвой и растущую кучу, а закрашивать в разгар хода надо
    // сотню листьев, а не три: полёт каждого стоит десятков кадров, оседание
    // — четырёх (замер: при всех летящих кадр под 4× замедлением — 125 мс).
    FLY_SHARE: 0.12,
    SETTLE: 70,
    durOf(it) { return it.flies ? (it.st === 'in' ? this.FLY_IN : this.FLY_OUT) : this.SETTLE; },
    // Лист летит на место: старт — слева сверху за кадром, на излёте
    // колышется поперёк пути.
    land(it, now, delay) {
        const p = this.leafAt(it, now);
        it.from = p ? { x: p.x, y: p.y, a: p.a } : it.flies
            ? { x: it.x - 380 - it.lift * 160, y: it.y - 120 - it.lift * 90, a: it.a + it.spin * 2 }
            : { x: it.x - 7, y: it.y - 14, a: it.a - 0.25 };
        it.st = 'in';
        it.t0 = now + delay + (it.flies ? 0 : this.FLY_IN - this.SETTLE);
    },
    blow(it, now, delay) {
        const p = this.leafAt(it, now) || { x: it.x, y: it.y, a: it.a };
        it.from = { x: p.x, y: p.y, a: p.a };
        it.to = it.flies
            ? { x: p.x + 420 + it.lift * 200, y: p.y - 160 - it.lift * 160, a: p.a + it.spin * 2 }
            : { x: p.x + 12, y: p.y - 16, a: p.a + 0.25 };
        it.st = 'out'; it.t0 = now + delay;
    },
    // Где лист сейчас (null — его нет на экране); o — прозрачность у
    // оседающих. Состояние переводится здесь же, по часам.
    leafAt(it, now) {
        if (it.st === 'off') return null;
        if (it.st === 'on') return { x: it.x, y: it.y, a: it.a, h: 0, o: 1 };
        const e = (now - it.t0) / this.durOf(it);
        if (it.st === 'in') {
            if (e < 0) return null;
            if (e >= 1) { it.st = 'on'; return { x: it.x, y: it.y, a: it.a, h: 0, o: 1 }; }
            const q = 1 - Math.pow(1 - e, 3), F = it.from;
            const w = it.flies ? Math.sin(e * Math.PI * 2.5 + it.ph) * it.flut * (1 - e) : 0;
            return { x: F.x + (it.x - F.x) * q + w * 0.4, y: F.y + (it.y - F.y) * q + w,
                     a: F.a + (it.a - F.a) * q, h: it.flies ? 1 - q : (1 - q) * 0.4, o: it.flies ? 1 : q };
        }
        if (e < 0) return { x: it.from.x, y: it.from.y, a: it.from.a, h: 0, o: 1 };
        if (e >= 1) { it.st = 'off'; return null; }
        const q = e * e * e, F = it.from, T = it.to;
        const w = it.flies ? Math.sin(e * Math.PI * 2 + it.ph) * it.flut * e : 0;
        return { x: F.x + (T.x - F.x) * q + w * 0.4, y: F.y + (T.y - F.y) * q + w,
                 a: F.a + (T.a - F.a) * q, h: it.flies ? q : q * 0.4, o: it.flies ? 1 : 1 - e };
    },
    sweep(now, ms, fn, pick) {
        const span = Math.max(0, ms - (fn === 'land' ? this.FLY_IN : this.FLY_OUT));
        this.veilLeaves().forEach(it => { if (pick(it)) this[fn](it, now, it.rank * span); });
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
        return this.veilLeaves().some(it => it.st === 'in' || it.st === 'out');
    },
    veilStill(ctx) {
        // Покров стоит, пока сад собирается: все листья на местах, куча
        // собрана заново (без выкусов от улетевших), и холст покрова —
        // в полном разрешении, прямо листьями, а не копией кучи.
        this.veilLeaves().forEach(it => { if (it.st !== 'off') it.st = 'on'; });
        this.rebuildPile();
        this.clearCtx(ctx);
        this.veilLeaves().forEach(it => { if (it.st === 'on') this.put(ctx, it, 0); });
    },
    veilWarm(ctx) {
        // Атлас и куча один раз через видеокарту — за кадром.
        if (!this._sprites) for (const _ of this.bakeSprites(2)) { /* до конца */ }
        ctx.drawImage(this._atlas, -500, -500, 4, 4);
        ctx.drawImage(this.pileCtx().canvas, -500, -500, 4, 4);
    },
    veilHide() {
        (this._vl || []).forEach(it => { it.st = 'off'; it.pile = false; });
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
        this.veilLeaves().forEach(it => { it.pile = it.st === 'on'; if (it.pile) this.put(g, it, 0); });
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
        const g = this.pileCtx(), fly = [];
        for (const it of this.veilLeaves()) {
            const p = this.leafAt(it, now);
            if (it.st === 'on') {
                if (!it.pile) { this.put(g, it, 0); it.pile = true; }
                continue;
            }
            // Сорвался с места — вырезать из кучи: под ним откроется то, что
            // лежало ниже, а не его же копия.
            if (it.pile && (it.st !== 'out' || now >= it.t0)) {
                g.globalCompositeOperation = 'destination-out';
                this.put(g, it, 0);
                g.globalCompositeOperation = 'source-over';
                it.pile = false;
            }
            if (p && !it.pile) fly.push([it, p]);
        }
        this.clearCtx(ctx);
        ctx.drawImage(g.canvas, 0, 0, STAGE_W, STAGE_H);
        // Летящий лист — без тени: их в разгар порыва полторы сотни, и тень
        // удвоила бы закраску. Высоту передаёт размер — ближе к глазу крупнее.
        for (const [it, p] of fly) {
            ctx.globalAlpha = p.o;
            this.put(ctx, { x: p.x, y: p.y, a: p.a, L: it.L * (1 + p.h * 0.14), sp: it.sp, tint: it.tint }, 0);
        }
        ctx.globalAlpha = 1;
    },

    // Для проб: сколько точек экрана не закрыто, когда легли все листья.
    veilHoles() {
        if (!this._sprites) for (const _ of this.bakeSprites(2)) { /* до конца */ }
        const cv = document.createElement('canvas');
        cv.width = STAGE_W; cv.height = STAGE_H;
        const g = cv.getContext('2d');
        this.veilLeaves().forEach(it => this.put(g, it, 0));
        const d = g.getImageData(0, 0, STAGE_W, STAGE_H).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] < 250) n++;
        return { holes: n, leaves: this.veilLeaves().length };
    }
});

if (typeof window !== 'undefined') window.GardenLeaves = GardenLeaves;
