// ================= КУХНЯ: НАКАЛ КОНФОРКИ =================
// План 35, п. 3.8. Продолжение KitchenRoomPaint (рисует KitchenRoomSprites).
//
// Плита — стеклокерамика: огня нет, под чёрным стеклом раскаляется
// спираль. Видно её только вокруг дна кастрюли, поэтому зона накала шире
// кастрюли (как у расширенной конфорки), а сам жар добирают отсветы:
// ореол на стекле и красный рефлекс на нижней кромке кастрюли.
//
// Две картинки накала — «тёмная вишня» (step 0) и «раскалена» (step 1):
// разгорание — их наплыв прозрачностью (kitchen.css), без перерисовки.
Object.assign(KitchenRoomPaint, {
    HEAT_R: 0.19,                    // радиус зоны накала, м (кастрюля — 0.14)

    burnerPaint(step) {
        // Пятно накала — то же «прямо перед камерой», что и кастрюля над ним.
        this.round(this.R.POT, () => {
            const R = this.R, P = R.POT, H = this.C.heat, c = this.ctx;
            const y = R.COUNTER.h + R.COUNTER.top + 0.0025, T = this.top(y), Z = this.HEAT_R;
            const hot = step >= 1;
            // Ореол на стекле: жар виден шире самой зоны.
            this.soft(this.ellipse(T, P.x, P.z, Z * 1.25, Z * 1.2, 40), this.A(hot ? H.hi : H[500], hot ? 0.55 : 0.4), this.rz(0.05, P.z));
            // Стекло над спиралью — красноватое, к краю зоны гуще.
            const zone = this.ellipse(T, P.x, P.z, Z, Z, 48);
            const o = this.P([P.x, y, P.z]), e = this.P([P.x + Z, y, P.z]);
            const rg = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, e.x - o.x);
            rg.addColorStop(0, this.A(H.deep, 0.5)); rg.addColorStop(0.7, this.A(hot ? H[500] : H.deep, 0.75)); rg.addColorStop(1, this.A(hot ? H.hi : H[500], 0.6));
            // Градиент сплющен по зоне: путь уже лежит в кадре, а заливка
            // читается в той системе, что стоит в момент fill().
            const ky = (this.P([P.x, y, P.z - Z]).y - this.P([P.x, y, P.z + Z]).y) / (2 * (e.x - o.x));
            this.path(zone);
            c.save(); c.translate(o.x, o.y); c.scale(1, ky); c.translate(-o.x, -o.y);
            c.fillStyle = rg; c.fill(); c.restore();
            // Спираль — кольца с шагом 1.6 см, внешние ярче (их и видно из-под
            // кастрюли). Свечение — тенью штриха, ядро — тонкой линией поверх.
            // Кольца собраны в два пути (внутренние и внешние): размытие тени —
            // самая дорогая операция, по разу на кольцо картинка стоила 35 мс.
            const rings = (a, b) => {
                c.beginPath();
                for (let r = 0.05; r <= Z - 0.006; r += 0.016) {
                    if (r < a || r >= b) continue;
                    this.ellipse(T, P.x, P.z, r, r, 40).forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
                    c.closePath();
                }
            };
            [[0, 0.12, 0.6, 0.4], [0.12, 1, 0.92, 0.8]].forEach(g => {
                rings(g[0], g[1]);
                c.save();
                c.shadowColor = hot ? H.hi : H[500]; c.shadowBlur = this.rz(0.01, P.z) * this.k;
                c.strokeStyle = this.A(hot ? H.hi : H[500], g[2]); c.lineWidth = this.lw(this.rz(0.006, P.z)); c.stroke();
                c.restore();
                if (hot) { c.strokeStyle = this.A(H.core, g[3]); c.lineWidth = this.lw(this.rz(0.0022, P.z)); c.stroke(); }
            });
            // Кромка зоны — тонкая светлая риска на стекле, как у настоящей плиты.
            this.path(zone); c.strokeStyle = this.A(this.C.glass.hi, 0.35); c.lineWidth = this.lw(this.rz(0.002, P.z)); c.stroke();
        });
    },

    // Рефлекс жара на кастрюле: та же рамка, что у кастрюли
    // (KitchenRoomSprites.potHeat), — ложится точно на неё.
    potHeatPaint() {
        this.round(this.R.POT, () => {
            const R = this.R, P = R.POT, H = this.C.heat, c = this.ctx;
            const y = R.COUNTER.h + R.COUNTER.top + 0.004;
            c.save();
            this.cylPath(P.x, y, P.z, P.r, P.h); c.clip();
            const lb = this.P([P.x, y, P.z - P.r]), lt = this.P([P.x, y + P.h * 0.4, P.z - P.r]);
            const vg = c.createLinearGradient(0, lb.y, 0, lt.y);
            vg.addColorStop(0, this.A(H.hi, 0.6)); vg.addColorStop(0.35, this.A(H[500], 0.25)); vg.addColorStop(1, this.A(H[500], 0));
            c.fillStyle = vg; c.fillRect(lb.x - 400, lt.y, 800, lb.y - lt.y + 40);
            // Отдельной яркой дуги по нижней кромке нет: тонкая — читалась
            // проволокой, размытая — обрезалась силуэтом и торчала крючком сбоку.
            // Хватает градиента: у самого дна он и так самый яркий.
            c.restore();
        });
    }
});
