// ================= ТЩЕСЛАВИЕ: МАШИНА У СТАРТА — РИСУНОК =================
// Продолжение PRIDE_RUN (pride-run.js). Машина стоит на поперечной дороге у
// начала ковра — ПОПЕРЁК дорожки, к камере боком, дверь открыта над ковром:
// так звезду и высаживают на премьере (решение игрока 18.12).
//
// ---------- РАКУРС ----------
// Камера выше крыши (2.6 м против 1.4), поэтому машину видно чуть сверху:
// над боком — полоса верха (капот, лобовое, крыша), уходящая к точке схода.
// Торцов не видно вовсе: камера стоит напротив середины машины, перед
// плоскостью носа и кормы. Всё строится одной функцией pr(x, y, d): d — от
// борта вглубь (местные единицы), тем же счётом открытая дверь выходит к
// камере — ниже и крупнее борта.
//
// ---------- КАК НАРИСОВАНО (и почему так, после первой версии) ----------
// Первая версия читалась «кашей деталей» (игрок 18.12), и причины были не
// в деталях, а в устройстве:
//  * обводка: толстая линия шла по краю БОКА, тонкая — по внешнему краю
//    верха. Иерархия навыворот: капот и крыша читались досками, положенными
//    на коробку. Теперь контур — ОДИН на весь силуэт (подложка: все фигуры
//    обводятся толсто снизу, заливки сверху закрывают внутренние половины),
//    а граница бок/верх — тонкая линия в тон краски;
//  * дверь рисовалась своей формой, не совпадавшей с проёмом, — висела
//    чужой плитой. Теперь дверь и проём — ОДИН многоугольник (door.poly):
//    дверь вырезана из того же бока, из которого открыт проём;
//  * три цвета кузова (крыло, дверь, кузов) делали машину лоскутной. Цвет
//    один, объём — тремя тонами: верх светлее (смотрит в небо), бок, низ
//    темнее (заваливается под днище), по линии плеча — блик;
//  * в салоне крестом шли ремень, швы, подлокотник — тёмная палка поперёк
//    проёма. Салон теперь — тёмная глубина, сиденье силуэтом, окно дальней
//    двери на просвет.
//
// ---------- КУЗОВА ----------
// Четыре ступени покупки — четыре кузова. Первая — дешёвый побитый хэтчбек:
// коробка с маленькими колёсами на штампованных дисках, некрашеный пластик
// бамперов, ржавые арки, шпаклёвка на крыле, плёнка на скотче вместо стекла,
// выгоревшая крыша, корма просела. Дешевизна — в силуэте и приметах, а не в
// качестве рисунка: примет немного, и каждая крупная.
//
// Координаты — местные единицы человека из толпы (1000 — рост, 1.7 м; земля
// в нуле, вверх — минус). x вдоль машины, нос — в минус. В кадре середина
// проёма двери ставится в x = 0: ковёр приходит ровно к двери.
Object.assign(PRIDE_RUN, {
    CAR_BAKE: 36.6,     // F + глубина борта на старте (pride.js: Z_START + CURB_D + CAR_GAP)
    CAR_DU: 0.0047,     // единиц глубины дорожки на местную единицу (1 = 0.36 м)
    CAR_K: 0.5,         // масштаб машины на листе: ей хватает и половины
                        // плотности столбика — она дальше и не подходит к камере
    CAR_DOOR: 64,       // угол открытой двери, градусы

    // Точка схода над землёй — в местных единицах. Одна на любую глубину:
    // (HORIZON − y(z)) / K(z) от z не зависит.
    carVP() {
        const A = PRIDE_ART;
        return -(A.GROUND - A.HORIZON) / A.CROWD_H * 1000;
    },

    // Ступень покупки → кузов: ступеней у машины может быть больше, чем
    // кузовов; верхние ступени ездят на лимузине.
    carBody(level) { return Math.max(0, Math.min(3, level | 0)); },

    // ---------- КУЗОВА ДАННЫМИ ----------
    // prof — верхний контур от низа переднего бампера до низа заднего:
    //   [x, y, скругление, верх: p — краска, g — стекло, t — бампер].
    //   Помеченный отрезок виден сверху полосой до дальнего борта.
    // belt — низ окон, crease — линия плеча (блик), rocker — ниже кузов
    //   заваливается под днище (тёмный тон).
    // wins — окна на месте (окно открытой двери уехало с ней).
    // door.poly — ОДИН контур на проём и на саму дверь; x0 — петли.
    // door.win — стекло двери; door.seat — переднее сиденье или задний диван.
    // front/rear — бамперы [x0, x1, верх, низ]; head/tail — [x, y, w, h].
    CARS: [
        {   // 0 — побитый трёхдверный хэтчбек
            W: 960, r: 160, rim: 94, xf: -650, xr: 700, arch: 198, clear: -140, sag: 0.8,
            prof: [[-1040, -140, 0], [-1068, -172, 24], [-1070, -322, 16, 't'], [-1042, -338, 8],
                   [-1048, -492, 34, 'p'], [-392, -588, 46, 'g'], [-118, -818, 60, 'p'], [780, -824, 78, 'g'],
                   [996, -580, 26], [1016, -392, 12, 't'], [1062, -378, 12], [1068, -172, 22], [1040, -140, 0]],
            belt: -594, crease: -524, rocker: -252,
            wins: [[[472, -602, 8], [472, -778, 14], [730, -780, 50], [842, -642, 26], [858, -602, 8]]],
            door: { x0: -380, x1: 420, seat: 'front',
                    poly: [[-380, -168, 10], [-380, -584, 6], [-326, -604, 10], [-80, -796, 24], [420, -798, 10], [420, -168, 10]],
                    win: [[-300, -614, 8], [-72, -778, 16], [394, -778, 8], [394, -614, 6]] },
            front: [-1074, -856, -332, -138], rear: [902, 1072, -392, -138], bumper: 'trim',
            head: [-1060, -480, 72, 120], tail: [994, -566, 40, 166], amberF: [-1062, -296], amberS: [-800, -440],
            mirror: 'door', handle: [], wheel: 'steel', molding: [-326, -296]
        },
        {   // 1 — приличный четырёхдверный седан, открыта задняя дверь
            W: 1040, r: 178, rim: 118, xf: -840, xr: 760, arch: 214, clear: -158,
            prof: [[-1330, -160, 0], [-1356, -196, 28], [-1362, -352, 22, 't'], [-1336, -372, 10],
                   [-1330, -502, 40, 'p'], [-520, -598, 60, 'g'], [-170, -836, 96, 'p'], [470, -840, 110, 'g'],
                   [860, -642, 50, 'p'], [1290, -624, 40], [1330, -462, 20, 't'], [1352, -442, 12],
                   [1358, -196, 26], [1330, -160, 0]],
            belt: -608, crease: -544, rocker: -276,
            wins: [[[-462, -618, 6], [-196, -812, 36], [196, -814, 8], [196, -618, 6]]],
            door: { x0: 252, x1: 700, seat: 'rear',
                    poly: [[252, -178, 10], [252, -818, 8], [508, -820, 36], [700, -646, 12], [692, -450, 40],
                           [538, -316, 40], [524, -178, 10]],
                    win: [[280, -620, 6], [280, -800, 8], [500, -800, 30], [666, -646, 8], [664, -620, 6]] },
            seams: [-470], front: [-1366, -1070, -374, -160], rear: [990, 1362, -458, -160], bumper: 'body',
            head: [-1356, -492, 74, 70], tail: [1298, -614, 42, 132], amberF: [-1360, -366], amberS: [-1110, -486],
            mirror: [-430, -650], handle: [[90, -566]], wheel: 'alloy', chrome: true
        },
        {   // 2 — спорткар: низкий, длинный капот, покатая корма, крыло
            W: 1100, r: 196, rim: 150, xf: -780, xr: 700, arch: 222, clear: -120,
            prof: [[-1270, -124, 0], [-1298, -160, 30], [-1306, -250, 26, 't'], [-1280, -282, 40, 'p'],
                   [-380, -472, 90, 'g'], [-40, -712, 110, 'p'], [250, -716, 180, 'g'], [1020, -520, 90, 'p'],
                   [1270, -488, 30], [1300, -340, 20, 't'], [1310, -200, 24], [1284, -124, 0]],
            belt: -492, crease: -436, rocker: -232,
            wins: [],
            door: { x0: -360, x1: 420, seat: 'front',
                    poly: [[-360, -150, 10], [-360, -470, 6], [-298, -492, 12], [-46, -694, 44], [320, -696, 30],
                           [436, -540, 30], [420, -300, 40], [330, -150, 10]],
                    win: [[-286, -504, 8], [-38, -678, 34], [310, -680, 24], [404, -540, 12], [400, -504, 6]] },
            front: [-1310, -1030, -262, -122], rear: [1010, 1314, -342, -122], bumper: 'body',
            head: [-1296, -302, 126, 42], tail: [1276, -482, 34, 96], amberF: [-1300, -232], amberS: [-1030, -330],
            mirror: 'door', handle: [], wheel: 'sport', intake: [[446, -480], [640, -506], [612, -448], [470, -400]], spoiler: true
        },
        {   // 3 — лимузин: вытянут, три окна вдоль, хром, задняя дверь
            W: 1100, r: 180, rim: 128, xf: -1760, xr: 1060, arch: 214, clear: -166,
            prof: [[-2290, -168, 0], [-2316, -210, 30], [-2320, -372, 22, 't'], [-2292, -392, 10],
                   [-2282, -510, 40, 'p'], [-1500, -602, 60, 'g'], [-1160, -848, 96, 'p'], [1020, -852, 110, 'g'],
                   [1300, -644, 50, 'p'], [1560, -624, 40], [1586, -452, 18, 't'], [1600, -434, 12],
                   [1604, -206, 24], [1578, -168, 0]],
            belt: -614, crease: -552, rocker: -292,
            wins: [[[-1446, -622, 8], [-1186, -824, 40], [-1010, -826, 6], [-1010, -622, 6]],
                   [[-940, -622, 6], [-940, -826, 6], [-330, -826, 6], [-330, -622, 6]],
                   [[-262, -622, 6], [-262, -826, 6], [300, -826, 6], [300, -622, 6]],
                   [[962, -624, 6], [962, -808, 10], [1040, -808, 30], [1186, -646, 20], [1186, -626, 6]]],
            door: { x0: 370, x1: 900, seat: 'rear',
                    poly: [[370, -186, 8], [370, -830, 8], [900, -830, 8], [900, -470, 30], [812, -334, 30], [812, -186, 8]],
                    win: [[398, -624, 6], [398, -808, 6], [872, -808, 6], [872, -624, 6]] },
            seams: [-1020], front: [-2326, -2050, -394, -168], rear: [1410, 1608, -456, -168], bumper: 'chrome',
            head: [-2310, -502, 80, 76], tail: [1566, -614, 38, 160], amberF: [-2318, -384], amberS: [-2060, -494],
            mirror: [-1420, -660], handle: [[-1110, -582], [-400, -584]], wheel: 'chrome', chrome: true, limo: true
        }
    ],

    // Габарит и огни кузова — уже в координатах кадра (x = 0 у двери).
    carDims(level) {
        const c = this.CARS[this.carBody(level)], sx = -(c.door.x0 + c.door.x1) / 2;
        const xs = c.prof.map(p => p[0] + sx), ys = c.prof.map(p => p[1]);
        // Просевшая корма корыта: задние огни ниже на поворот кузова.
        const rot = (x, y) => {
            if (!c.sag) return [x, y];
            const a = c.sag * Math.PI / 180, ox = c.xf, oy = -c.r;
            return [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)];
        };
        const pr = (x, y) => { const q = rot(x, y); return this.carPr(q[0] + sx, q[1], 0); };
        const H = c.head, T = c.tail;
        return {
            l: this.carBody(level), sx, W: c.W,
            x0: Math.min(...xs), x1: Math.max(...xs), top: Math.min(...ys),
            head: pr(H[0] + H[2] / 2, H[1] + H[3] / 2),
            tail: pr(T[0] + T[2] / 2, T[1] + T[3] / 2),
            amber: [pr(c.amberF[0], c.amberF[1]), pr(T[0] + T[2] / 2, T[1] + 18)]
        };
    },

    // Профиль высот по вертикали с узлами [доля высоты, подъём] — как
    // cylH, но несимметричный: у бока вершина — плечо под окнами, а не
    // середина двери.
    carProfH(x, y, w, h, base, stops) {
        const K = this.KS, f = K.f, id = K.gid('ph');
        const st = stops.map(([t, r]) => {
            const v = (K.hv(base + r) * 255).toFixed(1);
            return `<stop offset="${t.toFixed(4)}" stop-color="rgb(${v},${v},${v})"/>`;
        }).join('');
        return `<g class="hpass"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${st}</linearGradient></defs>` +
            `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" style="fill:url(#${id})!important;stroke:none!important"/></g>`;
    },

    // Точка кузова на экране листа: d — вглубь от борта (к камере — минус).
    carPr(x, y, d) {
        const S = this.CAR_BAKE / (this.CAR_BAKE + d * this.CAR_DU), VP = this.carVP();
        return [S * x, VP + S * (y - VP)];
    },

    // Скруглённый многоугольник по точкам [x, y, r]: углы — квадратичной
    // дугой. open — ломаная без замыкания и без скругления концов.
    carPath(pts, open) {
        const f = this.KS.f, n = pts.length;
        let d = '';
        for (let i = 0; i < n; i++) {
            const p = pts[i], r = p[2] || 0;
            const edge = open && (i === 0 || i === n - 1);
            if (!r || edge) { d += (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); continue; }
            const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
            const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
            const ra = Math.min(r, la / 2), rb = Math.min(r, lb / 2);
            const p1 = [p[0] + (a[0] - p[0]) * ra / la, p[1] + (a[1] - p[1]) * ra / la];
            const p2 = [p[0] + (b[0] - p[0]) * rb / lb, p[1] + (b[1] - p[1]) * rb / lb];
            d += (i ? 'L' : 'M') + f(p1[0]) + ' ' + f(p1[1]) + 'Q' + f(p[0]) + ' ' + f(p[1]) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
        }
        return open ? d : d + 'Z';
    },

    // Контекст рисунка одного кузова: всё, что нужно деталям, одним
    // объектом, а не хвостом из десяти аргументов.
    carCtx(level) {
        const K = this.KS, P = PALETTE, C = P.redCarpet, CC = C.car;
        const l = this.carBody(level), c = this.CARS[l], D = c.door;
        const sx = -(D.x0 + D.x1) / 2, U = 7;
        const G = {
            K, P, C, CC, l, c, D, sx, U, f: K.f,
            body: CC.body[l],
            paint: l === 0 ? 'paint' : 'carpaint',
            line: (k) => (STROKE[k] * U).toFixed(1),
            ink: `stroke="${P.ink}" stroke-linejoin="round"`,
            X: (x) => x + sx,
            pr: (x, y, d) => this.carPr(x + sx, y, d || 0)
        };
        G.poly = (pts, d, open) => this.carPath(pts.map(p => { const q = G.pr(p[0], p[1], d); return [q[0], q[1], p[2] || 0]; }), open);
        G.quad = (a, b, e, g) => `M${G.f(a[0])} ${G.f(a[1])}L${G.f(b[0])} ${G.f(b[1])}L${G.f(e[0])} ${G.f(e[1])}L${G.f(g[0])} ${G.f(g[1])}Z`;
        // Силуэт бока: верхний контур скруглённой ломаной, низ — порог и
        // две арки.
        const wy = -c.r, aX = Math.sqrt(Math.max(0, c.arch * c.arch - (c.clear - wy) * (c.clear - wy)));
        const A = (xc) => `L${G.f(G.X(xc + aX))} ${c.clear}A${c.arch} ${c.arch} 0 1 0 ${G.f(G.X(xc - aX))} ${c.clear}`;
        G.sideD = G.poly(c.prof, 0, true) + A(c.xr) + A(c.xf) + 'Z';
        G.clipId = K.gid('cc');
        G.clipped = (inner) => `<g clip-path="url(#${G.clipId})">${inner}</g>`;
        // Корыто просело на задних пружинах: кузов повёрнут вокруг переднего
        // колеса, колёса стоят ровно.
        G.tilt = c.sag ? ` transform="rotate(${c.sag} ${G.f(G.X(c.xf))} ${wy})"` : '';
        return G;
    },

    // Полоса верха: ближний контур помеченных отрезков и тот же контур на
    // дальнем борту (стёкла и крыша — уже кузова: завал боковин). Одной
    // фигурой со скруглёнными углами — у верха нет швов между кусками.
    carTop(G) {
        const { c } = G;
        const i0 = c.prof.findIndex(p => p[3]);
        let i1 = i0;
        c.prof.forEach((p, i) => { if (p[3]) i1 = i + 1; });
        const run = c.prof.slice(i0, i1 + 1);
        const inset = (p) => (p[1] < c.belt - 30 ? 150 : 50);
        const near = run.map(p => { const q = G.pr(p[0], p[1], 0); return [q[0], q[1], p[2] || 0]; });
        const far = run.map(p => { const q = G.pr(p[0], p[1], c.W - inset(p)); return [q[0], q[1], (p[2] || 0) * 0.9]; });
        const segs = [];
        for (let i = 0; i + 1 < run.length; i++) {
            if (!run[i][3]) continue;
            segs.push({ kind: run[i][3], d: G.quad(near[i], near[i + 1], far[i + 1], far[i]) });
        }
        return { d: this.carPath(near.concat(far.reverse())), segs, run };
    },

    // ================= МАШИНА =================
    car(level) {
        const G = this.carCtx(level);
        const { K, C, CC, P, f, l, c, D, body, paint, U, line, ink, X, pr, poly, clipped } = G;
        const wy = -c.r;
        const top = this.carTop(G);
        let s = `<defs><clipPath id="${G.clipId}"><path d="${G.sideD}"/></clipPath></defs>`;

        // ---------- ЗЕМЛЯ ПОД ДНИЩЕМ ----------
        s += K.T(0, 'asphalt', `<path d="M${f(X(c.xf))} ${c.clear + 6} H${f(X(c.xr))} V0 H${f(X(c.xf))} Z" fill="${CC.under}" opacity="0.85"/>`);

        // ---------- НИШИ АРОК И КОЛЁСА ----------
        // Ниша шире арки на просадку кузова: арка корыта съехала вниз.
        [c.xf, c.xr].forEach((xc, i) => {
            s += K.T(2, 'rubber', `<circle cx="${f(X(xc))}" cy="${wy}" r="${c.arch + 30}" fill="${CC.under}"/>`);
            s += this.carWheel(G, X(xc), wy, i);
        });

        // ---------- КУЗОВ ----------
        let b = '';
        // Подложка контура: всё обведено толсто, заливки сверху закроют
        // внутреннюю половину — остаётся один контур по силуэту целиком.
        b += K.T(10, paint, `<g fill="${P.ink}" stroke="${P.ink}" stroke-width="${f(+line('contour') * 2)}" stroke-linejoin="round">` +
            `<path d="${top.d}"/><path d="${G.sideD}"/></g>`);
        // Верх: краска светлее бока — смотрит в небо.
        const topCol = body[300];
        let tp = `<path d="${top.d}" fill="${topCol}"/>`;
        const tid = K.gid('ct');
        let over = '';
        top.segs.forEach(sg => {
            if (sg.kind === 'g') over += `<path d="${sg.d}" fill="${CC.glassHi}" stroke="${CC.glassHi}" stroke-width="2"/>`;
            else if (sg.kind === 't') over += `<path d="${sg.d}" fill="${c.bumper === 'trim' ? CC.trim[300] : c.bumper === 'chrome' ? CC.chrome : body[300]}"/>`;
        });
        tp += `<defs><clipPath id="${tid}"><path d="${top.d}"/></clipPath></defs><g clip-path="url(#${tid})">${over}` +
            this.carTopWear(G, top) + `</g>`;
        b += K.T(11, paint, tp);

        // Бок: один цвет, объём тонами. Верх бока (над плечом) заваливается
        // к окнам и светлеет, низ уходит под днище и темнеет.
        const xA = X(c.prof[0][0] - 80), wA = c.prof[c.prof.length - 1][0] - c.prof[0][0] + 160;
        let side = `<path d="${G.sideD}" fill="${body[500]}"/>`;
        side += clipped(
            `<rect x="${f(xA)}" y="-1100" width="${f(wA)}" height="${1100 + c.crease}" fill="${body[300]}" opacity="0.45"/>` +
            `<rect x="${f(xA)}" y="${c.rocker}" width="${f(wA)}" height="${-c.rocker + 40}" fill="${body[700]}" opacity="0.7"/>` +
            `<rect x="${f(xA)}" y="${c.rocker - 26}" width="${f(wA)}" height="26" fill="${body[700]}" opacity="0.3"/>`);
        // Профиль высот поперёк: плечо — вершина, к окнам и к порогу спад.
        const hT = c.belt - 120, hB = c.clear + 20;
        side += clipped(this.carProfH(xA, hT, wA, hB - hT, 12,
            [[0, 0], [(c.crease - 30 - hT) / (hB - hT), 4], [(c.crease + 10 - hT) / (hB - hT), 6],
             [(c.rocker - hT) / (hB - hT), 3], [1, -2]]));
        // Блик по плечу и тонкая тень под ним — ребро, а не просто смена тона.
        side += clipped(`<g class="nh" fill="none">` +
            `<path d="M${f(xA)} ${c.crease} h${f(wA)}" stroke="${body[300]}" stroke-width="${U * 1.6}" opacity="0.85"/>` +
            `<path d="M${f(xA)} ${c.crease + U * 1.8} h${f(wA)}" stroke="${body[700]}" stroke-width="${U}" opacity="0.35"/></g>`);
        // Кромка арок: крыло выпуклое, по кромке — тень внутрь и блик сверху.
        side += clipped(`<g class="nh" fill="none">` + [c.xf, c.xr].map(xc =>
            `<circle cx="${f(X(xc))}" cy="${wy}" r="${c.arch + 16}" stroke="${body[700]}" stroke-width="${U * 3}" opacity="0.45"/>` +
            `<path d="M${f(X(xc) - (c.arch + 34) * 0.8)} ${f(wy - (c.arch + 34) * 0.6)} A${c.arch + 34} ${c.arch + 34} 0 0 1 ${f(X(xc) + (c.arch + 34) * 0.8)} ${f(wy - (c.arch + 34) * 0.6)}" stroke="${body[300]}" stroke-width="${U * 1.4}" opacity="0.6"/>`).join('') + '</g>');
        // Граница бока и верха — тонкой линией в тон: это ребро кузова, а
        // не край отдельной детали.
        side += `<path class="nh" d="${poly(top.run, 0, true)}" fill="none" stroke="${body[700]}" stroke-width="${line('detail')}" opacity="0.7"/>`;
        // Швы панелей: двери, лючок бензобака.
        let seams = '';
        (c.seams || []).forEach(x => { seams += `M${f(X(x))} ${c.clear - 24} V${c.belt + 4}`; });
        side += `<g class="pit" fill="none" stroke="${body[700]}" stroke-width="${line('detail')}">` +
            (seams ? `<path d="${seams}"/>` : '') +
            (l === 1 || l === 3 ? `<circle cx="${f(X(c.xr - c.arch - 60))}" cy="${c.crease + 70}" r="38"/>` : '') + '</g>';
        b += K.T(12, paint, side);
        b += this.carSideExtras(G);

        // ---------- ОКНА ----------
        b += this.carWindows(G);
        // ---------- ПРОЁМ ОТКРЫТОЙ ДВЕРИ ----------
        b += this.carOpening(G);
        // ---------- БАМПЕРЫ, ФОНАРИ, ЗЕРКАЛО, РУЧКИ ----------
        b += this.carTrim(G);
        // ---------- ИЗНОС КОРЫТА ----------
        if (l === 0) b += this.carWear(G);
        s += `<g${G.tilt}>${b}</g>`;

        // ---------- ОТКРЫТАЯ ДВЕРЬ ----------
        s += this.carDoor(G);
        return s;
    },

    // ---------- ОКНА ----------
    // Сквозь стекло виден салон и дальние окна (небо за машиной): без
    // этого стекло — тёмная заплатка, а не окно.
    carWindows(G) {
        const { K, C, CC, f, l, c, U, X, pr, poly } = G;
        let wins = '';
        c.wins.forEach((w, i) => {
            const d0 = poly(w, 0), id = K.gid('cw');
            const bb = w.reduce((a, p) => [Math.min(a[0], p[0]), Math.max(a[1], p[0]), Math.min(a[2], p[1]), Math.max(a[3], p[1])], [1e9, -1e9, 1e9, -1e9]);
            let inner = `<path d="${d0}" fill="${CC.inner}"/>` +
                `<path d="${poly(w.map(p => [p[0], p[1] - 12, p[2]]), c.W - 150)}" fill="${C.sky[300]}" opacity="${l === 3 ? 0.22 : 0.34}"/>`;
            // Подголовник — тёмный силуэт на светлом дальнем окне.
            if (!(l === 0) && !(l === 3 && i === 0)) {
                const hr = pr((bb[0] + bb[1]) / 2 + 40, bb[2] + 120, c.W * 0.5);
                inner += `<rect x="${f(hr[0] - 52)}" y="${f(hr[1] - 50)}" width="104" height="104" rx="36" fill="${CC.seat[500]}"/>`;
            }
            const gx = X(bb[0]), gw = bb[1] - bb[0], gh = bb[3] - bb[2];
            inner += `<path d="${d0}" fill="${CC.glass}" opacity="${l === 3 ? 0.84 : 0.42}"/>` +
                `<g class="nh" fill="${CC.glassHi}">` +
                `<rect x="${f(gx)}" y="${bb[2]}" width="${gw}" height="${f(gh * 0.34)}" opacity="0.12"/>` +
                `<path d="M${f(gx + gw * 0.34)} ${bb[2]} L${f(gx + gw * 0.56)} ${bb[2]} L${f(gx + gw * 0.3)} ${bb[3]} L${f(gx + gw * 0.08)} ${bb[3]} Z" opacity="0.2"/>` +
                `<path d="M${f(gx + gw * 0.62)} ${bb[2]} L${f(gx + gw * 0.68)} ${bb[2]} L${f(gx + gw * 0.42)} ${bb[3]} L${f(gx + gw * 0.36)} ${bb[3]} Z" opacity="0.16"/></g>`;
            wins += `<defs><clipPath id="${id}"><path d="${d0}"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g>`;
            // Резина по краю стекла — у дорогих под ней хромовая рамка: шире
            // резины, и с обеих сторон остаётся по нитке.
            if (c.chrome) wins += `<path d="${d0}" fill="none" stroke="${CC.chrome}" stroke-width="${U * 3.6}"/>`;
            wins += `<path d="${d0}" fill="none" stroke="${CC.trim[700]}" stroke-width="${U * 2.2}"/>`;
        });
        // Корыто: заднее боковое разбито — затянуто плёнкой на скотче.
        if (l === 0 && c.wins[0]) {
            const w = c.wins[0], d0 = poly(w, 0);
            wins += `<path d="${d0}" fill="${CC.film}" opacity="0.5"/>` +
                `<g class="nh" fill="none" stroke="${CC.film}" stroke-width="${U * 0.9}" opacity="0.8" stroke-linecap="round">` +
                `<path d="M${f(X(510))} -720 Q${f(X(600))} -690 ${f(X(660))} -738 M${f(X(540))} -650 Q${f(X(660))} -676 ${f(X(800))} -640"/></g>` +
                `<g fill="${CC.tape}" stroke="${CC.tapeLo}" stroke-width="3">` +
                [[476, -736, 74, 34, -6], [476, -640, 74, 34, 8], [700, -782, 84, 32, 3], [840, -624, 74, 34, -36]]
                    .map(([x, y, w2, h2, r]) => `<rect x="${f(X(x) - w2 / 2)}" y="${y - h2 / 2}" width="${w2}" height="${h2}" rx="3" transform="rotate(${r} ${f(X(x))} ${y})"/>`).join('') + '</g>';
        }
        return K.T(9, 'glass', wins);
    }
});

if (typeof window !== 'undefined') window.PRIDE_RUN = PRIDE_RUN;
