// ================= КУХНЯ: ХОЛОДИЛЬНИК =================
// Продолжение KitchenRoomPaint. Корпус и нутро — в выпечке (fridgePaint),
// двери — в живом слое (fridgeDoors): они открываются анимацией, а нутро за
// ними неподвижно. Перепекать весь кадр на каждый шаг двери — 20–100 мс на
// кадр; рисовать две двери — единицы миллисекунд.
//
// Ретро: скруглённый эмалевый корпус, хромовые ручки на стойках, магниты и
// детский рисунок. Петли слева: открытая дверь встаёт вдоль левой стены, и
// камера (она правее) видит её внутреннюю сторону с полками.
Object.assign(KitchenRoomPaint, {

    FRIDGE_T: 0.05,          // толщина двери; нутро начинается за ней
    FRIDGE_OPEN: 0.53,       // открыта до конца — 0.53·π ≈ 95°

    // ---------- КОРПУС И НУТРО (выпечка) ----------
    fridgePaint() {
        const R = this.R, Fr = R.FRIDGE, C = this.C, t = this.FRIDGE_T;
        const side = this.side(Fr.x1);
        this.soft(this.quad(this.front(Fr.z0 + 0.02), Fr.x0 - 0.04, 0, Fr.x0 + 0.06, Fr.h), this.A(C.shadow, 0.35), 20);
        // Бок к окну.
        this.fill(this.quad(side, Fr.z0 + t, 0.02, Fr.z1, Fr.h - 0.04), this.lin([Fr.x1, 0, Fr.z0], [Fr.x1, 0, Fr.z1], [[0, C.fridge.hi], [1, C.fridge.lo]]));
        this.ao(side, Fr.z0 + t, 0.02, Fr.z1, 0.25, 'b0', 0.25);
        this.edge(this.quad(side, Fr.z0 + t, 0.02, Fr.z1, Fr.h - 0.04), Fr.z0, 0.3);
        // Цоколь.
        this.fill(this.quad(this.front(Fr.z0 + 0.03), Fr.x0 + 0.04, 0, Fr.x1 - 0.04, 0.08), C.cab.gap);
        this.fridgeCavity();
    },

    // Нутро видно, только пока открыты двери, но печётся всегда: закрытые
    // двери живого слоя его просто накрывают.
    fridgeCavity() {
        const R = this.R, Fr = R.FRIDGE, S = R.SHELVES, C = this.C, w = Fr.wall, t = this.FRIDGE_T;
        const zf = Fr.z0 + t, ix0 = Fr.x0 + w, ix1 = Fr.x1 - w, iz1 = Fr.z1 - w;
        const inside = C.fridge.inside, dim = this.mix(C.fridge.inside, C.fridge.lo, 0.4);
        const cell = (y0, y1, frost) => {
            const wall = frost ? this.mix(inside, C.cool, 0.6) : inside;
            this.fill(this.quad(this.front(iz1), ix0, y0, ix1, y1), this.lin([0, y1, iz1], [0, y0, iz1], [[0, wall], [1, dim]]));
            this.fill(this.quad(this.side(ix0), zf, y0, iz1, y1), this.lin([ix0, 0, zf], [ix0, 0, iz1], [[0, this.mix(dim, C.fridge.deep, 0.25)], [1, wall]]));
            this.fill(this.quad(this.top(y0), ix0, zf, ix1, iz1), this.lin([0, y0, zf], [0, y0, iz1], [[0, dim], [1, wall]]));
            // Потолок отсека виден снизу, только если он выше глаза.
            if (R.CAM.y < y1) this.fill(this.quad(this.top(y1), ix0, zf, ix1, iz1), this.lin([0, y1, zf], [0, y1, iz1], [[0, dim], [1, wall]]));
            this.ao(this.front(iz1 - 0.001), ix0, y0, ix0 + 0.12, y1, 'a0', 0.18);
            this.ao(this.top(y0 + 0.001), ix0, iz1 - 0.1, ix1, iz1, 'b1', 0.18);
        };
        const lowTop = Fr.split - w, upBot = Fr.split + w, upTop = Fr.h - w;
        cell(0.1, lowTop, false);
        cell(upBot, upTop, true);

        // Ящики для овощей под нижней полкой — прозрачные, с ручкой-выемкой.
        const dz = zf + 0.03, dTop = S.spice - 0.03, mid = (ix0 + ix1) / 2;
        [[ix0 + 0.01, mid - 0.005], [mid + 0.005, ix1 - 0.01]].forEach(([a0, a1]) => {
            const F = this.front(dz);
            this.fill(this.quad(this.top(dTop), a0, dz, a1, iz1 - 0.02), this.A(C.fridge.shelf, 0.35));
            this.fill(this.rr(F, a0, 0.11, a1, dTop, 0.015, 3), this.lin(F(a0, dTop), F(a0, 0.11), [[0, this.A(C.fridge.shelf, 0.75)], [1, this.A(C.fridge.shelf, 0.45)]]));
            this.edge(this.rr(F, a0, 0.11, a1, dTop, 0.015, 3), dz, 0.25, 0.003);
            this.fill(this.rr(F, (a0 + a1) / 2 - 0.05, dTop - 0.05, (a0 + a1) / 2 + 0.05, dTop - 0.025, 0.01, 3), this.A(C.fridge.lo, 0.5));
        });

        // Стеклянные полки: верх — тонированное стекло, кромка — светлая
        // полоса. Линии полок совпадают с местами продуктов (KITCHEN_ROOM.SHELVES).
        const glass = (y, rack) => {
            const T = this.top(y), F = this.front(zf + 0.015);
            if (rack) {
                this.ctx.strokeStyle = this.A(C.fridge.lo, 0.8); this.ctx.lineWidth = this.lw(this.rz(0.004, zf));
                for (let x = ix0 + 0.03; x < ix1; x += 0.045) {
                    const A = this.P([x, y, zf + 0.015]), B = this.P([x, y, iz1]);
                    this.ctx.beginPath(); this.ctx.moveTo(A.x, A.y); this.ctx.lineTo(B.x, B.y); this.ctx.stroke();
                }
            } else {
                this.fill(this.quad(T, ix0, zf + 0.015, ix1, iz1), this.lin([0, y, zf], [0, y, iz1], [[0, this.A(C.fridge.shelf, 0.75)], [1, this.A(C.fridge.shelf, 0.35)]]));
            }
            this.fill(this.quad(F, ix0, y - 0.014, ix1, y), this.lin([0, y, zf], [0, y - 0.014, zf], [[0, C.frame.hi], [1, rack ? C.fridge.lo : C.fridge.shelf]]));
            this.edge(this.quad(F, ix0, y - 0.014, ix1, y), zf, 0.25, 0.003);
        };
        glass(S.spice, false); glass(S.veg, false); glass(S.meat, false); glass(S.freezer, true);

        // Свет внутри: лампочка под потолком нижнего отсека, холодно-белый.
        this.ctx.save();
        this.ctx.globalCompositeOperation = 'screen';
        const lp = [ix0 + 0.1, lowTop - 0.04, (zf + iz1) / 2];
        this.fill(this.quad(this.front(zf), ix0, 0.1, ix1, lowTop), this.rad(lp, this.rz(0.55, lp[2]), [[0, this.A(C.cool, 0.55)], [0.5, this.A(C.cool, 0.15)], [1, this.A(C.cool, 0)]]));
        this.ctx.restore();
        // Иней по краю морозилки.
        this.fill(this.quad(this.front(iz1 - 0.001), ix0, upTop - 0.05, ix1, upTop), this.A(C.frame.hi, 0.55));

        // Обод корпуса спереди: стойки, верх, перемычка между отсеками, низ.
        const F = this.front(zf), rim = (a0, b0, a1, b1) => this.fill(this.quad(F, a0, b0, a1, b1), this.lin(F(a0, b1), F(a0, b0), [[0, C.fridge.hi], [1, C.fridge[500]]]));
        rim(Fr.x0, 0.07, ix0, Fr.h); rim(ix1, 0.07, Fr.x1, Fr.h); rim(Fr.x0, upTop, Fr.x1, Fr.h);
        rim(Fr.x0, lowTop, Fr.x1, upBot); rim(Fr.x0, 0.07, Fr.x1, 0.1);
        this.edge(this.quad(F, ix0, 0.1, ix1, lowTop), zf, 0.35, 0.004);
        this.edge(this.quad(F, ix0, upBot, ix1, upTop), zf, 0.35, 0.004);
    },

    // ---------- ДВЕРИ (живой слой) ----------
    // open: 0 — закрыты, 1 — открыты. Дверь — плита толщиной FRIDGE_T,
    // вращается вокруг вертикали через передний левый угол корпуса. Рисуются
    // только грани, повёрнутые к камере, — как у коробок каркаса.
    fridgeDoors(open) {
        const R = this.R, Fr = R.FRIDGE, t = this.FRIDGE_T, C = this.C;
        const th = Math.max(0, Math.min(1, open)) * Math.PI * this.FRIDGE_OPEN;
        const dx = Math.cos(th), dz = -Math.sin(th), nx = Math.sin(th), nz = Math.cos(th);
        // Плоскость двери: a — та же x, что у закрытой двери (рисунок не
        // переписывается под поворот), b — высота.
        const Fo = (a, b) => [Fr.x0 + (a - Fr.x0) * dx, b, Fr.z0 + (a - Fr.x0) * dz];
        const Fi = (a, b) => { const p = Fo(a, b); return [p[0] + t * nx, b, p[2] + t * nz]; };
        Fo.out = [-nx, -nz];
        const cam = R.CAM, sees = (p, n) => (cam.x - p[0]) * n[0] + (cam.z - p[2]) * n[1] > 0;
        const sp = Fr.split;
        const doors = [{ b0: 0.07, b1: sp - 0.008, r: 0.06, low: true }, { b0: sp + 0.008, b1: Fr.h, r: 0.08, low: false }];
        // Открытая дверь бросает мягкую тень на пол.
        if (open > 0.05) {
            const fl = a => { const p = Fo(a, 0); return [p[0] + 0.03, 0.001, p[2]]; };
            this.soft([fl(Fr.x0), fl(Fr.x1), [Fo(Fr.x1, 0)[0] + 0.1, 0.001, Fo(Fr.x1, 0)[2] + 0.06], [Fr.x0 + 0.1, 0.001, Fr.z0 + 0.06]], this.A(C.shadow, 0.3 * open), 18);
        }
        doors.forEach(d => {
            const pe = Fo(Fr.x1, (d.b0 + d.b1) / 2);
            if (sees(pe, [dx, dz])) {
                const band = [Fo(Fr.x1, d.b0 + d.r * 0.5), Fo(Fr.x1, d.b1 - d.r * 0.5), Fi(Fr.x1, d.b1 - d.r * 0.5), Fi(Fr.x1, d.b0 + d.r * 0.5)];
                this.fill(band, this.lin(band[0], band[3], [[0, C.fridge.lo], [1, C.fridge.deep]]));
                this.edge(band, pe[2], 0.35, 0.004);
            }
            if (sees(Fo(Fr.x0, d.b0), Fo.out)) this.doorOuter(Fo, d);
            else this.doorInner(Fi, d, [nx, nz]);
        });
    },

    doorOuter(F, d) {
        const R = this.R, Fr = R.FRIDGE, C = this.C, S = PALETTE.kitchenScene.steel, sp = Fr.split;
        const out = F.out, z = F(Fr.x1, d.b0)[2];
        const shape = this.rr(F, Fr.x0, d.b0, Fr.x1, d.b1, d.r, 6);
        this.fill(shape, this.lin(F(Fr.x0, d.b0), F(Fr.x1, d.b0), [[0, C.fridge.lo], [0.18, C.fridge[500]], [0.7, C.fridge.hi], [0.9, C.fridge[500]], [1, C.fridge.deep]]));
        this.edge(shape, z, 0.4);
        // Мягкий вертикальный блик — глянец эмали.
        const hx = Fr.x0 + (Fr.x1 - Fr.x0) * 0.66;
        this.fill(this.quad(F, hx, d.b0 + 0.05, hx + 0.05, d.b1 - 0.05), this.A(C.fridge.hi, 0.6));
        this.grain(shape, 0.035);
        if (d.low) this.fill(this.quad(F, Fr.x0 + 0.03, d.b1 - 0.004, Fr.x1 - 0.03, d.b1), this.A(C.fridge.deep, 0.7));
        // Хромовая ручка на стойках — отнесена от двери наружу.
        const off = (p, m) => [p[0] + out[0] * m, p[1], p[2] + out[1] * m];
        const hb0 = d.low ? sp - 0.5 : sp + 0.1, hb1 = d.low ? sp - 0.1 : sp + 0.36, x = Fr.x1 - 0.06;
        const c = this.ctx, th = this.rz(0.022, z);
        const A = this.P(off(F(x, hb0), 0.035)), Z = this.P(off(F(x, hb1), 0.035));
        [hb0 + 0.02, hb1 - 0.02].forEach(bb => {
            const p = this.P(F(x, bb)), q = this.P(off(F(x, bb), 0.035));
            c.strokeStyle = S[500]; c.lineWidth = th * 0.7;
            c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke();
        });
        c.strokeStyle = this.A(C.shadow, 0.25); c.lineWidth = th * 1.1;
        c.beginPath(); c.moveTo(A.x + th * 0.8, A.y); c.lineTo(Z.x + th * 0.8, Z.y); c.stroke();
        c.strokeStyle = S[300]; c.lineWidth = th;
        c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(Z.x, Z.y); c.stroke();
        c.strokeStyle = S[100]; c.lineWidth = th * 0.35;
        c.beginPath(); c.moveTo(A.x + th * 0.15, A.y); c.lineTo(Z.x + th * 0.15, Z.y); c.stroke();
        const mag = (a, b, r, col) => {
            const q = this.P(F(a, b)), rr = this.rz(r, z);
            c.fillStyle = this.A(C.shadow, 0.3); c.beginPath(); c.arc(q.x + rr * 0.2, q.y + rr * 0.3, rr, 0, 7); c.fill();
            c.fillStyle = col; c.beginPath(); c.arc(q.x, q.y, rr, 0, 7); c.fill();
            c.fillStyle = this.A(C.frame.hi, 0.6); c.beginPath(); c.arc(q.x - rr * 0.3, q.y - rr * 0.3, rr * 0.35, 0, 7); c.fill();
        };
        if (!d.low) {
            // Эмблема-овал без букв и два магнита.
            const em = this.ellipse(F, (Fr.x0 + Fr.x1) / 2, Fr.h - 0.12, 0.06, 0.022, 20);
            this.fill(em, this.lin(F(Fr.x0, Fr.h - 0.1), F(Fr.x0, Fr.h - 0.14), [[0, S[100]], [1, S[500]]]));
            mag(Fr.x0 + 0.42, sp + 0.25, 0.018, C.cab[500]);
            mag(Fr.x0 + 0.36, sp + 0.42, 0.015, C.brass[500]);
            return;
        }
        // Детский рисунок под магнитом: солнце и червяк.
        const pa0 = Fr.x0 + 0.1, pb1 = sp - 0.12;
        const paper = [F(pa0, pb1 - 0.26), F(pa0 + 0.22, pb1 - 0.24), F(pa0 + 0.21, pb1 + 0.01), F(pa0 - 0.01, pb1)];
        this.soft(paper, this.A(C.shadow, 0.3), 5);
        this.fill(paper, C.frame.hi);
        const sun = this.P(F(pa0 + 0.07, pb1 - 0.06));
        c.fillStyle = C.brass.hi; c.beginPath(); c.arc(sun.x, sun.y, this.rz(0.025, z), 0, 7); c.fill();
        c.strokeStyle = PALETTE.flesh[500]; c.lineWidth = this.rz(0.012, z);
        c.beginPath();
        for (let i = 0; i <= 10; i++) { const q = this.P(F(pa0 + 0.03 + i * 0.016, pb1 - 0.19 + Math.sin(i * 0.9) * 0.02)); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
        c.stroke();
        mag(pa0 + 0.1, pb1 - 0.005, 0.016, PALETTE.kitchen.tomato[500]);
    },

    // Внутренняя сторона: уплотнитель по краю, пластиковая обшивка, полки-
    // бортики. Полки пустые нарочно: всё, что выглядит едой, игрок пытается
    // взять, а брать с двери нечего.
    doorInner(F, d, n) {
        const Fr = this.R.FRIDGE, C = this.C, z = F(Fr.x1, d.b0)[2];
        const shape = this.rr(F, Fr.x0, d.b0, Fr.x1, d.b1, d.r, 6);
        this.fill(shape, C.frame.lo);
        this.edge(shape, z, 0.4);
        const g = 0.025, liner = this.rr(F, Fr.x0 + g, d.b0 + g, Fr.x1 - g, d.b1 - g, d.r * 0.6, 5);
        this.fill(liner, this.lin(F(Fr.x0, d.b1), F(Fr.x0, d.b0), [[0, C.fridge.inside], [1, this.mix(C.fridge.inside, C.fridge.lo, 0.45)]]));
        const off = (p, m) => [p[0] + n[0] * m, p[1], p[2] + n[1] * m];
        const bins = d.low ? [d.b0 + 0.18, d.b0 + 0.5, d.b0 + 0.82] : [d.b0 + 0.18];
        const a0 = Fr.x0 + 0.05, a1 = Fr.x1 - 0.05, dep = 0.07, hgt = 0.09;
        bins.forEach(bb => {
            if (bb + hgt > d.b1 - 0.05) return;
            // верх бортика (видно сверху) и сам бортик, отнесённый от двери
            this.fill([F(a0, bb + hgt), F(a1, bb + hgt), off(F(a1, bb + hgt), dep), off(F(a0, bb + hgt), dep)], this.A(C.fridge.lo, 0.45));
            const lip = [off(F(a0, bb), dep), off(F(a1, bb), dep), off(F(a1, bb + hgt), dep), off(F(a0, bb + hgt), dep)];
            this.fill(lip, this.lin(lip[3], lip[0], [[0, this.A(C.frame.hi, 0.85)], [1, this.A(C.fridge.shelf, 0.65)]]));
            this.edge(lip, z, 0.3, 0.003);
        });
    }
});
