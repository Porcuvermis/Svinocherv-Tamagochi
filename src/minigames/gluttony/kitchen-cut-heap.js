// ================= КУХНЯ: НАРЕЗКА — КУСОЧЕК И ГОРКА =================
// Продолжение KitchenCutPaint. Кусочек — призма с гранями: основание
// любой выпуклой формы, вытянутое вверх. Кубик, долька, четвертинка,
// камешек — одна процедура (prism) с разным основанием; верх — мокрая
// мякоть, бока темнеют слева направо, кромка верха ловит свет. Первая
// версия — два сглаженных пятна друг над другом — читалась галькой.
Object.assign(KitchenCutPaint, {
    // Основание — точки на доске [x, z] (z — к зрителю), h — высота.
    // o: { base, h, face(k, nx) → цвет грани k, top(g, path), r — скругление,
    //      x, y — куда поставить }.
    ZY: 0.6,                                 // наклон камеры: глубина на экране
    prism(g, key, o) {
        const F = this.FP(), x0 = o.x || 0, y0 = o.y || 0, h = o.h;
        const low = o.base.map(p => [x0 + p[0], y0 + p[1] * this.ZY]), up = low.map(p => [p[0], p[1] - h]), n = low.length;
        const hull = this.round(this.hull(low.concat(up)), o.r == null ? 2.4 : o.r), top = this.round(up, o.r == null ? 2 : o.r * 0.85);
        this.outline(g, hull, key, 1.9, 0.9, 13);
        g.save(); g.clip(hull);
        // Бока: видны грани, чья нормаль смотрит на зрителя.
        for (let i = 0; i < n; i++) {
            const a = o.base[i], b = o.base[(i + 1) % n], nx = a[1] - b[1], nz = b[0] - a[0], l = Math.hypot(nx, nz) || 1;
            if (nz / l < 0.02) continue;
            const A1 = low[i], B1 = low[(i + 1) % n], c = o.face(i, nx / l);
            g.fillStyle = F.lin(g, 0, y0 - h, 0, y0 + 8, [[0, c], [1, this.mix(c, this.dark(key), 0.35)]]);
            g.strokeStyle = g.fillStyle; g.lineWidth = 0.6;
            g.beginPath(); g.moveTo(A1[0], A1[1] + 1); g.lineTo(B1[0], B1[1] + 1); g.lineTo(B1[0], B1[1] - h); g.lineTo(A1[0], A1[1] - h); g.closePath();
            g.fill(); g.stroke();
        }
        if (o.sides) o.sides(g, hull);
        g.restore();
        g.save(); g.clip(top); o.top(g, top, x0, y0 - h); g.restore();
        // Кромка верха — светлая со стороны окна и по переднему ребру.
        g.save(); g.clip(hull);
        g.strokeStyle = this.A(this.F().spec, 0.5); g.lineWidth = 0.9; g.stroke(top);
        g.restore();
        return { hull, top };
    },
    hull(pts) {
        const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = q => {
            const s = [];
            q.forEach(c => {
                while (s.length > 1) {
                    const a = s[s.length - 2], b = s[s.length - 1];
                    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 0) s.pop(); else break;
                }
                s.push(c);
            });
            s.pop(); return s;
        };
        return half(p).concat(half(p.reverse()));
    },
    // Квадрат со стороной 2a, повёрнутый на yaw; руку выдаёт лёгкая
    // неровность углов.
    square(a, yaw, rng, w) {
        return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(q => {
            const x = q[0] * a * (w || 1) * (0.94 + rng() * 0.12), z = q[1] * a * (0.94 + rng() * 0.12);
            return [x * Math.cos(yaw) - z * Math.sin(yaw), x * Math.sin(yaw) + z * Math.cos(yaw)];
        });
    },
    // Долька: угол в середине, дуга — кожура. Первая сторона — от угла.
    sector(r, a0, da) {
        const pts = [[0, 0]], n = 7;
        for (let i = 0; i <= n; i++) { const a = a0 - da * i / n; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
        const cx = Math.cos(a0 - da / 2) * r * 0.5, cz = Math.sin(a0 - da / 2) * r * 0.5;
        return pts.map(p => [p[0] - cx, p[1] - cz]);
    },

    // ---------- КУСОЧЕК ----------
    // v 0–2 — три вида куска; 3–5 — они же с другим зерном (для горки).
    chunkCanvas(key, v) {
        const { c, g } = this.canvas(this.CHUNK, 4), C = this.F(), F = this.FP(), t = this.type(key), kind = v % 3;
        const rng = KitchenRoomPaint.rng(43 + v * 29 + key.length * 5), yaw = [0.42, -0.5, 0.2][kind] + (v > 2 ? 0.25 : 0);
        this.shade(g, 1.5, 9, 14, 0.5, 0.5);
        const lit = (a, b) => (i, nx) => this.mix(a, b, 0.5 + 0.5 * nx);
        const spec = (x, y, rx, ry) => F.spec(g, x, y, rx, ry, -0.35, 0.95);
        if (t === 'meat') {
            const M = C.flesh, FT = C.fat, fat = kind === 1;
            this.prism(g, key, {
                base: this.square(8.8, yaw, rng, 1.12), h: 11, y: 5,
                face: lit(M[3], M[1]),
                sides: (q, p) => {
                    // Сало слоем по правому боку: без него кубик — просто красный.
                    if (fat) { q.fillStyle = F.lin(q, 0, -8, 0, 12, [[0, FT[2]], [1, FT[0]]]); q.beginPath(); q.moveTo(4.5, -12); q.lineTo(20, -12); q.lineTo(20, 18); q.lineTo(5.5, 18); q.closePath(); q.fill(); }
                    F.soft(q, FT[1], x => { x.lineWidth = 0.9; x.beginPath(); x.moveTo(-10, 1); x.quadraticCurveTo(-5, 3, 0, 1.5); x.stroke(); }, 0.6, 0.6);
                },
                top: (q, p, x, y) => {
                    q.fillStyle = this.mix(M[3], M[4], 0.35); q.fill(p);
                    F.glow(q, p, x - 4, y - 2, 11, M[5], 0.6);
                    F.soft(q, FT[2], z => {
                        z.fill(F.taper([[x - 8, y + 1], [x - 2, y - 0.5 + rng() * 2], [x + 5, y - 3]], 1.7));
                        z.fill(F.taper([[x - 3, y + 4], [x + 1, y + 2], [x + 6, y + 2.5]], 1.2));
                    }, 0.5, 0.75, p);
                    if (fat) { q.fillStyle = FT[2]; q.beginPath(); q.moveTo(x + 3.5, y - 9); q.lineTo(x + 5.5, y + 9); q.lineTo(x + 16, y + 9); q.lineTo(x + 16, y - 9); q.closePath(); q.fill(); }
                }
            });
            spec(-4.5, -9.5, 2.9, 1); spec(-0.5, -11, 1, 0.5); spec(-7.5, 0, 0.6, 1.5);
        } else if (t === 'potato') {
            const P = C.potato, FT = C.fat, peel = kind === 2;
            this.prism(g, key, {
                base: this.square(9, yaw, rng, 1.08), h: 11.5, y: 5.5, r: 1.8,
                face: (i, nx) => peel && nx < 0.4 ? this.mix(P[3], P[2], 0.5 + nx) : this.mix(P[5], P[3], 0.42 + 0.5 * nx),
                top: (q, p, x, y) => {
                    q.fillStyle = P[5]; q.fill(p);
                    F.glow(q, p, x - 4, y - 2, 12, FT[2], 0.9);
                    F.texture(q, p, 1.4, 241 + v, 0.2, 'soft-light');
                }
            });
            spec(-4, -9.5, 2.4, 0.8);
        } else if (t === 'carrot') {
            const K = C.carrot, quarter = kind === 2;
            this.prism(g, key, {
                base: quarter ? this.sector(17, 2.5, 1.9) : this.square(8.4, yaw, rng), h: quarter ? 8 : 11, y: 5, r: 1.7,
                face: lit(K[4], K[1]),
                top: (q, p, x, y) => {
                    q.fillStyle = this.mix(K[4], K[3], 0.3); q.fill(p);
                    F.glow(q, p, x - 4, y - 2, 12, K[5], 0.6);
                    // Сердцевина — светлая долька в углу.
                    const cx = quarter ? x + 5 : x + 6, cy = quarter ? y - 4.5 : y - 3.5;
                    q.fillStyle = K[5]; q.strokeStyle = this.A(K[2], 0.8); q.lineWidth = 1;
                    q.beginPath(); q.ellipse(cx, cy, 7, 4.4, 0, 0, 7); q.fill(); q.stroke();
                }
            });
            spec(-5, -8, 2.5, 0.85); spec(-6, 0.5, 0.6, 1.5);
        } else if (t === 'tomato') {
            const T = C.tomato, P = C.potato, dice = kind === 1;
            // Дольки кожурой к зрителю и кубик мякоти: глянец кожуры и
            // желе с семечками — то, из чего томат и «сочный».
            const res = this.prism(g, key, {
                base: dice ? this.square(8.6, yaw, rng, 1.1) : this.sector(17, kind ? 2.2 : 2.75, 1.9), h: dice ? 10 : 9.5, y: 5, r: dice ? 2.8 : 2,
                face: lit(T[3], T[1]),
                top: (q, p, x, y) => {
                    q.fillStyle = this.mix(T[4], T[3], 0.35); q.fill(p);
                    F.glow(q, p, x - 4, y - 2, 11, T[5], 0.6);
                    const gx = x + (dice ? 1.5 : 0), gy = y + (dice ? 0 : -0.6);
                    q.fillStyle = T[2]; q.beginPath(); q.ellipse(gx, gy, 6, 2.9, 0, 0, 7); q.fill();
                    q.fillStyle = this.A(T[5], 0.5); q.beginPath(); q.ellipse(gx - 1.4, gy - 0.8, 3.4, 1.1, 0, 0, 7); q.fill();
                    [[-3, 0.4], [0.6, -0.8], [3, 0.7]].forEach(s => { q.fillStyle = P[5]; q.beginPath(); q.ellipse(gx + s[0], gy + s[1], 1.3, 0.8, s[0], 0, 7); q.fill(); });
                }
            });
            if (!dice) F.glow(g, res.hull, -4, 2, 8, T[4], 0.55);
            spec(-5.5, dice ? -8 : 1.5, 2.6, dice ? 0.9 : 1.1); spec(-1, dice ? -9 : 3.4, 1, 0.5);
        } else if (t === 'berry') {
            if (kind === 0) this.berryDome(g, 0, -0.5, 11.2);
            else if (kind === 1) this.berryFace(g, -0.8, -1, 11, v);
            else { this.berryDome(g, 3.5, -4, 8.6); this.berryFace(g, -3.5, 3, 8.8, v); }
        } else if (t === 'herb') {
            // Рубленый лист: крупные клочья внахлёст, а не точки.
            const L = [[[-11, 5, -0.55, 21, 14, true], [-6, 7, -0.1, 18, 12, false]],
                       [[11, 6, -2.6, 21, 14, true], [8, 0, 2.75, 19, 13, false]],
                       [[-3, 10, -1.35, 20, 13, false], [-10, 3, 0.15, 17, 11, false]]][kind];
            L.forEach((l, i) => F.basilLeaf(g, l[0], l[1], l[2] + (rng() - 0.5) * 0.3, l[3], l[4], l[5], 170 + v * 3 + i));
        } else if (t === 'pepper') {
            this.ring(g, kind, v);
        } else {                                      // пищеблок: осколок брикета во льду
            const Bk = C.block, In = this.In(), R = PALETTE.kitchenRoom, ice = kind === 2;
            const base = [];
            for (let i = 0; i < 5; i++) { const a = 2.6 - i / 5 * 6.283 + (rng() - 0.5) * 0.5, q = 10.5 * (0.85 + rng() * 0.25); base.push([Math.cos(a) * q, Math.sin(a) * q]); }
            this.prism(g, key, {
                base, h: ice ? 9 : 11.5, y: 5, r: 0.8,
                face: ice ? lit(In.frost, In.shelfEdge) : lit(Bk[4], Bk[1]),
                sides: q => { if (!ice) { F.dots(q, this.round([[-15, -14], [15, -14], [15, 14], [-15, 14]], 1), 26, Bk[0], 0.4, 1, 0.5, 31 + v, [-14, -8, 28, 22]); } },
                top: (q, p, x, y) => {
                    q.fillStyle = ice ? R.frame.hi : Bk[5]; q.fill(p);
                    if (ice) { F.glow(q, p, x + 5, y + 2, 10, In.shelfEdge, 0.6); return; }
                    F.dots(q, p, 22, Bk[1], 0.4, 1, 0.6, 37 + v, [-12, -16, 24, 18]);
                    // Наледь у дальнего края.
                    q.fillStyle = this.A(R.frame.hi, 0.85); q.beginPath(); q.ellipse(x - 2, y - 5, 9, 3.2, 0.1, 0, 7); q.fill();
                }
            });
            spec(-4, -9.5, 2.2, 0.7);
        }
        return c;
    },

    // Колечко чили: труба с дыркой — внутри тёмная стенка и семечко.
    ring(g, kind, v) {
        const F = this.FP(), P = this.F().pepper, FT = this.F().fat;
        const [rx, ry, h, tilt] = [[11, 6.6, 7.5, -0.12], [9.6, 7.4, 7, 0.32], [10.4, 5.6, 9, 0.05]][kind];
        g.save(); g.rotate(tilt); g.translate(0, -2.5);
        const el = (y, a, b) => { const p = new Path2D(); p.ellipse(0, y, a, b, 0, 0, 7); return p; };
        const body = new Path2D(); body.ellipse(0, h, rx, ry, 0, 0, Math.PI); body.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2); body.closePath();
        this.outline(g, body, 'pepper', 1.9, 0.9, 12);
        g.fillStyle = F.lin(g, -rx, 0, rx, 0, [[0, P[3]], [0.3, P[4]], [0.55, P[3]], [1, P[1]]]); g.fill(body);
        const top = el(0, rx, ry), hole = el(0.3, rx * 0.63, ry * 0.6);
        g.fillStyle = F.lin(g, -rx, -ry, rx, ry, [[0, P[5]], [0.5, P[4]], [1, P[3]]]); g.fill(top);
        g.fillStyle = P[0]; g.fill(hole);
        g.save(); g.clip(hole);
        g.fillStyle = P[2]; g.beginPath(); g.ellipse(0, -1.6, rx * 0.62, ry * 0.6, 0, 0, 7); g.fill();
        g.fillStyle = P[0]; g.beginPath(); g.ellipse(0.4, 1.8, rx * 0.56, ry * 0.5, 0, 0, 7); g.fill();
        [[-2.6, 0.6, 0.3], [2.2, -0.6, -0.4]].slice(0, kind === 2 ? 1 : 2).forEach(s => {
            g.fillStyle = FT[1]; g.beginPath(); g.ellipse(s[0], s[1], 2.4, 1.6, s[2] + v, 0, 7); g.fill();
            g.fillStyle = FT[2]; g.beginPath(); g.ellipse(s[0] - 0.4, s[1] - 0.4, 1.2, 0.7, s[2] + v, 0, 7); g.fill();
        });
        g.restore();
        F.spec(g, -rx * 0.5, h * 0.62 + ry * 0.62, 2.6, 1, 0.35, 0.95);
        F.spec(g, -rx * 0.55, -ry * 0.6, 1.8, 0.6, -0.6, 0.9);
        g.restore();
    },

    // ---------- ГОРКА ----------
    // Финал нарезки (п. 2.7): нож сгрёб кусочки в горку — из тех же кусков,
    // что лежали на доске. Начало координат — середина основания. keys —
    // 'pork' или 'pork+tomato' (смешанная).
    //
    // Куски крупные и их немного: в первой версии шестьдесят крошек давали
    // ровный треугольник гальки. Купол круглый и высокий, бока крутые;
    // щели между кусками — собственный тёмный цвет продукта, а не серый;
    // под сочными — лужица сока; рядом отвалились целые куски.
    HEAP: { x: -88, y: -92, w: 176, h: 124 },
    HEAP_W: 60, HEAP_H: 72,
    // Кусочек для горки — с тенью, запечённой один раз (тень холста на
    // каждом куске стоила 40–60 мс на горку).
    CHUNK_S: { x: -23, y: -23, w: 48, h: 50 },
    // Холст кусочка держим: из него же печётся горка.
    chunkRaw(key, v) {
        const id = key + ':' + v;
        this.raw = this.raw || {};
        return this.raw[id] || (this.raw[id] = this.chunkCanvas(key, v));
    },
    chunkC(key, v) {
        const id = key + ':' + v;
        this.chunkCache = this.chunkCache || {};
        if (this.chunkCache[id]) return this.chunkCache[id];
        const B = this.CHUNK, K = this.K, { c, g } = this.canvas(this.CHUNK_S);
        g.shadowColor = this.A(this.dark(key), 0.75); g.shadowBlur = 5 * K;
        g.shadowOffsetX = 1.6 * K; g.shadowOffsetY = 3 * K;
        g.drawImage(this.chunkRaw(key, v), B.x, B.y, B.w, B.h);
        return (this.chunkCache[id] = c);
    },
    // Сок под горкой: у мяса, томата и черники — своего цвета.
    juice(key) { const F = this.F(), t = this.type(key); return { meat: F.flesh[2], tomato: F.tomato[3], berry: F.berry[2] }[t] || null; },

    heapCanvas(keys, v) {
        const ks = String(keys).split('+'), F = this.FP(), B = this.HEAP, W = this.HEAP_W, H = this.HEAP_H, D = this.dark(ks[0]);
        const { c, g } = this.canvas(B), rng = KitchenRoomPaint.rng(91 + v * 17), CB = this.CHUNK_S;
        this.shade(g, 5, 1, W + 20, 0.25, 0.62);
        const jc = ks.map(k => this.juice(k)).find(Boolean);
        if (jc) {
            const pud = F.wobble(1, 4, W + 5, 13, 14, 0.16, 7 + v);
            g.fillStyle = this.A(jc, 0.55); g.fill(pud);
            g.save(); g.clip(pud); g.strokeStyle = this.A(D, 0.4); g.lineWidth = 1.6; g.stroke(pud); g.restore();
            F.spec(g, -W * 0.72, 9, 6, 1.3, 0.2, 0.6); F.spec(g, W * 0.5, 13, 4, 1, -0.12, 0.45);
        }
        const top = u => -H * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.3)), 0.62);
        // Куски рядами с разбежкой: ряд через 11 единиц, кусок через 16.
        const pts = [], sx = 16.5, sy = 11;
        for (let y = -H + 9, row = 0; y < 3; y += sy, row++) {
            for (let x = -W + 8 + (row % 2 ? sx / 2 : 0); x <= W - 7; x += sx) {
                const px = x + (rng() - 0.5) * 5, py = y + (rng() - 0.5) * 4;
                if (py < top(px / W) + 7) continue;
                pts.push({ x: px, y: py });
            }
        }
        const S = ks[0] === 'herb' ? 1.22 : 1.12;
        pts.forEach(p => { p.k = ks[Math.floor(rng() * ks.length)]; p.v = Math.floor(rng() * 6); p.s = S * (0.9 + rng() * 0.24); p.r = (rng() - 0.5) * 0.7; });
        pts.sort((a, b) => a.y - b.y);
        // Кость рульки торчит из горки — по ней её не спутать со
        // свининой. Она позади кусков и вне их света — на самом холсте.
        const bone = ks.find(k => (this.PLAN[k] || {}).bone);
        if (bone) {
            const q = this.BONE;
            g.save(); g.translate(24, -H * 0.86); g.rotate(-0.75); g.scale(1.15, 1.15); g.drawImage(this.boneRaw(bone), q.x, q.y, q.w, q.h); g.restore();
        }
        const L = this.canvas(B), lg = L.g;
        const piece = (cx, p) => {
            cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(p.s, p.s);
            cx.drawImage(this.chunkC(p.k, p.v), CB.x, CB.y, CB.w, CB.h); cx.restore();
        };
        // Тело под кусками: щели читаются глубиной, а не доской.
        const body = [];
        for (let i = 0; i <= 20; i++) { const u = -0.88 + i * 0.088; body.push([u * W, Math.min(-3, top(u) + 11)]); }
        body.push([W * 0.8, 3], [0, 6], [-W * 0.8, 3]);
        lg.fillStyle = this.mix(this.side(ks[0]), D, 0.7); lg.fill(F.smooth(body));
        pts.forEach(p => piece(lg, p));
        // Объём купола — поверх кусков: низ и правый бок уходят в свой
        // тёмный цвет, слева сверху тёплый свет окна.
        lg.globalCompositeOperation = 'source-atop';
        const wash = (x, y, r, stops, col) => {
            const gr = lg.createRadialGradient(x, y, 0, x, y, r);
            stops.forEach(s => gr.addColorStop(s[0], this.A(col, s[1])));
            lg.fillStyle = gr; lg.fillRect(B.x, B.y, B.w, B.h);
        };
        wash(-W * 0.3, -H * 0.72, W * 1.5, [[0, 0], [0.5, 0], [0.8, 0.2], [1, 0.42]], D);
        const ao = lg.createLinearGradient(0, -14, 0, 14);
        ao.addColorStop(0, this.A(D, 0)); ao.addColorStop(1, this.A(D, 0.38));
        lg.fillStyle = ao; lg.fillRect(B.x, B.y, B.w, B.h);
        wash(-W * 0.34, -H * 0.8, W * 0.7, [[0, 0.13], [0.6, 0.04], [1, 0]], PALETTE.kitchenRoom.sun);
        // Мокрый блеск на верхних кусках со стороны окна.
        const wet = { herb: 0.55, potato: 0.6 }[ks[0]] || 0.95;
        pts.filter(p => p.x < W * 0.35 && p.y < top(p.x / W) + 26).slice(0, 8).forEach((p, i) =>
            F.spec(lg, p.x - 4, p.y - 8, 3 + (i % 3) * 0.7, 1.1, -0.4, wet * (i < 5 ? 1 : 0.7)));
        g.drawImage(L.c, B.x, B.y, B.w, B.h);
        // Отвалившиеся куски у подножия — целые, а не крошки. Не дальше
        // основания: на доске вплотную стоит соседняя горка.
        [[-0.8, 9, 0.9], [0.4, 12, 0.96], [0.9, 8, 0.84]].forEach((q, i) =>
            piece(g, { x: q[0] * W + (rng() - 0.5) * 5, y: q[1], s: q[2], r: (rng() - 0.5) * 0.6, k: ks[i % ks.length], v: (i + v) % 3 }));
        return c;
    },
    boneRaw(key) { this._bone = this._bone || {}; return this._bone[key] || (this._bone[key] = this.boneCanvas(key)); }
});
