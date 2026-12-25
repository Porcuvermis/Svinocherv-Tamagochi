// ================= КУХНЯ: ХОЛОДИЛЬНИК ИЗ ПЛОТИ — КИСТЬ =================
// Последняя ступень (решение игрока, 25.12.2026): плоть, грязь и черви;
// смесь боди-хоррора, биомеханики и готики. Готический портал из костей
// врос в мясо, над ним — отрезанная свиная голова, вместо двери — клубок
// живых червей, морозилка — лёд, наросший в груди: его держат рёбра и жилы.
//
// ---------- КАКИМ ОН НЕ ДОЛЖЕН БЫТЬ ----------
// Три отвергнутых подхода, чтобы не ходить по кругу:
//   1) первый рисованный — стиль верный, но «дурашливый»: одинаковые
//      колбасы, рты-звёздочки, сердце с открытки, череп;
//   2) объёмная модель — «совершенно недопустима по стилистике»;
//   3) запечённая карта высот с фактурой — «вырезал из фотографии и склеил
//      коллаж».
// Правило отсюда: рисует ТОТ ЖЕ художник, что и кухню (KitchenRoomPaint,
// контуры и плавные заливки холста), а страшно должно быть от того, ЧТО
// нарисовано. Никакого зерна, шума и пиксельной светотени.
//
// ---------- ИЗ ЧЕГО НАРИСОВАНО ----------
// Почти всё — ТРУБКА переменной толщины (fleshTube): червь, мышца, ребро,
// кишка, капля, корень. Вложенные тела сдвигаются к свету и плавно светлеют,
// контур — в тон материала. Один приём на всё, поэтому мясо, кость и червь
// из одного мира.
//
// Здесь размеры и кисть; дальше по файлам: -body (портал), -head (голова),
// -in (нутро), -maw (морозилка), kitchen-fridge-worms.js (живое).
// Цвета — PALETTE.kitchenFridges.flesh (на время рисунка стоят в C.fridge).
Object.assign(KitchenRoomPaint, {
    FLESH_SPRING: 1.985,     // откуда у проёма начинается стрельчатый верх
    FLESH_APEX: 2.17,        // остриё арки проёма
    FLESH_TOP: 2.53,         // остриё самого корпуса
    FLESH_HEART: 1.36,       // где на закрытой двери сердце: сюда и жмут

    fleshDim() {
        const R = this.R || KITCHEN_ROOM, Fr = R.FRIDGE, D = KITCHEN_FRIDGES.at(), zp = Fr.z0 + 0.018;
        return { R, Fr, D, zp, zf: Fr.z0 + this.FRIDGE_T, x0: Fr.x0 + Fr.wall, x1: Fr.x1 - Fr.wall, y0: D.floor, y1: this.FLESH_SPRING, ya: this.FLESH_APEX, zb: Fr.z1 - 0.035, cx: (Fr.x0 + Fr.x1) / 2 };
    },
    // Контур проёма: [x, y] в метрах, снизу слева против часовой.
    fleshArch(G, grow) {
        const g = grow || 0, x0 = G.x0 - g, x1 = G.x1 + g, y0 = G.y0 - g, ys = G.y1, ya = G.ya + g * 1.2, out = [], r = 0.03;
        out.push([x0 + r, y0], [x1 - r, y0], [x1 - r * 0.3, y0 + r * 0.3], [x1, y0 + r]);
        for (let i = 1; i <= 8; i++) out.push([x1, y0 + r + (ys - y0 - r) * i / 8]);
        for (let i = 1; i <= 8; i++) { const t = i / 8, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; out.push([a * x1 + b * (x1 - 0.015) + c * G.cx, a * ys + b * (ya - 0.045) + c * ya]); }
        for (let i = 7; i >= 0; i--) { const t = i / 8, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; out.push([a * x0 + b * (x0 + 0.015) + c * G.cx, a * ys + b * (ya - 0.045) + c * ya]); }
        for (let i = 7; i >= 1; i--) out.push([x0, y0 + r + (ys - y0 - r) * i / 8]);
        out.push([x0, y0 + r], [x0 + r * 0.3, y0 + r * 0.3]);
        return out;
    },
    fleshHole(G) { const F = this.front(G.zp); return this.fleshArch(G).map(p => F(p[0], p[1])); },

    // ================= ЦВЕТ МАТЕРИАЛА =================
    // Рампа: n ступеней от тени к свету плюс контур. Помнится на самом
    // материале — смешивать цвета каждый кадр на каждого червя дорого.
    tones(col, n) {
        const m = this._tones || (this._tones = new WeakMap()); let t = m.get(col);
        if (!t) m.set(col, t = {});
        if (!t.edge) { t.edge = this.mix(col.deep, col.lo, 0.3); t.crease = this.mix(col.deep, col.lo, 0.45); }
        if (!t[n]) {
            const S = [[0, this.mix(col.lo, col.deep, 0.12)], [0.3, this.mix(col.lo, col[500], 0.6)], [0.6, col[500]], [1, col.hi]], at = f => { for (let i = 1; i < S.length; i++) if (f <= S[i][0]) return this.mix(S[i - 1][1], S[i][1], (f - S[i - 1][0]) / (S[i][0] - S[i - 1][0])); return col.hi; };
            t[n] = Array.from({ length: n }, (_, i) => at(i / (n - 1)));
        }
        return t;
    },

    // ================= ТРУБКА =================
    // p — точки на ЭКРАНЕ с радиусом: [{ x, y, r }]; col — материал.
    // o: n     — вложенных тел (по толщине; у живого — меньше);
    //    rings — складки: сила 0…1, seg — шаг в радиусах, seed — их неровность;
    //    wet   — влажный блик, edge — обводка (0 — без неё);
    //    belt  — [с, по] поясок дождевого червя, номера точек;
    //    gut   — просвечивающая сердцевина (бледные черви), сила;
    //    cast  — тень на том, что под ней: сила; сужается вместе с телом;
    //    loop  — замкнута в кольцо: без торцов и шва;
    //    live  — рисуется каждый кадр: слоёв столько, сколько видно глазу.
    //            На общем виде червь толщиной в три точки, и среднее тело,
    //            второй блик и светлая дуга складки там впустую. 2 — в ходе
    //            двери: секунда рывка, разглядывать некогда.
    fleshTube(p, col, o) {
        const c = this.ctx, q = o || {}, LX = 0.5, LY = -0.866, N = [];
        if (p.length < 3) return;
        const n = p.length, sum = [0];
        let R = 0;
        for (let i = 0; i < n; i++) {
            const a = q.loop ? p[(i + n - 1) % n] : p[Math.max(0, i - 1)], b = q.loop ? p[(i + 1) % n] : p[Math.min(n - 1, i + 1)], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1;
            const nx = -ty / l, ny = tx / l;
            N.push({ x: nx, y: ny, tx: tx / l, ty: ty / l, d: nx * LX + ny * LY });
            if (i) sum.push(sum[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
            R = Math.max(R, p[i].r);
        }
        const px = R * this.k, small = q.live && (px < 8 || q.live > 1), m = q.n || (q.live ? (px > 13 && !small ? 5 : px > 3.5 ? 3 : 2) : px > 16 ? 9 : px > 9 ? 7 : px > 4 ? 5 : 3), T = this.tones(col, m);
        const round = P => { const L = P.length; c.moveTo((P[L - 2] + P[0]) / 2, (P[L - 1] + P[1]) / 2); for (let i = 0; i < L; i += 2) { const j = (i + 2) % L; c.quadraticCurveTo(P[i], P[i + 1], (P[i] + P[j]) / 2, (P[i + 1] + P[j + 1]) / 2); } c.closePath(); };
        const band = (k, sh, from, to, grow, ox, oy) => {
            const P = [], B = [], X = ox || 0, Y = oy || 0;
            for (let i = from; i <= to; i++) {
                const s = p[i], v = N[i], cx = s.x + v.x * v.d * s.r * sh + X, cy = s.y + v.y * v.d * s.r * sh + Y, r = s.r * k + (grow || 0);
                P.push(cx + v.x * r, cy + v.y * r); B.push(cx - v.x * r, cy - v.y * r);
            }
            c.beginPath();
            if (q.loop) { round(P); round(B); return; }
            for (let i = B.length - 2; i >= 0; i -= 2) P.push(B[i], B[i + 1]);
            round(P);
        }, paint = st => { c.fillStyle = st; c.fill(q.loop ? 'evenodd' : 'nonzero'); };
        if (q.cast && !(q.live && px < 3)) { const e = Math.min(R * 0.5, 3.4); band(1.06, 0, 0, n - 1, 0.3, -e * 0.5, e); paint(this.A(this.C.fridge.night, q.cast)); }
        const edge = q.edge == null ? Math.min(R * 0.12, 0.5 + R * 0.03) : q.edge;
        if (edge) { band(1, 0, 0, n - 1, edge); paint(T.edge); }
        // Тела: тень во всю ширину, к свету — уже, светлее и ближе к краю.
        for (let j = 0; j < m; j++) {
            const f = j / (m - 1), i = f > 0.7 && n > 6 && !q.loop ? 1 : 0;
            band(1 - f * 0.8, Math.pow(f, 1.15) * 0.52, i, n - 1 - i); paint(T[m][j]);
        }
        if (q.belt) {
            const M = this._belts || (this._belts = new WeakMap()), bc = M.get(col) || (M.set(col, { hi: col.belt, 500: col.belt, lo: col.beltLo, deep: col.deep }), M.get(col)), bt = this.tones(bc, 3);
            const to = Math.min(q.belt[1], n - 1);
            if (to - q.belt[0] > 0) (small ? [[0.94, 0.06, 1]] : q.live ? [[1.04, 0, 0], [0.7, 0.2, 2]] : [[1.04, 0, 0], [0.8, 0.14, 1], [0.42, 0.34, 2]]).forEach(([k, s, j]) => { band(k, s, q.belt[0], to); c.fillStyle = bt[3][j]; c.fill(); });
        }
        if (q.gut && !(q.live && px < 4)) {
            c.beginPath();
            for (let i = 2; i < n - 1; i++) { const s = p[i], v = N[i], x = s.x - v.x * v.d * s.r * 0.12, y = s.y - v.y * v.d * s.r * 0.12; if (i > 2) c.lineTo(x, y); else c.moveTo(x, y); }
            if (!q.live) { c.strokeStyle = this.A(col.lo, 0.34 * q.gut); c.lineWidth = R * 0.62; c.stroke(); } c.strokeStyle = this.A(col.deep, 0.3 * q.gut); c.lineWidth = R * (q.live ? 0.42 : 0.26); c.stroke();
        }
        if (q.rings && px > (q.live ? 2.6 : 2)) this.fleshCreases(p, N, sum, T, col, q, R);
        if (q.wet) this.fleshWet(p, N, q, R);
    },
    // Складки: шаг неровный, дуга выгнута к хвосту; у освещённого края рядом
    // светлая — сегмент вздут. Равные кольца читались шлангом.
    fleshCreases(p, N, sum, T, col, q, R) {
        const c = this.ctx, L = sum[sum.length - 1], few = q.live && (R * this.k < 8 || q.live > 1), step = R * (q.seg || (few ? 0.66 : 0.5)), n = p.length, dark = [], lite = [];
        let h = ((q.seed || 1) * 0.6180339) % 1, i = 1;
        for (let s = step * 0.8; s < L - step * 0.4; s += step * (0.7 + h * 0.6)) {
            h = (h * 7.13 + 0.317) % 1;
            while (i < n - 1 && sum[i] < s) i++;
            if (q.belt && i > q.belt[0] && i <= q.belt[1]) continue;
            const t = (s - sum[i - 1]) / ((sum[i] - sum[i - 1]) || 1), a = p[i - 1], b = p[i], u = N[i - 1], v = N[i];
            const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, r = (a.r + (b.r - a.r) * t) * 0.98, nx = u.x + (v.x - u.x) * t, ny = u.y + (v.y - u.y) * t, tx = u.tx + (v.tx - u.tx) * t, ty = u.ty + (v.ty - u.ty) * t, k = r * (0.42 + h * 0.2), g = nx * 0.5 - ny * 0.866 > 0 ? 1 : -1;
            dark.push(x + nx * r, y + ny * r, x + tx * k, y + ty * k, x - nx * r, y - ny * r);
            if (few) continue;
            const e = step * 0.3; lite.push(x + nx * r * g * 0.92 + tx * e, y + ny * r * g * 0.92 + ty * e, x + nx * r * g * 0.45 + tx * (k * 0.55 + e), y + ny * r * g * 0.45 + ty * (k * 0.55 + e), x + tx * (k * 0.5 + e), y + ty * (k * 0.5 + e));
        }
        const go = (A, w, col, al) => { c.beginPath(); for (let j = 0; j < A.length; j += 6) { c.moveTo(A[j], A[j + 1]); c.quadraticCurveTo(A[j + 2], A[j + 3], A[j + 4], A[j + 5]); } c.strokeStyle = this.A(col, al); c.lineWidth = Math.max(w, 0.5 / this.k); c.stroke(); };
        go(dark, R * 0.09, T.crease, 0.42 * q.rings);
        if (!few) go(lite, R * 0.12, col.hi, 0.42 * q.rings);
    },
    // Влага: мягкая широкая полоса и поверх неё рваные яркие мазки.
    // Мазки — отрезками от точки к точке, а не пунктиром: setLineDash на сотню
    // червей в кадре стоит дороже их самих.
    fleshWet(p, N, q, R) {
        const c = this.ctx, n = p.length, at = i => { const a = Math.min(n - 2, Math.floor(i)), t = i - a, f = m => { const s = p[m], v = N[m]; return [s.x + v.x * v.d * s.r * 0.54, s.y + v.y * v.d * s.r * 0.54]; }, A = f(a), B = f(a + 1); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; };
        if (!(q.live && (R * this.k < 13 || q.live > 1))) {
            c.beginPath(); for (let i = 1; i < n - 1; i++) { const e = at(i); if (i > 1) c.lineTo(e[0], e[1]); else c.moveTo(e[0], e[1]); }
            c.strokeStyle = this.A(this.C.fridge.wet, 0.16 * q.wet); c.lineWidth = R * 0.42; c.stroke();
        }
        let h = ((q.seed || 1) * 0.7548777) % 1;
        // В выпечке блики — линзами разной длины: ровный пунктир одинаковых
        // штрихов читался дорожной разметкой. Живым хватает штриха.
        if (!q.live) {
            for (let i = 0.6 + h; i < n - 2.2;) { h = (h * 5.31 + 0.217) % 1; const l = 0.7 + h * h * 3.4, m = Math.min(n - 1.6, i + l); this.crease([0, 0.33, 0.67, 1].map(t => at(i + (m - i) * t)), Math.max(R * (0.16 + 0.12 * h), 0.7 / this.k), this.C.fridge.wet, 0.75 * q.wet); i = m + 0.5 + ((h * 7.3) % 1) * 3; }
            return;
        }
        c.beginPath();
        for (let i = 1; i < n - 2; i += 0.7 + h * 1.5) { h = (h * 5.31 + 0.217) % 1; const a = at(i), m = Math.min(n - 1.2, i + 0.35 + h * 0.8), b = at(m); c.moveTo(a[0], a[1]); if (m - i > 0.7) { const e = at((i + m) / 2); c.lineTo(e[0], e[1]); } c.lineTo(b[0], b[1]); }
        c.strokeStyle = this.A(this.C.fridge.wet, 0.8 * q.wet); c.lineWidth = Math.max(R * 0.13, 0.5 / this.k); c.stroke();
    },
    // Виден ли кусок на холсте: свисающих из глазниц в открытом холодильнике
    // нет в кадре, а считались они каждый раз.
    fleshSeen(x0, y0, x1, y1) { const v = this.view; return x1 > v.x && x0 < v.x + v.w && y1 > v.y && y0 < v.y + v.h; },
    // То же в метрах: pts — [a, b, r] на плоскости F глубины z.
    fleshPts(F, z, pts) { const k = this.rz(1, z); return pts.map(q => { const s = this.P(F(q[0], q[1])); return { x: s.x, y: s.y, r: q[2] * k }; }); },
    fleshTubeAt(F, z, pts, col, o) { this.fleshTube(this.fleshPts(F, z, pts), col, o); },
    // Дуга через три точки (квадратичная), n звеньев; r — функция от 0…1.
    fleshBow(a, b, c, n, r) {
        const out = [];
        for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], r(t)]); }
        return out;
    },
    // Гладкая линия через любые точки [a, b, r]: по n звеньев на отрезок.
    fleshLine(P, n) {
        const out = [], at = i => P[Math.max(0, Math.min(P.length - 1, i))];
        for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) {
            const t = j / n, t2 = t * t, t3 = t2 * t, A = at(i - 1), B = at(i), C = at(i + 1), D = at(i + 2);
            out.push([0, 1, 2].map(m => 0.5 * (2 * B[m] + (C[m] - A[m]) * t + (2 * A[m] - 5 * B[m] + 4 * C[m] - D[m]) * t2 + (3 * B[m] - A[m] - 3 * C[m] + D[m]) * t3)).map((v, m) => m === 2 ? Math.max(0.0004, v) : v));
        }
        out.push(P[P.length - 1].slice());
        return out;
    },

    // ================= МЯСО И ПРОЧЕЕ =================
    // Мягкое пятно: тень или свет внутри уже обрезанной фигуры. Пятном, а не
    // размытием: filter на айфоне не работает, а градиент дёшев.
    fleshGlow(x, y, rx, ry, col, al, rot) {
        const c = this.ctx; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(1, ry / rx);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); [[0, 1], [0.35, 0.78], [0.7, 0.27], [1, 0]].forEach(s => g.addColorStop(s[0], this.A(col, al * s[1])));
        c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
    },
    // Мышца: пучок с волокнами вдоль; концы белёсые — сухожилия.
    fleshMuscle(F, z, pts, o) {
        const q = o || {}, O = this.C.fridge, c = this.ctx, p = this.fleshPts(F, z, this.fleshLine(pts, 7)), n = p.length, r = this.rng(q.seed || 1);
        this.fleshTube(p, q.col || O.meat, { edge: q.edge, cast: q.cast });
        const N = p.map((s, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [-(b.y - a.y) / l, (b.x - a.x) / l]; });
        const fib = Math.max(5, Math.min(16, Math.round(Math.max(...p.map(s => s.r)) * 1.5)));
        for (let j = 0; j < fib; j++) {
            const v = -0.84 + 1.68 * (j + r() * 0.7) / fib, a = Math.floor(r() * n * 0.35), b = n - 1 - Math.floor(r() * n * 0.35), hi = r() > 0.6;
            c.beginPath();
            for (let i = a; i <= b; i++) { const s = p[i], w = v + Math.sin(i * 0.5 + j) * 0.03, x = s.x + N[i][0] * s.r * w, y = s.y + N[i][1] * s.r * w; if (i > a) c.lineTo(x, y); else c.moveTo(x, y); }
            c.strokeStyle = hi ? this.A(O.pink, 0.34) : this.A(O.meat.deep, 0.3); c.lineWidth = this.lw(this.rz(0.0016 + r() * 0.0016, z)); c.stroke();
        }
        if (q.tendon) {
            const L = Math.max(3, Math.round(n * 0.3));
            (q.tendon === 2 ? [0, 1] : [1]).forEach(e => { for (let j = 0; j < 5; j++) { const v = -0.7 + j * 0.35; c.beginPath(); for (let i = 0; i < L; i++) { const m = e ? n - 1 - i : i, s = p[m]; const x = s.x + N[m][0] * s.r * v, y = s.y + N[m][1] * s.r * v; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
                const A = e ? p[n - 1] : p[0], B = p[e ? n - L : L - 1], g = c.createLinearGradient(A.x, A.y, B.x, B.y); g.addColorStop(0, this.A(O.bone.hi, 0.55)); g.addColorStop(1, this.A(O.bone.hi, 0)); c.strokeStyle = g; c.lineWidth = this.lw(this.rz(0.0032, z)); c.stroke(); } });
        }
        if (q.wet !== 0) this.fleshWet(p, N.map(m => ({ x: m[0], y: m[1], d: m[0] * 0.5 - m[1] * 0.866 })), { wet: q.wet || 0.6, seed: q.seed }, Math.max(...p.map(s => s.r)) * 0.75);
    },
    // Волокна по плоскости вдоль потока dir(a, b) → угол: коротким штрихом.
    fleshFibre(F, z, box, n, seed, dir, al) {
        const O = this.C.fridge, r = this.rng(seed), c = this.ctx;
        for (let i = 0; i < n; i++) {
            let a = box[0] + r() * (box[2] - box[0]), b = box[1] + r() * (box[3] - box[1]);
            const len = 0.04 + r() * 0.08, hi = r() > 0.55;
            c.beginPath();
            for (let j = 0; j <= 5; j++) { const q = this.P(F(a, b)); if (j) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); const t = dir(a, b) + (r() - 0.5) * 0.25; a += Math.cos(t) * len / 5; b += Math.sin(t) * len / 5; }
            c.strokeStyle = this.A(hi ? O.pink : O.night, (hi ? 0.16 : 0.26) * al * (0.5 + r())); c.lineWidth = this.lw(this.rz(0.0018 + r() * 0.0025, z)); c.stroke();
        }
    },
    // Вены: ветвятся и тоньшеют. Мягкие: тёмная подложка шире, сама вена
    // полупрозрачна — лежит ПОД плёнкой, а не царапиной поверх.
    fleshVein(F, z, a, b, ang, len, w, seed, al, art) {
        const O = this.C.fridge, r = this.rng(seed), c = this.ctx, segs = [];
        const grow = (x, y, t, l, q, d) => {
            const pts = [[x, y]]; let ax = x, ay = y, at = t;
            for (let i = 0; i < 7; i++) { at += (r() - 0.5) * 0.8; ax += Math.cos(at) * l / 7; ay += Math.sin(at) * l / 7; pts.push([ax, ay]); if (d < 2 && i > 0 && r() < 0.34) grow(ax, ay, at + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), l * 0.55, q * 0.6, d + 1); }
            segs.push({ pts, q });
        };
        grow(a, b, ang, len, w, 0);
        [[1.7, O.night, 0.22], [1, art ? O.artery : O.vein, 0.7], [0.3, art ? O.pink : O.veinHi, 0.5]].forEach(([k, col, m]) => segs.forEach(s => {
            c.beginPath();
            s.pts.forEach((p, i) => { const q = this.P(F(p[0], p[1])); if (!i) { c.moveTo(q.x, q.y); return; } const h = s.pts[i + 1]; if (h) { const e = this.P(F((p[0] + h[0]) / 2, (p[1] + h[1]) / 2)); c.quadraticCurveTo(q.x, q.y, e.x, e.y); } else c.lineTo(q.x, q.y); });
            c.strokeStyle = this.A(col, m * al); c.lineWidth = this.lw(this.rz(s.q * k, z)); c.stroke();
        }));
    },
    // Бугор мяса или жира: посадка, тело, влажный блик.
    fleshLump(F, z, a, b, r, seed, tone) {
        const O = this.C.fridge, q = this.P(F(a, b)), R = this.rz(r, z), c = this.ctx, rnd = this.rng(seed), sq = 0.72 + rnd() * 0.3, t = tone || O.meat;
        c.save(); c.translate(q.x, q.y); c.rotate((rnd() - 0.5) * 1.4); c.scale(1, sq);
        c.beginPath(); c.arc(-R * 0.05, R * 0.12, R * 1.08, 0, 7); c.fillStyle = this.A(this.tones(t, 3).edge, 0.75); c.fill();
        const g = c.createRadialGradient(R * 0.3, -R * 0.38, R * 0.05, R * 0.05, -R * 0.05, R * 1.05);
        g.addColorStop(0, t.hi); g.addColorStop(0.45, t[500]); g.addColorStop(0.9, t.lo); g.addColorStop(1, this.mix(t.lo, t.deep, 0.4));
        c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = g; c.fill();
        c.beginPath(); c.ellipse(R * 0.36, -R * 0.44, R * 0.24, R * 0.1, 0.5, 0, 7); c.fillStyle = this.A(O.wet, 0.8); c.fill();
        c.restore();
    },
    // Янтарная железа: налита изнутри, оболочка в прожилках.
    fleshGland(F, z, a, b, r, seed) {
        const O = this.C.fridge, q = this.P(F(a, b)), R = this.rz(r, z), c = this.ctx, rnd = this.rng(seed);
        c.beginPath(); c.arc(q.x, q.y, R * 1.08, 0, 7); c.fillStyle = this.tones(O.slime, 3).edge; c.fill();
        const g = c.createRadialGradient(q.x + R * 0.1, q.y + R * 0.15, R * 0.05, q.x, q.y, R);
        [[0, O.glowHi], [0.4, O.glow], [0.8, O.glowLo], [1, O.wine]].forEach(s => g.addColorStop(s[0], s[1]));
        c.beginPath(); c.arc(q.x, q.y, R, 0, 7); c.fillStyle = g; c.fill();
        c.strokeStyle = this.A(O.artery, 0.5); c.lineWidth = this.lw(R * 0.06);
        for (let i = 0; i < 5; i++) { const t = rnd() * 6.28; c.beginPath(); c.moveTo(q.x + Math.cos(t) * R, q.y + Math.sin(t) * R); c.quadraticCurveTo(q.x + Math.cos(t + 0.7) * R * 0.7, q.y + Math.sin(t + 0.7) * R * 0.7, q.x + Math.cos(t + 0.4) * R * 0.3, q.y + Math.sin(t + 0.4) * R * 0.3); c.stroke(); }
        c.beginPath(); c.ellipse(q.x + R * 0.34, q.y - R * 0.46, R * 0.22, R * 0.11, 0.6, 0, 7); c.fillStyle = this.A(O.wet, 0.9); c.fill();
    },
    // Свет железы на соседях.
    fleshShine(F, z, a, b, r, al) {
        const O = this.C.fridge, c = this.ctx, q = this.P(F(a, b)), R = this.rz(r, z), g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, R);
        g.addColorStop(0, this.A(O.glow, al)); g.addColorStop(0.4, this.A(O.glowLo, al * 0.45)); g.addColorStop(1, this.A(O.glowLo, 0));
        c.save(); c.globalCompositeOperation = 'screen'; c.beginPath(); c.arc(q.x, q.y, R, 0, 7); c.fillStyle = g; c.fill(); c.restore();
    },
    // Потёк: узкий, с утолщениями и тяжёлой каплей на конце. x, y, длина и
    // толщина — на экране; зовут и голова, и морозилка, и полки.
    fleshRun(x, y, len, w, seed, col, al) {
        const r = this.rng(seed), p = [{ x, y: y - w, r: w * 1.1 }];
        for (let i = 1; i < 8; i++) p.push({ x: x + (r() - 0.5) * w * 0.9, y: y + len * i / 8, r: w * (0.42 + r() * 0.26) });
        const e = p[7]; p.push({ x: e.x, y: y + len - w * 0.6, r: w * 0.95 }, { x: e.x, y: y + len + w * 0.3, r: w * 1.05 }, { x: e.x, y: y + len + w * 1.1, r: w * 0.55 });
        const c = this.ctx; c.save(); if (al) c.globalAlpha = al; this.fleshTube(p, col || this.C.fridge.blood, { n: 4, edge: w * 0.16 });
        c.beginPath(); c.ellipse(e.x + w * 0.35, y + len - w * 0.3, w * 0.2, w * 0.4, 0, 0, 7); c.fillStyle = this.A(this.C.fridge.wet, 0.75); c.fill(); c.restore();
    },

    // Позвонок: тело-бочонок поперёк хребта и острые отростки. ang — куда идёт
    // хребет, s — размер, side — сколько отростка с каждой стороны.
    fleshVertebra(F, z, a, b, ang, s, col, side, seed) {
        const r = this.rng(seed || 1), j = (r() - 0.5) * 0.22, t = ang + j, ux = Math.cos(t), uy = Math.sin(t), nx = -uy, ny = ux, L = side || [1, 1], w = 0.92 + r() * 0.16;
        [[1, L[0]], [-1, L[1]]].forEach(([d, l]) => {
            if (!l) return;
            const e = d * s * 1.7 * l * (0.85 + r() * 0.35), q = 0.25 + r() * 0.5;
            this.fleshTubeAt(F, z, [[a, b, s * 0.34], [a + nx * e * 0.5 + ux * s * 0.1, b + ny * e * 0.5 + uy * s * 0.1, s * 0.27], [a + nx * e * 0.85 + ux * s * q, b + ny * e * 0.85 + uy * s * q, s * 0.16], [a + nx * e * 1.05 + ux * s * (q + 0.35), b + ny * e * 1.05 + uy * s * (q + 0.35), s * 0.03]], col);
        });
        const at = (n, u, k) => [a + nx * s * n * w + ux * s * u, b + ny * s * n * w + uy * s * u, s * k];
        this.fleshTubeAt(F, z, [at(-0.9, 0, 0.24), at(-0.72, 0.04, 0.56), at(-0.36, 0, 0.52), at(0, -0.04, 0.47), at(0.36, 0, 0.52), at(0.72, 0.04, 0.56), at(0.9, 0, 0.24)], col);
        // Ямка сустава и грязь в ней.
        const c = this.ctx, q = this.P(F(a, b)), R = this.rz(s, z);
        this.fleshGlow(q.x - R * 0.1, q.y + R * 0.1, R * 0.42, R * 0.3, col.deep, 0.6);
    },
    // Хребет по точкам: позвонки через step.
    fleshSpine(F, z, line, step, s, col, side) {
        let rest = 0, k = 1;
        for (let i = 1; i < line.length; i++) {
            const p = line[i - 1], q = line[i], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
            for (let t = rest; t < l; t += step) { const y = p[1] + dy * t / l; this.fleshVertebra(F, z, p[0] + dx * t / l, y, ang, s, col, typeof side === 'function' ? side(y) : side, k++); }
            rest = (Math.ceil((l - rest) / step) * step + rest) - l;
        }
    },
    // Длинная кость поперёк: тело и по два мыщелка на концах.
    fleshBone(F, z, a0, a1, y, r) {
        const B = this.C.fridge.bone, p = [], n = 16;
        [[a0, 1], [a1, -1]].forEach(([a, s]) => [1, -1].forEach(d => this.fleshTubeAt(F, z, [[a + s * r * 2.6, y, r * 0.8], [a + s * r, y + d * r * 0.5, r * 0.95], [a, y + d * r * 0.8, r * 1.02], [a - s * r * 0.5, y + d * r * 0.8, r * 0.65]], B)));
        for (let i = 0; i <= n; i++) { const t = i / n, e = Math.abs(t * 2 - 1); p.push([a0 + r + (a1 - a0 - r * 2) * t, y + Math.sin(t * 5) * r * 0.16, r * (0.8 + 0.06 * Math.sin(t * 17) + 0.38 * Math.pow(e, 6))]); }
        this.fleshTubeAt(F, z, p, B);
        // Трещинки и бурое в них: кость старая, её грызли.
        const c = this.ctx, q = this.rng(Math.round(y * 997)); c.strokeStyle = this.A(B.deep, 0.42); c.lineWidth = this.lw(this.rz(0.0014, z));
        for (let i = 0; i < 7; i++) { const x = a0 + (a1 - a0) * (0.08 + q() * 0.84), l = 0.012 + q() * 0.03, A = this.P(F(x, y + (q() - 0.5) * r)), E = this.P(F(x + l, y + (q() - 0.5) * r)); c.beginPath(); c.moveTo(A.x, A.y); c.quadraticCurveTo((A.x + E.x) / 2, A.y + (q() - 0.5) * 2, E.x, E.y); c.stroke(); }
    },
    // Лежащий червяк: волна вокруг середины (x, y), длина l, наклон t.
    fleshCrawler(F, z, x, y, l, w, t, col, ph) {
        const p = [], A = l * 0.13;
        for (let j = 0; j <= 16; j++) { const u = j / 16 - 0.5, m = A * (Math.sin(u * 7.5 + ph) + 0.5 * Math.sin(u * 14 + ph * 2)); p.push([x + u * l * Math.cos(t) - m * Math.sin(t), y + u * l * Math.sin(t) + m * Math.cos(t), w * this.wormTaper(j / 16)]); }
        this.fleshTubeAt(F, z, p, col, { rings: 0.8, wet: 0.7, seed: Math.round(ph * 10) + 1, belt: w > 0.006 ? [4, 6] : null });
    },
    // Толщина червя по длине: острая голова, шея, ровное тело, хвост на нет.
    wormTaper(u) { return u < 0.14 ? 0.16 + 0.84 * Math.pow(Math.sin(u / 0.14 * 1.5708), 0.8) : u > 0.72 ? 1 - Math.pow((u - 0.72) / 0.28, 1.7) * 0.86 : 1; }
});
