// ================= ЧРЕВОУГОДИЕ: БЕНЗОПИЛА =================
// План 35, п. 2.5а. Продолжение GluttonyMinigame. Последняя ступень ножа
// режет не взмахами. Два движения:
//   1. ДЁРНУТЬ ШНУР. Палец берёт красную ручку и тянет; вытянул на
//      CORD_START — мотор схватил. Отпустил раньше — чихнул, дымнул и заглох.
//   2. ПРОВЕСТИ ВДОЛЬ ДОСКИ. Пила висит на пальце ручкой, шина воткнута в
//      доску. Идёт справа налево: где прошла цепь — там уже кусочки. В
//      продукте она вязнет (SAW_FEED), отстаёт от пальца и ревёт; отпустили —
//      приподнялась и тарахтит на месте.
// Доехала до последнего продукта — глохнет сама, а дальше всё общее:
// cutFinale сгребает нарезанное, parkKnife кладёт пилу на стол.
//
// Почему не удержание «жми и режет само»: ход пальца — это и есть работа,
// вязкость чувствуется только когда ведёшь.
//
// Цикл (sawTick) живёт от касания шнура до конца нарезки и считает только
// позу: что отрезано, решает место шины, а не время.
Object.assign(GluttonyMinigame, {
    CORD_START: 92,        // на столько вытянуть шнур, чтобы мотор схватил
    CORD_MAX: 150,         // дальше шнур не идёт
    SAW_FEED: 145,         // ход в продукте, точек в секунду
    SAW_FREE: 620,         // ход мимо продукта
    SAW_TIP: 146,          // от оси до носа шины
    saw: null,             // { on, revs, x, a, … } — пока пила в руках

    // ---------- ПОЗА ----------
    // Перед заводом: держат ровно, носом чуть вверх, над продуктами.
    sawRest() {
        const K = KITCHEN_ART.FG.knife;
        return { x: K.x - 40, y: K.y - 62 };
    },
    sawReady() {
        this.sawStop();
        const r = this.sawRest(), B = KITCHEN_ART.FG.board.chop;
        // Путь шины: по краям нарезаемого, с запасом на разбег и выход.
        const span = this.onBoard.map((o, i) => {
            const at = this.boardSpot(i, o.type), P = KitchenCutPaint.profile(o.key);
            const s = this.boardScale(o.type) * KITCHEN_ART.ITEM;
            return { o, x: B.x + at.x, s, l: B.x + at.x + P.xL * s, r: B.x + at.x + P.end * s };
        }).sort((a, b) => b.x - a.x);
        const l = Math.min(...span.map(s => s.l)), rr = Math.max(...span.map(s => s.r));
        this.saw = {
            on: false, span, from: rr + 16, to: l - 12, cut: rr + 16, want: rr + 16,
            x: r.x, y: r.y, a: 6, revs: 0, kick: 0, chain: 0, bite: 0,
            pull: { x: 0, y: 0 }, held: false, dead: false, t: 0, puffT: 0, chipT: 0, buzzT: 0
        };
        // Где корпус у левого и у правого конца пути: там и палец.
        this.saw.hand = [this.saw.to, this.saw.from].map(x => {
            const q = this.sawAim(x, 0);
            return q.x + 45 * Math.cos(q.a * Math.PI / 180);
        });
        this.sawPose();
    },
    // Рука ведёт дугой: у правого края пила стоит отвесно (иначе корпус
    // уезжал за кадр), к левому ложится. x — где шина режет.
    sawAim(x, lift) {
        const w = this.saw, u = Math.max(0, Math.min(1, (x - w.to) / ((w.from - w.to) || 1)));
        const a = -46 - 46 * u, r = a * Math.PI / 180;
        const sole = KITCHEN_ART.FG.board.chop.y + 32;                 // куда упирается нос
        // Режет не нос, а место шины на высоте продукта — чуть правее носа.
        const tip = x - 26 / Math.tan(-r);
        return { a, x: tip + Math.cos(r) * this.SAW_TIP, y: sole - lift + Math.sin(r) * this.SAW_TIP };
    },

    // Всё живое разом: корпус, цепь, шнур, тень.
    sawPose() {
        const w = this.saw, arm = this.el('kt-knife-arm');
        if (!w || !arm) return;
        const j = w.revs * (0.5 + w.bite * 1.1) + w.kick * 2, n = () => (Math.random() - 0.5) * 2 * j;
        this.knifeAngle = w.a;
        this.moveTo(this.el('kt-knife'), { x: w.x + n(), y: w.y + n() });
        arm.setAttribute('transform', `rotate(${(w.a + n() * 0.35).toFixed(2)})`);
        const S = KitchenKnifePaint.SAW, c = S.cord, p = w.pull;
        this.setAttr('kt-saw-teeth', { d: KitchenKnifePaint.sawTeeth(w.chain) });
        this.setAttr('kt-saw-links', { 'stroke-dashoffset': (-w.chain % S.pitch).toFixed(1) });
        const len = Math.hypot(p.x, p.y);
        this.setAttr('kt-saw-cord', { d: len > 3 ? `M${c.x} ${c.y} L${(c.x + p.x).toFixed(1)} ${(c.y + p.y).toFixed(1)}` : '' });
        // Перекладина встаёт поперёк шнура.
        const turn = len > 8 ? Math.atan2(p.y, p.x) * 180 / Math.PI - 90 : 0;
        this.setAttr('kt-saw-grip', { transform: `translate(${(c.x + p.x).toFixed(1)} ${(c.y + p.y).toFixed(1)}) rotate(${turn.toFixed(0)})` });
        // Силуэт-тень верен, пока пила лежит вдоль доски; стоя торчком она
        // бросает не его, и он тает.
        const flat = Math.max(0, 1 - Math.abs(w.a) / 40);
        this.setAttr('kt-knife-shadow', { transform: `translate(14 46) rotate(${(w.a * 0.5).toFixed(1)})`, opacity: (0.22 * flat).toFixed(2) });
    },
    // Точка пилы (её единицы) → стейдж.
    sawAt(x, y) {
        const w = this.saw, r = w.a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
        return { x: w.x + x * c - y * s, y: w.y + x * s + y * c };
    },

    // ---------- ПАЛЕЦ ----------
    sawDown(e) {
        const w = this.saw;
        if (!w || w.dead) return;
        e.preventDefault();
        const p = this.toStage(e);
        if (w.on) {
            this.drag = { kind: 'saw' };
            w.held = true;
            this.sawMove(e);
            return;
        }
        const S = KitchenKnifePaint.SAW, c = this.sawAt(S.cord.x, S.cord.y);
        // Мимо ручки — она дёргается сама: «тяни за меня».
        if (Math.hypot(p.x - c.x, p.y - c.y) > 62) {
            w.nudge = 1;
            if (typeof Haptics !== 'undefined') Haptics.impact('soft');
            this.sawRun();
            return;
        }
        this.drag = { kind: 'cord', from: p, step: 0 };
        w.held = true;
        if (typeof Haptics !== 'undefined') Haptics.tick();
        this.sawRun();
    },
    sawMove(e) {
        const w = this.saw, d = this.drag, p = this.toStage(e);
        if (!w) return;
        if (d.kind === 'saw') {
            // Палец лежит на корпусе, правее и выше реза: сам рез всегда на
            // виду. Корпус ходит дугой и проходит меньше шины — и палец тоже.
            const [l, r] = w.hand, u = (p.x - l) / (r - l);
            w.want = w.to + (w.from - w.to) * Math.max(0, Math.min(1, u));
            return;
        }
        let dx = p.x - d.from.x, dy = p.y - d.from.y;
        const len = Math.hypot(dx, dy), k = len > this.CORD_MAX ? this.CORD_MAX / len : 1;
        dx *= k; dy *= k;
        const r = -w.a * Math.PI / 180;
        w.pull = { x: dx * Math.cos(r) - dy * Math.sin(r), y: dx * Math.sin(r) + dy * Math.cos(r) };
        // Храповик стартера: щелчки под пальцем, чем дальше, тем чаще.
        const step = Math.floor(Math.pow(len / this.CORD_START, 1.3) * 6);
        if (step > d.step) { d.step = step; w.kick = Math.max(w.kick, 0.25); if (typeof Haptics !== 'undefined') Haptics.tick(); }
        if (len >= this.CORD_START) this.sawStart();
    },
    sawUp(d) {
        const w = this.saw;
        if (!w) return;
        w.held = false;
        if (d.kind !== 'cord' || w.on) return;
        // Не дотянул: чих, облачко — и тишина.
        if (Math.hypot(w.pull.x, w.pull.y) < 14) return;
        w.revs = 0.45; w.kick = 0.8;
        this.sawPuff(3);
        if (typeof Haptics !== 'undefined') Haptics.burst('soft', 2, 70);
    },

    // Схватил: шнур вырывается из пальца, пила подпрыгивает и встаёт у
    // правого края.
    sawStart() {
        const w = this.saw;
        w.on = true; w.revs = 1.5; w.kick = 1.6; w.held = false;
        this.drag = null;
        this.sawPuff(7);
        if (typeof Haptics !== 'undefined') Haptics.burst('rigid', 7, 45);
        this.touched();
    },

    // ---------- ЦИКЛ ----------
    sawRun() {
        const w = this.saw;
        if (!w || w.loop) return;
        w.loop = true;
        let t0 = performance.now();
        const frame = (t) => {
            if (this.saw !== w || this.phase !== 'chop') return;
            const dt = Math.max(0.001, Math.min(0.05, (t - t0) / 1000));
            t0 = t;
            this.sawTick(w, dt);
            this.sawPose();
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    },
    sawStop() { this.saw = null; },
    // Въезжает из-за края, как и нож; тронули шнур раньше — дальше ведёт цикл.
    sawIn() {
        const w = this.saw, R = this.sawRest(), O = this.KNIFE_OFF, t0 = performance.now();
        const step = () => {
            if (this.saw !== w || w.loop) return;
            const t = Math.min(1, (performance.now() - t0) / 520), u = Math.pow(1 - t, 3);
            w.x = R.x + O.x * u; w.y = R.y + O.y * u;
            this.sawPose();
            if (t < 1) requestAnimationFrame(step);
        };
        step();
    },

    sawTick(w, dt) {
        const ease = k => 1 - Math.exp(-k * dt);
        w.t += dt;
        w.kick *= Math.exp(-7 * dt);
        // Шнур на пружине, пока его не держат.
        if (!(this.drag && this.drag.kind === 'cord')) {
            const s = Math.exp(-16 * dt);
            w.pull = { x: w.pull.x * s, y: w.pull.y * s };
            if (w.nudge) {
                w.nudge = Math.max(0, w.nudge - dt * 2.2);
                w.pull = { x: 0, y: 26 * Math.abs(Math.sin(w.nudge * Math.PI * 2)) * w.nudge };
            }
        }
        const R = this.sawRest();
        if (!w.on) {
            // Не заведена: тянут шнур — корпус подаётся следом.
            const drag = 0.1;
            w.revs *= Math.exp(-(w.dead ? 5 : 3.5) * dt);
            if (!w.dead) { w.x += (R.x + w.pull.x * drag - w.x) * ease(18); w.y += (R.y + w.pull.y * drag - w.y) * ease(18); }
        } else {
            // Ход шины к пальцу. Впереди — ещё целый продукт: вязнет.
            const cur = w.span.find(s => w.cut > s.l && w.cut - 1 <= s.r && !s.done && w.held);
            const goal = w.held ? w.want : w.cut, dir = Math.sign(goal - w.cut);
            const v = cur && dir < 0 ? this.SAW_FEED : this.SAW_FREE;
            const was = w.cut;
            w.cut += dir * Math.min(Math.abs(goal - w.cut), v * dt);
            // Ни один продукт не перескочить: у его правого края ход рвётся.
            const next = w.span.find(s => !s.done && was > s.r && w.cut < s.r);
            if (next) w.cut = next.r;
            const biting = !!(cur && w.cut < was);
            w.bite += ((biting ? 1 : 0) - w.bite) * ease(14);
            w.revs += ((w.held ? 1 + w.bite * 0.35 : 0.55) - w.revs) * ease(6);
            // Поднимаясь с места в стойку, идёт дугой поверх продуктов, а не
            // сквозь них: чем больше ещё поворачиваться, тем выше.
            const turn = Math.abs(w.a - this.sawAim(w.cut, 0).a);
            const aim = this.sawAim(w.cut, w.held ? 0 : 30 + Math.min(80, turn));
            const k = ease(w.held ? 26 : 9);
            w.x += (aim.x - w.x) * k; w.y += (aim.y - w.y) * k; w.a += (aim.a - w.a) * k;
            // Режет, только когда шина уже опустилась в доску.
            if (w.held && Math.abs(aim.y - w.y) < 16) this.sawCut(w, biting, dt);
            else if (cur) w.cut = was;
            if ((w.puffT += dt) > (w.held ? 0.3 : 0.45)) { w.puffT = 0; this.sawPuff(1); }
        }
        w.chain += w.revs * 330 * dt;
    },

    // Что отрезано: всё, что правее шины. Продукт укорачивается ровно до
    // неё, а позади ломтик за ломтиком мельчает — чем дальше ушла, тем мельче.
    sawCut(w, biting, dt) {
        this.cutSetup();
        w.span.forEach(s => {
            const c = s.o.cut;
            if (s.done || w.cut > s.r) return;
            const x = Math.max(c.P.xL, (w.cut - s.x) / s.s);
            if (s.min != null && x >= s.min) return;
            s.min = x;
            s.done = w.cut <= s.l + 0.5;
            this.sawView(s.o, x, s.done);
        });
        if (biting) {
            const s = w.span.find(q => q.min != null && !q.done);
            if (s && (w.chipT += dt) > 0.075) { w.chipT = 0; this.cutSpray(s.o, s.min, 5); }
            if ((w.buzzT += dt) > 0.06) { w.buzzT = 0; if (typeof Haptics !== 'undefined') Haptics.impact('rigid'); }
        }
        if (w.span.every(s => s.done)) this.sawDone();
    },
    sawView(o, x, done) {
        const c = o.cut, old = c.sawn || [];
        this.cutBody(o, x, !done, true);
        if (done) this.cutTail(o);
        const depth = {};
        c.slices.forEach(s => {
            depth[s.id] = done ? this.CUT_LEVELS : x > s.cut + s.w * 0.25 ? 0
                : Math.min(this.CUT_LEVELS, 1 + Math.floor((s.cut + s.w * 0.25 - x) / (s.w * 0.8)));
        });
        const sig = Object.values(depth).join('');
        if (c.sawSig === sig) return;
        c.sawSig = sig;
        let leaves = new Map();
        c.levels.forEach((ev, lvl) => ev.forEach(e => {
            if (depth[e.p.id.slice(0, 2)] <= lvl) return;
            leaves.delete(e.p.id);
            e.kids.forEach(k => leaves.set(k.id, Object.assign({ from: e.p }, k)));
        }));
        const list = Array.from(leaves.values()), fresh = [];
        c.bits.innerHTML = this.cutChunks(o, list, old, fresh);
        c.sawn = list;
        this.cutAnimate(o, fresh, x);
    },

    // Всё в кусочках: газанула напоследок, чихнула и заглохла.
    sawDone() {
        const w = this.saw;
        this.chops = this.CHOPS_TOTAL;
        this.locked = true;
        this.drag = null;
        w.held = false; w.on = false; w.dead = true; w.revs = 1.5; w.kick = 0.8;
        this.sawPuff(5);
        if (typeof Haptics !== 'undefined') Haptics.burst('heavy', 3, 80);
        setTimeout(() => {
            if (this.saw !== w || this.phase !== 'chop') return;
            this.sawStop();
            this.cutFinale();
        }, 520);
    },

    // Дым из глушителя: клубы растут, уплывают вверх и тают.
    sawPuff(n) {
        const S = KitchenKnifePaint.SAW, p = this.sawAt(S.muzzle.x, S.muzzle.y), host = this.fgEl;
        for (let i = 0; i < n && host; i++) {
            const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            c.setAttribute('cx', p.x.toFixed(1)); c.setAttribute('cy', p.y.toFixed(1));
            c.setAttribute('r', (8 + Math.random() * 6).toFixed(1));
            c.setAttribute('fill', 'url(#kt-saw-smoke)'); c.setAttribute('opacity', '0');
            c.setAttribute('pointer-events', 'none');
            host.appendChild(c);
            if (!c.animate) { c.remove(); continue; }
            c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
            const x = 6 + Math.random() * 26 * (n > 1 ? 1.6 : 1), y = -(26 + Math.random() * 46);
            c.animate([
                { transform: 'translate(0, 0) scale(0.4)', opacity: 1 },
                { transform: `translate(${(x * 0.6).toFixed(1)}px, ${(y * 0.5).toFixed(1)}px) scale(1.3)`, opacity: 0.7, offset: 0.45 },
                { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(2.3)`, opacity: 0 }
            ], { duration: 620 + Math.random() * 380, delay: i * 26, easing: 'ease-out' }).onfinish = () => c.remove();
        }
    },

    // Подсказка: сперва ручка шнура — вниз, потом вдоль доски налево.
    sawHint() {
        const w = this.saw;
        if (!w || w.dead) return null;
        if (!w.on) {
            const c = this.sawAt(KitchenKnifePaint.SAW.cord.x, KitchenKnifePaint.SAW.cord.y);
            return { stage: true, at: c, dragTo: { x: c.x, y: c.y + 125 } };
        }
        const [l, r] = w.hand, u = (w.cut - w.to) / (w.from - w.to), y = w.y - 42;
        return { stage: true, at: { x: l + (r - l) * u, y }, dragTo: { x: l - 40, y: y + 30 } };
    }
});
