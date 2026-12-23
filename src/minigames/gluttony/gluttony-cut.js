// ================= ЧРЕВОУГОДИЕ: НАРЕЗКА =================
// План 35, п. 2.6. Продолжение GluttonyMinigame.
//
// Нож длинный и лежит поперёк всей доски, поэтому каждый удар режет ВСЁ,
// что на ней. Первая половина ударов — ломтики: продукт укорачивается
// справа (видна мякоть торца), ломтики отваливаются и ложатся внахлёст
// туда, где только что был продукт. Вторая половина — ломтики крошатся на
// кусочки, и с каждым ударом кусочки мельчают.
//
// Всё положение нарезки — функция числа ударов (cutView): удар только
// дорисовывает переход от прошлого вида к новому (падение, разлёт, брызги).
// Поэтому debug «нарезано» и обычная игра приходят в одну и ту же картинку.
//
// Узлы — внутри группы продукта (единицы продукта, ITEM): нарезка уезжает
// вместе с доской и дрожит вместе с ней, без пересчёта координат.
Object.assign(GluttonyMinigame, {
    CUT_SLICE: 18,         // ломтик толщиной в столько единиц продукта
    CUT_LEVELS: 3,         // ломтик крошится до 2³ кусочков

    // Разметка нарезки одного продукта: ломтики, где они лягут, и дерево
    // крошения. Случайность — от зерна продукта: тот же продукт режется
    // одинаково и при перерисовке.
    cutPlan(o) {
        const KC = KitchenCutPaint, P = KC.profile(o.key), sole = KITCHEN_ART.FOOD_SOLE;
        const rng = KitchenRoomPaint.rng(+(o.el.dataset.seed || 7) % 9973 + 1);
        const len = P.xR - P.xL, S = Math.max(3, Math.min(6, Math.round(len / this.CUT_SLICE))), w = len / S;
        const slices = [];
        for (let j = 0; j < S; j++) {
            const x0 = P.xR - (j + 1) * w, xc = x0 + w / 2, col = P.col(xc);
            const d = Math.max(18, Math.min(48, col.b - col.t));
            const s = d / (2 * KC.R);
            // Ложится внахлёст, привалившись вправо: чем раньше отрезан,
            // тем правее и ниже в стопке.
            slices.push({
                id: 's' + j, j, cut: x0, top: col.t, bot: col.b,
                x: xc + d * 0.22 + (rng() - 0.5) * 3, y: sole - d * 0.42 + (rng() - 0.5) * 3,
                s, sx: 0.62, rot: 8 + rng() * 14, v: j % 2
            });
        }
        // Дерево крошения: ломтик → 2 → 4 → 8. Порядок событий — уровень
        // за уровнем, внутри уровня вразнобой: кусочки мельчают по всей
        // доске сразу, а не слева направо.
        // Кусочки расползаются и вглубь доски: в первой версии они ложились
        // ниточкой вдоль ряда ломтиков, и кучка читалась полоской.
        const kids = (p, lvl) => {
            const r = p.r * (lvl === 1 ? 1 : 0.74), a = rng() * 6.28, off = r * (lvl === 1 ? 1.4 : 1.1);
            return [1, -1].map((k, i) => ({
                id: p.id + i, r,
                x: Math.max(P.xL - 10, Math.min(P.xR + 22, p.x + Math.cos(a) * off * k)),
                y: Math.max(sole - 26, Math.min(sole + 12, p.y + Math.sin(a) * off * k * 0.9 + (lvl === 1 ? 4 + rng() * 6 : 0))),
                rot: Math.round(rng() * 360), v: Math.floor(rng() * 3)
            }));
        };
        const levels = [];
        let cur = slices.map(sl => ({ id: sl.id, x: sl.x, y: sl.y, r: sl.s * KC.R * 0.55 }));
        for (let lvl = 1; lvl <= this.CUT_LEVELS; lvl++) {
            const ev = cur.map(p => ({ p, kids: kids(p, lvl) }));
            for (let i = ev.length - 1; i > 0; i--) { const k = Math.floor(rng() * (i + 1)); [ev[i], ev[k]] = [ev[k], ev[i]]; }
            levels.push(ev);
            cur = [].concat(...ev.map(e => e.kids));
        }
        return { P, S, w, slices, levels };
    },

    // Подготовка доски к нарезке: у каждого продукта — маска (им же
    // укорачивается), торец и группа для ломтиков и кусочков.
    cutSetup() {
        const ns = 'http://www.w3.org/2000/svg';
        this.onBoard.forEach((o, i) => {
            if (o.cut) return;
            o.cut = this.cutPlan(o);
            const inner = o.el.firstElementChild, body = inner.querySelector('.kt-body');
            const img = body.querySelector('image'), shade = inner.querySelector('.kt-shade');
            const id = 'kt-cutclip-' + i + '-' + o.el.dataset.seed;
            const defs = document.createElementNS(ns, 'defs');
            defs.innerHTML = `<clipPath id="${id}"><rect x="-120" y="-120" width="400" height="260"/></clipPath>`;
            inner.insertBefore(defs, inner.firstChild);
            o.cut.clip = defs.querySelector('rect');
            img.setAttribute('clip-path', `url(#${id})`);
            if (shade) shade.setAttribute('clip-path', `url(#${id})`);
            o.cut.img = img; o.cut.shade = shade;
            const end = document.createElementNS(ns, 'g');
            end.setAttribute('class', 'kt-cut-end');
            body.appendChild(end);
            o.cut.end = end;
            // Пятна сока — под всем, ломтики и кусочки — поверх продукта.
            const stains = document.createElementNS(ns, 'g');
            inner.insertBefore(stains, defs.nextSibling);
            const bits = document.createElementNS(ns, 'g');
            bits.setAttribute('class', 'kt-cut-bits');
            inner.insertBefore(bits, body.nextSibling);
            o.cut.stains = stains; o.cut.bits = bits;
        });
    },

    // Сколько ломтиков отрезано после n ударов первой половины.
    cutSlices(o, n) {
        const H = this.cutHalf();
        return Math.min(o.cut.S, Math.round(o.cut.S * Math.min(n, H) / H));
    },
    cutHalf() { return Math.max(1, Math.floor(this.CHOPS_TOTAL / 2)); },

    // Кусочки после m ударов второй половины: первый удар крошит все
    // ломтики пополам, остальные — поровну делят оставшиеся уровни.
    cutPieces(o, m) {
        const M = this.CHOPS_TOTAL - this.cutHalf(), L = o.cut.levels;
        let leaves = new Map(o.cut.slices.map(s => [s.id, null]));
        const apply = ev => { leaves.delete(ev.p.id); ev.kids.forEach(k => leaves.set(k.id, Object.assign({ from: ev.p }, k))); };
        if (m <= 0) return [];
        L[0].forEach(apply);
        const rest = [].concat(...L.slice(1)), n = M <= 1 ? rest.length : Math.round(rest.length * (m - 1) / (M - 1));
        rest.slice(0, n).forEach(apply);
        return Array.from(leaves.values());
    },

    // Вид нарезки после n ударов; prev — после скольких был виден (для
    // переходов: что упало, что раскрошилось).
    cutView(n, prev) {
        const KC = KitchenCutPaint, H = this.cutHalf();
        this.onBoard.forEach(o => {
            const c = o.cut;
            if (!c) return;
            const k = this.cutSlices(o, n), kPrev = prev == null ? k : this.cutSlices(o, prev);
            const whole = k < c.S, x = c.P.xR - k * c.w;
            // Продукт: маска по линии реза, торец на месте реза.
            c.clip.setAttribute('width', (whole ? x + 120 : 0).toFixed(1));
            c.img.style.visibility = whole ? '' : 'hidden';
            if (c.shade) c.shade.style.visibility = whole ? '' : 'hidden';
            if (whole && k > 0 && KC.hasEnd(o.key)) {
                const col = c.P.col(x - 1), ry = Math.max(4, (col.b - col.t) / 2), rx = ry * 0.34;
                c.end.innerHTML = KC.image('end', o.key, 0,
                    `translate(${x.toFixed(1)} ${((col.t + col.b) / 2).toFixed(1)}) scale(${(rx / KC.R).toFixed(3)} ${(ry / KC.R).toFixed(3)})`);
            } else c.end.innerHTML = '';
            // Ломтики (первая половина) или кусочки (вторая).
            const m = n - H, mPrev = prev == null ? m : prev - H;
            let html = '';
            const fresh = [];
            if (m <= 0) {
                for (let j = 0; j < k; j++) {
                    const s = c.slices[j];
                    html += `<g data-id="${s.id}">${KC.image('slice', o.key, s.v,
                        `translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.rot.toFixed(0)}) scale(${(s.s * s.sx).toFixed(3)} ${s.s.toFixed(3)})`)}</g>`;
                    if (j >= kPrev) fresh.push({ id: s.id, dx: s.cut + c.w - s.x, dy: (s.top + s.bot) / 2 - s.y, fall: true });
                }
            } else {
                const old = new Set(mPrev > 0 ? this.cutPieces(o, mPrev).map(p => p.id) : []);
                this.cutPieces(o, m).sort((a, b) => a.y - b.y).forEach(p => {
                    const sc = p.r / 10;
                    html += `<g data-id="${p.id}">${KC.image('chunk', o.key, p.v,
                        `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(p.rot % 40 - 20)}) scale(${sc.toFixed(3)})`)}</g>`;
                    if (!old.has(p.id)) fresh.push({ id: p.id, dx: p.from.x - p.x, dy: p.from.y - p.y });
                });
            }
            c.bits.innerHTML = html;
            if (prev != null) this.cutAnimate(o, fresh, m <= 0 ? x : null);
        });
    },

    // Переход одного удара: ломтик встаёт торцом у ножа и валится на
    // соседей; кусочки разлетаются из ломтика, которым были; всё, что уже
    // лежало, подпрыгивает от удара; из-под ножа — брызги.
    cutAnimate(o, fresh, cutX) {
        const c = o.cut;
        fresh.forEach((f, i) => {
            const n = c.bits.querySelector(`[data-id="${f.id}"]`);
            if (!n || !n.animate) return;
            n.style.transformBox = 'fill-box';
            n.style.transformOrigin = '50% 100%';
            const t = (x, y, s) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` + (s || '');
            if (f.fall) {
                n.animate([
                    { transform: t(f.dx, f.dy - 4, ' scale(0.3, 1.05)') },
                    { transform: t(f.dx * 0.5, f.dy * 0.4 - 7, ' scale(0.55, 1)'), offset: 0.4, easing: 'ease-in' },
                    { transform: t(0, 0, ' scale(1.06, 0.92)'), offset: 0.8 },
                    { transform: t(0, 0) }
                ], { duration: 300 + i * 40, easing: 'ease-out' });
            } else {
                n.animate([
                    { transform: t(f.dx, f.dy, ' scale(1.25)') },
                    { transform: t(f.dx * 0.3, f.dy * 0.3 - 5) , offset: 0.45 },
                    { transform: t(0, 0) }
                ], { duration: 240, easing: 'ease-out' });
            }
        });
        if (c.bits.animate) {
            c.bits.animate([{ transform: 'translate(0, 0)' }, { transform: 'translate(0, -2.5px)', offset: 0.3 },
                { transform: 'translate(0, 0)' }], { duration: 180, easing: 'ease-out' });
        }
        this.cutSpray(o, cutX);
    },

    // Брызги из-под ножа: у каждого продукта свои (KitchenCutPaint.spray):
    // мясо — розовые капли, томат — сок и семечки, картошка — крахмальная
    // крошка, зелень — листочки, чили — семена, пищеблок — лёд. Капли
    // сока остаются на доске пятнами — немного, чтобы к концу доска была
    // «рабочей», а не грязной.
    cutSpray(o, cutX) {
        const c = o.cut, KC = KitchenCutPaint, ns = 'http://www.w3.org/2000/svg', col = KC.spray(o.key);
        const rng = KitchenRoomPaint.rng(Math.floor(performance.now() * 7) % 9973 + 1);
        const sole = KITCHEN_ART.FOOD_SOLE;
        let x0, y0;
        if (cutX != null) { x0 = cutX; const cc = c.P.col(cutX - 1); y0 = cc.t + 4; }
        else { x0 = c.P.xL + rng() * (c.P.xR - c.P.xL); y0 = sole - 8; }
        const g = document.createElementNS(ns, 'g');
        c.bits.appendChild(g);
        const N = cutX != null ? 10 : 6;
        for (let i = 0; i < N; i++) {
            const isDrop = col.drop.length && i % 2 === 0;
            const pal = isDrop ? col.drop : col.bit, fill = pal[Math.floor(rng() * pal.length)];
            let n;
            if (col.leaf && !isDrop) {
                n = document.createElementNS(ns, 'ellipse');
                n.setAttribute('rx', (2.6 + rng() * 2).toFixed(1)); n.setAttribute('ry', (1.2 + rng() * 0.6).toFixed(1));
            } else if (col.ice && !isDrop) {
                n = document.createElementNS(ns, 'polygon');
                const s = 2 + rng() * 2.5;
                n.setAttribute('points', `${-s},${s * 0.4} ${s * 0.3},${-s} ${s},${s * 0.6}`);
                n.setAttribute('stroke', KC.In().shadow); n.setAttribute('stroke-width', '0.6');
            } else {
                n = document.createElementNS(ns, 'ellipse');
                const r = isDrop ? 1.8 + rng() * 2 : 1.2 + rng() * 1.4;
                n.setAttribute('rx', r.toFixed(1)); n.setAttribute('ry', (r * (isDrop ? 1 : 0.7)).toFixed(1));
            }
            n.setAttribute('cx', x0.toFixed(1)); n.setAttribute('cy', y0.toFixed(1));
            if (n.tagName === 'polygon') n.setAttribute('transform', `translate(${x0.toFixed(1)} ${y0.toFixed(1)})`);
            n.setAttribute('fill', fill);
            g.appendChild(n);
            if (!n.animate) continue;
            n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center';
            const side = cutX != null ? (rng() < 0.7 ? 1 : -1) : (rng() < 0.5 ? 1 : -1);
            const vx = side * (8 + rng() * 30), up = 10 + rng() * 22, land = sole - y0 + (rng() - 0.3) * 10;
            const rot = (rng() - 0.5) * 400;
            n.animate([
                { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
                { transform: `translate(${(vx * 0.5).toFixed(1)}px, ${(-up).toFixed(1)}px) rotate(${(rot / 2).toFixed(0)}deg)`, opacity: 1, offset: 0.4, easing: 'ease-in' },
                { transform: `translate(${vx.toFixed(1)}px, ${land.toFixed(1)}px) rotate(${rot.toFixed(0)}deg)`, opacity: 1, offset: 0.85 },
                { transform: `translate(${vx.toFixed(1)}px, ${land.toFixed(1)}px) rotate(${rot.toFixed(0)}deg)`, opacity: 0 }
            ], { duration: 480 + rng() * 160, easing: 'ease-out' });
            if (isDrop && rng() < 0.4 && c.stains.childNodes.length < 14) this.cutStain(c, x0 + vx, sole + (rng() - 0.4) * 8, fill);
        }
        setTimeout(() => g.remove(), 700);
    },
    cutStain(c, x, y, fill) {
        const n = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        n.setAttribute('cx', x.toFixed(1)); n.setAttribute('cy', y.toFixed(1));
        n.setAttribute('rx', (2.5 + Math.random() * 2.5).toFixed(1)); n.setAttribute('ry', (1.2 + Math.random()).toFixed(1));
        n.setAttribute('fill', fill); n.setAttribute('opacity', '0');
        c.stains.appendChild(n);
        setTimeout(() => n.setAttribute('opacity', '0.45'), 420);
    },

    // Вид без переходов — для debug «нарезано» и для возврата в игру.
    renderCut(n) {
        this.cutSetup();
        this.cutView(n);
    }
});
