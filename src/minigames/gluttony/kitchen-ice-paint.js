// ================= КУХНЯ: ШУБА ИНЕЯ В МОРОЗИЛКЕ =================
// Морозилку не размораживали годами: стенки заросли, и места осталось ровно
// под пищеблок (план 35, п. 1.3). Кристаллы и сосульки были в первой
// версии — игрок: «без кристаллов, реалистичная бытовая заморозка».
//
// ---------- ИЗ ЧЕГО СЛОЖЕНО ----------
//   • coat — вся шуба с пустой нишей. Печётся в фон кухни вместе с нутром
//     (KitchenRoomPaint.fridgeCavity): дверь должна быть ПОВЕРХ неё.
//   • ring — кромка, которая наросла на края кирпича. Живёт в svg.
//   • part(i) — та же кромка, расколотая на куски: ими она расходится под
//     пальцем, отлетает и нарастает обратно. В покое стоит цельный ring:
//     между кусками сквозили бы волосяные щели.
//   • veil — тонкий иней поверх всего кирпича: его затянуло.
//
// ---------- ПОЧЕМУ РЕЛЬЕФ, А НЕ ЗАЛИВКИ ----------
// Иней — это бугры и зерно, и читается он только светотенью. Карта высот
// считается один раз, свет — по её наклону. Все слои берут ОДНУ карту,
// поэтому кромка продолжает шубу без шва, а куски — кромку.
//
// ---------- КООРДИНАТЫ ----------
// Единицы продукта от места кирпича (KITCHEN_ART.SLOTS.freezer): те же, в
// которых нарисован он сам (KitchenFoodPaint.block).
const KitchenIcePaint = {
    K: 2.7,                     // точек карты на единицу (на экране ≈ 1.43 × 3)
    // Силуэт кирпича на полке.
    BRICK: [[-46, -8], [-27, -25], [49, -25], [49, 17], [30, 34], [-46, 34]],
    // Зёрна раскола: вокруг кирпича, по часовой. Кусок — всё, что ближе к
    // своему зерну; его корень и направление, куда выламывает, — отсюда же.
    SEEDS: [[-40, -24], [-17, -30], [9, -28], [31, -31], [53, -24], [55, -3], [50, 19], [33, 34],
            [13, 38], [-9, 35], [-31, 39], [-51, 30], [-53, 9], [-52, -9]],

    I() { return PALETTE.kitchenScene.ice; },
    A(hex, a) { return KitchenRoomPaint.A(hex, a); },

    // ---------- ПОЛЕ ----------
    // Рамка карты — проём морозилки с запасом: край шубы прячется за обод.
    geo() {
        if (this._geo) return this._geo;
        const R = KITCHEN_ROOM, F = R.FRIDGE, I = KITCHEN_FRIDGES.at().ice, zf = F.z0 + KitchenRoomPaint.FRIDGE_T;
        const h = KITCHEN_ART.SLOTS.freezer, u = KITCHEN_ART.FREEZER_SCALE * KITCHEN_ART.ITEM, m = 2;
        const a = R.project(I.x0, I.y1, zf), b = R.project(I.x1, I.y0, zf);
        const x = (a.x - h.x) / u - m, y = (a.y - h.y) / u - m;
        const W = Math.ceil(((b.x - h.x) / u + m - x) * this.K), H = Math.ceil(((b.y - h.y) / u + m - y) * this.K);
        return this._geo = { x, y, w: W / this.K, h: H / this.K, W, H, at: h, u };
    },
    // Гладкий шум 0…1 с шагом решётки s.
    noise(seed, s) {
        const N = 64, r = KitchenRoomPaint.rng(seed), t = new Float32Array(N * N);
        for (let i = 0; i < t.length; i++) t[i] = r();
        return (x, y) => {
            x = x / s + 100; y = y / s + 100;
            const i = Math.floor(x), j = Math.floor(y);
            let u = x - i, v = y - j;
            u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
            const a = (j & 63) * N, b = (j + 1 & 63) * N, c = i & 63, d = i + 1 & 63;
            return (t[a + c] * (1 - u) + t[a + d] * u) * (1 - v) + (t[b + c] * (1 - u) + t[b + d] * u) * v;
        };
    },
    // Бугры: купола разного размера, накиданные густо; высота — кто выше.
    // Купол приплюснут и смят шумом — ровный читался бы пузырём.
    domes(out, W, H, r0, r1, density, seed) {
        const rnd = KitchenRoomPaint.rng(seed), K = this.K, n = Math.round(W * H / (K * K) / (r0 * r1) * density);
        for (let q = 0; q < n; q++) {
            const r = (r0 + rnd() * (r1 - r0)) * K, cx = rnd() * W, cy = rnd() * H, top = 0.55 + rnd() * 0.45, sq = 0.75 + rnd() * 0.5;
            const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, Math.ceil(cx + r));
            const y0 = Math.max(0, Math.floor(cy - r * sq)), y1 = Math.min(H - 1, Math.ceil(cy + r * sq));
            for (let y = y0; y <= y1; y++) for (let x = x0, dy = (y - cy) / (r * sq); x <= x1; x++) {
                const dx = (x - cx) / r, d = 1 - dx * dx - dy * dy;
                if (d <= 0) continue;
                const h = top * Math.sqrt(d), i = y * W + x;
                if (h > out[i]) out[i] = h;
            }
        }
    },
    bumps() {
        if (this._bumps) return this._bumps;
        const { W, H } = this.geo(), a = new Float32Array(W * H), b = new Float32Array(W * H);
        this.domes(a, W, H, 5, 10, 5.5, 41);
        this.domes(b, W, H, 1.6, 3.4, 2.4, 43);
        return this._bumps = [a, b];
    },
    // Карта: B — бугры шубы, S — расстояние до силуэта кирпича (внутри < 0).
    field() {
        if (this._f) return this._f;
        const G = this.geo(), { W, H } = G, K = this.K, n = W * H;
        const [D1, D2] = this.bumps(), B = new Float32Array(n), S = new Float32Array(n), E = new Float32Array(n);
        const wide = this.noise(5, 26), mid = this.noise(7, 9), fine = this.noise(9, 0.8), rag = this.noise(11, 5), rag2 = this.noise(13, 1.9);
        const P = this.BRICK, m = P.length;
        for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
            const x = G.x + k / K, y = G.y + j / K;
            B[i] = wide(x, y) * 8 + mid(x, y) * 2.2 + D1[i] * 2.9 + D2[i] * 0.9 + fine(x, y) * 0.36;
            let d = 1e9, inside = true;
            for (let q = 0; q < m; q++) {
                const a = P[q], b = P[(q + 1) % m], ex = b[0] - a[0], ey = b[1] - a[1], px = x - a[0], py = y - a[1];
                const t = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey))), dx = px - ex * t, dy = py - ey * t;
                d = Math.min(d, dx * dx + dy * dy);
                if (ex * py - ey * px < 0) inside = false;
            }
            S[i] = inside ? -Math.sqrt(d) : Math.sqrt(d);
            E[i] = (rag(x, y) - 0.5) * 9 + (rag2(x, y) - 0.5) * 3.4;     // рваность края
        }
        return this._f = { W, H, B, S, E, D: D1 };
    },
    // Край ниши: положительное — уже шуба. open — ниша шире кирпича (он
    // входит с зазором); closed — кромка держит его за низ и за углы, а
    // сверху и с боков местами остаётся тёмная щель: по ней кирпич и
    // читается отдельной вещью. Сплошная кромка съедала его края, и он
    // терялся в инее (игрок: «чтоб было видно и читался интерактивным»).
    edge(f, i, closed, x, y) {
        if (!closed) return f.S[i] - 4.6 + f.E[i] * 0.62;
        const corner = Math.max(0, 1 - Math.hypot(x + 46, y - 34) / 26) + Math.max(0, 1 - Math.hypot(x - 32, y - 34) / 24)
            + Math.max(0, 1 - Math.hypot(x + 42, y + 13) / 18) * 0.8 + Math.max(0, 1 - Math.hypot(x - 49, y + 25) / 20);
        return f.S[i] - 3.4 + f.E[i] * 0.7 + corner * 11 + Math.max(0, Math.min(1, (y - 22) / 9)) * 6.6;
    },

    // ---------- СВЕТ ----------
    // Тон по повороту бугра к свету (сверху-слева, чуть спереди): тень
    // голубая, свет белый. Таблица — чтобы не мешать цвета на каждой точке.
    ramp() {
        if (this._ramp) return this._ramp;
        const I = this.I(), stops = [[0, I[1]], [0.2, I[2]], [0.42, I[3]], [0.66, I[4]], [0.86, I[5]], [1, I[5]]].map(s => [s[0], KitchenRoomPaint.rgb(s[1])]);
        const t = new Uint8Array(256 * 3);
        for (let i = 0; i < 256; i++) {
            const v = i / 255;
            let q = 0;
            while (q < stops.length - 2 && v > stops[q + 1][0]) q++;
            const a = stops[q], b = stops[q + 1], k = (v - a[0]) / (b[0] - a[0]);
            for (let c = 0; c < 3; c++) t[i * 3 + c] = a[1][c] + (b[1][c] - a[1][c]) * k;
        }
        return this._ramp = t;
    },
    // Слой: высоту и прозрачность каждой точки даёт fn(i, x, y) → [h, a, dark].
    lit(fn) {
        const G = this.geo(), { W, H } = G, K = this.K, T = this.ramp(), n = W * H;
        const h = new Float32Array(n), al = new Float32Array(n), dk = new Float32Array(n);
        for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
            const r = fn(i, G.x + k / K, G.y + j / K);
            h[i] = r[0]; al[i] = r[1]; dk[i] = r[2];
        }
        const c = document.createElement('canvas');
        c.width = W; c.height = H;
        const g = c.getContext('2d'), im = g.createImageData(W, H), px = im.data, rnd = KitchenRoomPaint.rng(61);
        const Lx = -0.42, Ly = -0.66, Lz = 0.62;
        for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
            if (al[i] <= 0) continue;
            const x0 = k ? i - 1 : i, x1 = k < W - 1 ? i + 1 : i, y0 = j ? i - W : i, y1 = j < H - 1 ? i + W : i;
            const gx = (h[x1] - h[x0]) * K * 0.5, gy = (h[y1] - h[y0]) * K * 0.5;
            const l = Math.max(0, (-gx * Lx - gy * Ly + Lz) / Math.sqrt(gx * gx + gy * gy + 1));
            let v = 0.12 + l * 0.92 - dk[i] + (rnd() - 0.5) * 0.07;
            if (rnd() < 0.004) v += 0.35;                       // блёстка
            const q = Math.max(0, Math.min(255, v * 255 | 0)) * 3, o = i * 4;
            px[o] = T[q]; px[o + 1] = T[q + 1]; px[o + 2] = T[q + 2];
            px[o + 3] = Math.min(1, al[i]) * 255;
        }
        g.putImageData(im, 0, 0);
        return c;
    },
    // Валик у края: шуба не обрывается ступенькой, а закругляется.
    lip(d, R) {
        const t = Math.max(0, Math.min(1, d / R));
        return Math.sqrt(1 - (1 - t) * (1 - t)) * R;
    },

    // ---------- ШУБА С НИШЕЙ ----------
    coat() {
        if (this._coat) return this._coat;
        const f = this.field(), G = this.geo(), x1 = G.x + G.w, y1 = G.y + G.h;
        this._coat = this.lit((i, x, y) => {
            const d = this.edge(f, i, false, x, y);
            // Тень обода на шубе: сверху и слева глубже.
            const rim = Math.max(0, 1 - (x - G.x - 2) / 7) * 0.2 + Math.max(0, 1 - (y - G.y - 2) / 9) * 0.26 + Math.max(0, 1 - (x1 - 2 - x) / 5) * 0.12 + Math.max(0, 1 - (y1 - 2 - y) / 4) * 0.08;
            if (d > 0) return [f.B[i] + this.lip(d, 8) * 1.15, 1, rim + (1 - f.D[i]) * 0.07];
            // Ниша: дальняя стенка в глубине. Верх и левый бок в тени шубы,
            // дно светлее; у самого края темнее всего.
            const k = Math.min(1, -d / 9), up = Math.max(0, Math.min(1, (y + 26) / 60));
            return [f.B[i] * 0.4, 1, 0.94 - k * 0.42 - up * 0.12 + Math.max(0, (-20 - x) / 90)];
        });
        return this._coat;
    },

    // ---------- КРОМКА ПОВЕРХ КИРПИЧА ----------
    // Прозрачность: на стекло кирпича иней сперва наползает плёнкой, потом
    // встаёт толщей. Снаружи — до валика открытой ниши и чуть дальше.
    ringAt(f, i, x, y) {
        const d = this.edge(f, i, true, x, y), out = this.edge(f, i, false, x, y);
        let a = d > 0 ? Math.min(1, 0.7 + d * 0.4) : Math.max(0, 0.4 + d * 0.12);
        a *= Math.max(0, Math.min(1, (10.5 - out) / 1.6));
        return [d, a, out];
    },
    rim() {
        if (this._rim) return this._rim;
        const f = this.field();
        return this._rim = this.lit((i, x, y) => {
            const [d, a] = this.ringAt(f, i, x, y);
            return [f.B[i] + this.lip(d, 6) * 1.3, a, (1 - f.D[i]) * 0.07 + (d < 0 ? 0.04 : 0)];
        });
    },
    // Иней, затянувший кирпич целиком: тоньше шубы, кирпич угадывается.
    veil() {
        if (this._veil) return this._veil;
        const f = this.field(), thin = this.noise(23, 11);
        return this._veil = this.lit((i, x, y) => {
            const s = f.S[i], a = Math.max(0, Math.min(1, (3 - s) / 8));
            return [f.B[i] * 0.85, a * (0.5 + thin(x, y) * 0.4), 0.02];
        });
    },

    // ---------- КУСКИ ----------
    // Раскол кромки по зёрнам; граница смята шумом — излом, а не резец.
    parts() {
        if (this._parts) return this._parts;
        const G = this.geo(), { W, H } = G, K = this.K, rim = this.rim(), src = rim.getContext('2d').getImageData(0, 0, W, H).data;
        const n1 = this.noise(31, 4), n2 = this.noise(33, 4), Z = this.SEEDS, own = new Int8Array(W * H).fill(-1);
        const box = Z.map(() => [1e9, 1e9, -1, -1]);
        for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
            if (src[i * 4 + 3] < 6) continue;
            const x = G.x + k / K + (n1(k / K, j / K) - 0.5) * 8, y = G.y + j / K + (n2(k / K, j / K) - 0.5) * 8;
            let b = 1e9, q = 0;
            for (let z = 0; z < Z.length; z++) { const d = (x - Z[z][0]) ** 2 + (y - Z[z][1]) ** 2; if (d < b) { b = d; q = z; } }
            own[i] = q;
            const e = box[q];
            if (k < e[0]) e[0] = k; if (j < e[1]) e[1] = j; if (k > e[2]) e[2] = k; if (j > e[3]) e[3] = j;
        }
        const deep = KitchenRoomPaint.rgb(this.I()[1]), side = KitchenRoomPaint.rgb(this.I()[2]);
        return this._parts = Z.map((z, q) => {
            // Толщина излома: тот же силуэт, сдвинутый вниз-вправо, синим.
            const m = 2, T = 7, e = box[q], w = e[2] - e[0] + 1 + m * 2 + T, h = e[3] - e[1] + 1 + m * 2 + T;
            const face = document.createElement('canvas'), back = document.createElement('canvas'), c = document.createElement('canvas');
            [face, back, c].forEach(v => { v.width = w; v.height = h; });
            const gf = face.getContext('2d'), gb = back.getContext('2d'), g = c.getContext('2d'), a = gf.createImageData(w, h), b = gb.createImageData(w, h);
            for (let j = e[1]; j <= e[3]; j++) for (let k = e[0]; k <= e[2]; k++) {
                const i = j * W + k;
                if (own[i] !== q) continue;
                const o = ((j - e[1] + m) * w + k - e[0] + m) * 4;
                a.data[o] = src[i * 4]; a.data[o + 1] = src[i * 4 + 1]; a.data[o + 2] = src[i * 4 + 2]; a.data[o + 3] = src[i * 4 + 3];
                const t = (k + j) % 5 < 2 ? deep : side;
                b.data[o] = t[0]; b.data[o + 1] = t[1]; b.data[o + 2] = t[2]; b.data[o + 3] = src[i * 4 + 3] > 150 ? 255 : 0;
            }
            gf.putImageData(a, 0, 0); gb.putImageData(b, 0, 0);
            for (let t = T; t > 0; t--) g.drawImage(back, t * 0.6, t);
            g.drawImage(face, 0, 0);
            const l = Math.hypot(z[0] - 1, z[1] - 5) || 1;
            return { id: q, img: c, at: z, out: [(z[0] - 1) / l, (z[1] - 5) / l],
                     x: G.x + (e[0] - m) / K - z[0], y: G.y + (e[1] - m) / K - z[1], w: w / K, h: h / K };
        });
    },

    // ---------- КРОШКА ----------
    // Комья для частиц (kitchen-ice-fx.js): четыре снежных кома и четыре
    // пластинки льда — такое и сыплется, когда скалывают морозилку.
    shards() {
        if (this._shards) return this._shards;
        const S = 26, K = this.K, out = [], rnd = KitchenRoomPaint.rng(97);
        const f = this.field(), I = this.I();
        for (let v = 0; v < 8; v++) {
            const n = 7, pts = [], flat = v > 3;
            for (let q = 0; q < n; q++) {
                const a = q / n * Math.PI * 2 + rnd() * 0.5, r = 7 + rnd() * 4.5;
                pts.push([13 + Math.cos(a) * r, 13 + Math.sin(a) * r * (flat ? 0.5 : 0.8)]);
            }
            const c = document.createElement('canvas');
            c.width = c.height = S * K;
            const g = c.getContext('2d');
            g.setTransform(K, 0, 0, K, 0, 0);
            const p = new Path2D();
            pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]));
            p.closePath();
            g.save(); g.translate(0.9, 1.5); g.fillStyle = I[1]; g.fill(p); g.restore();
            if (flat) {
                const gr = g.createLinearGradient(4, 6, 20, 20);
                gr.addColorStop(0, I[5]); gr.addColorStop(0.4, I[4]); gr.addColorStop(1, I[3]);
                g.fillStyle = gr; g.fill(p);
                g.strokeStyle = this.A(I[5], 0.9); g.lineWidth = 0.8; g.stroke(p);
            } else {
                g.save(); g.clip(p);
                // Зерно — кусочком самой шубы.
                const sx = 10 + rnd() * (f.W - S * K - 20), sy = 10 + rnd() * 20;
                g.drawImage(this.coat(), sx, sy, S * K, S * K, 0, 0, S, S);
                const gr = g.createLinearGradient(6, 5, 20, 22);
                gr.addColorStop(0, this.A(I[5], 0.65)); gr.addColorStop(0.5, this.A(I[5], 0)); gr.addColorStop(1, this.A(I[2], 0.75));
                g.fillStyle = gr; g.fillRect(0, 0, S, S);
                g.restore();
            }
            out.push(c);
        }
        return this._shards = out;
    },

    // ---------- ТРЕЩИНЫ ----------
    // От ниши в толщу шубы: рваный излом с веткой. Тёмная щель и светлая
    // кромка сколотого края. Растут вслед за пальцем (pathLength = 1).
    cracks() {
        const I = this.I(), r = KitchenRoomPaint.rng(29), out = [];
        [[-33, -13, -2.5], [0, -17, -1.45], [38, -15, -0.65], [41, 6, 0.25], [24, 23, 1.0], [-6, 23, 1.7], [-35, 22, 2.5], [-37, 3, 3.1]].forEach(([x, y, a], i) => {
            let d = `M${x} ${y}`, px = x, py = y, fork = '';
            for (let k = 0; k < 10; k++) {
                const t = a + (r() - 0.5) * 1.6, l = 2.4 + r() * 3;
                px += Math.cos(t) * l; py += Math.sin(t) * l;
                d += ` L${px.toFixed(1)} ${py.toFixed(1)}`;
                if (k === 5) {
                    const s = a + (i % 2 ? 0.9 : -0.9);
                    fork = ` M${px.toFixed(1)} ${py.toFixed(1)} l${(Math.cos(s) * 4).toFixed(1)} ${(Math.sin(s) * 4).toFixed(1)} l${(Math.cos(s + 0.5) * 4).toFixed(1)} ${(Math.sin(s + 0.5) * 4).toFixed(1)}`;
                }
            }
            d += fork;
            const line = (c, w, tr) => `<path d="${d}" pathLength="1" stroke="${c}" stroke-width="${w}" stroke-dasharray="1 1" stroke-dashoffset="1"${tr ? ` transform="translate(${tr})"` : ''}/>`;
            out.push(`<g class="kt-crack" fill="none" stroke-linejoin="bevel" opacity="0">${line(I[5], 1.2, '0.7 0.8')}${line(I[0], 0.95)}</g>`);
        });
        return out.join('');
    },

    // Тёмный контур под кирпичом: верх у него белый от инея, как и шуба, и
    // без контура силуэт терялся именно там.
    halo() {
        const p = this.BRICK.map(q => q.join(',')).join(' ');
        return [[7, 0.22], [3.6, 0.55]].map(([w, a]) => `<polygon points="${p}" fill="${this.I()[0]}" stroke="${this.I()[0]}" stroke-width="${w}" stroke-linejoin="round" opacity="${a}"/>`).join('');
    },

    // ---------- БЛИК ----------
    // Полоса света, пробегающая по стеклу кирпича: «я тут, тронь»
    // (GluttonyMinigame.iceBeckon).
    glint() {
        const p = this.BRICK.map(q => q.join(',')).join(' ');
        return `<clipPath id="kt-ice-glass"><polygon points="${p}"/></clipPath><g clip-path="url(#kt-ice-glass)">`
            + `<polygon class="kt-ice-glint" points="-70,40 -52,40 -26,-30 -44,-30" fill="${this.I()[5]}" opacity="0"/></g>`;
    },

    // ---------- РАЗМЕТКА ----------
    full(c) {
        const G = this.geo();
        return `<image href="${this.url(c)}" x="${G.x.toFixed(2)}" y="${G.y.toFixed(2)}" width="${G.w.toFixed(2)}" height="${G.h.toFixed(2)}"/>`;
    },
    url(c) { return c._url || (c._url = KitchenFoodPaint.blob(c.toDataURL())); },
    // Кусок в двух группах: внешняя держит корень, внутренняя (.kt-ice-p)
    // едет стилем — её начало и есть корень, и transform-box не нужен: в
    // Safari он на svg капризный.
    pieces() {
        return this.parts().map(p => `<g transform="translate(${p.at[0]} ${p.at[1]})"><g class="kt-ice-p" data-id="${p.id}"><image href="${this.url(p.img)}" x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" width="${p.w.toFixed(2)}" height="${p.h.toFixed(2)}"/></g></g>`).join('');
    },

    // Заранее и по частям: вся работа — сотня миллисекунд, а холодильник
    // открывают, когда угодно. Не успели — досчитается на месте.
    prepare() {
        if (this._prep) return;
        const run = this._prep = {};
        const jobs = [() => this.bumps(), () => this.field(), () => this.coat(), () => this.url(this.rim()), () => this.parts(),
                      () => this.parts().forEach(p => this.url(p.img)), () => this.url(this.veil()), () => this.shards()];
        const tick = () => {
            if (this._prep !== run) return;                       // холодильник сменили
            const j = jobs.shift();
            if (!j) { this._f = this._bumps = null; return; }     // карты больше не нужны, это 4 МБ
            j();
            setTimeout(tick, 40);
        };
        setTimeout(tick, 900);
    },

    // Другой холодильник — другой проём морозилки: всё считается заново.
    // Картинки прошлого отпускаются: это мегабайты.
    reset() {
        this._geo = null;
        const G = this.geo(), key = [G.x, G.y, G.w, G.h, G.u].map(v => v.toFixed(2)).join();
        if (this._for === key) return;
        this._for = key;
        [this._rim, this._veil].concat((this._parts || []).map(p => p.img)).forEach(c => { if (c && c._url && c._url.startsWith('blob:')) URL.revokeObjectURL(c._url); });
        this._bumps = this._f = this._coat = this._rim = this._veil = this._parts = this._shards = null;
        if (this._prep) { this._prep = null; this.prepare(); }
    }
};

if (typeof window !== 'undefined') window.KitchenIcePaint = KitchenIcePaint;
