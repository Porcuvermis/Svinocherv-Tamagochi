// ================= САД: МЕШОК С СЕМЕНАМИ =================
// Открытый мешок, в который заглядываешь сверху, и его раскрытие из значка
// над грядкой. Ячейки — невидимая сетка на дне мешка; ловит их общий
// обработчик сада (.gd-sack-cell, sloth-work.js).
//
// ---------- ПОЧЕМУ ТАК ----------
// Был скруглённый прямоугольник с дерюжной каймой — «квадрат интерфейса».
// Игрок хочет предмет: мешок, который развязали и в который смотрят, как в
// сумки и сундуки старых ролевых игр. Предмет узнаётся по тому, что делает
// ткань: горловина с завёрнутым валиком, складки, сходящиеся к горловине
// оттуда, где её стянул шнурок, тёмное нутро с дальней стенкой, на свету.
//
// Рисунок ПАРАМЕТРИЧЕСКИЙ: одна величина «насколько развязан» (o от 0 до 1)
// задаёт ширину горловины, складки и шнурок. При o = 0 это завязанный
// мешочек сверху — складки сходятся в узел. Поэтому раскрытие — не смена
// картинок, а развязывание: мешочек выскакивает из центра значка и
// садится на место, горловину растягивают руками.
//
// Растягивают С РАЗГОНОМ и обрывают разом (просьба игрока): сначала
// неспешно, чем шире — тем быстрее, и в упоре — стоп. Горловина встаёт
// намертво, а ткань по краям по инерции хлопает наружу и обратно, и из
// старого пыльного мешка по тому же направлению вылетает облачко пыли.
// Первая проба шла наоборот, с замедлением к концу, как всплывающее окно:
// мешок «доезжал», и хлопка, по которому слышно, что его открыли, не было.
// Закрытие — без пыли и без хлопка: завязывают спокойно.
//
// Дёшево: узлы строятся один раз, кадр меняет только атрибут d у десятка
// путей и transform групп. Пути — по сотне точек.

