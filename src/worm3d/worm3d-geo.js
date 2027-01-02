// ================= 3D-ЧЕРВЬ: ФОРМА =================
// Опыт: тот же свиночервь, но настоящей моделью, которую можно обойти кругом
// (src/worm3d/, открывается из 🐞 → «3D-червь»). Игра про него не знает.
//
// Здесь только форма и ни слова о WebGL. Размеры сняты с рисованного червя
// (анфас, снимок 6×): единица = полголовы, начало координат — центр головы,
// +z — куда он смотрит, +y — вверх.
//
// ---------- ПОЧЕМУ БЕЗ БЛЕНДЕРА ----------
// Тело — цепочка шаров, слитых гладким объединением: ровно так оно задумано
// и в рисованном черве (worm-hull.js). Такую форму дешевле СЧИТАТЬ, чем
// хранить: дыхание, изгиб и раздутый живот — это сдвиг шаров, а не риг с
// весами. Обтяжку считает видеокарта (worm3d-gl.js), здесь — только шары.
//
// ---------- ЧЕРТЫ ЛИЦА — МАЗКИ, А НЕ ГЕОМЕТРИЯ ----------
// Рот, брови, ресницы, складки — ломаные ПО ПОВЕРХНОСТИ с толщиной в каждой
// точке. На экране мазок всегда повёрнут к зрителю и сужается к концам, как
// след пера. Вылепленный рот давал бы тень и читался бы пластилином.

