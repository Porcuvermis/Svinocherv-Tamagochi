// ================= 3D-ЧЕРВЬ: ФИЗИКА ТЕЛА =================
// Тело — цепь колец и голова на конце. Каждое кольцо — настоящее тело: место,
// поворот, масса. Между кольцами — позвонок с мышцами, и мышцы умеют ровно
// два дела: СОГНУТЬ сустав и УКОРОТИТЬ звено. Больше никто никого не двигает.
//
// ---------- ПОЗА — ЭТО ПРИКАЗ МЫШЦАМ, А НЕ КООРДИНАТЫ ----------
// Где окажется червь, решают мышцы, вес, пол и трение. Отпустить мышцы
// (want = 0) — осядет мешком; включить — поднимется сам из того, как лёг.
// Первая модель тянула узлы к готовым координатам, а мышцы лишь рисовали
// сокращение; игрок назвал это «пылью в глаза» — и был прав.
//
// Звено укоротилось — кольцо раздалось: червь полон жидкости, а она не
// сжимается (гидростатический скелет, так устроены настоящие черви).
//
// Вторая попытка (по четыре точки на кольцо и «резинки» между ними) не
// выжила: живот толще, чем звено длинное, на сгибе кольца выворачивались
// наизнанку и тело подбрасывало. Повороты как отдельная величина этого лишены.

