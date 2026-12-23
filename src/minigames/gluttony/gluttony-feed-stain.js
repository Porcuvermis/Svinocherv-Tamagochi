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
    // Насколько пятно закрывает кожу — по основе: суп на воде почти
    // прозрачный, от него на коже мокрый блеск и крошки. Непрозрачная серая
    // вода лежала на морде заплатками пепла. [мокрая кожа, тело супа]
    STAIN_OPACITY: { water: [0.22, 0.24], broth: [0.26, 0.62], milk: [0.2, 0.72], wine: [0.26, 0.6] },

    stainsReset() {
        Object.values(this.stainHosts || {}).forEach(h => h.g.remove());
        this.stains = [];
        this.stainHosts = {};
        this.blushReady = false;
        this.blushLevel = null;
        this._stC = null;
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
    // Внутри — ОБЩИЕ слои на все пятна части: «мокрая кожа», тело супа,
    // искры и крошки. Прозрачность — у слоя, а не у пятна: перекрытые пятна
    // сливаются в одну лужу. Каждое пятно со своей прозрачностью темнило
    // соседа, и куча у пасти читалась гроздью стеклянных колбочек.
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
        const C = this.stainColors();
        const mk = (op, fill) => {
            const e = document.createElementNS(NS, 'g');
            e.setAttribute('opacity', op);
            if (fill) e.setAttribute('fill', fill);
            g.appendChild(e);
            return e;
        };
        const op = this.STAIN_OPACITY[this.liquid] || this.STAIN_OPACITY.broth;
        const blushG = mk('0');
        const wetG = mk(String(op[0]), C.wet);
        const bodyG = mk(String(op[1]), C.mid);
        const fxG = mk('1');
        layer.appendChild(g);
        const h = { g, blushG, wetG, bodyG, fxG, shape, part, blushOn: false };
        this.stainHosts[part] = h;
        // Пересобранный червь: вернуть на него всё, что на нём уже было.
        (this.stains || []).forEach(st => { if (st.part === part) this.stainMountOne(st, h); });
        return h;
    },

    // Цвета пятна. Мокрая кожа — тон супа, притушенный к тени кухни: кожа
    // под жидкостью темнеет, и пятно читается мокрым без обводки. Обводка
    // тёмным плюс большой белый блик и делали его стеклом.
    stainColors() {
        const C = this.soupTint || this.feedSoupC(), M = KitchenRoomPaint;
        if (!this._stC || this._stC.src !== C) {
            this._stC = { src: C, mid: C.mid, hi: C.hi, wet: M.mix(C.lo, PALETTE.kitchenRoom.shadow, 0.45),
                          spec: PALETTE.kitchenScene.food.spec,
                          bits: (this.inPot || []).map(k => KitchenCutPaint.side(k)) };
        }
        return this._stC;
    },

    stainAdd(x, y, mass, part) {
        const handle = this.wormHandle;
        if (!handle || !part || !this.feedPivot) return;
        this.stains = this.stains || [];
        const h = this.stainHost(part);
        if (!h) return;
        const z = this.feedZoom || 1, F = this.feedPivot;
        let M;
        try { M = this.stainRel(handle.svgRoot, h.g); } catch (err) { return; }
        const p = new DOMPoint(F.x + (x - F.x) / z, F.y + (y - F.y) / z).matrixTransform(M);
        const unit = Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)) / z;      // единиц части на пиксель экрана
        const r = (6 + Math.random() * 6) * Math.min(1.5, 0.7 + mass * 0.35) * unit;
        // Удар рядом с пятном не кладёт новое сверху, а растит старое: лужа
        // расползается, а не громоздится кучей отдельных клякс.
        for (const o of this.stains) {
            if (o.part !== part) continue;
            if (Math.hypot(o.x - p.x, o.y - p.y) < (o.r + r) * 0.55) {
                if (o.r < 17 * o.unit) {
                    o.r = Math.min(17 * o.unit, o.r * 1.07 + r * 0.05);
                    if (o.drips.length < 3 && Math.random() < 0.25) o.drips.push(this.stainDrip(o.r));
                    if (o.done) this.stainDraw(o);
                }
                return;
            }
        }
        if (this.stains.length >= this.STAIN_CAP) return;
        let dx = M.c, dy = M.d;
        const dl = Math.hypot(dx, dy) || 1;
        dx /= dl; dy /= dl;
        const drips = [];
        const nd = Math.random() < 0.7 ? 1 + (Math.random() < 0.3 ? 1 : 0) : 0;
        for (let i = 0; i < nd; i++) drips.push(this.stainDrip(r));
        const sat = [];
        const ns = 2 + (Math.random() * 3 | 0);
        for (let i = 0; i < ns; i++) {
            sat.push({ a: Math.random() * Math.PI * 2, d: 1.25 + Math.random() * 0.7, r: 0.1 + Math.random() * 0.14 });
        }
        const st = { part, x: p.x, y: p.y, r, dx, dy, unit, t: 0, seed: Math.random() * 100, drips, sat,
                     els: null, done: false };
        this.stains.push(st);
        this.stainMountOne(st, h);
    },

    stainDrip(r) {
        return { a: (Math.random() - 0.5) * 0.9, from: 0.45 + Math.random() * 0.3,
                 len: 1.2 + Math.random() * 2.2, w: 0.2 + Math.random() * 0.1 };
    },

    // Узлы пятна в общих слоях хозяина: мокрая кожа (чуть шире), тело,
    // свои искры и крошки.
    stainMountOne(st, h) {
        const NS = 'http://www.w3.org/2000/svg', C = this.stainColors();
        const wet = document.createElementNS(NS, 'path');
        const body = document.createElementNS(NS, 'path');
        const fx = document.createElementNS(NS, 'g');
        h.wetG.appendChild(wet); h.bodyG.appendChild(body); h.fxG.appendChild(fx);
        // Искры — две крошечные, не одна большая: большой овал блика и
        // делал пятно стеклянной каплей.
        let html = '';
        for (let i = 0; i < 2; i++) html += `<ellipse fill="${C.spec}" opacity="${i ? 0.5 : 0.8}"/>`;
        // Крошки того, что варилось: по ним видно, что это суп, а не вода.
        const nb = C.bits.length ? 1 + (Math.random() * 2.4 | 0) : 0;
        for (let i = 0; i < nb; i++) html += `<rect fill="${C.bits[(Math.random() * C.bits.length) | 0]}" opacity="0.9"/>`;
        fx.innerHTML = html;
        st.els = { wet, body, fx };
        this.stainDraw(st);
    },

    feedSoupC() {
        const L = KITCHEN_ART.liquid(this.liquid || 'broth');
        return { hi: L.hi, mid: L[500], lo: L.lo };
    },

    // Пятно: рваная клякса (форма — из seed, не меняется при росте), брызги
    // вокруг и потёки вниз. Потёк сужается к концу и кончается закруглением
    // уже себя — шарик шире потёка на конце читался колбочкой. Все контуры
    // приводятся к одному обходу: в одном пути с правилом nonzero перекрытия
    // сливаются, а не вырезаются.
    stainDraw(st) {
        const E = st.els;
        if (!E || !E.body.isConnected) return;
        const grow = st.done ? 1 : 1 - Math.pow(1 - Math.min(1, st.t / 0.18), 3);
        const dk = st.done ? 1 : 1 - Math.pow(1 - Math.max(0, Math.min(1, (st.t - 0.1) / 1.6)), 2);
        const rnd = (i) => { const v = Math.sin(st.seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
        const f = (v) => v.toFixed(2);
        const R = st.r * grow;
        // Обход — по часовой в координатах части (площадь со знаком > 0).
        const norm = (pts) => {
            let ar = 0;
            for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length]; ar += A[0] * B[1] - B[0] * A[1]; }
            return ar < 0 ? pts.reverse() : pts;
        };
        const smooth = (pts) => {
            const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            let d = '', m = mid(pts[n - 1], pts[0]);
            d += `M${f(m[0])} ${f(m[1])}`;
            for (let i = 0; i < n; i++) { const c = pts[i], m2 = mid(c, pts[(i + 1) % n]); d += `Q${f(c[0])} ${f(c[1])} ${f(m2[0])} ${f(m2[1])}`; }
            return d + 'Z';
        };
        const blob = (cx, cy, rr, k, grow0) => {
            const N = 14, pts = [];
            for (let i = 0; i < N; i++) {
                const a = i / N * Math.PI * 2;
                // Две-три «лапы» кляксы — языки, выбитые ударом.
                const lobe = rnd(k + i * 3) > 0.8 ? 1.35 : 0.72 + 0.32 * rnd(k + i);
                const q = rr * lobe + grow0;
                pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]);
            }
            return smooth(norm(pts));
        };
        const shape = (g0) => {
            let d = blob(st.x, st.y, R, 0, g0);
            for (const s of st.sat) {
                const cx = st.x + Math.cos(s.a) * R * s.d, cy = st.y + Math.sin(s.a) * R * s.d, rr = R * s.r + g0;
                const pts = [];
                for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
                d += smooth(norm(pts));
            }
            for (const dr of st.drips) {
                if (dk <= 0) break;
                const ca = Math.cos(dr.a), sa = Math.sin(dr.a);
                const ux = st.dx * ca - st.dy * sa, uy = st.dx * sa + st.dy * ca;   // вниз, с отклонением
                const nx = -uy, ny = ux;
                const bx = st.x + ux * dr.from * R, by = st.y + uy * dr.from * R;
                const L = dr.len * st.r * dk, w0 = dr.w * st.r + g0, w1 = w0 * 0.5;
                const ex = bx + ux * L, ey = by + uy * L;
                const pts = [[bx + nx * w0, by + ny * w0],
                             [bx + ux * L * 0.55 + nx * w0 * 0.68, by + uy * L * 0.55 + ny * w0 * 0.68],
                             [ex + nx * w1, ey + ny * w1]];
                for (let i = 1; i < 4; i++) {          // закругление конца — полукруг ширины w1
                    const a = Math.PI * i / 4, cx = Math.cos(a), sx = Math.sin(a);
                    pts.push([ex + nx * w1 * cx + ux * w1 * sx, ey + ny * w1 * cx + uy * w1 * sx]);
                }
                pts.push([ex - nx * w1, ey - ny * w1],
                         [bx + ux * L * 0.55 - nx * w0 * 0.68, by + uy * L * 0.55 - ny * w0 * 0.68],
                         [bx - nx * w0, by - ny * w0]);
                d += smooth(norm(pts));
            }
            return d;
        };
        E.wet.setAttribute('d', shape(1.4 * st.unit));
        E.body.setAttribute('d', shape(0));
        const k = E.fx.children;
        // Искры — у верхнего края, со стороны света.
        for (let i = 0; i < 2 && i < k.length; i++) {
            const a = -2.2 + i * 0.9 + rnd(40 + i) * 0.4, q = R * (0.55 + 0.15 * i);
            k[i].setAttribute('cx', f(st.x + Math.cos(a) * q));
            k[i].setAttribute('cy', f(st.y + Math.sin(a) * q));
            k[i].setAttribute('rx', f(Math.max(0.5 * st.unit, R * (i ? 0.07 : 0.11))));
            k[i].setAttribute('ry', f(Math.max(0.4 * st.unit, R * (i ? 0.05 : 0.07))));
        }
        for (let i = 2; i < k.length; i++) {
            const a = rnd(50 + i) * Math.PI * 2, q = R * 0.55 * rnd(60 + i), sz = (1.6 + rnd(70 + i) * 1.4) * st.unit * grow;
            k[i].setAttribute('x', f(st.x + Math.cos(a) * q - sz / 2));
            k[i].setAttribute('y', f(st.y + Math.sin(a) * q - sz / 2));
            k[i].setAttribute('width', f(sz)); k[i].setAttribute('height', f(sz * 0.75));
            k[i].setAttribute('transform', `rotate(${(rnd(80 + i) * 90).toFixed(0)} ${f(st.x + Math.cos(a) * q)} ${f(st.y + Math.sin(a) * q)})`);
        }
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
