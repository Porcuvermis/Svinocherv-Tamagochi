// ================= КУХНЯ: ВЫПЕЧКА ПОД ИГРОЙ =================
// Неподвижная кухня (KitchenRoomPaint) — холсты ПОД svg игры. В svg остаётся
// только живое: продукты, кастрюля, бутыли, доска, лейка крана, струя.
//
// ---------- КАМЕРА — ОДНИ ЧАСЫ ----------
// Холсты лежат в .kt-bg-cam, сцена svg — в группе #kt-cam; обе получают
// translate(t) scale(s), начало в нуле. Холст кадра стоит в КООРДИНАТАХ
// СЦЕНЫ (left/top/width/height — прямоугольник, который он показывает), так
// что камера двигает его, как любую вещь сцены.
// Переезд ведёт ОДИН цикл кадров (step): в каждом кадре одно и то же
// положение камеры ставится и узлу фона, и группе svg, — в один и тот же
// кадр экрана они и попадают.
// Раньше у каждого был свой css-переход с той же кривой. Совпадали только
// концы: переход узла фона идёт на видеокарте (на айфоне 120 кадров), а
// переход внутри svg — в основном потоке, своей частотой и с задержками на
// всякую работу. Бутыли на подоконнике «прилетали отдельно от камеры»,
// рывками (игрок, 12.2026; ловушка 192).
// Почему не положить svg сцены в узел фона, под одну трансформацию: тогда
// svg — отдельный слой видеокарты размером со всю кухню, и на наезде
// айфон растрирует его в крупном масштабе — десятки мегабайт, а кухня уже
// вылетала по памяти (ловушка 190). svg на весь экран при одних часах —
// тот же расход, что был.
//
// ---------- ПОЧЕМУ ПЕЧЁМ ДО ТРОГАНИЯ КАМЕРЫ ----------
// Испеки кадр после старта, и переезд на эти 20–50 мс замрёт. Поэтому сначала
// печь, потом трогать.
//
// ---------- ТРИ ХОЛСТА ВЫПЕЧКИ И ЖИВОЙ ----------
// base — общий вид, печётся при входе и лежит всегда: в середине переезда
//   между двумя крупными планами в кадр может попасть то, чего нет ни в
//   одном из них, и там без него была бы дыра.
// pair — крупные планы: текущий и следующий. Меньший прямоугольник — сверху:
//   при наезде новый кадр сразу чёткий (он ужат), при отъезде старый чёткий
//   закрывает свою часть, а новый проступает вокруг.
// live — двери холодильника: они двигаются, и перепекать ради них весь кадр
//   незачем. Холст ровно по размаху дверей, а не во весь экран.
const KitchenRoomLayer = {
    el: null,
    // Переезд камеры: длительность и кривая — здесь, одним источником. По
    // ним же кухня считает, когда предмет за краем кадра (GluttonyMinigame.
    // whileOut), и несёт кастрюлю (potCarry). Кривая с длинным выходом:
    // камера трогается охотно, а приезжает мягко.
    MOVE_MS: 620,
    CURVE: [0.32, 0.72, 0.2, 1],
    curveCss() { return 'cubic-bezier(' + this.CURVE.join(', ') + ')'; },
    // Доля пути камеры к моменту u (0…1).
    ease(u) {
        const [x1, y1, x2, y2] = this.CURVE, f = (a, b, m) => 3 * (1 - m) * (1 - m) * m * a + 3 * (1 - m) * m * m * b + m * m * m;
        let lo = 0, hi = 1;
        for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (f(x1, x2, m) < u) lo = m; else hi = m; }
        return f(y1, y2, (lo + hi) / 2);
    },
    DOOR_LAG: 60,          // верхняя дверь отстаёт от нижней, мс
    LAMP_AT: 0.3,          // лампа загорается, когда дверь открыта на столько
    door: 0,
    doorHi: 0,
    lamp: 0,

    // svgCam — группа сцены в svg игры: её камера ставится в том же кадре.
    mount(host, before, svgCam) {
        if (this.el || !host) return;
        const el = document.createElement('div');
        el.id = 'kt-bg';
        el.innerHTML = '<div class="kt-bg-fit"><div class="kt-bg-cam">' +
            '<canvas></canvas><canvas></canvas><canvas></canvas><canvas class="kt-bg-live"></canvas>' +
            '<div class="kt-bg-fx"></div></div></div>';
        host.insertBefore(el, before || host.firstChild);
        this.el = el;
        this.fitEl = el.firstChild;
        this.camEl = this.fitEl.firstChild;
        const cv = Array.from(el.querySelectorAll('canvas'));
        this.base = cv[0];
        this.pair = [cv[1], cv[2]];
        this.live = cv[3];
        this.pair.forEach(c => { c.style.display = 'none'; });
        this.live.style.display = 'none';
        if (typeof KitchenRoomFx !== 'undefined') KitchenRoomFx.mount(el.querySelector('.kt-bg-fx'));
        this.svgCam = svgCam || null;
        window.addEventListener('resize', () => { if (this.el && this.el.clientWidth) this.refit(); });
        document.addEventListener('visibilitychange', () => { if (!document.hidden) this.check(); });
    },

    // Внутренний ящик 390×844 вписывается в окно так же, как svg игры (slice).
    fit() {
        const W = this.el.clientWidth || 390, H = this.el.clientHeight || 844;
        const s = Math.max(W / 390, H / 844);
        this.fitEl.style.transform = `translate(${((W - 390 * s) / 2).toFixed(2)}px, ${((H - 844 * s) / 2).toFixed(2)}px) scale(${s.toFixed(5)})`;
        // Пиксели экрана на единицу стейджа — со всеми масштабами предков.
        const r = this.fitEl.getBoundingClientRect();
        // Не гуще двух точек на пиксель: фон — мягкая живопись, разницы с
        // тремя на глаз нет, а холст во весь экран на айфоне (3×) — 12 МБ
        // против 5, и таких до трёх. Кормёжка в конце вылетала по памяти:
        // экран моргал чёрным, пропадал фон, потом всё (план 23, разд. 0).
        const px = Math.min(2, Math.max(1, (r.width || 390) / 390 * (window.devicePixelRatio || 1)));
        const changed = Math.abs(px - (this.px || 0)) > 0.05;
        this.px = px;
        return changed;
    },

    // Окно поменяло размер — перепечь то, что видно.
    refit() {
        if (!this.fit()) return;
        this.bakeBase();
        if (this.cur && this.cur.name !== 'overview') {
            const c = this.pair.find(x => x.style.display !== 'none');
            if (c) this.bakeInto(c, this.cur.view, this.cur.name);
        }
        this.drawLive();
    },

    // ---------- ХОЛСТЫ ПРОПАЛИ ----------
    // Айфон, которому не хватило видеопамяти, перезапускает видеопроцесс: все
    // холсты страницы разом пустеют, а игра об этом не узнаёт — игрок остался
    // с дощечкой и кастрюлей на ровном коричневом (12.2026, ловушка 199).
    // Общий вид непрозрачен целиком: пустая точка посередине — значит, пропал.
    // Тогда всё печётся заново. Проверка — по приезде камеры, при возврате в
    // приложение и раз в CHECK_MS, пока холодильник живёт.
    CHECK_MS: 3000,
    check() {
        const c = this.base;
        if (!this.el || !c || !c.width || !c.view) return true;
        if (c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3]) return true;
        this.heal();
        return false;
    },
    heal() {
        const P = KitchenRoomPaint, W = typeof GluttonyMinigame !== 'undefined' && GluttonyMinigame.win;
        P._noise = null;
        if (P.fleshForget) P.fleshForget();
        if (typeof KitchenIcePaint !== 'undefined') KitchenIcePaint._coat = null;   // остальной иней — картинками, они целы
        this.bakeBase();
        if (this.keep && this.cur) this.bakeInto(this.keep, this.cur.view, this.cur.name);
        this.drawLive();
        if (W && W.ensureSkin) { W._rimScale = null; W.ensureSkin(); }
    },

    // Вход в кухню: общий вид печётся один раз.
    start(state) {
        this.state = state || {};
        this.fit();
        cancelAnimationFrame(this._raf);
        this.door = this.doorHi = this.lamp = 0;
        this._idle = false;
        this._lampT0 = null;
        this.jolt(0);
        if (typeof KitchenRoomFx !== 'undefined') KitchenRoomFx.clear();
        this.liveOn = false;
        this.live.style.display = 'none';
        this.pair.forEach(c => { c.style.display = 'none'; c.view = null; });
        this.base.style.display = '';
        this.bakeBase();
    },

    bakeBase() {
        const v = { x: 0, y: 0, w: KITCHEN_ROOM.W, h: KITCHEN_ROOM.H };
        this.bakeInto(this.base, v, 'overview');
    },

    // Камера (s, tx, ty) → прямоугольник сцены, который она показывает.
    viewOf(cam) {
        return { x: -cam.tx / cam.s, y: -cam.ty / cam.s, w: 390 / cam.s, h: 844 / cam.s };
    },

    place(c, v) {
        c.style.left = v.x.toFixed(2) + 'px';
        c.style.top = v.y.toFixed(2) + 'px';
        c.style.width = v.w.toFixed(2) + 'px';
        c.style.height = v.h.toFixed(2) + 'px';
    },

    // Двери в выпечке закрыты везде, кроме кадра холодильника: там они
    // живые и рисуются отдельным слоем.
    bakeInto(c, v, name) {
        const t0 = performance.now();
        c.width = Math.round(390 * this.px);
        c.height = Math.round(844 * this.px);
        KitchenRoomPaint.render(c, v, { game: true, doors: name !== 'fridge' });
        c.view = v;
        this.place(c, v);
        this.lastBakeMs = Math.round(performance.now() - t0);
    },

    // Переезд камеры. Вызывается ДО того, как svg получит новую трансформацию.
    go(name, cam, instant) {
        if (!this.el) return;
        // Общий вид нужен на весь переезд: в середине пути в кадр попадает
        // то, чего нет ни в одном крупном плане.
        this.base.style.display = '';
        const view = this.viewOf(cam);
        this.cur = { name, view };
        this._idle = false;
        if (name === 'overview') {
            this.toTop();
        } else {
            // Свободный холст — тот, что сейчас не показан; если показаны
            // оба (переезд в переезде), берём нижний.
            const shown = this.pair.filter(c => c.style.display !== 'none');
            const c = shown.length < 2 ? this.pair.find(x => x.style.display === 'none') : this.lower();
            this.bakeInto(c, view, name);
            c.style.display = '';
            const other = this.pair.find(x => x !== c);
            const onTop = !other.view || other.style.display === 'none' || view.w <= other.view.w;
            this.camEl.insertBefore(c, onTop ? this.live : other);
            this.keep = c;
        }
        if (name === 'fridge') this.liveAt(view);
        this.moving = !instant;
        cancelAnimationFrame(this._camRaf);
        // Едет с того места, где камера сейчас, — и посреди другого переезда.
        const from = this.camNow || cam;
        if (instant) { this.put(cam); this.settle(); return; }
        let t0 = null;
        const step = (now) => {
            if (t0 === null) t0 = now;
            const u = Math.min(1, (now - t0) / this.MOVE_MS), e = this.ease(u);
            this.put({ s: from.s + (cam.s - from.s) * e, tx: from.tx + (cam.tx - from.tx) * e, ty: from.ty + (cam.ty - from.ty) * e });
            if (u < 1) this._camRaf = requestAnimationFrame(step);
            // По приезде лишнее прячется: от него остаётся только расход памяти.
            else this.settle();
        };
        this._camRaf = requestAnimationFrame(step);
    },

    // Положение камеры — узлу фона и группе svg, одним вызовом.
    put(c) {
        this.camNow = c;
        this.camEl.style.transform = `translate(${c.tx.toFixed(2)}px, ${c.ty.toFixed(2)}px) scale(${c.s.toFixed(4)})`;
        if (this.svgCam) this.svgCam.setAttribute('transform', `translate(${c.tx.toFixed(2)} ${c.ty.toFixed(2)}) scale(${c.s.toFixed(4)})`);
    },

    lower() {
        const kids = Array.from(this.camEl.children);
        return kids.indexOf(this.pair[0]) < kids.indexOf(this.pair[1]) ? this.pair[0] : this.pair[1];
    },

    toTop() { this.keep = null; },
    settle() {
        this.moving = false;
        // Спрятанный холст память не отдаёт — только перестаёт рисоваться.
        // Ненужный крупный план — в ноль, следующий переезд его перепечёт.
        this.pair.forEach(c => {
            if (c !== this.keep) { c.style.display = 'none'; c.view = null; c.width = 0; c.height = 0; }
        });
        // Крупный план закрывает экран целиком — общий вид под ним только
        // занимает слой. Холст общего вида не трогаем: перепекать его на
        // каждом переезде дорого.
        if (this.keep) this.base.style.display = 'none';
        this.hideLive();
        this.check();
    },

    // Выход с кухни: холсты в ноль, чтобы фон кухни не держал память, пока
    // игрок в других играх. Вход (start) печёт общий вид заново.
    release() {
        if (!this.el) return;
        clearTimeout(this._t);
        cancelAnimationFrame(this._raf);
        cancelAnimationFrame(this._camRaf);
        this.moving = this._idle = false;
        [this.base, ...this.pair, this.live].forEach(c => { c.width = 0; c.height = 0; c.view = null; });
        this.pair.forEach(c => { c.style.display = 'none'; });
        this.live.style.display = 'none';
        this.liveOn = false;
        this.keep = null;
        if (KitchenRoomPaint.fleshForget) KitchenRoomPaint.fleshForget();
    },

    // Живой слой не нужен, когда двери закрыты, камера стоит и стоит не у
    // холодильника: закрытые двери уже есть в выпечке. Пока камера едет, он
    // нужен — под ним может оказаться кадр холодильника без дверей.
    hideLive() {
        // Живая дверь шевелится и открытой: у краёв проёма — черви,
        // мясо вокруг льда сжимается.
        if (!this.moving && KITCHEN_FRIDGES.at().idle && this.cur && this.cur.name === 'fridge') { this.idle(); return; }
        if (this.moving || this.door > 0 || (this.cur && this.cur.name === 'fridge')) return;
        if (KITCHEN_FRIDGES.at().idle && this.cur && this.cur.name === 'overview') { this.idle(); return; }
        this.liveOn = false;
        this.live.style.display = 'none';
    },

    // Дверь, которая живёт сама (KITCHEN_FRIDGES, idle): на общем виде живой
    // холст не прячется, а шевелится — 15 раз в секунду, больше червям не
    // нужно; холст там размером с сам холодильник, поэтому это дёшево. У
    // открытого холодильника рисуются только края клубка: кто ушёл за кость,
    // не считается. В остальных кадрах он спит.
    IDLE_MS: 66,
    idle() {
        if (this._idle) return;
        this._idle = true;
        // Номер захода: старый цикл, проспавший выключение и новый запуск,
        // иначе крутился бы вторым.
        const id = this._idleId = (this._idleId || 0) + 1;
        // Холст — по ТЕКУЩЕМУ кадру. После закрытия он оставался от крупного
        // плана — вшестеро больше, и клубок целиком в нём рисовался пятнадцать
        // раз в секунду: айфон не выдержал и сбросил все холсты.
        if (!this.liveOn || this.liveFor !== this.cur.view) this.liveAt(this.cur.view);
        let last = 0, seen = performance.now();
        const step = now => {
            if (!this._idle || this._idleId !== id || !this.el) return;
            if (now - last >= this.IDLE_MS - 4 && this.el.clientWidth) { last = now; this.drawLive(); }
            if (now - seen > this.CHECK_MS) { seen = now; this.check(); }
            requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    },

    // ---------- ДВЕРИ ----------
    // До какой x сцены дверь закрывает нутро: правее — видно, левее — за
    // дверью. Дверь на петлях слева (x0), открывается к камере. hi — верхняя
    // (морозилка). Продукты svg лежат поверх холста с дверями, и этой
    // границей их обрезают — дверь их открывает, а не они выскакивают.
    // У холодильника без дверей граница — просвет между червями (fridgeFront).
    doorCover(open, hi) {
        const R = KITCHEN_ROOM, F = R.FRIDGE, t = KitchenRoomPaint.FRIDGE_T;
        const th = open * Math.PI * KitchenRoomPaint.FRIDGE_OPEN, w = F.x1 - F.x0 + 0.06;
        const ys = hi ? [F.split, F.h] : [0, F.split];
        let m = -Infinity;
        [[0, t], [w, 0], [w, t]].forEach(([a, n]) => ys.forEach(y => {
            const q = R.project(F.x0 + a * Math.cos(th) + n * Math.sin(th), y, F.z0 - a * Math.sin(th) + n * Math.cos(th));
            m = Math.max(m, q.x);
        }));
        return m;
    },

    // Холст дверей — по размаху дверей (закрыты…открыты) в пределах кадра.
    liveAt(view) {
        const R = KITCHEN_ROOM, F = R.FRIDGE, t = KitchenRoomPaint.FRIDGE_T;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        const wave = KITCHEN_FRIDGES.at().wave;
        for (let i = 0; i <= (wave ? 0 : 8); i++) {
            const th = i / 8 * Math.PI * KitchenRoomPaint.FRIDGE_OPEN;
            const w = F.x1 - F.x0 + 0.06;
            [[0, 0], [w, 0], [w, t], [0, t]].forEach(([a, n]) => {
                const x = F.x0 + a * Math.cos(th) + n * Math.sin(th);
                const z = F.z0 - a * Math.sin(th) + n * Math.cos(th);
                [0, F.h].forEach(y => {
                    const q = R.project(x, y, z);
                    x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x);
                    y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
                });
            });
        }
        const m = 40;
        const r = {
            x: Math.max(view.x, x0 - m), y: Math.max(view.y, y0 - m),
            x1: Math.min(view.x + view.w, x1 + m), y1: Math.min(view.y + view.h, y1 + m)
        };
        if (r.x1 <= r.x || r.y1 <= r.y) return;
        // Картинки плоти — под один масштаб: прежние только держали бы память.
        if (this.liveFor !== view && KitchenRoomPaint.fleshForget) KitchenRoomPaint.fleshForget();
        this.liveFor = view;
        this.liveView = { x: r.x, y: r.y, w: r.x1 - r.x, h: r.y1 - r.y };
        const k = 390 * this.px / view.w;
        this.live.width = Math.max(1, Math.round(this.liveView.w * k));
        this.live.height = Math.max(1, Math.round(this.liveView.h * k));
        this.place(this.live, this.liveView);
        this.liveOn = true;
        this.drawLive();
        this.live.style.display = '';
    },

    drawLive() {
        if (!this.liveOn || !this.liveView) return;
        const t0 = performance.now();
        KitchenRoomPaint.renderLive(this.live, this.liveView, { door: this.door, doorHi: this.doorHi, lamp: this.lamp });
        this.lastLiveMs = Math.max(this.lastLiveMs || 0, Math.round(performance.now() - t0));
    },

    // Двери — от текущего угла к цели, по кадрам; done — по окончании.
    //
    // Ход — участки [мс, до чего, кривая]. Открывают рывком: уплотнитель
    // сперва держит (дверь чуть подаётся), потом отлипает, дверь долетает до
    // упора ЕЩЁ НА СКОРОСТИ, отскакивает и доводится защёлкой петли.
    // Закрывают с разгоном: удар об уплотнитель, магнит подтягивает. Ровная
    // кривая без отскока читалась слайдом презентации, а не дверью.
    // У старого и у холодильника из плоти ход свой (KITCHEN_FRIDGES, path).
    path(from, to) {
        if (Math.abs(to - from) < 0.001) return [];
        const own = KITCHEN_FRIDGES.at().path;
        if (own) return own(from, to);
        if (to > from) {
            const seal = from < 0.01 ? [[110, 0.012, 'out']] : [];
            return seal.concat([[370 * (to - from) + 30, to, 'fling'], [120, to - 0.07, 'out'],
                [160, to, 'inout'], [90, to - 0.018, 'out'], [120, to, 'inout']]);
        }
        return to > 0.001 ? [[380 * (from - to) + 20, to, 'inout']]
            : [[380 * from + 20, 0, 'in'], [70, 0.035, 'out'], [100, 0, 'in']];
    },
    EASE: {
        // Швырнули: быстрый старт, к упору скорость ещё есть (0.3).
        fling: k => 0.7 * (1 - (1 - k) * (1 - k)) + 0.3 * k,
        out: k => 1 - (1 - k) * (1 - k),
        in: k => k * k,
        inout: k => (1 - Math.cos(Math.PI * k)) / 2
    },
    sample(path, from, t) {
        let v = from;
        for (const [ms, to, ease] of path) {
            if (t < ms) return t <= 0 ? v : v + (to - v) * this.EASE[ease](t / ms);
            t -= ms; v = to;
        }
        return v;
    },

    // Лампа старая, накаливания: вспыхивает, мигает и разгорается.
    FLICKER: [[0, 0], [30, 0.85], [70, 0.3], [115, 1], [150, 0.7], [210, 1]],
    flicker(t) {
        const F = KITCHEN_FRIDGES.at().flicker || this.FLICKER;
        for (let i = 1; i < F.length; i++) {
            if (t < F[i][0]) { const a = F[i - 1], b = F[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }
        }
        return 1;
    },

    // Свет и дымка следуют за дверью: открыли на LAMP_AT — лампа мигнула,
    // дымка пошла; почти закрыли — погасла.
    lampStep(opening, now) {
        if (opening) {
            if (this._lampT0 == null) {
                if (this.door < this.LAMP_AT) { this.lamp = 0; return; }
                this._lampT0 = now;
                if (typeof KitchenRoomFx !== 'undefined') KitchenRoomFx.open();
            }
            this.lamp = this.flicker(now - this._lampT0);
        } else {
            this._lampT0 = null;
            if (this.door < 0.08) this.lamp = 0;
        }
    },

    doors(to, done) {
        cancelAnimationFrame(this._raf);
        this._idle = false;
        const opening = to > this.door;
        const lo = this.path(this.door, to), hi = this.path(this.doorHi, to);
        const fromLo = this.door, fromHi = this.doorHi;
        const D = KITCHEN_FRIDGES.at(), lag = D.single || D.wave ? 0 : this.DOOR_LAG, fresh = opening && fromLo < 0.01;
        const total = Math.max(lo.reduce((s, p) => s + p[0], 0), hi.reduce((s, p) => s + p[0], 0) + lag, (D.joltMs || 0) * (fresh || !opening));
        const Fx = typeof KitchenRoomFx !== 'undefined' ? KitchenRoomFx : null;
        if (!opening && Fx) Fx.close();
        if (!this.liveOn || !lo.length) {
            this.door = this.doorHi = to;
            this.lamp = to > 0 ? 1 : 0;
            this._lampT0 = to > 0 ? 0 : null;
            this.drawLive();
            if (KITCHEN_FRIDGES.at().idle && this.liveOn) this.hideLive();
            if (this.onDoor) this.onDoor(this.door, this.doorHi);
            if (done) done();
            return;
        }
        const t0 = performance.now();
        let drawn = 0;
        const step = () => {
            if (!this.el) return;
            const now = performance.now(), t = now - t0;
            this.door = this.sample(lo, fromLo, t);
            this.doorHi = this.sample(hi, fromHi, t - lag);
            this.lampStep(opening, now);
            // Клубок в ходе — тысяча с лишним заливок на весь экран: 60 раз в
            // секунду их видеопроцесс не успевает, 30 на глаз те же.
            if (!D.wave || now - drawn > 28 || t >= total) { drawn = now; this.drawLive(); }
            if (this.onDoor) this.onDoor(this.door, this.doorHi);
            if (D.jolt) this.jolt(t < total && (fresh || !opening) ? D.jolt(t, opening) : 0);
            // Свет разгорается от своего начала, а не от начала хода: после
            // затыка кадров дверь уже стоит, а он ещё нет — и так бы и остался
            // полутёмным навсегда.
            if (t < total || (opening && to >= this.LAMP_AT && this.lamp < 1)) this._raf = requestAnimationFrame(step);
            else {
                this.hideLive();
                if (done) done();
            }
        };
        this._raf = requestAnimationFrame(step);
    },

    // Рывок: дверь залипла, и холодильник дёргается вместе с ней. Сам он
    // вмёрз в выпечку, поэтому вздрагивает весь кадр — фон и svg на те же
    // точки. Слои — на время рывков.
    jolt(x) {
        const on = Math.abs(x) > 0.05;
        if (!on && !this._jolted) return;
        const nodes = [this.el, this.svgCam && this.svgCam.ownerSVGElement];
        nodes.forEach(n => {
            if (!n) return;
            n.style.willChange = on ? 'transform' : '';
            n.style.transform = on ? `translate(${x.toFixed(2)}px, ${(Math.abs(x) * 0.3).toFixed(2)}px)` : '';
        });
        this._jolted = on;
    }
};

if (typeof window !== 'undefined') window.KitchenRoomLayer = KitchenRoomLayer;
