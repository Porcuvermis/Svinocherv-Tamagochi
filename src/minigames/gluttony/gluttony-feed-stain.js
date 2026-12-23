// ================= ЧРЕВОУГОДИЕ: КОРМЁЖКА — ПЯТНА СУПА И ОЖОГ =================
// План 35, п. 13. Продолжение GluttonyMinigame.
//
// Решение игрока: облитый червь остаётся в пятнах супа до выхода с кухни.
// Хранить в сейве незачем — это след готовки, а не прогресс.
//
// ---------- ПЯТНО ЖИВЁТ В ЧАСТИ ТЕЛА ----------
// Тот же приём, что у следов в ванной (lust-goo.js) и у шрамов: пятно — узел
// ВНУТРИ svg червя, в слое шрамов той части, куда попало. Червь дёргается,
// дышит, раздувает брюхо — пятно едет вместе с частью, и ни строчки анимации
// на это не нужно. Нарисованное поверх на холсте висело бы в воздухе, едва
// червь вздрогнет. Обрезка — по форме части: у головы есть клип черепа, у
// звена — копия его эллипса.
//
// Точку экрана в координаты части переводим через отношение экранных матриц
// корня и части (общие css-масштабы предков сокращаются — верно и на
// айфоне, где WebKit их в getScreenCTM не учитывает), а экран → корень —
// арифметикой наезда (feedPivot, feedZoom).
//
// Пятна — данные (часть, точка, форма), узлы из них собираются заново, если
// рендерер пересобрал червя (update модели при входе в кормёжку).
Object.assign(GluttonyMinigame, {
    STAIN_CAP: 42,

    stainsReset() {
        Object.values(this.stainHosts || {}).forEach(h => h.g.remove());
        this.stains = [];
        this.stainHosts = {};
        this.blushReady = false;
        this.blushLevel = null;
    },

    stainCtm(el) {
        const now = performance.now();
        if (!this._stCtm || now - this._stCtmAt > 90) { this._stCtm = new Map(); this._stCtmAt = now; }
        let m = this._stCtm.get(el);
        if (!m) { m = el.getScreenCTM(); this._stCtm.set(el, m); }
        return m;
    },

    stainRel(a, b) { return this.stainCtm(b).inverse().multiply(this.stainCtm(a)); },

    // Группа следов в части: в её слое шрамов, обрезана по её форме.
    stainHost(part) {
        const root = this.wormHandle && this.wormHandle.svgRoot;
        if (!root) return null;
        this.stainHosts = this.stainHosts || {};
        const old = this.stainHosts[part];
        if (old && old.g.isConnected) return old;
        const NS = 'http://www.w3.org/2000/svg';
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'glut-stain-host');
        g.setAttribute('pointer-events', 'none');
        let layer = null, shape = null;
        if (part === 'head') {
            const tilt = root.querySelector('[data-part="head-tilt"]');
            layer = tilt && tilt.querySelector(':scope > g.worm-scar-layer');
            shape = tilt && tilt.querySelector(':scope > .worm-part-shape');
            const cp = root.querySelector('clipPath[id^="worm-skull-clip-"]');
            if (cp) g.setAttribute('clip-path', `url(#${cp.id})`);
        } else {
            const seg = root.querySelector(`[data-part="${part}"]`);
            layer = seg && seg.querySelector(':scope > g.worm-scar-layer');
            shape = seg && seg.querySelector(':scope > .worm-part-shape');
            if (shape) {
                const id = `glut-stclip-${part}`;
                const cp = document.createElementNS(NS, 'clipPath');
                cp.setAttribute('id', id);
                cp.appendChild(shape.cloneNode(false));
                g.appendChild(cp);
                g.setAttribute('clip-path', `url(#${id})`);
            }
        }
        if (!layer || !shape) return null;
        const blushG = document.createElementNS(NS, 'g');
        blushG.setAttribute('opacity', '0');
        g.appendChild(blushG);
        layer.appendChild(g);
        const h = { g, blushG, shape, part, blushOn: false };
        this.stainHosts[part] = h;
        // Пересобранный червь: вернуть на него всё, что на нём уже было.
        (this.stains || []).forEach(s => { if (s.part === part) this.stainMountOne(s, h); });
        return h;
    },

    stainAdd(x, y, mass, part) {
        const handle = this.wormHandle;
        if (!handle || !part || !this.feedPivot) return;
        this.stains = this.stains || [];
        if (this.stains.length >= this.STAIN_CAP) return;
        const h = this.stainHost(part);
        if (!h) return;
        const z = this.feedZoom || 1, F = this.feedPivot;
        let M;
        try { M = this.stainRel(handle.svgRoot, h.g); } catch (err) { return; }
        const p = new DOMPoint(F.x + (x - F.x) / z, F.y + (y - F.y) / z).matrixTransform(M);
        const unit = Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)) / z;      // единиц части на пиксель экрана
        let dx = M.c, dy = M.d;
        const dl = Math.hypot(dx, dy) || 1;
        dx /= dl; dy /= dl;
        const r = (5 + Math.random() * 6) * Math.min(1.5, 0.7 + mass * 0.35) * unit;
        const drips = [];
        const nd = Math.random() < 0.75 ? 1 + (Math.random() < 0.35 ? 1 : 0) : 0;
        for (let i = 0; i < nd; i++) {
            drips.push({ a: (Math.random() - 0.5) * 1.1, from: r * (0.4 + Math.random() * 0.3),
                         len: r * (1.3 + Math.random() * 2.4), w: r * (0.24 + Math.random() * 0.12) });
        }
        const s = { part, x: p.x, y: p.y, r, dx, dy, unit, t: 0, seed: Math.random() * 100, drips, el: null, done: false };
        this.stains.push(s);
        this.stainMountOne(s, h);
    },

    stainMountOne(s, h) {
        const NS = 'http://www.w3.org/2000/svg', C = this.soupTint || this.feedSoupC();
        const el = document.createElementNS(NS, 'g');
        el.setAttribute('opacity', '0.72');
        el.innerHTML = `<path fill="${C.lo}" stroke="${C.lo}" stroke-width="${(1.6 * s.unit).toFixed(2)}" stroke-linejoin="round"/>` +
                       `<path fill="${C.mid}"/>` +
                       `<ellipse fill="${C.hi}" opacity="0.75"/>`;
        h.g.appendChild(el);
        s.el = el;
        this.stainDraw(s);
    },

    feedSoupC() {
        const L = KITCHEN_ART.liquid(this.liquid || 'broth');
        return { hi: L.hi, mid: L[500], lo: L.lo };
    },

    // Пятно: клякса из десяти точек (форма — из seed, не меняется при росте),
    // от неё вниз — потёки с каплей на конце. Все контуры обходятся в одну
    // сторону: с правилом nonzero перекрытия сливаются, а не вырезаются.
    stainDraw(s) {
        if (!s.el || !s.el.isConnected) return;
        const grow = s.done ? 1 : 1 - Math.pow(1 - Math.min(1, s.t / 0.18), 3);
        const dk = s.done ? 1 : 1 - Math.pow(1 - Math.max(0, Math.min(1, (s.t - 0.1) / 1.6)), 2);
        const rnd = (i) => { const v = Math.sin(s.seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
        const N = 10, pts = [];
        for (let i = 0; i < N; i++) {
            const a = i / N * Math.PI * 2, rr = s.r * grow * (0.75 + 0.35 * rnd(i));
            pts.push([s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr]);
        }
        const f = (v) => v.toFixed(2);
        let d = '';
        for (let i = 0; i < N; i++) {
            const a = pts[i], b = pts[(i + 1) % N], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            d += (i === 0 ? `M${f(m[0])} ${f(m[1])}` : '') ;
            const c = pts[(i + 1) % N], n = pts[(i + 2) % N], m2 = [(c[0] + n[0]) / 2, (c[1] + n[1]) / 2];
            d += `Q${f(c[0])} ${f(c[1])} ${f(m2[0])} ${f(m2[1])}`;
        }
        d += 'Z';
        for (const dr of s.drips) {
            if (dk <= 0) break;
            const ca = Math.cos(dr.a), sa = Math.sin(dr.a);
            const ux = s.dx * ca - s.dy * sa, uy = s.dx * sa + s.dy * ca;   // вниз, с отклонением
            const nx = -uy, ny = ux;
            const bx = s.x + ux * dr.from * grow, by = s.y + uy * dr.from * grow;
            const L = dr.len * dk, ex = bx + ux * L, ey = by + uy * L, w = dr.w;
            let q = [[bx + nx * w, by + ny * w], [ex + nx * w * 0.7, ey + ny * w * 0.7],
                     [ex - nx * w * 0.7, ey - ny * w * 0.7], [bx - nx * w, by - ny * w]];
            // Обход по часовой (в координатах части): площадь со знаком.
            let ar = 0;
            for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4]; ar += A[0] * B[1] - B[0] * A[1]; }
            if (ar < 0) q = q.reverse();
            d += `M${f(q[0][0])} ${f(q[0][1])}L${f(q[1][0])} ${f(q[1][1])}L${f(q[2][0])} ${f(q[2][1])}L${f(q[3][0])} ${f(q[3][1])}Z`;
            const br = w * (1.1 + 0.4 * dk);
            d += `M${f(ex - br)} ${f(ey)}A${f(br)} ${f(br)} 0 1 1 ${f(ex + br)} ${f(ey)}A${f(br)} ${f(br)} 0 1 1 ${f(ex - br)} ${f(ey)}Z`;
        }
        const k = s.el.children;
        k[0].setAttribute('d', d);
        k[1].setAttribute('d', d);
        k[2].setAttribute('cx', f(s.x - s.r * 0.3 * grow));
        k[2].setAttribute('cy', f(s.y - s.r * 0.32 * grow));
        k[2].setAttribute('rx', f(s.r * 0.34 * grow));
        k[2].setAttribute('ry', f(s.r * 0.2 * grow));
    },

    stainTick(dt) {
        for (const s of this.stains || []) {
            if (s.done) continue;
            s.t += dt;
            if (s.t > 1.8) s.done = true;
            this.stainDraw(s);
        }
    },

    // После пересборки червя (update модели) — собрать узлы заново.
    stainMount() {
        const parts = new Set((this.stains || []).map(s => s.part));
        parts.forEach(p => this.stainHost(p));
    },

    // ---------- ОЖОГ ----------
    // Щёки и вся морда краснеют, шея — слабее. Слой — под пятнами, в тех же
    // группах-хозяевах: краснеет кожа, а не суп поверх неё.
    blushSet(heat) {
        const v = Math.round(Math.min(1, heat) * 50) / 50;
        if (this.blushLevel === v && this.blushReady) return;
        this.blushLevel = v;
        if (v <= 0 && !this.blushReady) return;
        const parts = ['head', 'segment-1', 'segment-2'];
        const NS = 'http://www.w3.org/2000/svg', sc = PALETTE.kitchenRoom.scald;
        this.blushReady = true;
        for (const part of parts) {
            const h = this.stainHost(part);
            if (!h) continue;
            if (!h.blushOn) {
                h.blushOn = true;
                let bb;
                try { bb = h.shape.getBBox(); } catch (err) { continue; }
                const gid = `glut-blush-g-${part}`;
                const grad = `<defs><radialGradient id="${gid}"><stop offset="0" stop-color="${sc[500]}" stop-opacity="0.85"/>` +
                             `<stop offset="0.6" stop-color="${sc[500]}" stop-opacity="0.35"/>` +
                             `<stop offset="1" stop-color="${sc[500]}" stop-opacity="0"/></radialGradient></defs>`;
                const E = (cx, cy, rx, ry) => `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="url(#${gid})"/>`;
                h.blushG.innerHTML = grad + (part === 'head'
                    ? E(bb.x + bb.width * 0.5, bb.y + bb.height * 0.56, bb.width * 0.52, bb.height * 0.5) +
                      E(bb.x + bb.width * 0.24, bb.y + bb.height * 0.66, bb.width * 0.17, bb.height * 0.12) +
                      E(bb.x + bb.width * 0.76, bb.y + bb.height * 0.66, bb.width * 0.17, bb.height * 0.12)
                    : E(bb.x + bb.width / 2, bb.y + bb.height / 2, bb.width * 0.55, bb.height * 0.55));
            }
            h.blushG.setAttribute('opacity', (v * (part === 'head' ? 0.8 : 0.45)).toFixed(2));
        }
    }
});
