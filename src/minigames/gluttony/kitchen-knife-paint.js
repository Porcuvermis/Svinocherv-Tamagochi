// ================= КУХНЯ: НОЖИ — РИСУНОК ХОЛСТОМ =================
// План 35, п. 2.5а. Девять ступеней прокачки — девять разных орудий, от
// сточенного огрызка до бензопилы. Здесь — общее: список, приёмы стали,
// дерева и латуни, тень и блик. Сами рисунки — kitchen-knives-low.js (0–3),
// kitchen-knives-high.js (4–7), kitchen-saw-paint.js (8).
//
// Единицы у всех одни: ноль — ось поворота (там, где кончается рукоять),
// клинок влево, рукоять вправо. Свет слева сверху, как у всей кухни.
//
// У ступени (LIST) записано то, что нужно игре:
//   box   — рамка картинки;        blade — контур стали (маска блика);
//   edge  — где режущая кромка посередине клинка, ниже нуля: по ней орудие
//           ставится на доску (тесак держат выше, чем ножик);
//   move  — как режет (GluttonyMinigame.KNIFE_MOVES), ms — сколько длится
//           движение; beats — движений на один удар ступени (два быстрых
//           вместо одного); all — режет всё, что на доске, одним махом;
//   one   — короткое: сгребает продукты по одному;
//           grip — на сколько ось правее середины продукта;
//   dx    — сдвиг места в руке; low — на сколько ниже ложится на стол;
//   mask  — где ходит блик, если не по всей blade; punch — сила удара 0…1 (доска, отдача);
//   shine — сила блика (у ржавого его почти нет); saw — пила, своя механика.
//
// Живое (блик по клинку, тень на доске) — отдельные картинки, их двигает
// игра по позе (GluttonyMinigame.poseKnife): орудие рисуется один раз.
const KitchenKnifePaint = {
    K: 3,                                       // точек холста на единицу
    LIST: [],
    cache: {},

    C() { return PALETTE.kitchenScene.knife; },
    A(h, a) { return KitchenRoomPaint.A(h, a); },
    mix(a, b, t) { return KitchenRoomPaint.mix(a, b, t); },
    rng(s) { return KitchenRoomPaint.rng(s); },

    // Ступень прокачки → орудие. Список короче лестницы быть не может, но
    // конфиг правят отдельно от рисунка — лишняя ступень покажет последнее.
    at(level) { return this.LIST[Math.max(0, Math.min(this.LIST.length - 1, level | 0))]; },
    level() { return GameState.upgradeLevel(Backend.upgradeKey('gluttony', 'knife')); },

    canvas(B, K) {
        const k = K || this.K, c = document.createElement('canvas');
        c.width = Math.round(B.w * k); c.height = Math.round(B.h * k);
        const g = c.getContext('2d');
        g.setTransform(k, 0, 0, k, -B.x * k, -B.y * k);
        g.lineJoin = 'round'; g.lineCap = 'round';
        return { c, g };
    },

    // Адрес картинки — blob:, как у продуктов (KitchenFoodPaint.blob).
    url(id, make) {
        if (!this.cache[id]) this.cache[id] = KitchenFoodPaint.blob(make().toDataURL());
        return this.cache[id];
    },
    image(id, make, B) {
        return `<image href="${this.url(id, make)}" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}"/>`;
    },
    sheet(i) {
        const k = this.at(i), { c, g } = this.canvas(k.box);
        k.draw.call(this, g);
        return c;
    },
    knife(i) { return this.image('knife-' + i, () => this.sheet(i), this.at(i).box); },
    glint() { return this.image('glint', () => this.streak(), this.GLINT_BOX); },

    // ---------- ТЕНЬ ----------
    // Размытый силуэт самой картинки (ctx.filter в Safari нет): картинка
    // рисуется за краем, на место ложится только её тень.
    shadeBox(i) { const b = this.at(i).box, m = 16; return { x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m }; },
    shadow(i) {
        const B = this.shadeBox(i);
        return this.image('shadow-' + i, () => {
            const K = 1.5, b = this.at(i).box, { c, g } = this.canvas(B, K), far = 4000;
            g.shadowColor = this.A(PALETTE.kitchenRoom.shadow, 1);
            g.shadowBlur = 7 * K;
            g.shadowOffsetX = far * K;
            g.drawImage(this.sheet(i), b.x - far, b.y, b.w, b.h);
            return c;
        }, B);
    },

    // ---------- БЛИК ----------
    // Узкая светлая полоса поперёк клинка; игра скашивает её и ведёт вдоль
    // клинка по углу (poseKnife), под маской стали.
    GLINT_BOX: { x: -14, y: -44, w: 28, h: 116 },
    streak() {
        const B = this.GLINT_BOX, { c, g } = this.canvas(B, 2), k = this.C();
        g.fillStyle = this.lin(g, -14, 0, 14, 0, [[0, this.A(k.bladeHi, 0)], [0.42, this.A(k.bladeHi, 0.75)],
            [0.5, this.A(k.bladeHi, 1)], [0.58, this.A(k.bladeHi, 0.75)], [1, this.A(k.bladeHi, 0)]]);
        g.fillRect(B.x, B.y, B.w, B.h);
        return c;
    },

    // ================= ПРИЁМЫ =================
    lin(g, x0, y0, x1, y1, stops) {
        const gr = g.createLinearGradient(x0, y0, x1, y1);
        stops.forEach(s => gr.addColorStop(s[0], s[1]));
        return gr;
    },
    rad(g, x, y, r, stops, fx, fy) {
        const gr = g.createRadialGradient(x + (fx || 0), y + (fy || 0), 0, x, y, r);
        stops.forEach(s => gr.addColorStop(s[0], s[1]));
        return gr;
    },
    P(d) { return typeof d === 'string' ? new Path2D(d) : d; },
    line(g, d, color, w, a) {
        g.save();
        g.strokeStyle = a == null ? color : this.A(color, a); g.lineWidth = w;
        g.stroke(this.P(d)); g.restore();
    },
    rim(g, d, w, a) { this.line(g, d, PALETTE.kitchenRoom.shadow, w || 0.8, a || 0.55); },
    // Рисовать внутри контура.
    inside(g, d, fn) { g.save(); g.clip(this.P(d)); fn(); g.restore(); },

    // Полированная плоскость: у обуха темнее, к середине светлее (свет
    // сверху отражается от наклонной к кромке плоскости), продольная
    // шлифовка волосками, широкий косой отсвет окна.
    steel(g, d, b, o) {
        o = o || {};
        const k = this.C(), r = this.rng(o.seed || 17);
        const T = o.tones || [[0, k.bladeMid], [0.22, k.blade], [0.55, k.bladeMid], [1, k.bladeLo]];
        g.fillStyle = this.lin(g, 0, b.y0, 0, b.y1, T);
        g.fill(this.P(d));
        this.inside(g, d, () => {
            for (let i = 0; i < (o.hair == null ? 70 : o.hair); i++) {
                const y = b.y0 + r() * (b.y1 - b.y0), x0 = b.x0 + r() * (b.x1 - b.x0) * 0.8, len = 16 + r() * 80;
                g.strokeStyle = this.A(r() < 0.5 ? k.bladeHi : k.bladeLo, 0.12 + r() * 0.14);
                g.lineWidth = 0.35;
                g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + len, y + (r() - 0.5) * 0.4); g.stroke();
            }
            if (o.flash) this.flash(g, o.flash, b);
        });
    },
    // Косой отсвет: x — середина, w — ширина, a — сила.
    flash(g, f, b) {
        const k = this.C(), h = b.y1 - b.y0, s = h * 0.55;
        g.fillStyle = this.lin(g, f.x - f.w, 0, f.x + f.w, 0, [[0, this.A(k.bladeHi, 0)], [0.5, this.A(k.bladeHi, f.a)], [1, this.A(k.bladeHi, 0)]]);
        g.beginPath(); g.moveTo(f.x - f.w + s, b.y0); g.lineTo(f.x + f.w + s, b.y0);
        g.lineTo(f.x + f.w - s, b.y1); g.lineTo(f.x - f.w - s, b.y1); g.closePath(); g.fill();
    },

    // Дерево: объём бруска градиентом, волокна вдоль, мягкий блик сверху.
    wood(g, d, b, t, o) {
        o = o || {};
        const r = this.rng(o.seed || 5);
        g.fillStyle = this.lin(g, 0, b.y0, 0, b.y1, [[0, this.mix(t.hi, t[500], 0.35)], [0.22, t.hi], [0.55, t[500]], [1, t.lo]]);
        g.fill(this.P(d));
        this.inside(g, d, () => {
            const n = o.grain || 16, h = b.y1 - b.y0;
            for (let i = 0; i < n; i++) {
                const y = b.y0 + (i + r()) * h / n, a = (r() - 0.5) * h * 0.16, x0 = b.x0 + r() * 14;
                g.strokeStyle = this.A(r() < 0.72 ? t.lo : t.hi, 0.16 + r() * 0.26);
                g.lineWidth = 0.4 + r() * 0.7;
                g.beginPath(); g.moveTo(x0, y);
                g.bezierCurveTo(x0 + (b.x1 - x0) * 0.3, y + a, x0 + (b.x1 - x0) * 0.6, y - a, b.x1, y + a * 0.6);
                g.stroke();
            }
            const m = (b.x0 + b.x1) / 2, w = (b.x1 - b.x0) * 0.42;
            g.fillStyle = this.lin(g, m - w, 0, m + w, 0, [[0, this.A(t.hi, 0)], [0.45, this.A(PALETTE.kitchenScene.knife.bladeHi, o.gloss == null ? 0.42 : o.gloss)], [1, this.A(t.hi, 0)]]);
            g.beginPath(); g.ellipse(m, b.y0 + h * 0.2, w, h * 0.075, 0, 0, 7); g.fill();
        });
    },

    // Заклёпка: кольцо, шляпка, искра. t — { hi, 100, 500, lo } металла.
    rivet(g, x, y, r, t) {
        g.fillStyle = this.rad(g, x, y, r * 1.1, [[0, t.hi], [0.5, t[500]], [1, t.lo]], -r * 0.35, -r * 0.4);
        g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.strokeStyle = this.A(PALETTE.kitchenRoom.shadow, 0.65); g.lineWidth = 0.7; g.stroke();
        g.fillStyle = this.A(this.C().bladeHi, 0.9);
        g.beginPath(); g.arc(x - r * 0.35, y - r * 0.38, r * 0.24, 0, 7); g.fill();
    },
    chrome() { const c = PALETTE.kitchenScene.chrome; return { hi: c[100], 100: c[100], 500: c[500], lo: c[700] }; },

    // Металлический поясок (втулка, больстер, кольцо): отражает верх и низ
    // комнаты полосами — светлая, тёмная, рефлекс снизу.
    band(g, d, b, t) {
        g.fillStyle = this.lin(g, 0, b.y0, 0, b.y1, [[0, t[500]], [0.16, t.hi], [0.36, t[100] || t[500]], [0.62, t[500]], [0.86, t.lo], [1, t[500]]]);
        g.fill(this.P(d));
        this.rim(g, d, 0.7, 0.55);
    },

    // Тень детали на соседнюю: узкий перепад у стыка.
    contact(g, d, x0, x1, a) {
        const s = PALETTE.kitchenRoom.shadow;
        this.inside(g, d, () => {
            g.fillStyle = this.lin(g, x0, 0, x1, 0, [[0, this.A(s, a)], [1, this.A(s, 0)]]);
            g.fillRect(Math.min(x0, x1), -90, Math.abs(x1 - x0), 180);
        });
    }
};

if (typeof window !== 'undefined') window.KitchenKnifePaint = KitchenKnifePaint;
