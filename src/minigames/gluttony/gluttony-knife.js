// ================= ЧРЕВОУГОДИЕ: НОЖ В РУКЕ =================
// План 35, п. 2.5б. Продолжение GluttonyMinigame.
//
// Было: нож качался на шарнире у правого края доски, как рубилка для
// бумаги, и ложился ВДОЛЬ ряда — а ломтики отрезаются поперёк; на каждый
// рез — полный мах пальцем вверх-вниз. Игрок: «скучное, некрасивое,
// неудобное даже».
//
// Стало:
// * Нож стоит ПОПЕРЁК продукта, рукоятью к игроку, и режет ровно там, где
//   опускается: линия реза берётся у нарезки (knifeLine). Второй картинки
//   для этого нет — та же, что лежит на столе, повёрнута матрицей
//   (knifeTurn): длина уходит в глубину доски, высота остаётся отвесной.
//   Толщину даёт стопка силуэтов за рисунком (kitchen-knife-solid.js).
// * Палец не целится. Тап — удар, водишь как угодно — шинкует, пока
//   водишь; по кругу, туда-сюда, вверх-вниз — всё равно. Нож сам держится
//   ближайшего к пальцу недорезанного продукта.
// * Единица — ПРОПИЛ, отрезанный ломтик (план 35, п. 2.8): первой трети
//   ножей на него нужно несколько движений, второй — одно, третья режет
//   сразу всё, что на доске. Числа — cut в economy-gluttony.js.
// * Режет без остановки — разгоняется (heat): удары чаще, брызг больше.
// * У каждого орудия своё движение (KNIFE_MOVES; какое — в списке
//   KitchenKnifePaint.LIST, поле move): тупое и хлебное пилят туда-сюда,
//   дешёвый ножик давит, поварские шинкуют, качаясь на острие, тесак рубит
//   с замаха, катана проносится через доску, от секиры лопается вся доска.
//
// Поза — семь чисел (poseKnife). Все переходы — кадрами, ни одного
// css-перехода: svg-узел с атрибутом transform на айфоне им не едет
// (ловушка 195). Бензопила живёт отдельно — gluttony-saw.js.
Object.assign(GluttonyMinigame, {
    // На сколько нож повёрнут от «боком» к «поперёк доски» и во сколько раз
    // глубина доски на экране короче её ширины. Поворот настоящий: рисунок
    // не сплющивается, а разворачивается, и видна его толщина.
    KNIFE_YAW: 54,
    KNIFE_DEEP: 0.577,
    KNIFE_DOWN: -6,         // угол, когда нож сгребает: слегка носом вниз, иначе парит
    KNIFE_STEP: 22,         // столько точек пальца — один удар
    KNIFE_HAND: 55,         // рукоять правее реза: палец держит её, а не продукт

    // Одно движение ножа. K — кадры: [доля времени, поза]; f — где лезвие:
    // 1 — откуда начинает (верх продукта или дно надреза), 0 — докуда
    // дойдёт; up — ещё выше, a — угол (минус — рукоять выше острия), s —
    // сдвиг вдоль лезвия, r — к какому из двух ломтиков сдвинулось (0…1).
    // p — вокруг чего качается: 0 — место реза, 1 — острие, −1 — рукоять.
    // hit — когда разрезал; out — с какого места подхватывает следующее.
    // set — как встаёт на новый ломтик; только у тех, кому на пропил нужно
    // несколько движений: внутри пропила они из надреза не выходят.
    // K2, hit2 — то же движение, когда за него отходят два ломтика.
    KNIFE_MOVES: {
        saw: { hover: { up: 11, a: -5 }, p: 0.5, hit: 0.86, out: 0.88, ticks: true, set: { f: 1, up: 4, a: -4, s: 20 }, K: [
            [0.42, { f: 0.62, a: -2, s: 22 }], [0.86, { f: 0, a: 1, s: -18 }]] },
        press: { hover: { up: 12, a: -6 }, p: 0.8, hit: 0.76, out: 0.86, ticks: true, set: { f: 1, up: 6, a: -7, s: 6 }, K: [
            [0.4, { f: 1, up: 7, a: -8, s: 6 }], [0.76, { f: 0, a: 1, s: -5 }, 'in']] },
        rock: { hover: { up: 14, a: -6 }, p: 0.7, hit: 0.56, out: 0.66, K: [
            [0.3, { f: 1, up: 22, a: -9, s: 8 }], [0.56, { f: 0, a: 0, s: -5 }, 'in'], [0.68, { f: 0, a: 1, s: -10 }]],
            hit2: [0.44, 0.74], K2: [
            [0.24, { f: 1, up: 22, a: -9, s: 8, r: 0 }], [0.44, { f: 0, a: 0, s: -3, r: 0 }, 'in'],
            [0.58, { f: 0.5, a: -7, s: 2, r: 0.7 }], [0.74, { f: 0, a: 1, s: -8, r: 1 }, 'in']] },
        slam: { hover: { up: 36, a: 2 }, p: 0, hit: 0.6, out: 0.8, K: [
            [0.45, { f: 1, up: 98, a: 8, s: 10 }], [0.6, { f: 0, a: 0, s: 0 }, 'in'], [0.8, { f: 0, a: 0, s: 0 }]] },
        quake: { hover: { up: 40, a: 2 }, p: 0, hit: 0.52, wave: 0.07, out: 0.84, K: [
            [0.38, { f: 1, up: 108, a: 9, s: 12 }], [0.52, { f: 0, a: 0, s: 0 }, 'in'], [0.84, { f: 0, a: 0, s: 0 }]] },
        slash: { hover: { up: 20, a: -5 }, p: 0.4, sweep: [0.24, 0.62], out: 0.72 }
    },
    KNIFE_SET: 0.4,         // на новый ломтик — столько лишнего времени

    // ---------- ПОЗА ----------
    // Место реза на стейдже (x, y — у доски), подъём z, угол a, сдвиг s,
    // точка качания p, k — насколько нож стоит поперёк (1) или боком, как
    // нарисован (0), и v — куда смотрит толщина: 1 — нож стоит на лезвии,
    // меньше нуля — лежит плашмя, и видно ближнее к игроку ребро.
    //
    // Угол a держать малым (до 10°): поперёк доски рисунок сжат вдоль, и на
    // тридцати градусах он вытягивался в планку вдвое уже себя — вот откуда
    // было «видно, что он плоский». Замах показывает подъём, а не наклон.
    KNIFE_KEYS: ['x', 'y', 'z', 'a', 's', 'p', 'k', 'v'],
    // Поворот k: куда на экране смотрят длина ножа (L) и его толщина (N).
    knifeTurn(k) {
        const r = this.KNIFE_YAW * k * Math.PI / 180, D = this.KNIFE_DEEP;
        return { L: [Math.cos(r), D * Math.sin(r)], N: [Math.sin(r), -D * Math.cos(r)] };
    },
    knifeMid() { const K = this.knifeKind; return K.grip ? -K.grip : K.box.x * 0.5; },
    poseKnife(q) {
        const K = this.knifeKind, arm = this.el('kt-knife-arm');
        if (!K || !arm) return;
        const k = q.k, mix = (a, b) => a + (b - a) * k, { L, N } = this.knifeTurn(k), [m00, m10] = L;
        const r = q.a * Math.PI / 180, co = Math.cos(r), si = Math.sin(r);
        const A = [m00 * co, m10 * co + si, -m00 * si, -m10 * si + co];
        const C = [this.knifeMid() + q.s, K.edge], T = q.p < 0 ? [40, 0] : [K.box.x + 10, K.edge * 0.6], pp = Math.abs(q.p);
        const P = [C[0] + (T[0] - C[0]) * pp, C[1] + (T[1] - C[1]) * pp];
        const dx = P[0] - C[0], dy = P[1] - C[1];
        const ox = q.x + m00 * dx - (A[0] * P[0] + A[2] * P[1]);
        const oy = q.y - q.z + m10 * dx + dy - (A[1] * P[0] + A[3] * P[1]);
        this.moveTo(this.el('kt-knife'), { x: ox, y: oy });
        const f = v => v.toFixed(3);
        arm.setAttribute('transform', `matrix(${f(A[0])} ${f(A[1])} ${f(A[2])} ${f(A[3])} 0 0)`);
        this.poseSolid(A, N, q.v);
        // Лезвие на экране — для следа в воздухе.
        const at = (x, y) => [ox + A[0] * x + A[2] * y, oy + A[1] * x + A[3] * y];
        this._edge = [at(K.box.x + 8, K.edge * 0.6), at(-14, K.edge)];

        // Блик бежит по клинку вместе с движением: сталь поворачивается к
        // окну. Лежит боком — от угла, стоит поперёк — от подъёма.
        const flat = Math.max(0, Math.min(1, (q.a - this.KNIFE_DOWN) / 50)), up = Math.max(0, Math.min(1, q.z / 80 + Math.abs(q.a) / 60));
        const t = flat + (up - flat) * k, tip = K.box.x + 26;
        this.setAttr('kt-knife-glint', { transform: `translate(${(tip + (-6 - tip) * t).toFixed(1)} 0) skewX(-28)`,
            opacity: ((0.3 + 0.65 * Math.sin(Math.PI * t)) * K.shine).toFixed(2) });

        // Тень лежит на доске. Боком — размытый силуэт под ножом; поперёк —
        // тот же силуэт, положенный на доску: длина туда же, куда нож,
        // высота — вправо от света; с подъёмом отходит и бледнеет.
        const sr = (this.KNIFE_DOWN + (q.a - this.KNIFE_DOWN) * 0.2) * Math.PI / 180;
        const S0 = [Math.cos(sr), Math.sin(sr), -Math.sin(sr), Math.cos(sr), 5 + 16 * flat, 9 + 24 * flat];
        const S1 = [L[0], L[1], -0.42, -0.05, q.x + q.z * 0.42 - ox - (L[0] * C[0] - 0.42 * C[1]), q.y + q.z * 0.05 - oy - (L[1] * C[0] - 0.05 * C[1])];
        const S = S0.map((v, i) => mix(v, S1[i]));
        this.setAttr('kt-knife-shadow', { transform: `matrix(${S.map((v, i) => v.toFixed(i < 4 ? 3 : 1)).join(' ')})`,
            opacity: mix(0.42 - 0.27 * flat, Math.max(0.1, 0.34 - q.z * 0.003)).toFixed(2) });
    },
    // Толщина: слои стопки разъезжаются вдоль N — в единицах рисунка, то
    // есть через обратную матрицу руки A.
    poseSolid(A, N, v) {
        const D = A[0] * A[3] - A[1] * A[2], nx = N[0], ny = N[1] * v;
        const x = (A[3] * nx - A[2] * ny) / D, y = (A[0] * ny - A[1] * nx) / D;
        (this._solid || []).forEach(l => {
            const s = l.s, u = l.u;
            l.n.setAttribute('transform', `matrix(1 0 0 ${s} ${(x * u).toFixed(2)} ${(y * u + l.y * (1 - s)).toFixed(2)})`);
        });
        const d = this.el('kt-knife-disc');
        if (d) d.setAttribute('transform', `matrix(${x.toFixed(3)} ${y.toFixed(3)} 0 1 ${d.dataset.x} ${d.dataset.y})`);
    },
    // Поза боком: начало рисунка (торец рукояти) — в точке, угол a.
    knifeFlat(x, y, a, v) {
        const r = a * Math.PI / 180, cx = this.knifeMid(), cy = this.knifeKind.edge;
        return { x: x + cx * Math.cos(r) - cy * Math.sin(r), y: y + cx * Math.sin(r) + cy * Math.cos(r), z: 0, a, s: 0, p: 0, k: 0, v: v == null ? 1 : v };
    },
    knifeMix(A, B, u) {
        const q = {};
        this.KNIFE_KEYS.forEach(i => { q[i] = A[i] + (B[i] - A[i]) * u; });
        return q;
    },

    // Перелёт из нынешней позы в позу to за ms; lift — дугой повыше.
    knifeFly(to, ms, o) {
        const n = this.kn;
        if (!n) return;
        o = o || {};
        const from = n.q, t0 = performance.now(), me = n.fly = {};
        n.live = false;
        this.knifeSwish(null);
        const step = () => {
            if (this.kn !== n || n.fly !== me) return;
            const t = Math.min(1, (performance.now() - t0) / ms);
            const u = o.out ? 1 - Math.pow(1 - t, 3) : t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
            n.q = this.knifeMix(from, to, u);
            n.q.z += (o.lift || 0) * Math.sin(Math.PI * u);
            this.poseKnife(n.q);
            if (t < 1) { requestAnimationFrame(step); return; }
            n.fly = null;
            if (o.done) o.done();
        };
        step();
    },

    // ---------- ОРУДИЕ В РУКИ И ИЗ РУК ----------
    // Орудие — по купленной ступени: ступень меняется в магазине посреди
    // захода. Рисунок готовится исподволь (KitchenKnifePaint.warm), а если
    // нож понадобился раньше — дорисовывается на месте (knifeIn).
    dressKnife() {
        const i = Math.min(KitchenKnifePaint.level(), KitchenKnifePaint.LIST.length - 1);
        this.knifeKind = KitchenKnifePaint.at(i);
        const B = ECONOMY.minigames.gluttony.upgrades.knife;
        this.cutWay = (i ? B.levels[i - 1] : B).cut || null;      // у пилы нет: режет ходом
        if (this._knifeDrawn !== i) KitchenKnifePaint.warm(i, () => this.drawKnife());
    },
    drawKnife() {
        const i = KitchenKnifePaint.LIST.indexOf(this.knifeKind), art = this.el('kt-knife-art');
        if (this._knifeDrawn === i) return;
        this._knifeDrawn = i;
        this.el('kt-knife-shadow').innerHTML = KitchenKnifePaint.shadow(i);
        art.innerHTML = KITCHEN_ART.knifeArt('kt-fg', i, true);
        KitchenKnifePaint._held = null;
        this._solid = Array.from(art.querySelectorAll('.kt-solid')).map(n => ({ n, u: +n.dataset.u, s: +n.dataset.s, y: +n.dataset.y }));
    },

    // Нож — передний план, камере не подчиняется: въезжает из-за правого
    // края вслед за доской и уезжает туда же.
    KNIFE_OFF: { x: 380, y: 70 },
    knifeIn() {
        const knife = this.el('kt-knife');
        this.drawKnife();
        clearTimeout(this._knifeT);
        knife.classList.remove('kt-done');
        knife.removeAttribute('pointer-events');
        this.setOpacity('kt-knife', 1);
        if (this.knifeKind.saw) { this.kn = null; this.sawReady(); this.sawIn(); return; }
        this.cutSetup();
        this.cutNeeds();
        const n = this.kn = { q: null, live: false, fly: null, beat: null, queue: 0, travel: 0, heat: 0, side: 1, o: null, fx: null, trail: [] };
        const to = this.knifeHover();
        n.q = Object.assign({}, to, { x: to.x + 300, y: to.y + 60, z: to.z + 40, a: 5 });
        this.poseKnife(n.q);
        this.knifeFly(to, 520, { out: true, done: () => { n.live = true; this.knifeRun(); } });
    },
    knifeOut() {
        const n = this.kn, R = KITCHEN_ART.FG.knifeRest, O = this.KNIFE_OFF;
        if (n) this.knifeFly(this.knifeFlat(R.x + O.x, R.y + O.y, 8, -0.6), 440);
        clearTimeout(this._knifeT);
        this._knifeT = setTimeout(() => this.hideKnife(), 480);
    },
    // Спрятать нож совсем. Класс .kt-done снимается обязательно: у него в
    // стилях своя прозрачность, и она перебивает атрибут opacity — из-за
    // этого отработавший нож оставался висеть призраком поверх плиты.
    hideKnife() {
        const knife = this.el('kt-knife');
        this.kn = null;
        this.knifeSwish(null);
        knife.classList.remove('kt-done');
        knife.removeAttribute('pointer-events');
        this.setOpacity('kt-knife', 0);
    },

    // Забрать нож у игрока: дальше его ведут финал и стол. У незаведённой
    // пилы своей записи о позе нет — она заводится с того места, где пила.
    knifeGrab() {
        const at = this.nodePos(this.el('kt-knife'));
        if (!this.kn) this.kn = { q: this.knifeFlat(at.x, at.y, this.knifeAngle), trail: [] };
        this.sawStop();
        this.kn.live = false; this.kn.beat = null; this.kn.fly = null;
        this.knifeSwish(null);
        return this.kn;
    },

    // Где держат орудие боком, когда сгребают: над продуктом o. Кромка у
    // всех ступеней на одной высоте над доской (knife.edge), поэтому тесак
    // держат выше ножика; короткое стоит у своего продукта, длинное — на
    // общем месте.
    KNIFE_EDGE: 21,
    knifeSpot(o) {
        const F = KITCHEN_ART.FG, k = this.knifeKind, y = F.knife.y + this.KNIFE_EDGE - k.edge;
        if (!k.one || !o) return { x: F.knife.x + (k.dx || 0), y };
        return { x: F.board.chop.x + this.boardSpot(this.onBoard.indexOf(o), o.type).x + k.grip, y };
    },

    // ---------- КУДА РЕЗАТЬ ----------
    knifeOpen() { return this.onBoard.filter(o => o.cut && o.cut.hits < o.cut.need - 1e-6); },
    // Продукт на стейдже: единица → точки, середина и полуширина.
    knifeBox(o) {
        const B = KITCHEN_ART.FG.board.chop, at = this.boardSpot(this.onBoard.indexOf(o), o.type), s = this.boardScale(o.type) * KITCHEN_ART.ITEM;
        const P = o.cut.P;
        return { s, x: B.x + at.x, y: B.y + at.y, c: B.x + at.x + (P.xL + P.end) / 2 * s, w: (P.end - P.xL) / 2 * s };
    },
    // Ближайший к пальцу недорезанный. Свой держится чуть дольше: на
    // границе двух продуктов нож иначе метался бы между ними.
    knifePick() {
        const n = this.kn, open = this.knifeOpen();
        if (!open.length) return null;
        const own = open.indexOf(n.o) >= 0 ? n.o : null;
        if (n.fx == null && own) return own;
        const far = o => { const b = this.knifeBox(o); return n.fx == null ? -b.c : Math.max(0, Math.abs(n.fx - b.c) - b.w) - (o === own ? 14 : 0); };
        return (n.o = open.slice().sort((a, b) => far(a) - far(b))[0]);
    },
    // Сколько ломтиков даст продукту следующее движение (дробь — надрез).
    knifeGain(o) {
        const W = this.cutWay;
        return W.turns > 1 ? 1 / W.turns : W.slices[o.cut.n % W.slices.length];
    },
    // Линия следующего движения: x — ближний рез, x2 — дальний (когда
    // ломтиков два), h — верх продукта, at — откуда лезвие начнёт (верх или
    // дно надреза), end — докуда дойдёт, cut — сколько ломтиков отойдёт.
    knifeLine(o) {
        const c = o.cut, b = this.knifeBox(o), sole = KITCHEN_ART.FOOD_SOLE, was = c.hits, now = Math.min(c.need, was + this.knifeGain(o));
        const k0 = Math.min(c.S - 1, Math.floor(was + 1e-6)), k = Math.floor(now + 1e-6);
        const at = j => o.key === 'berry' ? KitchenCutPaint.REST_ORDER[j] : Math.max(c.P.xL + 2, c.xs[j + 1] + (c.slices[j].bone ? 3 : 0));
        const xs = [];
        for (let j = k0; j < Math.max(k0 + 1, k); j++) xs.push(at(j));
        const h = Math.max(...xs.map(x => sole - c.P.col(x).t)) * b.s, X = xs.map(x => b.x + x * b.s);
        return { o, x: X[0], x2: X[X.length - 1], xs: X, y: b.y + sole * b.s, h, cut: k - k0,
                 at: h * (1 - this.cutDeep(was - k0)), end: k > k0 ? 0 : h * (1 - this.cutDeep(now - k0)) };
    },
    // Поза ожидания: над линией следующего реза, чуть подавшись к пальцу;
    // ломтик начат — лезвие так и стоит в надрезе.
    knifeHover() {
        const n = this.kn, o = this.knifePick(), M = this.KNIFE_MOVES[this.knifeKind.move], H = M.hover;
        if (!o) return Object.assign({}, n.q);
        const l = this.knifeLine(o), lean = n.fx == null ? 0 : Math.max(-9, Math.min(9, (n.fx - l.x) * 0.12));
        if (l.at < l.h) return { x: l.x, y: l.y, z: l.at, a: 0, s: 0, p: M.p, k: 1, v: 1 };
        let x = l.x + lean;
        // Катана ждёт у того края, откуда пойдёт.
        if (M.sweep) x = this.knifeEnds()[n.side > 0 ? 1 : 0];
        return { x, y: l.y, z: l.h + H.up, a: H.a, s: 0, p: M.p, k: 1, v: 1 };
    },
    knifeEnds() {
        const b = this.knifeOpen().map(o => this.knifeBox(o));
        return [Math.min(...b.map(q => q.c - q.w)) - 14, Math.max(...b.map(q => q.c + q.w)) + 14];
    },

    // ---------- ПАЛЕЦ ----------
    // Держат за рукоять — она правее и ниже реза. Но ткнули прямо в
    // продукт — режут его: чем выше палец, тем меньше поправка.
    knifeAimAt(p) {
        const y = KITCHEN_ART.FG.board.chop.y + 12, u = Math.max(0, Math.min(1, (p.y - y) / 60));
        this.kn.fx = p.x - this.KNIFE_HAND * u;
    },
    knifeTouch(e) {
        const n = this.kn, T = this.cutWay.turns;
        if (!n) return;
        e.preventDefault();
        const p = this.toStage(e);
        this.drag = { kind: 'knife', pid: e.pointerId, at: p, far: 0 };
        this.knifeAimAt(p);
        n.travel = 0;
        // Тап — целый ломтик, сколько бы движений он ни стоил: стучать
        // тупым ножом по четыре раза на ломтик — работа, а не игра.
        const o = this.knifePick(), left = o ? Math.round((1 - o.cut.hits % 1) * T) : 0;
        n.queue = Math.min(n.queue + (n.queue || n.beat ? T : left), 2 * T);
        this.knifeRun();                       // ещё въезжает — удар подождёт
    },
    knifeMove(e) {
        const n = this.kn, d = this.drag;
        if (!n) return;
        const p = this.toStage(e), way = Math.hypot(p.x - d.at.x, p.y - d.at.y);
        d.at = p; d.far += way;
        this.knifeAimAt(p);
        n.travel += way;
        // Очередь короткая: палец встал — нож встал.
        if (n.travel >= this.KNIFE_STEP) {
            n.queue = Math.max(n.queue, 1);
            n.travel %= this.KNIFE_STEP;
        }
        this.knifeRun();
    },
    knifeLet(d) {
        const n = this.kn;
        if (!n) return;
        if (d.far > 14) n.queue = 0;           // вёл, а не стучал
        this.knifeRun();
    },

    // ---------- ЦИКЛ ----------
    knifeRun() {
        const n = this.kn;
        if (!n || n.raf || !n.live) return;
        n.last = 0;
        const step = t => {
            n.raf = 0;
            if (this.kn !== n || !n.live || this.phase !== 'chop' || !this.screenElement.classList.contains('active')) { this.knifeSwish(null); return; }
            const dt = n.last ? Math.min(0.05, (t - n.last) / 1000) : 1 / 60;
            n.last = t;
            const more = this.knifeTick(n, dt);
            if (n.live) { this.poseKnife(n.q); this.knifeSwish(n, dt); }
            if (more && n.live) n.raf = requestAnimationFrame(step);
            else this.knifeSwish(null);
        };
        n.raf = requestAnimationFrame(step);
    },
    knifeTick(n, dt) {
        if (!n.beat) {
            if (n.queue < 1 && n.side < 0) n.side = 1;
            n.heat = Math.max(0, n.heat - dt * 0.9);
            if (n.queue > 0) this.knifeBeat(n);
        }
        if (n.beat) { this.knifeStroke(n, dt); return true; }
        // Ждёт: плывёт к позе ожидания, доплыл — цикл стоит.
        const to = this.knifeHover(), u = 1 - Math.exp(-14 * dt);
        let far = 0;
        this.KNIFE_KEYS.forEach(i => { const d = to[i] - n.q[i]; far = Math.max(far, Math.abs(d)); n.q[i] += d * u; });
        return far > 0.3 || n.heat > 0;
    },

    // Начать удар: из какой бы позы ни застали.
    knifeBeat(n) {
        const o = this.knifePick();
        if (!o) { n.queue = 0; return; }
        const M = this.KNIFE_MOVES[this.knifeKind.move];
        n.queue--;
        const l = this.knifeLine(o), set = M.set && l.at >= l.h ? this.KNIFE_SET : 0, two = M.K2 && l.cut > 1;
        const late = t => (t + set) / (1 + set), gain = this.knifeGain(o);
        n.beat = { M, o, line: l, from: Object.assign({}, n.q), u: 0, i: 0, done: false,
                   dur: this.cutWay.ms / 1000 * (1 - 0.3 * n.heat) * (1 + set), out: late(M.out),
                   K: (set ? [[late(0), M.set]] : []).concat((two ? M.K2 : M.K || []).map(k => [late(k[0])].concat(k.slice(1)))),
                   hits: two ? M.hit2.map(t => ({ t, o, add: 1 })) : [{ t: late(M.hit), o, add: gain }] };
        // Секира бьёт одного, а лопается вся доска: от удара волной.
        if (M.wave) this.knifeOpen().filter(q => q !== o).sort((p, q) => Math.abs(this.knifeBox(p).c - l.x) - Math.abs(this.knifeBox(q).c - l.x))
            .forEach((q, i) => n.beat.hits.push({ t: M.hit + M.wave * (i + 1), o: q, add: this.knifeGain(q) }));
        if (M.sweep) {
            const E = this.knifeEnds();
            Object.assign(n.beat, { a: E[n.side > 0 ? 1 : 0], b: E[n.side > 0 ? 0 : 1], todo: this.knifeOpen() });
        }
    },
    knifeStroke(n, dt) {
        const B = n.beat, M = B.M;
        B.u += dt / B.dur;
        if (M.sweep) this.knifeSweep(n, B); else this.knifeSwing(n, B);
        // Есть следующий — подхватывает, не возвращаясь в ожидание.
        if (n.beat === B && (B.u >= 1 || (B.done && n.queue > 0 && B.u >= B.out))) n.beat = null;
    },
    knifeSwing(n, B) {
        const M = B.M, l = B.line, u = Math.min(1, B.u), K = B.K, R = this.knifeKind.reach || 1;
        const pose = k => ({ x: l.x + (l.x2 - l.x) * (k.r == null ? 1 : k.r), y: l.y, z: l.end + (l.at - l.end) * k.f + (k.up || 0), a: k.a, s: k.s * R, p: M.p, k: 1, v: 1 });
        while (B.i < K.length && u >= K[B.i][0]) {
            B.i++;
            if (M.ticks && B.i < K.length && typeof Haptics !== 'undefined') Haptics.tick();
        }
        while (B.hits.length && u >= B.hits[0].t) {
            const h = B.hits.shift();
            this.knifeHit(h.o, h.o === B.o ? l : this.knifeLine(h.o), h.add);
            if (B.hits.length) continue;
            B.done = true;
            B.back = this.knifeOpen().length ? this.knifeHover() : null;
        }
        const i = B.i, t0 = i ? K[i - 1][0] : 0, A = i ? pose(K[i - 1][1]) : B.from;
        if (i >= K.length && !B.back) { n.q = A; return; }          // последний рез: стоит в доске
        const Z = i < K.length ? pose(K[i][1]) : B.back, t1 = i < K.length ? K[i][0] : 1;
        const t = Math.max(0, Math.min(1, (u - t0) / (t1 - t0)));
        const e = i < K.length && K[i][2] === 'in' ? t * t * t : i ? t * t * (3 - 2 * t) : 1 - (1 - t) * (1 - t);
        n.q = this.knifeMix(A, Z, e);
        // Через полдоски — дугой, а не по продуктам.
        if (!i) n.q.z += Math.min(60, Math.abs(l.x - B.from.x) * 0.3) * Math.sin(Math.PI * t);
    },

    // Катана: одним махом через всю доску; продукт расходится, когда лезвие
    // над ним пронеслось.
    knifeSweep(n, B) {
        const M = B.M, u = Math.min(1, B.u), y = B.line.y, [t0, t1] = M.sweep, side = B.a > B.b ? 1 : -1;
        const A = { x: B.a + side * 10, y, z: B.line.h + 34, a: -7, s: 34, p: M.p, k: 1, v: 1 };
        if (u < t0) { const t = u / t0; n.q = this.knifeMix(B.from, A, 1 - (1 - t) * (1 - t)); return; }
        if (u < t1) {
            const t = (u - t0) / (t1 - t0), e = t * t * (3 - 2 * t);
            n.q = { x: B.a + (B.b - B.a) * e, y, z: (B.line.h + 34) * Math.pow(1 - Math.min(1, t * 3.5), 2), a: -7 + 8 * Math.min(1, t * 3), s: 34 - 68 * e, p: M.p, k: 1, v: 1 };
        }
        B.todo = B.todo.filter(o => {
            const l = this.knifeLine(o);
            if (u < t1 && (n.q.x - l.x) * side > 0) return true;
            this.knifeHit(o, l, this.knifeGain(o));
            return false;
        });
        if (u < t1) return;
        if (!B.done) {
            // Рубят дальше — следующий взмах отсюда обратно; остановились —
            // назад к правому краю: слева рукоять закрывала бы мясо.
            B.done = true; n.side = n.queue > 0 ? -n.side : 1;
            B.end = Object.assign({}, n.q, { x: B.b, z: 0 });
            B.back = this.knifeOpen().length ? this.knifeHover() : null;
        }
        const t = (u - t1) / (1 - t1);
        n.q = B.back ? this.knifeMix(B.end, B.back, t * t * (3 - 2 * t)) : B.end;
    },

    // ---------- РАЗРЕЗАЛ ----------
    // add — сколько ломтиков (дробь — надрез глубже).
    knifeHit(o, l, add) {
        const c = o.cut, was = c.hits, n = this.kn, W = this.cutWay;
        c.hits = Math.min(c.need, was + add);
        if (Math.abs(c.hits - Math.round(c.hits)) < 1e-6) c.hits = Math.round(c.hits);
        c.n++;
        n.heat = Math.min(1, n.heat + 0.12 / W.turns + 0.03);
        this.cutOne(o, c.hits, was);
        // Больше одного реза за движение — каждый со своим росчерком: иначе
        // не видно, что отошли сразу два.
        if (W.all || (add > 1 && l.xs.length > 1)) l.xs.forEach(x => this.knifeFlash(x, l.y, W.all ? 1 : 0.7));
        this.knifeThud(o, l);
        const open = this.knifeOpen().length;
        this.chops = this.onBoard.reduce((a, q) => a + Math.floor(q.cut.hits), 0);
        this.hint.kick();
        // Последний удар: ввод отобран сразу, а нож ещё сгребает нарезанное
        // в горки (cutFinale, п. 2.7) и только потом ложится на стол.
        if (!open) {
            this.locked = true;
            this.drag = null;
            n.queue = 0;
            setTimeout(() => this.cutFinale(), 320);
        }
    },

    // Отдача: доска проседает, продукт сплющивается под лезвием, от
    // тяжёлого орудия подпрыгивает всё, что лежит, и вздрагивает кухня.
    knifeThud(o, l) {
        const K = this.knifeKind, p = K.punch, H = typeof Haptics !== 'undefined' ? Haptics : null;
        const go = (n, F, ms) => { if (n && n.animate) n.animate(F.map(t => ({ transform: t })), { duration: ms, easing: 'ease-out' }); };
        go(this.el('kt-board-body'), ['translate(0px, 0px)', `translate(0px, ${(2.5 + 8 * p).toFixed(1)}px)`, 'translate(0px, 0px)'], 130 + 60 * p);
        go(o.cut.body, ['scale(1, 1)', `scale(1.03, ${(0.95 - 0.08 * p).toFixed(2)})`, 'scale(1, 1)'], 150);
        if (p > 0.7 && o === (this.kn.beat || {}).o) {
            this.onBoard.forEach(q => { if (q !== o) [q.cut.body, q.cut.bits].forEach(n => go(n, ['translate(0px, 0px)', `translate(0px, ${-9 * p}px)`, 'translate(0px, 0px)'], 240)); });
            this.iceShake(1.5, 4 * p);
            this.cutSpray(o, null, Math.round(8 + 8 * p));
        } else if (this.kn.heat > 0.6) this.cutSpray(o, null, 3);
        if (H) H.impact(p > 0.7 ? 'heavy' : l.end > 1 ? 'soft' : K.move === 'slash' ? 'rigid' : this.chops * 2 < this.CHOPS_TOTAL ? 'medium' : 'light');
    },

    // След лезвия в воздухе: три полосы между соседними положениями кромки,
    // чем старше, тем прозрачнее. Одной сплошной фигурой след выходил
    // угловатым листом стекла, а не движением.
    knifeSwish(n, dt) {
        const w = this.el('kt-knife-swish');
        if (!w) return;
        const wipe = () => { if (w.firstElementChild) w.innerHTML = ''; };
        if (!n) { wipe(); if (this.kn) this.kn.trail = []; return; }
        const T = n.trail, b = this._edge, a = T.length ? T[T.length - 1].e : b;
        const v = Math.max(...[0, 1].map(i => Math.hypot(b[i][0] - a[i][0], b[i][1] - a[i][1]))) / dt;
        T.push({ e: b, op: Math.max(0, Math.min(0.4, (v - 900) / 4500)) });
        if (T.length > 4) T.shift();
        const pt = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1), k = [0.25, 0.55, 1];
        let html = '';
        for (let i = 1; i < T.length; i++) {
            const op = T[i].op * k[i - 1 + 4 - T.length], p = T[i - 1].e, q = T[i].e;
            if (op > 0.02) html += `<path d="M${pt(p[0])}L${pt(q[0])}L${pt(q[1])}L${pt(p[1])}Z" opacity="${op.toFixed(2)}"/>`;
        }
        if (html) w.innerHTML = html; else wipe();
    },
    // Росчерк реза: светлая линия вдоль лезвия вспыхивает и гаснет.
    knifeFlash(x, y, k) {
        const L = this.knifeTurn(1).L, g = document.createElementNS('http://www.w3.org/2000/svg', 'path'), r = 105 * (k || 1);
        const X = L[0] * r, Y = L[1] * r;
        g.setAttribute('d', `M${-X} ${-Y} Q5 -5 ${X} ${Y} Q-5 5 ${-X} ${-Y}Z`);
        g.setAttribute('fill', PALETTE.kitchenScene.knife.bladeHi);
        g.setAttribute('pointer-events', 'none');
        const h = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        h.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - 16).toFixed(1)})`);
        h.appendChild(g);
        this.fgEl.appendChild(h);
        if (g.animate) g.animate([{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'scale(1.1)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.2)' }], { duration: 260, easing: 'ease-out', fill: 'both' });
        setTimeout(() => h.remove(), 270);
    },

    // ---------- ОТРАБОТАЛ ----------
    // Сам ложится на стол рядом с доской, и этап уходит дальше (chopLeave).
    // Ввод отобран до самой раковины — иначе игрок продолжает возить
    // пальцем по уже нарезанному.
    // still — уже лежит на месте (пила после разгрома), лететь некуда.
    parkKnife(still) {
        const knife = this.el('kt-knife'), R = KITCHEN_ART.FG.knifeRest;
        this.knifeGrab();
        this.locked = true;
        this.drag = null;
        knife.classList.add('kt-done');
        knife.setAttribute('pointer-events', 'none');
        // Лежит плашмя: он больше не инструмент, а предмет на столе.
        const rest = this.knifeFlat(R.x, R.y + (this.knifeKind.low || 0), 8, -0.6);
        this.knifeFly(rest, 480, { lift: still ? 0 : 18 });
        clearTimeout(this._leaveT);
        this._leaveT = setTimeout(() => {
            if (this.kn) { this.kn.fly = null; this.kn.q = rest; this.poseKnife(rest); }
            this.chopLeave();
        }, 520);
    }
});
