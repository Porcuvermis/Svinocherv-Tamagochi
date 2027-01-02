// ================= 3D-ЧЕРВЬ: ГОЛОВА =================
// Свиная и настоящая: длинное рыло в поперечных кольцах (те же кольца, что у
// червя), маленькие глаза глубоко в складках, острые уши. Шеи нет — затылок
// той же ширины, что тело, и по нему уже идут черви (worm3d-kin.js).
//
// НЕ ДЕЛАТЬ (игрок отверг): клыки кабана, глаза навыкате, щётки бровей — с
// ними вышел «бык из бара»; мрак, вылепленный навсегда, — сквозь него не видно
// ни одной эмоции.
//
// Вылеплена она как глина: череп, щёки, рыло, губы, нижняя челюсть —
// объёмы, которые сливаются друг с другом (поле расстояний), и с этого
// «куска» один раз, при сборке, снимается сетка.
//
// ---------- ПОЧЕМУ РОТ ВЫЛЕПЛЕН ОТКРЫТЫМ ----------
// Лепится голова с отвисшей челюстью (OPEN). Закрытый рот сетка не поняла бы:
// губы срослись бы в одну поверхность. А открытый честно даёт две губы, нёбо
// и дно пасти, и закрывает его уже мимика — поворотом челюсти.
//
// Мимика — НЕ набор готовых лиц. Каждое выражение тянет за одни и те же
// «мышцы» (челюсть, уголки рта, губа, брови, веки), поэтому любое переходит
// в любое и смешивается с морганием, тряской и жеванием.

