// Кафельный фартук, выложенный руками. Продолжение KitchenRoomPaint.
//
// История кладки — по ней разбросано несовершенство, а не шумом:
// * День первый: задняя стена, снизу вверх, от холодильника к углу.
//   Коробка «А» — плитка чуть холоднее. Затирка своя.
// * Перекур во втором ряду у мойки: первая плитка после перерыва села
//   ниже и с поворотом, шов перед ней шире; следующие три мастер на глаз
//   выводит обратно на линию.
// * День второй: бирюзовый поясок задней стены и вся правая стена.
//   Коробка «Б» — чуть теплее; затирку замешали заново, она чуть серее.
// * В углу сходятся подрезанные плитки обеих стен, шов закрыт силиконом;
//   вдоль столешницы — тоже силикон.
// * Потом жили: у крана скол (задели при установке), за плитой волосяная
//   трещина и затирка темнее от готовки, пара плиток с недомытой затиркой,
//   карандашная риска мастера на одной из верхних.
// Каждая плитка: свой поворот (доли градуса), сдвиг, тон и неровная
// глазурь; изредка плитка «выпирает» — светлая кромка сверху.
Object.assign(KitchenRoomPaint, {
    // Размах — чтобы несовершенство было ВИДНО на телефоне: доли
    // миллиметра на экране сливались в идеальную сетку.
    APRON_LOOK: { g: 0.005, rot: 0.03, jog: 0.0028, drift: 0.0016 },

    apron() {
        const R = this.R, A = R.APRON, C = this.C, z1 = R.ROOM.z1, x1 = R.ROOM.x1;
        const back = this.front(z1 - 0.001), Rt = this.side(x1 - 0.001);
        const rows = Math.ceil((A.y1 - A.y0) / A.tile);
        // Затирка второго дня — другой замес: серее.
        const g2 = this.mix(C.tile.grout, C.shadow, 0.16);
        // Колонка плитки у крана (скол) и у плиты (трещина).
        const colAt = (a0, a) => Math.floor((a - a0) / A.tile);
        this.apronWall(back, R.BACK.x0, x1, {
            seed: 57, rows, grout: j => j >= rows - 1 ? g2 : C.tile.grout, warm: j => j >= rows - 1,
            pause: { row: 1, col: 6 }, chip: { row: 0, col: colAt(R.BACK.x0, R.TAP ? R.TAP.x : 0.25) },
            mark: { row: rows - 2, col: 2 }, z: z1
        });
        this.apronWall(Rt, R.WING.z0, z1, {
            seed: 58, rows, grout: () => g2, warm: () => true,
            crack: { row: 1, col: colAt(R.WING.z0, (R.STOVE.z0 + R.STOVE.z1) / 2) },
            haze: [{ row: 2, col: 1 }, { row: 0, col: 8 }], z: (R.WING.z0 + z1) / 2
        });
        // За плитой затирка темнее — годы готовки; мягким пятном.
        this.soft(this.quad(this.side(x1 - 0.0015), R.STOVE.z0 + 0.04, A.y0 + 0.01, R.STOVE.z1 - 0.04, A.y0 + 0.28), this.A(C.top.deep, 0.08), this.rz(0.05, R.STOVE.z0));
        // Силикон: в углу и вдоль столешницы. Светлый валик и тень под ним.
        const bead = (a, b, z) => {
            this.line(a, b, C.shadow, this.rz(0.005, z), 0.12);
            this.line(a, b, C.tile.hi, this.rz(0.0035, z), 0.85);
        };
        bead([x1 - 0.002, A.y0, z1 - 0.002], [x1 - 0.002, A.y1, z1 - 0.002], z1);
        bead([R.BACK.x0, A.y0 + 0.002, z1 - 0.002], [x1, A.y0 + 0.002, z1 - 0.002], z1);
        bead([x1 - 0.002, A.y0 + 0.002, R.WING.z0], [x1 - 0.002, A.y0 + 0.002, z1], (R.WING.z0 + z1) / 2);
        // Тень под навесными шкафами и в углу.
        this.ao(back, R.BACK.x0, A.y1 - 0.25, x1, A.y1, 'b1', 0.12);
        this.ao(Rt, z1 - 0.3, A.y0, z1, A.y1, 'a1', 0.16);
    },

    // Одна стена. F(a, b): a — вдоль стены, b — высота. o — история (см. выше).
    apronWall(F, a0, a1, o) {
        const R = this.R, A = R.APRON, C = this.C, L = this.APRON_LOOK, t = A.tile, c = this.ctx;
        const r = this.rng(o.seed), z = o.z;
        // Затирка — подложка, по рядам (день второй — серее).
        for (let j = 0; j < o.rows; j++) {
            const b0 = A.y0 + j * t, b1 = Math.min(b0 + t, A.y1);
            this.fill(this.quad(F, a0, b0, a1, b1), o.grout(j));
        }
        // Ряд кладут на предыдущий: его ошибка по высоте переходит дальше.
        let rowOff = 0;
        for (let j = 0; j < o.rows; j++) {
            const b0 = A.y0 + j * t, b1 = Math.min(b0 + t, A.y1), accent = j === o.rows - 1;
            // Линия ряда у мастера чуть гуляет — уровень на глаз.
            const ph = r() * 6.28, fr = 2 + r() * 2;
            rowOff = Math.max(-0.003, Math.min(0.003, rowOff + (r() - 0.5) * 0.0024));
            // Вдоль ряда ошибка копится: каждая плитка встаёт по соседней,
            // поэтому вертикальные швы к концу ряда уезжают и не совпадают
            // со швами ряда ниже — главный признак ручной кладки.
            let acc = (r() - 0.5) * 0.002, k = 0;
            for (let a = a0; a < a1 - 0.002; a += t, k++) {
                const aa = Math.min(a + t, a1);
                acc = Math.max(-0.005, Math.min(0.005, acc + (r() - 0.5) * 0.0022));
                let db = rowOff + L.drift * Math.sin(ph + (a - a0) * fr) + (r() - 0.5) * L.jog;
                let da = acc + (r() - 0.5) * L.jog * 0.5, rot = (r() - 0.5) * L.rot;
                let gl = L.g * (0.7 + r() * 0.6), gr = L.g * (0.7 + r() * 0.6);
                const gb = L.g * (0.7 + r() * 0.6), gt = L.g * (0.7 + r() * 0.6);
                // Перекур: после него плитка ниже и повёрнута, шов шире,
                // следующие три выходят на линию.
                if (o.pause && j === o.pause.row && k >= o.pause.col && k < o.pause.col + 4) {
                    const d = k - o.pause.col, f = [1, 0.6, 0.3, 0.1][d];
                    db -= 0.0055 * f; rot += (d === 0 ? 0.03 : -0.008 * f);
                    if (d === 0) gl += 0.005;
                }
                const ua = a + gl, ub = aa - gr, va = b0 + gb, vb = b1 - gt;
                const ca = (ua + ub) / 2 + da, cb = (va + vb) / 2 + db, hw = (ub - ua) / 2, hh = (vb - va) / 2;
                const cs = Math.cos(rot), sn = Math.sin(rot);
                const at = (u, v) => F(ca + u * cs - v * sn, cb + u * sn + v * cs);
                const q = [at(-hw, -hh), at(hw, -hh), at(hw, hh), at(-hw, hh)];
                // Тон: у каждой свой; коробка «Б» теплее.
                const tv = r();
                let base = accent ? this.mix(C.tile.accent, C.cab[500], r() * 0.4)
                    : tv < 0.25 ? this.mix(C.tile[500], C.tile.hi, r() * 0.5) : this.mix(C.tile[500], C.tile.lo, r() * 0.55);
                if (o.warm(j) && !accent) base = this.mix(base, C.glow, 0.07);
                const hi = accent ? this.mix(base, C.tile.hi, 0.45) : this.mix(C.tile.hi, base, r() * 0.3);
                this.fill(q, this.lin(at(-hw, hh), at(hw, -hh), [[0, hi], [0.5 + r() * 0.15, base], [1, this.mix(base, C.tile.lo, 0.25)]]));
                // Глазурь неровная: блик своего размера, у кромки глазурь
                // толще — край чуть темнее («подушка»).
                const s = 0.14 + r() * 0.2, sh = 0.1 + r() * 0.12;
                this.fill([at(-hw + 0.006, hh - 0.006 - hh * 2 * sh), at(-hw + 0.006 + hw * 2 * s, hh - 0.006 - hh * 2 * sh * 0.6), at(-hw + 0.006 + hw * 2 * s * 0.8, hh - 0.006), at(-hw + 0.006, hh - 0.006)], this.A(C.tile.hi, 0.35 + r() * 0.3));
                // Отражение окна в неровной глазури — косой мазок не у всех.
                if (r() < 0.35) {
                    const u0 = (r() - 0.5) * hw, w0 = 0.006 + r() * 0.01, k0 = 0.25 + r() * 0.3;
                    this.fill([at(u0 - w0, hh), at(u0 + w0, hh), at(u0 + w0 - hw * k0, -hh), at(u0 - w0 - hw * k0, -hh)], this.A(C.tile.hi, 0.12 + r() * 0.12));
                }
                this.path(q); c.strokeStyle = this.A(this.mix(base, C.tile.lo, 0.7), 0.7); c.lineWidth = this.lw(this.rz(0.0018, z)); c.stroke();
                // Иногда плитка выпирает: свет по верхней кромке, тень по нижней.
                if (r() < 0.2) {
                    this.line(at(-hw, hh), at(hw, hh), C.tile.hi, this.rz(0.002, z), 0.9);
                    this.line(at(-hw, -hh), at(hw, -hh), C.shadow, this.rz(0.0016, z), 0.25);
                }
                // Подрезанная у угла — кромка реза без глазури, темнее.
                if (aa - a < t * 0.95) this.line(at(hw, -hh), at(hw, hh), C.tile.lo, this.rz(0.002, z), 0.9);
                if (accent) this.line(at(-hw, hh), at(hw, hh), this.mix(base, C.shadow, 0.3), this.rz(0.0018, z), 0.6);
                const here = p => p && p.row === j && p.col === k;
                if (here(o.chip)) {
                    // Скол угла: виден светлый черепок и тёмная кромка.
                    const cp = [at(hw, hh), at(hw - 0.022, hh), at(hw - 0.006, hh - 0.009), at(hw, hh - 0.017)];
                    this.fill(cp, this.mix(C.tile.grout, C.frame[500], 0.5));
                    this.path(cp); c.strokeStyle = this.A(C.shadow, 0.4); c.lineWidth = this.lw(this.rz(0.0012, z)); c.stroke();
                }
                if (here(o.crack)) {
                    // Волосяная трещина: тёмная ломаная и светлый край глазури.
                    const pts = [[-hw, hh * 0.55], [-hw * 0.45, hh * 0.3], [-hw * 0.1, hh * 0.38], [hw * 0.3, -hh * 0.05], [hw * 0.55, -hh * 0.2], [hw, -hh * 0.62]];
                    [[C.tile.hi, 0.6, 0.0016, 0.0012], [this.mix(C.tile.grout, C.shadow, 0.4), 0.85, 0.001, 0]].forEach(([col, al, w, off]) => {
                        c.beginPath();
                        pts.forEach(([u, v], i) => { const p = this.P(at(u, v + off)); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
                        c.strokeStyle = this.A(col, al); c.lineWidth = this.lw(this.rz(w, z)); c.stroke();
                    });
                }
                if (o.haze && o.haze.some(here)) {
                    // Недомытая затирка — мутная плёнка у угла.
                    c.save(); this.path(q); c.clip();
                    this.soft(this.ellipse(F, ca - hw * 0.6, cb - hh * 0.6, hw * 0.7, hh * 0.5, 16), this.A(o.grout(j), 0.35), this.rz(0.02, z));
                    c.restore();
                }
                if (here(o.mark)) {
                    // Карандашная риска уровня и крестик — мастер отмечал ряд.
                    this.line(at(-hw * 0.2, hh * 0.72), at(hw * 0.9, hh * 0.72), C.shadow, this.rz(0.0009, z), 0.3);
                    this.line(at(hw * 0.55, hh * 0.6), at(hw * 0.7, hh * 0.84), C.shadow, this.rz(0.0009, z), 0.3);
                    this.line(at(hw * 0.7, hh * 0.6), at(hw * 0.55, hh * 0.84), C.shadow, this.rz(0.0009, z), 0.3);
                }
            }
        }
    }
});
