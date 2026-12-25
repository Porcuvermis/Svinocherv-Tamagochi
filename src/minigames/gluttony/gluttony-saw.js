// ================= ЧРЕВОУГОДИЕ: БЕНЗОПИЛА =================
// План 35, п. 2.9. Продолжение GluttonyMinigame. Последняя ступень ножа не
// режет, а разносит кухню. Игрок: «просто держать палец, а бензопила в это
// время бешено хреначит — разрывает, расшвыривает и ингредиенты, и доску, и
// стол». Раньше шнур дёргали пальцем и вели пилу вдоль доски: работа вместо
// награды за последнюю ступень.
//
//   держат     — дважды дёргается шнур, мотор схватывает, дальше разгром
//                (KitchenWreckShow): его время идёт, пока палец на экране;
//   отпустили  — до запуска: чихнула и заглохла; после — отошла и тарахтит.
//
// До запуска пила — тот же узел svg, что и ножи. С запуском она переезжает на
// холст разгрома (KitchenWreck), а узел прячется до самого стола.
Object.assign(GluttonyMinigame, {
    CRANK: 0.5,            // держать до запуска, с
    saw: null,             // { on, held, crank, revs, x, … } — пока пила в руках
    wreck: null,           // что с доской: 'gone' — в щепки, 'stub' — огрызок

    // ---------- ПОЗА ----------
    // Перед заводом: держат ровно, носом чуть вверх, над продуктами.
    sawRest() {
        const K = KITCHEN_ART.FG.knife;
        return { x: K.x - 40, y: K.y - 62 };
    },
    // Где лежит, отработав: на столе перед доской (как parkKnife).
    sawBed() {
        const R = KITCHEN_ART.FG.knifeRest;
        return { x: R.x, y: R.y + (this.knifeKind.low || 0), a: 8 };
    },
    sawReady() {
        this.sawStop();
        this.cutSetup();
        const r = this.sawRest();
        this.saw = { on: false, held: false, dead: false, crank: 0, tug: 0, x: r.x, y: r.y, a: 6, revs: 0, kick: 0, chain: 0, pull: { x: 0, y: 0 }, idle: 0 };
        this.sawPose();
        KitchenWreckPaint.warm(this.onBoard.map(o => o.key), () => KitchenRoomLayer.keep);
    },

    // Всё живое разом: корпус, цепь, шнур, тень.
    sawPose() {
        const w = this.saw, arm = this.el('kt-knife-arm');
        if (!w || !arm) return;
        const j = w.revs * 0.5 + w.kick * 2, n = () => (Math.random() - 0.5) * 2 * j;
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
        this.drag = { kind: 'saw', pid: e.pointerId };
        w.held = true;
        if (w.on) { KitchenWreckShow.held = true; this.touched(); return; }
        if (typeof Haptics !== 'undefined') Haptics.tick();
        this.sawRun();
    },
    sawUp() {
        const w = this.saw;
        if (!w) return;
        w.held = false;
        if (w.on) { KitchenWreckShow.held = false; this.touched(); return; }
        // Не додержал: чих, облачко — и тишина.
        if (w.crank < 0.08) return;
        w.crank = 0; w.tug = 0; w.revs = 0.45; w.kick = 0.8;
        this.sawPuff(3);
        if (typeof Haptics !== 'undefined') Haptics.burst('soft', 2, 70);
    },

    // ---------- ЗАПУСК ----------
    // Цикл живёт от касания до запуска (или пока чих не утихнет).
    sawRun() {
        const w = this.saw;
        if (!w || w.loop) return;
        w.loop = true;
        let t0 = performance.now();
        const frame = t => {
            if (this.saw !== w || w.on || this.phase !== 'chop') return;
            const dt = Math.max(0.001, Math.min(0.05, (t - t0) / 1000));
            t0 = t;
            if (this.sawCrank(w, dt)) requestAnimationFrame(frame); else w.loop = false;
        };
        requestAnimationFrame(frame);
    },
    // Рывки шнура: [с, по, длина]. Второй — длиннее, на нём и схватывает.
    TUGS: [[0.04, 0.17, 74], [0.26, 0.5, 118]],
    sawCrank(w, dt) {
        const R = this.sawRest(), ease = k => 1 - Math.exp(-k * dt);
        if (w.held) w.crank += dt;
        const g = this.TUGS.findIndex(q => w.crank >= q[0] && w.crank < q[1]);
        if (w.held && g >= 0) {
            const q = this.TUGS[g], u = (w.crank - q[0]) / (q[1] - q[0]);
            w.pull = { x: 6 * u, y: q[2] * (1 - (1 - u) * (1 - u)) };
            if (w.tug <= g) { w.tug = g + 1; w.revs = 0.5; w.kick = 0.9; if (g) this.sawPuff(2); if (typeof Haptics !== 'undefined') Haptics.burst('rigid', 3, 40); }
        } else { const s = Math.exp(-20 * dt); w.pull = { x: w.pull.x * s, y: w.pull.y * s }; }
        w.kick *= Math.exp(-7 * dt); w.revs *= Math.exp(-3.5 * dt);
        w.x += (R.x + w.pull.x * 0.1 - w.x) * ease(18); w.y += (R.y + w.pull.y * 0.12 - w.y) * ease(18);
        w.chain += w.revs * 330 * dt;
        this.sawPose();
        if (w.crank >= this.CRANK) { this.sawStart(); return false; }
        return w.held || w.revs > 0.02 || w.kick > 0.02 || w.pull.y > 0.5;
    },
    sawStart() {
        const w = this.saw, B = KITCHEN_ART.FG.board.chop;
        w.on = true;
        this.setOpacity('kt-hint', 0);
        const items = this.onBoard.map((o, i) => {
            const at = this.boardSpot(i, o.type);
            return { o, key: o.key, x: B.x + at.x, y: B.y + at.y, s: this.boardScale(o.type) * KITCHEN_ART.ITEM };
        }).sort((a, b) => b.x - a.x);
        KitchenWreckShow.start(this, items, { x: w.x, y: w.y, a: w.a });
        // Подмена мгновенная (visibility): у прозрачности есть переход, и
        // две пилы успевали двоиться.
        this.el('kt-knife').style.visibility = 'hidden';
        if (typeof Haptics !== 'undefined') Haptics.burst('rigid', 7, 45);
        this.touched();
    },
    sawStop() { this.saw = null; this.el('kt-knife').style.visibility = ''; },
    // Въезжает из-за края, как и нож; тронули раньше — дальше ведёт запуск.
    sawIn() {
        const w = this.saw, R = this.sawRest(), O = this.KNIFE_OFF, t0 = performance.now();
        const step = () => {
            if (this.saw !== w || w.loop || w.on) return;
            const t = Math.min(1, (performance.now() - t0) / 520), u = Math.pow(1 - t, 3);
            w.x = R.x + O.x * u; w.y = R.y + O.y * u;
            this.sawPose();
            if (t < 1) requestAnimationFrame(step);
        };
        step();
    },

    // ---------- ЧТО РАЗГРОМ ДЕЛАЕТ С КУХНЕЙ ----------
    // Доска: null — целая, 'gone' — её рисует (и ломает) холст, 'stub' —
    // огрызок, на нём и поедут горки к раковине.
    boardWreck(state) {
        this.wreck = state;
        const stub = this.el('kt-board-stub');
        if (state === 'stub') stub.innerHTML = KitchenWreckPaint.stubSvg();
        stub.style.display = state === 'stub' ? '' : 'none';
        this.el('kt-board-turn').style.display = state ? 'none' : '';
    },
    // Продукт разорван: с доски он исчез, вернётся горкой.
    sawGone(o) {
        o.el.style.visibility = 'hidden';
        this.chops = Math.min(this.CHOPS_TOTAL - 1, this.chops + o.cut.S);
    },
    // Горка шлёпнулась на огрызок.
    sawHeap(o) {
        this.cutOne(o, o.cut.S);
        this.cutHeapView(o, this.onBoard.indexOf(o));
        o.el.style.visibility = '';
        const h = o.cut.bits.firstElementChild;
        if (!h || !h.animate) return;
        h.style.transformBox = 'fill-box'; h.style.transformOrigin = '50% 90%';
        h.animate([{ transform: 'scale(1.3, 0.35)' }, { transform: 'scale(0.9, 1.14)', offset: 0.45 }, { transform: 'scale(1.05, 0.95)', offset: 0.75 }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
    },
    // Бутыли на подоконнике подпрыгивают. Кастрюля — нет: тяжёлая.
    sawRattle() {
        this.svgEl.querySelectorAll('.kt-bbody').forEach((n, i) => {
            if (n.animate) n.animate([0, -9, 0, -4, 0].map((y, k) => ({ transform: `translate(0px, ${y}px) rotate(${[0, 4, -3, 2, 0][k] * (i % 2 ? 1 : -1)}deg)` })), { duration: 420, easing: 'ease-out' });
        });
    },
    // Последний удар: дальше всё идёт само, ввод отобран.
    sawSpent() {
        this.chops = this.CHOPS_TOTAL;
        this.locked = true;
        this.drag = null;
        if (this.saw) { this.saw.dead = true; this.saw.held = false; }
        if (typeof Haptics !== 'undefined') Haptics.burst('heavy', 5, 60);
        this.touched();
    },
    // Пыль села: пила — снова узел svg, лежит на столе, кухня идёт дальше.
    sawFinish() {
        const b = this.sawBed(), q = this.knifeFlat(b.x, b.y, b.a, -0.6);
        this.sawStop();
        this.kn = { q, trail: [], live: false };
        this.setAttr('kt-saw-cord', { d: '' });
        this.poseKnife(q);
        this.el('kt-knife').style.visibility = '';
        this.parkKnife(true);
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

    sawHint() {
        const w = this.saw;
        // Бросил посреди разгрома — кольцо на пиле зовёт держать дальше.
        if (!w || w.dead || w.held) return null;
        const q = w.on ? KitchenWreckShow.pose : w;
        return { stage: true, at: { x: q.x + (w.on ? 0 : 45), y: q.y } };
    }
});
