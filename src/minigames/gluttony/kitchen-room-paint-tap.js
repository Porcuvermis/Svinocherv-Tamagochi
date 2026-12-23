// ================= КУХНЯ: СМЕСИТЕЛЬ =================
// Продолжение KitchenRoomPaint (план 35, п. 10а). Смеситель с вытяжной
// лейкой: розетка, корпус с рычагом, гусак, лейка с кольцом-хватом.
//
// Жил он строчкой в sinkPaint — толстая линия с бликом по гребню плюс
// цилиндр-головка, — и игрок увидел в нём «серый квадратик с серой
// ниточкой». Две причины: излив тянулся к камере (сжимался в палку, см.
// KITCHEN_ROOM.TAP) и хром был средним серым. Хром читается ПЕРЕПАДОМ, как
// у кастрюли: тёмный край, светлая полоса окна, отражённый свет у теневого
// края. Отсюда и полосы — у трубы (tube), и у цилиндров (CHROME_BANDS).
Object.assign(KitchenRoomPaint, {
    // Свет на экране — слева сверху: окно слева спереди.
    TAP_LIGHT: [-0.6, -0.8],

    // Хром — зеркало: кроме света и тени в нём отражается комната. Небо
    // окна холодит блик, тёплый кафель ложится полосой на теневой бок, а у
    // самого края — отсвет столешницы. Без отражений хром читался серым
    // пластиком.
    CHROME_BANDS() {
        const H = PALETTE.kitchenScene.chrome, C = this.C;
        const sky = this.mix(H[300], C.sky.top, 0.35), tile = this.mix(H[500], C.tile.lo, 0.45);
        return [[0, H[900]], [0.07, H[700]], [0.17, sky], [0.27, H[100]], [0.36, H[300]],
                [0.5, H[500]], [0.64, tile], [0.8, H[700]], [0.92, H[900]], [1, this.mix(H[700], C.top[500], 0.4)]];
    },

    tapPaint() {
        const R = this.R, T = R.TAP, G = R.tapGeo(), y0 = G.y0, C = this.C;
        // Тень на кафеле: излив в 10 см от стены, свет слева спереди —
        // тень уходит вправо и вниз и размыта. Без неё кран висел наклейкой.
        this.tubeShadow(G.axis.map(p => [p[0] + 0.04, p[1] - 0.035, R.BACK.z1 - 0.001]), T.r, 0.32, 5);
        this.soft(this.ellipse(this.top(y0), T.x + 0.012, T.z - 0.004, 0.046, 0.03, 20), this.A(C.shadow, 0.45), 5);
        // Известковые следы высохших капель вокруг розетки — кухней
        // пользуются.
        const rnd = this.rng(41);
        for (let i = 0; i < 6; i++) {
            const a = -Math.PI * (0.1 + rnd() * 0.8), d = 0.045 + rnd() * 0.03;
            const x = T.x + Math.cos(a) * d, z = T.z + Math.sin(a) * d * 0.7, r = 0.003 + rnd() * 0.004;
            const ring = this.ellipse(this.top(y0 + 0.0005), x, z, r, r * 0.8, 12);
            this.path(ring);
            this.ctx.strokeStyle = this.A(C.frame.hi, 0.35); this.ctx.lineWidth = this.lw(this.rz(0.0009, z)); this.ctx.stroke();
        }
        // розетка и корпус
        this.chromeCyl(T.x, y0, T.z, T.bodyR * 1.55, 0.007);
        this.chromeCyl(T.x, y0 + 0.007, T.z, T.bodyR, T.body - 0.007);
        // Шов картриджа: верх корпуса — отдельная крышка, к ней и крепится
        // рычаг.
        const ys = y0 + T.body * 0.62, H = PALETTE.kitchenScene.chrome;
        this.line([T.x - T.bodyR, ys, T.z], [T.x + T.bodyR, ys, T.z], H[900], this.rz(0.0014, T.z), 0.7);
        this.line([T.x - T.bodyR, ys - 0.0015, T.z], [T.x + T.bodyR, ys - 0.0015, T.z], H[100], this.rz(0.001, T.z), 0.7);
        // Рычаг — справа от корпуса, чуть вверх: так он виден целиком и не
        // спорит с изливом. Втулка толще, дальше — плоская лопатка.
        const ly = y0 + T.body * 0.74;
        this.tube([[T.x + T.bodyR * 0.4, ly, T.z - 0.004], [T.x + T.bodyR + 0.009, ly + 0.002, T.z - 0.005]], 0.0078, T.z);
        this.tube([[T.x + T.bodyR + 0.006, ly + 0.002, T.z - 0.005], [T.x + T.bodyR + 0.028, ly + 0.01, T.z - 0.006],
                   [T.x + T.bodyR + 0.05, ly + 0.021, T.z - 0.006]], 0.0048, T.z);
        // муфта, из которой растёт излив
        this.chromeCyl(T.x, y0 + T.body, T.z, T.r * 1.4, 0.01);
        this.tube(G.axis, T.r, T.z);
        // конец излива — кольцо, к нему пристёгнута лейка
        this.chromeCyl(G.end[0], G.end[1] - 0.002, T.z, T.r * 1.2, 0.008);
        if (!this.opts.game) this.tapHead();
    },

    // Лейка: шейка, верх, тёмное кольцо-хват с рёбрами, низ с фаской,
    // кнопка напора спереди. Висит от конца излива вниз. В игре — живым
    // спрайтом (KitchenRoomSprites.tapHead), в выпечке — только вне игры.
    tapHead() {
        const R = this.R, T = R.TAP, G = R.tapGeo(), x = G.end[0], ye = G.end[1], z = G.end[2];
        const h = T.head, r = T.headR, c = this.ctx, S = PALETTE.kitchenScene.steel, H = PALETTE.kitchenScene.chrome;
        // снизу вверх: верхняя часть ложится на нижнюю
        this.chromeFrustum(x, z, ye - h, r * 0.9, ye - h * 0.5, r);
        // кольцо-хват: тёмная резина с мягким бликом
        const g0 = ye - h * 0.52, g1 = ye - h * 0.32;
        this.frustumPath(x, z, g0, r * 1.03, g1, r * 1.03);
        c.fillStyle = this.cylGrad(x, (g0 + g1) / 2, z, r * 1.03,
            [[0, S[900]], [0.22, S[700]], [0.32, this.mix(S[700], H[300], 0.45)], [0.45, S[700]], [0.8, S[900]], [1, S[900]]]);
        c.fill();
        c.strokeStyle = this.A(S[900], 0.7); c.lineWidth = this.lw(this.rz(0.0012, z)); c.stroke();
        for (let i = 1; i <= 3; i++) {
            const yy = g0 + (g1 - g0) * i / 4, pts = [];
            for (let k = 0; k <= 12; k++) { const a = Math.PI * k / 12; pts.push(this.P([x + r * 1.03 * Math.cos(a), yy, z - r * 1.03 * Math.sin(a)])); }
            c.strokeStyle = this.A(S[900], 0.55); c.lineWidth = this.lw(this.rz(0.0014, z));
            c.beginPath(); pts.forEach((p, k) => k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke();
        }
        this.chromeFrustum(x, z, g1, r, ye - h * 0.12, r * 0.84, true);
        // шейка
        this.chromeFrustum(x, z, ye - h * 0.12, r * 0.72, ye, r * 0.72);
        // кнопка напора — на передней стороне верхней части
        const b = this.P([x - r * 0.12, ye - h * 0.22, z - r * 0.95]);
        const bw = this.rz(r * 0.5, z), bh = this.rz(h * 0.1, z);
        c.fillStyle = S[900];
        this.pill(b.x, b.y, bw, bh); c.fill();
        c.fillStyle = this.A(H[100], 0.5);
        this.pill(b.x - bw * 0.12, b.y - bh * 0.18, bw * 0.55, bh * 0.35); c.fill();
    },

    pill(cx, cy, w, h) {
        const c = this.ctx, r = Math.min(w, h) / 2;
        c.beginPath();
        c.moveTo(cx - w / 2 + r, cy - h / 2);
        c.lineTo(cx + w / 2 - r, cy - h / 2);
        c.arc(cx + w / 2 - r, cy, r, -Math.PI / 2, Math.PI / 2);
        c.lineTo(cx - w / 2 + r, cy + h / 2);
        c.arc(cx - w / 2 + r, cy, r, Math.PI / 2, Math.PI * 1.5);
        c.closePath();
    },

    // Усечённый конус вдоль высоты: силуэт по двум окружностям.
    frustumPath(x, z, y0, r0, y1, r1) {
        const pts = [];
        for (let i = 0; i < 28; i++) {
            const a = 2 * Math.PI * i / 28;
            pts.push([x + r0 * Math.cos(a), y0, z + r0 * Math.sin(a)], [x + r1 * Math.cos(a), y1, z + r1 * Math.sin(a)]);
        }
        this.hullPath(pts);
    },
    // cap — светлая крышка сверху: камера выше крана, и верх виден.
    chromeFrustum(x, z, y0, r0, y1, r1, cap) {
        const c = this.ctx, H = PALETTE.kitchenScene.chrome;
        this.frustumPath(x, z, y0, r0, y1, r1);
        c.fillStyle = this.cylGrad(x, (y0 + y1) / 2, z, Math.max(r0, r1), this.CHROME_BANDS());
        c.fill();
        c.strokeStyle = this.A(H[900], 0.6); c.lineWidth = this.lw(this.rz(0.0012, z)); c.stroke();
        if (cap) this.chromeCap(x, y1, z, r1);
    },
    chromeCyl(x, y, z, r, h) {
        this.chromeFrustum(x, z, y, r, y + h, r, true);
    },
    chromeCap(x, y, z, r) {
        const c = this.ctx, H = PALETTE.kitchenScene.chrome;
        this.path(this.ellipse(this.top(y), x, z, r, r, 24));
        const A = this.P([x - r, y, z]), B = this.P([x + r, y, z]);
        const g = c.createLinearGradient(A.x, A.y, B.x, B.y);
        g.addColorStop(0, H[300]); g.addColorStop(0.35, H[100]); g.addColorStop(1, H[500]);
        c.fillStyle = g; c.fill();
        c.strokeStyle = this.A(H[900], 0.45); c.lineWidth = this.lw(this.rz(0.001, z)); c.stroke();
    },

    // Хромовая труба по оси (точки в метрах) — полосами вдоль неё. Полоса
    // сдвигается к свету на долю ширины × (нормаль·свет): у стояка блик
    // слева, на гребне дуги — сверху, на спуске — снова слева, и переходит
    // плавно. С нормалью «к свету» по знаку полосы перескакивали на другой
    // бок посреди дуги — там, где труба идёт вдоль света.
    tube(pts3, r, z) {
        const c = this.ctx, H = PALETTE.kitchenScene.chrome, L = this.TAP_LIGHT, w = this.rz(2 * r, z);
        const q = pts3.map(p => this.P(p));
        const nrm = q.map((p, i) => {
            const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)];
            const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1;
            return [ty / l, -tx / l];
        });
        const line = (s, col, lw) => {
            c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
            c.beginPath();
            q.forEach((p, i) => {
                const n = nrm[i], k = (n[0] * L[0] + n[1] * L[1]) * s * w;
                if (i) c.lineTo(p.x + n[0] * k, p.y + n[1] * k); else c.moveTo(p.x + n[0] * k, p.y + n[1] * k);
            });
            c.stroke();
        };
        line(0, this.A(this.C.shadow, 0.55), w * 1.16);
        line(0, H[900], w);
        line(0.06, H[700], w * 0.8);
        line(-0.62, this.A(H[300], 0.6), w * 0.09);     // отражённый свет у теневого края
        line(-0.34, this.A(this.mix(H[500], this.C.tile.lo, 0.5), 0.55), w * 0.16);   // кафель
        line(0.12, H[500], w * 0.54);
        line(0.2, this.mix(H[300], this.C.sky.top, 0.35), w * 0.32);              // небо окна
        line(0.25, H[100], w * 0.13);
    },

    // Размытая тень трубы: как soft(), но штрихом — фигура уходит за кадр,
    // на место возвращается её тень (ctx.filter в Safari нет).
    tubeShadow(pts3, r, alpha, blur) {
        const c = this.ctx, q = pts3.map(p => this.P(p));
        const off = Math.max(...q.map(p => p.x)) - this.view.x + blur * 3 + 20;
        c.save();
        c.shadowColor = this.A(this.C.shadow, alpha);
        c.shadowBlur = blur * this.k;
        c.shadowOffsetX = off * this.k;
        c.translate(-off, 0);
        c.strokeStyle = this.C.shadow; c.lineWidth = this.rz(2 * r, pts3[0][2]);
        c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke();
        c.restore();
    },
});
