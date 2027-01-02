// ================= 3D-ЧЕРВЬ: ВНУТРЕННОСТИ =================
// Путь еды от пасти до хвоста, желудок и сердце на сосудах-червях.
//
// ---------- ДВА ГЕРОЯ И МАССОВКА ----------
// Видны обязаны быть двое: сердце (центр всего) и желудок (механика голода).
// Они в своей сетке (buildCore): ярче, с толстым контуром, кожа над ними
// чище, сердце светит сквозь неё на ударе, в желудке — сок цвета его глаз.
// Остальное (buildMass) — для плотности: печень, лёгкие, кишки темнее, почти
// в цвет глубины, и стоят сзади. Так у героев есть тёмный фон вместо рёбер.
//
// ---------- ЕДА — ЭТО МОМЕНТ, КОГДА ЕЁ СЪЕЛИ ----------
// У куска нет своего «состояния»: где он сейчас — формула от его возраста
// (where). Поэтому игре достаточно запомнить время кормления: закрыл телефон,
// вернулся через час — кусок там, где ему положено быть. Таймеров нет
// (инвариант 1), а сколько варится — меняется одной таблицей PACE.
//
// ---------- КОМОК РАЗДВИГАЕТ ТО, ГДЕ НАХОДИТСЯ ----------
// Труба над комком шире, стенка тянется и просвечивает едой, сразу за ним
// мышцы сжаты — они и толкают. На горле и на хвосте бугор виден и снаружи:
// там кожа не прозрачная, и без бугра еда просто пропадала бы на полпути.

