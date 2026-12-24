// ================= ЧРЕВОУГОДИЕ: НАРЕЗКА =================
// План 35, п. 2.6. Продолжение GluttonyMinigame.
//
// Длинный нож лежит поперёк всей доски, и каждый его удар режет ВСЁ, что
// на ней; короткий (one в KitchenKnifePaint.LIST: огрызок, штамповка,
// секира) достаёт до одного продукта и обходит их по очереди справа налево
// (cutTurns). Ударов всего поровну. Бензопила режет не ударами, а ходом —
// gluttony-saw.js. Первая половина ударов — ломтики: продукт укорачивается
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
            const notch = document.createElementNS(ns, 'path');
            notch.setAttribute('fill', PALETTE.kitchenRoom.shadow);
            notch.setAttribute('opacity', '0.62');
            body.appendChild(notch);
            o.cut.notch = notch;
            // Пятна сока — под всем, ломтики и кусочки — поверх продукта.
            const stains = document.createElementNS(ns, 'g');
            inner.insertBefore(stains, defs.nextSibling);
            const bits = document.createElementNS(ns, 'g');
            bits.setAttribute('class', 'kt-cut-bits');
            inner.insertBefore(bits, body.nextSibling);
            o.cut.stains = stains; o.cut.bits = bits;
        });
    },

    // ---------- ЧЕЙ СЕЙЧАС УДАР ----------
    // Очередь коротких орудий: продукты справа налево (нож приходит справа),
    // удары делятся между ними поровну. Длинное режет всех сразу.
    cutTurns() {
        const T = this.CHOPS_TOTAL, N = this.onBoard.length;
        if (!this.knifeKind || !this.knifeKind.one || N < 2) return this.onBoard.map(o => ({ o, from: 0, to: T }));
        const x = o => this.boardSpot(this.onBoard.indexOf(o), o.type).x;
        return this.onBoard.slice().sort((a, b) => x(b) - x(a))
            .map((o, i) => ({ o, from: Math.round(i * T / N), to: Math.round((i + 1) * T / N) }));
    },
    // Сколько ударов «видел» продукт после n общих: своя доля растянута на
    // всю нарезку, чтобы и два удара секиры дошли от целого до кусочков.
    cutShare(turn, n) {
        return this.CHOPS_TOTAL * Math.max(0, Math.min(1, (n - turn.from) / Math.max(1, turn.to - turn.from)));
    },

    // Сколько ломтиков отрезано после n ударов первой половины. Дробь —
    // начатый: у тупого ножа ударов больше, чем ломтиков, и лишние не
    // пропадают, а углубляют надрез (cutNotch).
    cutDepth(o, n) {
        const H = this.cutHalf();
        return o.cut.S * Math.min(n, H) / H;
    },
    cutSlices(o, n) { return Math.min(o.cut.S, Math.floor(this.cutDepth(o, n) + 1e-6)); },
    cutHalf() { return Math.max(1, Math.floor(this.CHOPS_TOTAL / 2)); },

    // Кусочки после m ударов второй половины: первый удар крошит все
    // ломтики пополам, остальные — поровну делят оставшиеся уровни.
    cutPieces(o, m) {
        const M = this.CHOPS_TOTAL - this.cutHalf(), L = o.cut.levels;
        let leaves = new Map(o.cut.slices.map(s => [s.id, null]));
        const apply = ev => { leaves.delete(ev.p.id); ev.kids.forEach(k => leaves.set(k.id, Object.assign({ from: ev.p }, k))); };
        if (m <= 0) return [];
        L[0].forEach(apply);
        const rest = [].concat(...L.slice(1)), n = M <= 1 ? rest.length : Math.max(0, Math.round(rest.length * (m - 1) / (M - 1)));
        rest.slice(0, n).forEach(apply);
        return Array.from(leaves.values());
    },

    // Вид нарезки после n ударов; prev — после скольких был виден (для
    // переходов: что упало, что раскрошилось).
    cutView(n, prev) {
        const KC = KitchenCutPaint, H = this.cutHalf(), all = n, was = prev;
        this.cutTurns().forEach(turn => {
            const o = turn.o, c = o.cut;
            if (!c) return;
            const n = this.cutShare(turn, all), prev = was == null ? null : this.cutShare(turn, was);
            if (n === prev) return;                  // очередь не его — лежит как лежал
            const k = this.cutSlices(o, n), kPrev = prev == null ? k : this.cutSlices(o, prev);
            const whole = k < c.S, x = c.P.xR - k * c.w;
            this.cutBody(o, x, whole, k > 0);
            this.cutNotch(o, x - c.w, whole ? this.cutDepth(o, n) - k : 0);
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
                html = this.cutChunks(o, this.cutPieces(o, m), mPrev > 0 ? this.cutPieces(o, mPrev) : [], fresh);
            }
            c.bits.innerHTML = html;
            if (prev != null) this.cutAnimate(o, fresh, m <= 0 ? x : null);
        });
    },

    // Сам продукт: маска по линии реза x, торец на месте реза.
    cutBody(o, x, whole, open) {
        const KC = KitchenCutPaint, c = o.cut;
        c.clip.setAttribute('width', (whole ? x + 120 : 0).toFixed(1));
        c.img.style.visibility = whole ? '' : 'hidden';
        if (c.shade) c.shade.style.visibility = whole ? '' : 'hidden';
        if (whole && open && KC.hasEnd(o.key)) {
            const col = c.P.col(x - 1), ry = Math.max(4, (col.b - col.t) / 2), rx = ry * 0.34;
            const at = `translate(${x.toFixed(1)} ${((col.t + col.b) / 2).toFixed(1)}) scale(${(rx / KC.R).toFixed(3)} ${(ry / KC.R).toFixed(3)})`;
            // Пила двигает рез каждый кадр: торец едет, а не собирается заново.
            if (c.end.firstElementChild) c.end.firstElementChild.setAttribute('transform', at);
            else c.end.innerHTML = KC.image('end', o.key, 0, at);
        } else c.end.innerHTML = '';
    },

    // Надрез по линии следующего ломтика: клин сверху, глубиной в долю f.
    // Без него половина взмахов огрызком уходила бы в пустоту.
    cutNotch(o, x, f) {
        const c = o.cut;
        if (f < 0.05) { c.notch.setAttribute('d', ''); return; }
        const q = c.P.col(Math.max(c.P.xL + 2, x)), y = q.t + (q.b - q.t) * Math.min(0.85, 0.12 + f * 0.8);
        c.notch.setAttribute('d', `M${(x - 1.9).toFixed(1)} ${(q.t - 1).toFixed(1)} L${(x + 1.9).toFixed(1)} ${(q.t - 1).toFixed(1)} L${(x - 0.4).toFixed(1)} ${y.toFixed(1)} Z`);
    },

    // Разметка кусочков; тех, кого раньше не было, дописывает в fresh.
    cutChunks(o, list, before, fresh) {
        const KC = KitchenCutPaint, old = new Set(before.map(p => p.id));
        return list.sort((a, b) => a.y - b.y).map(p => {
            if (!old.has(p.id)) fresh.push({ id: p.id, dx: p.from.x - p.x, dy: p.from.y - p.y });
            return `<g data-id="${p.id}">${KC.image('chunk', o.key, p.v,
                `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(p.rot % 40 - 20)}) scale(${(p.r / 10).toFixed(3)})`)}</g>`;
        }).join('');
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
    // n — сколько брызг; без него — по силе удара орудия.
    cutSpray(o, cutX, n) {
        const c = o.cut, KC = KitchenCutPaint, ns = 'http://www.w3.org/2000/svg', col = KC.spray(o.key);
        const rng = KitchenRoomPaint.rng(Math.floor(performance.now() * 7) % 9973 + 1);
        const sole = KITCHEN_ART.FOOD_SOLE;
        let x0, y0;
        if (cutX != null) { x0 = cutX; const cc = c.P.col(cutX - 1); y0 = cc.t + 4; }
        else { x0 = c.P.xL + rng() * (c.P.xR - c.P.xL); y0 = sole - 8; }
        const g = document.createElementNS(ns, 'g');
        c.bits.appendChild(g);
        const N = n || Math.round((cutX != null ? 10 : 6) * (0.7 + 0.8 * this.knifeKind.punch));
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
    // Нарезано до конца — значит, и сгребено: так кончается каждый забег.
    renderCut(n) {
        this.cutSetup();
        this.cutView(n);
        if (n >= this.CHOPS_TOTAL) this.onBoard.forEach((o, i) => o.cut && this.cutHeapView(o, i));
    },

    // ================= ФИНАЛ НАРЕЗКИ (п. 2.7) =================
    // Нож ложится плашмя, заходит за кучки и проходит по доске к ближнему
    // краю — нарезанное сгребается, у каждого продукта своя горка. Потом нож
    // отходит на стол (parkKnife). Горки по одной на продукт, а не общая:
    // у раковины их с той же доски кидают в кастрюлю по одной
    // (gluttony-sink.js) — в руке та же картинка (KITCHEN_ART.chopped).
    //
    // Шаги ножа: [мс, сдвиг x, сдвиг y, угол от нижнего]. Короткое орудие
    // дотягивается до одного продукта, поэтому проходит вдоль доски слева
    // направо, и горки встают по одной, следом за ним. Таймеры решают,
    // ЧТО случилось (горка, нож на столе); кадры только рисуют позу — если
    // кадры встанут (вкладка в фоне), финал всё равно дойдёт до конца.
    CUT_SWEEP: [[0, 0, 0, 3], [170, 6, -26, 5], [540, 0, 14, 0], [700, -4, 10, 16]],
    CUT_GATHER_AT: 230,
    cutFinale() {
        const knife = this.el('kt-knife');
        if (!knife || this.phase !== 'chop') return;
        const D = this.KNIFE_DOWN, t0 = performance.now(), at = this.nodePos(knife);
        const a0 = (this.knifeAngle != null ? this.knifeAngle : D) - D;
        const turns = this.cutTurns().reverse(), walk = this.knifeKind.one && turns.length > 1;
        const FG = this.knifeSpot(turns[0].o);
        const step = 130, len = walk ? this.knifeSpot(turns[turns.length - 1].o).x - FG.x : 0;
        const K = walk
            ? [0, [170, -10, -20, 5], [170 + step * turns.length, len, 6, 0], [330 + step * turns.length, len - 4, 4, 16]]
            : this.CUT_SWEEP.slice();
        // Откуда бы ни застали: орудие подходит к проходу с того места и
        // угла, где кончило резать (пила стоит торчком у левого края).
        K[0] = [0, at.x - FG.x, at.y - FG.y, a0];
        knife.classList.add('kt-done');
        knife.setAttribute('pointer-events', 'none');
        // Нож ставится кадр в кадр: свой переход по transform догонял бы
        // каждую позу и размазал проход.
        knife.style.transition = 'opacity 0.3s ease';
        const ease = t => t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
        const end = K[K.length - 1][0];
        const frame = () => {
            if (this.sweepT0 !== t0) return;
            const t = Math.min(end, performance.now() - t0);
            let i = 0;
            while (i < K.length - 2 && t > K[i + 1][0]) i++;
            const A = K[i], B = K[i + 1], u = ease(Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0]))));
            const L = j => A[j] + (B[j] - A[j]) * u;
            this.moveTo(knife, { x: FG.x + L(1), y: FG.y + L(2) }, 0);
            this.poseKnife(D + L(3));
            if (t < end) requestAnimationFrame(frame);
        };
        this.sweepT0 = t0;
        requestAnimationFrame(frame);
        const gather = (list, ms) => setTimeout(() => { if (this.sweepT0 === t0) this.cutGather(list); }, ms);
        if (walk) turns.forEach((t, i) => gather([t.o], 200 + step * i));
        else gather(this.onBoard, this.CUT_GATHER_AT);
        setTimeout(() => {
            if (this.sweepT0 !== t0 || this.phase !== 'chop') return;
            this.sweepT0 = null;
            knife.style.transition = '';
            this.parkKnife();
        }, end + 20);
    },

    // Где ляжет горка продукта: посреди нарезанного, у переднего края
    // кучки — туда её подталкивает нож.
    cutHeapAt(o) {
        const c = o.cut, xs = this.cutPieces(o, this.CHOPS_TOTAL - this.cutHalf()).map(p => p.x);
        const x = xs.length ? (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2 : (c.P.xL + c.P.xR) / 2;
        return { x, y: KITCHEN_ART.FOOD_SOLE + 8 };
    },
    cutHeapHTML(o, i) {
        const h = this.cutHeapAt(o);
        return `<g class="kt-cut-heap">${KitchenCutPaint.image('heap', o.key, i % 3,
            `translate(${h.x.toFixed(1)} ${h.y.toFixed(1)})`)}</g>`;
    },
    cutHeapView(o, i) {
        o.cut.bits.innerHTML = this.cutHeapHTML(o, i);
        o.cut.heaped = true;
    },

    // Кусочки едут к горке: задние раньше (нож идёт от дальнего края),
    // по пути сжимаются и тают; горка вырастает из-под них с осадкой.
    cutGather(list) {
        list.forEach(o => {
            const c = o.cut, i = this.onBoard.indexOf(o);
            if (!c || c.heaped) return;
            const h = this.cutHeapAt(o), nodes = Array.from(c.bits.querySelectorAll('[data-id]'));
            const at = nodes.map(n => {
                const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(n.firstElementChild.getAttribute('transform') || '');
                return m ? [+m[1], +m[2]] : [h.x, h.y];
            });
            const ys = at.map(p => p[1]), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
            nodes.forEach((n, j) => {
                if (!n.animate) return;
                const [x, y] = at[j], k = (y - y0) / ((y1 - y0) || 1);
                const tx = h.x + (x - h.x) * 0.25, ty = h.y - 12 - (y1 - y) * 0.1;
                n.animate([
                    { transform: 'translate(0px, 0px)', opacity: 1 },
                    { transform: `translate(${((tx - x) * 0.8).toFixed(1)}px, ${((ty - y) * 0.8).toFixed(1)}px)`, opacity: 1, offset: 0.7 },
                    { transform: `translate(${(tx - x).toFixed(1)}px, ${(ty - y).toFixed(1)}px) scale(0.8)`, opacity: 0 }
                ], { duration: 280, delay: k * 150, easing: 'ease-in', fill: 'forwards' });
            });
            const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            wrap.innerHTML = this.cutHeapHTML(o, i);
            const heap = wrap.firstElementChild;
            c.bits.insertBefore(heap, c.bits.firstChild);
            if (heap.animate) {
                heap.style.transformBox = 'fill-box'; heap.style.transformOrigin = '50% 85%';
                heap.animate([
                    { transform: 'scale(1.2, 0.45)', opacity: 0 },
                    { transform: 'scale(0.94, 1.08)', opacity: 1, offset: 0.6 },
                    { transform: 'scale(1.02, 0.97)', opacity: 1, offset: 0.82 },
                    { transform: 'scale(1)', opacity: 1 }
                ], { duration: 380, delay: 140, easing: 'ease-out', fill: 'backwards' });
            }
        });
        if (typeof Haptics !== 'undefined') setTimeout(() => Haptics.impact('soft'), 300);
        setTimeout(() => this.onBoard.forEach((o, i) => list.includes(o) && o.cut && !o.cut.heaped && this.cutHeapView(o, i)), 540);
    }
});