const Worm3DSim = (() => {
    const V = {
        add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], mad: (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
        dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
        mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    };
    // Повороты — кватернионами [x, y, z, w].
    const K = {
        mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
        conj: a => [-a[0], -a[1], -a[2], a[3]], axis: (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; },
        norm: a => { const l = Math.hypot(a[0], a[1], a[2], a[3]) || 1; return [a[0] / l, a[1] / l, a[2] / l, a[3] / l]; },
        rot: (q, v) => { const t = V.mul(V.cross(q, v), 2); return V.add(V.mad(v, t, q[3]), V.cross(q, t)); },
        vec: q => { const s = q[3] < 0 ? -2 : 2; return [q[0] * s, q[1] * s, q[2] * s]; },                  // малый поворот как вектор
        turn: (q, w) => K.norm([q[0] + 0.5 * (w[0] * q[3] + w[1] * q[2] - w[2] * q[1]), q[1] + 0.5 * (w[1] * q[3] + w[2] * q[0] - w[0] * q[2]), q[2] + 0.5 * (w[2] * q[3] + w[0] * q[1] - w[1] * q[0]), q[3] - 0.5 * (w[0] * q[0] + w[1] * q[1] + w[2] * q[2])]),
        frame: (x, y, z) => { const t = x[0] + y[1] + z[2]; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; } if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; } const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
    };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

    // ---------- ЧЕРТЁЖ ТЕЛА ----------
    // Толщина по кольцам, от затылка к хвосту. Шеи нет: голова — продолжение
    // червя, такой же ширины, как он сам. Дальше мешок живота и долгий хвост.
    const R0 = [0.55, 0.57, 0.59, 0.61, 0.63, 0.66, 0.70, 0.75, 0.80, 0.84, 0.86, 0.82, 0.73, 0.63, 0.54, 0.465, 0.395, 0.33, 0.27, 0.215, 0.168, 0.126, 0.09, 0.06];
    const N = R0.length, ROOT = 10, DS = 0.315, HEAD = N;
    // Изгиб суставов в покое: вверх и вбок. Осанка владыки: низ отклонён
    // назад, верх навис вперёд — он смотрит на тебя сверху. Хвост подобран
    // кольцом вокруг себя.
    const UP = [-0.30, -0.34, -0.34, -0.30, -0.16, 0.06, 0.32, 0.50, 0.52, 0.42, 0.04, -0.03, -0.03, -0.02, -0.02, -0.01, 0, 0, 0, 0.05, 0.16, 0.30, 0.36];
    const SIDE = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.02, 0.12, 0.24, 0.30, 0.32, 0.33, 0.33, 0.33, 0.33, 0.34, 0.36, 0.40, 0.42, 0.44];
    // Голова: шар столкновений, шейный сустав и кончик рыла в её осях.
    const SKULL = 0.62, NECK = [0, -0.14, -0.60], SNOUT = [0, -0.06, 1.16];
    // Голова продолжает тело: рыло — туда же, куда смотрит хребет, верх — к спине.
    const NAPE = K.axis(0, 1, 0, Math.PI);
    const H = 1 / 360, G = 9.5;

    function create() {
        const n = N + 1, p = [], q = [], p0 = [], q0 = [], m = [], I = [];
        const S = {
            N, R0, t: 0, tone: 1, want: 1, crawl: 0, crawlOn: false, full: 0, air: 0, act: new Float64Array(N), len: new Float64Array(N).fill(DS), fat: new Float64Array(N).fill(1),
            touch: new Float64Array(n), up: new Float64Array(N), side: new Float64Array(N), look: [0, 0, 0], ring: [], head: null, strain: new Float64Array(N), flesh: [], lean: [0, 0]
        };
        const anchor = [], cur = [], post = [];                                     // чего мышца добилась: [вверх, вбок]
        // Первая поза: от живота в обе стороны по заданным изгибам.
        const bend = (u, s) => K.mul(K.axis(1, 0, 0, -u), K.axis(0, 1, 0, s));
        const z0 = V.norm([-0.70, 0, -0.72]), y0 = [0, 1, 0];
        p[ROOT] = [0, R0[ROOT], 0]; q[ROOT] = K.frame(V.cross(y0, z0), y0, z0);
        for (let i = ROOT; i < N - 1; i++) { q[i + 1] = K.mul(q[i], bend(UP[i], SIDE[i])); const a = K.rot(q[i], [0, 0, DS / 2]), b = K.rot(q[i + 1], [0, 0, DS / 2]); p[i + 1] = V.add(p[i], V.add(a, b)); p[i + 1][1] = R0[i + 1]; }
        for (let i = ROOT - 1; i >= 0; i--) { q[i] = K.mul(q[i + 1], K.conj(bend(UP[i], SIDE[i]))); const a = K.rot(q[i + 1], [0, 0, DS / 2]), b = K.rot(q[i], [0, 0, DS / 2]); p[i] = V.sub(p[i + 1], V.add(a, b)); }
        // Голова смотрит вперёд: «вперёд» — куда обращено горло.
        const facing = () => { const a = K.rot(q[ROOT + 1], [0, 0, -1]), l = Math.hypot(a[0], a[2]) || 1; return Math.atan2(a[0] / l, a[2] / l); };
        q[HEAD] = K.axis(0, 1, 0, facing()); p[HEAD] = V.sub(V.mad(p[0], K.rot(q[0], [0, 0, -1]), DS / 2), K.rot(q[HEAD], NECK));
        for (let i = 0; i < n; i++) { const r = i === HEAD ? 0.6 : R0[i]; m[i] = i === HEAD ? 0.50 : r * r * DS * 3.2 * (i >= ROOT - 1 && i < ROOT + 5 ? 1.5 : i < ROOT - 3 ? 0.6 : 1); I[i] = m[i] * (0.4 * r * r + DS * DS / 12); p0[i] = p[i].slice(); q0[i] = q[i].slice(); }
        for (let i = 0; i < N - 1; i++) cur[i] = [UP[i], SIDE[i]];
        // Где груди быть над животом — из самого чертежа: [вперёд, вбок].
        { const f = facing(), b = p[ROOT + 1]; for (const i of [0, 1, 2, 3, 4, HEAD]) { const x = p[i][0] - b[0], z = p[i][2] - b[2]; post[i] = [x * Math.sin(f) + z * Math.cos(f), x * Math.cos(f) - z * Math.sin(f)]; } }
        for (let i = 0; i < N; i++) S.flesh[i] = { o: [0, 0, 0], v: [0, 0, 0], pv: [0, 0, 0] };

        // Сдвиг двух точек друг к другу с учётом массы и плеча.
        function join(a, ra, b, rb, d, l, alpha) {
            if (l < 1e-9) return 0;
            const k = [d[0] / l, d[1] / l, d[2] / l], ca = V.cross(ra, k), cb = V.cross(rb, k), w = 1 / m[a] + V.dot(ca, ca) / I[a] + 1 / m[b] + V.dot(cb, cb) / I[b], f = l / (w + alpha / (H * H));
            p[a] = V.mad(p[a], k, f / m[a]); p[b] = V.mad(p[b], k, -f / m[b]); q[a] = K.turn(q[a], V.mul(ca, f / I[a])); q[b] = K.turn(q[b], V.mul(cb, -f / I[b]));
            return f;
        }
        // Мышцы сустава: довернуть b относительно a до заданного изгиба.
        function flex(a, b, rel, alpha, limit) {
            const e = K.vec(K.mul(q[b], K.conj(K.mul(q[a], rel)))), l = V.len(e); if (l < 1e-9) return 0;
            const w = 1 / I[a] + 1 / I[b]; let f = l / (w + alpha / (H * H));
            // Дальше предела сустав не гнётся ни в каком настроении.
            if (l > limit) f = Math.max(f, (l - limit) / w);
            const k = V.mul(e, f / l); q[a] = K.turn(q[a], V.mul(k, 1 / I[a])); q[b] = K.turn(q[b], V.mul(k, -1 / I[b])); return f;
        }

        function step() {
            S.t += H; const t = S.t;
            S.tone += (S.want - S.tone) * H * (S.want > S.tone ? 2.2 : 10);
            S.crawl += ((S.crawlOn ? 1 : 0) - S.crawl) * H * 3; S.air = Math.max(0, S.air - H);
            const tone = S.tone, slack = 1 - tone;
            for (let i = 0; i < n; i++) {
                const v = V.sub(p[i], p0[i]), w = K.vec(K.mul(q[i], K.conj(q0[i]))), lv = V.len(v), k = Math.min(1, 0.05 / (lv + 1e-9)) * (1 - 0.5 * H), kw = Math.min(1, 0.07 / (V.len(w) + 1e-9)) * (1 - 2 * H);
                p0[i] = p[i]; q0[i] = q[i]; p[i] = [p[i][0] + v[0] * k, p[i][1] + v[1] * k - G * H * H, p[i][2] + v[2] * k]; q[i] = K.turn(q[i], V.mul(w, kw));
            }
            // Волна сокращения бежит по телу: червь ползёт ею и только ею.
            for (let i = 0; i < N; i++) {
                S.act[i] = Math.pow(0.5 + 0.5 * Math.sin(t * 6 + i * 0.68), 2) * S.crawl * ease(ROOT - 4, ROOT, i);
                S.len[i] += (DS * (1 - 0.30 * S.act[i]) - S.len[i]) * H * 24; S.fat[i] = Math.sqrt(DS / S.len[i]);
            }
            const breath = Math.sin(t * 1.75);
            for (let it = 0; it < 2; it++) {
                for (let i = 0; i < N - 1; i++) {
                    // Мышца не сокращается мгновенно: изгиб догоняет приказ. А
                    // без тонуса она такая, какой её согнуло, — поэтому червь
                    // встаёт из того положения, в котором лёг.
                    const c = cur[i], u = UP[i] + S.up[i] + (i < ROOT ? breath * 0.012 : 0), s = (SIDE[i] + S.side[i]) * (i > ROOT ? 1 - 0.8 * S.crawl : 1) + (i > ROOT ? Math.sin(t * 0.8 - i * 0.5) * 0.010 * (i - ROOT) : 0) * (1 - S.crawl);
                    if (!it) {
                        // Хвост медленнее: у него полтора десятка суставов, и скорости
                        // складываются — кончик щёлкал, как кнут (18 ед./с).
                        const sp = 1.1 * H * (i > ROOT ? 0.2 : 1); c[0] += clamp(u - c[0], -sp, sp); c[1] += clamp(s - c[1], -sp, sp);
                        // Ползущий хвост волочится: запоминаем, как он лёг, и после
                        // остановки сворачиваем отсюда, а не отпускаем пружину.
                        const k = Math.max(slack * slack * 0.2, i > ROOT ? S.crawl * 0.15 : 0);
                        if (k > 1e-4) { const r = K.vec(K.mul(K.conj(q[i]), q[i + 1])); c[0] += (-r[0] - c[0]) * k; c[1] += (r[1] - c[1]) * k; }
                    }
                    const thick = Math.pow(R0[i] / 0.6, 3), alpha = (1.3e-3 + 1.6 * Math.pow(slack, 3) + S.crawl * 0.002) / thick * (i > ROOT + 2 ? 2.5 : 1) * (1 + S.crawl * (i > ROOT ? 14 : 0));
                    S.strain[i] = flex(i, i + 1, bend(c[0], c[1]), alpha, 0.85);
                    const ra = K.rot(q[i], [0, 0, S.len[i] / 2]), rb = K.rot(q[i + 1], [0, 0, -S.len[i + 1] / 2]), d = V.sub(V.add(p[i + 1], rb), V.add(p[i], ra)); join(i, ra, i + 1, rb, d, V.len(d), 0);
                }
                // Шея: голову держит ровно вестибулярка, что бы ни делало тело.
                const aim = K.mul(K.axis(0, 1, 0, facing() + S.look[0]), K.mul(K.axis(1, 0, 0, S.look[1]), K.axis(0, 0, 1, S.look[2])));
                flex(0, HEAD, K.mul(K.conj(q[0]), aim), 1.2e-3 + 1.2 * Math.pow(slack, 3), 9);
                flex(0, HEAD, NAPE, 9, 1.25);
                const ra = K.rot(q[0], [0, 0, -DS / 2]), rb = K.rot(q[HEAD], NECK), d = V.sub(V.add(p[HEAD], rb), V.add(p[0], ra)); join(0, ra, HEAD, rb, d, V.len(d), 0);
                // Сам сквозь себя не проходит.
                for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) {
                    const hd = i === HEAD; if (hd ? j < 4 : j < i + 5) continue;
                    const need = (hd ? SKULL * 0.9 : R0[i] * S.fat[i]) + R0[j] * S.fat[j] - 0.06, e = V.sub(p[j], p[i]), l = V.len(e); if (l >= need || (!hd && (j - i) * DS < (R0[i] + R0[j]) * 1.15)) continue;
                    const k = (need - l) / (l + 1e-6) * 0.5 / (1 / m[i] + 1 / m[j]); const a = V.mul(e, -k / m[i]), b = V.mul(e, k / m[j]); p[i] = V.add(p[i], a); p0[i] = V.mad(p0[i], a, 0.85); p[j] = V.add(p[j], b); p0[j] = V.mad(p0[j], b, 0.85);
                }
            }
            // Равновесие: грудь подруливает над животом, живот упирается в пол
            // с той же силой. Толчок ВНУТРЕННИЙ — уехать или взлететь на нём
            // нельзя, и держит только опора: нет касания — нет рефлекса.
            let grip = 0; for (let i = ROOT - 1; i < ROOT + 6; i++) grip = Math.max(grip, S.touch[i]);
            const b = p[ROOT + 1], fw = facing(), kb = 30 * tone * grip * H * H; let px = 0, pz = 0, ty = 0, J = 0; const c = [0, 0]; for (let i = ROOT; i < ROOT + 6; i++) { c[0] += p[i][0] / 6; c[1] += p[i][2] / 6; } for (let i = ROOT; i < ROOT + 6; i++) J += m[i] * (Math.pow(p[i][0] - c[0], 2) + Math.pow(p[i][2] - c[1], 2));
            for (const i of [0, 1, 2, 3, 4, HEAD]) {
                const reach = post[i][0] + S.lean[0] - 0.35 * S.crawl, off = post[i][1] + S.lean[1], gx = Math.sin(fw) * reach + Math.cos(fw) * off, gz = Math.cos(fw) * reach - Math.sin(fw) * off;
                const ex = clamp(gx - p[i][0] + b[0], -0.4, 0.4) * kb - (p[i][0] - p0[i][0] - b[0] + p0[ROOT + 1][0]) * 6 * H * tone * grip, ez = clamp(gz - p[i][2] + b[2], -0.4, 0.4) * kb - (p[i][2] - p0[i][2] - b[2] + p0[ROOT + 1][2]) * 6 * H * tone * grip;
                p[i] = [p[i][0] + ex, p[i][1], p[i][2] + ez]; px += ex * m[i]; pz += ez * m[i]; ty += ((p[i][2] - c[1]) * ex - (p[i][0] - c[0]) * ez) * m[i];
            }
            // И момент возвращает тоже: без этого пара сил крутила червя волчком.
            const mt = m.slice(ROOT, ROOT + 6).reduce((a, x) => a + x, 0), rx = px / mt, rz = pz / mt, mx = c[0], mz = c[1]; for (let i = ROOT; i < ROOT + 6; i++) { ty -= ((p[i][2] - mz) * rx - (p[i][0] - mx) * rz) * m[i]; }
            for (let i = ROOT; i < ROOT + 6; i++) { const ax = p[i][0] - mx, az = p[i][2] - mz, w = ty / J; p[i] = [p[i][0] - rx - az * w, p[i][1], p[i][2] - rz + ax * w]; }
            // Переворот: лежащая часть ставит себя спиной вверх, упираясь в пол.
            for (let i = ROOT - 2; i < N - 2; i++) if (S.touch[i] > 0.2) {
                const Z = K.rot(q[i], [0, 0, 1]), Y = K.rot(q[i], [0, 1, 0]), u = V.norm(V.mad([0, 1, 0], Z, -Z[1])), c = V.dot(V.cross(Y, u), Z), e = V.dot(Y, u) < 0 ? (c < 0 ? -1 : 1) : c, w = V.dot(K.vec(K.mul(q[i], K.conj(q0[i]))), Z);
                q[i] = K.turn(q[i], V.mul(Z, (e * 90 * H * H - w * 9 * H) * tone * Math.max(0, 1 - Z[1] * Z[1] * 2)));
            }
            // Пол.
            for (let i = 0; i < n; i++) {
                S.touch[i] *= 1 - 6 * H;
                const r = i === HEAD ? SKULL * 0.86 : R0[i] * S.fat[i] * 0.97;
                for (const sx of i === HEAD ? [0, 1] : [-0.5, 0.5]) {
                    // Опирается брюхо двумя точками, а не одной: лежащий мешок
                    // расплющен и сам не катится.
                    const a = i === HEAD ? (sx ? V.add(K.rot(q[i], SNOUT), [0, -0.25, 0]) : [0, -r, 0]) : (() => { const X = K.rot(q[i], [1, 0, 0]), Y = K.rot(q[i], [0, 1, 0]), k = Y[1] > 0 ? -0.866 : 0.866; return Y[1] * Y[1] > 0.1 ? V.mad(V.mul(X, sx * r), Y, k * r) : [0, -r, 0]; })();
                    const low = p[i][1] + a[1];
                    // Щетинки: лежащая часть держится за пол.
                    if (low > 0 && low < 0.25 && i >= ROOT && i < N && !S.air) p[i] = V.mad(p[i], [0, 1, 0], -Math.min(low * 0.05, (6 + 16 * S.crawl) * tone * H * H));
                    if (low > 0.004) continue;
                    S.touch[i] = 1; const pen = Math.max(0, -low), ca = [-a[2], 0, a[0]], w = 1 / m[i] + V.dot(ca, ca) / I[i], f = pen / w * 0.5;
                    const up = f / m[i]; p[i] = [p[i][0], p[i][1] + up, p[i][2]]; p0[i] = [p0[i][0], p0[i][1] + up, p0[i][2]]; const tw = V.mul(ca, f / I[i]); q[i] = K.turn(q[i], tw); q0[i] = K.turn(q0[i], tw);
                    const vy = p[i][1] - p0[i][1]; if (vy < 0) p0[i][1] += vy * 0.5;
                    // Трение по Кулону: слабый сдвиг гасит целиком (стоит —
                    // значит стоит), сильный притормаживает. Вперёд червь
                    // скользит, назад цепляется щетинками — на этом и едет.
                    const v = V.add(V.sub(p[i], p0[i]), V.cross(K.vec(K.mul(q[i], K.conj(q0[i]))), a)), l = Math.hypot(v[0], v[2]); if (l < 1e-10) continue;
                    const z = K.rot(q[i], [0, 0, 1]), ahead = -(v[0] * z[0] + v[2] * z[2]) > 0, mu = 2.2 * G * H * H * (1 - S.crawl + S.crawl * (ahead ? 0.05 : 0.70)), k = Math.min(1, mu / l + (ahead ? 1.5 * S.crawl * H : 0)) * 0.5;
                    p[i] = [p[i][0] - v[0] * k, p[i][1], p[i][2] - v[2] * k]; const d = [-v[0] * k, 0, -v[2] * k]; q[i] = K.turn(q[i], V.mul(V.cross(a, d), 0.4 * m[i] / I[i]));
                }
            }
            // Присоска: стоящий червь держится за место, где лёг. Одного трения
            // мало — оно гасит скорость, а не уводит назад, и тело за минуту
            // уползало само собой.
            for (let i = ROOT - 1; i < ROOT + 6; i++) {
                if (S.touch[i] < 0.3 || S.crawl > 0.05 || S.air) { anchor[i] = null; continue; }
                const a = anchor[i] || (anchor[i] = [p[i][0], p[i][2]]), x = p[i][0] - a[0], z = p[i][2] - a[1], l = Math.hypot(x, z); if (l > 0.06) { a[0] += x * (1 - 0.06 / l); a[1] += z * (1 - 0.06 / l); }
                const k = 900 * H * H; p[i] = [p[i][0] - x * k, p[i][1], p[i][2] - z * k];
            }
            // Вязкость ткани: соседи вращаются и едут вместе.
            for (let i = 0; i < N - 1; i++) {
                const wa = K.vec(K.mul(q[i], K.conj(q0[i]))), wb = K.vec(K.mul(q[i + 1], K.conj(q0[i + 1]))), d = V.mul(V.sub(wb, wa), 0.06 + 0.02 * slack), s = I[i] + I[i + 1]; q[i] = K.turn(q[i], V.mul(d, I[i + 1] / s)); q[i + 1] = K.turn(q[i + 1], V.mul(d, -I[i] / s));
            }
            { const wa = K.vec(K.mul(q[0], K.conj(q0[0]))), wb = K.vec(K.mul(q[HEAD], K.conj(q0[HEAD]))), d = V.mul(V.sub(wb, wa), 0.08), s = I[0] + I[HEAD]; q[0] = K.turn(q[0], V.mul(d, I[HEAD] / s)); q[HEAD] = K.turn(q[HEAD], V.mul(d, -I[0] / s)); }
            // Плоть на костях: отстаёт, догоняет, проскакивает и провисает.
            for (let i = 0; i < N; i++) {
                const f = S.flesh[i], v = V.mul(V.sub(p[i], p0[i]), 1 / H), soft = R0[i] / 0.86, k = 260 - 120 * soft, a = V.sub(v, f.pv); f.pv = v;
                for (let j = 0; j < 3; j++) { f.v[j] += -a[j] * 0.75 - (k * f.o[j] + 7.5 * f.v[j] + (j === 1 ? 4 * soft : 0)) * H; f.o[j] = clamp(f.o[j] + f.v[j] * H, -0.22, 0.22); }
            }
        }
        function read() {
            for (let i = 0; i < N; i++) {
                const r = R0[i] * S.fat[i] * (1 + S.full * 0.25 * Math.exp(-Math.pow((i - ROOT - 0.6) / 2.3, 2)) + (S.meal || 0) * 0.32 * Math.exp(-Math.pow((i - ROOT + 2.0) / 1.9, 2)));
                S.ring[i] = { c: p[i], X: K.rot(q[i], [1, 0, 0]), Y: K.rot(q[i], [0, 1, 0]), Z: K.rot(q[i], [0, 0, 1]), r, o: S.flesh[i].o, act: S.act[i] };
            }
            S.head = { c: p[HEAD], q: q[HEAD], X: K.rot(q[HEAD], [1, 0, 0]), Y: K.rot(q[HEAD], [0, 1, 0]), Z: K.rot(q[HEAD], [0, 0, 1]), v: V.mul(V.sub(p[HEAD], p0[HEAD]), 1 / H) };
        }
        S.run = dt => { const k = Math.max(1, Math.round(Math.min(dt, 0.12) / H)); for (let i = 0; i < k; i++) step(); read(); return k; };
        // Толчок в точку: достаётся ближним кольцам и их плоти.
        S.push = (at, d, k) => { for (let i = 0; i < n; i++) { const e = V.sub(p[i], at), w = Math.exp(-V.dot(e, e) * 2.2) * k; p0[i] = V.mad(p0[i], d, -w * H * (i === HEAD ? 0.6 : 1)); if (i < N) S.flesh[i].v = V.mad(S.flesh[i].v, d, w * 1.5); } };
        // Прыжок: отталкивается от пола всем, что на нём лежит.
        S.kick = v => { S.air = 0.45; for (let i = 0; i < n; i++) p0[i] = [p0[i][0], p0[i][1] - v * H, p0[i][2]]; };
        S.facing = facing; read();
        return S;
    }
    return { create, N, R0, ROOT, DS, SKULL, NECK, V, K, clamp, ease };
})();
if (typeof window !== 'undefined') window.Worm3DSim = Worm3DSim;
