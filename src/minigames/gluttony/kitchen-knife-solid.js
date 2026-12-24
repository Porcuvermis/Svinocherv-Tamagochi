// ================= КУХНЯ: НОЖИ — ОБЪЁМ =================
// План 35, п. 2.5. Продолжение KitchenKnifePaint.
//
// Рисунок ножа — вид сбоку, без толщины. Пока нож лежит боком, этого не
// видно; в руке он стоит поперёк доски, и на повороте читался вырезанным из
// картона (игрок: «видно, что он плоский»).
//
// Объём — стопкой: за рисунком стоят его же силуэты, сдвинутые вглубь, на
// толщину. Клинок тонкий — у него видно обух; рукоять толстая, задние слои
// ниже передних — получается круглая, с торцом. Цвет слоя берётся из самого
// рисунка столбик за столбиком (tints): обух под сталью стальной, под
// изолентой синий, латунь остаётся латунью, — отдельно каждое орудие
// раскрашивать не надо.
//
// Рисуется один раз на ступень; куда смотрит толщина, решает поза
// (GluttonyMinigame.poseSolid) — только сдвиги готовых картинок.
Object.assign(KitchenKnifePaint, {
    // grip — где рукоять: [x от, y от] или контур; всё остальное — клинок;
    // t — толщина [клинка, рукояти]; top — у чего толщина сходит к кромке
    // (клин от обуха — тесак), y обуха; boss — утолщение на клинке (проушина
    // секиры): { d, t }; disc — гарда катаны: круг поперёк.
    SOLID: [
        { grip: [3.5, -99], t: [3, 13] },
        { grip: [1.5, -99], t: [3, 15] },
        { grip: [2, -99], t: [3.4, 13] },
        { grip: [4, -12.5], t: [4, 14] },
        { grip: [0, -25.4], t: [7, 17], top: -27 },
        { grip: [4, -17.5], t: [4.4, 15] },
        { grip: [10.6, -99], t: [4, 13], disc: { x: 9, y: -1.5, r: 26 } },
        { grip: 'M-84.6 -14 H130 V18 H0 V9.4 H-84.6 Z', t: [4, 11], front: 2,
          boss: { d: 'M-152 -60 H-84.6 V13 H-133 V9.4 H-152 Z', t: 15 } }
    ],
    // Слои от дальнего к ближнему: [доля толщины, тон]; тон null — контур.
    STACK: {
        blade: [[1, null], [0.8, 0.12], [0.4, 0.3]],
        boss: [[1, null], [0.55, null], [0.94, -0.3], [0.64, -0.12], [0.32, 0.08]],
        grip: [[1, null], [0.55, null], [0.95, -0.38], [0.74, -0.24], [0.5, -0.08], [0.25, 0.12]]
    },
    SOLID_K: 1.5,

    region(i, name) {
        const S = this.SOLID[i], g = S.grip;
        return name === 'boss' ? S.boss.d : typeof g === 'string' ? g : `M${g[0]} ${g[1]} H300 V200 H${g[0]} Z`;
    },
    // Рисунок одной части.
    part(i, name, K) {
        const { c, g } = this.canvas(this.at(i).box, K), b = this.at(i).box, p = new Path2D(this.region(i, name));
        g.save();
        if (name === 'blade') p.addPath(new Path2D('M-400 -200 H400 V300 H-400 Z'));
        g.clip(p, 'evenodd');
        g.drawImage(this.held(i), b.x, b.y, b.w, b.h);
        g.restore();
        return c;
    },
    // Цвет каждого столбика: средний по верхней половине, без контура. У
    // торцов столбики берут цвет чуть изнутри: там в рисунке тёмный завал, и
    // он повторялся на каждом слое — торец выходил слоёным, как фанера.
    tints(c) {
        const w = c.width, h = c.height, px = c.getContext('2d').getImageData(0, 0, w, h).data, raw = [];
        for (let x = 0; x < w; x++) {
            let a = -1, b = -1;
            for (let y = 0; y < h; y++) if (px[(y * w + x) * 4 + 3] > 200) { if (a < 0) a = y; b = y; }
            const s = [0, 0, 0, 0], to = a + Math.max(4, (b - a) * 0.5);
            for (let y = a + 2; a >= 0 && y < to && y <= b; y++) { const p = (y * w + x) * 4; s[0] += px[p]; s[1] += px[p + 1]; s[2] += px[p + 2]; s[3]++; }
            raw.push(s);
        }
        const any = raw.map(s => s[3] > 0), first = any.indexOf(true), last = any.lastIndexOf(true), m = 9;
        return raw.map((_, x) => {
            const s = [0, 0, 0, 0], at = Math.max(first + m, Math.min(last - m, x));
            for (let q = Math.max(0, at - 2); q <= Math.min(w - 1, at + 2); q++) raw[q].forEach((v, j) => { s[j] += v; });
            return s[3] ? s.slice(0, 3).map(v => v / s[3]) : null;
        });
    },
    layer(i, name, tone) {
        const K = this.SOLID_K, src = this.part(i, name, K);
        const c = document.createElement('canvas'), g = c.getContext('2d'), w = c.width = src.width, h = c.height = src.height;
        if (tone == null) {
            // Контур — силуэт на волос шире: тонкая тёмная линия вокруг стопки.
            for (let a = 0; a < 8; a++) g.drawImage(src, Math.cos(a * Math.PI / 4) * 0.9 * K, Math.sin(a * Math.PI / 4) * 0.9 * K);
            g.globalCompositeOperation = 'source-in';
            g.fillStyle = this.mix(PALETTE.kitchenRoom.shadow, this.C().bladeDk, 0.25);
            g.fillRect(0, 0, w, h);
            return c;
        }
        g.drawImage(src, 0, 0);
        g.globalCompositeOperation = 'source-atop';
        const to = tone < 0 ? 0 : 255, u = Math.abs(tone);
        this.tints(src).forEach((t, x) => {
            if (!t) return;
            g.fillStyle = `rgb(${t.map(v => Math.round(v + (to - v) * u)).join(',')})`;
            g.fillRect(x, 0, 1, h);
        });
        return c;
    },
    // Гарда катаны: круг в поперечной плоскости; боком его не видно.
    disc(i) {
        const d = this.SOLID[i].disc, B = { x: -d.r - 1, y: -d.r - 1, w: 2 * d.r + 2, h: 2 * d.r + 2 };
        return this.image('disc-' + i, () => {
            const { c, g } = this.canvas(B, 2), I = this.C().forge, Y = this.C().brass, r = d.r, ring = q => { g.beginPath(); g.arc(0, 0, q, 0, 7); };
            g.fillStyle = this.lin(g, -r, -r, r, r, [[0, I.hi], [0.45, I[500]], [1, I.lo]]); ring(r); g.fill();
            g.strokeStyle = Y[500]; g.lineWidth = 3; ring(r - 1.5); g.stroke();
            g.strokeStyle = Y.hi; g.lineWidth = 0.9; g.beginPath(); g.arc(0, 0, r - 2, 3.2, 5.2); g.stroke();
            g.fillStyle = Y[100];
            [[0, -0.62], [0, 0.62], [-0.62, 0], [0.62, 0]].forEach(p => { g.beginPath(); g.ellipse(p[0] * r, p[1] * r, 3.2, 3.2, 0, 0, 7); g.fill(); });
            g.strokeStyle = this.A(PALETTE.kitchenRoom.shadow, 0.7); g.lineWidth = 0.9; ring(r); g.stroke();
            return c;
        }, B);
    },

    // Лист орудия на время сборки стопки: все слои — из одного рисунка.
    held(i) {
        if (!this._held || this._held.i !== i) this._held = { i, c: this.sheet(i) };
        return this._held.c;
    },
    // Картинка слоя; tone 'face' — сам рисунок части.
    solidImg(i, name, tone) {
        return this.image(`solid-${i}-${name}-${tone}`, () => tone === 'face' ? this.part(i, name) : this.layer(i, name, tone), this.at(i).box);
    },
    // Нарисовать стопку заранее, по картинке за раз: разом это до полусекунды
    // на слабом телефоне, а в руку нож берут не раньше холодильника.
    warm(i, done) {
        const me = this._warm = {}, S = this.SOLID[i], jobs = [() => this.held(i), () => this.shadow(i)];
        if (S) ['blade', 'boss', 'grip'].forEach(name => {
            if (name === 'boss' && !S.boss) return;
            this.STACK[name].forEach(l => jobs.push(() => this.solidImg(i, name, l[1])));
            if (name !== 'boss') jobs.push(() => this.solidImg(i, name, 'face'));
        });
        const step = () => {
            if (this._warm !== me) return;
            const job = jobs.shift();
            if (!job) { done(); return; }
            job();
            setTimeout(step, 30);
        };
        setTimeout(step, 1500);
    },

    // Орудие стопкой, для руки. id — префикс маски блика. У слоя data-u —
    // глубина в точках экрана, data-s — на сколько он ниже переднего.
    solid(i, id) {
        const k = this.at(i), S = this.SOLID[i], [tb, tg] = S.t;
        const at = (u, html, s, y) => `<g class="kt-solid" data-u="${u.toFixed(2)}" data-s="${(s || 1).toFixed(3)}" data-y="${y || 0}">${html}</g>`;
        const pile = (name, f, t, low) => this.STACK[name].map(([u, tone]) => at(f + u * t, this.solidImg(i, name, tone), ...low(u))).join('');
        // Рукоять толще клинка в обе стороны; у секиры — утоплена в проушину.
        const f0 = S.front == null ? (tb - tg) / 2 : S.front, axis = this.gripAxis(i);
        return `<defs><clipPath id="${id}-blade"><path d="${k.mask || k.blade}"/></clipPath></defs>`
            + pile('blade', 0, tb, u => S.top == null ? [] : [1 - 0.6 * u, S.top])
            + (S.boss ? pile('boss', 0, S.boss.t, () => []) : '')
            + at(0, `${this.solidImg(i, 'blade', 'face')}<g clip-path="url(#${id}-blade)"><g id="kt-knife-glint">${this.glint()}</g></g>`)
            + (S.disc ? `<g id="kt-knife-disc" data-x="${S.disc.x}" data-y="${S.disc.y}">${this.disc(i)}</g>` : '')
            + pile('grip', f0, tg, u => [Math.sqrt(1 - 0.55 * u * u), axis])
            + at(f0, this.solidImg(i, 'grip', 'face'));
    },
    // Ось рукояти по высоте — середина её рисунка.
    gripAxis(i) {
        const b = this.at(i).box, c = this.part(i, 'grip', 1), w = c.width, h = c.height, px = c.getContext('2d').getImageData(0, 0, w, h).data;
        let s = 0, n = 0;
        for (let p = 3, q = 0; p < px.length; p += 4, q++) if (px[p] > 128) { s += Math.floor(q / w); n++; }
        return +(b.y + s / n + 0.5).toFixed(1);
    }
});
