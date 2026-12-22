// ================= САД: ЛОПАТА И КОПАНИЕ =================
// Продолжение GARDEN_ART (garden-art.js) и маленький движок частиц копания
// (GardenDigFx). Подключается после garden-art-ui.js.
//
// ---------- ЗАЧЕМ ОТДЕЛЬНО ----------
// Было: лопата висела над грядкой и ездила вверх-вниз поверх земли — штык
// налезал на лицевую доску, а «копание» было растущим эллипсом лунки и
// растущим эллипсом кучи. Игрок просил, чтобы лопата ВТЫКАЛАСЬ (часть штыка
// пропадает в земле), чтобы у работы были частицы и чтобы прогресс был
// виден вещами, а не кружками. Приёмы все дешёвые, как у мешка:
//   • штык обрезан по линии земли, а поверх среза лежит валик вывороченной
//     земли — твёрдый край обрезки он и прячет;
//   • поза лопаты — от НЕПРЕРЫВНОЙ фазы пальца (w.phase), а не от размаха,
//     который обнуляется на каждом развороте: с размахом лопата прыгала из
//     глубины в середину в миг зачёта;
//   • удар (зачтено движение вниз) — крошки и пыль из среза, дрожь лопаты,
//     лёгкая отдача на телефоне; на штыке остаётся ком земли;
//   • бросок (зачтено движение вверх) — ком слетает со штыка дугой в кучу,
//     и куча прирастает ровно этим комом в миг приземления;
//   • яма углубляется, а не раздувается: неровный край, тёмное ядро
//     глубины, вывороченная земля и крошки вокруг; штык пачкается.
// Скачки состояния (яма стала больше) приходятся на мгновение удара и
// прячутся под крошками — отдельной анимации роста не нужно.
//
// ---------- АНАТОМИЯ ЛОПАТЫ (общая для всех ступеней) ----------
// Лопата будет меняться с прокачкой — от ржавой маленькой до «девайса», —
// а анимация у всех одна. Поэтому анимация знает о лопате только её
// устройство (SPADE), а рисунок ступени обязан ему соответствовать:
//   • начало координат — КОНЧИК ШТЫКА, ось лопаты — вверх (−y);
//   • штык (рабочая голова) — от кончика до плеч (shoulder): только он
//     уходит в землю, и не глубже sink.max доли — плечи всегда над землёй,
//     на них «ставят ногу»;
//   • полуширина штыка по высоте — hw (по ней валик земли охватывает штык
//     там, где его режет линия земли);
//   • втулка, черенок, рукоять — над плечами, в землю не уходят никогда;
//   • scoop — где на поднятом штыке лежит ком земли;
//   • hold — хват: черенок и рукоять, за них «держит» палец. Пальцу при
//     работе отдана вся полоса над грядкой (workZone), так что попадать в
//     лопату не нужно; hold — для будущего «взять лопату в руку» и для
//     того, чтобы новая ступень не уводила рукоять за край экрана.
// Новая ступень: свой рисунок в той же системе и свои числа в SPADE_TIERS
// (те же ключи). Пока ступень одна — нынешняя лопата.
Object.assign(GARDEN_ART, {
    SPADE_S: 1.25,          // масштаб лопаты в работе (значок — свой)
    SPADE: {
        shoulder: -28.5,
        socket: [-36.5, -27.5],
        shaft: [-71.5, -33.5],
        grip: [-82.5, -70.5],
        sink: { min: 0.42, max: 0.8 },   // глубина в начале и в конце копания, доли штыка
        hw: [[0, 0], [1, 2.4], [2.5, 3.9], [5, 7], [8, 9.5], [12, 11.8], [16.4, 12.9], [22, 13.3], [28.5, 13]],
        scoop: { y: -13, rx: 11.5, ry: 7.5 },
        hold: { y0: -82.5, y1: -33.5, r: 10 }
    },

    // Полуширина штыка на высоте t над кончиком (t ≥ 0, единицы рисунка).
    spadeHW(t) {
        const P = this.SPADE.hw;
        if (t <= 0) return 0;
        for (let i = 1; i < P.length; i++) {
            if (t <= P[i][0]) {
                const a = P[i - 1], b = P[i], q = (t - a[0]) / (b[0] - a[0]);
                return a[1] + (b[1] - a[1]) * q;
            }
        }
        return P[P.length - 1][1];
    },

    // Рисунок лопаты в системе кончика. dirt (0..1) — как высоко штык
    // испачкан землёй, load — лежит ли на нём ком.
    //
    // Детали — каждая отвечает за свою часть, лишних нет: рукоять-«D» с
    // бликом сверху, черенок-цилиндр (свет слева, волокно справа), втулка с
    // двумя заклёпками, штык с загнутыми плечами (ступенька под ногу),
    // ребром жёсткости посередине и стёртой до блеска кромкой — у рабочей
    // лопаты режущий край всегда светлее полотна.
    spadeArt(o) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const line = `stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"`;
        const dirt = Math.max(0, Math.min(1, (o && o.dirt) || 0));
        const out = [`
            <path d="M-8 -77.5 Q-8 -82.5 0 -82.5 Q8 -82.5 8 -77.5 L8 -74.5 Q8 -71.5 4 -70.5 L-4 -70.5 Q-8 -71.5 -8 -74.5 Z
                     M-4.5 -78.5 L4.5 -78.5 L4.5 -75 L-4.5 -75 Z" fill="url(#gdg-wood)" fill-rule="evenodd" ${line}/>
            <path d="M-5.6 -80.6 Q0 -82 5.6 -80.6" fill="none" stroke="${k.plank[100]}" stroke-width="1" stroke-linecap="round" opacity="0.6"/>
            <rect x="-3.6" y="-71.5" width="7.2" height="38" rx="2" fill="url(#gdg-wood)" ${line}/>
            <path d="M-2.2 -67.5 V-38.5" stroke="${k.plank[100]}" stroke-width="1" stroke-linecap="round" opacity="0.6"/>
            <path d="M2 -64 V-41" stroke="${k.wood[700]}" stroke-width="${S.hairline}" stroke-linecap="round" opacity="0.55"/>
            <path d="M-5 -36.5 L5 -36.5 L6.5 -27.5 L-6.5 -27.5 Z" fill="url(#gdg-iron)" ${line}/>
            <circle cx="-3.5" cy="-34" r="0.9" fill="${k.iron[700]}"/><circle cx="3.5" cy="-34" r="0.9" fill="${k.iron[700]}"/>
            <path d="M-13 -28.5 H13 Q14.5 -14.5 9.5 -8 Q3 -1 0 0 Q-3 -1 -9.5 -8 Q-14.5 -14.5 -13 -28.5 Z" fill="url(#gdg-iron)" ${line}/>
            <path d="M-12.4 -26.9 H12.4" stroke="${k.stone[100]}" stroke-width="${S.detail}" opacity="0.9"/>
            <path d="M-12.6 -25.3 H12.6" stroke="${k.iron[700]}" stroke-width="${S.hairline}" opacity="0.5"/>
            <path d="M0 -25.5 V-5.5" stroke="${k.iron[700]}" stroke-width="${S.hairline}" opacity="0.7"/>
            <path d="M1.1 -24.5 V-6.5" stroke="${k.stone[100]}" stroke-width="${S.hairline}" opacity="0.45"/>
            <path d="M-9 -23.5 Q-10 -14.5 -6 -9.5" fill="none" stroke="${k.stone[100]}" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>
            <path d="M-11.7 -18 Q-12.4 -11 -8.6 -7.2 Q-2.8 -1.8 0 -1.1 Q2.8 -1.8 8.6 -7.2 Q12.4 -11 11.7 -18"
                  fill="none" stroke="${k.stone[100]}" stroke-width="1.1" stroke-linecap="round" opacity="0.6"/>`];
        // Грязь: штык испачкан от кончика на высоту h, верхний край неровный
        // — земля размазана, а не налита по линейке. Внутри контура штыка
        // (отступ от края), чтобы обводка оставалась целой.
        if (dirt > 0.02) {
            const h = 3 + 15 * dirt, inset = 0.9;
            const pts = [];
            for (let i = 0; i <= 6; i++) {
                const u = i / 6, hwh = Math.max(0, this.spadeHW(h) - inset);
                pts.push([-hwh + 2 * hwh * u, -(h + 1.3 * Math.sin(u * 9.4 + 1.3) * (0.4 + 0.6 * dirt))]);
            }
            const side = [];
            for (let t = h; t >= 0.5; t -= h / 6) side.push([Math.max(0, this.spadeHW(t) - inset), -t]);
            const f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
            let d = 'M' + f(pts[0]) + pts.slice(1).map(p => ' L' + f(p)).join('');
            d += side.map(p => ' L' + f(p)).join('') + ' L0 -0.6';
            d += side.slice().reverse().map(p => ' L' + f([-p[0], p[1]])).join('') + 'Z';
            out.push(`<path d="${d}" fill="${k.soil[500]}" opacity="${(0.55 + 0.35 * dirt).toFixed(2)}"/>
                <circle cx="-4" cy="${(-h * 0.55).toFixed(1)}" r="0.9" fill="${k.soilDry}" opacity="0.8"/>
                <circle cx="3.5" cy="${(-h * 0.35).toFixed(1)}" r="0.7" fill="${k.soil[700]}"/>`);
        }
        // Ком на штыке — горка земли, а не один гладкий овал (первая проба
        // читалась картофелиной): плоское основание по полотну и три-четыре
        // комка поверх, чуть выходящих за край штыка, разного тона.
        if (o && o.load) {
            const sc = this.SPADE.scoop, sk = gdSZ();
            out.push(`<g transform="translate(0 ${sc.y})">
                <path d="${this.blob(sc.rx, sc.ry * 0.62, 77, 0.12, 10)}" transform="translate(0 2.5)" fill="${k.soil[700]}" stroke="${gdMix(ink, k.soil[700], 0.35)}" stroke-width="${S.detail}"/>
                ${this.clod(-6, -0.5, 4.6, 81, ink, k, sk)}${this.clod(5.5, -1, 4.2, 83, ink, k, sk)}
                ${this.clod(0, -4, 5, 85, ink, k, sk)}${this.clod(-1.5, 3, 3.6, 87, ink, k, sk, true)}
                <circle cx="9.8" cy="3.2" r="1.2" fill="${k.soilDry}"/><circle cx="-10.4" cy="2.4" r="1" fill="${k.soil[500]}"/>
            </g>`);
        }
        return out.join('');
    },

    // Неровный замкнутый контур вокруг нуля: n точек со случайным разбросом
    // радиуса, сглажены кривыми через середины. Сид постоянный — край не
    // дрожит от кадра к кадру.
    blob(rx, ry, seed, wob, n) {
        const rng = gdRng(seed), N = n || 10, P = [];
        for (let i = 0; i < N; i++) {
            const a = (i / N) * Math.PI * 2, r = 1 + (wob || 0) * (rng() * 2 - 1);
            P.push([Math.cos(a) * rx * r, Math.sin(a) * ry * r]);
        }
        const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
        let d = 'M' + f(mid(P[N - 1], P[0]));
        for (let i = 0; i < N; i++) d += ' Q' + f(P[i]) + ' ' + f(mid(P[i], P[(i + 1) % N]));
        return d + 'Z';
    },

    // ---------- ПОЗА ----------
    // p — фаза пальца: 0 — лопата поднята (штык над землёй, с комом), 1 —
    // вогнана до упора. f — сколько выкопано: чем глубже яма, тем глубже
    // уходит штык. Наклон: поднятая лопата отвалена назад (ком на штыке
    // смотрит вверх), вогнанная стоит почти отвесно.
    digPose(p, f, loaded) {
        const A = this.SPADE, S = this.SPADE_S, L = -A.shoulder * S;
        const pitRy = 1.5 + 7 * f;
        const D = L * (A.sink.min + (A.sink.max - A.sink.min) * f);
        const q = Math.max(0, Math.min(1, p));
        return {
            ex: 4, ey: this.SOIL_Y - 9 + pitRy * 0.55,
            d: -14 + (D + 14) * q,
            a: -18 + 14 * q - (loaded ? 6 * (1 - q) : 0)
        };
    },

    // Точка рисунка лопаты (система кончика) → координаты грядки.
    digPoint(pose, x, y) {
        const S = this.SPADE_S, r = pose.a * Math.PI / 180;
        const lx = x * S, ly = y * S + pose.d;
        return { x: pose.ex + lx * Math.cos(r) - ly * Math.sin(r), y: pose.ey + lx * Math.sin(r) + ly * Math.cos(r) };
    },

    // Лопата в работе: тень, обрезанная по земле лопата, валик у штыка.
    digTool(p, f, loaded) {
        const k = gdPal(), S = this.SPADE_S;
        const pose = this.digPose(p, f, loaded);
        const id = 'gd-dig-cut-' + (this._digCut = (this._digCut || 0) + 1);
        const tr = `translate(${pose.ex} ${pose.ey.toFixed(1)}) rotate(${pose.a.toFixed(1)}) translate(0 ${pose.d.toFixed(1)}) scale(${S})`;
        // Тень поднятой лопаты — пятно справа от места удара (свет слева):
        // по ней видно, что штык над землёй, а не на ней. В земле её нет.
        const air = Math.max(0, Math.min(1, -pose.d / 10));
        const shadow = air > 0 ? `<ellipse cx="${pose.ex + 9}" cy="${(pose.ey + 1).toFixed(1)}" rx="${(10 + 4 * air).toFixed(1)}" ry="${(2.6 + air).toFixed(1)}"
                                   fill="${k.shadow}" opacity="${(0.3 * (1 - 0.4 * air)).toFixed(2)}"/>` : '';
        const art = this.spadeArt({ dirt: Math.min(1, f * 1.3), load: loaded });
        let collar = '';
        if (pose.d > 0.5) {
            const L = -this.SPADE.shoulder;
            collar = this.digCollar(pose.ex, pose.ey, this.spadeHW(Math.min(pose.d / S, L)) * S + 3, pose.d);
        }
        return `<clipPath id="${id}"><rect x="-400" y="-2000" width="800" height="${(2000 + pose.ey).toFixed(1)}"/></clipPath>
            ${shadow}<g clip-path="url(#${id})"><g transform="${tr}">${art}</g></g>${collar}`;
    },

    // Валик вывороченной земли там, где штык входит в землю: он и прячет
    // ровный край обрезки. Чем глубже штык, тем выше валик.
    digCollar(x, y, w, depth) {
        const k = gdPal(), ink = gdInk(), S = gdSZ();
        const h = 3 + 4.2 * Math.min(1, depth / 14);
        w += 3;
        const P = [];
        for (let i = 0; i <= 8; i++) {
            const u = i / 8;
            P.push([-w - 3 + (2 * w + 6) * u, 1 - h * Math.sin(Math.PI * u) * (0.82 + 0.18 * Math.cos(u * 17))]);
        }
        const f = (p) => (x + p[0]).toFixed(1) + ' ' + (y + p[1]).toFixed(1);
        let d = 'M' + f(P[0]);
        for (let i = 1; i < P.length - 1; i++) d += ' Q' + f(P[i]) + ' ' + f([(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2]);
        d += ' L' + f(P[P.length - 1]) + ' Q' + f([0, 3.2]) + ' ' + f(P[0]) + 'Z';
        return `<path d="${d}" fill="url(#gdg-clod)" stroke="${gdMix(ink, k.soil[700], 0.35)}" stroke-width="${S.detail}"/>
            <circle cx="${(x - w * 0.72).toFixed(1)}" cy="${(y - h * 0.25).toFixed(1)}" r="1.3" fill="${k.soilDry}"/>
            <circle cx="${(x + w * 0.2).toFixed(1)}" cy="${(y - h * 0.95).toFixed(1)}" r="1" fill="${k.soilDry}" opacity="0.85"/>
            <circle cx="${(x + w * 0.85).toFixed(1)}" cy="${(y - h * 0.1).toFixed(1)}" r="1.1" fill="${k.soil[700]}"/>`;
    },

    // ---------- ЯМА И КУЧА ----------
    // Яма: вывороченная земля вокруг (светлее), неровный край, освещённая
    // дальняя стенка, тёмное ядро глубины, крошки по краю. Растёт не
    // равномерным раздуванием: ядро глубины появляется с середины работы, и
    // крошек вокруг становится больше — яма УГЛУБЛЯЕТСЯ.
    HOLE_Y: -9,             // от линии земли
    hole(frac) {
        const f = Math.max(0, Math.min(1, frac));
        if (f < 0.01) return '';
        const k = gdPal(), ink = gdInk(), S = gdSZ(), y = this.SOIL_Y + this.HOLE_Y;
        const rimX = 8 + 24 * f, rimY = 3 + 9 * f, pitX = 4 + 18 * f, pitY = 1.5 + 7 * f;
        const out = [`<g transform="translate(1.5 ${(y + 0.8).toFixed(1)})"><path d="${this.blob(rimX, rimY, 11, 0.12, 11)}" fill="url(#gdg-clod)" opacity="0.95"/></g>
            <g transform="translate(0 ${y})">
                <path d="${this.blob(pitX, pitY, 23, 0.1, 10)}" fill="${k.soilDeep}" stroke="${gdMix(ink, k.soil[700], 0.3)}" stroke-width="${S.detail}"/>
                <path d="M${(-pitX * 0.88).toFixed(1)} 0 A${(pitX * 0.95).toFixed(1)} ${(pitY * 0.95).toFixed(1)} 0 0 1 ${(pitX * 0.88).toFixed(1)} 0
                         A${(pitX * 0.86).toFixed(1)} ${(pitY * 0.6).toFixed(1)} 0 0 0 ${(-pitX * 0.88).toFixed(1)} 0 Z" fill="${k.soil[500]}" opacity="0.9"/>`];
        if (f > 0.25) {
            const q = (f - 0.25) / 0.75;
            out.push(`<ellipse cx="0.5" cy="${(pitY * 0.3).toFixed(1)}" rx="${(pitX * 0.5 * q).toFixed(1)}" ry="${(pitY * 0.34 * q).toFixed(1)}"
                               fill="${gdMix(k.soilDeep, ink, 0.45)}"/>`);
        }
        out.push('</g>');
        const rng = gdRng(57), n = Math.round(2 + 9 * f);
        for (let i = 0; i < 11; i++) {
            const a = rng() * Math.PI * 2, rr = 1.05 + rng() * 0.25, r = 0.9 + rng() * 1.3, c = rng();
            if (i >= n) continue;
            out.push(`<circle cx="${(Math.cos(a) * rimX * rr).toFixed(1)}" cy="${(y + Math.sin(a) * rimY * rr).toFixed(1)}" r="${r.toFixed(1)}"
                              fill="${c < 0.4 ? k.soilDry : c < 0.75 ? k.soil[500] : k.soil[700]}"/>`);
        }
        return out.join('');
    },

    // Куча — из комьев, а не растущий эллипс: каждый брошенный со штыка ком
    // ложится на своё место (HEAP), снизу вверх. Комья прибавляются в миг
    // приземления летящего кома (GardenDigFx.toss).
    HEAP: [[-15, 0, 6], [-5, 1.5, 6.5], [6, 0.5, 6], [16, 1.5, 5.2], [-10, -6, 5.4],
           [1, -6.8, 6], [11, -5.6, 5], [-4, -12, 5], [6, -11.6, 4.6], [1, -16.4, 4.2]],
    heap(x, y, n) {
        const k = gdPal(), ink = gdInk(), S = gdSZ(), H = this.HEAP;
        const m = Math.max(0, Math.min(H.length, Math.round(n)));
        if (!m) return '';
        // Под комьями — земляной холмик: без него комья лежали отдельными
        // шариками и куча читалась горкой картошки. Холмик растёт вместе с
        // числом комьев, комья сидят в нём наполовину.
        const g = m / H.length, rx = 9 + 15 * g, ry = 3 + 9 * g;
        const out = [`<ellipse cx="${(x + 3).toFixed(1)}" cy="${(y + 3.5).toFixed(1)}" rx="${(rx + 3).toFixed(1)}" ry="${(2.8 + 2.4 * g).toFixed(1)}" fill="${k.soilDeep}" opacity="0.4"/>
            <path d="M${(x - rx).toFixed(1)} ${(y + 2.5).toFixed(1)} Q${(x - rx * 0.55).toFixed(1)} ${(y - ry * 1.1).toFixed(1)} ${(x + 1).toFixed(1)} ${(y - ry).toFixed(1)}
                     Q${(x + rx * 0.6).toFixed(1)} ${(y - ry * 0.95).toFixed(1)} ${(x + rx).toFixed(1)} ${(y + 2.5).toFixed(1)} Q${x.toFixed(1)} ${(y + 4.5).toFixed(1)} ${(x - rx).toFixed(1)} ${(y + 2.5).toFixed(1)}Z"
                  fill="url(#gdg-clod)" stroke="${gdMix(ink, k.soil[700], 0.35)}" stroke-width="${S.detail}"/>`];
        for (let i = 0; i < m; i++) out.push(this.clod(x + H[i][0], y + H[i][1], H[i][2] * 0.9, i * 7 + 3, ink, k, S, i % 3 === 1));
        return out.join('');
    },

    // Ком земли: приплюснутый, с неровным краем (круглый читался
    // картофелиной), свет сверху-слева. dark — ком из глубины, сырой и
    // тёмный: разный тон комьев и делает кучу землёй.
    clod(x, y, r, seed, ink, k, S, dark) {
        k = k || gdPal(); ink = ink || gdInk(); S = S || gdSZ();
        return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
            <path d="${this.blob(r, r * 0.66, seed, 0.24, 8)}" fill="${dark ? k.soil[700] : 'url(#gdg-clod)'}" stroke="${gdMix(ink, k.soil[700], 0.35)}" stroke-width="${S.detail}"/>
            <path d="M${(-r * 0.55).toFixed(1)} ${(-r * 0.3).toFixed(1)} Q${(-r * 0.1).toFixed(1)} ${(-r * 0.62).toFixed(1)} ${(r * 0.35).toFixed(1)} ${(-r * 0.4).toFixed(1)}"
                  fill="none" stroke="${dark ? k.soil[500] : k.soilDry}" stroke-width="${(r * 0.22).toFixed(1)}" stroke-linecap="round" opacity="0.8"/>
        </g>`;
    },

    // Куда ляжет ком номер i (координаты грядки).
    heapSlot(i) {
        const H = this.HEAP[Math.max(0, Math.min(this.HEAP.length - 1, i))];
        return { x: this.BED_W / 2 * 0.46 + H[0], y: this.SOIL_Y - 4 + H[1] };
    }
});

// ---------- ЧАСТИЦЫ КОПАНИЯ ----------
// Крошки, пыль и летящий ком. Живут полсекунды в группе .gd-work-fx слоя
// работы (координаты сцены) и двигаются своим кадровым циклом: состояния он
// не трогает, только картинку (инвариант 1). Узлы создаются на событие и
// удаляются по окончании — постоянных узлов нет.
const GardenDigFx = {
    parts: [],
    raf: 0,
    NS: 'http://www.w3.org/2000/svg',

    layer() { return document.querySelector('#gd-work .gd-work-fx'); },

    make(tag, attrs, parent) {
        const el = document.createElementNS(this.NS, tag);
        for (const a in attrs) el.setAttribute(a, attrs[a]);
        (parent || this.layer()).appendChild(el);
        return el;
    },

    // Удар: штык вошёл. Веер крошек из среза вверх и в стороны, облачко
    // пыли, дрожь лопаты.
    thrust(bx, x, y, shakeEl) {
        const L = this.layer();
        if (!L) return;
        const k = gdPal(), now = performance.now();
        // Крошки — с тёмной каймой: без неё мелкие точки цвета земли на
        // земле не видны вовсе (первая проба). Двое-трое летят выше и дальше
        // остальных — веер неровный, как настоящий.
        const ink = gdMix(gdInk(), k.soil[700], 0.4);
        for (let i = 0; i < 11; i++) {
            const r = 1.3 + Math.random() * 1.7, c = Math.random(), big = i < 3;
            const el = this.make('circle', { r: r.toFixed(1), fill: c < 0.4 ? k.soilDry : c < 0.8 ? k.soil[300] : k.soil[500],
                stroke: ink, 'stroke-width': '0.6' }, L);
            this.parts.push({ el, kind: 'crumb', t0: now, life: 460 + Math.random() * 220,
                x0: bx + x + (Math.random() - 0.5) * 12, y0: y - 1,
                vx: (Math.random() - 0.5) * (big ? 0.34 : 0.24), vy: -((big ? 0.2 : 0.12) + Math.random() * 0.13), g: 0.0011,
                ground: y + 1 + Math.random() * 10 });
        }
        this.dust(bx + x, y, 4, 1.25);
        if (shakeEl) this.parts.push({ el: shakeEl, kind: 'shake', t0: now, life: 150 });
        this.loop();
    },

    // Облачко пыли: мягкие круги с радиальной заливкой расходятся и тают.
    dust(x, y, n, size) {
        const L = this.layer();
        if (!L) return;
        const now = performance.now();
        for (let i = 0; i < n; i++) {
            const el = this.make('circle', { r: (4 + Math.random() * 3) * size, fill: 'url(#gdg-soil-dust)', opacity: 0 }, L);
            this.parts.push({ el, kind: 'dust', t0: now + i * 25, life: 420 + Math.random() * 180,
                x0: x + (Math.random() - 0.5) * 14 * size, y0: y - 2, dx: (Math.random() - 0.5) * 18 * size, rise: 7 + Math.random() * 6 });
        }
    },

    // Бросок: ком слетает со штыка дугой и ложится на место в куче;
    // приземлившись — крошки, пыль и land() (куча прирастает).
    toss(bx, from, to, land) {
        const L = this.layer();
        if (!L) { if (land) land(); return; }
        const el = this.make('g', {}, L);
        el.innerHTML = GARDEN_ART.clod(0, 0, 7.2, 77, null, null, null) + GARDEN_ART.clod(3.5, -3, 3.6, 79, null, null, null, true);
        this.parts.push({ el, kind: 'clod', t0: performance.now(), life: 320,
            x0: bx + from.x, y0: from.y, x1: bx + to.x, y1: to.y, arc: 30 + Math.random() * 10,
            spin: (Math.random() < 0.5 ? -1 : 1) * (160 + Math.random() * 120), land, bx });
        this.loop();
    },

    // Уход лопаты по окончании копания: её же разметка уезжает вверх и
    // тает за четверть секунды.
    exit(bx, markup) {
        const L = this.layer();
        if (!L) return;
        const el = this.make('g', {}, L);
        el.innerHTML = markup;
        this.parts.push({ el, kind: 'exit', t0: performance.now(), life: 260, bx });
        this.loop();
    },

    loop() {
        if (this.raf) return;
        // Частица может родить другие прямо в своём кадре (ком упал —
        // крошки, какашка шлёпнулась — мухи). Первая версия делала
        // this.parts = this.parts.filter(...), и рождённое внутри filter
        // терялось: узлы оставались в слое неподвижными, мухи не взлетали.
        // Поэтому новорождённые копятся в чистом списке и дописываются после.
        const step = (now) => {
            this.raf = 0;
            const cur = this.parts;
            this.parts = [];
            const keep = cur.filter(p => this.tick(p, now));
            this.parts = keep.concat(this.parts);
            if (this.parts.length && !this.raf) this.raf = requestAnimationFrame(step);
        };
        this.raf = requestAnimationFrame(step);
    },

    // Один кадр частицы; false — частица кончилась.
    tick(p, now) {
        const t = now - p.t0;
        if (t < 0) return true;
        const q = Math.min(1, t / p.life);
        if (p.kind === 'crumb') {
            let x = p.x0 + p.vx * t, y = p.y0 + p.vy * t + 0.5 * p.g * t * t;
            if (y > p.ground) { y = p.ground; x = p.x0 + p.vx * (p.landT || (p.landT = t)); }
            p.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
            p.el.setAttribute('opacity', (q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4).toFixed(2));
        } else if (p.kind === 'dust') {
            const e = 1 - Math.pow(1 - q, 2);
            p.el.setAttribute('transform', `translate(${(p.x0 + p.dx * e).toFixed(1)} ${(p.y0 - p.rise * e).toFixed(1)}) scale(${(1 + 1.2 * e).toFixed(2)})`);
            p.el.setAttribute('opacity', Math.min(1, Math.min(1, q * 6) * Math.pow(1 - q, 1.2) * 1.2).toFixed(2));
        } else if (p.kind === 'clod') {
            const x = p.x0 + (p.x1 - p.x0) * q, y = p.y0 + (p.y1 - p.y0) * q - p.arc * 4 * q * (1 - q);
            p.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(p.spin * q).toFixed(0)})`);
            if (q >= 1) {
                const k = gdPal();
                for (let i = 0; i < 4; i++) {
                    const c = Math.random();
                    const el = this.make('circle', { r: (0.8 + Math.random() * 1.1).toFixed(1), fill: c < 0.5 ? k.soilDry : k.soil[500] });
                    this.parts.push({ el, kind: 'crumb', t0: now, life: 320 + Math.random() * 120, x0: p.x1 + (Math.random() - 0.5) * 6, y0: p.y1,
                        vx: (Math.random() - 0.5) * 0.16, vy: -(0.05 + Math.random() * 0.08), g: 0.0012, ground: p.y1 + 2 + Math.random() * 4 });
                }
                this.dust(p.x1, p.y1 + 2, 2, 0.7);
                if (p.land) p.land();
            }
        } else if (p.kind === 'exit') {
            const e = 1 - Math.pow(1 - q, 2);
            p.el.setAttribute('transform', `translate(${p.bx} ${(-26 * e).toFixed(1)})`);
            p.el.setAttribute('opacity', (1 - q).toFixed(2));
        } else if (p.kind === 'shake') {
            // Дрожь: затухающее качание на пару пикселей — удар отдался в
            // черенок.
            if (q >= 1) { p.el.removeAttribute('transform'); return false; }
            const a = 1.8 * (1 - q) * Math.sin(t / 14);
            p.el.setAttribute('transform', `translate(${a.toFixed(2)} ${(a * 0.4).toFixed(2)})`);
            return true;
        }
        if (q >= 1) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); return false; }
        return true;
    },

    clear() {
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = 0;
        // Дрожь, хлопок и подпрыгивание правят transform ЧУЖОГО узла (слоя
        // работы, растения) — его не удаляют, а только возвращают на место.
        this.parts.forEach(p => {
            if (p.kind === 'shake' || p.kind === 'press') { if (p.el) p.el.removeAttribute('transform'); }
            else if (p.kind === 'bounce') { const el = document.querySelector(p.sel); if (el) el.removeAttribute('transform'); }
            else if (p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el);
        });
        this.parts = [];
    }
};

if (typeof window !== 'undefined') window.GardenDigFx = GardenDigFx;
