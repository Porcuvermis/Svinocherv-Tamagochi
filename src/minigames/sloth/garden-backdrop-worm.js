// ================= САД: СВИНОЧЕРВЬ В ГАМАКЕ =================
// Продолжение GardenBackdrop. Хозяин сада лежит в гамаке первой грядки —
// лень во плоти. Печётся в ближний фон вместе с гамаком (garden-backdrop-near.js).
//
// ---------- ВИД — ОТ МОДЕЛИ, ПОЗА — СВОЯ ----------
// Первая версия — рисунок «по приметам»: «слабо похож, части тела оторваны».
// Похожесть рисунком по описанию не добыть: голова (череп, уши, веки),
// единый силуэт, кольца, просвет органов уже нарисованы рендерером.
// Вторая — снимок модели целиком в её позе («лёжа», потом «стоя» с
// поворотом, потом с подгибом напольной части): поза модели — скелет для
// комнаты, и в гамак он не ложится. Три пробы подряд — горб поперёк
// провиса или тело, повёрнутое под ткань, а не лежащее в ней («выгнут в
// другую сторону», «странно и тупо»). Игрок: «не используй скелет, только
// визуал — это даст нарисовать его в нужной позе».
//
// Поэтому теперь от модели берётся только ВИД: модель один раз
// монтируется в невидимый контейнер (поза «лёжа»: все звенья на одной
// прямой, у каждого своя система координат), и с неё снимаются куски —
// голова, звенья с кожей и органами, хвост, кольца, цвета контура, каймы,
// мостов, кишки. Раскладку делает гамак: ось тела — своя кривая по провису
// ткани, звенья встают на неё по своей длине вдоль тела (пропорции
// персонажа целы), контур, кайма, мосты, кольца и кишка строятся заново по
// новым местам звеньев теми же правилами, что в рендерере. Голова
// поворачивается сама по себе — лежит на подушке, а не торчит по оси.
// Живым персонаж в саду не остаётся: контейнер разбирается сразу.
Object.assign(GardenBackdrop, {
    // Лицо: сонные веки и довольная полуулыбка, щёки поджимают глаза
    // снизу. Только мимика — позу модель не задаёт.
    HAMMOCK_FACE: { eyelidLevel: 0.62, eyeSmile: 0.35, mouthCurve: 0.6 },
    // ---------- КАК ЛЕЖИТ ----------
    // Гамак — ткань между двумя кольцами, тело в ней — груз. Ткань даёт
    // телу форму провиса: голова — у левого кольца на подушке (выше всех),
    // брюхо, самое тяжёлое, — в самой низкой точке, остальное тело и хвост
    // поднимаются по ткани к правому кольцу. Тело даёт форму ткани: низ
    // гамака — под звеньями, глубже всего под брюхом (hammockGeo ниже).
    // Голова — как у человека в гамаке: затылок на подушке у левого края,
    // рыльце вверх и вдоль тела, к хвосту (смотрит на свой живот и в небо),
    // шея уходит из-под подбородка вниз, в ткань. Поэтому голова НЕ
    // зеркалится (рыльце модели смотрит в +x, к хвосту в гамаке) и
    // поворачивается против часовой (headRot < 0 — рыльце вверх). Первая
    // проба — рыльце к кольцу — читалась «сидит и смотрит в сторону».
    // Ось задана не точками гамака, а наклоном вдоль длины тела: bend —
    // [длина от середины головы в единицах модели, наклон в градусах; плюс —
    // вниз]. Так изгиб привязан к звеньям: шея (до 47) спускается из-под
    // подбородка, брюхо (83) лежит ровно в самом низу, дальше тело идёт
    // вверх по склону ткани (не круче её, ~30°) до основания хвоста ('base'),
    // и только хвост приподнят над краем к кончику ('tip'). base и tip у
    // каждого червя свои: червь растёт, звеньев роста больше — длинное тело
    // лежит по ткани дальше, а не встаёт свечкой (проба с растяжкой всего
    // подъёма на длину тела).
    // Опорные точки гамака (первая проба) промахивались: тело короче
    // гамака, и до точек подъёма хвост просто не доставал — лежал плашмя
    // под бортом. at — середина головы в единицах гамака, k — масштаб
    // модели; pillow — подушка от середины головы: [dx, dy, rx, ry, поворот].
    HAMMOCK_LIE: {
        k: 0.27,
        at: [-22, -55],
        bend: [[0, 55], [47, 48], [83, 0], ['base', -30], ['tip', -50]],
        headRot: -40,
        pillow: [-9, 5, 13, 5.5, 20]
    },

    _wormSnap: null,

    // Набор кусков персонажа (см. шапку) или null — нет рендерера или не
    // дождались кадра: тогда гамак печётся пустым.
    wormSnap() {
        if (this._wormSnap) return this._wormSnap;
        if (typeof WormRenderer === 'undefined' || typeof WormModelAPI === 'undefined') return Promise.resolve(null);
        this._wormSnap = new Promise((done) => {
            let host = null, h = null, m = null;
            const finish = (res) => {
                try { if (h) h.destroy(); } catch (e) { /* пусть фон испечётся и без червя */ }
                if (host) host.remove();
                done(res);
            };
            try {
                // Невидимый, но «видимый» для рендерера: при display:none или
                // visibility:hidden он не считает кадр (worm-frames.js).
                host = document.createElement('div');
                host.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:200px;opacity:0;pointer-events:none;z-index:-1';
                document.body.appendChild(host);
                m = WormModelAPI.loadWormModel();
                m.cosmetics = {}; m.scars = [];
                h = WormRenderer.mount(host, m, {
                    context: 'hammock', room: false, wander: false, blink: false,
                    idleWave: false, pose: 'lying', flip: false, anchorX: 0.5, anchorY: 0.5
                });
                h.setLivePose(this.HAMMOCK_FACE);
            } catch (e) { finish(null); return; }
            // Кадр считается на requestAnimationFrame. Два кадра — веки
            // встали; таймер — страховка, если кадров нет (вкладка в фоне).
            let left = 3;
            const grab = () => {
                try { finish(this.wormKit(host.querySelector('svg'), m)); } catch (e) { finish(null); }
            };
            const tick = () => { if (--left <= 0) grab(); else requestAnimationFrame(tick); };
            requestAnimationFrame(tick);
            setTimeout(() => { if (left > 0) { left = 0; grab(); } }, 700);
        });
        return this._wormSnap;
    },

    // Куски персонажа из смонтированного SVG позы «лёжа». Там голова в
    // (0,0), тело уходит влево по прямой: место звена — его x, длина вдоль
    // тела — −x. Каждый кусок снимается без своего переноса — в своих
    // координатах, раскладка поставит его сама.
    wormKit(svg, model) {
        const root = svg && svg.querySelector('.worm-root');
        if (!root) return null;
        const ser = new XMLSerializer();
        const strip = (e) => { const c = e.cloneNode(true); c.removeAttribute('transform'); return ser.serializeToString(c); };
        const num = (e, a) => +e.getAttribute(a);
        const tx = (e) => { const mm = /translate\(\s*(-?[\d.]+)/.exec(e.getAttribute('transform') || ''); return mm ? +mm[1] : 0; };
        const head = root.querySelector(':scope > [data-part="head"]');
        // Порядок звеньев в разметке — это глубина (хвост внизу, брюхо сверху).
        const parts = Array.from(root.children)
            .filter(e => e.hasAttribute('data-part') && e !== head)
            .map(e => ({ name: e.getAttribute('data-part'), at: -tx(e), svg: strip(e) }));
        // Круги силуэта — по одному на звено, от головы к хвосту.
        const clip = Array.from(svg.querySelectorAll('clipPath[id^="worm-hull-clip"] circle'));
        const outl = Array.from(svg.querySelectorAll('.worm-hull-outline circle'));
        const rimC = svg.querySelector('.worm-hull-rim circle'), rimG = svg.querySelector('.worm-hull-rim');
        const mask = Array.from(svg.querySelectorAll('mask[id^="worm-gut-mask"] circle'));
        const gutG = svg.querySelector('.worm-gut-tract'), tube = gutG && gutG.querySelector('path');
        if (!head || !clip.length || !outl.length) return null;
        const circles = clip.map((c, i) => ({ at: -num(c, 'cx'), r: num(c, 'r'),
            mask: mask[i] ? +(mask[i].getAttribute('opacity') || 0) : 0 }));
        const tailPath = root.querySelector('[data-part="tail"] .worm-part-shape');
        const tb = tailPath ? tailPath.getBBox() : null;
        const organs = model && model.anatomy && model.anatomy.enabled && model.anatomy.organs;
        return {
            defs: Array.from(svg.querySelectorAll('defs > *')).map(e => ser.serializeToString(e)).join(''),
            head: strip(head), parts, circles,
            // Хвост: от места крепления до кончика вдоль тела и толщина у основания.
            tail: tb ? { len: -tb.x, r: tb.height / 2 } : null,
            outline: { fill: outl[0].getAttribute('fill'), w: num(outl[0], 'r') - num(clip[0], 'r') },
            rim: rimC ? { fill: rimC.getAttribute('fill'), pad: num(rimC, 'r') - num(clip[0], 'r'),
                          opacity: rimG.getAttribute('opacity'), transform: rimG.getAttribute('transform') } : null,
            bridges: Array.from(svg.querySelectorAll('.worm-hull-bridges path')).map(e => e.getAttribute('fill')),
            rings: Array.from(svg.querySelectorAll('.worm-body-ring')).map(g => Array.from(g.children).map(e => ser.serializeToString(e)).join('')),
            waist: typeof WORM_HULL_WAIST_RATIO !== 'undefined' ? WORM_HULL_WAIST_RATIO : 0.2,
            gut: tube && organs && organs.tract ? {
                opacity: gutG.getAttribute('opacity'), maskFill: mask[0] ? mask[0].getAttribute('fill') : '#fff',
                tube: ['fill', 'stroke', 'stroke-width', 'opacity'].map(a => `${a}="${tube.getAttribute(a)}"`).join(' '),
                cfg: organs.tract
            } : null
        };
    },

    // ---------- ОСЬ ТЕЛА ----------
    // Черепаший шаг: от середины головы по единице модели, наклон — линейно
    // между точками bend. Длина дуги — в единицах гамака. base и tip —
    // основание и кончик хвоста этого червя.
    lieAxis(base, tip) {
        const L = this.HAMMOCK_LIE, out = [];
        const B = L.bend.map(([u, d]) => [u === 'base' ? base : u === 'tip' ? tip : u, d]);
        const deg = (u) => {
            if (u <= B[0][0]) return B[0][1];
            for (let i = 1; i < B.length; i++) if (u <= B[i][0]) return B[i - 1][1] + (B[i][1] - B[i - 1][1]) * (u - B[i - 1][0]) / (B[i][0] - B[i - 1][0]);
            return B[B.length - 1][1];
        };
        let x = L.at[0], y = L.at[1];
        for (let u = 0; u <= 320; u++) {
            out.push({ x, y, s: u * L.k });
            const a = deg(u + 0.5) * Math.PI / 180;
            x += Math.cos(a) * L.k; y += Math.sin(a) * L.k;
        }
        return out;
    },
    // Точка и направление оси на длине s (за концом — по касательной дальше).
    axisAt(ax, s) {
        let i = 1;
        while (i < ax.length - 1 && ax[i].s < s) i++;
        const a = ax[i - 1], b = ax[i], d = (b.s - a.s) || 1, t = (s - a.s) / d;
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, deg: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
    },

    // Раскладка: круги звеньев в единицах гамака (для ткани) и в единицах
    // модели (для рисунка; вся фигура рисуется в scale(k)).
    wormLay(kit) {
        if (!kit) return null;
        const last = kit.circles[kit.circles.length - 1];
        const k = this.HAMMOCK_LIE.k, ax = this.lieAxis(last.at, last.at + (kit.tail ? kit.tail.len : 34));
        const place = (at, r) => { const p = this.axisAt(ax, at * k); return { x: p.x / k, y: p.y / k, deg: p.deg, r }; };
        const circles = kit.circles.map(c => Object.assign(place(c.at, c.r), { mask: c.mask }));
        const names = ['head'].concat(kit.parts.map(q => q.name).filter(n => n !== 'tail')
            .sort((a, b) => kit.parts.find(q => q.name === a).at - kit.parts.find(q => q.name === b).at), ['tail']);
        // Для ткани — ещё точки по хвосту: он длинный, и ткань под кончиком
        // должна знать, где он.
        const body = circles.map((c, i) => ({ name: names[i] || 'tail', x: c.x * k, y: c.y * k, r: c.r * k }));
        if (kit.tail) {
            const base = kit.circles[kit.circles.length - 1];
            [0.35, 0.7].forEach(f => {
                const c = place(base.at + kit.tail.len * f, kit.tail.r * (1 - 0.6 * f));
                body.push({ name: 'tail', x: c.x * k, y: c.y * k, r: c.r * k });
            });
        }
        return { k, ax, circles, body, place };
    },
    hammockBody() { return this._layNow ? this._layNow.body : null; },

    // Разметка персонажа в гамаке (или пусто).
    wormInHammock(kit) {
        const L = this._layNow;
        if (!kit || !L) return '';
        const f = (v) => v.toFixed(2), C = L.circles, W = kit.outline.w, uid = this.uid('w');
        const bridge = (a, b, pad) => {
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
            const ra = a.r + pad, rb = b.r + pad;
            return `M${f(a.x + nx * ra)} ${f(a.y + ny * ra)}L${f(b.x + nx * rb)} ${f(b.y + ny * rb)}L${f(b.x - nx * rb)} ${f(b.y - ny * rb)}L${f(a.x - nx * ra)} ${f(a.y - ny * ra)}Z`;
        };
        // Силуэт тем же приёмом, что в worm-hull.js: круги + мосты с
        // перетяжкой (талией); контур — раздутая тёмная копия под телом,
        // кайма — светлая копия со сдвигом вниз-вправо.
        const shape = (pad, fill) => C.map(c => `<circle cx="${f(c.x)}" cy="${f(c.y)}" r="${f(c.r + pad)}"${fill ? ` fill="${fill}"` : ''}/>`).join('')
            + C.slice(1).map((b, i) => { const a = C[i], w = -Math.min(a.r, b.r) * kit.waist; return `<path d="${bridge(a, b, w + pad)}"${fill ? ` fill="${fill}"` : ''}/>`; }).join('');
        const out = [`<g transform="scale(${L.k})"><defs>${kit.defs}<clipPath id="${uid}c">${shape(0, '')}</clipPath>`];
        if (kit.gut) {
            out.push(`<mask id="${uid}m" maskUnits="userSpaceOnUse">${C.map(c => `<circle cx="${f(c.x)}" cy="${f(c.y)}" r="${f(c.r * 1.5)}" fill="${kit.gut.maskFill}" opacity="${c.mask.toFixed(3)}"/>`).join('')}</mask>`);
        }
        out.push('</defs>');
        out.push(`<g>${shape(W, kit.outline.fill)}</g>`);
        if (kit.rim) out.push(`<g opacity="${kit.rim.opacity}" transform="${kit.rim.transform}">${shape(kit.rim.pad, kit.rim.fill)}</g>`);
        out.push(C.slice(1).map((b, i) => { const a = C[i], w = -Math.min(a.r, b.r) * kit.waist; return `<path d="${bridge(a, b, w)}" fill="${kit.bridges[i] || 'none'}"/>`; }).join(''));
        // Звенья: в своих координатах тело шло к хвосту по −x — зеркало
        // разворачивает его по +x, поворот кладёт на ось.
        // Хвост — жёсткая капля: кладётся по направлению своей середины, а не
        // основания, иначе кончик отстаёт от подъёма оси.
        kit.parts.forEach(q => {
            const p = L.place(q.at, 0);
            const deg = q.name === 'tail' && kit.tail ? L.place(q.at + kit.tail.len * 0.5, 0).deg : p.deg;
            out.push(`<g transform="translate(${f(p.x)} ${f(p.y)}) rotate(${f(deg)}) scale(-1 1)">${q.svg}</g>`);
        });
        // Кишка — заново по новой оси (функции рендерера, worm-hull.js).
        if (kit.gut && typeof sampleBodyAxis === 'function' && typeof buildGutTractGeometry === 'function') {
            const g = kit.gut.cfg, axis = sampleBodyAxis(C, 3.4);
            const belly = C.reduce((a, c) => c.r > a.r ? c : a);
            const geom = buildGutTractGeometry(axis, belly, { phase: 0.4, width: g.width, bellyWidth: g.bellyWidth,
                wave: g.wave, bellyWave: g.bellyWave, waveLength: g.waveLength, loopDensity: g.loopDensity });
            out.push(`<g clip-path="url(#${uid}c)" mask="url(#${uid}m)" opacity="${kit.gut.opacity}"><path d="${geom.ribbon}" ${kit.gut.tube} stroke-linejoin="round"/></g>`);
        }
        // Кольца-перетяжки — в середину перекрытия соседних звеньев, поперёк оси.
        const rings = [];
        kit.rings.forEach((r, i) => {
            const a = C[i + 1], b = C[i + 2];
            if (!a || !b) return;
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, t = (a.r + (d - a.r - b.r) * 0.5) / d;
            rings.push(`<g transform="translate(${f(a.x + dx * t)} ${f(a.y + dy * t)}) rotate(${f(Math.atan2(dy, dx) * 180 / Math.PI)})">${r}</g>`);
        });
        out.push(`<g clip-path="url(#${uid}c)">${rings.join('')}</g>`);
        // Голова — на своём месте оси, повёрнута сама: лежит на подушке.
        const h = C[0];
        out.push(`<g transform="translate(${f(h.x)} ${f(h.y)}) rotate(${f(this.HAMMOCK_LIE.headRot)})">${kit.head}</g>`);
        out.push('</g>');
        return out.join('');
    },

    // ---------- ГАМАК: ТКАНЬ ПО ТЕЛУ ----------
    // Тело и ткань дают форму друг другу (игрок: «одно даёт форму другому»).
    // Тело уложено по провису (HAMMOCK_LIE), а ткань строится ПО ТЕЛУ —
    // форма ниже (hammockGeo); подушка — под затылком, на ткани; на изнанке
    // — тень от тела. Без рендерера — ровный провис, как раньше.
    // Порядок — глубина: изнанка → тень тела → подушка → червь → ближний борт.
    HAMMOCK_ENDS: { L: -55, R: 55, y: -64 },

    // Монотонная кубическая кривая через точки (x растёт): без выбросов
    // между точками — ткань не вздувается там, где её ничто не держит.
    monoSegs(pts) {
        const n = pts.length, d = [], m = new Array(n).fill(0);
        for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
        m[0] = d[0]; m[n - 1] = d[n - 2];
        for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
        const seg = [];
        for (let i = 0; i < n - 1; i++) {
            const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = (x1 - x0) / 3;
            seg.push([x0, y0, x0 + h, y0 + m[i] * h, x1 - h, y1 - m[i + 1] * h, x1, y1]);
        }
        return seg;
    },
    pathFwd(seg, move) {
        const f = (v) => v.toFixed(2);
        return (move ? `M${f(seg[0][0])} ${f(seg[0][1])}` : '') + seg.map(q => `C${f(q[2])} ${f(q[3])} ${f(q[4])} ${f(q[5])} ${f(q[6])} ${f(q[7])}`).join('');
    },
    pathBack(seg) {
        const f = (v) => v.toFixed(2);
        return seg.slice().reverse().map(q => `C${f(q[4])} ${f(q[5])} ${f(q[2])} ${f(q[3])} ${f(q[0])} ${f(q[1])}`).join('');
    },
    // ---------- ФОРМА ТКАНИ: НАТЯНУТАЯ ОГИБАЮЩАЯ ----------
    // Гамак под телом — это ткань под грузом. Ткань лежит НА теле (под ним
    // ей висеть нечему), а от колец к телу идёт почти прямыми натянутыми
    // линиями; самая низкая точка — под самым тяжёлым, под брюхом. Ровно это
    // и есть нижняя выпуклая оболочка колец и тела: верёвка, которой тело
    // обмотано снизу. Свой провис ткани, «к которому тело добавляется»
    // (вторая проба), давал под телом пустой мешок и дно посередине между
    // деревьями, а не под брюхом.
    //  * низ — оболочка звеньев снизу (+ толщина ткани) и подушки;
    //  * ближний борт — та же оболочка, но почти по середине звена
    //    (HAMMOCK_WRAP): ткань обнимает тело снизу, верх тела над бортом;
    //  * дальний борт — за телом, чуть выше середины звеньев.
    // Без снимка (нет рендерера) — ровный провис квадратичной кривой.
    HAMMOCK_SAG: { near: -28, bottom: -6, far: -45 },
    // Как высоко ткань обнимает звено, в долях его радиуса от середины:
    // ближний борт — ниже середины на near (0 — ровно по середине: нижняя
    // половина тела в ткани), дальний край — выше середины на far (виден за
    // телом: ткань обнимает его с обеих сторон). Борт на трети ниже середины
    // (первая проба оболочки) давал ремень вместо полотна.
    HAMMOCK_WRAP: { near: 0.05, nearTail: 0.45, far: 0.7 },
    // Нижняя выпуклая оболочка (y вниз): цепь под всеми точками, выгнутая вниз.
    lowerHull(pts) {
        pts.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
        const h = [];
        const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
        pts.forEach(p => {
            while (h.length >= 2 && cr(h[h.length - 2], h[h.length - 1], p) >= 0) h.pop();
            h.push(p);
        });
        // Слишком близкие вершины (на дугах) путают кривую — через 2 единицы.
        return h.filter((p, i) => i === 0 || i === h.length - 1 || p[0] - h[i - 1][0] >= 0.5);
    },
    // Ткань между опорами (кольца, звенья) провисает и сама: каждое ребро
    // оболочки прогибается вниз на долю своей длины. Иначе от хвоста до
    // кольца и в низу под брюхом — прямые отрезки, острый угол: так висит
    // трос, а не полотно.
    HAMMOCK_SAG_EDGE: 0.05,
    sagHull(h) {
        const out = [h[0]], c = this.HAMMOCK_SAG_EDGE;
        for (let i = 1; i < h.length; i++) {
            const a = h[i - 1], b = h[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(len / 3);
            for (let j = 1; j < n; j++) {
                const t = j / n;
                out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * c * len * t * (1 - t)]);
            }
            out.push(b);
        }
        return out;
    },
    hammockGeo(body) {
        const E = this.HAMMOCK_ENDS, C = this.HAMMOCK_SAG, L = [E.L, E.y], R = [E.R, E.y];
        const quad = (cy) => {
            const out = [];
            for (let x = E.L; x <= E.R + 0.01; x += 5) { const t = (x - E.L) / (E.R - E.L); out.push([x, E.y * (1 - t) * (1 - t) + 2 * t * (1 - t) * cy + E.y * t * t]); }
            return out;
        };
        if (!body) return { near: quad(C.near), bottom: quad(C.bottom), far: quad(C.far), pillow: { x: -41, y: -59, rx: 12, ry: 6, rot: 14 } };
        const h = body[0], segs = body.slice(1), Q = this.HAMMOCK_LIE.pillow;
        const pillow = { x: h.x + Q[0], y: h.y + Q[1], rx: Q[2], ry: Q[3], rot: Q[4] };
        // Нижняя половина эллипса точками.
        const half = (cx, cy, rx, ry, out) => {
            for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
        };
        const bottom = [L.slice(), R.slice()], near = [L.slice(), R.slice()], far = [L.slice(), R.slice()];
        half(pillow.x, pillow.y, pillow.rx, pillow.ry + 1.2, bottom);
        half(pillow.x, pillow.y, pillow.rx, pillow.ry * 0.3, near);
        const F = this.HAMMOCK_WRAP;
        segs.forEach(q => {
            const tail = q.name === 'tail';
            half(q.x, q.y, q.r, q.r + 1.2, bottom);
            half(q.x, q.y, q.r, q.r * (tail ? F.nearTail : F.near), near);
            if (!tail) far.push([q.x - q.r * 0.9, q.y - q.r * F.far], [q.x + q.r * 0.9, q.y - q.r * F.far]);
        });
        return { near: this.sagHull(this.lowerHull(near)), bottom: this.sagHull(this.lowerHull(bottom)), far: this.sagHull(this.lowerHull(far)), pillow };
    },

    hammock(rng) {
        const k = PALETTE.garden, lw = this.lw(), E = this.HAMMOCK_ENDS;
        this._layNow = this.wormLay(this._snapNow);
        const body = this.hammockBody(), G = this.hammockGeo(body);
        const nS = this.monoSegs(G.near), bS = this.monoSegs(G.bottom), fS = this.monoSegs(G.far);
        const front = this.pathFwd(nS, true) + this.pathBack(bS) + 'Z';
        const inner = this.pathFwd(fS, true) + this.pathBack(nS) + 'Z';
        const above = this.pathFwd(nS, true) + `L${E.R} -130 L${E.L} -130 Z`;
        const yLow = Math.max.apply(null, G.bottom.map(p => p[1]));
        const xLow = G.bottom.reduce((a, p) => p[1] > a[1] ? p : a)[0];
        const out = [this.groundShadow(70, 40)];
        out.push(`<g transform="translate(-62 0)">${this.tree('oak', gdRng(901))}</g>`);
        out.push(`<g transform="translate(62 0)">${this.tree('apple', gdRng(902))}</g>`);
        // Тень гамака на траве — под самым тяжёлым местом гуще.
        out.push(`<ellipse cx="${(xLow + 8).toFixed(1)}" cy="3" rx="48" ry="5.5" fill="${gdA(k.shadow, 0.24)}"/>`);
        const cid = this.uid('h');
        // Полосы сгущаются к кольцам: там ткань собрана в горсть, а в
        // середине тело её распирает (раньше — равные полосы, ткань без натяга).
        const stripes = [], sc = [k.cloth.warm, k.cloth.pale, k.cloth.red, k.cloth.pale], N = 14;
        const xs = (i) => E.L + (E.R - E.L) * (0.5 - 0.5 * Math.cos(Math.PI * i / N));
        for (let i = 0; i < N; i++) {
            stripes.push(`<rect x="${xs(i).toFixed(2)}" y="-130" width="${(xs(i + 1) - xs(i) + 0.3).toFixed(2)}" height="140" fill="${sc[i % 4]}"/>`);
        }
        const S = stripes.join('');
        out.push(`<defs><clipPath id="${cid}"><path d="${front}"/></clipPath>
            <clipPath id="${cid}i"><path d="${inner}"/></clipPath>
            <clipPath id="${cid}a"><path d="${above}"/></clipPath>
            <linearGradient id="${cid}g" x1="0" y1="${(yLow - 30).toFixed(1)}" x2="0" y2="${yLow.toFixed(1)}" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${k.cloud.lit}" stop-opacity="0.22"/><stop offset="1" stop-color="${k.shadow}" stop-opacity="0.42"/>
            </linearGradient></defs>`);
        // Верёвки веером от ткани к стволам.
        const rope = this.inkOf(k.burlap[700], 0.5), yE = E.y;
        out.push(`<path d="M${E.L} ${yE} L-58 -76 M${E.L} ${yE} L-57 -70 M${E.L} ${yE + 2} L-58 -66
                         M${E.R} ${yE} L58 -76 M${E.R} ${yE} L57 -70 M${E.R} ${yE + 2} L58 -66"
                        stroke="${rope}" stroke-width="${(lw * 0.9).toFixed(2)}" fill="none"/>`);
        // Изнанка: те же полосы в тени, и на ней — тень лежащего тела.
        const sh = body ? body.slice(1).map(q => `<ellipse cx="${(q.x + q.r * 0.35).toFixed(1)}" cy="${(q.y + q.r * 0.25).toFixed(1)}" rx="${(q.r * 1.15).toFixed(1)}" ry="${(q.r * 0.9).toFixed(1)}"/>`).join('') : '';
        out.push(`<g clip-path="url(#${cid}i)">${S}<rect x="${E.L}" y="-130" width="${E.R - E.L}" height="140" fill="${gdA(k.shadow, 0.45)}"/>
            <g fill="${gdA(k.shadow, 0.35)}">${sh}</g></g>`);
        // Подушка под головой — лежит на ткани, голова её примяла.
        const Pw = G.pillow;
        out.push(`<ellipse cx="${Pw.x.toFixed(1)}" cy="${Pw.y.toFixed(1)}" rx="${Pw.rx.toFixed(1)}" ry="${Pw.ry.toFixed(1)}" transform="rotate(${Pw.rot} ${Pw.x.toFixed(1)} ${Pw.y.toFixed(1)})"
            fill="${k.cloth.pale}" stroke="${this.inkOf(k.cloth.pale, 0.45)}" stroke-width="${(lw * 0.8).toFixed(2)}"/>`);
        // Сам персонаж — снимок модели. Ниже ближнего борта его не видно:
        // лежит В гамаке.
        out.push(this.wormInHammock(this._snapNow));
        // Ближний борт.
        out.push(`<g clip-path="url(#${cid})">${S}<rect x="${E.L}" y="-130" width="${E.R - E.L}" height="140" fill="url(#${cid}g)"/>
            <path d="${this.pathFwd(nS, true)}" transform="translate(0 1.6)" stroke="${k.shadow}" stroke-width="${(lw * 3).toFixed(2)}" fill="none" opacity="0.24"/></g>`);
        out.push(`<path d="${front}" fill="none" stroke="${this.inkOf(k.cloth.red, 0.35)}" stroke-width="${lw.toFixed(2)}" stroke-linejoin="round"/>`);
        return out.join('');
    },
});
