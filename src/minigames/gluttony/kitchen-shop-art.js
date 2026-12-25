// ============ МАГАЗИН КУХНИ: РИСУНОК ТЕЛЕФОНА И ПРИЛОЖЕНИЯ ============
// Значки приложения, курьер и телефон, лежащий в углу кухни. Товары здесь
// НЕ рисуются: они берутся с самой кухни (KITCHEN_ART.shopGearArt,
// shopFoodArt) — покупают ту вещь, что стоит на столе (docs/traps.md, п. 83).
//
// Всё плоское намеренно: экран обязан выглядеть экраном (разбор — в
// PALETTE.kitchenApp). Объём есть только у корпуса: он — предмет кухни.
const KitchenShopArt = {

    pal() { return PALETTE.kitchenApp; },

    svg(w, h, body, cls) {
        return `<svg viewBox="0 0 ${w} ${h}"${cls ? ` class="${cls}"` : ''}>${body}</svg>`;
    },

    // ---------- ТЕЛЕФОН В УГЛУ ----------
    // Тот же аппарат, что поднимется к лицу, — в тех же пропорциях: на показе
    // большой телефон стартует ровно с этого места (KitchenShop.home), и
    // любая разница в форме читалась бы подменой предмета. Экран — схема
    // витрины: шапка, вкладки, две карточки и три, полоса курьера.
    //
    // Корпус целиком, хотя видна часть: обрезать его по краю кадра нельзя —
    // на другом соотношении экрана обрезка окажется в другом месте.
    CORNER: { w: 100, h: 210 },

    corner() {
        const A = this.pal(), F = A.frame, w = this.CORNER.w, h = this.CORNER.h;
        const x = -w / 2, y = -h / 2;
        const box = (bx, by, bw, bh, r, fill, extra) =>
            `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${r}" fill="${fill}" ${extra || ''}/>`;
        // Карточка: подложка, пятно товара, кнопка цены.
        const card = (cx, cy, cw, ch, tint, blob) => `
            ${box(cx, cy, cw, ch, 5, A.card)}
            ${box(cx + 2, cy + 2, cw - 4, ch - 16, 4, tint)}
            ${blob}
            ${box(cx + 3, cy + ch - 11, cw - 6, 8, 4, A.brand)}`;
        const bottle = (cx, cy, c) => `<path d="M${cx - 1.6} ${cy} h3.2 v11 q4 4 4 9 v19 q0 2 -2 2 h-7.2 q-2 0 -2 -2 v-19 q0 -5 4 -9 Z" fill="${c}"/>`;
        const L = k => KITCHEN_ART.liquid(k)[500] || A.muted;
        return `
        <defs>
            <linearGradient id="kt-ph-frame" x1="0" y1="0" x2="1" y2="0.35">
                <stop offset="0" stop-color="${F.hi}"/><stop offset="0.22" stop-color="${F[500]}"/>
                <stop offset="0.6" stop-color="${F.hi}"/><stop offset="1" stop-color="${F.lo}"/>
            </linearGradient>
            <radialGradient id="kt-ph-shade" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0.55" stop-color="${A.bezel}" stop-opacity="0.5"/>
                <stop offset="1" stop-color="${A.bezel}" stop-opacity="0"/>
            </radialGradient>
        </defs>
        <!-- тень: телефон держат над полом, поэтому она мягкая и в стороне -->
        <ellipse cx="-8" cy="12" rx="${w * 0.78}" ry="${h * 0.6}" fill="url(#kt-ph-shade)"/>
        <!-- клавиши: питание справа, громкость слева -->
        ${box(x + w - 1, y + 50, 2.4, 30, 1, F.lo)}
        ${box(x - 1.4, y + 40, 2.4, 17, 1, F[500])}
        ${box(x - 1.4, y + 62, 2.4, 17, 1, F[500])}
        ${box(x, y, w, h, 17, 'url(#kt-ph-frame)')}
        ${box(x + 1.2, y + 1.2, w - 2.4, h - 2.4, 16, A.bezel)}
        ${box(x + 3.4, y + 3.4, w - 6.8, h - 6.8, 13, A.page)}
        <path d="M${x + 3.4} ${y + 29} v-12.6 a13 13 0 0 1 13 -13 h${w - 32.8} a13 13 0 0 1 13 13 v12.6 Z" fill="${A.brand}"/>
        ${box(-11, y + 6.5, 22, 6, 3, A.bezel)}
        ${box(x + 9, y + 18, 30, 6, 3, A.card)}
        ${box(x + w - 30, y + 17, 20, 8, 4, A.card)}
        ${box(x + 8, y + 33, 40, 11, 5.5, A.card)}
        ${box(x + 52, y + 33, 40, 11, 5.5, A.brandLo)}
        ${card(x + 7, y + 49, 41, 51, A.tints.herb, `<path d="M${x + 16} ${y + 72} q10 -16 24 -6 q-6 16 -24 6 Z" fill="${A.brandLo}"/>`)}
        ${card(x + 52, y + 49, 41, 51, A.tints.pepper, `<path d="M${x + 60} ${y + 64} q8 -4 12 4 q4 8 14 8 q-18 6 -24 -4 Z" fill="${A.lack}"/>`)}
        ${['broth', 'milk', 'wine'].map((k, i) =>
            card(x + 7 + i * 29.6, y + 104, 26.6, 75, A.tints[k], bottle(x + 20.3 + i * 29.6, y + 112, L(k)))).join('')}
        <path d="M${x + 12} ${y + 192} H${x + w - 12}" stroke="${A.road}" stroke-width="1.6" stroke-dasharray="4 3"/>
        ${box(x + 13, y + 184, 9, 7, 2, A.brand)}
        <!-- блик по стеклу: одна косая полоса, иначе экран читается
             наклейкой, а не стеклом -->
        <path d="M${x + 3.4} ${y + 92} L${x + w - 3.4} ${y + 30} v34 L${x + 3.4} ${y + 126} Z" fill="${A.glare}" opacity="0.22"/>`;
    },

    // ---------- СТРОКА СОСТОЯНИЯ ----------
    system() {
        return this.svg(44, 12, `
            <g fill="currentColor">
                <rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.6" y="5.4" width="3" height="6.6" rx="1"/>
                <rect x="9.2" y="2.8" width="3" height="9.2" rx="1"/><rect x="13.8" y="0.2" width="3" height="11.8" rx="1"/>
                <rect x="23.4" y="2.4" width="13" height="7.2" rx="1.8"/><path d="M41.4 4.2 v3.6 q1.8 -0.4 1.8 -1.8 t-1.8 -1.8 Z"/>
            </g>
            <rect x="21.6" y="0.6" width="18.6" height="10.8" rx="3.4" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.6"/>`);
    },

    // ---------- ВКЛАДКИ ----------
    // 🍳 и 🥕 на айфоне и на компьютере — разные картинки, а морковь в этом
    // магазине и вовсе не продаётся. Значок показывает то, что лежит на полке.
    tab(key) {
        const A = this.pal(), C = A.courier;
        if (key === 'gear') return this.svg(40, 28, `
            <path d="M24 14 h14" stroke="${C.dark}" stroke-width="4.4" stroke-linecap="round"/>
            <circle cx="14" cy="14" r="12.4" fill="${C.dark}"/><circle cx="14" cy="14" r="9.8" fill="${C.metal}"/>
            <path d="M8 13 q1 -5.6 6.4 -5 q3 -1.6 5 1.4 q3 3 0.6 5.8 q0 4.4 -4.6 4 q-3.4 2.4 -5.6 -0.8 q-3 -1.6 -1.8 -5.4 Z" fill="${A.card}"/>
            <circle cx="14.4" cy="13.4" r="3.3" fill="${C.lamp}"/>`);
        return this.svg(40, 28, `
            <path d="M10 1.4 h5 v7 q3.6 2.6 3.6 6.4 v9.8 q0 2 -2 2 h-8.2 q-2 0 -2 -2 v-9.8 q0 -3.8 3.6 -6.4 Z" fill="${KITCHEN_ART.liquid('broth')[500]}"/>
            <rect x="9.4" y="0.6" width="6.2" height="4" rx="1.2" fill="${C.dark}"/><rect x="6.4" y="15" width="12.2" height="6.6" fill="${A.card}"/>
            <path d="M23 9.6 q4.4 -2.6 7 1.6 q2.4 7 8.6 11.2 q-12.8 2.4 -15.6 -6 q-1.2 -3.4 0 -6.8 Z" fill="${A.lack}"/>
            <path d="M22 11.6 q-0.4 -3.4 3 -3.8 q-0.6 -3 -3 -4 q4.6 -1 5.2 3.6 q2.6 0.4 3.2 2.6 q-3.4 -0.6 -4.4 1 q-2 -1.2 -4 0.6 Z" fill="${A.brandLo}"/>`);
    },

    // ---------- МЕЛКИЕ ЗНАКИ ----------
    // Холодильник у остатка: «столько уже лежит там».
    fridge() {
        const st = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"';
        return this.svg(16, 22, `<rect x="1.4" y="1.4" width="13.2" height="19.2" rx="3.2" ${st}/>
            <path d="M1.4 8.4 h13.2 M5 4.4 v1 M5 11.8 v3.4" ${st}/>`);
    },
    // Что меняет ступень утвари: удары ножа, качели ложкой, сколько ВИДОВ
    // продуктов открыто.
    // Одной картинки товара мало: «12 → 11» у ножа читалось и ценой, и уроном.
    unit(key) {
        const st = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
        // Тесак над доской: стрелка вниз читалась «скачать», а штрихи удара
        // над лезвием — паром над тарелкой.
        if (key === 'knife') return this.svg(24, 22, `<path fill-rule="evenodd" d="M3.4 2.6 H14 q1.4 0 1.4 1.4 V12.6 q0 1.4 -1.4 1.4 H4.6 Q2 14 2 11.4 V4 q0 -1.4 1.4 -1.4 Z M6.4 4.9 a1.5 1.5 0 1 0 0.01 0 Z" fill="currentColor"/>
            <path d="M16.6 5.4 h5" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M2.4 19.4 h19" ${st}/>`);
        if (key === 'pot') return this.svg(22, 22, `<path d="M18.4 11 a7.4 7.4 0 1 1 -2.6 -5.6 M16.4 1.8 v4 h-4" ${st}/>`);
        // Разные продукты кучкой: кусок с косточкой, плод и лист. Просто
        // холодильник читался «сколько влезет», а он открывает новое.
        return this.svg(26, 22, `<path d="M1.6 7.4 q0 -5 5.4 -5 q5.2 0 5.2 4.6 q0 4.6 -5 5 q-5.6 0.4 -5.6 -4.6 Z M7 5.6 a1.7 1.7 0 1 0 0.01 0 Z" fill="currentColor" fill-rule="evenodd"/>
            <path d="M14.6 9.6 q0.6 -7.4 9.6 -7.6 q0.4 8.6 -7.4 8.6 l-2.6 2.4" fill="currentColor"/>
            <path d="M13 13 q5.4 -1.4 5.4 3.2 q0 5 -5.4 5 q-5.4 0 -5.4 -5 q0 -4.6 5.4 -3.2 Z" fill="currentColor"/>`);
    },
    check() {
        return this.svg(22, 18, `<path d="M3 9.6 l5.6 5.4 L19 3.4" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`);
    },

    // ---------- ДОРОГА КУРЬЕРА ----------
    store() {
        const A = this.pal(), C = A.courier;
        return this.svg(34, 30, `
            <rect x="4" y="11" width="26" height="17" rx="2" fill="${A.tile}" stroke="${A.road}" stroke-width="1.2"/>
            <rect x="7.4" y="16" width="8" height="12" rx="1.4" fill="${C.metal}"/><rect x="18" y="16" width="9" height="7" rx="1.4" fill="${A.tints.milk}"/>
            <path d="M3.6 3 h26.8 l2.4 8 h-31.6 Z" fill="${A.brand}"/>
            <path d="M10.2 3 h4.6 l-0.6 8 h-6.4 Z M19.2 3 h4.6 l2.4 8 h-6.4 Z" fill="${A.card}"/>
            <path d="M1.2 11 a3.3 3 0 0 0 6.5 0 a3.3 3 0 0 0 6.3 0 a3.2 3 0 0 0 6 0 a3.3 3 0 0 0 6.3 0 a3.3 3 0 0 0 6.5 0 Z" fill="${A.brandLo}"/>`);
    },
    // Куда везут: продукты — в холодильник, утварь — домой.
    goal(key) {
        const A = this.pal(), C = A.courier;
        if (key === 'food') return this.svg(34, 34, `
            <rect x="7" y="1.6" width="20" height="29" rx="4" fill="${A.tints.fridge}" stroke="${A.brandLo}" stroke-width="1.8"/>
            <path d="M7 12.4 h20" stroke="${A.brandLo}" stroke-width="1.8"/>
            <path d="M11.6 5.6 v3.6 M11.6 16 v6.4" stroke="${A.brandLo}" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M10.6 32 h3 M20.4 32 h3" stroke="${A.brandLo}" stroke-width="2.2" stroke-linecap="round"/>`);
        return this.svg(34, 34, `
            <rect x="23.4" y="4" width="4" height="8" fill="${C.metal}"/>
            <path d="M6.4 15 h21.2 v15.4 q0 1.6 -1.6 1.6 h-18 q-1.6 0 -1.6 -1.6 Z" fill="${A.tints.pot}"/>
            <path d="M2.4 17 L17 3.4 L31.6 17" fill="none" stroke="${C.roof}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
            <rect x="13.4" y="20.4" width="7.2" height="11.6" rx="1.4" fill="${A.brandLo}"/>`);
    },

    // Курьер: свиночервь на мопеде с коробом. Едет вправо.
    courier() {
        const A = this.pal(), C = A.courier;
        const wheel = x => `<circle cx="${x}" cy="41" r="6.8" fill="${C.dark}"/><circle cx="${x}" cy="41" r="2.9" fill="${C.metal}"/>`;
        return this.svg(66, 50, `
            <!-- червь: сидит столбиком, рыльцем вперёд -->
            <path d="M25 24 C23 15 27 11 33 10" fill="none" stroke="${C.skinLo}" stroke-width="11.4" stroke-linecap="round"/>
            <path d="M25 24 C23 15 27 11 33 10" fill="none" stroke="${C.skin}" stroke-width="9.6" stroke-linecap="round"/>
            <path d="M20 20.6 q4.4 1.8 9 -0.4 M20.4 15.6 q4.4 0.4 7.8 3" fill="none" stroke="${C.skinLo}" stroke-width="1.3" stroke-linecap="round"/>
            <circle cx="34" cy="10.6" r="6.9" fill="${C.skin}"/>
            <ellipse cx="41" cy="12.4" rx="2.7" ry="3.1" fill="${C.skinLo}"/>
            <circle cx="37.2" cy="10.6" r="1.4" fill="${C.dark}"/>
            <path d="M26.6 8.4 a7.6 7.4 0 0 1 14 -2.6 l1.8 0.4 q0.7 1.3 -0.8 1.5 Z" fill="${A.brand}"/>
            <!-- короб -->
            <rect x="1.4" y="4.6" width="17.6" height="16.8" rx="2.6" fill="${A.brand}"/>
            <path d="M1.4 9.8 h17.6 v-2.6 q0 -2.6 -2.6 -2.6 h-12.4 q-2.6 0 -2.6 2.6 Z" fill="${A.brandLo}"/>
            <path d="M8 12 v2.4 M10.2 12 v2.4 M12.4 12 v2.4 M8 14.4 h4.4 M10.2 14.6 v4" fill="none" stroke="${A.card}" stroke-width="1.4" stroke-linecap="round"/>
            <!-- мопед -->
            <path d="M3.6 37 C3.4 28 9 23.4 17 23.4 H30 q3.4 0 3.4 3.6 v5.6 q0 1.6 1.6 1.6 h7 q1.8 0 2.2 -1.8 L47.4 17 q0.5 -2 2.4 -2 q1.8 0 2.2 2 L54.6 30 C59.6 31.4 61.4 34.6 61.4 38 H45.4 q-0.6 1.6 -2.4 1.6 H24.4 C23 33.4 9.6 32.6 7.4 38.6 q-3.6 1 -3.8 -1.6 Z" fill="${C.metal}"/>
            <path d="M44.2 32.4 L47.4 17 q0.5 -2 2.4 -2 q1.8 0 2.2 2 L54.6 30 q-5.6 -0.2 -8.2 4.4 Z" fill="${A.card}" opacity="0.5"/>
            <rect x="16.4" y="21" width="17" height="4" rx="2" fill="${C.dark}"/>
            <path d="M49 16 L44 11.6" stroke="${C.dark}" stroke-width="2.6" stroke-linecap="round"/>
            <circle cx="52.6" cy="19.4" r="2.5" fill="${C.lamp}"/>
            ${wheel(15.4)}${wheel(53.4)}`, 'bf-moped');
    },

    // Полка выкуплена: пустой пакет с галочкой.
    empty() {
        const A = this.pal(), C = A.courier;
        return this.svg(110, 120, `
            <ellipse cx="55" cy="112" rx="42" ry="6" fill="${A.line}"/>
            <path d="M38 34 q0 -22 17 -22 q17 0 17 22" fill="none" stroke="${C.dark}" stroke-width="4" stroke-linecap="round"/>
            <path d="M18 30 h74 l5 76 q0.4 6 -6 6 h-72 q-6.4 0 -6 -6 Z" fill="${A.tints.pot}"/>
            <path d="M18 30 h74 l1 14 h-76 Z" fill="${C.lamp}" opacity="0.7"/>
            <circle cx="55" cy="74" r="20" fill="${A.brand}"/>
            <path d="M46 74.6 l6.6 6.6 l12 -13.4" fill="none" stroke="${A.card}" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
};

if (typeof window !== 'undefined') window.KitchenShopArt = KitchenShopArt;
