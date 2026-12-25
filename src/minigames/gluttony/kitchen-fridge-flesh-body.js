// ================= КУХНЯ: ХОЛОДИЛЬНИК ИЗ ПЛОТИ — ПОРТАЛ =================
// Корпус: мясной бок с рёбрами, лицо из мышц, две колонны-хребта, рога по
// скатам, внизу — три стрельчатых оконца и корни из земли. Голова над аркой —
// kitchen-fridge-flesh-head.js, нутро — -in.js, морозилка — -maw.js, шланги и поршни — -bio.js.
//
// Мышцы пришиты к кости сухожилиями и идут ОТТУДА, ГДЕ ДЕРЖАТСЯ: веером от
// порога вниз, лучами от головы. Мясо без направления читалось красной стеной.
//
// Продолжение KitchenRoomPaint; кисть — kitchen-fridge-flesh.js.
Object.assign(KitchenRoomPaint, {
    // Силуэт: оплывшие мясные бока, плечи, стрельчатый верх.
    fleshBody(G) {
        const { Fr, cx } = G, out = [], w = y => (Math.sin(y * 9.1) * 0.007 + Math.sin(y * 21 + 1) * 0.005) * Math.min(1, Math.max(0, 1.98 - y) * 5), sh = 1.98, top = this.FLESH_TOP, n = 48;
        for (let i = 0; i <= n; i++) { const y = sh * i / n, f = Math.pow(1 - i / n, 5) * 0.02; out.push([Fr.x1 - 0.006 + w(y) + f, y]); }
        const roof = (x, s, i) => { const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; return [a * x + b * (x - s * 0.024) + c * cx + s * Math.sin(t * 19) * 0.004 * (1 - t), a * sh + b * (top - 0.13) + c * top]; };
        for (let i = 1; i <= n; i++) out.push(roof(Fr.x1 - 0.006, 1, i));
        for (let i = n - 1; i >= 0; i--) out.push(roof(Fr.x0 + 0.006, -1, i));
        for (let i = n - 1; i >= 0; i--) { const y = sh * i / n; out.push([Fr.x0 + 0.006 - w(y), y]); }
        return out;
    },

    fleshFridge() {
        const G = this.fleshDim(), { Fr, zp } = G, C = this.C, O = C.fridge, F = this.front(zp), T = this.top(0.001), side = this.side(Fr.x1), c = this.ctx;
        this.soft(this.quad(this.front(Fr.z1 - 0.01), Fr.x0, 0.1, Fr.x1 + 0.07, 2.2), this.A(C.shadow, 0.35), 18);
        this.fleshGround(G, T);
        const body = this.fleshBody(G).map(p => F(p[0], p[1]));
        this.sweep(body, [0, 0, Fr.z1 - zp], { fade: 0.6, rim: 0.1 });
        this.fleshFlank(G);
        this.fleshCavity(G);
        this.fleshFace(G, F, body);
    },

    // Бок и скат крыши: мышцы вдоль, поперёк — шланги, уходящие за корпус.
    // Обрезаны по самому боку: концы, торчавшие за силуэт, висели в воздухе
    // перед кафелем. Граница — от волнистого края лица, а не от прямой
    // плоскости: между ними оставалась розовая полоса.
    fleshFlank(G) {
        const { Fr, zp, cx } = G, O = this.C.fridge, c = this.ctx, S = this.side(Fr.x1 + 0.002), kt = this.R.COUNTER.h + this.R.COUNTER.top, D = Fr.z1 - zp;
        const E = this.fleshBody(G).filter(p => p[0] > cx - 0.001 && p[1] >= 0), poly = E.map(p => [p[0] - 0.002, p[1], zp]).concat(E.slice().reverse().map(p => [p[0] + 0.003, p[1] + (p[1] > 1.98 ? 0.003 : 0), Fr.z1]));
        c.save(); this.path(poly); c.clip();
        this.fill(poly, this.lin([Fr.x1, 1, zp], [Fr.x1, 1, Fr.z1], [[0, O.red], [0.5, O.wine], [1, O.dark]]));
        [0.05, 0.16, 0.28, 0.4, 0.52].forEach((d, i) => {
            this.fleshMuscle(S, zp + d, [[zp + d, kt - 0.1, 0.03], [zp + d + 0.02, 1.4, 0.045], [zp + d, 2.02, 0.024]], { seed: 400 + i, wet: 0.3 });
            const p = E.filter((q, k) => q[1] > 1.3 && k % 2 === 0).map(q => { const s = this.P([q[0], q[1], zp + d]); return { x: s.x, y: s.y, r: this.rz(0.002 + 0.03 * Math.min(1, (q[1] - 1.3) / 0.7), zp + d) }; }); this.fleshTube(p, O.meat, { cast: 0.3, wet: 0.3, seed: 410 + i });
        });
        for (let y = kt + 0.08; y < 1.95; y += 0.125) {
            const q = []; for (let i = -2; i <= 11; i++) { const t = i / 9, s = this.P([Fr.x1 + 0.002, y + 0.06 - 0.09 * t - Math.sin(t * 3.1) * 0.018, zp + D * t]); q.push({ x: s.x, y: s.y, r: this.rz(0.0145, zp + D * t) }); }
            this.bioHose(q, O.husk, { cast: 0.4 });
        }
        this.fill(poly, this.lin([Fr.x1, 1, zp], [Fr.x1, 1, Fr.z1], [[0, this.A(O.night, 0.1)], [1, this.A(O.night, 0.62)]]));
        this.fill(this.quad(this.side(Fr.x1 + 0.03), zp - 0.3, -0.05, Fr.z1 + 0.1, kt), this.lin([Fr.x1, 0, zp], [Fr.x1, 0, Fr.z1], [[0, this.A(O.night, 0.25)], [1, this.A(O.night, 0.7)]]));
        c.restore();
    },

    // Земля и корни, проросшие из-под корпуса на пол.
    fleshGround(G, T) {
        const { Fr, zp, cx } = G, O = this.C.fridge, C = this.C;
        this.soft(this.ellipse(T, cx, zp - 0.02, 0.4, 0.2, 30), this.A(C.shadow, 0.6), 12);
        const r = this.rng(5), blob = (x, z, a, b, col) => { const p = [], n = a > 0.1 ? 110 : 26, h = r() * 6; for (let i = 0; i < n; i++) { const t = i / n * 6.283, k = 0.9 + 0.1 * Math.sin(t * 3 + h) + 0.07 * Math.sin(t * 7 + h * 2); p.push(T(Math.min(x + Math.cos(t) * a * k, Fr.x1 + 0.07), z + Math.sin(t) * b * k)); } this.fill(p, col); };
        blob(cx, zp + 0.02, 0.37, 0.17, O.mud.deep); blob(cx, zp + 0.025, 0.36, 0.155, O.mud.lo); blob(cx - 0.01, zp + 0.035, 0.33, 0.12, O.mud[500]);
        for (let i = 0; i < 34; i++) { const x = cx + (r() - 0.5) * 0.74, z = zp - 0.13 + r() * 0.14, s = 0.007 + r() * 0.016; blob(x, z, s, s * 0.7, O.mud.deep); blob(x + s * 0.1, z + 0.004, s * 0.82, s * 0.5, r() > 0.5 ? O.mud.hi : O.mud[500]); }
    },

    fleshFace(G, F, body) {
        const { Fr, zp, cx } = G, O = this.C.fridge, c = this.ctx, hole = this.fleshHole(G), M = O.meat;
        c.lineCap = c.lineJoin = 'round';
        // Шипы — до лица: растут из-за края. Поверх него были видны корни.
        this.fleshCrockets(G, F);
        this.fillHoles(body, [hole], this.lin(F(Fr.x1, this.FLESH_TOP), F(Fr.x0, 0), [[0, M[500]], [0.3, O.red], [0.6, M.lo], [0.85, O.wine], [1, O.mud.lo]]));
        c.save();
        c.beginPath();
        [body, hole].forEach(h => { h.forEach((p, i) => { const q = this.P(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }); c.closePath(); });
        c.clip('evenodd');
        this.fleshTympanum(G, F);
        this.fleshSkirt(G, F);
        // Вертикальные тяжи под колоннами.
        [[Fr.x0 + 0.022, 1], [Fr.x1 - 0.022, -1]].forEach(([x, s], i) => [0].forEach(j => this.fleshMuscle(F, zp, [[x + s * (j * 0.024 - 0.012), 0.4, 0.012], [x + s * (j * 0.024 - 0.014), 0.9, 0.017], [x + s * (j * 0.024 - 0.01), 1.5, 0.015], [x + s * (j * 0.024 - 0.012), 2.04, 0.012]], { seed: 60 + i * 2 + j, wet: 0.5 })));
        // Снаружи рядом с мышцей — шланг, от плеча до земли.
        [[Fr.x0 + 0.012, 1], [Fr.x1 - 0.012, -1]].forEach(([x, s]) => this.bioHoseAt(F, zp, [[x + s * 0.012, 2.06, 0.0125], [x, 1.7, 0.0125], [x + s * 0.003, 1.1, 0.0125], [x, 0.6, 0.0135], [x + s * 0.006, 0.02, 0.015]], O.hose));
        // Грязь поднимается снизу.
        const r = this.rng(77);
        this.fill(this.quad(F, Fr.x0 - 0.02, 0, Fr.x1 + 0.05, 0.4), this.lin(F(cx, 0.34), F(cx, 0), [[0, this.A(O.mud.lo, 0)], [0.6, this.A(O.mud.lo, 0.6)], [1, O.mud.deep]]));
        this.fleshMud(F, zp, Fr.x0, Fr.x1, r);
        c.restore();
        // Край силуэта — тёмным тоном самого мяса.
        this.path(body); c.strokeStyle = this.tones(M, 3).edge; c.lineWidth = this.lw(this.rz(0.005, zp)); c.stroke();

        this.fleshWindows(G, F);
        // Между оконцами — поршни: на них корпус и стоит. После оконцев: тень
        // вокруг проёмов гасила их дочерна.
        [-0.283, -0.095, 0.095, 0.283].forEach(d => this.bioPiston(F, zp, [cx + d, G.y0 - 0.05], [cx + d * 1.01, 0.006], 0.0185, { mid: 0.55, foot: 1 }));
        this.fleshRoots(G, F);
        // Губа проёма: рама переходит в нутро валиком, а не обрезом.
        this.fleshTubeAt(F, zp, this.fleshArch(G, 0.0045).map(p => [p[0], p[1], 0.0062]), O.cup, { loop: 1, cast: 0.5, n: 7 });
        // Столешница стоит вплотную: на её высоте справа шипов и связок нет —
        // она бы их срезала.
        const kt = this.R.COUNTER.h + this.R.COUNTER.top;
        // Портал: два хребта сходятся к голове. Стоят на мясной раме, внутрь
        // проёма не заходят — там продукты и живой холст.
        const up = sx => {
            const L = [], e = 0.027, x = sx < 0 ? G.x0 - e : G.x1 + e;
            for (let y = G.y0 - 0.02; y < G.y1; y += 0.02) L.push([x + Math.sin(y * 5 + sx) * 0.002, y]);
            return L.concat(this.fleshArch(G, e).filter(p => p[1] >= G.y1 - 0.001 && (p[0] - cx) * sx >= -0.001).sort((p, q) => p[1] - q[1]));
        };
        [-1, 1].forEach(sx => {
            const L = up(sx);
            // Тень хребта на мясе.
            c.save(); this.path(body); c.clip();
            const p = this.fleshPts(F, zp, L.map(q => [q[0], q[1], 0.02])); c.beginPath(); p.forEach((q, i) => { if (i) c.lineTo(q.x - 1, q.y + 2); else c.moveTo(q.x - 1, q.y + 2); }); c.strokeStyle = this.A(O.night, 0.4); c.lineWidth = this.rz(0.045, zp); c.stroke();
            c.restore();
            this.fleshTubeAt(F, zp, L.filter((q, i) => i % 2 === 0).map(q => [q[0], q[1], 0.0125]), O.cup, { rings: 0.8, seg: 0.8 });
            this.fleshSpine(F, zp, L.filter(q => q[1] > G.y0 - 0.02), 0.043, 0.0215, O.bone, sx < 0 ? [0.72, 0] : y => [0, y > kt - 0.1 && y < kt + 0.03 ? 0 : 0.72]);
        });
        // Связки накинуты на колонны через неровные промежутки.
        const rr = this.rng(909);
        [-1, 1].forEach(sx => { for (let y = G.y0 + 0.12; y < G.y1 - 0.02; y += 0.13 + rr() * 0.16) {
            const x = sx < 0 ? G.x0 - 0.027 : G.x1 + 0.027, d = (rr() - 0.5) * 0.06; if (sx > 0 && y > kt - 0.13 && y < kt + 0.05) continue;
            // Дугой вокруг хребта: концы тонкие и уходят за него. Прямые, с
            // обрубленными концами, лежали поверх, как палочки.
            [0, 0.011].forEach((o, j) => this.fleshMuscle(F, zp, [[x - 0.0265, y - d - 0.013 - o, 0.0008], [x - 0.016, y - d * 0.62 - 0.003 - o, 0.0042], [x, y + 0.003 - o, 0.0054], [x + 0.016, y + d * 0.62 - 0.003 - o, 0.0042], [x + 0.0265, y + d - 0.013 - o, 0.0008]], { seed: Math.round(y * 100) + j, wet: 0.7, cast: 0.5 }));
        } });
        // Порог — длинная кость, с неё подтекает.
        this.fleshBone(F, zp, G.x0 - 0.03, G.x1 + 0.03, G.y0 - 0.016, 0.0165);
        [[0.12, 26, 1.5], [0.3, 13, 1.1], [0.44, 38, 1.9], [0.47, 18, 1.1], [0.71, 22, 1.4], [0.86, 33, 1.6]].forEach(([k, l, w], i) => { const q = this.P(F(G.x0 + (G.x1 - G.x0) * k, G.y0 - 0.024)); this.fleshRun(q.x, q.y, l, w, 500 + i); });
        this.fleshHorns(G, F);
        this.fleshHead(F, zp);
    },

    // Над аркой: петли кишок по бокам, лучи мышц к голове, жир у края.
    fleshTympanum(G, F) {
        const { zp, cx, Fr } = G, O = this.C.fridge, y0 = 2.24, q = this.P(F(cx, y0));
        for (let i = 0; i < 17; i++) {
            const t = -0.32 + i / 16 * 3.78, d = 0.42 + 0.04 * Math.sin(i * 2.3), a = 0.1;
            this.fleshMuscle(F, zp, [[cx + Math.cos(t) * a, y0 + Math.sin(t) * a, 0.012], [cx + Math.cos(t + 0.05) * d * 0.5, y0 + Math.sin(t + 0.05) * d * 0.5, 0.029], [cx + Math.cos(t) * d, y0 + Math.sin(t) * d, 0.016]], { seed: 20 + i, wet: 0.5 });
        }
        // Поверх мяса — костяной веер с суставами, как рёбра радиатора.
        for (let i = 0; i < 11; i++) {
            const t = 0.42 + i / 10 * 2.3, p = this.fleshPts(F, zp, [0.14, 0.23, 0.32, 0.41, 0.5].map((d, j) => [cx + Math.cos(t) * d, y0 + Math.sin(t) * d, 0.0098 - j * 0.0009]));
            this.fleshTube(p, O.bone, { cast: 0.5, wet: 0.4 }); this.bioClamp(p, [0.28, 0.5], O.husk, 1.3);
        }
        // Шланги: выходят из-под головы и ныряют в плечи.
        const gut = (pts, s) => { const p = this.fleshLine(pts, 7); const q = this.fleshPts(F, zp, p.map(v => [v[0], v[1], v[2] * 0.86])); this.bioHose(q, s === 9 ? O.hose : O.husk, { cast: 0.55 }); this.bioClamp(q, [0.3, 0.72], O.bone, 1.18); };
        [-1, 1].forEach(s => {
            gut([[cx + s * 0.1, 2.12, 0.02], [cx + s * 0.18, 2.17, 0.027], [cx + s * 0.255, 2.1, 0.027], [cx + s * 0.3, 2.04, 0.022]], 3 + s);
            gut([[cx + s * 0.09, 2.3, 0.02], [cx + s * 0.17, 2.32, 0.028], [cx + s * 0.235, 2.245, 0.029], [cx + s * 0.205, 2.18, 0.026], [cx + s * 0.13, 2.2, 0.02]], 6 + s);
        });
        gut([[cx - 0.11, 2.37, 0.018], [cx - 0.06, 2.44, 0.024], [cx + 0.02, 2.425, 0.026], [cx + 0.09, 2.38, 0.018]], 9);
        const r = this.rng(78);
        [[-0.2, 2.31], [0.21, 2.3], [-0.29, 2.1], [0.295, 2.12], [0.1, 2.45]].forEach(([x, y], i) => { for (let j = 0; j < 5; j++) this.fleshLump(F, zp, cx + x + (r() - 0.5) * 0.05, y + (r() - 0.5) * 0.035, 0.007 + r() * 0.009, 100 + i * 9 + j, j % 3 ? O.fat : O.meat); });
        // К краям и под головой темнее: ниша, а не щит.
        this.fleshGlow(q.x, q.y + 6, 62, 62, O.night, 0.62);
    },

    // Под порогом: мышцы висят на кости и расходятся между оконцами.
    fleshSkirt(G, F) {
        const { zp, cx, Fr, y0 } = G, O = this.C.fridge, W = Fr.x1 - Fr.x0;
        for (let i = 0; i < 13; i++) { const k = i / 12, x = Fr.x0 + W * k, e = (k - 0.5) * 0.05; this.fleshMuscle(F, zp, [[x - e, y0 - 0.02, 0.012], [x, 0.4, 0.032 + 0.006 * (i % 3)], [x + e, 0.2, 0.028], [x + e * 1.5, -0.03, 0.018]], { seed: 40 + i, wet: 0.55, tendon: 2 }); }
        // Второй слой — крест-накрест, поверх.
        [[0.02, 0.24, 11], [0.3, 0.14, 12], [0.7, 0.86, 13], [0.98, 0.76, 14]].forEach(([a, b, s]) => this.fleshMuscle(F, zp, [[Fr.x0 + W * a, y0 - 0.025, 0.007], [Fr.x0 + W * (a * 0.6 + b * 0.4), 0.42, 0.018], [Fr.x0 + W * b, 0.24, 0.006]], { seed: s, wet: 0.8, tendon: 2 }));
        [[cx - 0.095, 0.55, -1.7, 0.34, 33], [cx + 0.1, 0.55, -1.4, 0.3, 34], [Fr.x0 + 0.03, 0.5, -1.4, 0.3, 35], [Fr.x1 - 0.04, 0.5, -1.8, 0.3, 36]].forEach(v => this.fleshVein(F, zp, v[0], v[1], v[2], v[3], 0.006, v[4], 0.75, v[4] % 2));
        const q = this.P(F(cx, y0 - 0.02)); this.fleshGlow(q.x, q.y + 4, 110, 26, O.night, 0.6);
    },

    // Три оконца под порогом: за костяным переплётом тлеет янтарь и
    // шевелится земля.
    fleshWindows(G, F) {
        const { zp, cx } = G, O = this.C.fridge, B = O.bone, c = this.ctx, w = 0.064, y0 = 0.15, ys = 0.33;
        [-1, 0, 1].forEach(k => {
            const x = cx + k * 0.19, h = k ? 0 : 0.045, top = ys + h + 0.11, p = [[x - w, y0], [x + w, y0]];
            for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; p.push([u * u * (x + w) + 2 * u * t * (x + w) + t * t * x, u * u * (ys + h) + 2 * u * t * (top - 0.03) + t * t * top]); }
            for (let i = 7; i >= 0; i--) { const t = i / 8, u = 1 - t; p.push([u * u * (x - w) + 2 * u * t * (x - w) + t * t * x, u * u * (ys + h) + 2 * u * t * (top - 0.03) + t * t * top]); }
            const q = p.map(s => F(s[0], s[1])), m = this.P(F(x, y0 + 0.13));
            this.fleshGlow(m.x, m.y, 40, 62, O.night, 0.75);
            c.save(); this.path(q); c.clip();
            this.fill(q, this.rad(F(x, y0 + 0.07), this.rz(0.25, zp), [[0, O.glow], [0.25, O.glowLo], [0.6, O.wine], [1, O.night]]));
            // Земля с червями на просвет.
            const r = this.rng(200 + k), g = [F(x - w, y0 - 0.02)]; for (let i = 0; i <= 12; i++) g.push(F(x - w + w * 2 * i / 12, y0 + 0.055 + 0.012 * Math.sin(i * 1.3 + k) + r() * 0.008)); g.push(F(x + w, y0 - 0.02));
            this.fill(g, this.lin(F(x, y0 + 0.07), F(x, y0), [[0, O.mud[500]], [0.4, O.mud.lo], [1, O.mud.deep]]));
            for (let i = 0; i < 8; i++) this.fleshCrawler(F, zp, x + (r() - 0.5) * w * 1.6, y0 + 0.03 + r() * 0.06, 0.05 + r() * 0.06, 0.004 + r() * 0.0035, (r() - 0.5) * 2, O.worms[(i + k + 1) % 5], r() * 6);
            if (k <= 0) this.fleshCrawler(F, zp, x + 0.03, ys - 0.02 - k * 0.04, 0.11, 0.005, 1.35 + k, O.worms[k ? 4 : 0], 2);
            c.restore();
            // Стойка — под раму: концы спрятаны в ней.
            this.fleshTubeAt(F, zp, [[x, y0 - 0.004, 0.0046], [x + 0.001, ys, 0.0042], [x, top - 0.012, 0.004], [x, top + 0.006, 0.0038]], B);
            // Переплёт — кость с мясными губами снаружи: проросла, а не вставлена.
            const close = p.concat([p[0]]).map(s => [s[0], s[1], 0.0075]);
            this.fleshTubeAt(F, zp, close.slice(1).map(s => [s[0] + (s[0] - x) * 0.09, s[1] + (s[1] - y0 - 0.12) * 0.05, 0.0105]), O.cup, { wet: 0.5, rings: 0.7, seg: 0.9 });
            this.fleshTubeAt(F, zp, close.slice(1), B); this.fleshTubeAt(F, zp, [[x - w - 0.008, y0, 0.009], [x, y0 + 0.001, 0.0085], [x + w + 0.008, y0, 0.009]], B);
        });
    },

    // Грязь: брызги и потёки по мясу.
    fleshMud(F, z, x0, x1, r) {
        const M = this.C.fridge.mud;
        for (let i = 0; i < 90; i++) { const y = Math.pow(r(), 2) * 0.42, x = x0 + r() * (x1 - x0), s = 0.0016 + r() * 0.005 * (1 - y); this.fill(this.ellipse(F, x, y, s, s * (0.7 + r() * 0.6), 10), this.A(r() > 0.35 ? M.lo : M[500], 0.85)); }
    },

    // Корни оплетают низ: толстые вьются из земли вверх по мясу, от них
    // отходят тонкие; другие расползаются по полу.
    fleshRoots(G, F) {
        const { Fr, zp } = G, O = this.C.fridge, r = this.rng(9), M = O.mud, W = Fr.x1 - Fr.x0;
        const root = (x, y, t, l, w, d, thin) => {
            const p = []; let a = x, b = y, g = t; const n = 13, bend = (r() - 0.5) * 0.12;
            for (let i = 0; i <= n; i++) { p.push([a, b, w * (1 - i / n * 0.9) * (thin ? Math.min(1, 0.12 + i * 0.3) : 1)]); g += bend + (r() - 0.5) * 0.42; 
                // У края корпуса корень отгибается внутрь. Прижатый к границе, он
                // складывался сам на себя в прямую палку.
                const u = a + Math.cos(g) * l / n; if (u < Fr.x0 + 0.004 || u > Fr.x1 + 0.012) g = (Math.sin(g) < 0 ? -1 : 1) * (Math.PI / 2 + (u < Fr.x0 + 0.1 ? -0.3 : 0.3)); a += Math.cos(g) * l / n; b += Math.sin(g) * l / n; if (d < 2 && i > 2 && i < 10 && r() < 0.2) root(a, b, g + (a < Fr.x0 + 0.1 ? -0.8 : a > Fr.x1 - 0.1 || r() >= 0.5 ? 0.8 : -0.8) * (Math.sin(g) < 0 ? -1 : 1), l * 0.5, w * (1 - i / n * 0.88) * 0.7, d + 1); }
            this.fleshTubeAt(F, zp, p, M, { edge: this.rz(0.0014, zp) });
        };
        [0.03, 0.16, 0.3, 0.44, 0.58, 0.71, 0.86, 0.97].forEach(k => root(Fr.x0 + W * k, -0.02, Math.PI / 2 + (r() - 0.5) * 0.9, 0.16 + r() * 0.2, 0.008 + r() * 0.005, 0));
        this.fleshMound(G, F);
        // Эти выходят из земли: у начала тонкие, иначе виден спил.
        [0.1, 0.3, 0.5, 0.7, 0.88].forEach((k, i) => root(Fr.x0 + W * k, 0.02, -Math.PI / 2 + (i - 2) * 0.45, 0.12, 0.01, 1, 1));
    },

    // Вал земли у подошвы: в нём стоят поршни и корни, он же прячет нижний
    // обрез корпуса.
    fleshMound(G, F) {
        const { Fr, zp } = G, M = this.C.fridge.mud, r = this.rng(303), a = Fr.x0 - 0.05, b = Fr.x1 + 0.04, n = 180, top = [], low = [];
        for (let i = 0; i <= n; i++) { const t = i / n, e = Math.sqrt(Math.min(1, Math.min(t, 1 - t) * 9)), x = a + (b - a) * t; top.push(F(x, -0.012 + e * (0.03 + 0.008 * Math.sin(i * 0.17) + 0.005 * Math.sin(i * 0.41 + 1) + 0.002 * Math.sin(i * 1.3)))); low.unshift(F(x, -0.014 - e * (0.02 + 0.007 * Math.sin(i * 0.15 + 2)))); }
        this.fill(top.concat(low), this.lin(F(0, 0.03), F(0, -0.035), [[0, M[500]], [0.45, M.lo], [1, M.deep]]));
        for (let i = 0; i < 90; i++) { const x = a + 0.03 + r() * (b - a - 0.06), y = -0.022 + r() * 0.036, s = 0.002 + r() * 0.005; this.fill(this.ellipse(F, x, y, s, s * 0.7, 12), this.A(M.deep, 0.7)); this.fill(this.ellipse(F, x + s * 0.15, y + s * 0.22, s * 0.78, s * 0.48, 12), r() > 0.55 ? M.hi : M[500]); }
    },

    // Рог: кость с кольцами, основание — в кровавом валике.
    fleshHorn(F, z, a, b, c, r, n) {
        const O = this.C.fridge;
        this.fleshTubeAt(F, z, this.fleshBow(a, b, c, n || 16, t => r * (1 - Math.pow(t, 1.15) * 0.97)), O.bone, { rings: 0.55, seg: 0.62, seed: Math.round(a[0] * 100) & 15 });
        const s = this.P(F(a[0], a[1])), e = this.P(F(a[0] + (b[0] - a[0]) * 0.4, a[1] + (b[1] - a[1]) * 0.4)), R = this.rz(r, z); this.fleshGlow(s.x, s.y, R * 1.15, R * 1.1, O.blood[500], 0.5);
        const t = Math.atan2(e.y - s.y, e.x - s.x), nx = -Math.sin(t), ny = Math.cos(t), p = [];
        for (let i = 0; i <= 8; i++) { const v = i / 4 - 1, k = (1 - v * v) * R * 0.35; p.push({ x: s.x + nx * v * R * 1.35 + Math.cos(t) * (-k + R * 0.2), y: s.y + ny * v * R * 1.35 + Math.sin(t) * (-k + R * 0.2), r: R * (0.42 + 0.08 * Math.sin(i * 2)) }); }
        this.fleshTube(p, O.cup, { wet: 0.8, rings: 0.8, seg: 1 });
    },
    // Малые шипы-краббы по скатам, как на готическом шпиле.
    fleshCrockets(G, F) {
        const { zp, cx } = G, B = this.C.fridge.bone, E = this.fleshBody(G).filter(p => p[1] > 2.0), n = E.length;
        E.forEach((p, i) => {
            if (i % 8 !== 4 || i > n - 2 || Math.abs(p[0] - cx) < 0.03) return;
            const s = p[0] < cx ? -1 : 1, a = E[i - 1], b = E[i + 1], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = ty / l, ny = -tx / l, h = 0.042 + 0.012 * Math.sin(i * 1.7);
            this.fleshTubeAt(F, zp, this.fleshBow([p[0] - nx * 0.014, p[1] - ny * 0.014], [p[0] + nx * h, p[1] + ny * h - 0.004], [p[0] + nx * h * 0.85 - s * 0.004, p[1] + ny * h + 0.03], 9, t => 0.0095 * (1 - t * 0.95)), B);
        });
    },
    // Рога на плечах и гребень на острие.
    fleshHorns(G, F) {
        const { Fr, zp, cx } = G;
        // Большой рог стоит на хребте портала: шире него заходил в проём, и живой
        // слой срезал его по вертикали.
        [[G.x0 - 0.028, -1], [G.x1 + 0.028, 1]].forEach(([x, s]) => {
            this.fleshHorn(F, zp, [x + s * -0.055, 2.115], [x - s * 0.005, 2.25], [x - s * -0.012, 2.36], 0.0165);
            this.fleshHorn(F, zp, [x, 2.0], [x + s * 0.062, 2.12], [x + s * 0.018, 2.3], 0.0205, 20);
        });
        this.fleshHorn(F, zp, [cx + 0.002, this.FLESH_TOP - 0.02], [cx + 0.012, this.FLESH_TOP + 0.04], [cx - 0.004, this.FLESH_TOP + 0.1], 0.0145);
    },

    // ================= СВЕТ (живой слой) =================
    // Железы наливаются по очереди сверху вниз: на тёмные отсеки — вуаль.
    fleshLight(lamp, open) {
        const G = this.fleshDim(), O = this.C.fridge, c = this.ctx, F = this.front(G.zp);
        this.fleshLive(G, open);
        const ys = [G.ya + 0.01, G.D.body.split].concat(this.R.SHELVES.map(s => s.y - 0.022)); ys.push(G.y0 - 0.01);
        if (lamp < 1) {
            c.save(); this.clipHoles([this.fleshHole(G)]);
            const n = ys.length - 1;
            for (let i = 0; i < n; i++) {
                const k = Math.max(0, Math.min(1, lamp * (n + 1) - i));
                if (k < 1) this.fill(this.quad(F, G.x0 - 0.02, ys[i + 1] - 0.002, G.x1 + 0.02, ys[i]), this.A(O.night, 0.84 * (1 - k)));
                if (k > 0 && k < 1) this.fill(this.quad(F, G.x0 - 0.02, ys[i + 1], G.x1 + 0.02, ys[i]), this.A(O.glow, 0.22 * Math.sin(k * Math.PI)));
            }
            c.restore();
        }
        const g = lamp * open;
        if (g > 0.02) this.soft(this.quad(this.top(0.002), G.x0, G.Fr.z0 - 0.5, G.x1 + 0.1, G.Fr.z0 - 0.1), this.A(O.glow, 0.2 * g), 24);
    }
});
