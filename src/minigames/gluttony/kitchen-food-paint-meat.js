// ================= КУХНЯ: МЯСО — ЖИВОПИСЬ =================
// Продолжение KitchenFoodPaint (приёмы — kitchen-food-kit.js, порядок —
// kitchen-food-paint-veg.js). Сырое мясо читается тремя вещами, и все три
// должны быть: толщина (видимый бок с волокнами), жир (кайма с собственной
// толщиной и мрамор крапинами, а не полосами) и влага (россыпь мелких
// чётких бликов, а не одно пятно).
Object.assign(KitchenFoodPaint, {
    // Кусок толщиной TH: бок — та же форма, вытянутая вниз.
    slab(g, top, TH, side) {
        for (let k = TH; k > 0; k -= 1) { g.save(); g.translate(0, k); g.fillStyle = side; g.fill(top); g.restore(); }
        const s = new Path2D();
        s.addPath(top, new DOMMatrix().translate(0, TH));
        return s;
    },

    // ---------- СВИНИНА: КОРЕЙКА ----------
    // Розовая (свинина светлее говядины), кусок с ложбинкой у ближнего
    // края. Жир — толстая кайма по дальнему краю и торцу с собственным
    // скруглением, мрамор — мягкие редкие прожилки (резкие белые крапины
    // читались царапинами и снегом).
    pork(g) {
        const F = this.F(), M = F.meat, FT = F.fat;
        const top = this.smooth([[-52, -2], [-49, -19], [-35, -30], [-12, -34], [12, -33], [34, -29], [49, -18],
            [54, -2], [48, 12], [32, 18], [16, 17], [2, 14], [-12, 17], [-30, 17], [-45, 10]]);
        const TH = 11, pink = this.mix(M[3], M[4], 0.25);
        // ---- бок ----
        const low = this.slab(g, top, TH, M[2]);
        g.save(); g.clip(low);
        g.fillStyle = this.lin(g, 0, 6, 0, 32, [[0, this.mix(M[3], M[4], 0.2)], [0.5, M[3]], [1, M[1]]]);
        g.fillRect(-60, -40, 120, 80);
        const r = KitchenRoomPaint.rng(57);
        for (let i = 0; i < 60; i++) {
            const x = -50 + r() * 102;
            g.strokeStyle = this.A(r() < 0.5 ? M[2] : M[4], 0.12 + r() * 0.12); g.lineWidth = 0.5 + r() * 0.6;
            g.beginPath(); g.moveTo(x, 4); g.lineTo(x + (r() - 0.5) * 1.5, 32); g.stroke();
        }
        // Жир на боку: торец справа и по дальнему краю — его видно у торца.
        g.fillStyle = this.lin(g, 34, 0, 56, 0, [[0, this.A(FT[1], 0)], [0.5, FT[1]], [1, FT[0]]]);
        g.fillRect(30, -10, 30, 50);
        g.restore();
        this.crescent(g, low, 6, 0, 8, M[0], 0.35);
        this.edge(g, low, 0.75, 1.3);
        // ---- верх ----
        g.fillStyle = pink; g.fill(top);
        this.glow(g, top, -14, -14, 62, M[4], 0.6);
        this.glow(g, top, -20, -16, 26, M[5], 0.35);
        this.crescent(g, top, -12, -9, 10, M[3], 0.5);
        this.texture(g, top, 8, 61, 0.3, 'soft-light');
        // Мышцы разного тона: глазок темнее, хвост светлее.
        this.soft(g, M[2], x => { x.beginPath(); x.ellipse(14, -8, 24, 14, -0.2, 0, 7); x.fill(); }, 8, 0.3, top, 'multiply');
        this.soft(g, M[5], x => { x.beginPath(); x.ellipse(-30, 2, 14, 9, 0.3, 0, 7); x.fill(); }, 7, 0.3, top);
        // Волокно — мелкое зерно (ровная штриховка читалась узором ткани).
        this.texture(g, top, 1.4, 62, 0.07, 'soft-light');
        // Шов между мышцами и мрамор — мягкие светлые прожилки.
        this.soft(g, FT[1], x => {
            x.lineWidth = 2; x.beginPath(); x.moveTo(-42, 6); x.bezierCurveTo(-26, -4, -16, -10, 6, -16); x.stroke();
            x.lineWidth = 1.2; x.beginPath(); x.moveTo(-8, -12); x.quadraticCurveTo(-4, 0, 6, 10); x.stroke();
        }, 1.6, 0.75, top);
        const rr = KitchenRoomPaint.rng(63);
        this.soft(g, FT[1], x => {
            for (let i = 0; i < 26; i++) {
                const cx = -44 + rr() * 80, cy = -24 + rr() * 38, a = -0.3 + (rr() - 0.5) * 0.8, l = 3 + rr() * 9;
                x.fill(this.taper([[cx, cy], [cx + Math.cos(a) * l / 2, cy + Math.sin(a) * l / 2 + (rr() - 0.5) * 2], [cx + Math.cos(a) * l, cy + Math.sin(a) * l]], 0.8 + rr() * 1.4));
            }
        }, 0.9, 0.55, top);
        // Жировая кайма: дальний край и правый торец. Своё скругление —
        // светлый гребень посередине, плёнка у мяса розоватая.
        const fatL = this.layer(g);
        fatL.g.fillStyle = this.lin(fatL.g, 0, -36, 0, 12, [[0, FT[2]], [0.5, FT[1]], [1, FT[0]]]);
        fatL.g.fill(top);
        this.cut(fatL, this.blurred(g, top, -3.2, 6.5, 1));
        this.put(g, fatL, top);
        // Скругление жира: светлый гребень, тень у мяса, розовая плёнка.
        this.soft(g, FT[2], x => { x.lineWidth = 1.6; x.save(); x.translate(-1, 2); x.stroke(top); x.restore(); }, 1.2, 0.8, top);
        this.soft(g, FT[0], x => { x.lineWidth = 1.8; x.save(); x.translate(-2.8, 5.5); x.stroke(top); x.restore(); }, 1.4, 0.55, top);
        this.soft(g, M[3], x => { x.lineWidth = 1; x.save(); x.translate(-3.4, 7); x.stroke(top); x.restore(); }, 0.9, 0.45, top);
        this.texture(g, top, 3, 66, 0.12, 'soft-light');
        // Жир неровный: желтоватые и розоватые пятна.
        this.soft(g, FT[0], x => { [[44, -10, 5, 3], [10, -31, 7, 2], [-30, -27, 5, 2]].forEach(([cx, cy, rx, ry]) => {
            x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); }); }, 2.5, 0.35, top, 'multiply');
        // Кромка верха: светлая линия по переднему краю — толщина читается.
        this.soft(g, M[5], x => { x.lineWidth = 1.4; x.beginPath(); x.moveTo(-42, 10); x.bezierCurveTo(-26, 18, -8, 17, 2, 14); x.bezierCurveTo(14, 18, 34, 18, 47, 11); x.stroke(); }, 1, 0.45, top);
        // Влага: широкий отсвет и немного мелких чётких бликов слева сверху.
        this.glow(g, top, -20, -16, 32, F.spec, 0.16, 'screen', 0.55);
        const rs = KitchenRoomPaint.rng(71);
        for (let i = 0; i < 11; i++) {
            const x = -40 + rs() * 46, y = -24 + rs() * 26, s = 0.45 + rs() * 1;
            this.spec(g, x, y, s * 1.8, s * 0.6, -0.35 + rs() * 0.3, 0.45 + rs() * 0.45);
        }
        this.edge(g, top, 0.45, 1.1);
    },

    // ---------- МЯСО НА КОСТИ ----------
    // Сырая рулька: мясистая груша с плёнкой-серебрянкой, из узкого конца
    // торчит кость — цилиндр с двумя мыщелками на конце. Кость сзади, мясо
    // обнимает её у выхода тёмным кольцом.
    rib(g) {
        const F = this.F(), M = F.meat, FT = F.fat;
        // ---- кость ----
        const ax = 18, ay = -6, bx = 47, by = -30;                 // ось кости
        const ux = bx - ax, uy = by - ay, ul = Math.hypot(ux, uy), nx = -uy / ul, ny = ux / ul;
        const bw = 5.2;
        const shaft = new Path2D();
        shaft.moveTo(ax + nx * bw, ay + ny * bw);
        shaft.quadraticCurveTo((ax + bx) / 2 + nx * bw * 0.75, (ay + by) / 2 + ny * bw * 0.75, bx + nx * bw, by + ny * bw);
        shaft.lineTo(bx - nx * bw, by - ny * bw);
        shaft.quadraticCurveTo((ax + bx) / 2 - nx * bw * 0.75, (ay + by) / 2 - ny * bw * 0.75, ax - nx * bw, ay - ny * bw);
        shaft.closePath();
        const knob = new Path2D();
        knob.arc(bx + nx * 5.5 + ux / ul * 3, by + ny * 5.5 + uy / ul * 3, 7.2, 0, 7);
        knob.arc(bx - nx * 5.5 + ux / ul * 4, by - ny * 5.5 + uy / ul * 4, 6.6, 0, 7);
        const bone = new Path2D(); bone.addPath(shaft); bone.addPath(knob);
        // Контур — ДО заливки: заливка прячет его внутреннюю половину, и
        // дуги мыщелков не перечёркивают друг друга (обводка после
        // заливки рисовала оба круга целиком).
        this.edge(g, bone, 0.6, 2.2);
        g.fillStyle = FT[1]; g.fill(bone);
        this.glow(g, bone, bx - 6, by - 6, 16, FT[2], 0.9);
        this.glow(g, bone, ax + 8, ay - 6, 14, FT[2], 0.6);
        this.crescent(g, bone, -3, -4, 3.5, FT[0], 0.9);
        this.crescent(g, bone, -1.2, -1.6, 1.2, this.mix(FT[0], M[1], 0.3), 0.5);
        this.texture(g, bone, 2.5, 81, 0.25, 'soft-light');
        this.spec(g, bx - 4, by - 7, 2.4, 1.1, -0.7, 0.7);
        // ---- мясо ----
        const meat = this.smooth([[-50, 6], [-46, -12], [-32, -24], [-12, -28], [6, -24], [18, -16], [27, -10],
            [30, -1], [24, 8], [10, 17], [-8, 24], [-28, 25], [-44, 18]]);
        g.fillStyle = M[3]; g.fill(meat);
        this.glow(g, meat, -20, -12, 50, M[4], 0.7);
        this.glow(g, meat, -26, -16, 20, M[5], 0.35);
        this.crescent(g, meat, -12, -11, 9, M[1], 0.85);
        this.crescent(g, meat, -5, -5, 5, M[0], 0.4);
        this.crescent(g, meat, -2.6, -2.6, 2.6, M[4], 0.35);
        // Мышцы под плёнкой: продольные ложбинки вдоль груши.
        this.soft(g, M[1], x => {
            x.lineWidth = 2;
            [[-44, 4, -10, -6, 24, -4], [-40, 14, -8, 10, 18, 6], [-36, -12, -12, -20, 14, -14]].forEach(c => {
                x.beginPath(); x.moveTo(c[0], c[1]); x.quadraticCurveTo(c[2], c[3], c[4], c[5]); x.stroke(); });
        }, 2.5, 0.35, meat);
        this.texture(g, meat, 7, 83, 0.3, 'soft-light');
        this.texture(g, meat, 1.4, 84, 0.07, 'soft-light');
        // Серебрянка: полупрозрачные светлые полосы, обнимающие форму.
        this.soft(g, FT[2], x => {
            x.lineWidth = 3;
            [[-34, -18, -10, -30, 14, -18], [-46, 0, -30, -10, -6, -8]].forEach(c => {
                x.beginPath(); x.moveTo(c[0], c[1]); x.quadraticCurveTo(c[2], c[3], c[4], c[5]); x.stroke(); });
            x.lineWidth = 1.4;
            x.beginPath(); x.moveTo(-20, 18); x.quadraticCurveTo(0, 14, 16, 2); x.stroke();
        }, 2, 0.4, meat);
        // Жир у кости и тёмное кольцо, где мясо обнимает кость.
        this.soft(g, FT[1], x => { x.beginPath(); x.ellipse(22, -6, 8, 11, 0.6, 0, 7); x.fill(); }, 3, 0.55, meat);
        this.soft(g, M[0], x => { x.lineWidth = 2.4; x.beginPath(); x.ellipse(27, -8, 4.5, 8.5, 0.62, -1.3, 1.9); x.stroke(); }, 1.4, 0.6, meat);
        // Влага.
        this.glow(g, meat, -24, -16, 26, F.spec, 0.14, 'screen', 0.6);
        const rs = KitchenRoomPaint.rng(91);
        for (let i = 0; i < 9; i++) {
            const x = -40 + rs() * 40, y = -22 + rs() * 22, s = 0.45 + rs() * 1;
            this.spec(g, x, y, s * 1.8, s * 0.6, -0.5 + rs() * 0.3, 0.45 + rs() * 0.45);
        }
        this.edge(g, meat, 0.55, 1.2);
    }
});
