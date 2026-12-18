// ================= ДОРОЖКА ТЩЕСЛАВИЯ: ТОЛПА =================
// Продолжение PRIDE_RUN (pride-run.js): люди за ограждением.
//
// ---------- ПОЧЕМУ СИЛУЭТЫ ----------
// Толпа — фон, а не соперник звезды за внимание. Цветные люди с лицами,
// рубашками и галстуками (версия 18.12) съедали весь цвет кадра: глаз бегал
// по толпе, а не по червю и зонам (решение игрока). Поэтому люди — тёмные
// силуэты одной заливкой, а читаются ФОРМОЙ: разное телосложение, пальто и
// платья, шляпы и причёски, позы. Отделяет их от ночи тонкий контровой край
// со стороны ковра — отсвет прожекторов дорожки, а не раскраска.
//
// ---------- КАК СДЕЛАН КОНТРОВОЙ КРАЙ ----------
// Силуэт рисуется ДВАЖДЫ: сначала цветом отсвета со сдвигом к ковру и вверх,
// потом поверх тёмной заливкой на месте. Отсвета остаётся ровно полоска по
// внешнему контуру со стороны света — и только по внешнему: силуэт одной
// заливкой — это объединение фигур, внутренних швов (рука поверх пальто) у
// него нет. Обводка каждой фигуры дала бы именно швы.
//
// Цвет в толпе — только точками: блик объектива, экран телефона, сердце на
// табличке. Всё приглушено.
Object.assign(PRIDE_RUN, {

    // Рамка грозди: несимметрична, люди стоят от ковра НАРУЖУ (side>0 —
    // правая сторона, наружу это +x). Запас по бокам — на поднятые руки.
    box(side) {
        return side > 0 ? { x: -500, y: -1640, w: 1240, h: 1700 } : { x: -740, y: -1640, w: 1240, h: 1700 };
    },

    // Позы с весами: фотографов больше всех — это папарацци у дорожки.
    // 0 фотограф, 1 машет, 2 снимает телефоном, 3 табличка с сердцем,
    // 4 ликует, 5 просто стоит, 6 показывает на звезду, 7 хлопает над
    // головой, 8 с букетом.
    POSES: [0, 0, 0, 1, 2, 2, 3, 4, 5, 5, 6, 7, 8],

    cluster(rows, seed, side) {
        const rnd = this.rng(seed), C = PALETTE.redCarpet;
        const people = [];
        // Люди РОССЫПЬЮ по ширине грозди и вглубь. Было столбиком друг за
        // другом по центру — и передний закрывал собой всех остальных, гроздь
        // читалась одним человеком с горбом (снимок 18.12). Поперёк — шаг
        // золотого сечения: ровно, но без строя; глубина — своя у каждого.
        for (let i = 0; i < rows; i++) {
            const d = rows > 1 ? (i + rnd() * 0.85) / rows : 0;
            // Поперёк — от линии ограждения наружу: внутрь к ковру гроздь не
            // лезет, иначе первая гроздь у бордюра закрывает нос машины.
            const u = -40 + ((i * 0.618 + rnd() * 0.3) % 1) * 540;
            people.push({ x: side * u, y: -d * 210, k: 1 - d * 0.22, dark: d * 0.6,
                          pose: this.POSES[Math.floor(rnd() * this.POSES.length)] });
        }
        // Фотографов — не меньше 1 + (rows−4)/2: без них вспышкам неоткуда
        // взяться, а с массовкой папарацци прибывает заметно (4 силуэта — 1,
        // 10 — 4). Добираем через одного, с ближних: их и видно.
        const need = 1 + Math.max(0, Math.floor((rows - 4) / 2));
        let have = people.filter(p => p.pose === 0).length;
        for (let i = Math.min(1, rows - 1); have < need && i < rows; i += 2) {
            if (people[i].pose !== 0) { people[i].pose = 0; have++; }
        }
        people.sort((a, b) => a.y - b.y);
        let out = '';
        const cams = [];
        for (const p of people) {
            out += `<g transform="translate(${p.x.toFixed(0)},${p.y.toFixed(0)}) scale(${p.k.toFixed(3)})">` +
                this.person(rnd, p, side, cams) + '</g>';
        }
        return { svg: out, cams, night: C.night[900] };
    },

    // Человек ростом 1000 (ноги в нуле). p — { x, y, k, dark, pose, tone? }:
    // tone = { fill, rim } — свои тона (витрина гримёрки рисует людей светлее).
    person(rnd, p, side, cams) {
        const C = PALETTE.redCarpet, Pe = C.people;
        const lit = side < 0 ? 1 : -1;              // где ковёр: +x у левой толпы
        const T = p.tone || {
            fill: this.mix(C.crowd[700], C.crowd[900], Math.min(1, p.dark * 1.5)),
            rim: this.mix(C.glow[300], C.crowd[700], Math.min(0.92, 0.42 + p.dark))
        };
        const woman = rnd() < 0.45;
        const body = woman ? (rnd() < 0.55 ? 'dress' : 'coatW') : (rnd() < 0.5 ? 'suit' : 'coat');
        const sc = (woman ? 0.95 : 1) * (0.94 + rnd() * 0.12);
        const SH = { suit: 136, coat: 156, dress: 108, coatW: 118 }[body];   // полуширина плеч
        const AW = woman ? 44 : 56, HR = woman ? 24 : 29;                   // рука, кулак
        const r = Math.round;
        let sil = '', extra = '';

        // ---------- ТЕЛО ----------
        // Плечи скатом, талия, полы пальто или подол — по контуру видно, кто
        // это, раньше, чем есть время разглядеть.
        const B = {
            // Пиджак: плечи шире талии, полы чуть расходятся, под ними брюки
            // уже пиджака — опущенная рука отходит от талии просветом, и
            // фигура перестаёт быть коробкой.
            suit: 'M-24 -792 L-92 -778 Q-134 -770 -138 -728 L-118 -560 L-104 -482 L-120 -394 L-96 -386 L-88 -24 L-22 -24 L-12 -360 L12 -360 L22 -24 L88 -24 L96 -386 L120 -394 L104 -482 L118 -560 L138 -728 Q134 -770 92 -778 L24 -792 Z',
            // Пальто до колен: силуэт буквой А от талии, поднятый воротник.
            coat: 'M-28 -794 L-104 -780 Q-152 -772 -158 -722 L-134 -544 L-126 -472 L-152 -236 Q-120 -226 -96 -232 L-88 -24 L-26 -24 L-20 -232 L20 -232 L26 -24 L88 -24 L96 -232 Q120 -226 152 -236 L126 -472 L134 -544 L158 -722 Q152 -772 104 -780 L28 -794 Z' +
                  'M-30 -792 L-64 -834 L-12 -806 Z M30 -792 L64 -834 L12 -806 Z',
            dress: 'M-20 -790 L-74 -774 Q-106 -766 -108 -730 L-96 -650 Q-70 -600 -74 -560 L-150 -262 Q0 -232 150 -262 L74 -560 Q70 -600 96 -650 L108 -730 Q106 -766 74 -774 L20 -790 Z' +
                   'M-56 -262 L-48 -40 L-30 -40 L-28 -262 Z M56 -262 L48 -40 L30 -40 L28 -262 Z',
            coatW: 'M-20 -790 L-78 -774 Q-114 -766 -118 -728 L-100 -560 L-130 -320 L-60 -310 L-54 -24 L-16 -24 L-8 -300 L8 -300 L16 -24 L54 -24 L60 -310 L130 -320 L100 -560 L118 -728 Q114 -766 78 -774 L20 -790 Z'
        };
        sil += `<path d="${B[body]}"/>`;
        // Обувь: у мужчин ботинки, у женщин — узкие туфли.
        sil += woman
            ? `<ellipse cx="-40" cy="-20" rx="26" ry="13"/><ellipse cx="40" cy="-20" rx="26" ry="13"/>`
            : `<ellipse cx="-66" cy="-16" rx="50" ry="17"/><ellipse cx="66" cy="-16" rx="50" ry="17"/>`;
        // Шея и голова. Голова чуть повёрнута к ковру: нос на силуэте —
        // лучший признак «живой человек смотрит на звезду», а не столбик.
        const nw = woman ? 18 : 22, hy = woman ? -882 : -885;
        sil += `<rect x="${-nw}" y="-842" width="${nw * 2}" height="62"/>` +
               `<ellipse cx="0" cy="${hy}" rx="${woman ? 50 : 56}" ry="${woman ? 64 : 70}"/>`;
        const face = p.pose !== 0;
        if (face) sil += `<path d="M${lit * 44} ${hy - 14} L${lit * 70} ${hy + 18} L${lit * 46} ${hy + 32} Z"/>`;

        // ---------- ПРИЧЁСКА И ШЛЯПА ----------
        const hairs = woman ? ['long', 'bun', 'pony', 'bob', 'afro', 'hatW'] : ['short', 'short', 'fedora', 'cap', 'tophat', 'bald', 'afro'];
        const hair = hairs[Math.floor(rnd() * hairs.length)];
        const capTop = `M-58 ${hy - 5} Q-62 ${hy - 77} 0 ${hy - 81} Q62 ${hy - 77} 58 ${hy - 5} Q40 ${hy - 45} 0 ${hy - 49} Q-40 ${hy - 45} -58 ${hy - 5} Z`;
        if (hair === 'short') sil += `<path d="${capTop}"/>`;
        else if (hair === 'fedora') sil += `<g transform="rotate(${lit * 6} 0 ${hy - 57})"><ellipse cx="0" cy="${hy - 57}" rx="104" ry="17"/>` +
            `<path d="M-58 ${hy - 59} L-50 ${hy - 133} Q-26 ${hy - 149} 0 ${hy - 135} Q26 ${hy - 149} 50 ${hy - 133} L58 ${hy - 59} Z"/></g>`;
        else if (hair === 'cap') sil += `<path d="M-60 ${hy - 15} Q-60 ${hy - 90} 0 ${hy - 91} Q60 ${hy - 90} 60 ${hy - 15} Z"/>` +
            `<path d="M${lit * 20} ${hy - 20} L${lit * 120} ${hy - 14} Q${lit * 122} ${hy - 2} ${lit * 100} ${hy} L${lit * 20} ${hy - 5} Z"/>`;
        else if (hair === 'tophat') sil += `<rect x="-46" y="${hy - 205}" width="92" height="146" rx="6"/><ellipse cx="0" cy="${hy - 62}" rx="82" ry="13"/>`;
        else if (hair === 'afro') sil += `<circle cx="0" cy="${hy - 22}" r="${woman ? 88 : 80}"/>`;
        else if (hair === 'long') sil += `<path d="M-56 ${hy - 10} Q-64 ${hy - 86} 0 ${hy - 86} Q64 ${hy - 86} 56 ${hy - 10} L70 ${hy + 128} Q44 ${hy + 146} 30 ${hy + 104} L-30 ${hy + 104} Q-44 ${hy + 146} -70 ${hy + 128} Z"/>`;
        else if (hair === 'bun') sil += `<path d="${capTop}"/><circle cx="${-lit * 12}" cy="${hy - 88}" r="30"/>`;
        else if (hair === 'pony') sil += `<path d="${capTop}"/><path d="M${-lit * 36} ${hy - 56} Q${-lit * 124} ${hy - 46} ${-lit * 112} ${hy + 66} Q${-lit * 92} ${hy + 4} ${-lit * 28} ${hy - 26} Z"/>`;
        else if (hair === 'bob') sil += `<path d="M-64 ${hy + 4} Q-70 ${hy - 90} 0 ${hy - 92} Q70 ${hy - 90} 64 ${hy + 4} L64 ${hy + 44} Q50 ${hy + 50} 44 ${hy + 36} L-44 ${hy + 36} Q-50 ${hy + 50} -64 ${hy + 44} Z"/>`;
        else if (hair === 'hatW') sil += `<ellipse cx="0" cy="${hy - 58}" rx="128" ry="19"/><path d="M-52 ${hy - 60} Q-50 ${hy - 124} 0 ${hy - 126} Q50 ${hy - 124} 52 ${hy - 60} Z"/>`;
        // Ухо — на дальней от ковра стороне (голова повёрнута), у коротко
        // стриженых и лысых.
        if (!woman && face && (hair === 'short' || hair === 'bald' || hair === 'cap')) sil += `<ellipse cx="${-lit * 54}" cy="${hy + 4}" rx="11" ry="19"/>`;

        // ---------- РУКИ ----------
        // Плечо → локоть → кисть: две трети достоверности силуэта — в локте.
        const sx = SH - AW * 0.45, sy = -742;
        const arm = (sd, ex, ey, hx, hy2, fist) => {
            let a = `<path d="M${r(sd * sx)} ${sy} L${r(ex)} ${r(ey)} L${r(hx)} ${r(hy2)}" fill="none" stroke="currentColor"` +
                ` stroke-width="${AW}" stroke-linecap="round" stroke-linejoin="round"/>`;
            if (fist !== false) a += `<ellipse cx="${r(hx)}" cy="${r(hy2)}" rx="${HR}" ry="${r(HR * 1.15)}"/>`;
            return a;
        };
        const down = (sd) => arm(sd, sd * (SH + 12), -570, sd * (SH - 2), -410);
        const bag = (sd) => woman ? `<path d="M${r(sd * (SH - 2) - 36)} -404 L${r(sd * (SH - 2) + 36)} -404 L${r(sd * (SH - 2) + 44)} -300 L${r(sd * (SH - 2) - 44)} -300 Z"/>` : '';
        const cam = (x, y) => cams.push({ x: p.x + x * sc * p.k, y: p.y + y * sc * p.k, k: p.k });
        const pose = p.pose;
        if (pose === 0) {
            if (rnd() < 0.35) {
                // Снимает поверх голов: камера на вытянутых руках.
                sil += arm(-1, -(SH + 10), -960, -62, -1142) + arm(1, SH + 10, -960, 62, -1142) +
                    `<rect x="-90" y="-1214" width="180" height="100" rx="14"/><rect x="-26" y="-1262" width="52" height="56" rx="6"/>`;
                extra += `<circle cx="0" cy="-1162" r="30" fill="none" stroke="${Pe.lensHi}" stroke-width="6" opacity="0.32"/>` +
                    `<rect x="-20" y="-1256" width="40" height="30" rx="4" fill="${Pe.flash}" opacity="0.22"/>`;
                cam(0, -1240);
            } else {
                // Камера у лица, локти в стороны, вспышка на штанге сбоку.
                const fx = -lit * 50;
                sil += arm(-1, -(SH + 30), -690, -82, -868) + arm(1, SH + 30, -690, 82, -868) +
                    `<rect x="-96" y="-934" width="192" height="104" rx="16"/><rect x="-40" y="-958" width="80" height="34" rx="8"/>` +
                    `<rect x="${fx - 11}" y="-1004" width="22" height="76"/><rect x="${fx - 44}" y="-1066" width="88" height="68" rx="8"/>`;
                extra += `<circle cx="0" cy="-880" r="36" fill="none" stroke="${Pe.lensHi}" stroke-width="7" opacity="0.32"/>` +
                    `<circle cx="-12" cy="-894" r="8" fill="${Pe.lensHi}" opacity="0.5"/>` +
                    `<rect x="${fx - 34}" y="-1058" width="68" height="40" rx="5" fill="${Pe.flash}" opacity="0.2"/>`;
                cam(fx, -1036);
            }
        } else if (pose === 1) {
            // Машет звезде: ладонь раскрыта, большой палец в сторону.
            const hx = lit * (SH + 40);
            sil += arm(lit, lit * (SH + 70), -900, hx, -1090, false) +
                `<ellipse cx="${hx}" cy="-1098" rx="${r(HR * 1.05)}" ry="${r(HR * 1.4)}"/>` +
                `<ellipse cx="${r(hx - lit * HR)}" cy="-1072" rx="${r(HR * 0.45)}" ry="${r(HR * 0.7)}" transform="rotate(${lit * -35} ${r(hx - lit * HR)} -1072)"/>` +
                down(-lit) + bag(-lit);
        } else if (pose === 2) {
            // Снимает на телефон: экран светится — единственная холодная точка.
            const hx = lit * (SH - 20), hy2 = -1020;
            sil += arm(lit, lit * (SH + 40), -840, hx, hy2) +
                `<rect x="${hx - 26}" y="${hy2 - 104}" width="52" height="96" rx="10" transform="rotate(${lit * -8} ${hx} ${hy2})"/>` +
                down(-lit) + bag(-lit);
            extra += `<rect x="${hx - 19}" y="${hy2 - 97}" width="38" height="80" rx="6" fill="${Pe.phone}" opacity="0.42" transform="rotate(${lit * -8} ${hx} ${hy2})"/>`;
            cams.push({ x: p.x + hx * sc * p.k, y: p.y + (hy2 - 56) * sc * p.k, k: p.k * 0.5, phone: true });
        } else if (pose === 3) {
            // Табличка над головой: сердце — пиктограмма, а не надпись
            // (инвариант 9), и приглушённое — толпа не спорит с поцелуем.
            sil += arm(-1, -(SH + 40), -930, -118, -1100) + arm(1, SH + 40, -930, 118, -1100) +
                `<rect x="-180" y="-1300" width="360" height="210" rx="10"/>`;
            extra += `<path d="M0 -1142 C-80 -1187 -78 -1250 -34 -1246 C-14 -1244 0 -1228 0 -1216 C0 -1228 14 -1244 34 -1246 C78 -1250 80 -1187 0 -1142 Z"` +
                ` fill="${this.mix(Pe.heart, T.fill, 0.62)}" opacity="0.85"/>`;
        } else if (pose === 4) {
            // Ликует: обе руки вверх, кулаки.
            sil += arm(-1, -(SH + 60), -900, -(SH + 110), -1080) + arm(1, SH + 60, -900, SH + 110, -1080);
        } else if (pose === 5) {
            // Просто стоит: руки вдоль тела или в карманах.
            if (rnd() < 0.5) sil += arm(-1, -(SH + 26), -610, -(SH - 34), -470, false) + arm(1, SH + 26, -610, SH - 34, -470, false);
            else sil += down(-1) + down(1) + bag(lit);
        } else if (pose === 6) {
            // Показывает на звезду: рука к ковру, указательный палец.
            const hx = lit * (SH + 150);
            sil += arm(lit, lit * (SH + 80), -770, hx, -800) +
                `<path d="M${hx} -812 L${hx + lit * 54} -818 L${hx + lit * 54} -802 L${hx} -794 Z"/>` + down(-lit);
        } else if (pose === 7) {
            // Хлопает над головой.
            sil += arm(-1, -(SH + 40), -920, -16, -1080) + arm(1, SH + 40, -920, 16, -1080);
        } else {
            // С букетом: стебли пучком, цветы гроздью — тем же силуэтом.
            const hx = lit * (SH + 20), hy2 = -1060;
            sil += arm(lit, lit * (SH + 60), -880, hx, hy2) +
                `<path d="M${hx} ${hy2} L${hx - 40} ${hy2 - 110} M${hx} ${hy2} L${hx} ${hy2 - 130} M${hx} ${hy2} L${hx + 40} ${hy2 - 110}"` +
                ` fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round"/>` +
                [[-44, -118, 30], [0, -142, 32], [44, -118, 30], [-22, -96, 26], [24, -98, 26]]
                    .map(([dx, dy, rr]) => `<circle cx="${hx + dx}" cy="${hy2 + dy}" r="${rr}"/>`).join('') +
                down(-lit);
        }

        // Дважды: отсвет со сдвигом к ковру и вверх, тёмная заливка на месте.
        const shift = `translate(${lit * 9},-6)`;
        return `<g transform="scale(${sc.toFixed(3)})">` +
            `<g color="${T.rim}" fill="currentColor" transform="${shift}">${sil}</g>` +
            `<g color="${T.fill}" fill="currentColor">${sil}</g>${extra}</g>`;
    }
});
