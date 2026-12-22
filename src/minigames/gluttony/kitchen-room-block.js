// ================= КУХНЯ: КАРКАС НА ЭКРАНЕ (болванка) =================
// Рисует KITCHEN_ROOM плоскими гранями — без рисунка, только объём и цвет
// материала. Это не графика игры, а проверка раскладки на настоящем
// телефоне: видно ли всё на общем виде, влезают ли кадры камеры, куда
// встанет червь. Рисунок (п. 0.3–0.4 плана 35) ляжет поверх той же
// геометрии.
//
// Сейчас просмотр через 🐞 показывает уже рисунок (ниже, KitchenRoomPreview);
// болванка осталась для съёмки раскладки инструментом и для отладки
// геометрии: KitchenRoomBlock.svg() — плоские грани и метки мест.
const KitchenRoomBlock = {

    // ---------- ПРИМИТИВЫ ----------
    pts(list) {
        return list.map(p => {
            const q = KITCHEN_ROOM.project(p[0], p[1], p[2]);
            return q.x.toFixed(1) + ',' + q.y.toFixed(1);
        }).join(' ');
    },

    poly(list, fill, extra) {
        return `<polygon points="${this.pts(list)}" fill="${fill}" ${extra || ''}/>`;
    },

    line(a, b, stroke, w, extra) {
        const A = KITCHEN_ROOM.project(a[0], a[1], a[2]);
        const B = KITCHEN_ROOM.project(b[0], b[1], b[2]);
        return `<line x1="${A.x.toFixed(1)}" y1="${A.y.toFixed(1)}" x2="${B.x.toFixed(1)}" y2="${B.y.toFixed(1)}" stroke="${stroke}" stroke-width="${w}" ${extra || ''}/>`;
    },

    // Коробка: рисуются только грани, повёрнутые к камере. Для выпуклой
    // коробки они друг друга не перекрывают, и порядок внутри не важен.
    box(x0, x1, y0, y1, z0, z1, col) {
        const c = KITCHEN_ROOM.CAM;
        let s = '';
        if (c.z < z0 && col.front) s += this.poly([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], col.front);
        if (c.x < x0 && col.left) s += this.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], col.left);
        if (c.x > x1 && col.right) s += this.poly([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], col.right);
        if (c.y > y1 && col.top) s += this.poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col.top);
        if (c.y < y0 && col.bottom) s += this.poly([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], col.bottom);
        return s;
    },

    ring(cx, y, cz, r, n) {
        const out = [];
        for (let i = 0; i < (n || 28); i++) {
            const a = 2 * Math.PI * i / (n || 28);
            out.push([cx + r * Math.cos(a), y, cz + r * Math.sin(a)]);
        }
        return out;
    },

    // Выпуклая оболочка в координатах сцены — бок цилиндра одним многоугольником.
    hull(list) {
        const P = list.map(p => KITCHEN_ROOM.project(p[0], p[1], p[2]))
            .sort((a, b) => a.x - b.x || a.y - b.y);
        const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
        const lo = [], up = [];
        P.forEach(p => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
        P.slice().reverse().forEach(p => { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
        return lo.slice(0, -1).concat(up.slice(0, -1)).map(q => q.x.toFixed(1) + ',' + q.y.toFixed(1)).join(' ');
    },

    cyl(cx, y0, cz, r, h, side, top) {
        const bot = this.ring(cx, y0, cz, r), tp = this.ring(cx, y0 + h, cz, r);
        return `<polygon points="${this.hull(bot.concat(tp))}" fill="${side}"/>` + this.poly(tp, top);
    },

    // ---------- КОМНАТА ----------
    room() {
        const R = KITCHEN_ROOM, M = R.ROOM, K = PALETTE.kitchenScene;
        const { x0, x1, z0, z1, h } = M;
        let s = '';
        s += this.poly([[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], K.wall.hi);
        s += this.poly([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], K.wood[500]);
        s += this.poly([[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]], K.wall.lo);
        s += this.poly([[x1, 0, z0], [x1, 0, z1], [x1, h, z1], [x1, h, z0]], K.wall.lo);
        s += this.poly([[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], K.wall[500]);
        // Доски пола — вдоль глубины: их сход в одну точку и есть проверка
        // глазом, что камера одна.
        for (let x = x0 + 0.14; x < x1; x += 0.14) s += this.line([x, 0, z0], [x, 0, z1], K.wood[700], STROKE.detail);
        return s;
    },

    apron() {
        const R = KITCHEN_ROOM, A = R.APRON, M = R.ROOM, K = PALETTE.kitchenScene;
        const bx0 = R.BACK.x0, z1 = M.z1, x1 = M.x1, zw = R.WING.z0;
        let s = this.poly([[bx0, A.y0, z1], [x1, A.y0, z1], [x1, A.y1, z1], [bx0, A.y1, z1]], K.tile[500]);
        s += this.poly([[x1, A.y0, zw], [x1, A.y0, z1], [x1, A.y1, z1], [x1, A.y1, zw]], K.tile.lo);
        for (let y = A.y0 + A.tile; y < A.y1; y += A.tile) {
            s += this.line([bx0, y, z1], [x1, y, z1], K.tile.grout, STROKE.hairline);
            s += this.line([x1, y, zw], [x1, y, z1], K.tile.grout, STROKE.hairline);
        }
        for (let x = bx0 + A.tile; x < x1; x += A.tile) s += this.line([x, A.y0, z1], [x, A.y1, z1], K.tile.grout, STROKE.hairline);
        for (let z = zw + A.tile; z < z1; z += A.tile) s += this.line([x1, A.y0, z], [x1, A.y1, z], K.tile.grout, STROKE.hairline);
        return s;
    },

    window() {
        const R = KITCHEN_ROOM, W = R.WINDOW, z = R.ROOM.z1 - 0.001, K = PALETTE.kitchenScene;
        const f = W.frame, mx = (W.x0 + W.x1) / 2;
        let s = this.poly([[W.x0, W.y0, z], [W.x1, W.y0, z], [W.x1, W.y1, z], [W.x0, W.y1, z]], K.frame.hi);
        s += this.poly([[W.x0 + f, W.y0 + f, z], [W.x1 - f, W.y0 + f, z], [W.x1 - f, W.y1 - f, z], [W.x0 + f, W.y1 - f, z]], K.sky[500]);
        s += this.poly([[mx - f / 3, W.y0 + f, z], [mx + f / 3, W.y0 + f, z], [mx + f / 3, W.y1 - f, z], [mx - f / 3, W.y1 - f, z]], K.frame.hi);
        // Подоконник — полка из стены к камере.
        s += this.box(W.x0 - 0.04, W.x1 + 0.04, W.y0 - 0.03, W.y0, z - 0.08, z, { front: K.sill.lo, top: K.sill.hi, left: K.sill[500] });
        return s;
    },

    // ---------- ГАРНИТУР ----------
    counterRun(x0, x1, z0, z1, faceSide) {
        const C = KITCHEN_ROOM.COUNTER, K = PALETTE.kitchenScene;
        const fr = K.cab.frame, sh = K.frame[500];
        let s = '';
        // цоколь утоплен — тень под фасадом
        s += this.box(x0 + (faceSide === 'x' ? C.lip : 0), x1, 0, C.plinth, z0 + (faceSide === 'z' ? C.lip : 0), z1, { front: K.frame.dark, left: K.frame.dark });
        s += this.box(x0, x1, C.plinth, C.h, z0, z1, { front: faceSide === 'z' ? fr : sh, left: faceSide === 'x' ? fr : sh });
        s += this.box(x0 - (faceSide === 'x' ? C.lip : 0), x1, C.h, C.h + C.top, z0 - (faceSide === 'z' ? C.lip : 0), z1,
            { front: K.wood[700], left: K.wood[700], top: K.wood.hi });
        return s;
    },

    // far — шкафы дальше вытяжки (рисуются до неё), иначе — ближний шкаф
    // крыла (после неё). Одним списком дальний угловой шкаф ложился поверх
    // вытяжки, которая к камере ближе.
    upper(far) {
        const R = KITCHEN_ROOM, U = R.UPPER, x1 = R.ROOM.x1, z1 = R.ROOM.z1, K = PALETTE.kitchenScene;
        const side = { left: K.cab.frame, front: K.frame[500], bottom: K.frame.lo };
        let s = '';
        if (far) s += this.box(U.back.x0, U.back.x1, U.y0, U.y1, z1 - U.depth, z1, { front: K.cab.frame, left: K.frame[500], bottom: K.frame.lo });
        U.wing.forEach(w => {
            if ((w.z0 > R.HOOD.z0) === !!far) s += this.box(x1 - U.depth, x1, U.y0, U.y1, w.z0, w.z1, side);
        });
        return s;
    },

    sink() {
        const R = KITCHEN_ROOM, S = R.SINK, T = R.TAP, K = PALETTE.kitchenScene;
        const y = R.COUNTER.h + R.COUNTER.top + 0.002, m = 0.03;
        let s = this.poly([[S.x0, y, S.z0], [S.x1, y, S.z0], [S.x1, y, S.z1], [S.x0, y, S.z1]], K.steel[300]);
        s += this.poly([[S.x0 + m, y, S.z0 + m], [S.x1 - m, y, S.z0 + m], [S.x1 - m, y, S.z1 - m], [S.x0 + m, y, S.z1 - m]], K.steel[700]);
        const t = 0.02;
        s += this.box(T.x - t, T.x + t, y, y + T.h, T.z - t, T.z + t, { front: K.steel[300], left: K.steel[500], right: K.steel[500] });
        s += this.box(T.x - t, T.x + t, y + T.h - 0.04, y + T.h, T.z - 0.18, T.z, { front: K.steel[300], left: K.steel[500], right: K.steel[500], top: K.steel[100] });
        return s;
    },

    stove() {
        const R = KITCHEN_ROOM, W = R.WING, S = R.STOVE, C = R.COUNTER, K = PALETTE.kitchenScene;
        const x = W.x0 - 0.002, top = C.h + C.top + 0.002;
        let s = '';
        // Духовка — фасадом к камере, на боковой грани крыла.
        s += this.poly([[x, C.plinth + 0.02, S.z0], [x, C.plinth + 0.02, S.z1], [x, C.h - 0.04, S.z1], [x, C.h - 0.04, S.z0]], K.steel[700]);
        s += this.poly([[x, 0.2, S.z0 + 0.06], [x, 0.2, S.z1 - 0.06], [x, 0.6, S.z1 - 0.06], [x, 0.6, S.z0 + 0.06]], K.oven.glass);
        s += this.line([x, 0.7, S.z0 + 0.07], [x, 0.7, S.z1 - 0.07], K.steel[100], STROKE.structure);
        // Варочная панель и конфорки.
        s += this.poly([[W.x0 + 0.06, top, S.z0 + 0.03], [W.x1 - 0.05, top, S.z0 + 0.03], [W.x1 - 0.05, top, S.z1 - 0.03], [W.x0 + 0.06, top, S.z1 - 0.03]], K.cook.glass);
        const cx = (W.x0 + W.x1) / 2 + 0.01;
        [S.z0 + 0.14, S.z1 - 0.14].forEach(z => [cx - 0.12, cx + 0.12].forEach(bx => {
            s += `<polygon points="${this.pts(this.ring(bx, top + 0.001, z, 0.08, 24))}" fill="none" stroke="${K.cook.ring}" stroke-width="${STROKE.detail}"/>`;
        }));
        // Вытяжка с коробом до потолка.
        const H = R.HOOD, x1 = R.ROOM.x1;
        s += this.box(0.98, x1, H.y1, R.ROOM.h, H.z0 + 0.15, H.z1 - 0.15, { left: K.steel[300], front: K.steel[500] });
        s += this.box(H.x0, x1, H.y0, H.y1, H.z0, H.z1, { left: K.steel[300], front: K.steel[500], bottom: K.steel[700] });
        return s;
    },

    pot() {
        const P = KITCHEN_ROOM.POT, C = KITCHEN_ROOM.COUNTER, K = PALETTE.kitchenScene;
        const y = C.h + C.top + 0.004;
        return this.cyl(P.x, y, P.z, P.r, P.h, K.steel[300], K.steel[700]);
    },

    bottles() {
        const R = KITCHEN_ROOM, B = R.BOTTLE, y = R.COUNTER.h + R.COUNTER.top, K = PALETTE.kitchenScene;
        const cols = [K.bottleGreen, K.bottleYellow, { 500: PALETTE.kitchen.milk[500], hi: PALETTE.kitchen.milk[300] }];
        // Дальние раньше: z у всех одинаковый, порядок — слева направо не важен.
        return R.BOTTLES.map((b, i) => this.cyl(b.x, y, b.z, B.r, B.h * 0.7, cols[i][500], cols[i].hi)
            + this.cyl(b.x, y + B.h * 0.7, b.z, B.r * 0.4, B.h * 0.3, cols[i][500], cols[i].hi)).join('');
    },

    // Холодильник: open = false — закрыт, true — обе двери открыты (кадр
    // холодильника). Открытая дверь встаёт вдоль левой стены, к камере
    // повёрнута её внутренняя сторона.
    fridge(open) {
        const R = KITCHEN_ROOM, F = R.FRIDGE, S = R.SHELVES, K = PALETTE.kitchenScene, E = PALETTE.kitchen.enamel;
        const w = F.wall, d = F.x1 - F.x0;
        let s = this.box(F.x0, F.x1, 0, F.h, F.z0, F.z1, { right: E[300], top: E[100] });
        if (!open) {
            s += this.poly([[F.x0, 0.02, F.z0], [F.x1, 0.02, F.z0], [F.x1, F.h, F.z0], [F.x0, F.h, F.z0]], E[100]);
            s += this.line([F.x0, F.split, F.z0], [F.x1, F.split, F.z0], E[700], STROKE.structure);
            const hx = F.x1 - 0.07;
            s += this.line([hx, F.split - 0.32, F.z0], [hx, F.split - 0.08, F.z0], K.steel[700], STROKE.contour);
            s += this.line([hx, F.split + 0.1, F.z0], [hx, F.split + 0.34, F.z0], K.steel[700], STROKE.contour);
            return s;
        }
        const ix0 = F.x0 + w, ix1 = F.x1 - w, iz1 = F.z1 - w;
        const cell = (y0, y1) => {
            let c = this.poly([[ix0, y0, iz1], [ix1, y0, iz1], [ix1, y1, iz1], [ix0, y1, iz1]], E[300]);
            c += this.poly([[ix0, y0, F.z0], [ix0, y0, iz1], [ix0, y1, iz1], [ix0, y1, F.z0]], E[500]);
            c += this.poly([[ix0, y0, F.z0], [ix1, y0, F.z0], [ix1, y0, iz1], [ix0, y0, iz1]], E[100]);
            return c;
        };
        s += cell(w + 0.06, F.split - w) + cell(F.split + w, F.h - w);
        ['spice', 'veg', 'meat', 'freezer'].forEach(k => {
            const y = S[k];
            s += this.poly([[ix0, y, F.z0 + 0.03], [ix1, y, F.z0 + 0.03], [ix1, y, iz1], [ix0, y, iz1]], K.sky.hi, 'fill-opacity="0.85"');
            s += this.line([ix0, y, F.z0 + 0.03], [ix1, y, F.z0 + 0.03], E[700], STROKE.detail);
        });
        // Обод корпуса спереди.
        const rim = (x0, x1, y0, y1) => this.poly([[x0, y0, F.z0], [x1, y0, F.z0], [x1, y1, F.z0], [x0, y1, F.z0]], E[100]);
        s += rim(F.x0, ix0, 0, F.h) + rim(ix1, F.x1, 0, F.h) + rim(F.x0, F.x1, F.h - w, F.h)
            + rim(F.x0, F.x1, F.split - w, F.split + w) + rim(F.x0, F.x1, 0, w + 0.06);
        // Открытые двери вдоль левой стены, внутренней стороной к камере.
        [[0.02, F.split - 0.01], [F.split + 0.01, F.h]].forEach(([y0, y1]) => {
            s += this.box(F.x0, F.x0 + 0.05, y0, y1, F.z0 - d, F.z0, { right: E[300], front: E[500] });
            for (let y = y0 + 0.2; y < y1 - 0.1; y += 0.24) {
                s += this.box(F.x0 + 0.05, F.x0 + 0.11, y, y + 0.05, F.z0 - d + 0.05, F.z0 - 0.05, { right: E[100], top: E[300], front: E[300] });
            }
        });
        return s;
    },

    table() {
        const T = KITCHEN_ROOM.TABLE, B = KITCHEN_ROOM.BOARD, K = PALETTE.kitchenScene;
        const leg = T.leg, i = 0.05;
        let s = '';
        [[T.x0 + i, T.z1 - i - leg], [T.x1 - i - leg, T.z1 - i - leg], [T.x0 + i, T.z0 + i], [T.x1 - i - leg, T.z0 + i]].forEach(([x, z]) => {
            s += this.box(x, x + leg, 0, T.h, z, z + leg, { front: K.table.side, left: K.table[700], right: K.table[700] });
        });
        s += this.box(T.x0, T.x1, T.h, T.h + T.top, T.z0, T.z1, { front: K.table[700], left: K.table.side, right: K.table.side, top: K.table[500] });
        const y = T.h + T.top;
        s += this.box(B.x0, B.x1, y, y + B.h, B.z0, B.z1, { front: K.board.line, left: K.board.line, right: K.board.line, top: K.board[500] });
        return s;
    },

    lamp() {
        const L = KITCHEN_ROOM.LAMP, K = PALETTE.kitchenScene;
        return this.line([L.x, KITCHEN_ROOM.ROOM.h, L.z], [L.x, L.y + L.h, L.z], K.frame.dark, STROKE.detail)
            + this.cyl(L.x, L.y, L.z, L.r, L.h, K.leaf[700], K.leaf.edge);
    },

    // Червь — силуэт-заглушка в его росте: только чтобы видеть место и
    // масштаб рядом со столом. Настоящий червь приходит из игры.
    worm() {
        const R = KITCHEN_ROOM, F = R.FEED, P = PALETTE.flesh;
        const foot = R.project(F.x, 0, F.z), head = R.project(F.x, F.h, F.z);
        const rx = R.CAM.f * 0.22 / F.z, hgt = foot.y - head.y;
        return `<ellipse cx="${foot.x.toFixed(1)}" cy="${(foot.y - hgt * 0.36).toFixed(1)}" rx="${rx.toFixed(1)}" ry="${(hgt * 0.36).toFixed(1)}" fill="${P[700]}"/>`
            + `<circle cx="${foot.x.toFixed(1)}" cy="${(head.y + rx * 0.9).toFixed(1)}" r="${(rx * 0.9).toFixed(1)}" fill="${P[500]}"/>`;
    },

    // Метки мест действий — точки, без слов (инвариант 9 держим и в отладке).
    marks() {
        const S = KITCHEN_ROOM.slots(), c = PALETTE.kitchen.flame[300], k = PALETTE.kitchenScene.frame.hi;
        const dot = p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" fill="${c}" stroke="${k}" stroke-width="2"/>`;
        return [S.fridgeDoor, S.freezer, S.pot, S.potMouth, S.hose, S.boardRest, S.feed].concat(S.bottles, S.piles).map(dot).join('');
    },

    svg(fridgeOpen) {
        return this.room() + this.apron() + this.window()
            + this.counterRun(KITCHEN_ROOM.BACK.x0, KITCHEN_ROOM.BACK.x1, KITCHEN_ROOM.BACK.z0, KITCHEN_ROOM.BACK.z1, 'z')
            + this.sink() + this.bottles()
            + `<g class="kt-room-fridge" data-open="0">${this.fridge(false)}</g>`
            + `<g class="kt-room-fridge" data-open="1" opacity="0">${this.fridge(true)}</g>`
            + this.counterRun(KITCHEN_ROOM.WING.x0, KITCHEN_ROOM.WING.x1, KITCHEN_ROOM.WING.z0, KITCHEN_ROOM.WING.z1, 'x')
            + this.upper(true) + this.stove() + this.upper(false) + this.pot() + this.lamp()
            + `<g class="kt-room-worm">${this.worm()}</g>` + this.table()
            + `<g class="kt-room-marks">${this.marks()}</g>`;
    }
};

// ---------- ПРОСМОТР ЧЕРЕЗ 🐞 ----------
// Показывает РИСУНОК (kitchen-room-paint.js) так, как его будет показывать
// игра: холст печётся под кадр камеры в пикселях экрана. На переезде
// камеры растягивается старый холст (css transform, видеокарта), по
// приезде печётся новый, чёткий, и плавно подменяет старый. Совпадают они
// до пикселя — оба описаны в мире, а не на экране.
const KitchenRoomPreview = {
    el: null,
    ORDER: ['overview', 'fridge', 'chop', 'stove', 'pot'],
    at: 0,
    lastBakeMs: 0,
    lastLiveMs: 0,
    MOVE_MS: 620,
    DOOR_MS: 450,
    door: 0,

    toggle(host) {
        if (this.el) { this.close(); return false; }
        this.open(host);
        return true;
    },

    // Три холста: два под выпечку (текущий и следующий кадр — подмена
    // плавная) и живой слой поверх — двери холодильника.
    open(host) {
        if (this.el || !host) return;
        const el = document.createElement('div');
        el.id = 'kt-room-preview';
        el.innerHTML = '<div class="kt-room-inner"><canvas></canvas><canvas></canvas><canvas class="kt-room-live"></canvas></div>';
        el.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.next(); });
        const panel = host.querySelector('#kt-debug');
        host.insertBefore(el, panel || null);
        this.el = el;
        this.inner = el.querySelector('.kt-room-inner');
        const all = Array.from(el.querySelectorAll('canvas'));
        this.live = all.pop();
        this.cv = all;
        this.at = 0;
        this.door = 0;
        this.fit();
        this.cur = this.view(this.ORDER[0]);
        this.bake(this.cv[0], this.cur);
        this.drawLive();
        this.cv[1].style.opacity = '0';
    },

    close() {
        clearTimeout(this._t);
        cancelAnimationFrame(this._raf);
        if (this.el) this.el.remove();
        this.el = null;
        this._busy = false;
    },

    // Внутренний ящик 390×844 вписывается в окно так же, как svg игры
    // (slice): заполняет целиком, лишнее уходит за край.
    fit() {
        const W = this.el.clientWidth, H = this.el.clientHeight, s = Math.max(W / 390, H / 844);
        this.inner.style.transform = `translate(${((W - 390 * s) / 2).toFixed(1)}px, ${((H - 844 * s) / 2).toFixed(1)}px) scale(${s.toFixed(4)})`;
        // Пиксели экрана на единицу стейджа — с учётом всех масштабов предков.
        const r = this.inner.getBoundingClientRect();
        this.px = Math.min(3, Math.max(1, r.width / 390 * (window.devicePixelRatio || 1)));
        this.live.width = Math.round(390 * this.px);
        this.live.height = Math.round(844 * this.px);
    },

    // Кадр камеры → прямоугольник сцены, который он показывает (contain, как
    // GluttonyMinigame.setCamera).
    view(name) {
        const f = KITCHEN_ROOM.focus()[name], s = Math.min(390 / f.w, 844 / f.h);
        const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
        return { x: cx - 195 / s, y: cy - 422 / s, w: 390 / s, h: 844 / s };
    },

    bake(canvas, v) {
        const t0 = performance.now();
        canvas.width = Math.round(390 * this.px);
        canvas.height = Math.round(844 * this.px);
        KitchenRoomPaint.render(canvas, v);
        canvas.style.transition = 'none';
        canvas.style.transform = '';
        this.lastBakeMs = Math.round(performance.now() - t0);
    },

    drawLive() {
        const t0 = performance.now();
        KitchenRoomPaint.renderLive(this.live, this.cur, { door: this.door });
        this.lastLiveMs = Math.max(this.lastLiveMs, Math.round(performance.now() - t0));
    },

    // Двери — от текущего угла к цели, по кадрам; done — по окончании.
    animDoor(to, done) {
        const from = this.door, t0 = performance.now(), ms = this.DOOR_MS * Math.abs(to - from);
        if (!ms) { if (done) done(); return; }
        const step = () => {
            if (!this.el) return;
            const k = Math.min(1, (performance.now() - t0) / ms);
            const e = to > from ? 1 - Math.pow(1 - k, 3) : k * k;
            this.door = from + (to - from) * e;
            this.drawLive();
            if (k < 1) this._raf = requestAnimationFrame(step);
            else if (done) done();
        };
        this._raf = requestAnimationFrame(step);
    },

    next() {
        if (this._busy) return;
        this._busy = true;
        // От холодильника камера уезжает только с закрытыми дверями.
        if (this.door > 0) { this.animDoor(0, () => this.move()); return; }
        this.move();
    },

    move() {
        this.at = (this.at + 1) % this.ORDER.length;
        const name = this.ORDER[this.at];
        const from = this.cur, to = this.view(name);
        const [A, B] = this.cv;
        const k = from.w / to.w;
        const tf = `translate(${((from.x - to.x) * 390 / to.w).toFixed(2)}px, ${((from.y - to.y) * 844 / to.h).toFixed(2)}px) scale(${k.toFixed(4)})`;
        [A, this.live].forEach(c => {
            c.style.transition = `transform ${this.MOVE_MS}ms cubic-bezier(0.32, 0.72, 0.2, 1)`;
            c.style.transform = tf;
        });
        this._t = setTimeout(() => {
            if (!this.el) return;
            this.bake(B, to);
            this.cur = to;
            this.live.style.transition = 'none';
            this.live.style.transform = '';
            this.drawLive();
            B.style.transition = 'opacity 0.18s ease';
            B.style.opacity = '1';
            this._t = setTimeout(() => {
                A.style.transition = 'none';
                A.style.opacity = '0';
                this.inner.insertBefore(A, this.live);
                this.cv = [B, A];
                if (name === 'fridge') this.animDoor(1, () => { this._busy = false; });
                else this._busy = false;
            }, 200);
        }, this.MOVE_MS + 20);
    }
};

if (typeof window !== 'undefined') {
    window.KitchenRoomBlock = KitchenRoomBlock;
    window.KitchenRoomPreview = KitchenRoomPreview;
}
