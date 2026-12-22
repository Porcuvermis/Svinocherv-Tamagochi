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
    DOOR_MS: 450,
    door: 0,

    mount(host, before) {
        if (this.el || !host) return;
        const el = document.createElement('div');
        el.id = 'kt-bg';
        el.innerHTML = '<div class="kt-bg-fit"><div class="kt-bg-cam">' +
            '<canvas></canvas><canvas></canvas><canvas></canvas><canvas class="kt-bg-live"></canvas>' +
            '</div></div>';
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
        window.addEventListener('resize', () => { if (this.el && this.el.clientWidth) this.refit(); });
    },

    // Внутренний ящик 390×844 вписывается в окно так же, как svg игры (slice).
    fit() {
        const W = this.el.clientWidth || 390, H = this.el.clientHeight || 844;
        const s = Math.max(W / 390, H / 844);
        this.fitEl.style.transform = `translate(${((W - 390 * s) / 2).toFixed(2)}px, ${((H - 844 * s) / 2).toFixed(2)}px) scale(${s.toFixed(5)})`;
        // Пиксели экрана на единицу стейджа — со всеми масштабами предков.
        const r = this.fitEl.getBoundingClientRect();
        const px = Math.min(3, Math.max(1, (r.width || 390) / 390 * (window.devicePixelRatio || 1)));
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
        this.door = 0;
        this.liveOn = false;
        this.live.style.display = 'none';
        this.pair.forEach(c => { c.style.display = 'none'; c.view = null; });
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
        this.pair.forEach(c => {
            if (c !== this.keep) { c.style.display = 'none'; c.view = null; }
        });
        this.hideLive();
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
        KitchenRoomPaint.renderLive(this.live, this.liveView, { door: this.door });
        this.lastLiveMs = Math.max(this.lastLiveMs || 0, Math.round(performance.now() - t0));
    },

    // Двери — от текущего угла к цели, по кадрам; done — по окончании.
    // Открываются быстро и мягко приезжают, закрываются с разгоном —
    // как настоящая дверь, которую толкнули.
    doors(to, done) {
        cancelAnimationFrame(this._raf);
        const from = this.door, t0 = performance.now(), ms = this.DOOR_MS * Math.abs(to - from);
        if (!this.liveOn || !ms) { this.door = to; this.drawLive(); if (done) done(); return; }
        const step = () => {
            if (!this.el) return;
            const k = Math.min(1, (performance.now() - t0) / ms);
            const e = to > from ? 1 - Math.pow(1 - k, 3) : k * k;
            this.door = from + (to - from) * e;
            this.drawLive();
            if (k < 1) this._raf = requestAnimationFrame(step);
            else {
                this.hideLive();
                if (done) done();
            }
        };
        this._raf = requestAnimationFrame(step);
    }
};

if (typeof window !== 'undefined') window.KitchenRoomLayer = KitchenRoomLayer;
