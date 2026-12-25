// ================= КУХНЯ: ПОСТАНОВКА РАЗГРОМА =================
// План 35, п. 2.9. Что бензопила ломает и когда. Игрок держит палец — идёт
// время постановки (T); отпустил — пила отходит и тарахтит, время стоит.
//
//   1. ПРОДУКТЫ  рвёт по одному, справа налево: клочья, сок на стекло камеры;
//   2. ДОСКА     удар торцом, трещины, проход вдоль — доска летит кусками;
//   3. КУХНЯ     по инерции уносит вверх: дверца на одной петле, отлетает
//                кафель, искры по мойке;
//   4. СТОЛ      выгрызает кромку, замах в замедлении — и стол пополам.
// Дальше палец уже не нужен: пилу отбрасывает, она падает на стол, с неба
// прилетает огрызок доски, и на него шлёпается по горке нарезки.
//
// Путь пилы — кадры (keys), между ними гладкая кривая; удары привязаны к
// тем же секундам. Поэтому «хаос» каждый раз попадает точно туда, где дыра.
const KitchenWreckShow = {
    L: 142,                // от оси до носа шины
    END: 5.25,             // удар, который ломает стол; до него нужен палец
    LAST: 7.6,             // занавес
    Y: 614,                // где лежат продукты

    // items: [{ o, key, x, y, s }] справа налево; game — GluttonyMinigame.
    start(game, items, from) {
        const W = KitchenWreck, P = KitchenWreckPaint;
        W.open();
        Object.assign(this, { game, items, T: 0, h: 1, held: true, revs: 1.4, chain: 0, trail: [], ev: 0, acc: {}, stub: null, door: null, stuck: 0, buzz: 0 });
        this.keys = this.path(from);
        this.events = this.script().sort((a, b) => a[0] - b[0]);
        this.pose = { x: from.x, y: from.y, a: from.a };
        items.forEach(q => { q.torn = P.torn(q.key, q.x, q.y, q.s); });
        W.tick = (d, dt) => this.tick(d, dt);
        W.actors = (g, k) => this.actors(g, k);
        // Мотор схватил: дым, хлопок из глушителя.
        W.puff('smoke', 9, from.x + 14, from.y + 30, { dir: -1.2, v: 190, s: 46, ttl: 1 });
        W.fire(14, from.x + 14, from.y + 34, { dir: 1.2, spread: 0.7, v: 420, ttl: 0.35 });
        W.hit(5, { zoom: 0.02 });
    },

    // ================= ПУТЬ =================
    // tip — нос шины в точке, шина под углом deg (0 — лежит носом влево,
    // −90 — отвесно вниз); at — где ось. Углы копятся: −450 — полный оборот.
    path(from) {
        const L = this.L, tip = (t, x, y, deg) => { const r = deg * Math.PI / 180; return { t, x: x + Math.cos(r) * L, y: y + Math.sin(r) * L, a: deg }; }, at = (t, x, y, a) => ({ t, x, y, a });
        const K = [at(0, from.x, from.y, from.a), at(0.14, from.x + 14, from.y - 26, from.a - 16)], N = this.items.length, H = this.hits = [];
        // По три удара всегда: один продукт на доске рвут в три захода.
        for (let i = 0; i < 3; i++) {
            const q = this.items[Math.min(N - 1, Math.floor(i * N / 3))], t = 0.46 + i * 0.36, deg = [-74, -58, -44][i];
            const x = q.x + (N < 2 ? (1 - i) * 22 : 0);
            K.push(tip(t - 0.17, x + 16, this.Y - 104, deg + 16), tip(t, x, this.Y, deg), tip(t + 0.1, x - 9, this.Y + 4, deg - 5));
            H.push({ t, q, last: i === 2 || this.items[Math.min(N - 1, Math.floor((i + 1) * N / 3))] !== q, x });
        }
        K.push(
            at(1.62, 214, 420, -170), at(1.8, 196, 408, -372),                       // пируэт в воздухе
            tip(1.98, 178, 634, -450), tip(2.16, 184, 640, -446),                    // торцом в доску
            tip(2.36, 306, 640, -424), tip(2.62, 170, 646, -446), tip(2.86, 34, 640, -458),
            at(3.04, 150, 440, -430),                                                // подбросило
            tip(3.16, 270, 449, -396), tip(3.32, 79, 551, -388),                     // наискось по дверцам
            at(3.46, 236, 452, -340), tip(3.6, 84, 296, -306), tip(3.74, 174, 254, -302), tip(3.9, 256, 343, -318),
            at(4.02, 300, 430, -404), tip(4.16, 320, 742, -430), tip(4.3, 256, 690, -436), tip(4.42, 194, 750, -442),
            tip(4.56, 136, 686, -448), tip(4.68, 90, 750, -452), tip(4.8, 48, 662, -440),
            at(4.98, 196, 330, -414), at(5.12, 194, 312, -424),                      // замах
            tip(this.END, 192, 706, -450), tip(this.END + 0.2, 193, 712, -449),
            at(this.END + 0.44, 226, 392, -300), at(this.END + 0.68, 262, 360, -120)
        );
        const F = this.game.sawBed();
        K.push(at(this.END + 0.98, F.x - 2, F.y, F.a + 2), at(this.END + 1.1, F.x, F.y - 12, F.a - 5), at(this.END + 1.22, F.x, F.y, F.a), at(9, F.x, F.y, F.a));
        return K;
    },
    where(T) {
        const K = this.keys;
        let i = 0;
        while (i < K.length - 2 && T >= K[i + 1].t) i++;
        const a = K[i], b = K[i + 1], p = K[i - 1] || a, n = K[i + 2] || b, h = b.t - a.t, u = Math.max(0, Math.min(1, (T - a.t) / h)), u2 = u * u, u3 = u2 * u, q = {};
        // Касательные ослаблены: на полных кривая перед ударом заносила нос
        // под стол.
        ['x', 'y', 'a'].forEach(c => {
            const m0 = 0.7 * h * (b[c] - p[c]) / ((b.t - p.t) || 1), m1 = 0.7 * h * (n[c] - a[c]) / ((n.t - a.t) || 1);
            q[c] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * m1;
        });
        return q;
    },
    tipOf(q) { const r = q.a * Math.PI / 180; return { x: q.x - Math.cos(r) * this.L, y: q.y - Math.sin(r) * this.L }; },
    spot(q, x, y) { const r = q.a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return { x: q.x + x * c - y * s, y: q.y + x * s + y * c }; },

    // Когда цепь в материале: [с, по, материал].
    CUT: [[0.44, 0.6, 'food'], [0.8, 0.96, 'food'], [1.16, 1.36, 'food'], [1.97, 2.92, 'board'], [3.14, 3.34, 'cab'], [3.58, 3.72, 'tile'], [3.74, 3.94, 'steel'],
        [4.13, 4.24, 'table'], [4.38, 4.48, 'table'], [4.64, 4.74, 'table'], [5.24, 5.46, 'table']],

    // ================= КТО И КОГДА =================
    script() {
        const W = KitchenWreck, E = this.END, R = Math.random, ev = this.hits.map((h, i) => [h.t, () => this.burst(h, i)]);
        ev.push(
            [1.97, () => this.crack()],
            [2.2, () => this.rip(0.7, 1)], [2.34, () => { W.hit(7); this.rip(0.86, 1); }],
            [2.52, () => { W.hit(6); this.rip(0.6, 0.86); }], [2.68, () => { W.hit(7); this.rip(0.34, 0.62); }], [2.84, () => this.boardBoom()],
            [3.17, () => { W.hit(5, { tilt: -1 }); this.knock(163, 483, -1); this.break('cabA', 223, 499, 'cab', 1); }],
            [3.26, () => { W.slash(...KitchenWreckPaint.SLASH.cab, 5.5, 'cab'); this.break('door', 126, 503, 'cab', 0); this.hang(); this.knock(183, 483, 1); W.hit(9, { tilt: 1.6, stop: 0.04 }); }],
            [3.34, () => { this.break('cabB', 40, 530, 'cab', 1); this.knock(69, 528, -1); W.hit(6); }],
            [3.58, () => { this.tile('t1'); W.hit(6, { tilt: -1.4 }); }], [3.63, () => this.tile('t2')], [3.67, () => { this.tile('t5'); }],
            [3.74, () => { this.tile('t6'); W.fire(26, 246, 285, { dir: -2, spread: 1.3, v: 620, ttl: 0.6 }); }],
            [3.8, () => { this.tile('t4'); W.hit(5); }], [3.88, () => { this.tile('t3'); W.fire(34, 252, 377, { dir: -1.7, spread: 1.2, v: 760, ttl: 0.7 }); W.hit(8, { tilt: 1, white: 0.3 }); }],
            [4.16, () => { this.chunk('edgeR', 320, 742); }], [4.24, () => W.slash(...KitchenWreckPaint.SLASH.table[0], 4, 'table')],
            [4.42, () => { this.chunk('edgeM', 196, 749); }], [4.52, () => W.slash(...KitchenWreckPaint.SLASH.table[1], 4, 'table')],
            [4.68, () => { this.chunk('edgeL', 88, 749); }], [4.8, () => { this.break('plank', 56, 663, 'table', 1); W.hit(7); }],
            // Замах: время вязнет, пила воет.
            [4.92, () => { W.slowTo = 0.32; W.puff('smoke', 8, 214, 330, { dir: -1.6, v: 120, s: 44, ttl: 0.9 }); }],
            [E - 0.07, () => { W.slowTo = 1; W.slow = 1; }],
            [E, () => this.boom()],
            [E + 0.98, () => { W.hit(7); this.thud(300, 742, 10); }],
            [E + 1.2, () => W.hit(2.5)],
            // Опоздавшая ручка от дверцы: дзынь.
            [E + 0.95, () => { this.knock(150, -30, 0.3, 1); }], [E + 1.6, () => W.hit(1.5)]
        );
        // С неба: огрызок доски, потом горки.
        const n = this.items.length, B = KITCHEN_ART.FG.board.chop;
        ev.push([E + 0.52, () => { this.stub = { y: -420, v: 900, r: -0.12, x: B.x }; }]);
        this.items.slice().reverse().forEach((q, i) => {
            const t = E + 1.18 + i * (n > 1 ? 0.19 : 0);
            ev.push([t - 0.42, () => this.rain(q, 0.42)], [t, () => { this.game.sawHeap(q.o); W.hit(4 + i); this.splash(q, 12, this.Y - 14, 330); W.puff('dust', 3, q.x, this.Y + 14, { dir: -1.57, spread: 1.4, v: 120, s: 34, ttl: 0.5 }); }]);
        });
        // Стружка сыплется из пыли, когда стол уже отыграл: пока он движется,
        // его перерисовывают целиком.
        for (let i = 0; i < 14; i++) ev.push([E + 0.86 + i * 0.05, () => { W.litter(6, 195, 740, 370, 84); W.litter(2, 195, 640, 360, 110); }]);
        return ev;
    },

    // ================= КАДР =================
    tick(d, dt) {
        const W = KitchenWreck, auto = this.T >= this.END - 0.3;          // замахнулась — уже не остановить
        this.h += ((this.held || auto ? 1 : 0) - this.h) * (1 - Math.exp(-dt * (this.held ? 16 : 9)));
        if ((this.held || auto) && this.h > 0.5) this.T += d;
        while (this.ev < this.events.length && this.events[this.ev][0] <= this.T) this.events[this.ev++][1]();
        if (!W.on) return;
        const T = this.T, q = this.where(T), idle = 1 - this.h, dead = T > this.END + 0.3;
        // Отпустили: отошла вверх и тарахтит на месте.
        q.x += idle * 10; q.y -= idle * 46; q.a += idle * 6;
        const cut = this.h > 0.6 && this.CUT.find(c => T >= c[0] && T <= c[1]), rage = T > 4.9 && T < this.END ? 1.7 : cut ? 1.35 : 1;
        this.revs += ((dead ? 0 : idle > 0.5 ? 0.35 : rage) - this.revs) * (1 - Math.exp(-dt * (dead ? 4 : 9)));
        this.chain += this.revs * 620 * dt;
        this.trail.unshift(this.pose); this.trail.length = Math.min(this.trail.length, 3);
        this.pose = q;
        const tip = this.tipOf(q);
        if (cut) this.grind(cut[2], tip, d);
        // Выхлоп: дым всегда, на высоких — огонь.
        this.every('smoke', dead ? 0.16 : 0.07, d, () => { const m = this.spot(q, 14, 38); W.puff('smoke', 1, m.x, m.y, { dir: -1.4, v: 70, s: dead ? 34 : 26, ttl: 0.7, a: dead ? 0.7 : 0.5 }); });
        if (this.revs > 1.15) this.every('fire', 0.09, d, () => { const m = this.spot(q, 14, 42), n = this.spot(q, 14, 80); W.fire(3, m.x, m.y, { dir: Math.atan2(n.y - m.y, n.x - m.x), spread: 0.35, v: 420, ttl: 0.2 }); });
        W.quiver(this.h * this.revs * (cut ? 3.4 : 1.1));
        if (!dead && (this.buzz += dt) > (cut ? 0.055 : 0.13)) { this.buzz = 0; if (typeof Haptics !== 'undefined') Haptics.impact(cut ? 'rigid' : 'soft'); }
        if (this.stub && !this.stub.down) {
            const s = this.stub, y1 = KITCHEN_ART.FG.board.chop.y;
            s.v += 1500 * d; s.y += s.v * d; s.r *= Math.exp(-d * 5);
            if (s.y >= y1) {
                s.y = y1; s.down = true; this.stub = null;
                this.game.boardWreck('stub');
                W.hit(10, { zoom: 0.02 }); this.thud(170, 688, 22);
            }
        }
        if (this.door) this.door.t += d;
        if (T >= this.LAST) this.finish();
    },
    every(id, sec, d, fn) { this.acc[id] = (this.acc[id] || 0) + d; if (this.acc[id] >= sec) { this.acc[id] = Math.min(sec, this.acc[id] - sec); fn(); } },

    // Из-под цепи: щепа, стружка, пыль — потоком, пока режет.
    grind(m, p, d) {
        const W = KitchenWreck, P = KitchenWreckPaint, up = -Math.PI / 2;
        if (m === 'steel') { this.every('g', 0.016, d, () => W.fire(5, p.x, p.y, { dir: up - 0.3, spread: 1.2, v: 720, ttl: 0.55 })); return; }
        if (m === 'food') { const h = this.hits.filter(q => q.t <= this.T + 0.05).pop(); if (h) this.every('g', 0.02, d, () => { W.spray(P.food(h.q.key).juice, 3, p.x, p.y - 8, { dir: up + 0.2, spread: 1.1, v: 760, vz: 260, ttl: 0.9 }); W.spray(P.chips('board'), 1, p.x, p.y, { dir: up, spread: 1, v: 560, land: 0.6 }); }); return; }
        this.every('g', 0.016, d, () => {
            W.spray(P.chips(m), m === 'tile' ? 2 : 3, p.x, p.y, { dir: up + 0.25, spread: 1.05, v: 880, vz: 330, land: 0.5 });
            if (m !== 'tile') W.spray(P.curls(), 1, p.x, p.y, { dir: up + 0.2, spread: 0.9, v: 640, vz: 260, land: 0.6, ttl: 1.6 });
        });
        this.every('gd', 0.045, d, () => W.puff(m === 'tile' ? 'lime' : 'dust', 1, p.x, p.y - 6, { dir: up, spread: 1.2, v: 190, s: 46, ttl: 0.7 }));
        if (m !== 'tile') this.every('gs', 0.1, d, () => W.fire(3, p.x, p.y, { dir: up + 0.4, spread: 0.8, v: 520, ttl: 0.35 }));
    },

    // ================= УДАРЫ =================
    // Продукт рвёт в клочья: куски, ломтики, кубики, сок — и в камеру.
    burst(h, i) {
        const W = KitchenWreck, P = KitchenWreckPaint, F = P.food(h.q.key), q = h.q, R = Math.random, u = q.s;
        W.hit(7 + i * 1.5, { zoom: 0.03, stop: 0.045, tilt: i % 2 ? 1.2 : -1.2 });
        const all = !h.last ? 0.4 : 1;
        if (h.last) { this.game.sawGone(q.o); q.torn.forEach(t => W.fly(t, { vx: (t.x - h.x) * 9 + (R() - 0.5) * 260, vy: -520 - R() * 620, vz: R() * 420, vr: (R() - 0.5) * 16 })); }
        const toss = (d, n, k, v) => { for (let j = 0; j < n * all; j++) W.add({ img: d.img, box: d.box, s: k * (0.8 + R() * 0.5), x: h.x + (R() - 0.5) * 50, y: this.Y - 20 - R() * 20, vx: (R() - 0.5) * 2 * v, vy: -380 - R() * v * 1.5, vz: R() * R() * 480, r: R() * 6, vr: (R() - 0.5) * 18, flip: 3 + R() * 6, ttl: 1.5 }); };
        F.slices.forEach(s => toss(s, 3, u, 420));
        F.chunks.forEach(s => toss(s, 6, u * 1.1, 480));
        this.splash(q, 26, this.Y - 20, 640, h.x);
        // Стекло камеры — в кляксах; самая большая от последнего.
        for (let j = 0; j < (h.last ? 2 : 1); j++) W.smear(F.splat[j % 2], 80 + R() * 230, 150 + R() * 260, 0.75 + R() * 0.7 + i * 0.12);
    },
    splash(q, n, y, v, x) { KitchenWreck.spray(KitchenWreckPaint.food(q.key).juice, n, x == null ? q.x : x, y, { dir: -Math.PI / 2, spread: 1.4, v, vz: v > 500 ? 380 : 0, ttl: 0.9, w: 30 }); },

    // Торцом в доску: трещины разбегаются, куски шатаются.
    crack() {
        const W = KitchenWreck, P = KitchenWreckPaint;
        W.board = P.boardShards().map(q => Object.assign({}, q, { dx: (q.u - 0.5) * 7, dy: (q.r - 1) * 3 + (Math.random() - 0.5) * 4, rot: (Math.random() - 0.5) * 0.07, loose: 1 }));
        this.game.boardWreck('gone');
        W.hit(12, { zoom: 0.05, stop: 0.06, tilt: 1.5 });
        W.wave(178, 636, 260);
        W.spray(P.chips('board'), 26, 178, 632, { dir: -1.57, spread: 1.3, v: 820, vz: 420, land: 0.5 });
        W.puff('dust', 7, 178, 636, { dir: -1.57, spread: 1.5, v: 260, s: 56, w: 80 });
    },
    // Куски доски от u0 до u1 — в воздух.
    rip(u0, u1, all) {
        const W = KitchenWreck, R = Math.random, go = W.board.filter(q => q.u >= u0 && q.u <= u1 && (all || q.r !== 1 || R() < 0.35));
        W.board = W.board.filter(q => go.indexOf(q) < 0);
        // Соседям тоже досталось.
        W.board.forEach(q => { q.dx += (R() - 0.5) * 7; q.dy += (R() - 0.5) * 5; q.rot += (R() - 0.5) * 0.12; q.loose = 1.6; });
        go.forEach(q => W.fly(q, { vx: (R() - 0.5) * 760, vy: -560 - R() * 640, vz: R() < 0.4 ? 260 + R() * 420 : R() * 120, vr: (R() - 0.5) * 17, flip: R() < 0.5 ? 3 + R() * 5 : 0, ph: 0 }));
    },
    boardBoom() {
        const W = KitchenWreck, P = KitchenWreckPaint;
        this.rip(-1, 2, true);
        W.hit(12, { zoom: 0.06, tilt: -2, white: 0.35, stop: 0.05 });
        W.wave(170, 620, 380);
        W.spray(P.chips('board'), 40, 170, 630, { dir: -1.57, spread: 1.5, v: 980, vz: 460, w: 240, land: 0.6 });
        W.spray(P.curls(), 14, 170, 630, { dir: -1.57, spread: 1.4, v: 760, vz: 320, w: 240, land: 0.6, ttl: 1.8 });
        W.puff('dust', 12, 170, 640, { dir: -1.57, spread: 1.6, v: 300, s: 70, w: 260 });
        this.game.sawRattle();
    },
    // Выбить кусок фона: дыра на месте, обломки — в стороны от (x, y).
    break(name, x, y, m, fly) {
        const W = KitchenWreck, P = KitchenWreckPaint, R = Math.random, S = P.bgShards(name, W.bg);
        W.hole(name);
        if (fly) S.forEach(q => W.fly(q, { vx: (q.x - x) * 11 + (R() - 0.5) * 300, vy: -420 - R() * 560, vz: 60 + R() * 420, vr: (R() - 0.5) * 18, flip: R() < 0.6 ? 3 + R() * 5 : 0, ph: 0 }));
        W.spray(P.chips(m), 16, x, y, { dir: -1.57, spread: 1.7, v: 620, vz: 300, land: 0.4 });
    },
    chunk(name, x, y) {
        const W = KitchenWreck, P = KitchenWreckPaint;
        this.break(name, x, y + 40, 'table', 1);
        W.hit(10, { zoom: 0.035, stop: 0.045, tilt: (x - 195) / 90 });
        W.spray(P.chips('table'), 22, x, y, { dir: -1.57, spread: 1.2, v: 900, vz: 420, land: 0.6 });
        W.puff('dust', 5, x, y, { dir: -1.57, spread: 1.3, v: 230, s: 54, w: 50 });
    },
    tile(name) {
        const W = KitchenWreck, P = KitchenWreckPaint, q = P.bgShards(name, W.bg)[0];
        W.hole(name);
        W.fly(q, { vx: (Math.random() - 0.5) * 520, vy: -260 - Math.random() * 320, vz: 120 + Math.random() * 420, vr: (Math.random() - 0.5) * 14, flip: 3 + Math.random() * 4, ph: 0 });
        W.spray(P.chips('tile'), 9, q.x, q.y, { dir: 0.4, spread: 2.6, v: 460, vz: 260 });
        W.puff('lime', 2, q.x, q.y, { dir: -1, v: 110, s: 44 });
    },
    // Дверца повисла на верхней петле и качается.
    hang() { this.door = { q: KitchenWreckPaint.bgShards('door', KitchenWreck.bg)[0], t: 0 }; },
    // Латунная ручка отлетает и звякает. late — падает с неба.
    knock(x, y, side, late) {
        const im = KitchenWreckPaint.knob();
        if (!late && KitchenWreck.ug) KitchenWreckPaint.screw(KitchenWreck.ug, x, y);
        KitchenWreck.add({ img: im, w: 18, h: 18, x, y, vx: side * (180 + Math.random() * 160), vy: late ? 700 : -520, vz: late ? 0 : 240, vr: 14, ttl: late ? 3 : 1.7, floor: late ? 736 : 0, keep: 1 });
    },
    thud(x, y, n) {
        const W = KitchenWreck, P = KitchenWreckPaint;
        W.spray(P.chips('board'), n, x, y, { dir: -1.57, spread: 1.2, v: 380, w: 220, s: 0.8, land: 1 });
        W.puff('dust', Math.ceil(n / 3), x, y, { dir: -1.57, spread: 1.5, v: 200, s: 48, w: 240, ttl: 0.7 });
    },

    // Тот самый удар.
    boom() {
        const W = KitchenWreck, P = KitchenWreckPaint;
        W.breakTable();
        W.hit(19, { zoom: 0.13, tilt: 4, white: 1, stop: 0.09 });
        W.wave(192, 700, 640, 0.5); W.at(0.07, () => W.wave(192, 690, 470, 0.45));
        W.slowTo = 0.4; W.at(0.16, () => { W.slowTo = 1; });
        W.fire(60, 192, 702, { dir: -1.57, spread: 1.5, v: 980, ttl: 0.8 });
        ['table', 'board'].forEach(m => W.spray(P.chips(m), 40, 192, 706, { dir: -1.57, spread: 1.45, v: 1150, vz: 520, w: 200, s: 1.25, land: 0.7, ttl: 1.7 }));
        W.spray(P.curls(), 22, 192, 700, { dir: -1.57, spread: 1.4, v: 820, vz: 420, w: 240, land: 0.7, ttl: 1.9 });
        ['edgeM', 'plank'].forEach(n => P.bgShards(n, W.bg).forEach(q => W.fly(Object.assign({}, q, { x: 192 + (Math.random() - 0.5) * 90, y: 716 }), { vx: (Math.random() - 0.5) * 900, vy: -700 - Math.random() * 500, vz: Math.random() * 560, vr: (Math.random() - 0.5) * 20, flip: 4, ph: 0 })));
        W.puff('dust', 22, 192, 726, { dir: -1.57, spread: 1.6, v: 420, s: 96, w: 320, ttl: 1.3, grow: 1.8 });
        this.game.sawRattle();
        this.game.sawSpent();
    },
    // Кусочки продукта падают ровно на своё место на огрызке.
    rain(q, sec) {
        const W = KitchenWreck, C = KitchenWreckPaint.food(q.key).chunks, g = 1500, R = Math.random, k = q.s;
        for (let i = 0; i < 13; i++) {
            const t = sec * (0.72 + 0.28 * i / 12), y1 = this.Y + 8 - R() * 34, v = 700, d = C[i % 3];
            W.add({ img: d.img, box: d.box, s: k * (0.9 + R() * 0.5), x: q.x + (R() - 0.5) * 70, y: y1 - v * t - 0.5 * g * t * t, vy: v, g, drag: 0, r: R() * 6, vr: (R() - 0.5) * 12, ttl: t, keep: 1 });
        }
    },

    // ================= РИСУНОК =================
    actors(g, k) {
        if (this.door) { g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; KitchenWreckPaint.drawDoor(g, this.door.q, KitchenWreckPaint.doorAt(this.door.t)); }
        if (this.stub) {
            const s = this.stub, q = KitchenWreckPaint.stub(), c = Math.cos(s.r) * k, n = Math.sin(s.r) * k;
            g.setTransform(c, n, -n, c, s.x * k, s.y * k); g.globalAlpha = 1; g.drawImage(q.img, q.x + q.box.x, q.y + q.box.y, q.box.w, q.box.h);
        }
        const F = KitchenWreckPaint.sawFrames(), B = KitchenKnifePaint.saw.box, step = KitchenKnifePaint.SAW.gap / 4, f = Math.floor(this.chain / step), j = this.revs * 1.5;
        const put = (q, a, i) => { const r = (q.a + (Math.random() - 0.5) * j) * Math.PI / 180, c = Math.cos(r) * k, s = Math.sin(r) * k; g.globalAlpha = a; g.setTransform(c, s, -s, c, (q.x + (Math.random() - 0.5) * j) * k, (q.y + (Math.random() - 0.5) * j) * k); g.drawImage(F[i % 4 + (this.revs > 0.8 ? 4 : 0)], B.x, B.y, B.w, B.h); };
        // След от взмаха: две прошлые позы. Стоит на месте — их не видно.
        const p = this.pose, go = q => q && Math.hypot(q.x - p.x, q.y - p.y) + Math.abs(q.a - p.a) > 9;
        if (go(this.trail[2])) put(this.trail[2], 0.14, f);
        if (go(this.trail[1])) put(this.trail[1], 0.26, f + 1);
        put(p, 1, f);
    },

    finish() {
        const W = KitchenWreck;
        // Дверца перестаёт быть живой: остаётся висеть на фоне.
        if (this.door && W.ug) KitchenWreckPaint.drawDoor(W.ug, this.door.q, KitchenWreckPaint.doorAt(9));
        this.door = null;
        const g = this.game;
        this.game = null;
        g.sawFinish();
        W.actors = null;
        W.rest();
        KitchenRoomPaint.wreck = KitchenWreckPaint;       // дальше разгром печёт сама кухня
    }
};

if (typeof window !== 'undefined') window.KitchenWreckShow = KitchenWreckShow;
