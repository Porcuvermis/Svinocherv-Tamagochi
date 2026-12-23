// ================= КУХНЯ: РАЗДЕЛОЧНАЯ ДОСКА =================
// Продолжение KitchenRoomPaint (kitchen-room-paint.js): доска — настоящий
// брусок, плита со скруглёнными углами и сквозной прорезью ручки.
//
// Почему отдельно и почему так. Прежняя доска была склеена из плоскостей:
// верх — скруглённый прямоугольник, торец — прямой четырёхугольник, да ещё
// на сантиметр уже верха. Под каждым ближним углом между ними оставалась
// щель, и сквозь неё была видна кухня: доска притворялась объёмной, а в
// углах у неё были дыры. Теперь стенки идут ровно по контуру верха, гранью
// на каждый отрезок скругления, и рисуются те, что смотрят в камеру: углы
// заворачивают сами, щели нет ни в одном ракурсе — на столе, в руках при
// нарезке и вдоль у раковины. Прорезь ручки устроена так же, наизнанку.
Object.assign(KitchenRoomPaint, {

    // Свет на стенках — в плане (x, z): спереди и чуть слева (окно и лампа
    // над столом). Грань к свету — в цвет доски, от света — темнее.
    BOARD_LIGHT: [-0.35, -0.94],
    BOARD_R: 0.02,          // скругление углов, м
    BOARD_SHADOW: { dx: 0.01, dy: 0.03 },   // тень доски в руках: сдвиг вправо и вниз, м
    // Отрезков на четверть скругления. Грань красится ровно, по своей
    // нормали; при 7 отрезках угол шёл полосами, при 16 шаг яркости меньше
    // единицы цвета.
    BOARD_ARC: 16,

    // ---------- ДОСКА ----------
    // Разделочная доска на поверхности высоты y. box — x0/x1/z0/z1 доски;
    // shadow:false — без тени (доска в руках висит в воздухе). Волокна вдоль
    // x, прорезь ручки — у правого торца (план 35, п. 2.4).
    boardPaint(B, y, shadow) {
        const air = shadow === false, zc = (B.z0 + B.z1) / 2;
        if (!air) this.soft(this.plan(B.x0 + 0.01, B.z0 - 0.015, B.x1 + 0.02, B.z1 - 0.01, this.BOARD_R).map(p => [p[0], y, p[1]]), this.A(this.C.shadow, 0.45), 8);
        this.boardSolid(B, y, 'x', { x0: B.x1 - 0.066, x1: B.x1 - 0.036, z0: zc - 0.075, z1: zc + 0.075 });
    },

    // Доска ВДОЛЬ — у раковины её держат длинной стороной от себя (план 35,
    // п. 9): волокна вдоль z, прорезь ручки поперёк, у ближнего торца — за
    // него и держат. Повёрнутая картинка доски из нарезки не годилась: та
    // снята почти вскользь, и на боку читалась стоящей дверью.
    boardLongPaint(B, y) {
        const xc = (B.x0 + B.x1) / 2;
        // Доска висит над мойкой: под ней мягкая тень на плоскости ниже
        // (BOARD_SHADOW), чуть правее — свет спереди-слева. Без тени борт
        // мойки из-под ближнего торца светлый, и доска лежит наклейкой.
        const sh = this.BOARD_SHADOW;
        this.soft(this.plan(B.x0 + sh.dx, B.z0, B.x1 + sh.dx, B.z1, this.BOARD_R).map(p => [p[0], y - sh.dy, p[1]]), this.A(this.C.shadow, 0.55), 6);
        this.boardSolid(B, y, 'z', { x0: xc - 0.075, x1: xc + 0.075, z0: B.z0 + 0.036, z1: B.z0 + 0.066 });
    },

    // Сам брусок. Порядок: стенки → верх → волокна → прорезь → светлая
    // кромка → контур. along — вдоль чего волокна ('x' | 'z'), S — прорезь.
    boardSolid(B, y, along, S) {
        const C = this.C, c = this.ctx, by = y + this.R.BOARD.h;
        const pl = this.plan(B.x0, B.z0, B.x1, B.z1, this.BOARD_R);
        const E = this.slabSides(pl, y, by);
        const top = pl.map(p => [p[0], by, p[1]]);
        this.fill(top, this.lin([B.x0, by, 0], [B.x1, by, 0], [[0, C.board[500]], [0.5, C.board.hi], [1, C.board[500]]]));
        c.save();
        this.path(top); c.clip();
        if (along === 'x') {
            for (let g = 0; g < 6; g++) {
                const zz = B.z0 + 0.03 + g * (B.z1 - B.z0 - 0.06) / 5;
                this.line([B.x0 + 0.03, by, zz], [B.x1 - 0.03, by, zz + 0.004], C.board.edge, 0.5, 0.3);
            }
        } else {
            for (let g = 0; g < 5; g++) {
                const xx = B.x0 + 0.03 + g * (B.x1 - B.x0 - 0.06) / 4;
                this.line([xx, by, B.z0 + 0.03], [xx + 0.004, by, B.z1 - 0.03], C.board.edge, 0.5, 0.3);
            }
        }
        c.restore();
        this.slotPaint(this.plan(S.x0, S.z0, S.x1, S.z1, Math.min(S.x1 - S.x0, S.z1 - S.z0) / 2), y, by);
        // Кромка верха над видимыми стенками ловит свет — светлая нитка
        // вдоль всего ближнего края, вместе со скруглениями углов.
        this.rimLine(E.filter(e => e.out), by, C.board.hi, 1, 0.9);
        // Контур — по силуэту всего бруска (верх + стенки), а не по одному
        // верху: иначе низ стенок остаётся без линии и доска «висит» пятном.
        this.hullPath(pl.flatMap(p => [[p[0], y, p[1]], [p[0], by, p[1]]]));
        c.strokeStyle = this.A(C.shadow, 0.4);
        c.lineWidth = this.lw(this.rz(0.004, B.z0));
        c.lineJoin = 'round';
        c.stroke();
    },

    // ---------- БРУСОК ПО КОНТУРУ ----------
    // Контур в плане: точки [x, z] скруглённого прямоугольника.
    plan(x0, z0, x1, z1, r) { return this.rr((a, b) => [a, b], x0, z0, x1, z1, r, this.BOARD_ARC); },

    // Отрезки контура с нормалью наружу (от середины фигуры: контур
    // выпуклый) и out — смотрит ли наружная сторона в камеру. Нулевые
    // отрезки (у прорези полукруги смыкаются в одной точке) выкинуты.
    planEdges(pl) {
        const n = pl.length, cx = pl.reduce((s, p) => s + p[0], 0) / n, cz = pl.reduce((s, p) => s + p[1], 0) / n;
        const K = this.R.CAM, out = [];
        pl.forEach((a, i) => {
            const b = pl[(i + 1) % n], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez);
            if (l < 1e-7) return;
            const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
            let nx = ez / l, nz = -ex / l;
            if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
            out.push({ a, b, nx, nz, out: nx * (K.x - mx) + nz * (K.z - mz) > 0 });
        });
        return out;
    },

    // Яркость грани по нормали: 1 — к свету, 0 — от света.
    lightOf(nx, nz) { const L = this.BOARD_LIGHT; return Math.max(0, nx * L[0] + nz * L[1]); },

    // Стенки бруска между y0 и y1. Под ними — силуэт цветом торца: стыки
    // соседних граней на сглаживании иначе просвечивают нитками фона.
    slabSides(pl, y0, y1) {
        const C = this.C, c = this.ctx, E = this.planEdges(pl);
        this.hullPath(pl.flatMap(p => [[p[0], y0, p[1]], [p[0], y1, p[1]]]));
        c.fillStyle = C.board.edge;
        c.fill();
        const deep = this.mix(C.board.edge, C.shadow, 0.3);
        E.forEach(e => {
            if (!e.out) return;
            const k = this.lightOf(e.nx, e.nz), mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2;
            this.wall(e, y0, y1, this.lin([mx, y1, mz], [mx, y0, mz], [
                [0, this.mix(C.board.lo, this.mix(C.board[500], C.board.lo, 0.2), k)],
                [1, this.mix(deep, C.board.edge, k)]]));
        });
        return E;
    },

    // Грань-четырёхугольник отрезка e. Обводка той же заливкой — заклеить
    // стык с соседней гранью.
    wall(e, y0, y1, style) {
        const c = this.ctx;
        this.path([[e.a[0], y1, e.a[1]], [e.b[0], y1, e.b[1]], [e.b[0], y0, e.b[1]], [e.a[0], y0, e.a[1]]]);
        c.fillStyle = style;
        c.fill();
        c.strokeStyle = style;
        c.lineWidth = 0.8 / this.k;
        c.lineJoin = 'round';
        c.stroke();
    },

    // Светлая (или тёмная) нитка по цепочке отрезков на высоте y.
    rimLine(E, y, color, w, alpha) {
        if (!E.length) return;
        const c = this.ctx;
        c.save();
        c.strokeStyle = this.A(color, alpha);
        c.lineWidth = this.lw(w);
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.beginPath();
        E.forEach(e => {
            const a = this.P([e.a[0], y, e.a[1]]), b = this.P([e.b[0], y, e.b[1]]);
            c.moveTo(a.x, a.y);
            c.lineTo(b.x, b.y);
        });
        c.stroke();
        c.restore();
    },

    // ---------- ПРОРЕЗЬ РУЧКИ ----------
    // Сквозная дыра того же устройства, что и брусок, наизнанку: видны
    // стенки, чья сторона ВНУТРЬ смотрит в камеру (дальние), ближние спрятаны
    // под верхом. Стенки рисуются поверх просвета, поэтому просвет остаётся
    // ровно там, где его не закрывает дерево, — серп у ближней кромки.
    // В просвете — тень под доской, и у доски в руках тоже. Сначала там была
    // дыра насквозь: при доске толщиной в ширину прорези серп выходит в два
    // пикселя, и полоска дальнего фона (кафель за раковиной) читалась не
    // просветом, а прорехой в рисунке.
    slotPaint(pl, y0, y1) {
        const C = this.C, c = this.ctx, E = this.planEdges(pl), top = pl.map(p => [p[0], y1, p[1]]);
        c.save();
        this.path(top); c.clip();
        this.fill(top, this.mix(C.shadow, C.board.edge, 0.25));
        // Внутри света меньше, чем на торце снаружи, и к низу темнеет.
        const deep = this.mix(C.board.edge, C.shadow, 0.55);
        E.forEach(e => {
            if (e.out) return;
            const k = this.lightOf(-e.nx, -e.nz), mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2;
            this.wall(e, y0, y1, this.lin([mx, y1, mz], [mx, y0, mz], [
                [0, this.mix(C.board.edge, C.board.lo, k)],
                [1, this.mix(deep, C.board.edge, 0.35 * k)]]));
        });
        c.restore();
        this.edge(top, pl[0][1], 0.55, 0.003);
        // Ближняя кромка прорези — светлая нитка: срез по живому дереву.
        this.rimLine(E.filter(e => e.out), y1, C.board.hi, 1.2, 0.9);
    },
});
