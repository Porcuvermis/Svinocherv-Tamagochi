// ================= ЛЕНЬ: РАМКА ОКНА ИЗ ОБЛАКОВ =================
// Шкурка окна (MinigameWindow.attach, опция skin; CLAUDE.md, инвариант 8;
// docs/plan/33-sloth-redraw.md, задача 6). Материал лени — облака: мягкие,
// пушистые, нежные, на них и валяются. Сначала рамка была из листвы, игрок
// попросил облака: листва — это работа в саду, а лень — облако.
//
// Рамка — клубы в три слоя по краю экрана: дальний (в тени, сиреневый),
// средний и передний (светлые, с тёплым боком от низкого солнца), кромка
// окна — волной из выступающих клубов. Клуб нарисован как облака в небе
// сада (garden-backdrop.js, cloud): без контура, три круга — тень, середина
// и свет со сдвигом к солнцу (слева сверху), только края у всех трёх мягкие.
// Крестик — просвет голубого неба в облаках и в нём косой крест из маленьких
// клубов. Переход — облака накатывают от краёв к середине и расходятся от
// середины к краям (garden-clouds-veil.js).
//
// ДЁШЕВО (CLAUDE.md, «Дорого выглядит — дёшево стоит»): клуб рисуется один
// раз на окраску в атлас, дальше рамка и покров только ставят готовую
// картинку со своим размером. Поворот клубу не нужен — он круглый, и это
// дешевле листьев. Мягкий край — размытие тени (shadowBlur), а не
// ctx.filter: фильтра холста в старых Safari нет. Живых клубов десяток, у
// каждого свой холст, «дышит» видеокарта.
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
    // Насколько клуб МОЖЕТ заходить за кромку окна на сцену. Сверху под
    // кромкой шкала лени, снизу — полка: больше восьми закрывает их.
    PROT: 8,
    REF: 50,           // радиус клуба в спрайте, единицы
    LIVE: 10,          // живых («дышащих») клубов в рамке
    TONES: ['deep', 'soft', 'warm', 'pale'],

    get bg() { return this.tones().deep.shade; },
    inner() { return MinigameWindow.skinGeometry(this).inner; },
    // Полосы окна берут столько, сколько клуб заходит на сцену, плюс тень и
    // размах «дыхания».
    reach() { return this.PROT + 10; },

    // ---------- ОКРАСКИ ----------
    // Три ступени на окраску: тень (низ клуба), середина, свет (скат к
    // солнцу). Дальние — в сирень неба, ближние — в тёплое золото заката.
    tones() {
        if (this._tones) return this._tones;
        const k = PALETTE.garden, c = k.cloud;
        const t = (shade, mid, lit) => ({ shade, mid, lit });
        return (this._tones = {
            deep: t(gdMix(c.shade, k.dusk.zenith, 0.22), gdMix(c.shade, c.mid, 0.45), gdMix(c.mid, c.lit, 0.3)),
            soft: t(c.shade, c.mid, gdMix(c.lit, k.sun.glow, 0.12)),
            warm: t(gdMix(c.shade, k.dusk.low, 0.35), gdMix(c.mid, k.sun.glow, 0.1), gdMix(c.lit, k.sun.glow, 0.2)),
            pale: t(gdMix(c.shade, c.mid, 0.5), gdMix(c.mid, c.lit, 0.55), c.lit)
        });
    },
    shadowColor() { return gdMix(PALETTE.garden.cloud.shade, PALETTE.garden.dusk.zenith, 0.55); },

    // ---------- СПРАЙТЫ: ОДИН АТЛАС ----------
    // Ячейка — квадрат со стороной 2·HALF·REF: запас под размытый край.
    HALF: 1.14,
    *bakeSprites(scale) {
        if (this._sprites && this._spriteScale >= scale) return;
        const R = this.REF, cell = Math.ceil(2 * this.HALF * R * scale), GAP = 2;
        const atlas = document.createElement('canvas');
        atlas.width = (cell + GAP) * (this.TONES.length + 1);
        atlas.height = cell;
        const A = atlas.getContext('2d');
        const T = this.tones(), S = {};
        // Диск с мягким краем: фигура уходит за край холста, на холсте
        // остаётся только её размытая тень — ровно та же фигура, но пушистая.
        const disc = (g, x, y, r, col, blur) => {
            const off = cell * 3;
            g.shadowColor = col; g.shadowBlur = blur; g.shadowOffsetX = off; g.shadowOffsetY = 0;
            g.fillStyle = col;
            g.beginPath(); g.arc(x - off, y, r, 0, Math.PI * 2); g.fill();
        };
        const tmp = document.createElement('canvas');
        tmp.width = tmp.height = cell;
        const g = tmp.getContext('2d');
        const c = cell / 2, u = R * scale;
        const cells = this.TONES.concat(['shadow']);
        for (let i = 0; i < cells.length; i++) {
            g.clearRect(0, 0, cell, cell);
            if (cells[i] === 'shadow') disc(g, c, c, u * 0.98, this.shadowColor(), u * 0.3);
            else {
                const t = T[cells[i]];
                // Как рисованное кучевое облако: силуэт — мягкий диск в
                // тени, свет и середина ложатся ПОВЕРХ него (source-atop:
                // только там, где есть силуэт, с его же мягким краем) и
                // сдвинуты к солнцу так, что сверху-слева клуб светел до
                // самого края, а тень остаётся серпом снизу-справа. Первая
                // проба — свет пятном в середине и тень кольцом по краю —
                // делала из клуба мячик, а из покрова сухой бассейн.
                disc(g, c, c, u * 0.95, t.shade, u * 0.1);
                g.globalCompositeOperation = 'source-atop';
                disc(g, c - u * 0.16, c - u * 0.22, u * 0.95, t.mid, u * 0.22);
                disc(g, c - u * 0.36, c - u * 0.46, u * 0.92, t.lit, u * 0.42);
                g.globalCompositeOperation = 'source-over';
                g.shadowColor = 'transparent';
            }
            const sx = i * (cell + GAP);
            A.drawImage(tmp, sx, 0);
            S[cells[i]] = { src: atlas, sx, sy: 0, sw: cell, sh: cell };
            yield;
        }
        tmp.width = tmp.height = 0;
        if (this._atlas) this._atlas.width = this._atlas.height = 0;
        this._atlas = atlas;
        this._sprites = S; this._spriteScale = scale;
    },
    // Поставить клуб: центр (x, y), радиус r, окраска tone. Тень — со
    // сдвигом (dx, dy) в координатах экрана: свет у сада один, слева сверху.
    put(g, it, shadowA, dx, dy) {
        const hw = this.HALF * it.r, w = hw * 2;
        if (shadowA > 0) {
            const e = this._sprites.shadow;
            g.globalAlpha = shadowA;
            g.drawImage(e.src, e.sx, e.sy, e.sw, e.sh, it.x + (dx == null ? 3 : dx) - hw, it.y + (dy == null ? 4 : dy) - hw, w, w);
            g.globalAlpha = 1;
        }
        const e = this._sprites[it.tone];
        g.drawImage(e.src, e.sx, e.sy, e.sw, e.sh, it.x - hw, it.y - hw, w, w);
    },

    // ---------- РАСКЛАДКА РАМКИ ----------
    // Обход края экрана: точка, наружная нормаль и толщина полосы в этом
    // месте. В углах — по три клуба веером.
    edgePoints(step, rnd) {
        const pts = [], I = this.inner(), W = STAGE_W, H = STAGE_H;
        const side = (x0, y0, x1, y1, nx, ny, thick) => {
            const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / step));
            for (let i = 0; i < n; i++) {
                const t = (i + 0.5 + (rnd() - 0.5) * 0.7) / n;
                pts.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, nx, ny, thick, edge: nx ? 'side' : 'tb' });
            }
        };
        side(0, 0, W, 0, 0, -1, I.y0);
        side(W, 0, W, H, 1, 0, W - I.x1);
        side(W, H, 0, H, 0, 1, H - I.y1);
        side(0, H, 0, 0, -1, 0, I.x0);
        [[0, 0, -1, -1], [W, 0, 1, -1], [W, H, 1, 1], [0, H, -1, 1]].forEach(([x, y, sx, sy]) => {
            for (let j = 0; j < 3; j++) {
                const a = Math.atan2(sy, sx) + (j - 1) * 0.4, nx = Math.cos(a), ny = Math.sin(a);
                pts.push({ x, y, nx, ny, thick: Math.hypot(I.x0, I.y0) * 0.95, edge: 'corner' });
            }
        });
        return pts;
    },
    layout() {
        if (this._layout) return this._layout;
        const rnd = gdRng(this.SEED), out = { fill: [], back: [], mid: [], front: [] };
        // fill — клубы вглубь полосы (сверху и снизу она толстая, одной
        // волной по кромке её не закрыть), остальные — волной у кромки:
        // край клуба заходит на сцену на reach.
        // Радиус — по месту: на узких боках клуб крупнее полосы, и с
        // экрана видна только его дуга. Мелкие клубы целиком в полосе
        // выстраивались бусами (первая проба).
        const spec = {
            fill:  { step: 40, r: { side: [26, 36], tb: [24, 40], corner: [34, 46] }, tones: ['deep', 'deep', 'soft'] },
            back:  { step: 34, r: { side: [24, 34], tb: [20, 34], corner: [30, 42] }, reach: [-5, 2], tones: ['deep', 'soft'] },
            mid:   { step: 40, r: { side: [21, 30], tb: [16, 28], corner: [26, 36] }, reach: [1, this.PROT - 2], tones: ['soft', 'warm', 'soft'] },
            front: { step: 56, r: { side: [18, 26], tb: [14, 24], corner: [22, 30] }, reach: [3, this.PROT], tones: ['pale', 'warm', 'pale'] }
        };
        Object.keys(spec).forEach(layer => {
            const S = spec[layer];
            this.edgePoints(S.step, rnd).forEach(p => {
                const rr = S.r[p.edge], r = rr[0] + rnd() * (rr[1] - rr[0]);
                const depth = S.reach
                    ? p.thick + S.reach[0] + rnd() * (S.reach[1] - S.reach[0]) - r
                    : rnd() * p.thick * 0.75;
                const jt = (rnd() - 0.5) * 8;
                out[layer].push({
                    x: p.x - p.nx * depth - p.ny * jt, y: p.y - p.ny * depth + p.nx * jt,
                    r, tone: S.tones[Math.floor(rnd() * S.tones.length)], layer
                });
            });
        });
        // Нижний клуб ложится поверх верхнего: его светлая макушка на тени
        // соседа и даёт облаку рисунок «цветной капусты».
        Object.keys(out).forEach(l => out[l].sort((a, b) => a.y - b.y));
        // Живые: из переднего слоя, равномерно по обходу, не у крестика.
        const C = this.cross, cand = out.front.filter(it => Math.hypot(it.x - C.x, it.y - C.y) > 60);
        const n = Math.min(this.LIVE, cand.length);
        for (let i = 0; i < n; i++) cand[Math.floor((i + 0.5) * cand.length / n)].live = true;
        return (this._layout = out);
    },

    // ---------- КРЕСТИК: ПРОСВЕТ НЕБА И КРЕСТ ИЗ КЛУБОВ ----------
    // Белый крест на белых облаках не найти глазом, поэтому под ним — круглый
    // просвет голубого неба, по краю обложенный клубами: дыра в облаках, а
    // не кнопка. Крест — два ряда маленьких светлых клубов с тенью на небо.
    putCross(g) {
        const C = this.cross, k = PALETTE.garden, h = C.size / 2, R = h * 0.94;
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
        // Край просвета — облачная кромка: мягкая светлая обводка. Бусы из
        // клубов по краю съедали небо, и крест в нём мельчал.
        g.save();
        g.strokeStyle = k.cloud.lit; g.lineWidth = 3.2;
        g.shadowColor = k.cloud.lit; g.shadowBlur = 4;
        g.beginPath(); g.arc(C.x, C.y, R + 0.6, 0, Math.PI * 2); g.stroke();
        g.restore();
        // Крест: по пять клубов на перекладину, к середине крупнее, ярко на
        // тёмном небе.
        [Math.PI / 4, -Math.PI / 4].forEach(ang => {
            const ca = Math.cos(ang), sa = Math.sin(ang);
            for (let i = -2; i <= 2; i++) {
                const d = i * R * 0.29, r = R * (0.25 - Math.abs(i) * 0.03);
                this.put(g, { x: C.x + ca * d, y: C.y + sa * d, r, tone: 'pale' }, 0.6, 1.4, 2);
            }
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
        const sh = this.shadowColor(), d = 11;
        const band = (x0, y0, x1, y1, gx0, gy0, gx1, gy1) => {
            const gr = g.createLinearGradient(gx0, gy0, gx1, gy1);
            gr.addColorStop(0, gdA(sh, 0.4)); gr.addColorStop(1, gdA(sh, 0));
            g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        };
        band(I.x0, I.y0, I.x1, I.y0 + d, 0, I.y0, 0, I.y0 + d);
        band(I.x0, I.y1 - d, I.x1, I.y1, 0, I.y1, 0, I.y1 - d);
        band(I.x0, I.y0, I.x0 + d, I.y1, I.x0, 0, I.x0 + d, 0);
        band(I.x1 - d, I.y0, I.x1, I.y1, I.x1, 0, I.x1 - d, 0);
    },
    rimScale(scale) { return Math.min(2, scale); },
    *drawGen(g, scale) {
        yield* this.bakeSprites(this.rimScale(scale));
        g.clearRect(0, 0, STAGE_W, STAGE_H);
        this.paintBg(g);
        const L = this.layout();
        let n = 0;
        // Дальнее притемняется в сирень (source-atop: только там, где уже
        // есть краска) — так слои расходятся по глубине без контуров.
        const dim = (a) => {
            g.save();
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.globalCompositeOperation = 'source-atop';
            g.fillStyle = gdA(this.shadowColor(), a);
            g.fillRect(0, 0, g.canvas.width, g.canvas.height);
            g.restore();
        };
        for (const it of L.fill) { this.put(g, it, 0.25); if (++n % 24 === 0) yield; }
        for (const it of L.back) { this.put(g, it, 0.35); if (++n % 24 === 0) yield; }
        dim(0.22);
        yield;
        for (const it of L.mid) { this.put(g, it, 0.4); if (++n % 24 === 0) yield; }
        for (const it of L.front) { if (!it.live) this.put(g, it, 0.4); }
        this.putCross(g);
        yield;
    },

    // ---------- ЖИВЫЕ КЛУБЫ ----------
    // Десяток клубов переднего слоя медленно дышит — чуть растёт и сдвигается:
    // облака живые, но ленивые. Каждый — свой маленький холст с запечённой
    // тенью; движение — css-анимация на видеокарте, страница ничего не
    // перерисовывает. Состояния игры это не касается (инвариант 1).
    mountLive(rimEl, scale) {
        if (!this._sprites) return;
        const sc = this.rimScale(scale), L = this.layout();
        const box = document.createElement('div');
        box.className = 'gd-clouds-live';
        const R = gdRng(this.SEED + 31);
        const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        L.front.filter(it => it.live).forEach(it => {
            const m = it.r * this.HALF + 7, cv = document.createElement('canvas');
            cv.width = cv.height = Math.ceil(2 * m * sc);
            const g = cv.getContext('2d');
            g.setTransform(sc, 0, 0, sc, 0, 0);
            this.put(g, Object.assign({}, it, { x: m, y: m }), 0.4);
            cv.className = 'gd-cloud-live';
            Object.assign(cv.style, { left: (it.x - m) + 'px', top: (it.y - m) + 'px',
                                      width: 2 * m + 'px', height: 2 * m + 'px' });
            const dur = 3.6 + R() * 2.8;
            cv.style.setProperty('--sc', (1.04 + R() * 0.04).toFixed(3));
            cv.style.setProperty('--dx', ((R() - 0.5) * 3).toFixed(1) + 'px');
            cv.style.setProperty('--dy', (-0.6 - R() * 1.2).toFixed(1) + 'px');
            if (!calm) { cv.style.animationDuration = dur.toFixed(2) + 's'; cv.style.animationDelay = (-R() * dur).toFixed(2) + 's'; }
            else cv.style.animation = 'none';
            box.appendChild(cv);
        });
        rimEl.appendChild(box);
    }
};
