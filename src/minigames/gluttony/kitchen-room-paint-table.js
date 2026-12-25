// ================= КУХНЯ: СТОЛ =================
// Продолжение KitchenRoomPaint. Размеры — KITCHEN_ROOM.TABLE, те же, что у
// заглушки: стол уже стоит в кадрах (доска, кормёжка), двигать его нельзя.
//
// Игрок про заглушку: ножки «квадратные», без перспективы, тени «мокрые
// пятна». Причины:
//  * ножка была одной передней гранью: камера стоит МЕЖДУ боковыми гранями
//    левых ножек (CAM.x = -0.35 внутри [-0.40; -0.325]), и боковин у них не
//    видно — остаётся плоская полоска. Теперь ножка сужается к полу по
//    внутренним граням (у каждой ножки свой наклон в перспективу), рёбра
//    сняты фаской — светлая и тёмная грань на каждом ребре, — у пола торец
//    и подпятник;
//  * тень была кругом в две ширины ножки с размытием: под задней левой
//    ножкой, спрятанной за передней, такой круг торчал с обеих сторон
//    пятном. Теперь у ножки тугая тень касания (в полширины, почти без
//    размытия) и свет из окна: окно сзади и выше, ножки отбрасывают
//    тени ВПЕРЁД, к камере, расходящиеся и тающие. Столешница от лампы над
//    столом кладёт на пол широкую мягкую тень, под столом — темнее.
//
// Лампа над столом ножек не освещает: её закрывает столешница. Поэтому
// свет на ножках — только окно (сзади-справа) и отсвет комнаты; грань к
// окну светлее, грань под столом темнее.
Object.assign(KitchenRoomPaint, {
    TABLE_LOOK: {
        foot: 0.05,      // ширина ножки у пола (вверху — TABLE.leg)
        inset: 0.05,     // ножки и царга внутрь от края столешницы
        apron: 0.11,     // высота царги
        setback: 0.014,  // царга утоплена от лица ножки
        bevel: 0.006     // фаска на рёбрах ножки
    },

    // Сечение ножки на высоте y: [xa, xb, za, zb]. Внешние грани отвесные,
    // внутренние сходятся к полу (sx, sz — куда внешняя сторона: -1/+1).
    legRect(x, z, sx, sz, y) {
        const T = this.R.TABLE, L = this.TABLE_LOOK, yT = T.h - L.apron;
        const w = y >= yT ? T.leg : L.foot + (T.leg - L.foot) * (y / yT);
        const xa = sx < 0 ? x : x + T.leg - w, za = sz < 0 ? z : z + T.leg - w;
        return [xa, xa + w, za, za + w];
    },

    // ---------- ТЕНИ НА ПОЛУ ----------
    tableShadow() {
        const R = this.R, T = R.TABLE, C = this.C, F = this.top(0), Lk = this.TABLE_LOOK, i = Lk.inset;
        const cz = (T.z0 + T.z1) / 2;
        // Тёплый отсвет лампы на полу вокруг стола. Раньше он ложился
        // последним проходом поверх всего и высветлял пол ПОД столом — туда,
        // куда лампа не достаёт; теперь он под тенями.
        const c = this.ctx;
        c.globalCompositeOperation = 'screen';
        this.fill(this.ellipse(this.top(0.001), 0, cz - 0.2, 1.1, 0.7, 40), this.rad([0, 0, cz - 0.2], this.rz(1.1, cz), [[0, this.A(C.glow, 0.16)], [1, this.A(C.glow, 0)]]));
        c.globalCompositeOperation = 'source-over';
        // Тень столешницы от лампы: лампа над серединой, столешница
        // закрывает её от пола; на полу — та же столешница, раздутая
        // подобием из точки под лампой, с широкой полутенью (абажур большой).
        const L = R.LAMP, yTop = T.h + T.top, k = L.y / (L.y - yTop);
        const sx = x => L.x + (x - L.x) * k, sz = z => L.z + (z - L.z) * k;
        this.soft(this.quad(F, sx(T.x0), sz(T.z0), sx(T.x1), sz(T.z1)), this.A(C.shadow, 0.2), this.rz(0.12, cz));
        // Под самой столешницей — глуше: туда не доходит и отсвет комнаты.
        this.soft(this.quad(F, T.x0 + 0.04, T.z0 + 0.03, T.x1 - 0.04, T.z1 - 0.02), this.A(C.shadow, 0.3), this.rz(0.06, cz));
        // Ножки: тень от окна вперёд и тень касания.
        const W = R.WINDOW, wx = (W.x0 + W.x1) / 2, wz = R.ROOM.z1;
        this.legSpots().forEach(([x, z, sxn, szn]) => {
            const [xa, xb, za, zb] = this.legRect(x, z, sxn, szn, 0);
            const fx = (xa + xb) / 2, fz = (za + zb) / 2, hw = (xb - xa) / 2;
            let dx = fx - wx, dz = fz - wz;
            const n = Math.hypot(dx, dz); dx /= n; dz /= n;
            // У сломанного стола ножки разъехались — тень за ними.
            const off = this.wreck ? this.wreck.legShift(this.P([fx, 0, fz]), sxn) : null;
            if (off) { c.save(); c.translate(off.x, off.y); this.shadowPad = Math.max(0, off.x); }
            const px = -dz, pz = dx;
            // Два вложенных клина: короткий и плотный, длинный и слабый —
            // тень тает и расходится с расстоянием (окно — большой
            // источник, полутень растёт). Каждый клин — размытие при
            // выпечке; третий прибавлял время и не был виден.
            [[0.25, 0.13, 0.03], [0.6, 0.07, 0.08]].forEach(([len, al, bl]) => {
                const e = hw * 0.9 + len * 0.22;
                this.soft([[fx + px * hw, 0, fz + pz * hw], [fx - px * hw, 0, fz - pz * hw],
                           [fx + dx * len - px * e, 0, fz + dz * len - pz * e], [fx + dx * len + px * e, 0, fz + dz * len + pz * e]],
                          this.A(C.shadow, al), this.rz(bl, fz));
            });
            // Касание: в полширины ножки, почти без размытия — ножка
            // стоит, а не висит над пятном.
            this.soft(this.ellipse(F, fx, fz, hw * 1.7, hw * 1.7, 18), this.A(C.shadow, 0.55), this.rz(0.008, fz));
            this.soft(this.ellipse(F, fx, fz, hw * 3, hw * 3, 18), this.A(C.shadow, 0.2), this.rz(0.025, fz));
            if (off) { c.restore(); this.shadowPad = 0; }
        });
    },

    // Углы ножек: [x, z, наружу по x, наружу по z].
    legSpots() {
        const T = this.R.TABLE, i = this.TABLE_LOOK.inset, l = T.leg;
        return [[T.x0 + i, T.z1 - i - l, -1, 1], [T.x1 - i - l, T.z1 - i - l, 1, 1],
                [T.x0 + i, T.z0 + i, -1, -1], [T.x1 - i - l, T.z0 + i, 1, -1]];
    },

    // ---------- НОЖКА ----------
    // part: 'side' — только боковина (до царги), 'front' — лицо, фаски,
    // торец; 'all' — всё.
    legPaint(x, z, sx, sz, part, back) {
        const R = this.R, T = R.TABLE, C = this.C, Lk = this.TABLE_LOOK, cam = R.CAM;
        const yT = T.h - Lk.apron, Y = [0, yT, T.h];
        const S = Y.map(y => this.legRect(x, z, sx, sz, y));
        const W = R.WINDOW, wx = (W.x0 + W.x1) / 2;
        // Под столом темнее: задние ножки целиком в его тени.
        const dim = back ? 0.32 : 0.12;
        const base = this.mix(C.table[500], C.table.lo, dim + 0.2), lit = this.mix(C.table.hi, C.table[500], dim), dark = this.mix(C.table.lo, C.table.edge, 0.35 + dim);
        const zMid = (S[0][2] + S[2][2]) / 2;
        if (part !== 'front') {
            // Боковина, видная камере: та, что смотрит на камеру по x.
            const sideX = cam.x < S[2][0] ? 0 : cam.x > S[2][1] ? 1 : -1;
            if (sideX >= 0) {
                const pts = [];
                for (let k = 0; k < 3; k++) pts.push([S[k][sideX], Y[k], S[k][2]]);
                for (let k = 2; k >= 0; k--) pts.push([S[k][sideX], Y[k], S[k][3]]);
                // К окну грань светлее, от окна — темнее.
                const towardWin = (sideX ? 1 : -1) * (wx - S[0][sideX]) > 0;
                this.fill(pts, this.lin([S[0][sideX], 0, zMid], [S[2][sideX], T.h, zMid],
                    [[0, this.mix(dark, C.shadow, 0.25)], [0.5, towardWin ? base : dark], [0.88, dark], [1, this.mix(dark, C.shadow, 0.45)]]));
                this.edge(pts, zMid, 0.3);
            }
        }
        if (part === 'side') return;
        // Лицо (грань к камере, -z). У задних ножек оно внутреннее и
        // наклонено — сходится к полу и в глубину.
        const face = [[S[0][0], 0, S[0][2]], [S[0][1], 0, S[0][2]], [S[1][1], Y[1], S[1][2]], [S[2][1], T.h, S[2][2]],
                      [S[2][0], T.h, S[2][2]], [S[1][0], Y[1], S[1][2]]];
        const winRight = wx > (S[2][0] + S[2][1]) / 2;
        this.fill(face, this.lin([S[2][0], T.h * 0.5, S[2][2]], [S[2][1], T.h * 0.5, S[2][2]],
            winRight ? [[0, base], [0.7, this.mix(base, lit, 0.5)], [1, lit]] : [[0, lit], [0.3, this.mix(base, lit, 0.5)], [1, base]]));
        // Сверху под столешницей и снизу у пола — темнее (столешница
        // закрывает свет сверху, пол — отсвет снизу).
        const top = this.lin([S[2][0], T.h, S[2][2]], [S[2][0], T.h - 0.22, S[2][2]], [[0, this.A(C.shadow, 0.42)], [1, this.A(C.shadow, 0)]]);
        this.fill(face, top);
        this.fill(face, this.lin([S[0][0], 0, S[0][2]], [S[0][0], 0.16, S[0][2]], [[0, this.A(C.shadow, 0.35)], [1, this.A(C.shadow, 0)]]));
        // Волокна: вдоль ножки, по сужению — тонкие, неровные.
        const r = this.rng(Math.round((x + 2) * 97 + (z + 2) * 31)), c = this.ctx;
        c.lineWidth = this.lw(this.rz(0.0016, zMid));
        for (let g = 0; g < 4; g++) {
            const u = 0.16 + g * 0.22 + (r() - 0.5) * 0.08, ph = r() * 6;
            c.strokeStyle = this.A(C.table.edge, 0.12 + r() * 0.12);
            c.beginPath();
            for (let s = 0; s <= 10; s++) {
                const y = T.h * s / 10, q = this.legRect(x, z, sx, sz, y);
                const p = this.P([q[0] + (q[1] - q[0]) * (u + Math.sin(ph + y * 11) * 0.03), y, q[2]]);
                if (s) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y);
            }
            c.stroke();
        }
        // Фаски на рёбрах: на каждом вертикальном ребре лица — полоска
        // светлая (к окну) или тёмная. Ребро держит объём, даже когда
        // боковины не видно.
        const bv = this.TABLE_LOOK.bevel;
        const strip = (side, col, al) => {
            const pts = [];
            const d = side ? -bv : bv;
            [0, 1, 2].forEach(k => pts.push([S[k][side], Y[k], S[k][2]]));
            [2, 1, 0].forEach(k => pts.push([S[k][side] + d, Y[k], S[k][2]]));
            this.fill(pts, this.A(col, al));
        };
        strip(winRight ? 1 : 0, C.table.hi, back ? 0.35 : 0.75);
        strip(winRight ? 0 : 1, C.table.edge, back ? 0.5 : 0.4);
        // Торец у пола: тёмная полоска подпятника и светлая кромка над ней.
        const f0 = S[0], fy = 0.012;
        const fq = this.legRect(x, z, sx, sz, fy);
        this.fill([[f0[0], 0, f0[2]], [f0[1], 0, f0[2]], [fq[1], fy, fq[2]], [fq[0], fy, fq[2]]], this.mix(C.table.edge, C.shadow, 0.4));
        this.line([fq[0], fy, fq[2]], [fq[1], fy, fq[2]], C.table.hi, this.rz(0.0018, fq[2]), back ? 0.25 : 0.45);
        this.edge(face, zMid, 0.4);
    },

    // ---------- СТОЛ ----------
    tablePaint() {
        const R = this.R, T = R.TABLE, B = R.BOARD, C = this.C, Lk = this.TABLE_LOOK;
        const spots = this.legSpots();
        // Задние ножки — целиком, за царгой.
        spots.slice(0, 2).forEach(([x, z, sx, sz]) => this.legPaint(x, z, sx, sz, 'all', true));
        // Боковины передних ножек — до царги: царга входит в ножку и
        // закрывает дальнюю часть боковины.
        spots.slice(2).forEach(([x, z, sx, sz]) => this.legPaint(x, z, sx, sz, 'side', false));
        this.apronPaint();
        spots.slice(2).forEach(([x, z, sx, sz]) => this.legPaint(x, z, sx, sz, 'front', false));
        this.tableTopPaint();
        // Доска: в игре живая (спрайт), в этюде — на столе.
        if (!this.opts.game) this.boardPaint(B, T.h + T.top);
    },

    // Царга: брусок под столешницей между передними ножками, утоплен от их
    // лица — ножка читается отдельной деталью, а не продолжением доски.
    apronPaint() {
        const T = this.R.TABLE, C = this.C, Lk = this.TABLE_LOOK, i = Lk.inset;
        const z = T.z0 + i + Lk.setback, y0 = T.h - Lk.apron, F = this.front(z);
        const xa = T.x0 + i + T.leg, xb = T.x1 - i - T.leg;
        const q = this.quad(F, xa, y0, xb, T.h);
        this.fill(q, this.lin([0, T.h, z], [0, y0, z], [[0, this.mix(C.table.lo, C.table.edge, 0.5)], [0.3, C.table.lo], [0.85, this.mix(C.table[500], C.table.lo, 0.4)], [1, C.table[500]]]));
        // Свес столешницы кладёт на царгу тень сверху.
        this.ao(F, xa, T.h - 0.05, xb, T.h, 'b1', 0.45);
        // Калёвка — канавка у нижней кромки, и скруглённая кромка ловит свет.
        const yb = y0 + 0.022;
        this.line([xa, yb, z], [xb, yb, z], C.table.edge, this.rz(0.0025, z), 0.55);
        this.line([xa, yb - 0.004, z], [xb, yb - 0.004, z], C.table.hi, this.rz(0.0018, z), 0.5);
        this.line([xa, y0 + 0.003, z], [xb, y0 + 0.003, z], C.table.hi, this.rz(0.002, z), 0.6);
        // По торцам — тень в углу у ножек.
        this.ao(F, xa, y0, xa + 0.04, T.h, 'a0', 0.3);
        this.ao(F, xb - 0.04, y0, xb, T.h, 'a1', 0.3);
        this.edge(q, z, 0.35);
    },

    // Столешница: три доски вдоль, лак, скруглённая передняя кромка.
    tableTopPaint() {
        const T = this.R.TABLE, C = this.C, c = this.ctx;
        const y = T.h + T.top, Tp = this.top(y), r = this.rng(121);
        const boards = 3, cz = (T.z0 + T.z1) / 2;
        for (let k = 0; k < boards; k++) {
            const za = T.z0 + (T.z1 - T.z0) * k / boards, zb = T.z0 + (T.z1 - T.z0) * (k + 1) / boards;
            const tone = this.mix(C.table[500], C.table.hi, 0.18 + r() * 0.36);
            this.fill(this.quad(Tp, T.x0, za, T.x1, zb), this.lin([0, y, zb], [0, y, za], [[0, this.mix(tone, C.table.lo, 0.12)], [1, tone]]));
            // Волокна: тонкие волны и пара «арок» сердцевины на доску.
            c.lineWidth = this.lw(this.rz(0.0014, cz));
            for (let g = 0; g < 5; g++) {
                const zz = za + (zb - za) * (0.12 + g * 0.19), ph = r() * 6, amp = 0.003 + r() * 0.004;
                c.strokeStyle = this.A(C.table.edge, 0.14 + r() * 0.14);
                c.beginPath();
                for (let t = 0; t <= 18; t++) {
                    const xx = T.x0 + (T.x1 - T.x0) * t / 18, q = this.P([xx, y, zz + Math.sin(ph + xx * 8) * amp]);
                    if (t) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y);
                }
                c.stroke();
            }
            const ax = T.x0 + 0.15 + r() * (T.x1 - T.x0 - 0.4), aw = 0.1 + r() * 0.1, az = za + (zb - za) * (0.35 + r() * 0.3);
            for (let a = 0; a < 3; a++) {
                const s = 1 - a * 0.28;
                c.strokeStyle = this.A(C.table.edge, 0.16);
                c.beginPath();
                for (let t = 0; t <= 12; t++) {
                    const u = t / 12 * 2 - 1, q = this.P([ax + u * aw * s, y, az + (1 - u * u) * 0.035 * s - 0.012]);
                    if (t) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y);
                }
                c.stroke();
            }
            // Шов между досками: тёмная щель и светлая кромка ближней доски.
            if (k) {
                this.line([T.x0, y, za], [T.x1, y, za], C.table.edge, this.rz(0.0025, za), 0.7);
                this.line([T.x0, y, za - 0.004], [T.x1, y, za - 0.004], C.table.hi, this.rz(0.0018, za), 0.55);
            }
        }
        this.grain(this.quad(Tp, T.x0, T.z0, T.x1, T.z1), 0.06);
        // Лак: окно отражается мягкой полосой у дальнего края.
        const W = this.R.WINDOW;
        this.fill(this.quad(Tp, W.x0 - 0.05, T.z1 - 0.2, W.x1 - 0.1, T.z1 - 0.02),
            this.lin([0, y, T.z1 - 0.02], [0, y, T.z1 - 0.2], [[0, this.A(C.sun, 0.22)], [1, this.A(C.sun, 0)]]));
        // Передняя кромка: скругление — свет сверху, тень снизу.
        const Fe = this.front(T.z0);
        this.fill(this.quad(Fe, T.x0, T.h, T.x1, y), this.lin([0, y, T.z0], [0, T.h, T.z0],
            [[0, C.table.hi], [0.25, C.table[500]], [0.75, C.table.lo], [1, C.table.edge]]));
        this.line([T.x0, y - 0.004, T.z0], [T.x1, y - 0.004, T.z0], C.sun, this.rz(0.003, T.z0), 0.55);
        this.line([T.x0, T.h + 0.003, T.z0], [T.x1, T.h + 0.003, T.z0], C.shadow, this.rz(0.003, T.z0), 0.35);
        this.edge([[T.x0, T.h, T.z0], [T.x1, T.h, T.z0], [T.x1, y, T.z0], [T.x1, y, T.z1], [T.x0, y, T.z1], [T.x0, y, T.z0]], T.z0, 0.45);
    }
});
