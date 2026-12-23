// ================= КУХНЯ: ХОЛОДИЛЬНИК =================
// Продолжение KitchenRoomPaint. Корпус и нутро — в выпечке (fridgePaint),
// двери — в живом слое (fridgeDoors): они открываются анимацией, а нутро за
// ними неподвижно. Перепекать весь кадр на каждый шаг двери — 20–100 мс на
// кадр; рисовать две двери — единицы миллисекунд.
//
// Ретро: скруглённый эмалевый корпус, хромовые ручки на стойках, магниты и
// детский рисунок. Петли слева: открытая дверь встаёт вдоль левой стены, и
// камера (она правее) видит её внутреннюю сторону с полками.
Object.assign(KitchenRoomPaint, {

    FRIDGE_T: 0.05,          // толщина двери; нутро начинается за ней
    FRIDGE_OPEN: 0.53,       // открыта до конца — 0.53·π ≈ 95°
    // Скругления углов: верх корпуса и верхней двери, низ корпуса и нижней
    // двери, стык дверей. Корпус под дверьми — ТЕХ ЖЕ скруглений: раньше
    // двери были скруглены, а корпус под ними прямоугольный, и в углах и в
    // щели между дверями белели его углы — «дыры» (игрок, 12.2026).
    FRIDGE_R: { top: 0.08, bot: 0.06, mid: 0.018 },
    // Корпус стоит на полу на ножках: низ корпуса — FRIDGE_FOOT над полом,
    // под нижней дверью (с 0.07) — решётка вентиляции в самом корпусе.
    // Раньше под дверью была «зелёная полоса» — цоколь цвета щели шкафов, а
    // бок обрывался на высоте двери, и под ним торчал шкаф.
    FRIDGE_FOOT: 0.018,

    // Скруглённый прямоугольник с разными скруглениями низа (rb) и верха (rt).
    rr2(F, a0, b0, a1, b1, rb, rt, n) {
        const out = [], m = n || 6, lim = r => Math.max(0.0005, Math.min(r, (a1 - a0) / 2, (b1 - b0) / 2));
        const arc = (ca, cb, r, s) => { for (let i = 0; i <= m; i++) { const t = s + (Math.PI / 2) * i / m; out.push(F(ca + r * Math.cos(t), cb + r * Math.sin(t))); } };
        rb = lim(rb); rt = lim(rt);
        arc(a0 + rb, b0 + rb, rb, Math.PI);
        arc(a1 - rb, b0 + rb, rb, Math.PI * 1.5);
        arc(a1 - rt, b1 - rt, rt, 0);
        arc(a0 + rt, b1 - rt, rt, Math.PI / 2);
        return out;
    },
    // Толщина плиты со скруглёнными углами: контур лица (outline, точки в
    // объёме, по кругу) протянут на v вглубь. Каждый отрезок контура даёт
    // грань; видны те, чья нормаль смотрит на камеру. Свет — по нормали
    // грани, так что скругление угла само собой становится перетекающей
    // полосой от бока к верху. Бок корпуса раньше был отдельной плашкой со
    // своим скруглением и обводкой — «живёт отдельно от холодильника»
    // (игрок, 12.2026): у бока и лица теперь один контур.
    sweep(outline, v, opts) {
        const C = this.C, cam = this.R.CAM, o = opts || {}, n = outline.length;
        let cx = 0, cy = 0, cz = 0;
        outline.forEach(p => { cx += p[0] / n; cy += p[1] / n; cz += p[2] / n; });
        const L = [0.62, 0.62, -0.48], c = this.ctx, back = [];
        for (let i = 0; i < n; i++) {
            const p0 = outline[i], p1 = outline[(i + 1) % n];
            const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, mz = (p0[2] + p1[2]) / 2;
            // Нормаль грани: поперёк отрезка в плоскости лица, от середины наружу.
            const sx = p1[0] - p0[0], sy = p1[1] - p0[1], sz = p1[2] - p0[2];
            let nx = sy * v[2] - sz * v[1], ny = sz * v[0] - sx * v[2], nz = sx * v[1] - sy * v[0];
            if (nx * (mx - cx) + ny * (my - cy) + nz * (mz - cz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
            const ln = Math.hypot(nx, ny, nz) || 1; nx /= ln; ny /= ln; nz /= ln;
            const vis = (cam.x - mx - v[0] / 2) * nx + (cam.y - my - v[1] / 2) * ny + (cam.z - mz - v[2] / 2) * nz > 0;
            if (!vis) continue;
            const lit = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
            const col = this.mix(C.fridge.lo, C.fridge.hi, Math.min(1, 0.2 + 0.85 * lit));
            const q = [p0, p1, [p1[0] + v[0], p1[1] + v[1], p1[2] + v[2]], [p0[0] + v[0], p0[1] + v[1], p0[2] + v[2]]];
            // Вглубь грань темнеет: дальний край в тени стены и двери.
            this.fill(q, o.flat ? col : this.lin([mx, my, mz], [mx + v[0], my + v[1], mz + v[2]], [[0, col], [1, this.mix(col, C.fridge.deep, o.fade == null ? 0.35 : o.fade)]]));
            // Грань чуть шире, чем есть, обводкой своего же цвета: без этого
            // между соседними гранями сквозят волосяные щели.
            c.strokeStyle = c.fillStyle; c.lineWidth = this.lw(0); c.stroke();
            back.push({ i, q });
        }
        if (!back.length) return;
        // Блик на ребре лица и контур по дальнему краю — сплошными линиями
        // по подряд идущим граням: поштучные отрезки ложились пунктиром.
        const runs = [];
        back.forEach(g => {
            const r = runs[runs.length - 1];
            if (r && r[r.length - 1].i === g.i - 1) r.push(g); else runs.push([g]);
        });
        if (runs.length > 1 && runs[0][0].i === 0 && runs[runs.length - 1][runs[runs.length - 1].length - 1].i === n - 1) {
            runs[0] = runs.pop().concat(runs[0]);
        }
        const line = (pts, style, w) => {
            c.strokeStyle = style; c.lineWidth = w;
            c.beginPath();
            pts.forEach((p, k) => { const q = this.P(p); if (k) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
            c.stroke();
        };
        c.lineCap = 'round'; c.lineJoin = 'round';
        runs.forEach(r => {
            const z = r[0].q[0][2];
            line([r[0].q[0]].concat(r.map(g => g.q[1])), this.A(C.frame.hi, o.rim == null ? 0.55 : o.rim), this.lw(this.rz(0.006, z)));
            line([r[0].q[3]].concat(r.map(g => g.q[2])), this.A(C.shadow, 0.3), this.lw(this.rz(0.005, z)));
        });
        c.lineCap = 'butt'; c.lineJoin = 'miter';
    },

    // Фигура с дырами (even-odd): обод корпуса вокруг проёмов.
    fillHoles(outer, holes, style) {
        const c = this.ctx, add = pts => pts.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
        c.beginPath();
        add(outer); c.closePath();
        holes.forEach(h => { add(h); c.closePath(); });
        c.fillStyle = style;
        c.fill('evenodd');
    },

    // ---------- КОРПУС И НУТРО (выпечка) ----------
    fridgePaint() {
        const R = this.R, Fr = R.FRIDGE, C = this.C, t = this.FRIDGE_T;
        const side = this.side(Fr.x1);
        this.soft(this.quad(this.front(Fr.z0 + 0.02), Fr.x0 - 0.04, 0, Fr.x0 + 0.06, Fr.h), this.A(C.shadow, 0.35), 20);
        // Бок к окну — толщина корпуса тем же контуром, что лицо (обод):
        // прямой бок и скруглённые углы сверху и снизу одним телом.
        const zf = Fr.z0 + t, Rr = this.FRIDGE_R, ft = this.FRIDGE_FOOT;
        // Тень корпуса на полу: под ним и вдоль бока.
        this.soft([[Fr.x0, 0.001, zf], [Fr.x1 + 0.02, 0.001, zf], [Fr.x1 + 0.05, 0.001, Fr.z1], [Fr.x0, 0.001, Fr.z1]], this.A(C.shadow, 0.45), 10);
        this.sweep(this.rr2(this.front(zf), Fr.x0, ft, Fr.x1, Fr.h, 0.012, Rr.top, 8), [0, 0, Fr.z1 - zf]);
        this.ao(side, zf, ft, Fr.z1, 0.3, 'b0', 0.22);
        // Тень от двери на бок у переднего ребра: дверь толще обода.
        this.ao(side, zf, 0.1, zf + 0.08, Fr.h - Rr.top, 'a0', 0.12);
        this.grain(this.quad(side, zf, ft, Fr.z1, Fr.h - Rr.top), 0.03);
        // Ниже столешницы бок стоит в 4 см от шкафа: свет окна (справа) туда
        // не доходит. Светлым он читался щелью, сквозь которую видно стену.
        const kt = R.COUNTER.h + R.COUNTER.top;
        this.fill(this.quad(side, zf, ft, Fr.z1, kt), this.lin([Fr.x1, 0, zf], [Fr.x1, 0, Fr.z1], [[0, this.A(C.shadow, 0.12)], [1, this.A(C.shadow, 0.4)]]));
        this.ao(side, zf, kt - 0.06, Fr.z1, kt, 'b1', 0.15);
        // Ножки под передними углами — тёмные, в тени корпуса.
        [Fr.x0 + 0.05, Fr.x1 - 0.05].forEach(x => this.fill(this.quad(this.front(zf + 0.02), x - 0.02, 0, x + 0.02, ft + 0.002), this.mix(C.fridge.deep, C.shadow, 0.55)));
        this.fridgeCavity();
        this.fridgeKick();
    },

    // Панель-решётка под нижней дверью — коробка заподлицо с дверью, корпус
    // сверху. Утопленная на глубину обода, она пряталась бы под дверью:
    // камера смотрит сверху, и дверь (на 5 см ближе) закрывает всё ниже.
    fridgeKick() {
        const Fr = this.R.FRIDGE, C = this.C, ft = this.FRIDGE_FOOT;
        const z = Fr.z0 + 0.012, zb = Fr.z0 + this.FRIDGE_T, a0 = Fr.x0 + 0.03, a1 = Fr.x1 - 0.012, b1 = 0.064;
        const F = this.front(z), dark = this.mix(C.fridge.deep, C.shadow, 0.45);
        this.fill(this.quad(this.side(a1), z, ft, zb, b1), this.mix(dark, C.shadow, 0.3));
        const plate = this.rr(F, a0, ft, a1, b1, 0.006, 3);
        this.fill(plate, this.lin(F(a0, b1), F(a0, ft), [[0, this.mix(C.fridge.lo, dark, 0.4)], [1, dark]]));
        // Прорези: тёмные щели со светлой кромкой снизу.
        for (let k = 0; k < 3; k++) {
            const yy = ft + 0.012 + k * 0.012;
            this.fill(this.quad(F, a0 + 0.05, yy, a1 - 0.05, yy + 0.005), this.A(C.shadow, 0.55));
            this.fill(this.quad(F, a0 + 0.05, yy - 0.0015, a1 - 0.05, yy), this.A(C.fridge.lo, 0.6));
        }
        this.edge(plate, z, 0.35, 0.003);
    },

    // Нутро видно, только пока открыты двери, но печётся всегда: закрытые
    // двери живого слоя его просто накрывают.
    fridgeCavity() {
        const R = this.R, Fr = R.FRIDGE, S = R.SHELVES, C = this.C, w = Fr.wall, t = this.FRIDGE_T;
        const zf = Fr.z0 + t, ix0 = Fr.x0 + w, ix1 = Fr.x1 - w, iz1 = Fr.z1 - w;
        const inside = C.fridge.inside, dim = this.mix(C.fridge.inside, C.fridge.lo, 0.4);
        // Всё нутро — только сквозь проёмы обода. Без обрезки задняя стенка
        // (в перспективе она дальше и правее проёма) вылезала за корпус
        // полосой — «зазор, сквозь который видно нутро» (игрок, 12.2026).
        const Ff = this.front(zf), c0 = this.ctx;
        const lowTop0 = Fr.split - w, upBot0 = Fr.split + w, upTop0 = Fr.h - w;
        const holeLo = this.rr(Ff, ix0, 0.1, ix1, lowTop0, 0.025, 4), holeHi = this.rr(Ff, ix0, upBot0, ix1, upTop0, 0.025, 4);
        c0.save();
        c0.beginPath();
        [holeLo, holeHi].forEach(h => { h.forEach((p, i) => { const q = this.P(p); if (i) c0.lineTo(q.x, q.y); else c0.moveTo(q.x, q.y); }); c0.closePath(); });
        c0.clip();
        const cell = (y0, y1, frost) => {
            const wall = frost ? this.mix(inside, C.cool, 0.6) : inside;
            this.fill(this.quad(this.front(iz1), ix0, y0, ix1, y1), this.lin([0, y1, iz1], [0, y0, iz1], [[0, wall], [1, dim]]));
            this.fill(this.quad(this.side(ix0), zf, y0, iz1, y1), this.lin([ix0, 0, zf], [ix0, 0, iz1], [[0, this.mix(dim, C.fridge.deep, 0.25)], [1, wall]]));
            this.fill(this.quad(this.top(y0), ix0, zf, ix1, iz1), this.lin([0, y0, zf], [0, y0, iz1], [[0, dim], [1, wall]]));
            // Потолок отсека виден снизу, только если он выше глаза.
            if (R.CAM.y < y1) this.fill(this.quad(this.top(y1), ix0, zf, ix1, iz1), this.lin([0, y1, zf], [0, y1, iz1], [[0, dim], [1, wall]]));
            this.ao(this.front(iz1 - 0.001), ix0, y0, ix0 + 0.12, y1, 'a0', 0.18);
            this.ao(this.top(y0 + 0.001), ix0, iz1 - 0.1, ix1, iz1, 'b1', 0.18);
        };
        const lowTop = Fr.split - w, upBot = Fr.split + w, upTop = Fr.h - w;
        cell(0.1, lowTop, false);
        cell(upBot, upTop, true);

        // Ящики для овощей под нижней полкой: короб из матового пластика.
        // Сквозь перед видно дно и заднюю стенку (темнее), сверху — толстая
        // кромка с выемкой-ручкой. Плоская полупрозрачная плашка читалась
        // заглушкой.
        const dz = zf + 0.03, dTop = S.spice - 0.035, mid = (ix0 + ix1) / 2, db = 0.11;
        [[ix0 + 0.012, mid - 0.006], [mid + 0.006, ix1 - 0.012]].forEach(([a0, a1]) => {
            const F = this.front(dz), Bk = this.front(iz1 - 0.03);
            // Нутро короба: задняя стенка и дно — сквозь матовый перед.
            this.fill(this.quad(Bk, a0 + 0.01, db, a1 - 0.01, dTop - 0.01), this.A(C.fridge.lo, 0.35));
            this.fill(this.quad(this.top(db + 0.01), a0 + 0.01, dz, a1 - 0.01, iz1 - 0.03), this.A(C.fridge.deep, 0.22));
            // Бок короба, видный справа (камера правее), — у левого ящика.
            if (a0 < mid) this.fill(this.quad(this.side(a1), dz, db, iz1 - 0.03, dTop), this.A(C.fridge.shelf, 0.45));
            const fr = this.rr(F, a0, db, a1, dTop, 0.02, 4);
            this.fill(fr, this.lin(F(a0, dTop), F(a0, db), [[0, this.A(C.frame.hi, 0.72)], [0.5, this.A(C.fridge.shelf, 0.55)], [1, this.A(C.fridge.shelf, 0.75)]]));
            // Косой отсвет по матовому переду.
            this.fill([F(a0 + 0.03, db + 0.02), F(a0 + 0.07, db + 0.02), F(a0 + 0.13, dTop - 0.05), F(a0 + 0.09, dTop - 0.05)], this.A(C.frame.hi, 0.35));
            // Кромка-ручка: толстый белый борт поверху с выемкой под пальцы.
            const lip = this.rr(F, a0, dTop - 0.03, a1, dTop, 0.012, 3);
            this.fill(lip, this.lin(F(a0, dTop), F(a0, dTop - 0.03), [[0, C.frame.hi], [1, C.fridge[500]]]));
            const cm = (a0 + a1) / 2;
            this.fill(this.ellipse(F, cm, dTop - 0.02, 0.055, 0.011, 16), this.lin(F(cm, dTop - 0.01), F(cm, dTop - 0.03), [[0, this.mix(C.fridge.lo, C.fridge.deep, 0.4)], [1, C.fridge.hi]]));
            this.edge(fr, dz, 0.28, 0.003);
            this.edge(lip, dz, 0.2, 0.0025);
        });

        // Стеклянные полки: верх — тонированное стекло с двумя косыми
        // отсветами, кромка — зеленоватая, как у настоящего толстого стекла
        // (торец стекла всегда зеленит), с белой ниткой блика по верху.
        // Линии полок совпадают с местами продуктов (KITCHEN_ROOM.SHELVES).
        const edgeGlass = this.mix(C.fridge.shelf, C.cab.hi, 0.45);
        const glass = (y, rack) => {
            const T = this.top(y), F = this.front(zf + 0.015);
            // Полка лежит на рейке, отлитой в стенке: без неё стекло висит в
            // воздухе. Рейка — выступ с тенью под ним.
            const Sd = this.side(ix0 + 0.002);
            this.fill(this.quad(Sd, zf + 0.02, y - 0.028, iz1 - 0.01, y - 0.012), this.lin(Sd(zf, y - 0.012), Sd(zf, y - 0.028), [[0, C.fridge.hi], [1, this.mix(C.fridge.inside, C.fridge.lo, 0.5)]]));
            this.ao(Sd, zf + 0.02, y - 0.07, iz1 - 0.01, y - 0.028, 'b1', 0.12);
            if (rack) {
                // Решётка морозилки в шубе инея: тёмная проволока, поверх —
                // белая корка сверху.
                const c = this.ctx, wire = this.lw(this.rz(0.004, zf));
                for (let x = ix0 + 0.03; x < ix1; x += 0.045) {
                    const A = this.P([x, y, zf + 0.015]), B = this.P([x, y, iz1]);
                    c.strokeStyle = this.A(C.fridge.lo, 0.7); c.lineWidth = wire;
                    c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke();
                    c.strokeStyle = this.A(C.frame.hi, 0.8); c.lineWidth = wire * 0.7;
                    c.beginPath(); c.moveTo(A.x, A.y - wire * 0.4); c.lineTo(B.x, B.y - wire * 0.3); c.stroke();
                }
            } else {
                this.fill(this.quad(T, ix0, zf + 0.015, ix1, iz1), this.lin([0, y, zf], [0, y, iz1], [[0, this.A(C.fridge.shelf, 0.75)], [1, this.A(C.fridge.shelf, 0.35)]]));
                [[0.06, 0.05, 0.4], [0.27, 0.022, 0.3]].forEach(([a, w, al]) => {
                    const z0 = zf + 0.03, z1 = iz1 - 0.03, sk = 0.12;
                    this.fill([T(ix0 + a, z0), T(ix0 + a + w, z0), T(ix0 + a + w + sk, z1), T(ix0 + a + sk, z1)], this.A(C.frame.hi, al));
                });
            }
            // Передняя кромка: у стеклянной — белая пластиковая окантовка с
            // бликом поверху (стекло в рамке, а не голое), у решётки — пруток.
            const eh = rack ? 0.014 : 0.022;
            this.fill(this.quad(F, ix0, y - eh, ix1, y), this.lin([0, y, zf], [0, y - eh, zf], rack
                ? [[0, C.frame.hi], [0.3, C.frame.hi], [1, C.fridge.lo]]
                : [[0, C.frame.hi], [0.25, C.fridge.hi], [0.7, C.fridge[500]], [1, this.mix(C.fridge.lo, edgeGlass, 0.3)]]));
            this.edge(this.quad(F, ix0, y - eh, ix1, y), zf, 0.25, 0.003);
        };
        glass(S.spice, false); glass(S.veg, false); glass(S.meat, false);

        this.fridgeLampLight(ix0, ix1, zf, lowTop);
        this.fridgeFrost(ix0, ix1, zf, iz1, upBot, upTop);
        glass(S.freezer, true);
        c0.restore();

        // Обод корпуса спереди — одна фигура со скруглёнными углами (как у
        // дверей) и двумя проёмами. Проёмы тоже со скруглёнными углами: так
        // формуют пластиковую камеру.
        const F = this.front(zf), Rr = this.FRIDGE_R;
        const ft = this.FRIDGE_FOOT, outer = this.rr2(F, Fr.x0, ft, Fr.x1, Fr.h, 0.012, Rr.top);
        this.fillHoles(outer, [holeLo, holeHi], this.lin(F(Fr.x0, 1), F(Fr.x1, 1), [[0, C.fridge[500]], [0.4, C.fridge.hi], [1, C.fridge[500]]]));

        // Борозда под уплотнитель двери: в неё прижимается резинка, по ней
        // и видно, что это обод, а не рамка картинки.
        [[0.1, lowTop], [upBot, upTop]].forEach(([b0, b1]) => {
            const g = this.rr(F, ix0 - 0.016, b0 - 0.016, ix1 + 0.016, b1 + 0.016, 0.035, 4);
            this.edge(g, zf, 0.16, 0.003);
        });
        this.edge(holeLo, zf, 0.35, 0.004);
        this.edge(holeHi, zf, 0.35, 0.004);
        this.edge(outer, zf, 0.3, 0.004);
    },

    // ---------- ЛАМПА (выпечка) ----------
    // Лампа накаливания на левой стенке под потолком нижнего отсека — как в
    // старых холодильниках. Свет тёплый нарочно: нутро белое с голубизной,
    // морозилка ледяная, и только тёплое пятно у лампы делает «включилось»
    // видимым, а холодную дымку отделяет от стенок.
    // Выпечка всегда со светом; «выключено» — вуаль живого слоя (fridgeLight).
    fridgeLampLight(ix0, ix1, zf, lowTop) {
        const C = this.C, c = this.ctx, Sd = this.side(ix0 + 0.001);
        const lp = [ix0 + 0.03, lowTop - 0.08, zf + 0.13];
        const opening = this.quad(this.front(zf), ix0, 0.1, ix1, lowTop);
        c.save();
        // Тон — умножением: белое у лампы становится сливочным, а дальний
        // низ остаётся холодным. Наложение «экраном» белое не греет вовсе.
        c.globalCompositeOperation = 'multiply';
        this.fill(opening, this.rad(lp, this.rz(1.0, lp[2]), [[0, this.A(C.glow, 0.42)], [0.45, this.A(C.glow, 0.2)], [1, this.A(C.glow, 0.03)]]));
        c.globalCompositeOperation = 'screen';
        this.fill(opening, this.rad(lp, this.rz(0.42, lp[2]), [[0, this.A(C.sun, 0.95)], [0.35, this.A(C.sun, 0.35)], [1, this.A(C.sun, 0)]]));
        c.restore();
        // Плафон: матовый колпак на стенке, горит.
        const a0 = zf + 0.06, a1 = zf + 0.2, b0 = lowTop - 0.12, b1 = lowTop - 0.04;
        const cover = this.rr(Sd, a0, b0, a1, b1, 0.035, 5);
        this.soft(cover, this.A(C.glow, 0.9), 14);
        this.fill(cover, this.lin(Sd(a0, b1), Sd(a0, b0), [[0, C.frame.hi], [0.55, C.sun], [1, C.glow]]));
        this.fill(this.ellipse(Sd, (a0 + a1) / 2, (b0 + b1) / 2 + 0.005, 0.04, 0.018, 16), this.A(C.frame.hi, 0.9));
        this.edge(cover, a1, 0.2, 0.003);
    },

    // ---------- ИНЕЙ В МОРОЗИЛКЕ (выпечка) ----------
    // Шуба гуще у стыков (там в настоящей морозилке нарастает лёд),
    // бугристый нарост под потолком, крупинки и несколько кристаллов.
    fridgeFrost(ix0, ix1, zf, iz1, y0, y1) {
        const C = this.C, Bk = this.front(iz1 - 0.001), Sd = this.side(ix0 + 0.001), Fl = this.top(y0 + 0.001);
        this.rime(Bk, ix0, y0, ix0 + 0.1, y1, 'a0', 0.7);
        this.rime(Bk, ix1 - 0.1, y0, ix1, y1, 'a1', 0.6);
        this.rime(Bk, ix0, y0, ix1, y0 + 0.07, 'b0', 0.65);
        this.rime(Sd, zf, y1 - 0.08, iz1, y1, 'b1', 0.7);
        this.rime(Sd, zf, y0, iz1, y0 + 0.06, 'b0', 0.6);
        this.rime(Sd, iz1 - 0.1, y0, iz1, y1, 'a1', 0.6);
        this.fill(this.quad(Fl, ix0, zf, ix1, iz1), this.A(C.frame.hi, 0.45));
        [this.quad(Bk, ix0, y0, ix1, y1), this.quad(Sd, zf, y0, iz1, y1), this.quad(Fl, ix0, zf, ix1, iz1)].forEach(q => this.frostDust(q, 0.55));
        // Нарост под потолком: бугристая корка по верху задней стенки.
        const r = this.rng(31), pts = [Bk(ix0, y1)];
        for (let i = 0; i <= 14; i++) pts.push(Bk(ix0 + (ix1 - ix0) * i / 14, y1 - 0.035 - r() * 0.03 - Math.sin(i * 1.7) * 0.01));
        pts.push(Bk(ix1, y1));
        this.fill(pts, this.lin(Bk(ix0, y1), Bk(ix0, y1 - 0.075), [[0, C.frame.hi], [1, this.A(C.cool, 0.85)]]));
        this.edge(pts, iz1, 0.12, 0.002);
        // Кристаллы — шестилучевые звёздочки по углам.
        const c = this.ctx;
        c.strokeStyle = this.A(C.frame.hi, 0.9);
        [[Bk, ix0 + 0.05, y1 - 0.1], [Bk, ix0 + 0.13, y0 + 0.05], [Bk, ix1 - 0.06, y1 - 0.12], [Bk, ix1 - 0.14, y0 + 0.08],
         [Sd, iz1 - 0.06, y1 - 0.14], [Sd, zf + 0.12, y0 + 0.06], [Sd, (zf + iz1) / 2, y1 - 0.09]].forEach(([F, a, b], i) => {
            const z = F(a, b)[2], q = this.P(F(a, b)), L = this.rz(0.011 + (i % 3) * 0.004, z);
            c.lineWidth = this.lw(this.rz(0.0022, z));
            c.beginPath();
            for (let k = 0; k < 3; k++) {
                const t = k * Math.PI / 3 + i;
                c.moveTo(q.x - Math.cos(t) * L, q.y - Math.sin(t) * L); c.lineTo(q.x + Math.cos(t) * L, q.y + Math.sin(t) * L);
            }
            c.stroke();
        });
    },

    // Иней у стыка: белая полоса от ребра внутрь плоскости (как ao, но светом).
    rime(F, a0, b0, a1, b1, along, alpha) {
        const pts = this.quad(F, a0, b0, a1, b1), W = this.C.frame.hi;
        const from = along === 'a0' ? [F(a0, b0), F(a1, b0)] : along === 'a1' ? [F(a1, b0), F(a0, b0)]
            : along === 'b0' ? [F(a0, b0), F(a0, b1)] : [F(a0, b1), F(a0, b0)];
        this.fill(pts, this.lin(from[0], from[1], [[0, this.A(W, alpha)], [0.45, this.A(W, alpha * 0.35)], [1, this.A(W, 0)]]));
    },

    // Крупинки инея: белые точки разной прозрачности. Шаблон в пикселях
    // экрана, как зерно (grain): на крупном плане не раздувается.
    frostDust(pts, alpha) {
        if (!this._frost) {
            const n = document.createElement('canvas');
            n.width = n.height = 80;
            const g = n.getContext('2d'), r = this.rng(17);
            for (let i = 0; i < 110; i++) {
                g.fillStyle = this.A(this.C.frame.hi, 0.3 + r() * 0.7);
                g.beginPath(); g.arc(r() * 80, r() * 80, 0.4 + r() * 1.1, 0, 7); g.fill();
            }
            this._frost = n;
        }
        const c = this.ctx, pat = c.createPattern(this._frost, 'repeat');
        if (pat.setTransform && typeof DOMMatrix !== 'undefined') pat.setTransform(new DOMMatrix().scale(1 / this.k));
        c.save(); c.globalAlpha = alpha; this.fill(pts, pat); c.restore();
    },

    // ---------- СВЕТ ИЗ ХОЛОДИЛЬНИКА (живой слой) ----------
    // lamp 0…1: выключена — нутро нижнего отсека под тёмной вуалью поверх
    // выпечки (в выпечке лампа горит всегда); включена — тёплое пятно на
    // полу перед проёмом, пока дверь открыта.
    fridgeLight(lamp, open) {
        const Fr = this.R.FRIDGE, C = this.C, w = Fr.wall, zf = Fr.z0 + this.FRIDGE_T;
        const ix0 = Fr.x0 + w, ix1 = Fr.x1 - w, lowTop = Fr.split - w;
        if (lamp < 1) this.fill(this.quad(this.front(zf), ix0, 0.1, ix1, lowTop), this.A(C.glass.lo, 0.4 * (1 - lamp)));
        const k = lamp * Math.min(1, open * 1.4);
        if (k > 0.02) {
            const y = 0.002, z = Fr.z0;
            this.soft([[ix0, y, z], [ix1, y, z], [ix1 + 0.3, y, z - 0.75], [ix0 - 0.05, y, z - 0.75]], this.A(C.glow, 0.4 * k), 26);
        }
    },

    // ---------- ДВЕРИ (живой слой) ----------
    // open: 0 — закрыты, 1 — открыты. Дверь — плита толщиной FRIDGE_T,
    // вращается вокруг вертикали через передний левый угол корпуса. Рисуются
    // только грани, повёрнутые к камере, — как у коробок каркаса.
    // openHi — верхняя дверь (морозилка). Двери навешены порознь и
    // открываются со сдвигом: одна плита на всю высоту выглядела картонкой.
    fridgeDoors(open, openHi) {
        const R = this.R, Fr = R.FRIDGE, C = this.C;
        const cam = R.CAM, sees = (p, n) => (cam.x - p[0]) * n[0] + (cam.z - p[2]) * n[1] > 0;
        const sp = Fr.split, hi = openHi == null ? open : openHi, Rr = this.FRIDGE_R;
        const doors = [{ b0: 0.07, b1: sp - 0.008, rb: Rr.bot, rt: Rr.mid, low: true, o: open },
                       { b0: sp + 0.008, b1: Fr.h, rb: Rr.mid, rt: Rr.top, low: false, o: hi }];
        // Щель между закрытыми дверями — тёмная: обод корпуса там на толщину
        // двери глубже и в тени. Светлой она читалась дырой насквозь.
        const shut = 1 - Math.min(1, Math.max(open, hi) * 8);
        if (shut > 0.01) {
            const G = this.front(Fr.z0 + 0.004);
            this.fill(this.quad(G, Fr.x0 + 0.01, sp - 0.012, Fr.x1 - 0.01, sp + 0.012), this.A(C.shadow, 0.5 * shut));
            // И на торце: щель видна сбоку до самого корпуса.
            this.fill(this.quad(this.side(Fr.x1), Fr.z0, sp - 0.012, Fr.z0 + this.FRIDGE_T, sp + 0.012), this.A(C.shadow, 0.45 * shut));
        }
        // Открытая дверь бросает мягкую тень на пол.
        if (open > 0.05) {
            const Fo = this.doorBasis(open).Fo;
            const fl = a => { const p = Fo(a, 0); return [p[0] + 0.03, 0.001, p[2]]; };
            this.soft([fl(Fr.x0), fl(Fr.x1), [Fo(Fr.x1, 0)[0] + 0.1, 0.001, Fo(Fr.x1, 0)[2] + 0.06], [Fr.x0 + 0.1, 0.001, Fr.z0 + 0.06]], this.A(C.shadow, 0.3 * Math.min(1, open)), 18);
        }
        doors.forEach(d => {
            const { Fo, Fi, dx, dz, nx, nz } = this.doorBasis(d.o);
            // Толщина двери — её же контур, протянутый на толщину: торец и
            // скруглённые углы одним телом, как бок корпуса.
            const outline = this.rr2(Fo, Fr.x0, d.b0, Fr.x1, d.b1, d.rb, d.rt, 8);
            this.sweep(outline, [Fi(Fr.x0, 0)[0] - Fo(Fr.x0, 0)[0], 0, Fi(Fr.x0, 0)[2] - Fo(Fr.x0, 0)[2]], { fade: 0.15 });
            if (sees(Fo(Fr.x0, d.b0), Fo.out)) this.doorOuter(Fo, d);
            else this.doorInner(Fi, d, [nx, nz], [dx, dz], sees);
        });
    },

    // Плоскость двери при открытии open: a — та же x, что у закрытой двери
    // (рисунок не переписывается под поворот), b — высота. Fi — внутренняя
    // сторона (на толщину двери глубже).
    doorBasis(open) {
        const Fr = this.R.FRIDGE, t = this.FRIDGE_T;
        const th = Math.max(0, Math.min(1, open)) * Math.PI * this.FRIDGE_OPEN;
        const dx = Math.cos(th), dz = -Math.sin(th), nx = Math.sin(th), nz = Math.cos(th);
        const Fo = (a, b) => [Fr.x0 + (a - Fr.x0) * dx, b, Fr.z0 + (a - Fr.x0) * dz];
        const Fi = (a, b) => { const p = Fo(a, b); return [p[0] + t * nx, b, p[2] + t * nz]; };
        Fo.out = [-nx, -nz];
        return { Fo, Fi, dx, dz, nx, nz };
    },

    doorOuter(F, d) {
        const R = this.R, Fr = R.FRIDGE, C = this.C, S = PALETTE.kitchenScene.steel, sp = Fr.split;
        const out = F.out, z = F(Fr.x1, d.b0)[2];
        const shape = this.rr2(F, Fr.x0, d.b0, Fr.x1, d.b1, d.rb, d.rt);
        this.fill(shape, this.lin(F(Fr.x0, d.b0), F(Fr.x1, d.b0), [[0, C.fridge.lo], [0.18, C.fridge[500]], [0.7, C.fridge.hi], [0.9, C.fridge[500]], [1, C.fridge.deep]]));
        // Скругление кромки по периметру: у края лицо уходит в тень.
        this.edge(this.rr2(F, Fr.x0 + 0.008, d.b0 + 0.008, Fr.x1 - 0.008, d.b1 - 0.008, d.rb, d.rt), z, 0.07, 0.012);
        this.edge(shape, z, 0.4);
        // Мягкий вертикальный блик — глянец эмали.
        const hx = Fr.x0 + (Fr.x1 - Fr.x0) * 0.66;
        this.fill(this.quad(F, hx, d.b0 + 0.05, hx + 0.05, d.b1 - 0.05), this.A(C.fridge.hi, 0.6));
        this.grain(shape, 0.035);
        if (d.low) this.fill(this.quad(F, Fr.x0 + 0.03, d.b1 - 0.004, Fr.x1 - 0.03, d.b1), this.A(C.fridge.deep, 0.7));
        // Хромовая ручка на стойках — отнесена от двери наружу.
        const off = (p, m) => [p[0] + out[0] * m, p[1], p[2] + out[1] * m];
        const hb0 = d.low ? sp - 0.5 : sp + 0.1, hb1 = d.low ? sp - 0.1 : sp + 0.36, x = Fr.x1 - 0.06;
        const c = this.ctx, th = this.rz(0.022, z);
        const A = this.P(off(F(x, hb0), 0.035)), Z = this.P(off(F(x, hb1), 0.035));
        [hb0 + 0.02, hb1 - 0.02].forEach(bb => {
            const p = this.P(F(x, bb)), q = this.P(off(F(x, bb), 0.035));
            c.strokeStyle = S[500]; c.lineWidth = th * 0.7;
            c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke();
        });
        c.strokeStyle = this.A(C.shadow, 0.25); c.lineWidth = th * 1.1;
        c.beginPath(); c.moveTo(A.x + th * 0.8, A.y); c.lineTo(Z.x + th * 0.8, Z.y); c.stroke();
        c.strokeStyle = S[300]; c.lineWidth = th;
        c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(Z.x, Z.y); c.stroke();
        c.strokeStyle = S[100]; c.lineWidth = th * 0.35;
        c.beginPath(); c.moveTo(A.x + th * 0.15, A.y); c.lineTo(Z.x + th * 0.15, Z.y); c.stroke();
        const mag = (a, b, r, col) => {
            const q = this.P(F(a, b)), rr = this.rz(r, z);
            c.fillStyle = this.A(C.shadow, 0.3); c.beginPath(); c.arc(q.x + rr * 0.2, q.y + rr * 0.3, rr, 0, 7); c.fill();
            c.fillStyle = col; c.beginPath(); c.arc(q.x, q.y, rr, 0, 7); c.fill();
            c.fillStyle = this.A(C.frame.hi, 0.6); c.beginPath(); c.arc(q.x - rr * 0.3, q.y - rr * 0.3, rr * 0.35, 0, 7); c.fill();
        };
        if (!d.low) {
            // Эмблема-овал без букв и два магнита.
            const em = this.ellipse(F, (Fr.x0 + Fr.x1) / 2, Fr.h - 0.12, 0.06, 0.022, 20);
            this.fill(em, this.lin(F(Fr.x0, Fr.h - 0.1), F(Fr.x0, Fr.h - 0.14), [[0, S[100]], [1, S[500]]]));
            mag(Fr.x0 + 0.42, sp + 0.25, 0.018, C.cab[500]);
            mag(Fr.x0 + 0.36, sp + 0.42, 0.015, C.brass[500]);
            return;
        }
        // Детский рисунок под магнитом: солнце и червяк.
        const pa0 = Fr.x0 + 0.1, pb1 = sp - 0.12;
        const paper = [F(pa0, pb1 - 0.26), F(pa0 + 0.22, pb1 - 0.24), F(pa0 + 0.21, pb1 + 0.01), F(pa0 - 0.01, pb1)];
        this.soft(paper, this.A(C.shadow, 0.3), 5);
        this.fill(paper, C.frame.hi);
        const sun = this.P(F(pa0 + 0.07, pb1 - 0.06));
        c.fillStyle = C.brass.hi; c.beginPath(); c.arc(sun.x, sun.y, this.rz(0.025, z), 0, 7); c.fill();
        c.strokeStyle = PALETTE.flesh[500]; c.lineWidth = this.rz(0.012, z);
        c.beginPath();
        for (let i = 0; i <= 10; i++) { const q = this.P(F(pa0 + 0.03 + i * 0.016, pb1 - 0.19 + Math.sin(i * 0.9) * 0.02)); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
        c.stroke();
        mag(pa0 + 0.1, pb1 - 0.005, 0.016, PALETTE.kitchen.tomato[500]);
    },

    // Внутренняя сторона: эмалевая кромка, резиновый уплотнитель по
    // периметру, утопленная пластиковая обшивка и короба-полки. Короба —
    // объёмные (дно, торцы, борт), привинчены к обшивке: плоские стёкла,
    // отнесённые от двери, висели в воздухе (игрок, 12.2026). Короба пустые
    // нарочно: всё, что выглядит едой, игрок пытается взять, а брать с двери
    // нечего.
    doorInner(F, d, n, u, sees) {
        const Fr = this.R.FRIDGE, C = this.C, z = F(Fr.x1, d.b0)[2];
        const off = (p, m) => [p[0] + n[0] * m, p[1], p[2] + n[1] * m];
        const shape = this.rr2(F, Fr.x0, d.b0, Fr.x1, d.b1, d.rb, d.rt);
        this.fill(shape, C.fridge[500]);
        this.edge(shape, z, 0.4);
        // Уплотнитель: серая резина валиком — светлее по середине.
        const gum = this.mix(C.fridge.lo, C.glass.hi, 0.35), g0 = 0.01, g1 = 0.045;
        const seal = this.rr2(F, Fr.x0 + g0, d.b0 + g0, Fr.x1 - g0, d.b1 - g0, Math.max(0.01, d.rb - g0), Math.max(0.01, d.rt - g0));
        this.fill(seal, this.lin(F(Fr.x0 + g0, d.b0), F(Fr.x0 + g1, d.b0), [[0, this.mix(gum, C.shadow, 0.25)], [0.5, this.mix(gum, C.frame.hi, 0.35)], [1, this.mix(gum, C.shadow, 0.3)]]));
        // Обшивка утоплена в уплотнитель; у кромки — тень.
        const a0 = Fr.x0 + g1, a1 = Fr.x1 - g1, b0 = d.b0 + g1, b1 = d.b1 - g1;
        const liner = this.rr(F, a0, b0, a1, b1, 0.03, 5);
        this.fill(liner, this.lin(F(Fr.x0, d.b1), F(Fr.x0, d.b0), [[0, C.fridge.inside], [1, this.mix(C.fridge.inside, C.fridge.lo, 0.45)]]));
        this.ao(F, a0, b0, a1, b0 + 0.05, 'b0', 0.16);
        this.ao(F, a0, b1 - 0.05, a1, b1, 'b1', 0.12);
        this.ao(F, a0, b0, a0 + 0.04, b1, 'a0', 0.12);
        this.edge(liner, z, 0.22, 0.003);
        // Дверь морозилки изнутри в инее — по кромке уплотнителя.
        if (!d.low) {
            this.rime(F, a0, b0, a1, b0 + 0.07, 'b0', 0.6);
            this.rime(F, a0, b1 - 0.06, a1, b1, 'b1', 0.55);
            this.rime(F, a0, b0, a0 + 0.07, b1, 'a0', 0.5);
            this.rime(F, a1 - 0.07, b0, a1, b1, 'a1', 0.5);
        }
        const bins = d.low ? [d.b0 + 0.2, d.b0 + 0.52, d.b0 + 0.84] : [d.b0 + 0.16];
        bins.forEach(bb => {
            if (bb + 0.1 > d.b1 - 0.06) return;
            this.doorBin(F, off, u, sees, a0 + 0.02, a1 - 0.02, bb, z);
        });
    },

    // Короб на двери: задняя стенка — обшивка, борт спереди ниже задней
    // стенки, торцы — трапеции, дно видно сверху (короба ниже глаза).
    // u — вдоль двери (растёт a), off — от обшивки наружу.
    doorBin(F, off, u, sees, a0, a1, bb, z) {
        const C = this.C, dep = 0.075, hb = 0.1, hl = 0.065;
        const P = (a, b, m) => off(F(a, b), m);
        // Тень короба на обшивке — под ним и у торцов.
        this.soft([P(a0, bb - 0.01, 0), P(a1, bb - 0.01, 0), P(a1, bb + hb, 0), P(a0, bb + hb, 0)], this.A(C.shadow, 0.18), 6);
        // Дно — внутренняя сторона, видна сверху сквозь открытый верх.
        this.fill([P(a0, bb, 0), P(a1, bb, 0), P(a1, bb, dep), P(a0, bb, dep)], this.mix(C.fridge.inside, C.fridge.lo, 0.35));
        // Внутренность задней стенки над дном — в тени борта.
        this.ao(F, a0, bb, a1, bb + hb, 'b0', 0.14);
        const cap = (a) => [P(a, bb, 0), P(a, bb + hb, 0), P(a, bb + hl, dep), P(a, bb, dep)];
        const capFill = this.mix(C.fridge.hi, C.fridge.shelf, 0.35);
        // Дальний торец — изнутри, ближний — снаружи (поверх борта).
        const nearA1 = sees(P(a1, bb, dep / 2), u);
        this.fill(cap(nearA1 ? a0 : a1), this.mix(capFill, C.fridge.lo, 0.3));
        // Борт: матовый пластик, толстая кромка с бликом поверху.
        const lip = [P(a0, bb, dep), P(a1, bb, dep), P(a1, bb + hl, dep), P(a0, bb + hl, dep)];
        this.fill(lip, this.lin(P(a0, bb + hl, dep), P(a0, bb, dep), [[0, this.A(C.frame.hi, 0.95)], [0.25, this.A(C.fridge.shelf, 0.82)], [1, this.A(C.fridge.shelf, 0.9)]]));
        const rim = [P(a0, bb + hl - 0.012, dep), P(a1, bb + hl - 0.012, dep), P(a1, bb + hl, dep), P(a0, bb + hl, dep)];
        this.fill(rim, C.frame.hi);
        this.fill(cap(nearA1 ? a1 : a0), this.lin(P(a0, bb + hb, 0), P(a0, bb, dep), [[0, C.fridge.hi], [1, capFill]]));
        this.edge(lip, z, 0.3, 0.003);
        this.edge(cap(nearA1 ? a1 : a0), z, 0.3, 0.003);
    }
});
