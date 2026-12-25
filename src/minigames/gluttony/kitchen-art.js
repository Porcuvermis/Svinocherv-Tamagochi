// ============ ГРАФИКА КУХНИ: ИГРОВОЙ СЛОЙ ============
//
// Кухню целиком рисует KitchenRoomPaint (мягкий полуреализм, план 35,
// разд. 0) — неподвижное лежит выпечкой ПОД svg (KitchenRoomLayer), живое
// (кастрюля, бутыли, доска, головка крана) — спрайтами того же художника
// (KitchenRoomSprites). Здесь остаётся то, что знает только игра:
//
//   • какие живые вещи есть в svg и в каком порядке;
//   • какие из них интерактивны — id, классы, зоны захвата;
//   • куда наезжает камера и где лежат гнёзда (FOCUS, SLOTS, FG);
//   • продукты и кучки нарезанного (kitchen-art-food.js).
//
// ---------- ЧИСЛА СЦЕНЫ НЕ ПИШУТСЯ РУКАМИ ----------
// Все места выводятся из каркаса KITCHEN_ROOM его же камерой: полка — это
// высота полки в метрах, спроецированная в сцену, а не «579 на глаз».
// Старая кухня рисовалась плоско, и её числа подбирались под картинку по
// одному — разъезжались молча при каждой правке (план 35, разд. 0).
//
// ---------- ДВА СЛОЯ КООРДИНАТ ----------
// Кухня живёт в координатах СЦЕНЫ (KITCHEN_ROOM.W×H), по ней ездит камера.
// Доска, нож и телефон — в координатах ЭКРАНА 390×844 и камере не
// подчиняются: это вещи в руках, они ближе камеры.

// Имена с префиксом: скрипты подключаются без модулей, в одну общую область.
const ktPal = () => PALETTE.kitchen;
const ktScene = () => PALETTE.kitchenScene;
// ktInk() и ktStroke() отсюда УБРАНЫ вместе с последними обводками на
// кухне: продукты были единственным, что ими рисовалось. Оставленные
// «на всякий случай», они бы вернули обводку при первой же правке — а
// проверка на чернила (tools/audit-food.py) существует именно затем,
// чтобы этого не случилось.

// Мягкая тень ПОД предметом. Помечена классом kt-shade, и это не
// украшательство: силуэт предмета меряется по его КРАЮ, а мягкая тень этот
// край размывает — аудит снимает продукт с погашенными тенями, иначе меряет
// контур тени вместо контура продукта (та же ловушка, что с кастрюлей,
// docs/progress-log.md, правка 80).
//
// Не фильтр: восемь размывок на полке — восемь
// растровых буферов, а нужен всего лишь овал, гаснущий к краю. Радиальный
// градиент с прозрачным краем даёт то же самое даром.
function ktSoft(rx, ry, cy) {
    const g = koUid('soft');
    return `<defs>${koRad(g, 0, cy, rx, [
        [0, PALETTE.kitchenScene.inside.shadow, 0.5],
        [0.55, PALETTE.kitchenScene.inside.shadow, 0.22],
        [1, PALETTE.kitchenScene.inside.shadow, 0]],
        `gradientTransform="translate(0 ${(cy * (1 - ry / rx)).toFixed(1)}) scale(1 ${(ry / rx).toFixed(3)})"`)}</defs>
    <ellipse class="kt-shade" cx="0" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${g})"/>`;
}

// Невидимая зона захвата. Прозрачная заливка (не `none`: `none` событий не
// ловит) делает захват честным по габаритам.
//
// cx/cy обязательны там, где группа нарисована в АБСОЛЮТНЫХ координатах
// сцены (дверца, лейка): по умолчанию центр в нуле, и такая зона уезжает в
// стену — предмет остаётся кликабельным только по своим тонким деталям.
function ktGrab(rx, ry, cy, cx) {
    return `<ellipse cx="${cx || 0}" cy="${cy || 0}" rx="${rx}" ry="${ry}"
                     fill="#000" fill-opacity="0" pointer-events="all"/>`;
}

// ---------- SVG-ГРАДИЕНТЫ ПРОДУКТОВ ----------
// Жили в складе предметов старой кухни (kitchen-objects.js); склад ушёл
// вместе с ней, а продукты рисуются ими по-прежнему.
// Уникальные id: один продукт может стоять в кадре дважды, и общий id
// склеил бы им заливку.
let koSeq = 0;
const koUid = (name) => 'ko' + (++koSeq) + '-' + name;
const koPal = () => PALETTE.kitchenScene;

// Градиент в ПОЛЬЗОВАТЕЛЬСКИХ координатах, а не в долях фигуры: у наклонной
// грани рамка больше самой грани, и свет уезжает вбок.
function koLin(id, x1, y1, x2, y2, stops) {
    const s = stops.map(st =>
        `<stop offset="${st[0]}" stop-color="${st[1]}"` +
        (st[2] != null ? ` stop-opacity="${st[2]}"` : '') + `/>`).join('');
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse"
             x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s}</linearGradient>`;
}

function koRad(id, cx, cy, r, stops, extra) {
    const s = stops.map(st =>
        `<stop offset="${st[0]}" stop-color="${st[1]}"` +
        (st[2] != null ? ` stop-opacity="${st[2]}"` : '') + `/>`).join('');
    return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse"
             cx="${cx}" cy="${cy}" r="${r}" ${extra || ''}>${s}</radialGradient>`;
}

// Рампа из палитры + смещения из кода → готовый список стопов.
const koRamp = (colors, offsets) => colors.map((c, i) => [offsets[i], c]);

