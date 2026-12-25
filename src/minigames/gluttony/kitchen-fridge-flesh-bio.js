// ================= КУХНЯ: БИОМЕХАНИКА ХОЛОДИЛЬНИКА ИЗ ПЛОТИ =================
// Просьба игрока: «биологическое, но механизм — холодильник, выращенный из
// мяса». Приём жанра: узел узнаётся как деталь машины (шланг, поршень,
// хомут, решётка), а сделан из кости и хряща. Отсюда три правила:
//   * у детали есть работа: шланги гонят холод от сердца ко льду, поршни
//     держат лёд, решётка держит продукты. Деталь без работы — украшение,
//     её не ставить;
//   * ритм: одинаковые кольца и рёбра через равные промежутки. Мясо
//     неровное, механизм ровный — на этой разнице всё и держится;
//   * цвет почти один — кость и тёмный хрящ. Красное остаётся мясу.
//
// Продолжение KitchenRoomPaint; кисть мяса — kitchen-fridge-flesh.js.
Object.assign(KitchenRoomPaint, {
    // Кольца поперёк линии. L — [{x, y, r, tx, ty}], bow — выгиб кольца вдоль
    // шланга, th — толщина (в долях радиуса). Все кольца одного тона — одним
    // контуром: заливок столько, сколько тонов, а не сколько колец.
    bioRings(L, col, th, grow, bow) {
        const c = this.ctx, big = L.reduce((m, q) => Math.max(m, q.r), 0) * this.k, n = big > 14 ? 7 : big > 6 ? 5 : 3, T = this.tones(col, n);
        const pass = (mid, half, w, lift, style) => {
            c.beginPath();
            L.forEach(q => {
                const nx = -q.ty, ny = q.tx, d = nx * 0.5 - ny * 0.866, R = q.r * grow, a = mid * d - half, b = mid * d + half, up = [], dn = [];
                for (let i = 0; i <= 8; i++) {
                    const v = Math.max(-1, Math.min(1, a + (b - a) * i / 8)), u = i / 4 - 1, e = (1 - v * v) * bow * q.r, h = w * q.r * 0.5 * Math.sqrt(Math.max(0.02, 1 - u * u * 0.85)), m = lift * q.r;
                    up.push(q.x + nx * v * R + q.tx * (e + h + m), q.y + ny * v * R + q.ty * (e + h + m)); dn.unshift(q.x + nx * v * R + q.tx * (e - h + m), q.y + ny * v * R + q.ty * (e - h + m));
                }
                for (let i = 0; i < up.length; i += 2) if (i) c.lineTo(up[i], up[i + 1]); else c.moveTo(up[0], up[1]);
                for (let i = 0; i < dn.length; i += 2) c.lineTo(dn[i], dn[i + 1]);
                c.closePath();
            });
            c.fillStyle = style; c.fill();
        };
        pass(0, 1, th * 1.18, 0, T.edge);
        for (let j = 0; j < n; j++) { const f = j / (n - 1); pass(0.62 * f, 1 - 0.8 * f, th * (1 - 0.5 * f), 0, T[n][j]); }
    },
    // Точки через равный шаг по длине линии; шаг — в радиусах.
    bioWalk(p, step, from) {
        const out = []; let left = from || 0;
        for (let i = 1; i < p.length; i++) {
            const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); if (!l) continue;
            let t = left;
            while (t < l) { const u = t / l, r = a.r + (b.r - a.r) * u; out.push({ x: a.x + dx * u, y: a.y + dy * u, r, tx: dx / l, ty: dy / l }); t += Math.max(0.35, step * r); }
            left = t - l;
        }
        return out;
    },
    // Гофрошланг: тёмный сердечник и ровные кольца хряща.
    // o: cast — тень, step — шаг колец, th — толщина кольца.
    bioHose(p, col, o) {
        const q = o || {}, D = { hi: col.lo, 500: this.mix(col.lo, col.deep, 0.5), lo: col.deep, deep: col.deep }, s = q.step || 0.72;
        this.fleshTube(p.map(e => ({ x: e.x, y: e.y, r: e.r * 0.86 })), D, { cast: q.cast == null ? 0.45 : q.cast, n: 4 });
        this.bioRings(this.bioWalk(p, s, p[0].r * 0.3), col, q.th || s * 0.74, 1, 0.3);
    },
    bioHoseAt(F, z, pts, col, o) { this.bioHose(this.fleshPts(F, z, this.fleshLine(pts, 7)), col, o); },
    // Хомуты на линии в долях её длины.
    bioClamp(p, at, col, grow) {
        const W = this.bioWalk(p, 0.25); this.bioRings(at.map(t => W[Math.round((W.length - 1) * t)]).filter(Boolean), col, 0.8, grow || 1.32, 0.22);
    },
    // Шарнир: костяной шар в тёмной лунке.
    bioBall(x, y, r, col) {
        const c = this.ctx, B = col || this.C.fridge.bone;
        this.fleshGlow(x - r * 0.1, y + r * 0.25, r * 1.7, r * 1.7, this.C.fridge.night, 0.75);
        const g = c.createRadialGradient(x + r * 0.35, y - r * 0.45, r * 0.08, x, y, r);
        g.addColorStop(0, B.hi); g.addColorStop(0.45, B[500]); g.addColorStop(0.85, B.lo); g.addColorStop(1, B.deep);
        c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = g; c.fill();
    },
    // Поршень: цилиндр из кости, шток тоньше, хомуты на стыке; a → b, м.
    bioPiston(F, z, a, b, r, o) {
        const q = o || {}, B = q.col || this.C.fridge.bone, H = this.C.fridge.husk, m = q.mid || 0.55, at = (t, w) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, w], L = (s, e, w) => this.fleshPts(F, z, [0, 0.34, 0.67, 1].map(u => at(s + (e - s) * u, w)));
        const rod = L(m - 0.06, 1, r * 0.5); this.fleshTube(rod, B, { cast: 0.5, wet: 0.7 });
        if (q.foot) this.bioClamp(rod, [0.84, 0.95], B, 1.7);
        const cyl = L(0, m, r); this.fleshTube(cyl, H, { cast: 0.55, wet: 0.4 });
        this.bioClamp(cyl, [0.08, 0.5, 0.97], B, 1.22);
        const e = this.P(F(a[0], a[1])); this.bioBall(e.x, e.y, this.rz(r * 1.25, z), B);
    }
});
