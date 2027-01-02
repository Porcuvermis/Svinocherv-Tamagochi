// ================= 3D-ЧЕРВЬ: НУТРО И ДВИЖЕНИЕ =================
// Слои, как в живом теле, и каждый двигает следующий:
//
//   кости   → держат позу: узлы цепочки тянутся к задуманному положению
//   мышцы   → веретёна вокруг костей; сокращаясь, укорачивают звено и
//             толстеют (объём сохраняется) — отсюда и ползание, и рельеф
//   плоть   → масса на пружинах вокруг кости: отстаёт, качается, оседает
//   органы  → кишка-верёвка и мешки, запертые в полости живота
//   кожа    → обтягивает плоть (считает видеокарта) и местами тонкая
//
// Анимация здесь — НЕ дорожки ключей. Задаётся намерение («сократи звено»,
// «подпрыгни»), остальное доделывает физика. Поэтому тычок в живот, прыжок и
// ползание не надо рисовать порознь: это одна и та же каша, которую толкнули.
//
// Инвариант 1 (никаких тикающих таймеров состояния) не про это: здесь только
// вид, наружу ничего не сообщается и не сохраняется.

const Worm3DBody = (() => {
    const G = Worm3DGeo, V = G.V, NB = G.NB, FLOOR = G.FLOOR;
    const DT = 1 / 120, M = 8;                 // шаг физики; мышц вокруг звена
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    // Материалы нутра: по ним шейдер берёт тройку «свет — основа — тень».
    const MAT = { bone: 0, gut: 1, stomach: 2, heart: 3, liver: 4, muscle: 5, tendon: 6, vessel: 7, food: 8 };

    // ---------- СБОРЩИК ЖИВОЙ СЕТКИ ----------
    // Трубки и мешки каждого кадра складываются в один буфер на слой.
    function Builder(maxV, maxI) {
        return {
            v: new Float32Array(maxV * 10), i: new Uint16Array(maxI), nv: 0, ni: 0,
            reset() { this.nv = this.ni = 0; },
            vert(p, n, a, b, c, d) {
                const o = this.nv * 10, v = this.v;
                v[o] = p[0]; v[o + 1] = p[1]; v[o + 2] = p[2]; v[o + 3] = n[0]; v[o + 4] = n[1]; v[o + 5] = n[2];
                v[o + 6] = a; v[o + 7] = b; v[o + 8] = c; v[o + 9] = d;
                return this.nv++;
            },
            // Трубка по ломаной. r — толщина в точке, flat — сплющивание к
            // оси up (мышца и ребро — ленты, а не колбасы), extra — число под
            // краску в точке (сухожилие, сокращение).
            tube(P, r, sides, mat, o) {
                o = o || {};
                const n = P.length, base = this.nv;
                let X = null;
                for (let k = 0; k < n; k++) {
                    const T = V.norm(V.sub(P[Math.min(n - 1, k + 1)], P[Math.max(0, k - 1)]));
                    const up = o.up ? o.up[k] : (X || (Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
                    X = V.norm(V.sub(up, V.mul(T, V.dot(up, T))));
                    const Y = V.cross(T, X), fl = o.flat || 1, ex = o.extra ? o.extra[k] : 0;
                    for (let j = 0; j < sides; j++) {
                        const a = j / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = r[k];
                        const nn = V.norm(V.add(V.mul(X, c / fl), V.mul(Y, s)));
                        this.vert(V.add(P[k], V.add(V.mul(X, c * q * fl), V.mul(Y, s * q))), nn, mat, k / (n - 1), a, ex);
                    }
                }
                for (let k = 0; k < n - 1; k++) for (let j = 0; j < sides; j++) {
                    const a = base + k * sides + j, b = base + k * sides + (j + 1) % sides;
                    this.i[this.ni++] = a; this.i[this.ni++] = b; this.i[this.ni++] = a + sides;
                    this.i[this.ni++] = b; this.i[this.ni++] = b + sides; this.i[this.ni++] = a + sides;
                }
                // Торцы: веером, с нормалью наружу — иначе у рёбер дыры.
                [[0, -1], [n - 1, 1]].forEach(([k, s]) => {
                    const T = V.mul(V.norm(V.sub(P[Math.min(n - 1, k + 1)], P[Math.max(0, k - 1)])), s);
                    const c = this.vert(V.add(P[k], V.mul(T, r[k] * 0.6)), T, mat, k ? 1 : 0, 0, o.extra ? o.extra[k] : 0);
                    for (let j = 0; j < sides; j++) {
                        const a = base + k * sides + j, b = base + k * sides + (j + 1) % sides;
                        this.i[this.ni++] = c; this.i[this.ni++] = s > 0 ? a : b; this.i[this.ni++] = s > 0 ? b : a;
                    }
                });
            },
            // Мешок: сфера, продавленная функцией формы.
            sac(c, X, Y, Z, r, mat, shape, extra) {
                const base = this.nv, A = 18, B = 12;
                for (let i = 0; i <= B; i++) for (let j = 0; j <= A; j++) {
                    const u = i / B * Math.PI, w = j / A * Math.PI * 2;
                    const d = [Math.sin(u) * Math.cos(w), Math.cos(u), Math.sin(u) * Math.sin(w)];
                    const k = shape ? shape(d) : 1, l = [d[0] * r[0] * k, d[1] * r[1] * k, d[2] * r[2] * k];
                    const g = V.norm([d[0] / r[0], d[1] / r[1], d[2] / r[2]]);
                    const W = q => V.add(V.add(V.mul(X, q[0]), V.mul(Y, q[1])), V.mul(Z, q[2]));
                    this.vert(V.add(c, W(l)), V.norm(W(g)), mat, i / B, w, extra || 0);
                }
                // Левая тройка осей выворачивает обход — тушь легла бы на лицо.
                const flip = V.dot(V.cross(X, Y), Z) < 0, put = (a, b, c) => { this.i[this.ni++] = a; this.i[this.ni++] = flip ? c : b; this.i[this.ni++] = flip ? b : c; };
                for (let i = 0; i < B; i++) for (let j = 0; j < A; j++) {
                    const a = base + i * (A + 1) + j, e = a + A + 1;
                    put(a, a + 1, e); put(a + 1, e + 1, e);
                }
            }
        };
    }

    function create() {
        const rest = G.BALLS.map(b => b.slice());
        const bone = rest.map(b => ({ p: b.slice(0, 3), v: [0, 0, 0], a: [0, 0, 0] }));
        const flesh = rest.map(() => ({ o: [0, 0, 0], v: [0, 0, 0] }));
        const balls = rest.map(b => b.slice());              // то, что обтянет кожа
        const L0 = []; for (let i = 0; i < NB - 1; i++) L0.push(V.len(V.sub(rest[i], rest[i + 1])));
        const act = new Float32Array(NB);                    // сокращение звена, 0…1
        const tone = new Float32Array(NB * M * 4);           // рельеф мышц → кожа
        const ring = new Float32Array((G.RINGS + G.CAP) * 4 * 4);
        const layers = { bones: Builder(6000, 30000), organs: Builder(6000, 30000), muscles: Builder(9000, 50000) };

        const S = {
            t: 0, sim: 0, crawl: 0, crawlOn: false, air: 0, airV: 0, belly: 1,
            head: { p: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, v: [0, 0, 0] },
            ear: [{ a: 0, v: 0 }, { a: 0, v: 0 }], look: [0, 0], blink: 0,
            bone, flesh, balls, tone, ring, layers, act, MAT
        };

        // ---------- ОРГАНЫ ----------
        // Кишка — верёвка из узлов. Длиннее живота раз в восемь, поэтому
        // укладывается петлями САМА: рисовать клубок не нужно.
        const GUT = 38, GR = 0.092, GL = 0.135;
        const gut = [], sacs = {
            stomach: { s: 2.72, off: [0.10, 0.02], r: 0.235, p: null, v: [0, 0, 0] },
            heart: { s: 2.34, off: [-0.14, -0.14], r: 0.135, p: null, v: [0, 0, 0] },
            liver: { s: 2.66, off: [-0.24, 0.06], r: 0.20, p: null, v: [0, 0, 0] }
        };

        // ---------- ПОЗА: НАМЕРЕНИЕ ----------
        function want(i, t) {
            const r = rest[i], up = clamp(1 - i / 3, 0, 1);      // 1 у шеи, 0 у живота
            const sway = Math.sin(t * 0.9) * 0.055 + Math.sin(t * 0.37 + 1) * 0.04;
            const q = [r[0] + sway * up, r[1] + Math.sin(t * 1.7 - 0.5) * 0.018 * up, r[2] + Math.sin(t * 0.63) * 0.03 * up];
            if (i > 3) q[0] += Math.sin(t * 0.55 - i * 0.5) * 0.018 * (i - 3), q[2] += Math.cos(t * 0.48 - i * 0.6) * 0.016 * (i - 3);
            if (S.crawl > 0.001) {
                // Ползёт: волна сокращений бежит от хвоста к шее. Сократившееся
                // звено короче и толще, поэтому приподнимается — как у гусеницы.
                const a = act[i] * S.crawl;
                q[1] += a * (i > 3 ? 0.13 : 0.05);
                q[0] += (a - 0.35) * 0.10 * S.crawl; q[2] += (a - 0.35) * 0.05 * S.crawl;
            }
            q[1] += S.air;
            return q;
        }

        function stepBones(t) {
            S.crawl += ((S.crawlOn ? 1 : 0) - S.crawl) * DT * 4;
            for (let i = 0; i < NB; i++) act[i] = Math.pow(Math.max(0, Math.sin(t * 5.2 + i * 0.95)), 1.5) * S.crawl;
            // Прыжок — одна общая высота: кости летят вместе, плоть отстаёт.
            if (S.air > 0 || S.airV > 0) {
                S.airV -= 17 * DT; S.air += S.airV * DT;
                if (S.air <= 0) { S.air = 0; const hit = S.airV; S.airV = 0; bone.forEach((b, i) => { b.v[1] += hit * (i < 3 ? 0.75 - i * 0.15 : 0.1); }); }
            }
            const w = 2 * Math.PI * 3.4, c = 2 * 0.62 * w;
            for (let i = 0; i < NB; i++) {
                const b = bone[i], q = want(i, t), v0 = b.v.slice();
                for (let k = 0; k < 3; k++) { b.v[k] += (w * w * (q[k] - b.p[k]) - c * b.v[k]) * DT; b.p[k] += b.v[k] * DT; }
                for (let k = 0; k < 3; k++) b.a[k] = (b.v[k] - v0[k]) / DT;
            }
            // Длина звена — дело мышц: сокращение укорачивает его на треть.
            for (let it = 0; it < 3; it++) for (let i = 0; i < NB - 1; i++) {
                const A = bone[i].p, B = bone[i + 1].p, d = V.sub(B, A), l = V.len(d) || 1;
                const need = L0[i] * (1 - 0.16 * (act[i] + act[i + 1])), k = (l - need) / l * 0.25;
                for (let j = 0; j < 3; j++) { A[j] += d[j] * k; B[j] -= d[j] * k; }
            }
        }

        // Плоть: смещение от кости на пружине. Живот мягкий и тяжёлый, хвост
        // жёсткий. Раскачивает её ускорение кости — отсюда запаздывание.
        const SOFT = rest.map((b, i) => i === 3 ? [2.5, 0.13] : i === 2 ? [3.6, 0.18] : i === 4 ? [3.2, 0.16] : [5.2, 0.26]);
        function stepFlesh() {
            for (let i = 0; i < NB; i++) {
                const f = flesh[i], [hz, z] = SOFT[i], w = 2 * Math.PI * hz;
                for (let k = 0; k < 3; k++) {
                    f.v[k] += (-w * w * f.o[k] - 2 * z * w * f.v[k] - clamp(bone[i].a[k], -60, 60)) * DT;
                    f.o[k] = clamp(f.o[k] + f.v[k] * DT, -0.3, 0.3);
                }
            }
            const br = Math.sin(S.t * 1.7);
            for (let i = 0; i < NB; i++) {
                const b = balls[i], r0 = rest[i][3];
                // Объём сохраняется: короче звено — толще шар.
                let l = 0, n = 0;
                if (i > 0) { l += V.len(V.sub(bone[i].p, bone[i - 1].p)) / L0[i - 1]; n++; }
                if (i < NB - 1) { l += V.len(V.sub(bone[i].p, bone[i + 1].p)) / L0[i]; n++; }
                let r = r0 * clamp(Math.pow(l / n, -0.5), 0.8, 1.25) * (1 + 0.07 * act[i]);
                r *= 1 + br * (i === 3 ? 0.022 : i === 2 ? 0.016 : 0.004);
                if (i === 3) r *= S.belly;
                r *= 1 - 0.28 * flesh[i].o[1];
                for (let k = 0; k < 3; k++) b[k] = bone[i].p[k] + flesh[i].o[k];
                b[3] = r; b[4] = rest[i][4]; b[5] = rest[i][5];
                // Пол: лежащее не проваливается, а оседает и расползается.
                const lim = FLOOR + r * 0.95;
                if (b[1] < lim && S.air <= 0) { b[3] = r * (1 + 0.10 * clamp((lim - b[1]) / r, 0, 1)); b[1] = FLOOR + b[3] * 0.95; }
            }
        }

        // ---------- ПОЛОСТЬ ----------
        // Полость живота — те же шары, что и кожа, только меньше на толщину
        // стенки. Точка внутри ХОТЯ БЫ ОДНОГО шара — внутри.
        const CAV = [[2, 0.80], [3, 0.90], [4, 0.80], [5, 0.74], [6, 0.66]];
        function keepIn(p, rad, v) {
            let best = 1e9, bi = 0, bk = 0;
            for (const [i, k] of CAV) { const b = balls[i], d = Math.hypot(p[0] - b[0], p[1] - b[1], p[2] - b[2]) - (b[3] * k - rad); if (d < best) { best = d; bi = i; bk = k; } }
            if (best <= 0) return;
            const b = balls[bi], n = V.norm(V.sub(p, b)), R = Math.max(0.02, b[3] * bk - rad);
            for (let k = 0; k < 3; k++) p[k] = b[k] + n[k] * R;
            if (v) { const vn = V.dot(v, n); if (vn > 0) for (let k = 0; k < 3; k++) v[k] -= n[k] * vn * 1.3; }
        }
        const frame = s => {
            const i = clamp(G.ringOf(s), 0, G.RINGS - 1.001), a = Math.floor(i), f = i - a, n = G.RINGS + G.CAP;
            const g = row => { const o = (row * n + a) * 4; return [0, 1, 2].map(k => ring[o + k] + (ring[o + 4 + k] - ring[o + k]) * f); };
            return { c: g(0), X: g(1), Y: g(2), T: g(3) };
        };

        function seedOrgans() {
            const rnd = (() => { let s = 20260817; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
            for (let i = 0; i < GUT; i++) {
                const k = i / (GUT - 1), b = balls[k > 0.86 ? 4 : 3];
                gut.push({ p: [b[0] + (rnd() - 0.5) * 0.7, b[1] + (rnd() - 0.6) * 0.6, b[2] + (rnd() - 0.5) * 0.7], q: null });
                gut[i].q = gut[i].p.slice();
            }
            for (const k in sacs) { const o = sacs[k], f = frame(o.s); o.p = V.add(f.c, V.add(V.mul(f.X, o.off[0]), V.mul(f.Y, o.off[1]))); }
        }

        function stepOrgans() {
            // Мешки подвешены на связках к своему месту позвоночника.
            for (const k in sacs) {
                const o = sacs[k], f = frame(o.s), home = V.add(f.c, V.add(V.mul(f.X, o.off[0]), V.mul(f.Y, o.off[1])));
                const w = 2 * Math.PI * 2.1, z = 0.16;
                for (let j = 0; j < 3; j++) { o.v[j] += (w * w * (home[j] - o.p[j]) - 2 * z * w * o.v[j]) * DT; o.p[j] += o.v[j] * DT; }
                keepIn(o.p, o.r * 0.9, o.v);
            }
            // Кишка: верлет, плавает почти без веса (внутри — жидкость).
            for (const g of gut) for (let j = 0; j < 3; j++) {
                const v = (g.p[j] - g.q[j]) * 0.985; g.q[j] = g.p[j]; g.p[j] += v - (j === 1 ? 1.6 * DT * DT : 0);
            }
            const head = gut[0], st = sacs.stomach.p;
            for (let it = 0; it < 3; it++) {
                for (let j = 0; j < 3; j++) head.p[j] += (st[j] - head.p[j]) * 0.5;
                // Хвост кишки уходит в следующее звено и дальше к хвосту.
                const e = frame(5.1).c; for (let j = 0; j < 3; j++) gut[GUT - 1].p[j] += (e[j] - gut[GUT - 1].p[j]) * 0.5;
                const e2 = frame(4.3).c; for (let j = 0; j < 3; j++) gut[GUT - 5].p[j] += (e2[j] - gut[GUT - 5].p[j]) * 0.12;
                for (let i = 0; i < GUT - 1; i++) {
                    const a = gut[i].p, b = gut[i + 1].p, d = V.sub(b, a), l = V.len(d) || 1, k = (l - GL) / l * 0.5;
                    for (let j = 0; j < 3; j++) { a[j] += d[j] * k; b[j] -= d[j] * k; }
                }
                // Петли не проходят друг сквозь друга — на этом и держится
                // рисунок клубка.
                for (let i = 0; i < GUT; i++) for (let k = i + 2; k < GUT; k++) {
                    const a = gut[i].p, b = gut[k].p, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz;
                    if (l2 > 0.031 || l2 < 1e-9) continue;
                    const l = Math.sqrt(l2), f = (0.176 - l) / l * 0.35;
                    a[0] -= dx * f; a[1] -= dy * f; a[2] -= dz * f; b[0] += dx * f; b[1] += dy * f; b[2] += dz * f;
                }
                for (let i = 1; i < GUT; i++) {
                    for (const k in sacs) {
                        const o = sacs[k], d = V.sub(gut[i].p, o.p), l = V.len(d) || 1, need = o.r + GR * 0.8;
                        if (l < need && i > 1) for (let j = 0; j < 3; j++) gut[i].p[j] += d[j] / l * (need - l) * 0.5;
                    }
                    keepIn(gut[i].p, GR);
                }
            }
        }

        function stepHead() {
            const h = S.head, b = bone[0], t = S.t;
            const to = V.add(b.p, [-rest[0][0], -rest[0][1], -rest[0][2]]), v0 = h.v.slice();
            for (let k = 0; k < 3; k++) { const n = h.p[k]; h.p[k] = to[k]; h.v[k] = (h.p[k] - n) / DT; }
            const ay = clamp((h.v[1] - v0[1]) / DT, -80, 80), ax = clamp((h.v[0] - v0[0]) / DT, -80, 80);
            h.yaw = S.look[0] * 0.7 + Math.sin(t * 0.43) * 0.07; h.pitch = S.look[1] * 0.5 + Math.sin(t * 0.61 + 2) * 0.03;
            h.roll = Math.sin(t * 0.52 + 1) * 0.035 - bone[1].v[0] * 0.05;
            // Уши — хрящ на пружине: рывок головы их треплет, изредка дёргаются.
            S.ear.forEach((e, i) => {
                const tw = Math.pow(Math.max(0, Math.sin(t * 0.71 + i * 2.1)), 40) * Math.sin(t * 34) * 5;
                e.v += (-190 * e.a - 5.5 * e.v - ay * 0.9 + (i ? -1 : 1) * ax * 0.7 + tw * 18) * DT; e.a = clamp(e.a + e.v * DT, -0.7, 0.7);
            });
            const bl = (t * 0.27) % 1; S.blink = bl < 0.035 ? Math.sin(bl / 0.035 * Math.PI) : 0;
        }

        function step() {
            S.t += DT; stepBones(S.t); stepFlesh(); G.rings(balls, ring); stepOrgans(); stepHead();
        }

        // ---------- КОЖА НА ПРОЦЕССОРЕ ----------
        // Та же обтяжка, что в вершинном шейдере (bodyPt в worm3d-gl.js):
        // нужна костям и мышцам, чтобы лежать ПОД кожей, а не рядом с ней.
        function radius(s, th, f) {
            f = f || frame(s);
            const d = V.add(V.mul(f.X, Math.cos(th)), V.mul(f.Y, Math.sin(th))); let t = 0.02;
            for (let i = 0; i < 8; i++) {
                let m = 1e9;
                for (let j = 0; j < NB; j++) {
                    const b = balls[j], q = Math.hypot(f.c[0] + d[0] * t - b[0], f.c[1] + d[1] * t - b[1], f.c[2] + d[2] * t - b[2]) - b[3];
                    const k = b[5], h = Math.max(k - Math.abs(m - q), 0) / k; m = Math.min(m, q) - h * h * k * 0.25;
                }
                t -= m;
            }
            return { r: t, d, c: f.c };
        }
        const under = (s, th, k, f) => { const q = radius(s, th, f); return V.add(q.c, V.mul(q.d, q.r * k)); };

        // ---------- МЫШЦЫ ----------
        // Восемь веретён на звено, от борозды до борозды. Натяжение меряется
        // по месту: на вогнутой стороне изгиба веретено короче — оно и толще.
        const mLen0 = {};
        function buildMuscles(B) {
            const P = 7;
            B.reset();
            for (let i = 1; i <= 7; i++) {
                const fr = []; for (let k = 0; k < P; k++) fr.push(frame(i - 0.52 + k / (P - 1) * 1.04));
                for (let m = 0; m < M; m++) {
                    if (i === 3 && m % 2) continue;             // на животе — через одно
                    const th = (m + 0.5) / M * Math.PI * 2, pts = [], ups = [], r = [], ex = [];
                    for (let k = 0; k < P; k++) {
                        const q = radius(i - 0.52 + k / (P - 1) * 1.04, th, fr[k]), u = k / (P - 1);
                        pts.push(V.add(q.c, V.mul(q.d, q.r * (0.80 + 0.08 * Math.sin(u * Math.PI))))); ups.push(q.d);
                    }
                    let len = 0; for (let k = 1; k < P; k++) len += V.len(V.sub(pts[k], pts[k - 1]));
                    const id = i * M + m; if (!mLen0[id]) mLen0[id] = len;
                    const c = clamp((mLen0[id] - len) / mLen0[id] * 4 + act[i] * 0.9, 0, 1);
                    tone[id * 4] = c;
                    // На животе веретёна узкие: сквозь щели видно органы.
                    const wide = balls[i][3] * (i === 3 ? 0.085 : 0.30) * (1 + 0.35 * c);
                    for (let k = 0; k < P; k++) { const u = k / (P - 1); r.push(wide * (0.16 + 0.84 * Math.pow(Math.sin(Math.PI * clamp(u, 0.02, 0.98)), 0.75))); ex.push(c); }
                    B.tube(pts, r, 8, MAT.muscle, { up: ups, flat: 0.42, extra: ex });
                }
            }
        }
        // Рельеф для кожи нужен всегда, даже когда мышцы не рисуются.
        function toneOnly() {
            for (let i = 1; i <= 7; i++) for (let m = 0; m < M; m++) {
                const th = (m + 0.5) / M * Math.PI * 2, id = i * M + m, a = under(i - 0.5, th, 0.8), b = under(i, th, 0.88), c = under(i + 0.5, th, 0.8);
                const len = V.len(V.sub(a, b)) + V.len(V.sub(b, c)), key = 'q' + id; if (!mLen0[key]) mLen0[key] = len;
                tone[id * 4] = clamp((mLen0[key] - len) / mLen0[key] * 4 + act[i] * 0.9, 0, 1);
            }
        }

        // ---------- КОСТИ ----------
        function buildBones(B) {
            B.reset();
            const N = 27;
            for (let i = 0; i < N; i++) {
                const s = 0.35 + i / (N - 1) * (NB - 1.75), f = frame(s), q = radius(s, Math.PI / 2, f);
                const c = V.add(f.c, V.mul(f.Y, q.r * 0.46)), k = clamp(q.r * 0.235, 0.025, 0.11);
                B.tube([-0.62, -0.3, 0, 0.3, 0.62].map(z => V.add(c, V.mul(f.T, z * k * 1.25))), [1, 0.86, 0.72, 0.86, 1].map(z => z * k), 9, MAT.bone, { up: Array(5).fill(f.X) });
                // Остистый отросток к спине и два поперечных.
                B.tube([0.5, 1.2, 1.9].map(z => V.add(V.add(c, V.mul(f.Y, z * k)), V.mul(f.T, z * k * 0.35))), [0.42 * k, 0.3 * k, 0.17 * k], 6, MAT.bone);
                [-1, 1].forEach(e => B.tube([0.6, 1.25, 1.8].map(z => V.add(V.add(c, V.mul(f.X, e * z * k)), V.mul(f.Y, 0.1 * k))), [0.36 * k, 0.24 * k, 0.16 * k], 6, MAT.bone));
            }
            // Рёбра: от позвонка по стенке к брюху, с уклоном назад.
            for (let i = 0; i < 6; i++) [-1, 1].forEach(e => {
                const s0 = 2.3 + i * 0.235, pts = [], r = [], long = 1 - Math.abs(i - 2.3) * 0.10;
                for (let k = 0; k <= 11; k++) {
                    const u = k / 11, th = Math.PI / 2 + e * (0.16 + u * 2.25 * long), s = s0 + u * 0.42;
                    const q = radius(s, th); pts.push(V.add(q.c, V.mul(q.d, q.r * (0.62 + 0.26 * Math.min(1, u * 3.2)))));
                    r.push(0.027 * (1 - 0.35 * u) * (1 + 0.5 * Math.pow(u, 12)));
                }
                B.tube(pts, r, 7, MAT.bone);
            });
        }

        function buildOrgans(B) {
            B.reset();
            const f = frame(2.7), t = S.t;
            // Пищевод: от глотки к желудку.
            const es = []; for (let i = 0; i <= 9; i++) { const q = frame(0.4 + i / 9 * 1.95); es.push(V.add(q.c, V.mul(q.Y, -0.05))); }
            es.push(V.mix(es[9], sacs.stomach.p, 0.5), sacs.stomach.p);
            B.tube(es, es.map((_, i) => 0.058 * (1 + 0.22 * Math.sin(i * 1.3 - t * 2.2))), 10, MAT.gut);
            const h = sacs.heart, beat = Math.pow(Math.max(0, Math.sin(t * 6.2)), 6) + 0.5 * Math.pow(Math.max(0, Math.sin(t * 6.2 - 0.9)), 6), hr = h.r * (1 + 0.16 * beat);
            B.sac(h.p, f.X, V.mul(f.T, -1), f.Y, [hr, hr * 1.2, hr * 0.9], MAT.heart, d => 1 - 0.34 * Math.max(0, -d[1]) * Math.abs(d[0]) - 0.16 * Math.exp(-d[0] * d[0] * 14) * Math.max(0, d[1]), beat);
            [-1, 1].forEach(e => B.tube([0, 1, 2, 3].map(k => V.add(h.p, V.add(V.mul(f.T, -hr * (0.9 + k * 0.5)), V.mul(f.X, e * (0.03 + k * k * 0.014))))), [0.04, 0.034, 0.028, 0.02], 7, MAT.vessel));
            const st = sacs.stomach, sv = st.v, sq = 1 + clamp(-sv[1] * 0.06, -0.15, 0.15);
            B.sac(st.p, f.X, f.T, f.Y, [st.r * 1.12 * sq, st.r * 0.95 / sq, st.r], MAT.stomach, d => 1 + 0.16 * d[0] - 0.18 * Math.max(0, -d[0]) * Math.max(0, d[1]));
            const lv = sacs.liver;
            B.sac(lv.p, f.X, f.T, f.Y, [lv.r * 0.95, lv.r * 1.2, lv.r * 0.72], MAT.liver, d => 1 - 0.22 * Math.exp(-Math.pow(d[1] - 0.1, 2) * 30) * Math.max(0, -d[2] + 0.5));
            // Кишка: сглаженная верёвка с волной перистальтики.
            const pts = [], r = [], g = k => gut[clamp(k, 0, GUT - 1)].p;
            for (let i = 0; i < GUT - 1; i++) for (let k = 0; k < 4; k++) {
                const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), u = k / 4, u2 = u * u, u3 = u2 * u;
                pts.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u3)));
            }
            pts.forEach((_, i) => { const u = i / pts.length; r.push(GR * (1 - 0.3 * smoothEnd(u)) * (1 + 0.13 * Math.sin(i * 0.72 - t * 2.6) + 0.05 * Math.sin(i * 2.9))); });
            B.tube(pts, r, 10, MAT.gut);
        }
        const smoothEnd = u => clamp((u - 0.8) * 5, 0, 1);

        S.update = (now, need) => {
            // Пауза (свёрнутое окно) не догоняется: иначе физика взорвётся.
            let n = Math.round((now - S.sim) / DT); if (n > 30 || n < 0) n = 2; S.sim = now;
            for (let i = 0; i < n; i++) step();
            if (need.muscles) buildMuscles(layers.muscles); else toneOnly();
            if (need.bones) buildBones(layers.bones);
            if (need.organs) buildOrgans(layers.organs);
            return n;
        };
        S.jump = v => { if (S.air <= 0) { S.airV = v || 5.2; } };
        // Тычок: p — точка тела, d — куда толкнули. Плоть получает удар
        // напрямую, кость — слабее: мягкое проминается, скелет держит.
        S.poke = (p, d, k) => {
            for (let i = 0; i < NB; i++) {
                const q = V.len(V.sub(balls[i], p)), w = Math.exp(-q * q * 2.2) * (k || 3.2);
                for (let j = 0; j < 3; j++) { flesh[i].v[j] += d[j] * w; bone[i].v[j] += d[j] * w * 0.45; }
            }
            for (const g of gut) { const q = V.len(V.sub(g.p, p)), w = Math.exp(-q * q * 2.5) * 0.02; for (let j = 0; j < 3; j++) g.q[j] -= d[j] * w; }
        };
        S.earKick = k => S.ear.forEach((e, i) => { e.v += k * (i ? -1 : 1); });

        stepFlesh(); G.rings(balls, ring); seedOrgans();
        for (let i = 0; i < 420; i++) step();
        S.t = 0;
        return S;
    }
    return { create, MAT, DT };
})();
if (typeof window !== 'undefined') window.Worm3DBody = Worm3DBody;
