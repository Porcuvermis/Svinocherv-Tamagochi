// ================= ЛЕНЬ: РАМКА ОКНА ИЗ ОБЛАКОВ =================
// Шкурка окна (MinigameWindow.attach, опция skin; CLAUDE.md, инвариант 8;
// docs/plan/33-sloth-redraw.md, задача 6). Материал лени — облака: мягкие,
// пушистые, нежные, на них и валяются. Сначала рамка была из листвы, игрок
// попросил облака.
//
// ---------- ПОЧЕМУ ОБЛАКО ТАКОЕ ----------
// Первая проба — размытые круги с пятном света — игрок забраковал: «просто
// разблюренные круги, это не облака». Облако читается не мягкостью, а
// СТРОЕНИЕМ: высокая башня в середине, по бокам лопасти ниже и меньше к
// краям, по верхней кромке мелкие «кочаны», плоское дно в тени. Поэтому:
//   * край чёткий, с тонким сиреневым контуром ПОД заливкой (как у крон в
//     ближнем фоне — виден только внешний край силуэта);
//   * свет один на облако (радиальная заливка из левого верха), а каждый
//     бугор добавляет своё: золотой серп по кромке к солнцу, сиреневый серп
//     снизу-справа, мягкую тень на то, что за ним, и тонкую дугу контура там,
//     где лёг поверх соседа — это и есть рисунок «цветной капусты»;
//   * кочан рисуется ПОЗАДИ своего бугра: видна только его шапка над
//     кромкой. Кочаны поверх бугров выглядели прилепленными шариками.
// Свет считается в координатах экрана, поэтому облако рамки, обращённое
// буграми внутрь окна (вниз, вбок), освещено так же, как облака в небе.
//
// Рамка рисуется один раз векторами (drawGen, по кускам в простое); переход
// ставит готовые облака-картинки (garden-clouds-veil.js). Живых облаков в
// рамке полдесятка — у каждого свой холст, «дышит» видеокарта.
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
    // кромкой шкала лени, снизу — полка: больше восьми закрывает их.
    PROT: 8,
    LIVE: 6,

    get bg() { return this.tones().far.shade; },
    inner() { return MinigameWindow.skinGeometry(this).inner; },
    // Полосы окна берут столько, сколько облако заходит на сцену, плюс
    // размах «дыхания».
    reach() { return this.PROT + 8; },
    lw() { return STROKE.detail; },

    // ---------- ОКРАСКИ ----------
    // near — ближние облака: тёплый свет заката, сиреневая тень. far — гряда
    // за ними: та же, но ушедшая в сирень неба, свет слабее.
    tones() {
        if (this._tones) return this._tones;
        const k = PALETTE.garden, c = k.cloud, deep = gdMix(c.shade, k.dusk.zenith, 0.35);
        const line = gdMix(PALETTE.ink, gdMix(c.shade, k.dusk.zenith, 0.5), 0.55);
        return (this._tones = {
            near: { lit: gdMix(c.lit, k.sun.glow, 0.14), mid: gdMix(c.mid, c.lit, 0.3), shade: c.shade, deep,
                    rim: gdMix(c.lit, k.sun.glow, 0.6), line },
            // Крестик: светлее ближних — на тёмном небе просвета он главный.
            pale: { lit: c.lit, mid: c.lit, shade: gdMix(c.mid, c.lit, 0.4), deep: c.shade,
                    rim: gdMix(c.lit, k.sun.glow, 0.5), line },
            far:  { lit: gdMix(c.mid, c.shade, 0.25), mid: gdMix(c.mid, c.shade, 0.6), shade: gdMix(c.shade, deep, 0.6),
                    deep: gdMix(deep, k.dusk.zenith, 0.35), rim: gdMix(c.mid, k.sun.glow, 0.25), line: gdMix(line, deep, 0.3) }
        });
    },

    // ---------- ОДНО ОБЛАКО ----------
    // B — бугры { x, y, r } в порядке рисования (дальний первым); base —
    // плоское дно (y) или null. lw — толщина контура в единицах g.
    paintMass(g, B, o) {
        const T = this.tones()[o.tone || 'near'], lw = o.lw, flat = o.base != null;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const b of B) {
            x0 = Math.min(x0, b.x - b.r); x1 = Math.max(x1, b.x + b.r);
            y0 = Math.min(y0, b.y - b.r); y1 = Math.max(y1, b.y + b.r);
        }
        if (flat) y1 = Math.min(y1, o.base);
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.max(x1 - x0, y1 - y0) / 2;
        const circ = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); };
        const sil = new Path2D();
        for (const b of B) circ(sil, b.x, b.y, b.r);
        let cut = null;
        if (flat) { cut = new Path2D(); cut.rect(x0 - 9, y0 - 9, x1 - x0 + 18, o.base - y0 + 9); }
        g.save();
        g.lineJoin = 'round';
        g.strokeStyle = T.line; g.lineWidth = lw * 2.4;
        // Контур под заливкой: обводка вдвое толще, заливка съест внутреннюю
        // половину. У плоского дна — прямая по ширине среза.
        if (flat) {
            g.save(); g.clip(cut); g.stroke(sil); g.restore();
            let a = 1e9, z = -1e9;
            for (const b of B) {
                const d = o.base - b.y;
                if (Math.abs(d) < b.r) { const h = Math.sqrt(b.r * b.r - d * d); a = Math.min(a, b.x - h); z = Math.max(z, b.x + h); }
            }
            if (z > a) { g.beginPath(); g.moveTo(a + lw, o.base); g.lineTo(z - lw, o.base); g.stroke(); }
            g.clip(cut);
        } else g.stroke(sil);
        g.clip(sil);
        const gr = g.createRadialGradient(cx - R * 0.45, cy - R * 0.75, R * 0.05, cx - R * 0.25, cy - R * 0.35, R * 1.6);
        gr.addColorStop(0, T.lit); gr.addColorStop(0.42, T.mid); gr.addColorStop(0.78, T.shade); gr.addColorStop(1, T.deep);
        const halo = gdA(T.deep, 0.22), rimA = o.tone === 'far' ? 0.5 : 1, shadeC = gdA(T.shade, 0.32), arcC = gdA(T.line, 0.32);
        B.forEach((b, i) => {
            const p = new Path2D(); circ(p, b.x, b.y, b.r);
            if (i) { const s = new Path2D(); circ(s, b.x + b.r * 0.05, b.y + b.r * 0.02, b.r * 1.1); g.fillStyle = halo; g.fill(s); }
            g.fillStyle = gr; g.fill(p);
            g.save(); g.clip(p);
            // Золотой серп к солнцу: бугор минус он же со сдвигом от света.
            const L = Math.max(0, Math.min(1, 0.35 + (-(b.x - cx) * 0.6 - (b.y - cy) * 0.8) / R));
            const k = b.r * 0.1;
            const cr = new Path2D(); circ(cr, b.x, b.y, b.r); circ(cr, b.x + k * 0.6, b.y + k * 0.8, b.r);
            g.fillStyle = gdA(T.rim, (0.35 + 0.6 * L) * rimA); g.fill(cr, 'evenodd');
            // Сиреневый серп снизу-справа — свой объём бугра.
            const sh = new Path2D(); circ(sh, b.x, b.y, b.r); circ(sh, b.x - b.r * 0.16, b.y - b.r * 0.22, b.r * 1.02);
            g.fillStyle = shadeC; g.fill(sh, 'evenodd');
            g.restore();
            if (i) { g.strokeStyle = arcC; g.lineWidth = lw * 0.9; g.stroke(p); }
        });
        g.restore();
    },

    // Кучевое облако для покрова: дно на y = 0, середина на x = 0, ширина
    // ~W, высота ~H. Порядок: брюхо, кочаны башни, башня, лопасти от
    // середины к краям (каждая со своими кочанами позади).
    cumulus(seed, W, H) {
        const r = gdRng(seed), out = [];
        const tr = H * 0.4 * (0.92 + r() * 0.16), tx = (r() - 0.5) * W * 0.12;
        const tower = { x: tx, y: -H + tr, r: tr };
        const caps = (p, sd) => {
            const n = 1 + Math.floor(r() * 2), o = [];
            for (let j = 0; j < n; j++) {
                const a = -Math.PI / 2 + sd * (0.2 + r() * 0.8) * (j ? -0.7 : 1), rr = p.r * (0.36 + r() * 0.16);
                o.push({ x: p.x + Math.cos(a) * p.r * 0.84, y: p.y + Math.sin(a) * p.r * 0.84, r: rr });
            }
            return o;
        };
        // Брюхо — под башней, позади всего: иначе между лопастями сквозит небо.
        out.push({ x: tx, y: -tr * 0.5, r: tr * 0.72 });
        out.push(...caps(tower, r() < 0.5 ? -1 : 1), tower);
        const side = [];
        [-1, 1].forEach(sd => {
            const r1 = tr * (0.64 + r() * 0.14), x1 = tx + sd * (tr * 0.72 + r1 * 0.34);
            const r2 = r1 * (0.6 + r() * 0.14), x2 = x1 + sd * (r1 * 0.66 + r2 * 0.44);
            side.push({ b: { x: x1, y: -r1 * (0.74 + r() * 0.1), r: r1 }, sd, k: 1 });
            side.push({ b: { x: x2, y: -r2 * (0.66 + r() * 0.1), r: r2 }, sd, k: 2 });
            if (r() < 0.5) { const r3 = r2 * 0.66; side.push({ b: { x: x2 + sd * (r2 * 0.7 + r3 * 0.4), y: -r3 * 0.62, r: r3 }, sd, k: 3 }); }
        });
        side.sort((a, b) => a.k - b.k).forEach(s => { if (r() < 0.75) out.push(...caps(s.b, s.sd)); out.push(s.b); });
        return out;
    },

    // ---------- РАСКЛАДКА РАМКИ ----------
    // Обход края экрана: точка, наружная нормаль, толщина полосы, вид края.
    edgePoints(step, rnd) {
        const pts = [], I = this.inner(), W = STAGE_W, H = STAGE_H;
        const side = (x0, y0, x1, y1, nx, ny, thick) => {
            const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / step));
            for (let i = 0; i < n; i++) {
                const t = (i + 0.5 + (rnd() - 0.5) * 0.6) / n;
                pts.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, nx, ny, thick, edge: nx ? 'side' : 'tb' });
            }
        };
        side(0, 0, W, 0, 0, -1, I.y0);
        side(W, 0, W, H, 1, 0, W - I.x1);
        side(W, H, 0, H, 0, 1, H - I.y1);
        side(0, H, 0, 0, -1, 0, I.x0);
        [[0, 0, -1, -1], [W, 0, 1, -1], [W, H, 1, 1], [0, H, -1, 1]].forEach(([x, y, sx, sy]) => {
            const a = Math.atan2(sy, sx);
            pts.push({ x, y, nx: Math.cos(a), ny: Math.sin(a), thick: Math.hypot(I.x0, I.y0) * 0.95, edge: 'corner' });
        });
        return pts;
    },
    // Облако рамки: то же строение, что у кучевого, но «верх» смотрит внутрь
    // окна. Строится в своей системе (u — вдоль края, v — внутрь), потом
    // сдвигается так, чтобы самый дальний бугор зашёл на сцену ровно на reach.
    rimMass(rnd, p, S) {
        const nx = -p.nx, ny = -p.ny, tx = -ny, ty = nx;
        const rr0 = S.r[p.edge], tr = rr0[0] + rnd() * (rr0[1] - rr0[0]);
        const loc = [];
        const caps = (b, sd) => {
            const n = 1 + Math.floor(rnd() * 2), o = [];
            for (let j = 0; j < n; j++) {
                const a = sd * (0.15 + rnd() * 0.85) * (j ? -0.7 : 1), rr = b.r * (0.36 + rnd() * 0.16);
                o.push({ u: b.u + Math.sin(a) * b.r * 0.84, v: b.v + Math.cos(a) * b.r * 0.84, r: rr });
            }
            return o;
        };
        const tower = { u: 0, v: 0, r: tr };
        loc.push(...caps(tower, rnd() < 0.5 ? -1 : 1), tower);
        const side = [];
        [-1, 1].forEach(sd => {
            const r1 = tr * (0.6 + rnd() * 0.16), u1 = sd * (tr * 0.74 + r1 * 0.34);
            side.push({ b: { u: u1, v: -(tr - r1) * 0.7, r: r1 }, sd, k: 1 });
            if (rnd() < 0.6) {
                const r2 = r1 * (0.62 + rnd() * 0.14);
                side.push({ b: { u: u1 + sd * (r1 * 0.66 + r2 * 0.44), v: -(tr - r2) * 0.75, r: r2 }, sd, k: 2 });
            }
        });
        side.sort((a, b) => a.k - b.k).forEach(s => { if (rnd() < 0.7) loc.push(...caps(s.b, s.sd)); loc.push(s.b); });
        let ext = -1e9;
        for (const b of loc) ext = Math.max(ext, b.v + b.r);
        const shift = p.thick + S.reach[0] + rnd() * (S.reach[1] - S.reach[0]) - ext;
        const jt = (rnd() - 0.5) * 10;
        return loc.map(b => ({ x: p.x + tx * (b.u + jt) + nx * (b.v + shift), y: p.y + ty * (b.u + jt) + ny * (b.v + shift), r: b.r }));
    },
    layout() {
        if (this._layout) return this._layout;
        const rnd = gdRng(this.SEED), out = { fill: [], back: [], front: [] };
        // fill — облака вглубь толстой полосы (сверху и снизу её одной грядой
        // у кромки не закрыть), back — дальняя гряда у кромки, front —
        // ближняя. На узких боках облако крупнее полосы: видна только его
        // внутренняя половина.
        const spec = {
            fill:  { step: 70, r: { side: [24, 32], tb: [26, 36], corner: [40, 48] }, reach: [-40, -14], tone: 'far' },
            back:  { step: 62, r: { side: [22, 30], tb: [24, 32], corner: [36, 44] }, reach: [-4, 2], tone: 'far' },
            front: { step: 84, r: { side: [20, 28], tb: [22, 30], corner: [32, 40] }, reach: [3, this.PROT], tone: 'near' }
        };
        Object.keys(spec).forEach(layer => {
            const S = spec[layer];
            this.edgePoints(S.step, rnd).forEach(p => {
                const B = this.rimMass(rnd, p, S);
                let y = 0; for (const b of B) y += b.y;
                out[layer].push({ B, tone: S.tone, y: y / B.length });
            });
            // Нижнее облако ложится поверх верхнего — как бугры внутри облака.
            out[layer].sort((a, b) => a.y - b.y);
        });
        // Живые: из ближней гряды, равномерно по обходу, не у крестика.
        const C = this.cross;
        const cand = out.front.filter(m => m.B.every(b => Math.hypot(b.x - C.x, b.y - C.y) > 70));
        const n = Math.min(this.LIVE, cand.length);
        for (let i = 0; i < n; i++) cand[Math.floor((i + 0.5) * cand.length / n)].live = true;
        return (this._layout = out);
    },

    // ---------- КРЕСТИК: ПРОСВЕТ НЕБА И КРЕСТ ИЗ ОБЛАКА ----------
    // Белый крест на белых облаках не найти глазом, поэтому под ним — круглый
    // просвет голубого неба: дыра в облаках, а не кнопка. Крест — две
    // перекладины-облака из бугров тем же рисунком, что и рамка.
    putCross(g) {
        const C = this.cross, k = PALETTE.garden, h = C.size / 2, R = h * 0.94, T = this.tones().near;
        const sky = g.createRadialGradient(C.x - R * 0.3, C.y - R * 0.35, R * 0.1, C.x, C.y, R);
        sky.addColorStop(0, k.sky[500]);
        sky.addColorStop(1, k.sky[700]);
        g.fillStyle = sky;
        g.beginPath(); g.arc(C.x, C.y, R, 0, Math.PI * 2); g.fill();
        // Облака бросают тень на край просвета сверху-слева.
        const sh = g.createRadialGradient(C.x + R * 0.25, C.y + R * 0.3, R * 0.55, C.x, C.y, R);
        sh.addColorStop(0, gdA(k.sky[700], 0));
        sh.addColorStop(1, gdA(k.sky[700], 0.55));
        g.fillStyle = sh;
        g.beginPath(); g.arc(C.x, C.y, R, 0, Math.PI * 2); g.fill();
        g.strokeStyle = T.line; g.lineWidth = this.lw() * 1.2;
        g.beginPath(); g.arc(C.x, C.y, R, 0, Math.PI * 2); g.stroke();
        // Перекладины: по пять бугров, к середине крупнее. Вторая ложится
        // поверх первой — середина креста объёмная, а не плоская склейка.
        [Math.PI / 4, -Math.PI / 4].forEach(ang => {
            const ca = Math.cos(ang), sa = Math.sin(ang), B = [];
            [-2, 2, -1, 1, 0].forEach(i => {
                const d = i * R * 0.29, r = R * (0.25 - Math.abs(i) * 0.035);
                B.push({ x: C.x + ca * d, y: C.y + sa * d, r });
            });
            this.paintMass(g, B, { tone: 'pale', lw: this.lw() });
        });
    },

    // ---------- РАМКА ----------
    paintBg(g) {
        const I = this.inner(), R = this.CORNER;
        g.fillStyle = this.bg;
        g.beginPath();
        g.rect(-2, -2, STAGE_W + 4, STAGE_H + 4);
        if (g.roundRect) g.roundRect(I.x0, I.y0, I.x1 - I.x0, I.y1 - I.y0, R); else g.rect(I.x0, I.y0, I.x1 - I.x0, I.y1 - I.y0);
        g.fill('evenodd');
        // Облака отбрасывают на сад лёгкую голубоватую тень по кромке.
        const sh = this.tones().far.deep, d = 11;
        const band = (x0, y0, x1, y1, gx0, gy0, gx1, gy1) => {
            const gr = g.createLinearGradient(gx0, gy0, gx1, gy1);
            gr.addColorStop(0, gdA(sh, 0.38)); gr.addColorStop(1, gdA(sh, 0));
            g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        };
        band(I.x0, I.y0, I.x1, I.y0 + d, 0, I.y0, 0, I.y0 + d);
        band(I.x0, I.y1 - d, I.x1, I.y1, 0, I.y1, 0, I.y1 - d);
        band(I.x0, I.y0, I.x0 + d, I.y1, I.x0, 0, I.x0 + d, 0);
        band(I.x1 - d, I.y0, I.x1, I.y1, I.x1, 0, I.x1 - d, 0);
    },
    *drawGen(g, scale) {
        g.clearRect(0, 0, STAGE_W, STAGE_H);
        this.paintBg(g);
        const L = this.layout(), lw = this.lw();
        let n = 0;
        for (const layer of ['fill', 'back', 'front']) {
            for (const m of L[layer]) {
                if (!m.live) this.paintMass(g, m.B, { tone: m.tone, lw });
                if (++n % 2 === 0) yield;   // облако с буграми — несколько мс; кусок не дольше кадра
            }
        }
        this.putCross(g);
        yield;
    },

    // ---------- ЖИВЫЕ ОБЛАКА ----------
    // Полдесятка облаков ближней гряды медленно дышат — чуть растут и
    // сдвигаются: облака живые, но ленивые. Каждое — свой холст; движение —
    // css-анимация на видеокарте, страница ничего не перерисовывает.
    // Состояния игры это не касается (инвариант 1).
    mountLive(rimEl, scale) {
        const sc = Math.min(2, scale), L = this.layout(), lw = this.lw();
        const box = document.createElement('div');
        box.className = 'gd-clouds-live';
        const R = gdRng(this.SEED + 31);
        const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        L.front.filter(m => m.live).forEach(m => {
            let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
            for (const b of m.B) {
                x0 = Math.min(x0, b.x - b.r); x1 = Math.max(x1, b.x + b.r);
                y0 = Math.min(y0, b.y - b.r); y1 = Math.max(y1, b.y + b.r);
            }
            x0 -= 4; y0 -= 4; x1 += 4; y1 += 4;
            const cv = document.createElement('canvas');
            cv.width = Math.ceil((x1 - x0) * sc); cv.height = Math.ceil((y1 - y0) * sc);
            const g = cv.getContext('2d');
            g.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc);
            this.paintMass(g, m.B, { tone: m.tone, lw });
            cv.className = 'gd-cloud-live';
            Object.assign(cv.style, { left: x0 + 'px', top: y0 + 'px', width: (x1 - x0) + 'px', height: (y1 - y0) + 'px' });
            const dur = 4.2 + R() * 3;
            cv.style.setProperty('--sc', (1.015 + R() * 0.02).toFixed(3));
            cv.style.setProperty('--dx', ((R() - 0.5) * 3).toFixed(1) + 'px');
            cv.style.setProperty('--dy', (-0.5 - R() * 1).toFixed(1) + 'px');
            if (!calm) { cv.style.animationDuration = dur.toFixed(2) + 's'; cv.style.animationDelay = (-R() * dur).toFixed(2) + 's'; }
            else cv.style.animation = 'none';
            box.appendChild(cv);
        });
        rimEl.appendChild(box);
    }
};
