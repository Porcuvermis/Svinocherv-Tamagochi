// ================= ЧРЕВОУГОДИЕ: ЗАКЛАДКА =================
// План 35, п. 11. Продолжение GluttonyMinigame.
//
// Горку отпустили над кастрюлей — она не тает в горловине целиком, а
// ссыпается из руки кусками: горка в руке оседает и клонится к кастрюле,
// куски летят по дуге и шлёпаются в налитое — каждый со своими брызгами и
// кругами, первый — с всплеском. Упавший кусок ещё мгновение плавает,
// покачиваясь, и уходит под воду; уровень поднимается по мере того, как
// куски падают, а не скачком в конце.
//
// Где что живёт. Летящие куски — на переднем плане (там же горка в руке,
// координаты стейджа): они над всем, и над доской тоже. Плавающие — в самой
// кастрюле, под обрезкой по ободу (#kt-pot-float): ближнюю часть закрывает
// стенка. Брызги и круги — те же, что у налива (gluttony-pour.js): одна
// жидкость — одни брызги. Цели падения — дальняя половина поверхности:
// летящий кусок поверх переднего плана не должен заехать на ближнюю стенку.
Object.assign(GluttonyMinigame, {
    HEAP_BITS: 14,          // кусков из одной горки
    HEAP_POUR_MS: 380,      // за сколько горка ссыпается из руки
    BIT_GRAVITY: 1500,      // падение, единиц стейджа в секунду²
    BIT_FLOAT_MS: 900,      // сколько кусок плавает, прежде чем утонуть

    // Отпустили горку над кастрюлей (dropHeap решил, что попали).
    heapPour(d) {
        const key = d.entry.key, node = d.node, grab = d.grab;
        const at = this.heapAt(node), A = KITCHEN_ART;
        // Горка в руке: размеры по рисунку горки (KitchenCutPaint.HEAP) —
        // купол HEAP_W × HEAP_H, ниже начала группы на подошву.
        const k = A.ITEM * grab, base = { x: at.x, y: at.y + (A.FOOD_SOLE + 8) * k };
        const hw = KitchenCutPaint.HEAP_W * 0.9 * k, hh = KitchenCutPaint.HEAP_H * 0.88 * k;
        this.sprayInit();
        this.dropOwed = (this.dropOwed || 0) + 1;
        const bits = this.dropBits || (this.dropBits = []);
        const n = this.HEAP_BITS, t0 = performance.now();
        for (let i = 0; i < n; i++) {
            // Выход кусков сгущён к началу: горка съезжает комом, потом
            // досыпаются остатки. Ровной цепочкой куски читались крошками.
            bits.push({ key, v: i % 3, at: t0 + this.HEAP_POUR_MS * Math.pow(i / n, 1.6) * (0.8 + Math.random() * 0.4),
                        base, hw, hh, s: (0.55 + Math.random() * 0.25) * k, share: 1 / n, first: i === 0, el: null });
        }
        // Горка в руке оседает и клонится к кастрюле, пока из неё сыплется.
        const inner = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        while (node.firstChild) inner.appendChild(node.firstChild);
        node.appendChild(inner);
        node.classList.remove('kt-dragging');
        if (inner.animate) {
            inner.style.transformBox = 'fill-box'; inner.style.transformOrigin = '50% 100%';
            inner.animate([{ transform: 'rotate(0deg) scale(1, 1)', opacity: 1 },
                           { transform: 'rotate(14deg) scale(0.92, 0.55)', opacity: 1, offset: 0.55 },
                           { transform: 'rotate(22deg) scale(0.6, 0.12)', opacity: 0 }],
                          { duration: this.HEAP_POUR_MS + 60, easing: 'ease-in', fill: 'forwards' });
        }
        setTimeout(() => node.remove(), this.HEAP_POUR_MS + 80);
        if (typeof Haptics !== 'undefined') Haptics.impact('light');
        this.pourLoop();
    },

    // Где горка в руке (её translate).
    heapAt(node) {
        const m = /translate\(\s*([-\d.]+)[ ,]+([-\d.]+)/.exec(node.getAttribute('transform') || '');
        return m ? { x: +m[1], y: +m[2] } : { x: 0, y: 0 };
    },

    // Поверхность в координатах стейджа (середина и полуоси).
    potStageBox() {
        const box = KITCHEN_ART.potSurfaceBox(this.potLevel());
        if (!box) return null;
        const at = this.potAt || 'stove', c = KITCHEN_ART.potToScene(at, box), k = KITCHEN_ART.potPlace(at).k;
        const s = this.cam ? this.cam.s : 1, q = this.sceneToStage(c);
        return { x: q.x, y: q.y, rx: box.rx * k * s, ry: box.ry * k * s, k: k * s };
    },

    // Цикл кусков: выход из горки → полёт → шлепок → плавание → под воду.
    // Крутится внутри цикла налива (pourTick).
    dropTick(dt, now) {
        const bits = this.dropBits;
        if (!bits || !bits.length) return 0;
        const fg = this.fgEl, rnd = Math.random;
        let busy = 0;
        for (let i = bits.length - 1; i >= 0; i--) {
            const b = bits[i];
            busy++;
            if (!b.el) {
                if (now < b.at) continue;
                const S = this.potStageBox();
                if (!S || !fg) { this.bitLand(b, null); bits.splice(i, 1); continue; }
                // Откуда: случайная точка горки, сверху — те, что уже
                // посыпались (горка оседает). Куда: дальняя половина
                // поверхности, ближе к середине.
                const u = (rnd() * 2 - 1);
                b.x = b.base.x + u * b.hw * 0.8;
                b.y = b.base.y - b.hh * (0.2 + rnd() * 0.6);
                const a = rnd() * Math.PI, rr = 0.15 + rnd() * 0.5;
                b.tx = S.x + Math.cos(a) * S.rx * rr * 1.1;
                b.ty = S.y - Math.sin(a) * S.ry * rr * 0.9;
                // Время полёта — по высоте, как у камня: с высоты дольше.
                const g = this.BIT_GRAVITY, dy = Math.max(10, b.ty - b.y);
                b.T = Math.max(0.16, Math.sqrt(2 * dy / g) * (0.85 + rnd() * 0.2));
                b.vy0 = (b.ty - b.y - g * b.T * b.T / 2) / b.T;
                b.x0 = b.x; b.y0 = b.y; b.t = 0;
                b.rot = (rnd() - 0.5) * 60; b.vr = (rnd() - 0.5) * 900;
                b.el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                b.el.innerHTML = KitchenCutPaint.image('chunk', b.key, b.v);
                fg.appendChild(b.el);
            }
            b.t += dt;
            const t = Math.min(b.t, b.T);
            b.x = b.x0 + (b.tx - b.x0) * t / b.T;
            b.y = b.y0 + b.vy0 * t + this.BIT_GRAVITY * t * t / 2;
            b.rot += b.vr * dt;
            b.el.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.rot.toFixed(0)}) scale(${b.s.toFixed(3)})`);
            if (b.t >= b.T) { this.bitLand(b, this.potStageBox()); bits.splice(i, 1); }
        }
        return busy + this.floatTick(now);
    },

    // Кусок шлёпнулся: брызги и круг там, где упал, кусок — в кастрюлю
    // плавать, налитое чуть выше.
    bitLand(b, S) {
        if (b.el) b.el.remove();
        this.dropOwed = Math.max(0, (this.dropOwed || 0) - b.share);
        this.updatePotLevel();
        if (!S) return;
        const c = this.cam || { tx: 0, ty: 0, s: 1 }, rnd = Math.random;
        const sx = (b.tx - c.tx) / c.s, sy = (b.ty - c.ty) / c.s;
        // Брызг и кругов — в обрез: куски падают комом, и по полной порции
        // на каждый кадр под 4× замедлением падал вдвое (замер — план 35,
        // п. 3.11). Ком и так читается всплеском первого куска.
        const n = b.first ? 6 : (rnd() < 0.55 ? 1 : 0), sp = b.first ? 1.4 : 1;
        for (let i = 0; i < n; i++) {
            LiquidSpray.drop(this.potSpray, sx + (rnd() - 0.5) * 3, sy - 1,
                (rnd() - 0.5) * 100 * sp, -(50 + rnd() * 80) * sp, 0.8 + rnd() * (b.first ? 1.1 : 0.7),
                sy + (rnd() - 0.3) * 5, rnd() < 0.3);
        }
        if (b.first || rnd() < 0.35) this.potRing(sx, sy, b.first ? 1.5 : 0.75 + rnd() * 0.35);
        this.glintWobble(performance.now());
        if (typeof Haptics !== 'undefined') { if (b.first) Haptics.impact('medium'); else if (rnd() < 0.4) Haptics.tick(); }
        // Плавает — в координатах рисунка кастрюли, под обрезкой по ободу.
        const host = this.el('kt-pot-float');
        if (!host) return;
        const q = KITCHEN_ART.sceneToPot(this.potAt || 'stove', { x: sx, y: sy });
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.innerHTML = KitchenCutPaint.image('chunk', b.key, b.v);
        host.appendChild(g);
        const fl = this.floatBits || (this.floatBits = []);
        fl.push({ el: g, x: q.x, y: q.y, s: b.s / (S.k || 1), rot: b.rot, at: performance.now(),
                  ph: rnd() * 6.3, dx: (rnd() - 0.5) * 6 });
    },

    // Плавающие куски: покачиваются, чуть дрейфуют, тонут (темнеют и
    // уходят вниз с поверхностью).
    floatTick(now) {
        const fl = this.floatBits;
        if (!fl || !fl.length) return 0;
        for (let i = fl.length - 1; i >= 0; i--) {
            const f = fl[i], t = (now - f.at) / this.BIT_FLOAT_MS;
            if (t >= 1) { f.el.remove(); fl.splice(i, 1); continue; }
            const bob = Math.sin(now / 140 + f.ph) * 0.8 * (1 - t), sink = t * t * 4;
            f.el.setAttribute('transform', `translate(${(f.x + f.dx * t).toFixed(1)} ${(f.y + bob + sink).toFixed(1)}) ` +
                `rotate(${(f.rot + t * 20).toFixed(0)}) scale(${(f.s * (1 - t * 0.25)).toFixed(3)}, ${(f.s * (1 - t * 0.55)).toFixed(3)})`);
            f.el.setAttribute('opacity', (t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45).toFixed(2));
        }
        return fl.length;
    },

    clearDrop() {
        (this.dropBits || []).forEach(b => b.el && b.el.remove());
        (this.floatBits || []).forEach(f => f.el.remove());
        this.dropBits = [];
        this.floatBits = [];
        this.dropOwed = 0;
    },
});
