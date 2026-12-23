// ================= ЧРЕВОУГОДИЕ: ДОСКА С ИНЕРЦИЕЙ =================
// План 35, п. 2.4. Доска больше не едет css-переходом «из точки в точку»:
// она тяжёлая. Отпустили на ходу — летит дальше с той же скоростью;
// приезжает — тормозит и чуть перекатывается за место (пружина); не
// дотащили — пружиной возвращается. А то, что на ней лежит, не приклеено:
// на разгоне и торможении продукты съезжают по доске и возвращаются в свои
// гнёзда, на резком толчке подпрыгивают.
//
// ---------- КАК УСТРОЕНО ----------
// Один цикл rAF, пока что-то движется (анимация — инвариант 1 не про это):
//   • доска — пружина к цели (boardTo) или палец (во время переноса);
//   • по её положению за кадр считаются скорость и ускорение;
//   • каждый продукт — грузик на пружине в своём гнезде: ускорение доски
//     толкает его в обратную сторону, но только сверх трения покоя —
//     плавно везут, ничего не едет; дёрнули или затормозили — поехало.
// Положение продукта пишется в его transform (гнездо + смещение); если
// игра в это время переставила продукт (moveTo), новое гнездо берётся из
// атрибута. Цикл кончается, когда доска стоит и все продукты на месте.
Object.assign(GluttonyMinigame, {
    // Пружина доски: w — собственная частота (1/с), z — затухание
    // (1 — без перелёта; 0.7 — перекатывается за место на несколько точек).
    // 12/0.72 — перелёт ~20 точек, успокаивается за 0.7 с (считано заранее).
    BOARD_ARRIVE: { w: 12, z: 0.72 },
    BOARD_EXIT: { w: 9, z: 1 },
    // Продукт на доске: трение покоя (точек/с²), связь с ускорением доски,
    // пружина гнезда, предел смещения, порог подскока.
    SLIDE: { grip: 1600, k: 0.8, w: 15, z: 0.42, max: 30, hop: 5200 },

    // Доска летит к target. v — начальная скорость (точек/с); по умолчанию
    // текущая. exit — уезжает за край: без перелёта. done — по прибытии.
    boardTo(target, o) {
        o = o || {};
        const node = this.el('kt-board'), b = this.bd || this.boardState();
        if (o.from) { b.x = o.from.x; b.y = o.from.y; }
        if (o.v) { b.vx = o.v.x; b.vy = o.v.y; }
        const sp = o.exit ? this.BOARD_EXIT : this.BOARD_ARRIVE;
        b.spring = { tx: target.x, ty: target.y, w: sp.w, z: sp.z, done: o.done || null, t: 0 };
        node.classList.add('kt-sim');
        this.boardRun();
    },

    // Въезд из-за края: старт из from с разгоном в сторону цели.
    boardEnter(from, target, speed) {
        const dx = target.x - from.x, dy = target.y - from.y, d = Math.hypot(dx, dy) || 1;
        this.boardTo(target, { from, v: { x: dx / d * (speed || 1400), y: dy / d * (speed || 1400) } });
    },

    // Доска поставлена без полёта (старт, сброс): цикл и пружина забыты.
    boardPlace(pt) {
        this.boardStop();
        this.moveTo(this.el('kt-board'), pt);
    },

    boardStop() {
        if (this._bdRaf) cancelAnimationFrame(this._bdRaf);
        this._bdRaf = 0;
        const b = this.bd;
        this.bd = null;
        const node = this.el('kt-board');
        if (node) node.classList.remove('kt-sim');
        if (b) b.items.forEach((st, n) => this.itemRest(n, st));
    },

    boardState() {
        const p = this.nodePos(this.el('kt-board'));
        this.bd = { x: p.x, y: p.y, vx: 0, vy: 0, ax: 0, ay: 0, px: p.x, py: p.y, spring: null,
                    items: new Map(), last: 0 };
        return this.bd;
    },

    // Перенос пальцем: доску двигает onMove, цикл только следит.
    boardFollow() {
        if (!this.bd) this.boardState();
        this.bd.spring = null;
        // Доска идёт за пальцем точка в точку: раньше её вёл css-переход
        // 0.55 с, и она волочилась за пальцем, как на резинке.
        this.el('kt-board').classList.add('kt-sim');
        this.boardRun();
    },

    boardRun() {
        if (this._bdRaf) return;
        const step = (t) => {
            this._bdRaf = 0;
            if (!this.bd) return;
            if (this.boardFrame(t)) this._bdRaf = requestAnimationFrame(step);
        };
        this._bdRaf = requestAnimationFrame(step);
    },

    // Один кадр. Ответ — нужен ли следующий.
    boardFrame(t) {
        const b = this.bd, node = this.el('kt-board');
        const dt = b.last ? Math.min(0.05, (t - b.last) / 1000) : 1 / 60;
        b.last = t;
        if (b.spring) {
            // Пружина — мелкими шагами: на 50 мс кадра простой шаг Эйлера
            // раскачивается и улетает.
            const s = b.spring, n = Math.ceil(dt / 0.008), h = dt / n;
            for (let i = 0; i < n; i++) {
                const ax = -s.w * s.w * (b.x - s.tx) - 2 * s.z * s.w * b.vx;
                const ay = -s.w * s.w * (b.y - s.ty) - 2 * s.z * s.w * b.vy;
                b.vx += ax * h; b.vy += ay * h;
                b.x += b.vx * h; b.y += b.vy * h;
            }
            s.t += dt;
            const still = Math.hypot(b.x - s.tx, b.y - s.ty) < 0.6 && Math.hypot(b.vx, b.vy) < 12;
            if (still || s.t > 2.5) {
                b.x = s.tx; b.y = s.ty; b.vx = 0; b.vy = 0;
                b.spring = null;
                if (s.done) s.done();
            }
            this.moveTo(node, { x: b.x, y: b.y });
        } else {
            // Палец: положение берём у доски, скорость — по разности.
            const p = this.nodePos(node);
            b.x = p.x; b.y = p.y;
        }
        // Скорость и ускорение доски по кадру; сглажены — палец дёрганый.
        const vx = (b.x - b.px) / dt, vy = (b.y - b.py) / dt;
        b.px = b.x; b.py = b.y;
        const ax = (vx - (b.fvx || 0)) / dt, ay = (vy - (b.fvy || 0)) / dt;
        b.fvx = vx; b.fvy = vy;
        const dragging = !!(this.drag && (this.drag.kind === 'boardaway' || this.drag.kind === 'boardup'));
        // Под пальцем сглаживание сильнее: касания приходят рывками, и
        // ускорение по ним — пила.
        const sm = dragging ? 0.25 : 0.5;
        b.ax += (ax - b.ax) * sm; b.ay += (ay - b.ay) * sm;
        if (!b.spring) { b.vx = vx; b.vy = vy; }

        const moving = this.slideItems(b, dt, dragging);
        if (b.spring || dragging || moving) return true;
        this.boardStop();
        return false;
    },

    // Продукты на доске: грузики на пружинах гнёзд.
    slideItems(b, dt, dragging) {
        const host = this.el('kt-board-items'), S = this.SLIDE;
        if (!host) return false;
        let moving = false;
        const live = new Set();
        Array.from(host.children).forEach((n, i) => {
            live.add(n);
            let st = b.items.get(n);
            if (!st) {
                st = { ox: 0, oy: 0, vx: 0, vy: 0, h: 0, vh: 0, hopAt: 0, f: 0.85 + ((i * 37) % 30) / 100, base: null, wrote: null };
                b.items.set(n, st);
            }
            // Сверх трения покоя ускорение доски толкает продукт назад.
            const a = Math.hypot(b.ax, b.ay), over = Math.max(0, a - S.grip);
            const fx = a ? -b.ax / a * over * S.k * st.f : 0, fy = a ? -b.ay / a * over * S.k * st.f : 0;
            const w = S.w / Math.sqrt(st.f);
            const n2 = Math.ceil(dt / 0.008), h = dt / n2;
            for (let k = 0; k < n2; k++) {
                st.vx += (fx - w * w * st.ox - 2 * S.z * w * st.vx) * h;
                st.vy += (fy - w * w * st.oy - 2 * S.z * w * st.vy) * h;
                st.ox += st.vx * h; st.oy += st.vy * h;
            }
            const r = Math.hypot(st.ox, st.oy);
            if (r > S.max) { st.ox *= S.max / r; st.oy *= S.max / r; }
            // Подскок — только на торможении доски (ускорение против
            // скорости) и не под пальцем: под пальцем каждый рывок касания
            // подбрасывал продукты, и они дрожали всю дорогу.
            const now = b.last, braking = b.ax * b.vx + b.ay * b.vy < 0;
            if (!dragging && braking && a > S.hop && now - st.hopAt > 250 && st.h === 0) {
                st.hopAt = now;
                st.vh = -(160 + Math.min(220, (a - S.hop) * 0.03)) * st.f;
            }
            if (st.h !== 0 || st.vh !== 0) {
                st.vh += 2600 * dt; st.h += st.vh * dt;
                if (st.h >= 0) {
                    // Приземлился: маленький отскок, потом лёг.
                    st.h = 0;
                    st.vh = st.vh > 90 ? -st.vh * 0.28 : 0;
                }
            }
            const busy = Math.abs(st.ox) > 0.25 || Math.abs(st.oy) > 0.25 || Math.hypot(st.vx, st.vy) > 4 || st.h !== 0 || st.vh !== 0;
            if (busy || st.wrote) this.itemWrite(n, st, busy);
            if (busy) moving = true;
        });
        b.items.forEach((st, n) => { if (!live.has(n)) b.items.delete(n); });
        return moving;
    },

    // Гнездо продукта — из его transform: «translate(x y) …». Если игра
    // переставила продукт, атрибут уже не тот, что писали мы, — гнездо новое.
    itemWrite(n, st, busy) {
        const cur = n.getAttribute('transform') || '';
        if (cur !== st.wrote || !st.base) {
            const m = /translate\(([-\d.]+) ([-\d.]+)\)(.*)/.exec(cur);
            st.base = m ? { x: +m[1], y: +m[2], rest: m[3] } : { x: 0, y: 0, rest: '' };
        }
        if (!busy) { this.itemRest(n, st); return; }
        n.classList.add('kt-sim');
        const B = st.base, body = n.querySelector('.kt-body');
        // Подскок: у продукта с тенью подлетает тело, тень остаётся на доске;
        // у кучки нарезанного (тени нет) — вся кучка.
        let hy = 0;
        if (body) {
            const u = 1 / (+(n.dataset.scale || this.BOARD_ITEM) * KITCHEN_ART.ITEM);
            body.style.transform = st.h ? `translateY(${(st.h * u).toFixed(1)}px)` : '';
        } else hy = st.h;
        st.wrote = `translate(${(B.x + st.ox).toFixed(1)} ${(B.y + st.oy + hy).toFixed(1)})${B.rest}`;
        n.setAttribute('transform', st.wrote);
    },

    // Продукт лёг в гнездо: атрибут — ровно гнездо, служебное снято.
    itemRest(n, st) {
        if (st.base && st.wrote && n.getAttribute('transform') === st.wrote) {
            n.setAttribute('transform', `translate(${st.base.x.toFixed(1)} ${st.base.y.toFixed(1)})${st.base.rest}`);
        }
        st.wrote = null;
        st.ox = st.oy = st.vx = st.vy = st.h = st.vh = 0;
        n.classList.remove('kt-sim');
        const body = n.querySelector('.kt-body');
        if (body) body.style.transform = '';
    }
});
