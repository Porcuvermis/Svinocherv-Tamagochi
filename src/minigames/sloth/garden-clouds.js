// ================= ЛЕНЬ: РАМКА ОКНА ИЗ ОБЛАКОВ =================
// Шкурка окна (MinigameWindow.attach, опция skin; CLAUDE.md, инвариант 8;
// docs/plan/33-sloth-redraw.md, задача 6). Материал лени — облака: мягкие,
// пушистые, нежные, на них и валяются. Сначала рамка была из листвы, игрок
// попросил облака.
//
// ---------- ПОЧЕМУ ОБЛАКО ТАКОЕ (третья попытка) ----------
// 1) Клубы-круги с размытым краем — «разблюренные круги, это не облака».
// 2) Рисованные кучевые из кругов с контуром — «комочки из кружочков, ещё
//    хуже». Любое облако, собранное из кругов, глаз раскладывает обратно на
//    круги: дуга окружности — самая узнаваемая линия на свете.
// 3) Теперь облако — ПОЛЕ ПЛОТНОСТИ, вылепленное шумом (docs/traps.md, п. 176):
//    форма (огибающая) + «капуста» — модуль градиентного шума, у него
//    круглые бугры и острые складки между ними, как у кучевого облака. Край —
//    где плотность падает до нуля: рваный, пушистый, ни одной дуги. Объём —
//    освещение рельефа: высота растёт внутрь облака, нормаль по разности
//    высот, свет заката слева сверху; макушка клуба тёплая, складка и низ —
//    сиреневые. Крупные клубы — от крупного шума, мелкая рвань — только по
//    краю (мелкий шум в рельефе давал мятую бумагу).
//
// ДЁШЕВО: поле считается один раз — рамка в простое кусками по строкам
// (drawGen), облака перехода — в атлас (garden-clouds-veil.js). Дальше
// только готовые картинки.
//
// Всё из зерна: раскладка не меняется от запуска к запуску.
const GardenClouds = {
    // Окно уменьшается равномерно; верх = низ, когда top = (844 − 800·k)/2,
    // k = (390 − 2·side)/390. Бока 24 → k = 0,877 → верх = низ = 71. Полка с
    // инструментами остаётся над нижней кромкой (tools/test-stage-fit.js).
    rim: { side: 24, top: 71 },
    cross: { x: 352, y: 37, size: 44 },
    CORNER: 18,
    SEED: 5101,
    // Насколько облако МОЖЕТ заходить за кромку окна на сцену. Сверху под
    // кромкой шкала лени, снизу — кнопка магазина: больше восьми закрывает их.
    PROT: 8,
    ROWS: 6,           // строк поля за один кусок генератора

    get bg() { return gdMix(PALETTE.garden.cloud.shade, PALETTE.garden.cloud.mid, 0.4); },
    inner() { return MinigameWindow.skinGeometry(this).inner; },
    reach() { return this.PROT + 4; },
    rimScale(scale) { return Math.min(2, scale); },

    // ---------- ШУМ ----------
    // Градиентный шум (Перлин) на своей перестановке из зерна.
    initNoise() {
        if (this._perm) return;
        const r = gdRng(this.SEED + 7), a = [], p = new Uint8Array(512);
        for (let i = 0; i < 256; i++) a.push(i);
        for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
        for (let i = 0; i < 512; i++) p[i] = a[i & 255];
        this._perm = p;
    },
    noise(x, y) {
        const P = this._perm, X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, xi = X & 255, yi = Y & 255;
        const g = (h, gx, gy) => {
            switch (h & 7) {
                case 0: return gx + gy; case 1: return -gx + gy; case 2: return gx - gy; case 3: return -gx - gy;
                case 4: return gx; case 5: return -gx; case 6: return gy; default: return -gy;
            }
        };
        const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
        const a = g(P[P[xi] + yi], xf, yf), b = g(P[P[xi + 1] + yi], xf - 1, yf);
        const c = g(P[P[xi] + yi + 1], xf, yf - 1), d = g(P[P[xi + 1] + yi + 1], xf - 1, yf - 1);
        const x1 = a + u * (b - a), x2 = c + u * (d - c);
        return (x1 + v * (x2 - x1)) * 0.7;
    },
    // «Капуста»: сумма |шума| по октавам. soft — сглаженный модуль: им
    // считается рельеф, чтобы складка не резала свет ножом.
    billow(x, y, oct, soft) {
        let s = 0, a = 1, f = 1, n = 0;
        for (let o = 0; o < oct; o++) {
            const v = this.noise(x * f, y * f);
            s += a * (soft ? Math.sqrt(v * v + 0.004) : Math.abs(v));
            n += a; a *= 0.5; f *= 2.03;
        }
        return s / n;
    },

    // ---------- ЦВЕТ ----------
    colors() {
        if (this._cols) return this._cols;
        const k = PALETTE.garden, c = k.cloud;
        return (this._cols = {
            lit: gdHex(gdMix(c.lit, k.sun.glow, 0.3)),
            mid: gdHex(gdMix(c.mid, c.lit, 0.5)),
            sh: gdHex(gdMix(c.shade, c.mid, 0.25)),
            deep: gdHex(gdMix(c.shade, k.dusk.zenith, 0.4))
        });
    },

    // ---------- ПОЛЕ → КАРТИНКА ----------
    // box — прямоугольник в единицах сцены, px — точек на единицу.
    // o.env(x, y) — огибающая (≤ 0 снаружи), o.cap(x, y, D, P) — поправка
    // плотности (запреты, дыры), o.low(x, y) — сколько тени снизу (0..1),
    // o.f1 / o.f2 — частоты крупных клубов и мелкой рвани, o.relief —
    // крутизна рельефа, o.amp — сила клубов. Генератор: режется по строкам.
    // Готовый холст — в out.cv.
    *bake(box, px, o, out) {
        this.initNoise();
        const W = Math.max(1, Math.ceil(box.w * px)), H = Math.max(1, Math.ceil(box.h * px));
        const D = new Float32Array(W * H), Hh = new Float32Array(W * H), Pf = new Float32Array(W * H);
        const f1 = o.f1 || 0.024, f2 = o.f2 || 0.1, amp = o.amp == null ? 0.75 : o.amp;
        // Сдвиг шума: у облаков покрова одна система координат, без сдвига
        // у всех вышла бы одна и та же «капуста».
        const ox = (o.ox || 0) + 31.7, oy = (o.oy || 0) + 11.3;
        for (let j = 0; j < H; j++) {
            const y = box.y + (j + 0.5) / px;
            for (let i = 0; i < W; i++) {
                const x = box.x + (i + 0.5) / px, k = j * W + i;
                const e = o.env(x, y);
                if (e < -0.75) { D[k] = -1; continue; }
                const P = this.billow(x * f1 + ox, y * f1 + oy, 3);
                const q = this.billow(x * f2 + 5.1, y * f2 + 77.2, 2);
                let v = e + amp * (P - 0.28) + 0.16 * (q - 0.3);
                if (o.cap) v = o.cap(x, y, v, P);
                D[k] = v;
                if (v > 0) { Pf[k] = P; Hh[k] = Math.max(0, e * 0.5 + this.billow(x * f1 + ox, y * f1 + oy, 3, true) * 0.9); }
            }
            if (j % this.ROWS === this.ROWS - 1) yield;
        }
        const C = this.colors(), cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const g = cv.getContext('2d'), img = g.createImageData(W, H), d = img.data;
        const Lx = -0.5, Ly = -0.62, Lz = 0.6, s = (o.relief || 18) * px, ST = Math.max(1, Math.round(px));
        const hh = (i, j) => {
            i = i < 0 ? 0 : i >= W ? W - 1 : i; j = j < 0 ? 0 : j >= H ? H - 1 : j;
            const k = j * W + i, v = D[k];
            return v > 0 ? Math.sqrt(Hh[k]) * Math.min(1, v / 0.25) : 0;
        };
        const sm = (a, b, t) => { t = (t - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
        let i0 = W, i1 = -1, j0 = H, j1 = -1;
        for (let j = 0; j < H; j++) {
            for (let i = 0; i < W; i++) {
                const k = j * W + i, v = D[k], q = k * 4;
                if (v <= 0) continue;
                const dx = (hh(i + ST, j) - hh(i - ST, j)) * s / (2 * ST), dy = (hh(i, j + ST) - hh(i, j - ST)) * s / (2 * ST);
                const nl = Math.sqrt(dx * dx + dy * dy + 1);
                // Свет относительно «лицом к зрителю»: плюс — скат к солнцу.
                const t = (-dx * Lx - dy * Ly + Lz) / nl - Lz;
                let A, B, m;
                if (t > 0) { A = C.mid; B = C.lit; m = Math.min(1, t / 0.28); } else { A = C.mid; B = C.sh; m = Math.min(1, -t / 0.45); }
                let r = A[0] + (B[0] - A[0]) * m, gg = A[1] + (B[1] - A[1]) * m, b = A[2] + (B[2] - A[2]) * m;
                // Складка между клубами и низ облака уходят в сирень.
                const crease = 1 - sm(0.04, 0.22, Pf[k]);
                const low = o.low ? o.low(box.x + (i + 0.5) / px, box.y + (j + 0.5) / px) : 0;
                const z = Math.min(0.85, crease * 0.45 + low * 0.55);
                r += (C.deep[0] - r) * z; gg += (C.deep[1] - gg) * z; b += (C.deep[2] - b) * z;
                d[q] = r; d[q + 1] = gg; d[q + 2] = b; d[q + 3] = 255 * sm(0, 0.09, v);
                if (d[q + 3] > 24) { if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
            }
            if (j % (this.ROWS * 2) === this.ROWS * 2 - 1) yield;
        }
        g.putImageData(img, 0, 0);
        out.cv = cv;
        // Где облако на самом деле (а не коробка): по этим краям рамка
        // ставит облака вплотную к окну, не заходя на сцену дальше PROT.
        out.ext = { l: box.x + i0 / px, r: box.x + (i1 + 1) / px, t: box.y + j0 / px, b: box.y + (j1 + 1) / px };
    },

    // ---------- РАМКА ----------
    // Рамка — те же кучевые облака, что и в переходе (атлас), только мельче:
    // поле шума вдоль краёв (первая проба) вышло ровной мятой «шерстью» —
    // облако читается силуэтом клуба и тенью под ним, а у сплошной полосы
    // нет ни того, ни другого. Ряды вдоль краёв, нижнее облако поверх
    // верхнего (как в покрове). Ближние к окну встают по своему настоящему
    // краю (ext) ровно на PROT внутрь — дальше там шкала и кнопка магазина.
    rimClouds() {
        if (!this._rc) for (const _ of this.rimGen()) { /* до конца */ }
        return this._rc;
    },
    *rimGen() {
        if (this._rc) return;
        this.sprites();
        const r = gdRng(this.SEED + 55), I = this.inner(), S = this._sprites, W = STAGE_W, H = STAGE_H;
        const P = this.PROT - 1, out = [];
        const k = () => Math.floor(r() * S.length);
        // Облако к кромке окна: по настоящему краю формы, на P внутрь.
        const place = (side, x, y, s) => {
            const n = k(), e = S[n].ext;
            if (side === 'top') y = I.y0 + P - e.b * s;
            else if (side === 'bottom') y = Math.max(y, I.y1 - P - e.t * s);
            else if (side === 'left') { x = I.x0 + P - e.r * s; y += 0.3 * (e.b - e.t) * s; }
            else { x = I.x1 - P - e.l * s; y += 0.3 * (e.b - e.t) * s; }
            out.push({ x, y, s, shape: n });
        };
        // Верх и низ: дальний ряд у края экрана и ближний к окну.
        for (const top of [true, false]) {
            for (const row of [1, 0]) {
                const s0 = 0.6 + row * 0.08, step = 84 + row * 12;
                for (let x = -24 + r() * 30 + row * step / 2; x < W + 30; x += step * (0.8 + r() * 0.4)) {
                    const s = s0 * (0.88 + r() * 0.24);
                    if (row && top) out.push({ x, y: I.y0 - 34 - r() * 14, s, shape: k() });
                    else if (row) place('bottom', x, H + 16 + r() * 10, s);
                    else place(top ? 'top' : 'bottom', x, 0, s);
                }
            }
        }
        // Бока: облака, вылезающие из-за края экрана. Крупный клуб и за ним
        // один-два мелких: ровный столбик одинаковых (первая версия, шаг
        // 40–54, масштаб 0,5) читался стопкой булок, а не облаками.
        for (const side of ['left', 'right']) {
            let y = I.y0 + 10 + r() * 14, small = 0;
            while (y < I.y1 + 20) {
                const big = small >= 1 + (r() < 0.5 ? 1 : 0);
                const sc = big ? 0.62 + r() * 0.14 : 0.36 + r() * 0.12;
                place(side, 0, y, sc);
                small = big ? 0 : small + 1;
                y += (big ? 62 : 32) * (0.85 + r() * 0.3);
            }
        }
        // Широкие щели у кромки окна закрываются облачком: в них виднелся
        // длинный прямой кусок границы окна. Узкие оставлены — сквозь них
        // небо, и облака читаются по одному. Закрыть всё сплошь (первая
        // проба) — бока слиплись в ровную «вату», силуэтов не стало.
        const ring = this.edgeRing(), K = 0.5, cv = document.createElement('canvas');
        cv.width = W * K; cv.height = H * K;
        const g = cv.getContext('2d', { willReadFrequently: true });
        for (let pass = 0; pass < 3; pass++) {
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, cv.width, cv.height);
            g.setTransform(K, 0, 0, K, 0, 0);
            out.forEach(it => this.put(g, it));
            const d = g.getImageData(0, 0, cv.width, cv.height).data, runs = [];
            let run = null;
            ring.forEach(p => {
                const a = d[(Math.floor(p.y * K) * cv.width + Math.floor(p.x * K)) * 4 + 3];
                if (a >= 250 || (run && run[0].side !== p.side)) { if (run) runs.push(run); run = null; }
                if (a < 250) (run || (run = [])).push(p);
            });
            if (run) runs.push(run);
            const wide = runs.filter(q => q.length >= 6);
            wide.forEach(q => {
                const p = q[q.length >> 1];
                const s = (p.side === 'left' || p.side === 'right' ? 0.44 : 0.52) * (0.88 + r() * 0.24);
                place(p.side, p.x, p.side === 'bottom' ? 0 : p.y, s);
            });
            if (!wide.length) break;
            yield;
        }
        cv.width = cv.height = 0;
        out.sort((a, b) => a.y - b.y);
        this._rc = out;
    },
    // Точки кольцом вокруг окна, в полутора единицах снаружи, шаг 4.
    edgeRing() {
        const I = this.inner(), R = this.CORNER, o = 1.5, pts = [], st = 4;
        const line = (x0, y0, x1, y1, side) => {
            const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / st));
            for (let i = 0; i <= n; i++) pts.push({ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n, side });
        };
        const arc = (cx, cy, a0, a1) => {
            const n = Math.max(2, Math.round((R + o) * Math.abs(a1 - a0) / st));
            for (let i = 0; i <= n; i++) {
                const a = a0 + (a1 - a0) * i / n, nx = Math.cos(a), ny = Math.sin(a);
                pts.push({ x: cx + nx * (R + o), y: cy + ny * (R + o),
                           side: Math.abs(nx) > Math.abs(ny) ? (nx < 0 ? 'left' : 'right') : (ny < 0 ? 'top' : 'bottom') });
            }
        };
        const h = Math.PI / 2;
        line(I.x0 + R, I.y0 - o, I.x1 - R, I.y0 - o, 'top');
        arc(I.x1 - R, I.y0 + R, -h, 0);
        line(I.x1 + o, I.y0 + R, I.x1 + o, I.y1 - R, 'right');
        arc(I.x1 - R, I.y1 - R, 0, h);
        line(I.x1 - R, I.y1 + o, I.x0 + R, I.y1 + o, 'bottom');
        arc(I.x0 + R, I.y1 - R, h, 2 * h);
        line(I.x0 - o, I.y1 - R, I.x0 - o, I.y0 + R, 'left');
        arc(I.x0 + R, I.y0 + R, 2 * h, 3 * h);
        return pts;
    },
    // Крест — две перекладины из того же облачного вещества, мелкими клубами.
    crossOpts() {
        const C = this.cross, L = C.size * 0.3, w = C.size * 0.13;
        const seg = (x, y, ax, ay) => {
            const t = Math.max(-L, Math.min(L, (x - C.x) * ax + (y - C.y) * ay));
            return Math.hypot(x - C.x - ax * t, y - C.y - ay * t);
        };
        const k = Math.SQRT1_2;
        return {
            env: (x, y) => (w - Math.min(seg(x, y, k, k), seg(x, y, k, -k))) / w * 1.1,
            f1: 0.09, f2: 0.22, amp: 0.35, relief: 9
        };
    },
    // Просвет неба под крестом. Ровный круг с тенью по краю (первая
    // версия) читался наклейкой поверх облаков. Теперь край круга закрывают
    // мелкие облака кольцом — их клубы заходят в просвет, и он становится
    // щелью между облаками неправильной формы. Тень — под ними.
    HOLE: { r: 0.62, puffs: 9, s0: 0.14, s1: 0.19, in: 0.16 },
    paintSkyHole(g) {
        const C = this.cross, k = PALETTE.garden, H = this.HOLE, R = C.size * H.r;
        const sky = g.createRadialGradient(C.x - R * 0.3, C.y - R * 0.35, R * 0.1, C.x, C.y, R);
        sky.addColorStop(0, k.sky[500]);
        sky.addColorStop(1, k.sky[700]);
        g.fillStyle = sky;
        g.beginPath(); g.arc(C.x, C.y, R, 0, Math.PI * 2); g.fill();
        const sh = gdMix(k.cloud.shade, k.dusk.zenith, 0.5), ring = g.createRadialGradient(C.x, C.y, R * 0.45, C.x, C.y, R);
        ring.addColorStop(0, gdA(sh, 0));
        ring.addColorStop(1, gdA(sh, 0.5));
        g.fillStyle = ring; g.fill();
        // Кольцо облачков: каждое — серединой на окружности чуть внутри
        // края, так что внутрь заходит его край, а не вся картинка.
        const r = gdRng(this.SEED + 77), S = this._sprites, its = [];
        for (let i = 0; i < H.puffs; i++) {
            const a = (i + 0.3 * (r() - 0.5)) / H.puffs * Math.PI * 2, n = Math.floor(r() * S.length), e = S[n].ext;
            const s = H.s0 + r() * (H.s1 - H.s0);
            const cx = C.x + Math.cos(a) * R * (1 + H.in), cy = C.y + Math.sin(a) * R * (1 + H.in);
            its.push({ x: cx - (e.l + e.r) / 2 * s, y: cy - (e.t + e.b) / 2 * s, s, shape: n });
        }
        its.sort((a, b) => a.y - b.y).forEach(it => this.put(g, it));
    },
    paintBg(g) {
        const I = this.inner(), R = this.CORNER, k = PALETTE.garden;
        // Подложка под облаками — глубокая сиреневая тень: в редких щелях
        // между клубами она читается как тень, а не как дыра в небо.
        g.fillStyle = gdMix(k.cloud.shade, k.dusk.zenith, 0.35);
        g.beginPath();
        g.rect(-2, -2, STAGE_W + 4, STAGE_H + 4);
        if (g.roundRect) g.roundRect(I.x0, I.y0, I.x1 - I.x0, I.y1 - I.y0, R); else g.rect(I.x0, I.y0, I.x1 - I.x0, I.y1 - I.y0);
        g.fill('evenodd');
    },
    // Облака отбрасывают на сад лёгкую тень по кромке окна.
    paintRimShade(g) {
        const I = this.inner(), k = PALETTE.garden, sh = gdMix(k.cloud.shade, k.dusk.zenith, 0.5), d = 11;
        const band = (x0, y0, x1, y1, gx0, gy0, gx1, gy1) => {
            const gr = g.createLinearGradient(gx0, gy0, gx1, gy1);
            gr.addColorStop(0, gdA(sh, 0.3)); gr.addColorStop(1, gdA(sh, 0));
            g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        };
        band(I.x0, I.y0, I.x1, I.y0 + d, 0, I.y0, 0, I.y0 + d);
        band(I.x0, I.y1 - d, I.x1, I.y1, 0, I.y1, 0, I.y1 - d);
        band(I.x0, I.y0, I.x0 + d, I.y1, I.x0, 0, I.x0 + d, 0);
        band(I.x1 - d, I.y0, I.x1, I.y1, I.x1, 0, I.x1 - d, 0);
    },
    *drawGen(g, scale) {
        // Атлас облаков нужен и рамке, и переходу — печётся здесь, кусками.
        yield* this.bakeSprites(this.SPRITE_PX);
        const C = this.cross, s = C.size * 0.5, cbox = { x: C.x - s, y: C.y - s, w: s * 2, h: s * 2 }, cout = {};
        yield* this.bake(cbox, Math.max(this.rimScale(scale), 3), this.crossOpts(), cout);
        // Куски помельче: раскладка с добором щелей и сотня картинок за раз —
        // это 120 мс под 4× замедлением (замер), кадр комнаты дёрнулся бы.
        yield* this.rimGen();
        const L = this._rc;
        g.clearRect(0, 0, STAGE_W, STAGE_H);
        this.paintBg(g);
        this.paintRimShade(g);
        yield;
        for (let i = 0; i < L.length; i++) { this.put(g, L[i]); if (i % 8 === 7) yield; }
        yield;
        this.paintSkyHole(g);
        g.drawImage(cout.cv, cbox.x, cbox.y, cbox.w, cbox.h);
        cout.cv.width = cout.cv.height = 0;
        yield;
    }
};
