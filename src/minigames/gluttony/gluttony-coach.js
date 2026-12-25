// ================= ЧРЕВОУГОДИЕ: ПОДСКАЗКА ЖЕСТА =================
// Продолжение GluttonyMinigame: какой жест ждёт кухня на каждом шаге. Рука,
// часы и правила показа — общие (src/core/ghost-coach.js, ghost-hand.js),
// те же, что в саду (решение игрока: «точно так же, как в лени»). До этого
// здесь было оранжевое кольцо с бегущим пунктиром.
//
//   open, take, go — тап: дверь, продукт, кнопка с галочкой;
//   chop   — туда-сюда под рукоятью, нож ходит в такт; пилу — держать;
//   vessel — бутыль (или лейку крана) дугой к кастрюле и держать над ней;
//   heap   — горку с доски дугой в кастрюлю;
//   stir   — по кругу, мешалка ходит в такт; моторы — держать;
//   feed   — держать, кастрюля в руке в такт приклоняется.
Object.assign(GluttonyMinigame, {
    COACH_SWIPE: 128,                    // размах ножа, точек стейджа
    COACH_STEPS: ['open', 'take', 'go', 'chop', 'vessel', 'heap', 'stir', 'feed'],
    // Холодильник — выбор, а не жест: опытному не тычут пальцем в первый
    // попавшийся продукт, он думает, а не растерялся. На кнопку не торопят
    // и новичка: он, может, кладёт второй.
    COACH_CALM: { open: { start: [300, 900, 1800], idle: [900, 1500, 2600] },
                  take: { start: [300, 900, 2600], idle: [900, 1500, 3200] },
                  go:   { start: [1500, 2200, 3400], idle: [1500, 2200, 3400] } },

    coachMake() {
        const S = this.COACH_STEPS;
        return GhostCoach.make({
            sin: 'gluttony', svg: this.svgEl, z: 7, calm: this.COACH_CALM,
            under: 2.4,                  // стены и доска светлые — подбой гуще
            key: () => this.coachKey(), mark: () => this.coachMark(), busy: () => this.coachBusy(),
            done: (was, key) => !key || S.indexOf(key) > S.indexOf(was),
            plan: c => this.coachPlan(c), real: (c, s) => this.coachReal(c, s)
        });
    },

    // ================= ШАГ =================
    // Одна таблица на всю готовку. Пустая строка — делать сейчас нечего:
    // кухня едет сама или всё кончено.
    coachKey() {
        const P = this.phase;
        if (P === 'overview') return 'open';
        if (P === 'fridge') return this.onBoard.length ? 'go' : this.coachFood() ? 'take' : '';
        if (P === 'chop') return this.chops < this.CHOPS_TOTAL ? 'chop' : '';
        if (P === 'sink') return !this.liquid ? 'vessel' : this.boardIn && this.onBoard.length ? 'heap' : '';
        if (P === 'potzoom') return this.stirSwings < this.STIR_SWINGS && !this.stirDone ? 'stir' : '';
        if (P === 'feed') return this.fp && this.fp.ready && !this.feedFinished ? 'feed' : '';
        return '';
    },
    coachFood() { return Array.from(this.el('kt-loose').children).find(n => n.dataset.where === 'fridge'); },
    // Сколько сделано: сменилось — движение засчитано.
    coachMark() {
        return [this.phase, this.onBoard.length, this.chops, Math.round(this.pourLevel || 0), this.liquid, this.inPot.length,
                Math.round((this.stirPath || 0) * 4), Math.round(this.feedProgress || 0),
                this.saw ? this.saw.on : 0, this.coachDoing()].join();
    },
    // Нужное уже в руке или под пальцем. Нож сюда не входит: лёг палец на
    // доску — ещё не значит, что понял водить.
    coachDoing() {
        const d = this.drag, W = this.stirWay;
        return !!(d && d.kind !== 'knife' && (d.kind !== 'stir' || W && (W.auto || W.show))) || !!(this.fp && this.fp.hold);
    },
    // Показывать ещё рано: едет камера, доска, дверь, открыт магазин.
    coachBusy() {
        const L = KitchenRoomLayer, P = this.phase;
        if (this.locked || L.moving || this.coachDoing()) return true;
        if (typeof KitchenShop !== 'undefined' && KitchenShop.open) return true;
        if (typeof MgVeil !== 'undefined' && MgVeil.busy) return true;
        if (P === 'fridge') return L.door < 0.98 || this._air.size > 0;
        if (P === 'chop') return this.saw ? !!this._bdRaf : !(this.kn && this.kn.live) || !!this.kn.beat;
        if (P === 'sink') return this.boardIn && !!this._bdRaf;
        if (P === 'potzoom') return !this.spoon || !!this.spoon.anim || !!this.spoon.act;
        if (P === 'feed') return this.fp.enter < 1 || this.fp.rate > 0;
        return false;
    },

    // ================= КАКОЙ ЖЕСТ =================
    coachPlan(c) {
        const A = KITCHEN_ART, F = A.FG, st = p => this.sceneToStage(p);
        if (c.key === 'open') c.tap(st(A.SLOTS.fridgeDoor));
        else if (c.key === 'take') { c.node = this.coachFood(); if (c.node) c.tap(st(this.nodePos(c.node))); }
        else if (c.key === 'go') c.tap(F.go);
        else if (c.key === 'chop') {
            const w = this.saw, y = F.board.chop.y + 84, r = this.COACH_SWIPE / 2;
            if (w) { const q = w.on ? KitchenWreckShow.pose : w; c.hold({ x: q.x + (w.on ? 0 : 45), y: q.y }); return; }
            // Под рукоятью, а не поперёк продуктов: рука не закрывает рез.
            const x = Math.max(120, Math.min(262, this.kn.q.x + this.KNIFE_HAND));
            c.swipe({ x: x - r, y }, { x: x + r, y });
        } else if (c.key === 'vessel') this.coachVessel(c);
        else if (c.key === 'heap') {
            const o = this.onBoard[0], b = this.nodePos(this.el('kt-board')), h = this.nodePos(o.el), z = this.potS().zone;
            c.carry({ x: b.x + h.x, y: b.y + h.y + 30 }, st({ x: z.x + z.w / 2, y: z.y + z.h * 0.8 }), { bow: 46 });
            // Копия растёт в руке, как взятая горка (heapGrip).
            const g1 = this.heapLong(o) * 1.1, g0 = g1 * 0.8, up = (A.FOOD_SOLE + 8) * A.ITEM * g1 + 14;
            c.thing = { html: A.chopped([o.key], 2, 0), pad: 60,
                        at: (p, u) => { const e = Math.min(1, u * 4); return { x: p.x, y: p.y - 30 - (up - 30) * e, s: g0 + (g1 - g0) * e }; } };
        } else if (c.key === 'stir') {
            const g = this.stirGeo(), q = (x, y) => st(A.potToScene(this.potAt || 'stove', { x, y })), o = q(g.cx, g.cy);
            if (this.stirWay.auto || this.stirWay.show) { c.hold({ x: o.x + 16, y: o.y + 26 }); return; }
            // Круг пальца: ложка за ним идёт сплющенным кругом супа.
            c.o = o; c.rx = Math.max(74, q(g.cx + g.ax, g.cy).x - o.x); c.ry = c.rx * 0.46;
            c.ring(o, c.rx, c.ry, -2.4);
        } else if (c.key === 'feed') {
            const p = this.fp.pose, r = this.feedGush.cv.getBoundingClientRect(), k = r.width / this.feedGush.W;
            if (!p) return;
            const m = p.rel(KitchenHeldPaint.POT.cx, 50);
            c.hold(SvgSpace.fromClient(this.svgEl, r.left + (p.G.x + m.x) * k, r.top + (p.G.y + m.y) * k));
        }
    },
    coachVessel(c) {
        const z = this.potS().zone, cs = this.cam.s, H = this.hose(), G = this.GRAB_ZOOM, T = c.T;
        const n = this.el('kt-bottles').querySelector('.kt-bottle:not([data-empty])');
        // Над кастрюлей должно встать горлышко, а не палец (vesselTip).
        const dx = this.vesselTip(n ? { kind: 'bottle', grab: G } : { kind: 'hose' }, { x: 0, y: 0 }).x;
        c.carry(this.sceneToStage(n ? this.nodePos(n) : H.pivot), this.sceneToStage({ x: z.x + z.w / 2 - dx, y: z.y + z.h * 0.66 }), { bow: 34, over: T.over });
        if (n) c.thing = { html: n.querySelector('.kt-bbody').innerHTML, pad: 70, at: (p, u, s) => {
            const h = s.hold >= 0 ? Math.min(1, s.hold * 4) : s.seg.k === 'release' ? 1 : 0;
            return { x: p.x, y: p.y, s: cs * (1 + (G - 1) * Math.min(1, u * 3)), a: this.POUR_TILT * h * h * (3 - 2 * h) };
        } };
        else c.thing = { html: `<g transform="translate(${-H.pivot.x} ${-H.pivot.y})">${KitchenRoomSprites.image(KitchenRoomSprites.tapHead())}</g>`, pad: 70,
                         at: (p, u) => ({ x: p.x, y: p.y, s: cs * (1 + (H.zoom - 1) * Math.min(1, u * 3)) }) };
    },

    // ================= НАСТОЯЩЕЕ В ТАКТ =================
    // Ничего не засчитывая: счёт идёт только от пальца.
    coachReal(c, s) {
        const K = c.key;
        if (K === 'chop') {
            const n = this.kn;
            if (this.saw || !n || !n.live || n.beat || n.raf || n.fly) return;
            if (!s) { this.poseKnife(n.q); return; }
            const v = (s.u - 0.5) * 2 * Math.min(1, s.press), dip = s.dir ? Math.sin(Math.PI * s.q) : 0;
            this.poseKnife(Object.assign({}, n.q, { x: n.q.x + 9 * v, s: n.q.s + 17 * v, a: n.q.a + 3 * v, z: n.q.z * (1 - 0.5 * dip) }));
        } else if (K === 'stir') {
            this.coachStir = !!s && c.mode === 'ring' && s.press > 0.5;
            if (this.coachStir) { const p = c.at(s.u); this.stirTarget = { x: (p.x - c.o.x) / c.rx, y: (p.y - c.o.y) / c.ry }; }
        } else if (K === 'feed') this.coachTilt = s ? s.press : 0;
        else if (K === 'take' || K === 'go') {
            // Отзывается на каждое касание, как на палец.
            const hit = !!s && s.seg.k === 'dwell';
            if (hit && !c.hit) {
                if (K === 'go') this.goNod();
                else { const b = c.node.querySelector('.kt-body'); if (b && b.animate) b.animate([1, 0.9, 1.07, 1].map(k => ({ transform: `scale(${k})` })), { duration: 300, easing: 'ease-out' }); }
            }
            c.hit = hit;
        }
    }
});
