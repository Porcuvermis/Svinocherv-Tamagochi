// ================= КУХНЯ: ШЕФ-НОЖ — РИСУНОК ХОЛСТОМ =================
// План 35, п. 2.5. Нож нарисован по устройству, а не силуэтом: клинок
// (обух, плоскость с сатиновой шлифовкой, спуск к кромке, подвод — светлая
// нитка самой кромки), больстер — стальной воротник между клинком и
// рукоятью, рукоять — две чёрные накладки на хвостовике (сталь видна
// полосой по верху и низу) и три заклёпки. Свет слева сверху, как у всей
// кухни.
//
// Единицы — те же, что у прежнего svg-ножа: ноль — ось поворота у
// больстера, клинок влево, рукоять вправо. Поэтому зоны захвата, ось и
// углы игры не поменялись.
//
// Живое (блик по клинку, тень на доске) — отдельные картинки, их двигает
// игра по углу ножа (GluttonyMinigame.poseKnife): нож рисуется один раз.
const KitchenKnifePaint = {
    K: 3,                                       // точек холста на единицу
    BOX: { x: -198, y: -26, w: 294, h: 52 },
    BLADE: 'M8 -14 H-150 Q-176 -11 -188 -1 Q-160 7 -120 10 Q-60 14 8 14 Z',
    cache: {},

    C() { return PALETTE.kitchenScene.knife; },
    A(h, a) { return KitchenRoomPaint.A(h, a); },
    mix(a, b, t) { return KitchenRoomPaint.mix(a, b, t); },

    canvas(box, K) {
        const B = box || this.BOX, k = K || this.K, c = document.createElement('canvas');
        c.width = Math.round(B.w * k); c.height = Math.round(B.h * k);
        const g = c.getContext('2d');
        g.setTransform(k, 0, 0, k, -B.x * k, -B.y * k);
        g.lineJoin = 'round'; g.lineCap = 'round';
        return { c, g };
    },

    // Адрес картинки — blob:, как у продуктов (KitchenFoodPaint.blob).
    url(id, fn) {
        if (!this.cache[id]) this.cache[id] = KitchenFoodPaint.blob(fn.call(this).toDataURL());
        return this.cache[id];
    },
    image(id, fn, B) {
        return `<image href="${this.url(id, fn)}" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}"/>`;
    },
    knife() { return this.image('knife', this.draw, this.BOX); },
    shadow() { return this.image('shadow', this.shade, this.SHADE_BOX); },
    glint() { return this.image('glint', this.streak, this.GLINT_BOX); },

    lin(g, x0, y0, x1, y1, stops) {
        const gr = g.createLinearGradient(x0, y0, x1, y1);
        stops.forEach(s => gr.addColorStop(s[0], s[1]));
        return gr;
    },

    // Контур рукояти: накладки от больстера до торца, снизу — выступ под
    // палец у больстера, торец скруглён.
    handlePath() {
        return new Path2D('M16 -13 C40 -14 62 -14 76 -12.5 Q88 -10.5 88 0 Q88 11 76 13 '
            + 'C62 14.5 44 15 30 14 Q22 17 16 14 Z');
    },
    bolsterPath() { return new Path2D('M17 -16.5 H7 Q1.5 -8 2.5 0 Q2 9 7 15.5 H17 Z'); },

    draw() {
        const { c, g } = this.canvas(), k = this.C(), Ch = PALETTE.kitchenScene.chrome, R = PALETTE.kitchenRoom;
        const blade = new Path2D(this.BLADE);
        // ---------- КЛИНОК ----------
        // Плоскость: у обуха темнее, к середине светлеет (свет сверху
        // отражается от наклонной к кромке плоскости).
        g.fillStyle = this.lin(g, 0, -14, 0, 14, [[0, k.bladeMid], [0.22, k.blade], [0.5, k.bladeMid], [1, k.bladeLo]]);
        g.fill(blade);
        g.save(); g.clip(blade);
        // Сатиновая шлифовка — продольные волоски.
        const r = KitchenRoomPaint.rng(17);
        for (let i = 0; i < 70; i++) {
            const y = -14 + r() * 28, x0 = -190 + r() * 150, len = 20 + r() * 90;
            g.strokeStyle = this.A(r() < 0.5 ? k.bladeHi : k.bladeLo, 0.12 + r() * 0.14);
            g.lineWidth = 0.35;
            g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + len, y + (r() - 0.5) * 0.4); g.stroke();
        }
        // Спуск: от линии спуска к кромке — своя полоса, светлее у линии и
        // темнее у кромки; линия спуска идёт параллельно кромке.
        const grind = new Path2D('M8 3 Q-60 4 -118 -0.5 Q-158 -3 -184 -4 L-188 -1 Q-160 7 -120 10 Q-60 14 8 14 Z');
        g.fillStyle = this.lin(g, 0, 2, 0, 14, [[0, k.bladeHi], [0.35, k.blade], [1, k.bladeLo]]);
        g.globalAlpha = 0.9; g.fill(grind); g.globalAlpha = 1;
        g.strokeStyle = this.A(k.bladeLo, 0.55); g.lineWidth = 0.6;
        g.beginPath(); g.moveTo(8, 3); g.quadraticCurveTo(-60, 4, -118, -0.5); g.quadraticCurveTo(-158, -3, -184, -4); g.stroke();
        // Широкий косой отсвет — неподвижный: сталь отражает окно.
        g.fillStyle = this.lin(g, -110, 0, -70, 0, [[0, this.A(k.bladeHi, 0)], [0.5, this.A(k.bladeHi, 0.5)], [1, this.A(k.bladeHi, 0)]]);
        g.beginPath(); g.moveTo(-100, -16); g.lineTo(-72, -16); g.lineTo(-92, 16); g.lineTo(-120, 16); g.closePath(); g.fill();
        g.restore();
        // Подвод — светлая нитка самой кромки, под ней тень.
        g.strokeStyle = this.A(k.bladeHi, 0.95); g.lineWidth = 0.9;
        g.beginPath(); g.moveTo(6, 13.2); g.quadraticCurveTo(-60, 13.2, -120, 9.2); g.quadraticCurveTo(-160, 6.2, -186, -1.2); g.stroke();
        // Обух: светлая грань и тёмная под ней.
        g.strokeStyle = k.bladeHi; g.lineWidth = 1;
        g.beginPath(); g.moveTo(6, -13.4); g.lineTo(-150, -13.4); g.quadraticCurveTo(-175, -10.5, -186, -1.8); g.stroke();
        g.strokeStyle = this.A(k.bladeLo, 0.6); g.lineWidth = 0.6;
        g.beginPath(); g.moveTo(6, -12.2); g.lineTo(-148, -12.2); g.stroke();
        g.strokeStyle = this.A(R.shadow, 0.5); g.lineWidth = 0.8; g.stroke(blade);

        // ---------- РУКОЯТЬ ----------
        const hp = this.handlePath();
        // Хвостовик: сталь выглядывает между накладками полосой по верху и
        // низу (накладки ниже по высоте — scale 0.92). Обводкой кругом она
        // читалась серебряной каймой-наклейкой.
        g.save(); g.clip(hp);
        g.fillStyle = Ch[300]; g.fillRect(14, -16, 76, 4.2);
        g.fillStyle = Ch[700]; g.fillRect(14, 11.8, 76, 5);
        g.restore();
        g.fillStyle = this.lin(g, 0, -14, 0, 15, [[0, k.handleHi], [0.3, k.handle], [1, this.mix(k.handle, R.shadow, 0.4)]]);
        g.save(); g.scale(1, 0.92); g.fill(hp); g.restore();
        g.save(); g.scale(1, 0.92); g.clip(hp);
        // Блик по верху накладки — мягкая полоса, ярче к середине.
        g.fillStyle = this.lin(g, 20, 0, 86, 0, [[0, this.A(k.handleHi, 0)], [0.45, this.A(k.handleHi, 0.85)], [1, this.A(k.handleHi, 0.1)]]);
        g.beginPath(); g.ellipse(54, -8.5, 32, 2.6, 0, 0, 7); g.fill();
        g.restore();
        // Заклёпки: стальное кольцо, плоская шляпка, искра.
        [30, 50, 70].forEach((x, i) => {
            const y = 0.4 + i * 0.3;
            const gr = g.createRadialGradient(x - 1.2, y - 1.4, 0.2, x, y, 4);
            gr.addColorStop(0, Ch[100]); gr.addColorStop(0.5, k.rivet); gr.addColorStop(1, Ch[700]);
            g.fillStyle = gr; g.beginPath(); g.arc(x, y, 3.8, 0, 7); g.fill();
            g.strokeStyle = this.A(R.shadow, 0.7); g.lineWidth = 0.7; g.stroke();
            g.fillStyle = this.A(Ch[100], 0.95); g.beginPath(); g.arc(x - 1.3, y - 1.4, 0.9, 0, 7); g.fill();
        });
        g.strokeStyle = this.A(R.shadow, 0.6); g.lineWidth = 0.8;
        g.save(); g.scale(1, 0.92); g.stroke(hp); g.restore();

        // ---------- БОЛЬСТЕР ----------
        const bp = this.bolsterPath();
        g.fillStyle = this.lin(g, 0, -16.5, 0, 15.5, [[0, Ch[100]], [0.3, Ch[300]], [0.6, Ch[500]], [1, Ch[700]]]);
        g.fill(bp);
        g.save(); g.clip(bp);
        // Скруглённая передняя грань ловит свет полумесяцем.
        g.strokeStyle = this.A(Ch[100], 0.95); g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(7.5, -15.5); g.quadraticCurveTo(3, -8, 3.6, 0); g.stroke();
        g.fillStyle = this.lin(g, 8, 0, 17, 0, [[0, this.A(Ch[100], 0)], [0.6, this.A(Ch[100], 0.55)], [1, this.A(Ch[100], 0)]]);
        g.fillRect(8, -17, 9, 33);
        g.restore();
        g.strokeStyle = this.A(R.shadow, 0.55); g.lineWidth = 0.8; g.stroke(bp);
        return c;
    },

    // ---------- ТЕНЬ ----------
    // Силуэт ножа, размытый тенью холста (ctx.filter в Safari нет): фигура
    // рисуется за краем, на место ложится только её тень.
    SHADE_BOX: { x: -214, y: -40, w: 326, h: 80 },
    shade() {
        const B = this.SHADE_BOX, K = 1.5, { c, g } = this.canvas(B, K), far = 4000;
        g.shadowColor = this.A(PALETTE.kitchenRoom.shadow, 1);
        g.shadowBlur = 7 * K;
        g.shadowOffsetX = far * K;
        g.translate(-far, 0);
        g.fillStyle = PALETTE.kitchenRoom.shadow;
        g.fill(new Path2D(this.BLADE));
        g.fill(this.bolsterPath());
        g.fill(this.handlePath());
        return c;
    },

    // ---------- БЛИК ----------
    // Узкая светлая полоса поперёк клинка; игра скашивает её и ведёт вдоль
    // клинка по углу (poseKnife), под маской клинка.
    GLINT_BOX: { x: -14, y: -18, w: 28, h: 36 },
    streak() {
        const B = this.GLINT_BOX, { c, g } = this.canvas(B, 3), k = this.C();
        g.fillStyle = this.lin(g, -14, 0, 14, 0, [[0, this.A(k.bladeHi, 0)], [0.42, this.A(k.bladeHi, 0.75)],
            [0.5, this.A(k.bladeHi, 1)], [0.58, this.A(k.bladeHi, 0.75)], [1, this.A(k.bladeHi, 0)]]);
        g.fillRect(B.x, B.y, B.w, B.h);
        return c;
    }
};

if (typeof window !== 'undefined') window.KitchenKnifePaint = KitchenKnifePaint;
