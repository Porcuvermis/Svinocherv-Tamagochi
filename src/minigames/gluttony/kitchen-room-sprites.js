// ================= КУХНЯ: ЖИВЫЕ ПРЕДМЕТЫ СПРАЙТАМИ =================
// Кастрюля, бутыли, доска и головка крана в игре двигаются, а нарисованы
// должны быть так же, как вся кухня, — иначе плоская векторная кастрюля на
// мягко освещённой плите читается наклейкой из другой игры. Поэтому их
// рисует ТОТ ЖЕ художник (KitchenRoomPaint) в отдельный холст, и картинка
// идёт в svg как <image>: двигается, наклоняется и прячется svg-средствами.
//
// Холст под спрайт — по рамке предмета в сцене, K пикселей на единицу сцены
// (с запасом под крупный план кастрюли, где единица сцены ≈ 1.9 точки ×
// плотность экрана). Рисуется один раз и запоминается.
const KitchenRoomSprites = {
    K: 6,
    cache: {},

    // rect — прямоугольник сцены, draw — что нарисовать (в мировых
    // координатах, как в выпечке). Ответ — { href, x, y, w, h } в сцене.
    shot(rect, draw, k) {
        const K = k || this.K;
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.ceil(rect.w * K));
        c.height = Math.max(1, Math.ceil(rect.h * K));
        const v = { x: rect.x, y: rect.y, w: c.width / K, h: c.height / K };
        const P = KitchenRoomPaint;
        P.begin(c, v);
        P.ctx.save(); draw(P); P.ctx.restore();
        return { href: c.toDataURL('image/png'), x: v.x, y: v.y, w: v.w, h: v.h };
    },

    // Рамка точек мира на экране сцены, с полем m. o — середина круглой вещи:
    // её рисуют «прямо перед камерой» (KITCHEN_ROOM.projectRound), и рамка
    // считается той же проекцией.
    rectOf(pts, m, o) {
        const R = KITCHEN_ROOM;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        pts.forEach(p => {
            const q = o ? R.projectRound(p[0], p[1], p[2], o.x, o.z) : R.project(p[0], p[1], p[2]);
            x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x);
            y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
        });
        return { x: x0 - m, y: y0 - m, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
    },

    // <image> спрайта относительно точки o (начало группы), в масштабе s.
    image(sp, o, s, extra) {
        const ox = o ? o.x : 0, oy = o ? o.y : 0, k = s || 1;
        return `<image href="${sp.href}" x="${((sp.x - ox) * k).toFixed(2)}" y="${((sp.y - oy) * k).toFixed(2)}"
            width="${(sp.w * k).toFixed(2)}" height="${(sp.h * k).toFixed(2)}" preserveAspectRatio="none" ${extra || ''}/>`;
    },

    memo(key, make) {
        if (!this.cache[key]) this.cache[key] = make();
        return this.cache[key];
    },

    top() { return KITCHEN_ROOM.COUNTER.h + KITCHEN_ROOM.COUNTER.top; },

    // ---------- КАСТРЮЛЯ ----------
    // level — ступень (KitchenPotPaint), без него — та, что на кухне. Рамка
    // своя у каждой: у ковшика длинная ручка.
    potRect(level) {
        const R = KITCHEN_ROOM, P = R.POT, y = this.top(), k = KitchenPotPaint.at(level), e = 0.012;
        return this.rectOf(R.corners(P.x - k.r - k.out[0] - e, P.x + k.r + k.out[1] + e, y, y + k.h, P.z - k.r - 0.03, P.z + k.r), 14, P);
    },
    pot(level) {
        const i = level == null ? KitchenPotPaint.now : level;
        return this.memo('pot-' + i, () => this.shot(this.potRect(i), () => KitchenPotPaint.paintRoom(i)));
    },

    // ---------- НАКАЛ КОНФОРКИ (п. 3.8) ----------
    // step 0 — тёмная вишня, 1 — раскалена; рисунок — kitchen-room-paint-heat.
    burner(step) {
        return this.memo('burner-' + step, () => {
            const R = KITCHEN_ROOM, P = R.POT, y = this.top(), Z = KitchenRoomPaint.HEAT_R * 1.5;
            const pts = R.corners(P.x - Z, P.x + Z, y, y + 0.003, P.z - Z, P.z + Z);
            // Вполовину реже обычного: накал — свечение, мелочи в нём нет, а
            // упаковка холста в png на обычной плотности стоила 40 мс.
            return this.shot(this.rectOf(pts, 4, P), p => p.burnerPaint(step), this.K * 0.5);
        });
    },
    // Рефлекс жара на кастрюле — в той же рамке, что сама кастрюля.
    potHeat(level) {
        const i = level == null ? KitchenPotPaint.now : level;
        return this.memo('pot-heat-' + i, () => this.shot(this.potRect(i), () => KitchenPotPaint.paintHeat(i)));
    },

    // ---------- БУТЫЛЬ ----------
    // Начало группы — середина бутыли: за неё берут, вокруг неё наклоняют.
    bottleAt(i) {
        const R = KITCHEN_ROOM, b = R.BOTTLES[i], B = R.BOTTLE;
        return R.project(b.x, b.y + B.h / 2, b.z);
    },

    // part — см. KitchenRoomPaint.bottlePaint: в игре бутыль собирается из
    // стекла (пустая), жидкости (полная, обрезанная уровнем) и пробки.
    bottle(i, key, empty, part) {
        return this.memo(`bottle-${i}-${key}-${empty ? 1 : 0}-${part || 'all'}`, () => {
            const R = KITCHEN_ROOM, b = R.BOTTLES[i], B = R.BOTTLE, y = b.y;
            const pts = part === 'cap'
                ? R.corners(b.x - B.r * 0.5, b.x + B.r * 0.5, y + B.h * 0.93, y + B.h * 1.03, b.z - B.r * 0.5, b.z + B.r * 0.5)
                : part === 'shadow'
                ? R.corners(b.x - B.r * 1.8, b.x + B.r * 1.8, y, y + 0.002, b.z - B.r * 1.8, b.z + B.r)
                : R.corners(b.x - B.r * 1.4, b.x + B.r * 1.4, y, y + B.h, b.z - B.r * 1.2, b.z + B.r);
            // Вдвое плотнее: бутыль в руке вырастает вдвое (GRAB_ZOOM).
            // Целиком (без part) бутыль стоит только на витрине магазина.
            return this.shot(this.rectOf(pts, part === 'cap' ? 2 : 6, b), p => p.bottlePaint(b, key, empty, part), this.K * (part ? 2 : 1.2));
        });
    },
    // Устройство бутыли в её собственных координатах (начало — середина,
    // как у bottleAt): дно, низ пробки, петли пробки у левого и правого края
    // горлышка (петля — на том боку, что сверху у наклонённой бутыли).
    bottleGeo(i) {
        const R = KITCHEN_ROOM, b = R.BOTTLES[i], B = R.BOTTLE, o = this.bottleAt(i);
        const q = (x, y) => { const p = R.projectRound(x, y, b.z, b.x, b.z); return { x: p.x - o.x, y: p.y - o.y }; };
        return { bottom: q(b.x, b.y).y, capLow: q(b.x, b.y + B.h * 0.94).y,
                 liqTop: q(b.x, b.y + B.h * KitchenRoomPaint.BOTTLE_LIQ).y,
                 hingeR: q(b.x + B.r * 0.44, b.y + B.h * 0.95), hingeL: q(b.x - B.r * 0.44, b.y + B.h * 0.95) };
    },

    // ---------- ДОСКА ----------
    // Доска на столе (общий вид).
    boardOn(box, y, key) {
        return this.memo(key, () => {
            const R = KITCHEN_ROOM, h = R.BOARD.h;
            const pts = R.corners(box.x0, box.x1, y, y + h, box.z0, box.z1);
            return this.shot(this.rectOf(pts, 10), p => p.boardPaint(box, y));
        });
    },
    boardTable() { const R = KITCHEN_ROOM; return this.boardOn(R.BOARD, R.TABLE.h + R.TABLE.top, 'board-table'); },

    // Доска в руках (передний план): та же доска стола, снятая камерой
    // нарезки, без тени — в руках она висит в воздухе. Ответ — <image> в
    // точках стейджа вокруг центра доски.
    boardHeld() {
        return this.memo('board-held', () => {
            const R = KITCHEN_ROOM, B = R.BOARD, y = R.TABLE.h + R.TABLE.top, { s, c } = R.chopCam();
            const pts = R.corners(B.x0, B.x1, y, y + B.h, B.z0, B.z1);
            const sp = this.shot(this.rectOf(pts, 4), p => p.boardPaint(B, y, false), Math.ceil(3 * s));
            return this.image(sp, c, s);
        });
    },

    // Доска вдоль у раковины (п. 9): лежит в мире низко и прямо перед
    // камерой — так она видна сверху и симметрична (ближний торец шире
    // дальнего). Сбоку от оси объектива её средняя линия заваливалась, и
    // ближний торец наезжал на кастрюлю. В передний план
    // ставится вокруг середины верха, в масштабе s. Ответ — { svg, at(t) }:
    // at(t) — точка средней линии (t = 0 ближний торец, 1 дальний) в тех же
    // точках стейджа и масштаб продукта там (ближе к игроку — крупнее).
    LONG: { x0: -0.5, x1: -0.2, z0: 0.95, z1: 1.45, y: 0.45 },
    boardLong(s) {
        return this.memo('board-long-' + s, () => {
            const R = KITCHEN_ROOM, L = this.LONG, g = this.longShape(s), sh = KitchenRoomPaint.BOARD_SHADOW;
            // В кадр спрайта входит и тень под доской (с запасом на размытие).
            const pts = R.corners(L.x0, L.x1 + sh.dx, L.y - sh.dy, L.y + R.BOARD.h, L.z0, L.z1);
            // Плотность 2 на масштаб, а не 3, как у доски нарезки: дерево без
            // мелочей, а упаковка холста в png вдвое дороже.
            const sp = this.shot(this.rectOf(pts, 18), p => p.boardLongPaint(L, L.y), 2 * s);
            return Object.assign({ svg: this.image(sp, g.c, s) }, g);
        });
    },
    // Её геометрия без рисунка (проверке подгонки холст не нужен): углы верха
    // в точках стейджа (nl, nr — ближний торец, fl, fr — дальний), зона
    // касания и at(t).
    longShape(s) {
        const R = KITCHEN_ROOM, L = this.LONG, y = L.y + R.BOARD.h;
        const xc = (L.x0 + L.x1) / 2, zc = (L.z0 + L.z1) / 2, c = R.project(xc, y, zc);
        const q = (x, z) => { const p = R.project(x, y, z); return { x: (p.x - c.x) * s, y: (p.y - c.y) * s }; };
        const C = { nl: q(L.x0, L.z0), nr: q(L.x1, L.z0), fr: q(L.x1, L.z1), fl: q(L.x0, L.z1) };
        const at = t => {
            const z = L.z0 + 0.15 + t * (L.z1 - L.z0 - 0.21), p = q(xc, z);
            return { x: p.x, y: p.y, k: zc / z };
        };
        return Object.assign({ c, at, zone: [C.nl, C.nr, C.fr, C.fl].map(p => p.x + ',' + p.y).join(' ') }, C);
    },

    // ---------- ГОЛОВКА КРАНА ----------
    // Вдвое плотнее: лейка в руке вырастает вдвое (HOSE.zoom).
    tapHead() {
        return this.memo('tap-head', () => {
            const R = KITCHEN_ROOM, T = R.TAP, G = R.tapGeo(), e = G.end, r = T.headR * 1.2;
            const pts = R.corners(e[0] - r, e[0] + r, e[1] - T.head - 0.004, e[1] + 0.004, e[2] - r, e[2] + r);
            return this.shot(this.rectOf(pts, 4), p => p.tapHead(), this.K * 2);
        });
    },

    // Где у крана конец излива (откуда шланг), середина лейки (за неё
    // держат) и её низ (оттуда льётся) — в сцене.
    hose() {
        const R = KITCHEN_ROOM, G = R.tapGeo(), P = p => R.project(p[0], p[1], p[2]);
        return { anchor: P(G.end), pivot: P(G.headMid), out: P(G.headBottom) };
    },

    // ---------- ХОЛОДИЛЬНИК (витрина магазина) ----------
    // level — ступень (KITCHEN_FRIDGES): на витрине стоит та, что продаётся.
    fridge(level) {
        const i = level == null ? KITCHEN_FRIDGES.now : level;
        return this.memo('fridge-' + i, () => KITCHEN_FRIDGES.during(i, () => {
            // crown — верх того, что торчит над корпусом (голова и рога у
            // холодильника из плоти): по одному корпусу кадр их срезал.
            const F = KITCHEN_ROOM.FRIDGE, top = KITCHEN_FRIDGES.at().crown || F.h;
            const pts = KITCHEN_ROOM.corners(F.x0, F.x1 + 0.04, 0, top, F.z0 - 0.08, F.z1);
            // Поле — под тени (с узким они обрывались ровной кромкой),
            // плотность — под плитку витрины: шкаф в ней ~120 точек высотой.
            return this.shot(this.rectOf(pts, 34), p => { p.opts = {}; p.fridgePaint(); p.fridgeDoors(0); }, 0.9);
        }));
    }
};

if (typeof window !== 'undefined') window.KitchenRoomSprites = KitchenRoomSprites;
