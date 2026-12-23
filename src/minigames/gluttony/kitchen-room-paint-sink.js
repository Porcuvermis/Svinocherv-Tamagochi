// ================= КУХНЯ: СТОЛЕШНИЦА, МОЙКА, БУТЫЛИ =================
// Продолжение KitchenRoomPaint. Размеры — из KITCHEN_ROOM (COUNTER, SINK,
// BOTTLES): все трое уже стоят в кадрах и в игре, двигать их нельзя.
//
// Были заглушками (игрок: «на уровне стола»):
//  * столешница — одна заливка с прямыми линиями. Теперь — клеёный щит из
//    ламелей: каждая своего тона, с волокнами и стыками «на шип», по лаку
//    свет окна; длинная кромка скруглена, торец — торцевое дерево;
//  * мойка — серый прямоугольник со сливом на дне. Дна с этой камеры НЕ
//    видно вовсе: камера на 67 см выше столешницы и в 2.7 м от мойки, и
//    ближний борт закрывает всё ниже 7 см от края дальней стенки. В проёме
//    — только верх дальней стенки и правая боковина; так и нарисовано, по
//    проекции, с обрезкой по проёму (тот же приём, что нутро холодильника);
//  * бутыли — цилиндры с белым поясом. Теперь у каждой своя форма (плечи,
//    горло, венчик), стекло на просвет: окно сзади, поэтому края стекла
//    светятся, а жидкость горит в середине и густеет к краям; этикетка
//    бумажная, по цилиндру, со своим рисунком (без букв); пробка у каждой
//    своя — пробковая, жестяная, в фольге.
Object.assign(KitchenRoomPaint, {

    // ---------- СТОЛЕШНИЦА ----------
    // Щит из ламелей вдоль длинной стороны. lipFront/lipSide — видимые
    // кромки (z0 и x0).
    worktop(x0, x1, z0, z1, lipFront, lipSide) {
        const R = this.R, C = this.C, K = R.COUNTER, y0 = K.h, y1 = K.h + K.top, c = this.ctx;
        const T = this.top(y1), r = this.rng(Math.round(x0 * 100 + z0 * 10) + 300);
        const xs = x0 - (lipSide ? K.lip : 0), zs = z0 - (lipFront ? K.lip : 0);
        const alongX = (x1 - xs) >= (z1 - zs);
        const span = alongX ? z1 - zs : x1 - xs, n = Math.max(3, Math.round(span / 0.042));
        const tones = [];
        // Ламели: тон у каждой свой, и каждая склеена из двух-трёх кусков
        // по длине — стык «на шип» виден сменой тона и тонкой поперечной
        // щелью. Без этого щит читается пластиком «под дерево».
        for (let k = 0; k < n; k++) {
            const a = (alongX ? zs : xs) + span * k / n, b = (alongX ? zs : xs) + span * (k + 1) / n;
            const L0 = alongX ? xs : zs, L1 = alongX ? x1 : z1;
            const cuts = [L0];
            let p = L0 + (0.25 + r() * 0.5) * 0.7;
            while (p < L1 - 0.15) { cuts.push(p); p += 0.45 + r() * 0.5; }
            cuts.push(L1);
            const t0 = 0.25 + r() * 0.5;
            tones.push(t0);
            for (let s = 0; s + 1 < cuts.length; s++) {
                const t = s ? 0.2 + r() * 0.6 : t0;
                const tone = t < 0.5 ? this.mix(C.top.lo, C.top[500], t * 2) : this.mix(C.top[500], C.top.hi, (t - 0.5) * 2);
                const q = alongX ? this.quad(T, cuts[s], a, cuts[s + 1], b) : this.quad(T, a, cuts[s], b, cuts[s + 1]);
                this.fill(q, tone);
                if (s) {
                    const A = alongX ? [cuts[s], y1, a] : [a, y1, cuts[s]], B = alongX ? [cuts[s], y1, b] : [b, y1, cuts[s]];
                    this.line(A, B, C.top.edge, this.rz(0.0016, alongX ? (a + b) / 2 : cuts[s]), 0.45);
                }
            }
            // Волокна — тонкие неровные волны вдоль ламели.
            const zc = alongX ? (a + b) / 2 : (z0 + z1) / 2;
            c.lineWidth = this.lw(this.rz(0.0011, zc));
            for (let g = 0; g < 3; g++) {
                const u = a + (b - a) * (0.2 + g * 0.3 + (r() - 0.5) * 0.1), ph = r() * 6, amp = (b - a) * (0.05 + r() * 0.08);
                c.strokeStyle = this.A(C.top.edge, 0.12 + r() * 0.14);
                c.beginPath();
                for (let t = 0; t <= 24; t++) {
                    const v = L0 + (L1 - L0) * t / 24, w = u + Math.sin(ph + v * 7) * amp;
                    const q = this.P(alongX ? [v, y1, w] : [w, y1, v]);
                    if (t) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y);
                }
                c.stroke();
            }
            // Клеевой шов между ламелями.
            if (k) {
                const A = alongX ? [L0, y1, a] : [a, y1, L0], B = alongX ? [L1, y1, a] : [a, y1, L1];
                this.line(A, B, C.top.edge, this.rz(0.0014, alongX ? a : (z0 + z1) / 2), 0.35);
            }
        }
        this.grain(this.quad(T, xs, zs, x1, z1), 0.06);
        // Лак: к стене темнее (там угол и тень шкафов), к кромке светлее.
        this.fill(this.quad(T, xs, zs, x1, z1), this.lin([xs, y1, z1], [xs, y1, zs],
            [[0, this.A(C.shadow, 0.16)], [0.45, this.A(C.shadow, 0)], [0.9, this.A(C.top.hi, 0)], [1, this.A(C.top.hi, 0.25)]]));
        this.ao(T, xs, z1 - 0.1, x1, z1, 'b1', 0.3);
        // Длинная кромка — скруглённая: свет по верху, тень по низу.
        const lip = (F, a0, a1, dirA, zEdge, endGrain) => {
            const q = this.quad(F, a0, y0, a1, y1);
            this.fill(q, this.lin(dirA(a0, y1), dirA(a0, y0), [[0, C.top.hi], [0.2, C.top[500]], [0.7, C.top.lo], [1, C.top.edge]]));
            if (endGrain) {
                // Торец: концы ламелей — каждая своим тоном, торцевое
                // дерево темнее пластины.
                for (let k = 0; k < n; k++) {
                    const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n;
                    const t = tones[k];
                    this.fill(this.quad(F, a, y0, b, y1), this.A(t < 0.5 ? C.top.edge : C.top.lo, 0.25 + 0.2 * Math.abs(t - 0.5)));
                    if (k) this.line(dirA(a, y0), dirA(a, y1), C.top.deep, this.rz(0.0012, zEdge), 0.35);
                }
            }
            this.line(dirA(a0, y1 - 0.003), dirA(a1, y1 - 0.003), C.sun, this.rz(0.0028, zEdge), 0.6);
            this.line(dirA(a0, y0 + 0.002), dirA(a1, y0 + 0.002), C.top.deep, this.rz(0.002, zEdge), 0.45);
            this.edge(q, zEdge, 0.4);
        };
        if (lipFront) {
            lip(this.front(zs), xs, x1, (a, b) => [a, b, zs], zs, !alongX);
            // Тень под свесом столешницы на фасадах.
            this.ao(this.front(zs + K.lip + 0.001), xs, y0 - 0.09, x1, y0, 'b1', 0.4);
        }
        if (lipSide && this.facing([xs, y1, (zs + z1) / 2], [-1, 0, 0])) {
            lip(this.side(xs), zs, z1, (a, b) => [xs, b, a], (zs + z1) / 2, alongX);
            this.ao(this.side(xs + K.lip + 0.001), zs, y0 - 0.09, z1, y0, 'b1', 0.4);
        }
    },

    // ---------- МОЙКА ----------
    SINK_LOOK: { flange: 0.03, depth: 0.17, r: 0.032 },

    // Несколько контуров одним путём (для «рамки» evenodd).
    pathMany(list) {
        const c = this.ctx;
        c.beginPath();
        list.forEach(pts => {
            pts.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
            c.closePath();
        });
    },

    sinkPaint() {
        const R = this.R, S = R.SINK, K = R.COUNTER, M = PALETTE.kitchenScene.steel, C = this.C, c = this.ctx;
        const L = this.SINK_LOOK, m = L.flange, y = K.h + K.top + 0.003, F = this.top(y);
        const ix0 = S.x0 + m, ix1 = S.x1 - m, iz0 = S.z0 + m, iz1 = S.z1 - m, yb = y - L.depth;
        const outer = this.rr(F, S.x0, S.z0, S.x1, S.z1, L.r + 0.01, 6);
        const open = this.rr(F, ix0, iz0, ix1, iz1, L.r, 6);
        // Борт лежит на столешнице: тень под ним узкая и плотная.
        this.soft(this.rr(this.top(y - 0.003), S.x0 - 0.004, S.z0 - 0.006, S.x1 + 0.006, S.z1, L.r + 0.012, 6), this.A(C.shadow, 0.4), this.rz(0.006, S.z0));

        // Чаша — по проекции, под обрезкой проёмом: видно ровно то, что
        // видит камера (верх дальней стенки и правая боковина).
        c.save();
        this.path(open); c.clip();
        this.fill(open, M[700]);
        const zc = (iz0 + iz1) / 2;
        // Дальняя стенка: окно у неё за спиной, она в своей тени; к краю
        // светлее (отражает светлую столешницу и кафель), вглубь темнее.
        const Ff = this.front(iz1);
        this.fill(this.quad(Ff, ix0, yb, ix1, y), this.lin([0, y, iz1], [0, y - 0.07, iz1],
            [[0, M[300]], [0.08, M[100]], [0.2, M[500]], [0.55, M[700]], [1, M[900]]]));
        // Шлифовка — горизонтальные риски.
        const rnd = this.rng(77);
        c.lineWidth = this.lw(this.rz(0.0008, iz1));
        for (let i = 0; i < 18; i++) {
            const yy = y - 0.004 - rnd() * 0.075;
            c.strokeStyle = this.A(rnd() < 0.5 ? M[100] : M[700], 0.18 + rnd() * 0.2);
            const a = this.P([ix0 + rnd() * 0.1, yy, iz1]), b = this.P([ix1 - rnd() * 0.1, yy, iz1]);
            c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
        }
        // Правая боковина: смотрит в комнату и к окну — светлее дальней.
        const Fs = this.side(ix1);
        this.fill(this.quad(Fs, iz0, yb, iz1, y), this.lin([ix1, y, zc], [ix1, y - 0.075, zc],
            [[0, M[300]], [0.3, M[500]], [1, M[700]]]));
        // У ближнего борта взгляд уходит глубже всего — там темнее всего:
        // это и делает мойку глубокой, а не подносом.
        this.ao(F, ix0, iz0, ix1, iz0 + 0.09, 'b0', 0.55);
        // Скруглённый угол между стенками — блик вдоль ребра.
        const cA = this.P([ix1 - 0.004, y, iz1]), cB = this.P([ix1 - 0.004, y - 0.09, iz1]);
        const g = c.createLinearGradient(cA.x, cA.y, cB.x, cB.y);
        g.addColorStop(0, this.A(M.spec, 0.7)); g.addColorStop(1, this.A(M.spec, 0));
        c.strokeStyle = g; c.lineWidth = this.rz(0.006, iz1);
        c.beginPath(); c.moveTo(cA.x, cA.y); c.lineTo(cB.x, cB.y); c.stroke();
        // Под завальцованным краем — тёмная полоса: край нависает над стенкой.
        c.lineWidth = this.rz(0.006, zc);
        c.strokeStyle = this.A(M[900], 0.55);
        this.path(this.rr(F, ix0 - 0.002, iz0 - 0.002, ix1 + 0.002, iz1 + 0.002, L.r, 6)); c.stroke();
        c.restore();

        // Борт: рамка вокруг проёма, шлифованная сталь.
        this.pathMany([outer, open]);
        c.fillStyle = this.lin([0, y, S.z0], [0, y, S.z1], [[0, M[300]], [0.35, M[100]], [0.7, M[300]], [1, M[100]]]);
        c.fill('evenodd');
        c.save();
        this.pathMany([outer, open]); c.clip('evenodd');
        c.lineWidth = this.lw(this.rz(0.0007, S.z0));
        for (let i = 0; i < 26; i++) {
            const zz = S.z0 + rnd() * (S.z1 - S.z0);
            c.strokeStyle = this.A(rnd() < 0.5 ? M.spec : M[500], 0.2 + rnd() * 0.2);
            const a = this.P([S.x0, y, zz]), b = this.P([S.x1, y, zz]);
            c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
        }
        c.restore();
        // Завальцованный край проёма: окно сзади, и свет ловит ближний кант
        // (смотрит на окно); дальний повёрнут к камере — он темнее.
        c.lineWidth = this.rz(0.003, zc);
        c.strokeStyle = this.lin([0, y, iz1], [0, y, iz0], [[0, this.A(M[500], 0.7)], [0.5, this.A(M[100], 0.6)], [1, this.A(M.spec, 0.95)]]);
        this.path(open); c.stroke();
        // Внешний край борта: тонкий торец и контур.
        this.line([S.x0 + L.r, y, S.z0], [S.x1 - L.r, y, S.z0], M.spec, this.rz(0.002, S.z0), 0.8);
        c.lineWidth = this.lw(this.rz(0.0016, S.z0)); c.strokeStyle = this.A(M[900], 0.5);
        this.path(outer); c.stroke();
        // Капли на борту: тёмный край, светлое дно, искра.
        [[0.04, 2.69], [0.455, 2.72], [0.47, 2.95], [0.12, 3.035]].forEach(([dx, dz], i) => {
            const x = S.x0 + dx, z = dz, rr = 0.004 + (i % 2) * 0.002;
            this.fill(this.ellipse(F, x, z, rr, rr * 0.8, 12), this.A(M[500], 0.5));
            this.fill(this.ellipse(F, x + rr * 0.15, z - rr * 0.1, rr * 0.7, rr * 0.5, 10), this.A(M.spec, 0.35));
            const q = this.P([x - rr * 0.3, y, z + rr * 0.25]);
            c.fillStyle = this.A(M.spec, 0.95); c.beginPath(); c.arc(q.x, q.y, this.rz(rr * 0.28, z), 0, 7); c.fill();
        });
        // Смеситель — kitchen-room-paint-tap.js.
        this.tapPaint();
    },

    // ---------- БУТЫЛИ ----------
    // Цвет жидкости — из PALETTE.kitchenScene: тот же источник у струи и у
    // уровня в кастрюле, иначе налитое из красной бутыли окажется другим.
    LIQUIDS: ['broth', 'milk', 'wine'],
    bottlesPaint() {
        this.R.BOTTLES.forEach((b, i) => this.bottlePaint(b, this.LIQUIDS[i % this.LIQUIDS.length], false));
    },

    // Профиль бутыли снизу вверх: [доля высоты, доля радиуса]. Высота,
    // радиус и место пробки (0.94…1.02 высоты, радиус 0.46) — общие: на них
    // стоит игра (KitchenRoomSprites.bottleGeo — дно, низ пробки, петля).
    // Плечи у каждой свои: бульон — кувшинчик с круглыми плечами, молоко —
    // пологий конус, вино — высокие плечи и длинное горло.
    // Полная бутыль налита в горло — до BOTTLE_LIQ высоты; по этой же
    // отметке игра опускает уровень при наливе (bottleGeo.liqTop). Налитая
    // только до плеч, она первые треть налива не убывала бы вовсе, а вверх
    // дном лила бы из пустого горла.
    BOTTLE_LIQ: 0.86,
    BOTTLE_FORM: {
        broth: { body: 0.5, neck: 0.7, rn: 0.42, rl: 0.45 },
        milk:  { body: 0.44, neck: 0.78, rn: 0.43, rl: 0.46 },
        wine:  { body: 0.6, neck: 0.69, rn: 0.38, rl: 0.43 }
    },
    bottleProfile(key) {
        const f = this.BOTTLE_FORM[key] || this.BOTTLE_FORM.broth, out = [[0, 0.9], [0.012, 0.985], [0.03, 1]];
        out.push([f.body, 1]);
        for (let i = 1; i <= 10; i++) {
            const t = i / 10, e = (1 - Math.cos(Math.PI * t)) / 2;
            out.push([f.body + (f.neck - f.body) * t, 1 - (1 - f.rn) * e]);
        }
        out.push([0.88, f.rn * 0.96], [0.885, f.rl], [0.935, f.rl], [0.94, f.rn * 0.9]);
        return out;
    },
    // Силуэт тела вращения: передняя дуга дна, правый бок вверх, задняя
    // дуга верха, левый бок вниз. Бутыль круглая, «прямо перед камерой»
    // (round), поэтому силуэт по ±r на глубине оси.
    // Радиус профиля на доле высоты h.
    profR(prof, h) {
        for (let i = 1; i < prof.length; i++) if (prof[i][0] >= h) {
            const a = prof[i - 1], c = prof[i], t = (h - a[0]) / Math.max(1e-6, c[0] - a[0]);
            return a[1] + (c[1] - a[1]) * t;
        }
        return prof[prof.length - 1][1];
    },
    lathe(b, y, R0, prof, upTo, inset) {
        const pts = [], d = inset || 0, top = prof.filter(p => p[0] <= upTo);
        if (top[top.length - 1][0] < upTo) top.push([upTo, this.profR(prof, upTo)]);
        const rad = p => Math.max(0.001, R0 * p[1] - d);
        const r0 = rad(top[0]), y0 = y + d * 0.6;
        for (let i = 0; i <= 10; i++) { const t = Math.PI * i / 10; pts.push([b.x - r0 * Math.cos(t), y0, b.z - r0 * Math.sin(t)]); }
        top.forEach(p => pts.push([b.x + rad(p), y + p[0] * this.R.BOTTLE.h, b.z]));
        const rt = rad(top[top.length - 1]), yt = y + upTo * this.R.BOTTLE.h;
        for (let i = 1; i < 10; i++) { const t = Math.PI * i / 10; pts.push([b.x + rt * Math.cos(t), yt, b.z + rt * Math.sin(t)]); }
        top.slice().reverse().forEach(p => pts.push([b.x - rad(p), y + p[0] * this.R.BOTTLE.h, b.z]));
        return pts;
    },

    // part: 'body' — стекло, жидкость, этикетка (без пробки и тени);
    // 'cap' — пробка; 'shadow' — тень на подоконнике (в игре отдельным
    // слоем: бутыль берут в руку, тень остаётся и гаснет); без part —
    // целиком (этюд). empty — пустая: только стекло и этикетка.
    bottlePaint(b, key, empty, part) {
        this.round(b, () => {
            const R = this.R, B = R.BOTTLE, y = b.y == null ? R.COUNTER.h + R.COUNTER.top : b.y, C = this.C;
            const S = PALETTE.kitchenScene[key] || PALETTE.kitchenScene.broth;
            if (part === 'cap') { this.bottleCapPaint(b, y, S, key); return; }
            if (part === 'shadow' || !part) this.bottleShadow(b, y, S, key);
            if (part === 'shadow') return;
            this.bottleBody(b, y, S, key, empty);
            if (!part) this.bottleCapPaint(b, y, S, key);
        });
    },

    // Тень: окно за бутылью — тень короткая и вперёд, к камере; в ней
    // цветной отсвет: свет прошёл сквозь жидкость и собрался пятном.
    bottleShadow(b, y, S, key) {
        const B = this.R.BOTTLE, C = this.C, F = this.top(y);
        this.soft(this.ellipse(F, b.x, b.z - B.r * 0.35, B.r * 1.25, B.r * 0.95, 18), this.A(C.shadow, 0.3), this.rz(0.012, b.z));
        this.soft(this.ellipse(F, b.x, b.z, B.r * 1.02, B.r * 0.8, 18), this.A(C.shadow, 0.45), this.rz(0.004, b.z));
        if (key !== 'milk') {
            const c = this.ctx;
            c.globalCompositeOperation = 'screen';
            const q = [b.x, y + 0.001, b.z - B.r * 1.05];
            this.fill(this.ellipse(this.top(y + 0.001), q[0], q[2], B.r * 0.6, B.r * 0.22, 14), this.rad(q, this.rz(B.r * 0.6, q[2]), [[0, this.A(S.hi, 0.55)], [1, this.A(S.hi, 0)]]));
            c.globalCompositeOperation = 'source-over';
        }
    },

    bottleBody(b, y, S, key, empty) {
        const R = this.R, B = R.BOTTLE, C = this.C, c = this.ctx, G = PALETTE.kitchenScene.glass;
        const f = this.BOTTLE_FORM[key] || this.BOTTLE_FORM.broth, prof = this.bottleProfile(key), H = B.h;
        const sil = this.lathe(b, y, B.r, prof, 0.94);
        const ym = y + H * 0.35, th = B.r * 0.07;
        // Стекло: на просвет почти прозрачное, к краям гуще.
        this.fill(sil, this.cylGrad(b.x, ym, b.z, B.r, [[0, this.A(G.lo, 0.55)], [0.12, this.A(G[500], 0.22)], [0.5, this.A(G.hi, 0.08)], [0.88, this.A(G[500], 0.22)], [1, this.A(G.lo, 0.55)]]));
        // Жидкость: в середине горит (свет окна насквозь), к краям густеет;
        // молоко непрозрачное — оно освещено спереди, как тело.
        if (!empty) {
            const lq = this.BOTTLE_LIQ, liq = this.lathe(b, y, B.r, prof, lq, th);
            const stops = key === 'milk'
                ? [[0, S.lo], [0.25, S[500]], [0.45, S.hi], [0.7, S[500]], [1, this.mix(S.lo, C.shadow, 0.2)]]
                : [[0, this.mix(S.lo, C.shadow, 0.35)], [0.18, S.lo], [0.42, S[500]], [0.55, S.hi], [0.7, S[500]], [0.88, S.lo], [1, this.mix(S.lo, C.shadow, 0.35)]];
            this.fill(liq, this.cylGrad(b.x, ym, b.z, B.r, stops));
            // Поверхность: тонкая светлая полоса мениска.
            const yl = y + lq * H, rr = B.r * this.profR(prof, lq) - th;
            this.line([b.x - rr, yl, b.z], [b.x + rr, yl, b.z], S.hi, this.rz(0.0022, b.z), 0.85);
        }
        // Толстое дно: тёмная линза и светлая каустика над ней.
        this.fill(this.lathe(b, y, B.r, prof, 0.035, th * 0.5), this.cylGrad(b.x, y, b.z, B.r, [[0, this.A(G.lo, 0.5)], [0.5, this.A(G[500], 0.3)], [1, this.A(G.lo, 0.5)]]));
        this.line([b.x - B.r * 0.8, y + H * 0.036, b.z], [b.x + B.r * 0.8, y + H * 0.036, b.z], G.hi, this.rz(0.0016, b.z), 0.55);
        // Этикетка: бумага по цилиндру, края — дуги в перспективе.
        this.bottleLabel(b, y, S, key);
        // Блики стекла: оба края светятся на просвет, спереди — полоса
        // окна, повторяющая плечо.
        const edge = (side, al) => {
            const pts = prof.filter(p => p[0] > 0.02 && p[0] < 0.93).map(p => this.P([b.x + side * (B.r * p[1] - th * 1.2), y + p[0] * H, b.z]));
            c.strokeStyle = this.A(G.hi, al); c.lineWidth = this.rz(th * 0.9, b.z); c.lineJoin = 'round';
            c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.stroke();
        };
        edge(-1, 0.55); edge(1, 0.4);
        const streak = (u, w, al) => {
            const pts = prof.filter(p => p[0] > 0.06 && p[0] < f.neck + 0.04).map(p => this.P([b.x + u * B.r * p[1], y + p[0] * H, b.z - B.r]));
            c.strokeStyle = this.A(G.hi, al); c.lineWidth = this.rz(w, b.z); c.lineCap = 'round';
            c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.stroke();
        };
        streak(-0.48, B.r * 0.14, 0.75);
        streak(-0.3, B.r * 0.05, 0.4);
        streak(0.62, B.r * 0.1, 0.22);
        // Венчик горла — толстое кольцо стекла.
        const yl0 = y + H * 0.885, yl1 = y + H * 0.935, rl = B.r * f.rl;
        this.fill(this.quad(this.front(b.z), b.x - rl, yl0, b.x + rl, yl1), this.cylGrad(b.x, yl0, b.z, rl, [[0, this.A(G.lo, 0.7)], [0.3, this.A(G.hi, 0.7)], [0.55, this.A(G[500], 0.4)], [1, this.A(G.lo, 0.7)]]));
        // Контур.
        this.path(sil);
        c.strokeStyle = this.A(C.shadow, 0.4); c.lineWidth = this.lw(this.rz(0.0022, b.z)); c.stroke();
    },

    // Этикетка — без слов (инвариант 9): у каждой жидкости свой рисунок.
    bottleLabel(b, y, S, key) {
        const B = this.R.BOTTLE, C = this.C, c = this.ctx, H = B.h, r = B.r * 1.004;
        const y0 = y + H * (key === 'wine' ? 0.18 : 0.14), y1 = y + H * (key === 'wine' ? 0.42 : 0.4);
        const band = (ya, yb) => {
            const pts = [];
            for (let i = 0; i <= 12; i++) { const t = Math.PI * i / 12; pts.push([b.x - r * Math.cos(t), ya, b.z - r * Math.sin(t)]); }
            for (let i = 12; i >= 0; i--) { const t = Math.PI * i / 12; pts.push([b.x - r * Math.cos(t), yb, b.z - r * Math.sin(t)]); }
            return pts;
        };
        const paper = this.mix(C.frame.hi, C.frame[500], 0.3);
        this.fill(band(y0, y1), this.cylGrad(b.x, y0, b.z, r, [[0, this.mix(C.frame.lo, C.shadow, 0.2)], [0.2, C.frame[500]], [0.42, C.frame.hi], [0.75, paper], [1, this.mix(C.frame.lo, C.shadow, 0.25)]]));
        const ym = (y0 + y1) / 2, P0 = this.P([b.x, ym, b.z - r]), u = this.rz(r, b.z);
        const shade = col => this.cylGrad(b.x, ym, b.z, r, [[0, this.mix(col, C.shadow, 0.35)], [0.4, col], [1, this.mix(col, C.shadow, 0.4)]]);
        if (key === 'broth') {
            // Пояс цвета бульона и круглый медальон с каплей.
            this.fill(band(y0 + (y1 - y0) * 0.68, y0 + (y1 - y0) * 0.86), shade(S[500]));
            c.fillStyle = S.lo; c.beginPath(); c.ellipse(P0.x, P0.y - u * 0.05, u * 0.42, u * 0.42, 0, 0, 7); c.fill();
            c.fillStyle = S.hi;
            c.beginPath(); c.moveTo(P0.x, P0.y - u * 0.32); c.quadraticCurveTo(P0.x + u * 0.22, P0.y + u * 0.05, P0.x, P0.y + u * 0.15);
            c.quadraticCurveTo(P0.x - u * 0.22, P0.y + u * 0.05, P0.x, P0.y - u * 0.32); c.fill();
        } else if (key === 'milk') {
            // Бирюзовые полосы кухни и белая капля в круге.
            this.fill(band(y0 + (y1 - y0) * 0.08, y0 + (y1 - y0) * 0.22), shade(C.cab[500]));
            this.fill(band(y0 + (y1 - y0) * 0.78, y0 + (y1 - y0) * 0.92), shade(C.cab[500]));
            c.fillStyle = C.cab.lo; c.beginPath(); c.ellipse(P0.x, P0.y, u * 0.36, u * 0.36, 0, 0, 7); c.fill();
            c.fillStyle = S.hi;
            c.beginPath(); c.moveTo(P0.x, P0.y - u * 0.26); c.quadraticCurveTo(P0.x + u * 0.19, P0.y + u * 0.06, P0.x, P0.y + u * 0.17);
            c.quadraticCurveTo(P0.x - u * 0.19, P0.y + u * 0.06, P0.x, P0.y - u * 0.26); c.fill();
        } else {
            // Вино: тонкая латунная рамка и сургучная печать.
            c.strokeStyle = C.brass[500]; c.lineWidth = Math.max(0.5, u * 0.05);
            const fr = this.P([b.x, y1 - (y1 - y0) * 0.1, b.z - r]), fb = this.P([b.x, y0 + (y1 - y0) * 0.1, b.z - r]);
            c.strokeRect(P0.x - u * 0.62, fr.y, u * 1.24, fb.y - fr.y);
            c.fillStyle = S[500]; c.beginPath(); c.ellipse(P0.x, P0.y, u * 0.3, u * 0.3, 0, 0, 7); c.fill();
            c.fillStyle = S.hi; c.beginPath(); c.ellipse(P0.x - u * 0.08, P0.y - u * 0.09, u * 0.1, u * 0.08, 0, 0, 7); c.fill();
        }
        // Бумага у краёв уходит в тень цилиндра поверх рисунка.
        this.fill(band(y0, y1), this.cylGrad(b.x, ym, b.z, r, [[0, this.A(C.shadow, 0.35)], [0.22, this.A(C.shadow, 0)], [0.78, this.A(C.shadow, 0)], [1, this.A(C.shadow, 0.4)]]));
        this.line([b.x - r, y1, b.z], [b.x + r, y1, b.z], C.frame.lo, this.rz(0.001, b.z), 0.6);
    },

    // Пробка: 0.94…1.02 высоты, радиус 0.46 (петля пробки в игре — по
    // этим числам). Бульон — пробка, молоко — жестяная крышка с рёбрами,
    // вино — фольга.
    bottleCapPaint(b, y, S, key) {
        const B = this.R.BOTTLE, C = this.C, c = this.ctx, cap = S.cap || C.top.edge;
        const ya = y + B.h * 0.94, yb = y + B.h * 1.02, r = B.r * 0.46;
        this.cylPath(b.x, ya, b.z, r, yb - ya);
        const hi = key === 'broth' ? this.mix(cap, C.frame.hi, 0.45) : this.mix(cap, C.frame.hi, 0.6);
        c.fillStyle = this.cylGrad(b.x, (ya + yb) / 2, b.z, r, [[0, this.mix(cap, C.shadow, 0.4)], [0.3, cap], [0.42, hi], [0.6, cap], [1, this.mix(cap, C.shadow, 0.45)]]);
        c.fill();
        if (key === 'broth') {
            // Поры пробки.
            const rnd = this.rng(13);
            c.fillStyle = this.A(this.mix(cap, C.shadow, 0.5), 0.6);
            for (let i = 0; i < 10; i++) {
                const q = this.P([b.x + (rnd() - 0.5) * r * 1.6, ya + rnd() * (yb - ya), b.z - r]);
                c.beginPath(); c.arc(q.x, q.y, this.rz(0.0009, b.z), 0, 7); c.fill();
            }
        } else {
            // Рёбра жести / складки фольги.
            c.strokeStyle = this.A(C.shadow, key === 'milk' ? 0.35 : 0.25); c.lineWidth = this.lw(this.rz(0.0008, b.z));
            for (let i = 1; i < 8; i++) {
                const u = -1 + i / 4, k = Math.sign(u) * Math.pow(Math.abs(u), 0.8);
                if (Math.abs(u) >= 1) continue;
                const p0 = this.P([b.x + k * r, ya + 0.002, b.z - r]), p1 = this.P([b.x + k * r, yb - 0.002, b.z - r]);
                c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.stroke();
            }
        }
        // Нижняя кромка: тень на горле.
        this.line([b.x - r, ya + 0.001, b.z], [b.x + r, ya + 0.001, b.z], C.shadow, this.rz(0.0016, b.z), 0.45);
        this.cylPath(b.x, ya, b.z, r, yb - ya);
        c.strokeStyle = this.A(C.shadow, 0.5); c.lineWidth = this.lw(this.rz(0.002, b.z)); c.stroke();
    }
});
