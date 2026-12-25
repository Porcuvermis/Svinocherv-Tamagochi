// ================= КУХНЯ: КАСТРЮЛЯ В ПРИХВАТКЕ (КОРМЁЖКА) =================
// План 35, п. 13. Прежняя кастрюля на кормёжке была svg-картинкой в вёрстке,
// висела в воздухе и наклонялась поворотом блока. Теперь её держит рука в
// красной стёганой прихватке, а рисуется она в том же холсте, что поток
// варева (kitchen-gush.js): носик, струя и брызги обязаны быть одним кадром,
// иначе поток отстаёт от кромки на кадр и «отрывается» от кастрюли.
//
// ---------- ПОЧЕМУ Path2D И ГРАДИЕНТЫ ОДИН РАЗ ----------
// Кастрюля поворачивается каждый кадр. Картинка-спрайт при повороте мылится
// и стоит памяти (а вылеты на айфоне — как раз по памяти, план 23, разд. 0).
// Вектор же рисуется в текущей матрице холста: пути и градиенты собраны
// один раз в СВОИХ координатах, а поворот и масштаб — это setTransform.
// Градиент холста задаётся в координатах пользователя на момент заливки,
// поэтому он едет вместе с кастрюлей сам.
//
// Координаты чертежа — пиксели сцены кормёжки при масштабе 1. Ноль — хват:
// середина левой ручки, за которую держит прихватка. Кастрюля стоит, кромка
// по y = 0; поворот по часовой (y вниз) опрокидывает её вправо, к червю.
const KitchenHeldPaint = {
    // Тело 120 шириной, кромка — эллипс (вид чуть сверху), дно скруглено.
    POT: {
        x0: 16, x1: 136, cx: 76, rx: 60, ry: 13, bot: 84,
        lip: { rx: 61.5, ry: 14 }, inner: { rx: 56.5, ry: 11 },
        grip: { x: -2, y: 17 },
        // Носик — губа на правом краю кромки. Направление вытекания — наружу
        // по плоскости кромки и чуть вверх по оси кастрюли: жидкость
        // переливается ЧЕРЕЗ край, а не падает с него отвесно.
        //
        // Ручка — одна, левая, за неё и держат. Со второй, правой, поток при
        // наклоне лился прямо через неё: в профиль у двуручной кастрюли
        // ручки торчат ровно там, куда льют. Губа-носик вместо неё — так
        // устроены кастрюли, из которых сливают.
        spout: { x: 142, y: -1.5 }, out: { x: 1, y: -0.22 }
    },
    cache: null,

    st() { return PALETTE.kitchenScene.steel; },
    M() { return PALETTE.kitchenRoom.mitt; },

    // Собрать пути и градиенты под этот контекст (градиент принадлежит
    // контексту, у каждого холста свои).
    build(ctx) {
        if (this.cache && this.cache.ctx === ctx) return this.cache;
        const P = this.POT, st = this.st(), A = (h, a) => KitchenRoomPaint.A(h, a);
        const c = { ctx };
        c.body = new Path2D(`M${P.x0} 0 L${P.x0 + 2.5} ${P.bot - 6} Q${P.cx} ${P.bot + 14} ${P.x1 - 2.5} ${P.bot - 6} ` +
                            `L${P.x1} 0 A${P.rx} ${P.ry} 0 0 1 ${P.x0} 0 Z`);
        c.botLine = new Path2D(`M${P.x0 + 2.5} ${P.bot - 6} Q${P.cx} ${P.bot + 14} ${P.x1 - 2.5} ${P.bot - 6}`);
        c.lip = new Path2D(); c.lip.ellipse(P.cx, 0, P.lip.rx, P.lip.ry, 0, 0, Math.PI * 2);
        c.inner = new Path2D(); c.inner.ellipse(P.cx, 0.6, P.inner.rx, P.inner.ry, 0, 0, Math.PI * 2);
        c.lipFront = new Path2D(`M${P.cx - P.inner.rx} 0.6 A${P.inner.rx} ${P.inner.ry} 0 0 0 ${P.cx + P.inner.rx} 0.6`);
        c.handleL = new Path2D('M17 7 C4 5 -5 11 -5 17 C-5 23 4 29 17 27');
        c.spoutLip = new Path2D(`M${P.x1 - 4} -7 Q${P.x1 + 3} -4.5 ${P.x1 + 7} -1.5 Q${P.x1 + 3} 2 ${P.x1 - 2} 6 Z`);
        // Сталь — те же ступени, что у кастрюли на плите: одна вещь.
        const g = ctx.createLinearGradient(P.x0, 0, P.x1, 0);
        [[0, st[500]], [0.07, st[100]], [0.15, st[300]], [0.3, st.spec], [0.42, st[300]],
         [0.64, st[500]], [0.86, st[700]], [1, st[500]]].forEach(s => g.addColorStop(s[0], s[1]));
        c.bodyG = g;
        const v = ctx.createLinearGradient(0, 30, 0, P.bot + 8);
        v.addColorStop(0, A(st[900], 0)); v.addColorStop(1, A(st[900], 0.38));
        c.bodyV = v;
        const lg = ctx.createLinearGradient(0, -P.lip.ry, 0, P.lip.ry);
        lg.addColorStop(0, st[300]); lg.addColorStop(0.5, st.spec); lg.addColorStop(1, st[100]);
        c.lipG = lg;
        const ig = ctx.createLinearGradient(0, -P.inner.ry, 0, P.inner.ry);
        ig.addColorStop(0, st[300]); ig.addColorStop(0.55, st[700]); ig.addColorStop(1, st[900]);
        c.innerG = ig;
        this.buildMitt(c, ctx);
        this.cache = c;
        return c;
    },

    // Кастрюля без содержимого: ручки, тело, кромка, нутро. Суп внутри
    // рисует вызывающий (он лежит по горизонту, а не по кастрюле).
    // Рисунок — той кастрюли, что куплена (KitchenPotPaint.held): холст
    // вчетверо плотнее чертежа, поворот его не мылит, а детали девяти
    // кастрюль каждый кадр вектором не нарисуешь.
    drawPot(ctx) {
        const q = KitchenPotPaint.held(KitchenPotPaint.now);
        ctx.drawImage(q.c, q.B.x, q.B.y, q.B.w, q.B.h);
    },
    // Нержавейка — прежним вектором.
    steelPot(ctx) {
        const c = this.build(ctx), st = this.st();
        ctx.lineCap = 'round';
        ctx.fillStyle = c.bodyG; ctx.fill(c.body);
        ctx.fillStyle = c.bodyV; ctx.fill(c.body);
        ctx.strokeStyle = st[900]; ctx.lineWidth = 1.4; ctx.stroke(c.botLine);
        ctx.fillStyle = c.lipG; ctx.fill(c.lip);
        ctx.fillStyle = st[300]; ctx.fill(c.spoutLip);
        ctx.strokeStyle = st[700]; ctx.lineWidth = 0.9; ctx.stroke(c.spoutLip);
        ctx.fillStyle = c.innerG; ctx.fill(c.inner);
        ctx.strokeStyle = st[900]; ctx.lineWidth = 6.5;
        ctx.stroke(c.handleL);
        ctx.strokeStyle = st[300]; ctx.lineWidth = 1.6;
        ctx.save(); ctx.translate(-0.6, -1.2); ctx.stroke(c.handleL); ctx.restore();
    },

    // Передняя кромка поверх супа: суп лежит ВНУТРИ, и край стенки его
    // перекрывает, иначе жидкость выглядит налитой поверх кастрюли.
    drawLipFront(ctx) {
        const P = this.POT, k = KitchenPotPaint.at(KitchenPotPaint.now);
        ctx.strokeStyle = KitchenPotPaint.rimOf(k); ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(P.cx, 0.6, P.inner.rx, P.inner.ry, 0, 0, Math.PI); ctx.stroke();
    },

    // ---------- ПРИХВАТКА ----------
    // Своя система: ноль — тот же хват, рука уходит в −x. Варежка
    // обхватывает ручку: пальцы сверху тянутся к кастрюле, большой палец
    // снизу. Манжета с кантом и петелькой, дальше — рукав за край кадра.
    buildMitt(c, ctx) {
        const m = this.M(), sl = PALETTE.kitchenRoom.sleeve;
        c.sleeve = new Path2D('M-60 -20 C-120 -22 -200 -25 -420 -27 L-420 27 C-200 26 -120 24 -60 22 Z');
        c.sleeveFold = new Path2D('M-84 -14 C-100 -6 -112 0 -128 2 M-150 -19 C-166 -8 -178 2 -194 6 M-96 13 C-120 17 -146 17 -172 14');
        c.cuff = new Path2D('M-28 -18 L-62 -23 Q-68 0 -62 24 L-28 18 Q-31 0 -28 -18 Z');
        c.hand = new Path2D('M-31 -18 C-20 -25 0 -26 9 -16 C16 -8 16 7 9 14 C3 20 -12 22 -31 18 Q-34 0 -31 -18 Z');
        c.thumb = new Path2D('M-22 11 C-15 26 1 31 8 23 C11 19 5 15 -3 14 C-10 13 -16 12 -22 11 Z');
        c.bind0 = new Path2D('M-60 -23 Q-67 0 -60 24');
        c.bind1 = new Path2D('M-30 -18 Q-34 0 -30 18');
        c.loop = new Path2D('M-60 -20 C-70 -30 -78 -24 -71 -15');
        // Стёжка ромбом: линии под ±40°, обрезка по варежке и манжете.
        const q = new Path2D();
        for (let k = -120; k <= 60; k += 9) {
            q.moveTo(k, -30); q.lineTo(k + 50, 30);
            q.moveTo(k + 50, -30); q.lineTo(k, 30);
        }
        c.quilt = q;
        c.mittClip = new Path2D(); c.mittClip.addPath(c.hand); c.mittClip.addPath(c.cuff); c.mittClip.addPath(c.thumb);
        const hg = ctx.createRadialGradient(-12, -14, 2, -8, -2, 34);
        hg.addColorStop(0, m.hi); hg.addColorStop(0.45, m[500]); hg.addColorStop(1, m.lo);
        c.handG = hg;
        const cg = ctx.createLinearGradient(0, -23, 0, 24);
        cg.addColorStop(0, m.hi); cg.addColorStop(0.4, m[500]); cg.addColorStop(1, m.deep);
        c.cuffG = cg;
        const tg = ctx.createLinearGradient(0, 10, 0, 30);
        tg.addColorStop(0, m[500]); tg.addColorStop(1, m.lo);
        c.thumbG = tg;
        const sg = ctx.createLinearGradient(0, -28, 0, 32);
        sg.addColorStop(0, sl.hi); sg.addColorStop(0.35, sl[500]); sg.addColorStop(0.8, sl.lo); sg.addColorStop(1, sl.deep);
        c.sleeveG = sg;
    },

    drawMitt(ctx) {
        const c = this.build(ctx), m = this.M(), sl = PALETTE.kitchenRoom.sleeve, A = (h, a) => KitchenRoomPaint.A(h, a);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.fillStyle = c.sleeveG; ctx.fill(c.sleeve);
        ctx.strokeStyle = A(sl.deep, 0.5); ctx.lineWidth = 1.6; ctx.stroke(c.sleeveFold);
        ctx.fillStyle = c.cuffG; ctx.fill(c.cuff);
        ctx.fillStyle = c.handG; ctx.fill(c.hand);
        ctx.fillStyle = c.thumbG; ctx.fill(c.thumb);
        // Тень большого пальца на ладони: без неё он приклеен сверху.
        ctx.strokeStyle = A(m.deep, 0.55); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-20, 11.5); ctx.bezierCurveTo(-12, 13, -4, 14, 4, 16); ctx.stroke();
        // Стёжка: тёмная канавка и светлая нитка над ней — ткань пухлая между
        // швами, а не расчерчена.
        ctx.save(); ctx.clip(c.mittClip);
        ctx.strokeStyle = A(m.deep, 0.45); ctx.lineWidth = 1.3; ctx.stroke(c.quilt);
        ctx.setLineDash([2.2, 1.9]);
        ctx.translate(0.5, -0.6);
        ctx.strokeStyle = A(m.stitch, 0.7); ctx.lineWidth = 0.7; ctx.stroke(c.quilt);
        ctx.restore();
        ctx.setLineDash([]);
        ctx.strokeStyle = m.bindLo; ctx.lineWidth = 6; ctx.stroke(c.bind0); ctx.stroke(c.bind1);
        ctx.strokeStyle = m.bind; ctx.lineWidth = 3.6;
        ctx.save(); ctx.translate(0.4, -0.5); ctx.stroke(c.bind0); ctx.stroke(c.bind1); ctx.restore();
        ctx.strokeStyle = m.bindLo; ctx.lineWidth = 2.6; ctx.stroke(c.loop);
        // Блик по верху пальцев — ткань ворсистая, блик мягкий и широкий.
        ctx.strokeStyle = A(m.hi, 0.55); ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(-24, -19.5); ctx.bezierCurveTo(-12, -23, 0, -22, 6, -15); ctx.stroke();
    }
};