const Worm3DGeo = (() => {
    const V = {
        add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
        sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
        dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
        cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        len: a => Math.hypot(a[0], a[1], a[2]),
        norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
        mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    };
    const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
    const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    // ---------- ТЕЛО: ШАРЫ ЦЕПОЧКИ ----------
    // x, y, z, радиус, ступень рампы мяса (1 = flesh300 … 4 = flesh900),
    // мягкость стыка со следующим. Ступень растёт к хвосту: голова светлая,
    // хвост сливовый — как на рисунке.
    const FLOOR = -3.2;
    const onFloor = (x, z, r, c, k) => [x, FLOOR + r * 0.97, z, r, c, k];
    const BALLS = [
        [0.00, -0.70, -0.16, 0.33, 1.15, 0.10],   // 0 шея в голове
        [0.00, -1.30, -0.12, 0.415, 1.25, 0.10],  // 1 шея
        [-0.12, -1.93, -0.16, 0.50, 1.65, 0.11],  // 2 загривок
        onFloor(-0.26, -0.18, 0.64, 2.0, 0.12),   // 3 живот
        onFloor(-1.14, -0.52, 0.53, 2.75, 0.12),  // 4
        onFloor(-1.79, -0.86, 0.41, 3.05, 0.12),  // 5
        onFloor(-2.24, -1.16, 0.30, 3.45, 0.16),  // 6 хвост — конусом
        onFloor(-2.55, -1.40, 0.235, 3.6, 0.20),
        onFloor(-2.83, -1.64, 0.17, 3.75, 0.20),
        onFloor(-3.07, -1.86, 0.105, 3.9, 0.20)
    ];
    const NB = BALLS.length, RINGS = 150, CAP = 9, SIDES = 44;

    const catmull = (p0, p1, p2, p3, t) => {
        const t2 = t * t, t3 = t2 * t, o = [];
        for (let i = 0; i < 3; i++) o.push(0.5 * (2 * p1[i] + (p2[i] - p0[i]) * t
            + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (3 * p1[i] - p0[i] - 3 * p2[i] + p3[i]) * t3));
        return o;
    };
    const spineAt = (balls, s) => {
        const i = Math.max(0, Math.min(NB - 2, Math.floor(s))), t = s - i;
        const g = j => balls[Math.max(0, Math.min(NB - 1, j))];
        return catmull(g(i - 1), g(i), g(i + 1), g(i + 2), t);
    };

    // Кольца ставятся по длине позвоночника, а не по номеру шара: иначе на
    // коротких звеньях хвоста сетка густая, а на животе — гранёная.
    const RING_S = (() => {
        const N = 900, acc = [0]; let p = spineAt(BALLS, 0);
        for (let i = 1; i <= N; i++) { const q = spineAt(BALLS, i / N * (NB - 1)); acc.push(acc[i - 1] + V.len(V.sub(q, p))); p = q; }
        const out = []; let j = 0;
        for (let i = 0; i < RINGS; i++) {
            const want = acc[N] * i / (RINGS - 1);
            while (j < N && acc[j + 1] < want) j++;
            const f = j >= N ? 0 : (want - acc[j]) / (acc[j + 1] - acc[j] || 1);
            out.push(Math.min(NB - 1, (j + f) / N * (NB - 1)));
        }
        return out;
    })();
    // Номер кольца для места на теле s (в номерах шаров) — для мазков.
    const ringOf = s => {
        let i = 0; while (i < RINGS - 2 && RING_S[i + 1] < s) i++;
        return i + (s - RING_S[i]) / (RING_S[i + 1] - RING_S[i]);
    };

    // Рамки колец: центр, ось вбок (X), ось к спине (Y), касательная. Ось
    // переносится вдоль позвоночника без кручения, от хвоста к шее: на полу
    // спина сверху, у поднятого тела — сзади, как у змеи в стойке.
    function rings(balls, out) {
        const n = RINGS + CAP;
        const R = [], C = [], T = [];
        for (let i = 0; i < RINGS; i++) R.push(spineAt(balls, RING_S[i]));
        // Ось сгиба срезает угол: кожу всё равно ищет луч, а по крутой оси
        // соседние кольца на вогнутой стороне перехлёстывались бы клином.
        for (let i = 0; i < RINGS; i++) {
            const w = Math.min(15, i, RINGS - 1 - i); let c = [0, 0, 0];
            for (let k = -w; k <= w; k++) c = V.add(c, R[i + k]);
            C.push(V.mul(c, 1 / (2 * w + 1)));
        }
        for (let i = 0; i < RINGS; i++) T.push(V.norm(V.sub(C[Math.min(RINGS - 1, i + 1)], C[Math.max(0, i - 1)])));
        let Y = [0, 1, 0];
        const put = (i, row, v, w) => { const o = (row * n + i) * 4; out[o] = v[0]; out[o + 1] = v[1]; out[o + 2] = v[2]; out[o + 3] = w; };
        for (let i = RINGS - 1; i >= 0; i--) {
            Y = V.norm(V.sub(Y, V.mul(T[i], V.dot(Y, T[i]))));
            const X = V.cross(Y, T[i]);
            put(i, 0, C[i], RING_S[i]); put(i, 1, X, 1); put(i, 2, Y, 0); put(i, 3, T[i], 0);
            if (i === RINGS - 1) for (let c = 1; c <= CAP; c++) {
                // Кончик хвоста: те же лучи, но отклонённые к оси — купол.
                const a = c / CAP * Math.PI / 2, k = RINGS - 1 + c;
                put(k, 0, C[i], RING_S[i]); put(k, 1, X, Math.cos(a)); put(k, 2, Y, Math.sin(a)); put(k, 3, T[i], 0);
            }
        }
        return out;
    }

    function bodyMesh() {
        const pos = [], idx = [], n = RINGS + CAP;
        for (let i = 0; i < n; i++) for (let j = 0; j <= SIDES; j++) pos.push(i, j / SIDES * Math.PI * 2, 0);
        const W = SIDES + 1;
        for (let i = 0; i < n - 1; i++) for (let j = 0; j < SIDES; j++) {
            const a = i * W + j; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W);
        }
        return { pos: new Float32Array(pos), idx: new Uint16Array(idx) };
    }

    // ---------- ГОЛОВА: ПОЛЕ РАССТОЯНИЙ ----------
    // Анфас повторяет рисованный контур, профиль придуман заново: на рисунке
    // его нет (голова там доворачивается только на 40°). Лоб скатывается к
    // пятачку с прогибом — это и делает силуэт свиньёй, а не мышью.
    const ell = (p, c, r) => {
        const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
        const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]);
        const k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2])) || 1e-6;
        return k0 * (k0 - 1) / k1;
    };
    function headSdf(p, soft) {
        const k = 0.3 + (soft || 0);
        let d = ell(p, [0, 0.17, -0.10], [0.80, 0.79, 0.84]);                 // череп
        d = smin(d, ell(p, [0, -0.19, -0.02], [0.95, 0.60, 0.80]), k);        // скулы
        d = smin(d, ell(p, [0, -0.62, 0.10], [0.56, 0.34, 0.62]), k * 0.9);   // подбородок
        // Рыло: конус вперёд и чуть вниз, заметно шире, чем выше.
        const t = Math.max(0, Math.min(1, (p[2] - 0.30) / 0.95));
        const cy = -0.27 - 0.06 * t, rx = 0.52 - 0.15 * t, ry = 0.42 - 0.14 * t;
        const q = Math.hypot(p[0] / rx, (p[1] - cy) / ry);
        const cone = Math.max((q - 1) * Math.min(rx, ry), p[2] - 1.22, 0.25 - p[2]);
        d = smin(d, cone, k * 1.15);
        // Надбровье: валик, под которым сидят глаза.
        d = smin(d, ell(p, [0.37, 0.50, 0.42], [0.28, 0.12, 0.23]), 0.25);
        d = smin(d, ell(p, [-0.37, 0.50, 0.42], [0.28, 0.12, 0.23]), 0.25);
        return d;
    }
    const grad = (p, soft) => {
        const e = 0.004, f = (x, y, z) => headSdf([p[0] + x, p[1] + y, p[2] + z], soft);
        return V.norm([f(e, 0, 0) - f(-e, 0, 0), f(0, e, 0) - f(0, -e, 0), f(0, 0, e) - f(0, 0, -e)]);
    };
    const CORE = [0, -0.16, 0.12];
    // Форма звёздчатая: луч из сердцевины протыкает кожу ровно один раз.
    const castFrom = (o, dir, sdf) => {
        let a = 0.05, b = 2.4; sdf = sdf || headSdf;
        for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (sdf(V.add(o, V.mul(dir, m))) < 0) a = m; else b = m; }
        return V.add(o, V.mul(dir, a));
    };
    // Череп под кожей: глазницы — вычтенные шары, челюсть — отдельной массой.
    function skullSdf(p) {
        let d = ell(p, [0, 0.16, -0.12], [0.71, 0.69, 0.74]);
        d = smin(d, ell(p, [0, -0.12, 0.10], [0.76, 0.24, 0.52]), 0.16);
        const t = Math.max(0, Math.min(1, (p[2] - 0.3) / 0.85)), cy = -0.25 - 0.05 * t, rx = 0.36 - 0.13 * t, ry = 0.25 - 0.09 * t;
        d = smin(d, Math.max((Math.hypot(p[0] / rx, (p[1] - cy) / ry) - 1) * ry, p[2] - 1.14, 0.2 - p[2]), 0.14);
        d = smin(d, ell(p, [0, -0.60, 0.24], [0.44, 0.17, 0.66]), 0.06);
        for (const e of [-1, 1]) {
            const s = 0.235 - Math.hypot(p[0] - 0.47 * e, p[1] - 0.32, p[2] - 0.60);
            d = -smin(-d, -s, 0.06);
        }
        return d;
    }
    // Точка кожи перед лицом над (x, y) листа: так мазки снимаются с анфаса.
    const faceAt = (x, y) => {
        let a = -0.2, b = 1.6;
        for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (headSdf([x, y, m]) < 0) a = m; else b = m; }
        return [x, y, a];
    };

    function icosphere(level) {
        const t = (1 + Math.sqrt(5)) / 2;
        let P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.norm);
        let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
        for (let l = 0; l < level; l++) {
            const memo = new Map(), G = [];
            const mid = (a, b) => {
                const k = a < b ? a * 65536 + b : b * 65536 + a;
                if (!memo.has(k)) { memo.set(k, P.length); P.push(V.norm(V.add(P[a], P[b]))); }
                return memo.get(k);
            };
            F.forEach(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); G.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); });
            F = G;
        }
        return { P, F };
    }

    // Сборщик вершин: позиция, нормаль, нормаль ДЛЯ СВЕТА, четыре числа под
    // краску. Отдельная нормаль для света — главный приём Guilty Gear Xrd:
    // тень на лице обязана быть одним чистым пятном, а честная нормаль
    // рвёт её на каждом бугорке. Поэтому светотень считается по более
    // гладкой голове, чем та, что нарисована.
    const mesh = () => ({ pos: [], n: [], sn: [], a: [], idx: [] });
    const pack = m => ({
        pos: new Float32Array(m.pos), n: new Float32Array(m.n), sn: new Float32Array(m.sn),
        a: new Float32Array(m.a), idx: new Uint16Array(m.idx)
    });

    function headMesh() {
        const { P, F } = icosphere(5), m = mesh();
        P.forEach(d => {
            // Лучи сгущены к рылу: оно вытянуто вдоль них и иначе гранёное.
            const w = smooth(0.2, 1, d[2]), dir = V.norm([d[0] * (1 - 0.35 * w), d[1] * (1 - 0.35 * w), d[2]]);
            const p = castFrom(CORE, dir), n = grad(p), s = V.norm(V.add(V.mul(grad(p, 0.45), 1.1), V.mul(V.norm(V.sub(p, [0, 0, 0])), 0.9)));
            m.pos.push(...p); m.n.push(...n); m.sn.push(...s); m.a.push(0, 0, 0, 0);
        });
        F.forEach(f => m.idx.push(...f));
        return pack(m);
    }

    function skullMesh() {
        const { P, F } = icosphere(5), m = mesh();
        P.forEach(d => {
            const w = smooth(0.2, 1, d[2]), p = castFrom(CORE, V.norm([d[0] * (1 - 0.35 * w), d[1] * (1 - 0.35 * w), d[2]]), skullSdf);
            m.pos.push(...p); m.a.push(0, 0, 0, 0);
        });
        F.forEach(f => m.idx.push(...f)); normals(m);
        return pack(m);
    }

    // Круглая доска: верх, фаска, бок. a.xyz — нормаль в покое (где верх).
    function discMesh(R, h) {
        const m = mesh(), N = 96, prof = [[0, 0, 0, 1], [R - 0.05, 0, 0, 1], [R - 0.05, 0, 0.7, 0.7], [R, -0.05, 0.7, 0.7], [R, -0.05, 1, 0], [R, -h, 1, 0], [R, -h, 0, -1], [0, -h, 0, -1]];
        prof.forEach(([r, y, nr, ny]) => { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, n = [Math.cos(a) * nr, ny, Math.sin(a) * nr]; m.pos.push(Math.cos(a) * r, y, Math.sin(a) * r); m.n.push(...n); m.sn.push(...n); m.a.push(...n, 0); } });
        for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + N + 1; m.idx.push(a, a + 1, b, a + 1, b + 1, b); }
        return pack(m);
    }

    // ---------- УХО: ЧАША ИЗ ЛИСТА ----------
    // Контур снят с рисунка (правое ухо анфас, в единицах головы).
    const EAR = [[0.646, 0.69], [0.79, 0.94], [1.0, 1.125], [1.25, 1.217], [1.48, 1.167], [1.64, 1.03], [1.62, 0.79],
        [1.54, 0.56], [1.417, 0.333], [1.23, 0.167], [1.0, 0.083], [0.70, 0.10], [0.50, 0.25], [0.50, 0.50]];
    const EAR_PIVOT = [0.66, 0.42], EAR_MID = [1.10, 0.62];
    const earRim = t => {
        t = (t % 1 + 1) % 1 * EAR.length;
        const k = Math.floor(t), g = j => { const e = EAR[(j + EAR.length * 2) % EAR.length]; return [e[0], e[1], 0]; };
        return catmull(g(k - 1), g(k), g(k + 1), g(k + 2), t - k);
    };
    // Точка уха: t — место по краю, rho — от середины к краю, face ±1.
    function earAt(side, t, rho, face) {
        const q = earRim(t), x = EAR_MID[0] + (q[0] - EAR_MID[0]) * rho - EAR_PIVOT[0], y = EAR_MID[1] + (q[1] - EAR_MID[1]) * rho - EAR_PIVOT[1];
        const cup = -0.20 * (1 - rho * rho), bend = -0.20 * Math.pow(Math.max(0, x - 0.3), 2), th = 0.055 * Math.sqrt(Math.max(0, 1 - Math.pow(rho, 5)));
        return [x * side, y, cup + bend + th * face - (face < 0 ? 0.03 * (1 - rho) : 0)];
    }
    function earMesh(side) {
        const m = mesh(), N = 72, R = 12;
        // Профиль толщины: лицевая сторона от центра к краю, дальше спинка
        // обратно. Край скруглён — по нему пойдёт линия контура.
        const prof = [];
        for (let i = 0; i <= R; i++) { const f = i / R; prof.push([Math.sin(f * Math.PI / 2), 1]); }
        for (let i = R - 1; i >= 0; i--) { const f = i / R; prof.push([Math.sin(f * Math.PI / 2), -1]); }
        prof.forEach(([rho, face]) => { for (let i = 0; i < N; i++) { const p = earAt(side, i / N, rho, face); m.pos.push(...p); m.a.push(p[0] * side, p[1], rho, face); } });
        const rows = prof.length;
        for (let r = 0; r < rows - 1; r++) for (let i = 0; i < N; i++) {
            const a = r * N + i, b = r * N + (i + 1) % N, c = a + N, d = b + N;
            if (side < 0) m.idx.push(a, c, b, b, c, d); else m.idx.push(a, b, c, b, d, c);
        }
        normals(m);
        return pack(m);
    }

    // Нормали по сетке, со сшивкой совпавших вершин.
    function normals(m) {
        const n = m.pos.length / 3, acc = new Map(), key = i => m.pos.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 2e3)).join();
        for (let i = 0; i < m.idx.length; i += 3) {
            const t = [0, 1, 2].map(j => m.idx[i + j]), p = t.map(k => m.pos.slice(k * 3, k * 3 + 3));
            const f = V.cross(V.sub(p[1], p[0]), V.sub(p[2], p[0]));
            t.forEach(k => { const h = key(k), o = acc.get(h); acc.set(h, o ? V.add(o, f) : f); });
        }
        for (let i = 0; i < n; i++) { const v = V.norm(acc.get(key(i)) || [0, 0, 1]); m.n.push(...v); m.sn.push(...v); }
    }

    // Сплюснутый шар — глаз и пятачок. a = координаты на единичном шаре:
    // по ним шейдер рисует радужку и ноздри.
    function puck(rx, ry, rz, pow) {
        const { P, F } = icosphere(4), m = mesh();
        P.forEach(d => {
            // pow < 1 превращает шар в «шайбу»: плоский пятак со скруглением.
            const h = Math.hypot(d[0], d[1]), k = Math.pow(h, pow) / (h || 1);
            const x = d[0] * k, y = d[1] * k, z = Math.sign(d[2]) * Math.pow(Math.abs(d[2]), pow);
            m.pos.push(x * rx, y * ry, z * rz); m.a.push(x, y, d[2], 0);
        });
        F.forEach(f => m.idx.push(...f));
        normals(m);
        return pack(m);
    }

    const EYE = { x: 0.50, y: 0.33, r: [0.19, 0.178, 0.105] };
    const eyeFrame = side => {
        const p = faceAt(EYE.x * side, EYE.y), n = V.norm(V.add(grad(p, 0.3), [0, 0.02, 0.9]));
        const X = V.norm(V.cross([0, 1, 0], n)), Y = V.cross(n, X), o = V.add(p, V.mul(n, -0.005));
        return { o, X, Y, n, m: [...X, 0, ...Y, 0, ...n, 0, ...o, 1] };
    };
    const SNOUT = { o: [0, -0.345, 1.25], r: [0.355, 0.262, 0.10], tilt: -0.10 };
    const snoutMat = () => {
        const c = Math.cos(SNOUT.tilt), s = Math.sin(SNOUT.tilt);
        return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, ...SNOUT.o, 1];
    };

    // ---------- МАЗКИ ----------
    // { p: точки, w: толщина в точке, c: имя краски, n: нормали | free: дыбом }
    const PEN = (n, w, a, b) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return w * Math.pow(Math.min(1, u / (a || 0.001)), 0.6) * Math.pow(Math.min(1, (1 - u) / (b || 0.001)), 0.6); });
    function headStrokes() {
        const out = [], skin = (pts, w, c, lift) => out.push({ p: pts.map(q => { const f = faceAt(q[0], q[1]); return lift ? V.add(f, V.mul(grad(f), lift)) : f; }), n: pts.map(q => grad(faceAt(q[0], q[1]))), w, c });
        const line = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
        skin(line(23, u => { const x = (u - 0.5) * 0.80; return [x, -0.645 - 0.085 * (1 - Math.pow(x / 0.40, 2))]; }), PEN(23, 0.027, 0.14, 0.14), 'ink');
        skin(line(17, u => { const x = (u - 0.5) * 0.70; return [x, -0.865 - 0.035 * (1 - Math.pow(x / 0.35, 2))]; }), PEN(17, 0.014, 0.35, 0.35), 'soft');
        [-1, 1].forEach(e => {
            const ex = EYE.x, ey = EYE.y;
            skin(line(15, u => [e * (0.215 + u * 0.40), 0.615 + 0.105 * Math.sin(Math.PI * Math.pow(u, 0.75)) - 0.01 * u]), line(15, u => 0.037 * Math.pow(Math.min(1, u / 0.08 + 0.25), 0.5) * Math.pow(1 - u, 0.55)), 'brow');
            // Складка верхнего века и ресницы от неё.
            const lid = a => [e * (ex + Math.cos(a) * 0.232), ey + 0.035 + Math.sin(a) * 0.195];
            skin(line(15, u => lid(0.25 + u * 2.6)), PEN(15, 0.011, 0.3, 0.3), 'brow');
            [0.42, 0.95, 1.45, 1.95, 2.5].forEach((a, i) => {
                const q = lid(a), f = faceAt(q[0], q[1]), n = grad(f), d = V.norm(V.add([e * Math.cos(a) * 0.9, Math.sin(a), 0], V.mul(n, 0.55)));
                out.push({ p: [0, 0.5, 1].map(u => V.add(f, V.add(V.mul(d, u * (0.085 + (i % 2) * 0.015)), [0, u * u * 0.02, 0]))), w: [0.011, 0.009, 0.003], c: 'ink', free: 1 });
            });
            [[0.27, 0.10], [0.345, 0.135], [0.43, 0.115]].forEach(([x, h], i) => {
                const f = faceAt(e * x, 0.70), n = grad(f);
                out.push({ p: [0, 0.5, 1].map(u => V.add(f, V.add(V.mul(n, 0.04 * u), [e * (i - 0.6) * 0.03 * u, h * u, 0]))), w: [0.011, 0.009, 0.003], c: 'ink', free: 1 });
            });
            // Гусиные лапки и впалая щека — короткой штриховкой.
            [[0.035, 0.11], [-0.03, 0.10]].forEach(([y, l]) => skin(line(6, u => [e * (ex + 0.21 + u * l * 0.55), ey - 0.03 + y + u * l * 0.45 * Math.sign(y)]), PEN(6, 0.008, 0.2, 0.9), 'soft'));
            [0, 1, 2, 3].forEach(i => skin(line(8, u => [e * (0.60 + i * 0.045 - u * 0.02), -0.06 - i * 0.02 - u * (0.34 - Math.abs(i - 1.5) * 0.07)]), PEN(8, 0.0095, 0.5, 0.8), 'soft'));
        });
        // Щетина на темени и затылке: редкая, пучками по три.
        [[0.10, 0.96, -0.2], [-0.24, 0.90, -0.1], [0.22, 0.75, -0.62], [-0.12, 0.62, -0.78], [0.05, 0.2, -1], [-0.3, 0.3, -0.9], [0.34, 0.05, -0.95]].forEach((d, j) => [-1, 0, 1].forEach(k => {
            const dir = V.norm([d[0] + k * 0.05, d[1] + Math.abs(k) * 0.02, d[2] + k * 0.03]), f = castFrom(CORE, dir), n = grad(f);
            out.push({ p: [0, 0.5, 1].map(u => V.add(f, V.add(V.mul(n, 0.11 * u), [k * 0.035 * u, 0.02 * u, -0.05 * u * u]))), w: [0.010, 0.008, 0.002], c: 'ink', free: 1 });
        }));
        return out;
    }
    function earStrokes(side) {
        const out = [], path = (a, b, w) => { const n = 9, p = Array.from({ length: n }, (_, i) => V.add(V.mix(a, b, i / (n - 1)), [0, Math.sin(i / (n - 1) * Math.PI) * 0.02, 0.008 - 0.03 * Math.sin(i / (n - 1) * Math.PI)])); out.push({ p, n: p.map(() => [0, 0, 1]), w: PEN(n, w, 0.15, 0.95), c: 'soft' }); };
        path(earAt(side, 0.80, 0.55, 1), earAt(side, 0.36, 0.50, 1), 0.012);
        path(earAt(side, 0.83, 0.30, 1), earAt(side, 0.47, 0.34, 1), 0.009);
        path(earAt(side, 0.78, 0.16, 1), earAt(side, 0.27, 0.42, 1), 0.008);
        return out;
    }
    // Мазки тела — в координатах кожи (кольцо, угол, подъём): куда бы ни
    // ушло тело, они поедут с ним.
    function bodyStrokes() {
        const out = [], R = s => Math.max(0, Math.min(RINGS - 1.01, ringOf(s)));
        // Щетина вдоль хребта и редкая по бокам.
        for (let i = 0; i < 26; i++) {
            const s = 0.95 + i * 0.235, th = Math.PI / 2 + Math.sin(i * 7.3) * (0.45 + 0.5 * (i % 3 === 0)), h = 0.075 + 0.03 * Math.sin(i * 3.1);
            out.push({ p: [0, 0.5, 1].map(u => [R(s + u * 0.07), th + u * 0.05 * Math.sin(i * 5), u * h]), w: [0.0095, 0.007, 0.002], c: 'ink', free: 1 });
        }
        // Складки кожи на брюхе и сгибах — дугой поперёк, пером.
        [[2.42, -0.9, 1.0], [2.50, -2.3, 0.7], [1.52, -1.2, 1.1], [1.47, -2.6, 0.6], [3.52, -0.4, 0.7], [3.47, -2.9, 0.6], [4.5, 0.4, 0.7], [4.5, 2.3, 0.6], [5.5, 1.2, 0.8]].forEach(([s, a, l]) =>
            out.push({ p: Array.from({ length: 13 }, (_, i) => [R(s + 0.03 * Math.sin(i / 12 * Math.PI)), a + (i / 12 - 0.5) * l, 0.004]), w: PEN(13, 0.012, 0.5, 0.5), c: 'soft' }));
        return out;
    }

    return {
        headStrokes, earStrokes, bodyStrokes, skullMesh, discMesh,
        V, BALLS, NB, RINGS, CAP, FLOOR, RING_S, ringOf, rings, spineAt, smooth,
        bodyMesh, headMesh, earMesh, puck, grad, faceAt, castFrom, CORE, headSdf,
        EYE, eyeFrame, SNOUT, snoutMat, EAR_PIVOT
    };
})();
if (typeof window !== 'undefined') window.Worm3DGeo = Worm3DGeo;
