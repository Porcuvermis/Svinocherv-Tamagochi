// ================= КУХНЯ: ТРИ ХОЛОДИЛЬНИКА =================
// Лестница холодильника — три разные вещи (решение игрока, 25.12.2026):
//   0 — старый советский: маленький, одна дверь, морозилка-коробочка;
//   1 — ретро: две двери, сливочная эмаль;
//   2 — из плоти, грязи и червей: дверь — клубок, который расползается.
// На каждой ступени на полках умещаются ВСЕ виды продуктов, какие к этой
// ступени есть в игре (KITCHEN.ingredients, поле tier).
//
// ---------- ЧТО ЗДЕСЬ, А ЧТО НЕТ ----------
// Здесь — размеры, полки, кадр камеры и ход дверей. Рисунок каждого —
// в своём файле, методами KitchenRoomPaint с приставкой art:
//   retro — kitchen-room-paint-fridge.js, old — kitchen-fridge-old.js,
//   flesh — kitchen-fridge-flesh.js (корпус), -flesh-in.js (нутро),
//   kitchen-fridge-worms.js (дверь).
// У рисунка три части: …Fridge (корпус и нутро, в выпечку), …Doors и
// …Light (живой слой).
//
// Каркас (KITCHEN_ROOM.FRIDGE и .SHELVES) один на всех, wear() переписывает
// его числа на месте: от него считаются камера, гнёзда, иней и тени.
const KITCHEN_FRIDGES = {
    now: 0,

    // body  — корпус в метрах; split — граница морозилки; wall — стенка;
    // ice   — проём морозилки: в нём шуба инея с нишей под пищеблок;
    // floor — дно нижнего отсека;
    // rows  — полки сверху вниз: тип и высота. Одного типа может быть
    //         несколько — продукты делятся между ними поровну;
    // fixed — у продукта своё место на полке (под ним нарисована подставка),
    //         иначе лежащие собираются к середине. Число — мест в ряду;
    // cam   — кадр: верх морозилки, кромка нижней полки, середина проёма;
    // brick — размер пищеблока; item — размер продуктов;
    // round — скругления: верх, низ, стык дверей;
    // single — дверь одна: морозилка открывается вместе со всем;
    // wave  — дверей нет, проём открывается от середины (…Front — граница);
    // tap   — куда жать на закрытую, высота; idle — дверь шевелится сама.
    LIST: [
        {
            art: 'old', single: true,
            body: { x0: -1.26, x1: -0.69, z0: 2.56, z1: 3.2, h: 1.4, split: 1.06, wall: 0.05 },
            floor: 0.12,
            ice: { x0: -1.19, x1: -0.76, y0: 1.085, y1: 1.32 },
            rows: [{ type: 'meat', y: 0.81 }, { type: 'veg', y: 0.555 }, { type: 'spice', y: 0.3 }],
            cam: { top: 84, shelf: 682, cx: 206 },
            brick: 0.98, item: 0.5,
            round: { top: 0.11, bot: 0.05, mid: 0.05 },
            // Ход двери: рычаг щёлкнул, а резинка прилипла. Дважды дёрнули —
            // на третий оторвалась, вылетела и долго болтается на разбитых
            // петлях. Закрывается с размаху и отскакивает: замок не ловит.
            path(from, to) {
                if (to > from) {
                    const stuck = from < 0.01 ? [[70, 0.014, 'out'], [90, 0.002, 'inout'], [60, 0, 'out'], [80, 0.024, 'out'], [90, 0.004, 'inout'], [60, 0.004, 'out']] : [];
                    return stuck.concat([[330 * (to - from) + 30, to, 'fling'], [130, to - 0.09, 'out'], [190, to, 'inout'],
                        [130, to - 0.035, 'out'], [150, to, 'inout'], [100, to - 0.012, 'out'], [120, to, 'inout']]);
                }
                return to > 0.001 ? [[380 * (from - to) + 20, to, 'inout']]
                    : [[400 * from + 20, 0, 'in'], [110, 0.07, 'out'], [130, 0, 'in'], [70, 0.02, 'out'], [80, 0, 'in']];
            },
            // Рывки всего холодильника вслед за дверью (KitchenRoomLayer.jolt).
            joltMs: 760,
            jolt(t, opening) {
                const hit = (at, a, len) => (t < at || t > at + len) ? 0 : a * Math.cos((t - at) / 16) * Math.pow(1 - (t - at) / len, 2);
                return opening ? hit(20, 1.6, 150) + hit(230, 2.4, 170) + hit(450, 3, 240) : hit(400, 2.6, 240) + hit(650, 1.2, 110);
            },
            // Лампочка загорается с третьего раза.
            flicker: [[0, 0], [40, 0.7], [70, 0.05], [230, 0.1], [260, 0.9], [300, 0.15], [420, 0.2], [450, 1], [490, 0.6], [560, 1]]
        },
        {
            art: 'retro',
            body: { x0: -1.27, x1: -0.62, z0: 2.55, z1: 3.2, h: 1.9, split: 1.42, wall: 0.05 },
            floor: 0.1,
            ice: { x0: -1.22, x1: -0.67, y0: 1.47, y1: 1.85 },
            rows: [{ type: 'meat', y: 1.13 }, { type: 'veg', y: 0.875 }, { type: 'veg', y: 0.62 }, { type: 'spice', y: 0.365 }],
            cam: { top: 84, shelf: 682, cx: 204 },
            brick: 1.24, item: 0.52,
            round: { top: 0.08, bot: 0.06, mid: 0.018 }
        },
        {
            art: 'flesh', wave: true, idle: true, fixed: 4, tap: 1.36,
            body: { x0: -1.29, x1: -0.6, z0: 2.55, z1: 3.2, h: 2.3, split: 1.655, wall: 0.052 },
            floor: 0.56,
            ice: { x0: -1.19, x1: -0.7, y0: 1.715, y1: 1.975 },
            rows: [{ type: 'meat', y: 1.41 }, { type: 'veg', y: 1.175 }, { type: 'veg', y: 0.94 }, { type: 'spice', y: 0.705 }],
            crown: 2.64,
            cam: { top: 100, shelf: 680, cx: 195 },
            brick: 0.98, item: 0.5,
            round: { top: 0.05, bot: 0.03, mid: 0.02 },
            // Черви сперва вздрагивают, потом расползаются рывками (рывок —
            // в самой двери); хвост пути — время, за которое наливаются
            // нижние железы: ход слоя обязан его дождаться.
            path(from, to) {
                return to > from ? (from < 0.01 ? [[150, 0.03, 'out']] : []).concat([[900 * (to - from) + 20, to, 'inout'], [420, to, 'out']]) : [[820 * (from - to) + 20, to, 'inout']];
            },
            flicker: [[0, 0], [860, 1]]
        }
    ],

    at(level) { return this.LIST[level == null ? this.now : Math.max(0, Math.min(this.LIST.length - 1, level))]; },
    level() { return Math.min(this.LIST.length - 1, Backend.fridgeLevel()); },

    // Поставить холодильник ступени: числа каркаса.
    wear(level) {
        this.now = Math.max(0, Math.min(this.LIST.length - 1, level));
        const f = this.at(), R = KITCHEN_ROOM;
        Object.assign(R.FRIDGE, f.body);
        R.SHELVES = f.rows;
        Object.assign(R.FRIDGE_CAM, f.cam);
        KitchenRoomPaint.FRIDGE_R = f.round;
    },
    // Сделать что-то при другом холодильнике и вернуть свой (витрина).
    during(level, fn) {
        const was = this.now;
        this.wear(level);
        try { return fn(); } finally { this.wear(was); }
    },

    // ---------- РАСКЛАДКА ----------
    // Что где лежит: ключи одного типа → [{ row, i, n }]: номер полки,
    // место на ней и сколько всего мест занято. all — все виды этого типа.
    spread(type, keys, all) {
        const f = this.at(), rows = f.rows.map((r, i) => i).filter(i => f.rows[i].type === type);
        if (!rows.length || !keys.length) return [];
        if (f.fixed) {
            return keys.map(k => {
                const j = Math.max(0, all.indexOf(k)), row = Math.min(rows.length - 1, Math.floor(j / f.fixed));
                return { key: k, row: rows[row], i: j - row * f.fixed, n: f.fixed };
            });
        }
        // Поровну на полки своего типа: одна битком и вторая пустая
        // читались бы «кончилось», хотя место просто есть.
        const per = Math.ceil(keys.length / rows.length);
        return keys.map((k, j) => {
            const row = Math.floor(j / per);
            return { key: k, row: rows[row], i: j - row * per, n: Math.min(per, keys.length - row * per) };
        });
    }
};

// Каркас нужен уже при загрузке: по нему считаются кадры камеры и гнёзда
// (KITCHEN_ART). Купленную ступень ставит вход в кухню.
KITCHEN_FRIDGES.wear(0);

if (typeof window !== 'undefined') window.KITCHEN_FRIDGES = KITCHEN_FRIDGES;
if (typeof module !== 'undefined') module.exports = KITCHEN_FRIDGES;
