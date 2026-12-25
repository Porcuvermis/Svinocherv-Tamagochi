// ================= КУХНЯ: НАРЕЗКА — РИСУНОК СРЕЗОВ =================
// План 35, п. 2.6. Продукт снаружи нарисован KitchenFoodPaint; здесь —
// то, что видно, когда его режут. Этот файл — основа: холст, картинка,
// как продукт делится (PLAN), силуэт, цвета. Дальше:
//   kitchen-cut-slice.js — торец и ломтик (end, slice, bone, tail);
//   kitchen-cut-heap.js  — кусочек и горка (chunk, heap).
//
// ---------- ПОЧЕМУ ПЕРЕПИСАНО ----------
// Первая версия резала всё одной формой: ломтик — круглая монета, кусочек —
// обмылок на пять углов, размер — по высоте картинки в этом месте. Игрок:
// «криво, коряво, неровно». Монета мяса не похожа на мясо, ботва моркови
// считалась за морковь (один ломтик вдвое больше соседей), чернику резало
// одной синей лепёшкой, а горка читалась кучей гальки. Теперь у каждого
// продукта своя форма среза и свои куски — кубики с гранями, дольки,
// колечки, половинки ягод, — а размер и шаг ломтиков заданы ровно (PLAN).
const KitchenCutPaint = {
    K: 3,
    R: 20,                                   // радиус среза в рисунке
    END: { x: -22, y: -22, w: 44, h: 44 },
    SLICE: { x: -27, y: -25, w: 62, h: 54 },
    CHUNK: { x: -17, y: -18, w: 34, h: 36 },
    cache: {},
    prof: {},

    // Как продукт делится. S — на сколько ломтиков; d — их высота в
    // единицах продукта, от первого (правого) к последнему: у моркови и
    // чили плавно растёт к плечу, у остальных одна — ряд ровный. x0, x1 —
    // откуда и докуда режем, если это не весь силуэт (без ботвы, без
    // чашечки). bone — первым отваливается кость, она не режется.
    PLAN: {
        pork:   { S: 5, d: [51, 51] },
        rib:    { S: 5, d: [40, 47], x1: 27, bone: true },
        potato: { S: 5, d: [47, 47] },
        carrot: { S: 6, d: [23, 34], x0: -48 },
        tomato: { S: 5, d: [52, 52] },
        berry:  { S: 5, d: [38, 38] },
        herb:   { S: 5, d: [46, 46] },
        pepper: { S: 6, d: [22, 30], x0: -34 },
        block:  { S: 5, d: [40, 40], x0: -46, x1: 30 }
    },
    PLAN_STUB: { S: 5, d: [46, 46], x1: 30 },
    plan(key) { return (KITCHEN.ingredients[key] || {}).stub ? this.PLAN_STUB : this.PLAN[key] || {}; },

    F() { return PALETTE.kitchenScene.food; },
    In() { return PALETTE.kitchenScene.inside; },
    FP() { return KitchenFoodPaint; },
    A(h, a) { return KitchenRoomPaint.A(h, a); },
    mix(a, b, t) { return KitchenRoomPaint.mix(a, b, t); },
    // Свёрток-заглушка внутри — то, на что похож (KITCHEN.ingredients, like):
    // снаружи режут его, а ломтики, куски и горка — чужие.
    of(key) { return (KITCHEN.ingredients[key] || {}).like || key; },
    type(key) { const k = this.of(key); return (KITCHEN.ingredients[k] || {}).type === 'meat' ? 'meat' : k; },
    // Цвет собственной глубокой тени: у мяса бордовая, у моркови ржавая.
    // Серо-синяя тень кухни, одна на всех, гасила цвет — горки выходили
    // пыльными.
    dark(key) { const t = this.type(key); return (this.F()[t === 'meat' ? 'flesh' : t] || this.F().potato)[0]; },

    canvas(B, K) {
        const k = K || this.K, c = document.createElement('canvas');
        c.width = Math.round(B.w * k); c.height = Math.round(B.h * k);
        const g = c.getContext('2d');
        g.setTransform(k, 0, 0, k, -B.x * k, -B.y * k);
        g.lineJoin = 'round'; g.lineCap = 'round';
        return { c, g };
    },
    url(id, fn) {
        if (!this.cache[id]) this.cache[id] = KitchenFoodPaint.blob(fn().toDataURL());
        return this.cache[id];
    },
    // Разметка картинки: tf — transform, в единицах продукта.
    image(kind, name, v, tf) {
        const key = String(name).split('+').map(k => this.of(k)).join('+');
        const B = this[kind.toUpperCase()], id = kind + ':' + key + ':' + (v || 0);
        const href = this.url(id, () => kind === 'chunk' ? this.chunkRaw(key, v || 0) : this[kind + 'Canvas'](key, v || 0));
        return `<image href="${href}" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}"`
            + (tf ? ` transform="${tf}"` : '') + '/>';
    },

    // ---------- СИЛУЭТ ПО СТОЛБЦАМ ----------
    // Для каждой единицы по горизонтали — верх и низ плотного рисунка.
    // xL..xR — где продукт режется. Зелень ботвы, черешка и чашечки не в
    // счёт (точка, где зелёного больше красного): по ней торец моркови
    // вставал в рост с ботвой.
    profile(key) {
        if (this.prof[key]) return this.prof[key];
        const c = KitchenFoodPaint.art(key), K = KitchenFoodPaint.K, B = KitchenFoodPaint.BOX;
        const w = c.width, h = c.height, px = c.getContext('2d').getImageData(0, 0, w, h).data;
        const tops = key === 'carrot' || key === 'tomato' || key === 'pepper';
        const solid = i => px[i + 3] > 128 && !(tops && px[i + 1] > px[i]);
        const top = [], bot = [];
        for (let u = 0; u < B.w; u++) {
            const x = Math.min(w - 1, Math.round((u + 0.5) * K));
            let t = -1, b = -1;
            for (let y = 0; y < h; y++) if (solid((y * w + x) * 4)) { if (t < 0) t = y; b = y; }
            top.push(t < 0 ? 0 : B.y + t / K); bot.push(b < 0 ? 0 : B.y + b / K);
        }
        let xL = 0, xR = B.w - 1;
        while (xL < B.w - 1 && bot[xL] - top[xL] < 3) xL++;
        while (xR > 0 && bot[xR] - top[xR] < 3) xR--;
        const P = this.plan(key);
        const col = x => {
            // У льда режется ближняя грань: верх в перспективе — не высота.
            if (key === 'block') return { t: -8, b: 34 };
            const u = Math.max(0, Math.min(B.w - 1, Math.round(x - B.x)));
            return { t: top[u], b: bot[u] };
        };
        return (this.prof[key] = { xL: P.x0 != null ? P.x0 : B.x + xL, xR: P.x1 != null ? P.x1 : B.x + xR + 1, end: B.x + xR + 1, col });
    },

    // ---------- ЦВЕТА ----------
    // skin — кожура по краю среза, side — бок ломтика и кусочка.
    skin(key) {
        const F = this.F(), t = this.type(key);
        if (t === 'meat') return F.meat[1];
        if (t === 'block') return this.In().shadow;
        return (F[t] || F.potato)[1];
    },
    side(key) {
        const F = this.F(), t = this.type(key);
        if (t === 'meat') return F.meat[2];
        if (t === 'block') return F.block[2];
        return (F[t] || F.potato)[2];
    },
    // Цвета брызг: [капли, крошка] — что летит из-под ножа.
    spray(key) {
        const F = this.F(), In = this.In(), t = this.type(key);
        return {
            meat:   { drop: [F.meat[4], F.meat[3]], bit: [F.fat[1]] },
            potato: { drop: [F.fat[2]], bit: [F.potato[5], F.potato[4]] },
            carrot: { drop: [F.carrot[4]], bit: [F.carrot[3], F.carrot[5]] },
            tomato: { drop: [F.tomato[3], F.tomato[4]], bit: [F.potato[5]] },
            berry:  { drop: [F.berry[3], F.berry[2]], bit: [F.berry[4]] },
            herb:   { drop: [], bit: [F.herb[3], F.herb[4], F.herb[2]], leaf: true },
            pepper: { drop: [F.pepper[3]], bit: [F.fat[1], F.potato[5]] },
            block:  { drop: [], bit: [In.frost, PALETTE.kitchenRoom.cool], ice: true }
        }[t] || { drop: [F.potato[4]], bit: [F.potato[5]] };
    },

    // ---------- ОБЩИЕ ПРИЁМЫ ----------
    // Мягкая тёплая тень на доске под лежащим куском.
    shade(g, x, y, r, k, a) {
        const C = PALETTE.kitchenRoom.shadow, sh = g.createRadialGradient(0, 0, 0, 0, 0, r);
        sh.addColorStop(0, this.A(C, a || 0.5)); sh.addColorStop(0.6, this.A(C, (a || 0.5) * 0.45)); sh.addColorStop(1, this.A(C, 0));
        g.save(); g.translate(x, y); g.scale(1, k); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore();
    },
    // Многоугольник со скруглёнными углами.
    round(pts, r) {
        const p = new Path2D(), n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const s = m(pts[n - 1], pts[0]);
        p.moveTo(s[0], s[1]);
        for (let i = 0; i < n; i++) { const q = m(pts[i], pts[(i + 1) % n]); p.arcTo(pts[i][0], pts[i][1], q[0], q[1], r); p.lineTo(q[0], q[1]); }
        p.closePath();
        return p;
    },
    // Своим цветом по контуру: гуще с теневой стороны, на свету тает.
    outline(g, p, key, w, a, r) {
        const q = r || this.R, D = this.dark(key), gr = g.createLinearGradient(-q, -q, q, q);
        gr.addColorStop(0, this.A(D, (a || 0.8) * 0.35)); gr.addColorStop(1, this.A(D, a || 0.8));
        g.strokeStyle = gr; g.lineWidth = w || 1.2; g.stroke(p);
    },
    // Есть ли у продукта торец: у зелени режется пучок листьев, черника
    // убывает по ягоде, у льда своя грань (blockEnd).
    hasEnd(key) { return key !== 'herb' && key !== 'berry'; },

    // ---------- ПРОГРЕВ ----------
    // Всё, что понадобится под ножом: срезы — к первым ударам, кусочки — ко
    // второй половине, горки — к финалу. Рисуется по одной картинке за тик
    // (каждая 5–20 мс): подряд они вставали заминкой под пальцем.
    //
    // Начинается ещё у холодильника, как только продукт лёг на доску: игрок
    // выбирает следующий, и время есть. Раньше всё рисовалось, пока камера
    // едет к столу, — и дёргало именно её. busy() — сейчас что-то летит или
    // едет, подождать. soon — уже у стола: только то, что на доске, и чаще.
    queue: [],
    warm(keys, busy, soon) {
        const jobs = [];
        keys.forEach(k => {
            jobs.push(() => this.profile(k));
            if (this.hasEnd(k)) jobs.push(() => this.image('end', k));
            jobs.push(() => this.image('slice', k, 0));
        });
        keys = keys.map(k => this.of(k));
        keys.forEach(k => {
            if (k === 'berry') [1, 2, 3, 4].forEach(n => jobs.push(() => this.restUrl(n)));
            if ((this.PLAN[k] || {}).bone) jobs.push(() => this.image('bone', k));
            jobs.push(() => this.image('slice', k, 1));
        });
        [0, 1, 2].forEach(v => keys.forEach(k => jobs.push(() => this.image('chunk', k, v))));
        // Горка — из шести видов кусков.
        [3, 4, 5, 0, 1, 2].forEach(v => keys.forEach(k => jobs.push(() => this.chunkC(k, v))));
        // Рисунок самой горки зависит от места на доске (вариант — номер).
        if (soon) keys.forEach((k, i) => jobs.push(() => this.image('heap', k, i % 3)));
        this.queue = soon ? jobs : this.queue.concat(jobs);
        this.warmBusy = busy; this.warmGap = soon ? 20 : 45;
        if (!this.warmT) this.warmTick();
    },
    warmTick() {
        this.warmT = setTimeout(() => {
            const t0 = performance.now();
            // Готовое пролистывается сразу, новое — одно за тик.
            if (!(this.warmBusy && this.warmBusy())) {
                while (this.queue.length && performance.now() - t0 < 3) this.queue.shift()();
            }
            this.warmT = 0;
            if (this.queue.length) this.warmTick();
            else KitchenFoodPaint._art = {};           // холсты продуктов больше не нужны
        }, this.warmGap);
    }
};

if (typeof window !== 'undefined') window.KitchenCutPaint = KitchenCutPaint;
