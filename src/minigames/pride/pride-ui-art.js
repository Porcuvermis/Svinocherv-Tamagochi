// ================= ТЩЕСЛАВИЕ: ВИД ИНТЕРФЕЙСА ГРИМЁРКИ =================
// Ячейки наряда, кнопка выхода, окно покупок — рисунок, без логики (логика —
// pride-store.js). Всё из одной гримёрки: латунь, орех, бархат, лампы. Кнопка
// здесь — не плашка с надписью, а вещь той же комнаты: табличка с лампочками,
// билет, плечики, бирка на нитке (решение игрока: «не сухие кнопочки»).
//
// Ни одной буквы (инвариант 9): значки, цвет и цифры.
const PRIDE_UI = {

    f(n) { return Math.round(n * 10) / 10; },

    // Общие градиенты интерфейса — один раз на холст (в <defs> верхнего svg).
    defs() {
        const D = PALETTE.dressing;
        return `
        <linearGradient id="pru-brass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${D.brass[100]}"/><stop offset="0.45" stop-color="${D.brass[300]}"/>
            <stop offset="1" stop-color="${D.brass[700]}"/></linearGradient>
        <linearGradient id="pru-velvet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${D.velvet[500]}"/><stop offset="1" stop-color="${D.velvet[700]}"/></linearGradient>
        <linearGradient id="pru-pad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${D.walnut[700]}"/><stop offset="1" stop-color="${D.walnut[900]}"/></linearGradient>
        <linearGradient id="pru-panel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${D.walnut[700]}"/><stop offset="1" stop-color="${D.shade[900]}"/></linearGradient>
        <linearGradient id="pru-ticket" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${D.ivory[300]}"/><stop offset="1" stop-color="${D.ivory[700]}"/></linearGradient>
        <linearGradient id="pru-count" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${D.ivory[300]}"/><stop offset="0.55" stop-color="${D.brass[100]}"/>
            <stop offset="1" stop-color="${D.brass[300]}"/></linearGradient>
        <radialGradient id="pru-bulb" cx="0.42" cy="0.4" r="0.62"><stop offset="0" stop-color="${D.bulb.core}"/>
            <stop offset="0.55" stop-color="${D.bulb.body}"/><stop offset="1" stop-color="${D.bulb.glow}"/></radialGradient>
        <radialGradient id="pru-halo"><stop offset="0" stop-color="${D.bulb.glow}" stop-opacity="0.5"/>
            <stop offset="1" stop-color="${D.bulb.glow}" stop-opacity="0"/></radialGradient>
        <radialGradient id="pru-spot" cx="0.5" cy="0" r="1"><stop offset="0" stop-color="${D.bulb.body}" stop-opacity="0.55"/>
            <stop offset="1" stop-color="${D.bulb.body}" stop-opacity="0"/></radialGradient>`;
    },

    // Лампочка: колба и ореол. on=false — погасшая колба (ступень не куплена).
    bulb(x, y, r, on) {
        const D = PALETTE.dressing, f = this.f;
        if (!on) return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${D.walnut[900]}" stroke="${D.brass[500]}" stroke-width="${STROKE.detail}"/>` +
                        `<circle cx="${f(x - r * 0.3)}" cy="${f(y - r * 0.3)}" r="${f(r * 0.28)}" fill="${D.ivory[700]}" opacity="0.35"/>`;
        return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 2.6)}" fill="url(#pru-halo)"/>` +
               `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#pru-bulb)"/>`;
    },

    // ---------- ПОЦЕЛУЙ: ЗНАЧОК ВАЛЮТЫ ----------
    // Свой рисунок, а не эмодзи: эмодзи на айфоне и в прогоне выглядят
    // по-разному, а значок валюты стоит рядом с каждой ценой.
    lips(x, y, s) {
        const D = PALETTE.dressing, k = s || 1, f = this.f;
        return `<g transform="translate(${f(x)},${f(y)}) scale(${k})">
            <path d="M-11 0 Q-6 -8 0 -3.6 Q6 -8 11 0 Q6 8.5 0 8.5 Q-6 8.5 -11 0 Z" fill="${PALETTE.redCarpet.kiss[500]}"
                  stroke="${PALETTE.redCarpet.kiss[700]}" stroke-width="${STROKE.detail}" stroke-linejoin="round"/>
            <path d="M-10 0.2 Q0 3 10 0.2" fill="none" stroke="${PALETTE.redCarpet.kiss[700]}" stroke-width="${STROKE.detail}"/>
            <path d="M-5 -3.4 Q-2.5 -4.6 -1 -2.6" fill="none" stroke="${D.ivory[300]}" stroke-width="1.1" opacity="0.7"/></g>`;
    },

    // ---------- КОШЕЛЁК: ЧИСЛО ЖЕТОНОВ И ЖЕТОН-ШКАЛА ----------
    // Основная валюта тщеславия — жетон; поцелуи сами складываются в него
    // десять к одному. Копить их отдельным числом незачем, поэтому остаток
    // показан не цифрой, а заполненностью жетона: десять долек, по поцелую
    // на дольку (TokenArt.ring). Слева — сколько целых жетонов уже лежит.
    //
    //   v.tokens — целых жетонов
    //   v.fill   — долек закрашено, 0…10
    //   v.pop    — 0…1, только что сложился жетон: шкала вспыхивает целой
    //   v.bump   — 0…1, число только что выросло: подскакивает
    //   v.fly    — 0…1, целый жетон перелетает из шкалы в число
    // Ширина считается по числу цифр, если не задана; ширина плашки
    // возвращается в .w, чтобы соседняя бирка встала вплотную.
    // Жетон крупнее плашки — медальон, выступающий за её край: на 34
    // точках (вровень с плашкой) десять долек сливались в сплошное кольцо,
    // и шкала не читалась шкалой.
    TOKEN_SIZE: 46,
    purseWidth(tokens) { return 26 + String(tokens).length * 12 + this.TOKEN_SIZE; },
    // На сколько медальон выступает за правый край плашки — соседям
    // (бирка прибавки, край окна покупок) отступать от него, а не от плашки.
    get PURSE_OVER() { return (this.TOKEN_SIZE - 34) / 2; },
    purse(x, y, v, w) {
        const D = PALETTE.dressing, H = 34, TS = this.TOKEN_SIZE, f = this.f;
        const W = w || this.purseWidth(v.tokens);
        const tx = W - H / 2, ty = H / 2;                    // центр жетона — в правом скруглении
        const nx = W - H / 2 - TS / 2 - 5;                   // правый край числа
        const bump = v.bump ? 1 + 0.28 * Math.sin(Math.PI * v.bump) : 1;
        const pop = v.pop ? 1 + 0.16 * Math.sin(Math.PI * v.pop) : 1;
        let out = `<g class="pr-purse" transform="translate(${x},${y})">
            <rect x="0" y="0" width="${W}" height="${H}" rx="${H / 2}" fill="url(#pru-pad)" stroke="url(#pru-brass)" stroke-width="2"/>
            <text x="${nx}" y="${H / 2 + 7}" text-anchor="end" font-size="20" font-weight="800"
                  fill="${v.bump ? D.bulb.body : D.ivory[300]}" style="font-variant-numeric:tabular-nums"
                  transform="translate(${nx},${H / 2}) scale(${bump.toFixed(3)}) translate(${-nx},${-H / 2})">${v.tokens}</text>`;
        // Сложившийся жетон горит ореолом лампочек гримёрки — тот же свет,
        // что у лампочек зеркала, а не новый цвет.
        if (v.pop) out += `<circle cx="${tx}" cy="${ty}" r="${f(TS * 0.62)}" fill="url(#pru-halo)" opacity="${(1 - v.pop).toFixed(2)}"/>`;
        // Подложка под медальоном: тёмная, чтобы бледный пунктир пустых
        // долек не терялся на латуни рамки плашки.
        out += `<g transform="translate(${tx},${ty}) scale(${pop.toFixed(3)}) translate(${-tx},${-ty})">
            <circle cx="${tx}" cy="${ty}" r="${f(TS * 0.49)}" fill="${D.walnut[900]}" stroke="url(#pru-brass)" stroke-width="2"/>
            ${TokenArt.svg('pride_token', v.fill, { at: { x: tx, y: ty, size: TS }, whole: !!v.pop, ghost: D.ivory[300] })}</g>`;
        // Перелёт: целый жетон уезжает влево к числу и тает — «упал в
        // кошелёк». Шкала под ним уже пустая и копит следующий.
        if (v.fly) {
            const e = 1 - Math.pow(1 - v.fly, 2), fx = tx + (nx - 10 - tx) * e;
            out += `<g opacity="${(1 - v.fly).toFixed(2)}">${TokenArt.svg('pride_token', 0,
                { whole: true, at: { x: fx, y: ty, size: TS * (1 - 0.45 * e) } })}</g>`;
        }
        return out + '</g>';
    },

    // Значок цены: целый жетон тщеславия той же разметки, что в кошельке, —
    // ценник «стоит столько таких» читается с той же картинки.
    priceMark(x, y, size) {
        return TokenArt.svg('pride_token', 0, { whole: true, at: { x, y, size } });
    },

    // ---------- ЯЧЕЙКА НАРЯДА ----------
    // Бархатная подушечка в латунной оправе, как у шкатулки. Пустая — значок
    // гнезда, приглушённый (ghost); надетая — сама вещь. open — список этой ячейки
    // раскрыт: оправа горит.
    cell(s, inner, state) {
        const D = PALETTE.dressing, f = this.f;
        const open = state === 'open';
        return `<rect x="0" y="0" width="${s}" height="${s}" rx="${f(s * 0.21)}" fill="url(#pru-pad)"
                      stroke="${open ? D.bulb.body : 'url(#pru-brass)'}" stroke-width="${open ? 3 : 2.2}"/>
            <rect x="${f(s * 0.07)}" y="${f(s * 0.07)}" width="${f(s * 0.86)}" height="${f(s * 0.86)}" rx="${f(s * 0.15)}"
                  fill="none" stroke="${D.brass[500]}" stroke-width="${STROKE.hairline}" opacity="0.7"/>
            <rect x="${f(s * 0.12)}" y="${f(s * 0.1)}" width="${f(s * 0.76)}" height="${f(s * 0.06)}" rx="${f(s * 0.03)}"
                  fill="${D.ivory[300]}" opacity="0.12"/>
            ${inner}`;
    },
    // ---------- НАБОР ЗНАЧКОВ ----------
    // Все значки окна и гримёрки — ОДИН набор (ревизия 12.12): сетка 24×24,
    // рабочее поле 3…21, середина зрительной массы в точке 12,12, только
    // линия одной толщины ICON_W, скругления на стыках и концах. Значки
    // гнёзд лежат в PRIDE_WARDROBE.slots[].shape (данные), остальные — здесь.
    //
    // Ставятся ПО СЕТКЕ, с одним масштабом на размер значка, а не вписываются
    // по габариту: по габариту широкие (очки, бабочка) выходили вдвое мельче
    // высоких (пиджак, носок), и набор рассыпался. Толщина линии растёт
    // вместе со значком — вес линии к размеру один на всех размерах.
    ICON_W: 1.8,
    ICONS: {
        // звезда в лучах — прокачка шоу (звезда заливается латунью)
        star: 'M12 4.9L14.3 9.6L19.5 10.3L15.7 13.9L16.6 19.1L12 16.6L7.4 19.1L8.3 13.9L4.5 10.3L9.7 9.6Z',
        // плечики — магазин одежды
        hanger: 'M12 10.4V9.6A1.9 1.9 0 1 0 10.1 7.7 M12 10.4L3.6 16.6Q2.9 17.7 4.1 17.9H19.9Q21.1 17.7 20.4 16.6Z',
        // (значки линий прокачки — не здесь: это рисунки, effectArt)
        // назад — стрелка с изгибом
        back: 'M9 6 L4 11 L9 16 M4.6 11 H14.4 Q20 11 20 16.6 V18'
    },
    // d — путь на сетке 24×24, (cx, cy) — центр, size — сторона сетки.
    // o: { color, fill, opacity, w (толщина в единицах сетки), extra }.
    icon(d, cx, cy, size, o) {
        const O = o || {}, k = size / 24, f = this.f;
        return `<g transform="translate(${f(cx - 12 * k)},${f(cy - 12 * k)}) scale(${k.toFixed(4)})"
                   fill="${O.fill || 'none'}" stroke="${O.color || PALETTE.dressing.brass[300]}" stroke-width="${O.w || this.ICON_W}"
                   stroke-linecap="round" stroke-linejoin="round"${O.opacity != null ? ` opacity="${O.opacity}"` : ''}>
                   <path d="${d}"/>${O.extra || ''}</g>`;
    },
    // Пустое гнездо — тот же значок, приглушённый. Не пунктир: на малом
    // размере пунктир рябил и читался сломанным (ревизия 12.12).
    ghost(shape, s) {
        return this.icon(shape, s / 2, s / 2, s * 0.6, { color: PALETTE.dressing.brass[300], opacity: 0.55 });
    },
    // Галочка «надето»: латунная медалька в углу.
    check(x, y, r) {
        const D = PALETTE.dressing, f = this.f;
        return `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="url(#pru-brass)" stroke="${D.brass[900]}" stroke-width="${STROKE.hairline}"/>
            <path d="M${f(x - r * 0.45)} ${f(y)} l${f(r * 0.32)} ${f(r * 0.34)} l${f(r * 0.6)} ${f(-r * 0.66)}" fill="none"
                  stroke="${D.walnut[900]}" stroke-width="${f(r * 0.28)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    },
    // «Ничего»: пустое гнездо, перечёркнутое — черта той же толщины, что
    // линии значка, по диагонали его рабочего поля.
    nothing(shape, s) {
        const D = PALETTE.dressing;
        return this.icon(shape, s / 2, s / 2, s * 0.6, { color: D.brass[300], opacity: 0.45 }) +
               this.icon('M4.5 19.5L19.5 4.5', s / 2, s / 2, s * 0.6, { color: D.brass[100], opacity: 0.9 });
    },

    // ---------- КНОПКА ВЫХОДА ----------
    // Табличка над дверью на сцену: латунь, бархат, ряд горящих ламп по
    // верху и треугольник «вперёд». Лампы — то же, что вокруг зеркала: одна
    // комната, один язык.
    startPlaque(w, h) {
        const D = PALETTE.dressing, f = this.f;
        let bulbs = '';
        const n = Math.max(5, Math.round(w / 20));
        for (let i = 0; i < n; i++) bulbs += this.bulb(-w / 2 + h * 0.4 + i * (w - h * 0.8) / (n - 1), -h / 2, 3.4, true);
        return `<g id="pr-start-btn" class="pr-start-btn">
            <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="url(#pru-brass)"
                  stroke="${D.brass[900]}" stroke-width="${STROKE.detail}"/>
            <rect x="${-w / 2 + 6}" y="${-h / 2 + 6}" width="${w - 12}" height="${h - 12}" rx="${h / 2 - 6}" fill="url(#pru-velvet)"
                  stroke="${D.brass[700]}" stroke-width="${STROKE.hairline}"/>
            <rect x="${-w / 2 + 14}" y="${-h / 2 + 9}" width="${w - 28}" height="4" rx="2" fill="${D.ivory[300]}" opacity="0.15"/>
            <path d="M${f(-h * 0.2)} ${f(-h * 0.26)} L${f(h * 0.32)} 0 L${f(-h * 0.2)} ${f(h * 0.26)} Z" fill="${D.bulb.body}"
                  stroke="${D.bulb.glow}" stroke-width="${STROKE.hairline}" stroke-linejoin="round"/>
            ${bulbs}</g>`;
    },

    // ---------- ОКНО ПОКУПОК ----------
    // Фон окна во весь экран — тёмный орех с полосой тех же обоев, что в
    // гримёрке, едва заметной: окно читается её продолжением (шкатулкой
    // гримёрки), а не чужой панелью. Края уходят под рамку.
    panel(x, y, w, h) {
        const D = PALETTE.dressing, f = this.f;
        let st = '';
        for (let sx = x - 6; sx < x + w; sx += 34) st += `<rect x="${f(sx)}" y="${y}" width="14" height="${h}"/>`;
        return `<rect class="pr-store-back" x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#pru-panel)"/>
            <g fill="${D.paper[100]}" opacity="0.035">${st}</g>`;
    },
    // «Назад» — изогнутая стрелка в латунной кнопке. Не крестик: крестик
    // рамки (выход из игры) висит над правым углом, два крестика рядом —
    // промах, который выбрасывает из тщеславия целиком.
    back(cx, cy, r) {
        const D = PALETTE.dressing;
        return `<g class="pr-store-close" transform="translate(${cx},${cy})">
            <circle r="${r + 10}" fill="transparent"/>
            <circle r="${r}" fill="url(#pru-pad)" stroke="url(#pru-brass)" stroke-width="2.4"/>
            ${this.icon(this.ICONS.back, 0, 0, r * 1.25, { color: D.brass[100], w: 2.1 })}</g>`;
    },
    // Гнездо в колонке магазина — та же ячейка, что в гримёрке (одна вещь —
    // одна картинка): тёмная подушка в латунной оправе, силуэт гнезда.
    // Выбранное выдвинуто вправо и горит бархатом — как вынутый ящик.
    catCell(key, x, y, w, h, shape, on) {
        const D = PALETTE.dressing, f = this.f, dx = on ? 8 : 0;
        return `<g class="pr-hanger${on ? ' on' : ''}" data-cat="${key}">
            <rect x="${f(x - 6)}" y="${f(y - 4)}" width="${f(w + 20)}" height="${f(h + 8)}" fill="transparent"/>
            <rect x="${f(x + dx)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(Math.min(w, h) * 0.22)}"
                  fill="${on ? 'url(#pru-velvet)' : 'url(#pru-pad)'}" stroke="${on ? D.bulb.body : 'url(#pru-brass)'}" stroke-width="${on ? 3 : 2}"/>
            <rect x="${f(x + dx + 4)}" y="${f(y + 4)}" width="${f(w - 8)}" height="${f(h - 8)}" rx="${f(Math.min(w, h) * 0.16)}" fill="none"
                  stroke="${D.brass[500]}" stroke-width="${STROKE.hairline}" opacity="0.6"/>
            ${this.icon(shape, x + dx + w / 2, y + h / 2, Math.min(w, h) * 0.6, { color: on ? D.bulb.body : D.brass[300] })}</g>`;
    },

    // Вкладка-табличка. Активная обведена горящими лампами, как зеркало
    // гримёрки; погасшая — тёмная, лампы потушены.
    tab(key, x, y, w, h, icon, on) {
        const D = PALETTE.dressing;
        let bulbs = '';
        const n = 6;
        for (let i = 0; i < n; i++) {
            const bx = x + 16 + i * (w - 32) / (n - 1);
            bulbs += this.bulb(bx, y, 3.2, on) + this.bulb(bx, y + h, 3.2, on);
        }
        return `<g class="pr-tab${on ? ' on' : ''}" data-tab="${key}">
            <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${on ? 'url(#pru-velvet)' : 'url(#pru-pad)'}"
                  stroke="${on ? D.brass[300] : D.brass[700]}" stroke-width="${on ? 2.6 : 1.6}"/>
            <rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="11" fill="none"
                  stroke="${D.brass[500]}" stroke-width="${STROKE.hairline}" opacity="${on ? 0.7 : 0.35}"/>
            <g opacity="${on ? 1 : 0.55}">${icon}</g>${bulbs}</g>`;
    },
    // Звезда в лучах — прокачка шоу. Лучи короткие, вокруг звезды: длинные
    // лучи от звезды вниз читались крышей палатки (ревизия 11.12).
    icoStar(cx, cy) {
        const D = PALETTE.dressing;
        let rays = '';
        [-150, -110, -70, -30, 30, 70, 110, 150].forEach((a, i) => {
            const r = a * Math.PI / 180, r0 = 9.8, r1 = i % 2 ? 11.4 : 12.4;
            rays += `M${(12 + Math.sin(r) * r0).toFixed(2)} ${(12.4 - Math.cos(r) * r0).toFixed(2)}L${(12 + Math.sin(r) * r1).toFixed(2)} ${(12.4 - Math.cos(r) * r1).toFixed(2)}`;
        });
        return this.icon(rays, cx, cy, 52, { color: D.bulb.body, w: 1.1, opacity: 0.9 }) +
               this.icon(this.ICONS.star, cx, cy, 44, { color: D.brass[900], fill: 'url(#pru-brass)', w: 0.7 });
    },
    // Плечики — магазин одежды.
    icoHanger(cx, cy) {
        return this.icon(this.ICONS.hanger, cx, cy, 46, { color: PALETTE.dressing.brass[300] });
    },

    // Билет: кнопка покупки. Цена — цифрами, корешок — с жетоном. Не хватает
    // жетонов — билет тусклый; линия выкуплена — на билете латунная галочка.
    ticket(x, y, w, h, price, state, cls) {
        const D = PALETTE.dressing, f = this.f, n = h * 0.22;
        const d = `M${x} ${y} H${x + w} V${f(y + h / 2 - n)} a${f(n)} ${f(n)} 0 0 0 0 ${f(n * 2)} V${y + h} H${x}
                   V${f(y + h / 2 + n)} a${f(n)} ${f(n)} 0 0 0 0 ${f(-n * 2)} Z`;
        // Жетон и цифры ставятся по середине ЦЕЛОЙ части бумаги: вырезы по
        // бокам съедают n с каждого края. Было: жетон в середине корешка
        // шириной 0.95h без учёта выреза — он упирался в левый вырез и
        // читался съехавшим на край (игрок, 19.12).
        const stub = h * 1.25;
        const rich = state === 'rich', done = state === 'done';
        const face = done
            ? this.check(x + w / 2, y + h / 2, h * 0.3)
            : this.priceMark(x + (n + stub) / 2, y + h / 2, h * 0.56) +
              `<text class="pr-ink" x="${f(x + stub + (w - stub - n) / 2)}" y="${f(y + h / 2 + h * 0.15)}" text-anchor="middle" font-size="${f(h * 0.42)}" font-weight="800"
                     fill="${rich ? D.walnut[900] : D.walnut[500]}" style="font-variant-numeric:tabular-nums">${price}</text>`;
        return `<g class="${cls || 'pr-ticket'}${rich ? ' rich' : ''}" opacity="${rich || done ? 1 : 0.62}">
            <path d="${d}" fill="${done ? 'none' : 'url(#pru-ticket)'}" stroke="${done ? D.brass[500] : D.brass[700]}"
                  stroke-width="${done ? 2 : 1.4}" ${done ? 'stroke-dasharray="5 4"' : ''}/>
            ${done ? '' : `<path d="M${f(x + stub)} ${y + 6} V${y + h - 6}" stroke="${D.brass[700]}" stroke-width="1.2" stroke-dasharray="3 3"/>`}
            ${face}</g>`;
    },

    // Ступени — шесть лампочек: купленные горят.
    pips(x, y, n, lvl, step, r) {
        let s = '';
        for (let i = 0; i < n; i++) s += this.bulb(x + i * step, y, r || 7, i < lvl);
        return s;
    },

    // Мини-сцена карточки прокачки: тёмная ниша, прожектор сверху, пол.
    stage(x, y, w, h) {
        const D = PALETTE.dressing;
        return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${D.shade[900]}"
                      stroke="${D.brass[700]}" stroke-width="${STROKE.detail}"/>
            <path d="M${x + w * 0.42} ${y} L${x + w * 0.58} ${y} L${x + w} ${y + h} L${x} ${y + h} Z" fill="url(#pru-spot)"/>
            <ellipse cx="${x + w / 2}" cy="${y + h - 16}" rx="${w * 0.42}" ry="9" fill="${D.walnut[700]}"/>`;
    },

    // ---------- КАРТИНКИ СТУПЕНЕЙ ----------
    // Толпа: зрители с фотоаппаратами, сколько ступеней — столько рядов
    // гуще. Силуэты — те же, что стоят у дорожки (PRIDE_RUN.person).
    crowdArt(cx, base, lvl) {
        const rnd = PRIDE_ART.rng(11);
        const n = 2 + lvl;
        // Дальний ряд темнее и мельче, ближний — светлее и крупнее: толпа
        // читается глубиной, а не гребёнкой (как и на дорожке).
        const tones = [PALETTE.dressing.oak[100], PALETTE.dressing.oak[300], PALETTE.dressing.oak[500]];
        const people = [];
        for (let i = 0; i < n; i++) {
            const row = Math.min(2, Math.floor(i / 3));
            people.push({ row, x: cx + ((i % 3) - 1) * 26 + (rnd() - 0.5) * 14 + (row % 2) * 13, y: base - row * 13 });
        }
        return people.reverse().map(p => {
            const k = 0.066 - p.row * 0.008;
            // Силуэты в нише — светлые: её освещает прожектор, тёмные на
            // тёмном фоне сливались (ревизия 11.12).
            const q = { x: 0, y: 0, k: 1, dark: 0, pose: PRIDE_RUN.POSES[Math.floor(rnd() * PRIDE_RUN.POSES.length)],
                        tone: { fill: tones[p.row], rim: PALETTE.dressing.bulb.body } };
            return `<g transform="translate(${this.f(p.x)},${this.f(p.y)}) scale(${k.toFixed(3)})">${PRIDE_RUN.person(rnd, q, p.x < cx ? -1 : 1, [])}</g>`;
        }).join('');
    },
    // Машина: та же, что ждёт у конца дорожки (PRIDE_RUN.car), в
    // нарисованном виде — карты высот здесь прячет css (.hpass).
    // Машина стоит боком, длина у кузовов разная (корыто короче лимузина
    // вдвое) — масштаб подгоняется под ширину ниши, а не один на всех:
    // иначе лимузин режется рамкой, а корыто тонет в пустоте.
    carArt(cx, base, lvl, w) {
        const K = PRIDE_RUN.KS, D = PRIDE_RUN.carDims(lvl);
        K.pass = 'baked'; K._gid = 0;
        const len = D.x1 - D.x0 + 120;
        const k = Math.min(0.05, (w || 140) * 0.94 / len);
        // Открытая дверь опускается к зрителю ниже колёс — поднимаем кузов
        // на её вынос, чтобы дверь не резалась низом ниши.
        const tx = cx - k * (D.x0 + D.x1) / 2, ty = base - k * 140;
        return `<g transform="translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${k.toFixed(4)})">${PRIDE_RUN.car(lvl)}</g>`;
    },
    // Дорожка: ковёр уходит вглубь, с каждой ступенью длиннее, и столбиков
    // больше. Металл и канат — те же, что на дорожке (PRIDE_RUN.carpetLook):
    // сталь и цепь, хром и шнур, латунь и бархат, золото.
    carpetArt(cx, base, lvl, w) {
        const C = PALETTE.redCarpet, D = PALETTE.dressing, f = this.f, L = PRIDE_RUN.carpetLook(lvl);
        const metal = { cheap: C.shabby.steel[500], chrome: C.car.chrome, gold: C.gold[300] }[L.post] || D.brass[300];
        const knob = { cheap: C.shabby.steel[700], chrome: C.car.chrome, gold: C.gold[300] }[L.post] || D.brass[100];
        const rope = { chain: C.shabby.chainRed, cord: C.shabby.cord, gold: C.gold[500] }[L.rope] || D.velvet[300];
        const len = 30 + lvl * 13, half0 = w * 0.3, half1 = half0 * (1 - len / 140);
        let s = `<path d="M${f(cx - half0)} ${base} L${f(cx - half1)} ${f(base - len)} L${f(cx + half1)} ${f(base - len)} L${f(cx + half0)} ${base} Z"
                       fill="${L.dust ? C.carpet[700] : C.carpet[500]}" stroke="${C.carpet[700]}" stroke-width="${STROKE.hairline}"/>`;
        const posts = Math.max(1, lvl);
        for (let i = 0; i <= posts; i++) {
            const t = i / Math.max(1, posts), y = base - t * len, hw = half0 + (half1 - half0) * t + 6;
            const ph = 15 * (1 - t * 0.5);
            [-1, 1].forEach(sd => {
                s += `<path d="M${f(cx + sd * hw)} ${f(y)} V${f(y - ph)}" stroke="${metal}" stroke-width="${f(2.4 - t)}"/>` +
                     `<circle cx="${f(cx + sd * hw)}" cy="${f(y - ph)}" r="${f(2.2 - t * 0.8)}" fill="${knob}"/>`;
            });
            if (i > 0) {
                const tp = (i - 1) / Math.max(1, posts), yp = base - tp * len, hwp = half0 + (half1 - half0) * tp + 6;
                const php = 15 * (1 - tp * 0.5);
                [-1, 1].forEach(sd => {
                    s += `<path d="M${f(cx + sd * hwp)} ${f(yp - php * 0.8)} Q${f(cx + sd * (hw + hwp) / 2)} ${f((y + yp) / 2 - ph * 0.3)} ${f(cx + sd * hw)} ${f(y - ph * 0.8)}"
                                fill="none" stroke="${rope}" stroke-width="1.6"${L.rope === 'chain' ? ' stroke-dasharray="2 1.4"' : ''}/>`;
                });
            }
        }
        return s;
    },
    // ---------- ЗНАЧКИ ТОГО, ЧТО МЕНЯЕТ ЛИНИЯ ----------
    // Были контурные пиктограммы: «<-o->» (шире), «⊗» (множитель), часы.
    // Игрок: «только я, зная, что делает прокачка, могу догадаться». Кружок
    // со стрелками ничего не называл, а крестик в круге читался «отмена».
    //
    // Теперь значок — та же вещь, что игрок видит на дорожке, а не символ:
    //   crowd  — белая зона вспышки (звезда в диске) и стрелки наружу:
    //            «зона больше»;
    //   car    — поцелуй: рядом стоит «×1 → ×2», читается «поцелуй ×2»;
    //   carpet — секундомер с отбежавшим сектором: «зона живёт дольше».
    // Цветные и залитые, а не нитка контура: на 30 точках контур тонул.
    effectArt(key, cx, cy, s) {
        const C = PALETTE.redCarpet, D = PALETTE.dressing, f = this.f;
        if (key === 'car') return this.lips(cx, cy, s / 24);
        if (key === 'crowd') {
            const r = s * 0.27, q = r * 0.62, k = q * 0.16;
            let a = '';
            [45, 135, 225, 315].forEach(deg => {
                const t = deg * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t);
                const p0 = r + 2.5, p1 = r + 8.5, h = 3.2;
                const tx = cx + ux * p1, ty = cy + uy * p1;
                // стрелка: черта наружу и уголок на конце
                a += `M${f(cx + ux * p0)} ${f(cy + uy * p0)}L${f(tx)} ${f(ty)}` +
                     `M${f(tx - ux * h - uy * h)} ${f(ty - uy * h + ux * h)}L${f(tx)} ${f(ty)}L${f(tx - ux * h + uy * h)} ${f(ty - uy * h - ux * h)}`;
            });
            return `<path d="${a}" fill="none" stroke="${D.bulb.body}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${C.flash[500]}" stroke="${C.gold[500]}" stroke-width="1.4"/>
                <path d="M${f(cx)} ${f(cy - q)} Q${f(cx + k)} ${f(cy - k)} ${f(cx + q)} ${f(cy)} Q${f(cx + k)} ${f(cy + k)} ${f(cx)} ${f(cy + q)}
                         Q${f(cx - k)} ${f(cy + k)} ${f(cx - q)} ${f(cy)} Q${f(cx - k)} ${f(cy - k)} ${f(cx)} ${f(cy - q)} Z"
                      fill="${C.flash[300]}" stroke="${C.gold[500]}" stroke-width="1" stroke-linejoin="round"/>`;
        }
        // секундомер: головка, кнопка сбоку, циферблат, отбежавший сектор
        const r = s * 0.34, y = cy + s * 0.06, ri = r - 2.6;
        const at = (deg, R) => {
            const t = (deg - 90) * Math.PI / 180;
            return `${f(cx + Math.cos(t) * R)} ${f(y + Math.sin(t) * R)}`;
        };
        return `<path d="M${f(cx)} ${f(y - r)}V${f(y - r - 3)}" stroke="${D.brass[300]}" stroke-width="2.4"/>
            <rect x="${f(cx - 3.4)}" y="${f(y - r - 6)}" width="6.8" height="3.2" rx="1.2" fill="${D.brass[300]}"/>
            <path d="M${at(42, r - 0.5)}L${at(42, r + 3.6)}" stroke="${D.brass[300]}" stroke-width="2.6" stroke-linecap="round"/>
            <circle cx="${f(cx)}" cy="${f(y)}" r="${f(r)}" fill="${D.walnut[900]}" stroke="${D.ivory[500]}" stroke-width="1.9"/>
            <path d="M${f(cx)} ${f(y)}L${at(0, ri)}A${f(ri)} ${f(ri)} 0 0 1 ${at(130, ri)}Z" fill="${C.flash[500]}" opacity="0.9"/>
            <path d="M${f(cx)} ${f(y)}L${at(130, ri - 1)}" stroke="${D.ivory[300]}" stroke-width="1.7" stroke-linecap="round"/>
            <circle cx="${f(cx)}" cy="${f(y)}" r="1.7" fill="${D.ivory[300]}"/>`;
    },

    // Строка «было → станет»: значок слева, цифры по обе стороны стрелки.
    // Стрелка нарисована и стоит ПОСЕРЕДИНЕ поля цифр, цифры прижаты к ней с
    // двух сторон — так строка выходит по центру без замера ширины текста
    // (а ширина у шрифта айфона и прогона разная). Станет — светом лампочек,
    // было — приглушённо: глаз сразу ловит, ЧТО покупается.
    // next == null — линия выкуплена: одно число посередине.
    effectRow(key, x, y, w, h, cur, next) {
        const D = PALETTE.dressing, C = PALETTE.redCarpet, f = this.f;
        const is = h * 0.78, ix = x + 8 + is / 2, cy = y + h / 2;
        const vx0 = x + 8 + is + 4, vx1 = x + w - 8, mid = (vx0 + vx1) / 2, ty = cy + 6.3;
        const num = (tx, anchor, v, color) =>
            `<text x="${f(tx)}" y="${f(ty)}" text-anchor="${anchor}" font-size="18" font-weight="800" fill="${color}"
                   style="font-variant-numeric:tabular-nums">${v}</text>`;
        let vals;
        if (next == null) vals = num(mid, 'middle', cur, D.bulb.body);
        else vals = num(mid - 11, 'end', cur, D.ivory[700]) +
            `<path d="M${f(mid - 5)} ${f(cy)}H${f(mid + 4)}M${f(mid + 0.5)} ${f(cy - 3.6)}L${f(mid + 4.4)} ${f(cy)}L${f(mid + 0.5)} ${f(cy + 3.6)}"
                   fill="none" stroke="${D.brass[300]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
            num(mid + 11, 'start', next, D.bulb.body);
        return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(h / 2)}" fill="${C.night[900]}" opacity="0.6"
                      stroke="${D.brass[700]}" stroke-width="${STROKE.hairline}"/>
            ${this.effectArt(key, ix, cy, is)}${vals}`;
    },

    // Зеркало примерки: овал в эмалевой раме, лампы по верхней дуге.
    tryMirror(cx, cy, rx, ry) {
        const D = PALETTE.dressing, f = this.f;
        let bulbs = '';
        for (let i = 0; i <= 8; i++) {
            const a = Math.PI * (1 + i / 8);
            bulbs += this.bulb(cx + Math.cos(a) * (rx + 8), cy + Math.sin(a) * (ry + 8), 4, true);
        }
        return `<ellipse cx="${cx}" cy="${cy}" rx="${rx + 13}" ry="${ry + 13}" fill="${D.ivory[500]}" stroke="${D.ivory[700]}" stroke-width="2"/>
            <ellipse cx="${cx}" cy="${cy}" rx="${rx + 4}" ry="${ry + 4}" fill="none" stroke="${D.ivory[700]}" stroke-width="2"/>
            <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${D.paper[500]}"/>
            <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#pru-spot)" opacity="0.6"/>
            <ellipse cx="${cx}" cy="${f(cy + ry * 0.82)}" rx="${f(rx * 0.7)}" ry="${f(ry * 0.12)}" fill="${D.walnut[500]}" opacity="0.5"/>
            ${bulbs}`;
    },
    // Блик стекла поверх червя в зеркале — чтобы он стоял ЗА стеклом.
    tryGlare(cx, cy, rx, ry) {
        const D = PALETTE.dressing, f = this.f;
        return `<path d="M${f(cx - rx * 0.62)} ${f(cy + ry * 0.4)} Q${f(cx - rx * 0.5)} ${f(cy - ry * 0.55)} ${f(cx + rx * 0.2)} ${f(cy - ry * 0.86)}"
                      fill="none" stroke="${D.glass[100]}" stroke-width="5" stroke-linecap="round" opacity="0.32"/>`;
    },

    // Вещь в магазине: подушечка с бархатом и бирка на нитке с ценой.
    itemCell(x, y, s, on, rich, price) {
        const D = PALETTE.dressing, f = this.f;
        const k = s / 84, tw = 58 * k, th = 22 * k, tx = x + s - tw + 6, ty = y - 8 * k;
        return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="16" fill="url(#pru-pad)"
                      stroke="${on ? D.bulb.body : D.brass[700]}" stroke-width="${on ? 3 : 1.5}"/>
            <ellipse cx="${f(x + s / 2)}" cy="${f(y + s * 0.8)}" rx="${f(s * 0.34)}" ry="${f(s * 0.07)}" fill="${D.velvet[500]}" opacity="0.8"/>
            <path d="M${f(x + s - 16)} ${f(y + 14)} Q${f(x + s - 22)} ${f(y + 2)} ${f(tx + 6)} ${f(ty + th / 2)}" fill="none"
                  stroke="${D.brass[300]}" stroke-width="1.2"/>
            <path d="M${f(tx)} ${f(ty + th / 2)} L${f(tx + 9)} ${f(ty)} H${f(tx + tw)} V${f(ty + th)} H${f(tx + 9)} Z" fill="url(#pru-ticket)"
                  stroke="${D.brass[700]}" stroke-width="${STROKE.hairline}"/>
            <circle cx="${f(tx + 8)}" cy="${f(ty + th / 2)}" r="2" fill="${D.walnut[700]}"/>
            <g opacity="${rich ? 1 : 0.5}">${this.priceMark(tx + 19 * k, ty + th / 2, 17 * k)}</g>
            <text class="pr-ink" x="${f(tx + tw - 5 * k)}" y="${f(ty + th / 2 + 4.6 * k)}" text-anchor="end" font-size="${f(13 * k)}" font-weight="800"
                  fill="${rich ? D.walnut[900] : D.walnut[500]}" style="font-variant-numeric:tabular-nums">${price}</text>`;
    }
};

if (typeof window !== 'undefined') window.PRIDE_UI = PRIDE_UI;
