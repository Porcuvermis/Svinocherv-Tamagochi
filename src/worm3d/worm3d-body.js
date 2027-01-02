// ================= 3D-ЧЕРВЬ: ТЕЛО, НУТРО, КОСТИ =================
// Физику считает worm3d-sim.js. Здесь то, что на неё надето: кожа, мышцы,
// органы, скелет. Всё строится заново на каждый рисунок (12 раз в секунду) —
// тогда кожа знает, что под ней:
//
//   • сжалось тело на сгибе — складки кольцами сходятся и набухают, растянулось —
//     разглаживаются, а кожа там тоньше и прозрачнее;
//   • кишка упёрлась в живот — на животе вздулся бугор, прямо на этом месте;
//   • лёг на пол — брюхо расплющилось и раздалось вбок.
// Ни одно из этих трёх не нарисовано заранее: меряется по месту.

const Worm3DBody = (() => {
    const { V, K, clamp, ease, N, DS } = Worm3DSim;
    const { sin, cos, abs, max, min, pow, exp, sqrt, PI } = Math;

    // ---------- СБОРЩИК СЕТКИ ----------
    // Вершина — 13 чисел: место, нормаль, место «в ткани», четвёрка свойств.
    class Builder {
        constructor(maxV, maxI) { this.v = new Float32Array(maxV * 13); this.i = new Uint16Array(maxI); this.nv = this.ni = 0; }
        reset() { this.nv = this.ni = 0; return this; }
        put(p, n, b, q) { const o = this.nv++ * 13, v = this.v; v[o] = p[0]; v[o + 1] = p[1]; v[o + 2] = p[2]; v[o + 3] = n[0]; v[o + 4] = n[1]; v[o + 5] = n[2]; v[o + 6] = b[0]; v[o + 7] = b[1]; v[o + 8] = b[2]; v[o + 9] = q[0]; v[o + 10] = q[1]; v[o + 11] = q[2]; v[o + 12] = q[3]; }
        // Полотно w×h: треугольники и нормали по самим точкам. wrap — замкнуто в
        // трубу: первый и последний столбцы стоят на одном месте (угол 0 и 2π —
        // разные числа, и без второго столбца узор рвался полосой), а нормаль общая.
        grid(s, w, h, flip, wrap) {
            const v = this.v, I = this.i, W = w - 1;
            for (let j = 0; j < h - 1; j++) for (let i = 0; i < W; i++) { const a = s + j * w + i, b = a + 1, c = a + w, d = b + w; if (flip) { I[this.ni++] = a; I[this.ni++] = c; I[this.ni++] = b; I[this.ni++] = b; I[this.ni++] = c; I[this.ni++] = d; } else { I[this.ni++] = a; I[this.ni++] = b; I[this.ni++] = c; I[this.ni++] = b; I[this.ni++] = d; I[this.ni++] = c; } }
            const g = flip ? -1 : 1;
            for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
                const l = (s + j * w + (wrap && !i ? w - 2 : max(0, i - 1))) * 13, r = (s + j * w + (wrap && i === w - 1 ? 1 : min(w - 1, i + 1))) * 13, u = (s + max(0, j - 1) * w + i) * 13, d = (s + min(h - 1, j + 1) * w + i) * 13;
                const ax = v[r] - v[l], ay = v[r + 1] - v[l + 1], az = v[r + 2] - v[l + 2], bx = v[d] - v[u], by = v[d + 1] - v[u + 1], bz = v[d + 2] - v[u + 2], x = (ay * bz - az * by) * g, y = (az * bx - ax * bz) * g, z = (ax * by - ay * bx) * g, k = 1 / (sqrt(x * x + y * y + z * z) || 1), o = (s + j * w + i) * 13;
                v[o + 3] = x * k; v[o + 4] = y * k; v[o + 5] = z * k;
            }
        }
        // Труба по точкам. side/flat — сплющить поперёк заданной оси (язык).
        tube(pts, rad, n, q, side, flat) {
            const s = this.nv, m = pts.length; let X = side || null;
            for (let j = 0; j < m; j++) {
                const t = V.norm(V.sub(pts[min(m - 1, j + 1)], pts[max(0, j - 1)])); if (!X) X = abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
                X = V.norm(V.mad(X, t, -V.dot(X, t))); const Y = V.cross(t, X), f = flat || 1, a = q(j / (m - 1));
                for (let i = 0; i <= n; i++) { const an = i / n * 2 * PI, c = cos(an), e = sin(an), dent = flat ? 1 - 0.35 * max(0, e) * exp(-c * c * 9) : 1; const d = V.add(V.mul(X, c), V.mul(Y, e * f * dent)); this.put(V.mad(pts[j], d, rad[j]), d, [an, j / (m - 1), j], a); }
            }
            this.grid(s, n + 1, m, 0, true);
        }
        // Мешок: сфера, смятая по трём осям. fn — неровность по направлению.
        sac(c, X, Y, Z, q, fn, n = 14, m = 10) {
            const s = this.nv, flip = V.dot(V.cross(X, Y), Z) < 0 ? 0 : 1;
            for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, b = j / m * PI, d = [sin(b) * cos(a), sin(b) * sin(a), cos(b)], k = fn ? fn(d) : 1; this.put(V.add(c, V.add(V.mul(X, d[0] * k), V.add(V.mul(Y, d[1] * k), V.mul(Z, d[2] * k)))), d, [a, b, 0], q); }
            this.grid(s, n + 1, m + 1, flip, true);
        }
    }

    const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); };
    const wob = s => 0.35 * sin(s * 1.9) + 0.22 * sin(s * 4.3 + 1);

    // Где кожа тонкая: брюхо от груди до начала хвоста. 0 — глухая, 1 — плёнка.
    const thinAt = (s, th) => { const under = ease(0.15, 0.85, -sin(th) * 0.5 + 0.5 + 0.10 * sin(s * 2.3) - 0.04 * sin(s * 6.1)); return under * ease(4.3, 6.2, s) * (1 - ease(10.2, 13.5, s)); };
    // Поясок — гладкая муфта, по которой дождевого червя ни с кем не спутать.
    const beltAt = (s, th) => ease(2.35, 2.62, s) * (1 - ease(4.25, 4.5, s))  * (0.8 + 0.2 * sin(th));

    function create(sim) {
        const B = { Builder, sim };
        // ---------- ОСЬ ----------
        // Точка тела между кольцами: s — номер кольца, дробный; s < 0 — в голове.
        B.axis = (s, out) => {
            const i = clamp(Math.floor(s), 0, N - 2), f = s - i, R = sim.ring, a = R[max(0, i - 1)], b = R[i], c = R[i + 1], d = R[min(N - 1, i + 2)], k = clamp(f, 0, 1);
            const C = [0, 1, 2].map(j => f < 0 ? b.c[j] - b.Z[j] * -f * DS : f > 1 ? c.c[j] + c.Z[j] * (f - 1) * DS : cr(a.c[j], b.c[j], c.c[j], d.c[j], k)), m = (u, v) => V.norm(V.mix(u, v, k));
            const X = m(b.X, c.X), Y = m(b.Y, c.Y), o = V.mix(b.o, c.o, k), r = f < 0 ? b.r : f > 1 ? c.r * max(0.02, 1 - Math.pow((f - 1) / 0.9, 2)) : cr(a.r, b.r, c.r, d.r, k);
            out.c = C; out.X = X; out.Y = Y; out.o = o; out.r = max(0.01, r); out.act = b.act + (c.act - b.act) * k; return out;
        };

        // ---------- КОЖА ----------
        const M = 228, S = 45, S0 = -0.9, S1 = N - 1 + 0.86, ax = Array.from({ length: M + 1 }, () => ({})), tight = new Float32Array((M + 1) * S), cs = Array.from({ length: S }, (_, i) => [cos(i / (S - 1) * 2 * PI), sin(i / (S - 1) * 2 * PI), i / (S - 1) * 2 * PI]);
        // inset — насколько вглубь (мышцы лежат под кожей), bare — без складок.
        B.skin = (b, inset = 0, bare = false) => {
            const st = b.nv, org = B.organs, v = b.v, du = (S1 - S0) / M;
            for (let j = 0; j <= M; j++) B.axis(S0 + j * du, ax[j]);
            // На крутом сгибе кольца упёрлись бы друг в друга и прошли
            // насквозь: кожа там подбирается. Сначала меряем, насколько, потом
            // растягиваем вдоль тела — иначе вместо складки выходила ямка.
            for (let j = 0; j <= M; j++) {
                const a = ax[j], p = ax[max(0, j - 1)], q = ax[min(M, j + 1)], t = V.cross(a.X, a.Y), along = V.dot(V.sub(q.c, p.c), t), x = V.dot(V.sub(q.X, p.X), t), y = V.dot(V.sub(q.Y, p.Y), t);
                for (let i = 0; i < S; i++) { const turn = x * cs[i][0] + y * cs[i][1]; tight[j * S + i] = turn < -1e-5 ? clamp((along - DS * du * 0.4) / -turn / a.r, 0.5, 1) : 1; }
            }
            for (let j = 1; j <= M; j++) for (let i = 0; i < S; i++) tight[j * S + i] = min(tight[j * S + i], tight[(j - 1) * S + i] + 0.028);
            for (let j = M - 1; j >= 0; j--) for (let i = 0; i < S; i++) tight[j * S + i] = min(tight[j * S + i], tight[(j + 1) * S + i] + 0.028);
            for (let j = 0; j <= M; j++) {
                const s = S0 + j * du, a = ax[j], p = ax[max(0, j - 1)], q = ax[min(M, j + 1)], span = (q === ax[j] ? 1 : 2) * (p === ax[j] ? 1 : 2) >= 4 ? 2 : 1, rest = DS * du * span, near = [];
                if (org && s > 4.4 && s < 13) for (const g of org) if (abs(g.s - s) < 1.6 + g.r * 2) near.push(g);
                const fold = s < 0.2 ? 0 : sin(PI * (s / 0.44 + wob(s) * 0.35)), bulge = pow(abs(fold), 0.55) - 0.62, tip = 1 - ease(N - 3, N - 0.4, s), low = max(0, a.r - a.c[1]);
                for (let i = 0; i < S; i++) {
                    const c = cs[i][0], e = cs[i][1], th = cs[i][2], thin = thinAt(s, th), belt = beltAt(s, th);
                    // Настоящее сжатие ткани в этой точке: во сколько раз
                    // соседние кольца здесь ближе, чем в покое.
                    const dx = q.c[0] - p.c[0] + (q.X[0] - p.X[0]) * c * a.r + (q.Y[0] - p.Y[0]) * e * a.r, dy = q.c[1] - p.c[1] + (q.X[1] - p.X[1]) * c * a.r + (q.Y[1] - p.Y[1]) * e * a.r, dz = q.c[2] - p.c[2] + (q.X[2] - p.X[2]) * c * a.r + (q.Y[2] - p.Y[2]) * e * a.r;
                    const sq = clamp(sqrt(dx * dx + dy * dy + dz * dz) / rest, 0.3, 1.6), fat = clamp(1.5 - sq, 0.15, 1.1);
                    let r = max(0.014, a.r - inset);
                    r *= tight[j * S + i];
                    if (!bare) r += (bulge * (0.020 + 0.042 * fat) * (1 - thin * 0.45) * (1 - belt) + belt * 0.055 + 0.012 * sin(th * 5 + s * 1.3)) * tip * (0.4 + a.r);
                    else r += (0.020 * sin(th * 9) + 0.05 * a.act * a.r) * tip;
                    // Живот тяжелее снизу: мешок, а не труба.
                    const sag = 1 + 0.07 * thin; let x = a.c[0] + (a.X[0] * c + a.Y[0] * e * sag) * r + a.o[0] * (0.35 + 0.65 * thin), y = a.c[1] + (a.X[1] * c + a.Y[1] * e * sag) * r + a.o[1] * (0.35 + 0.65 * thin), z = a.c[2] + (a.X[2] * c + a.Y[2] * e * sag) * r + a.o[2] * (0.35 + 0.65 * thin), poke = 0;
                    // Бугры от того, что упёрлось изнутри.
                    for (const g of near) { const gx = x - g.p[0], gy = y - g.p[1], gz = z - g.p[2], d = g.r + 0.055 - sqrt(gx * gx + gy * gy + gz * gz); if (d > poke) poke = d; }
                    if (poke > 0) { poke = min(poke, 0.16) * (0.35 + 0.65 * thin); x += (a.X[0] * c + a.Y[0] * e) * poke; y += (a.X[1] * c + a.Y[1] * e) * poke; z += (a.X[2] * c + a.Y[2] * e) * poke; }
                    // Пол: расплющиться и раздаться вбок.
                    if (low > 0) { const k = exp(-pow(max(0, y) / (a.r * 0.55), 2)) * low * 0.5, hx = a.X[0] * c, hz = a.X[2] * c; x += hx * k * 1.6; z += hz * k * 1.6; }
                    const ground = y; if (y < 0.012) y = 0.012 + inset * 0.5;
                    b.put([x, y, z], [0, 1, 0], [s, th, sq], [thin * clamp(0.55 + sq * 0.5, 0.5, 1.15), (0.45 + 0.55 * ease(-0.02, 0.45, ground)) * (s < 0.9 ? 0.35 + 0.65 * ease(-0.6, 0.9, s) : 1), belt, a.act + (bare ? 0 : poke * 4)]);
                }
            }
            b.grid(st, S, M + 1, 0, true);
        };

        // ---------- ОРГАНЫ ----------
        // Кишка — верёвка из сорока бусин, желудок, печень и сердце — мешки
        // на связках. Болтаются, толкаются, лежат друг на друге. Держит их
        // только полость живота, а она — те же кольца.
        const G = 46, gut = [], sacs = [{ s: 5.7, at: [-0.10, -0.30], r: 0.30, k: 'желудок' }, { s: 4.6, at: [0.16, -0.12], r: 0.27, k: 'печень' }, { s: 2.9, at: [0.05, -0.16], r: 0.17, k: 'сердце' }];
        const seat = (s, x, y) => { const a = B.axis(s, {}); return V.add(a.c, V.add(V.mul(a.X, x), V.mul(a.Y, y))); };
        const gr = i => 0.150 + 0.022 * sin(i * 0.9);
        for (let i = 0; i < G; i++) { const t = i / (G - 1), s = 6.2 + 5.6 * t, w = i * 0.95, k = 0.42 * (1 - t * 0.55); const p = seat(s, cos(w) * k, -0.12 + sin(w) * k * 0.9); gut.push({ p, o: p.slice(), r: gr(i) }); }
        sacs.forEach(o => { o.p = seat(o.s, ...o.at); o.o = o.p.slice(); });
        const all = [...gut, ...sacs];
        const inside = g => { let best = 1e9, bi = 0; for (let i = 2; i < 13; i++) { const R = sim.ring[i], d = V.len(V.sub(g.p, V.mad(R.c, R.Y, -0.05 * R.r))) - R.r * 0.90; if (d < best) { best = d; bi = i; } } g.s = bi; if (best > -g.r) { const R = sim.ring[bi], c = V.mad(R.c, R.Y, -0.05 * R.r), d = V.norm(V.sub(g.p, c)); g.p = V.mad(c, d, max(0.01, R.r * 0.90 - g.r)); } };
        function settle(h) {
            for (const g of all) { const v = V.mul(V.sub(g.p, g.o), 0.965); g.o = g.p; g.p = [g.p[0] + v[0], g.p[1] + v[1] - 7 * h * h, g.p[2] + v[2]]; }
            for (const o of sacs) { const t = seat(o.s, ...o.at); g3(o, t, o.k === 'сердце' ? 0.35 : 0.10); }
            for (let it = 0; it < 2; it++) {
                for (let i = 1; i < G; i++) link(gut[i - 1], gut[i], 0.205, 0.5, 0);
                g3(gut[0], sacs[0].p, 0.12); g3(gut[G - 1], seat(12.4, 0, 0.02), 0.15);
                for (let i = 0; i < G; i++) for (let j = i + 2; j < G + 2; j++) { const a = all[i], b = all[j]; link(a, b, (a.r + b.r) * 0.96, 0.4, 1, j >= G ? 0.15 : 0.5); }
                for (const g of all) inside(g);
            }
        }
        const g3 = (o, t, k) => { o.p = V.mix(o.p, t, k); };
        const link = (a, b, l, k, push, wb = 0.5) => { const d = V.sub(b.p, a.p), n = V.len(d) || 1e-6; if (push && n > l) return; const f = (n - l) / n * k * 2; a.p = V.mad(a.p, d, f * (1 - wb)); b.p = V.mad(b.p, d, -f * wb); };
        for (let i = 0; i < 160; i++) settle(1 / 60);
        B.organs = all; B.gut = gut; B.sacs = sacs;
        B.live = dt => { const n = clamp(Math.round(dt * 48), 1, 5); for (let i = 0; i < n; i++) settle(1 / 48); };
        B.buildOrgans = (b, t) => {
            const pts = [], rad = []; for (let i = 0; i < (G - 1) * 3 + 1; i++) { const k = min(G - 2, (i / 3) | 0), f = i / 3 - k, P = [-1, 0, 1, 2].map(o => gut[clamp(k + o, 0, G - 1)].p); pts.push([0, 1, 2].map(j => cr(P[0][j], P[1][j], P[2][j], P[3][j], f))); const w = sin(i * 0.5 - t * 2.4); rad.push(gr(i / 3) * (1.02 + 0.10 * w + 0.05 * sin(i * 2.1))); }
            b.tube(pts, rad, 10, u => [0, 1, u, 0]);
            const [st, li, he] = sacs, f = s => { const a = B.axis(s, {}); return [a.X, a.Y, V.cross(a.X, a.Y)]; }; let [X, Y, Z] = f(st.s), ch = 1 + 0.04 * sin(t * 1.7);
            b.sac(st.p, V.mul(X, 0.33 * ch), V.mul(Y, 0.25 / ch), V.mul(Z, 0.40), [1, 1, 0, 0], d => 1 + 0.18 * d[2] * d[0]); [X, Y, Z] = f(li.s);
            b.sac(li.p, V.mul(X, 0.40), V.mul(Y, 0.15), V.mul(Z, 0.30), [2, 1, 0, 0], d => 1 - 0.28 * exp(-d[0] * d[0] * 30) * max(0, d[2])); [X, Y, Z] = f(he.s);
            const bt = pow(max(0, sin(t * 5.2)), 6) + 0.6 * pow(max(0, sin(t * 5.2 - 0.9)), 8); B.beat = bt;
            b.sac(he.p, V.mul(X, 0.16 + 0.02 * bt), V.mul(Y, 0.15 + 0.02 * bt), V.mul(Z, 0.21 - 0.02 * bt), [3, 1, 0, 0], d => 1 + 0.15 * d[0] * (d[2] > 0 ? 1 : -1));
        };

        // ---------- СКЕЛЕТ ----------
        // Позвонки стоят там, где в физике суставы, рёбра обнимают живот.
        // Видимая часть — рёбра и хребет сквозь плёнку, остальное под кожей.
        B.buildBones = b => {
            for (let s = -0.4; s < N - 1.2; s += 0.5) {
                const a = B.axis(s, {}), T = V.cross(a.X, a.Y), k = clamp(a.r / 0.6, 0.18, 1.1), c = V.mad(a.c, a.Y, a.r * 0.42);
                b.sac(c, V.mul(a.X, 0.095 * k), V.mul(a.Y, 0.085 * k), V.mul(T, 0.070), [0, 1, 0, 0], d => 1 + 0.25 * d[2] * d[2], 8, 6);
                b.tube([0, 1, 2, 3].map(i => V.add(c, V.add(V.mul(a.Y, k * (0.05 + i * 0.065)), V.mul(T, i * i * 0.012)))), [0.042, 0.034, 0.028, 0.012].map(x => x * k), 6, () => [0, 0.9, 0, 0]);
                for (const o of [-1, 1]) b.tube([0, 1, 2].map(i => V.add(c, V.add(V.mul(a.X, o * k * (0.06 + i * 0.06)), V.mul(a.Y, k * (0.02 - i * 0.015))))), [0.035, 0.028, 0.014].map(x => x * k), 6, () => [0, 0.9, 0, 0]);
            }
            for (let s = 1.6; s < 10.2; s += 0.95) {
                const a = B.axis(s, {}), c = V.mad(a.c, a.Y, a.r * 0.06), reach = 2.25 - 0.10 * abs(s - 5), R = a.r * 0.84;
                for (const o of [-1, 1]) { const p = [], r = []; for (let i = 0; i <= 12; i++) { const t = i / 12, an = PI / 2 + o * (0.16 + t * reach); p.push(V.add(c, V.add(V.mul(a.X, cos(an) * R * (1 - 0.05 * t)), V.add(V.mul(a.Y, sin(an) * R), V.mul(V.cross(a.X, a.Y), 0.10 * sin(t * PI)))))); r.push(0.036 * (1 - 0.45 * t) * (i === 12 ? 0.3 : 1)); } b.tube(p, r, 6, t => [0, 1, t, 0]); }
            }
        };

        // ---------- ЩЕТИНА ----------
        // Гребень по хребту и редкие волоски по бокам. Сидит на коже — ездит
        // и топорщится вместе с ней.
        const rnd = (() => { let s = 90210; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
        const hairs = []; for (let i = 0; i < 150; i++) { const ridge = i < 104, s = ridge ? 0.5 + 15 * pow(rnd(), 1.1) : 1 + rnd() * 15; hairs.push({ s, th: PI / 2 + (rnd() - 0.5) * (ridge ? 0.42 : 2.9), l: (ridge ? 0.10 + 0.17 * rnd() * (1 - s / 22) : 0.06 + 0.06 * rnd()), a: (rnd() - 0.5) * 0.9, w: ridge ? 0.0085 : 0.006 }); }
        B.hairs = (add, up) => { for (const h of hairs) { const a = B.axis(h.s, {}), T = V.cross(a.X, a.Y), d = V.add(V.mul(a.X, cos(h.th)), V.mul(a.Y, sin(h.th))), p = V.add(V.mad(a.c, d, a.r + 0.005 + beltAt(h.s, h.th) * 0.05), a.o.map(x => x * 0.35)); if (beltAt(h.s, h.th) > 0.4) continue; add(p, V.norm(V.add(V.mul(d, 0.8 + 0.5 * up), V.add(V.mul(T, 0.55 * (1 - up)), V.mul(a.X, h.a * 0.5)))), h.l * (1 + 0.5 * up), h.w, V.mul(T, 0.35)); } };
        return B;
    }
    return { create, Builder, thinAt, beltAt };
})();
if (typeof window !== 'undefined') window.Worm3DBody = Worm3DBody;