const KITCHEN_ART = {

    W: KITCHEN_ROOM.W,
    H: KITCHEN_ROOM.H,

    // Во сколько раз продукты мельче, чем нарисованы.
    ITEM: 0.78,
    // Подошва продукта ниже его середины — в единицах рисунка (до ITEM).
    FOOD_SOLE: 34,
    // Масштаб продукта на полке (меньше — только когда полка тесная).
    SHELF_SCALE: 0.52,
    // Пищеблок в морозилке крупнее: он там один на всю полку, а светлый лёд
    // на белой морозилке в размер остальных продуктов терялся.
    // Игрок (12.2026): «в морозилке крохотный» — он там один на всю полку.
    // Потом: «места осталось мало, чисто под этот пищеблок» — морозилка
    // заросла инеем, ниша в нём ровно по кирпичу (kitchen-ice-paint.js).
    // У каждого холодильника размер свой (KITCHEN_FRIDGES, brick).
    FREEZER_SCALE: 1.3,
    // Пищеблок на доске — во столько раз крупнее продукта. Он лежит там
    // всегда один (ни с чем не сочетается, canPutOnBoard), а маленьким в
    // левом гнезде читался забытым с краю. Нарезка и горка — в той же
    // группе и растут вместе с ним.
    BLOCK_BOARD: 2.3,
    // Горка пищеблока на доске у раковины — во столько раз крупнее горок.
    BLOCK_LONG: 1.45,
    // Где на полке стоит подошва: столько метров вглубь от кромки. Кромка
    // нужна свободной — на ней висят бирки с остатком.
    SOLE_Z: 0.1,

    // Габариты зоны захвата продукта — одинаковы во всех состояниях нарезки.
    GRAB: { rx: 58, ry: 42 },

    // Куда наезжает камера — из каркаса (KITCHEN_ROOM.focus): кадр холодильника
    // с открытой дверью, нарезка (доска стола там, где её держит передний
    // план), плита с бутылями и краном, кастрюля крупно. Кормёжка — на общем
    // виде: червь приходит к столу.
    FOCUS: KITCHEN_ROOM.focus(),

    // Гнёзда в сцене. Считаются один раз при загрузке (layout в конце файла).
    SLOTS: null,
    FG: null,

    // ---------- ЧИСЛА КАРТИНКИ, КОТОРЫЕ НУЖНЫ ЛОГИКЕ ----------
    // От середины бутыли до горлышка, в единицах сцены.
    BOTTLE_NECK: 0,
    // Лейка крана: вокруг чего растёт в руке, где выход, откуда шланг.
    HOSE: null,
    // Куда приходит червь — точка ПОЛА у левого края стола.
    FEED_SPOT: null,

    layout() {
        const R = KITCHEN_ROOM, P = R.POT, B = R.BOTTLE;
        const top = R.COUNTER.h + R.COUNTER.top;
        const pr = (x, y, z) => R.project(x, y, z);
        this.POT_BASE = R.projectRound(P.x, top, P.z, P.x, P.z);
        const H = KitchenRoomSprites.hose();

        this.SLOTS = {
            // Бутыли на подоконнике; начало каждой — её середина.
            bottles: R.BOTTLES.map((b, i) => Object.assign(KitchenRoomSprites.bottleAt(i), { s: 1 })),
            hose: H.pivot
        };
        Object.assign(this.SLOTS, this.fridgeLayout(), this.potLayout());
        this.BOTTLE_NECK = R.CAM.f * (B.h / 2) / (R.BOTTLES[0].z - R.CAM.z);
        this.HOSE = { pivot: H.pivot, out: H.out, anchor: H.anchor, zoom: 2 };
        this.FEED_SPOT = pr(R.FEED.x, 0, R.FEED.z);

        // ---------- ЭКРАННЫЙ СЛОЙ ----------
        // Доска в руках — проекция доски стола в кадре нарезки
        // (KITCHEN_ROOM.boardShape): в нарезке она ложится ровно на стол.
        const at = R.CHOP.at, sh = R.boardShape(), cc = R.chopCam();
        const onBoard = x => {
            const z = (R.BOARD.z0 + R.BOARD.z1) / 2, p = pr(x, R.boardTop(), z);
            return { x: (p.x - cc.c.x) * cc.s, y: (p.y - cc.c.y) * cc.s - 6 };
        };
        this.FG = {
            // hidden — за нижним правым краем (доска ВЪЕЗЖАЕТ оттуда),
            // away — за верхний: туда её уносят к раковине. sink — у
            // раковины, доска вдоль у левого края (gluttony-sink.js): закрывает
            // кран и бутыли, правее остаётся кастрюля. Влетает снизу слева
            // (sinkFrom), уходит за левый край (sinkAway).
            board: { hidden: { x: 470, y: 1080 }, fridge: { x: at.x, y: 772 },
                     chop: { x: at.x, y: at.y }, away: { x: at.x, y: -220 },
                     sinkFrom: { x: -200, y: 1150 }, sink: { x: 84, y: 356 }, sinkAway: { x: -280, y: 420 } },
            shape: sh,
            // Гнёзда под продукты на доске: три вдоль её средней линии,
            // левее середины — правый край занят ручкой-прорезью. Шаг —
            // под продукт GluttonyMinigame.BOARD_ITEM.
            slots: [-0.172, -0.022, 0.128].map(onBoard),
            // Пищеблок — посреди рабочей части доски (без ручки). Середина
            // продукта поднята: подошва крупного легла бы за передний край.
            blockSlot: (() => {
                const p = onBoard(-0.03), up = this.FOOD_SOLE * this.ITEM * 0.85 * (this.BLOCK_BOARD - 1);
                return { x: p.x, y: p.y - up + 10 };
            })(),
            // Нож: ось у торца ручки, справа от доски. В нижней точке
            // лезвие входит в кучку на доске, а не парит над ней.
            knife: { x: at.x + 99, y: at.y - 42 },
            // Отработавший нож ложится на стол перед доской.
            knifeRest: { x: at.x + 110, y: at.y + 95 },
            // Кнопка с галочкой у холодильника (gluttony-pick.js).
            go: { x: at.x + 146, y: 772 - 44 },
            // Телефон выглядывает из нижнего правого угла общего вида.
            phone: { x: 338, y: 800, rot: -24 }
        };
    },

    // Места в холодильнике. Считаются заново на каждую ступень (dressFridge).
    fridgeLayout() {
        const R = KITCHEN_ROOM, F = R.FRIDGE, D = KITCHEN_FRIDGES.at(), pr = (x, y, z) => R.project(x, y, z);
        const zf = F.z0 + KitchenRoomPaint.FRIDGE_T;
        // Края ряда — от ПРОЁМА, а не от полки в глубине: полка дальше
        // камеры, и её правый конец на экране уже за рамой. Продукты лежат
        // svg-слоем поверх холста и вылезали на раму. Половину крупного
        // продукта — с каждой стороны; слева ещё и карманы открытой двери.
        const m = 0.135 * this.SHELF_SCALE, x0 = pr(F.x0 + F.wall + m + (D.wave ? 0 : 0.03), 1, zf).x, x1 = pr(F.x1 - F.wall - m, 1, zf).x;
        const I = D.ice, a = pr(I.x0, I.y1, zf), b = pr(I.x1, I.y0, zf), u = this.FREEZER_SCALE * this.ITEM;
        return {
            // Полки — в метрах (KITCHEN_ROOM.SHELVES). Полка параллельна
            // камере, поэтому в сцене это ровная горизонталь. sole — где
            // стоит подошва продукта (SOLE_Z от кромки), edge — сама кромка
            // (с неё свисают бирки).
            rows: R.SHELVES.map(r => ({ type: r.type, sole: pr(0, r.y, zf + this.SOLE_Z).y, edge: pr(0, r.y, zf + 0.015).y })),
            // Полка — отрезок: сколько продуктов, столько мест на нём.
            // gap — шаг, когда места вдоволь; tight — ниже него продукты мельчают.
            shelf: { x0, x1, cx: (x0 + x1) / 2, gap: 46, tight: 38 },
            // Пищеблок — посреди проёма морозилки, а не на решётке: он сидит
            // в толще инея. Середина кирпича правее и ниже нуля рисунка.
            freezer: { x: (a.x + b.x) / 2 + 1.5 * u, y: (a.y + b.y) / 2 - 2 * u },
            // Куда указывать на общем виде: середина нижней двери.
            fridgeDoor: pr((F.x0 + F.x1) / 2, D.wave ? KitchenRoomPaint.HEX_Y : F.split * 0.55, F.z0)
        };
    },
    // Холодильник ступени level: каркас, кадр камеры, места, иней, зоны
    // дверей. root — узел кухни; без него меняются только числа. Фон
    // перепекает тот, кто зовёт (GluttonyMinigame.dressFridge).
    dressFridge(level, root) {
        KITCHEN_FRIDGES.wear(level);
        const D = KITCHEN_FRIDGES.at();
        this.FREEZER_SCALE = D.brick;
        this.SHELF_SCALE = D.item;
        Object.assign(this.FOCUS.fridge, KITCHEN_ROOM.fridgeFrame());
        Object.assign(this.SLOTS, this.fridgeLayout());
        if (typeof KitchenIcePaint !== 'undefined') KitchenIcePaint.reset();
        if (root) root.querySelector('#kt-fridge').innerHTML = this.doorZones();
    },
    // Место продукта на полке: row — номер полки, i из n — где на ней.
    // Тесно — продукты мельчают, а не наползают: наползающие невозможно ни
    // разглядеть, ни взять по отдельности.
    shelfSpot(p) {
        const L = this.SLOTS.shelf, row = this.SLOTS.rows[p.row], step = p.n < 2 ? 0 : Math.min(L.gap, (L.x1 - L.x0) / (p.n - 1));
        const scale = this.SHELF_SCALE * Math.min(1, step ? step / L.tight : 1);
        return { x: L.cx + step * (p.i - (p.n - 1) / 2), y: row.sole - this.FOOD_SOLE * this.ITEM * scale, scale, edge: row.edge };
    },

    // Места у кастрюли — в координатах её рисунка (кастрюля у плиты). Где она
    // стоит сейчас, пересчитывает potSlots. Кастрюли разного роста, поэтому
    // считается заново на каждую ступень (dressPot); всё — «прямо перед
    // камерой» (KITCHEN_ROOM.projectRound), как и её рисунок.
    potLayout() {
        const R = KITCHEN_ROOM, P = R.POT, top = R.COUNTER.h + R.COUNTER.top, pp = (x, y, z) => R.projectRound(x, y, z, P.x, P.z);
        const mouth = pp(P.x, top + P.h, P.z), rpx = pp(P.x + P.r, top + P.h, P.z).x - mouth.x, bottom = pp(P.x, top, P.z - P.r);
        return {
            // Середина корпуса, а не горловина: над горловиной висит ложка, и
            // её зона захвата забирала касание «понести кастрюлю».
            pot: { x: mouth.x, y: (mouth.y + bottom.y) / 2 + 6 },
            // Зона кастрюли ШИРЕ кастрюли и уходит ЗА ВЕРХ кадра: жидкость
            // держат над кастрюлей, кучку отпускают сверху — промаха по
            // вертикали нет. Левая кромка не доходит до бутылей: иначе
            // бутыль начинала бы лить, стоя на своём месте. Узкий ковшик
            // ловит той же ширины, что и нержавейка: целиться не нужно.
            potZone: { x: mouth.x - Math.max(rpx, 52) - 22, y: mouth.y - 700, w: 2 * Math.max(rpx, 52) + 60, h: 700 + (bottom.y - mouth.y) + 12 },
            // Струя целится в САМУ горловину.
            potMouth: mouth,
            spoon: { x: mouth.x, y: mouth.y + 4 }
        };
    },
    // Кастрюля ступени level: её размеры — в каркас (по ним считаются
    // горловина, уровень, обрезка), рисунок — в узел. root — узел кухни; без
    // него меняются только числа. Кадры камеры (FOCUS) остаются прежними:
    // ковшик на плите и ДОЛЖЕН выглядеть маленьким.
    dressPot(level, root) {
        const P = KITCHEN_ROOM.POT, k = KitchenPotPaint.at(level), SP = KitchenRoomSprites;
        KitchenPotPaint.now = level; P.r = k.r; P.h = k.h;
        Object.assign(this.SLOTS, this.potLayout());
        if (typeof KitchenHeldPaint !== 'undefined') { Object.assign(KitchenHeldPaint.POT, KitchenPotPaint.heldGeo(level)); KitchenHeldPaint.cache = null; }
        if (!root) return;
        const q = id => root.querySelector('#' + id), m = this.SLOTS.potMouth, b = this.POT_BASE;
        q('kt-pot-art').innerHTML = SP.image(SP.pot());
        q('kt-pot-heat').innerHTML = SP.image(SP.potHeat());
        q('kt-pot-clip').firstElementChild.setAttribute('d', this.potRim());
        q('kt-pot-grab').innerHTML = this.potGrab();
        const R = KITCHEN_ROOM, y = R.COUNTER.h + R.COUNTER.top + 0.004 + P.h - 0.004, arc = [];
        for (let i = 0; i <= 30; i++) { const a = Math.PI * (1.03 + 0.94 * i / 30), p = R.projectRound(P.x + Math.cos(a) * (P.r + 0.004), y, P.z + Math.sin(a) * (P.r + 0.004), P.x, P.z); arc.push(p.x.toFixed(1) + ' ' + p.y.toFixed(1)); }
        q('kt-stir-arc').setAttribute('d', 'M' + arc.join('L'));
        q('kt-steam').setAttribute('transform', `translate(${m.x.toFixed(1)} ${(m.y + 4).toFixed(1)})`);
        q('kt-spoon-rig').innerHTML = this.spoonArt();
    },
    potGrab() {
        const R = KITCHEN_ROOM, P = R.POT, b = this.POT_BASE, m = this.SLOTS.potMouth, r = Math.max(52, R.projectRound(P.x + P.r, R.COUNTER.h + R.COUNTER.top, P.z, P.x, P.z).x - b.x);
        return ktGrab(r * 1.5, r * 1.25, (m.y + b.y) / 2, b.x);
    },

    // Цвет жидкости: бутыли, струи и уровня в кастрюле. Один источник на
    // все три — иначе налитое из красной бутыли оказывается жёлтым.
    liquid(key) {
        const s = ktScene();
        return s[key] || s.broth;
    },

    // ---------- ГДЕ СТОИТ КАСТРЮЛЯ ----------
    // Рисунок кастрюли один — у плиты (KITCHEN_ROOM.POT), начало — середина
    // дна (POT_BASE). К раковине (SINK_POT) его переносят и уменьшают по
    // глубине: «прямо перед камерой» кастрюля на любом месте — та же
    // картинка, другого размера. Две отдельные кастрюли пришлось бы
    // подменять посреди переноса.
    POT_BASE: null,
    potPlace(name) {
        const R = KITCHEN_ROOM, P = R.POT, at = name === 'sink' ? R.SINK_POT : P;
        const q = R.project(at.x, R.COUNTER.h + R.COUNTER.top, at.z);
        return { x: q.x, y: q.y, k: (P.z - R.CAM.z) / (at.z - R.CAM.z) };
    },
    // Места у кастрюли (середина, горловина, зона налива, ложка) там, где она
    // стоит сейчас, — в координатах сцены.
    potSlots(name) {
        const S = this.SLOTS, o = this.POT_BASE, p = this.potPlace(name), z = S.potZone;
        const T = q => ({ x: p.x + (q.x - o.x) * p.k, y: p.y + (q.y - o.y) * p.k });
        const a = T(z);
        return { pot: T(S.pot), mouth: T(S.potMouth), spoon: T(S.spoon), k: p.k,
                 zone: { x: a.x, y: a.y, w: z.w * p.k, h: z.h * p.k } };
    },

    // ---------- КАСТРЮЛЯ: ГОРЛОВИНА И УРОВЕНЬ ----------
    // Камера выше кастрюли и смотрит в неё сверху, поэтому жидкость видна
    // В ГОРЛОВИНЕ: поверхность — круг на своей высоте, обрезанный по
    // внутреннему краю обода (ближнюю часть закрывает передняя стенка).
    ring(y, r, n) {
        const R = KITCHEN_ROOM, P = R.POT, pts = [];
        for (let i = 0; i < (n || 40); i++) {
            const a = i / (n || 40) * Math.PI * 2;
            const q = R.projectRound(P.x + Math.cos(a) * r, y, P.z + Math.sin(a) * r, P.x, P.z);
            pts.push(q.x.toFixed(1) + ' ' + q.y.toFixed(1));
        }
        return 'M' + pts.join(' L') + ' Z';
    },
    potRim() {
        const R = KITCHEN_ROOM, P = R.POT;
        return this.ring(R.COUNTER.h + R.COUNTER.top + 0.004 + P.h, P.r * 0.93);
    },
    // level: 0…1. Сознательный отход от правды ради читаемости: камера
    // заглядывает в горловину всего на ~5 см (ниже поверхность закрыта
    // передней стенкой), и честный уровень появлялся бы только у самого
    // края. Поэтому весь налив идёт в видимой полосе: от «тонкий серп у
    // дальней стенки» до «чуть ниже обода». Выше обода не поднимается —
    // дойдя до него, жидкость закрывала обод, и кастрюля читалась стаканом.
    POT_SHOW: { from: 0.05, to: 0.012 },   // метров ниже обода: пусто → полно
    // Высота поверхности в метрах при уровне level.
    potLevelY(level) {
        const R = KITCHEN_ROOM, P = R.POT, rim = R.COUNTER.h + R.COUNTER.top + 0.004 + P.h, S = this.POT_SHOW;
        return rim - S.from + Math.max(0, Math.min(1, level || 0)) * (S.from - S.to);
    },
    potSurface(level) {
        if (!(level > 0)) return '';
        return this.ring(this.potLevelY(level), KITCHEN_ROOM.POT.r * 0.93);
    },
    // Куда бьёт струя — точка на поверхности ближе к дальней стенке: её видно
    // и при низком уровне (ближнюю часть поверхности закрывает передняя
    // стенка). Пока струя целилась в середину обода, она обрывалась над
    // жидкостью, и брызгам было не от чего отскакивать.
    //
    // lx — где по горизонтали горлышко (в координатах рисунка кастрюли):
    // жидкость падает под него, а не загибается к середине. Край поверхности
    // не берётся — там струя упиралась бы в стенку.
    potImpact(level, lx) {
        const R = KITCHEN_ROOM, P = R.POT, r = P.r * 0.93;
        const q = R.projectRound(P.x - r * 0.1, this.potLevelY(level), P.z + r * 0.32, P.x, P.z);
        const box = lx == null ? null : this.potSurfaceBox(level);
        if (!box) return q;
        const x = Math.max(box.x - box.rx * 0.62, Math.min(box.x + box.rx * 0.62, lx));
        const u = (x - box.x) / box.rx;
        return { x, y: box.y - box.ry * 0.42 * Math.sqrt(Math.max(0, 1 - u * u)) };
    },
    // Точка рисунка кастрюли (координаты у плиты) → сцена там, где кастрюля
    // стоит сейчас, и обратно.
    potToScene(name, q) {
        const o = this.POT_BASE, p = this.potPlace(name);
        return { x: p.x + (q.x - o.x) * p.k, y: p.y + (q.y - o.y) * p.k };
    },
    sceneToPot(name, q) {
        const o = this.POT_BASE, p = this.potPlace(name);
        return { x: o.x + (q.x - p.x) / p.k, y: o.y + (q.y - p.y) / p.k };
    },

    // Та же поверхность рамкой: середина и полуоси на экране сцены — по ней
    // раскладываются пузырьки (gluttony-stove.js).
    potSurfaceBox(level) {
        if (!(level > 0)) return null;
        const R = KITCHEN_ROOM, P = R.POT, y = this.potLevelY(level), r = P.r * 0.93;
        const pp = (x, z) => R.projectRound(x, y, z, P.x, P.z);
        const c = pp(P.x, P.z), a = pp(P.x + r, P.z), f = pp(P.x, P.z + r), n = pp(P.x, P.z - r);
        return { x: c.x, y: (f.y + n.y) / 2, rx: a.x - c.x, ry: (n.y - f.y) / 2 };
    },

    // ---------- ЗОНЫ «ЗАКРЫТЬ ТАПОМ» ----------
    // Открытые двери; у холодильника без дверей — светящаяся плитка на
    // перемычке под морозилкой (та же, что нажимали, открывая) и вся рама.
    doorZones() {
        const R = KITCHEN_ROOM, F = R.FRIDGE, D = KITCHEN_FRIDGES.at();
        const poly = p => `<polygon points="${p}" fill="#000" fill-opacity="0" pointer-events="all"/>`;
        if (D.wave) {
            const q = (x, y) => { const p = R.project(x, y, F.z0); return p.x.toFixed(1) + ',' + p.y.toFixed(1); };
            const rect = (x0, y0, x1, y1) => poly([q(x0, y0), q(x1, y0), q(x1, y1), q(x0, y1)].join(' '));
            const b = R.project((F.x0 + F.x1) / 2, F.split, F.z0 + KitchenRoomPaint.FRIDGE_T);
            return `<g id="kt-door-freezer"><circle cx="${b.x.toFixed(1)}" cy="${b.y.toFixed(1)}" r="17" fill="#000" fill-opacity="0" pointer-events="all"/>${rect(F.x0 - 0.1, D.ice.y1 + 0.02, F.x1 + 0.1, F.h + 0.3)}</g>
                <g id="kt-door-main">${rect(F.x0 - 0.3, 0, F.x0 + F.wall, D.ice.y1 + 0.02)}${rect(F.x1 - F.wall, 0, F.x1 + 0.3, D.ice.y1 + 0.02)}</g>`;
        }
        return `<g id="kt-door-freezer">${D.single ? '' : poly(this.doorZone(F.split + 0.008, F.h))}</g>
            <g id="kt-door-main">${poly(this.doorZone(0.07, D.single ? F.h : F.split - 0.008))}</g>`;
    },
    doorZone(b0, b1) {
        const R = KITCHEN_ROOM, F = R.FRIDGE, th = Math.PI * KitchenRoomPaint.FRIDGE_OPEN;
        const Fo = (a, b) => R.project(F.x0 + (a - F.x0) * Math.cos(th), b, F.z0 - (a - F.x0) * Math.sin(th));
        return [Fo(F.x0, b0), Fo(F.x1, b0), Fo(F.x1, b1), Fo(F.x0, b1)]
            .map(q => q.x.toFixed(1) + ',' + q.y.toFixed(1)).join(' ');
    },

    // ================= СЦЕНА =================
    // Только живое. Порядок = глубина: струя — поверх кастрюли, бутыли —
    // поверх струи (её льют из горлышка), продукты и ложка — поверх всего.
    scene() {
        const SP = KitchenRoomSprites, S = this.SLOTS, R = KITCHEN_ROOM, P = R.POT;
        const s = ktScene(), top = R.COUNTER.h + R.COUNTER.top;
        const m = S.potMouth, base = this.POT_BASE;
        const H = this.HOSE;
        return `
        <defs>
            <!-- «Гуашь»: размытие плюс резкий порог по альфе — шарики струи
                 сливаются в одну текучую массу. -->
            <filter id="kt-goo" x="-25%" y="-15%" width="150%" height="130%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="2.4" result="b"/>
                <feColorMatrix in="b" type="matrix" values="
                    1 0 0 0 0
                    0 1 0 0 0
                    0 0 1 0 0
                    0 0 0 22 -8"/>
            </filter>
            <clipPath id="kt-pot-clip"><path d="${this.potRim()}"/></clipPath>
            <!-- Поверхность в кастрюле: дальний край светлее — в нём
                 отражается окно, ближний уходит в глубину. Цвета ставит
                 налив (GluttonyMinigame.liquidColors). -->
            <linearGradient id="kt-fill-g" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="${s.broth.hi}"/>
                <stop offset="0.5" stop-color="${s.broth[500]}"/>
                <stop offset="1" stop-color="${s.broth.lo}"/>
            </linearGradient>
            <radialGradient id="kt-bub-g">
                <stop offset="0" stop-color="${ktScene().food.spec}" stop-opacity="0"/>
                <stop offset="0.68" stop-color="${ktScene().food.spec}" stop-opacity="0.14"/>
                <stop offset="1" stop-color="${ktScene().food.spec}" stop-opacity="0.75"/>
            </radialGradient>
        </defs>

        <!-- Холодильник: рисует выпечка и живой слой дверей
             (KitchenRoomLayer). Здесь только зоны открытых дверей: тап по
             дверце закрывает холодильник тем же жестом, что открывал. -->
        <g id="kt-fridge" class="kt-hot">
            ${this.doorZones()}
        </g>

        <!-- Доска на столе. Как только её забирают в руки, гаснет: лежать
             на столе и ехать к игроку одновременно она не может. -->
        <g id="kt-table-set">${SP.image(SP.boardTable())}</g>

        <!-- Конфорка раскаляется, когда на плиту приносят нарезанное (п. 3.8):
             стеклокерамика, спираль под стеклом — тёмная вишня наплывает в
             раскалённую (kitchen.css). Центр закрывает сама кастрюля. -->
        <g id="kt-flame" opacity="0">
            <g class="kt-heat-0">${SP.image(SP.burner(0))}</g>
            <g class="kt-heat-1">${SP.image(SP.burner(1))}</g>
        </g>

        <!-- Кастрюля: рисунок — у плиты, начало — середина дна; где она стоит
             (у плиты или у раковины), задаёт перенос и масштаб #kt-pot
             (KITCHEN_ART.potPlace). -->
        <g id="kt-pot" class="kt-hot"><g transform="translate(${(-base.x).toFixed(1)} ${(-base.y).toFixed(1)})">
            <!-- Кастрюля купленной ступени: рисунок ставит dressPot. Качается
                 на плите вся целиком, с супом и ложкой, — #kt-pot-sway. -->
            <g id="kt-pot-sway">
            <g id="kt-pot-art"></g>
            <g id="kt-pot-heat"></g>
            <g clip-path="url(#kt-pot-clip)">
                <path id="kt-pot-fill" d="" fill="url(#kt-fill-g)" opacity="0.95"/>
                <!-- Блик окна на поверхности и мениск: жидкость чуть
                     взбирается по стенке, и у дальнего края светлая кромка
                     (п. 10). Ближнюю часть кромки закрывает передняя стенка. -->
                <ellipse id="kt-pot-glint" rx="0" ry="0" fill="${s.broth.hi}" opacity="0"/>
                <path id="kt-pot-men" d="" fill="none" stroke="${s.broth.hi}" stroke-width="1.6" opacity="0.85"/>
                <!-- Воронка от ложки (п. 12): спирали и впадина в единичном
                     круге, растянутом на поверхность; крутит их помешивание. -->
                <g id="kt-swirl" opacity="0">${this.swirlArt()}</g>
                <!-- Пена от венчика и миксера (п. 2.10). -->
                <g id="kt-foam" opacity="0">${KitchenFoamPaint.image()}</g>
                <!-- Куски в кипящем супе: всплывают, качаются, кружатся по ходу
                     ложки (gluttony-stir.js). -->
                <g id="kt-pot-chunks"></g>
                <!-- Круги — отражение окна в ряби: светлые, а не цвета
                     жидкости, иначе тонули в светлой дальней части. -->
                <!-- Куски, упавшие с горки, плавают и тонут (п. 11). -->
                <g id="kt-pot-float"></g>
                <g id="kt-pot-rings" fill="none" opacity="0.5"></g>
                <g id="kt-bubbles" opacity="0"></g>
            </g>
            <path id="kt-stir-arc" d="" pathLength="100" fill="none" stroke="${PALETTE.kitchenPots.gold.hi}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0 200" opacity="0"/>
            <!-- Подброшенные куски: выше борта, поэтому вне обрезки. -->
            <g id="kt-pot-hop"></g>
            <!-- Ложка стоит В кастрюле: всё, что ниже поверхности, обрезано,
                 поэтому сквозь переднюю стенку её не видно (п. 12). -->
            <g id="kt-spoon" opacity="0"><g id="kt-spoon-rig"></g></g>
            </g>
            <g id="kt-steam" opacity="0" transform="translate(${m.x.toFixed(1)} ${(m.y + 4).toFixed(1)})">${this.steamArt()}</g>
            <g id="kt-pot-grab">${this.potGrab()}</g>
        </g></g>

        <!-- Струя целится в горловину и стоит ПОСЛЕ кастрюли: спрятанная за
             стенку, она обрывалась на кромке и читалась «льётся мимо». -->
        <g id="kt-pour-blobs" filter="url(#kt-goo)"></g>
        <g id="kt-pour-glint" opacity="0.6"></g>
        <!-- Брызги над кастрюлей: летят выше обода, поэтому вне её обрезки;
             круги от них расходятся в самой кастрюле (#kt-pot-rings). -->
        <g id="kt-pour-spray"></g>

        <!-- Кран: смеситель в выпечке, лейку вытягивают на шланге. Пока она
             на месте, шланга нет — он внутри излива. Шланг в стальной
             оплётке: одна линия, нарисованная четырьмя штрихами (край,
             тело, оплётка, блик) — путь у них общий, двигается один. -->
        <g id="kt-hose" class="kt-hot">
            <defs><path id="kt-hose-line" d=""/></defs>
            <g fill="none" stroke-linecap="round">
                <use href="#kt-hose-line" stroke="${s.chrome[900]}" stroke-width="5.6"/>
                <use href="#kt-hose-line" stroke="${s.chrome[500]}" stroke-width="3.9"/>
                <use href="#kt-hose-line" stroke="${s.chrome[700]}" stroke-width="3.9" stroke-dasharray="1.1 1.4" stroke-linecap="butt"/>
                <use href="#kt-hose-line" stroke="${s.chrome[100]}" stroke-width="0.9" transform="translate(-0.7 -0.9)" opacity="0.75"/>
            </g>
            <g id="kt-nozzle">
                ${SP.image(SP.tapHead())}
                ${ktGrab(22, 26, H.pivot.y, H.pivot.x)}
            </g>
        </g>

        <!-- Бутыли на подоконнике над мойкой. Стоят ПОСЛЕ кастрюли, хоть и
             дальше её: на месте они с ней не пересекаются, а взятую бутыль
             держат над горловиной — за кастрюлей она уходила бы «внутрь». -->
        <g id="kt-bottles"></g>

        <g id="kt-loose"></g>
        `;
    },

    // Мешалка в кастрюле (п. 12). Рисунок — холстом
    // (KitchenStirrers, у каждой кастрюли своя), позу ставит
    // GluttonyMinigame.poseSpoon:
    //   #kt-spoon-pose  — точка, где ручка входит в суп;
    //   #kt-spoon-rot   — наклон ручки;
    //   обрезка #kt-spoon-cut — всё ниже этой точки под супом;
    //   #kt-spoon-slide — насколько мешалка погружена (кончик ниже на столько).
    // Мокрая часть — та же картинка потемнее, открытая снизу (kt-spoon-wet);
    // мениск — колечко супа вокруг ручки, оно и прячет линию обрезки.
    // Механизм на борту (rig) не ходит за пальцем, а стоит: у него своя
    // постановка (STIR_MOVES.crank).
    spoonArt() {
        const T = KitchenStirrers, t = T.of(KitchenPotPaint.at(KitchenPotPaint.now)), s = ktScene().broth, call = f => (t[f] ? t[f].call(T, t) : '');
        const cut = `<defs><clipPath id="kt-spoon-cut"><rect x="-90" y="-300" width="180" height="300"/></clipPath>
            <clipPath id="kt-spoon-wetcut"><rect id="kt-spoon-wet" x="-60" y="-40" width="120" height="44"/></clipPath></defs>`;
        if (t.rig) return `${cut}${call('blades')}<g id="kt-spoon-pose">${T.dry(t)}${call('parts')}</g>`;
        const men = (t.at || [0]).map(x => `<ellipse cx="${x}" rx="${t.men}" ry="${(t.men * 0.29).toFixed(2)}"/>`).join('');
        return `${cut}<g id="kt-spoon-pose">
        <g id="kt-spoon-rot"><g clip-path="url(#kt-spoon-cut)"><g id="kt-spoon-slide">
            ${call('under')}${T.dry(t)}<g clip-path="url(#kt-spoon-wetcut)">${T.wet(t)}</g>${call('parts')}
        </g></g></g>
        ${call('top')}
        <g id="kt-spoon-men" fill="${s[500]}" stroke="${s.hi}" stroke-width="0.45" opacity="0">${men}</g>
    </g><path id="kt-rig-stream" d="" fill="none" stroke="${s[500]}" stroke-linecap="round" opacity="0"/>`;
    },

    // Воронка: картинка спиралей в единичном круге (KitchenSwirlPaint);
    // растягивает её на поверхность и крутит GluttonyMinigame.swirlView.
    swirlArt() {
        return `<g id="kt-swirl-rot">${KitchenSwirlPaint.image()}</g>`;
    },

    // Пар: шесть струек над горловиной; сколько из них идёт, решает класс
    // #kt-steam (lv1…lv3, kitchen.css). Задержки разные — струйки не
    // поднимаются строем.
    steamArt() {
        const at = [-14, 12, -3, 22, -24, 5], out = [];
        at.forEach((x, i) => {
            const t = `animation-duration:${(2.6 + (i % 3) * 0.45).toFixed(2)}s;animation-delay:${(i * 0.55).toFixed(2)}s`;
            out.push(`<g class="kt-steam-${i < 2 ? 1 : i < 4 ? 2 : 3}" transform="translate(${x} 0)">`
                + `<g class="kt-wisp" style="${t}">${KitchenSteamPaint.image(i % 3)}</g></g>`);
        });
        return out.join('');
    },

    // Нож ступени level: ось в нуле, клинок влево, рукоять вправо. Рисунок —
    // холстом (kitchen-knife-paint.js). live — нож в руках: к картинке
    // добавляются блик под маской клинка (#kt-knife-glint) и тень на доске
    // (#kt-knife-shadow, вне поворота ножа); их ставит по углу
    // GluttonyMinigame.poseKnife. На витрине магазина — одна картинка.
    // У пилы вместо блика живые цепь и шнур стартера (gluttony-saw.js).
    knifeArt(id, level, live) {
        const KP = KitchenKnifePaint, k = KP.at(level), c = KP.SAW.cord;
        if (!live) return k.saw ? KP.sawWhole(level) : KP.knife(level);
        // Клуб дыма — мягкий: ровный круг читался мыльным пузырём.
        const smoke = PALETTE.kitchenScene.knife.saw.smoke;
        if (k.saw) return `<defs><radialGradient id="kt-saw-smoke">
                <stop offset="0" stop-color="${smoke}" stop-opacity="0.95"/><stop offset="0.55" stop-color="${smoke}" stop-opacity="0.6"/>
                <stop offset="1" stop-color="${smoke}" stop-opacity="0"/></radialGradient></defs>
            ${KP.knife(level)}${KP.sawChain('kt-saw')}
            <path id="kt-saw-cord" fill="none" stroke="${PALETTE.kitchenScene.knife.saw.black}" stroke-width="2.4" stroke-linecap="round"/>
            <g id="kt-saw-grip" transform="translate(${c.x} ${c.y})">${KP.sawGrip()}</g>`;
        return KP.solid(level, id);
    },

    // ---------- КНОПКА «ДАЛЬШЕ» ----------
    // Выпуклая эмалевая, того же зелёного, что кнопки покупки в телефоне:
    // во всей кухне зелёное и круглое значит «да, поехали». Зона касания
    // больше самой кнопки.
    goButton() {
        const P = PALETTE.kitchenApp, W = P.card, sh = PALETTE.kitchenRoom.shadow, mix = (a, b, t) => KitchenRoomPaint.mix(a, b, t);
        const tick = 'M-13 0.5 L-4.5 9.5 L13.5 -10';
        return `<defs>
            <radialGradient id="kt-go-face" cx="0.38" cy="0.26" r="0.85"><stop offset="0" stop-color="${mix(P.brand, W, 0.45)}"/>
                <stop offset="0.45" stop-color="${P.brand}"/><stop offset="1" stop-color="${P.brandLo}"/></radialGradient>
            <linearGradient id="kt-go-rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${W}"/>
                <stop offset="1" stop-color="${mix(W, sh, 0.28)}"/></linearGradient></defs>
            <ellipse cx="3" cy="9" rx="32" ry="29" fill="${sh}" opacity="0.28"/>
            <g id="kt-go-cap">
                <circle r="32" fill="url(#kt-go-rim)" stroke="${sh}" stroke-opacity="0.45" stroke-width="1"/>
                <circle r="26.5" fill="url(#kt-go-face)" stroke="${mix(P.brandLo, sh, 0.35)}" stroke-width="1.2"/>
                <path d="M-19 -9 A21 21 0 0 1 15 -14.5 A30 30 0 0 0 -19 -9 Z" fill="${W}" opacity="0.6"/>
                <path d="${tick}" transform="translate(0 2)" fill="none" stroke="${mix(P.brandLo, sh, 0.4)}" stroke-opacity="0.55" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="${tick}" fill="none" stroke="${W}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
            </g>
            <circle r="44" fill="#000" fill-opacity="0" pointer-events="all"/>`;
    },

    // Доска вдоль у раковины — в этом масштабе: кверху сужается и закрывает
    // бутыли на подоконнике, книзу — кран; правее остаётся кастрюля.
    BOARD_LONG_S: 1.1,

    // ================= ПЕРЕДНИЙ ПЛАН =================
    // Доска, нож и телефон в координатах ЭКРАНА: они ближе камеры.
    foreground() {
        const sh = this.FG.shape;
        const pt = p => p.x.toFixed(1) + ',' + p.y.toFixed(1);
        // Ручка — правый край доски, полоса шириной 70: единственное место,
        // которое никогда не занято продуктом.
        const gx = Math.max(sh.nr.x, sh.fr.x) - 70;
        const long = KitchenRoomSprites.longShape(this.BOARD_LONG_S);
        return `
        <!-- ДОСКА. Та же, что лежит на столе: проекция доски стола камерой
             нарезки, нарисованная тем же художником. Всё, что на неё
             кладут, лежит ВНУТРИ группы и уезжает вместе с ней. Толчок от
             удара ножа — на внутренней группе: позицию держит внешняя. -->
        <g id="kt-board" class="kt-fg-board"><g id="kt-board-body">
            <!-- Сама доска и её зоны — в #kt-board-turn: у раковины доску
                 поворачивают вдоль края (gluttony-sink.js), а то, что на ней
                 лежит, стоит прямо. Зоны захвата идут ДО продуктов: стоя
                 выше, они съедали касания по тому, что на доске лежит. -->
            <!-- Рисунок доски вдоль печётся не здесь, а у раковины
                 (GluttonyMinigame.warmLongBoard): при открытии игры он лишний. -->
            <g id="kt-board-long" style="display:none">
                <g id="kt-board-long-art"></g>
                <polygon points="${long.zone}" fill="#000" fill-opacity="0" pointer-events="all"/>
            </g>
            <g id="kt-board-turn">
                ${KitchenRoomSprites.boardHeld()}
                <polygon points="${pt(sh.fl)} ${pt(sh.fr)} ${pt(sh.nr)} ${pt(sh.br)} ${pt(sh.bl)} ${pt(sh.nl)}"
                         fill="#000" fill-opacity="0" pointer-events="all"/>
                <rect id="kt-board-grip" x="${gx.toFixed(1)}" y="${(sh.fl.y - 20).toFixed(1)}" width="90"
                      height="${(sh.br.y - sh.fl.y + 40).toFixed(1)}" fill="#000" fill-opacity="0" pointer-events="all"/>
            </g>
            <!-- Огрызок доски после бензопилы (gluttony-saw.js, boardWreck). -->
            <g id="kt-board-stub" style="display:none"></g>
            <g id="kt-board-items"></g>
        </g></g>

        <!-- НОЖ (gluttony-knife.js). Рисунок лежит боком, а в руке встаёт
             поперёк доски матрицей на kt-knife-arm. Тень — вне неё: она
             лежит на доске, а не вертится с ножом. Сам рисунок кладёт по
             ступени GluttonyMinigame.dressKnife. -->
        <g id="kt-knife-swish" fill="${PALETTE.kitchenScene.knife.bladeHi}" pointer-events="none"></g>
        <g id="kt-knife" opacity="0">
          <g id="kt-knife-shadow"></g>
          <g id="kt-knife-arm">
            <g id="kt-knife-art"></g>
          </g>
        </g>

        <!-- КНОПКА «ДАЛЬШЕ» у холодильника: встаёт на конец доски, где ручка
             (продуктов там не бывает), когда есть что резать. -->
        <g transform="translate(${this.FG.go.x} ${this.FG.go.y})"><g id="kt-go" style="display:none">${this.goButton()}</g></g>

        <!-- ТЕЛЕФОН. Вход в магазин (KITCHEN.shop), рисунок —
             KitchenShopArt.corner. Зона захвата ШИРЕ корпуса и уходит за
             край: палец целится в то, что видно, а видна только часть. -->
        <g id="kt-phone" class="kt-phone">
            <rect x="-64" y="-120" width="128" height="240" rx="22"
                  fill="#000" fill-opacity="0" pointer-events="all"/>
            ${KitchenShopArt.corner()}
        </g>

        <!-- УКАЗАТЕЛЬ. Живёт в переднем плане и ПОСЛЕДНИМ: в сцене он
             оказывался ПОД доской и ножом. Заодно один слой снимает вопрос
             масштаба: в сцене кольцо меняло размер вместе с наездом камеры,
             здесь оно всегда одного размера. -->
        <g id="kt-hint" opacity="0" pointer-events="none">
            <path id="kt-hint-line" d="" fill="none" stroke="${ktPal().flame[100]}"
                  stroke-width="6" stroke-linecap="round" stroke-dasharray="13 16" opacity="0.9"/>
            <g id="kt-hint-ring">
              <g id="kt-hint-pulse">
                <circle r="44" fill="none" stroke="${ktPal().flame[300]}" stroke-width="7" opacity="0.95"/>
                <circle r="44" fill="none" stroke="${ktPal().flame[100]}" stroke-width="2.5"/>
              </g>
            </g>
        </g>
        `;
    },

};

KITCHEN_ART.layout();

if (typeof window !== 'undefined') {
    window.KITCHEN_ART = KITCHEN_ART;
}
