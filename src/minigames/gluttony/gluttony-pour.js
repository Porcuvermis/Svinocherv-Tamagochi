// ================= ЧРЕВОУГОДИЕ: НАЛИВ =================
// План 35, п. 10. Продолжение GluttonyMinigame. Жил в gluttony-cook.js и
// вынесен, когда налив дорос до уровня лейки сада.
//
// Налив — не «держишь над кастрюлей, и уровень растёт», а работа руки:
// бутыль над кастрюлей опрокидывается пружиной (чуть перелетает и
// качается), пробка на петле откидывается, жидкость в бутыли уходит
// (горизонт её — по миру, а не по наклонённому стеклу), струя с бликом бьёт
// в поверхность, оттуда брызги и круги, поверхность растёт с мениском у
// стенки; отвели — с горлышка ещё капает. Кран — то же, только без пробки и
// без наклона: льёт, как только головку поднесли.
//
// Струя и брызги — общие движки игры (src/core/liquid-stream.js,
// liquid-spray.js): вода в кастрюлю льётся так же, как из лейки на грядку.
//
// Один цикл (pourTick) ведёт всё сразу: сосуд в руке, пробки, уровень,
// струю, брызги. Крутится, пока есть что двигать, и сам гаснет.
Object.assign(GluttonyMinigame, {
    // Пружина наклона — та же, что у лейки сада (sloth-pour.js).
    TILT_K: 170,
    TILT_D: 15,
    // С какой доли наклона бутыль льёт: из стоящей не течёт.
    FLOW_AT: 0.82,
    // Пробка откидывается, когда бутыль наклонили на столько градусов, и
    // встаёт на сколько. Откинутая совсем (140°) висела в стороне от
    // горлышка и читалась оторванной; торчком на петле — крышкой.
    CORK_AT: 35,
    CORK_OPEN: 125,
    // Струя долетает до поверхности не сразу: брызги — после этого.
    FALL_MS: 230,

    buildBottles() {
        const host = this.el('kt-bottles');
        if (!host) return;
        host.innerHTML = '';
        const pantry = (GameState.data && GameState.data.pantry) || {};
        const spots = KITCHEN_ART.SLOTS.bottles;
        let i = 0;
        // Бутыль — спрайт со СВОЕГО места (KITCHEN_ART.bottle(key, empty, i)):
        // рисунок знает, где стоит бутыль, — перспектива у каждой своя.
        Object.keys(KITCHEN.liquids).forEach(key => {
            if (KITCHEN.liquids[key].tap) return;   // вода — это кран, не бутыль
            const spot = spots[i] || spots[0];
            const empty = !(pantry[key] > 0);
            const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            g.setAttribute('class', 'kt-bottle');
            g.dataset.key = key;
            g.innerHTML = KITCHEN_ART.bottle(key, empty, i);
            g.dataset.i = String(i);
            if (empty) g.dataset.empty = '1';
            g.dataset.home = JSON.stringify(spot);
            g.dataset.scale = String(spot.s);
            // Сколько жидкости в бутыли (доля) и пробка: угол, скорость, цель.
            g._f = empty ? 0 : 1;
            g._cork = { a: 0, v: 0, to: 0 };
            this.moveTo(g, spot, 0, spot.s);
            host.appendChild(g);
            i++;
        });
    },

    // Пустое стекло под жидкостью нужно, только когда бутыль начинают
    // опустошать: печётся у раковины, пока игрок тянется к ней, или в миг
    // захвата, если не успело.
    warmBottles() {
        document.querySelectorAll('#kt-bottles .kt-bottle').forEach(g => this.bottleGlass(g));
    },
    bottleGlass(g) {
        const host = g && g.querySelector('.kt-bglass');
        if (host && !host.firstChild) host.innerHTML = KITCHEN_ART.bottleGlass(g.dataset.key, +g.dataset.i);
    },

    // Зона кастрюли нарочно ВЫШЕ неё: жидкость держат НАД кастрюлей и льют,
    // а не вставляют внутрь. Так это и делают руками.
    overPot(p) {
        const z = this.potS().zone;
        return p.x > z.x && p.x < z.x + z.w && p.y > z.y && p.y < z.y + z.h;
    },

    // ---------- СОСУД В РУКЕ ----------
    // Палец только сообщает, где он и над кастрюлей ли (gluttony-input.js);
    // как сосуд наклоняется и льёт, решает цикл — иначе неподвижный палец
    // означал бы неподвижную, «замёрзшую» бутыль.
    //
    // Над кастрюлей должно оказаться горлышко, а не палец: бутыль держат за
    // середину, и горлышко опрокинутой бутыли — заметно в стороне. Палец над
    // кастрюлей лил бы мимо её середины, а бутыль приходилось бы заносить
    // дальше, чем просит глаз.
    holdVessel(d, p) {
        d.p = p;
        d.over = this.overPot(this.vesselTip(d, p));
        this.pourLoop();
    },
    vesselTip(d, p) {
        if (d.kind === 'hose') {
            const H = this.hose();
            return { x: p.x + (H.out.x - H.pivot.x) * H.zoom, y: p.y };
        }
        return { x: p.x + KITCHEN_ART.BOTTLE_NECK * Math.sin(this.POUR_TILT * Math.PI / 180) * (d.grab || 1), y: p.y };
    },

    pourLoop() {
        if (this.pourRafId) return;
        this.pourLastTick = null;
        this.pourRafId = requestAnimationFrame(t => this.pourTick(t));
    },

    // dropOwed — горки, которые ещё сыплются (gluttony-drop.js): уровень
    // растёт по мере падения кусков, а не скачком.
    potLevel() { return Math.min(1, ((this.pourLevel || 0) + (this.inPot.length - (this.dropOwed || 0)) * 22) / 140) * (1 - (this.potLost || 0)); },

    pourTick(now) {
        if (!this.pourLastTick) this.pourLastTick = now;
        const dt = Math.min(0.05, (now - this.pourLastTick) / 1000);
        this.pourLastTick = now;
        const d = this.drag && (this.drag.kind === 'bottle' || this.drag.kind === 'hose') ? this.drag : null;
        let busy = 0, flow = false;

        if (d && d.p) {
            busy++;
            if (d.kind === 'bottle') {
                // Наклон — пружина, а не догонялка: бутыль чуть перелетает и
                // качается, как настоящая в руке.
                const target = d.over ? this.POUR_TILT : 0;
                d.tv = (d.tv || 0) + (this.TILT_K * (target - (d.tilt || 0)) - this.TILT_D * (d.tv || 0)) * dt;
                d.tilt = (d.tilt || 0) + d.tv * dt;
                this.moveTo(d.node, d.p, d.tilt, d.grab);
                if (Math.abs(d.tilt) > this.CORK_AT) this.corkTo(d.node, true);
                flow = d.over && Math.abs(d.tilt) > Math.abs(this.POUR_TILT) * this.FLOW_AT;
            } else {
                flow = d.over;
            }
            flow = flow && !this.liquid && !this.locked;
        }

        if (flow && !this.pouring) this.startPour(d);
        if (!flow && this.pouring) this.stopPour();

        if (this.pouring) {
            this.pouring.from = d.p;
            this.pouring.tilt = d.tilt || 0;
            this.pourLevel = Math.min(this.POUR_FULL, (this.pourLevel || 0) + this.POUR_RATE_PER_SEC * dt);
            this.updatePotLevel();
            if (d.kind === 'bottle') d.node._f = Math.max(0, d.node._f - this.POUR_RATE_PER_SEC * dt / this.POUR_FULL);
            if (this.pourLevel >= this.POUR_FULL && !this.liquid) {
                this.liquid = this.pouring.key;
                if (d.kind === 'bottle') d.node._f = 0;
                this.finishPour();
            }
        }
        if (d && d.kind === 'bottle') this.bottleLevel(d.node, d.tilt || 0);

        busy += this.corkTick(dt);
        busy += this.hoseTick(dt);
        const src = this.pouring ? this.pourSource() : null;
        const at = this.potAt || 'stove', from = src || (this.splash && this.splash.last);
        // Под горлышко и чуть вперёд по ходу: жидкость выходит с разгоном.
        const tgt = KITCHEN_ART.potToScene(at, KITCHEN_ART.potImpact(this.potLevel(),
            from ? KITCHEN_ART.sceneToPot(at, { x: from.x + (from.dx || 0) * 10, y: from.y }).x : null));
        busy += this.streamTick(this.potStream, dt, src, src ? tgt : null);
        busy += this.splashTick(dt, now, src, tgt);
        busy += this.dropTick(dt, now);
        busy += this.stirTick(dt, now);

        if (busy > 0) {
            this.pourRafId = requestAnimationFrame(t => this.pourTick(t));
        } else {
            this.pourRafId = null;
            this.pourLastTick = null;
        }
    },

    // Откуда именно бьёт струя. У крана это выход лейки, у бутыли — её
    // горлышко, а горлышко ездит вместе с наклоном: бутыль над кастрюлей
    // ОПРОКИДЫВАЮТ, а не держат стоймя, иначе жидкость идёт из закрытой
    // пробки.
    pourSource() {
        if (!this.pouring) return null;
        const p = this.pouring.from;
        if (this.pouring.kind === 'hose') {
            // Лейка: выход под ней, льёт строго вниз. Смещение выхода от
            // точки захвата растёт вместе с увеличением лейки в руке.
            const H = this.hose();
            // w — струя толще бутылочной: лейка шире горлышка.
            return {
                x: p.x + (H.out.x - H.pivot.x) * H.zoom,
                y: p.y + (H.out.y - H.pivot.y) * H.zoom - 2,
                dx: 0, dy: 1, w: 1.35
            };
        }
        const a = this.pouring.tilt * Math.PI / 180;
        const sc = this.pouring.scale || 0.6;
        const sin = Math.sin(a), cos = Math.cos(a);
        // Чуть внутри горлышка (0.88 полувысоты, срез горлышка — 0.92):
        // струя набухает от точки, и вышедшая ровно из среза начиналась бы
        // в воздухе с зазором — бутыль рисуется поверх и прячет набухание.
        const n = KITCHEN_ART.BOTTLE_NECK * 0.88 * sc;
        return {
            x: p.x + n * sin,
            y: p.y - n * cos,
            dx: sin,
            dy: -cos
        };
    },

    startPour(d) {
        if (this.liquid || !d) return;
        const key = d.kind === 'hose' ? 'water' : d.node.dataset.key;
        this.pouring = { key, from: d.p, kind: d.kind, scale: d.grab, tilt: d.tilt || 0 };
        this.liquidColors(key);
        this.streamColor(this.potStream, key);
    },

    stopPour() {
        this.pouring = null;
    },

    // Цвет налитого — один на струю, брызги, круги, поверхность, мениск.
    liquidColors(key) {
        const L = KITCHEN_ART.liquid(key), g = this.el('kt-fill-g');
        if (g) {
            const st = g.querySelectorAll('stop');
            st[0].setAttribute('stop-color', L.hi);
            st[1].setAttribute('stop-color', L[500]);
            st[2].setAttribute('stop-color', L.lo);
        }
        this.setAttr('kt-pot-men', { stroke: L.hi });
        this.setAttr('kt-pot-glint', { fill: L.hi });
        this.sprayInit();
        LiquidSpray.color(this.potSpray, L.hi);
    },

    // Кастрюля налита — дальше лить некуда, и держать сосуд незачем. Игра
    // забирает его сама: струя иссякает, сосуд возвращается на место, а
    // управление на это время отбирается. Иначе игрок стоит и льёт в полную
    // кастрюлю, а картинка делает вид, что что-то происходит.
    finishPour() {
        const d = this.drag;
        this.stopPour();
        this.drag = null;
        // Палец ещё на экране, но onUp уже ничего не застанет: подсветку
        // кастрюли снимаем здесь, иначе она горит до конца игры.
        this.el('kt-pot').classList.remove('kt-target');
        this.locked = true;
        if (d) this.returnVessel(d);
        // Сосуд вернулся — в руки прилетает доска с горками (gluttony-sink.js).
        setTimeout(() => { this.locked = false; this.bringBoard(); }, 520);
    },

    // Сосуд на своё место: бутыль — на подоконник, лейка — обратно в кран.
    // Одна дорога и для отпускания пальцем, и для автоматического конца
    // налива.
    returnVessel(d) {
        if (!d || !d.node) return;
        d.node.classList.remove('kt-dragging');
        this.pourLoop();
        if (d.kind === 'hose') {
            // Лейка едет в излив, шланг втягивается за ней (hoseTick).
            if (d.p) this.hoseBack = { from: d.p, t: 0 };
            this.pourLoop();
            return;
        }
        if (d.kind === 'bottle') {
            const g = d.node;
            if (this.liquid === g.dataset.key) g.dataset.empty = '1';
            this.moveTo(g, d.home, 0, d.scale);
            // Встала стоймя — горизонт жидкости по стеклу, пробка на место.
            setTimeout(() => { this.bottleLevel(g, 0); this.corkTo(g, false); this.pourLoop(); }, 440);
        }
    },

    // ---------- ЛЕЙКА КРАНА НА ШЛАНГЕ ----------
    // p — где середина лейки (сцена), zoom — во сколько она выросла.
    // Лейка в руке ПОДРАСТАЕТ — ровно как продукт, взятый с полки: иначе
    // она теряется под пальцем. Масштаб — вокруг СВОЕЙ середины: лейка
    // нарисована в координатах сцены, и простой scale унёс бы её в другой
    // конец кухни.
    hoseAt(p, zoom) {
        const H = this.hose(), A = H.anchor, home = Math.hypot(p.x - H.pivot.x, p.y - H.pivot.y) < 0.5 && zoom === 1;
        this.el('kt-nozzle').setAttribute('transform', home ? '' :
            `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${zoom.toFixed(3)}) translate(${-H.pivot.x} ${-H.pivot.y})`);
        // Шланг ПРОВИСАЕТ, и чем дальше вытянут, тем глубже: при ровном
        // провисе он читался бельевой верёвкой, а у излива петля в 70
        // единиц болталась под самой вернувшейся лейкой. Из излива он
        // выходит вниз, в лейку входит СВЕРХУ — как у настоящей; одним
        // изгибом (Q) он подходил к лейке снизу сбоку и казался прилепленным.
        const ex = p.x, ey = p.y - (H.pivot.y - A.y) * zoom, len = Math.hypot(ex - A.x, ey - A.y);
        const sag = Math.min(70, len * 0.55), up = Math.min(16, len * 0.2) * zoom;
        this.el('kt-hose-line').setAttribute('d', len < 1 ? '' :
            `M${A.x.toFixed(1)} ${A.y.toFixed(1)} C${(A.x + (ex - A.x) * 0.15).toFixed(1)} ${(Math.max(A.y, ey) + sag).toFixed(1)} ` +
            `${ex.toFixed(1)} ${(ey - up).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
    },
    // Возврат лейки: доезжает с лёгким перелётом и уменьшается обратно.
    hoseTick(dt) {
        const b = this.hoseBack;
        if (!b) return 0;
        b.t = Math.min(1, b.t + dt / 0.38);
        const H = this.hose(), t = b.t, e = 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
        this.hoseAt({ x: b.from.x + (H.pivot.x - b.from.x) * e, y: b.from.y + (H.pivot.y - b.from.y) * e },
            H.zoom + (1 - H.zoom) * Math.min(1, t * 1.4));
        if (t >= 1) { this.hoseBack = null; this.hoseAt(H.pivot, 1); return 0; }
        return 1;
    },

    // ---------- БУТЫЛЬ ИЗНУТРИ ----------
    // Жидкость — полный рисунок, обрезанный горизонтом. Горизонт идёт по
    // МИРУ: в координатах наклонённой бутыли это прямая под углом −наклон.
    // Где он проходит, считается грубо, но честно в крайних случаях: стоймя
    // жидкость стоит от дна, вверх дном — от горлышка, а между ними (бутыль
    // лежит) переход за пару десятков градусов, которые пружина проскакивает
    // за мгновение.
    bottleLevel(g, tilt) {
        const clip = g && g.querySelector('clipPath path');
        if (!clip) return;
        const f = g._f == null ? 1 : g._f;
        const key = f.toFixed(3) + '/' + tilt.toFixed(1);
        if (clip.dataset.k === key) return;
        clip.dataset.k = key;
        if (f >= 1) { clip.setAttribute('d', 'M-999 -999 H999 V999 H-999 Z'); return; }
        if (f <= 0) { clip.setAttribute('d', 'M0 0 Z'); return; }
        // Мерило — от дна до уровня полной бутыли (налита в горло), а не до
        // пробки: иначе первые проценты налива уровень стоял бы на месте.
        const G = KitchenRoomSprites.bottleGeo(+g.dataset.i), len = G.bottom - G.liqTop;
        const a = Math.abs(tilt), w = Math.max(0, Math.min(1, (a - 70) / 40)), sw = w * w * (3 - 2 * w);
        const qy = (G.bottom - f * len) * (1 - sw) + (G.liqTop + f * len) * sw;
        const t = tilt * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), B = 999;
        // l — вдоль горизонта, n — вниз по миру (в координатах бутыли).
        const lx = c, ly = -s, nx = s, ny = c;
        const P = (u, v) => `${(lx * u + nx * v).toFixed(1)} ${(qy + ly * u + ny * v).toFixed(1)}`;
        clip.setAttribute('d', `M${P(-B, 0)} L${P(B, 0)} L${P(B, B)} L${P(-B, B)} Z`);
    },

    // ---------- ПРОБКА ----------
    // Пробка на петле у края горлышка: откидывается с пружиной; на место —
    // когда бутыль встала на подоконник.
    corkTo(g, open) {
        const k = g && g._cork;
        if (!k) return;
        const to = open ? this.CORK_OPEN : 0;
        if (k.to === to) return;
        k.to = to;
        if (open && typeof Haptics !== 'undefined') Haptics.impact('light');
        this.pourLoop();
    },
    corkTick(dt) {
        let n = 0;
        document.querySelectorAll('#kt-bottles .kt-bottle').forEach(g => {
            const k = g._cork;
            if (!k || (Math.abs(k.to - k.a) < 0.3 && Math.abs(k.v) < 2)) return;
            n++;
            k.v += (260 * (k.to - k.a) - 16 * k.v) * dt;
            k.a += k.v * dt;
            if (Math.abs(k.to - k.a) < 0.3 && Math.abs(k.v) < 2) { k.a = k.to; k.v = 0; }
            // Петля — на верхнем боку наклонённой бутыли: пробка откидывается
            // вверх, прочь от струи.
            const side = this.POUR_TILT > 0 ? -1 : 1;
            const G = g._geo || (g._geo = KitchenRoomSprites.bottleGeo(+g.dataset.i));
            const h = side > 0 ? G.hingeR : G.hingeL;
            const el = g.querySelector('.kt-cork');
            if (el) el.setAttribute('transform', k.a ? `rotate(${(k.a * side).toFixed(1)} ${h.x.toFixed(1)} ${h.y.toFixed(1)})` : '');
        });
        return n;
    },

    // ---------- БРЫЗГИ И КРУГИ ----------
    // Капли летят над кастрюлей (сцена, вне обрезки), круги расходятся по
    // самой поверхности (рисунок кастрюли, под обрезкой по ободу). Капля,
    // упав, оставляет круг там, где упала, — через перевод координат.
    sprayInit() {
        if (this.potSpray && this.potSpray.layer && this.potSpray.layer.isConnected) return;
        const L = KITCHEN_ART.liquid('broth');
        this.potRings = LiquidSpray.make(this.el('kt-pot-rings'), { color: ktScene().frame.hi, drops: 0, rings: 14,
            ringMs: 650, ringRx: [1.5, 14], ringW: 1.3 });
        this.potSpray = LiquidSpray.make(this.el('kt-pour-spray'), { color: L.hi, drops: 44, rings: 0,
            gravity: 480, onLand: (x, y) => this.potRing(x, y, 0.55) });
    },
    potRing(x, y, s) {
        const q = KITCHEN_ART.sceneToPot(this.potAt || 'stove', { x, y });
        const box = KITCHEN_ART.potSurfaceBox(this.potLevel());
        if (!box) return;
        LiquidSpray.ring(this.potRings, q.x, q.y, s, box.ry / box.rx);
    },

    splashTick(dt, now, src, tgt) {
        this.sprayInit();
        const S = this.splash || (this.splash = { onAt: 0, offAt: -1e9, acc: 0, racc: 0, hap: 0, drip: 0, dacc: 0, last: null, over: false });
        if (src) {
            if (!S.onAt) S.onAt = now;
            S.last = src;
            S.over = true;
        } else if (S.onAt) {
            // Перестало литься — с горлышка ещё капает, всё реже.
            S.offAt = now;
            S.onAt = 0;
            S.drip = 0.65;
        }
        const level = this.potLevel(), box = KITCHEN_ART.potSurfaceBox(level), rnd = Math.random;
        const hitting = box && ((S.onAt && now - S.onAt > this.FALL_MS) || (!S.onAt && now - S.offAt < this.FALL_MS));
        if (hitting) {
            const k = KITCHEN_ART.potPlace(this.potAt || 'stove').k, ry = box.ry * k;
            // Отскоки — во все стороны и вверх, падают на поверхность рядом.
            for (S.acc += dt * 30; S.acc >= 1; S.acc--) {
                LiquidSpray.drop(this.potSpray, tgt.x + (rnd() - 0.5) * 4, tgt.y - 1,
                    (rnd() - 0.5) * 90, -(45 + rnd() * 85), 1.1 + rnd() * 1.1,
                    tgt.y + (rnd() - 0.35) * ry * 0.7, rnd() < 0.45);
            }
            // Круги от удара струи — у места удара, с разбросом.
            for (S.racc += dt * 7; S.racc >= 1; S.racc--) {
                this.potRing(tgt.x + (rnd() - 0.5) * 6, tgt.y + (rnd() - 0.5) * 2, 0.8 + rnd() * 0.5);
            }
            // Поверхность под струёй неспокойна: блик дрожит.
            this.glintWobble(now);
            // Мелкая дробь в пальце — льётся, а не стоит.
            if (now - S.hap > 200 && typeof Haptics !== 'undefined') { Haptics.tick(); S.hap = now; }
        } else {
            S.acc = 0;
            S.racc = 0;
        }
        if (!src && S.drip > 0 && S.last) {
            S.drip -= dt;
            S.dacc += dt;
            if (S.dacc > 0.08 + (0.65 - S.drip) * 0.4) {
                S.dacc = 0;
                const p = S.last;
                LiquidSpray.drop(this.potSpray, p.x + (rnd() - 0.5) * 2, p.y + 1, 0, 25, 1.4 + rnd() * 0.5,
                    tgt.y + rnd() * 2, true);
            }
        }
        return LiquidSpray.tick(this.potSpray, dt) + LiquidSpray.tick(this.potRings, dt) + (S.drip > 0 ? 1 : 0);
    },

    // ---------- ПОВЕРХНОСТЬ ----------
    // Уровень, мениск у стенки и блик окна — по одной поверхности
    // (KITCHEN_ART.potSurface / potSurfaceBox).
    updatePotLevel() {
        const fill = this.el('kt-pot-fill');
        if (!fill) return;
        const level = this.potLevel(), d = KITCHEN_ART.potSurface(level);
        fill.setAttribute('d', d);
        this.setAttr('kt-pot-men', { d });
        const box = KITCHEN_ART.potSurfaceBox(level), gl = this.el('kt-pot-glint');
        if (gl) {
            if (!box) gl.setAttribute('opacity', '0');
            else {
                gl.setAttribute('cx', (box.x - box.rx * 0.22).toFixed(1));
                gl.setAttribute('cy', (box.y - box.ry * 0.42).toFixed(1));
                gl.setAttribute('rx', (box.rx * 0.42).toFixed(1));
                gl.setAttribute('ry', (box.ry * 0.2).toFixed(1));
                gl.setAttribute('opacity', '0.32');
                gl.removeAttribute('transform');
            }
        }
        this.potBubbles(level);
    },
    glintWobble(now) {
        const gl = this.el('kt-pot-glint');
        if (!gl || gl.getAttribute('opacity') === '0') return;
        const cx = +gl.getAttribute('cx'), cy = +gl.getAttribute('cy');
        const s = 1 + 0.08 * Math.sin(now / 55) + 0.04 * Math.sin(now / 23);
        gl.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${s.toFixed(3)} ${(2 - s).toFixed(3)}) translate(${(-cx).toFixed(1)} ${(-cy).toFixed(1)})`);
    },

    clearPour() {
        this.stopPour();
        this.streamClear(this.potStream);
        LiquidSpray.clear(this.potSpray);
        LiquidSpray.clear(this.potRings);
        this.splash = null;
        this.hoseBack = null;
        if (this.el('kt-nozzle')) this.hoseAt(this.hose().pivot, 1);
        this.clearDrop();
    },
});
