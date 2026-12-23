// ================= ЧРЕВОУГОДИЕ: КОРМЁЖКА — ПЯТНА СУПА И ОЖОГ =================
// План 35, п. 13. Продолжение GluttonyMinigame.
//
// Решение игрока: облитый червь остаётся в супе до выхода с кухни.
// Хранить в сейве незачем — это след готовки, а не прогресс.
//
// ---------- ОДНА «ШУБА», А НЕ РОССЫПЬ ПЯТЕН ----------
// Первая версия клала пятно на каждый удар: десятки клякс с потёками,
// одинаковых и смотрящих в одну сторону. Игрок: «крайне фальшиво», лучше
// один большой целиковый слой — на большую часть головы и плавно на
// туловище, с потёками, как дополнительная текстура. Так и сделано: на
// каждой части — ОДНА фигура супа, которая растёт по мере того, как суп
// бьёт в червя (coat.cov): морда заливается от места удара, потом суп
// стекает на шею и грудь. Потёки — только по нижнему краю, разной длины,
// толщины и с наклоном по кривизне тела (с боков уходят наружу).
//
// ---------- СЛОЙ ЖИВЁТ В ЧАСТИ ТЕЛА ----------
// Тот же приём, что у следов в ванной (lust-goo.js) и у шрамов: фигура —
// узел ВНУТРИ svg червя, в слое шрамов той части. Червь дёргается, дышит,
// раздувает брюхо — суп едет вместе с частью. Обрезка — по форме части:
// у головы клип черепа, у звена — копия его эллипса; поэтому фигуру можно
// рисовать с запасом за край, силуэт даст обрезка.
//
// Фигура строится в рамке части: центр её рамки, ось «вниз» — экранный низ
// в координатах части (через отношение экранных матриц корня и части —
// общие css-масштабы предков сокращаются, верно и на айфоне).
Object.assign(GluttonyMinigame, {
    // Насколько пятно закрывает кожу — по основе: суп на воде почти
    // прозрачный, от него на коже мокрый блеск и крошки. Непрозрачная серая
    // вода лежала на морде заплатками пепла. [мокрая кожа, тело супа]
    STAIN_OPACITY: { water: [0.24, 0.16], broth: [0.26, 0.62], milk: [0.2, 0.72], wine: [0.26, 0.6] },

    stainsReset() {
        Object.values(this.stainHosts || {}).forEach(h => h.g.remove());
        this.coat = { cov: 0, parts: {} };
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
        // Прозрачность — fill-opacity (наследуется детям), а не opacity:
        // opacity группы в WebKit — отдельный буфер на каждую перерисовку, а
        // червь под наездом 1.87× перерисовывается каждый кадр крупно. В
        // каждом слое по одному пути на часть, сливать перекрытия незачем.
        const mk = (op, fill) => {
            const e = document.createElementNS(NS, 'g');
            e.setAttribute('fill-opacity', op);
            if (fill) e.setAttribute('fill', fill);
            g.appendChild(e);
            return e;
        };
        const op = this.STAIN_OPACITY[this.liquid] || this.STAIN_OPACITY.broth;
        const blushG = mk('0');
        const wetG = mk(String(Math.min(0.4, op[0] * 1.25)), C.wet);
        const bodyG = mk(String(op[1]), C.mid);
        // Блик объёма — мягкое светлое пятно в верхней части слоя: суп
        // выпуклый и мокрый. Узкие струи-полосы внутри читались прутьями.
        const flowG = mk(String(Math.min(0.32, op[1] * 0.5)), C.hi);
        const fxG = mk('1');
        layer.appendChild(g);
        const h = { g, blushG, wetG, bodyG, flowG, fxG, shape, part, blushOn: false };
        this.stainHosts[part] = h;
        // Пересобранный червь: вернуть на него суп, что на нём уже был.
        const cp = this.coat && this.coat.parts[part];
        if (cp) this.coatMount(cp, h);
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

    feedSoupC() {
        const L = KITCHEN_ART.liquid(this.liquid || 'broth');
        return { hi: L.hi, mid: L[500], lo: L.lo };
    },

    // Части, по которым стекает суп, и когда каждая начинает заливаться
    // (доля coat.cov): морда первой, ниже — с запозданием. bottom — докуда
    // доходит слой на звене в долях размера рамки (от центра вниз).
    COAT_PARTS: [
        { part: 'head', from: 0, span: 0.5 },
        { part: 'segment-1', from: 0.22, span: 0.45, bottom: 0.2, drips: 3 },
        { part: 'segment-2', from: 0.4, span: 0.45, bottom: 0.05, drips: 3 },
        { part: 'belly', from: 0.6, span: 0.4, bottom: -0.28, drips: 3 }
    ],

    // Удар супа по телу (не в рот): слой прибывает.
    coatHit(mass) {
        if (!this.coat) this.coat = { cov: 0, parts: {} };
        this.coat.cov = Math.min(1, this.coat.cov + mass * 0.0022);
    },

    // Рамка части: центр, ось «вниз» (экранный низ в её координатах),
    // ось «вбок» и размеры.
    coatFrame(h) {
        const root = this.wormHandle && this.wormHandle.svgRoot;
        let bb, M;
        try { bb = h.shape.getBBox(); M = this.stainRel(root, h.g); } catch (err) { return null; }
        let dx = M.c, dy = M.d;
        const dl = Math.hypot(dx, dy) || 1;
        dx /= dl; dy /= dl;
        return { ox: bb.x + bb.width / 2, oy: bb.y + bb.height / 2, dx, dy, xx: dy, xy: -dx,
                 w: bb.width, h: bb.height, S: Math.max(bb.width, bb.height),
                 unit: Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)) };
    },

    coatMake(def) {
        const h = this.stainHost(def.part);
        if (!h) return null;
        const F = this.coatFrame(h);
        if (!F) return null;
        const R = Math.random;
        const cp = { part: def.part, def, F, k: 0, t: 0, drawnK: -1, drawnT: -1, els: null };
        if (def.part === 'head') {
            // Клякса на морде: кромка на лбу — языки выплеска разной длины;
            // вниз — широкий язык через подбородок на шею и потёки по щекам,
            // наклонённые наружу (обтекают округлую голову).
            cp.lumps = Array.from({ length: 22 }, () => (R() < 0.3 ? 1.12 + R() * 0.2 : 0.86 + R() * 0.14));
            const side = [-1, 1, R() < 0.5 ? -1 : 1, R() < 0.5 ? 1 : -1];
            cp.drips = side.slice(0, 3 + (R() < 0.5 ? 1 : 0)).map((sd, i) => ({
                u: sd * (0.2 + R() * 0.16), len: 0.12 + R() * 0.16, w: 0.03 + R() * 0.03,
                a: sd * (0.15 + R() * 0.25), at: 0.3 + i * 0.1 }));
        } else {
            // Потёки — по нижнему краю, редкие и толстые; с боков наклонены
            // наружу: суп обтекает округлое звено.
            const n = def.drips, drips = [];
            for (let i = 0; i < n; i++) {
                const u = -0.55 + 1.1 * (i + 0.25 + R() * 0.5) / n;
                drips.push({ u, len: 0.16 + R() * 0.4, w: 0.06 + R() * 0.05, a: u * 0.55 + (R() - 0.5) * 0.15, at: R() * 0.4 });
            }
            cp.drips = drips;
            cp.wave = Array.from({ length: 9 }, () => (R() - 0.5) * 0.1);
        }
        const C = this.stainColors();
        cp.bits = C.bits.length ? Array.from({ length: def.part === 'head' ? 9 : 4 }, () => ({
            u: (R() - 0.5) * 1.1, v: (R() - 0.3) * 0.9, s: 0.018 + R() * 0.02, rot: R() * 90,
            c: C.bits[(R() * C.bits.length) | 0], at: 0.2 + R() * 0.7 })) : [];
        cp.glints = Array.from({ length: 3 }, (_, i) => ({ u: -0.35 + i * 0.12 + R() * 0.08, v: -0.25 + R() * 0.2, r: i ? 0.012 : 0.02 }));
        this.coat.parts[def.part] = cp;
        this.coatMount(cp, h);
        return cp;
    },

    coatMount(cp, h) {
        const NS = 'http://www.w3.org/2000/svg', C = this.stainColors();
        const mk = (tag, parent) => { const e = document.createElementNS(NS, tag); parent.appendChild(e); return e; };
        // Толщина слоя: сверху суп тонкий и светлее, книзу собирается и
        // темнеет. Ровная заливка одним тоном читалась тонировкой головы,
        // а не жидкостью. Градиент — по оси «вниз» рамки части.
        const F = cp.F, Q = (u, v) => [F.ox + (F.xx * u + F.dx * v) * F.S, F.oy + (F.xy * u + F.dy * v) * F.S];
        const gid = `glut-coat-g-${cp.part}`;
        const a = Q(0, cp.part === 'head' ? -0.3 * F.h / F.S : -0.6), b = Q(0, cp.part === 'head' ? 0.5 * F.h / F.S : 0.4);
        const deep = KitchenRoomPaint.mix(C.mid, C.wet, 0.55);
        const old = h.g.querySelector(`#${gid}`);
        if (old) old.remove();
        const defs = mk('defs', h.g);
        defs.innerHTML = `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}">` +
                         `<stop offset="0" stop-color="${C.mid}"/><stop offset="0.5" stop-color="${C.mid}"/><stop offset="1" stop-color="${deep}"/></linearGradient>`;
        h.bodyG.setAttribute('fill', `url(#${gid})`);
        const fx = mk('g', h.fxG);
        let html = '';
        cp.bits.forEach(b => { html += `<rect fill="${b.c}" fill-opacity="0.9"/>`; });
        cp.glints.forEach((g, i) => { html += `<ellipse fill="${C.spec}" fill-opacity="${i ? 0.5 : 0.75}"/>`; });
        fx.innerHTML = html;
        cp.els = { wet: mk('path', h.wetG), body: mk('path', h.bodyG), flow: mk('path', h.flowG), fx };
        cp.drawnK = -1;
        this.coatDraw(cp);
    },

    // Сглаженный контур по точкам (середины отрезков — опорные).
    coatPath(pts) {
        const f = (v) => v.toFixed(2), n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        let m = mid(pts[n - 1], pts[0]), d = `M${f(m[0])} ${f(m[1])}`;
        for (let i = 0; i < n; i++) { const c = pts[i], m2 = mid(c, pts[(i + 1) % n]); d += `Q${f(c[0])} ${f(c[1])} ${f(m2[0])} ${f(m2[1])}`; }
        return d + 'Z';
    },

    coatDraw(cp) {
        const E = cp.els;
        if (!E || !E.body.isConnected) return;
        const F = cp.F, k = cp.k, e = 1 - Math.pow(1 - k, 2);
        // Рамка → координаты части: u — вбок (в долях S), v — вниз.
        const P = (u, v) => [F.ox + (F.xx * u + F.dx * v) * F.S, F.oy + (F.xy * u + F.dy * v) * F.S];
        const crawl = 0.8 + 0.2 * Math.min(1, cp.t / 4);       // потёки ползут и после налива
        const dk = Math.max(0, Math.min(1, (k - 0.25) / 0.75));
        // Все подконтуры — в одном обходе: в одном пути с nonzero они
        // сливаются, а не вырезают друг друга.
        const norm = (pts) => {
            let ar = 0;
            for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length]; ar += A[0] * B[1] - B[0] * A[1]; }
            return ar < 0 ? pts.reverse() : pts;
        };
        // Потёк вниз от точки (bu, bv) рамки: сужается, конец закруглён уже
        // себя; корень шире — вливается в край, а не торчит палкой.
        const drip = (bu, bv, dr, L, g) => {
            const ca = Math.cos(dr.a), sa = Math.sin(dr.a), ux = sa, uy = ca, nx = ca, ny = -sa;
            const w0 = dr.w + g, w1 = dr.w * 0.5 + g, pts = [];
            const at = (t, sd, w) => P(bu + ux * L * t + nx * w * sd, bv + uy * L * t + ny * w * sd);
            pts.push(at(-0.15, 1, w0 * 1.7), at(0, 1, w0), at(0.55, 1, w0 * 0.7 + w1 * 0.3), at(1, 1, w1));
            for (let j = 1; j < 4; j++) {
                const b = Math.PI * j / 4;
                pts.push(P(bu + ux * (L + w1 * Math.sin(b)) + nx * w1 * Math.cos(b), bv + uy * (L + w1 * Math.sin(b)) + ny * w1 * Math.cos(b)));
            }
            pts.push(at(1, -1, w1), at(0.55, -1, w0 * 0.7 + w1 * 0.3), at(0, -1, w0), at(-0.15, -1, w0 * 1.7));
            return this.coatPath(norm(pts));
        };
        // Голова — в своих долях: hu поперёк ширины, hv — высоты.
        const wk = F.w / F.S, hk = F.h / F.S;
        const shape = (g0) => {
            const g = g0 / F.S;
            if (cp.part === 'head') {
                // Растёт от места удара (морда, ниже середины).
                const s = 0.3 + 0.7 * e, cu = 0, cv = 0.08 - 0.08 * e, A = 0.34 * s * wk, B = 0.3 * s * hk;
                const N = cp.lumps.length, pts = [];
                for (let i = 0; i < N; i++) {
                    const a = i / N * Math.PI * 2, q = Math.sin(a) < -0.2 ? cp.lumps[i] : 1;
                    pts.push(P(cu + Math.cos(a) * (A * q + g), (cv + Math.sin(a) * B * q) * 1 + Math.sin(a) * g));
                }
                let d = this.coatPath(norm(pts));
                // Язык через подбородок на шею: ширина — треть головы.
                const ck = Math.max(0, Math.min(1, (k - 0.25) / 0.5));
                if (ck > 0) {
                    const top = cv * hk + B * 0.5, bot = top + (0.15 + 0.35 * ck) * hk, hw = 0.17 * wk + g;
                    d += this.coatPath(norm([P(-hw * 1.2, top), P(hw * 1.2, top), P(hw, (top + bot) / 2),
                                             P(hw * 0.9, bot + g), P(-hw * 0.9, bot + g), P(-hw, (top + bot) / 2)]));
                }
                for (const dr of cp.drips) {
                    const L = dr.len * hk * Math.max(0, (dk - dr.at) / (1 - dr.at)) * crawl;
                    if (L <= 0.01 * hk) continue;
                    // Корень — на нижней кромке кляксы под своим u.
                    const uu = dr.u * wk, c2 = Math.max(0, 1 - (uu / A) * (uu / A));
                    d += drip(uu, cv * hk + B * Math.sqrt(c2) * 0.92, Object.assign({}, dr, { w: dr.w * wk }), L, g);
                }
                return d;
            }
            // Звено: полоса сверху (с запасом за силуэт) до рваного нижнего
            // края; потёки — отдельными подконтурами от края.
            const top = -0.9, vb = -0.55 + (cp.def.bottom + 0.55) * e, W = 0.85, pts = [];
            const edge = (u) => vb + g + cp.wave[Math.max(0, Math.min(8, Math.round((u + W) / (2 * W) * 8)))] * e;
            pts.push(P(-W, top - g), P(W, top - g));
            for (let i = 8; i >= 0; i--) { const u = -W + 2 * W * i / 8; pts.push(P(u, edge(u))); }
            let d = this.coatPath(norm(pts));
            for (const dr of cp.drips) {
                const L = dr.len * Math.max(0, (dk - dr.at) / (1 - dr.at)) * crawl;
                if (L > 0.01) d += drip(dr.u, edge(dr.u) - g - 0.02, dr, L, g);
            }
            return d;
        };
        if (k <= 0.001) { E.wet.setAttribute('d', ''); E.body.setAttribute('d', ''); E.flow.setAttribute('d', ''); }
        else {
            E.wet.setAttribute('d', shape(2.2 * F.unit));
            E.body.setAttribute('d', shape(0));
            // Блик объёма: верхняя левая часть слоя, сторона света.
            const gl = [];
            const gu = cp.part === 'head' ? -0.12 * wk : -0.32, gv = cp.part === 'head' ? (0.1 - 0.05 * e - 0.14 * e) * hk : -0.62 + 0.1 * e;
            const ga = (cp.part === 'head' ? 0.16 * wk : 0.22) * (0.4 + 0.6 * e), gb = (cp.part === 'head' ? 0.08 * hk : 0.06) * (0.4 + 0.6 * e);
            for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; gl.push(P(gu + Math.cos(a) * ga, gv + Math.sin(a) * gb)); }
            E.flow.setAttribute('d', this.coatPath(gl));
        }
        const f = (v) => v.toFixed(2), ch = E.fx.children, bits = cp.bits.length;
        cp.bits.forEach((b, i) => {
            const on = k > b.at, el = ch[i];
            if (!on) { el.setAttribute('width', '0'); return; }
            const sz = b.s * F.S, q = P(b.u * (cp.part === 'head' ? 0.7 * e * F.w / F.S : 0.8), cp.part === 'head' ? 0.12 + b.v * 0.45 * e : -0.5 + (b.v + 0.3) * 0.5);
            el.setAttribute('x', f(q[0] - sz / 2)); el.setAttribute('y', f(q[1] - sz / 2));
            el.setAttribute('width', f(sz)); el.setAttribute('height', f(sz * 0.75));
            el.setAttribute('transform', `rotate(${b.rot.toFixed(0)} ${f(q[0])} ${f(q[1])})`);
        });
        cp.glints.forEach((gl, i) => {
            const el = ch[bits + i];
            if (k < 0.3) { el.setAttribute('rx', '0'); return; }
            const q = P(gl.u * (cp.part === 'head' ? e : 1), cp.part === 'head' ? 0.02 + gl.v * e : -0.45 + gl.v * 0.5);
            el.setAttribute('cx', f(q[0])); el.setAttribute('cy', f(q[1]));
            el.setAttribute('rx', f(gl.r * F.S)); el.setAttribute('ry', f(gl.r * F.S * 0.6));
        });
    },

    // Каждый кадр кормёжки: доля слоя на каждой части догоняет прибывший
    // суп плавно (растекается, а не прыгает), путь пишется, только если
    // поменялся заметно, — и не чаще ~30 раз в секунду.
    stainTick(dt) {
        const coat = this.coat;
        if (!coat || !this.wormHandle) return;
        this._coatSkip = !this._coatSkip;
        for (const def of this.COAT_PARTS) {
            const goal = Math.max(0, Math.min(1, (coat.cov - def.from) / def.span));
            let cp = coat.parts[def.part];
            if (!cp) {
                if (goal <= 0) continue;
                cp = this.coatMake(def);
                if (!cp) continue;
            }
            cp.k += (goal - cp.k) * Math.min(1, dt * 3);
            if (cp.k > 0.01) cp.t += dt;
            if (this._coatSkip) continue;
            if (Math.abs(cp.k - cp.drawnK) > 0.004 || (cp.t < 4.2 && cp.t - cp.drawnT > 0.1)) {
                cp.drawnK = cp.k; cp.drawnT = cp.t;
                this.coatDraw(cp);
            }
        }
    },

    // После пересборки червя (update модели) — собрать узлы заново.
    stainMount() {
        Object.keys((this.coat && this.coat.parts) || {}).forEach(p => this.stainHost(p));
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
            h.blushG.setAttribute('fill-opacity', (v * (part === 'head' ? 0.8 : 0.45)).toFixed(2));
        }
    }
});
