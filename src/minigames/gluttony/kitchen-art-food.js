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
    tag(n, rot) {
        const C = PALETTE.kitchenRoom, St = PALETTE.kitchenScene.steel, w = 36, h = 31;
        return `<g transform="rotate(${rot.toFixed(1)})"><g class="kt-swing">
            <rect x="${-w / 2 + 1.6}" y="5.6" width="${w}" height="${h}" rx="4" fill="${C.shadow}" opacity="0.22"/>
            <rect x="${-w / 2}" y="4" width="${w}" height="${h}" rx="4" fill="${C.frame.hi}"/>
            <rect x="${-w / 2}" y="${4 + h * 0.62}" width="${w}" height="${h * 0.38}" rx="4" fill="${C.frame[500]}"/>
            <rect x="${-w / 2}" y="4" width="${w}" height="${h}" rx="4" fill="none" stroke="${C.frame.lo}" stroke-width="1.2"/>
            <rect x="-6" y="-2" width="12" height="8" rx="2" fill="${St[500]}"/>
            <rect x="-6" y="-2" width="12" height="3" rx="1.5" fill="${St[100]}"/>
            <text class="kt-count" x="0" y="${4 + h * 0.78}" fill="${C.shadow}">${n}</text>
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
        return `<g transform="scale(${this.ITEM})"><g class="kt-frost">${KitchenFoodPaint.image(key, true)}</g></g>`;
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
        return `<g class="kt-bbody">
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
    shopGearArt(key) {
        const SP = KitchenRoomSprites;
        const sprite = (sp, pad) => this.shopTile(sp, SP.image(sp), pad);
        if (key === 'knife') return this.shopTile({ x: -196, y: -24, w: 284, h: 44 },
            `<g transform="rotate(0)">${this.knifeArt('shop')}</g>`, 8);
        if (key === 'pot')   return sprite(SP.pot(), 2);
        if (key === 'fridge') return sprite(SP.fridge(), 4);
        return '';
    },

    // Продукты и жидкости. Продукт нарисован вокруг своего нуля, бутыль —
    // спрайт со своей рамкой.
    shopFoodArt(key, seed) {
        if (KITCHEN.liquids[key]) {
            const SP = KitchenRoomSprites, sp = SP.bottle(1, key, false);
            return this.shopTile(sp, SP.image(sp), 2);
        }
        return this.shopTile({ x: -56, y: -62, w: 112, h: 118 },
                             this.ingredient(key, seed || 1), 6);
    },

    // Кастрюля, которую держат над червём на кормёжке. Отдельный svg со своим
    // viewBox, потому что живёт в вёрстке (её наклоняют поворотом обёртки),
    // а не в сцене. Рисуется теми же рампами, что кастрюля на плите: одна и
    // та же вещь не может быть в кадре из двух разных наборов.
    potHeld(liquid) {
        const st = ktScene().steel;
        const soup = this.liquid(liquid || 'broth');
        const ramp = [[0, st[500]], [0.08, st[100]], [0.15, st[300]], [0.3, st.spec],
                      [0.46, st[300]], [0.66, st[500]], [1, st[700]]]
            .map(s => `<stop offset="${s[0]}" stop-color="${s[1]}"/>`).join('');
        return `<svg viewBox="0 0 200 224" preserveAspectRatio="xMidYMid meet"
                     style="width:100%;height:100%;display:block;overflow:visible">
            <defs>
                <linearGradient id="kt-held-body" gradientUnits="userSpaceOnUse"
                                x1="26" y1="0" x2="174" y2="0">${ramp}</linearGradient>
            </defs>
            <path d="M26 76 q-34 26 -6 62" fill="none" stroke="${st[900]}"
                  stroke-width="11" stroke-linecap="round"/>
            <path d="M174 76 q34 26 6 62" fill="none" stroke="${st[900]}"
                  stroke-width="11" stroke-linecap="round"/>
            <path d="M26 46 H174 V70 Q100 92 26 70 Z" fill="url(#kt-held-body)"/>
            <path d="M26 68 Q100 90 174 68 L162 190 Q100 212 38 190 Z"
                  fill="url(#kt-held-body)"/>
            <ellipse cx="100" cy="46" rx="74" ry="15" fill="${st[900]}"/>
            <ellipse cx="100" cy="48" rx="64" ry="12" fill="${soup[500]}"/>
            <ellipse cx="80" cy="46" rx="22" ry="5" fill="${soup.hi}" opacity="0.75"/>
        </svg>`;
    },
});