const GardenSack = {
    // Размеры открытого мешка, в экранных единицах. Горловина — суперэллипс
    // (n = 3): у эллипса угловые ячейки сетки вылезали за край, у
    // прямоугольника не было мешка. Ширина с плечами — 330: окно сада 342,
    // иначе края мешка уходили под облака рамки.
    //
    // Середины своей у мешка нет: он раскрывается ровно там, где значок,
    // центр в центр, — значок и есть мешок, его развязали (просьба игрока).
    // Первая проба вылетала из значка вниз, на середину нижней части
    // экрана, и значок с мешком читались двумя разными вещами. cx/cy —
    // только запас, если значка нет; box — куда середине можно встать,
    // чтобы мешок не ушёл под рамку, шкалу сверху и кнопку магазина снизу.
    G: { cx: 195, cy: 450, mx: 122, my: 84, n: 3, lip: 15, shoulder: 28, N: 18,
         box: { x: [189, 201], y: [215, 600] },
         cols: 4, rows: 2, dx: 56, dy: 62, floorDy: 6 },
    // Завязанный мешочек: радиус силуэта и доли горловины и валика.
    CLOSED: { r: 78, mouth: 0.07, lip: 0.55 },
    // Время. Раскрытие короткое: мешок открывают по десять раз за заход, и
    // долгое представление на десятый раз раздражает. Ячейки нажимаются
    // сразу, не дожидаясь конца.
    GROW: [0, 330],         // мешочек растёт из значка — с разгоном, стоп вместе с горловиной
    GROW_LIN: 0.3,
    UNTIE: [40, 330],       // горловину растягивают — с разгоном, стоп в конце
    UNTIE_LIN: 0.22,        // доля ровного хода в разгоне: без неё начало стоит
    SNAP: { ms: 190, tau: 48, outer: 0.075, mouth: 0.012, ripple: 2.6 },
    DUST: { puffs: 30, specks: 22, ms: [460, 700], lead: 25 },
    POP: [300, 18, 140],    // семена: начало, шаг между ячейками, длительность
    CLOSE: { cells: 110, tie: 170, fly: [60, 240] },
    START_R: 26,            // мешочек в первый миг — с обод значка (без зума)

    el: null,
    raf: 0,

    // ---------- ГЕОМЕТРИЯ ----------
    // Точка суперэллипса под углом a. wob — складки ткани: N волн по кругу,
    // впадины волн — там, где ложатся складки; размах волн гуляет по кругу.
    // lf — неровность ткани крупнее складок. Ровные волны одного размаха
    // (первая проба) делали край пробкой от бутылки, а не мешковиной.
    pt(rx, ry, a, wob, lf) {
        const G = this.G, c = Math.cos(a), s = Math.sin(a), ph = this.phase;
        const f = 1 + (wob || 0) * Math.cos(G.N * a + ph) * (1 + 0.7 * Math.sin(3 * a + ph * 1.7))
                    + (lf || 0) * (0.6 * Math.sin(2 * a + ph * 2.3) + 0.4 * Math.sin(5 * a + ph * 0.6));
        return [Math.sign(c) * Math.pow(Math.abs(c), 2 / G.n) * rx * f,
                Math.sign(s) * Math.pow(Math.abs(s), 2 / G.n) * ry * f];
    },
    // Замкнутый гладкий контур: кривые через середины соседних точек.
    ring(rx, ry, wob, lf) {
        const P = [], n = 120;
        for (let i = 0; i < n; i++) P.push(this.pt(rx, ry, (i / n) * Math.PI * 2, wob, lf));
        const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
        let d = 'M' + f(mid(P[n - 1], P[0]));
        for (let i = 0; i < n; i++) d += ' Q' + f(P[i]) + ' ' + f(mid(P[i], P[(i + 1) % n]));
        return d + 'Z';
    },
    // Всё, что зависит от развязанности, при данной o (уже сглаженной).
    // snap — хлопок ткани после остановки (от −1 до 1): край уходит
    // наружу, горловина почти нет — её держат руки.
    geom(o, snap) {
        const G = this.G, C = this.CLOSED, mix = (a, b) => a + (b - a) * o, sn = snap || 0, SN = this.SNAP;
        const m = mix(C.mouth, 1);
        const rxm = G.mx * m, rym = rxm * mix(1, G.my / G.mx);
        const lip = G.lip * mix(C.lip, 1);
        const fo = 1 + SN.outer * sn, fm = 1 + SN.mouth * sn;
        const rxo = mix(C.r, G.mx + G.lip + G.shoulder) * fo, ryo = mix(C.r * 0.96, G.my + G.lip + G.shoulder) * fo;
        const rxl = (rxm + lip) * fm, ryl = (rym + lip) * fm;
        const f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
        // Складки: от валика к краю, с лёгким закрутом — ткань стягивали
        // шнурком по кругу. Тень складки — клин, широкий у валика и сходящий
        // на нет к краю: линия одной толщины (первая проба) читалась
        // спицей, а не складкой. Светлая кромка — сбоку, свет слева сверху.
        // Во время хлопка складки дрожат крупнее: по ткани бежит волна.
        // Только снаружи шнурка: горловину держат, и волнистая горловина
        // (первая проба) читалась тряской всего мешка, а не хлопком края.
        const W0 = 0.016, W = W0 * (1 + SN.ripple * Math.abs(sn)), LF = 0.03, LFm = 0.012;
        let dark = '', lit = '';
        for (let k = 0; k < G.N; k++) {
            const a = (Math.PI * (2 * k + 1) - this.phase) / G.N, sw = this.swirl[k], w = this.fold[k];
            const end = this.pt(rxo - 4, ryo - 4, a + sw, W, LF);
            const midR = [(rxl + rxo) / 2, (ryl + ryo) / 2];
            // Начало клина — сразу за шнурком: под валиком и шнурком его
            // широкая часть пряталась, и складок было не видно.
            const l0 = this.pt(rxl + 5, ryl + 5, a - w, W0, LFm), r0 = this.pt(rxl + 5, ryl + 5, a + w, W0, LFm);
            const lc = this.pt(midR[0], midR[1], a + sw * 0.6 - w * 0.35, 0, LF), rc = this.pt(midR[0], midR[1], a + sw * 0.6 + w * 0.35, 0, LF);
            dark += `M${f(l0)} Q${f(lc)} ${f(end)} Q${f(rc)} ${f(r0)}Z`;
            const q0 = this.pt(rxl, ryl, a + w + 0.03, W0, LFm), q2 = this.pt(rxo - 5, ryo - 5, a + sw + 0.03, W, LF);
            const qc = this.pt(midR[0], midR[1], a + sw * 0.6 + w * 0.4 + 0.03, 0, LF);
            lit += `M${f(q0)} Q${f(qc)} ${f(q2)}`;
        }
        const kn = this.pt(rxl + 3.5, ryl + 3.5, this.KNOT_A, W0, LFm);
        return {
            outer: this.ring(rxo, ryo, W, LF),
            weave1: this.ring(rxl + (rxo - rxl) * 0.32, ryl + (ryo - ryl) * 0.32, W, LF * 0.5),
            weave2: this.ring(rxl + (rxo - rxl) * 0.68, ryl + (ryo - ryl) * 0.68, W, LF * 0.8),
            dark, lit,
            cord: this.ring(rxl + 3.5, ryl + 3.5, W0, LFm),
            lip: this.ring((rxm + lip / 2) * fm, (rym + lip / 2) * fm, W0, LFm),
            lipEdge: this.ring(rxl, ryl, W0, LFm),
            lipHi: this.ring((rxm + lip * 0.72) * fm, (rym + lip * 0.72) * fm, W0, LFm),
            mouth: this.ring(rxm * fm, rym * fm, W0, LFm),
            floor: this.ring(rxm * 0.82 * fm, rym * 0.78 * fm, 0, LFm),
            lipW: lip, knot: kn, ryo
        };
    },
    KNOT_A: 0.9,            // узел шнурка — справа внизу, на свету его видно

    // ---------- РАЗМЕТКА ----------
    // Узлы — один раз; кадр переписывает атрибуты (apply).
    markup(items) {
        const k = gdPal(), ink = gdInk(), S = gdS(), G = this.G;
        const soft = gdMix(ink, k.burlap[700], 0.4);
        const cord = (cls, w, extra) => `<path class="${cls}" fill="none" stroke-linecap="round" stroke-width="${w}" ${extra}/>`;
        // Зона нажатия — ВНЕ выпрыгивающей группы: внутри неё она первые
        // полсекунды была нулевого размера, и быстрое нажатие на семечко
        // проваливалось «мимо» и просто закрывало мешок.
        // Сетка по числу видов: четыре вида — один ряд посреди дна, а не
        // верхний ряд над пустым нижним; неполный ряд — по середине.
        const list = items || [], rows = Math.max(1, Math.ceil(list.length / G.cols));
        const cells = list.map((it, n) => {
            const col = n % G.cols, row = Math.floor(n / G.cols);
            const inRow = Math.min(G.cols, list.length - row * G.cols);
            const x = (col - (inRow - 1) / 2) * G.dx, y = (row - (rows - 1) / 2) * G.dy + G.floorDy;
            return `<g class="gd-sack-cell gd-${it.state}" data-key="${it.key}" data-state="${it.state}"
                       transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
                ${gdGrab(0, 0, G.dx / 2 - 1, G.dy / 2 - 1)}
                <g class="gd-sack-pop">
                    <ellipse cx="0" cy="10" rx="20" ry="7" fill="${k.burlap[500]}" opacity="0.16"/>
                    <g transform="translate(0 -8)">${GARDEN_ART.seedItem(it.key)}</g>
                    ${it.count === null ? '' : `<text class="gd-seed-count" x="0" y="25">${it.count}</text>`}
                </g>
            </g>`;
        }).join('');
        // Узел шнурка в своих координатах: ось x — наружу от горловины.
        const knot = `
            ${cord('', 5.2, `stroke="${ink}" d="M2 -2 Q14 -7 27 -4 M2 2 Q13 7 24 11"`)}
            ${cord('', 3, `stroke="${k.cloth.warm}" d="M2 -2 Q14 -7 27 -4 M2 2 Q13 7 24 11"`)}
            <path d="M27 -4 l5 -2.5 M27 -4 l6 0 M27 -4 l5 2.5 M24 11 l5 -1 M24 11 l5 2 M24 11 l3.5 4"
                  stroke="${k.cloth.warm}" stroke-width="1.3" stroke-linecap="round"/>
            <ellipse cx="-3" cy="-7" rx="7.5" ry="4.5" transform="rotate(-28 -3 -7)" fill="none" stroke="${ink}" stroke-width="5"/>
            <ellipse cx="-3" cy="7" rx="7.5" ry="4.5" transform="rotate(28 -3 7)" fill="none" stroke="${ink}" stroke-width="5"/>
            <ellipse cx="-3" cy="-7" rx="7.5" ry="4.5" transform="rotate(-28 -3 -7)" fill="none" stroke="${k.cloth.warm}" stroke-width="2.8"/>
            <ellipse cx="-3" cy="7" rx="7.5" ry="4.5" transform="rotate(28 -3 7)" fill="none" stroke="${k.cloth.warm}" stroke-width="2.8"/>
            <circle r="4.6" fill="${k.cloth.warm}" stroke="${ink}" stroke-width="${S.detail}"/>
            <path d="M-2 -2 A3 3 0 0 1 1.5 -3" fill="none" stroke="${k.cloth.pale}" stroke-width="1.2" stroke-linecap="round"/>`;
        return `<g class="gd-sack-open">
            <path data-p="outer" transform="translate(5 12)" fill="${k.shadow}" opacity="0.3"/>
            <path data-p="outer" fill="url(#gdg-burlap)" stroke="${ink}" stroke-width="${S.contour}"/>
            <path data-p="outer" fill="url(#gdg-sack-shade)"/>
            <path data-p="weave1" fill="none" stroke="${k.burlap[700]}" stroke-width="1.3" stroke-dasharray="1.6 3.6" opacity="0.4"/>
            <path data-p="weave2" fill="none" stroke="${k.burlap[700]}" stroke-width="1.3" stroke-dasharray="1.6 3.6" opacity="0.4"/>
            <path data-p="dark" fill="${gdMix(k.burlap[700], ink, 0.2)}" opacity="0.55"/>
            <path data-p="lit" fill="none" stroke="${k.burlap[100]}" stroke-width="1.4" stroke-linecap="round" opacity="0.65"/>
            ${cord('', 5.4, `data-p="cord" stroke="${ink}" stroke-dasharray="12 8"`)}
            ${cord('', 3.2, `data-p="cord" stroke="${k.cloth.warm}" stroke-dasharray="12 8"`)}
            <path data-p="lip" data-w="1" fill="none" stroke="url(#gdg-sack-lip)"/>
            <path data-p="lipEdge" fill="none" stroke="${soft}" stroke-width="${S.detail}"/>
            <path data-p="mouth" fill="url(#gdg-sack-in)" stroke="${ink}" stroke-width="${S.structure}"/>
            <path data-p="floor" data-floor="1" fill="url(#gdg-sack-floor)"/>
            <path data-p="lipHi" transform="translate(-0.8 -1.2)" fill="none" stroke="${k.burlap[100]}" stroke-width="1.6" opacity="0.65"/>
            <g data-knot="1">${knot}</g>
            <g class="gd-sack-dust" pointer-events="none">${this.dustMarkup()}</g>
            <g class="gd-sack-cells">${cells}</g>
        </g>`;
    },

    // ---------- ПЫЛЬ ----------
    // Облачка — с края раскрытого мешка, летят по нормали наружу, то есть
    // туда же, куда шёл край, и тормозят в воздухе. Крупные клубы и мелкие
    // соринки: одни клубы читались дымом, соринки дают «старую мешковину».
    // Радиальная заливка вместо размытия: фильтр на тридцать узлов в кадре
    // дорог, а мягкий край у градиента и так есть.
    dustMarkup() {
        const G = this.G, D = this.DUST, k = gdPal(), r = gdRng(4409);
        const rxo = G.mx + G.lip + G.shoulder, ryo = G.my + G.lip + G.shoulder;
        this.dustData = [];
        const out = [];
        const add = (speck) => {
            const n = speck ? this.dustData.length - D.puffs : this.dustData.length;
            const a = (n / (speck ? D.specks : D.puffs)) * Math.PI * 2 + r() * 0.3;
            // Клуб рождается на самой кромке: заведённый под ткань (первая
            // проба) он полжизни прятался за мешком, и пыли было не видно.
            const p = this.pt(rxo + (speck ? 0 : 2), ryo + (speck ? 0 : 2), a, 0.016, 0.03);
            const len = Math.hypot(p[0], p[1]) || 1;
            this.dustData.push({
                x: p[0], y: p[1], nx: p[0] / len, ny: p[1] / len,
                d: speck ? 34 + r() * 40 : 18 + r() * 26,
                grow: speck ? 1 : 1.7 + r() * 0.7,
                dur: D.ms[0] + r() * (D.ms[1] - D.ms[0]),
                lag: r() * 40, peak: speck ? 1 : 0.75 + r() * 0.25
            });
            out.push(speck
                ? `<circle r="${(1.1 + r() * 1).toFixed(1)}" fill="${r() < 0.5 ? k.burlap[700] : k.soilDry}" opacity="0"/>`
                : `<circle r="${(8 + r() * 8).toFixed(1)}" fill="url(#gdg-dust)" opacity="0"/>`);
        };
        for (let i = 0; i < D.puffs; i++) add(false);
        for (let i = 0; i < D.specks; i++) add(true);
        return out.join('');
    },

    // ---------- ХОД ----------
    // from — центр значка в экранных координатах: оттуда мешок вылетает и
    // туда же возвращается при закрытии.
    open(layer, items, from) {
        this.clear();
        if (!layer) return;
        const r = gdRng(7031);
        this.phase = r() * Math.PI * 2;
        this.swirl = Array.from({ length: this.G.N }, () => 0.04 + r() * 0.05);
        this.fold = Array.from({ length: this.G.N }, () => 0.035 + r() * 0.04);
        layer.innerHTML = this.markup(items);
        this.layer = layer;
        this.el = layer.firstElementChild;
        this.paths = Array.from(this.el.querySelectorAll('[data-p]'));
        this.knotEl = this.el.querySelector('[data-knot]');
        this.pops = Array.from(this.el.querySelectorAll('.gd-sack-pop'));
        this.dustEls = Array.from(this.el.querySelectorAll('.gd-sack-dust > circle'));
        this.from = from || { x: this.G.cx, y: this.G.cy };
        const B = this.G.box, clamp = (v, a) => Math.max(a[0], Math.min(a[1], v));
        this.at = { x: clamp(this.from.x, B.x), y: clamp(this.from.y, B.y) };
        this.t0 = performance.now();
        this.mode = 'open';
        // Первый кадр — ровно размер значка на экране (from.r — его обод с
        // учётом зума камеры): кнопка не сменяется мешком, а становится им.
        this.s0 = (this.from.r || this.START_R) / this.CLOSED.r;
        this.frame(this.t0);
        this.loop();
    },

    // Закрыть к той же точке. Закрытие стартует с того, где мешок СЕЙЧАС:
    // нажатие мимо посреди раскрытия не дёргает его в открытый вид.
    close(to, done) {
        if (!this.el) { if (done) done(); return; }
        // Гасится КАЖДАЯ зона пальца, а не только корень: у ячеек свой
        // pointer-events="all" (gdGrab), и он перебивает унаследованный none.
        // Сворачивающийся мешок 240 мс ловил нажатие по значку, в который он
        // садится, — повторный тап по мешочку сразу после закрытия пропадал.
        this.el.setAttribute('pointer-events', 'none');
        this.el.querySelectorAll('[pointer-events]').forEach(e => e.setAttribute('pointer-events', 'none'));
        // Пыль не доигрывает: закрытие спокойное, а облачко, висящее над
        // уже улетевшим мешком, было бы чужим.
        this.dustEls.forEach(el => el.setAttribute('opacity', '0'));
        this.mode = 'close';
        this.to = to || this.from;
        this.start = { ...this.now };
        this.t0 = performance.now();
        this.onDone = done || null;
        this.loop();
    },

    clear() {
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = 0;
        if (this.layer) this.layer.innerHTML = '';
        this.el = null;
        this.layer = null;
        this.mode = null;
    },

    loop() {
        if (this.raf) return;
        const step = (now) => {
            this.raf = 0;
            if (!this.el) return;
            if (this.frame(now)) this.raf = requestAnimationFrame(step);
        };
        this.raf = requestAnimationFrame(step);
    },

    // Один кадр. Возвращает, нужен ли следующий.
    frame(now) {
        const t = now - this.t0, cl = (v) => Math.max(0, Math.min(1, v));
        const outCubic = (q) => 1 - Math.pow(1 - q, 3);
        const inCubic = (q) => q * q * q;
        const inOut = (q) => (q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2);
        const outBack = (q) => { const c = 1.6; return 1 + (c + 1) * Math.pow(q - 1, 3) + c * Math.pow(q - 1, 2); };
        let x, y, s, o, op = 1, snap = 0, dustT = -1;
        const pop = [];
        if (this.mode === 'open') {
            // Рост — тем же разгоном, что и горловина, и стоп в тот же миг.
            // Первая проба сперва быстро раздувала завязанный мешочек втрое
            // больше значка и только потом развязывала: значок не
            // раскрывался, а сменялся другим предметом.
            const qg = cl((t - this.GROW[0]) / (this.GROW[1] - this.GROW[0]));
            const qf = this.GROW_LIN * qg + (1 - this.GROW_LIN) * qg * qg * qg;
            x = this.from.x + (this.at.x - this.from.x) * qf;
            y = this.from.y + (this.at.y - this.from.y) * qf;
            s = this.s0 + (1 - this.s0) * qf;
            // Разгон: ровная доля плюс куб. Чистый куб первую треть стоял
            // на месте — казалось, что мешок завис; с ровной долей он
            // трогается сразу, а скорость в упоре втрое выше средней.
            const qu = cl((t - this.UNTIE[0]) / (this.UNTIE[1] - this.UNTIE[0]));
            o = this.UNTIE_LIN * qu + (1 - this.UNTIE_LIN) * qu * qu * qu;
            // Хлопок: затухающее колебание от мига остановки. Начинается
            // наружу — ткань продолжает лететь туда, куда её тянули.
            const ts = t - this.UNTIE[1];
            if (ts > 0) {
                const SN = this.SNAP;
                snap = ts < SN.ms ? Math.exp(-ts / SN.tau) * Math.sin(ts / SN.ms * Math.PI * 3) : 0;
            }
            // Пыль трогается чуть раньше упора: её выбивает рывок, а не
            // тишина после него.
            if (ts > -this.DUST.lead) dustT = ts + this.DUST.lead;
            this.pops.forEach((_, n) => pop.push(outBack(cl((t - this.POP[0] - n * this.POP[1]) / this.POP[2]))));
            op = cl(t / 50);
        } else {
            const C = this.CLOSE, a = this.start;
            const qc = inCubic(cl(t / C.cells));
            o = a.o * (1 - inOut(cl(t / C.tie)));
            const qf = inCubic(cl((t - C.fly[0]) / (C.fly[1] - C.fly[0])));
            x = a.x + (this.to.x - a.x) * qf;
            y = a.y + (this.to.y - a.y) * qf;
            s = a.s + (this.s0 - a.s) * qf;
            op = 1 - cl((t - (C.fly[1] - 60)) / 60);
            this.pops.forEach((_, n) => pop.push((a.pop[n] || 0) * (1 - qc)));
        }
        this.now = { x, y, s, o, pop };
        this.apply(x, y, s, o, pop, op, snap);
        if (dustT >= 0) this.dust(dustT);
        if (this.mode === 'open') {
            return t < Math.max(this.UNTIE[1] + Math.max(this.SNAP.ms, this.DUST.ms[1] + 40),
                                this.POP[0] + this.pops.length * this.POP[1] + this.POP[2]);
        }
        if (t >= this.CLOSE.fly[1]) {
            const done = this.onDone;
            this.clear();
            if (done) done();
            return false;
        }
        return true;
    },

    // Кадр пыли: ts — сколько прошло от остановки горловины.
    dust(ts) {
        this.dustEls.forEach((el, n) => {
            const p = this.dustData[n];
            const q = Math.max(0, Math.min(1, (ts - p.lag) / p.dur));
            if (q <= 0 || q >= 1) { el.setAttribute('opacity', '0'); return; }
            // Вылет с тормозом: воздух гасит пыль быстро.
            const e = 1 - Math.pow(1 - q, 2.6);
            const sc = 1 + (p.grow - 1) * e;
            el.setAttribute('transform', `translate(${(p.x + p.nx * p.d * e).toFixed(1)} ${(p.y + p.ny * p.d * e).toFixed(1)}) scale(${sc.toFixed(2)})`);
            el.setAttribute('opacity', (p.peak * Math.min(1, q * 7) * Math.pow(1 - q, 1.4)).toFixed(2));
        });
    },

    apply(x, y, s, o, pop, op, snap) {
        const g = this.geom(o, snap);
        this.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})`);
        this.el.setAttribute('opacity', op.toFixed(2));
        this.paths.forEach(p => {
            p.setAttribute('d', g[p.dataset.p]);
            if (p.dataset.w) p.setAttribute('stroke-width', g.lipW.toFixed(1));
            if (p.dataset.floor) {
                p.setAttribute('transform', `translate(0 ${(this.G.floorDy * o).toFixed(1)})`);
                p.setAttribute('opacity', o.toFixed(2));
            }
        });
        const kn = g.knot, ks = 0.7 + 0.3 * o;
        this.knotEl.setAttribute('transform',
            `translate(${kn[0].toFixed(1)} ${kn[1].toFixed(1)}) rotate(${(this.KNOT_A * 180 / Math.PI).toFixed(0)}) scale(${ks.toFixed(2)})`);
        this.pops.forEach((el, n) => {
            const v = pop[n] || 0;
            el.setAttribute('transform', `scale(${Math.max(0.001, v).toFixed(3)})`);
            el.setAttribute('opacity', Math.min(1, v * 1.5).toFixed(2));
        });
    }
};
if (typeof window !== 'undefined') window.GardenSack = GardenSack;
