// ================= МИНИ-ИГРА ГРЕХ ЧРЕВОУГОДИЯ: КУХНЯ =================
// Кухня одной картинкой, интерфейс диегетический: игрок пользуется
// предметами, а не меню (docs/plan/20-gluttony-kitchen.md).
//
// ---------- ДВА СЛОЯ ----------
// Кухня живёт в координатах СЦЕНЫ 720×1500, по ней ездит камера. Доска и нож
// живут в координатах ЭКРАНА 390×844 и камере не подчиняются: доска — предмет,
// который игрок держит перед собой, она ближе камеры. Отсюда весь ход игры
// читается как одно непрерывное движение по кухне, а не как смена картинок:
// доска въезжает из-за края, набирается продуктами, уезжает, снова въезжает
// уже на столе для нарезки, потом поднимается к плите.
//
// ---------- ПОРЯДОК ----------
//   общий вид
//     → тап по холодильнику: открылся, снизу-справа въехала доска
//     → продукты ПЕРЕТАСКИВАЮТ с полок на доску (по одному каждого типа);
//       передумал — тащат обратно, силуэт на полке снова становится продуктом
//     → доску тянут ЗА РУЧКУ справа: уехала — значит понесли резать
//     → стол: та же доска въезжает с продуктами, режут ВСЕ СРАЗУ ножом
//     → доску тянут за ручку вверх: она уходит к плите
//     → плита: жидкость держат над кастрюлей и льют, кучки кидают внутрь
//     → зум на кастрюлю, мешают слева направо
//     → кастрюлю тянут вниз: камера отъезжает на общий вид, справа приходит
//       червь и встаёт у стола, дальше кормёжка
//
// ---------- ПЕРЕХОДЫ — ЭТО ПЕРЕНОС ПРЕДМЕТА ----------
// Между этапами не переключают, а ПЕРЕНОСЯТ: доску вправо, доску вверх,
// кастрюлю вниз. Один жест на все переходы, и он же — единственный жест
// игры. Удержание тут было и убрано: показать его пиктограммой нечем, а в
// игре без слов такого жеста существовать не может.
//
// ---------- ЧТО РЕШАЕТ НАГРАДУ ----------
// Мини-игра ничего не начисляет (инвариант 2): сообщает в meta, сколько
// РАЗНЫХ типов попало в кастрюлю и была ли жидкость крепче воды, а таблицу
// качества держит KITCHEN.quality.

