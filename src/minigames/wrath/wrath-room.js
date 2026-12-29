// ================= ГНЕВ: КАЗАРМА (новое лобби) =================
// Одно помещение, два ракурса: свиночервь стоит посередине, камера ездит
// вокруг него. Справа — ворота на арену (бой один на один), слева — проём на
// дорогу (поход). Замысел и порядок работ — docs/plan/37-wrath-polish.md.
//
// Пока это КАРКАС: места, камера, палец и живые части настоящие, рисунок —
// болванка (wrath-room-block.js). Включается через 🐞 → «Казарма»; выключен —
// работает прежнее лобби.
//
// ---------- ЕДИНИЦЫ ----------
// Мир 600×800, кадр 390×800 (тело окна без шапки), ход камеры 210. Камера —
// одно число cam: 0 — поход, PAN — арена. Все места — в единицах мира, здесь
// и больше нигде: рисунок, зоны пальца и живые части берут их отсюда.
//
// ---------- ПОЧЕМУ ЗОНЫ СЧИТАЮТСЯ, А НЕ ВЕШАЮТСЯ НА ЭЛЕМЕНТЫ ----------
// Один палец и тянет комнату, и нажимает вещи, и держит червя. Решить, что
// это было, можно только в конце жеста, поэтому слушает его один корень, а
// вещь под пальцем ищется по списку zones.
const WRATH_ROOM = {
    W: 600, V: 390, H: 800, PAN: 210,
    floor: 530,                                   // где стена встречает пол
    path:  { x: 28,  y: 83,  w: 195, h: 447 },    // проём на дорогу
    gate:  { x: 386, y: 97,  w: 184, h: 433 },    // ворота на арену
    shop:  { x: 238, y: 146, w: 134, h: 384 },
    worm:  { x: 300, y: 778, h: 246 },            // точка стояния и рост
    drip:  { x: 391, bag: { x: 392, y: 200, w: 62, h: 98 } },
    stand: { x: 488, slots: {
        helmet: { x: 453, y: 538, w: 70, h: 64 },
        armor:  { x: 457, y: 606, w: 62, h: 82 },
        gloves: { x: 399, y: 608, w: 54, h: 74 },
        shield: { x: 522, y: 608, w: 54, h: 74 },
        weapon: { x: 399, y: 686, w: 54, h: 74 }
    } },
    pack:  { x: 34,  y: 590, w: 158, h: 168 },
    // Не у самого низа: туда заходит рамка (wrath-gore.js).
    plates: { arena: { x: 414, y: 748, w: 146, h: 32 }, trail: { x: 52, y: 748, w: 146, h: 32 } },

    // Сверху вниз: первая зона под пальцем и есть ответ. Мелкое раньше
    // крупного, на котором оно лежит.
    zones() {
        const s = this.stand.slots, b = this.drip.bag, z = Object.keys(s).map(k => ['slot:' + k, s[k]]);
        const w = this.worm;
        z.push(['drip', { x: b.x - 6, y: b.y - 20, w: b.w + 12, h: b.h + 34 }],
               ['worm', { x: w.x - 78, y: w.y - w.h, w: 156, h: w.h }],
               ['shop', this.shop], ['gate', this.gate], ['path', this.path], ['pack', this.pack]);
        return z;
    },
    at(x, y) {
        const hit = this.zones().find(([, r]) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
        return hit ? hit[0] : null;
    }
};

const WrathRoom = {
    KEY: 'svino_wrath_room',
    SLOP: 10,          // меньше — ещё нажатие, больше — уже тянут комнату
    FLICK: 0.35,       // единиц за мс: быстрый смахивающий жест
    HALF: 46,          // столько протащил — едет дальше само
    RIDE_MS: 340,
    HEAD: 0.5,         // предел поворота головы (WORM_HEAD_YAW_LIMIT)

    host: null, root: null, el: null,
    active: false,
    side: 'arena',     // помнится до перезагрузки: вернулся из лавки — там же
    cam: WRATH_ROOM.PAN,
    touch: null, ride: 0, clock: null, turns: 0, shown: null,

    on() { try { return localStorage.getItem(this.KEY) === '1'; } catch (e) { return false; } },
    toggle() { try { localStorage.setItem(this.KEY, this.on() ? '0' : '1'); } catch (e) { /* приватный режим */ } return this.on(); },

    init(host) {
        this.host = host;
        this.root = document.getElementById('wrath-room');
        if (!this.root) return;
        const on = (type, fn) => this.root.addEventListener(type, fn);
        on('pointerdown', e => this.down(e));
        on('pointermove', e => this.move(e));
        on('pointerup', e => this.up(e));
        on('pointercancel', () => this.cancel());
    },

    // ---------- ЖИЗНЕННЫЙ ЦИКЛ ----------
    enter() {
        if (!this.root || this.active) return;
        this.active = true;
        this.root.innerHTML = WrathRoomBlock.html();
        this.el = {};
        this.root.querySelectorAll('[data-el]').forEach(n => { this.el[n.dataset.el] = n; });
        // Начатый поход платный и ждёт возвращения — открываемся его стороной.
        if (this.run()) this.side = 'trail';
        this.cam = this.side === 'arena' ? WRATH_ROOM.PAN : 0;
        this.lend();
        this.mountWorm();
        this.shown = null;
        this.refresh();
        this.place();
        this.clock = WrathFighter.startHealClock(() => this.refresh());
        if (typeof GhostCoach !== 'undefined') {
            this.hint = GhostCoach.make({
                sin: 'wrath', svg: this.el.hint, z: 5,
                key: () => (this.active && !this.root.contains(document.querySelector('.wrath-slot-card.show')) ? 'turn' : ''),
                mark: () => String(this.turns),
                busy: () => !!this.ride,
                plan: c => c.swipe(...(this.side === 'arena'
                    ? [{ x: 110, y: 650 }, { x: 260, y: 650 }] : [{ x: 280, y: 650 }, { x: 130, y: 650 }]))
            });
            // Научился — больше не показываем: рука нужна, пока поворот
            // комнаты не открыт, а не всякий раз, когда игрок задумался.
            if (Backend.gestureLearned('wrath', 'turn') < 2) this.hint.kick();
        }
    },

    // Зовётся из WrathLobby.leave(): экраны греха уходят через него.
    leave() {
        if (!this.active) return;
        this.active = false;
        cancelAnimationFrame(this.ride); this.ride = 0;
        if (this.hint) { this.hint.reset(); this.hint = null; }
        if (this.clock) { this.clock.stop(); this.clock = null; }
        this.touch = null;
        this.giveBack();
        this.root.innerHTML = '';
        this.el = null;
    },

    run() { const r = GameState.data && GameState.data.runs; return (r && r.wrath) || null; },

    // ---------- ЧТО БЕРЁМ У ПРЕЖНЕГО ЛОББИ ----------
    // Обмен шрамов, отметины на теле и карточка вещи написаны и проверены
    // там. Копировать их сюда ради каркаса незачем: на время экрана лобби
    // получает наши узлы вместо своих, на выходе — свои обратно.
    lend() {
        const L = WrathLobby;
        this.saved = { wormStage: L.wormStage, wormBox: L.wormBox, cardHome: L.cardEl && L.cardEl.parentNode };
        L.wormStage = this.el.stage;
        L.wormBox = this.el.worm;
        if (L.cardEl) this.root.appendChild(L.cardEl);
    },
    giveBack() {
        const L = WrathLobby, s = this.saved;
        if (!s) return;
        L.hideCard();
        if (L.cardEl && s.cardHome) s.cardHome.appendChild(L.cardEl);
        L.wormStage = s.wormStage;
        L.wormBox = s.wormBox;
        this.saved = null;
    },

    mountWorm() {
        if (typeof WormModelAPI === 'undefined' || typeof WormRenderer === 'undefined') return;
        const handle = WormRenderer.mount(this.el.stage, WormModelAPI.loadWormModel(), {
            context: 'wrath-lobby', room: false, wander: false, blink: true,
            pose: 'standing', anchorX: 0.5, anchorY: 0.36
        });
        WrathLobby.wormHandle = handle;
        this.pose();
        // Рост — по измеренному силуэту (тело взрослеет), место — по животу:
        // хвост при развороте уходит на другую сторону, и центр силуэта ездил
        // бы вместе с ним. Мерить можно только после первого кадра.
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!this.active || WrathLobby.wormHandle !== handle) return;
            const body = WrathFighter.boxOf(handle, handle.svgRoot.querySelector('.worm-root'));
            if (!body || body.h < 1) return;
            const R = WRATH_ROOM.worm, stage = this.el.stage, k = R.h / body.h;
            const pos = handle.getPosition(), belly = handle.getPartPoint('belly');
            const foot = stage.clientHeight / 2 + R.h / (2 * k);
            handle.setPosition(pos.x + stage.clientWidth / 2 - belly.x, pos.y + foot - (body.y + body.h));
            stage.style.transform = `translate(-50%, -50%) scale(${k.toFixed(3)})`;
            this.root.dataset.ready = '1';
        }));
    },

    // ---------- КАМЕРА ----------
    // Двигает только видеокарта: мир — один сдвиг, дали за проёмами
    // отстают, свет лавки проявляется прозрачностью.
    place() {
        if (!this.el) return;
        const P = WRATH_ROOM.PAN, t = Math.max(0, Math.min(1, this.cam / P));
        this.el.world.style.transform = `translate3d(${(-this.cam).toFixed(2)}px,0,0)`;
        this.el.farPath.style.transform = `translate3d(${(this.cam * 0.25).toFixed(2)}px,0,0)`;
        this.el.farGate.style.transform = `translate3d(${((this.cam - P) * 0.25).toFixed(2)}px,0,0)`;
        this.el.lightArena.style.opacity = t.toFixed(3);
        this.el.lightTrail.style.opacity = (1 - t).toFixed(3);
        this.pose();
    },

    // Свиночервь поворачивается к выходу вместе с камерой: хвост обходит
    // тело через глубину, голова доводится за ним. Крайние 15% хода стоит —
    // иначе он дёргался бы от каждого касания.
    pose() {
        const h = WrathLobby.wormHandle;
        if (!h || !h.setBodyTurn) return;
        const t = Math.max(0, Math.min(1, (this.cam / WRATH_ROOM.PAN - 0.15) / 0.7));
        const s = t * t * (3 - 2 * t), angle = 360 - 180 * s;
        h.setBodyTurn(angle);
        h.setLivePose({ headYaw: -this.HEAD * Math.cos(angle * Math.PI / 180) });
    },

    go(side) {
        const to = side === 'arena' ? WRATH_ROOM.PAN : 0, from = this.cam, changed = side !== this.side;
        this.side = side;
        cancelAnimationFrame(this.ride); this.ride = 0;
        if (changed) { this.turns++; if (typeof Haptics !== 'undefined') Haptics.tick(); }
        const end = () => { this.ride = 0; this.cam = to; this.place(); if (this.hint && changed) this.hint.untouch(); };
        const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (calm || Math.abs(from - to) < 0.5) { end(); return; }
        const t0 = performance.now();
        const step = now => {
            const p = Math.max(0, Math.min(1, (now - t0) / this.RIDE_MS));
            this.cam = from + (to - from) * (1 - Math.pow(1 - p, 3));
            this.place();
            if (p < 1) this.ride = requestAnimationFrame(step); else end();
        };
        this.ride = requestAnimationFrame(step);
    },

    // ---------- ПАЛЕЦ ----------
    // Экран → единицы мира. Холст игры масштабирован, поэтому через размер
    // корня на экране, а не пикселями.
    point(e) {
        const r = this.root.getBoundingClientRect(), k = (r.width / this.root.clientWidth) || 1;
        return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
    },

    down(e) {
        if (!this.active || this.touch) return;
        if (WrathLobby.cardEl && WrathLobby.cardEl.contains(e.target)) return;
        try { this.root.setPointerCapture(e.pointerId); } catch (err) { /* уже отпущен */ }
        cancelAnimationFrame(this.ride); this.ride = 0;
        const p = this.point(e), zone = WRATH_ROOM.at(p.x + this.cam, p.y);
        this.touch = { id: e.pointerId, from: p.x, x: p.x, cam: this.cam, zone, drag: false, trail: [[e.timeStamp, p.x]], held: false };
        if (this.hint) this.hint.touch();
        // Удержание начинается сразу, но только когда есть что менять. Отказ
        // «шрамов мало» ждёт отпускания: прежнее лобби краснело на касании, и
        // каждый поворот комнаты начинался бы с отказа.
        if (zone === 'worm' && Backend.scarBatches()) {
            WrathLobby.startHold();
            this.touch.held = true;
        }
    },

    move(e) {
        const T = this.touch;
        if (!T || e.pointerId !== T.id) return;
        const p = this.point(e), dx = p.x - T.x;
        if (!T.drag) {
            if (Math.abs(dx) < this.SLOP) return;
            T.drag = true;
            if (T.held) { WrathLobby.cancelHold(true); T.held = false; }
            WrathLobby.hideCard();
            T.x = p.x;             // без рывка на величину порога
            return;
        }
        T.trail.push([e.timeStamp, p.x]);
        while (T.trail.length > 2 && e.timeStamp - T.trail[0][0] > 90) T.trail.shift();
        let c = T.cam - (p.x - T.x);
        const P = WRATH_ROOM.PAN;
        if (c < 0) c *= 0.22; else if (c > P) c = P + (c - P) * 0.22;   // край пружинит
        this.cam = c;
        this.place();
    },

    up(e) {
        const T = this.touch;
        if (!T || e.pointerId !== T.id) return;
        this.touch = null;
        if (T.drag) {
            const a = T.trail[0], b = T.trail[T.trail.length - 1];
            const v = b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
            const way = T.cam - this.cam;        // > 0 — тянули вправо, к походу
            const far = Math.abs(way) > this.HALF, flick = Math.abs(v) > this.FLICK && Math.abs(b[1] - T.from) > 20;
            this.go(far || flick ? ((flick ? v : way) > 0 ? 'trail' : 'arena') : this.side);
        } else {
            // Палец лёг на едущую камеру — довезти её, раз жест кончился.
            if (this.cam !== (this.side === 'arena' ? WRATH_ROOM.PAN : 0)) this.go(this.side);
            this.tap(T);
        }
        if (this.hint) this.hint.untouch();
    },

    cancel() {
        const T = this.touch;
        if (!T) return;
        this.touch = null;
        if (T.held) WrathLobby.cancelHold(true);
        this.go(this.side);
        if (this.hint) this.hint.untouch();
    },

    tap(T) {
        const zone = T.zone || '';
        if (T.held) { WrathLobby.cancelHold(true); return; }
        if (zone.slice(0, 5) === 'slot:') { WrathLobby.showCard(zone.slice(5)); return; }
        if (WrathLobby.openSlot) { WrathLobby.hideCard(); return; }
        if (zone === 'worm') { if (!Backend.scarBatches()) WrathLobby.refuse(); return; }
        if (zone === 'drip') { this.swing(); return; }
        if (zone === 'shop') { this.host.startMode('shop'); return; }
        if (zone === 'path') { this.host.startMode('rogue'); return; }
        if (zone === 'gate') {
            // Без сил ворота заперты, и отвечает причина — пустой пакет.
            if (WrathFighter.playerHp().hp <= 0) {
                this.swing();
                if (typeof Haptics !== 'undefined') Haptics.notify('error');
                return;
            }
            this.host.startFight('duel');
        }
    },

    swing() {
        const n = this.el && this.el.drip;
        if (!n) return;
        n.classList.remove('swing');
        void n.getBoundingClientRect();
        n.classList.add('swing');
    },

    // ---------- ЖИВОЕ ----------
    // Раз в секунду и после каждой перемены. Пишется только изменившееся:
    // здоровье ползёт долями, остальное стоит часами.
    refresh() {
        if (!this.active) return;
        const gear = (GameState.data && GameState.data.equipment) || {};
        const hp = WrathFighter.playerHp(), sum = WrathFighter.summary(WrathFighter.stats(gear));
        const rogue = ECONOMY.minigames.wrath.rogue.start, run = this.run();
        const now = {
            level: (hp.exact / (hp.max || 1)).toFixed(3), hp: `${hp.hp}/${hp.max}`, hurt: hp.hp <= 0,
            gear: WRATH_GEAR.slots.map(s => gear[s.key] || '').join(),
            damage: String(sum.damage), armor: String(sum.armor),
            tokens: GameState.currency('wrath_token'),
            part: TokenArt.progress('wrath_token', 'wrath.duel.lose'),
            run: !!run, sense: WrathFighter.passives().length > 0
        };
        const was = this.shown || {}, el = this.el, set = (k, fn) => { if (was[k] !== now[k]) fn(now[k]); };
        set('level', v => { el.blood.style.transform = `scaleY(${v})`; });
        set('hp', v => { el.hp.textContent = v; });
        set('hurt', v => this.root.classList.toggle('hurt', v));
        set('gear', () => { el.stand.innerHTML = WrathRoomBlock.stand(gear); });
        set('damage', v => { el.damage.textContent = v; });
        set('armor', v => { el.armor.textContent = v; });
        set('tokens', v => { el.tokens.textContent = v; });
        set('part', v => { el.part.innerHTML = TokenArt.svg('wrath_token', v, { size: 20 }); });
        set('run', v => this.root.classList.toggle('run', v));
        set('sense', v => { el.pack.innerHTML = WrathRoomBlock.pack(v); });
        if (!this.shown) { el.runHp.textContent = rogue.hp; el.runDamage.textContent = rogue.damage.join('–'); }
        this.shown = now;
    }
};

if (typeof window !== 'undefined') {
    window.WRATH_ROOM = WRATH_ROOM;
    window.WrathRoom = WrathRoom;
}
