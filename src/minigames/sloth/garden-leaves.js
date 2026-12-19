// ================= ЛЕНЬ: РАМКА ОКНА ИЗ ЛИСТВЫ =================
// Шкурка окна (MinigameWindow.attach, опция skin; CLAUDE.md, инвариант 8;
// docs/plan/33-sloth-redraw.md, задача 6). Материал лени — листва: сад
// зарос, и экран смотрит сквозь кусты. Рамка — листья разных пород (дуб,
// клён, бук, берёза, липа, ива) в три слоя ЧЕРЕШКАМИ К КРАЮ экрана, кончиками
// внутрь. Конец лета: больше зелёных, немного желтеющих, редкий рыжий.
// Крестик — две скрещённые веточки с листком. Переход — порыв ветра:
// листья налетают слева и заваливают экран, потом их сдувает
// (garden-leaves-veil.js).
//
// ДЁШЕВО (CLAUDE.md, «Дорого выглядит — дёшево стоит»): лист рисуется один
// раз на породу и окраску в маленький холст (спрайт), дальше рамка и покров
// только ставят готовые картинки с поворотом. Тень — отдельный размытый
// силуэт, его ставят со сдвигом в координатах ЭКРАНА: свет у сада один
// (слева сверху), и тень повёрнутого листа обязана падать туда же, куда у
// всех, а не вертеться вместе с ним. Живых листьев в рамке десяток, каждый
// — свой холст, качает видеокарта (как камеры тщеславия, traps 164–167).
//
// Всё из зерна: раскладка не меняется от запуска к запуску.
const GardenLeaves = {
    // Окно уменьшается равномерно; верх = низ, когда top = (844 − 800·k)/2,
    // k = (390 − 2·side)/390. Бока 24 → k = 0,877 → верх = низ = 71.
    // Тоньше, чем у тщеславия (30/83): лист мельче камеры, и толстой
    // полосе листвы нечем быть, кроме кучи. Полка с инструментами при этом
    // остаётся над нижней кромкой (замер — tools/test-stage-fit.js).
    rim: { side: 24, top: 71 },
    cross: { x: 352, y: 37, size: 44 },
    CORNER: 14,
    SEED: 3307,
    // Насколько лист МОЖЕТ заходить за кромку окна на сцену. Сверху под
    // кромкой шкала лени, снизу — полка: больше восьми закрывает их.
    PROT: 8,
    SPECIES: ['oak', 'maple', 'beech', 'birch', 'linden', 'willow'],
    // Половина ширины листа в долях длины — нужна раскладке: сколько лист
    // занимает поперёк своей оси.
    HALF: { oak: 0.3, maple: 0.5, beech: 0.26, birch: 0.3, linden: 0.42, willow: 0.12 },
    REF: 100,          // длина листа в спрайте, единицы
    LIVE: 10,          // живых (качающихся) листьев в рамке

    get bg() { return PALETTE.garden.leaf[900]; },
    inner() { return MinigameWindow.skinGeometry(this).inner; },
    // Полосы окна берут столько, сколько лист заходит на сцену, плюс тень и
    // размах качания.
    reach() { return this.PROT + 10; },

    // ---------- ОКРАСКИ ----------
    // Пять ступеней на окраску: глубина (контур), тень (половина листа за
    // жилкой), тело, свет (скат к солнцу), жилки.
    tints() {
        if (this._tints) return this._tints;
        const k = PALETTE.garden, L = k.leaf, B = k.bloom;
        const t = (deep, dark, mid, lit, vein) => ({ deep, dark, mid, lit, vein });
        return (this._tints = {
            green: t(L[900], L[700], L[500], L[300], L[100]),
            fresh: t(L[700], L[500], L[300], L[100], k.cloud.lit),
            olive: t(L[900], gdMix(L[700], B.core, 0.3), gdMix(L[500], B.yellow, 0.3), gdMix(L[300], B.yellow, 0.4), L[100]),
            gold: t(gdMix(B.core, k.bark[700], 0.5), gdMix(B.yellow, B.orange, 0.45), B.yellow, gdMix(B.yellow, k.cloud.lit, 0.45), k.cloud.lit),
            rust: t(gdMix(B.red, k.bark[700], 0.55), gdMix(B.orange, B.red, 0.5), B.orange, gdMix(B.orange, B.yellow, 0.5), gdMix(B.yellow, k.cloud.lit, 0.4))
        });
    },
    // Конец лета: зелень с проседью, рыжего — на редкость.
    pickTint(r) {
        const v = r();
        return v < 0.42 ? 'green' : v < 0.66 ? 'fresh' : v < 0.84 ? 'olive' : v < 0.95 ? 'gold' : 'rust';
    },

    // ---------- ФОРМА ЛИСТА ----------
    // Путь листа длины R, черешок в (0, 0), кончик в (R, 0). Перистые листья
    // строятся по профилю «полуширина от доли длины», клён — звездой из пяти
    // лопастей.
    profile(sp, t) {
        const s = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
        switch (sp) {
            case 'oak': {
                // Четыре округлые лопасти с каждой стороны.
                const lobe = 0.62 + 0.38 * Math.abs(Math.cos(t * Math.PI * 4.2));
                return 0.3 * Math.pow(s, 0.7) * lobe * (t < 0.12 ? t / 0.12 : 1);
            }
            case 'beech': return 0.26 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.9);
            case 'birch': {
                const body = t < 0.3 ? Math.sin(t / 0.3 * Math.PI / 2) : Math.pow(1 - (t - 0.3) / 0.7, 0.85);
                return 0.3 * body;
            }
            case 'linden': return 0.42 * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * t)), 0.62);
            case 'willow': return 0.12 * Math.pow(s, 0.75);
            default: return 0.25 * s;
        }
    },
    // Зубчики по краю: у берёзы двойные и частые, у бука и липы мелкие.
    teeth(sp) { return { birch: [26, 0.018], beech: [18, 0.008], linden: [22, 0.01], willow: [30, 0.004] }[sp] || null; },

    leafPath(sp, R) {
        const P = new Path2D();
        if (sp === 'maple') {
            // Пять лопастей веером от основания; на каждой — по зубцу с боков,
            // между лопастями выемки. Обход снизу вверх через кончик.
            const lobes = [[-74, 0.5], [-38, 0.82], [0, 1], [38, 0.82], [74, 0.5]];
            const bx = R * 0.12;
            const to = (a, r) => P.lineTo(bx + Math.cos(a) * r, -Math.sin(a) * r);
            P.moveTo(bx * 0.4, R * 0.05);
            lobes.forEach(([deg, len], i) => {
                const a = deg * Math.PI / 180, L = R * len * 0.88;
                if (i > 0) to((deg + lobes[i - 1][0]) / 2 * Math.PI / 180, R * 0.3);
                to(a - 0.25, L * 0.55); to(a - 0.32, L * 0.72); to(a - 0.08, L * 0.85);
                to(a, L);
                to(a + 0.08, L * 0.85); to(a + 0.32, L * 0.72); to(a + 0.25, L * 0.55);
            });
            P.lineTo(bx * 0.4, -R * 0.05);
            P.closePath();
            return P;
        }
        const N = 40, th = this.teeth(sp);
        const w = (t, side) => {
            let v = this.profile(sp, t);
            if (th && t > 0.15 && t < 0.97) v += (Math.abs(((t * th[0] + (side > 0 ? 0.5 : 0)) % 1) - 0.5) - 0.25) * th[1] * 2;
            return v * R;
        };
        P.moveTo(0, 0);
        for (let i = 1; i <= N; i++) { const t = i / N; P.lineTo(t * R, -w(t, -1)); }
        for (let i = N - 1; i >= 1; i--) { const t = i / N; P.lineTo(t * R, w(t, 1) * 0.94); }
        P.closePath();
        return P;
    },

    // Нижняя (теневая) половина листа — та, что за жилкой. Клён половинится
    // по оси так же: лопасти ниже оси в тени.
    halfPath(sp, R) {
        const P = new Path2D();
        if (sp === 'maple') { P.rect(-R, 0, R * 3, R * 2); return P; }
        P.moveTo(0, 0);
        for (let i = 1; i <= 40; i++) { const t = i / 40; P.lineTo(t * R, this.profile(sp, t) * R * 1.1); }
        P.lineTo(R * 1.05, 0);
        P.closePath();
        return P;
    },

    // Лист целиком: тело, теневая половина, свет по верхнему краю, жилки,
    // контур, черешок. g — уже в единицах листа (черешок в начале координат).
    paintLeaf(g, sp, tint, R) {
        const T = this.tints()[tint], path = this.leafPath(sp, R);
        g.lineJoin = 'round'; g.lineCap = 'round';
        g.fillStyle = T.mid;
        g.fill(path);
        g.save();
        g.clip(path);
        g.globalAlpha = 0.55;
        g.fillStyle = T.dark;
        g.fill(this.halfPath(sp, R));
        // Свет — пятно на верхнем скате, ближе к основанию: лист чуть
        // выгнут, солнце ловит его плечо.
        const lg = g.createRadialGradient(R * 0.35, -R * 0.2, 0, R * 0.35, -R * 0.2, R * 0.45);
        lg.addColorStop(0, T.lit); lg.addColorStop(1, gdA(T.lit, 0));
        g.globalAlpha = 0.85;
        g.fillStyle = lg;
        g.fillRect(-R, -R, R * 3, R * 2);
        g.restore();
        // Жилки: главная и боковые ёлочкой (у клёна — веером).
        g.strokeStyle = T.vein;
        g.globalAlpha = 0.6;
        g.lineWidth = R * 0.022;
        g.beginPath();
        if (sp === 'maple') {
            [-74, -38, 0, 38, 74].forEach(a => {
                const ar = a * Math.PI / 180, L = R * (a === 0 ? 0.85 : Math.abs(a) > 50 ? 0.4 : 0.66);
                g.moveTo(R * 0.12, 0); g.lineTo(R * 0.12 + Math.cos(ar) * L, -Math.sin(ar) * L);
            });
        } else {
            g.moveTo(0, 0); g.lineTo(R * 0.94, 0);
            const n = sp === 'willow' ? 7 : sp === 'oak' ? 4 : 6;
            for (let i = 0; i < n; i++) {
                const t = 0.16 + i * (0.7 / n), t2 = t + 0.13, h = this.profile(sp, t2) * R * 0.82;
                g.moveTo(t * R, 0); g.quadraticCurveTo((t + 0.06) * R, -h * 0.5, t2 * R, -h);
                g.moveTo(t * R, 0); g.quadraticCurveTo((t + 0.06) * R, h * 0.5, t2 * R, h * 0.94);
            }
        }
        g.stroke();
        g.globalAlpha = 1;
        g.strokeStyle = T.deep;
        g.lineWidth = Math.max(R * 0.026, 1.6);
        g.stroke(path);
        g.lineWidth = R * 0.045;
        g.beginPath(); g.moveTo(-R * 0.13, R * 0.015); g.lineTo(R * 0.02, 0); g.stroke();
    },

    // ---------- СПРАЙТЫ: ОДИН АТЛАС ----------
    // Порода × окраска, лист длины REF, и силуэт тени на породу: чёрная
    // форма, размытая shadowBlur (canvas-фильтр в Safari не везде есть).
    // Всё — в ОДНОМ холсте-атласе (строка — порода, столбец — окраска, в
    // последнем тень). Тридцать шесть отдельных холстов покров рисовал втрое
    // дольше: каждый источник — своя текстура, и кадр перехода под 4×
    // замедлением прыгал до 200 мс при пяти миллисекундах самого скрипта.
    // Рамка листа в спрайте. Тени нужен запас под размытие; самому листу —
    // нет: прозрачные поля тоже стоят закраски, и у покрова, где летят
    // сотни листьев, просторная рамка удваивала работу.
    spriteBox(sp, tight) {
        const R = this.REF, pad = tight ? 2 : 6, half = (this.HALF[sp] || 0.3) * (tight ? 1.04 : 1.15) + (tight ? 0.01 : 0.04);
        const x0 = -R * (tight ? 0.14 : 0.16) - pad, x1 = R * (tight ? 1.0 : 1.06) + pad, h = R * half + pad;
        return { x0, x1, y0: -h, y1: h };
    },
    *bakeSprites(scale) {
        if (this._sprites && this._spriteScale >= scale) return;
        const tints = Object.keys(this.tints()), GAP = 2;
        const boxes = this.SPECIES.map(sp => this.spriteBox(sp));
        const cw = Math.ceil((boxes[0].x1 - boxes[0].x0) * scale) + GAP;
        const rowH = boxes.map(b => Math.ceil((b.y1 - b.y0) * scale) + GAP);
        const atlas = document.createElement('canvas');
        atlas.width = cw * (tints.length + 1);
        atlas.height = rowH.reduce((a, b) => a + b, 0);
        const A = atlas.getContext('2d');
        const S = {}, SH = {};
        let y = 0;
        for (let r = 0; r < this.SPECIES.length; r++) {
            const sp = this.SPECIES[r], b = boxes[r];
            const w = cw - GAP, h = rowH[r] - GAP;
            const cell = (c) => ({ src: atlas, sx: c * cw, sy: y, sw: w, sh: h, b });
            const tb = this.spriteBox(sp, true);
            for (let c = 0; c < tints.length; c++) {
                const e = cell(c);
                A.save();
                A.beginPath(); A.rect(e.sx, e.sy, w, h); A.clip();
                A.setTransform(scale, 0, 0, scale, e.sx - b.x0 * scale, e.sy - b.y0 * scale);
                this.paintLeaf(A, sp, tints[c], this.REF);
                A.restore();
                // Лист берётся из ячейки по тесной рамке (подпрямоугольник).
                S[sp + ':' + tints[c]] = { src: atlas, sx: e.sx + (tb.x0 - b.x0) * scale, sy: e.sy + (tb.y0 - b.y0) * scale,
                                           sw: (tb.x1 - tb.x0) * scale, sh: (tb.y1 - tb.y0) * scale, b: tb };
                yield;
            }
            // Тень рисуется на отдельном холсте (фигура уходит за край, на
            // холсте остаётся только её размытый след) и копируется в атлас.
            const t = document.createElement('canvas');
            t.width = w; t.height = h;
            const g = t.getContext('2d'), off = w + 40;
            g.setTransform(scale, 0, 0, scale, -b.x0 * scale - off, -b.y0 * scale);
            g.shadowColor = PALETTE.garden.shadow;
            g.shadowBlur = 5 * scale;
            g.shadowOffsetX = off;
            g.fillStyle = PALETTE.garden.shadow;
            g.fill(this.leafPath(sp, this.REF));
            const e = cell(tints.length);
            A.drawImage(t, e.sx, e.sy);
            t.width = t.height = 0;
            SH[sp] = e;
            y += rowH[r];
            yield;
        }
        if (this._atlas) this._atlas.width = this._atlas.height = 0;
        this._atlas = atlas;
        this._sprites = S; this._shadows = SH; this._spriteScale = scale;
    },
    // Поставить лист: черешок в (x, y), направление a (рад), длина L.
    // Тень — со сдвигом (dx, dy) в координатах экрана.
    put(g, it, shadowA, dx, dy) {
        const k = it.L / this.REF, c = Math.cos(it.a) * k, s = Math.sin(it.a) * k;
        const m = g.getTransform ? g.getTransform() : null;
        const draw = (e, x, y) => {
            // Поворот и масштаб — одной матрицей поверх текущей: save/restore
            // на каждый из пары сотен листьев стоил бы больше самой картинки.
            if (m) g.setTransform(m.a * c + m.c * s, m.b * c + m.d * s, m.c * c - m.a * s, m.d * c - m.b * s,
                                  m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f);
            else { g.save(); g.translate(x, y); g.rotate(it.a); g.scale(k, k); }
            g.drawImage(e.src, e.sx, e.sy, e.sw, e.sh, e.b.x0, e.b.y0, e.b.x1 - e.b.x0, e.b.y1 - e.b.y0);
            if (!m) g.restore();
        };
        if (shadowA > 0) {
            g.globalAlpha = shadowA;
            draw(this._shadows[it.sp], it.x + (dx == null ? 2.5 : dx), it.y + (dy == null ? 3.5 : dy));
            g.globalAlpha = 1;
        }
        draw(this._sprites[it.sp + ':' + it.tint], it.x, it.y);
        if (m) g.setTransform(m);
    },

    // ---------- РАСКЛАДКА РАМКИ ----------
    // Обход края экрана: точка, наружная нормаль, касательная и толщина
    // полосы в этом месте. Углы обходятся дугой — лист в углу смотрит по
    // диагонали.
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
        // Углы: по три листа веером.
        [[0, 0, -1, -1], [W, 0, 1, -1], [W, H, 1, 1], [0, H, -1, 1]].forEach(([x, y, sx, sy]) => {
            for (let j = 0; j < 3; j++) {
                const a = Math.atan2(sy, sx) + (j - 1) * 0.35, nx = Math.cos(a), ny = Math.sin(a);
                pts.push({ x, y, nx, ny, thick: Math.hypot(I.x0, I.y0) * 0.9, edge: 'corner' });
            }
        });
        return pts;
    },
    layout() {
        if (this._layout) return this._layout;
        const rnd = gdRng(this.SEED), out = { back: [], mid: [], front: [] };
        const spec = {
            back:  { step: 21, off: [10, 18], reach: [2, 6] },
            mid:   { step: 27, off: [2, 8], reach: [4, this.PROT - 1] },
            front: { step: 43, off: [-6, 0], reach: [5, this.PROT] }
        };
        Object.keys(spec).forEach(layer => {
            const S = spec[layer];
            this.edgePoints(S.step, rnd).forEach(p => {
                const sp = this.SPECIES[Math.floor(rnd() * this.SPECIES.length)];
                // Отклонение от нормали: на узких боках лист ложится вдоль
                // края (иначе длинный лист пробьёт полосу насквозь), сверху и
                // снизу — почти поперёк.
                const sign = rnd() < 0.5 ? -1 : 1;
                const dev = p.edge === 'side' ? (56 + rnd() * 16) : p.edge === 'corner' ? (rnd() * 2 - 1) * 12 : (8 + rnd() * 30);
                const base = Math.atan2(-p.ny, -p.nx);
                const a = base + sign * dev * Math.PI / 180;
                const off = S.off[0] + rnd() * (S.off[1] - S.off[0]);
                const target = p.thick + S.reach[0] + rnd() * (S.reach[1] - S.reach[0]);
                // Сколько лист заходит внутрь: длина по оси плюс полуширина
                // поперёк (проекции на нормаль). Отсюда длина под заданный
                // заход.
                const c = Math.cos(dev * Math.PI / 180), s = Math.abs(Math.sin(dev * Math.PI / 180));
                const L = Math.max(30, Math.min(96, (target + off) / (c + this.HALF[sp] * s)));
                const jt = (rnd() - 0.5) * 6;
                out[layer].push({
                    x: p.x + p.nx * off - p.ny * jt, y: p.y + p.ny * off + p.nx * jt,
                    a, L, sp, tint: this.pickTint(rnd), layer
                });
            });
        });
        // Живые: из переднего слоя, равномерно по обходу, не у крестика.
        const C = this.cross, cand = out.front.filter(it => Math.hypot(it.x - C.x, it.y - C.y) > 70);
        const n = Math.min(this.LIVE, cand.length);
        for (let i = 0; i < n; i++) cand[Math.floor((i + 0.5) * cand.length / n)].live = true;
        return (this._layout = out);
    },

    // ---------- КРЕСТИК: ДВЕ СКРЕЩЁННЫЕ ВЕТОЧКИ ----------
    // Веточка — светлая кора с тёмным контуром и сучком, на конце листок.
    // Светлая, а не цвета листвы: крестик должен находиться глазом сразу.
    putCross(g) {
        const C = this.cross, k = PALETTE.garden, ink = PALETTE.ink, h = C.size / 2;
        g.save();
        g.translate(C.x, C.y);
        // Тень под крестиком — он лежит поверх листвы.
        g.fillStyle = gdA(k.shadow, 0.35);
        g.beginPath(); g.ellipse(2.5, 4, h * 0.95, h * 0.95, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = gdA(k.leaf[900], 0.55);
        g.beginPath(); g.ellipse(0, 0, h * 0.9, h * 0.9, 0, 0, Math.PI * 2); g.fill();
        const twig = (ang, bend, knot) => {
            g.save();
            g.rotate(ang);
            const P = new Path2D();
            P.moveTo(-h * 0.92, 0);
            P.quadraticCurveTo(0, bend, h * 0.92, 0);
            g.lineCap = 'round';
            g.strokeStyle = ink; g.lineWidth = 7.6; g.stroke(P);
            g.strokeStyle = k.bark[300]; g.lineWidth = 5; g.stroke(P);
            g.strokeStyle = gdMix(k.bark[300], k.cloud.lit, 0.5); g.lineWidth = 1.4;
            g.save(); g.translate(-0.4, -1.2); g.stroke(P); g.restore();
            // Сучок.
            g.strokeStyle = ink; g.lineWidth = 4.4;
            g.beginPath(); g.moveTo(knot, bend * 0.5); g.lineTo(knot + 5, bend * 0.5 - 6); g.stroke();
            g.strokeStyle = k.bark[300]; g.lineWidth = 2.2;
            g.beginPath(); g.moveTo(knot, bend * 0.5); g.lineTo(knot + 5, bend * 0.5 - 6); g.stroke();
            g.restore();
        };
        twig(Math.PI / 4, -3, -8);
        twig(-Math.PI / 4, 3, 6);
        g.restore();
        // Листки на концах веточек.
        const leafAt = (x, y, a, tint) => this.put(g, { x, y, a, L: 17, sp: 'beech', tint }, 0.4, 1.5, 2);
        leafAt(C.x + h * 0.62, C.y - h * 0.62, -Math.PI / 4 - 0.5, 'fresh');
        leafAt(C.x - h * 0.62, C.y + h * 0.62, Math.PI * 0.75 - 0.4, 'gold');
    },

    // ---------- РАМКА ----------
    paintBg(g) {
        const I = this.inner(), R = this.CORNER;
        g.fillStyle = this.bg;
        g.beginPath();
        g.rect(-2, -2, STAGE_W + 4, STAGE_H + 4);
        if (g.roundRect) g.roundRect(I.x0, I.y0, I.x1 - I.x0, I.y1 - I.y0, R); else g.rect(I.x0, I.y0, I.x1 - I.x0, I.y1 - I.y0);
        g.fill('evenodd');
        // Рамка отбрасывает тень на сцену: полоса темноты по внутренней
        // кромке. Дёшево (четыре градиента), а рамка встаёт над садом.
        const sh = PALETTE.garden.shadow, d = 12;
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
    rimScale(scale) { return Math.min(2, scale); },
    *drawGen(g, scale) {
        yield* this.bakeSprites(this.rimScale(scale));
        g.clearRect(0, 0, STAGE_W, STAGE_H);
        this.paintBg(g);
        const L = this.layout();
        let n = 0;
        for (const it of L.back) { this.put(g, it, 0.5); if (++n % 24 === 0) yield; }
        // Задний слой глубже — притемнить всё нарисованное (source-atop:
        // только там, где уже есть краска).
        const dim = (a) => {
            g.save();
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.globalCompositeOperation = 'source-atop';
            g.fillStyle = gdA(PALETTE.garden.leaf[900], a);
            g.fillRect(0, 0, g.canvas.width, g.canvas.height);
            g.restore();
        };
        dim(0.45);
        yield;
        for (const it of L.mid) { this.put(g, it, 0.45); if (++n % 24 === 0) yield; }
        dim(0.14);
        for (const it of L.front) { if (!it.live) this.put(g, it, 0.4); }
        this.putCross(g);
        yield;
    },

    // ---------- ЖИВЫЕ ЛИСТЬЯ ----------
    // Десяток листьев переднего слоя качается вокруг черешка: рамка дышит
    // ветром. Каждый — свой маленький холст с запечённой тенью; качание —
    // css-анимация на видеокарте, страница ничего не перерисовывает.
    // Состояния игры это не касается (инвариант 1: анимация — только
    // картинка).
    mountLive(rimEl, scale) {
        if (!this._sprites) return;
        const sc = this.rimScale(scale), L = this.layout();
        const box = document.createElement('div');
        box.className = 'gd-leaves-live';
        const R = gdRng(this.SEED + 31);
        const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        L.front.filter(it => it.live).forEach(it => {
            const m = it.L * 1.25 + 8, cv = document.createElement('canvas');
            cv.width = cv.height = Math.ceil(2 * m * sc);
            const g = cv.getContext('2d');
            g.setTransform(sc, 0, 0, sc, 0, 0);
            this.put(g, Object.assign({}, it, { x: m, y: m }), 0.4);
            cv.className = 'gd-leaf-live';
            Object.assign(cv.style, { left: (it.x - m) + 'px', top: (it.y - m) + 'px',
                                      width: 2 * m + 'px', height: 2 * m + 'px',
                                      transformOrigin: m + 'px ' + m + 'px' });
            const dur = 2.8 + R() * 2.4;
            cv.style.setProperty('--rot', (3 + R() * 3).toFixed(1) + 'deg');
            if (!calm) { cv.style.animationDuration = dur.toFixed(2) + 's'; cv.style.animationDelay = (-R() * dur).toFixed(2) + 's'; }
            else cv.style.animation = 'none';
            box.appendChild(cv);
        });
        rimEl.appendChild(box);
    }
};
