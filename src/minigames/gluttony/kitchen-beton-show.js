// ================= КУХНЯ: ПОСТАНОВКА СТРОИТЕЛЬНОГО МИКСЕРА =================
// План 35, п. 2.10. Последняя кастрюля — из будущего, а мешают в ней тем, чем
// мешают бетон. Игрок (25.12.2026): «всё просто разлетается, кастрюлю
// хреначит из стороны в сторону, содержимое выплёскивается, а потом сама
// мешалка выскакивает, от всего отпрыгивает, коцает всё вокруг».
//
//   1. РАЗГОН     держат палец: воронка, пламя из-под дна, кастрюлю мотает от
//                 стены до духовки, кафель сыплется, суп летит во все стороны;
//   2. ЗАКЛИНИЛО  венчик встал — и кастрюля взлетает на миксере до вытяжки;
//   3. СОРВАЛСЯ   (отсюда палец не нужен) кастрюля падает, миксер скачет по
//                 шкафам, пояску, столешнице и пинает кастрюлю в потолок;
//   4. ТИШИНА     миксер рухнул и дымит; с неба прилетает кастрюля, а за ней
//                 — суп, уже готовый.
//
// Время, частицы, тряска — двигатель разгрома (KitchenWreck), как у пилы:
// путь — кадры (keys), удары привязаны к тем же секундам. Кастрюля остаётся
// в svg (её суп, куски и воронка — там), миксер — на холсте поверх.
const KitchenBetonShow = {
    LOOSE: 3.8,            // взлёт: дальше палец не нужен
    FREE: 4.65,            // миксер выскочил
    BACK: 8.35,            // кастрюля вернулась с неба
    LAST: 9.7,
    HOME: { x: 185, y: 644 },
    game: null,

    start(game) {
        const W = KitchenWreck, k = game.cam.s * KITCHEN_ART.potPlace('stove').k, b = KITCHEN_ART.POT_BASE, G = game.stirGeo(), rim = game.stirRim();
        W.open();
        W.low = 600; W.high = 806;
        // Варочное стекло и столешница: ниже плинтуса, выше передней кромки.
        W.lies = (x, y) => y > 600 && y < 666 + 0.7 * x && y > 506 + 0.42 * (x - 45);
        Object.assign(this, { game, T: 0, h: 1, held: true, revs: 0.3, spin: 0, turn: 0, ev: 0, acc: {}, trail: [], buzz: 0, tool: null, away: false, fall: null, hop: 9, k });
        // Горловина и вход мешалки в суп — от середины дна, в точках стейджа.
        this.in = { x: (G.cx - b.x) * k, y: (G.cy - b.y) * k, ax: G.ax * k, ay: G.ay * k };
        this.rim = { y: (rim.y - b.y) * k, rx: rim.rx * k, ry: rim.ry * k };
        this.pot = Object.assign({ a: 0 }, this.HOME);
        this.foot = 0.84 * this.rim.rx;
        this.events = this.script().sort((a, c) => a[0] - c[0]);
        this.soup = () => KitchenBetonPaint.soup(game.soupTint || KITCHEN_ART.liquid(game.liquid || 'broth'));
        this.pose = this.inPot(0);
        W.tick = (d, dt) => this.tick(d, dt);
        W.actors = (g, c) => this.actors(g, c);
        this.smoke(5);
        W.hit(3.5);
    },

    // ================= ПУТЬ =================
    // Кастрюля: середина дна и наклон.
    POT: [
        [0, 185, 644, 0], [0.5, 185, 644, 0], [0.86, 193, 644, 3], [1.1, 174, 644, -4], [1.36, 204, 643, 7], [1.6, 152, 642, -9],
        [1.86, 234, 642, 12], [2.12, 118, 645, -13], [2.34, 184, 606, 5], [2.56, 252, 642, 15], [2.7, 196, 612, -4], [2.86, 112, 648, -16],
        [3.05, 150, 566, -7], [3.24, 185, 644, 0], [3.4, 186, 644, 1], [3.78, 184, 645, -1],
        [3.94, 188, 560, 4], [4.1, 200, 452, 9], [4.2, 184, 470, -6], [4.32, 150, 474, -21], [4.48, 236, 456, 20], [4.65, 206, 470, -8],
        [4.86, 185, 644, 0], [4.98, 190, 636, 9], [5.14, 196, 644, -8], [5.34, 190, 644, 7], [5.56, 198, 644, -5.5], [5.8, 193, 644, 4], [6.06, 197, 644, -2.5], [6.3, 195, 644, 1], [6.48, 195, 644, 0],
        [6.6, 150, 430, -58], [6.76, 96, -40, -160], [6.9, 70, -420, -260], [8.1, 185, -420, 0], [8.35, 185, 644, 0], [8.36, 185, 644, 0], [8.42, 185, 640, 1.6], [8.5, 185, 644, 0], [8.57, 185, 642, -0.8], [8.65, 185, 644, 0], [9.9, 185, 644, 0]
    ].map(q => ({ t: q[0], x: q[1], y: q[2], a: q[3] })),
    // Миксер на воле: кончик венчика, наклон (0 — стоймя, венчиком вниз; углы
    // копятся) и во сколько раз он ближе к камере. Первый кадр — где сорвался.
    toolPath(p) {
        const F = this.FREE;
        return [
            [F, p.x, p.y, p.a, 1], [4.8, 292, 176, -78, 1], [4.96, 344, 92, -142, 1], [5.1, 232, 176, -168, 1], [5.27, 36, 128, -226, 1], [5.4, 66, 196, -206, 1],
            [5.52, 92, 252, -198, 1], [5.92, 292, 276, -162, 1], [6.04, 318, 326, -122, 1], [6.16, 300, 360, -110, 1.04], [6.34, 336, 470, -240, 1.06], [6.48, 292, 596, -330, 1.06],
            [6.6, 296, 560, -346, 1.05], [6.74, 214, 742, -366, 1.08], [6.83, 262, 668, -374, 1.1], [6.92, 318, 772, -384, 1.1], [7.0, 236, 676, -362, 1.1], [7.08, 156, 730, -344, 1.1],
            [7.17, 244, 690, -368, 1.12], [7.26, 346, 800, -388, 1.14], [7.42, 262, 610, -452, 1.4], [7.56, 190, 566, -540, 1.62], [7.7, 100, 640, -606, 1.2],
            [7.84, 42, 710, -624, 1], [7.94, 42, 694, -619, 1], [8.04, 42, 710, -624, 1], [9.9, 42, 710, -624, 1]
        ].map(q => ({ t: q[0], x: q[1], y: q[2], a: q[3], z: q[4] }));
    },
    // Точка кастрюли (от середины дна) → стейдж.
    potAt(x, y) { const p = this.pot, r = p.a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return { x: p.x + x * c - y * s, y: p.y + x * s + y * c }; },
    // Миксер в кастрюле: ходит по кругу, и чем злее, тем сильнее его болтает.
    inPot(rage) {
        const n = this.turn, e = this.potAt(this.in.x + Math.cos(n) * this.in.ax * 0.7, this.in.y + Math.sin(n) * this.in.ay * 0.7), T = this.T, sub = KitchenStirrers.beton.sub;
        const a = -this.pot.a * 0.8 - Math.cos(n) * 5 + rage * (6 * Math.sin(T * 23) + 4 * Math.sin(T * 37 + 1)), r = a * Math.PI / 180;
        return { x: e.x - Math.sin(r) * sub * this.k, y: e.y + Math.cos(r) * sub * this.k, a, z: 1, cut: sub };
    },
    // Точка миксера (его единицы) → стейдж.
    toolAt(x, y) { const q = this.pose, r = q.a * Math.PI / 180, c = Math.cos(r) * this.k * q.z, s = Math.sin(r) * this.k * q.z; return { x: q.x + x * c - y * s, y: q.y + x * s + y * c }; },

    // ================= КТО И КОГДА =================
    script() {
        const W = KitchenWreck, g = this.game, up = -Math.PI / 2;
        return [
            [0.4, () => { W.hit(4, { zoom: 0.02 }); this.smoke(4); }],
            [1.1, () => this.slosh(0.5, -1)], [1.36, () => this.slosh(0.6, 1)], [1.6, () => { this.slosh(0.8, -1); W.hit(5); this.stain(66, 330, 0.5, 0); }],
            // От стены до духовки и обратно.
            [1.86, () => { this.slosh(1, 1); this.knock('w6', 318, 470, 10, 1.4); this.stain(334, 336, 0.95, 1); }],
            [2.12, () => { this.slosh(1, -1); this.knock('dial', 40, 796, 9, -1.4); this.stain(26, 440, 0.55, 2); this.glass(90, 330, 0.9); }],
            [2.34, () => { this.toss(2); }],
            [2.56, () => { this.slosh(1.3, 1); this.knock('w2', 356, 560, 12, 1.8); this.knock('w5', 236, 510, 0); this.stain(226, 334, 0.7, 3); }],
            [2.86, () => { this.slosh(1.3, -1); W.hit(11, { tilt: -1.8, zoom: 0.03 }); this.stain(96, 408, 1.1, 1); this.glass(280, 250, 1.15); this.toss(2); }],
            [3.24, () => { this.slam(118, 1); g.betonHob(0.35); W.at(0.12, () => g.betonHob(1)); }],
            // Заклинило: мотор давится, время вязнет.
            [3.42, () => { W.slowTo = 0.62; this.smoke(6); W.hit(3); }], [3.62, () => { this.smoke(7); W.fire(16, this.toolAt(9, -122).x, this.toolAt(9, -122).y, { dir: -0.4, spread: 0.8, v: 520, ttl: 0.4 }); }],
            [this.LOOSE, () => { W.slowTo = 1; g.betonLoose(); W.hit(12, { zoom: 0.05, stop: 0.05 }); this.slosh(1.4, 0); W.wave(185, 650, 420); W.puff('smoke', 8, 185, 652, { dir: up, spread: 1.6, v: 320, s: 56, w: 150 }); }],
            [4.1, () => {
                W.hit(16, { zoom: 0.07, stop: 0.07, tilt: 2, white: 0.35 });
                this.draw(c => { this.P.dent(c, 206, 44, 36, 11, -0.05); this.P.dent(c, 112, 47, 24, 7, -0.1); this.P.lamp(c, 157, 37); });
                W.fire(46, 170, 44, { dir: 1.57, spread: 1.4, v: 820, ttl: 0.7 }); this.toss(3); this.slosh(1.2, 0);
            }],
            [4.32, () => { this.slosh(1.3, 1); this.knock('trimR', 344, 206, 8, 1); this.stain(352, 452, 0.6, 2); }],
            [4.48, () => { this.slosh(1.3, -1); this.knock('trimL', 116, 190, 8, -1); this.knock('cabL', 122, 122, 0); this.draw(c => this.P.scratch(c, 158, 134, -0.4, 56, 5)); this.stain(74, 262, 0.62, 3); this.glass(150, 560, 1); }],
            // Сорвался. Кастрюля — вниз, миксер — куда глаза глядят.
            [this.FREE, () => { this.tool = this.toolPath(this.pose); W.hit(9, { zoom: 0.03 }); g.betonLost(0.42); this.toss(4); }],
            // Второй раз стекло не выдерживает: конфорку закоротило.
            [4.86, () => { this.slam(168, 2); g.betonHob(0); W.at(0.09, () => g.betonHob(0.7)); W.at(0.16, () => g.betonHob(0)); this.stain(180, 366, 1.35, 0); this.toss(4); }],
            [4.96, () => { this.knock('cabR', 346, 88, 13, 2); W.hit(12, { stop: 0.05 }); this.spit(6); }],
            [5.27, () => { this.brass(27, 122); W.hit(9, { tilt: -1.6 }); this.draw(c => this.P.scratch(c, 66, 128, 0.3, 70, 6)); W.fire(20, 30, 124, { dir: 0.3, spread: 1, v: 620 }); }],
            // Вдоль пояска — плитка за плиткой.
            [5.54, () => this.knock('b2', 92, 254, 5)], [5.62, () => { this.knock('b3', 132, 260, 5); this.knock('w3', 132, 300, 0); }], [5.71, () => this.knock('b4', 178, 264, 6)], [5.8, () => this.knock('b5', 230, 270, 6)], [5.89, () => this.knock('b6', 288, 278, 8, 1.4)],
            [6.08, () => { this.knock('w4', 300, 340, 9, 1.6); this.stain(356, 252, 0.6, 0); }],
            // Пинок: кастрюля уходит в потолок вместе с супом.
            [6.48, () => { W.hit(17, { zoom: 0.08, stop: 0.09, tilt: -2.6, white: 0.4 }); W.wave(270, 580, 420); this.toss(9); this.slosh(2, 0); this.glass(120, 260, 1.3); this.glass(262, 420, 1); this.stain(176, 470, 0.7, 2); this.stain(196, 150, 0.85, 1); g.betonLost(0.75); }],
            [6.8, () => { this.away = true; g.betonChunks(false); }],
            // Отбойным молотком по столешнице.
            [6.74, () => this.bite(214, 742, 24, 1)], [6.92, () => this.bite(318, 772, 26, 2)], [7.08, () => this.bite(156, 730, 23, 3)], [7.26, () => this.bite(346, 800, 26, 4)],
            // И в камеру.
            [7.44, () => { W.slowTo = 0.55; }], [7.54, () => { [[110, 300, 1.7], [250, 420, 1.5], [180, 180, 1.2], [310, 260, 1.1]].forEach(q => this.glass(q[0], q[1], q[2])); W.hit(6, { zoom: 0.05 }); }], [7.66, () => { W.slowTo = 1; }],
            [7.84, () => { W.hit(13, { stop: 0.04, tilt: 1 }); W.puff('dust', 9, 200, 740, { dir: up, spread: 1.6, v: 240, s: 50, w: 300, ttl: 0.8 }); W.spray(KitchenWreckPaint.chips('table'), 12, 220, 744, { dir: up, spread: 1.2, v: 420, w: 240, s: 0.8, land: 1 }); this.smoke(5); }],
            [8.04, () => W.hit(4)],
            // Тишина… и кастрюля.
            [this.BACK - 0.16, () => { this.away = false; }],
            [this.BACK, () => { this.hop = 0; W.hit(18, { zoom: 0.1, stop: 0.08, tilt: 1.4, white: 0.45 }); this.slam(150, 3, true); this.fall = { t: 0, n: 0 }; }],
            [this.BACK + 0.2, () => this.rain()],
            // Последний кашель: венчик дёрнулся и умер.
            [9.22, () => { this.revs = 0.7; this.hop = 0.12; this.smoke(5); W.hit(2.5); }]
        ];
    },

    // ================= КАДР =================
    tick(d, dt) {
        const W = KitchenWreck, g = this.game, auto = this.T >= this.LOOSE - 0.02;
        this.h += ((this.held || auto ? 1 : 0) - this.h) * (1 - Math.exp(-dt * (this.held || auto ? 14 : 7)));
        if ((this.held || auto) && this.h > 0.5) this.T += d;
        while (this.ev < this.events.length && this.events[this.ev][0] <= this.T) this.events[this.ev++][1]();
        if (!W.on || !this.game) return;
        const T = this.T, jam = T > 3.4 && T < this.LOOSE, dead = T > 7.84, rage = Math.min(1, T / 2.4);
        // Обороты: разгон, клин, полный ход, смерть.
        const want = dead ? 0 : this.h < 0.5 ? 0.22 : jam ? 0.12 : 0.55 + 0.75 * rage;
        this.revs += (want - this.revs) * (1 - Math.exp(-dt * (dead ? 2.2 : jam ? 12 : 5)));
        this.spin += this.revs * 46 * dt; this.turn += this.revs * 9 * dt; this.hop += d;

        // Кастрюля. Отпустили до взлёта — возвращается на конфорку.
        const p = KitchenWreckShow.where.call({ keys: this.POT }, T), H = this.HOME, w = auto ? 1 : this.h, j = this.away || dead ? 0 : this.revs * (jam ? 9 : 1.8) * w, n = () => (Math.random() - 0.5) * j;
        this.pot = { x: H.x + (p.x - H.x) * w + n(), y: H.y + (p.y - H.y) * w + n() * 0.5, a: p.a * w + n() * 0.35 };
        // Стоит на кромке дна, а не проворачивается сквозь стекло.
        if (p.y > 600) this.pot.y -= Math.abs(Math.sin(this.pot.a * Math.PI / 180)) * this.foot;
        g.betonPot(this.pot, this.k, this.away);
        g.swirl.w = this.tool ? g.swirl.w : this.revs * 13;
        if (!auto) g.stirArc(T / this.LOOSE); else if (this.ev && !this.full) { this.full = true; g.stirArc(1); }

        // Миксер.
        this.trail.unshift(this.pose); this.trail.length = Math.min(this.trail.length, 3);
        if (this.tool) {
            this.pose = KitchenWreckShow.where.call({ keys: this.tool, }, T); this.pose.cut = Math.max(0, KitchenStirrers.beton.sub * (1 - (T - this.FREE) / 0.07));
            const r = this.tool, i = r.findIndex(q => q.t > T), a = r[Math.max(0, i - 1)], b = r[Math.max(0, i)], u = b.t > a.t ? Math.max(0, Math.min(1, (T - a.t) / (b.t - a.t))) : 0;
            this.pose.z = a.z + (b.z - a.z) * u * u * (3 - 2 * u);
            const e = this.hop * 5.5; if (dead && e < 3.14) { this.pose.y -= Math.sin(e) * 13; this.pose.a += Math.sin(e) * 1.6; }
        } else this.pose = this.inPot(rage * this.h * (jam ? 0.6 : 1));
        this.spill(d, jam, dead, auto);
        W.quiver(this.h * this.revs * (jam ? 7 : this.tool ? 2.6 : 1 + 2 * rage));
        if (!dead && (this.buzz += dt) > (jam ? 0.05 : 0.11)) { this.buzz = 0; if (typeof Haptics !== 'undefined') Haptics.impact(rage > 0.6 ? 'rigid' : 'soft'); }
        if (this.fall) this.pour(d);
        if (T >= this.LAST) this.finish();
    },
    every(id, sec, d, fn) { KitchenWreckShow.every.call(this, id, sec, d, fn); },

    // Что сыплется само: суп через край, суп с венчика, дым из мотора.
    spill(d, jam, dead) {
        const W = KitchenWreck, S = this.soup().drops, up = -Math.PI / 2, v = this.revs;
        if (!this.tool && this.h > 0.4 && v > 0.5 && !jam) {
            this.every('rim', 0.03, d, () => { const s = Math.random() < 0.5 ? -1 : 1, q = this.potAt(s * this.rim.rx * (0.5 + Math.random() * 0.45), this.rim.y); W.spray(S, this.T > 1.2 ? 3 : 1, q.x, q.y, { dir: up + s * 0.55, spread: 0.55, v: 300 + 420 * v * Math.min(1, this.T / 2), vz: 240, land: 0.7, ttl: 1.2, s: 0.95 }); });
        }
        if (this.tool && !dead) this.every('whip', 0.018, d, () => { const q = this.toolAt(0, -14); W.spray(S, 3, q.x, q.y, { dir: Math.random() * 6.28, spread: 0.3, v: 640, vz: 320, land: 0.7, ttl: 0.9, s: 0.85 }); });
        this.every('smoke', dead ? 0.2 : jam ? 0.05 : 0.12, d, () => { if (dead && this.T > 9.5) return; const m = this.toolAt(8, -128); W.puff('smoke', 1, m.x, m.y, { dir: up, v: 80, s: dead ? 34 : 26, ttl: 0.8, a: dead ? 0.75 : 0.5 }); });
        if (dead) this.every('drip', 0.24, d, () => { const q = this.toolAt(-6, -6); if (this.T < 9.3) W.spray(S, 1, q.x, q.y, { dir: 1.57, spread: 0.3, v: 40, s: 0.8, land: 1 }); });
    },

    // ================= УДАРЫ =================
    get P() { return KitchenBetonPaint; },
    draw(fn) { const g = KitchenWreck.ug; if (!g) return; g.save(); fn(g); g.restore(); },
    // Выбить кусок фона: дыра, обломки, крошка. Без силы — только сыплется.
    knock(name, x, y, power, tilt) {
        const W = KitchenWreck, P = this.P, R = Math.random, D = P.PARTS[name], S = P.bgShards(name, W.bg), up = -Math.PI / 2;
        this.draw(g => P.mark(g, name));
        S.forEach(q => W.fly(q, { vx: (q.x - x) * 7 + (R() - 0.5) * 420, vy: -240 - R() * 460, vz: 100 + R() * 480, vr: (R() - 0.5) * 15, flip: R() < 0.7 ? 3 + R() * 4 : 0, ph: 0 }));
        W.spray(KitchenWreckPaint.chips(D.mat === 'dial' ? 'tile' : D.mat), 10, x, y, { dir: up, spread: 2, v: 560, vz: 280, land: 0.6 });
        if (D.mat === 'tile') W.puff('lime', 3, x, y, { dir: up, spread: 2, v: 150, s: 46 });
        else W.fire(16, x, y, { dir: up, spread: 1.6, v: 560 });
        if (power) W.hit(power, { tilt: tilt || 0, stop: power > 8 ? 0.035 : 0 });
    },
    brass(x, y) {
        const W = KitchenWreck;
        this.draw(g => { const U = this.P.C().upper; g.fillStyle = U.lo; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = this.P.dark(); g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); });
        // Закрашивает и саму ручку на фоне: она улетела.
        W.add({ img: KitchenWreckPaint.knob(), w: 26, h: 26, x, y, vx: 260, vy: -420, vz: 300, vr: 14, ttl: 1.6, keep: 1 });
    },
    // Суп через край волной: side −1/1 — куда, 0 — во все стороны.
    slosh(f, side) {
        const W = KitchenWreck, S = this.soup().drops, q = this.potAt(side * this.rim.rx * 0.7, this.rim.y), up = -Math.PI / 2;
        W.spray(S, Math.round(16 * f), q.x, q.y, { dir: up + side * 0.7, spread: side ? 0.5 : 1.1, v: 620 + 200 * f, vz: 380, land: 0.8, ttl: 1.4, s: 1.35, w: side ? 40 : this.rim.rx * 1.5 });
        W.spray(S, Math.round(8 * f), q.x, q.y, { dir: up + side * 0.5, spread: 0.7, v: 420, s: 2.2, ttl: 1.2, land: 0.6, w: 50 });
    },
    // Куски из супа — в воздух, часть в камеру.
    toss(n) {
        const W = KitchenWreck, R = Math.random, L = this.game.inPot;
        for (let i = 0; i < n && L.length; i++) {
            const F = KitchenWreckPaint.food(L[i % L.length]), c = F.chunks[i % 3], q = this.potAt((R() - 0.5) * this.rim.rx, this.rim.y);
            W.add({ img: c.img, box: c.box, s: 0.9 + R() * 0.5, x: q.x, y: q.y, vx: (R() - 0.5) * 900, vy: -620 - R() * 560, vz: R() < 0.4 ? 260 + R() * 420 : R() * 90, vr: (R() - 0.5) * 16, ttl: 1.8, keep: 1 });
        }
    },
    stain(x, y, s, v) { const c = this.soup().splats[v % 4]; KitchenWreck.stamp(c, x, y, (Math.random() - 0.5) * 0.14, this.ev % 2 ? s : -s, s, 130, 130); KitchenWreck.spray(this.soup().drops, 5, x, y, { dir: -1.57, spread: 2.4, v: 260, ttl: 0.7 }); },
    glass(x, y, s) { KitchenWreck.smear(this.soup().splats[Math.floor(Math.random() * 4)], x, y, s); },
    spit(n) { const q = this.toolAt(0, -10); KitchenWreck.spray(this.soup().drops, n * 3, q.x, q.y, { dir: 0, spread: 3.1, v: 520, vz: 260, land: 0.6 }); },
    smoke(n) { const m = this.toolAt(8, -128); KitchenWreck.puff('smoke', n, m.x, m.y, { dir: -1.4, spread: 0.9, v: 190, s: 42, ttl: 1 }); },
    // Кастрюля дном о варочное стекло.
    slam(R, seed, empty) {
        const W = KitchenWreck, up = -Math.PI / 2, H = this.HOME;
        this.draw(g => this.P.star(g, H.x, H.y + 6, R, seed * 13));
        if (!empty) { W.hit(10 + seed * 3, { zoom: 0.04 * seed, stop: 0.05, tilt: 1 }); this.slosh(1.6, 0); }
        W.wave(H.x, H.y + 6, 380 + seed * 60, 0.45);
        W.spray(KitchenWreckPaint.chips('tile'), 14, H.x, H.y + 8, { dir: up, spread: 1.5, v: 520, w: 190, vz: 200, s: 0.6 });
        W.fire(26, H.x, H.y + 10, { dir: up, spread: 1.5, v: 620, ttl: 0.5 });
        W.puff('smoke', 6, H.x, H.y + 8, { dir: up, spread: 1.7, v: 300, s: 48, w: 190, ttl: 0.7 });
    },
    bite(x, y, r, seed) {
        const W = KitchenWreck, up = -Math.PI / 2;
        this.draw(g => this.P.bite(g, x, y, r * 1.35, seed * 7));
        W.hit(9, { tilt: (x - 195) / 90, stop: 0.03 });
        W.spray(KitchenWreckPaint.chips('table'), 16, x, y, { dir: up, spread: 1.2, v: 760, vz: 380, land: 0.7 });
        W.puff('dust', 3, x, y, { dir: up, spread: 1.4, v: 200, s: 46, w: 40 });
        this.spit(2);
    },

    // ================= СУП С НЕБА =================
    // Кастрюля уже стоит — и в неё падает всё, что из неё вылетело.
    rain() {
        const W = KitchenWreck, L = this.game.inPot, y1 = this.HOME.y + this.in.y;
        L.concat(L).forEach((key, i) => {
            const c = KitchenWreckPaint.food(key).chunks[i % 3], t = 0.42 + i * 0.085, v = 900, y0 = y1 - v * t - 750 * t * t;
            W.add({ img: c.img, box: c.box, s: 0.95, x: this.HOME.x + (Math.random() - 0.5) * 90, y: y0, vy: v, vr: (Math.random() - 0.5) * 12, ttl: t, keep: 1 });
            W.at(t, () => { const q = this.potAt((Math.random() - 0.5) * 90, this.in.y); W.spray(this.soup().drops, 7, q.x, q.y, { dir: -1.57, spread: 0.8, v: 360, ttl: 0.8 }); W.hit(3); });
        });
        W.at(0.5, () => this.game.betonChunks(true));
    },
    pour(d) {
        const F = this.fall, W = KitchenWreck, g = this.game;
        F.t += d;
        const n = Math.min(5, Math.floor((F.t - 0.28) / 0.1));
        if (n > F.n) { F.n = n; g.betonLost(0.75 * (1 - n / 5)); }
        if (F.t > 0.24 && F.t < 0.86) this.every('fall', 0.03, d, () => { const s = Math.random() < 0.5 ? -1 : 1, q = this.potAt(s * 34, this.in.y); W.spray(this.soup().drops, 3, q.x, q.y, { dir: -1.57 + s * 0.5, spread: 0.5, v: 430, vz: 120, ttl: 0.9, land: 0.4 }); });
        if (F.t > 1.05) this.fall = null;
    },
    // Столб супа: голова падает, хвост догоняет. Несколько жгутов внахлёст:
    // одной лентой он читался доской.
    column(g, k) {
        const t = this.fall.t, y1 = this.HOME.y + this.in.y + 5, a = Math.min(y1, -80 + 1900 * t + 700 * t * t), b = Math.max(-60, -60 + 2100 * (t - 0.5)), X = this.HOME.x, C = this.game.soupTint, sp = PALETTE.kitchenRoom.frame.hi;
        if (b >= y1 || a < -40) return;
        g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.lineCap = 'round';
        // o — сдвиг, w — полуширина, f — частота, ph — фаза, len — докуда тянется.
        const rope = (o, w, f, ph, col, cut) => {
            const L = [], R = [], top = b + cut * 40, end = a - cut * 26;
            if (end - top < 20) return;
            for (let i = 0, n = Math.ceil((end - top) / 12); i <= n; i++) {
                const y = top + (end - top) * i / n, u = Math.min(1, (y - top) / 70, (end - y) / 34 + 0.25), x = X + o * (0.7 + 0.3 * Math.sin(y * 0.011 + ph)) + 7 * Math.sin(y * f - t * 34 + ph), h = w * u * (0.8 + 0.3 * Math.sin(y * f * 2.3 + t * 21 + ph));
                L.push([x - h, y]); R.unshift([x + h, y]);
            }
            g.fillStyle = col; g.beginPath(); L.concat(R).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fill();
        };
        rope(-12, 11, 0.017, 0, C.lo, 0.4); rope(13, 12, 0.021, 2, C.lo, 0.8); rope(0, 17, 0.014, 1, C.mid, 0); rope(-15, 5, 0.026, 4, C.mid, 1.4); rope(16, 6, 0.019, 3, C.mid, 1);
        rope(-5, 6, 0.017, 1.4, C.hi, 0.6); g.globalAlpha = 0.75; rope(-7, 2, 0.017, 1.5, sp, 0.9); rope(12, 1.4, 0.021, 2.4, sp, 1.4); g.globalAlpha = 1;
    },

    // ================= НА ХОЛСТЕ =================
    put(g, k, q, alpha, f) {
        const r = q.a * Math.PI / 180, K = this.k * q.z * k, c = Math.cos(r) * K, s = Math.sin(r) * K;
        g.globalAlpha = alpha; g.setTransform(c, s, -s, c, q.x * k, q.y * k);
        this.P.drawTool(g, f, q.cut);
    },
    // Лежит — под ним тень.
    shade(g, k, a) {
        const q = g.createRadialGradient(0, 0, 0.1, 0, 0, 1), C = this.P.C().shadow;
        q.addColorStop(0, this.P.A(C, 0.5)); q.addColorStop(0.6, this.P.A(C, 0.3)); q.addColorStop(1, this.P.A(C, 0));
        [[200, 746, 168, 17], [280, 760, 82, 62]].forEach(e => { g.setTransform(e[2] * k, 0, 0, e[3] * k, e[0] * k, e[1] * k); g.globalAlpha = a; g.fillStyle = q; g.fillRect(-1, -1, 2, 2); });
        g.globalAlpha = 1;
    },
    actors(g, k) {
        // Подгазовка: два факела из-под дна, пока мотор ревёт.
        const v = this.revs - 0.4;
        if (v > 0 && !this.away && !this.tool) {
            const im = this.P.jet(); g.globalCompositeOperation = 'lighter';
            [-1, 1].forEach(s => [0, 1].forEach(i => { const q = this.potAt(s * (this.foot * (0.92 - i * 0.34)), 6 + i * 7), r = (this.pot.a - s * (46 - i * 26)) * Math.PI / 180, l = (0.7 + v * 1.1) * (0.8 + Math.random() * 0.4) * k, w = (0.9 + v * 0.4) * k; g.globalAlpha = 0.9; g.setTransform(Math.cos(r) * w, Math.sin(r) * w, -Math.sin(r) * l, Math.cos(r) * l, q.x * k, q.y * k); g.drawImage(im, -14, -4, 28, 64); }));
            g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        }
        if (this.fall) this.column(g, k);
        if (this.T > 7.7) this.shade(g, k, Math.min(1, (this.T - 7.7) / 0.14));
        const p = this.pose, f = this.revs > 0.6 ? 8 : Math.floor(this.spin) % 8, far = q => q && Math.hypot(q.x - p.x, q.y - p.y) + Math.abs(q.a - p.a) > 12;
        if (far(this.trail[2])) this.put(g, k, this.trail[2], 0.13, f);
        if (far(this.trail[1])) this.put(g, k, this.trail[1], 0.24, f);
        this.put(g, k, p, 1, f);
        g.globalAlpha = 1;
    },

    // Отработал: миксер и следы — в фон, кухня идёт дальше.
    finish() {
        const W = KitchenWreck, g = this.game;
        this.game = null; this.full = false;
        this.draw(c => { const k = W.bg.width / 390; this.shade(c, k, 1); this.put(c, k, this.pose, 1, Math.floor(this.spin) % 8); });
        W.actors = null;
        W.rest();
        W.keepMess();
        g.betonFinish();
    }
};

if (typeof window !== 'undefined') window.KitchenBetonShow = KitchenBetonShow;
