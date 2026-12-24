// ================= ЧРЕВОУГОДИЕ: ВАРКА И ПОМЕШИВАНИЕ =================
// План 35, п. 12. Продолжение GluttonyMinigame.
//
// Было: ложка — палка с овалом поверх кастрюли (виден весь черпак сквозь
// переднюю стенку), мешали качелями влево-вправо, ложка дёргалась на ±20°.
//
// Стало:
// * Ложка стоит В супе. Точка, где ручка входит в суп, лежит на видимой
//   части поверхности; всё ниже неё обрезано, колечко мениска прячет срез.
//   Ручка наклонена к середине — рука мешает над кастрюлей, черпак ходит
//   у стенок, — и клонится по ходу движения.
// * Мешают ПО КРУГУ: ложка идёт за пальцем по кругу внутри кастрюли (круг
//   в перспективе сплющен — камера смотрит сбоку). Качели влево-вправо тоже
//   работают: счёт — по пройденному пути, полкруга — одно помешивание.
// * Суп крутится вслед за ложкой с запаздыванием и сам затихает: куски
//   кружатся (внутренние быстрее), ложка их расталкивает, по поверхности
//   идут спирали воронки, за ложкой — круги.
// * Цвет супа с каждым помешиванием уходит к цвету того, что в нём сварено;
//   пар гуще.
// * Готово — ложку вынимают: черпак выходит из супа мокрым, с него капает,
//   и она уходит из кадра, а следом сама уходит кастрюля — к червю
//   (stirLeave).
//
// Вся живость — в цикле налива (pourTick → stirTick): один rAF на кастрюлю.
Object.assign(GluttonyMinigame, {
    SPOON_SUB: 30,          // погружено, единиц кастрюли (черпак и шейка)
    STIR_FOLLOW: 22,        // жёсткость ложки за пальцем, 1/с
    SWIRL_GAIN: 0.85,       // какую долю вращения ложки перенимает суп
    SWIRL_SPIN_UP: 0.35,    // за сколько секунд суп раскручивается
    SWIRL_FADE: 1.7,        // за сколько секунд затихает
    STIR_CHUNKS: 4,         // кусков в супе от каждой горки
    CHUNK_S: 0.36,          // масштаб куска на поверхности

    // Обод кастрюли рамкой (середина, полуоси) — координаты рисунка у плиты.
    stirRim() {
        if (this._rim) return this._rim;
        const R = KITCHEN_ROOM, P = R.POT, y = R.COUNTER.h + R.COUNTER.top + 0.004 + P.h, r = P.r * 0.93;
        const pp = (x, z) => R.projectRound(x, y, z, P.x, P.z);
        const c = pp(P.x, P.z), a = pp(P.x + r, P.z), f = pp(P.x, P.z + r), n = pp(P.x, P.z - r);
        return (this._rim = { x: c.x, y: (f.y + n.y) / 2, rx: a.x - c.x, ry: (n.y - f.y) / 2 });
    },

    // Круг, по которому ходит ложка. Камера заглядывает в кастрюлю сбоку:
    // ближнюю половину поверхности закрывает передняя стенка. Поэтому круг
    // лежит в ВИДИМОЙ полосе — между дальним краем супа и ближним краем
    // обода, — иначе ручка уходила бы «в стенку».
    stirGeo() {
        const level = this.potLevel(), key = level.toFixed(3);
        if (this._stirGeo && this._stirGeo.key === key) return this._stirGeo;
        const box = KITCHEN_ART.potSurfaceBox(level) || KITCHEN_ART.potSurfaceBox(0.5), rim = this.stirRim();
        const far = box.y - box.ry, near = rim.y + rim.ry;
        return (this._stirGeo = { key, box, rim, cx: box.x, cy: (far + near) / 2,
                                  ax: box.rx * 0.55, ay: Math.max(1.5, (near - far) / 2 * 0.55) });
    },

    // ---------- ВВОД ----------
    stirDown(e) {
        e.preventDefault();
        this.drag = { kind: 'stir' };
        this.stirTarget = null;
        this.stirMove(e);
        this.pourLoop();
    },

    // Палец → куда идёт ложка. По горизонтали круг ложки — во всю его
    // ширину, по вертикали — сплющен в разы, а палец водит кругом: его
    // вертикаль сжимается в круг ложки, а не ловит три единицы высоты.
    stirMove(e) {
        if (this.stirDone) return;
        const g = this.stirGeo(), q = KITCHEN_ART.sceneToPot(this.potAt || 'stove', this.toScene(e));
        let x = (q.x - g.cx) / g.ax, y = (q.y - g.cy) / (g.ax * 0.5);
        const len = Math.hypot(x, y);
        if (len > 1) { x /= len; y /= len; }
        const t = this.stirTarget;
        // Счёт — по пути пальца в круге: полкруга — одно помешивание. Путь
        // не урезается: быстрый мах приходит двумя-тремя событиями через весь
        // круг, и урезанный счёт его не засчитывал (больше диаметра за
        // событие и так не набрать).
        if (t) this.stirPath = (this.stirPath || 0) + Math.hypot(x - t.x, y - t.y);
        this.stirTarget = { x, y };
        const n = Math.min(this.STIR_SWINGS, Math.floor((this.stirPath || 0) / Math.PI));
        if (n > this.stirSwings) {
            this.stirSwings = n;
            this.soupTo = n / this.STIR_SWINGS;
            this.steamLevel(n >= this.STIR_SWINGS ? 3 : n * 2 >= this.STIR_SWINGS ? 2 : 1);
            if (typeof Haptics !== 'undefined') Haptics.tick();
            if (n >= this.STIR_SWINGS) this.stirFinish();
        }
    },

    // Размешано: палец больше ничего не ведёт, ложку вынимают.
    stirFinish() {
        this.stirDone = true;
        if (this.drag && this.drag.kind === 'stir') this.drag = null;
        const S = this.spoonState();
        S.anim = { kind: 'out', t: 0 };
        this.touched();
    },

    // Ложка ушла — дальше кухня идёт сама, как после нарезки (chopLeave,
    // игрок): раньше кастрюлю надо было утащить вниз, а выбирать там нечего.
    // Кастрюля приседает и уходит ВВЕРХ: оттуда её и вносят к червю.
    // Кадрами, а не css-переходом: svg-узел с атрибутом transform на айфоне
    // переходом не едет (ловушка 195).
    STIR_LEAVE: { dip: 150, down: 9, up: 380, rise: 420 },
    stirLeave() {
        const L = this.STIR_LEAVE, pot = this.el('kt-pot'), p = KITCHEN_ART.potPlace('stove'), t0 = performance.now();
        const run = this._potLeave = {};
        const here = ph => this._potLeave === run && this.phase === ph && this.screenElement.classList.contains('active');
        if (!here('potzoom')) return;
        pot.style.transition = 'none';
        if (typeof Haptics !== 'undefined') Haptics.impact('light');
        let gone = false;
        const step = () => {
            // Кухню закрыли или начали заново — кастрюлю уже поставили.
            if (!here(gone ? 'feed' : 'potzoom')) return;
            const t = performance.now() - t0, a = Math.min(1, t / L.dip), b = Math.max(0, Math.min(1, (t - L.dip) / L.up));
            this.moveTo(pot, { x: p.x, y: p.y + L.down * Math.sin(a * Math.PI / 2) * (1 - b) - L.rise * b * b }, 0, p.k);
            if (a >= 1 && !gone) { gone = true; this.goToFeed(); }
            if (b < 1) requestAnimationFrame(step); else pot.style.transition = '';
        };
        requestAnimationFrame(step);
    },

    // ---------- ЗАПУСК У ПЛИТЫ ----------
    // Кастрюля встала на огонь: куски всплывают, пар, ложка опускается.
    boilStart() {
        this.stirDone = false;
        this.stirPath = 0;
        this.swirl = { w: 0, a: 0 };
        this.soupT = 0; this.soupTo = 0; this._soupShown = 0;
        this.soupColors(0);
        this.steamLevel(1);
        this.buildChunks();
        this.pourLoop();
    },

    spoonState() {
        return this.spoon || (this.spoon = { n: { x: 0.35, y: -0.45 }, v: { x: 0, y: 0 }, sub: -24, anim: null, op: 0, tilt: 0 });
    },

    spoonIn() {
        const S = this.spoonState();
        S.n = { x: 0.35, y: -0.45 }; S.v = { x: 0, y: 0 }; S.sub = -24; S.op = 0; S.plop = false; S.gone = false;
        S.anim = { kind: 'in', t: 0 };
        this.el('kt-spoon').classList.add('on');
        this.pourLoop();
    },

    // ---------- ЦИКЛ ----------
    stirTick(dt, now) {
        const S = this.spoon, live = this.phase === 'potzoom';
        if (!live && !(S && S.anim)) return 0;
        const g = this.stirGeo();
        const sw = this.swirl || (this.swirl = { w: 0, a: 0 });
        if (S) this.spoonTick(S, g, dt, now, sw);
        // Суп: тянется за ложкой, пока ею мешают, и сам затихает.
        const stirring = this.drag && this.drag.kind === 'stir' && S;
        if (stirring) {
            const wt = (S.w || 0) * this.SWIRL_GAIN;
            sw.w += (wt - sw.w) * (1 - Math.exp(-dt / this.SWIRL_SPIN_UP));
        } else {
            sw.w *= Math.exp(-dt / this.SWIRL_FADE);
        }
        sw.a += sw.w * dt;
        this.swirlView(g, sw);
        this.chunksTick(g, sw, dt, now);
        // Цвет супа плывёт к новому, но перекрашивается ступеньками по 3 %:
        // перекраска заливки — перерисовка всей поверхности.
        if (Math.abs((this.soupTo || 0) - (this.soupT || 0)) > 0.004) {
            this.soupT += ((this.soupTo || 0) - this.soupT) * (1 - Math.exp(-dt / 0.5));
            if (Math.abs(this.soupT - (this._soupShown || 0)) > 0.03) { this._soupShown = this.soupT; this.soupColors(this.soupT); }
        }
        return 1;
    },

    // Ложка: куда идёт, насколько погружена, наклон.
    spoonTick(S, g, dt, now, sw) {
        if (S.gone) return;
        const A = S.anim;
        const stirring = this.drag && this.drag.kind === 'stir' && !this.stirDone;
        const n0 = { x: S.n.x, y: S.n.y };
        if (stirring && this.stirTarget) {
            // Пружина с затуханием: ложка в супе тяжёлая — догоняет палец
            // плавно и не перелетает.
            const k = this.STIR_FOLLOW, d = 2 * Math.sqrt(k) * 1.6;
            S.v.x += (k * k * 0.06 * (this.stirTarget.x - S.n.x) - d * S.v.x) * dt;
            S.v.y += (k * k * 0.06 * (this.stirTarget.y - S.n.y) - d * S.v.y) * dt;
        } else {
            // Брошенную ложку суп ещё немного несёт по кругу.
            const r = Math.hypot(S.n.x, S.n.y) || 1, w = sw.w * 0.25;
            S.v.x += ((-S.n.y / r) * w * r - S.v.x) * Math.min(1, dt * 3);
            S.v.y += ((S.n.x / r) * w * r - S.v.y) * Math.min(1, dt * 3);
        }
        S.n.x += S.v.x * dt; S.n.y += S.v.y * dt;
        const len = Math.hypot(S.n.x, S.n.y);
        if (len > 1) { S.n.x /= len; S.n.y /= len; }
        // Угловая скорость ложки вокруг середины — её перенимает суп.
        const a0 = Math.atan2(n0.y, n0.x), a1 = Math.atan2(S.n.y, S.n.x);
        let da = a1 - a0;
        if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        const rr = Math.min(1, len / 0.35);
        S.w = dt > 0 ? (S.w || 0) * 0.6 + (da / dt) * rr * 0.4 : 0;

        let E = { x: g.cx + S.n.x * g.ax, y: g.cy + S.n.y * g.ay }, extra = 0;
        if (A) {
            A.t += dt;
            if (A.kind === 'in') {
                // Ложку опускают в суп: быстро до поверхности, в супе — мягче.
                const T = 0.6, t = Math.min(1, A.t / T), e = 1 - Math.pow(1 - t, 3);
                S.sub = -24 + (this.SPOON_SUB + 24) * e;
                S.op = Math.min(1, A.t / 0.15);
                if (!S.plop && S.sub >= 0) { S.plop = true; this.spoonSplash(E, 1, 4); }
                if (t >= 1) S.anim = null;
            } else if (A.kind === 'out') {
                // Вынимают: черпак выходит мокрым, капает, ложка уходит.
                const up = 0.65, hold = 0.45, away = 0.5;
                if (A.t < up) {
                    const t = A.t / up, e = t * t * (3 - 2 * t);
                    S.sub = this.SPOON_SUB - (this.SPOON_SUB + 20) * e;
                    if (!A.e && S.sub < 0) { A.e = true; this.spoonSplash(E, 0.8, 2); }
                } else if (A.t < up + hold + away) {
                    S.sub = -20;
                    if (now - (A.drip || 0) > 140 && A.t < up + hold + 0.2) { A.drip = now; this.spoonDrip(E, S); }
                    if (A.t > up + hold) {
                        // Уходит вправо-вверх, к краю кадра, и гаснет только
                        // под конец: иначе вынутую ложку не успевали увидеть.
                        const t = (A.t - up - hold) / away, e = t * t;
                        E = { x: E.x + 90 * e, y: E.y - 36 * e };
                        extra = 30 * e;
                        S.op = Math.min(1, (1 - t) * 2.5);
                    }
                } else {
                    // Ушла совсем: цикл её больше не ставит — иначе он
                    // возвращал последнюю прозрачность, и в кадре висел
                    // призрак ложки.
                    S.anim = null; S.gone = true; S.op = 0;
                    this.setOpacity('kt-spoon', 0);
                    this.stirLeave();
                    return;
                }
            }
        }
        S.E = E;
        // Наклон: верх ручки — к середине кастрюли (рука над ней) и по ходу
        // движения (верх ведёт, черпак тянется в супе).
        const L = KitchenSpoonPaint.length() - this.SPOON_SUB;
        const vx = S.v.x * g.ax;
        S.tilt += (Math.max(-16, Math.min(16, vx * 0.09)) - S.tilt) * Math.min(1, dt * 10);
        const hx = -0.6 * (E.x - g.cx) + S.tilt + Math.sin(now / 640) * 0.9;
        const th = Math.atan2(hx, L) * 180 / Math.PI + extra;
        S.th = th;
        this.poseSpoon(E, th, S.sub, S.op);
        // За идущей ложкой — круги.
        const sp = Math.hypot(S.v.x, S.v.y);
        if (stirring && S.sub > 0 && sp > 1.4 && now - (S.wake || 0) > 150) {
            S.wake = now;
            const q = KITCHEN_ART.potToScene(this.potAt || 'stove', E);
            this.potRing(q.x, q.y, 0.55 + Math.min(0.4, sp * 0.08));
        }
    },

    poseSpoon(E, th, sub, op) {
        this.put('kt-spoon-pose', 'transform', `translate(${E.x.toFixed(1)} ${E.y.toFixed(1)})`);
        this.put('kt-spoon-rot', 'transform', `rotate(${th.toFixed(1)})`);
        this.put('kt-spoon-slide', 'transform', `translate(0 ${sub.toFixed(1)})`);
        // Мокрая полоса — от кончика до чуть выше поверхности, где была.
        const wet = Math.max(this.SPOON_SUB, sub) + 6;
        this.put('kt-spoon-wet', 'y', (-wet).toFixed(0));
        this.put('kt-spoon-wet', 'height', (wet + 4).toFixed(0));
        this.put('kt-spoon-men', 'opacity', sub > 0.5 ? '1' : '0');
        this.put('kt-spoon', 'opacity', op.toFixed(2));
    },

    // Шлепок ложки о суп: круг и пара капель.
    spoonSplash(E, s, drops) {
        this.sprayInit();
        const q = KITCHEN_ART.potToScene(this.potAt || 'stove', E), rnd = Math.random;
        this.potRing(q.x, q.y, s);
        for (let i = 0; i < drops; i++) {
            LiquidSpray.drop(this.potSpray, q.x + (rnd() - 0.5) * 2, q.y - 1, (rnd() - 0.5) * 70, -(40 + rnd() * 50),
                0.8 + rnd() * 0.6, q.y + (rnd() - 0.3) * 3, rnd() < 0.4);
        }
        if (typeof Haptics !== 'undefined') Haptics.tick();
    },

    // Капля с черпака вынутой ложки — падает в суп и даёт круг.
    // Кончик черпака — ноль рисунка: в кадре он на sub по оси ручки от
    // точки входа (выше неё, когда ложка вынута).
    spoonDrip(E, S) {
        this.sprayInit();
        const r = (S.th || 0) * Math.PI / 180, at = this.potAt || 'stove';
        const q = KITCHEN_ART.potToScene(at, { x: E.x - Math.sin(r) * S.sub, y: E.y + Math.cos(r) * S.sub + 0.5 });
        const s = KITCHEN_ART.potToScene(at, E);
        LiquidSpray.drop(this.potSpray, q.x + (Math.random() - 0.5) * 0.8, q.y, 0, 10, 0.8 + Math.random() * 0.4, s.y, true);
    },

    // ---------- ВОРОНКА ----------
    swirlView(g, sw) {
        const b = g.box, key = g.key;
        if (this._swirlKey !== key) {
            this._swirlKey = key;
            this.setAttr('kt-swirl', { transform: `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) scale(${b.rx.toFixed(2)} ${b.ry.toFixed(2)})` });
        }
        const w = Math.abs(sw.w), op = Math.min(1, w / 4.5);
        if (op < 0.01 && this._swirlOp < 0.01) return;
        // Через кадр, как и куски (в те кадры, где куски не двигаются).
        if (this._chunkFrame === 1) return;
        this._swirlOp = op;
        this.put('kt-swirl', 'opacity', op.toFixed(2));
        this.put('kt-swirl-rot', 'transform', `rotate(${(sw.a * 180 / Math.PI).toFixed(0)})`);
    },

    // Запись атрибута, только если он поменялся. Каждый кадр цикл ставит
    // ложку, куски, воронку; одинаковая запись всё равно заставляла
    // браузер пересчитывать и перерисовывать (замер — план 35, п. 3.12).
    // Сравнение — с самим атрибутом, а не с памятью: его пишут и другие
    // (setOpacity), и память врала бы.
    put(id, attr, v) {
        const n = typeof id === 'string' ? this.el(id) : id;
        if (n && n.getAttribute(attr) !== v) n.setAttribute(attr, v);
    },

    // ---------- КУСКИ В СУПЕ ----------
    buildChunks() {
        const host = this.el('kt-pot-chunks');
        if (!host) return;
        host.innerHTML = '';
        const rng = KitchenRoomPaint.rng(77 + this.inPot.length), list = [], now = performance.now();
        this.inPot.forEach((key, h) => {
            for (let i = 0; i < this.STIR_CHUNKS && list.length < 14; i++) {
                const el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                el.innerHTML = KitchenCutPaint.image('chunk', key, (i + h) % 3);
                el.setAttribute('opacity', '0');
                host.appendChild(el);
                list.push({ el, r: 0.2 + rng() * 0.7, a: rng() * 6.283, ph: rng() * 6.283,
                            rot: rng() * 360, s: this.CHUNK_S * (0.85 + rng() * 0.3),
                            at: now + 250 + list.length * 140 });
            }
        });
        this.chunks = list;
    },

    // Куски всплывают со дна, качаются на кипении, кружатся с супом:
    // ближе к середине быстрее (воронка). Ложка их расталкивает.
    chunksTick(g, sw, dt0, now) {
        let dt = dt0;
        const list = this.chunks;
        if (!list || !list.length) return;
        const b = g.box, S = this.spoon;
        const su = S && S.E && S.sub > 0 ? (S.E.x - b.x) / b.rx : 9, sv = S && S.E ? (S.E.y - b.y) / b.ry : 9;
        // Куски ставятся через кадр, по очереди половинами: движутся они
        // медленно, и глазу 30 раз в секунду хватает, а перерисовка
        // поверхности за кадр вдвое меньше (замер — план 35, п. 3.12).
        const half = (this._chunkFrame = ((this._chunkFrame || 0) + 1) % 2);
        for (let i = 0; i < list.length; i++) {
            const c = list[i], rise = Math.max(0, Math.min(1, (now - c.at) / 1100));
            if (rise <= 0) { c.t = now; continue; }
            const cdt = (now - (c.t || now)) / 1000;
            if (i % 2 !== half) continue;
            c.t = now;
            dt = cdt;
            c.a += sw.w * (1.2 - 0.6 * c.r) * dt;
            let u = Math.cos(c.a) * c.r, v = Math.sin(c.a) * c.r;
            const du = u - su, dv = v - sv, d = Math.hypot(du, dv);
            if (d < 0.24 && d > 0.001) {
                u += du / d * (0.24 - d) * 0.5; v += dv / d * (0.24 - d) * 0.5;
                c.r = Math.min(0.9, Math.hypot(u, v)); c.a = Math.atan2(v, u);
            }
            c.rot += (sw.w * 30 + Math.sin(now / 900 + c.ph) * 8) * dt;
            const bob = Math.sin(now / 210 + c.ph) * 0.55, e = 1 - Math.pow(1 - rise, 2);
            const x = b.x + u * b.rx, y = b.y + v * b.ry + bob + (1 - e) * 3;
            this.put(c.el, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${c.rot.toFixed(0)}) scale(${(c.s * (0.6 + 0.4 * e)).toFixed(2)})`);
            this.put(c.el, 'opacity', e.toFixed(2));
        }
    },

    // ---------- ЦВЕТ И ПАР ----------
    // Суп уходит к цвету сваренного: среднее по кускам, до 40 % тона.
    soupColors(t) {
        const L = KITCHEN_ART.liquid(this.liquid || 'broth'), M = KitchenRoomPaint;
        let tint = null;
        this.inPot.forEach((k, i) => { const c = KitchenCutPaint.side(k); tint = tint ? M.mix(tint, c, 1 / (i + 1)) : c; });
        const a = tint ? 0.4 * t : 0;
        const C = { hi: a ? M.mix(L.hi, tint, a * 0.55) : L.hi, mid: a ? M.mix(L[500], tint, a) : L[500], lo: a ? M.mix(L.lo, tint, a * 0.8) : L.lo };
        const g = this.el('kt-fill-g');
        if (g) {
            const st = g.querySelectorAll('stop');
            st[0].setAttribute('stop-color', C.hi); st[1].setAttribute('stop-color', C.mid); st[2].setAttribute('stop-color', C.lo);
        }
        this.setAttr('kt-pot-men', { stroke: C.hi });
        this.setAttr('kt-pot-glint', { fill: C.hi });
        this.setAttr('kt-spoon-men', { fill: C.mid, stroke: C.hi });
        const wg = this.el('kt-spoon-wet-g');
        if (wg) wg.querySelectorAll('stop').forEach(s => s.setAttribute('stop-color', C.lo));
        this.sprayInit();
        LiquidSpray.color(this.potSpray, C.hi);
        this.soupTint = C;
    },

    steamLevel(lv) {
        const el = this.el('kt-steam');
        if (!el) return;
        el.classList.remove('lv1', 'lv2', 'lv3');
        if (lv) el.classList.add('lv' + lv);
    },

    clearStir() {
        const host = this.el('kt-pot-chunks');
        if (host) host.innerHTML = '';
        this.chunks = [];
        this.spoon = null;
        this.stirTarget = null;
        this.stirPath = 0;
        this.stirDone = false;
        this.swirl = { w: 0, a: 0 };
        this._swirlOp = 0;
        this.setAttr('kt-swirl', { opacity: 0 });
        this.steamLevel(0);
    }
});
