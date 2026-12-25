// ================= КУХНЯ: БЕНЗОПИЛА — СТУПЕНЬ 8 =================
// Продолжение KitchenKnifePaint. Последняя ступень: единицы и ось те же
// (ноль — где шина входит в корпус), но её не ведут, а держат, и она разносит
// кухню (gluttony-saw.js). Рисунок в трёх частях:
//   корпус с шиной — неподвижная картинка;
//   цепь — живые пути по контуру шины (#kt-saw-teeth, #kt-saw-links): на
//          ходу игра двигает их, холст не перерисовывается;
//   ручка стартера — отдельная картинка: при заводе её дёргает.
// На разгроме те же части печёт в кадры KitchenWreckPaint.sawFrames.
Object.assign(KitchenKnifePaint, {
    SAW: {
        // Контур, по которому бежит цепь: от корпуса по верху к носу и назад.
        track: 'M-8 -13.5 H-134 A13.5 13.5 0 0 0 -134 13.5 H-8',
        pitch: 10.6, gap: 21.2,          // шаг звена и зуба
        cord: { x: 52, y: -4 },          // откуда выходит шнур
        gripBox: { x: -17, y: -13, w: 34, h: 26 },
        muzzle: { x: 14, y: 26 }         // глушитель: отсюда дым
    },

    saw: {
        box: { x: -160, y: -66, w: 292, h: 118 }, edge: 17, dx: -34, low: 20, saw: true, punch: 0, shine: 0,
        blade: 'M4 -10 H-134 A10 10 0 0 0 -134 10 H4 Z',
        draw(g) {
            const S = KitchenKnifePaint.saw, k = this.C(), O = k.saw, sh = PALETTE.kitchenRoom.shadow, Ch = this.chrome();
            const tube = (d, w, hi) => { this.line(g, d, sh, w + 1.6, 0.75); this.line(g, d, O.dark, w); g.save(); g.translate(-w * 0.12, -w * 0.18); this.line(g, d, hi || O.darkHi, w * 0.28, 0.85); g.restore(); };
            // Дальняя дуга передней ручки — за корпусом.
            tube('M16 -28 C10 -46 16 -58 30 -58 H56 C68 -58 72 -48 70 -30', 9);
            // Щиток перед рукой.
            const guard = 'M0 -30 C-6 -44 -4 -58 6 -64 L14 -62 C8 -52 8 -42 12 -30 Z';
            g.fillStyle = this.lin(g, -6, 0, 14, 0, [[0, O.darkHi], [0.4, O.dark], [1, O.black]]); g.fill(new Path2D(guard));
            this.line(g, 'M1 -32 C-4 -45 -2 -57 6.500 -62.5', k.bladeHi, 0.9, 0.5); this.rim(g, guard, 0.9, 0.7);
            // Задняя ручка — скоба с курком.
            const loop = 'M88 -26 C112 -30 126 -22 127 -6 C128 14 122 30 104 32 L84 31 L84 21 L102 21 C112 20 115 10 114 -2 C113 -13 106 -16 90 -14 Z';
            g.fillStyle = this.lin(g, 0, -28, 0, 32, [[0, O.darkHi], [0.18, O.dark], [0.8, O.black], [1, O.dark]]); g.fill(new Path2D(loop));
            this.line(g, 'M92 -24.5 C112 -27.5 123 -20 124.5 -5', k.bladeHi, 1.2, 0.45); this.rim(g, loop, 0.9, 0.75);
            const trig = 'M98 -13 C104 -10 105 -4 101 1 L97 -1 C99 -5 98 -9 94 -12 Z';
            g.fillStyle = O.red; g.fill(new Path2D(trig)); this.rim(g, trig, 0.8, 0.7);

            // Шина: сталь, жёлоб, отверстия. Цепь ляжет поверх живым путём.
            this.steel(g, S.blade, { x0: -146, x1: 4, y0: -10, y1: 10 }, { hair: 60, flash: { x: -80, w: 18, a: 0.7 } });
            this.inside(g, S.blade, () => {
                const stripe = new Path2D('M4 -4 H-104 L-112 4 H4 Z');
                g.fillStyle = this.A(O[500], 0.92); g.fill(stripe);
                g.fillStyle = this.A(O.lo, 0.35); g.fill(new Path2D('M4 1 H-109 L-112 4 H4 Z'));
            });
            [-122, -134].forEach((x, i) => { g.fillStyle = this.A(sh, 0.8); g.beginPath(); g.arc(x, 0, i ? 3.6 : 1.8, 0, 7); g.fill(); this.line(g, `M${x - 2.5} ${i ? 3 : 1.6} A3.6 3.6 0 0 0 ${x + 2.5} ${i ? 3 : 1.6}`, k.bladeHi, 0.7, 0.8); });
            this.rim(g, S.blade, 0.8, 0.6);

            // Глушитель: стальная коробка с прорезями, закопчён.
            const muf = 'M4 20 H26 V38 Q26 41 23 41 H9 Q4 41 4 36 Z';
            g.fillStyle = this.lin(g, 0, 20, 0, 41, [[0, Ch[500]], [0.3, Ch.hi], [0.7, Ch[500]], [1, Ch.lo]]); g.fill(new Path2D(muf));
            this.line(g, 'M9 27 H21 M9 31 H21 M9 35 H21', sh, 1.6, 0.8); this.rim(g, muf, 0.9, 0.7);

            // Корпус: рыжий пластик литьём.
            const body = 'M-4 -20 C2 -32 14 -36 30 -36 H66 C82 -36 92 -30 94 -20 L96 18 C96 30 88 35 76 35 H26 C10 35 -4 31 -5 18 Z';
            g.fillStyle = this.lin(g, 0, -36, 0, 35, [[0, O[500]], [0.14, O.hi], [0.42, O[500]], [0.8, O.lo], [1, O[500]]]); g.fill(new Path2D(body));
            this.inside(g, body, () => {
                g.fillStyle = this.rad(g, 88, 30, 40, [[0, this.A(O.lo, 0.75)], [1, this.A(O.lo, 0)]]); g.fillRect(40, -10, 60, 50);
                // Глянец: длинный мазок вдоль верхней кромки.
                g.fillStyle = this.lin(g, 4, 0, 90, 0, [[0, this.A(k.bladeHi, 0)], [0.25, this.A(k.bladeHi, 0.95)], [0.7, this.A(k.bladeHi, 0.6)], [1, this.A(k.bladeHi, 0)]]);
                g.fill(new Path2D('M4 -24 C14 -32.5 30 -33 66 -33 C78 -33 86 -29 90 -23 C80 -28.5 70 -29 56 -29 C34 -29 16 -28 4 -24 Z'));
            });
            // Кремовая крышка сверху — линия разъёма корпуса, винты.
            const lid = 'M28 -36 H66 C78 -36 86 -32 89 -25 L64 -21 H30 Q22 -27 28 -36 Z';
            g.fillStyle = this.lin(g, 0, -36, 0, -20, [[0, k.bladeHi], [0.5, O.cream], [1, this.mix(O.cream, O.lo, 0.35)]]); g.fill(new Path2D(lid)); this.rim(g, lid, 0.8, 0.6);
            // Кожух цепи у шины: чёрный, с двумя гайками.
            const cover = 'M-8 -17 L16 -21 Q22 -21 22 -14 V14 Q22 20 16 20 L-8 18 Q-12 0 -8 -17 Z';
            g.fillStyle = this.lin(g, 0, -21, 0, 20, [[0, O.dark], [0.16, O.darkHi], [0.45, O.dark], [1, O.black]]); g.fill(new Path2D(cover));
            this.line(g, 'M-7 -15.5 L16 -19.4 Q20.4 -19.4 20.4 -14', k.bladeHi, 0.9, 0.5); this.rim(g, cover, 0.9, 0.75);
            [[7, -8], [7, 8]].forEach(([x, y]) => {
                const h = new Path2D([...Array(6)].map((_, i) => { const a = i * Math.PI / 3 + 0.3; return (i ? 'L' : 'M') + (x + Math.cos(a) * 4.6).toFixed(2) + ' ' + (y + Math.sin(a) * 4.6).toFixed(2); }).join(' ') + 'Z');
                g.fillStyle = this.lin(g, x - 4, y - 4, x + 4, y + 4, [[0, Ch.hi], [0.6, Ch[500]], [1, Ch.lo]]); g.fill(h); this.rim(g, h, 0.7, 0.7);
                g.fillStyle = this.A(sh, 0.7); g.beginPath(); g.arc(x, y, 1.7, 0, 7); g.fill();
            });
            // Стартер: круг с лопастями-прорезями; из середины — шнур.
            const c = KitchenKnifePaint.SAW.cord;
            g.fillStyle = this.rad(g, c.x, c.y + 2, 24, [[0, O[500]], [0.8, O.lo], [1, O.lo]], -6, -8); g.beginPath(); g.arc(c.x, c.y + 2, 23, 0, 7); g.fill();
            this.line(g, `M${c.x - 22} ${c.y + 2} A22 22 0 0 1 ${c.x + 15} ${c.y - 14}`, O.hi, 1.4, 0.95);
            for (let i = 0; i < 10; i++) {
                const a = i * Math.PI / 5; g.save(); g.translate(c.x, c.y + 2); g.rotate(a);
                g.fillStyle = this.A(O.black, 0.88); g.fill(new Path2D('M11 -1.5 Q15.5 -4.5 20 -3 Q20.6 0 19.6 2.6 Q15 0.6 11 2 Z')); g.restore();
            }
            this.line(g, `M${c.x - 23} ${c.y + 2} a23 23 0 1 0 46 0 a23 23 0 1 0 -46 0`, sh, 0.9, 0.6);
            // Крышка бака, грязь по низу, винты.
            this.rivet(g, 82, 22, 6.5, { hi: O.darkHi, 500: O.dark, lo: O.black }); this.line(g, 'M78.5 22 H85.5', O.darkHi, 1.4);
            [[30, 28], [66, 29], [86, -14]].forEach(([x, y]) => this.rivet(g, x, y, 2, Ch));
            this.rim(g, body, 1, 0.65);
        }
    },

    // Из чего нарисована цепь, снизу вверх: [имя, путь, заливка, обводка,
    // толщина, пунктир]. Один список и для живой цепи, и для витрины.
    chainParts() {
        const s = this.SAW, k = this.C(), p = s.pitch, sh = PALETTE.kitchenRoom.shadow;
        return [
            ['teeth', this.sawTeeth(0), k.blade, sh, 1],
            ['belt', s.track, null, sh, 8.4],
            ['body', s.track, null, k.saw.chain, 6.4],
            ['links', s.track, null, k.bladeMid, 4.2, [p * 0.62, p * 0.38]],
            ['shine', 'M-8 -14.6 H-133', null, this.mix(k.bladeHi, k.saw.chain, 0.4), 0.8]
        ];
    },
    // Живая: id — приставка, по ней игра находит зубья и звенья.
    sawChain(id) {
        return `<g fill="none" stroke-linejoin="round">${this.chainParts().map(([n, d, fill, stroke, w, dash]) =>
            `<path id="${id}-${n}" d="${d}" stroke="${stroke}" stroke-width="${w}"${fill ? ` fill="${fill}"` : ''}${dash ? ` stroke-dasharray="${dash.join(' ')}"` : ''}/>`).join('')}</g>`;
    },
    // На витрину — пила целиком одной картинкой: прыжок в короб курьера
    // копирует с карточки именно картинку (KitchenShop.thumb).
    sawWhole(i) {
        const c = this.SAW.cord;
        return this.image('saw-whole', () => {
            const { c: cv, g } = this.canvas(this.at(i).box);
            this.at(i).draw.call(this, g);
            this.chainParts().forEach(([, d, fill, stroke, w, dash]) => {
                const P = new Path2D(d);
                g.lineCap = 'butt'; g.setLineDash(dash || []);
                if (fill) { g.fillStyle = fill; g.fill(P); }
                g.strokeStyle = stroke; g.lineWidth = w; g.stroke(P);
            });
            g.lineCap = 'round'; g.setLineDash([]);
            g.translate(c.x, c.y); this.paintGrip(g);
            return cv;
        }, this.at(i).box);
    },

    // Зубья одним путём: каждый — косой резец с крючком вперёд и бугорок
    // перед ним. Пунктиром не вышло: квадраты читались киноплёнкой.
    // Сверху цепь бежит от корпуса к носу, снизу — обратно.
    sawTeeth(shift) {
        const s = this.SAW, X0 = -8, L = -134 - X0, R = 13.5, run = -L, arc = Math.PI * R, all = 2 * run + arc;
        const at = q => {
            if (q < run) return [X0 - q, -R, -1, 0];
            if (q > run + arc) return [-134 + (q - run - arc), R, 1, 0];
            const a = (q - run) / R;
            return [-134 - Math.sin(a) * R, -Math.cos(a) * R, -Math.cos(a), Math.sin(a)];
        };
        const T = [[[-6, 2], [-5, 7.6], [2.5, 9], [5, 5], [2, 2]], [[7, 2], [7.6, 5.6], [9.6, 5.6], [10.4, 2]]];
        let d = '';
        for (let q = ((shift % s.gap) + s.gap) % s.gap; q < all; q += s.gap) {
            if (q < 8 || q > all - 10) continue;             // у кожуха зуб ещё спрятан
            const [x, y, tx, ty] = at(q);
            T.forEach(t => { d += t.map(([u, n], i) => (i ? 'L' : 'M') + (x + tx * u - ty * n).toFixed(1) + ' ' + (y + ty * u + tx * n).toFixed(1)).join('') + 'Z'; });
        }
        return d;
    },

    // Ручка стартера: перекладина, в середине узел шнура.
    sawGrip() {
        return this.image('saw-grip', () => {
            const { c, g } = this.canvas(this.SAW.gripBox);
            this.paintGrip(g);
            return c;
        }, this.SAW.gripBox);
    },
    paintGrip(g) {
        const O = this.C().saw, k = this.C();
        const d = 'M-11 -8 Q-15 -8 -15 -3 V3 Q-15 8 -11 8 C-6 8 -5 5.5 0 5.5 C5 5.5 6 8 11 8 Q15 8 15 3 V-3 Q15 -8 11 -8 C6 -8 5 -5.5 0 -5.5 C-5 -5.5 -6 -8 -11 -8 Z';
        g.fillStyle = this.lin(g, 0, -8, 0, 8, [[0, O.red], [0.25, this.mix(O.red, k.bladeHi, 0.45)], [0.55, O.red], [1, this.mix(O.red, O.black, 0.5)]]);
        g.fill(new Path2D(d)); this.line(g, 'M-12 -5 C-7 -5.5 -5 -3.4 0 -3.4 C5 -3.4 7 -5.5 12 -5', k.bladeHi, 1.1, 0.8);
        this.rim(g, d, 1, 0.75);
        g.fillStyle = O.black; g.beginPath(); g.arc(0, 0, 2.4, 0, 7); g.fill();
    }
});
KitchenKnifePaint.LIST.push(KitchenKnifePaint.saw);
