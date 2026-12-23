// Окно над мойкой: проём с откосами, деревянная рама со створками и
// форточкой, вид наружу планами, подоконник с базиликом.
// Продолжение KitchenRoomPaint.
//
// Раньше рама лежала прямо на плоскости стены, а за стеклом были пятна —
// окно читалось наклейкой. Теперь рама утоплена в стену на глубину откоса:
// проём на плоскости стены — это обрезка, всё за ним (вид, рама, откосы)
// рисуется внутри неё, и левый край рамы честно уходит за стену (камера
// левее окна), а правый и верхний откосы видны.
Object.assign(KitchenRoomPaint, {
    // depth — глубина откоса; box — короб рамы; imp — импост; sash — профиль
    // створки; trans — высота верхних стёкол (форточка и глухое).
    // Профили тоньше настоящих: на телефоне белая рама съедала стёкла.
    WIN_LOOK: { depth: 0.14, box: 0.036, imp: 0.04, sash: 0.026, trans: 0.22, gap: 0.004, ch: 0.007 },

    windowPaint() {
        const R = this.R, W = R.WINDOW, C = this.C, L = this.WIN_LOOK, c = this.ctx;
        const zw = R.ROOM.z1 - 0.002, zf = zw + L.depth, Fw = this.front(zw);
        // Свет из окна на стене вокруг — до проёма.
        this.soft(this.quad(Fw, W.x0 - 0.05, W.y0 - 0.05, W.x1 + 0.05, W.y1 + 0.05), this.A(C.sun, 0.55), 60);
        c.save();
        this.path(this.quad(Fw, W.x0, W.y0, W.x1, W.y1)); c.clip();
        this.winView(zf + 0.01);
        this.winGlass(zf);
        this.winFrame(zf);
        this.winReveal(zw, zf);
        c.restore();
        // Кромки проёма: правая и верхняя ловят свет с улицы.
        this.line([W.x1, W.y0, zw], [W.x1, W.y1, zw], C.wall.hi, this.rz(0.004, zw), 0.9);
        this.line([W.x0, W.y1, zw], [W.x1, W.y1, zw], C.wall.hi, this.rz(0.003, zw), 0.6);
        this.line([W.x0, W.y0, zw], [W.x0, W.y1, zw], C.wall.deep, this.rz(0.002, zw), 0.35);
        this.winSill(zw, zf);
        this.plant(W.x0 + 0.13, zw - 0.045, W.y0);
    },

    // Несколько многоугольников одним путём: заливка их объединения (у
    // облака и кроны — одна тень на всё, без тёмных швов между кругами).
    manyPath(polys) {
        const c = this.ctx;
        c.beginPath();
        polys.forEach(pts => pts.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }));
    },
    fillMany(polys, style) { this.manyPath(polys); this.ctx.fillStyle = style; this.ctx.fill(); },
    // Как soft, но для объединения: размытие одно на всё.
    softMany(polys, color, blur) {
        const c = this.ctx;
        let xmax = -Infinity;
        polys.forEach(pts => pts.forEach(p => { xmax = Math.max(xmax, this.P(p).x); }));
        const off = xmax - this.view.x + blur * 3 + 20;
        c.save();
        c.shadowColor = color; c.shadowBlur = blur * this.k; c.shadowOffsetX = off * this.k;
        c.translate(-off, 0);
        this.fillMany(polys, this.C.shadow);
        c.restore();
    },
    // Лист: заострённый овал, повёрнут на экране; жилка посередине.
    leafAt(q, ang, len, tone, vein, wide) {
        const c = this.ctx, w = wide || 0.34;
        c.save(); c.translate(q.x, q.y); c.rotate(ang);
        c.beginPath(); c.moveTo(0, 0);
        c.bezierCurveTo(len * 0.2, -len * w * 1.2, len * 0.75, -len * w * 1.1, len, 0);
        c.bezierCurveTo(len * 0.75, len * w * 1.1, len * 0.2, len * w * 1.2, 0, 0);
        c.fillStyle = tone; c.fill();
        if (vein) {
            c.beginPath(); c.moveTo(len * 0.05, 0); c.lineTo(len * 0.85, 0);
            c.strokeStyle = vein; c.lineWidth = this.lw(len * 0.05); c.stroke();
        }
        c.restore();
    },

    // Вид наружу на плоскости сразу за стеклом. Горизонт — на высоте глаза
    // (камера не наклонена, линия y = CAM.y одна на любой глубине), поэтому
    // земли почти не видно: небо, облака, холмы в дымке, крыши соседей,
    // кроны, а у самого стекла — ветка яблони. Дальнее ближе к цвету неба.
    winView(zv) {
        const R = this.R, W = R.WINDOW, C = this.C, V = C.view, c = this.ctx, F = this.front(zv);
        const yh = R.CAM.y, u0 = W.x0 - 0.2, u1 = W.x1 + 0.2, t0 = W.y0 - 0.2, t1 = W.y1 + 0.2, mx = (W.x0 + W.x1) / 2;
        const haze = (col, k) => this.mix(col, C.sky[500], k);
        // Небо: густое вверху, светлеет к горизонту; тёплое сияние справа —
        // солнце за краем проёма (оттуда и лучи на столешнице).
        this.fill(this.quad(F, u0, t0, u1, t1), this.vlin([0, t1, zv], [0, yh, zv], [[0, this.mix(C.sky.top, V.cloudSh, 0.25)], [0.5, C.sky.top], [0.85, C.sky[500]], [1, C.sky.low]]));
        this.fill(this.quad(F, u0, t0, u1, t1), this.rad([W.x1 + 0.12, W.y1 - 0.1, zv], this.rz(0.7, zv), [[0, this.A(C.sun, 0.7)], [0.5, this.A(C.sun, 0.2)], [1, this.A(C.sun, 0)]]));
        // Облака: тень снизу, светлые верха, плоское дно.
        const cloud = (cx, cy, s) => {
            const B = [[-0.075, 0, 0.032], [-0.04, 0.016, 0.042], [0.005, 0.03, 0.052], [0.05, 0.016, 0.044], [0.085, 0.002, 0.03], [0.0, 0.004, 0.04]];
            const blob = (k, dx, dy) => B.map(([bx, by, r]) => this.ellipse(F, cx + bx * s + dx * r * s, cy + by * s + dy * r * s, r * s * k, r * s * k * 0.88, 18));
            c.save();
            this.path(this.quad(F, u0, cy - 0.012 * s, u1, t1)); c.clip();
            this.softMany(blob(1, 0, 0), this.A(V.cloudSh, 0.85), this.rz(0.005, zv));
            this.fillMany(blob(0.9, 0.08, 0.22), V.cloudLo);
            this.fillMany(blob(0.68, 0.18, 0.4), V.cloud);
            c.restore();
            this.soft(this.ellipse(F, cx + 0.005 * s, cy - 0.01 * s, 0.09 * s, 0.008 * s, 18), this.A(V.cloudSh, 0.5), this.rz(0.006, zv));
        };
        cloud(W.x0 + 0.17, W.y1 - 0.2, 1.15);
        cloud(W.x1 - 0.14, W.y1 - 0.38, 0.8);
        cloud(mx + 0.03, W.y1 - 0.08, 0.6);
        // Птицы — две галочки у облака.
        [[W.x0 + 0.36, W.y1 - 0.3, 0.012], [W.x0 + 0.4, W.y1 - 0.27, 0.009]].forEach(([bx, by, s]) => {
            const a = this.P([bx - s, by + s * 0.4, zv]), m = this.P([bx, by, zv]), b = this.P([bx + s, by + s * 0.45, zv]);
            c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo((a.x + m.x) / 2, a.y - this.rz(s * 0.3, zv), m.x, m.y);
            c.quadraticCurveTo((m.x + b.x) / 2, b.y - this.rz(s * 0.3, zv), b.x, b.y);
            c.strokeStyle = this.A(V.bird, 0.6); c.lineWidth = this.lw(this.rz(0.0025, zv)); c.stroke();
        });
        // Холмы: дальний почти цвета неба, ближний зеленее.
        const ridge = (base, amps, top, bot) => {
            const pts = [];
            for (let u = u0; u <= u1 + 0.001; u += 0.015) {
                let h = base; amps.forEach(([a, f, p]) => { h += a * Math.sin(u * f + p); });
                pts.push(F(u, yh + h));
            }
            pts.push(F(u1, yh - 0.3), F(u0, yh - 0.3));
            this.fill(pts, this.vlin([0, yh + base + 0.03, zv], [0, yh, zv], [[0, top], [1, bot]]));
        };
        ridge(0.06, [[0.022, 4.5, 1], [0.009, 12, 2]], this.mix(V.hillFar, V.hillMid, 0.25), haze(V.hillFar, 0.3));
        ridge(0.026, [[0.012, 7, 0.5], [0.006, 17, 1.3]], V.hillMid, haze(V.hillMid, 0.25));
        // Луг до горизонта.
        this.fill(this.quad(F, u0, t0, u1, yh + 0.004), this.vlin([0, yh, zv], [0, yh - 0.12, zv], [[0, haze(V.meadow, 0.3)], [1, V.meadow]]));
        // Крыши соседей справа, из трубы — дымок.
        [[W.x1 - 0.2, 1], [W.x1 - 0.12, 0.8]].forEach(([hx, s], i) => {
            const b = yh + 0.008, w = 0.034 * s, hh = 0.02 * s, rh = 0.018 * s;
            this.fill(this.quad(F, hx - w / 2, b, hx + w / 2, b + hh), haze(V.house, 0.2));
            this.fill(this.quad(F, hx - w * 0.3, b + hh * 0.3, hx - w * 0.1, b + hh * 0.7), haze(V.roofLo, 0.3));
            this.fill([F(hx - w / 2 - 0.005, b + hh), F(hx, b + hh), F(hx, b + hh + rh)], haze(V.roofLo, 0.25));
            this.fill([F(hx, b + hh), F(hx + w / 2 + 0.005, b + hh), F(hx, b + hh + rh)], haze(V.roof, 0.2));
            if (i === 0) {
                const cx = hx + w * 0.25;
                this.fill(this.quad(F, cx - 0.003, b + hh + rh * 0.3, cx + 0.003, b + hh + rh * 1.05), haze(V.roofLo, 0.3));
                for (let k = 0; k < 6; k++) {
                    const t = k / 5;
                    this.fill(this.ellipse(F, cx + 0.004 + t * t * 0.05, b + hh + rh * 1.2 + t * 0.07, 0.005 + t * 0.012, 0.004 + t * 0.008, 14), this.A(V.smoke, 0.55 * (1 - t * 0.8)));
                }
            }
        });
        // Кроны: свет сверху справа (солнце там же).
        const tree = (tx, tr, tall, k) => {
            const cy0 = yh + tr * (tall ? 1.6 : 1.05), sx = tall ? 0.55 : 1;
            this.fill(this.quad(F, tx - 0.003, yh - 0.005, tx + 0.003, cy0), haze(V.bark, k + 0.2));
            const blobs = tall ? [[0, 0, 1], [0, -0.7, 0.8], [0, 0.7, 0.75]] : [[0, 0, 1], [-0.55, -0.25, 0.7], [0.55, -0.2, 0.72], [0.1, 0.5, 0.66]];
            const set = (kk, dx, dy) => blobs.map(([bx, by, s]) => this.ellipse(F, tx + bx * tr * sx + dx * tr * s, cy0 + by * tr + dy * tr * s, tr * s * kk * sx, tr * s * kk * 0.92, 16));
            this.fillMany(set(1, 0, 0), haze(V.treeLo, k));
            this.fillMany(set(0.78, 0.12, 0.14), haze(V.tree, k));
            this.fillMany(set(0.42, 0.3, 0.38), this.A(haze(V.treeHi, k * 0.6), 0.8));
        };
        [[W.x0 - 0.02, 0.05], [W.x0 + 0.1, 0.038], [W.x0 + 0.22, 0.055], [mx + 0.0, 0.042], [mx + 0.12, 0.05], [W.x1 - 0.05, 0.04]].forEach(([tx, tr], i) => tree(tx, tr, false, 0.32 - (i % 2) * 0.06));
        tree(W.x1 - 0.27, 0.024, true, 0.3);
        tree(W.x1 - 0.06, 0.022, true, 0.26);
        // Ближняя живая изгородь у горизонта — крупнее и насыщеннее.
        const hedge = [];
        for (let u = u0; u <= u1; u += 0.03) hedge.push(this.ellipse(F, u, yh - 0.004 + 0.008 * Math.sin(u * 23), 0.026, 0.02, 14));
        this.fillMany(hedge, V.treeLo);
        this.fillMany(hedge.map((_, i) => this.ellipse(F, u0 + i * 0.03 + 0.005, yh + 0.0 + 0.008 * Math.sin((u0 + i * 0.03) * 23), 0.018, 0.013, 14)), V.tree);
        // Ветка яблони от правого верхнего угла — у самого стекла, тёмная
        // на светлом небе: она и даёт глубину всему виду.
        const B = [[W.x1 + 0.1, W.y1 + 0.02], [W.x1 - 0.04, W.y1 - 0.1], [W.x1 - 0.16, W.y1 - 0.15], [W.x1 - 0.28, W.y1 - 0.155]];
        c.lineCap = 'round';
        for (let i = 0; i < B.length - 1; i++) {
            const p = this.P([B[i][0], B[i][1], zv]), q = this.P([B[i + 1][0], B[i + 1][1], zv]);
            const w = this.rz(0.016 - i * 0.004, zv);
            c.strokeStyle = V.bark; c.lineWidth = w; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke();
            c.strokeStyle = this.A(V.barkHi, 0.8); c.lineWidth = w * 0.35; c.beginPath(); c.moveTo(p.x, p.y - w * 0.25); c.lineTo(q.x, q.y - w * 0.25); c.stroke();
        }
        const r = this.rng(44), along = (t) => {
            const s = t * (B.length - 1), i = Math.min(Math.floor(s), B.length - 2), f = s - i;
            return [B[i][0] + (B[i + 1][0] - B[i][0]) * f, B[i][1] + (B[i + 1][1] - B[i][1]) * f];
        };
        // Яблоки висят под веткой, листья — веером по обе стороны.
        [[0.48, 0.034], [0.7, 0.05]].forEach(([t, dy]) => {
            const [ax, ay] = along(t), q = this.P([ax, ay - dy, zv]), top = this.P([ax, ay, zv]), rr = this.rz(0.02, zv);
            c.strokeStyle = V.bark; c.lineWidth = this.lw(rr * 0.12); c.beginPath(); c.moveTo(top.x, top.y); c.lineTo(q.x, q.y - rr * 0.8); c.stroke();
            const g = c.createRadialGradient(q.x + rr * 0.35, q.y - rr * 0.4, rr * 0.1, q.x, q.y, rr);
            g.addColorStop(0, V.appleHi); g.addColorStop(0.5, V.apple); g.addColorStop(1, this.mix(V.apple, C.shadow, 0.35));
            c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, rr, 0, Math.PI * 2); c.fill();
            c.fillStyle = this.A(C.frame.hi, 0.7); c.beginPath(); c.arc(q.x + rr * 0.4, q.y - rr * 0.45, rr * 0.16, 0, Math.PI * 2); c.fill();
        });
        for (let i = 0; i < 16; i++) {
            const t = 0.12 + 0.86 * i / 15, [lx, ly] = along(t), q = this.P([lx, ly, zv]);
            const ang = (i % 2 ? -1 : 1) * (0.7 + r() * 0.6) + Math.PI * (i % 2 ? 0.05 : 0.95) - 0.2;
            const tone = [V.treeLo, V.tree, this.mix(V.tree, V.treeHi, 0.5)][Math.floor(r() * 3)];
            this.leafAt(q, ang, this.rz(0.05 + r() * 0.025, zv), tone, this.A(V.treeHi, 0.55));
        }
    },

    // Стекло: лёгкий холодный тон, отражение тёплой кухни снизу, косые
    // блики. Засохших капель нет: в кадре раковины они висели рядом с
    // бутылями и читались пузырями в бутыли.
    winGlass(zf) {
        const W = this.R.WINDOW, C = this.C, c = this.ctx, F = this.front(zf), mx = (W.x0 + W.x1) / 2;
        this.fill(this.quad(F, W.x0, W.y0, W.x1, W.y1), this.A(C.cool, 0.08));
        this.fill(this.quad(F, W.x0, W.y0, W.x1, W.y0 + 0.4), this.vlin([0, W.y0, zf], [0, W.y0 + 0.4, zf], [[0, this.A(C.glow, 0.16)], [1, this.A(C.glow, 0)]]));
        [[W.x0 + 0.12, 0.1, 0.2], [W.x0 + 0.29, 0.035, 0.14], [mx + 0.16, 0.07, 0.15], [mx + 0.27, 0.02, 0.12]].forEach(([u, w, al]) => {
            this.fill([F(u, W.y1), F(u + w, W.y1), F(u + w - 0.32, W.y0), F(u - 0.32, W.y0)], this.A(C.frame.hi, al));
        });
    },

    // Рама: короб, импост, фрамуга; внизу две створки, вверху форточка и
    // глухое стекло. Профиль крашеного дерева: светлая фаска снизу проёма,
    // тёмная сверху, щель вокруг створки, уплотнитель у стекла.
    winFrame(zf) {
        const W = this.R.WINDOW, C = this.C, L = this.WIN_LOOK, Fr = C.frame, Br = C.brass, c = this.ctx, F = this.front(zf);
        const bx = L.box, mx = (W.x0 + W.x1) / 2, im = L.imp / 2;
        const ty1 = W.y1 - bx - L.trans, ty0 = ty1 - L.box * 0.9;
        const rect = (a0, b0, a1, b1) => this.quad(F, a0, b0, a1, b1);
        const ring = (o, i, style) => {
            this.path(rect(o[0], o[1], o[2], o[3])); const p2 = rect(i[0], i[1], i[2], i[3]);
            p2.reverse().forEach((p, k) => { const q = this.P(p); if (k) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
            c.fillStyle = style; c.fill();
        };
        const shrink = (o, d) => [o[0] + d, o[1] + d, o[2] - d, o[3] - d];
        // Короб, импост, фрамуга — одна заливка, кромки линиями.
        [[W.x0, W.y1 - bx, W.x1, W.y1], [W.x0, W.y0, W.x1, W.y0 + bx], [W.x0, W.y0, W.x0 + bx, W.y1], [W.x1 - bx, W.y0, W.x1, W.y1],
         [mx - im, W.y0 + bx, mx + im, W.y1 - bx], [W.x0 + bx, ty0, W.x1 - bx, ty1]].forEach(b => this.fill(rect(b[0], b[1], b[2], b[3]), Fr[500]));
        this.line([W.x0 + bx, ty1, zf], [W.x1 - bx, ty1, zf], Fr.hi, this.rz(0.003, zf), 0.9);
        this.line([W.x0 + bx, ty0, zf], [W.x1 - bx, ty0, zf], Fr.lo, this.rz(0.003, zf), 0.9);
        const pane = (o, sash) => {
            let g = o;
            if (sash) {
                ring(o, shrink(o, L.gap), this.A(C.shadow, 0.35));
                ring(shrink(o, L.gap), shrink(o, L.gap + L.sash), Fr[500]);
                const s = shrink(o, L.gap);
                this.line([s[0], s[3], zf], [s[2], s[3], zf], Fr.hi, this.rz(0.0025, zf), 0.9);
                g = shrink(o, L.gap + L.sash);
            }
            const h = shrink(g, L.ch), Q = (a, b) => F(a, b);
            this.fill([Q(g[0], g[3]), Q(g[2], g[3]), Q(h[2], h[3]), Q(h[0], h[3])], Fr.lo);
            this.fill([Q(g[0], g[1]), Q(g[2], g[1]), Q(h[2], h[1]), Q(h[0], h[1])], Fr.hi);
            this.fill([Q(g[0], g[1]), Q(h[0], h[1]), Q(h[0], h[3]), Q(g[0], g[3])], this.mix(Fr[500], Fr.lo, 0.5));
            this.fill([Q(g[2], g[1]), Q(h[2], h[1]), Q(h[2], h[3]), Q(g[2], g[3])], this.mix(Fr[500], Fr.hi, 0.6));
            this.path(rect(h[0], h[1], h[2], h[3]));
            c.strokeStyle = this.A(C.shadow, 0.4); c.lineWidth = this.lw(this.rz(0.002, zf)); c.stroke();
            // Тень от верхней планки на стекле.
            this.fill(rect(h[0], h[3] - 0.03, h[2], h[3]), this.vlin([0, h[3], zf], [0, h[3] - 0.03, zf], [[0, this.A(C.shadow, 0.15)], [1, this.A(C.shadow, 0)]]));
            return o;
        };
        const lowL = pane([W.x0 + bx, W.y0 + bx, mx - im, ty0], true);
        const lowR = pane([mx + im, W.y0 + bx, W.x1 - bx, ty0], true);
        const topL = pane([W.x0 + bx, ty1, mx - im, W.y1 - bx], true);
        pane([mx + im, ty1, W.x1 - bx, W.y1 - bx], false);
        // Ручка правой створки — латунь, как ручки шкафов: розетка и рычаг
        // вниз. Рычаг стоит над рамой — тень ложится левее и ниже.
        const hu = lowR[0] + L.gap + L.sash / 2, hv = (lowR[1] + lowR[3]) / 2 + 0.03, Fh = this.front(zf - 0.03);
        this.soft(this.rr(F, hu - 0.004, hv - 0.085, hu + 0.012, hv - 0.004, 0.006, 3), this.A(C.shadow, 0.35), this.rz(0.006, zf));
        this.fill(this.rr(F, hu - 0.011, hv - 0.024, hu + 0.011, hv + 0.024, 0.007, 3), this.hlin([hu - 0.011, hv, zf], [hu + 0.011, hv, zf], [[0, Br.lo], [0.4, Br.hi], [1, Br[500]]]));
        this.fill(this.rr(Fh, hu - 0.0065, hv - 0.08, hu + 0.0065, hv + 0.006, 0.0065, 3), this.hlin([hu - 0.0065, hv, zf - 0.03], [hu + 0.0065, hv, zf - 0.03], [[0, Br[500]], [0.35, Br.hi], [1, Br.lo]]));
        this.line([hu - 0.002, hv - 0.075, zf - 0.03], [hu - 0.002, hv, zf - 0.03], C.frame.hi, this.rz(0.0016, zf), 0.6);
        // Петли левой створки и защёлка форточки.
        [lowL[1] + 0.05, lowL[3] - 0.07].forEach(v => this.fill(this.rr(F, lowL[0] - 0.004, v, lowL[0] + 0.006, v + 0.05, 0.003, 2), this.hlin([lowL[0] - 0.004, v, zf], [lowL[0] + 0.006, v, zf], [[0, Br.lo], [0.5, Br.hi], [1, Br[500]]])));
        const fu = topL[2] - L.gap - L.sash / 2, fv = (topL[1] + topL[3]) / 2;
        this.fill(this.ellipse(F, fu, fv, 0.008, 0.008, 14), this.rad([fu - 0.002, fv + 0.002, zf], this.rz(0.009, zf), [[0, Br.hi], [1, Br.lo]]));
    },

    // Откосы: правый смотрит к камере и днём самый светлый, верхний —
    // вниз, темнее; часть подоконника между стеной и рамой.
    winReveal(zw, zf) {
        const W = this.R.WINDOW, C = this.C, J = this.side(W.x1), Tp = this.top(W.y1), Bt = this.top(W.y0);
        this.fill(this.quad(J, zw, W.y0, zf, W.y1), this.hlin([W.x1, 1.8, zf], [W.x1, 1.8, zw], [[0, this.mix(C.wall.hi, C.sun, 0.6)], [1, C.wall[500]]]));
        this.ao(J, zf - 0.05, W.y0, zf, W.y1, 'a1', 0.22);
        this.fill(this.quad(Tp, W.x0, zw, W.x1, zf), this.vlin([0, W.y1, zw], [0, W.y1, zf], [[0, C.wall.lo], [1, this.mix(C.wall.lo, C.wall.deep, 0.45)]]));
        this.ao(Tp, W.x0, zf - 0.05, W.x1, zf, 'b1', 0.25);
        this.fill(this.quad(Bt, W.x0, zw, W.x1, zf), this.vlin([0, W.y0, zf], [0, W.y0, zw], [[0, C.frame[500]], [1, C.frame.hi]]));
        this.ao(Bt, W.x0, zf - 0.04, W.x1, zf, 'b1', 0.18);
    },

    // Подоконник в комнату: верх, скруглённый нос, левый торец (камера
    // левее), тень на кафеле.
    winSill(zw) {
        const W = this.R.WINDOW, C = this.C, Fr = C.frame, y = W.y0, zs = zw - 0.085, e = 0.06, th = 0.032;
        this.soft(this.quad(this.front(zw), W.x0 - e, y - th - 0.035, W.x1 + e, y - th), this.A(C.shadow, 0.28), this.rz(0.012, zw));
        this.fill(this.quad(this.top(y), W.x0 - e, zs, W.x0, zw), Fr.hi);
        this.fill(this.quad(this.top(y), W.x1, zs, W.x1 + e, zw), Fr.hi);
        this.fill(this.quad(this.top(y), W.x0, zs, W.x1, zw), this.vlin([0, y, zs], [0, y, zw], [[0, Fr.hi], [1, this.mix(Fr.hi, Fr[500], 0.6)]]));
        this.fill(this.quad(this.side(W.x0 - e), zs, y - th, zw, y), Fr.lo);
        const Fs = this.front(zs);
        this.fill(this.quad(Fs, W.x0 - e, y - th, W.x1 + e, y), this.vlin([0, y, zs], [0, y - th, zs], [[0, Fr.hi], [0.35, Fr[500]], [1, Fr.lo]]));
        this.line([W.x0 - e, y, zs], [W.x1 + e, y, zs], Fr.hi, this.rz(0.003, zs), 0.9);
        this.line([W.x0 - e, y - th, zs], [W.x1 + e, y - th, zs], C.shadow, this.rz(0.002, zs), 0.3);
    },

    // Базилик в терракотовом горшке — единственная «жизнь» на задней стене;
    // кухня без растения читается выставочным образцом. Свет из окна сзади:
    // верхние края листьев светятся.
    plant(x, z, y) {
        const C = this.C, Pl = C.plant, c = this.ctx, F = this.front(z), r = this.rng(91);
        const h = 0.085, rt = 0.048, rb = 0.036, rim = 0.016;
        this.soft(this.ellipse(this.top(y + 0.001), x + 0.012, z - 0.004, rb * 1.4, 0.03, 16), this.A(C.shadow, 0.3), this.rz(0.01, z));
        this.fill([F(x - rb, y), F(x + rb, y), F(x + rt, y + h - rim), F(x - rt, y + h - rim)], this.hlin([x - rt, y, z], [x + rt, y, z], [[0, Pl.potLo], [0.3, Pl.pot], [0.55, this.mix(Pl.pot, C.sun, 0.25)], [1, Pl.potLo]]));
        this.fill(this.quad(F, x - rt - 0.005, y + h - rim - 0.004, x + rt + 0.005, y + h - rim), this.A(C.shadow, 0.2));
        this.fill(this.quad(F, x - rt - 0.005, y + h - rim, x + rt + 0.005, y + h), this.hlin([x - rt, y, z], [x + rt, y, z], [[0, Pl.potLo], [0.35, this.mix(Pl.pot, C.sun, 0.3)], [1, Pl.potLo]]));
        this.fill(this.ellipse(this.top(y + h), x, z + 0.005, rt, 0.03, 18), this.mix(C.top.deep, C.shadow, 0.35));
        // Базилик — куст-купол из широких выпуклых листьев. Листья узкие и
        // веером на стеблях читались совсем другим растением — только овал.
        const leaves = [], Rb = 0.07;
        for (let i = 0; i < 34; i++) {
            const th = 0.15 + r() * (Math.PI - 0.3), rho = 0.25 + Math.sqrt(r()) * 0.75;
            leaves.push({ dx: Math.cos(th) * rho * Rb * 1.15, dy: 0.004 + Math.sin(th) * rho * Rb, rho, s: 0.028 + r() * 0.014, k: r() });
        }
        // Дальние (по краю купола) — раньше, ближние к середине — поверх.
        leaves.sort((a, b) => b.rho - a.rho);
        const stem0 = this.P([x, y + h, z]);
        c.strokeStyle = Pl.lo; c.lineWidth = this.lw(this.rz(0.0025, z));
        [-0.02, 0, 0.018].forEach(d => { const q = this.P([x + d, y + h + 0.03, z]); c.beginPath(); c.moveTo(stem0.x, stem0.y); c.lineTo(q.x, q.y); c.stroke(); });
        leaves.forEach(o => {
            const q = this.P([x + o.dx * 0.6, y + h + o.dy * 0.75, z]);
            const tip = Math.atan2(-o.dy, o.dx) + (r() - 0.5) * 0.6;
            const L = this.rz(o.s, z), tone = this.mix(Pl.lo, Pl.hi, 0.15 + o.k * 0.45 + (1 - o.rho) * 0.25);
            this.leafAt(q, tip, L, tone, this.A(Pl.lo, 0.5), 0.5);
            // Свет из окна сзади: светлый край по верхней кромке листа.
            this.leafAt({ x: q.x, y: q.y - L * 0.06 }, tip - 0.06, L * 0.85, this.A(Pl.hi, 0.35), null, 0.3);
        });
    }
});
