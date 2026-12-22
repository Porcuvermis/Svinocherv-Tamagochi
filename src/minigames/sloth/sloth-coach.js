// ================= ЛЕНЬ: ПОДСКАЗКА ЖЕСТА =================
// Продолжение SlothMinigame: призрачная рука показывает, КАКОЕ движение
// ждёт инструмент, — направление и размах. Рисунок — garden-coach.js.
//
// ---------- ЗАЧЕМ ----------
// Игроки, которым давали сад, либо тыкали в лопату, либо возили пальцем в
// случайные стороны: инструмент стоял и ждал, а чего — не говорил. Счёт же
// строгий (sloth-work.js, strokeMove): нужна ОДНА ось и пробег не меньше
// cfg.min до разворота. Подсказка показывает ровно это:
//   • дорожка по нужной оси, отметки на концах — размах (с запасом над
//     cfg.min, чтобы повторённое движение точно засчиталось), наконечники —
//     направление; в одну сторону (рывок урожая) — бегущие шевроны;
//   • рука-призрак касается (круг от кончика), ведёт по дорожке туда-
//     обратно, за ней след; отпускает;
//   • НАСТОЯЩИЙ инструмент ходит в такт руке — та же поза, что от пальца
//     (копия работы с подставной фазой; сама работа не трогается, ничего
//     не засчитывается, частиц и отдачи нет). Видно и движение, и что оно
//     делает. У урожая так же тянется растение; у лейки — удержание с
//     набегающей дугой.
//
// ---------- КОГДА ----------
// Почти сразу, как инструмент встал (четверть секунды; опытному — чуть
// позже, опыт считает Backend по удачным действиям, gardenLearned). После
// касания без засчитанного движения — тут же. После частичной работы — при
// короткой паузе. Гаснет подсказка только от засчитанного движения: значит,
// понял. Показ повторяется — сначала чаще, потом реже.
//
// Было иначе, и это не работало: первый показ ждал секунды (новичку 0,35 с,
// но уже со второго раза — 1,3 и 5,5 с), а ЛЮБОЕ касание гасило показ и
// заново заводило ожидание. Никто столько не ждёт: человек начинает тыкать
// по экрану, каждый тычок сбрасывал таймер, и подсказка не появлялась
// вовсе — он так и тыкал. Теперь касание таймер не трогает, а идущий показ
// не гасит: пока палец на экране, рука-призрак продолжает показывать, только
// инструмент не водит (им водит палец).
Object.assign(SlothMinigame, {
    COACH: {
        amp: 1.3,             // показанный размах — доля cfg.min (запас на неточность)
        ampPull: 1.15,        // то же у рывка
        appear: 240, press: 150, run: 440, dwell: 90, runs: 4, release: 220,
        pull: 620, top: 200, hold: 1500,
        gap: 600, gapLong: 1800, longAfter: 3,     // пауза между показами, со скольких — длинная
        // Задержки показа по опыту: [ни разу, один раз, два и больше].
        start: [250, 300, 450],
        miss: [150, 150, 200],
        idle: [900, 1100, 1600]
    },

    // Взвести показ. why — start / miss / idle. Уже взведённый или идущий
    // показ НЕ откладывается (keep): тычки по экрану не должны отодвигать
    // подсказку — тем, кто тычет, она нужнее всех.
    coachArm(why, keep) {
        const w = this.work;
        if (!w) return;
        if (keep && (this.coachTimer || this.coach)) return;
        clearTimeout(this.coachTimer);
        const n = Math.min(2, Backend.gardenLearned ? Backend.gardenLearned(w.action) : 0);
        const C = this.COACH, list = why === 'miss' ? C.miss : why === 'idle' ? C.idle : C.start;
        this.coachArmDone = w.done;
        this.coachTimer = setTimeout(() => this.coachStart(), list[n]);
    },

    // Палец лёг. Показ не гаснет и таймер не сбрасывается; инструмент
    // возвращается пальцу — рука-призрак его больше не водит.
    coachTouch() {
        this.coachDown = true;
        this.coachT = { w: this.work, done0: this.work ? this.work.done : 0 };
        const c = this.coach;
        if (c && this.work === c.w && c.plan.kind !== 'hold') {
            this.renderWork();
            if (c.w.action === 'harvest') this.harvestApply(c.w);
        }
    },

    // Палец поднят: показ идёт — пусть идёт; нет — взвести. Касание без
    // засчитанного движения — промах: показать тут же, и уже взведённое не
    // откладывать. Касание с работой — пауза считается от отпускания.
    coachUntouch() {
        const t = this.coachT, w = this.work;
        this.coachT = null;
        this.coachDown = false;
        if (!w || this.coach) return;
        const miss = !t || t.w !== w || w.done === t.done0;
        if (miss) this.coachArm('miss', true);
        else this.coachArm('idle');
    },

    coachStop() {
        clearTimeout(this.coachTimer);
        this.coachTimer = 0;
        const c = this.coach;
        if (!c) return;
        this.coach = null;
        if (c.raf) cancelAnimationFrame(c.raf);
        const L = this.coachLayer(false);
        if (L) L.innerHTML = '';
        // Инструмент — в настоящую позу; у урожая растение — на место.
        if (this.work === c.w) {
            this.renderWork();
            if (c.w.action === 'harvest') this.harvestApply(c.w);
        }
    },

    coachLayer(make) {
        const host = document.getElementById('gd-work');
        if (!host) return null;
        let L = host.querySelector('.gd-work-hint');
        if (!L && make !== false) {
            L = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            L.setAttribute('class', 'gd-work-hint');
            // Касания идут сквозь подсказку: она поверх грядки, а палец
            // должен попадать в инструмент и значки под ней.
            L.setAttribute('pointer-events', 'none');
            host.appendChild(L);
        }
        return L;
    },

    // Где и какой жест. Координаты — грядки (слой сдвинут на bedX).
    coachPlan(w) {
        const G = GARDEN_ART, S = G.SOIL_Y, C = this.COACH, cfg = w.cfg || {};
        if (w.action === 'water') return { kind: 'hold', a: { x: 4, y: S - 62 } };
        if (cfg.dir) {
            // Рывок вверх: дорожка сбоку от кулака, от него и выше.
            const A = cfg.min * C.ampPull, x = 40, y0 = S - 36;
            return { kind: 'pull', a: { x, y: y0 }, b: { x, y: y0 - A }, axis: 'y' };
        }
        const A = cfg.min * C.amp;
        if (cfg.axis === 'y') {
            // Вверх-вниз (лопата, грабли): дорожка справа от инструмента, на
            // высоте черенка; начинают сверху — первым ходом вниз, в землю.
            const x = (w.action === 'weed' ? (w.rx || 0) : 0) + 50, top = S - (w.action === 'weed' ? 92 : 110);
            return { kind: 'swipe', a: { x, y: top }, b: { x, y: top + A }, axis: 'y', from: 0 };
        }
        // Влево-вправо (прикоп, удобрение, завал): дорожка по переднему
        // борту короба, под перчаткой, — рука не закрывает инструмент, и
        // это всё ещё зона работы (bedUnder, tall). Прикоп и удобрение
        // начинают справа (первое естественное движение — влево: к лунке, в
        // какашку), завал — слева.
        const cx = w.action === 'sow' ? (G.SOW.x0 + G.SOW.x1) / 2 : w.action === 'fertilize' ? G.DUNG.x : (w.gx || 0);
        const y = S + 14;
        return { kind: 'swipe', a: { x: cx - A / 2, y }, b: { x: cx + A / 2, y }, axis: 'x',
                 from: (w.action === 'sow' || w.action === 'fertilize') ? 1 : 0 };
    },

    // Раскадровка одного показа: отрезки по времени.
    coachSegs(plan) {
        const C = this.COACH, P = [plan.a, plan.b], s = [];
        const p0 = plan.kind === 'swipe' ? P[plan.from] : plan.a;
        s.push({ k: 'appear', ms: C.appear, at: p0 }, { k: 'press', ms: C.press, at: p0 });
        if (plan.kind === 'swipe') {
            let cur = plan.from;
            for (let r = 0; r < C.runs; r++) {
                s.push({ k: 'run', ms: C.run, from: P[cur], to: P[1 - cur] }, { k: 'dwell', ms: C.dwell, at: P[1 - cur] });
                cur = 1 - cur;
            }
            s.push({ k: 'release', ms: C.release, at: P[cur] });
        } else if (plan.kind === 'pull') {
            s.push({ k: 'run', ms: C.pull, from: plan.a, to: plan.b, ease: 'in' }, { k: 'dwell', ms: C.top, at: plan.b },
                   { k: 'release', ms: C.release + 140, at: plan.b, spring: true });
        } else {
            s.push({ k: 'hold', ms: C.hold, at: p0 }, { k: 'release', ms: C.release, at: p0 });
        }
        return s;
    },

    coachStart() {
        this.coachTimer = 0;
        const w = this.work;
        if (!w || this.locked || this.sackOpen || w.i !== this.bed || this.coach) return;
        // Пока ждали, работа пошла (засчитываются движения) или льётся
        // вода — человек делает, а не завис: отложить до паузы.
        if (w.done !== this.coachArmDone || (w.action === 'water' && w.holding)) { this.coachArm('idle'); return; }
        const plan = this.coachPlan(w);
        const segs = this.coachSegs(plan);
        this.coach = { w, plan, segs, total: segs.reduce((a, s) => a + s.ms, 0), t0: performance.now(), cycles: 0,
                       gap: this.COACH.gap, phase0: w.phase == null ? 0.5 : w.phase, raf: 0, done0: w.done };
        const step = (now) => {
            const c = this.coach;
            if (!c) return;
            if (this.work !== c.w) { this.coachStop(); return; }
            // Засчитанное движение — понял: показ гаснет, следующий — после
            // паузы.
            if (c.w.done !== c.done0) { this.coachStop(); this.coachArm('idle'); return; }
            this.coachFrame(c, now);
            c.raf = requestAnimationFrame(step);
        };
        this.coach.raf = requestAnimationFrame(step);
    },

    coachFrame(c, now) {
        const C = this.COACH, w = c.w, plan = c.plan, G = GARDEN_ART;
        let t = now - c.t0;
        if (t >= c.total + c.gap) {
            c.t0 += c.total + c.gap;
            c.cycles++;
            c.gap = c.cycles >= C.longAfter ? C.gapLong : C.gap;
            t = now - c.t0;
        }
        const ease = (q) => q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        let seg = null, acc = 0;
        for (const s of c.segs) { if (t < acc + s.ms) { seg = s; break; } acc += s.ms; }
        const L = this.coachLayer();
        if (!L) return;
        L.setAttribute('transform', `translate(${G.bedX(w.i)} 0)`);
        if (!seg) {
            // Пауза между показами: пусто, инструмент в настоящей позе.
            if (c.shown) { L.innerHTML = ''; c.shown = false; if (!this.coachDown) { this.renderWork(); if (w.action === 'harvest') this.harvestApply(w); } }
            return;
        }
        const q = Math.max(0, Math.min(1, (t - acc) / seg.ms));
        let tip = seg.at || seg.from, press = 1, alpha = 1, hover = 0, from = null, dir = 0, holdQ = -1;
        if (seg.k === 'appear') { press = 0; alpha = q; hover = 1 - q; }
        else if (seg.k === 'press') { press = q; }
        else if (seg.k === 'run') {
            const e = seg.ease === 'in' ? q * q * (2 - q * 0.6) / 1.4 : ease(q);
            tip = { x: seg.from.x + (seg.to.x - seg.from.x) * e, y: seg.from.y + (seg.to.y - seg.from.y) * e };
            from = seg.from;
            const along = plan.axis === 'y' ? seg.to.y - seg.from.y : seg.to.x - seg.from.x;
            dir = along > 0 ? 1 : -1;
        } else if (seg.k === 'hold') { holdQ = q; }
        else if (seg.k === 'release') { press = 1 - q; alpha = 1 - q; hover = q; }
        // Круг касания — от начала нажатия.
        const pressAt = c.segs[0].ms;
        const rq = (t - pressAt) / 380;

        // ---- инструмент в такт руке ---- (пока палец на экране — им
        // водит палец, рука-призрак только показывает)
        if (plan.kind !== 'hold' && !this.coachDown) {
            const cfg = w.cfg, v = Object.assign({}, w);
            if (plan.kind === 'swipe') {
                const p0 = plan.axis === 'y' ? c.segs[0].at.y : c.segs[0].at.x;
                const pos = plan.axis === 'y' ? tip.y : tip.x;
                v.phase = Math.max(0, Math.min(1, c.phase0 + (pos - p0) / cfg.min));
                if (from) {
                    const run = Math.abs(pos - (plan.axis === 'y' ? from.y : from.x));
                    v.swing = Math.min(1, run / cfg.min) * dir;
                } else v.swing = 0;
                // Подъёмы и наклоны, которые в работе сглаживает палец
                // (sloth-beats.js), — по направлению хода.
                if (w.action === 'sow') { v.lift = dir > 0 ? 0.8 * Math.sin(Math.PI * q) : 0; v.lean = dir < 0 ? 16 : dir > 0 ? -8 : (w.lean == null ? 14 : w.lean); }
                if (w.action === 'weed') { v.lift = dir < 0 ? Math.min(1, q * 3) : 0; v.trail = null; }
                if (w.action === 'fertilize') v.lean = dir ? dir * 12 : 0;
            } else {
                const top = Math.max(0, Math.min(1, (plan.a.y - tip.y) / cfg.min));
                v.pull = seg.spring ? c.pullTop * Math.exp(-4 * q) * Math.cos(q * Math.PI * 2.2) * (1 - q) : (press > 0.5 ? top : 0);
                if (!seg.spring) c.pullTop = v.pull;
                this.harvestApply(v);
            }
            const inner = (this.workLayers() || {}).act;
            const box = inner && inner.querySelector('.gd-work-in');
            if (box) box.innerHTML = G.workTool(w.action, v.swing || 0, w.done / w.need, v);
        }

        // ---- рука, дорожка, след ----
        const out = [];
        if (plan.kind !== 'hold') out.push(G.coachTrack(plan.a, plan.b, plan.kind === 'swipe', dir, t));
        if (from) out.push(G.coachComet(from, tip));
        if (holdQ >= 0) out.push(G.coachHold(tip.x, tip.y, holdQ));
        out.push(G.coachRipple(tip.x, tip.y, rq), G.coachDot(tip.x, tip.y, press));
        out.push(`<g transform="translate(${(tip.x + hover * 7).toFixed(1)} ${(tip.y - hover * 9).toFixed(1)})">${G.ghostHand(press)}</g>`);
        L.innerHTML = `<g opacity="${(0.94 * alpha).toFixed(2)}">${out.join('')}</g>`;
        c.shown = true;
    }
});
