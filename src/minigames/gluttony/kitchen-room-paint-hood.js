// Вытяжка: купол и короб до потолка. Продолжение KitchenRoomPaint.
// Форма та же, что была (R.HOOD, короб от x = 0.98), рисунок — шлифованная
// нержавейка. Камера НИЖЕ купола: видны лицо купола (x = H.x0, к комнате),
// его торец к камере (z = H.z0) и дно с фильтрами и лампами.
Object.assign(KitchenRoomPaint, {
    HOOD_LOOK: { cx0: 0.98, inset: 0.15, joint: 0.3, bevel: 0.014 },

    // Градиент поперёк вертикальных линий плоскости (боковая стена, лицо
    // купола): на экране строго горизонтальный. Обычный lin по двум точкам
    // разной глубины идёт наискось — полосы цвета ложились бы косо к
    // вертикальным рёбрам (ловушка 194).
    hlin(a, b, stops) {
        const A = this.P(a), B = this.P(b), g = this.ctx.createLinearGradient(A.x, A.y, B.x, A.y);
        stops.forEach(s => g.addColorStop(s[0], s[1]));
        return g;
    },

    hoodPaint() {
        const R = this.R, H = R.HOOD, L = this.HOOD_LOOK;
        const box = { x0: L.cx0, z0: H.z0 + L.inset, z1: H.z1 - L.inset };
        this.hoodWall(H, box);
        this.hoodChimney(H, box);
        this.hoodCanopy(H);
        this.hoodUnder(H);
        this.hoodLight(H);
    },

    // Стена вокруг: тёплый свет ламп на кафеле под куполом, узкая плотная
    // тень у самого стыка и затенение у короба. Широкая серая «тень под
    // куполом» спорила бы со светом его же ламп.
    hoodWall(H, box) {
        const R = this.R, C = this.C, x1 = R.ROOM.x1, W = this.side(x1 - 0.002);
        this.soft(this.quad(W, H.z0 + 0.06, H.y0 - 0.42, H.z1 - 0.06, H.y0 - 0.04), this.A(C.glow, 0.22), 30);
        this.ao(W, H.z0 - 0.03, H.y0 - 0.06, H.z1 + 0.03, H.y0, 'b1', 0.32);
        // Короб у стены: затенение на стене справа от его лица (z < z0).
        this.ao(W, box.z0 - 0.07, H.y1, box.z0, R.ROOM.h, 'a1', 0.2);
    },

    // Короб — два колена, верхнее чуть шире (гильза), стык со ступенькой.
    // Шлифовка вертикальная: штрихи вдоль высоты, отражение — полосой.
    hoodChimney(H, box) {
        const R = this.R, M = PALETTE.kitchenScene.steel, Ch = PALETTE.kitchenScene.chrome;
        const x1 = R.ROOM.x1, h = R.ROOM.h, yj = H.y1 + this.HOOD_LOOK.joint;
        const part = (x0, z0, z1, ya, yb, seed) => {
            const S = this.side(x0), F = this.front(z0), zm = (z0 + z1) / 2;
            // Лицо к комнате (x = x0): по ширине — блик у ближнего ребра,
            // светлая полоса отражения, к дальнему краю темнее.
            const qs = this.quad(S, z0, ya, z1, yb);
            this.fill(qs, this.hlin([x0, ya, z0], [x0, ya, z1], [[0, M[300]], [0.12, M[100]], [0.3, Ch[300]], [0.55, M[500]], [0.85, M[700]], [1, M[500]]]));
            // Торец к камере (z = z0): от ребра к стене темнеет.
            const qf = this.quad(F, x0, ya, x1, yb);
            this.fill(qf, this.lin([x0, ya, z0], [x1, ya, z0], [[0, M[100]], [0.25, M[300]], [0.7, M[500]], [1, M[700]]]));
            // Штрихи шлифовки — вдоль высоты.
            const r = this.rng(seed);
            for (let i = 0; i < 14; i++) {
                const z = z0 + (z1 - z0) * r(), x = x0 + (x1 - x0) * r();
                const col = r() < 0.5 ? M[100] : M[700], al = 0.06 + r() * 0.08;
                this.line([x0 - 0.0005, ya, z], [x0 - 0.0005, yb, z], col, this.rz(0.0012, z), al);
                this.line([x, ya, z0 - 0.0005], [x, yb, z0 - 0.0005], col, this.rz(0.0012, z0), al);
            }
            // Ребро между гранями — тонкий блик.
            this.line([x0, ya, z0], [x0, yb, z0], Ch[100], this.rz(0.0028, z0), 0.85);
            this.edge(qs, zm, 0.22, 0.002);
            this.edge(qf, z0, 0.22, 0.002);
        };
        part(box.x0 + 0.004, box.z0 + 0.004, box.z1 - 0.004, H.y1, yj + 0.01, 71);
        const g = 0.004;
        part(box.x0 - g, box.z0 - g, box.z1 + g, yj, h, 72);
        // Нижняя кромка гильзы смотрит вниз — к камере, она в тени; над
        // ней — блик загиба. Это и есть стык колен.
        const S = this.side(box.x0 - g), F = this.front(box.z0 - g);
        this.fill(this.quad(S, box.z0 - g, yj, box.z1 + g, yj + 0.008), this.A(M[900], 0.55));
        this.fill(this.quad(F, box.x0 - g, yj, R.ROOM.x1, yj + 0.008), this.A(M[900], 0.55));
        this.line([box.x0 - g, yj + 0.011, box.z0 - g], [box.x0 - g, yj + 0.011, box.z1 + g], M[100], this.rz(0.002, box.z0), 0.8);
        this.line([box.x0 - g, yj + 0.011, box.z0 - g], [R.ROOM.x1, yj + 0.011, box.z0 - g], M[100], this.rz(0.002, box.z0), 0.8);
        // У потолка — угол, туда свет не доходит.
        this.ao(S, box.z0 - g, h - 0.14, box.z1 + g, h, 'b1', 0.3);
        this.ao(F, box.x0 - g, h - 0.14, R.ROOM.x1, h, 'b1', 0.3);
    },

    // Купол. Лицо (x = H.x0) шлифовано вдоль, отражает потолок светлым
    // верхом и освещённую столешницу — второй полосой внизу; нижняя кромка
    // скруглена: на загибе — блик, под ним, где кромка смотрит вниз, —
    // тёмное отражение варочной панели. Справа на лице — пульт.
    hoodCanopy(H) {
        const R = this.R, C = this.C, L = this.HOOD_LOOK, x1 = R.ROOM.x1;
        const M = PALETTE.kitchenScene.steel, Ch = PALETTE.kitchenScene.chrome;
        const S = this.side(H.x0), F = this.front(H.z0), zm = (H.z0 + H.z1) / 2, bv = L.bevel;
        // Лицо купола.
        const qs = this.quad(S, H.z0, H.y0, H.z1, H.y1);
        this.fill(qs, this.lin([H.x0, H.y1, zm], [H.x0, H.y0, zm], [[0, M[100]], [0.16, Ch[300]], [0.42, M[500]], [0.7, M[300]], [0.9, M[500]], [1, M[700]]]));
        // Отражение окна — мягкая светлая полоса ближе к дальнему краю.
        this.fill(qs, this.hlin([H.x0, H.y0, H.z1 - 0.26], [H.x0, H.y0, H.z1 - 0.04], [[0, this.A(Ch[100], 0)], [0.45, this.A(Ch[100], 0.32)], [0.6, this.A(Ch[100], 0.28)], [1, this.A(Ch[100], 0)]]));
        // К ближнему ребру лицо чуть темнее — там оно отражает стену.
        this.fill(qs, this.hlin([H.x0, H.y0, H.z0], [H.x0, H.y0, H.z0 + 0.12], [[0, this.A(M[700], 0.25)], [1, this.A(M[700], 0)]]));
        // Торец к камере: от ребра к стене темнеет.
        const qf = this.quad(F, H.x0, H.y0, x1, H.y1);
        this.fill(qf, this.lin([H.x0, H.y1, H.z0], [x1, H.y1, H.z0], [[0, M[300]], [0.08, M[100]], [0.35, M[300]], [0.75, M[500]], [1, M[700]]]));
        this.fill(qf, this.lin([H.x0, H.y1, H.z0], [H.x0, H.y0, H.z0], [[0, this.A(Ch[100], 0.25)], [0.4, this.A(Ch[100], 0)], [1, this.A(M[900], 0.12)]]));
        // Шлифовка — вдоль длинной стороны.
        const r = this.rng(73);
        for (let i = 0; i < 22; i++) {
            const y = H.y0 + bv + (H.y1 - H.y0 - bv) * r(), col = r() < 0.5 ? M[100] : M[700], al = 0.05 + r() * 0.08;
            this.line([H.x0 - 0.0005, y, H.z0], [H.x0 - 0.0005, y, H.z1], col, this.rz(0.0012, zm), al);
            if (i % 2) this.line([H.x0, y, H.z0 - 0.0005], [x1, y, H.z0 - 0.0005], col, this.rz(0.0012, H.z0), al);
        }
        // Скругление нижней кромки — на лице и на торце.
        const bend = [[0, M[300]], [0.25, Ch[100]], [0.45, M[300]], [0.75, M[700]], [1, M[900]]];
        this.fill(this.quad(S, H.z0, H.y0, H.z1, H.y0 + bv), this.lin([H.x0, H.y0 + bv, zm], [H.x0, H.y0, zm], bend));
        this.fill(this.quad(F, H.x0, H.y0, x1, H.y0 + bv), this.lin([H.x0, H.y0 + bv, H.z0], [H.x0, H.y0, H.z0], bend));
        // Верхняя кромка ловит свет потолка.
        this.line([H.x0, H.y1 - 0.002, H.z0], [H.x0, H.y1 - 0.002, H.z1], Ch[100], this.rz(0.0024, zm), 0.9);
        this.line([H.x0, H.y1 - 0.002, H.z0], [x1, H.y1 - 0.002, H.z0], Ch[100], this.rz(0.0024, H.z0), 0.7);
        // Угол купола — вертикальный блик.
        this.line([H.x0, H.y0 + bv, H.z0], [H.x0, H.y1, H.z0], Ch[100], this.rz(0.003, H.z0), 0.9);
        this.edge(qs, zm, 0.3, 0.0025);
        this.edge(qf, H.z0, 0.3, 0.0025);
        this.hoodPanel(S, H);
    },

    // Пульт: полоса чёрного стекла с тремя кнопками и горящим огоньком
    // света. Ни одного знака — кнопки читаются кружками.
    hoodPanel(S, H) {
        const C = this.C, Ch = PALETTE.kitchenScene.chrome, c = this.ctx;
        const a0 = H.z0 + 0.05, a1 = H.z0 + 0.21, b0 = H.y0 + 0.028, b1 = H.y0 + 0.053, zm = (a0 + a1) / 2;
        const q = this.rr(S, a0, b0, a1, b1, 0.012, 4);
        this.fill(q, this.lin([H.x0, b1, a0], [H.x0, b0, a0], [[0, C.glass.hi], [0.35, C.glass[500]], [1, C.glass.lo]]));
        this.line([H.x0, b1 - 0.004, a0 + 0.01], [H.x0, b1 - 0.004, a1 - 0.01], Ch[100], this.rz(0.0015, zm), 0.45);
        this.edge(q, zm, 0.4, 0.002);
        for (let i = 0; i < 4; i++) {
            const z = a0 + 0.03 + i * (a1 - a0 - 0.06) / 3, p = this.P([H.x0, (b0 + b1) / 2, z]), rr = this.rz(0.0055, z);
            c.strokeStyle = this.A(Ch[300], 0.75); c.lineWidth = this.lw(this.rz(0.0016, z));
            c.beginPath(); c.arc(p.x, p.y, rr, 0, Math.PI * 2); c.stroke();
            if (i === 3) {
                c.fillStyle = this.A(C.glow, 0.95);
                c.beginPath(); c.arc(p.x, p.y, rr * 0.55, 0, Math.PI * 2); c.fill();
                this.fill(this.ellipse(S, z, (b0 + b1) / 2, 0.012, 0.012, 14), this.rad([H.x0, (b0 + b1) / 2, z], rr * 2.6, [[0, this.A(C.glow, 0.45)], [1, this.A(C.glow, 0)]]));
            }
        }
    },

    // Дно купола (видно снизу): по краю — гладкая рамка, спереди две
    // лампы, за ними две кассеты жироулавливающих фильтров в ламелях.
    hoodUnder(H) {
        const R = this.R, C = this.C, x1 = R.ROOM.x1, M = PALETTE.kitchenScene.steel, Ch = PALETTE.kitchenScene.chrome;
        const y = H.y0, B = this.top(y), zm = (H.z0 + H.z1) / 2;
        this.fill(this.quad(B, H.x0, H.z0, x1, H.z1), this.lin([H.x0, y, zm], [x1, y, zm], [[0, M[500]], [0.15, M[700]], [1, M[900]]]));
        // Кассеты: рамка и ламели поперёк.
        const fa = H.x0 + 0.1, fb = x1 - 0.04, gap = 0.01;
        [[H.z0 + 0.03, zm - gap], [zm + gap, H.z1 - 0.03]].forEach(([z0, z1]) => {
            const q = this.quad(B, fa, z0, fb, z1);
            this.fill(q, this.lin([fa, y, z0], [fb, y, z0], [[0, M[300]], [1, M[700]]]));
            const n = Math.round((fb - fa) / 0.014);
            for (let k = 1; k < n; k++) {
                const x = fa + (fb - fa) * k / n;
                this.line([x, y - 0.0005, z0 + 0.006], [x, y - 0.0005, z1 - 0.006], k % 2 ? M[900] : M[100], this.rz(0.0018, zm), k % 2 ? 0.45 : 0.3);
            }
            this.edge(q, zm, 0.45, 0.002);
        });
        // Лампы: хромовое кольцо, тёплый диск, белая середина, ореол.
        [H.z0 + 0.14, H.z1 - 0.14].forEach(z => {
            const xl = H.x0 + 0.05;
            this.soft(this.ellipse(B, xl, z, 0.03, 0.03, 18), this.A(C.glow, 0.7), this.rz(0.02, z));
            this.fill(this.ellipse(B, xl, z, 0.022, 0.022, 20), Ch[300]);
            this.fill(this.ellipse(B, xl, z, 0.017, 0.017, 20), this.rad([xl, y, z], this.rz(0.02, z), [[0, C.frame.hi], [0.45, C.glow], [1, this.mix(C.glow, Ch[500], 0.4)]]));
        });
    },

    // Свет ламп вниз: два тёплых круга на варочной панели под лампами.
    hoodLight(H) {
        const R = this.R, C = this.C, y = R.COUNTER.h + R.COUNTER.top + 0.003, T = this.top(y);
        [H.z0 + 0.14, H.z1 - 0.14].forEach(z => {
            const x = H.x0 + 0.06;
            this.soft(this.ellipse(T, x, z, 0.16, 0.13, 24), this.A(C.glow, 0.22), this.rz(0.06, z));
        });
    }
});
