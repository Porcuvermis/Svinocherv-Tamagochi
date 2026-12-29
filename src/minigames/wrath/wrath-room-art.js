// ================= ГНЕВ: КАЗАРМА, ВИД =================
// Комната построена объёмной сценой и посчитана заранее (tools/room-bake):
// солнце сквозь ворота, фонарь в лавке, тени, отсветы — всё это уже в
// картинках room/*.webp. Здесь они складываются слоями, а поверх кладётся живое:
// решётка, кровь в пакете, жетоны, снаряжение, огонь фонаря, пыль в луче.
//
// ---------- ПОЧЕМУ КАРТИНКИ, А НЕ РИСУНОК В КОДЕ ----------
// Вид казармы — это свет: длинные тени, тепло из ворот, холод из проёма.
// Нарисованный руками свет стоил бы сотен фигур и всё равно врал, а картинка
// видеокарте не стоит ничего: камера двигает готовое.
//
// ---------- СЛОИ, СНИЗУ ВВЕРХ ----------
// дали → решётка → комната с дырами на месте проёмов (вечер похода, поверх неё
// проявляется день арены) → тень опущенной решётки → живое. Дали и решётку
// обрезает сама комната, масок нет.
// Места картинок (BOX) обязаны совпадать с кадрами tools/room-bake.
const WrathRoomArt = {
    DIR: 'src/minigames/wrath/room/',
    BOX: {
        room:  { x: 0,   y: 0,   w: 600, h: 800 },
        road:  { x: -34, y: 76,  w: 268, h: 460 },
        arena: { x: 376, y: 90,  w: 256, h: 446 },
        grid:  { x: 380, y: 60,  w: 196, h: 480 },
        bag:   { x: 386, y: 178, w: 74,  h: 136 }
    },
    FILES: ['room', 'arena', 'shut', 'far-road', 'far-arena', 'grid', 'bag', 'blood'],
    // Кровь внутри пакета: от дна до полного, в единицах картинки пакета.
    LEVEL: { top: 26, bottom: 117 },
    LAMP: { x: 346, y: 237 },

    url(n) { return `${this.DIR}${n}.webp`; },
    // Ждёт покров перехода: комната обязана открыться целой. Без сети —
    // забываем отказ, следующий вход попробует снова (src/core/pic-load.js).
    load() {
        if (!this.ready) {
            this.ready = Promise.all(this.FILES.map(n => PicLoad.img(this.url(n)).then(im => (im.decode ? im.decode().catch(() => {}) : null))));
            this.ready.catch(() => { this.ready = null; });
        }
        return this.ready;
    },

    // ---------- МЕЛКИЕ ПОМОЩНИКИ ----------
    path(d, f, more) { return `<path d="${d}" fill="${f}" ${more || ''}/>`; },
    line(w, c) { return `stroke="${c || PALETTE.ink}" stroke-width="${w || STROKE.main}" stroke-linejoin="round" stroke-linecap="round"`; },
    svg(w, h, body, box) { return `<svg width="${w}" height="${h}" viewBox="${box || `0 0 ${w} ${h}`}" aria-hidden="true">${body}</svg>`; },
    place(r) { return `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; },
    pic(n, box, more) { return `<img class="wr-pic" src="${this.url(n)}" alt="" draggable="false" style="${this.place(box)}" ${more || ''}>`; },
    // Силуэт места снаряжения — данные конфига, поле 24×24.
    shape(key, x, y, size, attrs) {
        const s = WRATH_GEAR.slots.find(q => q.key === key), k = size / 24;
        return `<path d="${s.shape}" transform="translate(${x - size / 2} ${y - size / 2}) scale(${k})" ${attrs}/>`;
    },
    HEART: 'M12 21C5 15.6 2.5 12 2.5 8.4A5 5 0 0 1 12 6.2a5 5 0 0 1 9.5 2.2C21.5 12 19 15.6 12 21z',

    // ================= СБОРКА =================
    html() {
        const R = WRATH_ROOM, P = PALETTE.wrathRoom, w = R.worm, B = this.BOX;
        const ico = d => this.svg(17, 17, this.path(d, P.paper.ink), '0 0 24 24');
        const shapeOf = k => WRATH_GEAR.slots.find(s => s.key === k).shape;
        const plate = (r, body) => `<div class="wr-plate" style="${this.place(r)};color:${P.paper.ink}">${body}</div>`;
        return `<div class="wr-world" data-el="world">
            <div class="wr-far" data-el="farPath">${this.pic('far-road', B.road)}${this.fires()}</div>
            <div class="wr-far" data-el="farGate">${this.pic('far-arena', B.arena)}</div>
            <div class="wr-grid">${this.pic('grid', B.grid)}</div>
            ${this.pic('room', B.room)}
            ${this.pic('arena', B.room, 'data-el="lightArena"')}
            ${this.pic('shut', B.room, 'data-el="shut"')}
            ${this.lamp()}
            <div class="wr-tokens" style="left:${R.shop.x + 14}px;top:${R.shop.y + 254}px;color:${P.paper[500]}">
                <span data-cur="wrath_token">${TokenArt.svg('wrath_token', 0, { whole: true, size: 34 })}</span>
                <b class="wr-num" data-el="tokens" style="font-size:24px"></b>
                <span data-cur="wrath_shard" data-el="part"></span></div>
            <div data-el="stand" style="left:0;top:0"></div>
            ${plate(R.plates.arena, `${ico(shapeOf('weapon'))}<b class="wr-num" data-el="damage"></b>${ico(shapeOf('shield'))}<b class="wr-num" data-el="armor"></b>`)}
            ${plate(R.plates.trail, `${ico(this.HEART)}<b class="wr-num" data-el="runHp"></b>${ico(shapeOf('weapon'))}<b class="wr-num" data-el="runDamage"></b>`)}
            ${this.dust()}
            <div class="wr-shade" style="left:${w.x - 185}px;top:${w.y - 34}px;color:${PALETTE.ink}"></div>
            ${this.tube()}
            <div class="wrath-lobby-box" data-el="worm" style="left:${w.x - 150}px;top:${w.y - w.h}px;width:300px;height:${w.h}px">
                <div class="worm-stage" data-el="stage"></div></div>
            ${this.drip()}
        </div>
        <svg class="wr-hint" data-el="hint" viewBox="0 0 ${R.V} ${R.H}"></svg>`;
    },

    // Костры на дороге: начатый поход ждёт. Горят только тогда.
    fires() {
        const F = PALETTE.wrathScene.fire;
        return `<div class="wr-fires">${[[118, 470, 46], [150, 352, 26]].map(([x, y, r]) =>
            `<i style="left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;background:radial-gradient(${F[100]} 0 7%, ${F[500]} 14%, ${F[500]}55 30%, transparent 68%)"></i>`).join('')}</div>`;
    },

    // Фонарь дышит. Свет от него уже в картинках, здесь — только ореол вокруг
    // огня; цвет меняется вместе с комнатой.
    lamp() {
        const L = this.LAMP, C = PALETTE.wrathRoom.lamp, r = 54;
        const glow = (c, el) => `<div class="wr-lamp" data-el="${el}" style="left:${L.x - r}px;top:${L.y - r}px"><i style="background:radial-gradient(${c}90, ${c}38 32%, transparent 68%)"></i></div>`;
        return glow(C.trail, 'lampTrail') + glow(C.arena, 'lampArena');
    },

    // Пылинки в солнечном клине: горстка точек, каждая плывёт сама — двигать их
    // видеокарте ничего не стоит. Места в луче, от ворот к червю.
    dust() {
        const c = PALETTE.wrathScene.fire[100];
        let s = '';
        for (let i = 0; i < 13; i++) {
            const t = (i * 0.618) % 1, x = 500 - 210 * t + 70 * ((i * 0.37) % 1 - 0.5), y = 330 + 330 * t + 120 * ((i * 0.73) % 1 - 0.5), r = 0.7 + (i * 0.29) % 1 * 0.8;
            s += `<i style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${(2 * r).toFixed(1)}px;height:${(2 * r).toFixed(1)}px;background:${c};animation-delay:${(-i * 1.7).toFixed(1)}s;animation-duration:${9 + i % 5 * 2}s"></i>`;
        }
        return `<div class="wr-dust" data-el="dust">${s}</div>`;
    },

    // ================= КАПЕЛЬНИЦА =================
    // Стойка — в комнате; трубка — от пакета за спину свиночервя; пакет качается
    // своим слоем вокруг крюка.
    tube() {
        const b = this.BOX.bag, w = WRATH_ROOM.worm, P = PALETTE.wrathRoom, x = b.x + b.w / 2, y = b.y + 127;
        const d = `M${x} ${y}c3 60 -8 96 -30 118C${x - 78} ${y + 176} ${x - 50} 560 ${x - 62} 622Q${x - 74} 676 ${w.x + 6} ${w.y - 96}`;
        return this.svg(1, 1, this.path(d, 'none', this.line(6.4, PALETTE.ink) + ' opacity=".75"') + this.path(d, 'none', this.line(4.4, P.glass) + ' opacity=".62"')
            + this.path(d, 'none', this.line(2.6, P.blood[700])) + this.path(d, 'none', `${this.line(1, P.blood[300])} opacity=".8" transform="translate(-.8 -.5)"`));
    },
    drip() {
        const b = this.BOX.bag, P = PALETTE.wrathRoom, at = { x: 0, y: 0, w: b.w, h: b.h };
        return `<div class="wr-drip" data-el="drip" style="${this.place(b)}">
            <div class="wr-blood" data-el="blood">${this.pic('blood', at)}</div>
            <i class="wr-level" data-el="level" style="background:${P.blood[300]}"></i>
            ${this.pic('bag', at)}
            <b class="wr-num" data-el="hp" style="position:absolute;left:0;right:0;top:63px;text-align:center;color:${P.paper.ink}"></b></div>`;
    },
    // Сколько крови: обрезаем картинку сверху, на срез кладём светлую кромку.
    level(el, v) {
        const L = this.LEVEL, y = L.bottom - (L.bottom - L.top) * Math.max(0, Math.min(1, v));
        el.blood.style.clipPath = `inset(${y.toFixed(1)}px 0 0 0)`;
        el.level.style.transform = `translateY(${y.toFixed(1)}px)`;
        el.level.style.opacity = v > 0.02 && v < 0.98 ? 1 : 0;
    },

    // ================= ВЕШАЛКА =================
    // Сама стойка — в комнате, здесь только вещи: их место и есть кнопка.
    stand(gear) {
        const R = WRATH_ROOM, S = R.stand, W = PALETTE.wrathScene, P = PALETTE.wrathRoom;
        let s = `<defs><linearGradient id="wra-i" x2="1" y2="1"><stop stop-color="${W.iron[700]}"/><stop offset=".55" stop-color="${W.iron[300]}"/><stop offset="1" stop-color="${P.warm[300]}"/></linearGradient></defs>`;
        Object.keys(S.slots).forEach(k => {
            const r = S.slots[k], cx = r.x + r.w / 2, cy = r.y + r.h / 2, size = Math.min(r.w, r.h) * 0.94, on = WRATH_GEAR.items[gear[k]];
            s += on ? this.shape(k, cx, cy, size, `fill="url(#wra-i)" ${this.line(1.2)}`)
                : this.shape(k, cx, cy, size * 0.86, `fill="${PALETTE.ink}" fill-opacity=".3" stroke="${P.paper[500]}" stroke-opacity=".75" stroke-width="1" stroke-dasharray="2 1.6"`);
        });
        return this.svg(R.W, R.H, s);
    }
};

if (typeof window !== 'undefined') window.WrathRoomArt = WrathRoomArt;
