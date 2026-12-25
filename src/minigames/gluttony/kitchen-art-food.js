// ================= КУХНЯ: ПРОДУКТЫ =================
// Продукты без контура, силуэт, нарезанное, бутыль, картинки для витрины магазина.
// Продолжение KITCHEN_ART (kitchen-art.js): свойства добавляются на тот же
// объект, `this` в методах — он же. Подключается сразу после kitchen-art.js.
Object.assign(KITCHEN_ART, {

    // ---------- ПРОДУКТЫ ----------
    // Рисунок — холстом, тем же языком, что вся новая кухня
    // (kitchen-food-paint.js); здесь только то, как он встаёт в svg игры.
    // Единицы прежние: середина в нуле, подошва на FOOD_SOLE, и всё целиком
    // ужимается на ITEM.
    FOOD_KEYS: ['pork', 'potato', 'carrot', 'tomato', 'berry', 'herb',
                'pepper', 'block'],
    // Бирка с остатком: висит на кромке полки, на металлической прищепке, и
    // слегка качается. Цифра на бумаге, а не в воздухе: висящее под продуктом
    // оранжевое число читалось подписью интерфейса, а не вещью холодильника.
    // Единицы — продукта на полке (группа ужата на её масштаб).
    //
    // Ширина — по числу цифр: на бумажке под две цифры «128» и «999»
    // вылезали за края. У старого холодильника бирка — тетрадный клочок на
    // бельевой прищепке, у холодильника из плоти — костяная пластинка.
    tag(n, rot) {
        const C = PALETTE.kitchenRoom, St = PALETTE.kitchenScene.steel, art = KITCHEN_FRIDGES.at().art;
        const len = String(n).length, w = [0, 34, 38, 52][Math.min(3, len)], h = 31, x = -w / 2, num = (y, fill) => `<text class="kt-count" x="0" y="${y}" fill="${fill}">${n}</text>`;
        if (art === 'flesh') {
            // Костяная пластинка на жиле: цифра вырезана и залита грязью.
            const K = PALETTE.kitchenFridges.flesh, B = K.bone;
            return `<g transform="rotate(${(rot * 0.8).toFixed(1)})"><g class="kt-swing">
                <path d="M${-w * 0.3} -7 q2 6 3 12 M${w * 0.3} -7 q-2 6 -3 12" stroke="${K.cup.lo}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
                <rect x="${x + 0.6}" y="5" width="${w}" height="${h}" rx="9" fill="${K.night}" opacity="0.55"/>
                <path d="M${x + 7} 3.4 q${w / 2 - 7} -2.4 ${w - 14} 0 q8 0.6 7 9 q-1.6 6 0 13 q0.6 8.6 -8 8.6 q${-w / 2 + 8} 2.4 ${-w + 16} 0 q-8.6 -0.4 -7.6 -9 q1.6 -6 0 -13 q-0.6 -8 7 -8.6 z" fill="${B[500]}" stroke="${B.deep}" stroke-width="1.8"/>
                <path d="M${x + 7} 5.6 q${w / 2 - 7} -2 ${w - 14} 0" stroke="${B.hi}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
                ${num(4 + h * 0.76, K.night)}</g></g>`;
        }
        if (art === 'old') {
            const O = PALETTE.kitchenFridges.old, T = C.board;
            return `<g transform="rotate(${(rot * 1.7).toFixed(1)})"><g class="kt-swing">
                <path d="M${x + 1.6} 6 h${w} l1 ${h - 2} l-${w / 3} 2 l-${w / 3} -3 l-${w / 3} 2 z" fill="${C.shadow}" opacity="0.24"/>
                <path d="M${x} 4 h${w} l1 ${h - 2} l-${w / 3} 2 l-${w / 3} -3 l-${w / 3} 2 z" fill="${O.lace}"/>
                <path d="M${x + 1} 13 h${w - 2} M${x + 1} 20 h${w - 2} M${x + 1} 27 h${w - 2}" stroke="${O.tapeHi}" stroke-width="0.9" opacity="0.45"/>
                <path d="M-4.5 -7 h9 l1.4 16 h-11.8 z" fill="${T[500]}"/><path d="M-4.5 -7 h3.6 l-0.6 16 h-4.4 z" fill="${T.hi}"/>
                <path d="M-6 0 h12" stroke="${O.wireLo}" stroke-width="2"/>${num(4 + h * 0.8, C.shadow)}</g></g>`;
        }
        return `<g transform="rotate(${rot.toFixed(1)})"><g class="kt-swing">
            <rect x="${x + 1.6}" y="5.6" width="${w}" height="${h}" rx="4" fill="${C.shadow}" opacity="0.22"/>
            <rect x="${x}" y="4" width="${w}" height="${h}" rx="4" fill="${C.frame.hi}"/>
            <rect x="${x}" y="${4 + h * 0.62}" width="${w}" height="${h * 0.38}" rx="4" fill="${C.frame[500]}"/>
            <rect x="${x}" y="4" width="${w}" height="${h}" rx="4" fill="none" stroke="${C.frame.lo}" stroke-width="1.2"/>
            <rect x="-6" y="-2" width="12" height="8" rx="2" fill="${St[500]}"/>
            <rect x="-6" y="-2" width="12" height="3" rx="1.5" fill="${St[100]}"/>
            ${num(4 + h * 0.78, C.shadow)}
        </g></g>`;
    },

    // Продукт: тень на опоре (.kt-shade), тело (.kt-body — его подбрасывают,
    // поднимают и роняют анимации), зона захвата шире рисунка.
    ingredient(key) {
        return `<g transform="scale(${this.ITEM})">`
             + ktSoft(46, 11, this.FOOD_SOLE - 1)
             + `<g class="kt-body">${KitchenFoodPaint.image(key)}</g>`
             + ktGrab(this.GRAB.rx, this.GRAB.ry) + `</g>`;
    },

    // Голая картинка без тени и захвата — для чужих экранов (сундук гнева).
    ingredientRaw(key) { return KitchenFoodPaint.image(key); },

    // ---------- СИЛУЭТ ----------
    // Взятый продукт не исчезает с полки: на стекле остаётся его отпечаток в
    // инее (KitchenFoodPaint.ghostCanvas). Видно, что именно взяли и что его
    // можно вернуть, а с настоящим продуктом его не спутать — он белый.
    ghost(key) {
        return `<g transform="scale(${this.ITEM})">${ktGrab(96, 54)}<g class="kt-frost">${KitchenFoodPaint.image(key, true)}</g></g>`;
    },

    // ---------- НАРЕЗАННОЕ ----------
    // Горка нарезанного — та же, что нож сгрёб на доске (KitchenCutPaint,
    // heap): у плиты лежат именно те горки, а не новые кучки. Несколько
    // продуктов — смешанная горка. Вариант — seed % 3. Основание горки —
    // на подошве продуктов.
    chopped(keys, stage, seed) {
        if (stage <= 0) return '';
        return `<g transform="scale(${this.ITEM})">${ktGrab(96, 54)}`
            + KitchenCutPaint.image('heap', keys.join('+'), (seed || 0) % 3, `translate(0 ${this.FOOD_SOLE + 8})`) + '</g>';
    },

    // ---------- БУТЫЛЬ ----------
    // Спрайт того же художника, что вся кухня (KitchenRoomSprites): бутыль i
    // со своего места, вокруг её середины. Зона захвата шире стекла — палец
    // толще горлышка.
    //
    // Бутыль собрана из трёх слоёв (план 35, п. 10): стекло (пустая
    // бутыль), жидкость (полная, обрезанная горизонтом уровня — он идёт по
    // миру, а не по наклонённой бутыли) и пробка, которая откидывается на
    // петле. Стекло у полной бутыли печётся, только когда её взяли
    // (bottleGlass): до налива его всё равно не видно. Отклик на касание
    // (kt-pop) — на внутренней группе: css-анимация transform на самой
    // бутыли стёрла бы её место (traps, п. 2).
    bottle(key, empty, i) {
        const SP = KitchenRoomSprites, n = i || 0, at = SP.bottleAt(n);
        const fill = empty ? '' : `<g class="kt-bfill" clip-path="url(#kt-bclip-${n})">${SP.image(SP.bottle(n, key, false, 'body'), at)}</g>
            <clipPath id="kt-bclip-${n}"><path d="M-999 -999 H999 V999 H-999 Z"/></clipPath>`;
        // Тень на подоконнике — отдельно от стекла: бутыль берут в руку, а
        // тень с ней не летает, гаснет (kitchen.css, .kt-bshadow).
        return `<g class="kt-bshadow">${SP.image(SP.bottle(n, key, false, 'shadow'), at)}</g><g class="kt-bbody">
            <g class="kt-bglass">${empty ? SP.image(SP.bottle(n, key, true, 'body'), at) : ''}</g>
            ${fill}
            <g class="kt-cork">${SP.image(SP.bottle(n, key, false, 'cap'), at)}</g>
        </g>` + ktGrab(16, 40, 0);
    },
    bottleGlass(key, i) {
        const SP = KitchenRoomSprites;
        return SP.image(SP.bottle(i, key, true, 'body'), SP.bottleAt(i));
    },

    // ---------- КАРТИНКИ ДЛЯ ВИТРИНЫ МАГАЗИНА ----------
    // Товар в приложении рисуется ТЕМ ЖЕ рисунком, каким он живёт на кухне
    // (docs/traps.md, п. 83): иначе игрок покупает «какой-то значок», а не
    // нож, который лежит у него на столе.
    //
    // Отдельных картинок под витрину поэтому нет ни одной — рисунок с кухни
    // вставляется в свой же габарит как viewBox.
    shopTile(box, markup, pad) {
        const m = pad == null ? 12 : pad;
        return `<svg viewBox="${box.x - m} ${box.y - m} ${box.w + m * 2} ${box.h + m * 2}"
                     preserveAspectRatio="xMidYMid meet"
                     style="width:100%;height:100%;display:block">${markup}</svg>`;
    },

    // Утварь — тем же рисунком, каким она стоит на кухне: кастрюля и
    // холодильник — спрайты художника кухни, нож — нож из рук игрока.
    // Холодильник — ШКАФ ЦЕЛИКОМ: по одной дверце он не опознаётся.
    // Нож — наискось: лёжа он в квадратной плитке вдвое мельче. У него
    // и у кастрюли каждая ступень — своя вещь, и на витрине стоит та, что ПРОДАЁТСЯ.
    // Поле плитки — по рамке повёрнутого рисунка: огрызок и катана разной
    // длины, а место на карточке занимают одинаковое.
    shopGearArt(key, level) {
        const SP = KitchenRoomSprites;
        const sprite = (sp, pad) => this.shopTile(sp, SP.image(sp), pad);
        if (key === 'knife') {
            const b = KitchenKnifePaint.at(level).box, a = (KitchenKnifePaint.at(level).saw ? 24 : 38) * Math.PI / 180;
            const c = Math.cos(a), s = Math.sin(a), pt = (x, y) => [x * c - y * s, x * s + y * c];
            const P = [pt(b.x, b.y), pt(b.x + b.w, b.y), pt(b.x, b.y + b.h), pt(b.x + b.w, b.y + b.h)];
            const X = P.map(p => p[0]), Y = P.map(p => p[1]), x = Math.min(...X), y = Math.min(...Y);
            return this.shopTile({ x, y, w: Math.max(...X) - x, h: Math.max(...Y) - y },
                `<g transform="rotate(${(a * 180 / Math.PI).toFixed(0)})">${this.knifeArt('shop', level)}</g>`, -10);
        }
        // Кастрюля — та, что продаётся: ковшик и казан разного размера, а
        // место на карточке занимают одинаковое.
        if (key === 'pot') return sprite(SP.pot(Math.min(level, KitchenPotPaint.LIST.length - 1)), -12);
        if (key === 'fridge') return sprite(SP.fridge(Math.min(level, KITCHEN_FRIDGES.LIST.length - 1)), -14);
        return '';
    },

    // Продукты и жидкости. Продукт нарисован вокруг своего нуля, бутыль —
    // спрайт со своей рамкой. Рамка продукта — по самому рисунку с тенью, а
    // не по гнезду полки: в гнезде две трети поля пустые, и на витрине
    // перец был размером с ноготь.
    shopFoodArt(key, seed) {
        if (KITCHEN.liquids[key]) {
            const SP = KitchenRoomSprites, sp = SP.bottle(1, key, false);
            return this.shopTile(sp, SP.image(sp), 0);
        }
        return this.shopTile({ x: -48, y: -31, w: 96, h: 70 },
                             this.ingredient(key, seed || 1), 0);
    },
});