const GluttonyMinigame = {
    screenElement: null,
    win: null,
    svgEl: null,
    camEl: null,
    fgEl: null,

    // ---------- КОРМЛЕНИЕ ----------
    // Сколько процентов сытости в секунду полного потока. Наклонять кастрюлю
    // семь секунд было долго — жест давно понят. Теперь палец просто держат,
    // а смотрят на то, как червя окатывает: чуть дольше прежних трёх с
    // половиной секунд, чтобы сценку успели разглядеть.
    FEED_RATE_PER_SEC: 24,

    // Струя на кормёжке — kitchen-gush.js: прежняя, из шариков под фильтром-
    // «гуашью», была плоской («на жидкость не похожа» — игрок).

    // ---------- ЧИСЛА, КОТОРЫЕ ДВИГАЕТ КУПЛЕННАЯ УТВАРЬ ----------
    // Взмахов на полную нарезку и качелей ложкой. Значения тут НЕ стоят:
    // база и ступени лежат в ECONOMY.minigames.gluttony.upgrades, а сюда
    // приезжают в resetAll() через Backend.upgradeValue. Иначе купленный нож
    // ничего бы не менял, а число оказалось бы описано дважды.
    CHOPS_TOTAL: 0,
    // Лезвие смотрит ВЛЕВО, а положительный поворот в SVG — по часовой, то
    // есть левый конец идёт ВВЕРХ. Поэтому поднятый нож — это ПЛЮС, а не
    // минус. В первой версии знаки были перепутаны, и свайп вверх опускал
    // нож — управление читалось сломанным.
    KNIFE_UP: 44,          // лезвие поднято
    // Не «лежит плашмя», а слегка носом вниз: в нижней точке лезвие обязано
    // ВОЙТИ в продукты. Плоский нож на этой же высоте выглядел парящим над
    // доской, и удар не читался ударом.
    KNIFE_DOWN: -6,
    // Нож смотрит на палец (gluttony-input.js, onMove): ближе этого к оси по
    // горизонтали палец не считается — у самой оси миллиметр пальца
    // поворачивал бы нож на десятки градусов.
    KNIFE_REACH: 50,
    STIR_SWINGS: 0,
    HINT_DELAY: 1500,

    // ---------- ГЕОМЕТРИЯ КАРТИНКИ ЗДЕСЬ НЕ ЖИВЁТ ----------
    // Куда приходит червь, докуда доходит уровень в кастрюле, где выход у
    // лейки — всё это РАЗМЕТКА КАРТИНКИ, и лежит она в kitchen-art рядом с
    // самой картинкой. Пока эти числа стояли здесь, смена графики означала
    // правку игровой логики, а разъезжались они молча.
    feedSpot() { return KITCHEN_ART.FEED_SPOT; },
    hose() { return KITCHEN_ART.HOSE; },

    // ---------- НАЛИВ ----------
    // Считается от ВРЕМЕНИ, а не от числа событий указателя: раньше уровень
    // рос на каждый pointermove, поэтому на быстром экране кастрюля
    // наполнялась вдвое быстрее, чем на медленном, а если держать сосуд
    // неподвижно — не наполнялась вовсе.
    POUR_FULL: 60,           // уровень, при котором жидкость засчитана
    POUR_RATE_PER_SEC: 32,   // ≈1.9 с на полную кастрюлю
    // На сколько опрокидывается бутыль над кастрюлей. Вправо — к кастрюле:
    // бутыли слева, кастрюля справа, и бутыль, поднесённая к кастрюле, но
    // клонящаяся прочь от неё, выглядела странно (замечание игрока).
    POUR_TILT: 118,
    // Струя в кастрюлю живёт в координатах СЦЕНЫ, поэтому и шарики крупнее, и
    // путь длиннее: единица сцены мельче экранной примерно вдвое.

    // Всё, что берут в руку, растёт вдвое: продукт с полки, продукт с доски,
    // кучка, бутыль, лейка. Предмет под пальцем обязан быть крупнее пальца,
    // иначе игрок не видит, что именно держит. Не растут только доска и
    // кастрюля — они и так во весь экран, и увеличивать там нечего.
    GRAB_ZOOM: 2,
    // Продукт на доске и горка из него (горка — внутри продукта и растёт
    // вместе с ним). Было 0.62 — игрок: «супер крошечные на доске». Больше
    // не влезает: три продукта в ряд упираются в прорезь ручки.
    BOARD_ITEM: 0.85,
    // Струя толщиной с горлышко (п. 10): прежняя (r 15) была втрое толще
    // бутыли и читалась колбасой, а не струёй. Тонкая при прежней частоте
    // рвалась бы на бусины — шарики выходят чаще, и пул под это больше.
    POT_BLOB_R: 4.6,
    // Пул с запасом: лить можно хоть от потолка, а чем длиннее путь, тем
    // больше шариков одновременно в воздухе.
    POT_BLOB_POOL: 90,
    POT_EMIT_MS: 9,
    POT_STREAM_REF: 240,
    // Доля пути в секунду у горлышка. Осталась от общей с кормёжкой струи
    // (кормёжка теперь на своём SoupGush); без неё налив считал NaN.
    STREAM_BASE: 1.6,
    // Разгон у длинной струи слабее, чем у короткой: у неё и без того есть
    // куда разогнаться, а на прежнем разгоне хвост растягивался быстрее, чем
    // выходили новые шарики, и струя рвалась у самой кастрюли.
    POT_STREAM_ACC: 1.4,

    // ---------- СОСТОЯНИЕ СЕССИИ ----------
    phase: 'overview',     // overview | fridge | chop | stove | potzoom | feed
    onBoard: [],           // [{ key, type, el, ghost }] — что лежит на доске
    chops: 0,
    knifeAngle: 0,
    knifeArmed: false,     // нож поднимали — значит следующий спуск режет
    knifeKind: null,       // орудие ступени (KitchenKnifePaint.LIST)
    knifeSlip: 0,          // на сколько ось ушла из-под пальца (короткие)
    liquid: null,
    inPot: [],
    stirSwings: 0,
    drag: null,
    potAt: 'stove',        // где кастрюля: 'stove' | 'sink' (gluttony-sink.js)
    boardIn: false,        // доска с горками прилетела к раковине

    feedProgress: 0,
    feedFinished: false,
    feedRafId: null,
    feedLastTick: null,
    feedMarkupReady: false,

    // ================= ЖИЗНЕННЫЙ ЦИКЛ =================
    init() {
        this.screenElement = document.getElementById('gluttony-game');
        if (!this.screenElement) return;

        if (typeof MinigameWindow !== 'undefined') {
            this.win = MinigameWindow.attach(this.screenElement, {
                sin: 'gluttony',
                onLeave: () => this.close(),
                canLeave: () => this.phase === 'overview' || this.feedFinished,
                // Рамка — обкусанный вишнёвый пирог, он же переход.
                skin: typeof KitchenPie !== 'undefined' ? KitchenPie : null
            });
        }

        this.svgEl = document.getElementById('kt-svg');
        this.camEl = document.getElementById('kt-cam');
        this.fgEl = document.getElementById('kt-fg');
        this.stageFeed = document.getElementById('glut-stage-feed');
        this.feedSceneEl = this.stageFeed ? this.stageFeed.querySelector('.glut-feed-scene') : null;
        this.pourLayer = document.getElementById('glut-pour-layer');
        if (typeof KitchenGauge !== 'undefined') KitchenGauge.build(this.screenElement.querySelector('.glut-gauge-wrap'));
        this.winOverlay = document.getElementById('glut-win-overlay');
        this.resultEl = document.getElementById('kt-result');

        // Неподвижная кухня — выпечкой ПОД svg (kitchen-room-layer.js): в svg
        // остаётся только живое.
        if (typeof KitchenRoomLayer !== 'undefined') {
            KitchenRoomLayer.mount(this.svgEl.parentNode, this.svgEl, this.camEl);
            // Двери открывают продукты (gluttony-cook.js, fridgeClip).
            KitchenRoomLayer.onDoor = (lo, hi) => this.fridgeClip(lo, hi);
        }
        this.camEl.innerHTML = KITCHEN_ART.scene();
        // Продукты рисуются холстом — заранее, по одному на тик.
        if (typeof KitchenFoodPaint !== 'undefined') KitchenFoodPaint.prepare();
        this.fgEl.innerHTML = KITCHEN_ART.foreground();

        // Пул шариков заводится ПОСЛЕ отрисовки сцены: до неё слоя ещё нет.
        this.potStream = this.makeStream(this.el('kt-pour-blobs'), {
            pool: this.POT_BLOB_POOL, r: this.POT_BLOB_R, emitMs: this.POT_EMIT_MS,
            base: this.STREAM_BASE, acc: this.POT_STREAM_ACC,
            ref: this.POT_STREAM_REF,
            // Струя из горлышка ровная и почти без дуги: жидкость из
            // опрокинутой бутыли выходит медленно и сразу падает.
            bow: 0.22, jitter: 0.08, sizeVar: 0.16,
            // Блик — тонкая светлая нитка с освещённого бока (п. 10).
            glint: { layer: this.el('kt-pour-glint'), k: 0.2, off: 0.42 }
        });

        if (typeof KitchenShop !== 'undefined') KitchenShop.init(this);
        // Своя debug-панель: кладовая расходуется каждой готовкой, и без
        // кнопок её приходилось бы наполнять сбросом всего прогресса.
        if (typeof KitchenDebug !== 'undefined') KitchenDebug.init(this.screenElement);

        this.svgEl.addEventListener('pointerdown', (e) => this.onDown(e));
        window.addEventListener('pointermove', (e) => this.onMove(e));
        window.addEventListener('pointerup', (e) => this.onUp(e));
        window.addEventListener('pointercancel', (e) => this.onUp(e));
    },

    open() {
        if (!this.screenElement) this.init();
        this.screenElement.classList.add('active');
        this.resetAll();
    },

    close() {
        // Закрытая мини-игра ничего не оставляет открытым внутри себя:
        // приложение, забытое поднятым, встретит игрока в следующий заход.
        if (typeof KitchenShop !== 'undefined') KitchenShop.close(true);
        this.stopFeedTick();
        this.stopPour();
        this.sawStop();
        this.stopWormWalk();
        this.stainsReset();
        // Холсты фона и потока — в ноль: в других играх кухня не должна
        // держать два десятка мегабайт (вылеты по памяти, план 23, разд. 0).
        if (typeof KitchenRoomLayer !== 'undefined') KitchenRoomLayer.release();
        if (this.feedGush) { this.feedGush.cv.width = 0; this.feedGush.cv.height = 0; }
        clearTimeout(this._hintTimer);
        this.screenElement.classList.remove('active');
        if (this.winOverlay) this.winOverlay.classList.remove('show', 'fade-out');
    },

    resetAll() {
        if (typeof KitchenShop !== 'undefined') KitchenShop.close(true);
        this.phase = 'overview';
        // Купленная утварь читается ПРИ КАЖДОМ заходе, а не один раз на
        // старте: магазин открывается прямо отсюда, и нож, купленный минуту
        // назад, обязан резать быстрее уже в этой готовке.
        this.applyGear();
        this.locked = false;
        this.onBoard = [];
        this.chops = 0;
        this.sawStop();
        this.sweepT0 = null;
        this.knifeAngle = 0;
        this.knifeArmed = false;
        this.liquid = null;
        this.pourLevel = 0;
        this.clearPour();
        this.inPot = [];
        this.boardIn = false;
        this.stirSwings = 0;
        this.clearStir();
        this.drag = null;
        this.feedFinished = false;
        this.feedProgress = 0;

        if (this.stageFeed) { this.stageFeed.classList.remove('active'); this.stageFeed.style.pointerEvents = ''; }
        if (this.svgEl) this.svgEl.style.display = '';
        this.stopWormWalk();
        if (this.wormStageEl) this.wormStageEl.style.opacity = '0';
        if (this.feedGush) { SoupGush.clear(this.feedGush); SoupGush.begin(this.feedGush); }
        this.fp = null;
        if (this.wormStageEl) this.wormStageEl.style.transform = '';
        // Пятна супа на черве — до выхода с кухни (решение игрока), и
        // ни минутой дольше: новый заход — чистый червь.
        this.stainsReset();
        if (typeof KitchenGauge !== 'undefined') KitchenGauge.reset();
        this.setOpacity('kt-pot', 1);
        if (this.winOverlay) this.winOverlay.classList.remove('show', 'fade-out');

        this.el('kt-loose').innerHTML = '';
        this.el('kt-loose').removeAttribute('clip-path');
        this._fridgeGone = false;
        this.el('kt-board-items').innerHTML = '';
        this.el('kt-fridge').classList.remove('open');
        this.setAttr('kt-pot-fill', { d: '' });
        this.setAttr('kt-pot-men', { d: '' });
        this.setAttr('kt-pot-glint', { opacity: 0 });
        this.potTo('stove', 0);
        this.el('kt-pot').classList.remove('kt-dragging', 'kt-target');
        this.setOpacity('kt-flame', 0);
        this.setOpacity('kt-bubbles', 0);
        this.setOpacity('kt-steam', 0);
        this.setOpacity('kt-spoon', 0);
        this.setOpacity('kt-knife', 0);
        this.el('kt-knife').classList.remove('kt-done');
        this.el('kt-knife').removeAttribute('pointer-events');
        this.boardPlace(KITCHEN_ART.FG.board.hidden);
        this.boardTurn(false);
        this.setOpacity('kt-table-set', 1);
        this.placePhone();
        this.buildBottles();
        if (typeof KitchenRoomLayer !== 'undefined') KitchenRoomLayer.start();
        this.setCamera('overview', true);
        if (typeof KitchenDebug !== 'undefined') KitchenDebug.render();
        this.touched();
    },

    // Значения купленной утвари → в числа этой сессии. Пол в двойке и
    // единице: ступень с нулём взмахов означала бы этап, который проходится
    // сам, а такой этап надо убирать, а не покупать.
    applyGear() {
        this.CHOPS_TOTAL = Math.max(2, Backend.upgradeValue('gluttony', 'knife'));
        this.STIR_SWINGS = Math.max(1, Backend.upgradeValue('gluttony', 'pot'));
        this.dressKnife();
    },

    // Магазин живёт в своём модуле (kitchen-shop.js): кухня только открывает
    // его и на этом про него забывает.
    openShop() {
        if (typeof KitchenShop !== 'undefined') KitchenShop.show();
    },

    // ---------- ТЕЛЕФОН В УГЛУ ----------
    // Место — KITCHEN_ART.FG.phone, рисунок — KitchenShopArt.corner: здесь
    // только «поставь туда, где сказано».
    placePhone() {
        const node = this.el('kt-phone');
        if (!node) return;
        this.moveTo(node, KITCHEN_ART.FG.phone, KITCHEN_ART.FG.phone.rot);
        this.showPhone(true);
        if (typeof KitchenShop !== 'undefined') KitchenShop.warm();
    },

    // Телефон живёт только на общем виде. Дальше начинается готовка, и там
    // он мешает дважды: закрывает угол, откуда въезжает доска, и предлагает
    // уйти в магазин с полными руками.
    showPhone(on) {
        const node = this.el('kt-phone');
        if (!node) return;
        node.style.opacity = on ? '1' : '0';
        // ---------- ПОЧЕМУ display, А НЕ pointer-events И НЕ visibility ----------
        // Спрятанный телефон продолжал ЛОВИТЬ пальцы, и не по разу:
        //
        //   pointer-events: none на группе — в SVG значение ребёнка перебивает
        //     родительское, а у зоны захвата телефона стоит своё
        //     pointer-events="all";
        //   visibility: hidden — по спецификации значения painted/fill/stroke/all
        //     видимость ИГНОРИРУЮТ, и «all» продолжал отвечать сквозь невидимость.
        //
        // Зона телефона накрывает ручку доски в фазе холодильника, поэтому цена
        // ошибки была не косметическая: доску нельзя было отодвинуть вовсе, и
        // прогон кухни вставал ровно на этом шаге.
        //
        // Ловушка №94 («скрытая кнопка держит своё место») здесь не работает:
        // она про раскладку, где сосед забирает освободившееся место. Группа
        // svg стоит в абсолютных координатах, отдавать ей нечего и некому.
        node.style.display = on ? '' : 'none';
    },

    // ================= МЕЛОЧИ =================
    el(id) { return document.getElementById(id); },

    setAttr(id, attrs) {
        const node = this.el(id);
        if (!node) return;
        Object.keys(attrs).forEach(k => node.setAttribute(k, attrs[k]));
    },

    setOpacity(id, v) {
        const node = this.el(id);
        if (!node) return;
        node.setAttribute('opacity', v);
        // Мерцание огня и подъём пара — кейфреймы, и они сами правят
        // прозрачность. Поэтому включаются классом, а не только атрибутом.
        node.classList.toggle('on', !!v);
    },

    moveTo(node, pt, rot, scale) {
        if (!node) return;
        node.setAttribute('transform',
            `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})` +
            (rot ? ` rotate(${rot})` : '') +
            (scale && scale !== 1 ? ` scale(${scale})` : ''));
    },

    pop(node) {
        if (!node) return;
        node.classList.remove('kt-pop');
        void node.getBoundingClientRect();
        node.classList.add('kt-pop');
        setTimeout(() => node.classList.remove('kt-pop'), 300);
    },

    shake(node) {
        if (!node) return;
        node.classList.remove('kt-lack');
        void node.getBoundingClientRect();
        node.classList.add('kt-lack');
        setTimeout(() => node.classList.remove('kt-lack'), 340);
    },

    // ================= КАМЕРА =================
    setCamera(name, instant) {
        const f = KITCHEN_ART.FOCUS[name] || KITCHEN_ART.FOCUS.overview;
        const s = Math.min(390 / f.w, 844 / f.h);
        const tx = 195 - s * (f.x + f.w / 2);
        const ty = 422 - s * (f.y + f.h / 2);
        // Числа камеры запоминаются: по ним считается перевод координат
        // (см. toScene), а не по матрице узла — матрица во время переезда
        // интерполируется, и вычитать из неё что-либо бессмысленно.
        // Откуда едет — для whileOut (что за краем кадра на этом переезде).
        this.camFrom = instant || !this.cam ? { s, tx, ty } : this.cam;
        this.cam = { s, tx, ty };
        // Группу сцены и холсты фона двигает один цикл кадров
        // (kitchen-room-layer.js, «КАМЕРА — ОДНИ ЧАСЫ»).
        KitchenRoomLayer.go(name, this.cam, instant);
        // Указатель — в переднем плане, кухня под ним уезжает. Гаснущий
        // плавно, он треть секунды висел на месте, где цели уже нет.
        if (!instant) this.hintOff();
    },

    hintOff() {
        const h = this.el('kt-hint');
        if (!h) return;
        h.style.transition = 'none';
        this.setOpacity('kt-hint', 0);
        void h.getBoundingClientRect();
        h.style.transition = '';
    },

    // ---------- ЧТО В КАДРЕ ----------
    // Предмет сцены на переезде стоит вместе с кухней; появиться, пропасть
    // или переставиться он может только за краем кадра (план 35, разд. 4а).
    // Гаснущий или едущий своим ходом посреди кадра, он «прилетает отдельно
    // от камеры» (ловушка 192).
    //
    // Прямоугольник сцены b виден камерой c? Край — весь стейдж 390×844:
    // за ним предмет не виден ни на каком экране.
    inFrame(b, c) {
        const x0 = c.tx + c.s * b.x, y0 = c.ty + c.s * b.y;
        return x0 + c.s * b.w > 0 && x0 < 390 && y0 + c.s * b.h > 0 && y0 < 844;
    },
    // fn — в первый миг ТЕКУЩЕГО переезда, когда все прямоугольники boxes за
    // краем кадра (по кривой камеры, KitchenRoomLayer.ease). Не уходят —
    // по приезде: лучше на стоящей камере, чем на едущей.
    whileOut(boxes, fn) {
        const a = this.camFrom || this.cam, b = this.cam, L = KitchenRoomLayer, ms = L.MOVE_MS;
        let at = ms;
        for (let t = 0; t <= ms; t += 10) {
            const e = L.ease(t / ms);
            const c = { s: a.s + (b.s - a.s) * e, tx: a.tx + (b.tx - a.tx) * e, ty: a.ty + (b.ty - a.ty) * e };
            if (boxes.every(x => !this.inFrame(x, c))) { at = t; break; }
        }
        if (at === 0) fn(); else setTimeout(fn, at);
        return at;
    },
    // Прямоугольник узла сцены (без его собственной трансформации).
    boxOf(id) {
        const r = this.el(id).getBBox();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
    },
    // Кастрюля на месте name — по её устройству, а не getBBox: в группе
    // лежат невидимые пар и обрезка ложки, и рамка выходила на пол-кухни.
    potBox(name) {
        const R = KITCHEN_ROOM, P = R.POT, at = name === 'sink' ? R.SINK_POT : P, y0 = R.COUNTER.h + R.COUNTER.top;
        const q = [[-1, 0], [1, 0], [-1, 1.25], [1, 1.25]].map(([sx, k]) => R.project(at.x + sx * P.r, y0 + k * P.h, at.z));
        const xs = q.map(p => p.x), ys = q.map(p => p.y);
        return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
    },

    // ---------- ПЕРЕВОД КООРДИНАТ ----------
    // Через SvgSpace (rect + viewBox), а не через getScreenCTM: вся игра
    // лежит в контейнере с css-трансформацией, а учитывает ли CTM
    // трансформацию ПРЕДКА — вопрос браузера (src/core/svg-space.js).
    // Камера подставляется числами: q = s·p + t, обратно p = (q − t)/s.
    toStage(e) { return SvgSpace.fromClient(this.svgEl, e.clientX, e.clientY); },

    toScene(e) {
        const q = this.toStage(e), c = this.cam;
        if (!c) return q;
        return { x: (q.x - c.tx) / c.s, y: (q.y - c.ty) / c.s };
    },

    // ================= УКАЗАТЕЛЬ =================
    touched() {
        this.setOpacity('kt-hint', 0);
        clearTimeout(this._hintTimer);
        this._hintTimer = setTimeout(() => this.showHint(), this.HINT_DELAY);
    },

    // Одна таблица на всю игру. Если шаг некуда показать — значит шага нет, и
    // это видно здесь, а не выясняется на живом игроке.
    nextStep() {
        const S = KITCHEN_ART.SLOTS, F = KITCHEN_ART.FG;
        if (this.phase === 'overview') return { at: KITCHEN_ART.SLOTS.fridgeDoor };

        if (this.phase === 'fridge') {
            if (this.onBoard.length) {
                // Указываем на РУЧКУ доски: середина занята продуктами, и
                // кольцо там читалось бы как «тащи вот этот продукт».
                return {
                    stage: true,
                    at: { x: F.board.fridge.x + 150, y: F.board.fridge.y },
                    dragTo: { x: 380, y: F.board.fridge.y }
                };
            }
            const first = Array.from(this.el('kt-loose').children).find(n => n.dataset.where === 'fridge');
            if (first) {
                return { at: this.nodePos(first), toStage: F.board.fridge };
            }
            return null;
        }

        if (this.phase === 'chop') {
            if (this.chops < this.CHOPS_TOTAL) {
                if (this.knifeKind.saw) return this.sawHint();
                const k = this.knifeSpot();
                return { stage: true, at: { x: k.x - 60, y: k.y }, swipe: 'v' };
            }
            return {
                stage: true,
                at: { x: F.board.chop.x + 150, y: F.board.chop.y },
                dragTo: { x: F.board.chop.x + 150, y: 140 }
            };
        }

        if (this.phase === 'sink') {
            const pot = this.potS().pot;
            if (!this.liquid) {
                const bottle = this.el('kt-bottles').querySelector('.kt-bottle:not([data-empty])');
                return { at: bottle ? this.nodePos(bottle) : S.hose, to: pot };
            }
            // Горка на доске — в точках стейджа: доска в переднем плане.
            if (this.boardIn && this.onBoard.length) {
                const b = this.nodePos(this.el('kt-board')), h = this.nodePos(this.onBoard[0].el);
                return { stage: true, at: { x: b.x + h.x, y: b.y + h.y + 30 }, dragTo: this.sceneToStage(pot) };
            }
            return null;
        }

        if (this.phase === 'potzoom') {
            const P = this.potS();
            // Мешают по кругу (gluttony-stir.js) — и подсказка кругом.
            if (this.stirSwings < this.STIR_SWINGS) return { at: P.spoon, swipe: 'o' };
            return { at: P.pot, to: { x: P.pot.x, y: P.pot.y + 300 } };
        }
        return null;
    },

    // Сколько увели палец от точки захвата. Порог перехода считается по
    // ПУТИ, а не по конечной точке: жест один и тот же, где бы за предмет ни
    // взялись — за левый край доски или за самую ручку.
    // 50, а не больше: доску берут за ручку у самого правого края, и места
    // вправо остаётся меньше полусотни точек. Порог, до которого нельзя
    // дотянуться, — это тот же тупик, только молчаливый.
    CARRY_MIN: 50,

    carried(d, e) {
        if (!d.from) return { dx: 0, dy: 0 };
        const p = this.toStage(e);
        return { dx: p.x - d.from.x, dy: p.y - d.from.y };
    },

    // Во сколько раз кухня уменьшена текущим наездом камеры.
    camScale() { return this.cam ? this.cam.s : 1; },

    nodePos(node) {
        const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(node.getAttribute('transform') || '');
        return m ? { x: +m[1], y: +m[2] } : { x: 0, y: 0 };
    },

    // Указатель переехал в передний план, поэтому переводить надо в другую
    // сторону: точки сцены (полки, кастрюля, кран) — в координаты стейджа.
    // Это чистая арифметика камеры, без матриц: q = s·p + t.
    sceneToStage(pt) {
        const c = this.cam;
        if (!c) return pt;
        return { x: c.tx + c.s * pt.x, y: c.ty + c.s * pt.y };
    },

    // Точка стейджа → CSS-пиксели слоя персонажа. Кухня вписана в рамку окна
    // с ОБРЕЗКОЙ (slice), поэтому единицы svg и пиксели слоя не совпадают и
    // зависят от формы окна; плюс весь холст отмасштабирован. И то и другое
    // считает SvgSpace: масштаб холста в разности прямоугольников
    // сокращается, поэтому ответ не зависит ни от какого CTM.
    stageToWorm(pt) {
        const host = this.wormStageEl;
        if (!host || !this.svgEl) return pt;
        return SvgSpace.toLocal(this.svgEl, pt.x, pt.y, host);
    },

    sceneToWorm(pt) { return this.stageToWorm(this.sceneToStage(pt)); },

    showHint() {
        if (this.drag || this.locked || this.phase === 'feed') return;
        // Под поднятым телефоном указывать не на что; закроется — touched().
        if (typeof KitchenShop !== 'undefined' && KitchenShop.open) return;
        // На едущей камере кольцо встало бы на цель, которая ещё не доехала.
        if (KitchenRoomLayer.moving) { this._hintTimer = setTimeout(() => this.showHint(), 200); return; }
        const step = this.nextStep();
        const hint = this.el('kt-hint');
        if (!step || !hint) return;

        const at = step.stage ? step.at : this.sceneToStage(step.at);
        this.moveTo(this.el('kt-hint-ring'), at);
        const line = this.el('kt-hint-line');

        let to = null;
        if (step.to) to = this.sceneToStage(step.to);
        else if (step.toStage) to = step.toStage;
        else if (step.dragTo) to = step.dragTo;

        if (to) {
            // Дуга выгибается ПЕРПЕНДИКУЛЯРНО переносу и тем сильнее, чем он
            // длиннее. Раньше горб всегда задирался вверх на 140: короткий
            // перенос вправо (доска на нарезку) выгибался чуть не через весь
            // экран и читался как «тащи вверх».
            const dx = to.x - at.x, dy = to.y - at.y;
            const len = Math.hypot(dx, dy) || 1;
            const bow = Math.min(70, len * 0.3);
            const mx = (at.x + to.x) / 2 - (dy / len) * bow;
            const my = (at.y + to.y) / 2 - (dx / len) * bow;
            line.setAttribute('d', `M${at.x} ${at.y} Q${mx} ${my} ${to.x} ${to.y}`);
        } else if (step.swipe === 'v') {
            line.setAttribute('d', `M${at.x} ${at.y - 100} V${at.y + 100}`);
        } else if (step.swipe === 'h') {
            line.setAttribute('d', `M${at.x - 100} ${at.y} H${at.x + 100}`);
        } else if (step.swipe === 'o') {
            line.setAttribute('d', `M${at.x - 80} ${at.y} a80 32 0 1 0 160 0 a80 32 0 1 0 -160 0`);
        } else {
            line.setAttribute('d', '');
        }
        this.setOpacity('kt-hint', 1);
    },
};

// Запуск — в конце gluttony-feed.js: он подключается последним из продолжений,
// и к этому моменту все методы уже на объекте.
