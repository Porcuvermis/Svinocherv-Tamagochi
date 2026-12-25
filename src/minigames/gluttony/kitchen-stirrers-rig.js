// ================= КУХНЯ: МЕХАНИЗМ И СТРОИТЕЛЬНЫЙ МИКСЕР =================
// Продолжение KitchenStirrers. План 35, п. 2.10.
Object.assign(KitchenStirrers, {
    brass() { const B = PALETTE.kitchenScene.knife.brass; return { spec: B.hi, hi: B[100], 500: B[500], lo: B.lo, deep: this.mix(B.lo, PALETTE.kitchenRoom.shadow, 0.4) }; },

    // Шестерня в нуле: n зубьев, спицы, ступица.
    gear(g, R, n, c, spokes) {
        const p = new Path2D(), t = R * 0.13;
        for (let i = 0; i < n; i++) { const a = i / n * 6.283, w = 6.283 / n; [[0.0, -1], [0.18, 1], [0.44, 1], [0.62, -1]].forEach(([u, s], j) => { const r = R + s * t * 0.5, x = Math.cos(a + u * w) * r, y = Math.sin(a + u * w) * r; p[i || j ? 'lineTo' : 'moveTo'](x, y); }); }
        p.closePath();
        for (let i = 0; i < spokes; i++) { const a = i / spokes * 6.283, w = 3.1416 / spokes * 0.62; p.moveTo(Math.cos(a - w) * R * 0.74, Math.sin(a - w) * R * 0.74); p.arc(0, 0, R * 0.74, a - w, a + w); p.arc(0, 0, R * 0.34, a + w * 0.6, a - w * 0.6, true); p.closePath(); }
        g.save(); g.translate(0.5, 0.9); g.fillStyle = c.deep; g.fill(p, 'evenodd'); g.restore();
        g.fillStyle = this.lin(g, -R, -R, R, R, [[0, c.spec], [0.3, c.hi], [0.55, c[500]], [1, c.lo]]); g.fill(p, 'evenodd');
        g.strokeStyle = this.A(c.deep, 0.8); g.lineWidth = 0.45; g.stroke(p);
        g.strokeStyle = this.A(c.spec, 0.8); g.lineWidth = 0.4; g.beginPath(); g.arc(0, 0, R * 0.8, 2.6, 5.2); g.stroke();
        g.fillStyle = this.rad(g, -R * 0.06, -R * 0.08, R * 0.26, [[0, c.spec], [0.5, c[500]], [1, c.lo]]); g.beginPath(); g.arc(0, 0, R * 0.22, 0, 7); g.fill();
        g.fillStyle = c.deep; g.beginPath(); g.arc(0, 0, R * 0.07, 0, 7); g.fill();
    },

    // ================= 6. МЕХАНИЗМ НА БОРТУ =================
    // Перекладина на струбцинах, большая шестерня с рукоятью, малая — в
    // зацеплении, вниз уходит вал с двумя лопастями. Ноль — середина
    // горловины. Крутит игрок: палец водит — рукоять идёт, отпустил —
    // маховик докручивает сам.
    crank: {
        id: 'crank', rig: true, box: { x: -58, y: -52, w: 116, h: 74 }, men: 1.7, sub: 0, len: 50,
        big: { x: 0, y: -27, r: 15, n: 22 }, small: { x: -21.6, y: -34.4, r: 6.6, n: 10 }, arm: 17,
        draw(g) {
            const St = PALETTE.kitchenScene.steel, Cr = { spec: St.spec, hi: St[100], 500: St[500], lo: St[900], deep: St[900] }, B = this.brass(), sh = PALETTE.kitchenRoom.shadow;
            const fill = (d, c, x, y, w, h) => { const p = new Path2D(d); this.edge(g, p, 1.3); g.fillStyle = h ? this.lin(g, 0, y, 0, y + h, [[0, c.hi], [0.2, c.spec], [0.45, c[500]], [0.85, c.lo], [1, c.deep]]) : this.round(g, w, c, x); g.fill(p); return p; };
            // Стойка за перекладиной.
            fill('M-6 -30 L6 -30 L7.4 0 L-7.4 0 Z', Cr, 0, 0, 7.4);
            fill('M-24.6 -36 L-18 -36 L-4 -8 L-8 -4 Z', Cr, 0, -36, 0, 34);
            // Перекладина: плоская стальная балка с рёбрами.
            fill('M-52 -3.4 L52 -3.4 L52 3.8 L-52 3.8 Z', Cr, 0, -3.4, 0, 7.2);
            g.fillStyle = this.A(sh, 0.35); g.fillRect(-50, -0.2, 100, 0.8);
            for (let i = -4; i <= 4; i++) if (i) { g.fillStyle = St[900]; g.beginPath(); g.ellipse(i * 10.4, 0.2, 2, 1.3, 0, 0, 7); g.fill(); g.strokeStyle = St.spec; g.lineWidth = 0.4; g.beginPath(); g.ellipse(i * 10.4, 0.2, 2, 1.3, 0, 0.2, 2.9); g.stroke(); }
            // Струбцины с барашками.
            [-1, 1].forEach(s => {
                fill(`M${s * 44} -5.6 L${s * 55} -5.6 L${s * 55} 14 L${s * 51} 14 L${s * 51} 5.6 L${s * 44} 5.6 Z`, B, 0, -5.6, 0, 20);
                fill(`M${s * 51.6} 9 h${s * 5} v3.2 h${s * -5} Z`, Cr, 0, 9, 0, 3.2);
                g.fillStyle = B[500]; g.beginPath(); g.ellipse(s * 57, 7.6, 1.6, 3, s * 0.5, 0, 7); g.ellipse(s * 57, 13.4, 1.6, 3, -s * 0.5, 0, 7); g.fill();
                g.fillStyle = B.spec; g.beginPath(); g.arc(s * 48, -2.4, 1.1, 0, 7); g.fill();
            });
            // Втулка вала.
            fill('M-6.6 -6.6 h13.2 v12.6 a6.6 2.4 0 0 1 -13.2 0 Z', B, 0, 0, 6.6);
        },
        parts(T) {
            const b = T.big, s = T.small, q = { x: -b.r - 3, y: -b.r - 3, w: 2 * b.r + 6, h: 2 * b.r + 6 }, z = { x: -s.r - 2, y: -s.r - 2, w: 2 * s.r + 4, h: 2 * s.r + 4 }, a = { x: -5, y: -6, w: T.arm + 14, h: 12 }, B = this.brass(), F = this.C().flame, St = PALETTE.kitchenScene.steel;
            return `<g transform="translate(${s.x} ${s.y})"><g id="kt-rig-g1">${this.image('gear-s', z, g => this.gear(g, s.r, s.n, { spec: St.spec, hi: St[100], 500: St[500], lo: St[700], deep: St[900] }, 0))}</g></g>
                <g transform="translate(${b.x} ${b.y})"><g id="kt-rig-g0">${this.image('gear-b', q, g => this.gear(g, b.r, b.n, B, 5))}</g>
                <g id="kt-rig-arm">${this.image('gear-arm', a, g => {
                    // Кривошип: рычаг и красная ручка-грибок к нам.
                    const p = new Path2D(`M-3 -3 A3.6 3.6 0 1 0 -3 3 L${T.arm} 2.2 A2.4 2.4 0 0 0 ${T.arm} -2.2 Z`); this.edge(g, p, 1.2);
                    g.fillStyle = this.lin(g, 0, -3.4, 0, 3.4, [[0, St.spec], [0.4, St[300]], [1, St[900]]]); g.fill(p);
                    g.fillStyle = this.A(PALETTE.kitchenRoom.shadow, 0.5); g.beginPath(); g.arc(T.arm + 0.6, 1, 5, 0, 7); g.fill();
                    g.fillStyle = this.rad(g, T.arm - 1.5, -1.6, 6.4, [[0, F.spec], [0.3, F.hi], [0.65, F[500]], [1, F.lo]]); g.beginPath(); g.arc(T.arm, 0, 4.7, 0, 7); g.fill();
                })}</g></g>`;
        },
        // Лопасти в супе: две пластины ходят по кругу, вал — от втулки вниз.
        blade: { x: -5, y: -13, w: 10, h: 16 },
        blades(T) {
            const St = PALETTE.kitchenScene.steel;
            return [0, 1].map(i => `<g id="kt-rig-b${i}"><g clip-path="url(#kt-spoon-cut)">${this.image('blade', T.blade, g => {
                const p = new Path2D('M-3.6 3 L-3.6 -9 C-3.6 -12 3.6 -12 3.6 -9 L3.6 3 Z'); this.edge(g, p, 1);
                g.fillStyle = this.lin(g, -3.6, 0, 3.6, 0, [[0, St[900]], [0.3, St[100]], [0.45, St.spec], [0.7, St[500]], [1, St[900]]]); g.fill(p);
                g.fillStyle = St[900]; g.beginPath(); g.ellipse(0, -6.4, 1.3, 1.6, 0, 0, 7); g.fill();
            })}</g><ellipse rx="4.4" ry="1.1" fill="${St.spec}" opacity="0.3"/></g>`).join('');
        }
    },

    // ================= 8. СТРОИТЕЛЬНЫЙ МИКСЕР =================
    // Тем самым, которым мешают бетон: жёлтый мотор, две рукояти, вал в
    // засохшем цементе и винтовой венчик с кольцом. В золотой кастрюле с
    // самоцветами — это и есть шутка (игрок, 25.12.2026).
    beton: {
        id: 'beton', box: { x: -46, y: -146, w: 92, h: 116 }, len: 146, men: 2.2, sub: 27, FR: 8, paddle: { x: -18, y: -42, w: 36, h: 46 },
        draw(g) {
            const D = this.C().drill, St = PALETTE.kitchenScene.steel, R = { spec: D.rubHi, hi: D.rubHi, 500: D.rub, lo: D.rubLo, deep: D.rubLo }, Y = { spec: D.spec, hi: D.hi, 500: D[500], lo: D.lo, deep: D.deep }, Cr = { spec: St.spec, hi: St[100], 500: St[500], lo: St[900] }, r = KitchenRoomPaint.rng(8);
            // Вал: сталь, на ней присохший цемент.
            const S = new Path2D('M-1.9 -34 L-1.9 -88 L1.9 -88 L1.9 -34 Z'); this.edge(g, S, 1.2); g.fillStyle = this.round(g, 1.9, Cr); g.fill(S);
            for (let i = 0; i < 26; i++) { const y = -34 - Math.pow(r(), 1.6) * 44, w = 0.7 + r() * 1.9; g.fillStyle = r() < 0.6 ? D.cement : D.cementLo; g.beginPath(); g.ellipse((r() - 0.5) * 3.4, y, w, w * (0.7 + r() * 0.8), 0, 0, 7); g.fill(); }
            // Рукояти: рама с резиновыми хватами.
            [-1, 1].forEach(s => {
                const L = new Path2D(`M${s * 11} -103 C${s * 22} -101 ${s * 30} -101 ${s * 35} -106 C${s * 41} -112 ${s * 41} -124 ${s * 34} -129 C${s * 28} -133 ${s * 18} -132 ${s * 10} -130`);
                [[8.6, D.rubLo], [7, D.rub], [2.4, D.rubHi]].forEach(([w, c], i) => { g.strokeStyle = c; g.lineWidth = w; g.save(); if (i > 1) g.translate(-0.8, -1.6); g.stroke(L); g.restore(); });
                const G = new Path2D(`M${s * 36.6} -108 C${s * 39.6} -113 ${s * 39.6} -122 ${s * 36} -127`);
                g.strokeStyle = D.rubLo; g.lineWidth = 11; g.stroke(G); g.strokeStyle = D.rub; g.lineWidth = 9.4; g.stroke(G);
                for (let i = 0; i < 6; i++) { const u = i / 5, y = -108.6 - u * 17.6, x = s * (36.8 + Math.sin(u * 3.14) * 2.2); g.strokeStyle = D.rubHi; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - 4.2, y); g.lineTo(x + 4.2, y - s * 0.6); g.stroke(); }
            });
            // Курок.
            g.fillStyle = this.C().nos.cap; g.fill(new Path2D('M27.6 -127 L32.6 -124 L31 -113 L27.4 -114 Z')); g.fillStyle = this.A(St.spec, 0.6); g.fill(new Path2D('M28.4 -125.6 L30 -124.6 L29 -115 L28 -115 Z'));
            // Редуктор и патрон.
            const N = new Path2D('M-4.4 -84 L4.4 -84 L4.4 -78 L3 -74 L-3 -74 L-4.4 -78 Z'), E = new Path2D('M-7 -84 L-9.4 -96 L9.4 -96 L7 -84 Z'); this.edge(g, N, 1.2); g.fillStyle = this.round(g, 4.4, Cr); g.fill(N); this.edge(g, E, 1.3); g.fillStyle = this.round(g, 9.4, { spec: St[300], hi: St[500], 500: St[700], lo: St[900] }); g.fill(E);
            // Мотор.
            const B = new Path2D('M-13 -96 C-15.6 -104 -15.6 -124 -12.6 -134 L12.6 -134 C15.6 -124 15.6 -104 13 -96 Z'); this.edge(g, B, 1.6); g.fillStyle = this.round(g, 15.4, Y); g.fill(B);
            g.save(); g.clip(B);
            // Полосы «осторожно» и вентиляция.
            g.fillStyle = D.rub; g.fillRect(-17, -104.6, 34, 5.8); g.fillStyle = D.hi; for (let i = -5; i < 6; i++) g.fill(new Path2D(`M${i * 6.4} -98.6 l3 0 l3.6 -6.2 l-3 0 Z`));
            g.fillStyle = this.round(g, 15.4, { spec: this.A(D.spec, 0.4), hi: this.A(D.spec, 0), 500: this.A(D.deep, 0), lo: this.A(D.deep, 0.5), deep: this.A(D.deep, 0.75) }); g.fillRect(-17, -105, 34, 7);
            for (let i = 0; i < 5; i++) { const y = -125 + i * 3.4; g.strokeStyle = D.deep; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, y); g.quadraticCurveTo(0, y + 1.2, 7, y); g.stroke(); g.strokeStyle = D.hi; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-6, y + 1.1); g.quadraticCurveTo(0, y + 2.3, 7, y + 1.1); g.stroke(); }
            for (let i = 0; i < 22; i++) { g.fillStyle = this.A(r() < 0.7 ? D.cement : D.cementLo, 0.85); g.beginPath(); g.ellipse((r() - 0.5) * 30, -97 - Math.pow(r(), 2) * 34, 0.4 + r() * 1.3, 0.4 + r(), 0, 0, 7); g.fill(); }
            g.restore();
            // Крышка мотора и хвост кабеля.
            const T = new Path2D('M-12.6 -134 C-12 -141 -8 -143.4 0 -143.4 C8 -143.4 12 -141 12.6 -134 Z'); this.edge(g, T, 1.4); g.fillStyle = this.round(g, 12.6, R); g.fill(T);
            for (let i = -2; i <= 2; i++) { g.strokeStyle = D.rubLo; g.lineWidth = 1.2; g.beginPath(); g.moveTo(i * 4.2, -135.4); g.lineTo(i * 3.5, -141); g.stroke(); }
        },
        // Венчик в повороте f из FR: кольцо внизу и две винтовые лопасти.
        blade(g, f, FR, blur) {
            const D = this.C().drill, St = PALETTE.kitchenScene.steel, H = 31, turn = a => {
                const seg = [];
                [0, Math.PI].forEach(o => { for (let i = 0; i < 16; i++) { const at = t => { const w = 13.4 * Math.sin(Math.PI * (0.2 + 0.62 * (1 - t))), b = a + o + t * 3.5; return { x: w * Math.sin(b), z: Math.cos(b), y: -3 - t * (H - 3) - Math.cos(b) * w * 0.2 }; }, p = at(i / 16), q = at((i + 1.06) / 16); seg.push({ p, q, z: (p.z + q.z) / 2 }); } });
                seg.sort((x, y) => x.z - y.z);
                const draw = s => { g.fillStyle = s.z > 0 ? this.mix(St[300], St.spec, s.z * 0.7) : this.mix(St[700], St[900], -s.z); g.beginPath(); g.moveTo(s.p.x, s.p.y - 2.7); g.lineTo(s.q.x, s.q.y - 2.7); g.lineTo(s.q.x, s.q.y + 2.7); g.lineTo(s.p.x, s.p.y + 2.7); g.closePath(); g.fill(); g.strokeStyle = this.A(St[900], 0.8); g.lineWidth = 0.4; g.beginPath(); g.moveTo(s.p.x, s.p.y + 2.7); g.lineTo(s.q.x, s.q.y + 2.7); g.stroke(); };
                seg.filter(s => s.z < 0).forEach(draw);
                g.fillStyle = this.round(g, 2, { spec: St.spec, hi: St[100], 500: St[500], lo: St[900] }); g.fillRect(-2, -H - 9, 4, H + 6);
                g.fillStyle = D.cement; [[-0.8, -36, 2.4], [1, -31, 2], [-0.6, -24, 1.8]].forEach(q => { g.beginPath(); g.ellipse(q[0], q[1], q[2], q[2] * 0.8, 0, 0, 7); g.fill(); });
                seg.filter(s => s.z >= 0).forEach(draw);
            };
            const ring = (c, w, a, b) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(0, -3.4, 14, 3.4, 0, a, b); g.stroke(); };
            ring(St[900], 3, Math.PI, 6.29);
            if (blur) { g.globalAlpha = 0.3; for (let i = 0; i < 5; i++) turn(i * 0.628); g.globalAlpha = 1; } else turn(f / FR * Math.PI);
            ring(St[900], 3.6, -0.05, Math.PI + 0.05); ring(St[300], 2.2, 0, Math.PI); ring(St.spec, 0.7, 1.4, 2.7);
            for (let i = 0; i < 5; i++) { g.fillStyle = D.cement; const a = 0.4 + i * 0.6; g.beginPath(); g.ellipse(Math.cos(a) * 14, -3.4 + Math.sin(a) * 3.4, 1.6, 1.1, 0, 0, 7); g.fill(); }
        },
        frame(f) { const T = KitchenStirrers.beton; return this.image('beton-' + f, T.paddle, g => T.blade.call(this, g, f, T.FR, f === 'blur')); },
        under(T) { return `<g id="kt-rig-pad">${T.frame.call(this, 0)}</g>`; }
    }
});
