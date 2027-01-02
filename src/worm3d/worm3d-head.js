// ================= 3D-ЧЕРВЬ: ГОЛОВА =================
// Голова вылеплена как глина: череп, щёки, рыло, брыли, нижняя челюсть —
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
    const OPEN = 0.34, HINGE = [0, -0.14, 0.02];
    const { sqrt, abs, max, min, sin, cos, hypot, pow } = Math;

    // ---------- ГЛИНА ----------
    const sm = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
    const cut = (a, b, k) => -sm(-a, b, k);                       // вычесть b из a с мягким краем
    const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { x -= cx; y -= cy; z -= cz; const ax = x / rx, ay = y / ry, az = z / rz, k0 = sqrt(ax * ax + ay * ay + az * az), bx = ax / rx, by = ay / ry, bz = az / rz; return k0 < 1e-4 ? -min(rx, ry, rz) : k0 * (k0 - 1) / sqrt(bx * bx + by * by + bz * bz); };
    const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return hypot(px - dx * t, py - dy * t, pz - dz * t) - ra - (rb - ra) * t; };
    const swing = (p, a) => { const c = cos(a), s = sin(a), y = p[1] - HINGE[1], z = p[2] - HINGE[2]; return [p[0], HINGE[1] + y * c - z * s, HINGE[2] + y * s + z * c]; };

    // Глаза: большие, разного размера, сидят тесно и навыкате — на них
    // держится всё выражение. Чуть врозь: вместе они никогда не смотрят.
    const EYES = [{ c: [-0.262, 0.415, 0.50], r: 0.275, yaw: -0.20, pitch: 0.06 }, { c: [0.245, 0.385, 0.53], r: 0.232, yaw: 0.17, pitch: 0.02 }];

    const upper = (x, y, z) => {
        const X = abs(x);
        let d = ell(x, y, z, 0, 0.40, -0.14, 0.54, 0.50, 0.56);                                  // череп: маленький и покатый
        d = sm(d, ell(X, y, z, 0.40, -0.02, 0.10, 0.40, 0.40, 0.48), 0.22);                      // скулы
        d = sm(d, cap(x / 1.14, y, z, 0, 0.07, 0.25, 0, 0.09, 0.78, 0.38, 0.235), 0.22);         // рыло
        d = sm(d, cap(x, y, z, 0, 0.02, -0.34, 0, -0.84, -0.24, 0.47, 0.40), 0.20);             // загривок: прячет стык с телом
        d = sm(d, cap(X, y, z, 0.20, -0.145, 0.80, 0.53, -0.25, 0.34, 0.115, 0.15), 0.12);        // брыля над губой
        d = sm(d, cap(X, y, z, 0.07, 0.66, 0.44, 0.47, 0.64, 0.20, 0.105, 0.10), 0.14);          // надбровье
        d = sm(d, cap(X, y, z, 0.16, 0.20, 0.66, 0.46, 0.22, 0.40, 0.07, 0.10), 0.12);           // мешки под глазами
        for (const e of EYES) d = cut(d, hypot(x - e.c[0], y - e.c[1], z - e.c[2]) - e.r * 1.04, 0.05);
        // Пятак: толстая шайба, задранная кверху, с валиком по краю.
        const t = 0.20, cy = cos(t), sy = sin(t), ny = y - 0.115, nz = z - 1.03, v = ny * cy - nz * sy, w = ny * sy + nz * cy, rr = hypot(x / 1.20, v), q0 = rr - 0.245, q1 = abs(w) - 0.055;
        let n = min(max(q0, q1), 0) + hypot(max(q0, 0), max(q1, 0)) - 0.06;
        n = cut(n, ell(x, v, w, 0, 0.0, 0.155, 0.27, 0.22, 0.075), 0.05);
        n = cut(n, ell(X + v * 0.25, v, w, 0.125, 0.0, 0.10, 0.064, 0.105, 0.17), 0.05);         // ноздри-запятые
        return sm(d, n, 0.07);
    };
    // Нижняя челюсть — в закрытом положении, поле поворачивает её само.
    const lower = (x, y, z) => {
        const X = abs(x);
        let d = cap(x / 1.34, y, z, 0, -0.47, 0.16, 0, -0.45, 0.76, 0.31, 0.215);
        d = sm(d, cap(X, y, z, 0, -0.325, 1.00, 0.28, -0.305, 0.86, 0.095, 0.095), 0.07);       // нижняя губа — вперёд верхней
        d = sm(d, cap(X, y, z, 0.28, -0.305, 0.86, 0.54, -0.33, 0.42, 0.095, 0.09), 0.07);
        return sm(d, ell(x, y, z, 0, -0.57, 0.88, 0.16, 0.10, 0.12), 0.10);                      // подбородок пуговкой
    };
    const jowl = (x, y, z) => { const X = abs(x); let d = ell(X, y, z, 0.56, -0.44, 0.08, 0.35, 0.44, 0.43); return sm(d, ell(x, y, z, 0, -0.74, 0.02, 0.56, 0.27, 0.46), 0.16); };
    const maw = (x, y, z) => { const p = swing([x, y, z], -OPEN / 2); return ell(p[0], p[1], p[2], 0, -0.235, 0.46, 0.50, 0.105, 0.64); };
    const low = (x, y, z) => { const p = swing([x, y, z], -OPEN); return lower(p[0], p[1], p[2]); };
    const head = (x, y, z) => { const a = upper(x, y, z), b = low(x, y, z), j = jowl(x, y, z); return cut(sm(sm(a, j, 0.16), b, 0.07), maw(x, y, z), 0.045); };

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
    // Чья это кожа: верха (0), челюсти (1) или брылей (посередине).
    const jawOf = (x, y, z) => { const t = 0.045, a = Math.exp(-max(0, upper(x, y, z)) / t), b = Math.exp(-max(0, low(x, y, z)) / t), j = Math.exp(-max(0, jowl(x, y, z)) / t); return (b + j * 0.45 * ease(-0.2, 0.25, z + 0.25)) / (a + b + j + 1e-9); };

    // ---------- ЧЕРЕП ----------
    // Тот, что внутри и виден в слое «Скелет»: свиной, с клиновидной мордой,
    // скуловыми дугами и пустыми глазницами под те же глаза.
    const skullUp = (x, y, z) => {
        const X = abs(x);
        let d = ell(x, y, z, 0, 0.36, -0.20, 0.44, 0.40, 0.46);
        d = sm(d, cap(x / 1.1, y, z, 0, 0.14, 0.15, 0, 0.02, 0.88, 0.25, 0.155), 0.14);
        d = sm(d, cap(X, y, z, 0.28, 0.02, 0.48, 0.52, 0.06, -0.02, 0.055, 0.06), 0.07);
        d = sm(d, cap(X, y, z, 0.10, 0.58, 0.40, 0.44, 0.54, 0.16, 0.055, 0.05), 0.08);
        for (const e of EYES) d = cut(d, hypot(x - e.c[0], y - e.c[1], z - e.c[2]) - e.r * 0.98, 0.05);
        return cut(d, ell(X, y, z, 0.07, 0.06, 1.02, 0.055, 0.10, 0.16), 0.03);
    };
    const skullLow = (x, y, z) => { const X = abs(x); let d = cap(X, y, z, 0.09, -0.37, 0.80, 0.36, -0.44, 0.16, 0.085, 0.085); d = sm(d, cap(X, y, z, 0.36, -0.44, 0.16, 0.42, 0.0, -0.02, 0.075, 0.05), 0.10); return sm(d, ell(x, y, z, 0, -0.37, 0.80, 0.16, 0.08, 0.10), 0.06); };
    const skull = (x, y, z) => { const p = swing([x, y, z], -OPEN); return min(skullUp(x, y, z), skullLow(p[0], p[1], p[2])); };

    function bake() {
        return {
            skin: skinOf(head, [-1.0, -1.16, -0.86], [1.0, 1.0, 1.30], 0.031, (x, y, z) => [jawOf(x, y, z), 1 - ease(0.005, 0.05, maw(x, y, z))]),
            skull: skinOf(skull, [-0.7, -0.86, -0.78], [0.7, 0.86, 1.14], 0.042, (x, y, z) => { const p = swing([x, y, z], -OPEN); return [skullLow(p[0], p[1], p[2]) < skullUp(x, y, z) ? 1 : 0, 0]; })
        };
    }
    // Точка кожи по лучу снаружи — чтобы посадить волос.
    function root(from, dir) { let p = from.slice(); for (let i = 0; i < 40; i++) { const d = head(p[0], p[1], p[2]); if (d < 0.004) break; p = V.mad(p, dir, d * 0.8); } return p; }

    // ---------- ЗУБЫ ----------
    // Клыки растут из нижней челюсти наружу, один обломан. Передние зубы —
    // вразнобой: прикус тут никому не ставили. [корень, кончик, изгиб, толщина, челюсть]
    const TEETH = [
        [[-0.40, -0.33, 0.72], [-0.50, 0.06, 0.84], [-0.10, 0.02, 0.03], 0.068, 1], [[0.40, -0.33, 0.72], [0.49, -0.09, 0.80], [0.07, 0, 0.02], 0.072, 1, 0.55],
        [[-0.12, -0.33, 0.93], [-0.125, -0.185, 0.95], [0, 0, 0], 0.045, 1, 0.7], [[0.015, -0.335, 0.945], [0.03, -0.205, 0.965], [0, 0, 0], 0.050, 1, 0.7], [[0.16, -0.33, 0.915], [0.175, -0.215, 0.935], [0, 0, 0], 0.040, 1, 0.7],
        [[-0.20, -0.17, 0.80], [-0.21, -0.30, 0.83], [0, 0, 0], 0.048, 0, 0.7], [[-0.065, -0.155, 0.86], [-0.06, -0.325, 0.885], [0, 0, 0], 0.056, 0, 0.75], [[0.08, -0.155, 0.86], [0.085, -0.30, 0.88], [0, 0, 0], 0.052, 0, 0.75], [[0.22, -0.17, 0.78], [0.235, -0.285, 0.80], [0, 0, 0], 0.046, 0, 0.7]
    ];
    function teeth(B) {
        for (const [a, b, c, r, w, blunt] of TEETH) {
            const pts = [], rad = []; for (let i = 0; i <= 7; i++) { const t = i / 7; let p = V.add(V.mix(a, b, t), V.mul(c, 4 * t * (1 - t))); if (w) p = swing(p, OPEN); pts.push(p); const k = blunt || 0; rad.push(r * (i === 7 ? 0.02 : (1 - t * (1 - k)) * (i === 6 && k ? 0.8 : 1))); }
            B.tube(pts, rad, 9, t => [w, 0.35 + 0.65 * ease(0, 0.5, t), t, 1]);
        }
    }

    // ---------- МИМИКА ----------
    // Приказы «мышцам» лица. Правая сторона — со стороны +x.
    //   jaw открыть рот · jx челюсть вбок · jf вперёд · smL/smR уголки рта
    //   snL/snR задрать губу · biL/biR брови у носа · boL/boR брови с краю
    //   upL/upR верхнее веко · loL/loR нижнее · tlL/tlR наклон века
    //   gx/gy взгляд · cross косоглазие · pup зрачок · puff щёки · tongue язык
    //   eaL/eaR уши: −1 прижаты, 0 висят, 1 торчком · tilt/nod/turn голова
    //   flush краснота · drool слюна · sick зелень · sniff нос
    const BASE = { jaw: 0.02, jx: 0.015, jf: 0.02, smL: -0.1, smR: 0.35, snL: 0, snR: 0.1, biL: 0.0, biR: -0.15, boL: 0.55, boR: -0.1, upL: 0.66, upR: 0.46, loL: 0.25, loR: 0.35, tlL: 0.02, tlR: 0.05, gx: 0, gy: 0, cross: 0, pup: 1, puff: 0, tongue: 0, eaL: 0.1, eaR: 0.9, tilt: 0.05, nod: 0, turn: 0, flush: 0, drool: 0, sick: 0, sniff: 0 };
    const MOODS = {
        calm: {},
        lust: { jaw: 0.10, smL: 0.95, smR: 1.1, biL: 0.55, biR: 0.45, boL: 0.35, boR: 0.9, upL: 0.34, upR: 0.38, loL: 0.55, loR: 0.5, tlL: -0.16, tlR: -0.18, pup: 1.45, tongue: 0.42, eaL: 0.5, eaR: 0.8, tilt: 0.20, nod: 0.06, flush: 0.85, turn: 0.1 },
        gluttony: { jaw: 0.56, smL: 0.35, smR: 0.35, biL: 0.8, biR: 0.8, boL: 0.5, boR: 0.5, upL: 1.05, upR: 1.05, loL: 0.05, loR: 0.05, gy: -0.25, cross: 0.12, pup: 1.5, tongue: 1, drool: 1, eaL: 0.5, eaR: 1, tilt: -0.05, nod: 0.10, flush: 0.2 },
        sloth: { jaw: 0.20, smL: -0.5, smR: -0.3, biL: 0.45, biR: 0.35, boL: -0.35, boR: 0.1, upL: 0.10, upR: 0.24, loL: 0.2, loR: 0.15, tlL: -0.14, tlR: -0.12, gy: -0.35, gx: 0.1, pup: 0.9, tongue: 0.3, drool: 0.7, eaL: -0.3, eaR: -0.25, tilt: 0.26, nod: 0.24 },
        greed: { jaw: 0.06, smL: 1.0, smR: 0.7, snL: 0.5, snR: 0.7, biL: -0.55, biR: -0.35, boL: 0.15, boR: 0.55, upL: 0.40, upR: 0.62, loL: 0.75, loR: 0.45, tlL: 0.14, tlR: 0.05, gx: 0.5, gy: -0.05, pup: 0.55, eaL: 0.2, eaR: 1, tilt: -0.12, turn: -0.28, nod: 0.08 },
        pride: { jaw: 0.0, jf: 0.05, smL: -0.15, smR: 0.75, snL: 0.0, snR: 0.15, biL: 0.55, biR: 0.25, boL: 0.35, boR: 1.15, upL: 0.30, upR: 0.38, loL: 0.35, loR: 0.3, tlL: -0.02, tlR: 0.02, gy: -0.42, pup: 0.85, puff: 0.15, eaL: 0.6, eaR: 1, tilt: 0.02, nod: -0.24, turn: 0.10 },
        wrath: { jaw: 0.20, jf: 0.07, smL: -0.75, smR: -0.85, snL: 1.1, snR: 1.2, biL: -1.25, biR: -1.2, boL: 0.25, boR: 0.3, upL: 0.62, upR: 0.56, loL: 0.6, loR: 0.65, tlL: 0.42, tlR: 0.44, cross: 0.10, pup: 0.42, puff: 0.25, eaL: -0.9, eaR: -0.9, nod: 0.18, flush: 1, sniff: 0.6 },
        envy: { jaw: 0.0, jx: -0.05, smL: -0.9, smR: -0.45, snL: 0.35, snR: 0.0, biL: -0.45, biR: 0.1, boL: -0.25, boR: 0.45, upL: 0.36, upR: 0.52, loL: 0.62, loR: 0.5, tlL: 0.12, tlR: 0.06, gx: -0.95, gy: 0.05, pup: 0.7, puff: 0.35, eaL: -0.3, eaR: 0.2, tilt: 0.06, turn: 0.26, nod: 0.05, sick: 1 }
    };
    const mood = k => Object.assign({}, BASE, MOODS[k] || {});

    // ---------- ВЕКИ ----------
    // Толстая складка кожи, которая катается по глазу. Верхнее и нижнее —
    // свои: прищур снизу — это уже другое чувство, чем сонное веко сверху.
    EYES.forEach(e => { e.f = [sin(e.yaw) * cos(e.pitch), sin(e.pitch), cos(e.yaw) * cos(e.pitch)]; e.s = V.norm(V.cross([0, 1, 0], e.f)); e.u = V.cross(e.f, e.s); });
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
                    const lip = max(0, (v - 0.82) / 0.18), fat = top ? 0.16 : 0.13, bag = top ? 0.05 * Math.exp(-Math.pow((t - 0.55) / 0.2, 2)) : 0.10 * Math.exp(-Math.pow((t - 0.62) / 0.22, 2)), R = e.r * (1.045 + fat * Math.pow(t, 0.7) * cos(lip * 1.5) + bag), roll = (top ? -1 : 1) * 0.10 * sin(lip * 1.5);
                    const P = ph + roll, d = [side, cos(a) * sin(P), cos(a) * cos(P)], p = V.add(e.c, V.mul(V.add(V.add(V.mul(e.s, d[0]), V.mul(e.u, d[1])), V.mul(e.f, d[2])), R));
                    B.put(p, [0, 0, 1], [e.c[0] + side * 0.3, top ? t : -t, v], [0, 0.55 + 0.45 * ease(0, 0.6, t), lip, top ? 1 : 0]);
                }
                B.grid(start, NU + 1, NV + 1, top ? 1 : 0);
            }
        });
    }

    // ---------- УШИ ----------
    // Лопух на двух суставах. Левое висит, правое стоит и надорвано. Сами
    // уши ничего не решают: мышца у корня тянет, остальное — инерция.
    const EAR = [{ at: [-0.43, 0.66, -0.16], out: -1, len: 1.02, wid: 0.36 }, { at: [0.40, 0.70, -0.16], out: 1, len: 0.98, wid: 0.35, torn: true }];
    function ears(B, F, sw) {
        EAR.forEach((e, k) => {
            const set = k ? F.eaR : F.eaL, s = sw[k], up = clamp(set, -1, 1.2), NV = 18, NU = 12, o = e.out;
            // Корень смотрит вверх-вбок; дальше ухо гнётся под своим весом.
            let th = 0.55 - 0.50 * max(up, 0) + 0.75 * max(-up, 0) + s[0] * 0.5, bend = (2.15 - 1.65 * clamp(up, -0.3, 1) + s[0] * 1.3) / NV, back = 0.10 + 0.9 * max(-up, 0) + s[1] * 0.4, p = e.at.slice(); const C = [];
            for (let j = 0; j <= NV; j++) {
                const d = V.norm([o * sin(th), cos(th), -back * (1 - j / NV * 0.6) + (up < 0.5 ? 0.22 : 0.05) * j / NV]), wide = V.norm(V.cross(d, [-o * 0.35 * cos(th), 0.15, 1]));
                C.push({ p, d, w: wide, n: V.norm(V.cross(wide, d)) }); p = V.mad(p, d, e.len / NV); th += bend * ease(0.12, 0.45, j / NV) * 1.25;
            }
            for (const face of [1, -1]) {
                const start = B.nv;
                for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
                    const t = j / NV, u = i / NU * 2 - 1, c = C[j]; let w = e.wid * (Math.pow(max(0, sin(Math.PI * Math.pow(t * 0.985 + 0.008, 0.62))), 0.72) * (1 - 0.28 * t) + 0.30 * Math.pow(1 - t, 5));
                    if (e.torn && u > 0) w *= 1 - 0.55 * Math.exp(-Math.pow((t - 0.66) / 0.045, 2)) - 0.18 * Math.exp(-Math.pow((t - 0.44) / 0.03, 2));
                    const cup = (0.20 * (1 - t * 0.75) + 0.05) * (u * u) + 0.02 * sin(u * 7 + t * 5) * u * u + 0.015 * sin(t * 15) * u, rim = Math.pow(1 - u * u, 0.35), th2 = 0.034 * rim * (1 - t * 0.5) + 0.004;
                    const q = V.add(V.mad(c.p, c.w, u * w * (1 - 0.22 * u * u * (1 - t))), V.mul(c.n, cup * o * (o) + face * th2));
                    B.put(q, V.mul(c.n, face), [u, t, k], [0, 0.45 + 0.55 * ease(0, 0.28, t), face > 0 ? 1 : 0, 1 - abs(u)]);
                }
                B.grid(start, NU + 1, NV + 1, face > 0 ? 0 : 1);
            }
        });
    }

    // ---------- ЯЗЫК ----------
    function tongue(B, F, sw) {
        const out = F.tongue, a = F.jaw, pts = [], N = 20, L = 0.62 + 0.62 * out; let p = [0, -0.31, 0.20], th = 0.10 + 0.14 * out; const d = [];
        for (let i = 0; i <= N; i++) { const t = 1 - pow(1 - i / N, 1.7), step = L * (1 - pow(1 - (i + 1) / N, 1.7) - t || 0); pts.push(swing([p[0], p[1], p[2]], a)); const s = p[2] > 0.94 ? 1 : 0; th -= s * (4.6 + sw[1] * 3) * step * max(0, 1 + th / 1.5); p = [p[0] + sw[0] * t * 0.035, p[1] + sin(th) * step, p[2] + cos(th) * step]; if (p[2] < 1.0 && p[2] > 0.5) p[1] = max(p[1], -0.285 + (0.05 + 0.04 * min(1, out * 2)) * ease(0.5, 0.9, p[2])); d.push(t); }
        B.tube(pts, d.map(t => 0.165 * sqrt(max(0, 1 - pow(max(0, (t - 0.74) / 0.26), 2))) + 0.004), 14, t => [0, 0.35 + 0.65 * ease(0.3, 0.75, t), t, 0], [1, 0, 0], 0.36);
    }
    return { OPEN, HINGE, EYES, EAR, BASE, MOODS, mood, bake, root, teeth, lids, ears, tongue, swing, head };
})();
if (typeof window !== 'undefined') window.Worm3DHead = Worm3DHead;
