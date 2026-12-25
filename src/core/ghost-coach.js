// ================= ПОДСКАЗКА ЖЕСТА: МЕХАНИКА ПОКАЗА =================
// Готовая подсказка для любой мини-игры: когда показать руку, когда
// погасить, где нарисовать. Рисунок и часы — ghost-hand.js. Живой пример —
// кухня (gluttony-coach.js). Сад старше и ведёт показ сам (sloth-coach.js):
// у него рука стоит внутри сцены, на грядке, — но рисунок и правила те же.
//
// ---------- КАК ВЗЯТЬ В НОВУЮ ИГРУ ----------
//   this.hint = GhostCoach.make({
//       sin: 'envy',              опыт жестов копится здесь (Backend)
//       svg: el,                  svg сцены 390×844: в его точках цели
//       key: () => 'swap',        какой сейчас шаг; '' — делать нечего
//       mark: () => String(n),    что сделано: сменилось — засчитано
//       busy: () => false,        показывать рано (едет камера, полёт…)
//       plan: c => c.tap(p),      жест шага c.key; не вызвал — показа нет
//       real: (c, s) => {}        необязательно: настоящее в такт руке
//   });
// и звать: hint.kick() — на сцене что-то сменилось; hint.touch() —
// палец лёг; hint.untouch() — поднят, ПОСЛЕ разбора жеста; hint.moved() —
// цель уехала; hint.reset() — игра закрыта или начата заново.
//
// Жесты: c.tap(p), c.hold(p), c.swipe(a, b), c.carry(a, b, {bow, over}),
// c.ring(o, rx, ry, a0). Точки — в единицах svg сцены. c.thing — призрачная
// копия того, что несут: { html, pad, at(p, u, s) → {x, y, s, a} }. Именно
// копия: уехавший с места предмет игрок ловил бы там, где его уже нет.
//
// ---------- КОГДА ----------
// Почти сразу, как шаг начался; после касания мимо дела — тут же; начал и
// остановился — через секунду. Касание НЕ откладывает и НЕ гасит показ:
// тот, кто тычет по экрану, — как раз растерявшийся, и раньше его тычки
// заводили ожидание заново, а подсказки он не видел вовсе (урок сада).
// Гасит только сделанное (mark).
//
// Рисуется на СВОЁМ маленьком svg рядом со сценой, а не внутри неё:
// перерисовка каждый кадр не трогает сцену (ловушка 37), а рамка его — по
// размеру жеста, без слоя во весь экран.
const GhostCoach = {
    // Сверх общих часов (GhostHand.T).
    T: { carry: 760, over: 1300, turn: 900, turns: 2, tap: 110, lift: 230 },

    make(o) { return Object.assign(Object.create(this.proto), { o, T: Object.assign({}, GhostHand.T, this.T), show: null, timer: 0, step: '', down: false }); },

    // ================= ЖЕСТЫ =================
    // Точки приходят в единицах сцены, рисунок руки — в своих (в K раз
    // мельче): рука на экране одна и та же во всех играх.
    gestures: {
        unit(p) { return { x: p.x / GhostHand.K, y: p.y / GhostHand.K }; },
        set(path, mode, mid) { this.path = path; this.mode = mode; this.mid = mid; },
        tap(p) {
            const T = this.T, q = this.unit(p);
            this.set(GhostHand.line(q, q), null, [{ k: 'dwell', ms: T.tap, u: 0 }, { k: 'lift', ms: T.lift, u: 0 }, { k: 'press', ms: T.press, u: 0 }, { k: 'dwell', ms: T.tap, u: 0 }]);
        },
        hold(p) { const q = this.unit(p); this.set(GhostHand.line(q, q), null, [{ k: 'hold', ms: this.T.hold, u: 0 }]); },
        // Туда-обратно; начинают с a.
        swipe(a, b) {
            const T = this.T, s = [];
            for (let i = 0, u = 0; i < T.runs; i++, u = 1 - u) s.push({ k: 'run', ms: T.run, from: u, to: 1 - u }, { k: 'dwell', ms: T.dwell, u: 1 - u });
            this.set(GhostHand.line(this.unit(a), this.unit(b)), 'both', s);
        },
        // Перенести; over — донёс и держит (сколько, мс).
        carry(a, b, o) {
            const T = this.T, p = o || {};
            this.set(GhostHand.arc(this.unit(a), this.unit(b), (p.bow || 0) / GhostHand.K), 'one',
                [{ k: 'run', ms: T.carry, from: 0, to: 1 }, p.over ? { k: 'hold', ms: p.over, u: 1 } : { k: 'dwell', ms: T.top, u: 1 }]);
        },
        ring(c, rx, ry, a0) {
            const T = this.T, K = GhostHand.K;
            this.set(GhostHand.ring(this.unit(c), rx / K, ry / K, a0 || 0), 'ring', [{ k: 'run', ms: T.turn * T.turns, from: 0, to: T.turns, ease: 'flat' }]);
        },
        // Где сейчас палец, в единицах сцены.
        at(u) { const p = this.path.at(u), K = GhostHand.K; return { x: p.x * K, y: p.y * K }; }
    },

    proto: {
        // Что-то на сцене сменилось. Сменился шаг — показ с начала, а
        // пройденный идёт в опыт (o.done — точно ли пройден); тот же шаг —
        // уже взведённое и идущее не трогается: сделанное заметит сам показ.
        kick() {
            const o = this.o, key = o.key(), was = this.step;
            if (key !== was) {
                if (was && (!o.done || o.done(was, key))) Backend.gestureLearn(o.sin, was);
                this.step = key;
                this.stop();
                if (key) this.arm('start');
            } else if (key && !this.show && !this.timer) this.arm('idle');
        },
        // Недоделанный шаг — не опыт.
        reset() { this.stop(); this.step = ''; this.down = false; },
        moved() { if (this.show) { this.stop(); this.arm('start'); } },

        // why — start, miss, idle (GhostHand.T). keep — уже взведённое не
        // откладывать. o.calm[шаг] — свои задержки там, где игрок выбирает,
        // а не повторяет движение.
        arm(why, keep) {
            const o = this.o, key = o.key();
            if (!key || (keep && (this.timer || this.show))) return;
            clearTimeout(this.timer);
            const n = Math.min(2, Backend.gestureLearned(o.sin, key)), calm = (o.calm || {})[key] || {};
            this.armMark = o.mark();
            this.armKey = key;
            this.timer = setTimeout(() => this.start(), (calm[why] || this.T[why])[n]);
        },

        // Палец лёг: показ идёт дальше, но настоящее рука-призрак больше не
        // водит — им водит палец.
        touch() {
            this.down = true;
            this.touchMark = this.o.mark();
            this.touchKey = this.o.key();
            if (this.show) this.real(this.show, null);
        },
        untouch() {
            if (!this.down) return;
            this.down = false;
            if (this.show) return;
            // Шаг сменился, пока палец лежал, — его показ уже взведён.
            if (this.timer && this.armKey !== this.touchKey) return;
            // Взведённое, пока предмет был в руке, ждало бы дважды — заново.
            const was = this.touchMark;
            if (this.o.mark() === was) this.arm('miss', this.armMark === was); else this.arm('idle');
        },

        stop() {
            clearTimeout(this.timer);
            this.timer = 0;
            const c = this.show;
            if (!c) return;
            this.show = null;
            cancelAnimationFrame(c.raf);
            this.real(c, null);
            this.el.style.display = 'none';
            this.el.innerHTML = '';
        },

        start() {
            const o = this.o;
            this.timer = 0;
            const key = o.key();
            if (!key || this.show) return;
            if (o.busy && o.busy()) { this.timer = setTimeout(() => this.start(), 120); return; }
            // Пока ждали, дело пошло — человек делает, а не завис.
            if (o.mark() !== this.armMark) { this.arm('idle'); return; }
            const c = Object.assign(Object.create(GhostCoach.gestures), { key, T: this.T, t0: performance.now(), cycles: 0, gap: this.T.gap, mark: o.mark(), raf: 0 });
            if (!this.plan(c)) return;
            this.show = c;
            const step = now => {
                if (this.show !== c) return;
                if (o.mark() !== c.mark) { this.stop(); this.arm('idle'); return; }
                this.frame(c, now);
                c.raf = requestAnimationFrame(step);
            };
            c.raf = requestAnimationFrame(step);
        },

        plan(c) {
            const T = this.T;
            c.path = c.thing = null;
            this.o.plan(c);
            if (!c.path) return false;
            const z = c.mid[c.mid.length - 1];
            c.segs = [{ k: 'appear', ms: T.appear, u: 0 }, { k: 'press', ms: T.press, u: 0 }, ...c.mid, { k: 'release', ms: T.release, u: z.to != null ? z.to : z.u }];
            c.total = GhostHand.total(c.segs);
            this.fit(c);
            return true;
        },

        // Рамка слоя: весь путь, рука при нём и копия в руке. Слой живёт
        // рядом со сценой, внутри окна: рамка окна ужимает его css-
        // масштабом, и снаружи подсказка вставала бы мимо цели.
        fit(c) {
            const K = GhostHand.K, svg = this.o.svg, host = svg.parentNode, pts = [];
            for (let i = 0; i <= 20; i++) pts.push(c.path.at(i / 20));
            const X = pts.map(p => p.x), Y = pts.map(p => p.y), pad = (c.thing ? c.thing.pad || 0 : 0) / K;
            const b = { x: Math.min(...X) - 34 - pad, y: Math.min(...Y) - 34 - pad, X: Math.max(...X) + 58 + pad, Y: Math.max(...Y) + 74 + pad };
            let L = this.el;
            if (!L) {
                L = this.el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                L.setAttribute('class', 'ghost-coach');
                if (this.o.z != null) L.style.zIndex = this.o.z;
                host.appendChild(L);
            }
            const p = SvgSpace.toLocal(svg, b.x * K, b.y * K, host), q = SvgSpace.toLocal(svg, b.X * K, b.Y * K, host);
            L.setAttribute('viewBox', [b.x, b.y, b.X - b.x, b.Y - b.y].map(v => v.toFixed(1)).join(' '));
            Object.assign(L.style, { left: p.x.toFixed(1) + 'px', top: p.y.toFixed(1) + 'px', width: (q.x - p.x).toFixed(1) + 'px', height: (q.y - p.y).toFixed(1) + 'px', display: '' });
            // Копия ставится один раз, дальше двигается; рука — каждый кадр.
            L.innerHTML = `<g opacity="0">${c.thing ? c.thing.html : ''}</g><g></g>`;
            c.thingEl = L.firstChild; c.handEl = L.lastChild;
        },

        frame(c, now) {
            const n = c.cycles, t = GhostHand.beat(c, now);
            // Новый круг — цель могла сдвинуться.
            if (c.cycles !== n && !this.plan(c)) { this.stop(); return; }
            const s = GhostHand.at(c.segs, t);
            if (!s) {
                if (!c.shown) return;
                c.shown = false;
                c.handEl.innerHTML = '';
                c.thingEl.setAttribute('opacity', 0);
                this.real(c, null);
                return;
            }
            c.shown = true;
            c.handEl.innerHTML = GhostHand.frame(s, c.path, c.mode, t, 'ghost-comet-' + this.o.sin, this.o.under);
            if (c.thing) {
                const K = GhostHand.K, q = c.thing.at(c.at(s.u), s.u, s);
                c.thingEl.setAttribute('transform', `translate(${(q.x / K).toFixed(1)} ${(q.y / K).toFixed(1)}) rotate(${(q.a || 0).toFixed(1)}) scale(${(q.s / K).toFixed(3)})`);
                c.thingEl.setAttribute('opacity', (0.72 * s.alpha * (s.seg.k === 'appear' ? 0 : s.press)).toFixed(2));
            }
            if (!this.down) this.real(c, s);
        },

        // s — что делает рука (GhostHand.at), null — вернуть как было.
        real(c, s) { if (this.o.real) this.o.real(c, s); }
    }
};

if (typeof window !== 'undefined') window.GhostCoach = GhostCoach;
