// Кастрюля: полированная нержавейка. Продолжение KitchenRoomPaint.
// В игре она — спрайт (KitchenRoomSprites.pot): её несут к мойке, в неё
// льют и мешают поверх, в svg, по обрезке potRim() (кольцо r·0.93 на
// уровне обода). Поэтому силуэт и горловина — те же, что были: цилиндр
// R.POT и проём r·0.93; меняется только рисунок.
Object.assign(KitchenRoomPaint, {
    POT_LOOK: { bead: 1.05, mouth: 0.93, earY: 0.78, earOut: 0.042, earAng: 0.32, tube: 0.0105, base: 0.016 },

    // Полоса по БЛИЖНЕЙ половине цилиндра между высотами ya и yb: идёт по
    // изгибу нижнего эллипса. Вертикальный градиент на прямоугольнике
    // давал прямую границу поперёк круглого дна — «ступеньку» на боку.
    frontBand(cx, cz, r, ya, yb, n) {
        const m = n || 24, pts = [];
        for (let i = 0; i <= m; i++) { const a = Math.PI + Math.PI * i / m; pts.push([cx + r * Math.cos(a), ya, cz + r * Math.sin(a)]); }
        for (let i = m; i >= 0; i--) { const a = Math.PI + Math.PI * i / m; pts.push([cx + r * Math.cos(a), yb, cz + r * Math.sin(a)]); }
        return pts;
    },

    potPaint() {
        // Круглая — «прямо перед камерой» (KITCHEN_ROOM.projectRound).
        this.round(this.R.POT, () => {
            const R = this.R, P = R.POT, y = R.COUNTER.h + R.COUNTER.top + 0.004;
            this.potShadow(P, y);
            this.potEar(P, y, -1, false); this.potEar(P, y, 1, false);
            this.potBody(P, y);
            this.potEar(P, y, -1, true); this.potEar(P, y, 1, true);
            this.potMouth(P, y);
        });
    },

    // Тень: лампы вытяжки почти над кастрюлей — тень короткая, под самым
    // дном; плотная у стыка и мягкая вокруг.
    potShadow(P, y) {
        const C = this.C, T = this.top(y - 0.002);
        this.soft(this.ellipse(T, P.x + 0.01, P.z - 0.01, P.r * 1.18, P.r * 1.08, 28), this.A(C.shadow, 0.35), this.rz(0.03, P.z));
        this.soft(this.ellipse(T, P.x, P.z, P.r * 1.02, P.r * 0.98, 28), this.A(C.shadow, 0.6), this.rz(0.006, P.z));
    },

    // Бок. Цилиндр отражает комнату вертикальными полосами: у левой кромки
    // (скользящий взгляд) — небо в окне, у правой — кафель, левее середины
    // тёплый блик лампы, правее — тёмная полоса (пол, шкафы). Внизу — тёмное
    // стекло плиты, вверху под бортом — тень от борта.
    potBody(P, y) {
        const C = this.C, L = this.POT_LOOK, M = PALETTE.kitchenScene.steel, c = this.ctx;
        const sky = this.mix(M[300], C.sky.top, 0.45), tile = this.mix(M[300], C.tile[500], 0.4);
        const yt = y + P.h, ym = y + P.h / 2;
        this.cylPath(P.x, y, P.z, P.r, P.h);
        c.fillStyle = this.cylGrad(P.x, ym, P.z, P.r, [
            [0, M[700]], [0.035, sky], [0.08, M[100]], [0.14, M[500]], [0.22, M[300]], [0.29, M[100]],
            [0.33, M.spec], [0.37, M[100]], [0.45, M[300]], [0.55, M[500]], [0.65, this.mix(M[500], M[900], 0.35)],
            [0.75, M[500]], [0.84, tile], [0.91, M[500]], [0.97, M[700]], [1, M[900]]]);
        c.fill();
        c.save();
        this.cylPath(P.x, y, P.z, P.r, P.h); c.clip();
        // Тёплый рефлекс лампы и холодный — окна, мягко поверх полос.
        c.fillStyle = this.cylGrad(P.x, ym, P.z, P.r, [[0.18, this.A(C.glow, 0)], [0.32, this.A(C.glow, 0.28)], [0.42, this.A(C.glow, 0)], [0.78, this.A(C.cool, 0)], [0.85, this.A(C.cool, 0.22)], [0.93, this.A(C.cool, 0)]]);
        this.cylPath(P.x, y, P.z, P.r, P.h); c.fill();
        // Низ: отражение тёмного стекла плиты — полоса по изгибу дна,
        // размытая (стопка полос разной прозрачности давала ступеньки).
        this.soft(this.frontBand(P.x, P.z, P.r * 1.05, y - 0.03, y + 0.035), this.A(M[900], 0.42), this.rz(0.022, P.z));
        // Под бортом — узкая мягкая тень, тоже по изгибу.
        this.soft(this.frontBand(P.x, P.z, P.r * 1.05, yt - 0.012, yt + 0.01), this.A(M[900], 0.4), this.rz(0.005, P.z));
        c.restore();
        // Капсульное дно: матовый поясок со швом и светлой фаской над ним.
        this.fill(this.frontBand(P.x, P.z, P.r * 1.002, y, y + L.base), this.cylGrad(P.x, y, P.z, P.r, [[0, M[700]], [0.3, M[500]], [0.5, M[300]], [0.75, M[500]], [1, M[900]]]));
        const seam = (yy, col, al, w) => {
            const pts = this.frontBand(P.x, P.z, P.r * 1.002, yy, yy).slice(0, 25);
            c.beginPath(); pts.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
            c.strokeStyle = this.A(col, al); c.lineWidth = this.lw(this.rz(w, P.z)); c.stroke();
        };
        seam(y + L.base, M[900], 0.55, 0.0016);
        seam(y + L.base + 0.003, M[100], 0.5, 0.0014);
        // Контур — тёплый, как у остальных предметов кухни.
        this.cylPath(P.x, y, P.z, P.r, P.h);
        c.strokeStyle = this.A(C.shadow, 0.45); c.lineWidth = this.lw(this.rz(0.0035, P.z)); c.stroke();
    },

    // Ручка-петля из трубки на двух заклёпках, горизонтально у верха.
    // Петля дальше силуэта — рисуется до бока (бок её закрывает там, где
    // она уходит за кастрюлю); ближний конец с накладкой — после бока.
    potEar(P, y, s, near) {
        const L = this.POT_LOOK, M = PALETTE.kitchenScene.steel, c = this.ctx;
        const yh = y + P.h * L.earY, ca = Math.cos(L.earAng), zr = P.r * Math.sin(L.earAng);
        const at = t => [P.x + s * (P.r * ca + L.earOut * Math.sin(Math.PI * t)), yh + 0.006 * Math.sin(Math.PI * t), P.z - zr * Math.cos(Math.PI * t)];
        const th = this.rz(L.tube, P.z);
        const stroke = (t0, t1) => {
            const pts = [];
            for (let i = 0; i <= 16; i++) pts.push(this.P(at(t0 + (t1 - t0) * i / 16)));
            const go = (w, col, dy) => {
                c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
                c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y + dy) : c.moveTo(p.x, p.y + dy)); c.stroke();
            };
            go(th * 1.15, this.A(this.C.shadow, 0.45), th * 0.15);
            go(th, M[700], 0);
            go(th * 0.6, M[300], -th * 0.15);
            go(th * 0.22, M.spec, -th * 0.28);
        };
        if (!near) { stroke(0, 1); return; }
        stroke(0, 0.22);
        // Накладка на ближнем конце: овальная пластина и заклёпка.
        const m = at(0), q = this.P(m), w = this.rz(0.012, m[2]);
        c.fillStyle = M[700];
        c.beginPath(); c.ellipse(q.x, q.y, w * 0.55, w, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = M[300];
        c.beginPath(); c.ellipse(q.x - w * 0.1, q.y - w * 0.15, w * 0.32, w * 0.62, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = M.spec;
        c.beginPath(); c.arc(q.x - w * 0.15, q.y - w * 0.3, w * 0.16, 0, Math.PI * 2); c.fill();
    },

    // Борт и горловина. Скатанный борт: верх светлый (над ним свет вытяжки),
    // его скругление спереди — блик сверху и тёмный низ. Внутри видна
    // дальняя стенка: у обода светлая, книзу темнее; по ней — мягкий блик.
    potMouth(P, y) {
        const C = this.C, L = this.POT_LOOK, M = PALETTE.kitchenScene.steel, c = this.ctx;
        const yt = y + P.h, top = this.top(yt);
        // Скругление борта спереди.
        const band = this.frontBand(P.x, P.z, P.r * L.bead, yt - 0.008, yt);
        this.fill(band, this.lin([P.x, yt, P.z - P.r], [P.x, yt - 0.008, P.z - P.r], [[0, M.spec], [0.35, M[100]], [0.7, M[500]], [1, M[700]]]));
        // Верх борта.
        const rim = this.ellipse(top, P.x, P.z, P.r * L.bead, P.r * L.bead, 56);
        this.fill(rim, this.lin([P.x, yt, P.z - P.r], [P.x, yt, P.z + P.r], [[0, M.spec], [0.45, M[100]], [1, M[300]]]));
        this.fill(rim, this.lin([P.x - P.r, yt, P.z], [P.x + P.r, yt, P.z], [[0, this.A(C.glow, 0)], [0.4, this.A(C.glow, 0.25)], [1, this.A(C.glow, 0.05)]]));
        this.edge(rim, P.z, 0.45, 0.0035);
        // Горловина.
        const inner = this.ellipse(top, P.x, P.z, P.r * L.mouth, P.r * L.mouth, 56);
        this.fill(inner, this.lin([P.x, yt, P.z + P.r], [P.x, yt, P.z - P.r], [[0, M[300]], [0.18, M[100]], [0.4, M[500]], [0.75, M[700]], [1, M[900]]]));
        c.save();
        this.path(inner); c.clip();
        // Блик лампы на вогнутой дальней стенке — вертикальная полоса.
        const a = this.P([P.x - P.r * 0.5, yt, P.z]), b = this.P([P.x + P.r * 0.1, yt, P.z]);
        const g = c.createLinearGradient(a.x, 0, b.x, 0);
        g.addColorStop(0, this.A(M.spec, 0)); g.addColorStop(0.45, this.A(M.spec, 0.35)); g.addColorStop(1, this.A(M.spec, 0));
        const top0 = this.P([P.x, yt, P.z + P.r]), bot0 = this.P([P.x, yt, P.z - P.r]);
        c.fillStyle = g; c.fillRect(a.x, top0.y - 4, b.x - a.x, (bot0.y - top0.y) * 0.6);
        // Дно глубоко — ближняя часть проёма в тени передней стенки.
        this.fill(this.ellipse(this.top(y + 0.02), P.x, P.z, P.r * L.mouth, P.r * L.mouth, 40), this.A(M[900], 0.5));
        c.restore();
        // Кромка проёма: дальняя половина ловит свет, ближняя — в тени.
        const half = (a0, col, al, w) => {
            const pts = [];
            for (let i = 0; i <= 28; i++) { const t = a0 + Math.PI * i / 28; pts.push([P.x + P.r * L.mouth * Math.cos(t), yt, P.z + P.r * L.mouth * Math.sin(t)]); }
            c.beginPath(); pts.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
            c.strokeStyle = this.A(col, al); c.lineWidth = this.lw(this.rz(w, P.z)); c.stroke();
        };
        half(0, M.spec, 0.8, 0.0025);
        half(Math.PI, M[900], 0.5, 0.002);
    }
});
