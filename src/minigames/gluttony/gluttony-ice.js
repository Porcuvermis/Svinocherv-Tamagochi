// ================= ЧРЕВОУГОДИЕ: ПИЩЕБЛОК ОТРЫВАЕТСЯ ОТ ПОЛКИ =================
// Ледяной кирпич вмёрз в полку морозилки (план 35, п. 1.3). Его не берут,
// а ОТРЫВАЮТ: палец тянет — кирпич упирается, клонится и вытягивается к
// пальцу, в палец щёлкает; на UNSTICK_PX рвётся — хруст (очередь ударов),
// ледяная крошка разлетается от подошвы, из-под него выдыхает холод, и он
// уже в руке, дальше как любой продукт. Отпустили раньше — сел обратно.
//
// Почему не обычный подъём с хрустом сразу: хруст без усилия читался
// звуком при касании, а не отрывом. Порог маленький, чтобы перетаскивание
// одним движением (как у остальных продуктов) работало как прежде: отрыв
// случается на первом же сантиметре пути.
Object.assign(GluttonyMinigame, {
    UNSTICK_PX: 26,      // точек стейджа до отрыва
    STRAIN_GIVE: 0.3,    // какую долю хода пальца кирпич проходит, пока держится

    // Касание кирпича: тянуть ещё не начали.
    startUnstick(e, node, key) {
        node.classList.add('kt-strain');
        this.drag = { kind: 'unstick', key, source: node, from: this.toStage(e), step: 0, pid: this._pid };
    },

    // Палец тянет: кирпич клонится к нему и вытягивается, на каждой трети
    // пути — щелчок. Двигается только тело, в единицах продукта.
    strain(d, p) {
        const dx = p.x - d.from.x, dy = p.y - d.from.y, dist = Math.hypot(dx, dy);
        if (dist >= this.TAP_PX) d.far = 1;
        if (dist >= this.UNSTICK_PX) { this.unstick(d, p); return; }
        const k = dist / this.UNSTICK_PX;
        const step = Math.floor(k * 3);
        if (step > d.step) { d.step = step; if (typeof Haptics !== 'undefined') Haptics.tick(); }
        const body = d.source.querySelector('.kt-body');
        if (!body) return;
        // Точка стейджа → единицы продукта: камера × масштаб на полке × ITEM.
        const u = 1 / (this.cam.s * +(d.source.dataset.scale || KITCHEN_ART.SHELF_SCALE) * KITCHEN_ART.ITEM);
        const g = this.STRAIN_GIVE * u;
        body.style.transform = `translate(${(dx * g).toFixed(1)}px, ${(dy * g).toFixed(1)}px) `
            + `rotate(${(dx * 0.3).toFixed(1)}deg) scale(${(1 - k * 0.06).toFixed(3)}, ${(1 + k * 0.1).toFixed(3)})`;
    },

    // Оторвался: хруст, крошка, холод — и он в руке.
    unstick(d, p) {
        const src = d.source;
        src.classList.remove('kt-strain');
        const body = src.querySelector('.kt-body');
        if (body) body.style.transform = '';
        if (typeof Haptics !== 'undefined') Haptics.burst('rigid', 3, 38);
        this.iceChips(src);
        if (typeof KitchenRoomFx !== 'undefined') KitchenRoomFx.exhale();
        this.liftFromShelf(p, src, d.key);
    },

    // Отпустили, не оторвав: кирпич садится обратно с дрожью.
    unstrain(d) {
        const src = d.source;
        // Тапнули — отрывается сам и летит на доску, как любой продукт
        // (gluttony-pick.js). Тянули, но не оторвали — сел обратно.
        if (!d.far) {
            this.unstick(d, this.sceneToStage(this.nodePos(src)));
            const h = this.drag;
            this.drag = null;
            this.tossToBoard(h);
            return;
        }
        src.classList.remove('kt-strain');
        const body = src.querySelector('.kt-body');
        if (body) body.style.transform = '';
        src.classList.remove('kt-land');
        void src.getBoundingClientRect();
        src.classList.add('kt-land');
        setTimeout(() => src.classList.remove('kt-land'), 500);
    },

    // Ледяная крошка из-под подошвы: осколки и пыль инея разлетаются в
    // стороны и падают. svg на переднем плане (поверх полки), анимация —
    // Web Animations, только transform и opacity; по окончании узлы уходят.
    iceChips(src) {
        if (!this.fgEl) return;
        const h = JSON.parse(src.dataset.home), c = this.cam, sc = +(src.dataset.scale || KITCHEN_ART.SHELF_SCALE);
        const x = c.s * h.x + c.tx, y = c.s * (h.y + KITCHEN_ART.FOOD_SOLE * KITCHEN_ART.ITEM * sc) + c.ty;
        const w = 70 * KITCHEN_ART.ITEM * sc * c.s;          // полширины кирпича
        const C = PALETTE.kitchenRoom, In = PALETTE.kitchenScene.inside;
        const rng = KitchenRoomPaint.rng(Math.floor(performance.now()) % 991 + 1);
        const ns = 'http://www.w3.org/2000/svg';
        const g = document.createElementNS(ns, 'g');
        g.setAttribute('class', 'kt-chips');
        this.fgEl.appendChild(g);
        // Крошка крупная и с тёмной кромкой: белое на белой морозилке видно
        // только по краю.
        for (let i = 0; i < 24; i++) {
            const big = i < 13, s = big ? 3 + rng() * 4 : 1 + rng() * 1.4;
            const n = document.createElementNS(ns, big ? 'polygon' : 'circle');
            const x0 = x + (rng() - 0.5) * w * 1.8, y0 = y - rng() * 4;
            if (big) {
                const pts = [];
                for (let k = 0; k < 3 + (i % 2); k++) {
                    const a = k / (3 + (i % 2)) * Math.PI * 2 + rng() * 0.8;
                    pts.push((x0 + Math.cos(a) * s * (0.6 + rng() * 0.6)).toFixed(1) + ',' + (y0 + Math.sin(a) * s * (0.6 + rng() * 0.6)).toFixed(1));
                }
                n.setAttribute('points', pts.join(' '));
                n.setAttribute('fill', i % 3 ? C.cool : C.frame.hi);
                n.setAttribute('stroke', In.shadow);
                n.setAttribute('stroke-width', '0.9');
            } else {
                n.setAttribute('cx', x0.toFixed(1)); n.setAttribute('cy', y0.toFixed(1)); n.setAttribute('r', s.toFixed(1));
                n.setAttribute('fill', C.frame.hi);
            }
            g.appendChild(n);
            if (!n.animate) continue;
            n.style.transformBox = 'fill-box';
            n.style.transformOrigin = 'center';
            const side = x0 < x ? -1 : 1, vx = side * (10 + rng() * 34), up = 10 + rng() * 26, fall = 30 + rng() * 60;
            const rot = (rng() - 0.5) * 540;
            n.animate([
                { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
                { transform: `translate(${(vx * 0.5).toFixed(1)}px, ${(-up).toFixed(1)}px) rotate(${(rot * 0.5).toFixed(0)}deg)`, opacity: 1, offset: 0.35, easing: 'ease-in' },
                { transform: `translate(${vx.toFixed(1)}px, ${fall.toFixed(1)}px) rotate(${rot.toFixed(0)}deg)`, opacity: 0 }
            ], { duration: 520 + rng() * 300, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)', fill: 'both' });
        }
        setTimeout(() => g.remove(), 900);
    }
});
