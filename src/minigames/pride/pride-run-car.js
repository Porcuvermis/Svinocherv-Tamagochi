// ================= ТЩЕСЛАВИЕ: МАШИНА У СТАРТА — РИСУНОК =================
// Продолжение PRIDE_RUN (pride-run.js). Машина стоит на поперечной дороге у
// начала ковра — ПОПЕРЁК дорожки, к камере боком, пассажирская дверь открыта
// над ковром: так звезду и высаживают на премьере. Раньше машина стояла на
// самом ковре задом к камере — читалось «припарковались на дорожке», а не
// «привезли» (решение игрока 18.12).
//
// ---------- РАКУРС ----------
// Камера выше крыши (2.6 м против 1.4), поэтому машину видно чуть сверху:
// над боком — полоски капота, лобового стекла, крыши, сходящиеся к точке
// схода. Без них бок — плоская вырезка из журнала. Ракурс «запечён» в лист
// на глубине старта: дальше машина мельчает, и неточность полосок уходит
// вместе с ней. Всё строится одной функцией pr(x, y, d): d — глубина от
// борта вглубь (местные единицы), и тем же счётом открытая дверь выходит к
// камере — ниже и крупнее, чем борт.
//
// ---------- КУЗОВА ----------
// Четыре ступени покупки — четыре кузова. Первая — дешёвый побитый хэтчбек:
// собран с разборки (крыло другого цвета, дверь в грунте), ржавые арки,
// штампованные диски без колпака, скотч на бампере, плёнка вместо стекла,
// корма просела. Нарисован он так же тщательно, как лимузин: дешевизна — в
// силуэте и деталях, а не в качестве рисунка.
//
// Координаты — местные единицы человека из толпы (1000 — рост, 1.7 м; земля
// в нуле). x = 0 — середина проёма двери: машина ставится в кадр по центру
// ковра, и ковёр приходит ровно к двери.
Object.assign(PRIDE_RUN, {
    CAR_BAKE: 36.6,     // F + глубина борта на старте (pride.js: Z_START + CURB_D + CAR_GAP)
    CAR_DU: 0.0047,     // единиц глубины дорожки на местную единицу (1 = 0.36 м)
    CAR_K: 0.5,         // масштаб машины на листе: ей хватает и половины
                        // плотности столбика — она дальше и не подходит к камере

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
    // [x, y, скругление, полоска сверху: p — краска, g — стекло, t — бампер].
    // wins — окна, которые остаются на месте (окно открытой двери уехало с
    // ней). door — проём (x0 — петли спереди), shape и win — дверь в своих
    // координатах (u — от петли назад, v — высота).
    CARS: [
        {   // 0 — побитый трёхдверный хэтчбек
            W: 950, r: 150, rim: 96, xf: -570, xr: 830, clear: -142, arch: 192, sag: 0.9,
            prof: [[-955, -152, 0], [-985, -200, 28], [-990, -318, 20, 't'], [-962, -334, 10], [-952, -470, 30, 'p'],
                   [-420, -540, 60, 'g'], [-140, -808, 70, 'p'], [860, -812, 60, 'g'], [1060, -585, 24], [1080, -372, 14, 't'],
                   [1110, -360, 14], [1114, -170, 22], [1090, -152, 0]],
            wins: [[[490, -566, 8], [490, -770, 10], [795, -772, 40], [905, -640, 30], [935, -592, 8]]],
            door: { x0: -330, x1: 420, belt: -556, bot: -168, top: -770,
                    open: [[-330, -205, 6], [-330, -556, 4], [-372, -556, 4], [-150, -768, 30], [420, -772, 6], [420, -205, 6]],
                    win: [[-30, -566], [190, -764], [735, -764], [735, -566]] },
            front: [-994, -760, -318, -150], rear: [905, 1118, -372, -150], bumper: 'trim',
            head: [-972, -440, 62, 70], tail: [1066, -568, 40, 170], amberF: [-985, -330], amberS: [-735, -440],
            mirror: 'door', handle: [], wheel: 'steel'
        },
        {   // 1 — приличный четырёхдверный седан, открыта задняя дверь
            W: 1040, r: 168, rim: 118, xf: -820, xr: 780, clear: -160, arch: 205,
            prof: [[-1310, -172, 0], [-1338, -222, 30], [-1342, -360, 24, 't'], [-1312, -380, 12], [-1300, -486, 40, 'p'],
                   [-560, -562, 70, 'g'], [-200, -830, 90, 'p'], [560, -836, 90, 'g'], [900, -612, 60, 'p'], [1340, -588, 40],
                   [1365, -420, 18, 't'], [1374, -400, 12], [1376, -192, 24], [1350, -172, 0]],
            wins: [[[-520, -576, 8], [-215, -790, 40], [-40, -792, 6], [-40, -578, 6]],
                   [[715, -596, 6], [700, -650, 10], [560, -790, 30], [610, -790, 10], [800, -620, 20], [800, -598, 6]]],
            door: { x0: 40, x1: 680, belt: -584, bot: -186, top: -792,
                    open: [[40, -225, 6], [40, -792, 8], [520, -794, 40], [680, -594, 8], [650, -340, 30], [560, -225, 8]],
                    win: [[12, -592], [12, -782], [470, -782], [632, -600]] },
            front: [-1344, -1110, -380, -172], rear: [1180, 1378, -420, -172], bumper: 'body',
            head: [-1322, -480, 70, 64], tail: [1350, -570, 34, 120], amberF: [-1336, -372], amberS: [-1080, -470],
            mirror: [-470, -620], handle: [[-200, -540], [600, -548]], wheel: 'alloy', chrome: true
        },
        {   // 2 — спорткар: низкий, длинный капот, покатая корма, крыло
            W: 1080, r: 190, rim: 150, xf: -760, xr: 700, clear: -128, arch: 215,
            prof: [[-1238, -132, 0], [-1268, -170, 30], [-1276, -262, 30, 't'], [-1250, -292, 40, 'p'],
                   [-420, -470, 80, 'g'], [-70, -700, 100, 'p'], [300, -706, 140, 'g'], [1050, -500, 80, 'p'],
                   [1290, -470, 30], [1306, -330, 20, 't'], [1312, -200, 24], [1286, -132, 0]],
            wins: [[[350, -500, 6], [350, -680, 10], [470, -676, 30], [640, -540, 30], [610, -500, 6]]],
            door: { x0: -400, x1: 300, belt: -488, bot: -150, top: -690,
                    open: [[-400, -190, 8], [-400, -470, 6], [-440, -476, 6], [-110, -688, 50], [300, -694, 8], [300, -190, 8]],
                    win: [[-20, -500], [280, -684], [700, -684], [700, -500]] },
            front: [-1280, -1020, -262, -132], rear: [1080, 1314, -330, -132], bumper: 'body',
            head: [-1255, -300, 110, 40], tail: [1290, -460, 30, 90], amberF: [-1270, -250], amberS: [-1000, -330],
            mirror: 'door', handle: [], wheel: 'sport', intake: [380, 640, -420, -280], spoiler: true
        },
        {   // 3 — лимузин: вытянут, три окна вдоль, хром, задняя дверь
            W: 1090, r: 175, rim: 128, xf: -1750, xr: 1060, clear: -165, arch: 210,
            prof: [[-2282, -176, 0], [-2306, -224, 30], [-2312, -372, 24, 't'], [-2282, -388, 12], [-2270, -502, 40, 'p'],
                   [-1520, -578, 70, 'g'], [-1180, -842, 90, 'p'], [1040, -846, 90, 'g'], [1300, -622, 60, 'p'], [1560, -602, 40],
                   [1586, -432, 18, 't'], [1592, -202, 24], [1566, -176, 0]],
            wins: [[[-1480, -592, 8], [-1200, -800, 40], [-1010, -802, 6], [-1010, -594, 6]],
                   [[-950, -594, 6], [-950, -802, 6], [-330, -802, 6], [-330, -594, 6]],
                   [[-270, -594, 6], [-270, -802, 6], [300, -802, 6], [300, -594, 6]],
                   [[930, -604, 6], [930, -800, 10], [1030, -800, 30], [1180, -630, 20], [1180, -606, 6]]],
            door: { x0: 350, x1: 880, belt: -598, bot: -190, top: -802,
                    open: [[350, -228, 6], [350, -802, 8], [880, -802, 8], [880, -228, 6]],
                    win: [[14, -606], [14, -792], [516, -792], [516, -606]] },
            front: [-2316, -2070, -388, -176], rear: [1380, 1596, -432, -176], bumper: 'chrome',
            head: [-2292, -492, 76, 70], tail: [1566, -594, 34, 150], amberF: [-2304, -380], amberS: [-2040, -480],
            mirror: [-1440, -640], handle: [[-700, -560], [700, -566]], wheel: 'chrome', chrome: true, limo: true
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
        const T = c.tail;
        return {
            l: this.carBody(level), sx, W: c.W,
            x0: Math.min(...xs), x1: Math.max(...xs), top: Math.min(...ys),
            head: pr(c.head[0], c.head[1] + c.head[3] / 2),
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

    // ================= МАШИНА =================
    car(level) {
        const K = this.KS, C = PALETTE.redCarpet, CC = C.car, P = PALETTE, f = K.f;
        const l = this.carBody(level), c = this.CARS[l];
        const sx = -(c.door.x0 + c.door.x1) / 2;
        const body = CC.body[l];
        const paint = l === 0 ? 'paint' : 'carpaint';
        const U = 7, line = (k) => (STROKE[k] * U).toFixed(1);
        const ink = `stroke="${P.ink}" stroke-linejoin="round"`;
        // Точка: сдвиг к двери и ракурс. Все фигуры строятся через неё.
        const pr = (x, y, d) => this.carPr(x + sx, y, d || 0);
        const poly = (pts, d, open) => this.carPath(pts.map(p => { const q = pr(p[0], p[1], d); return [q[0], q[1], p[2] || 0]; }), open);
        const X = (x) => x + sx;
        const clipId = K.gid('cc');
        const clipped = (inner) => `<g clip-path="url(#${clipId})">${inner}</g>`;
        let s = '';

        // ---------- СИЛУЭТ БОКА ----------
        // Верхний контур скруглённой ломаной, низ — порог и две арки.
        const wy = -c.r, ax = (dy) => Math.sqrt(Math.max(0, c.arch * c.arch - dy * dy));
        const aX = ax(c.clear - wy);
        const sideD = (() => {
            const top = poly(c.prof, 0, true);
            const A = (xc) => `L${f(X(xc + aX))} ${c.clear}A${c.arch} ${c.arch} 0 1 0 ${f(X(xc - aX))} ${c.clear}`;
            return top + A(c.xr) + A(c.xf) + 'Z';
        })();
        // Корыто просело на задних пружинах: кузов повёрнут вокруг переднего
        // колеса, колёса стоят ровно.
        const tilt = c.sag ? ` transform="rotate(${c.sag} ${f(X(c.xf))} ${wy})"` : '';

        s += `<defs><clipPath id="${clipId}"><path d="${sideD}"/></clipPath></defs>`;

        // ---------- ТЕНЬ ПОД ДНИЩЕМ ----------
        // Между колёсами видно землю под машиной — она в тени.
        s += K.T(0, 'asphalt', `<path d="M${f(X(c.xf))} ${c.clear + 6} H${f(X(c.xr))} V0 H${f(X(c.xf))} Z" fill="${CC.under}" opacity="0.85"/>`);

        // ---------- ВЕРХ: КАПОТ, СТЕКЛА, КРЫША ----------
        // Полоски между ближним контуром и дальним (тот же контур на дальнем
        // борту, ужатый к точке схода). Крыша уже кузова (завал боковин).
        let top = '';
        const inset = (p) => (p[3] === 'g' || (p[1] < -700) ? 150 : 60);
        for (let i = 0; i + 1 < c.prof.length; i++) {
            const a = c.prof[i], b = c.prof[i + 1];
            if (!a[3]) continue;
            const A0 = pr(a[0], a[1], 0), B0 = pr(b[0], b[1], 0);
            const A1 = pr(a[0], a[1], c.W - inset(a)), B1 = pr(b[0], b[1], c.W - inset(b));
            const fill = a[3] === 'g' ? CC.glassHi : a[3] === 't' ? (c.bumper === 'trim' ? CC.trim[300] : c.bumper === 'chrome' ? CC.chrome : body[500]) : body[300];
            top += `<path d="M${f(A0[0])} ${f(A0[1])}L${f(B0[0])} ${f(B0[1])}L${f(B1[0])} ${f(B1[1])}L${f(A1[0])} ${f(A1[1])}Z" fill="${fill}"` +
                ` stroke="${fill}" stroke-width="3" stroke-linejoin="round"/>`;
        }
        // Дальний край верха — контуром: силуэт машины целиком.
        const farTop = [];
        for (let i = 0; i < c.prof.length; i++) {
            const p = c.prof[i];
            if (p[3] || (i && c.prof[i - 1][3])) farTop.push(pr(p[0], p[1], c.W - inset(p)));
        }
        if (farTop.length > 1) top += `<path d="M${farTop.map(q => f(q[0]) + ' ' + f(q[1])).join('L')}" fill="none" ${ink} stroke-width="${line('structure')}"/>`;
        s += `<g${tilt}>` + K.T(11, paint, top);
        // Лобовое стекло сверху — отражение неба полосой, на крыше — выгоревший лак.
        if (l === 0) {
            const r0 = pr(200, -812, 300), r1 = pr(520, -812, 520);
            s += `<g class="nh"><ellipse cx="${f(r0[0])}" cy="${f(r0[1])}" rx="140" ry="16" fill="${body[300]}" opacity="0.9"/>` +
                 `<ellipse cx="${f(r1[0])}" cy="${f(r1[1])}" rx="90" ry="10" fill="${CC.primer[300]}" opacity="0.5"/></g>`;
        }
        s += '</g>';

        // ---------- НИШИ АРОК И КОЛЁСА ----------
        [c.xf, c.xr].forEach((xc, i) => {
            const cx = X(xc);
            s += K.T(2, 'rubber', `<circle cx="${f(cx)}" cy="${wy}" r="${c.arch - 4}" fill="${CC.under}"/>`);
            s += this.carWheel(cx, wy, c, l, i);
        });

        // ---------- БОК ----------
        // Заливка, потом профиль высот: бок выпуклый, самая выпуклая точка —
        // «плечо» чуть ниже окон, к порогу кузов заваливается внутрь.
        const beltY = c.door.belt;
        let side = `<path d="${sideD}" fill="${body[500]}"/>`;
        if (l === 0) {
            // Крыло с разборки — другого цвета, до щели двери.
            side += clipped(`<rect x="${f(X(-1100))}" y="${beltY - 40}" width="${f(c.door.x0 + 1100 - 8)}" height="${-beltY + 40}" fill="${CC.fender[500]}"/>`);
        }
        // Профиль поперёк: у окон чуть ниже плеча, плечо — вершина, к порогу
        // спад ниже исходного (кузов уходит под днище).
        const xA = X(c.prof[0][0] - 60), wA = c.prof[c.prof.length - 3][0] - c.prof[0][0] + 160;
        side += clipped(this.carProfH(xA, c.door.top - 60, wA, c.clear - c.door.top + 80, 12,
            [[0, 0], [(beltY - c.door.top + 40) / (c.clear - c.door.top + 80), 1.5], [(beltY - c.door.top + 120) / (c.clear - c.door.top + 80), 5],
             [0.82, 3], [1, -2]]));
        s += `<g${tilt}>` + K.T(12, paint, side);

        // Плечо — светлая линия вдоль кузова и тень под ним.
        const sh = beltY + 42;
        s += `<g class="nh" fill="none" stroke-linecap="round">` +
            `<path d="M${f(X(c.prof[4][0] + 40))} ${sh - 8} L${f(X(c.prof[c.prof.length - 4][0] - 40))} ${sh}" stroke="${l === 0 ? CC.primer[300] : body[300]}" stroke-width="${U * 2.4}" opacity="${l === 0 ? 0.35 : 0.6}" clip-path="url(#${clipId})"/>` +
            `<path d="M${f(X(c.prof[4][0] + 40))} ${sh + 16} L${f(X(c.prof[c.prof.length - 4][0] - 40))} ${sh + 24}" stroke="${body[700]}" stroke-width="${U * 2}" opacity="0.5" clip-path="url(#${clipId})"/></g>`;
        // Щели панелей — щелью (pit): крыло, задняя дверь, лючок бензобака.
        let seams = `M${f(X(c.door.x0 - 8))} ${c.clear - 20} V${beltY}`;
        if (c.door.x1 < c.xr - c.arch) seams += ` M${f(X(c.door.x1 + 8))} ${c.clear - 20} V${beltY}`;
        if (l === 1) seams += ` M${f(X(-60))} ${c.clear - 20} V${beltY}`;
        if (l === 3) seams += ` M${f(X(-1000))} ${c.clear - 20} V${beltY}`;
        s += `<g class="pit" fill="none" stroke="${body[700]}" stroke-width="${line('detail')}">` +
             `<path d="${seams}"/>${l ? `<circle cx="${f(X(c.xr - c.arch - 70))}" cy="${beltY + 90}" r="40"/>` : ''}</g>`;
        s += this.carSideExtras(c, l, X, pr, poly, clipped, U, line);
        // Контур бока.
        s += `<path d="${sideD}" fill="none" ${ink} stroke-width="${line('contour')}"/>`;
        s += '</g>';

        // ---------- ОКНА ----------
        // Сквозь стекло виден салон и дальние окна (небо за машиной):
        // без этого стекло — тёмная заплатка, а не окно.
        let wins = '';
        c.wins.forEach((w, i) => {
            const d0 = poly(w, 0);
            const id = K.gid('cw');
            const far = poly(w.map(p => [p[0], p[1] - 10, p[2]]), c.W - 150);
            let inner = `<path d="${d0}" fill="${CC.inner}"/>` +
                `<path d="${far}" fill="${C.sky[300]}" opacity="${l === 3 ? 0.25 : 0.42}"/>`;
            // Подголовники — тёмными пятнами на светлом дальнем окне.
            const mx = w.reduce((a, p) => a + p[0], 0) / w.length;
            const hr = pr(mx, -660, c.W * 0.55);
            if (!(l === 0 && i === 0)) inner += `<rect x="${f(hr[0] - 50)}" y="${f(hr[1] - 60)}" width="100" height="110" rx="34" fill="${l === 3 ? CC.leather[500] : CC.seat[500]}" opacity="${l === 3 ? 0.5 : 1}"/>`;
            // Стекло: тонировка поверх и отражение — косая полоса зарева.
            const bb = w.reduce((a, p) => [Math.min(a[0], p[0]), Math.max(a[1], p[0]), Math.min(a[2], p[1]), Math.max(a[3], p[1])], [1e9, -1e9, 1e9, -1e9]);
            const gx = X(bb[0]), gw = bb[1] - bb[0];
            inner += `<path d="${d0}" fill="${CC.glass}" opacity="${l === 3 ? 0.82 : 0.4}"/>` +
                `<path class="nh" d="M${f(gx + gw * 0.3)} ${bb[2]} L${f(gx + gw * 0.55)} ${bb[2]} L${f(gx + gw * 0.25)} ${bb[3]} L${f(gx)} ${bb[3]} Z" fill="${CC.glassHi}" opacity="0.32"/>`;
            wins += `<defs><clipPath id="${id}"><path d="${d0}"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g>` +
                `<path d="${d0}" fill="none" stroke="${c.chrome ? CC.chrome : CC.trim[700]}" stroke-width="${U * (c.chrome ? 3 : 2.4)}"/>`;
        });
        // Корыто: заднее боковое разбито — затянуто плёнкой на скотче.
        if (l === 0) {
            const w = c.wins[0], d0 = poly(w, 0);
            wins += `<path d="${d0}" fill="${CC.film}" opacity="0.55"/>` +
                `<g class="nh" fill="none" stroke="${CC.tapeLo}" stroke-width="${U}" opacity="0.6">` +
                `<path d="M${f(X(520))} -700 Q${f(X(640))} -660 ${f(X(700))} -720 M${f(X(560))} -620 Q${f(X(700))} -650 ${f(X(860))} -610"/></g>` +
                `<g fill="${CC.tape}">` +
                [[505, -700, 60, 40, -8], [505, -600, 60, 40, 6], [760, -760, 70, 36, 4], [880, -620, 60, 40, -30]]
                    .map(([x, y, w2, h2, r]) => `<rect x="${f(X(x) - w2 / 2)}" y="${y - h2 / 2}" width="${w2}" height="${h2}" rx="4" transform="rotate(${r} ${f(X(x))} ${y})"/>`).join('') + '</g>';
        }
        s += `<g${tilt}>` + K.T(9, 'glass', wins) + '</g>';

        // ---------- ПРОЁМ ОТКРЫТОЙ ДВЕРИ ----------
        s += `<g${tilt}>` + this.carOpening(c, l, X, pr, poly, U, line, ink) + '</g>';

        // ---------- БАМПЕРЫ, ФОНАРИ, ЗЕРКАЛО, РУЧКИ ----------
        s += `<g${tilt}>` + this.carTrim(c, l, X, pr, poly, clipped, U, line, ink) + '</g>';

        // ---------- ОТКРЫТАЯ ДВЕРЬ ----------
        s += this.carDoor(c, l, X, U, line, ink);
        return s;
    }
});

if (typeof window !== 'undefined') window.PRIDE_RUN = PRIDE_RUN;
