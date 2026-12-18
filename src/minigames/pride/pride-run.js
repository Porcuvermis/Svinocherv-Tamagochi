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
// Машина и латунный столбик — тоже свет видеокарты, но не каждый кадр: один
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
    SHEET: { W: 2000, H: 1260, carX: 820, postX: 1830, ground: 1180 },
    POST_TOP: 515,      // где на столбике крепится канат (над землёй)
    POST_H: 600,

    sheetSvg(pass, level) {
        const K = this.KS, S = this.SHEET;
        K.pass = pass; K._gid = 0;
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S.W} ${S.H}">` + K.passStyle(pass) +
            `<g transform="translate(${S.carX} ${S.ground})">${this.car(level)}</g>` +
            `<g transform="translate(${S.postX} ${S.ground})">${this.post()}</g></svg>`;
    },

    sheetOptions(level, scale) {
        const S = this.SHEET;
        return {
            W: S.W, H: S.H, scale,
            H0: this.KS.H0, HMAX: this.KS.HMAX,
            svg: (pass) => this.sheetSvg(pass, level),
            light: [-0.4, -0.6, 0.7],
            key: 1.0, keyRgb: [1.0, 0.94, 0.88], amb: 0.5,
            shadow: 0.5, depthK: 0.1, vignette: 0, ao: 0.45, relief: 9,
            // Отсвет зарева сверху-сзади: холодная кромка по крыше.
            lights: [{ x: S.carX, y: S.ground - 1100, z: 200, r: 700, rgb: [0.12, 0.08, 0.14] }]
        };
    },

    // Габарит спрайтов на листе — в его единицах, якорь — точка на земле.
    sprites(level) {
        const S = this.SHEET, c = this.carDims(level);
        const half = c.w / 2 + c.door + 40;
        return {
            car: { x: S.carX - half, y: S.ground - c.h - 60, w: half * 2, h: c.h + 100, ax: S.carX, ay: S.ground, lamps: c.lamps },
            post: { x: S.postX - 130, y: S.ground - this.POST_H - 20, w: 260, h: this.POST_H + 60, ax: S.postX, ay: S.ground }
        };
    },

    // ---------- МАШИНА (вид сзади) ----------
    // Четыре ступени покупки — четыре кузова, и различаются они тем, что видно
    // сзади: шириной, посадкой, фонарями, хромом. Ржавое корыто узкое и
    // высокое, лимузин широкий, низкий и весь в хроме.
    // Ступень покупки → кузов: ступеней у машины может быть больше, чем
    // кузовов; верхние ступени ездят на лимузине.
    carBody(level) { return Math.max(0, Math.min(3, level | 0)); },

    carDims(level) {
        const l = Math.max(0, Math.min(3, level | 0));
        const w = [860, 930, 1010, 1080][l], h = [820, 760, 610, 690][l];
        const belt = h * [0.5, 0.52, 0.56, 0.54][l];
        const lampY = -belt + 24, lampH = [70, 64, 60, 44][l];
        const lamps = [-1, 1].map(sd => ({ x: sd * (w / 2 - 92), y: lampY + lampH / 2 }));
        return { l, w, h, belt, lampY, lampH, door: 300, lamps };
    },

    car(level) {
        const K = this.KS, C = PALETTE.redCarpet, P = PALETTE, f = K.f;
        const c = this.carDims(level), l = c.l, w = c.w, h = c.h, hw = w / 2, belt = c.belt;
        const body = C.car.body[l];
        const paint = l === 0 ? 'paint' : 'carpaint';
        const U = 7;                                        // толщина линий в местных единицах
        const line = (k) => (STROKE[k] * U).toFixed(1);
        const tw = l === 2 ? 170 : 132;
        let s = '';
        // Колёса — по бокам под кузовом.
        [-1, 1].forEach(sd => {
            const x = sd * (hw - tw / 2 - 14) - tw / 2;
            s += K.T(5, 'rubber', `<rect x="${f(x)}" y="-240" width="${tw}" height="240" rx="44" fill="${C.car.tyre}"/>` +
                K.cylH(x, -240, tw, 240, 5, 7, { rx: 44 }) +
                `<rect class="nh" x="${f(x + 18)}" y="-226" width="${tw - 36}" height="10" rx="5" fill="${C.car.glass}" opacity="0.5"/>`);
        });
        // Днище между колёсами — тень.
        s += K.T(2, 'rubber', `<rect x="${-hw + 60}" y="-150" width="${w - 120}" height="110" fill="${C.car.inner}"/>`);

        // ---------- ОТКРЫТАЯ ДВЕРЬ ----------
        // Слева, створкой к нам: видна внутренняя обивка и рамка стекла. Она и
        // объясняет, откуда червь взялся.
        const dx0 = -hw + 20, dx1 = -hw - c.door, dTop0 = -h * 0.86, dTop1 = -h * 0.98, dBot0 = -170, dBot1 = -120;
        s += K.T(9, paint,
            `<path d="M${dx0} ${f(dTop0)} L${dx1} ${f(dTop1)} L${dx1} ${dBot1} L${dx0} ${dBot0} Z" fill="${body[700]}"
                   stroke="${P.ink}" stroke-width="${line('contour')}" stroke-linejoin="round"/>`);
        s += K.T(10, 'plastic',
            `<path d="M${dx0 - 26} ${f(dTop0 * 0.62)} L${dx1 + 26} ${f(dTop1 * 0.64)} L${dx1 + 26} ${dBot1 - 30} L${dx0 - 26} ${dBot0 - 26} Z" fill="${C.car.inner}"/>` +
            `<path class="nh" d="M${dx0 - 60} ${f(dTop0 * 0.4)} L${dx1 + 60} ${f(dTop1 * 0.42)}" stroke="${body[300]}" stroke-width="${line('structure')}" opacity="0.6" fill="none"/>`);
        s += K.T(8, 'glass',
            `<path d="M${dx0 - 30} ${f(dTop0 + 26)} L${dx1 + 30} ${f(dTop1 + 30)} L${dx1 + 30} ${f(dTop1 * 0.7)} L${dx0 - 30} ${f(dTop0 * 0.68)} Z" fill="${C.car.glass}"/>` +
            `<path class="nh" d="M${dx1 + 60} ${f(dTop1 + 40)} L${dx1 + 120} ${f(dTop1 * 0.72)}" stroke="${C.car.chrome}" stroke-width="${U * 3}" opacity="0.3"/>`);

        // ---------- КУЗОВ ----------
        // Нижняя часть: багажник и бока, скруглена поперёк — валиком.
        const bodyD = `M${-hw} -130 V${f(-belt + 40)} Q${-hw} ${f(-belt)} ${-hw + 40} ${f(-belt)} H${hw - 40} Q${hw} ${f(-belt)} ${hw} ${f(-belt + 40)} V-130 Q${hw} -100 ${hw - 30} -100 H${-hw + 30} Q${-hw} -100 ${-hw} -130 Z`;
        s += K.T(12, paint,
            `<path d="${bodyD}" fill="${body[500]}"/>` +
            K.cylH(-hw, -belt, w, belt - 100, 11, 9, { rx: 40 }) +
            `<path d="${bodyD}" fill="none" stroke="${P.ink}" stroke-width="${line('contour')}"/>` +
            // линия крышки багажника — щелью
            `<path class="nh" d="M${-hw + 70} ${f(-belt + 12)} H${hw - 70}" stroke="${body[700]}" stroke-width="${line('structure')}"/>`);
        // Салон: трапеция к крыше, скруглённые плечи.
        const t0 = hw * 0.86, t1 = hw * [0.66, 0.62, 0.56, 0.64][l], top = -h;
        const cabD = `M${f(-t0)} ${f(-belt + 2)} L${f(-t1)} ${f(top + 40)} Q${f(-t1 + 6)} ${top} ${f(-t1 + 50)} ${top} H${f(t1 - 50)} Q${f(t1 - 6)} ${top} ${f(t1)} ${f(top + 40)} L${f(t0)} ${f(-belt + 2)} Z`;
        s += K.T(10, paint,
            `<path d="${cabD}" fill="${body[500]}"/>` + K.cylH(-t0, top, t0 * 2, h - belt, 9, 9, { rx: 40 }) +
            `<path d="${cabD}" fill="none" stroke="${P.ink}" stroke-width="${line('contour')}" stroke-linejoin="round"/>`);
        // Заднее стекло — утоплено в салон; у лимузина тонировка темнее.
        const g0 = t0 * 0.84, g1 = t1 * 0.8, gT = top + 50, gB = -belt - 26;
        const glassC = l === 3 ? C.car.inner : C.car.glass;
        s += K.T(8, 'glass',
            `<path d="M${f(-g0)} ${f(gB)} L${f(-g1)} ${f(gT)} H${f(g1)} L${f(g0)} ${f(gB)} Z" fill="${glassC}"/>` +
            // отражение зарева в стекле — косая светлая полоса
            `<path class="nh" d="M${f(-g1 * 0.2)} ${f(gT + 4)} L${f(g1 * 0.25)} ${f(gT + 4)} L${f(-g0 * 0.35)} ${f(gB - 4)} L${f(-g0 * 0.8)} ${f(gB - 4)} Z" fill="${C.sky[300]}" opacity="0.32"/>` +
            `<path d="M${f(-g0)} ${f(gB)} L${f(-g1)} ${f(gT)} H${f(g1)} L${f(g0)} ${f(gB)} Z" fill="none" stroke="${P.ink}" stroke-width="${line('structure')}"/>`);

        // ---------- ХРОМ, ФОНАРИ, НОМЕР ----------
        const bump = l === 0 ? C.asphalt[300] : C.car.chrome;
        s += K.T(15, l === 0 ? 'plastic' : 'chrome',
            `<rect x="${-hw - 10}" y="-168" width="${w + 20}" height="58" rx="26" fill="${bump}" stroke="${P.ink}" stroke-width="${line('structure')}"/>` +
            K.cylH(-hw - 10, -168, w + 20, 58, 14, 6, { vertical: false, rx: 26 }) +
            `<rect class="hl" x="${-hw + 20}" y="-160" width="${w - 40}" height="10" rx="5" fill="${P.dressing.ivory[300]}" opacity="0.5"/>`);
        if (l === 3) {
            // Хромовая полоса по поясу — лимузин.
            s += K.T(14, 'chrome', `<rect x="${-hw + 16}" y="${f(-belt - 8)}" width="${w - 32}" height="18" rx="9" fill="${C.car.chrome}"/>` +
                K.cylH(-hw + 16, -belt - 8, w - 32, 18, 13, 3, { vertical: false, rx: 9 }));
        }
        if (l === 2) {
            // Антикрыло спорткара над багажником.
            s += K.T(16, 'carpaint',
                `<rect x="${-hw * 0.48}" y="${f(-belt - 34)}" width="14" height="40" fill="${body[700]}"/>` +
                `<rect x="${hw * 0.48 - 14}" y="${f(-belt - 34)}" width="14" height="40" fill="${body[700]}"/>` +
                `<rect x="${-hw * 0.92}" y="${f(-belt - 60)}" width="${hw * 1.84}" height="30" rx="10" fill="${body[500]}" stroke="${P.ink}" stroke-width="${line('structure')}"/>` +
                K.cylH(-hw * 0.92, -belt - 60, hw * 1.84, 30, 15, 4, { vertical: false, rx: 10 }));
        }
        // Фонари: у каждого кузова свои. Светятся сами — ореол поверх
        // кладёт pride-run-lit.js, здесь только стекло.
        let lamps = '';
        c.lamps.forEach((p, i) => {
            const lw = [96, 150, 0, 210][l];
            if (l === 2) {
                [-1, 1].forEach(o => {
                    const cx = p.x + o * 34;
                    lamps += `<circle cx="${f(cx)}" cy="${f(p.y)}" r="30" fill="${C.car.lamp[500]}" stroke="${P.ink}" stroke-width="${line('structure')}"/>` +
                        `<circle class="nh" cx="${f(cx)}" cy="${f(p.y)}" r="14" fill="${C.car.lamp[300]}"/>` + K.domeH(cx, p.y, 30, 4);
                });
                return;
            }
            const x = p.x - lw / 2, y = c.lampY;
            lamps += `<rect x="${f(x)}" y="${f(y)}" width="${lw}" height="${c.lampH}" rx="${l === 3 ? 14 : 18}" fill="${C.car.lamp[500]}" stroke="${P.ink}" stroke-width="${line('structure')}"/>` +
                `<rect class="nh" x="${f(x + 12)}" y="${f(y + 10)}" width="${lw - 24}" height="${c.lampH * 0.36}" rx="8" fill="${C.car.lamp[300]}" opacity="0.8"/>` +
                K.cylH(x, y, lw, c.lampH, 13, 3, { vertical: false, rx: 14 });
            // У корыта один фонарь треснул.
            if (l === 0 && i === 1) lamps += `<path class="nh" d="M${f(x + 20)} ${f(y + 8)} L${f(x + 46)} ${f(y + 34)} L${f(x + 34)} ${f(y + 60)}" fill="none" stroke="${C.car.lamp[700]}" stroke-width="${U * 1.6}"/>`;
        });
        s += K.T(13, 'lens', lamps);
        // Номер без знаков: светлая табличка с рамкой и двумя винтами. У
        // корыта висит криво.
        const pw = 230, ph = 72, py = -belt + 74;
        s += K.T(12, 'paint',
            `<g transform="rotate(${l === 0 ? -4 : 0} 0 ${py + ph / 2})">` +
            `<rect x="${-pw / 2}" y="${py}" width="${pw}" height="${ph}" rx="10" fill="${C.car.plate}" stroke="${P.ink}" stroke-width="${line('structure')}"/>` +
            `<rect class="nh" x="${-pw / 2 + 12}" y="${py + 10}" width="${pw - 24}" height="${ph - 20}" rx="6" fill="none" stroke="${C.car.glass}" stroke-width="${U}" opacity="0.5"/>` +
            `<circle cx="${-pw / 2 + 26}" cy="${py + ph / 2}" r="7" fill="${C.car.chrome}"/><circle cx="${pw / 2 - 26}" cy="${py + ph / 2}" r="7" fill="${C.car.chrome}"/></g>`);
        // Выхлоп: у корыта одна закопчённая труба, у остальных хром.
        const pipes = [[-hw * 0.5], [-hw * 0.5], [-hw * 0.56, -hw * 0.4, hw * 0.4, hw * 0.56], [-hw * 0.52, hw * 0.52]][l];
        let pp = '';
        pipes.forEach(x => {
            pp += `<ellipse cx="${f(x)}" cy="-86" rx="30" ry="20" fill="${l === 0 ? C.asphalt[300] : C.car.chrome}" stroke="${P.ink}" stroke-width="${line('structure')}"/>` +
                `<ellipse class="pit" cx="${f(x)}" cy="-86" rx="17" ry="10" fill="${C.car.inner}"/>`;
        });
        s += K.T(13, 'chrome', pp);
        // Ржавчина и вмятина у корыта — пятнами цвета.
        if (l === 0) {
            s += `<g class="nh">` +
                `<path d="M${-hw + 60} -220 q30 -40 70 -10 q30 30 -10 50 q-50 10 -60 -40 Z" fill="${C.car.rust}" opacity="0.8"/>` +
                `<path d="M${hw - 150} ${f(-belt + 30)} q40 -10 60 20 q-10 30 -50 20 Z" fill="${C.car.rust}" opacity="0.7"/>` +
                `<path d="M${hw * 0.1} -240 q60 -30 110 6" fill="none" stroke="${body[700]}" stroke-width="${U * 2}"/></g>`;
        }
        return s;
    },

    // ---------- СТОЛБИК ОГРАЖДЕНИЯ ----------
    // Полированная латунь: тяжёлое основание, шест, шар наверху. Канаты между
    // столбиками — бархат, их кладёт кадр (pride-run-lit.js), латунь — здесь.
    post() {
        const K = this.KS, D = PALETTE.dressing, P = PALETTE, f = K.f, U = 7;
        const ln = (STROKE.structure * U).toFixed(1);
        const top = -this.POST_H;
        let s = '';
        s += K.T(6, 'gilt',
            `<ellipse cx="0" cy="-22" rx="112" ry="34" fill="${D.brass[700]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
            K.domeH(0, -22, 112, 5, 34) +
            `<path d="M-64 -34 Q-40 -86 -22 -96 H22 Q40 -86 64 -34 Z" fill="${D.brass[500]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
            K.cylH(-64, -96, 128, 62, 7, 6));
        s += K.T(9, 'gilt',
            `<rect x="-22" y="${top + 60}" width="44" height="${-top - 150}" fill="${D.brass[500]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
            K.cylH(-22, top + 60, 44, -top - 150, 9, 7));
        s += K.T(11, 'gilt',
            `<rect x="-36" y="${top + 54}" width="72" height="30" rx="8" fill="${D.brass[500]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
            K.cylH(-36, top + 54, 72, 30, 11, 6, { rx: 8 }));
        s += K.T(12, 'gilt',
            `<circle cx="0" cy="${top + 22}" r="40" fill="${D.brass[500]}" stroke="${P.ink}" stroke-width="${ln}"/>` +
            K.domeH(0, top + 22, 40, 12));
        return s;
    },

    // ================= ТОЛПА =================
    // Гроздь из нескольких человек в рядах: задние выше по кадру, мельче и
    // темнее (уходят в ночь). Смотрим на людей с той стороны, откуда свет, —
    // лица видны; сторона к ковру светлее, по макушкам — контровой край зарева.
    // side — сторона дорожки: к ковру смотрит правый бок у левых и наоборот.
    // Возвращает разметку в местных единицах (1000 — рост), рамку и точки
    // вспышек фотоаппаратов (по ним щёлкают фоновые вспышки).
    // Рамка грозди: несимметрична, люди стоят от ковра НАРУЖУ (side>0 —
    // правая сторона, наружу это +x). Запас по бокам — на поднятые руки.
    box(side) {
        return side > 0 ? { x: -440, y: -1640, w: 1160, h: 1700 } : { x: -720, y: -1640, w: 1160, h: 1700 };
    },

    cluster(rows, seed, side) {
        const rnd = this.rng(seed), C = PALETTE.redCarpet;
        const people = [];
        // Люди РОССЫПЬЮ по ширине грозди и вглубь. Было столбиком друг за
        // другом по центру — и передний закрывал собой всех остальных, гроздь
        // читалась одним человеком с горбом (снимок 18.12). Поперёк — шаг
        // золотого сечения: ровно, но без строя; глубина — своя у каждого.
        for (let i = 0; i < rows; i++) {
            const d = rows > 1 ? (i + rnd() * 0.85) / rows : 0;
            const u = -140 + ((i * 0.618 + rnd() * 0.3) % 1) * 540;
            people.push({ x: side * u, y: -d * 210, k: 1 - d * 0.22, dark: d * 0.6, pose: Math.floor(rnd() * 5) });
        }
        // Хоть один фотограф в грозди — без них вспышкам неоткуда взяться.
        if (!people.some(p => p.pose === 0)) people[Math.min(1, rows - 1)].pose = 0;
        people.sort((a, b) => a.y - b.y);
        let out = '';
        const cams = [];
        for (const p of people) {
            out += `<g transform="translate(${p.x.toFixed(0)},${p.y.toFixed(0)}) scale(${p.k.toFixed(3)})">` +
                this.person(rnd, p, side, cams) + '</g>';
        }
        return { svg: out, cams, night: C.night[900] };
    },

    person(rnd, p, side, cams) {
        const C = PALETTE.redCarpet, Pe = C.people;
        const night = C.night[900], ink = PALETTE.ink;
        const dk = (hex, extra) => this.mix(hex, night, Math.min(0.9, p.dark + (extra || 0)));
        const ci = Math.floor(rnd() * Pe.coat.length);
        const coat = dk(Pe.coat[ci]), coatHi = dk(Pe.coatHi[ci]);
        const skin = dk(Pe.skin[Math.floor(rnd() * Pe.skin.length)], 0.08);
        const hair = dk(Pe.hair[Math.floor(rnd() * Pe.hair.length)]);
        // Контур — тёмный, но не чёрный у задних: иначе задний ряд из одних
        // обводок. Отсвет ковра — тёплый, по стороне к ковру.
        const line = this.mix(ink, night, p.dark * 0.5);
        const glow = this.mix(C.spot, night, 0.25 + p.dark * 0.6);
        const lit = side < 0 ? 1 : -1;              // где ковёр: +x у левой толпы
        const OL = 12;                              // контур, местные единицы
        let s = '';
        // Рука — двумя штрихами: контур шире, рукав поверх. Обычная линия
        // без контура читалась отдельной палкой поверх соседа (снимок 18.12).
        const arm = (x0, y0, x1, y1, hi) => `<path d="M${x0} ${y0} L${x1} ${y1}" stroke="${line}" stroke-width="${84 + OL * 2}" stroke-linecap="round" fill="none"/>` +
            `<path d="M${x0} ${y0} L${x1} ${y1}" stroke="${hi ? coatHi : coat}" stroke-width="84" stroke-linecap="round" fill="none"/>`;
        const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="34" fill="${skin}" stroke="${line}" stroke-width="${OL * 0.8}"/>`;
        let back = '', front = '';
        if (p.pose === 0) {
            back += arm(-128, -620, -112, -770) + arm(128, -620, 112, -770, true);
            front += `<rect x="-120" y="-880" width="240" height="150" rx="22" fill="${Pe.cam}" stroke="${ink}" stroke-width="10"/>` +
                `<rect x="-112" y="-872" width="224" height="30" rx="12" fill="${Pe.camHi}" opacity="0.6"/>` +
                `<circle cx="0" cy="-800" r="56" fill="${Pe.lens}" stroke="${Pe.camHi}" stroke-width="14"/>` +
                `<circle cx="-16" cy="-818" r="14" fill="${Pe.lensHi}" opacity="0.8"/>` +
                `<rect x="-52" y="-990" width="104" height="96" rx="12" fill="${Pe.cam}" stroke="${ink}" stroke-width="10"/>` +
                `<rect x="-40" y="-980" width="80" height="52" rx="8" fill="${Pe.flashGun}"/>` +
                hand(-116, -786) + hand(116, -786);
            cams.push({ x: p.x, y: p.y - 954 * p.k, k: p.k });
        } else if (p.pose === 1) {
            // Машет звезде: рука высоко, ладонь раскрыта.
            back += arm(-lit * 128, -620, -lit * 160, -380) + arm(lit * 128, -630, lit * 220, -1000, true);
            front += hand(lit * 226, -1030) + hand(-lit * 162, -366);
        } else if (p.pose === 2) {
            // Снимает на телефон: светящийся экран над головами.
            back += arm(-lit * 128, -620, -lit * 150, -380) + arm(lit * 120, -630, lit * 120, -990, true);
            front += `<rect x="${lit * 120 - 42}" y="-1150" width="84" height="140" rx="16" fill="${Pe.cam}" stroke="${ink}" stroke-width="9"/>` +
                `<rect x="${lit * 120 - 31}" y="-1139" width="62" height="114" rx="9" fill="${Pe.phone}"/>` + hand(lit * 120, -1004);
            cams.push({ x: p.x + lit * 120 * p.k, y: p.y - 1082 * p.k, k: p.k * 0.5, phone: true });
        } else if (p.pose === 3) {
            // Табличка с сердцем — пиктограмма, а не надпись (инвариант 9).
            back += arm(-128, -630, -150, -1000) + arm(128, -630, 150, -1000, true);
            front += `<rect x="-190" y="-1250" width="380" height="250" rx="18" fill="${dk(Pe.sign, 0.05)}" stroke="${ink}" stroke-width="12"/>` +
                `<path d="M0 -1060 C-120 -1130 -110 -1220 -46 -1214 C-16 -1212 0 -1190 0 -1178 C0 -1190 16 -1212 46 -1214 C110 -1220 120 -1130 0 -1060 Z" fill="${dk(Pe.heart, 0.05)}"/>` +
                hand(-150, -1004) + hand(150, -1004);
        } else {
            // Ликует: обе руки вверх.
            back += arm(-128, -630, -240, -970) + arm(128, -630, 240, -970, true);
            front += hand(-246, -996) + hand(246, -996);
        }
        // Корпус: пальто с плечами, клин рубашки с галстуком, сторона к
        // ковру — светлее и с тёплым отсветом по кромке.
        const body = `M-150 40 L-162 -600 Q-158 -690 -60 -700 H60 Q158 -690 162 -600 L150 40 Z`;
        s += `<path d="${body}" fill="${coat}" stroke="${line}" stroke-width="${OL}"/>` +
             `<path d="M${lit * 24} -698 Q${lit * 150} -688 ${lit * 160} -600 L${lit * 150} 40 L${lit * 56} 40 Z" fill="${coatHi}" opacity="0.85"/>` +
             `<path d="M-58 -700 L0 -520 L58 -700 Z" fill="${dk(Pe.shirt, 0.1)}"/>` +
             `<path d="M0 -700 L${lit * 58} -700 L0 -520 Z" fill="${dk(Pe.shirtLo, 0.1)}" opacity="0.5"/>` +
             `<path d="M-20 -676 L0 -560 L20 -676 Z" fill="${dk(Pe.tie, 0.05)}"/>` +
             `<path d="M${lit * 158} -600 L${lit * 148} 40" stroke="${glow}" stroke-width="14" stroke-linecap="round" opacity="0.5"/>`;
        // Голова: лицо к нам, причёска, у кого-то шляпа.
        const style = Math.floor(rnd() * 5);
        const face = `<ellipse cx="0" cy="-800" rx="80" ry="96" fill="${skin}" stroke="${line}" stroke-width="${OL}"/>`;
        let head = face;
        if (style === 0) head += `<path d="M-84 -810 Q-88 -905 0 -910 Q88 -905 84 -810 Q60 -870 0 -872 Q-60 -870 -84 -810 Z" fill="${hair}"/>`;
        else if (style === 1) head = `<path d="M-100 -640 Q-120 -860 0 -912 Q120 -860 100 -640 Z" fill="${hair}" stroke="${line}" stroke-width="${OL}"/>` + face +
            `<path d="M-84 -800 Q-80 -900 0 -906 Q80 -900 84 -800 Q40 -860 -84 -800 Z" fill="${hair}"/>`;
        else if (style === 2) head = `<circle cx="0" cy="-920" r="46" fill="${hair}" stroke="${line}" stroke-width="${OL}"/>` + face +
            `<path d="M-82 -820 Q-84 -900 0 -904 Q84 -900 82 -820 Q50 -866 0 -866 Q-50 -866 -82 -820 Z" fill="${hair}"/>`;
        else if (style === 3) head += `<path d="M-78 -878 Q-80 -980 0 -984 Q80 -980 78 -878 Z" fill="${dk(Pe.coat[(ci + 3) % 6], 0.1)}" stroke="${line}" stroke-width="${OL}"/>` +
            `<rect x="-132" y="-884" width="264" height="28" rx="14" fill="${dk(Pe.coat[(ci + 3) % 6], 0.1)}" stroke="${line}" stroke-width="${OL * 0.8}"/>`;
        // Лицо: глаза и румянец — у фотографа лицо за камерой.
        if (p.pose !== 0) head += `<circle cx="-28" cy="-796" r="10" fill="${ink}" opacity="0.85"/><circle cx="28" cy="-796" r="10" fill="${ink}" opacity="0.85"/>` +
            `<path d="M-20 -748 Q0 -734 20 -748" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round" opacity="0.6"/>` +
            `<ellipse cx="${lit * 42}" cy="-768" rx="24" ry="14" fill="${C.kiss[500]}" opacity="0.2"/>`;
        // Тёплый отсвет ковра по щеке со стороны дорожки.
        head += `<path d="M${lit * 72} -850 Q${lit * 86} -800 ${lit * 66} -744" fill="none" stroke="${glow}" stroke-width="12" stroke-linecap="round" opacity="0.45"/>`;
        return back + s + head + front;
    },

    // Лепесток на ковре: три формы, светлые — красное на красном не видно.
    petal(i) {
        const C = PALETTE.redCarpet;
        const fill = [C.petal.ivory, C.petal.blush, C.petal.ivory][i % 3];
        const lo = [C.petal.ivoryLo, C.petal.blushLo, C.petal.ivoryLo][i % 3];
        const d = ['M-20 0 Q-16 -16 0 -14 Q18 -12 20 0 Q14 14 0 13 Q-16 12 -20 0 Z',
                   'M-22 2 Q-10 -18 10 -12 Q24 -4 18 8 Q6 16 -22 2 Z',
                   'M-16 -6 Q0 -18 16 -6 Q12 12 0 14 Q-12 12 -16 -6 Z'][i % 3];
        return `<path d="${d}" fill="${fill}"/><path d="M-10 4 Q0 -2 12 2" fill="none" stroke="${lo}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
};

if (typeof window !== 'undefined') window.PRIDE_RUN = PRIDE_RUN;
