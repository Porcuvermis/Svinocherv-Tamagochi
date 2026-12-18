// ================= ТЩЕСЛАВИЕ: ДОРОЖКА ПРЕМЬЕРЫ — РИСУНОК =================
// Вторая сцена тщеславия: ночь, город у горизонта, мокрая улица, красный
// ковёр от машины до камеры. Здесь только РИСУНОК; перспектива — в
// pride-art.js (одна формула на всю сцену), как он попадает на экран и
// движется — в pride-run-lit.js.
//
// ---------- ЧТО СТОИТ, А ЧТО ЕДЕТ ----------
// Неподвижное (задник) рисуется ОДИН раз и освещается видеокартой, как
// гримёрка (src/core/lit-gl.js, docs/materials.md): небо, город, улица,
// ковёр с позолоченной каймой. Неподвижным может быть только то, что ОДИНАКОВО
// вдоль движения: ковёр, бордюр, продольные швы — или что стоит у горизонта.
// Всё, у чего есть место вдоль дорожки (столбики, люди, лепестки, машина),
// едет и рисуется спрайтами поверх (pride-run-lit.js).
//
// ---------- СПРАЙТЫ ПОД СВЕТОМ ----------
// Машина (pride-run-car.js) и латунный столбик — тоже свет видеокарты, но не каждый кадр: один
// лист рисуется шейдером ОДИН раз при сборке, вырезается по силуэту (проход
// mask) и дальше ездит картинкой. Свет на них стоит, а блеск лака и латуни
// остаётся — дёшево, а выглядит дорого (CLAUDE.md, разд. 6).
//
// Толпа светом не считается: это фон, и нарисованного света ей хватает —
// контровой край от зарева и освещённая сторона к ковру.
const PRIDE_RUN = {
    W: 390,
    H: 844,
    // Задник: асфальт 0, ковёр на полтора выше, кайма и бордюр — выше ковра.
    K: (typeof Lit !== 'undefined') ? Lit.kit({ H0: 3, HMAX: 9, prefix: 'prn' }) : null,
    // Лист спрайтов (машина и столбик) — свой размах: кузов выпуклый.
    KS: (typeof Lit !== 'undefined') ? Lit.kit({ H0: 3, HMAX: 30, prefix: 'prs' }) : null,

    // Где ковёр ближе всего к горизонту и где лежит асфальт, которым
    // прячется ещё не раскатанный ковёр (pride-run-lit.js, крышка). Колонка
    // асфальта берётся ЗА бордюром: там ровно, без швов и без людей.
    CURB: 1.12,      // бордюр тротуара — в долях полуширины ковра
    WALK: 1.95,      // дальний край тротуара
    TRIM: 0.86,      // позолоченная кайма ковра

    rng(seed) {
        let s = (seed | 0) || 1;
        return () => { s = (s * 1664525 + 1013904223) & 0x7fffffff; return s / 0x7fffffff; };
    },
    // Смешение двух цветов палитры (дальние ряды толпы уходят в ночь).
    mix(a, b, t) {
        const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
        const x = p(a), y = p(b);
        return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
    },

    // Точка пола: lat — поперёк (в долях полуширины ковра, знак — сторона),
    // y — экранная строка. Прямая вдоль дорожки в перспективе — прямая, к
    // точке схода (CX, HORIZON), поэтому всё продольное строится по двум точкам.
    at(lat, y) {
        const A = PRIDE_ART;
        return A.CX + lat * A.HALF0 * (y - A.HORIZON) / (A.GROUND - A.HORIZON);
    },
    // Клин вдоль дорожки между двумя поперечными долями — от строки y0 до y1.
    wedge(a, b, y0, y1) {
        const f = this.K.f;
        return `${f(this.at(a, y0))},${f(y0)} ${f(this.at(b, y0))},${f(y0)} ${f(this.at(b, y1))},${f(y1)} ${f(this.at(a, y1))},${f(y1)}`;
    },

    // ---------- СБОРКА ----------
    svg(pass, parts) {
        const K = this.K;
        K.pass = pass; K._gid = 0;
        const P = parts || ['sky', 'ground'];
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.W} ${this.H}">` +
               this.defs() + K.passStyle(pass) + P.map(p => this[p]()).join('') + '</svg>';
    },

    litOptions(scale) {
        const A = PRIDE_ART;
        return {
            W: this.W, H: this.H, scale: scale || 2,
            H0: this.K.H0, HMAX: this.K.HMAX,
            svg: (pass) => this.svg(pass),
            // Свет — из-за спины зрителя и сверху: там вход в кинотеатр, на
            // него и идёт звезда. Тёплый, как софиты над входом.
            light: [-0.32, -0.62, 0.72],
            key: 0.96, keyRgb: [1.0, 0.93, 0.86], amb: 0.56,
            shadow: 0.45, depthK: 0.15, vignette: 0, ao: 0.3, relief: 5,
            // Две лампы над тротуарами у горизонта — тёплые отсветы на
            // мокром асфальте и кайме дальнего ковра.
            lights: [
                { x: A.CX - 120, y: A.HORIZON + 40, z: 30, r: 120, rgb: [0.22, 0.14, 0.1] },
                { x: A.CX + 120, y: A.HORIZON + 40, z: 30, r: 120, rgb: [0.22, 0.14, 0.1] }
            ]
        };
    },

    // Градиенты: туман и зарево — это цвет воздуха, а не свет, поэтому они
    // остаются и в проходе albedo (шейдер тумана не считает).
    defs() {
        const C = PALETTE.redCarpet, A = PRIDE_ART, HZ = A.HORIZON;
        return `<defs>
            <linearGradient id="prn-sky" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${C.sky[900]}"/><stop offset="0.55" stop-color="${C.sky[700]}"/>
                <stop offset="0.86" stop-color="${C.sky[500]}"/><stop offset="1" stop-color="${C.sky[300]}"/></linearGradient>
            <radialGradient id="prn-city" cx="${A.CX}" cy="${HZ}" r="260" gradientUnits="userSpaceOnUse"
                            gradientTransform="translate(0 ${HZ}) scale(1 0.42) translate(0 ${-HZ})">
                <stop offset="0" stop-color="${C.sky[100]}" stop-opacity="0.7"/>
                <stop offset="0.4" stop-color="${C.sky[300]}" stop-opacity="0.32"/>
                <stop offset="1" stop-color="${C.sky[300]}" stop-opacity="0"/></radialGradient>
            <linearGradient id="prn-street" x1="0" y1="${HZ}" x2="0" y2="${this.H}" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${C.asphalt[900]}"/><stop offset="0.45" stop-color="${C.asphalt[700]}"/>
                <stop offset="1" stop-color="${C.asphalt[500]}"/></linearGradient>
            <linearGradient id="prn-walk" x1="0" y1="${HZ}" x2="0" y2="${this.H}" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${C.asphalt[700]}"/><stop offset="1" stop-color="${C.asphalt[300]}"/></linearGradient>
            <linearGradient id="prn-carpet" x1="0" y1="${A.y(A.Z_FAR)}" x2="0" y2="${this.H}" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${C.carpetDeep}"/><stop offset="0.3" stop-color="${C.carpet[700]}"/>
                <stop offset="1" stop-color="${C.carpet[500]}"/></linearGradient>
            <linearGradient id="prn-haze" x1="0" y1="${HZ}" x2="0" y2="${HZ + 190}" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${C.sky[500]}" stop-opacity="0.7"/>
                <stop offset="0.35" stop-color="${C.sky[500]}" stop-opacity="0.2"/>
                <stop offset="1" stop-color="${C.sky[500]}" stop-opacity="0"/></linearGradient>
            <radialGradient id="prn-vp" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stop-color="${C.glow[300]}" stop-opacity="0.55"/>
                <stop offset="0.5" stop-color="${C.glow[500]}" stop-opacity="0.2"/>
                <stop offset="1" stop-color="${C.glow[500]}" stop-opacity="0"/></radialGradient>
            <linearGradient id="prn-wet" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="${C.window[500]}" stop-opacity="0.32"/>
                <stop offset="1" stop-color="${C.window[500]}" stop-opacity="0"/></linearGradient>
        </defs>`;
    },

    // ================= НЕБО И ГОРОД =================
    // Видимая полоса неба — между шапкой окна и горизонтом. Город низкий
    // посередине: там точка схода, туда уезжает машина, и зарево за ней —
    // самое светлое место кадра над ковром.
    sky() {
        const K = this.K, C = PALETTE.redCarpet, A = PRIDE_ART, W = this.W, HZ = A.HORIZON, f = K.f;
        const rnd = this.rng(41);
        let s = `<rect x="0" y="0" width="${W}" height="${HZ + 2}" fill="url(#prn-sky)"/>`;
        let stars = '';
        for (let i = 0; i < 46; i++) {
            const x = rnd() * W, y = 8 + rnd() * (HZ - 80), r = 0.45 + rnd() * 0.8;
            stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${C.window[300]}" opacity="${f(0.25 + rnd() * 0.6)}"/>`;
        }
        s += `<g class="nh">${stars}</g>`;
        s += `<rect class="air" x="0" y="${HZ - 130}" width="${W}" height="${132}" fill="url(#prn-city)"/>`;
        s += this.skyline(rnd);
        s += this.palm(40, HZ + 2, 74, 0.2) + this.palm(64, HZ + 2, 54, -0.12) +
             this.palm(350, HZ + 2, 78, -0.22) + this.palm(327, HZ + 2, 50, 0.1);
        return K.T(0, 'night', s);
    },

    // Два плана домов. Дальний — светлее (дымка), ближний — темнее; окна
    // тёплые, редкие холодные (телевизор). Две башни с красными огнями —
    // единственные высокие точки, по краям, чтобы середина оставалась открытой.
    skyline(rnd) {
        const C = PALETTE.redCarpet, A = PRIDE_ART, HZ = A.HORIZON, f = this.K.f;
        const layer = (tone, hMin, hMax, wMin, wMax, center, lit, dim) => {
            let out = '', win = '';
            for (let x = -8; x < this.W + 8;) {
                const w = wMin + rnd() * (wMax - wMin);
                const mid = Math.abs(x + w / 2 - A.CX);
                let h = hMin + rnd() * (hMax - hMin);
                if (mid < 62) h = Math.min(h, center);
                else if (mid < 95) h = Math.min(h, center + (hMax - center) * (mid - 62) / 33);
                const top = HZ - h;
                // Крыша — ровная или уступом: одна линия крыш читается забором.
                const step = rnd() < 0.35 ? Math.min(10, h * 0.2) : 0;
                out += step
                    ? `<path d="M${f(x)} ${HZ + 1} V${f(top + step)} H${f(x + w * 0.3)} V${f(top)} H${f(x + w * 0.75)} V${f(top + step)} H${f(x + w)} V${HZ + 1} Z" fill="${tone}"/>`
                    : `<rect x="${f(x)}" y="${f(top)}" width="${f(w + 0.6)}" height="${f(h + 1)}" fill="${tone}"/>`;
                for (let wy = top + 4 + step; wy < HZ - 4; wy += 5.6) {
                    for (let wx = x + 2.5; wx < x + w - 3; wx += 4.4) {
                        if (rnd() > lit) continue;
                        const c = rnd() < 0.18 ? C.window.cool : (rnd() < 0.5 ? C.window[500] : C.window[300]);
                        win += `<rect x="${f(wx)}" y="${f(wy)}" width="1.7" height="2.3" fill="${c}" opacity="${f(dim * (0.6 + rnd() * 0.4))}"/>`;
                    }
                }
                x += w + (rnd() < 0.2 ? 3 + rnd() * 6 : 0);
            }
            return out + `<g class="nh">${win}</g>`;
        };
        // Башни дальнего плана — по краям, с антенной и красным огнём.
        const tower = (x, w, h) => {
            const top = HZ - h;
            return `<path d="M${x} ${HZ} V${top + 8} H${x + w * 0.18} V${top} H${x + w * 0.82} V${top + 8} H${x + w} V${HZ} Z" fill="${C.skyline[300]}"/>` +
                `<rect x="${f(x + w / 2 - 0.6)}" y="${top - 16}" width="1.2" height="16" fill="${C.skyline[300]}"/>` +
                `<circle class="nh" cx="${f(x + w / 2)}" cy="${top - 16}" r="1.5" fill="${C.window.red}"/>`;
        };
        let s = tower(96, 22, 96) + tower(282, 26, 86);
        s += layer(C.skyline[300], 26, 64, 16, 32, 22, 0.18, 0.5);
        s += layer(C.skyline[500], 10, 36, 13, 28, 12, 0.3, 0.85);
        // Водонапорная бочка на крыше — примета города, где снимают кино.
        const wx = 236, wy = HZ - 30;
        s += `<g fill="${C.skyline[500]}"><rect x="${wx}" y="${wy - 16}" width="14" height="11" rx="2"/>` +
             `<path d="M${wx - 1} ${wy - 16} L${wx + 7} ${wy - 22} L${wx + 15} ${wy - 16} Z"/>` +
             `<rect x="${wx + 1}" y="${wy - 5}" width="1.2" height="8"/><rect x="${wx + 11.8}" y="${wy - 5}" width="1.2" height="8"/></g>`;
        return s;
    },

    // Пальма-силуэт: изогнутый ствол и веер листьев. lean — куда клонится.
    palm(x, base, h, lean) {
        const C = PALETTE.redCarpet, f = this.K.f;
        const tx = x + lean * h, ty = base - h;
        const trunk = `M${f(x - 2.6)} ${base} Q${f(x + lean * h * 0.3 - 2)} ${f(base - h * 0.55)} ${f(tx - 1.2)} ${f(ty)}` +
            ` L${f(tx + 1.2)} ${f(ty)} Q${f(x + lean * h * 0.3 + 2)} ${f(base - h * 0.55)} ${f(x + 2.6)} ${base} Z`;
        let fronds = '';
        const n = 8;
        for (let i = 0; i < n; i++) {
            const a = -Math.PI * (0.06 + 0.88 * i / (n - 1));
            const len = h * (0.34 + 0.08 * Math.sin(i * 1.7));
            const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.62 + len * 0.42;
            const mx = tx + Math.cos(a) * len * 0.55, my = ty + Math.sin(a) * len * 0.7 - 2;
            fronds += `<path d="M${f(tx)} ${f(ty)} Q${f(mx)} ${f(my - 3)} ${f(ex)} ${f(ey)} Q${f(mx)} ${f(my + 2)} ${f(tx)} ${f(ty + 1.5)} Z"/>`;
        }
        return `<g fill="${C.skyline[900]}"><path d="${trunk}"/>${fronds}<circle cx="${f(tx)}" cy="${f(ty)}" r="2.6"/></g>`;
    },

    // ================= УЛИЦА И КОВЁР =================
    // Всё продольное: швы и бордюры сходятся в точку схода. Поперечного здесь
    // нет ничего — поперечное обязано ехать, а задник стоит.
    ground() {
        const K = this.K, C = PALETTE.redCarpet, D = PALETTE.dressing, A = PRIDE_ART, W = this.W, H = this.H;
        const HZ = A.HORIZON, f = K.f;
        const yE = A.y(A.Z_FAR);                         // дальний конец ковра
        let s = '';
        // Мостовая улицы и тротуары по обе стороны ковра.
        s += K.T(0, 'asphalt', `<rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#prn-street)"/>`);
        let walk = '';
        [-1, 1].forEach(sd => {
            walk += `<polygon points="${this.wedge(sd * this.CURB, sd * this.WALK, HZ, H)}" fill="url(#prn-walk)"/>`;
        });
        s += K.T(0.4, 'asphalt', walk);
        // Бордюр — светлая кромка тротуара, чуть выше его.
        let curb = '';
        [-1, 1].forEach(sd => {
            curb += `<polygon points="${this.wedge(sd * this.CURB, sd * (this.CURB + 0.045), HZ, H)}" fill="${C.asphalt[300]}"/>`;
        });
        s += K.T(1.2, 'asphalt', curb);
        // Продольные швы плит тротуара — щелью.
        let seams = '';
        [1.38, 1.66].forEach(k => [-1, 1].forEach(sd => {
            seams += `<path d="M${f(this.at(sd * k, H))} ${H} L${A.CX} ${HZ}"/>`;
        }));
        s += `<g class="pit" fill="none" stroke="${C.asphalt[900]}" stroke-width="${STROKE.detail}" opacity="0.7">${seams}</g>`;
        // Мокрые отсветы города на дальней мостовой — вертикальные мазки за
        // тротуарами (середину не трогаем: там асфальт берётся для крышки ковра).
        let wet = '';
        [26, 58, 330, 362].forEach((x, i) => {
            wet += `<rect x="${x - 3}" y="${HZ}" width="${6 + i % 2 * 3}" height="${48 + i * 6}" fill="url(#prn-wet)"/>`;
        });
        s += `<g class="air">${wet}</g>`;

        // ---------- КОВЁР ----------
        // От камеры до дальнего конца. Сколько его раскатано на самом деле,
        // решает машина: остальное прячет крышка (pride-run-lit.js).
        s += K.T(1.6, 'velvet', `<polygon points="${this.wedge(-1, 1, yE, H)}" fill="url(#prn-carpet)"/>`);
        // Ворс бархата — продольные пряди в полтона: ровная заливка читалась
        // пластиком, а не тканью.
        let pile = '';
        for (let k = -0.8; k <= 0.81; k += 0.065) {
            const tone = Math.round(k * 100) % 2 ? C.carpet[300] : C.carpetDeep;
            pile += `<path d="M${f(this.at(k, H))} ${H} L${f(this.at(k, yE))} ${f(yE)}" stroke="${tone}"/>`;
        }
        s += `<g class="nh" fill="none" stroke-width="1.4" opacity="0.13">${pile}</g>`;
        // Тёмная окантовка у края и позолоченная кайма — продольные клинья.
        let band = '', trim = '';
        [-1, 1].forEach(sd => {
            band += `<polygon points="${this.wedge(sd * 0.905, sd * 1.0, yE, H)}" fill="${C.carpet[700]}"/>`;
            trim += `<polygon points="${this.wedge(sd * (this.TRIM - 0.012), sd * (this.TRIM + 0.012), yE, H)}" fill="${D.brass[500]}"/>`;
        });
        s += K.T(1.6, 'velvet', band);
        s += K.T(2.6, 'gilt', trim + `<g class="hl">${[-1, 1].map(sd =>
            `<polygon points="${this.wedge(sd * (this.TRIM - 0.004), sd * (this.TRIM + 0.004), yE, H)}" fill="${D.brass[100]}" opacity="0.6"/>`).join('')}</g>`);
        // Торец ковра у горизонта — край в полтона темнее.
        s += K.T(1.6, 'velvet', `<rect x="${f(this.at(-1, yE))}" y="${f(yE)}" width="${f(this.at(1, yE) - this.at(-1, yE))}" height="1.2" fill="${C.carpetDeep}"/>`);

        // Дымка у горизонта: улица уходит в ночь, а не обрывается линией.
        s += `<rect class="air" x="0" y="${HZ}" width="${W}" height="190" fill="url(#prn-haze)"/>`;
        // Тёплое зарево в точке схода: туда уходит ковёр и машина, там вход
        // в кинотеатр. Без него дальний конец дорожки — ровная лиловая полоса.
        s += `<ellipse class="air" cx="${this.W / 2}" cy="${HZ + 4}" rx="130" ry="34" fill="url(#prn-vp)"/>`;
        return s;
    },

    // ================= ЛИСТ СПРАЙТОВ ПОД СВЕТОМ =================
    // Машина и столбик рисуются в местных единицах человека из толпы (1000 —
    // его рост, ноги в нуле), как и прежде: масштаб на экране один на всё,
    // что стоит на дорожке (PRIDE_ART.CROWD_H · s(z) / 1000).
    // Машина на листе в половину масштаба (CAR_K): она дальше столбика и
    // к камере не подходит, а лимузин в полный масштаб не влез бы в лист.
    SHEET: { W: 2600, H: 1300, carX: 1560, postX: 2440, ground: 1190 },
    POST_TOP: 515,      // где на столбике крепится канат (над землёй)
    POST_H: 600,

    // post — вид столбика по ступени ковра (carpetLook): столбик живёт в
    // одном листе с машиной, поэтому лист пересобирается и от него.
    sheetSvg(pass, level, post) {
        const K = this.KS, S = this.SHEET;
        K.pass = pass; K._gid = 0;
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S.W} ${S.H}">` + K.passStyle(pass) +
            `<g transform="translate(${S.carX} ${S.ground}) scale(${this.CAR_K})">${this.car(level)}</g>` +
            `<g transform="translate(${S.postX} ${S.ground})">${this.post(post)}</g></svg>`;
    },

    sheetOptions(level, scale, post) {
        const S = this.SHEET;
        return {
            W: S.W, H: S.H, scale,
            H0: this.KS.H0, HMAX: this.KS.HMAX,
            svg: (pass) => this.sheetSvg(pass, level, post),
            light: [-0.4, -0.6, 0.7],
            key: 1.0, keyRgb: [1.0, 0.94, 0.88], amb: 0.5,
            shadow: 0.5, depthK: 0.1, vignette: 0, ao: 0.45, relief: 9,
            // Отсвет зарева сверху-сзади: холодная кромка по крыше.
            lights: [{ x: S.carX, y: S.ground - 700, z: 200, r: 900, rgb: [0.12, 0.08, 0.14] }]
        };
    },

    // Габарит спрайтов на листе — в его единицах, якорь — точка на земле;
    // k — во сколько раз спрайт мельче своих местных единиц.
    sprites(level) {
        const S = this.SHEET, c = this.carDims(level), k = this.CAR_K;
        return {
            car: { x: S.carX + (c.x0 - 60) * k, y: S.ground - 1200 * k, w: (c.x1 - c.x0 + 120) * k, h: 1400 * k, ax: S.carX, ay: S.ground, k,
                   head: c.head, tail: c.tail, amber: c.amber, x0: c.x0, x1: c.x1 },
            // Сверху запас под корону (post(crown)).
            post: { x: S.postX - 130, y: S.ground - this.POST_H - 90, w: 260, h: this.POST_H + 130, ax: S.postX, ay: S.ground, k: 1 }
        };
    },

    // Машина — продолжение pride-run-car.js (вид сбоку, кузова, ракурс).

    // ---------- СТОЛБИК ОГРАЖДЕНИЯ ----------
    // Вид — по ступени ковра (carpetLook().post):
    //   cheap — стойка из серой стали на резиновой подошве, плоская крышка;
    //   chrome — та же фигура, что латунная, но хром;
    //   brass — полированная латунь: тяжёлое основание, шест, шар;
    //   crown — латунь и корона на шаре; gold — всё золото и корона.
    // Канаты между столбиками кладёт кадр (pride-run-lit.js), металл — здесь.
    post(style) {
        style = style || 'brass';
        const K = this.KS, D = PALETTE.dressing, P = PALETTE, C = PALETTE.redCarpet, U = 7;
        const ln = (STROKE.structure * U).toFixed(1);
        const top = -this.POST_H;
        let s = '';
        if (style === 'cheap') {
            // Подошва — плоский резиновый блин, шест тоньше, вместо шара
            // заглушка: «стойка из прокатного пункта», а не дорожка звезды.
            const St = C.shabby.steel;
            s += K.T(4, 'rubber',
                `<ellipse cx="0" cy="-14" rx="96" ry="26" fill="${C.shabby.sole}" stroke="${P.ink}" stroke-width="${ln}"/>` +
                K.domeH(0, -14, 96, 3, 26));
            s += K.T(8, 'chrome',
                `<rect x="-15" y="${top + 50}" width="30" height="${-top - 64}" fill="${St[500]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
                K.cylH(-15, top + 50, 30, -top - 64, 8, 5));
            s += K.T(10, 'plastic',
                `<rect x="-24" y="${top + 34}" width="48" height="24" rx="5" fill="${St[700]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
                K.cylH(-24, top + 34, 48, 24, 10, 4, { rx: 5 }));
            return s;
        }
        const gold = style === 'gold', chrome = style === 'chrome';
        const G = C.gold;
        // Тона металла: 700 — подошва, 500 — тело, 300 — шар.
        const M = gold ? { 700: G[700], 500: G[500], 300: G[500] }
            : chrome ? { 700: C.shabby.steel[500], 500: C.car.chrome, 300: C.car.chrome }
            : { 700: D.brass[700], 500: D.brass[500], 300: D.brass[500] };
        const mat = chrome ? 'chrome' : 'gilt';
        s += K.T(6, mat,
            `<ellipse cx="0" cy="-22" rx="112" ry="34" fill="${M[700]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
            K.domeH(0, -22, 112, 5, 34) +
            `<path d="M-64 -34 Q-40 -86 -22 -96 H22 Q40 -86 64 -34 Z" fill="${M[500]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
            K.cylH(-64, -96, 128, 62, 7, 6));
        s += K.T(9, mat,
            `<rect x="-22" y="${top + 60}" width="44" height="${-top - 150}" fill="${M[500]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
            K.cylH(-22, top + 60, 44, -top - 150, 9, 7));
        s += K.T(11, mat,
            `<rect x="-36" y="${top + 54}" width="72" height="30" rx="8" fill="${M[500]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
            K.cylH(-36, top + 54, 72, 30, 11, 6, { rx: 8 }));
        s += K.T(12, mat,
            `<circle cx="0" cy="${top + 22}" r="40" fill="${M[300]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
            K.domeH(0, top + 22, 40, 12));
        if (style === 'crown' || gold) {
            // Корона на шаре. Три зубца с жемчужинами: силуэт короны
            // узнаётся и на столбике в палец ростом, а мельче зубцов глаз
            // на бегу не разберёт.
            const y0 = top - 6;
            s += K.T(14, 'gilt',
                `<path d="M-38 ${y0} L-44 ${y0 - 52} L-20 ${y0 - 26} L0 ${y0 - 62} L20 ${y0 - 26} L44 ${y0 - 52} L38 ${y0} Z" fill="${G[500]}" stroke="${P.ink}" stroke-width="${ln}" stroke-linejoin="round"/>` +
                `<rect x="-38" y="${y0 - 12}" width="76" height="12" rx="3" fill="${G[700]}"/>` +
                // Объём — только обручу: фаска прямоугольником вылезла бы
                // в высотах между зубцами, где короны нет.
                K.cylH(-38, y0 - 12, 76, 12, 14, 5));
            s += K.T(16, 'gilt', [[-44, y0 - 52], [0, y0 - 62], [44, y0 - 52]].map(([x, y]) =>
                `<circle cx="${x}" cy="${y}" r="8" fill="${G[300]}" stroke="${P.ink}" stroke-width="${ln}"/>` + K.domeH(x, y, 8, 16)).join(''));
        }
        return s;
    },

    // ---------- КОВЁР ПО СТУПЕНЯМ ----------
    // Покупка ковра (дольше живут зоны) видна на самой дорожке. Как у машины,
    // начало — бедность: две первые ступени хуже нарядного ковра задника
    // (пыль, проплешины, пятна, скотч, стойки из проката, пластиковая цепь,
    // потом простой шнур), нарядный бархат с латунью — третья ступень
    // (решение игрока), дальше — золото. Всё, кроме столбика, — кадром
    // поверх задника (pride-run-lit.js); столбик — в листе спрайтов.
    //
    //   0 — пыль, проплешины, пятна, скотч; стойки, пластиковая цепь;
    //   1 — пыли и пятен меньше, хромовые столбики, шнур, первые лепестки;
    //   2 — бархат, латунь, золотая кайма задника (как рисует задник);
    //   3 — золотой галун у кромки, золотая нить в канате;
    //   4 — второй галун, золотые лепестки;
    //   5 — короны на столбиках, канат золотой целиком;
    //   6 — столбики золотые, огни вдоль ковра, кисти на канатах.
    carpetLook(level) {
        const l = Math.max(0, Math.min(6, level | 0));
        return {
            level: l,
            petals: [0, 8, 26, 38, 50, 62, 74][l],      // из PRIDE_VIEW.PETALS_MAX
            wear: [1, 0.35, 0, 0, 0, 0, 0][l],          // доля пятен и заплат
            dust: [0.34, 0.17, 0, 0, 0, 0, 0][l],       // пыльная вуаль по ковру
            plainEdge: l < 2,                           // золотой каймы ещё нет
            post: ['cheap', 'chrome', 'brass', 'brass', 'brass', 'crown', 'gold'][l],
            rope: l === 0 ? 'chain' : l === 1 ? 'cord' : l >= 5 ? 'gold' : 'velvet',
            ropeW: [0.62, 0.55, 1, 1.1, 1.2, 1.32, 1.45][l],
            thread: l >= 3,
            galloon: l >= 4 ? 2 : l >= 3 ? 1 : 0,
            goldPetals: l >= 4,
            lights: l >= 6,
            tassels: l >= 6
        };
    },

    // Износ ковра — четыре наклейки, лежат как лепестки: 0 проплешина,
    // 1 пятно, 2 скотч крест-накрест, 3 заплата со стежками.
    wear(i) {
        const W = PALETTE.redCarpet.shabby;
        switch (i % 4) {
            case 0: return `<path d="M-34 2 Q-30 -16 -8 -18 Q14 -22 30 -8 Q38 6 22 14 Q-2 22 -22 16 Q-36 12 -34 2 Z" fill="${W.bald}" opacity="0.85"/>` +
                `<path d="M-20 0 Q-6 -8 10 -4 M-12 8 Q4 2 20 6" fill="none" stroke="${W.baldHi}" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>`;
            case 1: return `<path d="M-26 0 Q-24 -14 -4 -15 Q18 -16 26 -4 Q30 10 12 14 Q-6 18 -18 12 Q-30 8 -26 0 Z" fill="${W.stain}" opacity="0.55"/>` +
                `<circle cx="30" cy="-12" r="4" fill="${W.stain}" opacity="0.5"/><circle cx="-31" cy="12" r="3" fill="${W.stain}" opacity="0.5"/>`;
            case 2: return `<g transform="rotate(24)"><rect x="-34" y="-7" width="68" height="14" fill="${W.tape}"/>` +
                `<path d="M-34 -7 l3 3 l-3 3 l3 3 l-3 2 M34 -7 l-3 3 l3 3 l-3 3 l3 2" fill="none" stroke="${W.tapeLo}" stroke-width="1.6"/></g>` +
                `<g transform="rotate(-28)"><rect x="-30" y="-7" width="60" height="14" fill="${W.tape}"/>` +
                `<path d="M-30 -7 H30" stroke="${W.tapeLo}" stroke-width="1.4"/></g>`;
            default: return `<rect x="-26" y="-17" width="52" height="34" rx="3" fill="${W.patch}" transform="rotate(-7)"/>` +
                `<rect x="-22" y="-13" width="44" height="26" rx="2" fill="none" stroke="${W.stitch}" stroke-width="1.8" stroke-dasharray="4 4" transform="rotate(-7)"/>`;
        }
    },

    // Толпа — продолжение pride-run-crowd.js (box, cluster, person).

    // Лепесток на ковре: три формы, светлые — красное на красном не видно.
    // i = 3 — золотой (ступени ковра от третьей): форма первой, цвет металла.
    petal(i) {
        const C = PALETTE.redCarpet;
        const fill = i === 3 ? C.gold[300] : [C.petal.ivory, C.petal.blush, C.petal.ivory][i % 3];
        const lo = i === 3 ? C.gold[700] : [C.petal.ivoryLo, C.petal.blushLo, C.petal.ivoryLo][i % 3];
        const d = ['M-20 0 Q-16 -16 0 -14 Q18 -12 20 0 Q14 14 0 13 Q-16 12 -20 0 Z',
                   'M-22 2 Q-10 -18 10 -12 Q24 -4 18 8 Q6 16 -22 2 Z',
                   'M-16 -6 Q0 -18 16 -6 Q12 12 0 14 Q-12 12 -16 -6 Z'][i % 3];
        return `<path d="${d}" fill="${fill}"/><path d="M-10 4 Q0 -2 12 2" fill="none" stroke="${lo}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
};

if (typeof window !== 'undefined') window.PRIDE_RUN = PRIDE_RUN;
