// ================= КОСМЕТИКА НА ТЕЛЕ: КАК ОНА НАРИСОВАНА =================
// Восемь предметов гардероба тщеславия. Каталог (что почём) — в
// src/config/pride-wardrobe.js, кроильный станок — в src/core/worm-garment.js,
// здесь только КАРТИНКА.
//
// ---------- ПОЧЕМУ В ЯДРЕ, А НЕ В МИНИ-ИГРЕ ----------
// Купленное носится ВЕЗДЕ — в комнате, на кухне, в ванной, в бою, — а не
// только на дорожке (docs/plan/17-pride.md, раздел 8). Значит рисовать это
// обязан рендерер персонажа, и лежать оно должно рядом с ним. Мини-игра
// тщеславия здесь только продавец.
//
// ---------- КАК ЧИТАТЬ ЭТОТ ФАЙЛ ----------
// Предмет — это ЗАПИСЬ, а не функция с путями. Ткань описывается охватом
// (докуда по части) и точками в координатах выкройки (u, v): u — поперёк
// тела, где ±1 РОВНО край части, v — вдоль охвата сверху вниз. Ни одного
// `rx * 0.46` здесь быть не должно: как только оно появляется, вещь снова
// начинает жить своей жизнью и промахиваться мимо тела.
//
// Исключение — род `rigid`: очки, цилиндр, банты. Они не кроятся по телу, а
// надеваются на опору (глаз, макушка, ось части), и выкройка им мешает.
const WormCosmetics = {

    // Что рисовать для предмета. Возвращает строку SVG в местных координатах
    // части; null — предмета нет, вешать нечего.
    art(itemId, r, skin, fit, sub, ref) {
        const pattern = this.ITEMS[itemId];
        if (!pattern) return null;
        // ---------- ВИТРИНА ЗОВЁТ БЕЗ ЧАСТИ ----------
        // В костюмерной и в лавке надо показать вещь ЦЕЛИКОМ. Отдельной
        // картинки для карточки не заводим: она разойдётся с настоящей вещью
        // на первой же правке. Вместо этого собираем те же половины и ставим
        // их друг под другом, как они стоят на теле.
        if (!sub && pattern.parts) {
            const R = (fit && fit.rx) || r;
            const order = ['upper', 'lower'].filter(k => pattern.parts[k]);
            if (!order.length) return null;
            return order.map(k => {
                // Верх сидит на сегменте поменьше и выше — так же и на карточке.
                const up = k === 'upper';
                const half = WormGarment.build(pattern,
                    { rx: R * (up ? 0.82 : 1), ry: R * (up ? 0.82 : 1) }, skin, k, R);
                if (!half) return '';
                return `<g transform="translate(0,${(up ? -R * 0.9 : R * 0.3).toFixed(1)})">${half}</g>`;
            }).join('');
        }
        return WormGarment.build(pattern, fit || { rx: r, ry: r }, skin, sub, ref);
    },

    // ---------- ПОКАЗ НА КАРТОЧКЕ ----------
    // В витрине нет ни тела, ни рендерера — значит нет и того, кто ставит
    // куски по чертам: линзы садятся на глаза, серьга на ухо, сигара на рот
    // уже НА ТЕЛЕ. Без них обе линзы ложатся в одну точку, а серьга
    // оказывается в углу карточки.
    //
    // Отдельной картинки для витрины не заводим — она разойдётся с настоящей
    // вещью на первой же правке. Вместо этого раскладываем ТЕ ЖЕ куски по
    // умолчанию, по одной короткой записи на гнездо.
    CARD: {
        // Линзы разносим на глазную ширину, перемычку растягиваем между ними.
        eyes(svg, r) {
            const d = r * 0.52;
            return svg.replace(/data-eye="left"/, `data-eye="left" transform="translate(${-d},0)"`)
                      .replace(/data-eye="right"/, `data-eye="right" transform="translate(${d},0)"`)
                      .replace(/data-span="1"/, `data-span="1" transform="scale(${d * 2},1)"`);
        },
        // Серьга нарисована в координатах уха — сдвигаем её в середину.
        ears(svg, r) {
            const F = WormSilhouette.face, k = r / 8;
            return `<g transform="scale(${k.toFixed(3)}) translate(${-F.earJewelX},${(-F.earJewelY - 4).toFixed(1)})">${svg}</g>`;
        },
        // Сигара нарисована в координатах рта — туда же.
        mouth(svg, r) {
            const W = WormSilhouette.face.mouthHalf, k = r / (W * 0.95);
            return `<g transform="scale(${k.toFixed(3)}) translate(${(-W * 1.45).toFixed(1)},0)">${svg}</g>`;
        }
    },

    // Картинка для витрины: вещь целиком, без тела под ней.
    cardArt(itemId, r, skin, slot) {
        const p = this.ITEMS[itemId];
        // Вещь, надетая на хвост целиком (носок, лисий хвост), обходит его
        // силуэт — на витрине тела нет, и мерку даёт хвост в пропорциях
        // настоящего. `cardRot` — как её поставить: носок стоймя (резинка
        // вверх, стопа вбок), хвост — лёжа, кончиком влево: наискосок он
        // выходил мелким и тощим. Центр и масштаб карточка
        // берёт по габариту сама (PrideStore.fitArt).
        if (p && p.tailShape) {
            const svg = WormGarment.build(p, { rx: r, ry: r, shape: this.cardTail(r) }, skin);
            return svg && `<g transform="rotate(${p.cardRot || 0})">${svg}</g>`;
        }
        // Шёрстка на коже (лисья голова) на теле обрезается черепом; на
        // витрине черепа нет — вещь рисует себе голову-кружок сама (card).
        if (p && p.skin) return WormGarment.build(p, { rx: r, ry: r, card: true }, skin);
        const svg = this.art(itemId, r, skin);
        if (!svg) return null;
        const lay = this.CARD[slot];
        return lay ? lay(svg, r) : svg;
    },

    // Хвост для витрины: тела нет, а носку нужен силуэт, который он
    // обходит. Пропорции — как у хвоста червя по умолчанию (длина ≈ 3.2
    // толщины у основания), масштаб — от размера карточки.
    cardTail(r) {
        const L = r * 3.2, R = r;
        return wormTailShape(L, R, R * WORM_TAIL_TIP_RATIO, -L * 0.6);
    },

    // Многочастная ли вещь и какие у неё части.
    partsOf(itemId) {
        const p = this.ITEMS[itemId];
        return (p && p.parts) ? Object.keys(p.parts) : null;
    },

    // Полуширина предмета в долях радиуса части. По ней надетое прижимается
    // к телу при повороте. У ткани она не объявляется вовсе — выкройка сама
    // доходит до краёв части, и число берётся оттуда.
    halfWidth(itemId, sub) {
        const p = this.ITEMS[itemId];
        if (p && p.parts && sub) return WormGarment.halfWidth(Object.assign({}, p, p.parts[sub]));
        return WormGarment.halfWidth(p);
    },

    // ---------- ПОСАДКИ ЗДЕСЬ НЕТ ----------
    // Она объявлялась в предмете и была лишним решением у художника: любые
    // очки садятся на глаза, любая шляпа — на макушку, любая сигара — на рот.
    // Теперь посадку даёт ГНЕЗДО (`seat` в WormMarks.SLOTS), а предмету
    // остаётся только картинка.

    ITEMS: {

        // ---------- ГОЛОВА ----------
        // Цилиндр не кроится по черепу: он НАДЕТ на него. Уровень полей
        // берётся от брови — цилиндр, надвинутый на глаза, читается не
        // нарядом, а тем, что персонаж прячется.
        // ---------- РЕВИЗИЯ 19.12: ВЕЩЬ УЗНАЁТСЯ ОБЪЁМОМ, А НЕ ЗНАЧКОМ ----------
        // Игрок: «условные, кривенькие, некоторые с трудом распознаются».
        // Плоская заливка одним цветом читалась наклейкой: цилиндр — чёрной
        // трапецией, корона — жёлтой гребёнкой. Каждой вещи добавлено ровно
        // то, по чему её узнают в жизни, и ничего сверх трёх фигур:
        //   цилиндр — поля с загибом, видимый верх тульи, атласный блик;
        //   корона — бархатная шапка в просветах зубцов, жемчуг, камни.
        // Камера стоит выше червя, поэтому у всего, что надето на голову,
        // виден ВЕРХ (эллипс тульи, задняя половина полей) и кромки идут
        // дугой книзу.
        'top-hat': {
            kind: 'rigid', halfW: 1.04,
            draw(g) {
                const C = g.C, ry = g.ry, r = g.rx, n = (v) => v.toFixed(2);
                const by = g.eye.y - g.eye.r * 1.7 - ry * 0.1;    // уровень полей
                // Поля чуть шире черепа на этой высоте — проходят ПЕРЕД
                // ушами, а не сквозь них.
                const brim = r * 1.04, w = r * 0.58, h = ry * 1.0, top = by - h;
                const wt = w * 1.07;                              // тулья к верху чуть шире
                const sag = ry * 0.05, sw = STROKE.structure;
                // Тулья с лёгкой талией: прямая трапеция читалась ведром.
                const crown = `M ${n(-w)} ${n(by)} C ${n(-w * 0.93)} ${n(by - h * 0.45)} ${n(-wt * 0.96)} ${n(top + h * 0.22)} ${n(-wt)} ${n(top)}
                    L ${n(wt)} ${n(top)} C ${n(wt * 0.96)} ${n(top + h * 0.22)} ${n(w * 0.93)} ${n(by - h * 0.45)} ${n(w)} ${n(by)}
                    Q 0 ${n(by + sag * 2)} ${n(-w)} ${n(by)} Z`;
                // Лента по кругу тульи — обе кромки дугой.
                const b0 = by - h * 0.32, b1 = by - h * 0.05, xa = w * 0.955, xb = w * 0.995;
                const band = `M ${n(-xa)} ${n(b0)} Q 0 ${n(b0 + sag * 2)} ${n(xa)} ${n(b0)} L ${n(xb)} ${n(b1)}
                    Q 0 ${n(b1 + sag * 2)} ${n(-xb)} ${n(b1)} Z`;
                // Поля спереди — серп с загнутыми вверх концами.
                const tipY = by - ry * 0.09;
                const front = `M ${n(-brim)} ${n(tipY)} Q 0 ${n(by + ry * 0.11)} ${n(brim)} ${n(tipY)}
                    Q 0 ${n(by + ry * 0.36)} ${n(-brim)} ${n(tipY)} Z`;
                return `<g transform="rotate(-6)">
                    <ellipse cx="0" cy="${n(by - ry * 0.03)}" rx="${n(brim * 0.97)}" ry="${n(ry * 0.11)}"
                             fill="${C.cloth[700]}" stroke="${g.ink}" stroke-width="${sw}"/>
                    <path d="${crown}" fill="${C.cloth[700]}" stroke="${g.ink}" stroke-width="${sw}" stroke-linejoin="round"/>
                    <path d="M ${n(-w * 0.66)} ${n(b0)} L ${n(-w * 0.4)} ${n(b0)} L ${n(-wt * 0.42)} ${n(top + ry * 0.08)} L ${n(-wt * 0.7)} ${n(top + ry * 0.08)} Z"
                          fill="${C.cloth[500]}"/>
                    <path d="M ${n(-w * 0.5)} ${n(b0 - ry * 0.04)} L ${n(-wt * 0.55)} ${n(top + ry * 0.14)}"
                          stroke="${C.pearl[300]}" stroke-width="${STROKE.detail}" opacity="0.35" fill="none" stroke-linecap="round"/>
                    <ellipse cx="0" cy="${n(top)}" rx="${n(wt)}" ry="${n(ry * 0.1)}"
                             fill="${C.cloth[500]}" stroke="${g.ink}" stroke-width="${sw}"/>
                    <path d="${band}" fill="${C.silk[500]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                    <path d="M ${n(-xa)} ${n(b0 + ry * 0.02)} Q 0 ${n(b0 + sag * 2 + ry * 0.02)} ${n(xa)} ${n(b0 + ry * 0.02)}"
                          stroke="${C.silk[300]}" stroke-width="${STROKE.detail}" fill="none"/>
                    <path d="${front}" fill="${C.cloth[900]}" stroke="${g.ink}" stroke-width="${sw}" stroke-linejoin="round"/>
                    <path d="M ${n(-brim * 0.86)} ${n(tipY + ry * 0.04)} Q ${n(-brim * 0.5)} ${n(by + ry * 0.07)} ${n(-brim * 0.18)} ${n(by + ry * 0.08)}"
                          stroke="${C.cloth[500]}" stroke-width="${STROKE.detail}" fill="none" stroke-linecap="round"/>
                </g>`;
            }
        },

        // Очки — единственная вещь, которая читалась и до появления выкройки.
        // Причина ровно одна: её размер задан ЧЕРТОЙ лица, а не долей
        // радиуса, и она едет вместе с этой чертой. Выкройка делает то же
        // самое для ткани.
        // Очки. Каждая линза сидит на СВОЁМ глазу (data-eye), перемычка
        // растягивается между ними (data-span). Одним узлом на оба глаза не
        // выходит: при повороте они сужаются по-разному, и общая шкала
        // делала дальнюю линзу у́же её глаза — из-под неё выглядывала склера.
        //
        // Рисуется в МЕСТНЫХ координатах глаза: начало — центр яблока,
        // радиус яблока — g.eye.r. Ракурсное сужение уже в узле глаза, и
        // линзе оно достаётся даром.
        'shades': {
            kind: 'rigid', halfW: 0.72,
            draw(g) {
                const C = g.C, R = g.eye.r, n = (v) => v.toFixed(2);
                const w = R * 3.35, h = R * 2.7;
                // ---------- АВИАТОРЫ, А НЕ ДВА ПРЯМОУГОЛЬНИКА ----------
                // Скруглённые прямоугольники читались сваркой или маской.
                // Капля, опущенная к носу, плюс два косых блика на стекле —
                // и это солнечные очки при любом размере. dir — наружу от
                // середины лица; дужка уходит к уху.
                const lens = (dir) => {
                    const o = dir, i = -dir;
                    const d = `M ${n(i * w * 0.48)} ${n(-h * 0.44)} L ${n(o * w * 0.5)} ${n(-h * 0.5)}
                        C ${n(o * w * 0.57)} ${n(h * 0.06)} ${n(o * w * 0.22)} ${n(h * 0.5)} ${n(i * w * 0.16)} ${n(h * 0.5)}
                        C ${n(i * w * 0.5)} ${n(h * 0.5)} ${n(i * w * 0.56)} ${n(h * 0.06)} ${n(i * w * 0.48)} ${n(-h * 0.44)} Z`;
                    return `<path d="${d}" fill="${C.lens[700]}" stroke="${g.ink}" stroke-width="${n(STROKE.structure * 1.9)}" stroke-linejoin="round"/>
                    <path data-lens="1" d="${d}" fill="${C.lens[500]}" stroke="${C.gilt[500]}" stroke-width="${STROKE.structure}" stroke-linejoin="round"/>
                    <path d="M ${n(i * w * 0.44)} ${n(-h * 0.36)} L ${n(o * w * 0.46)} ${n(-h * 0.4)}"
                          stroke="${C.gilt[100]}" stroke-width="${STROKE.detail}" fill="none" stroke-linecap="round" opacity="0.8"/>
                    <path d="M ${n(-w * 0.26)} ${n(h * 0.26)} L ${n(w * 0.1)} ${n(-h * 0.24)}"
                          stroke="${C.pearl[300]}" stroke-width="${n(R * 0.3)}" opacity="0.5" fill="none" stroke-linecap="round"/>
                    <path d="M ${n(w * 0.02)} ${n(h * 0.3)} L ${n(w * 0.24)} ${n(0)}"
                          stroke="${C.pearl[300]}" stroke-width="${n(R * 0.16)}" opacity="0.4" fill="none" stroke-linecap="round"/>
                    <path d="M ${n(o * w * 0.5)} ${n(-h * 0.42)} L ${n(o * (w * 0.5 + R * 0.7))} ${n(-h * 0.2)}"
                          stroke="${C.gilt[700]}" stroke-width="${n(R * 0.28)}" fill="none" stroke-linecap="round"/>`;
                };
                // Перемычка: прямоугольник шириной РОВНО единица, центр в
                // нуле по x. Растягивает его рендерер — ровно на расстояние
                // между глазами, каким бы оно ни стало при повороте. У
                // авиаторов она наверху, на линии брови.
                const br = R * 0.26;
                return `<rect data-span="1" x="-0.5" y="${n(-h * 0.36 - br / 2)}"
                          width="1" height="${n(br)}" fill="${C.gilt[500]}"/>
                    <g data-eye="left">${lens(-1)}</g>
                    <g data-eye="right">${lens(1)}</g>`;
            }
        },

        // Сигара во рту. Твёрдая вещь: сидит на морде и едет вместе с
        // ней — узел повторяет transform самой морды, своей формулы у него
        // нет (одно описание на всех, docs/traps.md, п. 103).
        // Сигара во рту. Рисуется в МЕСТНЫХ координатах РТА: уголки губ на
        // x = ±face.mouthHalf, начало — середина рта. Узел повторяет
        // transform самого рта, поэтому и сдвиг, и сужение при повороте
        // достаются даром и ровно те же, что у рта (docs/traps.md, п. 103).
        'cigar': {
            kind: 'rigid', halfW: 0.75,
            // ---------- СИГАРА, А НЕ СИГАРЕТА ----------
            // Белая тонкая палочка читалась сигаретой. Сигару узнают по
            // трём вещам: толстая коричневая, с бумажным кольцом у рта и с
            // пеплом и угольком на конце. Дымок — четвёртая, но лёгкая:
            // полупрозрачная линия, а не фигура.
            draw(g) {
                const C = g.C, W = WormSilhouette.face.mouthHalf, n = (v) => v.toFixed(2);
                const x0 = W * 0.6, len = W * 2.0, th = W * 0.27, ash = len * 0.86;
                const smoke = `M ${n(len + th * 0.4)} ${n(-th * 1.2)} C ${n(len + th * 1.6)} ${n(-th * 2.4)} ${n(len - th * 0.6)} ${n(-th * 3.4)}
                    ${n(len + th * 0.8)} ${n(-th * 4.8)} C ${n(len + th * 1.8)} ${n(-th * 5.8)} ${n(len + th * 0.2)} ${n(-th * 6.6)} ${n(len + th * 0.9)} ${n(-th * 7.6)}`;
                return `<g transform="translate(${n(x0)},0) rotate(-14)">
                    <rect x="0" y="${n(-th)}" width="${n(len)}" height="${n(th * 2)}" rx="${n(th)}"
                          fill="${C.tobacco[500]}" stroke="${g.ink}" stroke-width="${STROKE.detail}"/>
                    <path d="M ${n(th * 0.6)} ${n(-th * 0.5)} H ${n(ash - th * 0.2)}"
                          stroke="${C.tobacco[300]}" stroke-width="${n(th * 0.42)}" stroke-linecap="round" fill="none"/>
                    <path d="M ${n(th * 0.8)} ${n(th * 0.62)} H ${n(ash - th * 0.2)}"
                          stroke="${C.tobacco[700]}" stroke-width="${n(th * 0.36)}" stroke-linecap="round" fill="none"/>
                    <path d="M ${n(len * 0.5)} ${n(-th)} L ${n(len * 0.42)} ${n(th)} M ${n(len * 0.66)} ${n(-th)} L ${n(len * 0.58)} ${n(th)}"
                          stroke="${C.tobacco[700]}" stroke-width="${STROKE.hairline}" opacity="0.7" fill="none"/>
                    <rect x="${n(len * 0.16)}" y="${n(-th * 1.08)}" width="${n(len * 0.16)}" height="${n(th * 2.16)}"
                          fill="${C.silk[500]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                    <rect x="${n(len * 0.16)}" y="${n(-th * 0.34)}" width="${n(len * 0.16)}" height="${n(th * 0.68)}" fill="${C.gilt[300]}"/>
                    <path d="M ${n(ash)} ${n(-th)} H ${n(len - th)} A ${n(th)} ${n(th)} 0 0 1 ${n(len - th)} ${n(th)} H ${n(ash)} Z"
                          fill="${C.ash[500]}" stroke="${g.ink}" stroke-width="${STROKE.detail}"/>
                    <circle cx="${n(len - th * 0.9)}" cy="${n(-th * 0.3)}" r="${n(th * 0.22)}" fill="${C.ash[300]}"/>
                    <rect x="${n(ash - th * 0.32)}" y="${n(-th * 0.98)}" width="${n(th * 0.36)}" height="${n(th * 1.96)}" fill="${C.ember[500]}"/>
                    <rect x="${n(ash - th * 0.22)}" y="${n(-th * 0.5)}" width="${n(th * 0.16)}" height="${n(th * 1)}" fill="${C.ember[300]}"/>
                    <path d="${smoke}" stroke="${C.pearl[500]}" stroke-width="${n(th * 0.55)}" fill="none" stroke-linecap="round" opacity="0.45"/>
                </g>`;
            }
        },

        // Серьга. Рисуется в МЕСТНЫХ координатах уха и вешается на оба:
        // узел повторяет transform своего уха, поэтому дальнее ухо само
        // сожмётся и уедет, а зеркало левой стороны ставит монтаж.
        // Якорь (наружный нижний угол уха) и масштаб — у силуэта: предмету
        // их знать неоткуда.
        // ---------- КОЛЬЦО, А НЕ ТОЧКА ----------
        // Гвоздик с бусинкой на ухе размером с монету был точкой — его
        // принимали за пятнышко. Серьгу узнают по КОЛЬЦУ: крупный золотой
        // обруч с подвеской-каплей. Гвоздик остаётся — на нём кольцо висит
        // и вокруг него качается.
        'earrings': {
            kind: 'rigid', halfW: 0.4, swing: 1.6,
            draw(g) {
                const F = WormSilhouette.face, n = (v) => v.toFixed(2);
                const r = F.earUnit * 0.07;
                return `<circle cx="${F.earJewelX}" cy="${F.earJewelY}" r="${n(r)}"
                          fill="${g.C.gilt[500]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>`;
            },
            // ---------- ГВОЗДИК И ЕСТЬ ОСЬ КАЧАНИЯ ----------
            // Серьга висит на мочке, а не в середине уха: без этой точки
            // рендерер вертел подвеску вокруг начала координат уха, и она
            // при наклоне телефона отрывалась от своего же гвоздика.
            pivot() {
                const F = WormSilhouette.face;
                return { x: F.earJewelX, y: F.earJewelY };
            },
            // Подвеска качается на ходу — тем и отличается серьга от нашивки.
            hang(g) {
                const C = g.C, F = WormSilhouette.face, n = (v) => v.toFixed(2);
                const x = F.earJewelX, y = F.earJewelY;
                // Кольцо висит на гвоздике верхней точкой: ось качания лежит
                // НА подвеске (tools/test-tilt.js этого требует).
                const R = F.earUnit * 0.27, t = F.earUnit * 0.075, dr = F.earUnit * 0.1;
                const ring = `M 0 0 A ${n(R)} ${n(R)} 0 1 1 0 ${n(R * 2)} A ${n(R)} ${n(R)} 0 1 1 0 0`;
                const dy = R * 2;
                const drop = `M 0 ${n(dy - dr * 0.2)} C ${n(dr * 0.9)} ${n(dy + dr * 0.8)} ${n(dr * 1.05)} ${n(dy + dr * 1.9)} 0 ${n(dy + dr * 2.2)}
                    C ${n(-dr * 1.05)} ${n(dy + dr * 1.9)} ${n(-dr * 0.9)} ${n(dy + dr * 0.8)} 0 ${n(dy - dr * 0.2)} Z`;
                return `<g transform="translate(${x},${y})">
                    <path d="${ring}" stroke="${g.ink}" stroke-width="${n(t + STROKE.hairline * 2.4)}" fill="none"/>
                    <path d="${ring}" stroke="${C.gilt[500]}" stroke-width="${n(t)}" fill="none"/>
                    <path d="M ${n(-R * 0.72)} ${n(R * 0.3)} A ${n(R)} ${n(R)} 0 0 0 ${n(-R * 0.86)} ${n(R * 1.5)}"
                          stroke="${C.gilt[100]}" stroke-width="${n(t * 0.4)}" fill="none" stroke-linecap="round"/>
                    <path d="${drop}" fill="${C.kiss[500]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                    <circle cx="${n(-dr * 0.3)}" cy="${n(dy + dr * 0.9)}" r="${n(dr * 0.3)}" fill="${C.pearl[300]}"/></g>`;
            }
        },

        // ---------- ВТОРОЙ РЯД: КОРОНА, МОНОКЛЬ, УСЫ, БАНТ НА УХО ----------
        // Тем, у кого в гнезде был один предмет, добавлена пара: к блеску —
        // одежда и наоборот. Рисуются теми же приёмами, что первые: корона
        // надета на череп как цилиндр, монокль — вещь на ОДИН глаз (data-eye
        // только у правого, перемычки нет), усы в координатах рта, бант на ухе
        // в координатах уха. Своих формул посадки у них нет (см. ниже).
        'crown': {
            kind: 'rigid', halfW: 0.72,
            draw(g) {
                const C = g.C, ry = g.ry, r = g.rx, n = (v) => v.toFixed(2);
                const by = g.eye.y - g.eye.r * 1.7 - ry * 0.1;
                const w = r * 0.58, h = ry * 0.86, sag = ry * 0.05, sw = STROKE.structure;
                const bt = by - h * 0.3;                          // верх обруча
                // Бархатная шапка внутри короны: в просветах между зубцами
                // видно красное, а не голову. Именно по этому корону и
                // отличают от гребёнки или забора.
                const cap = `M ${n(-w * 0.94)} ${n(bt)} C ${n(-w * 1.0)} ${n(by - h * 1.02)} ${n(w * 1.0)} ${n(by - h * 1.02)} ${n(w * 0.94)} ${n(bt)} Z`;
                // Пять зубцов, средний выше: [x, высота] вершин и впадин.
                const tips = [[-1.07, 0.9], [-0.5, 0.82], [0, 1], [0.5, 0.82], [1.07, 0.9]];
                const vals = [-0.78, -0.25, 0.25, 0.78];
                let d = `M ${n(-w)} ${n(by)}`;
                tips.forEach((t, k) => {
                    d += ` L ${n(t[0] * w)} ${n(by - h * t[1])}`;
                    if (k < vals.length) d += ` L ${n(vals[k] * w)} ${n(by - h * 0.45)}`;
                });
                d += ` L ${n(w)} ${n(by)} Q 0 ${n(by + sag * 2)} ${n(-w)} ${n(by)} Z`;
                const band = `M ${n(-w * 1.01)} ${n(bt)} Q 0 ${n(bt + sag * 2)} ${n(w * 1.01)} ${n(bt)} L ${n(w)} ${n(by)}
                    Q 0 ${n(by + sag * 2)} ${n(-w)} ${n(by)} Z`;
                // Свет слева: светлая грань у каждого зубца.
                const lit = tips.map(t => {
                    const x = t[0] * w, y = by - h * t[1];
                    return `M ${n(x - w * 0.02)} ${n(y + h * 0.12)} L ${n(x - w * 0.15)} ${n(bt)} L ${n(x - w * 0.04)} ${n(bt)} Z`;
                }).join(' ');
                const pearl = (t, k) => {
                    const x = t[0] * w, y = by - h * t[1], pr = ry * k;
                    return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(pr)}" fill="${C.pearl[500]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                        <circle cx="${n(x - pr * 0.35)}" cy="${n(y - pr * 0.35)}" r="${n(pr * 0.38)}" fill="${C.pearl[300]}"/>`;
                };
                const gem = (x, y, rx, ryy, fill, hi) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ryy)}"
                        fill="${fill}" stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                    <circle cx="${n(x - rx * 0.35)}" cy="${n(y - ryy * 0.35)}" r="${n(Math.min(rx, ryy) * 0.35)}" fill="${hi}"/>`;
                const gy = (bt + by) / 2 + sag * 0.9;
                return `<g transform="rotate(-6)">
                    <path d="${cap}" fill="${C.silk[700]}" stroke="${g.ink}" stroke-width="${sw}"/>
                    <path d="M ${n(-w * 0.5)} ${n(by - h * 0.62)} Q 0 ${n(by - h * 0.86)} ${n(w * 0.4)} ${n(by - h * 0.64)}"
                          stroke="${C.silk[500]}" stroke-width="${STROKE.detail}" fill="none" stroke-linecap="round"/>
                    <path d="${d}" fill="${C.gilt[500]}" stroke="${g.ink}" stroke-width="${sw}" stroke-linejoin="round"/>
                    <path d="${lit}" fill="${C.gilt[300]}"/>
                    <path d="${band}" fill="${C.gilt[500]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                    <path d="M ${n(-w * 0.98)} ${n(bt + ry * 0.025)} Q 0 ${n(bt + sag * 2 + ry * 0.025)} ${n(w * 0.98)} ${n(bt + ry * 0.025)}"
                          stroke="${C.gilt[100]}" stroke-width="${STROKE.detail}" fill="none"/>
                    <path d="M ${n(-w * 0.98)} ${n(by - ry * 0.03)} Q 0 ${n(by + sag * 2 - ry * 0.03)} ${n(w * 0.98)} ${n(by - ry * 0.03)}"
                          stroke="${C.gilt[700]}" stroke-width="${STROKE.detail}" fill="none"/>
                    ${gem(0, gy, w * 0.15, h * 0.1, C.kiss[500], C.pearl[300])}
                    ${gem(-w * 0.58, gy - sag * 0.5, w * 0.09, h * 0.075, C.gem.blue, C.gem.blueHi)}
                    ${gem(w * 0.58, gy - sag * 0.5, w * 0.09, h * 0.075, C.gem.blue, C.gem.blueHi)}
                    ${tips.map((t, k) => pearl(t, k === 2 ? 0.085 : 0.065)).join('')}
                </g>`;
            }
        },

        // Монокль: кольцо на правом глазу и цепочка вниз. Левого куска нет —
        // посадка на один глаз уже умеет такое (worm-build, «парная черта»).
        'monocle': {
            kind: 'rigid', halfW: 0.6,
            // Тонкое кольцо читалось царапиной вокруг глаза. Монокль узнают по
            // ТОЛСТОЙ золотой оправе, блику на стекле и цепочке, уходящей
            // вниз за щёку, — все три теперь крупнее линии контура.
            draw(g) {
                const C = g.C, R = g.eye.r, rr = R * 1.75, n = (v) => v.toFixed(2);
                const arc = (r0, a0, a1) => {
                    const p = (a) => `${n(Math.cos(a * Math.PI / 180) * r0)} ${n(Math.sin(a * Math.PI / 180) * r0)}`;
                    return `M ${p(a0)} A ${n(r0)} ${n(r0)} 0 0 1 ${p(a1)}`;
                };
                const chain = `M ${n(rr * 0.74)} ${n(rr * 0.74)} C ${n(rr * 1.7)} ${n(rr * 1.4)} ${n(rr * 1.5)} ${n(rr * 2.7)} ${n(rr * 0.7)} ${n(rr * 3.4)}`;
                return `<g data-eye="right">
                    <path d="${chain}" stroke="${g.ink}" stroke-width="${n(R * 0.36)}" fill="none" stroke-linecap="round"/>
                    <path d="${chain}" stroke="${C.gilt[500]}" stroke-width="${n(R * 0.22)}" fill="none" stroke-linecap="round"
                          stroke-dasharray="${n(R * 0.3)} ${n(R * 0.12)}"/>
                    <circle cx="0" cy="0" r="${n(rr)}" fill="${C.pearl[300]}" fill-opacity="0.16"
                            stroke="${g.ink}" stroke-width="${n(R * 0.56)}"/>
                    <circle cx="0" cy="0" r="${n(rr)}" fill="none" stroke="${C.gilt[500]}" stroke-width="${n(R * 0.36)}"/>
                    <path d="${arc(rr, 190, 280)}" stroke="${C.gilt[100]}" stroke-width="${n(R * 0.12)}" fill="none" stroke-linecap="round"/>
                    <path d="${arc(rr, 20, 90)}" stroke="${C.gilt[700]}" stroke-width="${n(R * 0.12)}" fill="none" stroke-linecap="round"/>
                    <path d="${arc(rr * 0.68, 200, 255)}" stroke="${C.pearl[300]}" stroke-width="${n(R * 0.2)}" opacity="0.75" fill="none" stroke-linecap="round"/>
                    <circle cx="${n(rr * 0.74)}" cy="${n(rr * 0.74)}" r="${n(R * 0.24)}" fill="${C.gilt[500]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                </g>`;
            }
        },

        // Усы: от середины над ртом к уголкам, кончики загнуты вверх.
        // Правая половина рисуется в координатах рта, левая — зеркалом.
        'mustache': {
            kind: 'rigid', halfW: 0.75,
            // ---------- ПОДКРУЧЕННЫЕ, А НЕ КЛЯКСА ----------
            // Комок под пятачком в ширину рта читался грязью. Усы узнают по
            // размаху ЗА уголки рта и по закрученным кверху кончикам —
            // «руль велосипеда». Плюс две светлые пряди: без них тёмная
            // заливка снова слипается в пятно.
            draw(g) {
                const C = g.C, W = WormSilhouette.face.mouthHalf;
                const P = (x, y) => `${(W * x).toFixed(2)} ${(W * y).toFixed(2)}`;
                const half = `M ${P(0, -0.6)}
                    C ${P(0.28, -0.78)} ${P(0.72, -0.66)} ${P(0.98, -0.48)}
                    C ${P(1.18, -0.36)} ${P(1.36, -0.46)} ${P(1.44, -0.72)}
                    C ${P(1.5, -0.94)} ${P(1.3, -1.06)} ${P(1.17, -0.94)}
                    C ${P(1.3, -0.9)} ${P(1.35, -0.78)} ${P(1.28, -0.66)}
                    C ${P(1.16, -0.4)} ${P(0.98, -0.06)} ${P(0.62, -0.05)}
                    C ${P(0.34, -0.04)} ${P(0.12, -0.14)} ${P(0, -0.22)} Z`;
                const strands = `M ${P(0.16, -0.5)} C ${P(0.45, -0.62)} ${P(0.8, -0.5)} ${P(1.05, -0.38)}
                    M ${P(0.22, -0.34)} C ${P(0.5, -0.36)} ${P(0.78, -0.3)} ${P(0.98, -0.24)}`;
                const one = `<path d="${half}" fill="${C.hair[700]}" stroke="${g.ink}" stroke-width="${STROKE.detail}" stroke-linejoin="round"/>
                    <path d="${strands}" stroke="${C.hair[300]}" stroke-width="${STROKE.detail}" fill="none" stroke-linecap="round" opacity="0.85"/>`;
                return `<g>${one}<g transform="scale(-1,1)">${one}</g></g>`;
            }
        },

        // Бант на ухе: рисуется в координатах уха, как серьга, но не качается.
        // ---------- БАНТ, А НЕ КРОШКА ----------
        // Два треугольника на краю уха были крошкой: их не замечали вовсе.
        // Бант сидит у ОСНОВАНИЯ уха, как заколка, — крупный, в горошек
        // (горошек и есть то, что отличает бант от бабочки), и с двумя
        // хвостиками, которые качаются на ходу.
        'ear-bow': {
            kind: 'rigid', halfW: 0.4, swing: 1.2,
            BOW: { x: 1, y: 1, rot: -16, u: 0.3 },
            draw(g) {
                const C = g.C, F = WormSilhouette.face, B = this.BOW, u = F.earUnit * B.u, n = (v) => v.toFixed(2);
                const loop = (s) => `M 0 0 C ${n(s * u * 0.5)} ${n(-u * 1.1)} ${n(s * u * 1.75)} ${n(-u * 1.0)} ${n(s * u * 1.6)} ${n(-u * 0.05)}
                    C ${n(s * u * 1.75)} ${n(u * 0.9)} ${n(s * u * 0.55)} ${n(u * 0.95)} 0 0 Z`;
                const fold = (s) => `M ${n(s * u * 0.3)} ${n(-u * 0.12)} Q ${n(s * u * 0.9)} ${n(-u * 0.4)} ${n(s * u * 1.3)} ${n(-u * 0.5)}
                    M ${n(s * u * 0.3)} ${n(u * 0.14)} Q ${n(s * u * 0.9)} ${n(u * 0.42)} ${n(s * u * 1.3)} ${n(u * 0.5)}`;
                const dots = (s) => [[0.95, -0.42], [1.25, 0.22], [0.7, 0.4]].map(q =>
                    `<circle cx="${n(s * u * q[0])}" cy="${n(u * q[1])}" r="${n(u * 0.13)}" fill="${C.pearl[300]}"/>`).join('');
                return `<g transform="translate(${B.x},${B.y}) rotate(${B.rot})">
                    <path d="${loop(-1)} ${loop(1)}" fill="${C.silk[500]}" stroke="${g.ink}" stroke-width="${STROKE.detail}" stroke-linejoin="round"/>
                    ${dots(-1)}${dots(1)}
                    <path d="${fold(-1)} ${fold(1)}" stroke="${C.silk[700]}" stroke-width="${STROKE.hairline}" fill="none" stroke-linecap="round"/>
                    <path d="M ${n(-u * 1.35)} ${n(-u * 0.55)} Q ${n(-u * 0.9)} ${n(-u * 0.85)} ${n(-u * 0.45)} ${n(-u * 0.5)}"
                          stroke="${C.silk[300]}" stroke-width="${STROKE.detail}" fill="none" stroke-linecap="round"/>
                    <rect x="${n(-u * 0.34)}" y="${n(-u * 0.42)}" width="${n(u * 0.68)}" height="${n(u * 0.84)}" rx="${n(u * 0.22)}"
                          fill="${C.silk[700]}" stroke="${g.ink}" stroke-width="${STROKE.detail}"/>
                </g>`;
            },
            // Хвостики выходят из узла — он и есть ось качания.
            pivot() {
                const B = this.BOW;
                return { x: B.x, y: B.y };
            },
            hang(g) {
                const C = g.C, F = WormSilhouette.face, B = this.BOW, u = F.earUnit * B.u, n = (v) => v.toFixed(2);
                // Конец с вырезом «ласточкин хвост» — по нему ленту узнают.
                const tail = (s) => `M ${n(s * u * 0.12)} 0 L ${n(s * u * 0.62)} ${n(u * 1.6)} L ${n(s * u * 0.42)} ${n(u * 1.38)}
                    L ${n(s * u * 0.18)} ${n(u * 1.62)} L ${n(-s * u * 0.12)} ${n(u * 0.2)} Z`;
                return `<g transform="translate(${B.x},${B.y})">
                    <path d="${tail(-1)} ${tail(1)}" fill="${C.silk[500]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}" stroke-linejoin="round"/>
                </g>`;
            }
        },

        // ---------- ШЕЯ ----------
        // Бабочка была розовой мошкой на шее и не читалась вовсе. Теперь это
        // ВОРОТНИК — светлая полоса во всю шею — и бабочка НА нём. Светлое
        // поле тут важнее самой бабочки: кожа у червя бывает почти чёрной, и
        // тёмная вещь на ней не видна ни в каком ракурсе.
        'bow-tie': {
            kind: 'cloth', cover: [-0.66, 0.34],
            base: g => g.C.linen[500],
            // Блик по верхней кромке нарисован НА ткани — едет с обшивкой.
            paint: g => `<path d="${g.band(0.0, 0.22)}" fill="${g.C.linen[300]}"/>`,
            // Бабочка лежит на груди: при развороте съезжает и сужается.
            faceHalf: 0.9,
            face(g) {
                const C = g.C, n = (v) => v.toFixed(2);
                const P = (u, v) => { const q = g.at(u, v); return n(q.x) + ' ' + n(q.y); };
                // Петли доходят до u = ±1, то есть уходят ЗА шею. Пока они
                // кончались внутри (0.9), их обведённый край шёл вертикальной
                // линией по краю воротника — и весь воротник читался
                // картонной коробкой. Бабочка шириной с шею её и обнимает.
                //
                // Ревизия 19.12: два прямых треугольника читались песочными
                // часами. Бабочку узнают по ПЕРЕТЯЖКЕ: крыло пухлое сверху и
                // снизу, у узла сжато, по нему расходятся складки к краю.
                const wing = (s) => `M ${P(s * 0.13, 0.3)} Q ${P(s * 0.52, -0.06)} ${P(s, 0.04)}
                    Q ${P(s * 0.84, 0.5)} ${P(s, 0.98)} Q ${P(s * 0.52, 1.08)} ${P(s * 0.13, 0.74)} Z`;
                const folds = (s) => `M ${P(s * 0.2, 0.42)} Q ${P(s * 0.5, 0.3)} ${P(s * 0.8, 0.26)}
                    M ${P(s * 0.2, 0.6)} Q ${P(s * 0.5, 0.7)} ${P(s * 0.8, 0.76)}`;
                const shine = (s) => `M ${P(s * 0.22, 0.32)} Q ${P(s * 0.5, 0.1)} ${P(s * 0.84, 0.12)}`;
                const knot = g.at(0, 0.52);
                const kw = g.hw(0.52) * 0.19, kh = Math.abs(g.y(0.84) - g.y(0.2)) / 2;
                return `<path d="${wing(-1)} ${wing(1)}" fill="${C.silk[500]}" stroke="${g.ink}" stroke-width="${STROKE.detail}"
                          stroke-linejoin="round"/>
                    <path d="${folds(-1)} ${folds(1)}" stroke="${C.silk[700]}" stroke-width="${STROKE.detail}" fill="none" stroke-linecap="round"/>
                    <path d="${shine(-1)} ${shine(1)}" stroke="${C.silk[300]}" stroke-width="${n(STROKE.detail * 1.6)}" fill="none" stroke-linecap="round"/>
                    <rect x="${n(knot.x - kw)}" y="${n(knot.y - kh)}" width="${n(kw * 2)}" height="${n(kh * 2)}" rx="${n(kw * 0.7)}"
                          fill="${C.silk[700]}" stroke="${g.ink}" stroke-width="${STROKE.detail}"/>
                    <path d="M ${n(knot.x - kw * 0.3)} ${n(knot.y - kh * 0.55)} V ${n(knot.y + kh * 0.2)}"
                          stroke="${C.silk[300]}" stroke-width="${STROKE.detail}" fill="none" stroke-linecap="round"/>`;
            }
        },

        // Цепь — твёрдая вещь: она не кроится, а ЛЕЖИТ на шее и провисает.
        // Подвеска отдельным качающимся куском: тем и отличается наряд от
        // наклейки.
        'chain': {
            kind: 'rigid', halfW: 0.9, swing: 0.8,
            // ---------- ЗВЕНЬЯ, А НЕ БУСЫ ----------
            // Нитка с семью кружками читалась бусами, а горчичный цвет —
            // бижутерией. Толстая цепь: чернильный жгут, по нему звенья
            // попеременно светлые и тёмные (так глаз и считает звенья), сверху
            // тонкий блик. Ювелирное золото, а не латунь дорожки.
            draw(g) {
                const C = g.C, unit = Math.min(g.rx, g.ry), n = (v) => v.toFixed(2);
                // Концы подобраны так, чтобы КРАЙ звена был внутри шеи, а не
                // его центр: на u = ±0.98 половина звена висела в воздухе.
                const end = 0.82;
                let d = '';
                for (let i = 0; i <= 20; i++) {
                    const t = -1 + i / 10;
                    const q = g.at(t * end, 0.16 + (1 - t * t) * 0.62);
                    d += (i ? ' L ' : 'M ') + n(q.x) + ' ' + n(q.y);
                }
                const lw = unit * 0.2, link = unit * 0.11;
                return `<path d="${d}" fill="none" stroke="${g.ink}" stroke-width="${n(lw + STROKE.hairline * 2.6)}" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="${d}" fill="none" stroke="${C.gilt[500]}" stroke-width="${n(lw)}" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="${d}" fill="none" stroke="${C.gilt[700]}" stroke-width="${n(lw)}" stroke-dasharray="${n(link)} ${n(link)}"/>
                    <path d="${d}" fill="none" stroke="${C.gilt[100]}" stroke-width="${n(lw * 0.28)}" stroke-dasharray="${n(link * 0.7)} ${n(link * 1.3)}"
                          stroke-dashoffset="${n(-link * 1.15)}" transform="translate(0,${n(-lw * 0.2)})"/>`;
            },
            // Подвеска висит на НИЖНЕМ звене цепочки — оно же и ось качания.
            // Раньше бусина лежала отдельным кружком, лишь касаясь звена, и
            // качалась вокруг середины шеи: при наклоне она уезжала вбок от
            // цепочки и висела рядом с ней в воздухе.
            pivot: g => g.at(0, 0.78),
            // Медальон: по нему цепь читается украшением, а не ошейником.
            // Ушко на нижнем звене, круг с ободком и камень в середине.
            hang(g) {
                const C = g.C, unit = Math.min(g.rx, g.ry), n = (v) => v.toFixed(2);
                const top = g.at(0, 0.78), R = unit * 0.3;
                const cy = top.y + unit * 0.1 + R;
                const arc = (r0, a0, a1) => {
                    const p = (a) => `${n(top.x + Math.cos(a * Math.PI / 180) * r0)} ${n(cy + Math.sin(a * Math.PI / 180) * r0)}`;
                    return `M ${p(a0)} A ${n(r0)} ${n(r0)} 0 0 1 ${p(a1)}`;
                };
                return `<path d="M ${n(top.x)} ${n(top.y)} V ${n(cy - R)}" stroke="${g.ink}" stroke-width="${n(unit * 0.13)}" fill="none"/>
                    <path d="M ${n(top.x)} ${n(top.y)} V ${n(cy - R)}" stroke="${C.gilt[500]}" stroke-width="${n(unit * 0.07)}" fill="none"/>
                    <circle cx="${n(top.x)}" cy="${n(cy)}" r="${n(R)}" fill="${C.gilt[500]}" stroke="${g.ink}" stroke-width="${STROKE.detail}"/>
                    <circle cx="${n(top.x)}" cy="${n(cy)}" r="${n(R * 0.74)}" fill="none" stroke="${C.gilt[700]}" stroke-width="${STROKE.hairline}"/>
                    <path d="${arc(R * 0.86, 190, 270)}" stroke="${C.gilt[100]}" stroke-width="${n(R * 0.14)}" fill="none" stroke-linecap="round"/>
                    <circle cx="${n(top.x)}" cy="${n(cy)}" r="${n(R * 0.4)}" fill="${C.kiss[500]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                    <circle cx="${n(top.x - R * 0.14)}" cy="${n(cy - R * 0.14)}" r="${n(R * 0.13)}" fill="${C.pearl[300]}"/>`;
            }
        },

        // ---------- ТЕЛО ----------
        // ФРАК. Форма не подобрана, а взята у самого сегмента: охват начат
        // выше середины живота, поэтому плечи получаются у́же подола сами —
        // это профиль эллипса, а не подогнанная трапеция.
        //
        // Три читаемые фигуры, больше на предмете размером с монету нельзя:
        //   1. тёмное сукно от края до края тела — силуэт пиджака;
        //   2. светлая манишка клином — единственное, по чему фрак узнают;
        //   3. фалды, выходящие из-под подола и качающиеся на ходу.
        // Нижняя треть живота остаётся голой: живот — вершина силуэта
        // (docs/art-direction.md §4.1).
        // ---------- ФРАК: ОДНА ВЕЩЬ, ДВЕ ПОЛОВИНЫ ----------
        // Верхняя одежда занимает ДВА соседних сегмента и рисуется верхом и
        // низом. Для игрока это одна вещь: сегменты перекрываются, половины
        // стоят вплотную, шва не видно. Раньше пиджак жил на одном животе, и
        // костюм читался разорванным — воротник на шее, пиджак на животе,
        // между ними голое тело.
        //
        // Ширины манишки заданы через g.uOf — в ОБЩИХ единицах вещи, а не в
        // долях своего сегмента. Иначе половины не сходятся по шву: сегменты
        // разной толщины, и одна и та же доля даёт разную ширину.
        'tux': {
            kind: 'cloth',
            parts: {
                // Верх: плечи, воротник, начало манишки.
                upper: {
                    cover: [-0.80, 0.78], swing: 0, seam: 'bottom',
                    base: g => g.C.cloth[500],
                    faceHalf: 0.62,
                    // Ревизия 19.12: манишка была полоской в палец, лацканы
                    // сливались с сукном — фрак читался тёмным жилетом.
                    // Теперь манишка шире, по ней две складки и запонки,
                    // лацканы с атласным отливом по кромке, а в нагрудном
                    // кармане белый платок — по нему костюм узнают сразу.
                    face(g) {
                        const C = g.C, n = (v) => v.toFixed(2);
                        const w0 = g.uOf(0.06, 0.38), w1 = g.uOf(1, 0.31);
                        const shirt = g.d([[-w0, 0.06], [w0, 0.06], [w1, 1], [-w1, 1]]);
                        const lapel = (dir) => `<path d="${g.d([[dir * w0, 0.06], [dir * 0.95, 0.10],
                                                               [dir * w1 * 1.75, 1], [dir * w1, 1]])}"
                                  fill="${C.cloth[900]}"/>
                            <path d="M ${g.p(dir * w0 * 1.08, 0.1)} L ${g.p(dir * w1 * 1.12, 1)}"
                                  stroke="${C.cloth[500]}" stroke-width="${STROKE.detail}" fill="none"/>`;
                        const pleat = (k) => `M ${g.p(k * w0 * 0.5, 0.18)} L ${g.p(k * w1 * 0.5, 1)}`;
                        const stud = (v) => { const q = g.at(0, v); return `<circle cx="${n(q.x)}" cy="${n(q.y)}"
                                  r="${n(Math.min(g.rx, g.ry) * 0.05)}" fill="${C.cloth[900]}"/>`; };
                        // Платок — три уголка из кармана на левой груди.
                        const pk = (u, v) => g.at(u, v);
                        const a = pk(-0.78, 0.6), b = pk(-0.42, 0.6);
                        const hk = Math.min(g.rx, g.ry) * 0.16;
                        const sq = `M ${n(a.x)} ${n(a.y)} L ${n(a.x + (b.x - a.x) * 0.2)} ${n(a.y - hk)} L ${n(a.x + (b.x - a.x) * 0.4)} ${n(a.y - hk * 0.45)}
                            L ${n(a.x + (b.x - a.x) * 0.58)} ${n(a.y - hk * 1.15)} L ${n(a.x + (b.x - a.x) * 0.78)} ${n(a.y - hk * 0.4)}
                            L ${n(b.x)} ${n(b.y - hk * 0.8)} L ${n(b.x)} ${n(b.y)} Z`;
                        return `${lapel(-1)}${lapel(1)}
                            <path d="${shirt}" fill="${C.linen[300]}"
                                  stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                            <path d="${pleat(-1)} ${pleat(1)}" stroke="${C.linen[500]}" stroke-width="${STROKE.detail}" fill="none"/>
                            ${stud(0.42)}${stud(0.78)}
                            <path d="${g.d([[-g.uOf(0, 0.4), 0], [g.uOf(0, 0.4), 0],
                                            [g.uOf(0.16, 0.36), 0.16], [-g.uOf(0.16, 0.36), 0.16]])}"
                                  fill="${C.linen[500]}" stroke="${g.ink}"
                                  stroke-width="${STROKE.hairline}"/>
                            <path d="${sq}" fill="${C.linen[300]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}" stroke-linejoin="round"/>
                            <path d="M ${n(a.x)} ${n(a.y)} L ${n(b.x)} ${n(b.y)}" stroke="${g.ink}" stroke-width="${STROKE.detail}"/>`;
                    }
                },
                // Низ: продолжение манишки, пуговица, подол и фалды.
                lower: {
                    cover: [-0.92, 0.10], swing: 1, seam: 'top',
                    base: g => g.C.cloth[500],
                    faceHalf: 0.58,
                    face(g) {
                        const C = g.C, n = (v) => v.toFixed(2);
                        const w0 = g.uOf(0, 0.31);
                        const shirt = g.d([[-w0, 0], [w0, 0], [w0 * 0.5, 0.52], [0, 0.66],
                                           [-w0 * 0.5, 0.52]]);
                        const lapel = (dir) => `<path d="${g.d([[dir * w0, 0], [dir * w0 * 1.75, 0],
                                                               [dir * w0 * 0.7, 0.62], [dir * w0 * 0.4, 0.5]])}"
                                  fill="${C.cloth[900]}"/>`;
                        const q = g.at(0, 0.24);
                        return `${lapel(-1)}${lapel(1)}
                            <path d="${shirt}" fill="${C.linen[300]}"
                                  stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                            <path d="M ${g.p(-w0 * 0.5, 0)} L ${g.p(-w0 * 0.26, 0.5)} M ${g.p(w0 * 0.5, 0)} L ${g.p(w0 * 0.26, 0.5)}"
                                  stroke="${C.linen[500]}" stroke-width="${STROKE.detail}" fill="none"/>
                            <circle cx="${n(q.x)}" cy="${n(q.y)}" r="${n(Math.min(g.rx, g.ry) * 0.05)}" fill="${C.cloth[900]}"/>`;
                    },
                    // Пуговица — ювелирное золото с бликом: латунь дорожки на
                    // тёмном сукне гасла до серого пятнышка.
                    over(g) {
                        const b = g.at(0, 0.8), r = Math.min(g.rx, g.ry) * 0.1, n = (v) => v.toFixed(2);
                        return `<circle cx="${n(b.x)}" cy="${n(b.y)}" r="${n(r)}" fill="${g.C.gilt[500]}"
                                stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                            <circle cx="${n(b.x - r * 0.3)}" cy="${n(b.y - r * 0.3)}" r="${n(r * 0.36)}" fill="${g.C.gilt[100]}"/>`;
                    },
                    // Фалды пришиты к ПОДОЛУ, оттуда и качаются. Вокруг
                    // центра сегмента они при качании сползали с подола вбок,
                    // и между пиджаком и фалдами открывалась щель.
                    pivot: g => ({ x: 0, y: g.y(1) }),
                    // Фалды: по ним фрак и отличают от пиджака. Кусок ОДИН, с
                    // вырезом посередине — двумя клиньями это читалось
                    // штанинами. У́же подола, чтобы были видны бока живота.
                    hang(g) {
                        const pts = [[-0.70, -0.02], [0.70, -0.02], [0.60, 0.72], [0.28, 0.86],
                                     [0.10, 0.56], [-0.10, 0.56], [-0.28, 0.86], [-0.60, 0.72]];
                        const d = 'M ' + pts.map(q => g.po(q[0], 1, q[1])).join(' L ') + ' Z';
                        return `<path d="${d}" fill="${g.C.cloth[900]}" stroke="${g.ink}"
                                  stroke-width="${STROKE.detail}" stroke-linejoin="round"/>`;
                    }
                }
            }
        },

        // Лента через тело — самый «конкурсный» предмет во всём гардеробе, и
        // потому самый тщеславный: она ничего не значит и надета затем, чтобы
        // её увидели. Оба конца стоят на u = ±1, то есть РОВНО на краю тела:
        // лента через плечо тем и лента, что уходит за бока.
        // ---------- ЛЕНТА ЧЕРЕЗ ТЕЛО ----------
        // Занимает ОДНУ половину гнезда: она украшение поверх, а не верхняя
        // одежда (той обе половины обязательны).
        //
        // ---------- КУДА ЕЁ МОЖНО ВЕСТИ ----------
        // Край сегмента и край ТЕЛА — не одно и то же: там, где сегменты
        // перекрываются, край сегмента проходит ВНУТРИ силуэта. Узкая
        // яркая лента, упёршаяся в такой стык, обрывается чернильной линией
        // посреди тела и читается порванным ремнём — ровно это и было, пока
        // лента шла в верхний правый угол живота, к стыку с грудью.
        //
        // Двухчастной её делать не помогло: сегменты сдвинуты друг
        // относительно друга, и две половины ложатся ДВУМЯ параллельными
        // ремнями, а не одной лентой. Правильный ответ проще — вести ленту
        // там, где края сегмента свободны: у живота это нижняя половина.
        //
        // Широкой вещи (фраку) это не мешает: её края у стыка прикрыты
        // соседним сегментом того же тона, и глаз читает их как заход ткани
        // за тело.
        'sash': {
            kind: 'cloth',
            // ---------- РЕВИЗИЯ 19.12: ЛЕНТА КОНКУРСА, А НЕ РЕМЕНЬ ----------
            // Почти горизонтальная красная полоса с кружком читалась поясом
            // с пряжкой. Ленту «мисс» узнают по трём вещам: идёт НАИСКОСЬ,
            // по краям золотая кайма, на ней розетка из гофрированного
            // шёлка с медалью и двумя хвостиками. Наклон круче прежнего, но
            // верхний конец по-прежнему не доходит до стыка с грудью (см.
            // «куда её можно вести» выше).
            parts: { lower: {
                cover: [-0.80, 0.80],
                base: g => g.C.silk[500],
                cut: g => [[-1, 0.7], [1, 0.22], [1, 0.5], [-1, 0.98]],
                // Блик и кайма идут вдоль самой ленты — это рисунок НА ткани.
                paint: g => `<path d="${g.d([[-1, 0.78], [1, 0.3], [1, 0.36], [-1, 0.84]])}"
                              fill="${g.C.silk[300]}" opacity="0.8"/>
                    <path d="${g.d([[-1, 0.7], [1, 0.22], [1, 0.255], [-1, 0.735]])}" fill="${g.C.gilt[500]}"/>
                    <path d="${g.d([[-1, 0.945], [1, 0.465], [1, 0.5], [-1, 0.98]])}" fill="${g.C.gilt[500]}"/>`,
                // Розетка лежит на груди.
                faceHalf: 0.5,
                over(g) {
                    const C = g.C, n = (v) => v.toFixed(2);
                    const q = g.at(0.16, 0.6), R = Math.min(g.rx, g.ry) * 0.38;
                    // Гофра: зубчатый круг из 14 складок.
                    let fr = '';
                    for (let i = 0; i < 28; i++) {
                        const a = i / 28 * Math.PI * 2, rr = i % 2 ? R * 0.84 : R;
                        fr += (i ? ' L ' : 'M ') + n(q.x + Math.cos(a) * rr) + ' ' + n(q.y + Math.sin(a) * rr);
                    }
                    const tail = (s) => `M ${n(q.x + s * R * 0.15)} ${n(q.y + R * 0.4)} L ${n(q.x + s * R * 0.62)} ${n(q.y + R * 1.55)}
                        L ${n(q.x + s * R * 0.4)} ${n(q.y + R * 1.38)} L ${n(q.x + s * R * 0.18)} ${n(q.y + R * 1.6)} L ${n(q.x - s * R * 0.05)} ${n(q.y + R * 0.5)} Z`;
                    return `<path d="${tail(-1)} ${tail(1)}" fill="${C.silk[300]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}" stroke-linejoin="round"/>
                        <path d="${fr} Z" fill="${C.pearl[500]}" stroke="${g.ink}" stroke-width="${STROKE.detail}" stroke-linejoin="round"/>
                        <circle cx="${n(q.x)}" cy="${n(q.y)}" r="${n(R * 0.62)}" fill="${C.silk[300]}" stroke="${C.silk[700]}" stroke-width="${STROKE.hairline}"/>
                        <circle cx="${n(q.x)}" cy="${n(q.y)}" r="${n(R * 0.4)}" fill="${C.gilt[500]}" stroke="${g.ink}" stroke-width="${STROKE.hairline}"/>
                        <circle cx="${n(q.x - R * 0.13)}" cy="${n(q.y - R * 0.13)}" r="${n(R * 0.14)}" fill="${C.gilt[100]}"/>`;
                }
            } }
        },

        // ---------- ХВОСТ ----------
        // Носок на кончике хвоста.
        //
        // ---------- РЕВИЗИЯ 19.12: НОСОК — ОДИН КОНТУР ----------
        // Было два захода, и оба мимо:
        //  1) ткань, скроенная по кончику хвоста (`along`), — капля. Залей
        //     одним цветом — останется овал, не носок (игрок);
        //  2) к той же капле приставили стопу отдельной фигурой — «обрубок
        //     с пилюлей» (игрок). Две фигуры со своими обводками глаз читает
        //     как две вещи, а голенище по-прежнему было каплей и лежало
        //     на хвосте заплаткой: по краям торчала тёмная кожа.
        //
        // Носок узнают по ОДНОЙ замкнутой линии: резинка — голенище,
        // сужающееся к щиколотке — пятка, выпирающая назад, — подошва —
        // круглый мысок — подъём — вогнутый угол у щиколотки. Поэтому носок
        // твёрдый и рисуется одним путём, а хвост сидит в нём целиком:
        // голенище обходит НАСТОЯЩИЙ силуэт хвоста (`g.shape`, та же кривая,
        // что у самого хвоста) с запасом на обводку, кончик хвоста уходит в
        // пятку. Сужение хвоста и есть сужение голенища к щиколотке — угол
        // «Г» ему брать неоткуда, кроме стопы.
        //
        // Оси: X — вдоль хвоста (+X к основанию, к резинке), Y — поперёк;
        // стопа уходит в +Y. Начало — середина гнезда (cx).
        'tail-sock': {
            kind: 'rigid', halfW: 1, tailShape: true, cardRot: -90, downY: true,
            // Мерка носка по силуэту хвоста.
            geo(s) {
                const T = s.tip, len = s.len;
                // Запас на обводку: контур хвоста не должен выглядывать
                // из-под края голенища.
                const m = STROKE.contour * 0.55 + len * 0.012;
                const w = (x) => s.half(x) + m;
                const xs = T - m * 1.3;                  // подошва — сразу за кончиком
                const xa = T + len * 0.33;               // щиколотка
                const xc = T + len * 0.74;               // край резинки
                const wa = w(xa), r1 = wa * 0.45;        // r1 — скругление подъёма
                const fh = xa - xs - r1;                 // высота стопы
                const xh = xs + fh * 0.95;               // тут спина переходит в пятку
                const wh = w(xh), bulge = wa * 0.2;      // пятка выпирает назад
                // Стопа вдвое длиннее щиколотки в ширину, как у настоящего
                // носка: при 1.7 она выходила обрубком.
                const bt = wa * 3.0;                     // кончик мыска
                const toeR = fh * 0.5;
                return { T, len, w, xs, xa, xc, wa, wc: w(xc), r1, fh, xh, wh, bulge, bt, toeR,
                         top: Math.max(w(xc), wh + bulge) };
            },
            draw(g) {
                const C = g.C, n = (v) => v.toFixed(2);
                const s = g.shape || WormCosmetics.cardTail(g.rx);
                const q = this.geo(s);
                const { w, xs, xa, xc, wa, wc, r1, fh, xh, wh, bulge, bt, toeR } = q;
                const P = (x, y) => n(x) + ',' + n(y);
                // Край голенища по хвосту: ломаная из частых точек — кривая
                // хвоста квадратичная, и прямая «резинка — щиколотка» её
                // срезала бы, кожа вылезала бы посередине.
                const edge = (x0, x1, side) => {
                    let d = '';
                    for (let i = 0; i <= 10; i++) {
                        const x = x0 + (x1 - x0) * i / 10;
                        d += ' L ' + P(x, side * w(x));
                    }
                    return d;
                };
                // Пятка и мысок — одни и те же кривые в контуре и в вставках.
                const heel = ` C ${P(xs + (xh - xs) * 0.45, -wh - bulge)} ${P(xs, -wh - bulge * 0.5)} ${P(xs, -wh * 0.3)}`;
                const toeTop = { x: xs + fh * 0.9, y: bt - toeR * 1.3 };
                const toe = ` L ${P(xs, bt - toeR)}`
                          + ` C ${P(xs, bt - toeR * 0.3)} ${P(xs + toeR * 0.25, bt)} ${P(xs + toeR * 0.8, bt)}`
                          + ` C ${P(xs + toeR * 1.5, bt)} ${P(toeTop.x, bt - toeR * 0.5)} ${P(toeTop.x, toeTop.y)}`;
                const sock = `M ${P(xc, -wc)}` + edge(xc, xh, -1) + heel + toe
                           + ` L ${P(xs + fh, wa + r1)} Q ${P(xs + fh, wa)} ${P(xa, wa)}`
                           + edge(xa, xc, 1) + ' Z';
                // Вставка пятки: кусок спины, сама пятка и шов дугой к подошве.
                const xh2 = xs + fh * 1.25, bH = wa * 0.15;
                const heelCap = `M ${P(xh2, -w(xh2))}` + edge(xh2, xh, -1) + heel
                              + ` L ${P(xs, bH)} C ${P(xs + fh * 0.8, bH)} ${P(xh2, -w(xh2) * 0.15)} ${P(xh2, -w(xh2))} Z`;
                const heelSeam = `M ${P(xs, bH)} C ${P(xs + fh * 0.8, bH)} ${P(xh2, -w(xh2) * 0.15)} ${P(xh2, -w(xh2))}`;
                // Вставка мыска: от подошвы через мысок до подъёма и дугой назад.
                const bT0 = bt - toeR * 1.6;
                const lerp = (a, b, k) => a + (b - a) * k;
                const F = { x: lerp(toeTop.x, xs + fh, 0.2), y: lerp(toeTop.y, wa + r1, 0.2) };
                const toeSeamPath = `${P(F.x, F.y)} Q ${P(xs + fh * 0.45, bT0 + toeR * 0.1)} ${P(xs, bT0)}`;
                const toeCap = `M ${P(xs, bT0)}` + toe + ` L ${toeSeamPath} Z`;
                // Резинка и полосы — поперёк голенища, от края до края.
                const across = (x0, x1) => `M ${P(x0, -w(x0))} L ${P(x1, -w(x1))} L ${P(x1, w(x1))} L ${P(x0, w(x0))} Z`;
                const cuffH = wc * 0.6, xr = xc - cuffH;
                // ---------- ТКАНЬ, А НЕ ЛАТЕКС ----------
                // Белые штрихи-блики делали носок силиконовым (игрок:
                // «как будто латексный»). Ткань узнают не по блеску, а по
                // ВЯЗКЕ: резинка — частые рубчики, полотно — столбики
                // «косичек» лицевой глади. Блеска нет вовсе, объём — только
                // матовой тенью.
                const cw = wa * 0.36, rh = cw * 0.8;     // ширина петли, высота ряда
                let ribs = '';
                for (let y = -Math.floor(wc / (cw * 0.5)) * cw * 0.5; y < wc; y += cw * 0.5) {
                    if (Math.abs(y) > w(xr) - cw * 0.3) continue;
                    ribs += `M ${P(xc - cuffH * 0.1, y)} L ${P(xr + cuffH * 0.1, y)} `;
                }
                // Петля — галочка остриём вниз по полотну: на голенище к
                // пятке, на стопе к мыску (так идут столбики у носка).
                let knit = '';
                const legV = (x, y) => `M ${P(x + rh * 0.42, y - cw * 0.4)} L ${P(x - rh * 0.42, y)} L ${P(x + rh * 0.42, y + cw * 0.4)} `;
                const footV = (x, y) => `M ${P(x - cw * 0.4, y - rh * 0.42)} L ${P(x, y + rh * 0.42)} L ${P(x + cw * 0.4, y - rh * 0.42)} `;
                for (let x = xr - rh * 0.7; x > xa + rh * 0.3; x -= rh) {
                    for (let k = -6; k <= 6; k++) {
                        const y = k * cw;
                        if (Math.abs(y) + cw * 0.5 < w(x)) knit += legV(x, y);
                    }
                }
                const footTop = (y) => {
                    // Верх стопы: подъём прямой до мыска, на мыске — дуга.
                    const yA = wa + r1, xA = xs + fh;
                    if (y <= toeTop.y) return xA + (toeTop.x - xA) * (y - yA) / (toeTop.y - yA);
                    const k = (y - toeTop.y) / (bt - toeTop.y);
                    return xs + (toeTop.x - xs) * Math.sqrt(Math.max(0, 1 - k * k));
                };
                for (let y = -wh * 0.55; y < bt - rh * 0.6; y += rh) {
                    for (let j = 0; j < 8; j++) {
                        const x = xs + cw * 0.75 + j * cw;
                        const top = y < wa ? xa - rh * 0.4 : footTop(y);
                        if (x + cw * 0.5 < top) knit += footV(x, y);
                    }
                }
                const sw = wc * 0.2, gap = wc * 0.16;
                const st1 = xr - gap, st2 = st1 - sw - gap;
                // Тень вдоль голенища со стороны стопы: без неё носок —
                // вырезанная из бумаги фигурка, а не трубка. Сторона +Y на
                // экране всегда НИЖНЯЯ (стопа разворачивается к полу, на
                // витрине — вправо), значит свет сверху ложится на −Y.
                // Две ступени тени вместо одной — край мягче, ткань не
                // выглядит раскрашенной полосой.
                const shadeBand = (k) => {
                    let d = `M ${P(xa, w(xa))}` + edge(xa, xc, 1);
                    for (let i = 10; i >= 0; i--) {
                        const x = xa + (xc - xa) * i / 10;
                        d += ' L ' + P(x, w(x) * k);
                    }
                    return d + ' Z';
                };
                // Вязка не должна вылезать за контур на мыске и пятке —
                // режется по силуэту носка. Номер — чтобы у двух червей на
                // экране (комната и зеркало) не было одинаковых id.
                const clipId = 'sock-knit-' + (WormCosmetics._sockSeq = (WormCosmetics._sockSeq || 0) + 1);
                return `<path d="${sock}" fill="${C.linen[500]}"/>
                    <path d="${shadeBand(0.45)}" fill="${C.linen[700]}" opacity="0.4"/>
                    <path d="${shadeBand(0.75)}" fill="${C.linen[700]}" opacity="0.45"/>
                    <path d="${heelCap}" fill="${C.silk[500]}"/>
                    <path d="${toeCap}" fill="${C.silk[500]}"/>
                    <path d="${heelSeam} M ${toeSeamPath}" stroke="${C.silk[700]}" stroke-width="${STROKE.detail}" fill="none" stroke-linecap="round"/>
                    <path d="${across(st1 - sw, st1)}" fill="${C.silk[500]}"/>
                    <path d="${across(st2 - sw, st2)}" fill="${C.silk[500]}"/>
                    <path d="${across(xr, xc)}" fill="${C.linen[300]}"/>
                    <path d="${ribs}" stroke="${C.linen[700]}" stroke-width="${STROKE.hairline}" fill="none"/>
                    <path d="M ${P(xr, -w(xr))} L ${P(xr, w(xr))}" stroke="${C.linen[700]}" stroke-width="${STROKE.detail}" fill="none"/>
                    <clipPath id="${clipId}"><path d="${sock}"/></clipPath>
                    <path d="${knit}" clip-path="url(#${clipId})" stroke="${g.ink}" stroke-width="${STROKE.hairline}"
                          stroke-linecap="round" stroke-linejoin="round" opacity="0.16" fill="none"/>
                    <path d="${sock}" fill="none" stroke="${g.ink}" stroke-width="${STROKE.contour}" stroke-linejoin="round"/>`;
            }
        },

        // Бант — твёрдая вещь: он СИДИТ на хвосте узлом, петли уходят вверх,
        // концы свисают и качаются.
        'tail-bow': {
            kind: 'rigid', halfW: 1.7, swing: 1.3,
            draw(g) {
                const C = g.C;
                // Гнездо переехало на КОНЧИК, и мерка там своя: бант, размер
                // которого считался от основания хвоста, стал на кончике
                // пятнышком. Плюс светлая петля — на тёмном кончике тёмный
                // бант не читался вовсе.
                const w = g.rx * 1.95, h = g.ry * 1.3, up = -g.ry * 0.3, n = (v) => v.toFixed(2);
                const loop = (dir) => `<path d="M 0 0 C ${n(dir * w * 0.3)} ${n(-h * 0.72)} ${n(dir * w * 0.98)} ${n(-h * 0.66)} ${n(dir * w * 0.86)} ${n(-h * 0.02)}
                             C ${n(dir * w * 0.98)} ${n(h * 0.6)} ${n(dir * w * 0.32)} ${n(h * 0.66)} 0 0 Z"
                          fill="${C.silk[500]}" stroke="${g.ink}" stroke-width="${STROKE.structure}" stroke-linejoin="round"/>`;
                // Складки от узла к краю петли — по ним бант и узнают
                // (петля без складок читалась лепестком).
                //
                // Складки и блик — ПРЯМЫЕ отрезки, не кривые. Петли законно
                // выходят за хвост, а у открытой кривой есть площадь (между
                // дугой и хордой): прогон посадки считает её фигурой, и блик
                // на петле за краем хвоста ронял долю «на теле» с 0.96 до 0.79.
                // У отрезка площади нет — он в замер не попадает вовсе.
                const fold = (dir) => `<path d="M ${n(dir * w * 0.18)} ${n(-h * 0.1)} L ${n(dir * w * 0.74)} ${n(-h * 0.34)}
                             M ${n(dir * w * 0.18)} ${n(h * 0.12)} L ${n(dir * w * 0.74)} ${n(h * 0.34)}"
                          stroke="${C.silk[700]}" stroke-width="${STROKE.detail}" fill="none" stroke-linecap="round"/>`;
                const shine = (dir) => `<path d="M ${n(dir * w * 0.3)} ${n(-h * 0.42)} L ${n(dir * w * 0.7)} ${n(-h * 0.44)}"
                          stroke="${C.silk[300]}" stroke-width="${n(STROKE.detail * 1.8)}" fill="none" stroke-linecap="round"/>`;
                const k = Math.min(g.rx, g.ry) * 0.36;
                return `<g transform="translate(0,${up.toFixed(1)})">
                    ${loop(-1)}${loop(1)}${fold(-1)}${fold(1)}${shine(-1)}${shine(1)}
                    <rect x="${n(-k * 0.8)}" y="${n(-k)}" width="${n(k * 1.6)}" height="${n(k * 2)}" rx="${n(k * 0.6)}"
                          fill="${C.silk[700]}" stroke="${g.ink}" stroke-width="${STROKE.detail}"/>
                    <path d="M ${n(-k * 0.25)} ${n(-k * 0.6)} V ${n(k * 0.2)}" stroke="${C.silk[300]}" stroke-width="${STROKE.detail}" stroke-linecap="round"/></g>`;
            },
            // Концы ленты выходят из УЗЛА банта — он и есть ось качания.
            pivot: g => ({ x: 0, y: -g.ry * 0.3 }),
            hang(g) {
                const C = g.C, w = g.rx * 1.95, h = g.ry * 1.3, up = -g.ry * 0.3, n = (v) => v.toFixed(2);
                // Концы с вырезом «ласточкин хвост»: треугольник читался
                // клыком, а лента с вырезом — лентой.
                const tail = (s) => `M ${n(s * w * 0.08)} ${n(h * 0.1)} L ${n(s * w * 0.5)} ${n(h * 1.25)} L ${n(s * w * 0.33)} ${n(h * 1.08)}
                    L ${n(s * w * 0.2)} ${n(h * 1.3)} L ${n(-s * w * 0.06)} ${n(h * 0.3)} Z`;
                return `<g transform="translate(0,${up.toFixed(1)})">
                    <path d="${tail(-1)} ${tail(1)}" fill="${C.silk[500]}"
                          stroke="${g.ink}" stroke-width="${STROKE.detail}" stroke-linejoin="round"/></g>`;
            }
        }
    }
};

if (typeof window !== 'undefined') window.WormCosmetics = WormCosmetics;
