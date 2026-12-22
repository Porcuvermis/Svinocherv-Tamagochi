// ================= САД: ЛАВКА — РИСУНОК =================
// Продолжение GARDEN_ART: вид магазина лени. Логика и разметка —
// sloth-shop.js, движение — sloth.css (раздел «ЛАВКА»).
//
// ---------- ЗАЧЕМ ----------
// Магазин был белыми карточками в деревянной шапке — «механика важнее
// оформления», и рядом с садом, где у каждой вещи объём, свет и жест, он
// читался таблицей настроек. Теперь это садовая лавка: полосатый тент с
// фестонами, стенка из досок, полки, на полках сами вещи (инструменты
// прислонены к стенке, семена — бумажные пакетики), ценники — бирки из
// крафта на бечёвке, прокачка — мелом на грифельной табличке, кошелёк — на
// прилавке, где платят. Вкладки — две дощечки на верёвках под тентом.
//
// ---------- ДЁШЕВО ----------
// Всё неподвижное — одна svg-картинка лавки (stall) и одна картинка тента;
// полки — фоновый рисунок списка с шагом в одну полку (едут вместе со
// списком, если товаров станет больше двух полок). Живое — только бирки,
// вывески и вещи при покупке, и всё это css-трансформации (видеокарта).
//
// Размеры прилавка фиксированы: холст игры всегда 390×844 (stage.js),
// подгонять под экран нечего. Числа SHOP повторены в sloth.css — меняются
// вместе.
Object.assign(GARDEN_ART, {
    SHOP: {
        W: 326, H: 566,      // прилавок
        post: 16,            // стойки по бокам
        listTop: 126,        // где начинаются полки (список с 116 + запас 10)
        counter: 78,         // высота прилавка снизу
        period: 174,         // шаг полок: вещь 0..100, полка, бирка под ней
        shelfY: 96           // верх полки в шаге
    },

    // Градиенты лавки — в общих (#gd-defs): на них ссылаются тент, вывески
    // и бирки, каждая своим svg.
    shopDefs() {
        const k = gdPal();
        const lin = (id, x2, y2, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${
            stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}"${s[2] != null ? ` stop-opacity="${s[2]}"` : ''}/>`).join('')}</linearGradient>`;
        const red = k.cloth.red, pale = k.cloth.pale;
        return [
            // Скат тента смотрит вверх, на солнце, — светлее; у штанги
            // складка в тени; подзор (вертикальная кайма) — в своей тени.
            lin('gsg-awn-r', 0, 1, [[0, gdMix(red, k.shadow, 0.3)], [0.22, gdMix(red, pale, 0.22)], [1, red]]),
            lin('gsg-awn-p', 0, 1, [[0, gdMix(pale, k.burlap[500], 0.45)], [0.22, gdMix(pale, k.cloud.lit, 0.6)], [1, pale]]),
            lin('gsg-val-r', 0, 1, [[0, gdMix(red, k.shadow, 0.08)], [1, gdMix(red, k.shadow, 0.3)]]),
            lin('gsg-val-p', 0, 1, [[0, gdMix(pale, k.burlap[300], 0.25)], [1, gdMix(pale, k.burlap[500], 0.55)]]),
            lin('gsg-rod', 0, 1, [[0, k.wood[300]], [0.45, k.wood[500]], [1, k.wood[700]]]),
            lin('gsg-sign', 0, 1, [[0, k.plank[100]], [0.5, k.plank[300]], [1, k.plank[500]]]),
            lin('gsg-sign-off', 0, 1, [[0, k.plank[300]], [1, k.plank[700]]]),
            // Крафт бирки и грифель таблички.
            lin('gsg-kraft', 1, 1, [[0, gdMix(k.burlap[100], k.cloud.lit, 0.35)], [0.6, k.burlap[100]], [1, k.burlap[300]]]),
            lin('gsg-kraft-off', 1, 1, [[0, k.weathered[300]], [1, k.weathered[500]]]),
            lin('gsg-slate', 1, 1, [[0, gdMix(k.leaf[900], k.roof[700], 0.35)], [1, gdMix(k.leaf[900], k.shadow, 0.55)]]),
            lin('gsg-counter', 0, 1, [[0, k.plank[300]], [0.5, k.plank[500]], [1, k.plank[700]]]),
            lin('gsg-paper', 1, 0, [[0, k.cloud.lit], [0.55, k.enamel[100]], [1, k.enamel[300]]]),
            lin('gsg-wall-shade', 0, 1, [[0, k.shadow, 0.62], [1, k.shadow, 0]]),
            `<radialGradient id="gsg-sunspot"><stop offset="0" stop-color="${k.sun.glow}" stop-opacity="0.22"/><stop offset="1" stop-color="${k.sun.glow}" stop-opacity="0"/></radialGradient>`
        ].join('');
    },

    // ---------- ЛАВКА: СТЕНКА, СТОЙКИ, ПРИЛАВОК ----------
    shopStall() {
        const k = gdPal(), ink = gdInk(), S = gdS(), Z = this.SHOP;
        const W = Z.W, H = Z.H, P = Z.post, cy = H - Z.counter;
        const rng = gdRng(77);
        const out = [];
        // Стенка — вертикальные доски в тени тента. Тон доски гуляет: ровный
        // частокол одного цвета читался обоями.
        const n = 14, pw = (W - 2 * P) / n;
        for (let i = 0; i < n; i++) {
            const x = P + i * pw, t = rng();
            const tone = gdMix(k.plank[500], k.plank[700], 0.35 + t * 0.4);
            out.push(`<rect x="${x.toFixed(1)}" y="30" width="${pw.toFixed(1)}" height="${cy - 30}" fill="${tone}"/>`,
                `<path d="M${(x + 2).toFixed(1)} 30 V${cy}" stroke="${k.plank[300]}" stroke-width="1.2" opacity="${(0.25 + t * 0.2).toFixed(2)}"/>`,
                `<path d="M${x.toFixed(1)} 30 V${cy}" stroke="${k.plank[900]}" stroke-width="${S.detail}" opacity="0.8"/>`);
            // Волокна и сучок — не на каждой.
            const gx = x + pw * (0.35 + rng() * 0.3);
            out.push(`<path d="M${gx.toFixed(1)} 40 Q${(gx + 2).toFixed(1)} ${(cy * 0.45).toFixed(0)} ${(gx - 1).toFixed(1)} ${cy}" fill="none" stroke="${k.plank[900]}" stroke-width="${S.hairline}" opacity="0.35"/>`);
            if (rng() < 0.4) {
                const ky = 80 + rng() * (cy - 120);
                out.push(`<ellipse cx="${(x + pw / 2).toFixed(1)}" cy="${ky.toFixed(0)}" rx="2.2" ry="3.4" fill="${k.plank[900]}" opacity="0.45"/>`);
            }
        }
        // Тень от тента сверху и от стоек по краям: вещи на полках светлее
        // стенки и сами выходят вперёд. Тёплое пятно — солнце из-под тента
        // слева: без него стенка — ровная коричневая плита.
        out.push(`<ellipse cx="${W * 0.3}" cy="${cy * 0.55}" rx="${W * 0.55}" ry="${cy * 0.42}" fill="url(#gsg-sunspot)"/>`,
            `<rect x="${P}" y="30" width="${W - 2 * P}" height="120" fill="url(#gsg-wall-shade)"/>`,
            `<rect x="${P}" y="30" width="12" height="${cy - 30}" fill="${k.shadow}" opacity="0.28"/>`,
            `<rect x="${W - P - 12}" y="30" width="12" height="${cy - 30}" fill="${k.shadow}" opacity="0.18"/>`);
        // Стойки: брус, свет слева.
        const post = (x) => `<rect x="${x}" y="24" width="${P}" height="${H - 24}" fill="url(#gdg-post)" stroke="${ink}" stroke-width="${S.structure}"/>
            <path d="M${x + 3} 30 V${H - 4}" stroke="${k.plank[100]}" stroke-width="1.2" opacity="0.7"/>`;
        out.push(post(0), post(W - P));
        // Прилавок: столешница сверху (видна чуть сверху — светлая полоса
        // со свесом) и лицевая стенка из трёх досок с гвоздями.
        const top = cy, front = cy + 12;
        out.push(`<rect x="-6" y="${front}" width="${W + 12}" height="${H - front}" fill="url(#gsg-counter)" stroke="${ink}" stroke-width="${S.structure}"/>`);
        for (let b = 1; b < 3; b++) {
            const y = front + (H - front) * b / 3;
            out.push(`<path d="M-6 ${y.toFixed(1)} H${W + 6}" stroke="${k.plank[900]}" stroke-width="${S.detail}"/>`,
                `<path d="M-6 ${(y + 1.4).toFixed(1)} H${W + 6}" stroke="${k.plank[100]}" stroke-width="0.8" opacity="0.5"/>`);
        }
        for (let b = 0; b < 3; b++) {
            const y = front + (H - front) * (b + 0.5) / 3;
            [10, W - 10].forEach(x => out.push(`<circle cx="${x}" cy="${y.toFixed(1)}" r="1.6" fill="${k.iron[700]}"/><circle cx="${x - 0.5}" cy="${(y - 0.5).toFixed(1)}" r="0.7" fill="${k.iron[300]}"/>`));
        }
        out.push(`<rect x="-6" y="${front}" width="${W + 12}" height="7" fill="${k.shadow}" opacity="0.3"/>`,
            `<path d="M-10 ${front} L-4 ${top} H${W + 4} L${W + 10} ${front} Z" fill="url(#gdg-plank-top)" stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"/>`,
            `<path d="M-2 ${top + 2.5} H${W + 2}" stroke="${k.cloud.lit}" stroke-width="1" opacity="0.6"/>`);
        // На прилавке — горшок с ростком и сноп сена: лавка живая, а не
        // пустая витрина. По углам, где их не заслоняют бирки.
        out.push(this.shopPot(31, top + 3), `<g transform="translate(${W - 32} ${top - 11}) scale(1.05)">${this.hay()}</g>`);
        return out.join('');
    },

    shopPot(x, y) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const line = `stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"`;
        return `<g transform="translate(${x} ${y})">
            <ellipse cx="2" cy="0" rx="13" ry="2.6" fill="${k.shadow}" opacity="0.3"/>
            <path d="M0 -14 Q-1 -22 -8 -25 Q-9 -18 0 -14 M0 -15 Q2 -26 10 -28 Q10 -19 0 -15" fill="${k.leaf[300]}" ${line}/>
            <path d="M0 -12 V-16" stroke="${k.leaf[700]}" stroke-width="1.6"/>
            <path d="M-9 -13 H9 L7 -1 Q7 0 6 0 H-6 Q-7 0 -7 -1 Z" fill="${k.brick[500]}" ${line}/>
            <rect x="-11" y="-16" width="22" height="5" rx="1.5" fill="${k.brick[300]}" ${line}/>
            <path d="M-6 -9 V-3" stroke="${k.brick[300]}" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>
        </g>`;
    },

    // ---------- ТЕНТ ----------
    // Полосы сходятся к штанге: скат наклонён к зрителю, нижний край шире
    // верхнего. Под скатом — подзор (вертикальная кайма) и фестоны.
    shopAwning() {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const W = this.SHOP.W + 16, N = 11;
        const y0 = 13, y1 = 50, y2 = 61, dep = 11;
        const tx = (i) => 12 + i * (W - 24) / N, bx = (i) => i * W / N;
        const out = [], seams = [], cast = [], scal = [];
        for (let i = 0; i < N; i++) {
            const r = i % 2 === 0;
            const a = bx(i), b = bx(i + 1), m = (a + b) / 2, rx = (b - a) / 2;
            out.push(`<path d="M${tx(i).toFixed(1)} ${y0} L${tx(i + 1).toFixed(1)} ${y0} L${b.toFixed(1)} ${y1} L${a.toFixed(1)} ${y1} Z" fill="url(#${r ? 'gsg-awn-r' : 'gsg-awn-p'})"/>`,
                `<rect x="${a.toFixed(1)}" y="${y1}" width="${(b - a).toFixed(1)}" height="${y2 - y1}" fill="url(#${r ? 'gsg-val-r' : 'gsg-val-p'})"/>`);
            scal.push(`<path d="M${a.toFixed(1)} ${y2} A${rx.toFixed(1)} ${dep} 0 0 0 ${b.toFixed(1)} ${y2} Z" fill="url(#${r ? 'gsg-val-r' : 'gsg-val-p'})" stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"/>
                <path d="M${(a + 3).toFixed(1)} ${(y2 + 2).toFixed(1)} A${(rx - 3).toFixed(1)} ${dep - 3} 0 0 0 ${(b - 3).toFixed(1)} ${(y2 + 2).toFixed(1)}" fill="none" stroke="${r ? gdMix(k.cloth.red, k.shadow, 0.35) : k.burlap[500]}" stroke-width="1.4" opacity="0.6"/>`);
            cast.push(`M${a.toFixed(1)} ${y2} A${rx.toFixed(1)} ${dep} 0 0 0 ${b.toFixed(1)} ${y2}`);
            if (i) seams.push(`M${tx(i).toFixed(1)} ${y0} L${a.toFixed(1)} ${y1} V${y2}`);
            void m;
        }
        const sil = `M${tx(0)} ${y0} H${tx(N).toFixed(1)} L${W} ${y1} V${y2} H0 V${y1} Z`;
        return `<g>
            <path d="${cast.join(' ')}" transform="translate(4 9)" fill="none" stroke="${k.shadow}" stroke-width="10" stroke-linecap="round" opacity="0.22"/>
            ${out.join('')}
            <path d="${seams.join(' ')}" fill="none" stroke="${k.shadow}" stroke-width="${S.hairline}" opacity="0.35"/>
            <path d="M${tx(0) + 2} ${y0 + 12} L${W - 10} ${y0 + 12}" stroke="${k.cloud.lit}" stroke-width="5" opacity="0.12" stroke-linecap="round"/>
            <path d="M0 ${y1} H${W}" stroke="${k.shadow}" stroke-width="2.4" opacity="0.25"/>
            <path d="M1 ${y1 + 3} H${W - 1}" stroke="${k.cloud.lit}" stroke-width="${S.detail}" stroke-dasharray="3 3" opacity="0.55"/>
            <path d="${sil}" fill="none" stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"/>
            ${scal.join('')}
            <rect x="4" y="${y0 - 5}" width="${W - 8}" height="8" rx="4" fill="url(#gsg-rod)" stroke="${ink}" stroke-width="${S.structure}"/>
            <path d="M8 ${y0 - 3} H${W - 8}" stroke="${k.plank[100]}" stroke-width="1.1" opacity="0.7" stroke-linecap="round"/>
            ${[4, W - 4].map(x => `<circle cx="${x}" cy="${y0 - 1}" r="6.2" fill="url(#gsg-rod)" stroke="${ink}" stroke-width="${S.structure}"/>
                <circle cx="${x - 2}" cy="${y0 - 3}" r="1.8" fill="${k.plank[100]}" opacity="0.8"/>`).join('')}
        </g>`;
    },

    // ---------- ВЫВЕСКА-ВКЛАДКА ----------
    // Дощечка на двух верёвках, на ней выжжен знак вкладки. Выбранная — в
    // свету, на ней свежая краска; другая — в тени тента.
    shopSign(icon, on) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const rope = `M24 0 L20 22 M60 0 L64 22`;
        return `<path d="${rope}" stroke="${ink}" stroke-width="${(2.2 + S.detail * 2).toFixed(1)}" stroke-linecap="round"/>
            <path d="${rope}" stroke="${k.cloth.warm}" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M23.5 4 L22.5 9 M23 12 L22 17 M60.5 4 L61.5 9 M61 12 L62 17" stroke="${k.plank[700]}" stroke-width="0.8" opacity="0.7"/>
            <rect x="9" y="22" width="70" height="44" rx="8" fill="${k.shadow}" opacity="0.28" transform="translate(3 4)"/>
            <rect x="7" y="19" width="70" height="44" rx="8" fill="url(#${on ? 'gsg-sign' : 'gsg-sign-off'})" stroke="${ink}" stroke-width="${S.structure}"/>
            <path d="M12 26 Q42 23 72 27 M12 51 Q40 54 72 50" fill="none" stroke="${k.plank[700]}" stroke-width="${S.hairline}" opacity="0.45"/>
            <rect x="11" y="23" width="62" height="36" rx="5.5" fill="none" stroke="${on ? k.lawn[500] : k.plank[700]}" stroke-width="${on ? 2.4 : 1.2}" opacity="${on ? 0.9 : 0.5}"/>
            <path d="M14 23.5 H68" stroke="${k.cloud.lit}" stroke-width="1.2" opacity="${on ? 0.8 : 0.3}" stroke-linecap="round"/>
            ${[[20, 22], [64, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${k.iron[500]}" stroke="${ink}" stroke-width="${S.hairline}"/>`).join('')}
            <g transform="translate(42 42)">${icon}</g>`;
    },

    // ---------- ПОЛКА ----------
    // Фоновый рисунок списка с шагом в одну полку: доска со скосом, кронштейны
    // по краям, тень на стенку. Картинка через data:, поэтому градиенты в
    // ней свои — ссылки на документ из неё не видны.
    shopShelfBg(w) {
        const k = gdPal(), ink = gdInk(), S = gdS(), Z = this.SHOP, y = Z.shelfY;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${Z.period}" viewBox="0 0 ${w} ${Z.period}">
            <defs>
                <linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.plank[100]}"/><stop offset="1" stop-color="${k.plank[300]}"/></linearGradient>
                <linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.plank[300]}"/><stop offset="1" stop-color="${k.plank[500]}"/></linearGradient>
                <linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.shadow}" stop-opacity="0.55"/><stop offset="1" stop-color="${k.shadow}" stop-opacity="0"/></linearGradient>
            </defs>
            <rect x="0" y="${y + 18}" width="${w}" height="22" fill="url(#s)"/>
            ${[10, w - 10].map(x => `<path d="M${x - 5} ${y + 18} H${x + 5} L${x + 1} ${y + 34} H${x - 1} Z" fill="${k.iron[500]}" stroke="${ink}" stroke-width="${S.detail}" stroke-linejoin="round"/>`).join('')}
            <path d="M1 ${y + 6} L4 ${y} H${w - 4} L${w - 1} ${y + 6} Z" fill="url(#t)" stroke="${ink}" stroke-width="${S.detail}" stroke-linejoin="round"/>
            <rect x="1" y="${y + 6}" width="${w - 2}" height="12" rx="1.5" fill="url(#f)" stroke="${ink}" stroke-width="${S.structure}"/>
            <path d="M4 ${y + 8} H${w - 4}" stroke="${k.cloud.lit}" stroke-width="1" opacity="0.6"/>
            <path d="M30 ${y + 12} Q${w / 2} ${y + 10} ${w - 40} ${y + 13}" fill="none" stroke="${k.plank[700]}" stroke-width="${S.hairline}" opacity="0.5"/>
        </svg>`;
        return `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, ' '))}")`;
    },

    // ---------- БИРКА ----------
    // Крафтовая бирка со срезанными верхними углами и люверсом, висит на
    // бечёвке с крючка в кромке полки. Числа на ней — разметкой поверх.
    shopTag(enough) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const d = 'M10 6 H52 L60 14 V38 Q60 42 56 42 H6 Q2 42 2 38 V14 Z';
        return `<path d="M31 -12 L31 9" stroke="${ink}" stroke-width="${(1.6 + S.detail * 2).toFixed(1)}" stroke-linecap="round"/>
            <path d="M31 -12 L31 9" stroke="${k.cloth.warm}" stroke-width="1.6" stroke-linecap="round"/>
            <circle cx="31" cy="-13" r="2.6" fill="${k.coin[500]}" stroke="${ink}" stroke-width="${S.hairline}"/>
            <path d="${d}" fill="${k.shadow}" opacity="0.25" transform="translate(2.5 3)"/>
            <path d="${d}" fill="url(#${enough ? 'gsg-kraft' : 'gsg-kraft-off'})" stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"/>
            <path d="M6 16 V37 Q6 38.5 7.5 38.5 H55" fill="none" stroke="${enough ? k.burlap[300] : k.weathered[500]}" stroke-width="${S.hairline}" stroke-dasharray="2 2"/>
            <path d="M11 9 H50" stroke="${k.cloud.lit}" stroke-width="1" opacity="0.7" stroke-linecap="round"/>
            <circle cx="31" cy="12" r="3.4" fill="${k.coin[300]}" stroke="${ink}" stroke-width="${S.detail}"/>
            <circle cx="31" cy="12" r="1.5" fill="${k.plank[700]}"/>`;
    },

    // ---------- ГРИФЕЛЬНАЯ ТАБЛИЧКА ----------
    // «Было → станет» мелом. Висит на гвозде на шнурке, рамка из реек.
    shopSlate(w, h) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        return `<path d="M${w / 2} -12 L8 4 M${w / 2} -12 L${w - 8} 4" fill="none" stroke="${k.cloth.warm}" stroke-width="1.3"/>
            <circle cx="${w / 2}" cy="-12" r="2.2" fill="${k.iron[500]}" stroke="${ink}" stroke-width="${S.hairline}"/>
            <rect x="2" y="3" width="${w}" height="${h}" rx="4" fill="${k.shadow}" opacity="0.3" transform="translate(2 3)"/>
            <rect x="0" y="2" width="${w}" height="${h}" rx="4" fill="url(#gdg-plank)" stroke="${ink}" stroke-width="${S.structure}"/>
            <rect x="5" y="7" width="${w - 10}" height="${h - 10}" rx="2" fill="url(#gsg-slate)" stroke="${k.plank[900]}" stroke-width="${S.detail}"/>
            <path d="M9 ${h - 6} Q${w * 0.35} ${h - 10} ${w * 0.55} ${h - 7}" fill="none" stroke="${k.cloud.lit}" stroke-width="3" opacity="0.07" stroke-linecap="round"/>
            <path d="M${w - 14} 12 L${w - 9} 11" stroke="${k.cloud.lit}" stroke-width="1.4" opacity="0.15" stroke-linecap="round"/>`;
    },

    // ---------- ПАКЕТИК СЕМЯН ----------
    // Бумажный пакет с зубчатым верхом и подвёрнутым клапаном, на лицевой —
    // окошко с плодом и цветная полоса вида. Закрытый вид — тот же пакет,
    // перевязанный бечёвкой крест-накрест (цвет гасит css).
    PACK_TONE: { potato: ['burlap', 500], carrot: ['bloom', 'orange'], tomato: ['bloom', 'red'], berry: ['bloom', 'violet'],
                 herb: ['leaf', 500], pepper: ['brick', 500] },

    seedPack(key, locked) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const sp = (typeof GARDEN !== 'undefined' && GARDEN.species[key]) || {};
        const t = this.PACK_TONE[key] || ['lawn', 500];
        const tone = k[t[0]][t[1]];
        const w = 58, h = 78, x = -w / 2, y = -h;
        let zig = `M${x} ${y + 8}`;
        for (let i = 0; i <= 10; i++) zig += ` L${(x + i * w / 10).toFixed(1)} ${(y + (i % 2 ? 3 : 7)).toFixed(1)}`;
        const body = `${zig} L${x + w} ${y + 8} L${x + w - 1} -2 Q${x + w - 1} 0 ${x + w - 3} 0 H${x + 3} Q${x + 1} 0 ${x + 1} -2 Z`;
        const fruit = sp.fruit && typeof KITCHEN_ART !== 'undefined'
            ? `<g transform="translate(0 ${y + 42}) scale(0.5)">${KITCHEN_ART.ingredient(sp.fruit, 3)}</g>`
            : '';
        const tie = locked
            ? `<path d="M${x + 1} ${y + 30} L${x + w - 1} ${y + 60} M${x + w - 1} ${y + 30} L${x + 1} ${y + 60}" stroke="${ink}" stroke-width="${(2 + S.detail * 2).toFixed(1)}"/>
               <path d="M${x + 1} ${y + 30} L${x + w - 1} ${y + 60} M${x + w - 1} ${y + 30} L${x + 1} ${y + 60}" stroke="${k.cloth.warm}" stroke-width="2"/>`
            : '';
        return `<g>
            <ellipse cx="3" cy="0" rx="${w / 2 + 2}" ry="3.4" fill="${k.shadow}" opacity="0.3"/>
            <path d="${body}" fill="${k.shadow}" opacity="0.22" transform="translate(4 -2)"/>
            <path d="${body}" fill="url(#gsg-paper)" stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"/>
            <path d="M${x + 1} ${y + 14} H${x + w}" stroke="${k.enamel[500]}" stroke-width="${S.detail}"/>
            <path d="M${x + 1} ${y + 16} H${x + w} V${y + 24} H${x + 1} Z" fill="${tone}"/>
            <path d="M${x + 1} ${y + 17.4} H${x + w}" stroke="${k.cloud.lit}" stroke-width="0.9" opacity="0.5"/>
            <ellipse cx="0" cy="${y + 44}" rx="${w / 2 - 7}" ry="17" fill="${k.cloud.lit}" stroke="${gdMix(tone, k.enamel[500], 0.5)}" stroke-width="${S.detail}"/>
            ${fruit}
            ${[-12, -4, 4, 12].map(sx => `<path d="M${sx} ${y + 67} q1.8 2 0 4.6 q-1.8 -2.6 0 -4.6 Z" fill="${gdMix(k.bark[300], k.field.wheat, 0.35)}" stroke="${ink}" stroke-width="${S.hairline}"/>`).join('')}
            <path d="M${x + 4} ${y + 12} V-4" stroke="${k.cloud.lit}" stroke-width="1.6" opacity="0.6" stroke-linecap="round"/>
            <path d="M${x + w - 5} ${y + 12} V-4" stroke="${k.enamel[500]}" stroke-width="2.4" opacity="0.6" stroke-linecap="round"/>
            ${tie}
        </g>`;
    },

    // Наклейка «сколько уже есть» на углу пакетика.
    packCount() {
        const k = gdPal(), ink = gdInk(), S = gdS();
        return `<circle r="11" fill="${k.shadow}" opacity="0.25" transform="translate(1.5 2)"/>
            <circle r="11" fill="url(#gdg-face)" stroke="${ink}" stroke-width="${S.structure}"/>
            <circle r="8.4" fill="none" stroke="${k.lawn[500]}" stroke-width="1.2" opacity="0.8"/>`;
    },

    // ---------- ЗАМОК ----------
    // Висячий замок на бечёвке закрытого пакетика. Дужка отдельной группой:
    // при открытии она отскакивает вверх, а сам замок падает.
    shopLock() {
        const k = gdPal(), ink = gdInk(), S = gdS();
        return `<g class="gs-shackle"><path d="M-6 -2 V-9 Q-6 -16 0 -16 Q6 -16 6 -9 V-2" fill="none" stroke="${ink}" stroke-width="${(3.4 + S.detail * 2).toFixed(1)}" stroke-linecap="round"/>
                <path d="M-6 -2 V-9 Q-6 -16 0 -16 Q6 -16 6 -9 V-2" fill="none" stroke="${k.iron[300]}" stroke-width="3.4" stroke-linecap="round"/></g>
            <rect x="-10" y="-4" width="20" height="17" rx="3.5" fill="url(#gdg-coin)" stroke="${ink}" stroke-width="${S.structure}"/>
            <path d="M-7 -1 H6" stroke="${k.cloud.lit}" stroke-width="1.2" opacity="0.8" stroke-linecap="round"/>
            <circle cx="0" cy="4" r="2.4" fill="${k.coin[700]}"/><path d="M0 5 V9" stroke="${k.coin[700]}" stroke-width="1.8" stroke-linecap="round"/>`;
    },

    // ---------- ИСКРЫ ПОКУПКИ ----------
    // Звёздочка-луч для россыпи вокруг купленного: восемь копий
    // разлетаются css-анимацией (sloth.css, gs-ray).
    shopRay(i) {
        const k = gdPal();
        const c = i % 2 ? k.coin[300] : k.cloud.lit;
        return `<path d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z" fill="${c}" stroke="${k.coin[700]}" stroke-width="0.7"/>`;
    }
});
