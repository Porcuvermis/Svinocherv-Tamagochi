// ================= КУХНЯ: ОВОЩИ — ЖИВОПИСЬ =================
// Продолжение KitchenFoodPaint (приёмы — kitchen-food-kit.js). Каждый
// продукт пишется одинаковым порядком, как маслом по подмалёвку:
//   1. силуэт — от руки, не циркулем (у томата дольки и ямка у плодоножки,
//      у картошки бугры и плоское дно);
//   2. большой свет и собственная тень серпом — форма читается одним этим;
//   3. отражённый свет у нижнего края — продукт лежит, а не висит;
//   4. материал: глянец (томат — чёткий блик окна) или мат (картошка —
//      пятна, крапины, глазки), фактура шумом;
//   5. край — тень по контуру с теневой стороны.
Object.assign(KitchenFoodPaint, {
    // ---------- ТОМАТ ----------
    tomato(g) {
        const T = this.F().tomato, S = this.F().stem, H = this.F().herb;
        // Приплюснутый шар: пять еле заметных долек, плечи площе, у
        // плодоножки ямка.
        const pts = [];
        for (let i = 0; i < 64; i++) {
            const t = i / 64 * Math.PI * 2, lobe = 1 + 0.012 * Math.cos(5 * t + 0.5);
            const x = Math.cos(t) * 41 * lobe;
            let y = Math.sin(t) * 33 * lobe;
            // Ямка у плодоножки: верх чуть вдавлен посередине.
            if (y < 0) y *= 1 - 0.1 * Math.exp(-Math.pow(x / 11, 2));
            pts.push([x, y - 1]);
        }
        const body = this.smooth(pts);
        g.fillStyle = T[3]; g.fill(body);
        this.glow(g, body, -14, -12, 46, T[4], 0.9);
        this.glow(g, body, -17, -15, 20, T[5], 0.45);
        // Собственная тень, в ней — тепло просвечивающей мякоти.
        this.crescent(g, body, -15, -13, 9, T[1], 0.9);
        this.crescent(g, body, -6, -5, 6, T[0], 0.45);
        this.glow(g, body, 14, 18, 20, T[4], 0.35, 'screen', 0.6);
        // Отражённый свет от полки.
        this.crescent(g, body, -3, -3, 3, T[4], 0.45);
        // Дольки: от плодоножки мягкие ложбинки, рядом с каждой — светлый
        // гребень.
        const seams = [[-1, 30, 10], [1, 26, 14], [-1, 12, 26], [1, 8, 28]];
        const seam = (x, dx) => seams.forEach(([s, ex, ey]) => {
            x.beginPath(); x.moveTo(s * 4 + dx, -27);
            x.quadraticCurveTo(s * (ex * 0.7) + dx, -22, s * ex + dx, ey - 30 + 22);
            x.stroke();
        });
        this.soft(g, T[1], x => { x.lineWidth = 3; seam(x, 0); }, 3, 0.35, body);
        this.soft(g, T[5], x => { x.lineWidth = 2; seam(x, -2.5); }, 3, 0.25, body);
        // Ямка у плодоножки и светлая губа вокруг.
        this.glow(g, body, 0, -28, 15, T[0], 0.55, null, 0.4);
        this.soft(g, T[5], x => { x.lineWidth = 1.6; x.beginPath(); x.ellipse(0, -27, 12, 4.5, 0, 3.6, 6.1); x.stroke(); }, 1.5, 0.45, body);
        this.texture(g, body, 9, 9, 0.12, 'soft-light');
        // Глянец: блик окна с чётким ядром и отсвет снизу справа.
        this.spec(g, -18, -14, 7, 3.6, -0.62, 1);
        this.spec(g, -7, -21, 2.2, 1.2, -0.3, 0.8);
        this.gloss(g, 25, 12, 8, 3, 0.95, 0.25);
        this.edge(g, body, 0.6, 1.3);
        // Чашелистик: шесть узких листиков звездой, лежат на плече и
        // отбрасывают тень; сзади те, что дальше.
        const cy = -28, sep = [];
        for (let i = 0; i < 6; i++) {
            const a = i / 6 * Math.PI * 2 + 0.35, L = 15 + (i % 3) * 3.5;
            const ex = Math.cos(a) * L, ey = Math.sin(a) * L * 0.42;
            const nx = -Math.sin(a) * 3.2, ny = Math.cos(a) * 3.2 * 0.42, curl = (i % 2 ? 1 : -1) * 2.5;
            const p = new Path2D();
            p.moveTo(nx, cy + ny);
            p.quadraticCurveTo(ex * 0.55 + nx * 0.6 + curl, cy + ey * 0.55 + ny * 0.6 - 1, ex, cy + ey - 1.5);
            p.quadraticCurveTo(ex * 0.55 - nx * 0.6 + curl, cy + ey * 0.55 - ny * 0.6 - 1, -nx, cy - ny);
            p.closePath();
            sep.push({ p, a, ex, ey, back: Math.sin(a) < 0 });
        }
        this.soft(g, T[0], x => sep.forEach(s => { x.save(); x.translate(1.5, 2.2); x.fill(s.p); x.restore(); }), 2, 0.45, body);
        const leaf = s => {
            g.fillStyle = this.lin(g, 0, cy - 4, s.ex, cy + s.ey, [[0, S[1]], [0.5, S[2]], [1, S[3]]]);
            g.fill(s.p);
            g.strokeStyle = this.A(H[4], 0.55); g.lineWidth = 0.6;
            g.beginPath(); g.moveTo(0, cy); g.lineTo(s.ex * 0.85, cy + s.ey * 0.85 - 1); g.stroke();
            this.line(g, s.p, 0.35);
        };
        sep.filter(s => s.back).forEach(leaf);
        // Хвостик: короткий цилиндр, срез сверху светлый.
        const st = new Path2D('M-2.6 -27 Q-3.4 -36 -0.5 -42 L3.6 -41 Q1.6 -35 2.6 -27 Z');
        g.fillStyle = this.lin(g, -3, 0, 3.5, 0, [[0, S[3]], [0.45, S[2]], [1, S[0]]]);
        g.fill(st); this.line(g, st, 0.35);
        g.fillStyle = H[4]; g.beginPath(); g.ellipse(1.6, -41.6, 2.1, 1.1, 0.2, 0, 7); g.fill();
        sep.filter(s => !s.back).forEach(leaf);
    },

    // ---------- КАРТОШКА ----------
    // Мат: блика окна нет, свет — широкий и мягкий. Кожура — пятна, крапины,
    // светлые чечевички, затёртости и присохшая земля снизу. Глазки —
    // ямки с тенью внутри и светлым краем сверху.
    potato(g) {
        const P = this.F().potato;
        const body = this.smooth([[-49, 2], [-45, -15], [-30, -25], [-10, -28], [12, -27], [33, -22], [47, -10],
            [50, 6], [42, 20], [22, 28], [-2, 29], [-26, 27], [-42, 19]]);
        g.fillStyle = P[3]; g.fill(body);
        this.glow(g, body, -14, -12, 56, P[4], 0.85);
        this.glow(g, body, -18, -14, 26, P[5], 0.35);
        this.crescent(g, body, -15, -12, 10, P[1], 0.85);
        this.crescent(g, body, -6, -5, 6, P[0], 0.4);
        this.crescent(g, body, -3, -3, 3, P[4], 0.4);
        // Бугры: мягкие светлые и тёмные пятна поверх формы.
        [[22, -10, 14, 0.25], [-24, 6, 16, 0.2], [6, 12, 10, 0.18]].forEach(([x, y, r, a]) => {
            this.glow(g, body, x - 3, y - 3, r, P[5], a, 'soft-light');
            this.glow(g, body, x + 4, y + 5, r, P[1], a, 'multiply');
        });
        this.texture(g, body, 9, 21, 0.4, 'soft-light');
        this.texture(g, body, 4, 22, 0.22, 'soft-light');
        this.texture(g, body, 0.8, 23, 0.1);
        // Присохшая земля снизу и затёртость сверху.
        this.soft(g, P[0], x => { [[-20, 22, 12, 4], [14, 24, 9, 3], [36, 14, 6, 3]].forEach(([cx, cy, rx, ry]) => {
            x.beginPath(); x.ellipse(cx, cy, rx, ry, 0.2, 0, 7); x.fill(); }); }, 4, 0.3, body, 'multiply');
        this.soft(g, P[5], x => { x.beginPath(); x.ellipse(-8, -16, 13, 5, -0.15, 0, 7); x.fill(); }, 4, 0.22, body);
        // Крапины и чечевички.
        const r = KitchenRoomPaint.rng(31);
        g.save(); g.clip(body);
        for (let i = 0; i < 70; i++) {
            const x = -48 + r() * 96, y = -28 + r() * 56;
            g.fillStyle = this.A(P[1], 0.25 + r() * 0.35);
            g.beginPath(); g.ellipse(x, y, 0.4 + r() * 0.8, 0.3 + r() * 0.5, r() * 3, 0, 7); g.fill();
        }
        for (let i = 0; i < 16; i++) {
            const x = -44 + r() * 88, y = -24 + r() * 46;
            g.fillStyle = this.A(P[5], 0.55); g.beginPath(); g.ellipse(x, y, 1.3, 0.6, 0.2, 0, 7); g.fill();
            g.fillStyle = this.A(P[1], 0.5); g.beginPath(); g.ellipse(x + 0.2, y + 0.15, 0.6, 0.25, 0.2, 0, 7); g.fill();
        }
        g.restore();
        // Глазки.
        [[20, -6, 4.5, 2.4, 0.3], [-6, 14, 3.6, 1.8, -0.2], [-30, -8, 3, 1.6, 0.6], [36, 10, 2.6, 1.3, 0.9]].forEach(([x, y, rx, ry, a]) => {
            this.soft(g, P[1], c => { c.beginPath(); c.ellipse(x, y, rx * 1.5, ry * 1.6, a, 0, 7); c.fill(); }, 2.5, 0.35, body, 'multiply');
            this.soft(g, P[0], c => { c.beginPath(); c.ellipse(x - 0.4, y - 0.3, rx * 0.8, ry * 0.7, a, 0, 7); c.fill(); }, 1, 0.65, body);
            this.soft(g, P[5], c => { c.beginPath(); c.ellipse(x + 0.6, y + ry * 0.7, rx * 0.7, ry * 0.35, a, 0, 7); c.fill(); }, 0.8, 0.55, body);
        });
        this.glow(g, body, -16, -14, 30, this.F().spec, 0.1, 'screen', 0.6);
        this.edge(g, body, 0.6, 1.3);
    },

    // Точка кубической кривой: хребет моркови и чили.
    cubic(p0, p1, p2, p3) {
        return t => {
            const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
            return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
        };
    },
    // Корнеплод вдоль хребта: бока по ширине w(t), у толстого конца —
    // скруглённое плечо (полукруг назад), у тонкого — остриё.
    root(spine, w, n) {
        const L = [], R = [], N = n || 30, nrm = t => {
            const q = spine(Math.min(1, t + 0.01)), o = spine(Math.max(0, t - 0.01));
            const dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
            return [dx / l, dy / l];
        };
        for (let i = 0; i <= N; i++) {
            const t = i / N, p = spine(t), d = nrm(t), h = w(t) / 2;
            L.push([p[0] + d[1] * h, p[1] - d[0] * h]);
            R.push([p[0] - d[1] * h, p[1] + d[0] * h]);
        }
        const p0 = spine(0), d0 = nrm(0), h0 = w(0) / 2, cap = [];
        for (let k = 1; k < 6; k++) {
            const a = Math.PI * k / 6, c = Math.cos(a), sn = Math.sin(a);
            // от R0 через «назад» к L0
            cap.push([p0[0] - d0[1] * h0 * c - d0[0] * h0 * 0.55 * sn, p0[1] + d0[0] * h0 * c - d0[1] * h0 * 0.55 * sn]);
        }
        return { path: this.smooth(L.concat(R.reverse(), cap)), nrm };
    },

    // ---------- МОРКОВЬ ----------
    // Конус с изгибом: свет полосой по верхнему боку, собственная тень по
    // нижнему, поперёк — кольца-бороздки (тёмная ложбинка и светлый
    // валик), снизу пара корешков. Ботва — перистые листья на стеблях, а
    // не горошины.
    carrot(g) {
        const C = this.F().carrot, S = this.F().stem, H = this.F().herb;
        const spine = this.cubic([-42, -14], [-8, -9], [28, 4], [58, 22]);
        const w = t => 27 * Math.pow(1 - t, 0.8) + 1.6 + 2 * Math.sin(Math.PI * Math.min(1, t * 3));
        const { path: body, nrm } = this.root(spine, w, 34);
        // ---- ботва (за корнеплодом) ----
        const crown = spine(0), d0 = nrm(0);
        const fronds = [[-2.05, 34, 1], [-1.7, 40, 0], [-1.35, 33, 1], [-2.4, 26, 0]];
        const frondPts = fronds.map(([a, L]) => {
            const ex = crown[0] - d0[0] * 4 + Math.cos(a) * L, ey = crown[1] - d0[1] * 4 + Math.sin(a) * L;
            const sp = this.cubic([crown[0] - d0[0] * 3, crown[1] - d0[1] * 3], [crown[0] + Math.cos(a) * L * 0.35 - 4, crown[1] + Math.sin(a) * L * 0.35],
                [ex + 3, ey + 6], [ex, ey]);
            return sp;
        });
        // Тени листьев на моркови и друг на друге — мягким пятном.
        frondPts.forEach((sp, fi) => {
            const lw = fronds[fi][2] ? S[2] : S[1];
            this.stroke(g, [0, 0.25, 0.5, 0.75, 1].map(sp), 2.2 - fi * 0.2, lw);
            for (let k = 2; k <= 8; k++) {
                const t = k / 9, p = sp(t), q = sp(Math.min(1, t + 0.02));
                const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
                const ln = 9 * (1 - t * 0.55);
                [-1, 1].forEach(sd => {
                    const ang = Math.atan2(uy, ux) + sd * 0.8;
                    const tip = [p[0] + Math.cos(ang) * ln, p[1] + Math.sin(ang) * ln];
                    const leaf = this.taper([p, [(p[0] + tip[0]) / 2 + ux * 1.2, (p[1] + tip[1]) / 2 + uy * 1.2], tip], 3.2 * (1 - t * 0.4));
                    g.fillStyle = (k + sd + fi) % 3 === 0 ? H[4] : (k % 2 ? H[3] : H[2]);
                    g.fill(leaf);
                    g.strokeStyle = this.A(S[0], 0.35); g.lineWidth = 0.4; g.stroke(leaf);
                });
            }
            const tip = sp(1), tl = this.taper([sp(0.94), tip, [tip[0] + (tip[0] - sp(0.94)[0]) * 0.6, tip[1] + (tip[1] - sp(0.94)[1]) * 0.6]], 3);
            g.fillStyle = H[4]; g.fill(tl);
        });
        // ---- корнеплод ----
        g.fillStyle = C[3]; g.fill(body);
        this.glow(g, body, -24, -20, 46, C[4], 0.7);
        this.crescent(g, body, -4, -9, 6, C[1], 0.85);
        this.crescent(g, body, -2, -4, 3, C[0], 0.35);
        this.crescent(g, body, -1.2, -2.2, 1.6, C[4], 0.45);
        // Свет полосой по верхнему боку.
        const band = [];
        for (let i = 0; i <= 10; i++) { const t = i / 10 * 0.9, p = spine(t), d = nrm(t), h = w(t) * 0.22; band.push([p[0] + d[1] * h, p[1] - d[0] * h]); }
        this.soft(g, C[5], x => x.fill(this.taper(band, 7)), 2.5, 0.6, body);
        this.texture(g, body, 6, 41, 0.22, 'soft-light');
        // Кольца-бороздки.
        const rr = KitchenRoomPaint.rng(43);
        const rings = [];
        for (let t = 0.07; t < 0.9; t += 0.06 + rr() * 0.05) rings.push([t, 0.55 + rr() * 0.45, rr() < 0.5 ? 1 : -1]);
        const ringPath = (x, dt) => rings.forEach(([t, part, sd]) => {
            const p = spine(t + dt), d = nrm(t), h = w(t) / 2;
            const a = [p[0] + d[1] * h * sd, p[1] - d[0] * h * sd], b = [p[0] - d[1] * h * (part * 2 - 1) * sd, p[1] + d[0] * h * (part * 2 - 1) * sd];
            x.beginPath(); x.moveTo(a[0], a[1]);
            x.quadraticCurveTo(p[0] + d[0] * 2.5, p[1] + d[1] * 2.5, b[0], b[1]); x.stroke();
        });
        this.soft(g, C[1], x => { x.lineWidth = 1.1; ringPath(x, 0); }, 0.8, 0.55, body);
        this.soft(g, C[5], x => { x.lineWidth = 0.9; ringPath(x, 0.012); }, 0.8, 0.45, body);
        // Кончик темнее, у плеча — зеленоватая макушка.
        this.glow(g, body, 56, 21, 10, C[1], 0.5);
        this.glow(g, body, crown[0] - 2, crown[1], 9, S[2], 0.45, 'multiply', 1.4);
        this.spec(g, -20, -20, 4, 1.2, 0.3, 0.5);
        this.edge(g, body, 0.55, 1.2);
        // Корешки снизу.
        g.strokeStyle = this.A(C[1], 0.7); g.lineWidth = 0.5;
        [[0.3, 7], [0.48, 5], [0.62, 6]].forEach(([t, l]) => {
            const p = spine(t), d = nrm(t), h = w(t) / 2, a = [p[0] - d[1] * h, p[1] + d[0] * h];
            g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[0] + 2, a[1] + l * 0.6, a[0] + l * 0.6, a[1] + l); g.stroke();
        });
        // Основания стеблей на макушке — короткие толстые черенки (кольцо
        // среза здесь читалось срезанной морковью).
        frondPts.forEach((sp, fi) => this.stroke(g, [sp(0), sp(0.08), sp(0.16)], 3 - fi * 0.3, fi % 2 ? S[1] : S[2]));
    },

    // ---------- ЧЕРНИКА ----------
    // Горсть ягод: дальние сначала, ближние поверх и бросают на них тень.
    // Ягода — шар с налётом (пыльная голубизна сверху: без неё черника —
    // чёрные шарики) и коронкой — звёздчатой воронкой с тёмным дном.
    // left — сколько ягод осталось (слева): под ножом горсть убывает по
    // ягоде (KitchenCutPaint.restUrl). Без него — вся горсть.
    berry(g, left) {
        const B = this.F().berry, C = this.C();
        const all = [[-22, -10, 15, 0.2], [5, -15, 14, 1.1], [28, -3, 14.5, 2.3], [-9, 9, 17.5, 0.6], [17, 16, 16.5, 1.7]]
            .filter((b, i, a) => left == null || a.filter(q => q[0] < b[0]).length < left);
        all.forEach(([x, y, r, rot], i) => {
            const p = new Path2D(); p.ellipse(x, y, r, r * 0.95, 0, 0, 7);
            g.fillStyle = B[3]; g.fill(p);
            this.glow(g, p, x - r * 0.4, y - r * 0.45, r * 1.3, B[4], 0.8);
            this.crescent(g, p, -r * 0.42, -r * 0.42, r * 0.3, B[1], 0.85);
            this.crescent(g, p, -r * 0.16, -r * 0.16, r * 0.15, B[0], 0.4);
            this.crescent(g, p, -r * 0.1, -r * 0.12, r * 0.08, B[4], 0.4);
            // Налёт: пыльная голубизна, гуще сверху, с зерном.
            this.glow(g, p, x - r * 0.2, y - r * 0.5, r * 1.1, C.cool, 0.32, 'screen');
            this.texture(g, p, 0.8, 101 + i, 0.08, 'soft-light');
            this.texture(g, p, 4, 111 + i, 0.2, 'soft-light');
            // Коронка: пять лепестков воронкой, дно тёмное.
            const cx = x + r * 0.22, cy = y - r * 0.3, cr = r * 0.22;
            const star = new Path2D();
            for (let k = 0; k < 10; k++) {
                const t = rot + k * Math.PI / 5, rr = k % 2 ? cr * 0.5 : cr;
                star.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr * 0.75);
            }
            star.closePath();
            // Мягко: резкая чёрная звезда читалась наклейкой.
            this.soft(g, B[5], c => { c.save(); c.translate(0.7, 0.9); c.fill(star); c.restore(); }, 0.8, 0.45, p);
            this.soft(g, B[1], c => c.fill(star), 0.6, 0.75, p);
            this.soft(g, B[0], c => { c.beginPath(); c.ellipse(cx, cy, cr * 0.36, cr * 0.26, 0, 0, 7); c.fill(); }, 0.8, 0.8, p);
            this.spec(g, x - r * 0.42, y - r * 0.48, r * 0.16, r * 0.08, -0.6, 0.55);
            this.edge(g, p, 0.6, 1.1, [x - r, y - r, x + r, y + r]);
            // Тень на соседей сзади — до того, как ляжет следующая ягода.
            const next = all[i + 1];
            if (next) this.soft(g, B[0], c => { c.beginPath(); c.ellipse(next[0] + 2, next[1] + 2, next[2] * 1.05, next[2] * 0.95, 0, 0, 7); c.fill(); }, 4, 0.35, p);
        });
    }
});
