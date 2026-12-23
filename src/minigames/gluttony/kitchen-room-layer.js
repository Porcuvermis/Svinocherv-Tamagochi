// ================= КУХНЯ: ВЫПЕЧКА ПОД ИГРОЙ =================
// Неподвижная кухня (KitchenRoomPaint) — холсты ПОД svg игры. В svg остаётся
// только живое: продукты, кастрюля, бутыли, доска, лейка крана, струя.
//
// ---------- КАК ХОЛСТЫ ЕДУТ ВМЕСТЕ С КАМЕРОЙ ----------
// Холсты лежат в .kt-bg-cam, и этот узел получает ТУ ЖЕ трансформацию и ТОТ
// ЖЕ переход, что группа #kt-cam в svg: translate(t) scale(s), начало в нуле.
// Обе интерполируют сдвиг и масштаб линейно по одной кривой, поэтому точка
// сцены в svg и та же точка на холсте совпадают в каждом кадре переезда.
// Холст кадра стоит в КООРДИНАТАХ СЦЕНЫ (left/top/width/height — прямоугольник,
// который он показывает), так что камера двигает его, как любую вещь сцены.
//
// ---------- ПОЧЕМУ ПЕЧЁМ ДО ТРОГАНИЯ КАМЕРЫ ----------
// Переход холстов идёт на видеокарте, а переход svg — в основном потоке.
// Испеки кадр ПОСЛЕ старта, и svg на эти 20–50 мс замрёт, а кухня под ним
// уедет: продукты на миг съезжают с полок. Поэтому сначала печь, потом оба
// перехода в одном кадре.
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
    MOVE_MS: 620,          // = переход #kt-cam в kitchen.css
    DOOR_LAG: 60,          // верхняя дверь отстаёт от нижней, мс
    LAMP_AT: 0.3,          // лампа загорается, когда дверь открыта на столько
    door: 0,
    doorHi: 0,
    lamp: 0,

    mount(host, before) {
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
        window.addEventListener('resize', () => { if (this.el && this.el.clientWidth) this.refit(); });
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

    // Вход в кухню: общий вид печётся один раз.
    start(state) {
        this.state = state || {};
        this.fit();
        cancelAnimationFrame(this._raf);
        this.door = this.doorHi = this.lamp = 0;
        this._lampT0 = null;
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
        clearTimeout(this._t);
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
        this.camEl.style.transition = instant ? 'none' : '';
        this.camEl.style.transform = `translate(${cam.tx.toFixed(2)}px, ${cam.ty.toFixed(2)}px) scale(${cam.s.toFixed(4)})`;
        if (instant) { void this.camEl.offsetWidth; this.camEl.style.transition = ''; }
        // По приезде лишнее прячется: от него остаётся только расход памяти.
        this._t = setTimeout(() => this.settle(), instant ? 0 : this.MOVE_MS + 30);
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
    },

    // Выход с кухни: холсты в ноль, чтобы фон кухни не держал память, пока
    // игрок в других играх. Вход (start) печёт общий вид заново.
    release() {
        if (!this.el) return;
        clearTimeout(this._t);
        cancelAnimationFrame(this._raf);
        [this.base, ...this.pair, this.live].forEach(c => { c.width = 0; c.height = 0; c.view = null; });
        this.pair.forEach(c => { c.style.display = 'none'; });
        this.live.style.display = 'none';
        this.liveOn = false;
        this.keep = null;
    },

    // Живой слой не нужен, когда двери закрыты, камера стоит и стоит не у
    // холодильника: закрытые двери уже есть в выпечке. Пока камера едет, он
    // нужен — под ним может оказаться кадр холодильника без дверей.
    hideLive() {
        if (this.moving || this.door > 0 || (this.cur && this.cur.name === 'fridge')) return;
        this.liveOn = false;
        this.live.style.display = 'none';
    },

    // ---------- ДВЕРИ ----------
    // До какой x сцены дверь закрывает нутро: правее — видно, левее — за
    // дверью. Дверь на петлях слева (x0), открывается к камере. hi — верхняя
    // (морозилка). Продукты svg лежат поверх холста с дверями, и этой
    // границей их обрезают — дверь их открывает, а не они выскакивают.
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
        for (let i = 0; i <= 8; i++) {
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
    path(from, to) {
        if (Math.abs(to - from) < 0.001) return [];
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
        const F = this.FLICKER;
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
        const opening = to > this.door;
        const lo = this.path(this.door, to), hi = this.path(this.doorHi, to);
        const fromLo = this.door, fromHi = this.doorHi;
        const total = Math.max(lo.reduce((s, p) => s + p[0], 0), hi.reduce((s, p) => s + p[0], 0) + this.DOOR_LAG);
        const Fx = typeof KitchenRoomFx !== 'undefined' ? KitchenRoomFx : null;
        if (!opening && Fx) Fx.close();
        if (!this.liveOn || !lo.length) {
            this.door = this.doorHi = to;
            this.lamp = to > 0 ? 1 : 0;
            this._lampT0 = to > 0 ? 0 : null;
            this.drawLive();
            if (this.onDoor) this.onDoor(this.door, this.doorHi);
            if (done) done();
            return;
        }
        const t0 = performance.now();
        const step = () => {
            if (!this.el) return;
            const now = performance.now(), t = now - t0;
            this.door = this.sample(lo, fromLo, t);
            this.doorHi = this.sample(hi, fromHi, t - this.DOOR_LAG);
            this.lampStep(opening, now);
            this.drawLive();
            if (this.onDoor) this.onDoor(this.door, this.doorHi);
            if (t < total) this._raf = requestAnimationFrame(step);
            else {
                this.hideLive();
                if (done) done();
            }
        };
        this._raf = requestAnimationFrame(step);
    }
};

if (typeof window !== 'undefined') window.KitchenRoomLayer = KitchenRoomLayer;
