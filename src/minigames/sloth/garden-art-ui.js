// ================= САД: ЗНАЧКИ, ИНСТРУМЕНТЫ, ЛЕЙКА, МЕШОК, ЦЕННИК, СТРЕЛКИ, МАГАЗИН =================
// Продолжение GARDEN_ART (garden-art.js): свойства добавляются на тот же
// объект, `this` в методах — он же. Подключается сразу после garden-art.js.
Object.assign(GARDEN_ART, {

    // ---------- ЗНАЧОК НАД ГРЯДКОЙ ----------
    // Главный ответ на вопрос «а что дальше». Над каждой грядкой висит одно
    // из двух:
    //   * ЧЕМ её надо тронуть — маленький значок нужного инструмента. Грядка
    //     сама просит руку, лопату, семечко, лейку или грабли, и просьбу
    //     видно, не подходя к ней;
    //   * СКОЛЬКО ещё ждать — кольцо со временем внутри.
    //
    // Время внутри кольца — цифрами. Цифра не слово (инвариант 9), а кольцо
    // без числа отвечает только «скоро/не скоро»: разницу между двумя часами
    // и двадцатью минутами по дуге не увидеть, а решение «ждать или скинуть
    // какашкой» принимается именно по ней.
    badge(kind, frac, leftMs) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        // Материал интерфейса лени (план 33): кремовая эмаль в деревянном
        // ободе и тень на сцену. Тёмная полупрозрачная таблетка, что была
        // раньше, на золотом небе читалась дырой, а не вещью.
        const disc = (r) => `
            <circle cx="2" cy="4" r="${r + 4}" fill="${k.shadow}" opacity="0.28"/>
            <circle r="${r + 4}" fill="url(#gdg-plank)" stroke="${ink}" stroke-width="${S.structure}"/>
            <circle r="${r}" fill="url(#gdg-enamel)" stroke="${gdMix(ink, k.plank[700], 0.4)}" stroke-width="${S.detail}"/>
            <path d="M${(-r * 0.62).toFixed(1)} ${(-r * 0.5).toFixed(1)} A${(r * 0.8).toFixed(1)} ${(r * 0.8).toFixed(1)} 0 0 1 ${(r * 0.3).toFixed(1)} ${(-r * 0.76).toFixed(1)}"
                  fill="none" stroke="${k.cloud.lit}" stroke-width="2" stroke-linecap="round" opacity="0.9"/>`;
        const ring = (r, done, w) => {
            const C = 2 * Math.PI * r;
            return `<circle r="${r}" fill="none" stroke="${k.enamel[500]}" stroke-width="${w}"/>
                <circle r="${r}" fill="none" stroke="${k.lawn[500]}" stroke-width="${w}"
                        stroke-linecap="round" transform="rotate(-90)"
                        stroke-dasharray="${(C * done).toFixed(1)} ${C.toFixed(1)}"/>`;
        };
        if (kind === 'wait') {
            const done = Math.max(0, Math.min(1, frac));
            return `<g class="gd-badge gd-badge-wait">
                ${disc(24)}
                ${ring(19.5, done, 3.6)}
                <text class="gd-clock" x="0" y="0">${this.clock(leftMs)}</text>
            </g>`;
        }
        // Кольцо работы: сколько движений уже сделано. Не пульсирует —
        // работа идёт прямо сейчас, звать никуда не надо.
        if (kind === 'work') {
            const done = Math.max(0, Math.min(1, frac));
            return `<g class="gd-badge gd-badge-wait">
                ${disc(22)}
                ${ring(16, done, 6)}
            </g>`;
        }
        // Цена заваленной грядки: жетон лени и сколько их надо. Цифра не
        // слово (инвариант 9), а «сколько стоит» показать больше нечем.
        // Красным — когда не хватает: отказ должен быть виден ДО того, как
        // игрок начнёт разгребать завал.
        if (kind === 'price') {
            const enough = !!leftMs;          // сюда приходит «хватает ли»
            return `<g class="gd-badge gd-badge-need${enough ? '' : ' gd-poor'}">
                ${disc(26)}
                <g transform="translate(0 -6) scale(0.8)">${this.token(enough)}</g>
                <text class="gd-price" x="0" y="19">${Backend.gardenBedCost().amount}</text>
            </g>`;
        }
        // Значок инструмента — тот же рисунок, что на полке, только мельче:
        // игрок ищет глазами ровно ту вещь, которую грядка просит.
        const inner = kind === 'hand'
            ? `<g transform="scale(1.05)">${this.hand()}</g>`
            : kind === 'seed'
                ? `<g transform="scale(0.85)">${this.seedItem('potato')}</g>`
                : `<g transform="scale(0.56)">${this.tool(kind)}</g>`;
        return `<g class="gd-badge gd-badge-need">
            ${disc(22)}
            ${inner}
        </g>`;
    },

    // Часы без слов: «2:45» — это два часа сорок пять минут, «12:30» — двенадцать
    // с половиной минут. Буквы «ч» и «м» здесь были бы подписью, а циферблат
    // читается сам: крупная доля слева, мелкая справа, как на любых часах.
    clock(ms) {
        const left = Math.max(0, ms || 0);
        const totalMin = Math.ceil(left / 60000);
        if (totalMin >= 60) {
            const h = Math.floor(totalMin / 60), m = totalMin % 60;
            return `${h}:${String(m).padStart(2, '0')}`;
        }
        const sec = Math.ceil(left / 1000);
        return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    },

    // Жетон лени: росток в круге. Тем же значком помечена цена грядки и
    // будущий магазин — валюта обязана выглядеть одинаково везде, иначе её
    // не узнать. Монета с бортиком: светлый скат слева сверху, росток
    // выдавлен (тёмная линия и под ней светлая — свет падает на край
    // вмятины). Не по карману — та же монета, но серая.
    token(enough) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const off = enough === false;
        const deep = off ? k.stone[700] : k.lawn[900];
        const lit = off ? k.stone[100] : k.lawn[100];
        const sprout = 'M0 8 V-2 M0 1 Q-1 -6 -8 -7 Q-7 0 0 1 M0 -1 Q1 -9 8 -10 Q8 -2 0 -1';
        return `<g>
            <circle r="15" fill="url(#${off ? 'gdg-token-off' : 'gdg-token'})" stroke="${ink}" stroke-width="${S.structure}"/>
            <circle r="11.2" fill="none" stroke="${deep}" stroke-width="${S.detail}" opacity="0.7"/>
            <circle r="10.2" fill="none" stroke="${lit}" stroke-width="${S.hairline}" opacity="0.8"/>
            <path d="${sprout}" transform="translate(0.6 0.8)" fill="none" stroke="${lit}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>
            <path d="${sprout}" fill="none" stroke="${deep}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M-10.5 -6 A12 12 0 0 1 -3 -12.2" fill="none" stroke="${k.cloud.lit}" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
        </g>`;
    },

    // ---------- НАХОДКА ----------
    // Что попалось в земле — показывается ПРЕДМЕТОМ, а не числом в углу
    // экрана. Число в кошельке игрок не связывает с ямкой, которую только что
    // выкопал, а связь «копнул — нашёл» и есть весь смысл находок.
    // Один добытый ресурс: сколько и чего. Число стоит ПЕРЕД значком, как в
    // любой строке добычи, и без него значок врёт — трава даёт два сена, а
    // сноп рисуется один.
    //
    // «+2» словом не является (инвариант 9): цифра — пиктограмма количества,
    // плюс — знак, а не буква.
    gain(kind, key, amount) {
        const n = amount == null ? 1 : amount;
        return `<g class="gd-find" data-gain="${kind}">
            <text class="gd-gain" x="-20" y="6">+${n}</text>
            <g transform="translate(10 0)">${this.gainIcon(kind, key)}</g>
        </g>`;
    },

    gainIcon(kind, key) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        if (kind === 'gold') {
            return `<g>
                <circle r="15" fill="url(#gdg-coin)" stroke="${ink}" stroke-width="${S.structure}"/>
                <circle r="10.5" fill="none" stroke="${k.coin[700]}" stroke-width="${S.detail}"/>
                <circle r="9.6" fill="none" stroke="${k.coin[300]}" stroke-width="${S.hairline}"/>
                <path d="M-10.5 -6 A12 12 0 0 1 -3 -12.2" fill="none" stroke="${k.cloud.lit}" stroke-width="1.8" stroke-linecap="round"/>
                <path d="M4 -3 l1.4 -3.2 l1.4 3.2 l3.2 1.4 l-3.2 1.4 l-1.4 3.2 l-1.4 -3.2 l-3.2 -1.4 Z" fill="${k.cloud.lit}" opacity="0.9"/>
            </g>`;
        }
        if (kind === 'seed') return `<g transform="scale(1.1)">${this.seedItem(key || 'potato')}</g>`;
        // Сено — второй продукт любого растения.
        if (kind === 'hay') return `<g transform="scale(1.15)">${this.hay()}</g>`;
        // Плод рисует КУХНЯ своим же кодом: то, что выросло на грядке, и то,
        // что потом тащат на доску, — один предмет.
        if (kind === 'fruit') {
            return (typeof KITCHEN_ART !== 'undefined')
                ? `<g transform="scale(0.4)">${KITCHEN_ART.ingredient(key, 3)}</g>` : '';
        }
        // Осколок лени: обломок с зазубренным краем — по силуэту видно, что
        // это ЧАСТЬ чего-то целого.
        if (kind === 'sloth_shard') {
            return this.shardArt(k.lawn[100], k.lawn[300], k.lawn[700]);
        }
        // Осколок жетона гнева — то же тело, но своего цвета: валюта чужая.
        return this.shardArt(k.shard[300], k.shard[500], k.shard[700]);
    },

    // Осколок: обломок монеты с зазубренным краем и тремя гранями — светлая
    // к солнцу, средняя, тёмная в тени. Плоский многоугольник с одной
    // линией посередине читался листком бумаги.
    shardArt(hi, mid, lo) {
        const ink = gdInk(), S = gdS(), k = gdPal();
        return `<g>
            <path d="M-13 -8 L4 -14 L14 2 L6 15 L-8 12 L-14 2 Z" fill="${mid}"/>
            <path d="M-13 -8 L4 -14 L-1 0 L-14 2 Z" fill="${hi}"/>
            <path d="M-1 0 L14 2 L6 15 Z" fill="${lo}"/>
            <path d="M-13 -8 L4 -14 L14 2 L6 15 L-8 12 L-14 2 Z" fill="none" stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"/>
            <path d="M4 -14 L-1 0 L14 2 M-1 0 L-8 12 M-1 0 L-14 2" fill="none" stroke="${ink}" stroke-width="${S.hairline}" opacity="0.6"/>
            <path d="M-10 -6 L1 -10.5" stroke="${k.cloud.lit}" stroke-width="1.4" stroke-linecap="round" opacity="0.85"/>
        </g>`;
    },

    // ---------- ИНСТРУМЕНТЫ ----------
    // Лежат на переднем плане и камере не подчиняются: их держат перед собой.
    // Интерфейс диегетический — предмет тащат на грядку, а не выбирают в меню.
    //
    // Перерисовка (план 33, задача 3): один свет на всё — слева сверху. Черенок
    // — цилиндр (gdg-wood: блик слева, тень справа), металл — оцинковка с
    // бликом полосой (gdg-iron), у каждой вещи одна деталь «жизни»: земля на
    // штыке лопаты, медная насадка лейки, блик на какашке. Внешний контур —
    // structure, внутренние линии тоньше: так вещь читается силуэтом на любом
    // фоне, а не сеткой линий. Габариты и зоны захвата прежние: под них
    // выставлены полка, носик лейки (CAN_SPOUT) и рабочие позы.
    tool(kind) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const line = `stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"`;
        const thin = `stroke="${ink}" stroke-width="${S.detail}" stroke-linejoin="round" stroke-linecap="round"`;
        if (kind === 'shop') return this.shopBasket();
        switch (kind) {
            case 'spade':
                return `${gdGrab(0, 0, 26, 36)}
                    <path d="M-8 -41 Q-8 -46 0 -46 Q8 -46 8 -41 L8 -38 Q8 -35 4 -34 L-4 -34 Q-8 -35 -8 -38 Z
                             M-4.5 -42 L4.5 -42 L4.5 -38.5 L-4.5 -38.5 Z" fill="url(#gdg-wood)" fill-rule="evenodd" ${line}/>
                    <rect x="-3.6" y="-35" width="7.2" height="38" rx="2" fill="url(#gdg-wood)" ${line}/>
                    <path d="M-2.2 -31 V-2" stroke="${k.plank[100]}" stroke-width="1" stroke-linecap="round" opacity="0.6"/>
                    <path d="M-5 0 L5 0 L6.5 9 L-6.5 9 Z" fill="url(#gdg-iron)" ${line}/>
                    <path d="M-13 8 H13 Q14.5 22 9.5 28.5 Q3 35.5 0 36.5 Q-3 35.5 -9.5 28.5 Q-14.5 22 -13 8 Z"
                          fill="url(#gdg-iron)" ${line}/>
                    <path d="M-12.4 9.6 H12.4" stroke="${k.stone[100]}" stroke-width="${S.detail}" opacity="0.9"/>
                    <path d="M0 11 V31" stroke="${k.iron[700]}" stroke-width="${S.hairline}" opacity="0.7"/>
                    <path d="M-9 13 Q-10 22 -6 27" fill="none" stroke="${k.stone[100]}" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>
                    <path d="M-7.5 30.5 Q-3 34.6 0 35.4 Q3 34.6 7.5 30.5 Q4 31.6 1 30.4 Q-3 32.4 -7.5 30.5 Z" fill="${k.soil[500]}"/>
                    <circle cx="-3.5" cy="2.5" r="0.9" fill="${k.iron[700]}"/><circle cx="3.5" cy="2.5" r="0.9" fill="${k.iron[700]}"/>`;
            case 'can':
                // Носик описан ЗДЕСЬ же (CAN_SPOUT/CAN_AXIS ниже): откуда
                // течёт вода — свойство рисунка, и экран не должен угадывать
                // его координаты по памяти. Насадка-«роза» стоит ровно в
                // CAN_SPOUT, а трубка носика идёт по CAN_AXIS.
                return `${gdGrab(0, 0, 30, 26)}
                    <path d="M12 -2 Q24 -2 23 8 Q22 16 12 17" fill="none" stroke="${ink}" stroke-width="${(4.4 + S.structure).toFixed(1)}" stroke-linecap="round"/>
                    <path d="M12 -2 Q24 -2 23 8 Q22 16 12 17" fill="none" stroke="${k.iron[500]}" stroke-width="4.4" stroke-linecap="round"/>
                    <path d="M-15 12 L-30 -8 L-25.5 -11 L-11 7 Z" fill="url(#gdg-iron-v)" ${line}/>
                    <path d="M-20 -14 Q-38 -22 -40 -9 Q-37 -4 -28 -8 Z" fill="url(#gdg-coin)" ${line}/>
                    <path d="M-36.5 -13 l1.5 1.2 M-35 -9.5 l1.6 0.6 M-38 -10 l1.4 0.8" ${thin}/>
                    <path d="M-20 -8 H14 V18 Q14 25 6 25 H-12 Q-20 25 -20 18 Z" fill="url(#gdg-iron)" ${line}/>
                    <ellipse cx="-3" cy="-8" rx="17" ry="3.6" fill="${k.iron[700]}" ${line}/>
                    <ellipse cx="-3" cy="-8.6" rx="13" ry="2.2" fill="${gdMix(k.iron[700], ink, 0.4)}"/>
                    <path d="M-20 2 H14 M-20 15 H14" stroke="${k.iron[700]}" stroke-width="${S.detail}"/>
                    <path d="M-20 3.4 H14 M-20 16.4 H14" stroke="${k.stone[100]}" stroke-width="${S.hairline}" opacity="0.8"/>
                    <path d="M-15 -4 V21" stroke="${k.stone[100]}" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>
                    <path d="M-12 -10 Q-4 -27 10 -10" fill="none" stroke="${ink}" stroke-width="${(3.6 + S.structure).toFixed(1)}" stroke-linecap="round"/>
                    <path d="M-12 -10 Q-4 -27 10 -10" fill="none" stroke="${k.iron[300]}" stroke-width="3.6" stroke-linecap="round"/>
                    <path d="M-10 -12.5 Q-5 -21 0 -19" fill="none" stroke="${k.stone[100]}" stroke-width="1" stroke-linecap="round"/>`;
            case 'rake': {
                const tines = [];
                for (let i = 0; i < 5; i++) {
                    const x = -14 + i * 7;
                    tines.push(`M${x - 1.6} 9 L${x + 1.6} 9 L${x + 1.2} 21 Q${x + 0.4} 25 ${x - 1.8} 25.5 Q${x - 0.4} 22 ${x - 1.2} 21 Z`);
                }
                return `${gdGrab(0, 0, 26, 34)}
                    <rect x="-3.4" y="-38" width="6.8" height="42" rx="3" fill="url(#gdg-wood)" ${line}/>
                    <path d="M-2 -35 V0" stroke="${k.plank[100]}" stroke-width="1" stroke-linecap="round" opacity="0.6"/>
                    <path d="M-4.5 -1 L4.5 -1 L5.5 4 L-5.5 4 Z" fill="url(#gdg-iron)" ${line}/>
                    <path d="${tines.join(' ')}" fill="url(#gdg-iron-v)" ${line}/>
                    <rect x="-19" y="3.5" width="38" height="6.5" rx="3" fill="url(#gdg-iron-v)" ${line}/>
                    <path d="M-17 5 H17" stroke="${k.stone[100]}" stroke-width="${S.detail}" stroke-linecap="round" opacity="0.9"/>`;
            }
            case 'dung':
                // Удобрение — та самая какашка, которую червь оставил на полу.
                // Три витка: свет слева сверху, тень справа снизу и один
                // влажный блик — без него она читалась камнем.
                return `${gdGrab(0, 0, 26, 20)}
                    <path d="M-22 14 Q-24 4 -12 3 Q-2 1 10 3 Q24 4 22 14 Q20 21 0 21 Q-20 21 -22 14 Z" fill="url(#gdg-dung)" ${line}/>
                    <path d="M-15 3.5 Q-18 -6 -6 -7 Q4 -8 12 -5 Q18 -2 14 4 Q2 7 -15 3.5 Z" fill="url(#gdg-dung)" ${line}/>
                    <path d="M-8 -6.5 Q-9 -15 0 -16 Q4 -21 7 -18 Q5 -16 6 -13 Q10 -10 6 -6 Q0 -4 -8 -6.5 Z" fill="url(#gdg-dung)" ${line}/>
                    <path d="M-16 13 Q-4 16 14 12 M-10 2 Q0 4 10 1" fill="none" stroke="${k.dung[700]}" stroke-width="${S.detail}" opacity="0.8"/>
                    <path d="M-15 8 Q-12 5 -7 5.5 M-11 -2 Q-8 -4 -4 -4 M-4 -11 Q-2 -13 1 -13" fill="none" stroke="${k.dung[300]}" stroke-width="1.4" stroke-linecap="round"/>
                    <ellipse cx="-12" cy="9" rx="2.6" ry="1.4" fill="${k.cloud.lit}" opacity="0.55"/>`;
            default:
                return '';
        }
    },

    // ---------- ПОЛКА ----------
    // Доска, положенная на траву поперёк низа экрана: на ней стоят
    // инструменты. Без неё предметы висели в воздухе поверх газона и
    // читались кнопками, а не вещами (план 33). Координаты экранные: полка,
    // как и инструменты, камере не подчиняется.
    // TOOL_FOOT — где у каждого предмета низ (в его координатах): под ним
    // кладётся тень на доску.
    SHELF: { top: 787, front: 800, bottom: 815 },
    TOOL_FOOT: { spade: 36, can: 25, rake: 25.5, dung: 21, shop: 21, sack: 27 },

    shelf() {
        const k = gdPal(), ink = gdInk(), S = gdS(), B = this.SHELF;
        const x0 = -8, x1 = 398;
        const soft = gdMix(ink, k.plank[900], 0.35);
        const grain = [], rng = gdRng(77);
        for (let j = 0; j < 4; j++) {
            const gy = B.front + 3 + j * 3 + rng();
            let d = `M${x0} ${gy.toFixed(1)}`;
            for (let x = 40; x <= x1 + 40; x += 80) d += ` Q${x - 20} ${(gy + (rng() * 2 - 1) * 1.2).toFixed(1)} ${x} ${gy.toFixed(1)}`;
            grain.push(d);
        }
        const knots = [52, 171, 318].map((x, i) => `<ellipse cx="${x}" cy="${B.front + 6 + (i % 2) * 4}" rx="3.4" ry="1.5" fill="${k.plank[700]}" stroke="${soft}" stroke-width="${S.hairline}"/>`).join('');
        return `<g class="gd-shelf" pointer-events="none">
            <rect x="${x0}" y="${B.bottom}" width="${x1 - x0}" height="5" fill="${k.shadow}" opacity="0.3"/>
            <rect x="${x0}" y="${B.bottom + 5}" width="${x1 - x0}" height="6" fill="${k.shadow}" opacity="0.14"/>
            <path d="M${x0} ${B.top} H${x1} V${B.front} H${x0} Z" fill="url(#gdg-plank-top)"/>
            <path d="M${x0} ${B.top + 0.8} H${x1}" stroke="${k.cloud.lit}" stroke-width="${S.detail}" opacity="0.6"/>
            <path d="M${x0} ${B.front} H${x1} V${B.bottom} H${x0} Z" fill="url(#gdg-plank)"/>
            <path d="M${x0} ${B.front + 0.8} H${x1}" stroke="${k.plank[100]}" stroke-width="${S.detail}" opacity="0.7"/>
            <path d="${grain.join(' ')}" fill="none" stroke="${k.plank[700]}" stroke-width="${S.hairline}" opacity="0.55"/>
            ${knots}
            <path d="M131 ${B.top} V${B.bottom} M262 ${B.top} V${B.bottom}" stroke="${soft}" stroke-width="${S.detail}"/>
            <path d="M132.2 ${B.top} V${B.bottom} M263.2 ${B.top} V${B.bottom}" stroke="${k.plank[100]}" stroke-width="${S.hairline}" opacity="0.6"/>
            <path d="M${x0} ${B.top} H${x1} M${x0} ${B.front} H${x1} M${x0} ${B.bottom} H${x1}" stroke="${ink}" stroke-width="${S.structure}"/>
        </g>`;
    },

    // ---------- НОСИК ЛЕЙКИ ----------
    // Точка, из которой выходит вода, и направление её оси — в СВОИХ
    // координатах лейки, до поворота и масштаба. Экран поворачивает их вместе
    // с предметом: так струя выходит из носика при любом наклоне, а не из
    // точки, подобранной на глаз под один-единственный угол.
    CAN_SPOUT: { x: -34, y: -12 },
    CAN_AXIS:  { x: -16, y: -10 },
    // На сколько опрокидывается лейка при поливе. Знак тот же, что у SVG
    // rotate: против часовой — носик уходит вниз.
    CAN_TILT: -52,

    // Лужа под струёй: сколько вылито, столько и мокрого. Это единственный
    // показатель прогресса полива, который не требует ни цифр, ни подписи —
    // земля просто темнеет.
    puddle(frac) {
        const k = gdPal();
        const f = Math.max(0, Math.min(1, frac));
        const rx = 10 + 44 * f, ry = 4 + 13 * f;
        // Мокрая земля ТЕМНЕЕТ — это и читается как «полито». Синяя лужа на
        // грядке выглядела бы разлитой краской: воду видно в струе, а в земле
        // видно только её след.
        return `<ellipse cx="0" cy="0" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}"
                         fill="${k.soil[700]}" opacity="${(0.3 + 0.55 * f).toFixed(2)}"/>
                <ellipse cx="0" cy="${(-ry * 0.15).toFixed(1)}" rx="${(rx * 0.5).toFixed(1)}" ry="${(ry * 0.45).toFixed(1)}"
                         fill="${k.water[500]}" opacity="${(0.2 + 0.3 * f).toFixed(2)}"/>`;
    },

    // ---------- МЕШОК С СЕМЕНАМИ ----------
    // Вместо ряда одинаковых пакетиков — один мешок. Причина простая: видов
    // будет больше, чем помещается на полке, и ряд пакетиков превратился бы в
    // ленту прокрутки, то есть в меню. Мешок — предмет: его держат, его
    // открывают, в него заглядывают. Интерфейс остаётся диегетическим, как
    // холодильник на кухне.
    //
    // Открывается удержанием: короткий тап по мешку ничего не делает, и это
    // правильно — полка тесная, случайное касание не должно разворачивать
    // пол-экрана.
    // Нутро — скруглённый ПРЯМОУГОЛЬНИК, а не овал: в мешок разложена сетка,
    // и у овала угловые ячейки вылезают за край — семечко лежит наполовину
    // снаружи. Форма подчиняется раскладке, а не наоборот.
    SACK: { cx: 195, cy: 688, w: 336, h: 212, cols: 4, rows: 2 },

    // ---------- ЦЕННИК НА ПОЛКЕ ----------
    // Магазин лени не экран, а ЦЕННИКИ на тех же предметах, которыми
    // работают (план, раздел 6). Причина та же, по которой мешок открывается
    // тапом: отдельный экран покупок — это меню, а сад про предметы.
    //
    // Ценник висит НАД инструментом и нажимается сам по себе: тап по
    // инструменту берёт его в руку, тап по ценнику покупает ступень. Две
    // разные цели у двух разных дел — иначе пришлось бы заводить жест-
    // исключение, а он стоит дороже того, что защищает (раздел 4а).
    //
    // Не по карману — ценник приглушён и жетон серый, но ОСТАЁТСЯ нажимаемым:
    // выключенный ценник молчит, а молчание читается поломкой
    // (docs/traps.md, п. 91).
    priceTag(price, enough) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const cur = Object.keys(price || {})[0];
        const n = price ? price[cur] : 0;
        return `<g class="gd-tag${enough ? '' : ' gd-poor'}">
            ${gdGrab(0, 0, 30, 20)}
            <rect x="-25" y="-11" width="54" height="30" rx="15" fill="${k.shadow}" opacity="0.28"/>
            <rect x="-27" y="-15" width="54" height="30" rx="15"
                  fill="url(#gdg-plank)" stroke="${ink}" stroke-width="${S.structure}"/>
            <rect x="-24" y="-12" width="48" height="24" rx="12"
                  fill="url(#gdg-enamel)" stroke="${gdMix(ink, k.plank[700], 0.4)}" stroke-width="${S.detail}"/>
            <g transform="translate(-11 0) scale(0.62)">${this.token(enough)}</g>
            <text class="gd-price gd-tag-n" x="10" y="6">${n}</text>
        </g>`;
    },

    // Ступень выкуплена до потолка — вместо ценника галочка. Пустое место
    // читалось бы как «ценник не нарисовался», а галочка говорит «всё».
    tagDone() {
        const k = gdPal(), ink = gdInk(), S = gdS();
        return `<g class="gd-tag gd-tag-done">
            <circle r="13" fill="url(#gdg-token)" stroke="${ink}" stroke-width="${S.structure}"/>
            <path d="M-6 0 l4 5 l8 -10" fill="none" stroke="${k.lawn[900]}"
                  stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M-8.5 -5 A10 10 0 0 1 -2.5 -10" fill="none" stroke="${k.cloud.lit}" stroke-width="1.4" stroke-linecap="round"/>
        </g>`;
    },

    // Центр ячейки по её номеру. Место каждого вида ЗАКРЕПЛЕНО (порядок
    // берётся из таблицы видов): через неделю игрок помнит, что помидор лежит
    // второй во втором ряду, и тянется туда не глядя. Сетка при этом не
    // нарисована — ячейки нужны раскладке, а не глазу.
    sackCell(n) {
        const S = this.SACK;
        const cw = S.w / S.cols, ch = S.h / S.rows;
        const col = n % S.cols, row = Math.floor(n / S.cols);
        return {
            x: S.cx - S.w / 2 + cw * (col + 0.5),
            y: S.cy - S.h / 2 + ch * (row + 0.5),
            w: cw, h: ch
        };
    },

    // ---------- СТРЕЛКИ ПЕРЕХОДА МЕЖДУ ГРЯДКАМИ ----------
    // Свободной панорамы у сада больше нет: в центре внимания ВСЕГДА одна
    // грядка, к соседней переезжают стрелкой. Разбор почему —
    // docs/plan/19-sloth-garden.md, раздел 1а.
    //
    // ЗОНА большая, РИСУНОК маленький. Это разные вещи, и путать их дорого:
    // попасть пальцем надо не целясь — значит полоса во весь край экрана; а
    // видеть игрок должен грядку, а не две серые плашки по бокам — значит на
    // виду остаётся одна галочка. Серую подложку убрали ровно поэтому: она
    // занимала собой столько же места, сколько зона, и экран читался как
    // «две кнопки, между ними что-то растёт».
    //
    // Стрелки НЕ ВИДНО там, где идти некуда. Приглушённая стрелка в никуда
    // была бы вопросом без ответа: игрок жмёт, ничего не происходит, и
    // причину показать нечем — направления, которого нет, не существует
    // (в отличие от цены, которой не хватило: её можно вздрогнуть).
    ARROW: { w: 62, y: 340, h: 300, pad: 0 },

    navArrow(dir) {
        const A = this.ARROW, ink = gdInk(), k = gdPal();
        const x = dir < 0 ? A.pad : 390 - A.pad - A.w;
        // Галочка рисуется от центра полосы и поворачивается зеркалом:
        // два отдельных пути разъехались бы по толщине и наклону.
        //
        // Знак проверен НА ЭКРАНЕ, а не выведен в уме: остриё галочки — это
        // средняя точка пути, и при tip = −9 у стрелки «влево» оно уезжало
        // ВПРАВО. Сторону в этом проекте проверяют, а не считают
        // (CLAUDE.md, «правило направления»).
        const cx = x + A.w / 2, cy = A.y + A.h / 2;
        const tip = dir < 0 ? 10 : -10;
        const d = `M${(cx + tip).toFixed(0)} ${(cy - 15).toFixed(0)}
                   L${(cx - tip).toFixed(0)} ${cy}
                   L${(cx + tip).toFixed(0)} ${(cy + 15).toFixed(0)}`;
        // Галочка рисуется ДВАЖДЫ: сначала тёмная и толстая, сверху светлая.
        // Подложки под ней больше нет, а фон под стрелкой бывает любой — от
        // светлого неба до тёмной земли, — и светлая линия на светлом
        // пропадает. Тёмный подбой стоит дешевле любой плашки: он ровно по
        // форме самой галочки и места собой не занимает.
        // Перерисовка (план 33): галочка того же материала, что значки, —
        // кремовая эмаль в тёмном ободе и тень, упавшая вправо вниз, как у
        // всего в саду. Прежняя голубоватая линия была цветом неба, которого
        // в предвечернем саду больше нет.
        return `<g class="gd-arrow" data-dir="${dir}">
            <rect x="${x}" y="${A.y}" width="${A.w}" height="${A.h}"
                  fill="${ink}" fill-opacity="0" pointer-events="all"/>
            <path d="${d}" transform="translate(2 3)" fill="none" stroke="${k.shadow}" stroke-width="11"
                  stroke-opacity="0.3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="${d}" fill="none" stroke="${k.plank[900]}" stroke-width="10.5"
                  stroke-linecap="round" stroke-linejoin="round"/>
            <path d="${d}" fill="none" stroke="${k.enamel[300]}" stroke-width="6"
                  stroke-linecap="round" stroke-linejoin="round"/>
            <path d="${d}" transform="translate(-0.6 -0.9)" fill="none" stroke="${k.enamel[100]}" stroke-width="2.4"
                  stroke-linecap="round" stroke-linejoin="round"/>
        </g>`;
    },

    // ---------- ВХОД В МАГАЗИН ----------
    // Корзина на полке: плетёнка с ручкой, из неё торчат плод и ботва — по
    // ним видно, что это «рынок», а не ещё один инструмент. Рисуется в тех же
    // габаритах, что остальные предметы полки.
    shopBasket() {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const line = `stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"`;
        const weave = [];
        for (let r = 0; r < 3; r++) {
            const y0 = 0 + r * 6.2;
            weave.push(`M${(-20.5 + r * 1.2).toFixed(1)} ${(y0 + 3).toFixed(1)} Q0 ${(y0 + 6).toFixed(1)} ${(20.5 - r * 1.2).toFixed(1)} ${(y0 + 3).toFixed(1)}`);
        }
        const stakes = [];
        for (let i = -2; i <= 2; i++) stakes.push(`M${(i * 8).toFixed(1)} -4 L${(i * 6.6).toFixed(1)} 20`);
        return `${gdGrab(0, 0, 30, 32)}
            <path d="M-15 -6 Q-15 -26 0 -26 Q15 -26 15 -6" fill="none" stroke="${ink}" stroke-width="${(4.2 + S.structure).toFixed(1)}" stroke-linecap="round"/>
            <path d="M-15 -6 Q-15 -26 0 -26 Q15 -26 15 -6" fill="none" stroke="${k.plank[300]}" stroke-width="4.2" stroke-linecap="round"/>
            <path d="M-13 -9 Q-13.5 -23 -2 -24.5" fill="none" stroke="${k.plank[100]}" stroke-width="1.2" stroke-linecap="round"/>
            <circle cx="-7" cy="-8" r="7" fill="${k.bloom.red}" ${line}/>
            <path d="M-10 -11 q2 -2.4 4.6 -2" fill="none" stroke="${k.cloud.lit}" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>
            <path d="M-7 -15 q1 -3 3 -4" fill="none" stroke="${k.bark[700]}" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M4 -6 Q2 -20 8 -22 Q9 -14 6 -6 Z M8 -6 Q11 -18 17 -17 Q14 -10 10 -5 Z" fill="${k.leaf[300]}" ${line}/>
            <path d="M-22 -5 H22 L17.5 19 Q17 21 15 21 H-15 Q-17 21 -17.5 19 Z" fill="url(#gdg-wicker)" ${line}/>
            <path d="${stakes.join(' ')}" fill="none" stroke="${k.plank[700]}" stroke-width="${S.detail}" opacity="0.8"/>
            <path d="${weave.join(' ')}" fill="none" stroke="${k.plank[500]}" stroke-width="2.2" stroke-linecap="round"/>
            <path d="${weave.join(' ')}" fill="none" stroke="${k.plank[100]}" stroke-width="0.8" stroke-linecap="round" transform="translate(0 -0.9)"/>
            <rect x="-24" y="-8" width="48" height="6" rx="3" fill="url(#gdg-plank)" ${line}/>
            <path d="M-21 -6.4 H18" stroke="${k.plank[100]}" stroke-width="1" stroke-linecap="round" opacity="0.8"/>`;
    },

    // Закрытый мешок с семенами: холщовый куль, горловина перехвачена
    // бечёвкой, сверху торчит оборка. На боку оттиснут росток — по нему
    // мешок с семенами не спутать с мешком картошки.
    sackClosed() {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const line = `stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"`;
        const hatch = [];
        for (let i = -4; i <= 4; i++) hatch.push(`M${i * 5 - 6} 22 L${i * 5 + 6} -4`);
        return `${gdGrab(0, 0, 30, 34)}
            <path d="M-10 -9 Q-26 0 -25 15 Q-24 27 0 27 Q24 27 25 15 Q26 0 10 -9 Z" fill="url(#gdg-burlap)" ${line}/>
            <g clip-path="url(#gd-sack-c)">
                <path d="${hatch.join(' ')}" stroke="${k.burlap[700]}" stroke-width="${S.hairline}" opacity="0.35"/>
                <path d="M12 -6 Q24 4 22 18 Q20 26 8 27 L30 30 L30 -10 Z" fill="${k.burlap[700]}" opacity="0.35"/>
            </g>
            <path d="M-6 -6 Q-14 6 -12 20 M5 -6 Q12 6 10 21" fill="none" stroke="${k.burlap[700]}" stroke-width="${S.detail}" opacity="0.6"/>
            <path d="M-17 4 Q-20 10 -19 16" fill="none" stroke="${k.burlap[100]}" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>
            <path d="M0 20 V11 M0 15 Q-1 9 -6 8 Q-5 13 0 15 M0 13 Q1 7 6 6 Q6 11 0 13" fill="none" stroke="${k.leaf[700]}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
            <path d="M-10 -9 Q-15 -16 -12 -21 Q-6 -17 -3 -22 Q0 -17 4 -22 Q7 -17 12 -21 Q15 -16 10 -9 Z" fill="${k.burlap[300]}" ${line}/>
            <path d="M-8 -12 Q-4 -15 0 -13 Q4 -15 8 -12" fill="none" stroke="${k.burlap[700]}" stroke-width="${S.hairline}"/>
            <path d="M-11.5 -9.5 Q0 -5 11.5 -9.5" fill="none" stroke="${ink}" stroke-width="${(2.6 + S.detail).toFixed(1)}" stroke-linecap="round"/>
            <path d="M-11.5 -9.5 Q0 -5 11.5 -9.5" fill="none" stroke="${k.cloth.warm}" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M3 -7 q4 5 1 10 M5 -7 q6 3 6 8" fill="none" stroke="${k.cloth.warm}" stroke-width="1.6" stroke-linecap="round"/>`;
    },

    // Открытый мешок: вид СВЕРХУ, как будто заглядываешь внутрь. Отвёрнутая
    // горловина кольцом, тёмное нутро, и в нём по ячейкам разложены семена.
    // items — [{ key, count }] в порядке ячеек; count === null означает
    // «бесконечно» (трава), и цифры у неё нет.
    sackOpen(items) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const B = this.SACK;
        const x = B.cx - B.w / 2, y = B.cy - B.h / 2;
        // Вид сверху в раскрытый холщовый мешок: край завёрнут валиком,
        // по валику — переплетение и бечёвка, внутри темно, и под каждым
        // видом светлое пятнышко — там, где семена лежат горкой.
        const hatch = [];
        for (let i = 0; i < 30; i++) {
            const t = i / 30;
            const hx = x - 16 + (B.w + 32) * t;
            hatch.push(`M${hx.toFixed(1)} ${(y - 14).toFixed(1)} l6 12 M${hx.toFixed(1)} ${(y + B.h + 14).toFixed(1)} l6 -12`);
        }
        const out = [`
            <rect x="${(x - 12).toFixed(1)}" y="${(y - 8).toFixed(1)}"
                  width="${(B.w + 32).toFixed(1)}" height="${(B.h + 28).toFixed(1)}" rx="42"
                  fill="${k.shadow}" opacity="0.35"/>
            <rect x="${(x - 16).toFixed(1)}" y="${(y - 14).toFixed(1)}"
                  width="${(B.w + 32).toFixed(1)}" height="${(B.h + 28).toFixed(1)}" rx="42"
                  fill="url(#gdg-burlap)" stroke="${ink}" stroke-width="${S.contour}"/>
            <path d="${hatch.join(' ')}" stroke="${k.burlap[700]}" stroke-width="${S.hairline}" opacity="0.4"/>
            <rect x="${(x - 10).toFixed(1)}" y="${(y - 9).toFixed(1)}"
                  width="${(B.w + 20).toFixed(1)}" height="${(B.h + 18).toFixed(1)}" rx="37"
                  fill="none" stroke="${k.burlap[100]}" stroke-width="2" opacity="0.7"/>
            <rect x="${(x - 7).toFixed(1)}" y="${(y - 6).toFixed(1)}"
                  width="${(B.w + 14).toFixed(1)}" height="${(B.h + 12).toFixed(1)}" rx="36"
                  fill="none" stroke="${k.cloth.warm}" stroke-width="2.2" stroke-dasharray="7 5"/>
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${B.w}" height="${B.h}" rx="30"
                  fill="${k.soilDeep}" stroke="${ink}" stroke-width="${S.structure}"/>
            <rect x="${(x + 4).toFixed(1)}" y="${(y + 4).toFixed(1)}" width="${B.w - 8}" height="${B.h - 8}" rx="26"
                  fill="none" stroke="${k.burlap[700]}" stroke-width="6" opacity="0.5"/>`];
        (items || []).forEach((it, n) => {
            const c = this.sackCell(n);
            out.push(`<ellipse cx="${c.x.toFixed(1)}" cy="${(c.y + 4).toFixed(1)}" rx="${(c.w * 0.36).toFixed(1)}" ry="${(c.h * 0.3).toFixed(1)}"
                               fill="${k.burlap[500]}" opacity="0.22"/>`);
        });

        // Сено лежит тут же, в углу горловины: им будут покупаться семена, и
        // смотреть на него игрок будет ровно в тот момент, когда открыл мешок
        // и увидел пустые ячейки.
        if (typeof GameState !== 'undefined') {
            // Над горловиной, а не внутри: внутри всё место занято ячейками,
            // и сноп налез бы на семена.
            out.push(`<g transform="translate(${B.cx} ${(y - 34).toFixed(1)})">
                ${this.hay()}
                <text class="gd-seed-count" x="26" y="8">${GameState.currency('hay')}</text>
            </g>`);
        }

        // Место каждого вида закреплено, поэтому ячейка никуда не девается,
        // что бы с ней ни было. Пустая приглушена, но остаётся: вид знаком,
        // семечек нет, — по ней видно, что искать. Купить её тут нельзя:
        // покупки живут в магазине (sloth-shop.js), и одно и то же не должно
        // продаваться в двух местах.
        (items || []).forEach((it, n) => {
            const c = this.sackCell(n);
            out.push(`<g class="gd-sack-cell gd-${it.state}" data-key="${it.key}"
                         data-state="${it.state}"
                         transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})">
                ${gdGrab(0, 0, c.w / 2 - 2, c.h / 2 - 2)}
                <g transform="translate(0 -6)">${this.seedItem(it.key)}</g>
                ${it.count === null ? '' : `<text class="gd-seed-count" x="0" y="32">${it.count}</text>`}
            </g>`);
        });
        return out.join('');
    },

    // Одна семечка в ячейке: горстка зёрен цвета своего вида и над ней —
    // маленький силуэт того, что вырастет. Без силуэта семена неразличимы:
    // зерно и зерно, а игрок выбирает не зерно, а помидор.
    seedItem(key) {
        const ink = gdInk(), S = gdS(), k = gdPal();
        const spec = (typeof GARDEN !== 'undefined' && GARDEN.species[key]) || null;
        const hue = spec ? Math.round((spec.hue[0] + spec.hue[1]) / 2) : 90;
        const grain = `hsl(${hue}, 34%, 42%)`;
        const rng = gdRng(key.length * 37 + 11);
        const heap = [];
        for (let i = 0; i < 5; i++) {
            const gx = (rng() * 2 - 1) * 13;
            const gy = 8 + rng() * 7;
            heap.push(`<ellipse cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" rx="5" ry="3.4"
                                transform="rotate(${(rng() * 60 - 30).toFixed(0)} ${gx.toFixed(1)} ${gy.toFixed(1)})"
                                fill="${grain}" stroke="${ink}" stroke-width="${S.hairline}"/>
                       <ellipse cx="${(gx - 1.6).toFixed(1)}" cy="${(gy - 1.2).toFixed(1)}" rx="1.6" ry="0.9"
                                fill="${k.cloud.lit}" opacity="0.55"/>`);
        }
        // Что вырастет. У плодовых это сам плод — тот же рисунок, что на
        // кухне; у травы плода нет, и вместо него пучок травы: по нему сразу
        // видно, что это «просто трава», а не чей-то урожай.
        const top = (spec && spec.fruit && typeof KITCHEN_ART !== 'undefined')
            ? `<g transform="translate(0 -8) scale(0.26)">${KITCHEN_ART.ingredient(spec.fruit, 3)}</g>`
            : `<g transform="translate(0 -6)">
                 <path d="M0 8 q-3 -12 -10 -18 M0 8 q0 -14 0 -20 M0 8 q3 -12 10 -17"
                       fill="none" stroke="hsl(${hue}, 40%, 44%)" stroke-width="3" stroke-linecap="round"/>
               </g>`;
        return `<g>${heap.join('')}${top}</g>`;
    },

    // Сено: перевязанный сноп. Второй продукт любого растения, и валюта, на
    // которую потом будут покупаться семена.
    hay() {
        // Сноп: веер соломин, перехваченный жгутом. Соломины в два тона —
        // освещённые спереди, тёмные позади: плоский пучок одного цвета
        // читался метлой.
        const k = gdPal(), ink = gdInk(), S = gdS();
        const back = [], front = [];
        for (let i = 0; i < 7; i++) {
            const a = -0.9 + i * 0.3, top = -16 - (i % 2) * 3;
            back.push(`M${(a * 3).toFixed(1)} 4 Q${(a * 6).toFixed(1)} -6 ${(a * 13).toFixed(1)} ${top}`);
            front.push(`M${(a * 2).toFixed(1)} 4 Q${(a * 2.5).toFixed(1)} 12 ${(a * 7).toFixed(1)} 15`);
        }
        return `<g>
            <path d="${back.join(' ')}" fill="none" stroke="${ink}" stroke-width="${(3.4 + S.detail * 2).toFixed(1)}" stroke-linecap="round"/>
            <path d="${front.join(' ')}" fill="none" stroke="${ink}" stroke-width="${(3.4 + S.detail * 2).toFixed(1)}" stroke-linecap="round"/>
            <path d="${back.join(' ')}" fill="none" stroke="${k.field.straw}" stroke-width="3.4" stroke-linecap="round"/>
            <path d="${front.join(' ')}" fill="none" stroke="${k.field.straw}" stroke-width="3.4" stroke-linecap="round"/>
            <path d="${back.join(' ')}" fill="none" stroke="${k.field.wheat}" stroke-width="1.3" stroke-linecap="round" transform="translate(-0.6 -0.4)"/>
            <path d="M-8 2.5 Q0 6 8 2.5 L8 6.5 Q0 10 -8 6.5 Z" fill="${k.cloth.warm}" stroke="${ink}" stroke-width="${S.detail}" stroke-linejoin="round"/>
            <path d="M-6.5 4.2 Q0 7 6.5 4.2" fill="none" stroke="${k.cloth.pale}" stroke-width="0.9" opacity="0.8"/>
        </g>`;
    },
});
