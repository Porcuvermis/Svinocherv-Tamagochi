// ================= ЧРЕВОУГОДИЕ: ГОТОВКА =================
// Холодильник, доска, нарезка, плита, помешивание.
// Продолжение GluttonyMinigame (gluttony.js): свойства добавляются на тот же
// объект, `this` в методах — он же. Подключается сразу после gluttony.js.
Object.assign(GluttonyMinigame, {

    // ================= ХОЛОДИЛЬНИК =================
    openFridge() {
        this.showPhone(false);
        this.phase = 'fridge';
        this.setCamera('fridge');
        // Доска со стола уходит В РУКИ: со стола она пропадает, когда стол
        // уехал за край кадра (≈170 мс), — до того, как въедет доска в
        // руках. Гасла посреди кадра — «тает в воздухе».
        this.whileOut([this.boxOf('kt-table-set')], () => { if (this.phase === 'fridge') this.setOpacity('kt-table-set', 0); });
        this.el('kt-fridge').classList.add('open');
        // Продукты лежат в холодильнике с самого начала, а показывает их
        // открывающаяся дверь (fridgeClip). Раньше они выскакивали по одному,
        // когда двери уже разошлись, — игрок: «появляются из воздуха».
        this.fridgeDrop();
        this.fridgeClip(0, 0);
        this.fillShelves();
        this.doors(1);
        // Доска въезжает снизу-справа ПОСЛЕ открытия: сначала игрок видит,
        // что холодильник открылся, и только потом — куда класть.
        setTimeout(() => {
            this.boardEnter(KITCHEN_ART.FG.board.hidden, KITCHEN_ART.FG.board.fridge);
        }, 260);
        this.touched();
    },

    // Продукты обрезаются по краю двери: левее — дверь, правее — видно.
    // Холодильник закрыли — продукты убираются, когда двери сошлись, а не
    // в тот же миг (пропадали бы на глазах, пока дверь ещё открыта).
    fridgeClip(lo, hi) {
        const loose = this.el('kt-loose');
        if (!loose) return;
        if (lo >= 0.999 && hi >= 0.999) { loose.removeAttribute('clip-path'); return; }
        if (lo <= 0.001 && hi <= 0.001 && this._fridgeGone) { this.fridgeDrop(); return; }
        let cp = this.el('kt-fridge-clip');
        if (!cp) {
            const ns = 'http://www.w3.org/2000/svg';
            cp = document.createElementNS(ns, 'clipPath');
            cp.id = 'kt-fridge-clip';
            cp.setAttribute('clipPathUnits', 'userSpaceOnUse');
            cp.innerHTML = '<rect y="-2000" width="4000" height="1"/><rect width="4000" height="4000"/>';
            loose.parentNode.insertBefore(cp, loose);
        }
        const R = KITCHEN_ROOM, F = R.FRIDGE, L = KitchenRoomLayer;
        const ys = R.project(F.x0, F.split, F.z0).y, [up, low] = cp.children;
        up.setAttribute('x', L.doorCover(hi, true).toFixed(1));
        up.setAttribute('height', (ys + 2000).toFixed(1));
        low.setAttribute('x', L.doorCover(lo, false).toFixed(1));
        low.setAttribute('y', ys.toFixed(1));
        loose.setAttribute('clip-path', 'url(#kt-fridge-clip)');
    },
    // Убрать всё, что лежит в холодильнике: продукты, отпечатки, поднятое.
    fridgeDrop() {
        this._fridgeGone = false;
        Array.from(this.el('kt-loose').children).forEach(n => {
            if (['fridge', 'ghost', 'lifted'].indexOf(n.dataset.where) !== -1) n.remove();
        });
        this.el('kt-loose').removeAttribute('clip-path');
    },

    // Закрыть можно тапом по открытой дверце — так же, как открывали.
    // Двери холодильника (KitchenRoomLayer): 0 — закрыты, 1 — открыты.
    doors(to) {
        if (typeof KitchenRoomLayer !== 'undefined') KitchenRoomLayer.doors(to);
    },

    closeFridge() {
        this.landAll();
        this.el('kt-fridge').classList.remove('open');
        this.doors(0);
        this.boardTo(KITCHEN_ART.FG.board.hidden, { exit: true });
        // С полок уходит всё: продукты, отпечатки в инее и поднятые, — но
        // когда двери сошлись (fridgeClip). Раньше отпечатки оставались до
        // следующего открытия — поверх новых продуктов.
        this._fridgeGone = true;
        // Всё, что успели положить, возвращается: игрок закрыл холодильник,
        // значит передумал готовить, а не потерял продукты.
        this.el('kt-board-items').innerHTML = '';
        this.onBoard = [];
        this.showPhone(true);
        this.phase = 'overview';
        this.goSync();
        this.setCamera('overview');
        // Доска возвращается на стол: передумали — значит и не брали. Пока
        // стол за краем кадра (сразу), и камера привозит его уже с доской.
        // Проявлялась на 300-й мс посреди кадра — «из воздуха».
        this.whileOut([this.boxOf('kt-table-set')], () => { if (this.phase === 'overview') this.setOpacity('kt-table-set', 1); });
        this.touched();
    },

    fillShelves() {
        const loose = this.el('kt-loose');
        const pantry = (GameState.data && GameState.data.pantry) || {};
        const S = KITCHEN_ART.SLOTS;

        // Сначала собираем, ЧТО вообще есть, и только потом раскладываем.
        // Раскладка знает число продуктов на полке заранее — иначе она не
        // может ни расставить их по всей полке, ни ужать, когда их много.
        const shelves = { meat: [], veg: [], spice: [] };
        const frozen = [];
        Object.keys(KITCHEN.ingredients).forEach(key => {
            const item = KITCHEN.ingredients[key];
            if (!item.infinite && !((pantry[key] || 0) > 0)) return;
            (item.frozen ? frozen : (shelves[item.type] || [])).push(key);
        });

        // Продукты лежат на местах сразу, без отскока: их открывает дверь
        // (fridgeClip). Отскок по очереди, когда дверь уже открыта, читался
        // появлением из воздуха.
        const put = (key, spot, scale, type) => {
            const g = this.spawnItem(key, spot, scale, loose);
            g.dataset.home = JSON.stringify(spot);
            g.dataset.where = 'fridge';
            g.dataset.type = KITCHEN.ingredients[key].type;
            // Бирка — на кромке своей полки, в единицах продукта на полке.
            if (type) g.dataset.tag = ((S.shelfEdge[type] - spot.y) / scale).toFixed(1);
            this.countFor(g, key);
            if (key === 'block') this.iceDress(g);
        };

        // Полка своя у каждого типа: мясо сверху, овощи в середине, зелень
        // внизу. Устройство холодильника читается с одного взгляда.
        Object.keys(shelves).forEach(type => {
            const keys = shelves[type];
            if (!keys.length) return;
            const L = S.shelf;
            const step = keys.length < 2
                ? 0
                : Math.min(L.gap, (L.x1 - L.x0) / (keys.length - 1));
            // Тесно — продукты мельчают, а не наползают. Наползающие
            // невозможно ни разглядеть, ни взять по отдельности.
            const scale = KITCHEN_ART.SHELF_SCALE * Math.min(1, step ? step / L.tight : 1);
            const startX = L.cx - step * (keys.length - 1) / 2;
            keys.forEach((key, i) => {
                const x = Math.round(startX + step * i);
                // Высота берётся у ЛИНИИ полки, а не у одного числа: полка
                // уходит в точку схода, и продукты идут по ней.
                put(key, { x, y: Math.round(KITCHEN_ART.shelfLineY(type, x)) }, scale, type);
            });
        });

        frozen.forEach(key => put(key, S.freezer, KITCHEN_ART.FREEZER_SCALE));
    },

    // Цифра рядом с продуктом — это ОСТАТОК В КЛАДОВОЙ. У пищеблока остатка
    // нет: он бесконечный, на то и страховка от тупика. Раньше на нём
    // появлялся «0» — ровно противоположное тому, что есть на самом деле, —
    // и не исчезал даже когда пищеблок возвращали в морозилку.
    countFor(g, key) {
        if (KITCHEN.ingredients[key] && KITCHEN.ingredients[key].infinite) {
            const old = g.querySelector('.kt-tag');
            if (old) old.remove();
            return;
        }
        const pantry = (GameState.data && GameState.data.pantry) || {};
        this.setCount(g, Math.max(0, pantry[key] || 0));
    },

    // Бирка пересобирается на каждое изменение и при этом качается: число
    // поменялось — бирку тронули.
    setCount(g, n) {
        const old = g.querySelector('.kt-tag');
        if (old) old.remove();
        const tag = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        tag.setAttribute('class', 'kt-tag');
        const dy = g.dataset.tag != null ? +g.dataset.tag : KITCHEN_ART.FOOD_SOLE * KITCHEN_ART.ITEM + 10;
        tag.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`);
        const rot = ((+g.dataset.seed || 0) % 9 - 4) * 1.3;
        tag.innerHTML = KITCHEN_ART.tag(n, rot);
        g.appendChild(tag);
    },

    spawnItem(key, spot, scale, host) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('class', 'kt-item');
        g.dataset.key = key;
        g.dataset.seed = String(Math.floor(Math.random() * 1e6));
        g.innerHTML = KITCHEN_ART.ingredient(key, +g.dataset.seed);
        this.moveTo(g, spot, 0, scale || 1);
        g.dataset.scale = String(scale || 1);
        (host || this.el('kt-loose')).appendChild(g);
        return g;
    },

    // ================= ДОСКА =================
    // Место и масштаб на доске. Место — по ПОЛКЕ, а не по очереди: мясо
    // слева, овощ в середине, зелень справа. Кто бы ни пришёл и ни ушёл,
    // лежащие не сдвигаются — иначе цель полёта прыгала бы на лету.
    // Пищеблок — один, крупный и посередине.
    boardOrder(type) { return Math.max(0, KITCHEN.CHOP_TYPES.indexOf(type)); },
    boardSpot(i, type) {
        const F = KITCHEN_ART.FG;
        return type === 'block' ? F.blockSlot : F.slots[this.boardOrder(type)];
    },
    boardScale(type) {
        return this.BOARD_ITEM * (type === 'block' ? KITCHEN_ART.BLOCK_BOARD : 1);
    },

    // Продукт числится на доске сразу. air — сам он ещё в воздухе и покажется,
    // когда сядет (airLand); visibility, а не opacity: у прозрачности
    // продукта есть переход, и он светился на доске раньше, чем прилетал.
    putOnBoard(key, ghostNode, air) {
        const type = KITCHEN.ingredients[key].type;
        const g = this.spawnItem(key, this.boardSpot(0, type), this.boardScale(type), this.el('kt-board-items'));
        g.dataset.where = 'board';
        g.dataset.type = type;
        if (air) g.style.visibility = 'hidden';
        const entry = { key, type, el: g, ghost: ghostNode };
        this.onBoard.push(entry);
        this.onBoard.sort((a, b) => this.boardOrder(a.type) - this.boardOrder(b.type));
        // На полке остаётся силуэт: видно, ЧТО взяли и что это можно вернуть.
        if (ghostNode) {
            ghostNode.dataset.where = 'ghost';
            ghostNode.classList.remove('kt-appear');
            // Пищеблок: лунка уже стоит, а от тапа лёд ещё трещит (kt-strain).
            if (key !== 'block') ghostNode.innerHTML = KITCHEN_ART.ghost(key);
            else if (!ghostNode.classList.contains('kt-strain')) this.iceHollow(ghostNode);
            if (KITCHEN.ingredients[key].infinite) {
                this.countFor(ghostNode, key);
            } else {
                const pantry = (GameState.data && GameState.data.pantry) || {};
                this.setCount(ghostNode, Math.max(0, (pantry[key] || 0) - 1));
            }
        }
        this.goSync(true);
        this.touched();
        // Пока выбирают следующий, рисуется нарезка этого — но не во время
        // полётов и ещё полсекунды после: их кидают один за другим.
        KitchenCutPaint.warm([key], () => {
            const now = performance.now();
            if (this._air.size || this.drag) this._warmFrom = now + 500;
            return now < (this._warmFrom || 0);
        });
        return entry;
    },

    // Силуэт на полке снова становится продуктом — садится с отскоком.
    unfrost(node, key) {
        if (key === 'block') { this.iceUnfrost(node); return; }    // вмерзает (gluttony-ice.js)
        node.dataset.where = 'fridge';
        node.style.setProperty('--kt-delay', '0ms');   // бирка качнётся сразу
        node.innerHTML = KITCHEN_ART.ingredient(key);
        node.classList.remove('kt-land');
        void node.getBoundingClientRect();
        node.classList.add('kt-land');
        setTimeout(() => node.classList.remove('kt-land'), 500);
        this.countFor(node, key);
        this.shelfSync();
    },

    // Продукт взяли с полки: на его месте сразу иней, на бирке — сколько
    // останется. Передумали — unfrost.
    frost(node, key) {
        if (key === 'block') { this.iceFrost(node); return; }
        node.dataset.where = 'lifted';
        node.classList.remove('kt-appear', 'kt-idle');
        node.style.setProperty('--kt-delay', '0ms');
        node.innerHTML = KITCHEN_ART.ghost(key);
        if (KITCHEN.ingredients[key].infinite) this.countFor(node, key);
        else {
            const pantry = (GameState.data && GameState.data.pantry) || {};
            this.setCount(node, Math.max(0, (pantry[key] || 0) - 1));
        }
    },

    // ================= НАРЕЗКА =================
    goToChop() {
        this.landAll();
        this.phase = 'chop';
        this.goSync();
        this.el('kt-fridge').classList.remove('open');
        // Полки закрываются дверью, а не пустеют на глазах (fridgeClip).
        this._fridgeGone = true;
        this.doors(0);
        // Кастрюлю ставят к раковине, пока ни плиты, ни раковины в кадре нет
        // (сразу: камера у холодильника): камера потом приезжает к уже
        // стоящей кастрюле. Раньше кастрюля ехала к раковине своим ходом
        // вместе с камерой — игрок: «прилетают отдельно от камеры».
        const potWas = this.potAt || 'stove';
        // Доска уезжает за край, камера переезжает к столу, и та же доска
        // въезжает уже там, тормозит и перекатывается за место — продукты
        // на ней съезжают вперёд и подпрыгивают (gluttony-board.js).
        this.boardTo(KITCHEN_ART.FG.board.hidden, { exit: true });
        this.setCamera('chop');
        this.whileOut([this.potBox(potWas), this.potBox('sink')], () => { if (this.phase === 'chop') this.potTo('sink', 0); });
        setTimeout(() => {
            this.boardEnter(KITCHEN_ART.FG.board.hidden, KITCHEN_ART.FG.board.chop);
            this.knifeIn();
            this.touched();
            // Дорисовать срезы, чего не успели у холодильника: первый удар не
            // должен ждать холста.
            setTimeout(() => KitchenCutPaint.warm(this.onBoard.map(o => o.key), null, true), 60);
        }, 520);
    },

    // Нож — передний план, камере не подчиняется: въезжает из-за правого
    // края вслед за доской и уезжает туда же. Проявлялся и гас на месте.
    KNIFE_OFF: { x: 380, y: 70 },
    // Где держат орудие. Кромка у всех ступеней — на одной высоте над
    // доской (knife.edge), поэтому тесак держат выше ножика; короткое стоит
    // у своего продукта, длинное — на общем месте. o — у какого продукта
    // (без него — у того, чья сейчас очередь).
    KNIFE_EDGE: 21,
    knifeSpot(o) {
        const F = KITCHEN_ART.FG, k = this.knifeKind, y = F.knife.y + this.KNIFE_EDGE - k.edge;
        if (k.saw && !o) return this.sawRest();        // ждёт завода — выше
        if (!k.one || !this.onBoard.length) return { x: F.knife.x + (k.dx || 0), y };
        const T = this.cutTurns(), who = o || (T.find(t => this.chops < t.to) || T[T.length - 1]).o;
        return { x: F.board.chop.x + this.boardSpot(this.onBoard.indexOf(who), who.type).x + k.grip, y };
    },

    // Орудие в руках — по купленной ступени. Рисуется здесь, а не при
    // сборке кухни: ступень меняется в магазине посреди захода.
    dressKnife() {
        const i = Math.min(KitchenKnifePaint.level(), KitchenKnifePaint.LIST.length - 1);
        this.knifeKind = KitchenKnifePaint.at(i);
        if (this._knifeDrawn === i) return;
        this._knifeDrawn = i;
        this.el('kt-knife-shadow').innerHTML = KitchenKnifePaint.shadow(i);
        this.el('kt-knife-art').innerHTML = KITCHEN_ART.knifeArt('kt-fg', i, true);
        this.el('kt-board').style.setProperty('--kt-punch', (3 + 9 * this.knifeKind.punch).toFixed(1) + 'px');
    },

    knifeIn() {
        const knife = this.el('kt-knife'), K = this.knifeSpot(), O = this.KNIFE_OFF;
        clearTimeout(this._knifeT);
        knife.classList.remove('kt-done');
        knife.removeAttribute('pointer-events');
        knife.style.transition = 'none';
        this.moveTo(knife, { x: K.x + O.x, y: K.y + O.y });
        this.knifeSlip = 0;
        if (this.knifeKind.saw) this.sawReady();
        else this.setKnifeAngle(this.KNIFE_UP);
        this.setOpacity('kt-knife', 1);
        void knife.getBoundingClientRect();
        knife.style.transition = '';
        this.moveTo(knife, K);
    },
    knifeOut() {
        const knife = this.el('kt-knife'), K = KITCHEN_ART.FG.knifeRest, O = this.KNIFE_OFF;
        knife.style.transition = '';
        this.moveTo(knife, { x: K.x + O.x, y: K.y + O.y }, 0);
        clearTimeout(this._knifeT);
        this._knifeT = setTimeout(() => this.hideKnife(), 480);
    },

    // Спрятать нож совсем. Класс .kt-done снимается обязательно: у него в
    // стилях своя прозрачность, и она перебивает атрибут opacity — из-за
    // этого отработавший нож оставался висеть призраком поверх плиты.
    hideKnife() {
        const knife = this.el('kt-knife');
        knife.classList.remove('kt-done');
        knife.removeAttribute('pointer-events');
        this.setOpacity('kt-knife', 0);
    },

    setKnifeAngle(a) {
        this.knifeAngle = Math.max(this.KNIFE_DOWN, Math.min(this.KNIFE_UP, a));
        this.poseKnife(this.knifeAngle);
    },

    // Поза ножа целиком: клинок, блик и тень — от одного угла, в одном
    // кадре (у клинка больше нет css-перехода, иначе блик и тень от него
    // отставали бы). t — подъём: 0 — у доски, 1 — наверху.
    //   • блик бежит по клинку: у доски он у острия, наверху — у пятки,
    //     ярче всего на полпути — сталь поворачивается к окну;
    //   • тень лежит на доске: почти не вертится, с подъёмом отходит вниз
    //     вправо и бледнеет.
    poseKnife(a) {
        const arm = this.el('kt-knife-arm');
        if (arm) arm.setAttribute('transform', `rotate(${a.toFixed(1)})`);
        const t = Math.max(0, Math.min(1, (a - this.KNIFE_DOWN) / (this.KNIFE_UP - this.KNIFE_DOWN)));
        const gl = this.el('kt-knife-glint');
        if (gl) {
            const tip = this.knifeKind.box.x + 26;       // от острия к пятке
            gl.setAttribute('transform', `translate(${(tip + (-6 - tip) * t).toFixed(1)} 0) skewX(-28)`);
            gl.setAttribute('opacity', ((0.3 + 0.65 * Math.sin(Math.PI * t)) * this.knifeKind.shine).toFixed(2));
        }
        const sh = this.el('kt-knife-shadow');
        if (sh) {
            sh.setAttribute('transform', `translate(${(5 + 16 * t).toFixed(1)} ${(9 + 24 * t).toFixed(1)}) `
                + `rotate(${(this.KNIFE_DOWN + (a - this.KNIFE_DOWN) * 0.2).toFixed(1)})`);
            sh.setAttribute('opacity', (0.42 - 0.27 * t).toFixed(2));
        }
    },

    // Один надрез = полный размах: поднять нож доверху и опустить донизу.
    // Одного движения вниз мало — иначе можно было бы «дрожать» у доски и
    // нарезать всё за секунду.
    knifeStep(angle) {
        this.setKnifeAngle(angle);
        // Пороги — доли размаха, а не абсолютные градусы: подвинули KNIFE_UP
        // или KNIFE_DOWN — взвод и рез уехали следом, а не разошлись с ними.
        const span = this.KNIFE_UP - this.KNIFE_DOWN;
        if (this.knifeAngle >= this.KNIFE_UP - span * 0.18) { this.knifeArmed = true; return; }
        if (this.knifeAngle <= this.KNIFE_DOWN + span * 0.14 && this.knifeArmed) {
            this.knifeArmed = false;
            this.chopOnce();
        }
    },

    chopOnce() {
        if (this.chops >= this.CHOPS_TOTAL) return;
        this.chops++;
        this.el('kt-board').classList.remove('kt-cut');
        void this.el('kt-board').getBoundingClientRect();
        this.el('kt-board').classList.add('kt-cut');

        // Первая половина взмахов — ломтики, вторая — кусочки мельчают
        // (gluttony-cut.js).
        this.cutSetup();
        this.cutView(this.chops, this.chops - 1);
        const punch = this.knifeKind.punch;
        if (typeof Haptics !== 'undefined') Haptics.impact(punch > 0.7 ? 'heavy' : this.chops <= this.cutHalf() ? 'medium' : 'light');
        // Короткое орудие закончило продукт — переходит к следующему. Палец
        // при этом стоит на месте: сдвиг оси уходит в knifeSlip, иначе угол
        // скакнул бы вместе с ножом.
        if (this.knifeKind.one && this.chops < this.CHOPS_TOTAL) {
            const knife = this.el('kt-knife'), a = this.nodePos(knife), b = this.knifeSpot();
            if (Math.abs(a.x - b.x) > 1) { this.moveTo(knife, b); this.knifeSlip += b.x - a.x; }
        }
        // Последний удар: ввод отобран сразу, а нож ещё сгребает нарезанное
        // в горки (cutFinale, п. 2.7) и только потом ложится на стол.
        if (this.chops >= this.CHOPS_TOTAL) {
            this.locked = true;
            this.drag = null;
            setTimeout(() => this.cutFinale(), 320);
        }
    },

    // Нож отработал: сам ложится на стол рядом с доской, и этап уходит
    // дальше (chopLeave). Ввод отобран до самой раковины — иначе игрок
    // продолжает возить пальцем по уже нарезанному.
    parkKnife() {
        const knife = this.el('kt-knife');
        this.sawStop();
        this.locked = true;
        this.drag = null;
        knife.classList.add('kt-done');
        knife.setAttribute('pointer-events', 'none');
        // Несут почти плашмя: поднятый на полный угол, нож по пути на стол
        // перечёркивал доску по диагонали.
        this.setKnifeAngle(this.KNIFE_DOWN + 22);
        const rest = KITCHEN_ART.FG.knifeRest;
        this.moveTo(knife, { x: rest.x, y: rest.y + (this.knifeKind.low || 0) }, 0);
        clearTimeout(this._leaveT);
        this._leaveT = setTimeout(() => {
            // Нож ложится плашмя: он больше не инструмент, а предмет на столе.
            this.poseKnife(8);
            this.chopLeave();
        }, 520);
    },

    // Нарезано — дальше кухня идёт сама (игрок). Раньше доску надо было
    // утащить вверх: выбирать там нечего, а жест приходилось угадывать.
    // rest — дать разглядеть горки; dip — доска приседает перед рывком:
    // видно, что её взяли, а не сменилась картинка.
    CHOP_LEAVE: { rest: 200, dip: 170, down: 14 },
    chopLeave() {
        const L = this.CHOP_LEAVE, B = KITCHEN_ART.FG.board.chop;
        // Кухню закрыли посреди сгребания или debug уже увёл дальше — не
        // догонять: закрытая кухня ушла бы к раковине с вибрацией в комнате.
        const here = () => this.phase === 'chop' && this.chops >= this.CHOPS_TOTAL && this.screenElement.classList.contains('active');
        const later = (ms, fn) => {
            clearTimeout(this._leaveT);
            this._leaveT = setTimeout(() => { if (here()) fn(); }, ms);
        };
        later(L.rest, () => {
            this.boardTo({ x: B.x, y: B.y + L.down });
            if (typeof Haptics !== 'undefined') Haptics.impact('light');
            later(L.dip, () => this.goToSink());
        });
    },

    // Налив — gluttony-pour.js.

    // Помешивание — gluttony-stir.js.
});
