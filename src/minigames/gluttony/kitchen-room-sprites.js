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

    // Рамка точек мира на экране сцены, с полем m.
    rectOf(pts, m) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        pts.forEach(p => {
            const q = KITCHEN_ROOM.project(p[0], p[1], p[2]);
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
    pot() {
        return this.memo('pot', () => {
            const R = KITCHEN_ROOM, P = R.POT, y = this.top();
            const pts = R.corners(P.x - P.r - 0.06, P.x + P.r + 0.06, y, y + P.h, P.z - P.r - 0.03, P.z + P.r);
            return this.shot(this.rectOf(pts, 14), p => p.potPaint());
        });
    },

    // ---------- НАКАЛ КОНФОРКИ (п. 3.8) ----------
    // step 0 — тёмная вишня, 1 — раскалена; рисунок — kitchen-room-paint-heat.
    burner(step) {
        return this.memo('burner-' + step, () => {
            const R = KITCHEN_ROOM, P = R.POT, y = this.top(), Z = KitchenRoomPaint.HEAT_R * 1.5;
            const pts = R.corners(P.x - Z, P.x + Z, y, y + 0.003, P.z - Z, P.z + Z);
            // Вполовину реже обычного: накал — свечение, мелочи в нём нет, а
            // упаковка холста в png на обычной плотности стоила 40 мс.
            return this.shot(this.rectOf(pts, 4), p => p.burnerPaint(step), this.K * 0.5);
        });
    },
    // Рефлекс жара на кастрюле — в той же рамке, что сама кастрюля.
    potHeat() {
        return this.memo('pot-heat', () => {
            const R = KITCHEN_ROOM, P = R.POT, y = this.top();
            const pts = R.corners(P.x - P.r - 0.06, P.x + P.r + 0.06, y, y + P.h, P.z - P.r - 0.03, P.z + P.r);
            return this.shot(this.rectOf(pts, 14), p => p.potHeatPaint());
        });
    },

    // ---------- БУТЫЛЬ ----------
    // Начало группы — середина бутыли: за неё берут, вокруг неё наклоняют.
    bottleAt(i) {
        const R = KITCHEN_ROOM, b = R.BOTTLES[i], B = R.BOTTLE, y = this.top();
        return R.project(b.x, y + B.h / 2, b.z);
    },

    bottle(i, key, empty) {
        return this.memo(`bottle-${i}-${key}-${empty ? 1 : 0}`, () => {
            const R = KITCHEN_ROOM, b = R.BOTTLES[i], B = R.BOTTLE, y = this.top();
            const pts = R.corners(b.x - B.r * 1.4, b.x + B.r * 1.4, y, y + B.h, b.z - B.r * 1.2, b.z + B.r);
            // Вдвое плотнее: бутыль в руке вырастает вдвое (GRAB_ZOOM).
            return this.shot(this.rectOf(pts, 6), p => p.bottlePaint(b, key, empty), this.K * 2);
        });
    },

    // ---------- ДОСКА ----------
    // На столе (общий вид) и после нарезки — на столешнице у мойки.
    boardOn(box, y, key) {
        return this.memo(key, () => {
            const R = KITCHEN_ROOM, h = R.BOARD.h;
            const pts = R.corners(box.x0, box.x1, y, y + h, box.z0, box.z1);
            return this.shot(this.rectOf(pts, 10), p => p.boardPaint(box, y));
        });
    },
    boardTable() { const R = KITCHEN_ROOM; return this.boardOn(R.BOARD, R.TABLE.h + R.TABLE.top, 'board-table'); },
    boardRest() { return this.boardOn(KITCHEN_ROOM.BOARD_REST, this.top(), 'board-rest'); },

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

    // ---------- ГОЛОВКА КРАНА ----------
    tapHead() {
        return this.memo('tap-head', () => {
            const R = KITCHEN_ROOM, T = R.TAP, y = this.top();
            const pts = [[T.x, y + T.h * 0.85, T.z - 0.12], [T.x, y + T.h * 0.6, T.z - 0.12]];
            return this.shot(this.rectOf(pts, 8), p => p.tapHead(), this.K * 2);
        });
    },

    // Где у крана излив, захват и выход струи — в сцене.
    hose() {
        const R = KITCHEN_ROOM, T = R.TAP, y = this.top() + 0.002;
        const a = R.project(T.x, y + T.h * 0.85, T.z - 0.12), b = R.project(T.x, y + T.h * 0.6, T.z - 0.12);
        return { anchor: a, pivot: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, out: b };
    },

    // ---------- ХОЛОДИЛЬНИК (витрина магазина) ----------
    fridge() {
        return this.memo('fridge', () => {
            const F = KITCHEN_ROOM.FRIDGE;
            const pts = KITCHEN_ROOM.corners(F.x0, F.x1 + 0.04, 0, F.h, F.z0 - 0.08, F.z1);
            return this.shot(this.rectOf(pts, 6), p => { p.opts = {}; p.fridgePaint(); p.fridgeDoors(0); }, 2);
        });
    }
};

if (typeof window !== 'undefined') window.KitchenRoomSprites = KitchenRoomSprites;