const Worm3DHead = (() => {
    const { V, clamp, ease } = Worm3DSim;
    const OPEN = 0.34, HINGE = [0, -0.12, 0.02];
    // Пятак: середина, наклон, ноздря [вбок, вверх, полуширина, полувысота].
    const NOSE = { y: 0.045, z: 1.13, tilt: 0.20, r: 0.215, hole: [0.092, 0.005, 0.050, 0.082] };
    // Кольца рыла: одна формула и на лепку, и на краску.
    const RING = 8.2;
    const { sqrt, abs, max, min, sin, cos, hypot, pow } = Math;

    // ---------- ГЛИНА ----------
    const sm = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
    const cut = (a, b, k) => -sm(-a, b, k);                       // вычесть b из a с мягким краем
    const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { x -= cx; y -= cy; z -= cz; const ax = x / rx, ay = y / ry, az = z / rz, k0 = sqrt(ax * ax + ay * ay + az * az), bx = ax / rx, by = ay / ry, bz = az / rz; return k0 < 1e-4 ? -min(rx, ry, rz) : k0 * (k0 - 1) / sqrt(bx * bx + by * by + bz * bz); };
    const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return hypot(px - dx * t, py - dy * t, pz - dz * t) - ra - (rb - ra) * t; };
    const swing = (p, a) => { const c = cos(a), s = sin(a), y = p[1] - HINGE[1], z = p[2] - HINGE[2]; return [p[0], HINGE[1] + y * c - z * s, HINGE[2] + y * s + z * c]; };

    const upper0 = (x, y, z) => {
        const X = abs(x);
        let d = ell(x, y, z, 0, 0.05, -0.20, 0.56, 0.52, 0.60);                                  // череп
        d = sm(d, cap(x, y, z, 0, -0.06, -0.30, 0, -0.14, -0.82, 0.53, 0.50), 0.16);             // затылок: продолжение тела
        d = sm(d, ell(X, y, z, 0.27, -0.06, 0.10, 0.30, 0.35, 0.44), 0.20);                      // скулы
        d = sm(d, cap(x / 1.06, y, z, 0, 0.06, 0.28, 0, 0.02, 1.02, 0.33, 0.185), 0.24);         // рыло: долгий конус
        d = sm(d, cap(X, y, z, 0.05, -0.115, 0.98, 0.20, -0.125, 0.80, 0.075, 0.085), 0.10);      // верхняя губа
        d = sm(d, cap(X, y, z, 0.20, -0.125, 0.80, 0.41, -0.115, 0.26, 0.085, 0.10), 0.10);
        d = sm(d, cap(X, y, z, 0.09, 0.365, 0.40, 0.44, 0.300, 0.22, 0.062, 0.075), 0.12);       // мягкий валик брови
        d = sm(d, cap(X, y, z, 0.20, 0.035, 0.56, 0.47, 0.06, 0.26, 0.05, 0.07), 0.09);          // мешок под глазом
        // Кольца рыла: борозды поперёк, сверху и с боков.
        const m = ease(0.36, 0.52, z) * (1 - ease(1.00, 1.06, z)) * ease(-0.10, 0.02, y);
        if (m > 0 && abs(d) < 0.2) d += 0.013 * m * pow(1 - abs(sin(Math.PI * (z + 0.42 * X * X - 0.12 * y) * RING)), 2.2);
        return d;
    };
    // Глаза: маленькие, утоплены под складку брови, смотрят чуть в стороны —
    // как у свиньи. Место на поверхности находит луч, а не глаз художника.
    const ray = (f, p, d) => { p = p.slice(); for (let i = 0; i < 60; i++) { const q = f(p[0], p[1], p[2]); if (q < 0.003) break; p = V.mad(p, d, q * 0.7); } return p; };
    const EYES = [{ x: -0.285, y: 0.205, r: 0.150, yaw: -0.46, pitch: 0.05 }, { x: 0.285, y: 0.195, r: 0.136, yaw: 0.46, pitch: 0.03 }];
    EYES.forEach(e => { e.f = [sin(e.yaw) * cos(e.pitch), sin(e.pitch), cos(e.yaw) * cos(e.pitch)]; e.s = V.norm(V.cross([0, 1, 0], e.f)); e.u = V.cross(e.f, e.s); const q = ray(upper0, V.mad([e.x, e.y, 0.30], e.f, 1), V.mul(e.f, -1)); e.c = V.mad(q, e.f, -e.r * 0.60); });

    // Бровь-мазок: три точки на самой глине. По одной проекции спереди мазок
    // тёк по виску: там кожа уходит вглубь.
    const BROW = [[0.085, 0.372], [0.235, 0.404], [0.385, 0.352]].map(([x, y]) => ray(upper0, [x, y, 1.0], [0, 0, -1]));

    const upper = (x, y, z) => {
        const X = abs(x); let d = upper0(x, y, z);
        for (const e of EYES) d = cut(d, hypot(x - e.c[0], y - e.c[1], z - e.c[2]) - e.r * 1.10, 0.05);
        // Пятак: шайба с валиком по краю и большими ноздрями.
        const cy = cos(NOSE.tilt), sy = sin(NOSE.tilt), ny = y - NOSE.y, nz = z - NOSE.z, v = ny * cy - nz * sy, w = ny * sy + nz * cy, rr = hypot(x / 1.14, v), q0 = rr - NOSE.r + 0.045, q1 = abs(w) - 0.05;
        let n = min(max(q0, q1), 0) + hypot(max(q0, 0), max(q1, 0)) - 0.045;
        n = cut(n, ell(x, v, w, 0, 0, 0.125, 0.20, 0.165, 0.055), 0.04);
        const [hx, hy, ha, hb] = NOSE.hole; n = cut(n, ell(X + v * 0.25, v, w, hx, hy, 0.09, ha, hb, 0.16), 0.035);
        return sm(d, n, 0.06);
    };
    // Нижняя челюсть — в закрытом положении, поле поворачивает её само.
    const lower = (x, y, z) => {
        const X = abs(x);
        let d = cap(x / 1.22, y, z, 0, -0.37, 0.08, 0, -0.315, 0.84, 0.235, 0.115);
        d = sm(d, cap(X, y, z, 0, -0.255, 0.955, 0.17, -0.262, 0.80, 0.058, 0.062), 0.06);      // нижняя губа
        return sm(d, cap(X, y, z, 0.17, -0.262, 0.80, 0.41, -0.275, 0.27, 0.062, 0.085), 0.07);
    };
    const jowl = (x, y, z) => { const X = abs(x); let d = ell(X, y, z, 0.33, -0.33, -0.04, 0.28, 0.32, 0.42); return sm(d, ell(x, y, z, 0, -0.44, -0.16, 0.44, 0.25, 0.52), 0.18); };
    // ---------- ПАСТЬ ----------
    // Щель между челюстями, а в ней три простых выема: свод нёба, ложе языка
    // и горло. Валик десны вокруг них остаётся сам — в него садятся зубы.
    const slit = (x, y, z) => { const p = swing([x, y, z], -OPEN / 2); return ell(p[0], p[1], p[2], 0, -0.185, 0.42, 0.39, 0.085, 0.60); };
    const maw = (x, y, z) => {
        const d = slit(x, y, z); if (d > 0.4) return d;
        const p = swing([x, y, z], -OPEN);
        return [ell(x, y, z, 0, -0.10, 0.35, 0.205, 0.115, 0.47), ell(p[0], p[1], p[2], 0, -0.275, 0.38, 0.195, 0.085, 0.43), cap(x, y, z, 0, -0.19, -0.02, 0, -0.33, -0.24, 0.165, 0.12)].reduce((a, b) => sm(a, b, 0.07), d);
    };
    // Зубная дуга: t 0 — резцы, 1 — последний коренной. По ней же шейдер
    // делит пасть на зоны (FS, arch).
    const arc = t => [0.004 + 0.312 * pow(t, 0.70), 0.90 - 0.57 * t * (1 + 0.1 * t)];
    const low = (x, y, z) => { const p = swing([x, y, z], -OPEN); return lower(p[0], p[1], p[2]); };
    const head = (x, y, z) => { const a = upper(x, y, z), b = low(x, y, z), j = jowl(x, y, z); return cut(sm(sm(a, j, 0.16), b, 0.06), maw(x, y, z), 0.04); };

    // ---------- СЕТКА С ГЛИНЫ ----------
    // «Поверхностные сети»: по вершине на каждую клетку, которую режет
    // поверхность. Сначала грубая разведка, точно считаются только клетки
    // возле самой поверхности — иначе сборка на телефоне шла бы секунды.
    function net(f, lo, hi, h) {
        const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h / 4) * 4), sx = n[0] + 1, sy = n[1] + 1, F = new Float32Array(sx * sy * (n[2] + 1)).fill(NaN), id = (i, j, k) => i + sx * (j + sy * k);
        const far = h * 4 * 0.87 * 1.5; const skip = [];
        for (let k = 0; k < n[2]; k += 4) for (let j = 0; j < n[1]; j += 4) for (let i = 0; i < n[0]; i += 4) {
            const d = f(lo[0] + (i + 2) * h, lo[1] + (j + 2) * h, lo[2] + (k + 2) * h);
            if (abs(d) > far) { skip.push(i, j, k, d); continue; }
            for (let c = 0; c < 125; c++) { const a = i + c % 5, b = j + ((c / 5) | 0) % 5, e = k + ((c / 25) | 0), o = id(a, b, e); if (F[o] !== F[o]) F[o] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + e * h); }
        }
        for (let s = 0; s < skip.length; s += 4) for (let c = 0; c < 125; c++) { const o = id(skip[s] + c % 5, skip[s + 1] + ((c / 5) | 0) % 5, skip[s + 2] + ((c / 25) | 0)); if (F[o] !== F[o]) F[o] = skip[s + 3]; }
        const at = new Int32Array(F.length).fill(-1), P = [], I = [];
        for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
            let m = 0, x = 0, y = 0, z = 0, c = 0; const g = []; for (let q = 0; q < 8; q++) { const v = F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; g[q] = v; if (v < 0) m |= 1 << q; }
            if (m === 0 || m === 255) continue;
            for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const u = g[a], v = g[a | b]; if ((u < 0) === (v < 0)) continue; const t = u / (u - v); x += (a & 1) + (b === 1 ? t : 0); y += (a >> 1 & 1) + (b === 2 ? t : 0); z += (a >> 2) + (b === 4 ? t : 0); c++; }
            at[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h);
            const o = id(i, j, k), quad = (e, du, dv) => { const A = at[o], B = at[o - du], C = at[o - du - dv], D = at[o - dv]; if (A < 0 || B < 0 || C < 0 || D < 0) return; if (g[0] < 0) I.push(A, B, C, A, C, D); else I.push(A, C, B, A, D, C); };
            if (j && k && (g[0] < 0) !== (g[1] < 0)) quad(0, sx, sx * sy); if (i && k && (g[0] < 0) !== (g[2] < 0)) quad(1, sx * sy, 1); if (i && j && (g[0] < 0) !== (g[4] < 0)) quad(2, 1, sx);
        }
        return { P, I };
    }
    // Вершина сетки: место, нормаль, место в «глине» (для складок и пор) и
    // четвёрка [челюсть, затенение, пасть, выпуклость].
    function skinOf(f, lo, hi, h, extra) {
        const { P, I } = net(f, lo, hi, h), n = P.length / 3, v = new Float32Array(n * 13), e = 0.006;
        for (let i = 0; i < n; i++) {
            let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], N;
            for (let s = 0; s < 2; s++) { const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e); N = V.norm([a - b - c + d, c + d - a - b, b + d - a - c]); if (!s) { const q = clamp(f(x, y, z), -h, h); x -= N[0] * q; y -= N[1] * q; z -= N[2] * q; } }
            let ao = 0; for (const [s, w] of [[0.06, 0.9], [0.14, 0.75], [0.28, 0.6]]) ao += max(0, s - f(x + N[0] * s, y + N[1] * s, z + N[2] * s)) / s * w;
            const q = extra(x, y, z), cv = (f(x - N[0] * 0.07, y - N[1] * 0.07, z - N[2] * 0.07) + 0.07) / 0.07;
            v.set([x, y, z, ...N, x, y, z, q[0], clamp(1 - ao * 0.62, 0, 1), q[1], clamp(cv, 0, 1)], i * 13);
        }
        return { v, i: n > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
    }
    // Чья это кожа: верха (0), челюсти (1) или брылей (посередине). В глубине
    // пасти переход шире: у самого сустава резкий складывал сетку гармошкой.
    const jawOf = (x, y, z) => { const t = 0.045 + 0.09 * (1 - ease(0.02, 0.34, z)) * (1 - ease(0.0, 0.10, maw(x, y, z))), a = Math.exp(-max(0, upper(x, y, z)) / t), b = Math.exp(-max(0, low(x, y, z)) / t), j = Math.exp(-max(0, jowl(x, y, z)) / t); return (b + j * 0.45 * ease(-0.2, 0.25, z + 0.25)) / (a + b + j + 1e-9); };

    // ---------- ЧЕРЕП ----------
    // Тот, что внутри и виден в слое «Скелет»: свиной, длинный клин морды,
    // скуловые дуги и глазницы под те же глаза.
    const skullUp = (x, y, z) => {
        const X = abs(x);
        let d = ell(x, y, z, 0, 0.10, -0.22, 0.42, 0.38, 0.46);
        d = sm(d, cap(x / 1.05, y, z, 0, 0.08, 0.12, 0, -0.01, 1.00, 0.24, 0.105), 0.16);
        d = sm(d, cap(X, y, z, 0.22, -0.02, 0.50, 0.44, 0.0, -0.04, 0.05, 0.055), 0.07);
        d = sm(d, cap(X, y, z, 0.10, 0.30, 0.36, 0.38, 0.25, 0.18, 0.055, 0.05), 0.08);
        for (const e of EYES) d = cut(d, hypot(x - e.c[0], y - e.c[1], z - e.c[2]) - e.r * 1.05, 0.05);
        return cut(d, ell(X, y, z, 0.055, 0.03, 1.08, 0.040, 0.065, 0.15), 0.03);
    };
    const skullLow = (x, y, z) => { const X = abs(x); let d = cap(X, y, z, 0.07, -0.285, 0.86, 0.28, -0.36, 0.14, 0.060, 0.075); d = sm(d, cap(X, y, z, 0.28, -0.36, 0.14, 0.34, -0.02, -0.02, 0.07, 0.05), 0.10); return sm(d, ell(x, y, z, 0, -0.285, 0.86, 0.12, 0.06, 0.09), 0.06); };
    const skull = (x, y, z) => { const p = swing([x, y, z], -OPEN); return min(skullUp(x, y, z), skullLow(p[0], p[1], p[2])); };

    function bake() {
        return {
            skin: skinOf(head, [-0.72, -0.98, -1.42], [0.72, 0.68, 1.30], 0.027, (x, y, z) => [jawOf(x, y, z), 1 - ease(0.005, 0.05, maw(x, y, z))]),
            skull: skinOf(skull, [-0.56, -0.80, -0.78], [0.56, 0.60, 1.20], 0.036, (x, y, z) => { const p = swing([x, y, z], -OPEN); return [skullLow(p[0], p[1], p[2]) < skullUp(x, y, z) ? 1 : 0, 0]; })
        };
    }

    // Точка кожи по лучу снаружи: по ней тело ложится под затылок (kin.grid).
    const root = (from, dir) => ray(head, from, dir);

    // ---------- ЗУБЫ ----------
    // Четыре породы, как у живой свиньи: резцы лопаткой, клык, острые и
    // бугристые коренные. Ряд из одинаковых шипов читался заглушкой. Клык чуть
    // длиннее соседей и только: бивней нет (игрок отверг).
    // Сажает зуб луч — прямо в десну; манжета десны — первые два кольца трубки.
    // [ширина, длина, толщина к ширине, профиль от шейки к кончику]
    const KIND = {
        i: [0.062, 0.105, 0.50, [0.84, 1.00, 1.06, 0.96, 0.62]], c: [0.060, 0.165, 0.80, [0.98, 0.94, 0.74, 0.46, 0.16]],
        p: [0.060, 0.104, 0.66, [0.98, 1.04, 0.80, 0.50, 0.20]], m: [0.050, 0.074, 1.20, [1.00, 1.10, 1.06, 0.88, 0.50]]
    };
    const ROW = ['i', 'i', 'c', 'p', 'p', 'm', 'm'], NECK = [0, 0.14, 0.17, 0.40, 0.68, 0.90, 1, 1.02];
    function teeth(B) {
        let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const one = (at, side, dir, w, l, flat, prof, jaw, hue) => {
            const pts = NECK.map(t => V.mad(V.mad(at, dir, l * t - 0.012), side, 0.10 * l * t * t * (hue - 0.5))), rad = [1.22, 1.24, ...prof, 0.02].map(k => k * w / 2);
            B.tube(pts, rad, 8, t => { const j = Math.round(t * 7); return [jaw, j < 2 ? 0.8 : 0.55 + 0.45 * ease(1, 4, j), j < 2 ? 0 : 0.2 + 0.8 * (j - 1) / 6, hue]; }, side, flat);
        };
        for (const jaw of [0, 1]) for (const o of [-1, 1]) {
            let t = 0.0005; const go = d => { for (let k = 0; k < 8; k++) { const a = arc(t), b = arc(t + 0.01), L = hypot(b[0] - a[0], b[1] - a[1]); t += 0.01 * d / 8 / L; } };
            ROW.forEach((k, n) => {
                const [w0, l0, flat, prof] = KIND[k], big = 0.88 + 0.26 * rnd(), w = w0 * big * (jaw ? 0.92 : 1), wide = k === 'm' ? w * 1.75 : w; go(wide / 2 + (n ? 0.004 + 0.012 * rnd() : 0));
                const a = arc(t), b = arc(t + 0.01), q = V.norm([(b[0] - a[0]) * o, 0, b[1] - a[1]]), x = a[0] * o * (jaw ? 0.96 : 1.03), hue = rnd();
                let l = l0 * (0.86 + 0.30 * rnd()) * (jaw ? 0.90 : 1); if (o > 0 && !jaw && n === 1) l *= 0.58;                     // этот сколот
                // Луч — из щели в свою челюсть; наклон чуть наружу и вразнобой.
                const up = swing([0, jaw ? 1 : -1, 0], jaw ? OPEN : 0), ax = jaw ? V.sub(up, swing([0, 0, 0], OPEN)) : [0, -1, 0], from = swing([x, -0.185, a[1]], OPEN / 2), at = ray(head, from, V.mul(ax, -1)), dir = V.norm(V.add(ax, [o * 0.10 + 0.16 * (rnd() - 0.5), 0, 0.10 + 0.14 * (rnd() - 0.5)]));
                if (!(o < 0 && jaw && n === 3)) {                                                                                // а этого нет
                    if (k === 'm') for (const e of [-1, 1]) one(V.mad(at, q, e * w * 0.42), q, dir, w, l * (e > 0 ? 1 : 0.88), flat, prof, jaw, hue);
                    else one(at, q, dir, w, l, flat, prof, jaw, hue);
                }
                go(wide / 2);
            });
        }
    }

    // ---------- МИМИКА ----------
    // Приказы «мышцам» лица. Правая сторона — со стороны +x.
    //   jaw открыть рот · jx челюсть вбок · jf вперёд · smL/smR уголки рта
    //   snL/snR задрать губу · biL/biR брови у носа · boL/boR брови с краю
    //   upL/upR верхнее веко · loL/loR нижнее · tlL/tlR наклон века
    //   gx/gy взгляд · cross косоглазие · pup зрачок · puff щёки · tongue язык
    //   eaL/eaR уши: −1 прижаты, 0 висят, 1 торчком · tilt/nod/turn голова
    //   flush краснота · drool слюна · sniff нос · glow свет глаз
    //   stir черви: 0 дремлют, 1 кишат · fire пламя из глазниц
    //   ember глаза — тлеющие угли, и на них горит костёр
    //   wide рот: −1 дудочкой, 1 растянут · lift рыло вверх/вниз
    //   long рыло: −1 сморщено гармошкой, 1 вытянуто
    //
    // ---------- ПОКОЙ ОБЯЗАН БЫТЬ ПУСТЫМ ----------
    // В BASE нет никакого чувства: рот прямой, брови на месте, веки ровно.
    // Всё, что «вылеплено» в покое навсегда (мрачные складки, ухмылка),
    // просвечивает сквозь любую эмоцию, и восемь лиц становятся одним — на
    // этом игрок завернул прошлую версию: «какую эмоцию ни помести, это
    // всегда будет мрак». Серьёзность персонажа — в осанке и ровном взгляде.
    //
    // Каждое чувство берёт СВОЁ сочетание пяти вещей, видных издали: уши,
    // брови, глаза, рот, наклон головы. Проверять листом мелких лиц.
    const BASE = { jaw: 0, jx: 0, jf: 0, smL: 0.05, smR: 0.18, snL: 0, snR: 0, biL: -0.15, biR: -0.10, boL: 0, boR: 0.15, upL: 0.70, upR: 0.73, loL: 0.22, loR: 0.20, tlL: 0, tlR: 0, gx: 0, gy: -0.04, cross: 0, pup: 1.1, puff: 0, tongue: 0, eaL: 0.35, eaR: 0.75, tilt: 0.03, nod: 0.12, turn: 0, flush: 0, drool: 0, sniff: 0, glow: 0.10, stir: 0.35, wide: 0, lift: 0, long: 0, fire: 0, ember: 0 };
    const MOODS = {
        calm: {},
        lust: { jaw: 0.14, smL: 1.5, smR: 0.9, biL: 0.7, biR: 0.5, boL: 0.5, boR: 1.1, upL: 0.34, upR: 0.38, loL: 0.55, loR: 0.5, tlL: -0.14, tlR: -0.16, pup: 1.7, tongue: 0.75, eaL: 0.1, eaR: 0.3, tilt: 0.30, nod: 0.10, flush: 1, turn: 0.14, glow: 0.15, stir: 0.5, wide: 0.3 },
        gluttony: { jaw: 0.80, smL: 0.5, smR: 0.6, snL: 0.9, snR: 1.0, biL: 1.0, biR: 0.9, boL: 0.5, boR: 0.6, upL: 0.95, upR: 1.0, loL: 0.1, loR: 0.1, gy: -0.35, cross: 0.22, pup: 1.9, tongue: 0.8, drool: 1, eaL: 0.9, eaR: 1.1, nod: -0.06, flush: 0.35, glow: 0.1, stir: 0.7, wide: 0.5, lift: 0.5 },
        sloth: { jaw: 0.20, smL: -0.5, smR: -0.3, biL: 0.8, biR: 0.6, boL: -0.9, boR: -0.7, upL: 0.06, upR: 0.20, loL: 0.15, loR: 0.1, tlL: -0.12, tlR: -0.14, gy: -0.5, pup: 1.1, tongue: 0.35, drool: 0.8, eaL: -0.25, eaR: -0.15, tilt: 0.34, nod: 0.50, glow: 0, stir: 0, lift: -0.5, long: 0.3 },
        greed: { jaw: 0.07, smL: 1.9, smR: 1.5, snL: 0.9, snR: 0.7, biL: -1.0, biR: -0.8, boL: 0.5, boR: 0.9, upL: 0.40, upR: 0.56, loL: 0.75, loR: 0.6, tlL: 0.16, tlR: 0.14, gx: 0.6, pup: 0.55, eaL: 1, eaR: 1.15, tilt: -0.18, turn: -0.26, nod: 0.26, glow: 0.45, stir: 0.5, wide: 1.0, lift: -0.3, long: 0.35 },
        pride: { jaw: 0, smL: -0.5, smR: 0.5, biL: 0.5, biR: 0.5, boL: 1.0, boR: 1.4, upL: 0.26, upR: 0.28, loL: 0.15, loR: 0.15, tlL: -0.04, tlR: -0.04, gy: -0.7, pup: 0.9, eaL: 1.0, eaR: 1.15, tilt: 0.04, nod: -0.30, turn: 0.14, glow: 0.1, stir: 0.3, wide: -0.5, lift: 0.9 },
        wrath: { jaw: 0.42, smL: -0.9, smR: -1.0, snL: 2.1, snR: 2.2, biL: -1.7, biR: -1.65, boL: 0.5, boR: 0.55, upL: 0.74, upR: 0.70, loL: 0.45, loR: 0.5, tlL: 0.36, tlR: 0.38, pup: 0.35, eaL: -0.95, eaR: -0.9, nod: 0.28, flush: 1.1, sniff: 0.6, ember: 1, glow: 0.9, stir: 1, wide: 0.7, lift: 0.35, long: -0.8 },
        envy: { jaw: 0, jx: -0.06, smL: -1.3, smR: 0.3, snL: 1.0, biL: -1.3, biR: 0.5, boL: -0.5, boR: 1.0, upL: 0.34, upR: 0.66, loL: 0.75, loR: 0.45, tlL: 0.18, tlR: 0.02, gx: -1.0, pup: 0.6, eaL: -0.5, eaR: 0.5, tilt: -0.10, turn: 0.30, nod: 0.22, fire: 1, glow: 0.9, stir: 0.6, wide: -0.4, lift: -0.2 },
        // Не грехи: проверка, что лицо потянет любое чувство.
        joy: { jaw: 0.34, smL: 2.1, smR: 2.1, biL: 0.35, biR: 0.35, boL: 0.9, boR: 1.1, upL: 0.62, upR: 0.62, loL: 0.95, loR: 0.95, pup: 1.5, eaL: 0.8, eaR: 1.05, tilt: 0.10, nod: -0.04, flush: 0.4, glow: 0, stir: 0.4, wide: 0.8, tongue: 0.25, lift: 0.3 },
        sad: { jaw: 0.02, jf: 0.03, smL: -1.7, smR: -1.6, biL: 1.7, biR: 1.6, boL: -1.0, boR: -0.9, upL: 0.46, upR: 0.48, loL: 0.35, loR: 0.3, tlL: -0.26, tlR: -0.26, gy: -0.45, pup: 1.5, eaL: -0.2, eaR: -0.1, tilt: 0.16, nod: 0.34, glow: 0, stir: 0.1, wide: -0.5, lift: -0.5 },
        fear: { jaw: 0.26, smL: -1.5, smR: -1.5, biL: 1.7, biR: 1.7, boL: 0.2, boR: 0.2, upL: 1.08, upR: 1.1, loL: 0, loR: 0, tlL: -0.10, tlR: -0.10, pup: 0.35, eaL: -1, eaR: -1, tilt: 0, nod: 0.02, flush: -0.6, glow: 0, stir: 0.9, wide: 1.0, lift: 0.2, long: -0.5 },
        awe: { jaw: 0.52, smL: -0.2, smR: -0.2, biL: 1.5, biR: 1.6, boL: 1.5, boR: 1.7, upL: 1.05, upR: 1.1, loL: 0, loR: 0, gy: 0.1, pup: 1.0, eaL: 1.1, eaR: 1.2, nod: -0.06, glow: 0, stir: 0.3, wide: -1.2, long: 0.5, lift: 0.2 },
        disgust: { jaw: 0.19, smL: -1.3, smR: -0.9, snL: 2.0, snR: 1.4, biL: -1.1, biR: -0.5, boL: -0.4, boR: 0.5, upL: 0.34, upR: 0.46, loL: 0.80, loR: 0.65, gx: 0.4, pup: 0.8, tongue: 0.62, eaL: -0.6, eaR: -0.3, tilt: -0.16, turn: -0.20, nod: -0.06, glow: 0, stir: 0.4, lift: 1.1, long: -1.0 },
        menace: { jaw: 0.03, smL: 1.3, smR: 1.3, snL: 0.5, snR: 0.5, biL: -1.3, biR: -1.3, boL: -0.1, boR: -0.1, upL: 0.60, upR: 0.60, loL: 0.45, loR: 0.45, tlL: 0.22, tlR: 0.22, gy: 0.55, pup: 0.3, eaL: 0.2, eaR: 0.4, tilt: 0, nod: 0.44, glow: 1, stir: 1, wide: 0.9, lift: -0.4 }
    };
    const mood = k => Object.assign({}, BASE, MOODS[k] || {});

    // ---------- МЫШЦЫ ----------
    // Одна функция двигает и кожу, и череп, и зубы. j — чья точка: 0 верх
    // головы, 1 нижняя челюсть.
    //
    // КОЖА ТЕЧЁТ, А НЕ ПРЫГАЕТ. Мышца — «колокол»: в середине тянет на полную, к
    // краю сходит на нет. Одним скачком так нельзя: сдвиг больше 1,17 радиуса —
    // и передние точки обгоняют соседей, кожа проходит сквозь себя. Так на 10
    // лицах из 14 бровь заворачивалась, а угол рта рвался. Поэтому путь разбит на
    // шаги, и мышца едет вместе с кожей: обогнать её некому, а в середине сдвиг
    // тот же — выражение не слабеет. И при двойной силе кожа
    // сожмётся, но не вывернется.
    // Замер — tools/worm3d-folds.js, стоит в test-worm3d.js.
    //
    // Всё считается в ЗАКРЫТОМ положении рта: вылеплен он открытым, и нижняя губа
    // иначе оказалась бы вдали от мышцы — угол рта разъезжался, а не гнулся.
    // Глаз — препятствие: щека от улыбки упирается в глазницу и обтекает её. Без
    // этого она наползала на глаз, и радость с алчностью жмурились.
    // Поперёк лица сторона меняется плавно: скачок по середине лба давал трещину.
    const EYE = V.mul(V.add([-EYES[0].c[0], EYES[0].c[1], EYES[0].c[2]], EYES[1].c), 0.5).map(x => x.toFixed(4)).join(',');
    const RIG = `uniform vec4 uE[6]; uniform float uOpen; uniform vec3 uHinge;
float bell(vec3 p, vec3 c, float r){ vec3 d = p - c; return exp(-dot(d,d)/(r*r)); }
vec3 rig(vec3 p, float j){
  float R = smoothstep(-.12,.12,p.x), c0 = cos(-uOpen*j), s0 = sin(-uOpen*j); vec2 h0 = p.yz - uHinge.yz;
  vec3 g0 = vec3(p.x, uHinge.yz + vec2(h0.x*c0 - h0.y*s0, h0.x*s0 + h0.y*c0)), g = g0;
  float sm = mix(uE[1].x,uE[1].y,R), sn = mix(uE[1].z,uE[1].w,R), bi = mix(uE[2].x,uE[2].y,R), bo = mix(uE[2].z,uE[2].w,R);
  vec3 vs = sm*(sm > 0. ? vec3(.045,.135,-.060) : vec3(-.015,.125,-.045)), vc = max(sm,0.)*vec3(.050,.075,.035), vw = uE[3].y*vec3(.105,0.,-.05);
  vec3 vi = bi*(bi > 0. ? vec3(0.,.130,-.020) : vec3(.030,.088,-.055)), vo = bo*(bo > 0. ? vec3(0.,.115,-.010) : vec3(0.,.080,-.030));
  if (p.z > -.35) for (int k = 0; k < 3; k++){
    float t = (float(k)+.5)/3., sd = g.x/sqrt(g.x*g.x+.0036); vec3 m = vec3(sqrt(g.x*g.x+.0016),g.yz), d = vec3(0);
    float eye = mix(1.,smoothstep(.13,.30,length(m-vec3(${EYE}))),step(0.,sm));
    d += bell(m, vec3(.38,-.19,.36)+vs*t, .24)*vs*eye;
    d.y += bell(m, vec3(.30,-.19+sm*.045*t,.64), .18)*sm*.045;
    d += bell(m, vec3(.40,.04,.28)+vc*t, .21)*vc*eye;
    d += bell(m, vec3(.33,-.20,.50)+vw*t, .27)*vw;
    d.y += bell(m, vec3(.18,-.10+sn*.085*t,.76), .23)*sn*.085*(1.-j);
    d.y += bell(m, vec3(.16,-.26,.84), .20)*min(sm,0.)*-.050*j;
    d += bell(m, vec3(.13,.36,.42)+vi*t, bi > 0. ? .20 : .165)*vi*smoothstep(.0,.33,g.y-vi.y*t);
    d += bell(m, vec3(.41,.30,.25)+vo*t, bo > 0. ? .19 : .165)*vo*smoothstep(.0,.33,g.y-vo.y*t);
    d.x += bell(m, vec3(.42,-.10,.24), .24)*uE[3].x*.12;
    d.x *= sd; g += d/3.;
  }
  float a = uE[0].x*j, c = cos(a), s = sin(a);
  vec2 h = g.yz - uHinge.yz; vec3 q = vec3(g.x, uHinge.yz + vec2(h.x*c - h.y*s, h.x*s + h.y*c));
  q.x += uE[0].y * j; q.z += uE[0].z * j;
  float n = smoothstep(.80,1.05,p.z) * (1.-j); q.y += n * uE[0].w * .035;
  float zt = smoothstep(.42,1.05,p.z)*(1.-j*mix(.10,.55,smoothstep(.02,.16,uE[0].x))); q.y += zt*uE[5].z*.17; q.z -= zt*abs(uE[5].z)*.03; q.z += max(p.z-.42,0.)*uE[5].w*.26*(1.-j*.4);
  q += uE[4].xyz * smoothstep(-.12,-.60,p.y) * (1.-j*.55) * smoothstep(1.,.5,p.z) * smoothstep(-.44,-.05,p.z);
  float k = uE[4].w*smoothstep(-.44,-.05,p.z); q *= vec3(1.-k*.5, 1.+k, 1.-k*.5); return q; }
vec3 rigN(vec3 p, vec3 n, float j){ vec3 t = normalize(abs(n.y) < .9 ? cross(n, vec3(0,1,0)) : cross(n, vec3(1,0,0))), b = cross(n,t), o = rig(p,j); const float e = .012;
  vec3 r = cross(rig(p+t*e,j)-o, rig(p+b*e,j)-o); float l = length(r); return l > 1e-9 ? r/l : n; }
`;

    // ---------- ВЕКИ ----------
    // Толстая складка кожи, которая катается по глазу. Верхнее и нижнее —
    // свои: прищур снизу — это уже другое чувство, чем сонное веко сверху.
    function lids(B, F) {
        EYES.forEach((e, k) => {
            const inner = k ? -1 : 1, up = k ? F.upR : F.upL, lo = k ? F.loR : F.loL, tl = k ? F.tlR : F.tlL, shut = F.blink, tw = F.gy * 0.18;
            for (const top of [1, 0]) {
                const NU = 20, NV = 11, start = B.nv;
                for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
                    const a = (i / NU * 2 - 1) * 1.56, side = sin(a), v = j / NV;
                    const edgeT = (-0.34 + 1.42 * up + tw) * (1 - shut) - 0.36 * shut - tl * 1.5 * side * inner - 0.16 * side * side * (1 - shut), edgeL = -1.02 + 0.72 * lo + tw * 0.5 + (0.10 * shut) + 0.10 * side * side - tl * 0.3 * side * inner;
                    // В уголках веки сходятся в точку — иначе там щель.
                    const join = pow(abs(side), 6), eT = edgeT + (-0.24 - edgeT) * join, eL = min(edgeL + (-0.14 - edgeL) * join, eT - 0.02 + 0.12 * join), edge = top ? eT : eL, back = top ? 2.1 : -1.9, t = min(1, v / 0.82), ph = back + (edge - back) * Math.pow(t, 0.8);
                    // Последние ряды заворачиваются внутрь: у века есть толщина.
                    const lip = max(0, (v - 0.82) / 0.18), fat = top ? 0.16 : 0.13, bag = top ? 0.03 * Math.exp(-Math.pow((t - 0.55) / 0.2, 2)) : 0.05 * Math.exp(-Math.pow((t - 0.62) / 0.22, 2)), R = e.r * (1.045 + fat * Math.pow(t, 0.7) * cos(lip * 1.5) + bag), roll = (top ? -1 : 1) * 0.10 * sin(lip * 1.5);
                    const P = ph + roll, d = [side, cos(a) * sin(P), cos(a) * cos(P)], p = V.add(e.c, V.mul(V.add(V.add(V.mul(e.s, d[0]), V.mul(e.u, d[1])), V.mul(e.f, d[2])), R));
                    B.put(p, [0, 0, 1], [e.c[0] + side * 0.3, top ? t : -t, v], [0, 0.55 + 0.45 * ease(0, 0.6, t), lip, top ? 1 : 0]);
                }
                B.grid(start, NU + 1, NV + 1, top ? 1 : 0);
            }
        });
    }

    // ---------- УШИ ----------
    // Острый лист на двух суставах, правое надорвано. Сами
    // уши ничего не решают: мышца у корня тянет, остальное — инерция.
    const EAR = [{ x: -0.30, out: -1, len: 0.80, wid: 0.27 }, { x: 0.30, out: 1, len: 0.82, wid: 0.265, torn: true }];
    EAR.forEach(e => { e.at = ray(upper0, [e.x, 1.2, -0.10], [0, -1, 0]); e.at[1] -= 0.05; });
    function ears(B, F, sw) {
        EAR.forEach((e, k) => {
            const set = k ? F.eaR : F.eaL, s = sw[k], up = clamp(set, -1, 1.2), NV = 18, NU = 12, o = e.out;
            // Корень смотрит вверх-вбок; дальше ухо гнётся под своим весом.
            let th = 0.55 - 0.50 * max(up, 0) + 0.75 * max(-up, 0) + s[0] * 0.5, bend = (1.75 - 1.45 * clamp(up, -0.3, 1) - 1.05 * max(-up, 0) + s[0] * 1.2) / NV, back = 0.10 + 0.9 * max(-up, 0) + s[1] * 0.4, p = e.at.slice(), wide = null; const C = [];
            // Прижатое ухо уходит корнем в череп: иначе торчал срез, как у обрубка.
            p = V.sub(p, V.mul(V.norm([o * sin(th), cos(th), -back + 0.22]), 0.17 * max(-up, 0)));
            for (let j = 0; j <= NV; j++) {
                const d = V.norm([o * sin(th), cos(th), -back * (1 - j / NV * 0.6) + (up < 0.5 ? 0.22 : 0.05) * j / NV]), across = wide ? V.sub(wide, V.mul(d, V.dot(wide, d))) : V.cross(d, [-o * 0.35 * cos(th), 0.15, 1]); wide = V.norm(across);
                C.push({ p, d, w: wide, n: V.norm(V.cross(wide, d)) }); p = V.mad(p, d, e.len / NV); th += bend * ease(0.12, 0.45, j / NV) * 1.25;
            }
            for (const face of [1, -1]) {
                const start = B.nv;
                for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
                    const t = j / NV, u = i / NU * 2 - 1, c = C[j]; let w = e.wid * (Math.pow(max(0, sin(Math.PI * Math.pow(t * 0.988 + 0.006, 0.58))), 0.86) * (1 - 0.42 * t * t) + (0.34 - 0.28 * max(-up, 0)) * Math.pow(1 - t, 5));
                    if (e.torn && u > 0) w *= 1 - 0.55 * Math.exp(-Math.pow((t - 0.66) / 0.045, 2)) - 0.18 * Math.exp(-Math.pow((t - 0.44) / 0.03, 2));
                    const cup = (0.20 * (1 - t * 0.75) + 0.05) * (u * u) + 0.02 * sin(u * 7 + t * 5) * u * u + 0.015 * sin(t * 15) * u, rim = Math.pow(1 - u * u, 0.35), th2 = 0.034 * rim * (1 - t * 0.5) + 0.004;
                    const q = V.add(V.mad(c.p, c.w, u * w * (1 - 0.22 * u * u * (1 - t))), V.mul(c.n, cup * o * (o) + face * th2));
                    B.put(q, V.mul(c.n, face), [u, t, k], [0, 0.45 + 0.55 * ease(0, 0.28, t), face > 0 ? 1 : 0, 1 - abs(u)]);
                }
                B.grid(start, NU + 1, NV + 1, face > 0 ? 0 : 1);
                // Край смотрит наружу: иначе с вогнутой стороны контур уходит
                // внутрь листа, и со спины ухо остаётся без линии.
                for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = i / NU * 2 - 1, t = j / NV, e = max(ease(0.6, 1, abs(u)), ease(0.85, 1, t)), c = C[j], a = (start + j * (NU + 1) + i) * 13 + 3; if (e <= 0) continue; const s = V.mad(V.mul(c.w, Math.sign(u)), c.d, ease(0.7, 1, t) * 1.5), q = V.norm(V.add(V.mul([B.v[a], B.v[a + 1], B.v[a + 2]], 1 - e * 0.8), V.mul(s, e))); B.v[a] = q[0]; B.v[a + 1] = q[1]; B.v[a + 2] = q[2]; }
            }
        });
    }

    // ---------- ЯЗЫК ----------
    // Растёт из горла, посередине борозда, к кончику круглый. За ним с нёба
    // свисает язычок — по нему видно, что глубже начинается глотка.
    // До трети хода кончик остаётся за резцами, дальше перелезает через них:
    // на полпути зубы торчали бы сквозь язык.
    const UVULA = ray(head, [0, -0.16, 0.0], [0, 1, 0]);
    function tongue(B, F, sw) {
        const out = F.tongue, a = F.jaw, pts = [], N = 20, L = 0.70 + 0.05 * min(1, out * 3) + 0.62 * ease(0.28, 1, out); let p = [0, -0.29, 0.03], th = 0.13 + 0.10 * out; const d = [];
        for (let i = 0; i <= N; i++) { const t = 1 - pow(1 - i / N, 1.7), step = L * (1 - pow(1 - (i + 1) / N, 1.7) - t || 0); pts.push(swing([p[0], p[1], p[2]], a)); const s = p[2] > 0.90 ? 1 : 0; th -= s * (4.6 + sw[1] * 3) * step * max(0, 1 + th / 1.5); p = [p[0] + sw[0] * t * 0.035, p[1] + sin(th) * step, p[2] + cos(th) * step]; if (p[2] < 0.96 && p[2] > 0.5) p[1] = max(p[1], -0.245 + (0.030 + (0.125 + 0.035 * ease(0.25, 0.55, a)) * min(1, out * 2)) * ease(0.42, 0.84, p[2])); d.push(t); }
        B.tube(pts, d.map(t => (0.145 - 0.030 * ease(0, 0.45, t) + 0.010 * ease(0.5, 0.75, t)) * sqrt(max(0, 1 - pow(max(0, (t - 0.76) / 0.24), 2.2))) + 0.003), 14, t => [0, 0.35 + 0.65 * ease(0.3, 0.75, t), t, 0], [1, 0, 0], 0.38);
        const hang = [], dr = [0.040, 0.030, 0.026, 0.034, 0.030, 0.002]; for (let i = 0; i < 6; i++) hang.push(V.add(UVULA, [sw[0] * i * 0.006, 0.02 - i * 0.026, sw[1] * i * 0.004])); B.tube(hang, dr, 8, t => [1, 0.8, t, 0]);
    }
    return { OPEN, HINGE, NOSE, RING, BROW, EYES, EAR, BASE, MOODS, mood, RIG, bake, clay: { sm, ell, cap, skinOf, ray }, root, teeth, lids, ears, tongue, swing, head };
})();
if (typeof window !== 'undefined') window.Worm3DHead = Worm3DHead;
