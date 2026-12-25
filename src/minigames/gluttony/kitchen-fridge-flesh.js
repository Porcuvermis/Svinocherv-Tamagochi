// ================= КУХНЯ: ХОЛОДИЛЬНИК ИЗ ПЛОТИ =================
// Последняя ступень (решение игрока, 25.12.2026): плоть, грязь и черви;
// смесь боди-хоррора, биомеханики и готики. Готический портал из костей
// врос в мясо, вместо двери — клубок живых червей (kitchen-fridge-worms.js),
// внутри — рёбра-своды, полки из кожи на костях, свет — от янтарных желёз.
// До него на этом месте была витрина из светящихся сот: понравилась, но к
// истории не подходила (лежит в git, коммит 258ca8e).
//
// ---------- ИЗ ЧЕГО НАРИСОВАНО ----------
// Почти всё здесь — ТРУБКА переменной толщины (fleshTube): червь, ребро,
// позвонок, жила, корень, кромка полки. Три вложенных тела со сдвигом к
// свету дают объём, поперечные дуги — кольца. Один приём на всё, поэтому
// мясо, кость и червь выглядят из одного мира.
//
// Продолжение KitchenRoomPaint; общее — kitchen-room-paint-fridge.js, цвета —
// PALETTE.kitchenFridges.flesh (на время рисунка стоят в C.fridge).
Object.assign(KitchenRoomPaint, {
    FLESH_SPRING: 1.985,     // откуда у проёма начинается стрельчатый верх
    FLESH_APEX: 2.17,        // остриё арки проёма
    FLESH_TOP: 2.5,          // остриё самого корпуса
    FLESH_HEART: 1.36,       // где на закрытой двери сердце: сюда и жмут

    fleshDim() {
        const R = this.R, Fr = R.FRIDGE, D = KITCHEN_FRIDGES.at(), zp = Fr.z0 + 0.018;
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

    // ================= ТРУБКА =================
    // p — точки на ЭКРАНЕ с радиусом: [{ x, y, r }]; col — { hi, 500, lo, deep };
    // o: rings — доля силы колец (0 — гладкая), wet — блик, edge — обводка,
    // belt — [с, по] светлый поясок (номера точек), cheap — без среднего тона.
    fleshTube(p, col, o) {
        const c = this.ctx, n = p.length, q = o || {}, LX = 0.5, LY = -0.866, N = [];
        if (n < 3) return;
        for (let i = 0; i < n; i++) {
            const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1;
            const nx = -ty / l, ny = tx / l;
            N.push({ x: nx, y: ny, tx: tx / l, ty: ty / l, d: nx * LX + ny * LY });
        }
        const band = (k, sh, from, to, grow) => {
            const A = [], B = [];
            for (let i = from; i <= to; i++) {
                const s = p[i], m = N[i], cx = s.x + m.x * m.d * s.r * sh, cy = s.y + m.y * m.d * s.r * sh, r = s.r * k + (grow || 0);
                A.push(cx + m.x * r, cy + m.y * r); B.push(cx - m.x * r, cy - m.y * r);
            }
            const P = A; for (let i = B.length - 2; i >= 0; i -= 2) P.push(B[i], B[i + 1]);
            const L = P.length;
            c.beginPath();
            c.moveTo((P[L - 2] + P[0]) / 2, (P[L - 1] + P[1]) / 2);
            for (let i = 0; i < L; i += 2) { const j = (i + 2) % L; c.quadraticCurveTo(P[i], P[i + 1], (P[i] + P[j]) / 2, (P[i + 1] + P[j + 1]) / 2); }
            c.closePath();
        };
        const R = p[n >> 1].r;
        band(1, 0, 0, n - 1, q.edge == null ? R * 0.13 : q.edge); c.fillStyle = col.deep; c.fill();
        band(0.98, 0, 0, n - 1); c.fillStyle = col.lo; c.fill();
        if (!q.cheap) { band(0.76, 0.22, 0, n - 1); c.fillStyle = col[500]; c.fill(); }
        if (q.belt) { band(1.05, 0, q.belt[0], q.belt[1]); c.fillStyle = col.beltLo || col.lo; c.fill(); band(0.78, 0.24, q.belt[0], q.belt[1]); c.fillStyle = col.belt || col.hi; c.fill(); }
        band(0.4, 0.5, 1, n - 2); c.globalAlpha = 0.62; c.fillStyle = col.hi; c.fill(); c.globalAlpha = 1;
        if (q.rings) {
            c.beginPath();
            for (let i = 1; i < n - 1; i++) {
                if (q.belt && i > q.belt[0] && i < q.belt[1]) continue;
                const s = p[i], m = N[i], r = s.r * 0.97, b = s.r * 0.55;
                c.moveTo(s.x + m.x * r, s.y + m.y * r);
                c.quadraticCurveTo(s.x - m.tx * b, s.y - m.ty * b, s.x - m.x * r, s.y - m.y * r);
            }
            c.strokeStyle = col.deep; c.globalAlpha = 0.5 * q.rings; c.lineWidth = this.lw(R * 0.13); c.stroke(); c.globalAlpha = 1;
        }
        if (q.wet) {
            // Мокрый блик рвётся на кольцах — штрихами, а не полосой.
            c.beginPath();
            for (let i = 1; i < n - 1; i++) {
                const s = p[i], m = N[i], x = s.x + m.x * m.d * s.r * 0.56, y = s.y + m.y * m.d * s.r * 0.56;
                if (i > 1) c.lineTo(x, y); else c.moveTo(x, y);
            }
            c.save(); c.lineCap = 'round'; c.setLineDash([R * 0.62, R * 0.8, R * 0.2, R * 0.7]);
            c.strokeStyle = this.C.fridge.wet; c.globalAlpha = q.wet; c.lineWidth = this.lw(R * 0.17); c.stroke(); c.restore();
        }
    },
    // То же в метрах: pts — [a, b, r] на плоскости F глубины z.
    fleshTubeAt(F, z, pts, col, o) {
        const k = this.rz(1, z);
        this.fleshTube(pts.map(q => { const s = this.P(F(q[0], q[1])); return { x: s.x, y: s.y, r: q[2] * k }; }), col, o);
    },
    // Дуга через три точки (квадратичная), n звеньев; r — функция от 0…1.
    fleshBow(a, b, c, n, r) {
        const out = [];
        for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], r(t)]); }
        return out;
    },

    // ---------- ФАКТУРЫ ----------
    // Мышечные волокна вдоль потока dir(a, b) → угол.
    fleshFibre(F, z, box, n, seed, dir, al) {
        const O = this.C.fridge, r = this.rng(seed), c = this.ctx;
        for (let i = 0; i < n; i++) {
            let a = box[0] + r() * (box[2] - box[0]), b = box[1] + r() * (box[3] - box[1]);
            const len = 0.03 + r() * 0.06, hi = r() > 0.52;
            c.beginPath();
            for (let j = 0; j <= 4; j++) { const q = this.P(F(a, b)); if (j) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); const t = dir(a, b) + (r() - 0.5) * 0.35; a += Math.cos(t) * len / 4; b += Math.sin(t) * len / 4; }
            c.strokeStyle = this.A(hi ? O.pink : O.night, (hi ? 0.2 : 0.3) * al * (0.5 + r())); c.lineWidth = this.lw(this.rz(0.0025 + r() * 0.004, z)); c.stroke();
        }
    },
    // Вены: ветвятся и тоньшеют. Сперва тёмная подложка, потом сама вена.
    fleshVein(F, z, a, b, ang, len, w, seed, al) {
        const O = this.C.fridge, r = this.rng(seed), c = this.ctx, segs = [];
        const grow = (x, y, t, l, q, d) => {
            const pts = [[x, y]]; let ax = x, ay = y, at = t;
            for (let i = 0; i < 6; i++) { at += (r() - 0.5) * 0.7; ax += Math.cos(at) * l / 6; ay += Math.sin(at) * l / 6; pts.push([ax, ay]); if (d < 3 && r() < 0.42) grow(ax, ay, at + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), l * 0.6, q * 0.6, d + 1); }
            segs.push({ pts, q });
        };
        grow(a, b, ang, len, w, 0);
        c.lineCap = c.lineJoin = 'round';
        [[1.9, O.night, 0.45], [1, O.vein, 0.95], [0.34, O.veinHi, 0.85]].forEach(([k, col, m]) => segs.forEach(s => {
            c.beginPath(); s.pts.forEach((p, i) => { const q = this.P(F(p[0], p[1])); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
            c.strokeStyle = this.A(col, m * al); c.lineWidth = this.lw(this.rz(s.q * k, z)); c.stroke();
        }));
        c.lineCap = 'butt'; c.lineJoin = 'miter';
    },
    // Бугор мяса: тёмная посадка, тело, мокрый блик.
    fleshLump(F, z, a, b, r, seed, tone) {
        const O = this.C.fridge, q = this.P(F(a, b)), R = this.rz(r, z), c = this.ctx, rnd = this.rng(seed), sq = 0.75 + rnd() * 0.3, rot = (rnd() - 0.5) * 1.2, t = tone || O;
        c.save(); c.translate(q.x, q.y); c.rotate(rot); c.scale(1, sq);
        c.beginPath(); c.arc(R * -0.06, R * 0.1, R * 1.1, 0, 7); c.fillStyle = this.A(O.night, 0.4); c.fill();
        const g = c.createRadialGradient(R * 0.3, -R * 0.36, R * 0.05, 0, 0, R);
        g.addColorStop(0, t.hi); g.addColorStop(0.42, t[500]); g.addColorStop(1, t.lo);
        c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = g; c.fill();
        c.beginPath(); c.ellipse(R * 0.34, -R * 0.44, R * 0.22, R * 0.1, -0.5, 0, 7); c.fillStyle = this.A(O.wet, 0.75); c.fill();
        c.restore();
    },
    // Янтарная железа: светится изнутри, оболочка в прожилках.
    fleshGland(F, z, a, b, r, seed) {
        const O = this.C.fridge, q = this.P(F(a, b)), R = this.rz(r, z), c = this.ctx, rnd = this.rng(seed);
        c.beginPath(); c.arc(q.x, q.y, R * 1.12, 0, 7); c.fillStyle = O.dark; c.fill();
        const g = c.createRadialGradient(q.x + R * 0.12, q.y + R * 0.1, R * 0.05, q.x, q.y, R);
        [[0, O.glowHi], [0.45, O.glow], [0.8, O.glowLo], [1, O.wine]].forEach(s => g.addColorStop(s[0], s[1]));
        c.beginPath(); c.arc(q.x, q.y, R, 0, 7); c.fillStyle = g; c.fill();
        c.strokeStyle = this.A(O.wine, 0.55); c.lineWidth = this.lw(R * 0.07);
        for (let i = 0; i < 4; i++) { const t = rnd() * 6.28; c.beginPath(); c.moveTo(q.x + Math.cos(t) * R, q.y + Math.sin(t) * R); c.quadraticCurveTo(q.x + Math.cos(t + 0.7) * R * 0.7, q.y + Math.sin(t + 0.7) * R * 0.7, q.x + Math.cos(t + 0.4) * R * 0.3, q.y + Math.sin(t + 0.4) * R * 0.3); c.stroke(); }
        c.beginPath(); c.ellipse(q.x + R * 0.3, q.y - R * 0.45, R * 0.24, R * 0.12, 0.5, 0, 7); c.fillStyle = this.A(O.wet, 0.85); c.fill();
    },
    // Свет железы на соседях.
    fleshShine(F, z, a, b, r, al) {
        const O = this.C.fridge, c = this.ctx, q = this.P(F(a, b)), R = this.rz(r, z), g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, R);
        g.addColorStop(0, this.A(O.glow, al)); g.addColorStop(0.4, this.A(O.glowLo, al * 0.45)); g.addColorStop(1, this.A(O.glowLo, 0));
        c.save(); c.globalCompositeOperation = 'screen'; c.beginPath(); c.arc(q.x, q.y, R, 0, 7); c.fillStyle = g; c.fill(); c.restore();
    },

    // Позвонок: тело-бочонок поперёк хребта и два отростка. ang — куда идёт
    // хребет, s — размер, side — сколько отростка с каждой стороны.
    fleshVertebra(F, z, a, b, ang, s, col, side) {
        const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux, L = side || [1, 1];
        [[1, L[0]], [-1, L[1]]].forEach(([d, l]) => {
            if (!l) return;
            const e = d * s * 1.55 * l;
            this.fleshTubeAt(F, z, [[a, b, s * 0.34], [a + nx * e * 0.5 + ux * s * 0.1, b + ny * e * 0.5 + uy * s * 0.1, s * 0.26], [a + nx * e * 0.85 + ux * s * 0.45, b + ny * e * 0.85 + uy * s * 0.45, s * 0.17], [a + nx * e + ux * s * 0.8, b + ny * e + uy * s * 0.8, s * 0.05]], col);
        });
        // Тело: две широкие площадки и талия между ними.
        const at = (n, u, r) => [a + nx * s * n + ux * s * u, b + ny * s * n + uy * s * u, s * r];
        this.fleshTubeAt(F, z, [at(-0.86, 0, 0.3), at(-0.66, 0.05, 0.62), at(-0.3, 0, 0.6), at(0, -0.04, 0.56), at(0.3, 0, 0.6), at(0.66, 0.05, 0.62), at(0.86, 0, 0.3)], col, { edge: this.rz(s * 0.12, z) });
        const c = this.ctx, q = this.P(F(a, b)), R = this.rz(s, z);
        c.beginPath(); c.ellipse(q.x, q.y + R * 0.1, R * 0.2, R * 0.24, 0, 0, 7); c.fillStyle = this.A(col.deep, 0.75); c.fill();
    },
    // Хребет по точкам: позвонки через step, у каждого — свой отросток.
    fleshSpine(F, z, line, step, s, col, side) {
        let rest = 0;
        for (let i = 1; i < line.length; i++) {
            const p = line[i - 1], q = line[i], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
            for (let t = rest; t < l; t += step) this.fleshVertebra(F, z, p[0] + dx * t / l, p[1] + dy * t / l, ang, s, col, side);
            rest = (Math.ceil((l - rest) / step) * step + rest) - l;
        }
    },

    // ================= КОРПУС (выпечка) =================
    // Силуэт: оплывшие мясные бока, плечи, стрельчатый верх.
    fleshBody(G) {
        const { Fr, cx } = G, out = [], w = y => Math.sin(y * 9.1) * 0.006 + Math.sin(y * 21 + 1) * 0.004, ft = 0.0, sh = 1.98, top = this.FLESH_TOP;
        for (let i = 0; i <= 12; i++) { const y = ft + (sh - ft) * i / 12, f = Math.pow(1 - i / 12, 5) * 0.02; out.push([Fr.x1 - 0.006 + w(y) + f, y]); }
        for (let i = 1; i <= 10; i++) { const t = i / 10, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; out.push([a * (Fr.x1 - 0.006) + b * (Fr.x1 - 0.03) + c * cx, a * sh + b * (top - 0.13) + c * top]); }
        for (let i = 9; i >= 0; i--) { const t = i / 10, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; out.push([a * (Fr.x0 + 0.006) + b * (Fr.x0 + 0.03) + c * cx, a * sh + b * (top - 0.13) + c * top]); }
        for (let i = 11; i >= 0; i--) { const y = ft + (sh - ft) * i / 12; out.push([Fr.x0 + 0.006 - w(y + 3), y]); }
        return out;
    },

    fleshFridge() {
        const G = this.fleshDim(), { Fr, zp } = G, C = this.C, O = C.fridge, F = this.front(zp), T = this.top(0.001), side = this.side(Fr.x1), c = this.ctx;
        this.soft(this.quad(this.front(Fr.z1 - 0.01), Fr.x0, 0.1, Fr.x1 + 0.07, 2.2), this.A(C.shadow, 0.35), 18);
        this.fleshGround(G, T);
        const body = this.fleshBody(G).map(p => F(p[0], p[1]));
        this.sweep(body, [0, 0, Fr.z1 - zp], { fade: 0.6, rim: 0.12 });
        // Бок: рёбра идут вглубь, под ними тень.
        const kt = this.R.COUNTER.h + this.R.COUNTER.top;
        for (let y = kt + 0.08; y < 1.95; y += 0.105) {
            const q = []; for (let i = 0; i <= 5; i++) { const t = i / 5, s = this.P([Fr.x1 + 0.002, y + 0.05 - 0.08 * t - Math.sin(t * 3.1) * 0.015, zp + (Fr.z1 - zp) * t]); q.push({ x: s.x, y: s.y, r: this.rz(0.017, zp + 0.6 * t) }); }
            this.fleshTube(q, O.dim);
        }
        this.fill(this.quad(side, zp, 0, Fr.z1, kt), this.lin([Fr.x1, 0, zp], [Fr.x1, 0, Fr.z1], [[0, this.A(O.night, 0.25)], [1, this.A(O.night, 0.7)]]));
        this.fleshCavity(G);
        this.fleshFace(G, F, body);
    },

    // Земля и корни, проросшие из-под корпуса на пол.
    fleshGround(G, T) {
        const { Fr, zp, cx } = G, O = this.C.fridge, C = this.C;
        this.soft(this.ellipse(T, cx, zp - 0.02, 0.4, 0.2, 30), this.A(C.shadow, 0.6), 12);
        const r = this.rng(5), blob = (x, z, a, b, col) => { const p = []; for (let i = 0; i < 16; i++) { const t = i / 16 * 6.283, k = 0.78 + r() * 0.4; p.push(T(Math.min(x + Math.cos(t) * a * k, Fr.x1 + 0.07), z + Math.sin(t) * b * k)); } this.fill(p, col); };
        blob(cx, zp + 0.02, 0.37, 0.17, O.mud.lo); blob(cx - 0.01, zp + 0.03, 0.34, 0.12, O.mud[500]);
        for (let i = 0; i < 26; i++) { const x = cx + (r() - 0.5) * 0.74, z = zp - 0.13 + r() * 0.14, s = 0.008 + r() * 0.016; blob(x, z, s, s * 0.7, O.mud.deep); blob(x, z + 0.004, s * 0.8, s * 0.5, r() > 0.5 ? O.mud.hi : O.mud[500]); }
    },

    // Лицо: мясо в волокнах и венах, портал из позвонков, понизу — три
    // стрельчатых оконца, над аркой — свиной череп.
    fleshFace(G, F, body) {
        const { Fr, zp, cx } = G, C = this.C, O = C.fridge, c = this.ctx, hole = this.fleshHole(G), B = O.bone;
        this.fillHoles(body, [hole], this.lin(F(Fr.x1, this.FLESH_TOP), F(Fr.x0, 0), [[0, O.red], [0.12, O.raw], [0.3, O.red], [0.6, O.wine], [0.85, O.dark], [1, O.mud.lo]]));
        c.save();
        c.beginPath();
        [body, hole].forEach(h => { h.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }); c.closePath(); });
        c.clip('evenodd');
        const flow = (a, b) => b > 1.9 ? Math.PI / 2 + (a - cx) * 3.2 : Math.PI / 2 + Math.sin(b * 6 + a * 9) * 0.35;
        this.fleshFibre(F, zp, [Fr.x0, 1.95, Fr.x1, 2.45], 170, 21, flow, 1);
        this.fleshFibre(F, zp, [Fr.x0, 0.02, Fr.x1, 0.58], 200, 22, flow, 1);
        this.fleshFibre(F, zp, [Fr.x0, 0.5, G.x0, 2], 80, 23, flow, 1);
        this.fleshFibre(F, zp, [G.x1, 0.5, Fr.x1, 2], 80, 24, flow, 1);
        [[Fr.x0 + 0.05, 2.0, 1.1, 0.3, 0.008, 31], [Fr.x1 - 0.05, 2.02, 2.1, 0.3, 0.008, 32], [cx - 0.06, 0.56, -1.9, 0.4, 0.009, 33], [cx + 0.1, 0.56, -1.1, 0.34, 0.008, 34], [Fr.x0 + 0.02, 0.5, -1.2, 0.3, 0.007, 35]].forEach(v => this.fleshVein(F, zp, v[0], v[1], v[2], v[3], v[4], v[5], 0.8));
        // Бугры — где мясо выпирает из-под кости: гроздьями, а не бусинами.
        const r = this.rng(77), T = { hi: O.raw, 500: O.red, lo: O.wine };
        [[Fr.x0 + 0.1, 0.5], [cx - 0.09, 0.52], [cx + 0.11, 0.515], [Fr.x1 - 0.08, 0.49], [Fr.x0 + 0.1, 2.12], [Fr.x1 - 0.1, 2.12], [cx - 0.15, 2.24], [cx + 0.15, 2.24]].forEach(([x, y], i) => {
            for (let j = 0; j < 6; j++) { const t = r() * 6.28, d = r() * 0.03; this.fleshLump(F, zp, x + Math.cos(t) * d * 1.6, y + Math.sin(t) * d, 0.009 + r() * 0.014, 100 + i * 9 + j, T); }
        });
        // Грязь поднимается снизу.
        this.fill(this.quad(F, Fr.x0 - 0.02, 0, Fr.x1 + 0.05, 0.5), this.lin(F(cx, 0.4), F(cx, 0), [[0, this.A(O.mud.lo, 0)], [0.6, this.A(O.mud.lo, 0.55)], [1, O.mud.deep]]));
        this.fleshMud(F, zp, Fr.x0, Fr.x1, r);
        c.restore();
        this.edge(body, zp, 0.55, 0.007);

        this.fleshWindows(G, F);
        this.fleshRoots(G, F);
        // Портал: два хребта сходятся в остриё. Стоят на мясной раме, внутрь
        // проёма не заходят — там продукты и живой холст, срезанный
        // позвонок читался застёжкой-молнией. За ними — ребристый шланг.
        const up = sx => {
            const L = [], e = 0.028, x = sx < 0 ? G.x0 - e : G.x1 + e;
            for (let y = 0.3; y < G.y1; y += 0.02) L.push([x, y]);
            return L.concat(this.fleshArch(G, e).filter(p => p[1] >= G.y1 - 0.001 && (p[0] - cx) * sx >= -0.001).sort((p, q) => p[1] - q[1]));
        };
        [-1, 1].forEach(sx => {
            const L = up(sx);
            this.fleshTubeAt(F, zp, L.filter((p, i) => i % 2 === 0).map(p => [p[0] + sx * 0.004, p[1], 0.023]), O.chitin, { rings: 1.2 });
            this.fleshSpine(F, zp, L.filter(p => p[1] > G.y0 - 0.03), 0.041, 0.0235, B, sx < 0 ? [0.62, 0] : [0, 0.62]);
        });
        // Порог — длинная кость.
        this.fleshBone(F, zp, G.x0 - 0.03, G.x1 + 0.03, G.y0 - 0.016, 0.017);
        this.fleshSpires(G, F);
        this.fleshCrockets(G, F);
        this.fleshSkull(F, zp, cx, G.ya + 0.125, 0.125);
    },

    // Длинная кость поперёк: тело и по два мыщелка на концах.
    fleshBone(F, z, a0, a1, y, r) {
        const B = this.C.fridge.bone, p = [], n = 12;
        [[a0, 1], [a1, -1]].forEach(([a, s]) => [1, -1].forEach(d => this.fleshTubeAt(F, z, [[a + s * r * 2.4, y, r * 0.8], [a + s * r, y + d * r * 0.5, r * 0.95], [a, y + d * r * 0.8, r * 1.05], [a - s * r * 0.5, y + d * r * 0.8, r * 0.7]], B)));
        for (let i = 0; i <= n; i++) { const t = i / n, e = Math.abs(t * 2 - 1); p.push([a0 + r + (a1 - a0 - r * 2) * t, y + Math.sin(t * 5) * r * 0.12, r * (0.82 + 0.35 * Math.pow(e, 6))]); }
        this.fleshTubeAt(F, z, p, B, { edge: this.rz(0.002, z) });
        this.line(F(a0 + r * 5, y - r * 0.1), F(a0 + (a1 - a0) * 0.4, y - r * 0.2), B.lo, this.rz(0.002, z), 0.6);
    },

    // Три оконца под порогом: за костяным переплётом тлеет янтарь и
    // шевелится земля.
    fleshWindows(G, F) {
        const { zp, cx } = G, O = this.C.fridge, B = O.bone, c = this.ctx, w = 0.066, y0 = 0.15, ys = 0.34;
        [-1, 0, 1].forEach(k => {
            const x = cx + k * 0.19, h = k ? 0 : 0.045, top = ys + h + 0.11, p = [[x - w, y0], [x + w, y0]];
            for (let i = 0; i <= 6; i++) { const t = i / 6, u = 1 - t; p.push([u * u * (x + w) + 2 * u * t * (x + w) + t * t * x, u * u * (ys + h) + 2 * u * t * (top - 0.03) + t * t * top]); }
            for (let i = 5; i >= 0; i--) { const t = i / 6, u = 1 - t; p.push([u * u * (x - w) + 2 * u * t * (x - w) + t * t * x, u * u * (ys + h) + 2 * u * t * (top - 0.03) + t * t * top]); }
            const q = p.map(s => F(s[0], s[1]));
            c.save(); this.path(q); c.clip();
            this.fill(q, this.rad(F(x, y0 + 0.1), this.rz(0.22, zp), [[0, O.glow], [0.3, O.glowLo], [0.75, O.wine], [1, O.night]]));
            // Земля с червями на просвет.
            const r = this.rng(200 + k), g = [F(x - w, y0)]; for (let i = 0; i <= 8; i++) g.push(F(x - w + w * 2 * i / 8, y0 + 0.05 + r() * 0.03)); g.push(F(x + w, y0));
            this.fill(g, O.mud.deep);
            for (let i = 0; i < 4; i++) this.fleshCrawler(F, zp, x + (r() - 0.5) * w * 1.5, y0 + 0.045 + r() * 0.05, 0.05 + r() * 0.05, 0.006 + r() * 0.004, (r() - 0.5) * 1.6, O.worms[(i + k + 1) % 4], r() * 6);
            // Один ползёт по переплёту.
            if (!k) this.fleshCrawler(F, zp, x + 0.02, ys + 0.02, 0.1, 0.0075, 1.3, O.worms[0], 2);
            c.restore();
            const close = p.concat([p[0]]).map(s => [s[0], s[1], 0.0085]);
            this.fleshTubeAt(F, zp, close.slice(1), B); this.fleshTubeAt(F, zp, [[x - w - 0.006, y0, 0.01], [x, y0, 0.0095], [x + w + 0.006, y0, 0.01]], B);
            this.fleshTubeAt(F, zp, [[x, y0, 0.005], [x, ys, 0.0045], [x, top - 0.02, 0.004]], B);
        });
    },

    // Лежащий червяк: волна вокруг середины (x, y), длина l, наклон t.
    fleshCrawler(F, z, x, y, l, w, t, col, ph) {
        const p = [], A = l * 0.13;
        for (let j = 0; j <= 14; j++) { const u = j / 14 - 0.5, m = A * Math.sin(u * 7.5 + ph); p.push([x + u * l * Math.cos(t) - m * Math.sin(t), y + u * l * Math.sin(t) + m * Math.cos(t), w * Math.sqrt(Math.max(0.05, 1 - Math.pow(u * 2, 6)))]); }
        this.fleshTubeAt(F, z, p, col, { rings: 0.9, wet: 0.6 });
    },

    // Грязь: брызги и потёки по мясу, комья на пороге.
    fleshMud(F, z, x0, x1, r) {
        const M = this.C.fridge.mud;
        for (let i = 0; i < 90; i++) { const y = Math.pow(r(), 2) * 0.5, x = x0 + r() * (x1 - x0), s = 0.002 + r() * 0.007 * (1 - y); this.fill(this.ellipse(F, x, y, s, s * (0.7 + r() * 0.6), 8), this.A(r() > 0.35 ? M.lo : M[500], 0.85)); }
        for (let i = 0; i < 9; i++) { const x = x0 + 0.03 + r() * (x1 - x0 - 0.06), y = 0.2 + r() * 0.34, l = 0.04 + r() * 0.12, w = 0.004 + r() * 0.006; this.fill([F(x - w, y), F(x + w, y), F(x + w * 0.5, y - l), F(x, y - l - w), F(x - w * 0.5, y - l)], this.lin(F(x, y), F(x, y - l), [[0, this.A(M.lo, 0.25)], [1, this.A(M.lo, 0.9)]])); }
    },

    // Корни оплетают низ: толстые вьются из земли вверх по мясу, от них
    // отходят тонкие; другие расползаются по полу.
    fleshRoots(G, F) {
        const { Fr, zp } = G, O = this.C.fridge, r = this.rng(9), M = O.mud, W = Fr.x1 - Fr.x0;
        const root = (x, y, t, l, w, d) => {
            const p = []; let a = x, b = y, g = t; const n = 13, bend = (r() - 0.5) * 0.12;
            for (let i = 0; i <= n; i++) { p.push([a, b, w * (1 - i / n * 0.88)]); g += bend + (r() - 0.5) * 0.42; a = Math.max(Fr.x0, Math.min(Fr.x1 + 0.02, a + Math.cos(g) * l / n)); b += Math.sin(g) * l / n; if (d < 2 && i > 2 && i < 10 && r() < 0.2) root(a, b, g + (r() < 0.5 ? -0.8 : 0.8), l * 0.5, w * (1 - i / n * 0.88) * 0.7, d + 1); }
            this.fleshTubeAt(F, zp, p, M, { edge: this.rz(0.002, zp) });
        };
        [0.03, 0.17, 0.3, 0.44, 0.58, 0.72, 0.86, 0.97].forEach((k, i) => root(Fr.x0 + W * k, -0.01, Math.PI / 2 + (r() - 0.5) * 0.9, 0.2 + r() * 0.24, 0.0085 + r() * 0.006, 0));
        [0.1, 0.3, 0.5, 0.7, 0.88].forEach((k, i) => root(Fr.x0 + W * k, 0.05, -Math.PI / 2 + (i - 2) * 0.45, 0.13, 0.011, 1));
    },

    // Крючья-краббы по скатам, как на готическом шпиле.
    fleshCrockets(G, F) {
        const { zp, cx } = G, B = this.C.fridge.bone, E = this.fleshBody(G).filter(p => p[1] > 2.02), n = E.length;
        E.forEach((p, i) => {
            if (i === 0 || i === n - 1 || Math.abs(p[0] - cx) < 0.02) return;
            const s = p[0] < cx ? -1 : 1, a = E[i - 1], b = E[i + 1], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = ty / l, ny = -tx / l, h = 0.034;
            this.fleshTubeAt(F, zp, this.fleshBow([p[0] - nx * 0.012, p[1] - ny * 0.012], [p[0] + nx * h, p[1] + ny * h - 0.004], [p[0] + nx * h * 0.9 - s * 0.002, p[1] + ny * h + 0.024], 7, t => 0.0085 * (1 - t * 0.9)), B);
        });
        this.fleshTubeAt(F, zp, [[cx, this.FLESH_TOP - 0.03, 0.012], [cx, this.FLESH_TOP + 0.01, 0.014], [cx, this.FLESH_TOP + 0.05, 0.006], [cx, this.FLESH_TOP + 0.075, 0.001]], B);
    },

    // Готические шпили на плечах — рога с насечкой; по одному на плечо и
    // малые рядом.
    fleshSpires(G, F) {
        const { Fr, zp } = G, B = this.C.fridge.bone;
        [[Fr.x0 + 0.055, 2.05, 0.3, -0.03, 0.026], [Fr.x1 - 0.055, 2.05, 0.3, 0.03, 0.026], [Fr.x0 + 0.13, 2.17, 0.17, -0.015, 0.018], [Fr.x1 - 0.13, 2.17, 0.17, 0.015, 0.018]].forEach(([x, y, h, d, s]) => {
            this.fleshTubeAt(F, zp, this.fleshBow([x, y - 0.06], [x + d, y + h * 0.4], [x + d * 0.3, y + h], 13, t => s * (1 - t * 0.93)), B, { rings: 0.7 });
            this.fleshLump(F, zp, x - 0.006, y - 0.05, s * 1.35, 300 + Math.round(x * 90));
        });
    },

    // Свиной череп анфас: широкий лоб, длинное рыло с пятаком, клыки
    // загнуты вверх, в глазницах тлеет. Короткое рыло делало его
    // человеческим.
    fleshSkull(F, z, x, y, s) {
        const O = this.C.fridge, B = O.bone, c = this.ctx, q = this.P(F(x, y)), S = this.rz(s, z);
        c.save(); c.translate(q.x, q.y); c.scale(S, S); c.lineJoin = c.lineCap = 'round';
        const sh = c.createRadialGradient(0, 0.05, 0.4, 0, 0.05, 1.25); sh.addColorStop(0, this.A(O.night, 0.75)); sh.addColorStop(1, this.A(O.night, 0));
        c.fillStyle = sh; c.fillRect(-1.3, -1.3, 2.6, 2.6);
        const g = c.createLinearGradient(0.6, -0.9, -0.5, 1); g.addColorStop(0, B.hi); g.addColorStop(0.45, B[500]); g.addColorStop(1, B.lo);
        const mirror = f => [1, -1].forEach(d => { c.save(); c.scale(d, 1); f(d); c.restore(); });
        // Ушные гребни — два рога-отростка назад.
        mirror(() => { c.beginPath(); c.moveTo(0.3, -0.72); c.quadraticCurveTo(0.5, -1.02, 0.74, -1.04); c.quadraticCurveTo(0.66, -0.8, 0.62, -0.56); c.closePath(); c.lineWidth = 0.1; c.strokeStyle = B.deep; c.stroke(); c.fillStyle = B.lo; c.fill(); });
        c.beginPath(); c.moveTo(0, -0.8);
        c.bezierCurveTo(0.3, -0.86, 0.6, -0.72, 0.66, -0.44); c.bezierCurveTo(0.88, -0.36, 0.86, -0.06, 0.62, 0.02);      // скула
        c.bezierCurveTo(0.42, 0.1, 0.33, 0.3, 0.3, 0.6); c.bezierCurveTo(0.42, 0.66, 0.42, 0.96, 0.26, 0.98);              // рыло и пятак
        c.quadraticCurveTo(0, 1.04, -0.26, 0.98); c.bezierCurveTo(-0.42, 0.96, -0.42, 0.66, -0.3, 0.6);
        c.bezierCurveTo(-0.33, 0.3, -0.42, 0.1, -0.62, 0.02); c.bezierCurveTo(-0.86, -0.06, -0.88, -0.36, -0.66, -0.44); c.bezierCurveTo(-0.6, -0.72, -0.3, -0.86, 0, -0.8); c.closePath();
        c.lineWidth = 0.12; c.strokeStyle = B.deep; c.stroke(); c.fillStyle = g; c.fill();
        // Спинка носа светлее, по бокам провалы.
        c.fillStyle = this.A(B.deep, 0.3); mirror(() => { c.beginPath(); c.moveTo(0.2, 0.06); c.quadraticCurveTo(0.3, 0.3, 0.27, 0.58); c.quadraticCurveTo(0.14, 0.4, 0.2, 0.06); c.fill(); });
        c.fillStyle = this.A(B.hi, 0.7); c.beginPath(); c.moveTo(-0.05, -0.66); c.quadraticCurveTo(0.14, -0.2, 0.08, 0.6); c.quadraticCurveTo(-0.02, 0.62, -0.05, 0.56); c.quadraticCurveTo(-0.02, -0.1, -0.05, -0.66); c.fill();
        // Глазницы косо, злые.
        mirror(() => {
            c.save(); c.translate(0.4, -0.22); c.rotate(0.42); c.beginPath(); c.ellipse(0, 0, 0.21, 0.135, 0, 0, 7); c.fillStyle = O.night; c.fill(); c.lineWidth = 0.05; c.strokeStyle = B.lo; c.stroke(); c.restore();
            const e = c.createRadialGradient(0.38, -0.21, 0, 0.38, -0.21, 0.14); e.addColorStop(0, O.glowHi); e.addColorStop(0.4, O.glow); e.addColorStop(1, this.A(O.glowLo, 0));
            c.fillStyle = e; c.beginPath(); c.arc(0.38, -0.21, 0.14, 0, 7); c.fill();
            c.beginPath(); c.ellipse(0.125, 0.8, 0.065, 0.095, 0.15, 0, 7); c.fillStyle = O.night; c.fill();              // ноздри пятака
            // Клык.
            c.beginPath(); c.moveTo(0.27, 0.66); c.bezierCurveTo(0.62, 0.78, 0.8, 0.46, 0.68, 0.14); c.bezierCurveTo(0.64, 0.42, 0.5, 0.5, 0.3, 0.44); c.closePath(); c.lineWidth = 0.08; c.strokeStyle = B.deep; c.stroke(); c.fillStyle = B.hi; c.fill();
        });
        c.strokeStyle = this.A(B.deep, 0.55); c.lineWidth = 0.03;
        c.beginPath(); c.moveTo(0, -0.78); c.lineTo(0.03, -0.62); c.lineTo(-0.03, -0.5); c.lineTo(0.01, -0.38); c.moveTo(0.34, -0.66); c.lineTo(0.24, -0.54); c.lineTo(0.28, -0.46); c.moveTo(-0.3, -0.68); c.lineTo(-0.2, -0.56); c.stroke();
        c.restore();
    },

    // ================= СВЕТ (живой слой) =================
    // Железы наливаются по очереди сверху вниз: на тёмные отсеки — вуаль.
    fleshLight(lamp, open) {
        const G = this.fleshDim(), O = this.C.fridge, c = this.ctx, F = this.front(G.zp);
        const ys = [G.ya + 0.01, G.D.body.split].concat(this.R.SHELVES.map(s => s.y - 0.022)); ys.push(G.y0 - 0.01);
        if (lamp < 1) {
            c.save(); this.clipHoles([this.fleshHole(G)]);
            const n = ys.length - 1;
            for (let i = 0; i < n; i++) {
                const k = Math.max(0, Math.min(1, lamp * (n + 1) - i));
                if (k < 1) this.fill(this.quad(F, G.x0 - 0.02, ys[i + 1] - 0.002, G.x1 + 0.02, ys[i]), this.A(O.night, 0.84 * (1 - k)));
                if (k > 0 && k < 1) this.fill(this.quad(F, G.x0 - 0.02, ys[i + 1], G.x1 + 0.02, ys[i]), this.A(O.glow, 0.22 * Math.sin(k * Math.PI)));
            }
            c.restore();
        }
        const g = lamp * open;
        if (g > 0.02) this.soft(this.quad(this.top(0.002), G.x0, G.Fr.z0 - 0.5, G.x1 + 0.1, G.Fr.z0 - 0.1), this.A(O.glow, 0.2 * g), 24);
    }
});