const Worm3DGuts = (() => {
    const { V, K, clamp, ease, N } = Worm3DSim, H = Worm3DHead, { sm, ell, cap, skinOf, ray } = H.clay;
    const { sin, cos, abs, max, min, pow, exp, sqrt, PI, hypot } = Math;
    const bell = (x, w) => exp(-x * x / (w * w));

    // Секунды стенда. В игре — часы: подставить свои.
    const PACE = { fly: 0.75, chew: 1.7, gullet: 2.0, cook: 7, gut: 8, tail: 2.6 }, ORDER = Object.keys(PACE);
    const where = (age, pace = PACE) => { if (age < 0) return { zone: 'wait', u: 0 }; for (const k of ORDER) { if (age < pace[k]) return { zone: k, u: age / pace[k] }; age -= pace[k]; } return { zone: 'out', u: age }; };

    // ---------- СЕРДЦЕ: ЛЕПКА ----------
    // Человеческое, а не открыточное: косой конус желудочков, предсердия с
    // ушками, дуга аорты с тремя ветвями, лёгочный ствол поперёк неё, две
    // полые вены. Оси: u — вправо для смотрящего, w — вверх, f — к нему.
    const mus = (u, w, f) => { let d = cap(u, w, f, 0.02, 0.03, -0.01, 0.15, -0.205, 0.02, 0.165, 0.062); return sm(d, cap(u, w, f, -0.10, 0.02, 0.04, 0.085, -0.165, 0.065, 0.125, 0.06), 0.05); };
    const atr = (u, w, f) => min(sm(ell(u, w, f, -0.165, 0.125, 0.0, 0.085, 0.105, 0.10), ell(u, w, f, -0.085, 0.165, 0.095, 0.075, 0.045, 0.042), 0.04), sm(ell(u, w, f, 0.10, 0.15, -0.06, 0.10, 0.075, 0.09), ell(u, w, f, 0.150, 0.125, 0.055, 0.052, 0.045, 0.040), 0.04));
    const chain = (u, w, f, P) => { let d = 9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; d = sm(d, cap(u, w, f, a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3]), 0.02); } return d; };
    const AORTA = [[-0.03, 0.10, 0.02, 0.066], [-0.055, 0.27, 0.035, 0.060], [-0.01, 0.345, 0.015, 0.056], [0.06, 0.345, -0.03, 0.052], [0.115, 0.28, -0.08, 0.048], [0.125, 0.14, -0.14, 0.044]];
    const TWIGS = [[[-0.04, 0.34, 0.02, 0.028], [-0.075, 0.455, 0.02, 0.024]], [[0.01, 0.37, 0.0, 0.024], [0.015, 0.475, -0.01, 0.021]], [[0.06, 0.36, -0.03, 0.025], [0.10, 0.455, -0.04, 0.022]]];
    const LUNG = [[-0.03, 0.08, 0.115, 0.064], [0.035, 0.215, 0.085, 0.056], [0.115, 0.265, 0.01, 0.042], [0.205, 0.285, -0.03, 0.036]], LUNG2 = [[0.03, 0.20, 0.05, 0.045], [-0.10, 0.225, -0.055, 0.038], [-0.215, 0.245, -0.06, 0.034]];
    const CAVA = [[-0.165, 0.12, -0.02, 0.044], [-0.150, 0.24, -0.005, 0.040], [-0.150, 0.37, 0.0, 0.037]], CAVA2 = [[-0.15, 0.08, -0.05, 0.044], [-0.165, -0.09, -0.085, 0.038]];
    const art = (u, w, f) => min(chain(u, w, f, AORTA), ...TWIGS.map(T => chain(u, w, f, T))), lun = (u, w, f) => min(chain(u, w, f, LUNG), chain(u, w, f, LUNG2)), vei = (u, w, f) => min(chain(u, w, f, CAVA), chain(u, w, f, CAVA2));
    const heart = (u, w, f) => { let d = sm(mus(u, w, f), atr(u, w, f), 0.045); d = sm(d, lun(u, w, f), 0.034); return sm(sm(d, art(u, w, f), 0.030), vei(u, w, f), 0.034); };
    // Что это за место: [мышца 0 … сосуд 1, который: 0 предсердие, 1 артерия,
    // 2 лёгочный ствол, 3 вена]. Двумя числами, а не одним номером: номер между
    // вершинами проезжал чужие цвета, и край сосуда шёл зубцами.
    const partOf = (u, w, f) => { const d = [atr(u, w, f), art(u, w, f), lun(u, w, f), vei(u, w, f)], m = min(...d); return [ease(-0.008, 0.008, mus(u, w, f) - m), d.indexOf(m)]; };
    let CLAY = null;
    const bake = () => CLAY || (CLAY = (() => {
        const m = skinOf(heart, [-0.30, -0.32, -0.26], [0.30, 0.54, 0.26], 0.0225, partOf);
        // Венечные черви: ползут по самой мышце, место на ней находит луч.
        const on = (u, w) => { const p = ray(heart, [u, w, 0.5], [0, 0, -1]); p[2] += 0.006; return p; };
        m.worms = [[[0.065, 0.12], [0.060, 0.06], [0.085, 0.0], [0.090, -0.07], [0.125, -0.13], [0.135, -0.20]], [[-0.075, 0.105], [-0.13, 0.06], [-0.165, 0.01], [-0.135, -0.05], [-0.075, -0.09], [-0.02, -0.15]], [[0.085, 0.0], [0.03, -0.035], [0.015, -0.09], [0.045, -0.14]]].map(P => P.map(([u, w]) => on(u, w)));
        return m;
    })());

    function attach(B, sim, cr) {
        const seat = (s, x, y) => { const a = B.axis(s, {}); return V.add(a.c, V.add(V.mul(a.X, x), V.mul(a.Y, y))); };
        const inHead = p => V.add(sim.head.c, V.add(V.mul(sim.head.X, p[0]), V.add(V.mul(sim.head.Y, p[1]), V.mul(sim.head.Z, p[2]))));
        // Сплайн через узлы [x, y, z, r…], n точек.
        const spline = (P, n) => { const o = []; for (let i = 0; i < n; i++) { const f = i / (n - 1) * (P.length - 1), k = min(P.length - 2, f | 0), q = [-1, 0, 1, 2].map(d => P[clamp(k + d, 0, P.length - 1)]); o.push(q[0].map((_, j) => cr(q[0][j], q[1][j], q[2][j], q[3][j], f - k))); } return o; };
        // Оси органа: u вправо смотрящему, w вверх, f к нему — на теле в точке s.
        const frame = o => { const a = B.axis(o.s, {}), Z = V.cross(a.X, a.Y); return (u, w, f) => V.add(o.p, V.add(V.mul(a.X, -u), V.add(V.mul(Z, -w), V.mul(a.Y, -f)))); };

        // ---------- УКЛАДКА ----------
        // Кишка — верёвка из сорока бусин, желудок, печень и сердце — на
        // связках. Болтаются, толкаются, лежат друг на друге. Держит их
        // только полость живота, а она — те же кольца.
        const G = 46, gut = [], sacs = [{ s: 8.25, at: [-0.03, -0.36], r: 0.30, k: 'желудок' }, { s: 7.3, at: [0.20, 0.04], r: 0.18, k: 'печень' }, { s: 5.85, at: [0.02, -0.31], r: 0.24, k: 'сердце' }], [ST, LI, HE] = sacs;
        const gr = i => 0.150 + 0.022 * sin(i * 0.9);
        for (let i = 0; i < G; i++) { const t = i / (G - 1), s = 8.8 + 5.8 * t, w = i * 0.95, k = 0.42 * (1 - t * 0.55); const p = seat(s, cos(w) * k, -0.12 + sin(w) * k * 0.9); gut.push({ p, o: p.slice(), r: gr(i) }); }
        sacs.forEach(o => { o.p = seat(o.s, ...o.at); o.o = o.p.slice(); });
        const all = [...gut, ...sacs];
        let shove = 0;
        const g3 = (o, t, k) => { o.p = V.mix(o.p, t, k); };
        const link = (a, b, l, k, push, wb = 0.5) => { const d = V.sub(b.p, a.p), n = V.len(d) || 1e-6; if (push && n > l) return; const f = (n - l) / n * k * 2, da = V.mul(d, f * (1 - wb)), db = V.mul(d, -f * wb); a.p = V.add(a.p, da); b.p = V.add(b.p, db); if (push) { a.o = V.mad(a.o, da, 0.8); b.o = V.mad(b.o, db, 0.8); } };
        const inside = g => { let best = 1e9, bi = 0; for (let i = 3; i < 17; i++) { const R = sim.ring[i], d = V.len(V.sub(g.p, V.mad(R.c, R.Y, -0.05 * R.r))) - R.r * 0.90; if (d < best) { best = d; bi = i; } } if (!g.at) g.s = bi; if (best > -g.r) { const R = sim.ring[bi], c = V.mad(R.c, R.Y, -0.05 * R.r), d = V.norm(V.sub(g.p, c)); g.p = V.mad(c, d, max(0.01, R.r * 0.90 - g.r)); } };

        // ---------- ЖЕЛУДОК ----------
        // Мешок крючком: купол сверху, тело вниз, выход загнут вбок и вверх.
        // Узлы [u, w, f, толщина]; полный — толще и длиннее.
        const BAG = [[0.085, 0.375, 0, 0.10], [0.125, 0.29, 0, 0.165], [0.145, 0.13, 0.01, 0.185], [0.110, -0.06, 0.03, 0.180], [0.005, -0.205, 0.04, 0.145], [-0.135, -0.225, 0.02, 0.105], [-0.235, -0.150, 0, 0.072], [-0.265, -0.065, -0.02, 0.060]];
        const big = () => 1 + 0.26 * B.fill, gate = () => { const g = BAG[BAG.length - 1], k = big(); return frame(ST)(g[0] * k, g[1] * k, g[2]); };

        const berth = q => { const R = sim.ring[q.i]; return V.add(R.c, V.add(V.mul(R.X, q.x), V.add(V.mul(R.Y, q.y), V.mul(R.Z, q.z)))); };
        function settle(h) {
            for (const g of all) {
                // Кишка упругая, а не желейная. Каждая петля подвешена на брыжейке к
                // своему месту: комок её раздвинул — она подалась и вернулась, без
                // раскачки. До этого петли скакали туда-сюда и уезжали на радиус живота.
                // Сдвиг тела переносит и точку, и её прошлое: в скорость он попасть не
                // должен, иначе в прыжке петли проскакивали бы дальше тела.
                const m = g.home && berth(g.home); if (m && g.was) { const c = V.sub(m, g.was); g.p = V.add(g.p, c); g.o = V.add(g.o, c); } g.was = m;
                const v = V.mul(V.sub(g.p, g.o), m ? 0.80 : 0.965); g.o = g.p; g.p = V.add(g.p, v); g.p[1] -= (m ? 2 : 7) * h * h; if (m) g.p = V.mad(g.p, V.sub(m, g.p), 0.05);
            }
            for (const o of sacs) g3(o, seat(o.s, o.at[0] + (o === HE ? 0.07 * shove : 0), o.at[1]), o === HE ? 0.35 : 0.14);      // комок отодвигает сердце
            ST.r = 0.30 * (1 + 0.60 * B.fill); const out = gate();
            for (let it = 0; it < 2; it++) {
                for (let i = 1; i < G; i++) link(gut[i - 1], gut[i], 0.205, 0.5, 0);
                g3(gut[0], out, 0.6); g3(gut[G - 1], seat(15.2, 0, 0.02), 0.15);
                // У выхода петли друг друга не толкают: там тело уже хвост, комку тесно,
                // и последние бусины выстреливали друг из-под друга.
                for (let i = 0; i < G; i++) for (let j = i + 2; j < G + 2; j++) { if (j === G && i < 3) continue; const a = all[i], b = all[j]; link(a, b, (a.r + b.r) * 0.96, j >= G ? 0.4 : 0.28 * (1 - ease(34, 40, i)), 1, j >= G ? 0.15 : 0.5); }
                for (const g of all) inside(g);
            }
        }

        // ---------- КОРМЁЖКА ----------
        const meals = [], drops = []; B.fill = 0; B.meals = meals; B.drops = drops; B.PACE = Object.assign({}, PACE); let clock = 0;
        const mouthful = () => B.PACE.fly + B.PACE.chew + 0.35;
        B.feed = (size = 1) => { const l = meals[meals.length - 1]; if (meals.length > 7) return false; meals.push({ at: l ? max(clock, l.at + mouthful()) : clock, size, side: Math.random() < 0.5 ? -1 : 1 }); return true; };
        // Глотает толчками: мышца сжалась — комок проехал, отпустила — ждёт.
        const gulp = (u, n) => { const x = u * n, k = Math.floor(x); return (k + ease(0.15, 0.95, x - k)) / n; };
        const bites = { gullet: [], gut: [], tail: [] };
        function digest(t) {
            clock = t; for (const k in bites) bites[k].length = 0; let sum = 0;
            for (const m of meals) {
                const w = m.w = where(t - m.at, B.PACE); if (w.zone === 'gullet') bites.gullet.push({ u: gulp(w.u, 4), k: m.size });
                if (w.zone === 'gut') bites.gut.push({ u: w.u * 0.45 + gulp(w.u, 9) * 0.55, k: m.size * ease(0, 0.06, w.u) }); if (w.zone === 'tail') bites.tail.push({ u: gulp(w.u, 3), k: m.size });
                // Полнота: прибыл — раздуло, сварился — ушёл в кишку.
                if (w.zone === 'cook') { sum += m.size * ease(0, 0.07, w.u); if (!m.in) { m.in = true; for (const i of [7, 8, 9]) sim.flesh[i].v[1] -= 1.1 * m.size; } } if (w.zone === 'gut') sum += m.size * (1 - ease(0, 0.16, w.u));
                if (w.zone === 'out' && !m.out) { m.out = true; const a = B.axis(N - 0.35, {}), c = sim.ring[Worm3DSim.ROOT + 1].c, w = (Math.random() - 0.5) * 1.3, x = a.c[0] - c[0], z = a.c[2] - c[2], T = V.norm([x * cos(w) - z * sin(w), 0, x * sin(w) + z * cos(w)]); drops.push({ p: a.c.slice(), v: V.add(V.mul(T, 0.95 + 0.6 * Math.random()), [0, 1.5, 0]), k: m.size, at: 0, sq: 0, sv: 0, yaw: Math.random() * 6 }); if (drops.length > 4) drops.shift(); }
            }
            while (meals.length && meals[0].w.zone === 'out' && meals[0].w.u > 2.5) meals.shift();
            shove = bites.gullet.reduce((a, b) => a + b.k * bell(b.u * 8.1 - 0.6 - 5.4, 0.8), 0); B.fill = 1.35 * (1 - exp(-0.62 * sum)); sim.meal = B.fill;
            for (let i = 0; i < G; i++) { let r = gr(i); for (const b of bites.gut) { const d = i - b.u * (G - 1); r += 0.105 * b.k * bell(d, 1.5) - 0.045 * b.k * bell(d + 2.6, 1.2); } gut[i].r = r; }
        }
        // Бугор на коже, где тело не просвечивает: горло и хвост.
        B.swell = s => { let r = 0; for (const b of bites.gullet) r += 0.21 * b.k * bell(s - (b.u * 8.1 - 0.6), 0.66) * ease(0.1, 1.0, s) * (1 - ease(3.5, 6, s)); for (const b of bites.tail) r += 0.15 * b.k * bell(s - (15.0 + b.u * (N - 15.3)), 0.80); return r; };
        B.busy = () => bites.gullet.length + bites.tail.length > 0;

        for (let i = 0; i < 160; i++) settle(1 / 60);
        // Улеглась сама — это место и есть её.
        for (const g of gut) { const R = sim.ring[g.s], d = V.sub(g.p, R.c); g.home = { i: g.s, x: V.dot(d, R.X), y: V.dot(d, R.Y), z: V.dot(d, R.Z) }; }
        B.organs = all; B.gut = gut; B.sacs = sacs;
        B.live = (dt, t) => {
            if (t != null) digest(t); const n = clamp(Math.round(dt * 48), 1, 5); for (let i = 0; i < n; i++) settle(1 / 48);
            for (const d of drops) { if (!d.at) { d.v[1] -= 9 * dt; d.p = V.mad(d.p, d.v, dt); if (d.p[1] < 0.05) { d.p[1] = 0; d.at = t; d.sv = -5; } } else { const m = Math.ceil(dt * 120), h = dt / m; for (let i = 0; i < m; i++) { d.sv += (-260 * d.sq - 9 * d.sv) * h; d.sq += d.sv * h; } } }
        };

        // ---------- ЛИЦО ПРИ ЭТОМ ----------
        // Чувства те же мышцы: к настроению подмешивается то, чем червь занят.
        B.mimic = (want, t) => {
            const to = (o, k) => { for (const q in o) want[q] += (o[q] - want[q]) * k; };
            for (const m of meals) {
                const w = where(t - m.at, B.PACE), { zone: z, u } = w;
                if (z === 'fly') to({ jaw: 0.95, tongue: 0.25, boL: 0.8, boR: 0.9, upL: 1.0, upR: 1.0, pup: 1.8, gx: 0, gy: -0.3, cross: 0.3, eaL: 0.9, eaR: 1.1 }, ease(0, 0.35, u));
                if (z === 'chew') to({ jaw: u < 0.12 ? 0.7 : 0.17 + 0.17 * sin(t * 15), jx: 0.05 * sin(t * 7.5), puff: 0.8, tongue: 0, upL: 0.5, upR: 0.5, loL: 0.5, loR: 0.5, smL: 0.6, smR: 0.7, biL: 0.3, biR: 0.3 }, 1);
                if (z === 'gullet') to({ jaw: 0, nod: -0.16, upL: 0.16, upR: 0.18, biL: 0.5, biR: 0.5, boL: 0.3, boR: 0.3 }, 1 - ease(0.35, 0.7, u));
                if (z === 'cook') to({ smL: 1.5, smR: 1.6, upL: 0.5, upR: 0.5, loL: 0.6, loR: 0.6 }, 0.8 * ease(0, 0.05, u) * (1 - ease(0.18, 0.3, u)));
                if (z === 'tail') to({ jaw: 0.06, smL: -0.9, smR: -0.9, biL: -1.2, biR: -1.2, boL: -0.6, boR: -0.5, upL: 0.22, upR: 0.26, loL: 0.8, loR: 0.8, flush: 1.1, puff: 0.5, wide: 0.5, eaL: -0.3, eaR: -0.2, nod: 0.26, tilt: 0.025 * sin(t * 30) }, ease(0, 0.25, u));
                if (z === 'out') to({ jaw: 0.16, smL: 1.5, smR: 1.5, biL: 0.7, biR: 0.7, boL: 0.8, boR: 0.9, upL: 0.14, upR: 0.14, flush: 0.5, nod: -0.10, eaL: 0.5, eaR: 0.7 }, ease(0, 0.2, u) * (1 - ease(1.5, 2.4, u)));
            }
            // Хвост приподнимается заранее: поднял — значит, сейчас.
            const lift = bites.tail.reduce((a, b) => max(a, ease(0.1, 0.6, b.u)), 0); for (let i = N - 7; i < N - 1; i++) sim.up[i] = 0.16 * lift;
        };

        // ---------- СЕТКА ----------
        // Свойства вершины: [вид, затенение, вдоль, еда под стенкой].
        // Виды: 0 кишка · .3 пищевод · .4 прямая · 1 желудок · 2 печень ·
        // 3 сердце · 4 сосуд-червь · 5 яблоко · 6 черенок · 7 куча.
        const walk = pts => { const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + V.len(V.sub(pts[i], pts[i - 1]))); return d; };
        function pipe(b, pts, base, kind, list, amp, wid, n, lines) {
            const at = walk(pts), L = at[at.length - 1], lump = at.map(x => { let w = 0; for (const q of list) w += q.k * bell(x - q.u * L, wid); return w; }), rad = at.map((x, i) => { let r = base(i / (pts.length - 1)); for (const q of list) r += q.k * (amp * bell(x - q.u * L, wid) - 0.30 * r * bell(x - q.u * L + wid * 1.9, wid * 0.8)); return max(0.012, r); });
            b.tube(pts, rad, n, u => [kind, 1, u * lines, clamp(lump[Math.round(u * (pts.length - 1))], 0, 1)]);
        }
        const beat = t => pow(max(0, sin(t * 5.2)), 6) + 0.6 * pow(max(0, sin(t * 5.2 - 0.9)), 8);
        B.buildMass = (b, t) => {
            const at = frame(ST), k = big();
            // Пищевод: от горла вниз и в обход сердца, у самой стенки: за сердцем
            // комок не было видно как раз там, где на него смотрят.
            const way = [inHead([0, -0.27, -0.16]), inHead([0, -0.25, -0.42]), ...[[0.4, 0, 0.04], [1.7, -0.02, 0.04], [3.0, -0.08, 0.02], [4.2, -0.22, -0.02], [5.3, -0.37, -0.10], [6.4, -0.38, -0.16]].map(q => seat(...q)), at(0.20, 0.42 * k, -0.02), at(0.075, 0.20 * k, 0)];
            pipe(b, spline(way, 52), u => 0.072 + 0.006 * sin(u * 40) + 0.02 * bell(u, 0.06), 0.3, bites.gullet, 0.135, 0.16, 10, 0.62);
            // Кишка.
            const g1 = BAG[6], gp = [at(g1[0] * k, g1[1] * k, g1[2]), gate()], rad = [0.045, 0.058], tint = [0, 0]; for (let i = 0; i < (G - 1) * 3 + 1; i++) { const q = min(G - 2, (i / 3) | 0), f = i / 3 - q, P = [-1, 0, 1, 2].map(o => gut[clamp(q + o, 0, G - 1)]); gp.push([0, 1, 2].map(j => cr(P[0].p[j], P[1].p[j], P[2].p[j], P[3].p[j], f))); rad.push((P[1].r + (P[2].r - P[1].r) * f) * (1.02 + 0.10 * sin(i * 0.5 - t * 2.4) + 0.05 * sin(i * 2.1)) * (0.42 + 0.58 * ease(0, 8, i))); let w = 0; for (const e of bites.gut) w += e.k * bell(i / 3 - e.u * (G - 1), 1.6); tint.push(clamp(w, 0, 1)); }
            b.tube(gp, rad, 10, u => [0, 1, u, tint[Math.round(u * (gp.length - 1))]]);
            // Прямая: через весь хвост, до самого кончика.
            const rp = []; for (let i = 0; i <= 26; i++) rp.push(seat(15.2 + (N - 15.5) * i / 26, 0, 0.02 * (1 - i / 26))); pipe(b, rp, u => 0.5 * B.axis(15.2 + (N - 15.5) * u, {}).r, 0.4, bites.tail, 0.085, 0.17, 8, 0.45);
            // Массовка: лёгкие по бокам сердца, печень лопастями за желудком,
            // селезёнка. Стоят у хребта и дышат; формы мягкие, лиц у них нет.
            const lobe = (s, u0, f0, U, F, W, lean, fn) => { const a = B.axis(s, {}), Z = V.cross(a.X, a.Y), c = V.add(a.c, V.add(V.mul(a.X, -u0), V.mul(a.Y, -f0))); b.sac(c, V.mul(a.X, -U), V.mul(a.Y, -F), V.mad(V.mul(Z, -W), a.X, -lean * W), [2, 1, 0, s * 0.37 % 1], fn, 16, 12); };
            const air = 1 + 0.045 * sin(t * 1.75); for (const o of [-1, 1]) lobe(5.5, o * 0.36, -0.02, 0.19 * air, 0.17 * air, 0.44, -o * 0.16, d => (1 - 0.20 * bell(d[2] + 0.15 + o * 0.15, 0.10)) * (1 + 0.12 * d[2] * -1));
            { const li = V.sub(LI.p, seat(LI.s, ...LI.at)), sway = V.dot(li, B.axis(LI.s, {}).X); lobe(7.25, -0.30 - sway, 0.0, 0.34, 0.17, 0.25, 0.3, d => 1 - 0.22 * bell(d[0] - 0.55, 0.16)); lobe(7.45, 0.12 - sway, -0.04, 0.36, 0.14, 0.20, -0.25, d => 1 - 0.30 * ease(0, 1, d[0]) * abs(d[2])); }
            lobe(8.7, 0.44, -0.10, 0.13, 0.12, 0.22, 0.2, null); pump(b, t, true);
        };
        B.buildCore = (b, t) => {
            const at = frame(ST), k = big(), stir = 0.07 + 0.10 * min(1, B.fill);
            // Желудок: волна бежит по нему к выходу, у полного — сильнее.
            const bag = spline(BAG, 26), s0 = b.nv; b.tube(bag.map(p => at(p[0] * k, p[1] * k, p[2])), bag.map((p, i) => { const u = i / 25; return p[3] * (1 + 0.66 * B.fill * sin(PI * min(1, u * 1.15 + 0.12))) * sqrt(1 - pow(1 - min(1, i / 4.2), 2) * 0.985) * (1 - stir * pow(max(0, sin(u * 10 - t * 2.3)), 3) * ease(0.16, 0.5, u)); }), 16, u => [1, min(1, B.fill), u, 0]);
            // Сколько внутри — видно сквозь стенку: уровень стоит по отвесу. Голодный —
            // на донышке один сок.
            const lo = at(0, -0.36 * k, 0)[1], hi = at(0, 0.40 * k, 0)[1], lv = lo + (hi - lo) * (0.22 + 0.56 * min(1, B.fill)) + 0.012 * sin(t * 3); for (let i = s0; i < b.nv; i++) b.v[i * 13 + 12] = clamp((lv - b.v[i * 13 + 1]) / 0.05 + 0.5, 0, 1);
            pump(b, t, false);
        };

        // ---------- СЕРДЦЕ НА СОСУДАХ ----------
        // Сосуды — те же черви: одним концом вросли в сердце, другим уходят за
        // хребет и в стенки, где кожа уже не просвечивает. На них оно и висит.
        // [узел сердца, откуда выходит, куда: s, x, y, толщина, чей цвет]
        const TIES = [
            [[-0.075, 0.455, 0.02], [-0.3, 1, 0], [1.6, 0.30, 0.20], 0.036, 0], [[0.015, 0.475, -0.01], [0, 1, -0.1], [1.0, -0.06, 0.30], 0.032, 2], [[0.10, 0.455, -0.04], [0.4, 1, -0.1], [2.4, -0.46, 0.24], 0.034, 0],
            [[0.125, 0.14, -0.14], [0, -1, -0.3], [9.0, -0.14, 0.34], 0.054, 0], [[0.205, 0.285, -0.03], [1, 0.2, -0.2], [4.4, -0.60, 0.26], 0.046, 3], [[-0.215, 0.245, -0.06], [-1, 0.1, -0.1], [4.8, 0.62, 0.26], 0.044, 3],
            [[-0.15, 0.37, 0], [0, 1, 0], [2.2, 0.14, 0.34], 0.048, 1], [[-0.165, -0.09, -0.085], [-0.1, -1, -0.1], [7.4, 0.20, 0.12], 0.048, 1],
            [[0.155, -0.235, 0.02], [0.5, -1, 0], [7.5, -0.72, 0.24], 0.029, 4], [[-0.17, 0.02, 0.0], [-1, -0.3, 0], [6.5, 0.66, 0.26], 0.031, 2]];
        // Черви-сосуды: извиваются серединой, кольцами гонят кровь прочь.
        const WORM = (b, t, deep) => (P, r, fam, id, rings, tail) => { const m = P.length; b.tube(P, P.map((_, i) => { const u = i / (m - 1); return r * (1 + 0.13 * sin(u * rings * 2 * PI) + 0.22 * bell(u - ((t * 0.83 + id * 0.13) % 1) * 1.3 + 0.1, 0.09) + 0.16 * bell(u - 0.27, 0.05)) * (tail ? sqrt(max(0.02, 1 - pow(u, 6))) : 1); }), 8, u => [deep ? 3.8 : 4, tail === 2 ? 1 - ease(0.62, 0.98, u) : 1, u * rings, fam]); };
        function pump(b, t, deep) {
            // deep — те два, что уходят вниз за печень: рисуются с массовкой, иначе
            // поверх неё торчали обрубками.
            const M = bake(), bt = beat(t), ba = beat(t + 0.17), to = frame(HE); B.beat = bt; HE.r = 0.24 + 0.028 * (1 - bt);
            // Удар: желудочки сжимаются к своей оси и подкручиваются, предсердия
            // — чуть раньше, сосуды в ответ раздаёт.
            const SC = 1.30, move = (u, w, f) => { const v = ease(0.13, 0.02, w), a = ease(0.05, 0.12, w) * (1 - ease(0.19, 0.24, w)), cu = 0.07 - 0.25 * (w - 0.05), k = 1.05 - 0.15 * bt * v - 0.10 * ba * a, tw = 0.16 * bt * v, du = (u - cu) * k, df = f * k, c = cos(tw), s = sin(tw); return to((cu + du * c - df * s) * SC, (w + 0.035 * bt * v * ease(0, -0.25, w)) * SC, (du * s + df * c) * SC); };
            const worm = WORM(b, t, deep), a = B.axis(HE.s, {}), Z = V.cross(a.X, a.Y);
            if (!deep) { const s0 = b.nv, v = M.v, n = v.length / 13; for (let i = 0; i < n; i++) { const o = i * 13, x = v[o + 3], y = v[o + 4], z = v[o + 5], part = v[o + 9], id = v[o + 11], puls = id > 0.5 ? 0.007 * bt * part : 0; b.put(move(v[o] + x * puls, v[o + 1] + y * puls, v[o + 2] + z * puls), [-a.X[0] * x - Z[0] * y - a.Y[0] * z, -a.X[1] * x - Z[1] * y - a.Y[1] * z, -a.X[2] * x - Z[2] * y - a.Y[2] * z], [v[o], v[o + 1], v[o + 2]], [3, v[o + 10], part, id]); }
            for (let i = 0; i < M.i.length; i++) b.i[b.ni++] = M.i[i] + s0; }
            TIES.forEach(([from, dir, end, r, fam], id) => { if ((end[0] > 7 && end[2] > 0.1 && r > 0.04) !== deep) return;
                const p0 = move(...from), d = V.norm(V.sub(move(from[0] + dir[0] * 0.05, from[1] + dir[1] * 0.05, from[2] + dir[2] * 0.05), p0)), p3 = seat(...end), L = V.len(V.sub(p3, p0)), e = B.axis(end[0], {}), p1 = V.mad(p0, d, L * 0.42), p2 = V.mad(V.mad(p3, e.Y, -L * 0.16), e.X, -Math.sign(end[1] || 1) * L * 0.10), side = V.norm(V.cross(d, a.Y)), n = 9 + Math.round(L * 12), P = [];
                for (let i = 0; i <= n; i++) { const u = i / n, q = 1 - u, c = V.add(V.add(V.mul(p0, q * q * q), V.mul(p1, 3 * q * q * u)), V.add(V.mul(p2, 3 * q * u * u), V.mul(p3, u * u * u))), w = sin(PI * u); P.push(V.mad(V.mad(c, side, w * 0.045 * sin(u * 7 - t * 1.5 + id * 2.1)), a.Y, w * 0.025 * sin(u * 6 + t * 1.1 + id))); }
                worm(P, r, fam, id, Math.round(L / r / 1.9), 2);
            });
            if (!deep) M.worms.forEach((P, id) => worm(spline(P, 20).map((p, i) => move(p[0] + 0.006 * sin(i * 0.8 - t * 2 + id), p[1], p[2])), 0.0125, id === 1 ? 4 : 2, id + 3, 13, true));
        }

        // ---------- СНАРУЖИ ----------
        // Яблоко, пока летит и жуётся, и то, что от него осталось.
        B.buildFood = b => {
            const h = sim.head;
            for (const m of meals) {
                const w = m.w || where(clock - m.at, B.PACE); if (w.zone !== 'fly' && w.zone !== 'chew') continue;
                const u = w.zone === 'fly' ? w.u : 1, q = 1 - u, p = V.add(V.add(V.mul(inHead([3.4 * m.side, -1.1, 2.0]), q * q), V.mul(inHead([0.9 * m.side, 0.45, 2.1]), 2 * q * u)), V.mul(inHead([0, -0.34, 0.66]), u * u)), k = m.size * (w.zone === 'fly' ? min(1, u * 4) : 1 - 0.75 * ease(0.1, 0.9, w.u)), sp = (1 - u) * 5 * m.side, c = cos(sp), s = sin(sp), X = V.add(V.mul(h.X, c), V.mul(h.Y, s)), Y = V.add(V.mul(h.Y, c), V.mul(h.X, -s)), r = 0.17 * k;
                if (w.zone === 'chew' && w.u > 0.85) continue; b.sac(w.zone === 'chew' ? inHead([0, -0.34 + 0.10 * w.u, 0.66 - 0.33 * w.u]) : p, V.mul(X, r), V.mul(h.Z, r), V.mul(Y, r * 0.94), [5, 1, 0, 0], d => 1 - 0.34 * exp(-(d[0] * d[0] + d[1] * d[1]) * 9) * (d[2] > 0 ? 1 : 0.5) + 0.05 * d[2], 18, 14);
                if (w.zone === 'fly') b.tube([0, 1, 2, 3].map(i => V.mad(V.mad(p, Y, r * (0.55 + i * 0.22)), X, r * 0.05 * i * i)), [0.10, 0.08, 0.08, 0.10].map(q => q * r), 6, () => [6, 1, 0, 0]);
            }
            for (const d of drops) {
                const k = d.k * 1.15; if (!d.at) { b.sac(d.p, [0.12 * k, 0, 0], [0, 0, 0.12 * k], [0, 0.15 * k, 0], [7, 1, 0, 0], null, 12, 8); continue; }
                // Куча витком: сплющилась об пол и отпружинила.
                const fl = clamp(1 + d.sq, 0.45, 1.5), wd = 1 / sqrt(fl), P = [], R = [], n = 40; for (let i = 0; i <= n; i++) { const q = i / n, an = d.yaw + q * 2.9 * 2 * PI, e = pow(1 - q, 0.8), rr = 0.155 * e * k * wd; P.push([d.p[0] + cos(an) * rr, (0.055 + 0.25 * pow(q, 1.15)) * k * fl, d.p[2] + sin(an) * rr]); R.push((0.078 * (1 - 0.72 * pow(q, 1.4)) * (i < 2 ? 0.35 + i * 0.4 : 1) * (i === n ? 0.15 : 1)) * k * wd); } b.tube(P, R, 9, u => [7, 1, u, 0]);
            }
        };
    }
    return { attach, where, PACE, heart };
})();
if (typeof window !== 'undefined') window.Worm3DGuts = Worm3DGuts;
