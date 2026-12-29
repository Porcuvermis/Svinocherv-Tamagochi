// ================= ГНЕВ: КАЗАРМА, БОЛВАНКА =================
// Временный рисунок каркаса: показать, где что стоит, и дать всему понятный
// силуэт. Красоту сюда не вносить — настоящий рисунок встанет на те же места
// (WRATH_ROOM) отдельным файлом, а этот будет удалён.
// План — docs/plan/37-wrath-polish.md.
const WrathRoomBlock = {
    rect(x, y, w, h, f, r, more) { return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r || 0}" fill="${f}" ${more || ''}/>`; },
    path(d, f, more) { return `<path d="${d}" fill="${f}" ${more || ''}/>`; },
    dot(x, y, r, f, more) { return `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more || ''}/>`; },
    line(w, c) { return `stroke="${c || PALETTE.ink}" stroke-width="${w || STROKE.main}" stroke-linejoin="round" stroke-linecap="round"`; },
    svg(w, h, body, box) { return `<svg width="${w}" height="${h}" viewBox="${box || `0 0 ${w} ${h}`}" aria-hidden="true">${body}</svg>`; },
    place(r) { return `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; },
    // Силуэт места снаряжения — данные конфига, поле 24×24.
    shape(key, x, y, size, attrs) {
        const s = WRATH_GEAR.slots.find(q => q.key === key), k = size / 24;
        return `<path d="${s.shape}" transform="translate(${x - size / 2} ${y - size / 2}) scale(${k})" ${attrs}/>`;
    },
    HEART: 'M12 21C5 15.6 2.5 12 2.5 8.4A5 5 0 0 1 12 6.2a5 5 0 0 1 9.5 2.2C21.5 12 19 15.6 12 21z',
    arch(r, c) {
        const q = r.w / 2;
        return `M${r.x} ${r.y + r.h}V${r.y + q}A${q} ${q} 0 0 1 ${r.x + r.w} ${r.y + q}V${r.y + r.h}` + (c ? 'z' : '');
    },

    // ================= СБОРКА =================
    html() {
        const R = WRATH_ROOM, P = PALETTE.wrathRoom, S = R.stand.slots, w = R.worm;
        const win = r => `${this.place(r)};border-radius:${r.w / 2}px ${r.w / 2}px 0 0`;
        const shop = `left:${R.shop.x}px;top:${R.shop.y}px`;
        const plate = (r, c) => `${this.place(r)};background:${c};color:${P.paper.ink}`;
        const ico = d => this.svg(17, 17, this.path(d, P.paper.ink), '0 0 24 24');
        const shapeOf = k => WRATH_GEAR.slots.find(s => s.key === k).shape;
        return `<div class="wr-world" data-el="world">
            ${this.back()}
            <div class="wr-win" style="${win(R.path)}"><div data-el="farPath">${this.dusk()}</div></div>
            <div class="wr-win" style="${win(R.gate)}"><div data-el="farGate">${this.sand()}</div>
                <div class="wr-dark" style="background:${PALETTE.wrathScene.pit[900]}b0"></div>
                <div class="wr-grid">${this.grid()}</div></div>
            ${this.mid()}
            <div class="wr-light" data-el="lightArena" style="${shop}">${this.shopLight('arena')}</div>
            <div class="wr-light" data-el="lightTrail" style="${shop}">${this.shopLight('trail')}</div>
            ${this.counter()}
            <div class="wr-tokens" style="left:${R.shop.x + 12}px;top:${R.shop.y + 256}px;color:${P.paper[500]}">
                <span data-cur="wrath_token">${TokenArt.svg('wrath_token', 0, { whole: true, size: 34 })}</span>
                <b class="wr-num" data-el="tokens" style="font-size:24px"></b>
                <span data-cur="wrath_shard" data-el="part"></span></div>
            <div data-el="stand" style="left:0;top:0"></div>
            <div class="wr-plate" style="${plate(R.plates.arena, P.warm[300])}">
                ${ico(shapeOf('weapon'))}<b class="wr-num" data-el="damage"></b>
                ${ico(shapeOf('shield'))}<b class="wr-num" data-el="armor"></b></div>
            <div data-el="pack" style="left:0;top:0"></div>
            <div class="wr-plate" style="${plate(R.plates.trail, P.cold[300])}">
                ${ico(this.HEART)}<b class="wr-num" data-el="runHp"></b>
                ${ico(shapeOf('weapon'))}<b class="wr-num" data-el="runDamage"></b></div>
            <div style="left:${w.x}px;top:${w.y}px">${this.svg(1, 1, `<ellipse rx="86" ry="13" fill="${PALETTE.ink}" opacity=".35"/>`)}</div>
            ${this.tube()}
            <div class="wrath-lobby-box" data-el="worm" style="left:${w.x - 150}px;top:${w.y - w.h}px;width:300px;height:${w.h}px">
                <div class="worm-stage" data-el="stage"></div></div>
            ${this.drip()}
        </div>
        <svg class="wr-hint" data-el="hint" viewBox="0 0 ${R.V} ${R.H}"></svg>`;
    },

    // ================= СТЕНА И ПОЛ =================
    back() {
        const R = WRATH_ROOM, P = PALETTE.wrathRoom, i = PALETTE.ink;
        let s = `<defs><linearGradient id="wrb-w" x2="1" y2="0"><stop offset=".1" stop-color="${P.cold[700]}"/><stop offset=".9" stop-color="${P.warm[700]}"/></linearGradient>
            <linearGradient id="wrb-f" x2="1" y2="0"><stop offset=".1" stop-color="${P.cold[500]}"/><stop offset=".95" stop-color="${P.warm[300]}"/></linearGradient></defs>`;
        s += this.rect(-80, 0, 760, R.floor, 'url(#wrb-w)') + this.rect(-80, R.floor, 760, R.H - R.floor, 'url(#wrb-f)');
        // Пол уходит к одной точке: швы плит сходятся за опорой лавки.
        [-260, -120, 20, 160, 300, 440, 580, 720, 860].forEach(x => { s += this.path(`M${300 + (x - 300) * 0.72} ${R.floor}L${x} ${R.H}`, 'none', `stroke="${i}" stroke-opacity=".3" stroke-width="2.5"`); });
        [570, 630, 714].forEach(y => { s += this.path(`M-80 ${y}H680`, 'none', `stroke="${i}" stroke-opacity=".3" stroke-width="2.5"`); });
        s += this.path(`M-80 ${R.floor}H680`, 'none', this.line(4));
        s += this.path('M-80 44Q120 -14 300 44Q480 -14 680 44', 'none', this.line(13)) + this.path('M-80 44Q120 -14 300 44Q480 -14 680 44', 'none', this.line(7, P.warm[500]));
        return this.svg(R.W, R.H, s);
    },

    // ================= ДАЛИ =================
    dusk() {
        const r = WRATH_ROOM.path, P = PALETTE.wrathRoom, H = P.hills, i = PALETTE.ink, W = r.w;
        let s = `<defs><linearGradient id="wrb-d" x2="0" y2="1"><stop stop-color="${P.dusk[900]}"/><stop offset=".3" stop-color="${P.dusk[700]}"/><stop offset=".46" stop-color="${P.dusk[300]}"/></linearGradient></defs>`;
        s += this.rect(-60, 0, W + 120, r.h, 'url(#wrb-d)') + this.dot(W - 42, 74, 14, P.dusk[300]);
        s += this.path(`M-60 230Q90 150 ${W + 60} 220V${r.h}H-60z`, H.far);
        s += this.path('M70 176v-50h8v8h6v-8h8v-34l12-24 12 24v34h8v8h6v-8h8v50z', P.dusk[900]);
        s += this.path(`M-60 300Q90 236 ${W + 60} 306V${r.h}H-60z`, H.mid);
        s += [[24, 282, 1], [44, 276, 0], [150, 274, 1], [168, 280, 0]].map(([x, y, c]) => c
            ? this.path(`M${x} ${y}v-22M${x - 6} ${y - 14}h12`, 'none', this.line(4, i)) : this.path(`M${x - 6} ${y}v-13q0-7 6-7t6 7v13z`, i)).join('');
        s += this.path(`M-60 380Q80 338 ${W + 60} 386V${r.h}H-60z`, H.near);
        s += [[4, 402, 66], [30, 392, 58], [56, 386, 50], [146, 388, 52], [172, 396, 60], [194, 408, 70]].map(([x, y, h]) => this.path(`M${x} ${y - h}l${h * 0.34} ${h}h${-h * 0.68}z`, H.pine)).join('');
        s += this.path('M100 176Q84 206 106 236Q124 262 92 296Q74 326 104 352Q120 366 112 386', 'none', this.line(8, H.road));
        s += this.path(`M106 380Q124 410 92 ${r.h}H176Q136 420 122 380z`, H.road);
        s += `<g class="wr-fires">${[[112, 420, 9], [98, 318, 6]].map(([x, y, q]) => this.dot(x, y, q * 1.8, PALETTE.wrathScene.fire[500], 'opacity=".45"') + this.dot(x, y, q, PALETTE.wrathScene.fire[100])).join('')}</g>`;
        return this.svg(W, r.h, s);
    },
    sand() {
        const r = WRATH_ROOM.gate, W = PALETTE.wrathScene, w = r.w;
        let s = this.rect(-60, 0, w + 120, r.h, W.fire[100]);
        for (let q = 0; q < 6; q++) for (let k = -3; k < 13; k++) s += this.path(`M${k * 18 + (q % 2) * 9} ${152 + q * 32}v-14q0-8 6-8t6 8v14z`, W.wood[500], `opacity="${0.3 + q * 0.1}"`);
        return this.svg(w, r.h, s + this.rect(-60, 312, w + 120, 8, W.wood[700]) + this.rect(-60, 320, w + 120, r.h - 320, W.sand[100]));
    },
    grid() {
        const r = WRATH_ROOM.gate, I = PALETTE.wrathScene.iron, n = 7;
        let s = '';
        for (let k = 0; k <= n; k++) { const x = 12 + k * (r.w - 24) / n; s += this.path(`M${x} -20V${r.h - 14}l-5-9M${x} ${r.h - 14}l5-9`, 'none', this.line(6, I[900])); }
        for (let y = 20; y < r.h - 30; y += 44) s += this.path(`M0 ${y}H${r.w}`, 'none', this.line(5, I[700]));
        return this.svg(r.w, r.h, s);
    },

    // ================= АРКИ И ЛАВКА =================
    mid() {
        const R = WRATH_ROOM, P = PALETTE.wrathRoom, W = PALETTE.wrathScene, q = R.shop;
        const jamb = (r, c) => this.path(this.arch(r), 'none', this.line(18)) + this.path(this.arch(r), 'none', this.line(12, c));
        return this.svg(R.W, R.H, jamb(R.path, P.cold[300]) + jamb(R.gate, P.warm[300])
            + this.rect(q.x, q.y, q.w, q.h, W.wood[900], 4, this.line()) + this.rect(q.x + 8, q.y + 34, q.w - 16, 210, W.pit[900], 3));
    },
    // Свет и товар режима: две картинки, проявляются по ходу камеры.
    shopLight(mode) {
        const q = WRATH_ROOM.shop, P = PALETTE.wrathRoom, c = P.lamp[mode], id = 'wrb-l' + mode, pale = `fill="${P.paper[500]}"`;
        let s = `<defs><radialGradient id="${id}"><stop stop-color="${c}" stop-opacity=".85"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>`
            + this.dot(q.w / 2, 116, 92, `url(#${id})`) + this.rect(14, 104, q.w - 28, 6, PALETTE.wrathScene.wood[500], 2);
        if (mode === 'arena') s += this.shape('helmet', 34, 84, 30, pale) + this.shape('weapon', 67, 82, 34, pale) + this.shape('shield', 100, 84, 30, pale);
        else s += this.eye(67, 86, 1);
        return this.svg(q.w, q.h, s);
    },
    counter() {
        const R = WRATH_ROOM, q = R.shop, W = PALETTE.wrathScene, x = q.x + q.w / 2, y = q.y + 244;
        let s = this.path(`M${x - 40} ${y}q2-78 40-86q38 8 40 86z`, W.pit[500], this.line()) + this.path(`M${x - 17} ${y - 42}q-2-34 17-35t17 35q-17 11-34 0z`, PALETTE.ink)
            + this.dot(x - 7, y - 54, 3, W.fire[100]) + this.dot(x + 7, y - 54, 3, W.fire[100]);
        s += this.rect(q.x - 6, y - 4, q.w + 12, 15, W.wood[300], 3, this.line()) + this.rect(q.x + 2, y + 11, q.w - 4, q.h - 255, W.wood[500], 0, this.line());
        s += this.path(`M${q.x - 8} ${q.y - 4}h${q.w + 16}l-9 38H${q.x + 1}z`, W.cloth[500], this.line());
        return this.svg(R.W, R.H, s);
    },

    // ================= КАПЕЛЬНИЦА =================
    // Стойка — в комнате, пакет качается отдельным слоем вокруг крюка.
    tube() {
        const D = WRATH_ROOM.drip, b = D.bag, x = D.x, W = PALETTE.wrathScene.wood, w = WRATH_ROOM.worm, mid = b.x + b.w / 2;
        const pole = `M${x - 8} 634V${b.y - 34}q0-16 16-16t${mid - x - 8} 14`, legs = `M${x - 30} 640L${x - 8} 606L${x + 14} 640`;
        const hose = `M${mid} ${b.y + b.h + 10}q-2 60-36 70Q${x - 34} ${b.y + 260} ${x - 26} 540Q${x - 28} 640 ${w.x + 4} ${w.y - 92}`;
        return this.svg(1, 1, this.path(pole + legs, 'none', this.line(11)) + this.path(pole + legs, 'none', this.line(6.5, W[300]))
            + this.path(hose, 'none', this.line(5, PALETTE.wrathRoom.glass)) + this.path(hose, 'none', this.line(2.5, PALETTE.wrathRoom.blood[500])));
    },
    drip() {
        const b = WRATH_ROOM.drip.bag, P = PALETTE.wrathRoom, B = P.blood;
        return `<div class="wr-drip" data-el="drip" style="left:${b.x}px;top:${b.y - 18}px;width:${b.w}px;height:${b.h + 30}px">
            ${this.svg(b.w, b.h + 30, this.dot(b.w / 2, 9, 7, 'none', this.line(3.5, PALETTE.wrathScene.iron[300])) + this.rect(1.5, 18, b.w - 3, b.h, P.glass, 13, `fill-opacity=".45" stroke="${P.glass}" stroke-width="3"`))}
            <div class="wr-blood" data-el="blood" style="position:absolute;left:5px;top:23px;width:${b.w - 10}px;height:${b.h - 10}px;border-radius:9px;background:linear-gradient(${B[300]} 0 5px, ${B[500]} 5px)"></div>
            <b class="wr-num" data-el="hp" style="position:absolute;left:4px;right:4px;top:56px;padding:5px 0;text-align:center;border-radius:4px;background:${P.paper[500]};color:${P.paper.ink}"></b></div>`;
    },

    // ================= ВЕШАЛКА И РЮКЗАК =================
    stand(gear) {
        const R = WRATH_ROOM, S = R.stand, x = S.x, W = PALETTE.wrathScene, P = PALETTE.wrathRoom;
        const wood = `M${x} 560V752M${x - 58} 602H${x + 58}M${x - 28} 756L${x} 724L${x + 28} 756`;
        let s = `<ellipse cx="${x}" cy="758" rx="66" ry="9" fill="${PALETTE.ink}" opacity=".35"/>` + this.path(wood, 'none', this.line(12)) + this.path(wood, 'none', this.line(7, W.wood[300]));
        Object.keys(S.slots).forEach(k => {
            const r = S.slots[k], cx = r.x + r.w / 2, cy = r.y + r.h / 2, size = Math.min(r.w, r.h) * 0.94, on = WRATH_GEAR.items[gear[k]];
            s += this.shape(k, cx, cy, size, on ? `fill="${W.iron[300]}" ${this.line(1.2)}`
                : `fill="${P.paper[500]}" fill-opacity=".14" stroke="${P.paper[500]}" stroke-width="1" stroke-dasharray="2 1.6"`);
        });
        return this.svg(R.W, R.H, s);
    },
    eye(x, y, k) {
        return `<g transform="translate(${x} ${y}) scale(${k})">` + this.path('M-20 0q20-22 40 0q-20 22-40 0z', PALETTE.wrathRoom.paper[500], this.line(2.5)) + this.dot(0, 0, 7.5, PALETTE.wrathRoom.lamp.trail, this.line(2)) + this.dot(0, 0, 3, PALETTE.ink) + '</g>';
    },
    pack(sense) {
        const r = WRATH_ROOM.pack, W = PALETTE.wrathScene.wood, L = this.line(), x = r.x + r.w / 2 + 6;
        return this.svg(WRATH_ROOM.W, WRATH_ROOM.H, `<ellipse cx="${x}" cy="756" rx="66" ry="9" fill="${PALETTE.ink}" opacity=".35"/>`
            + this.path(`M${x - 62} 752L${x - 50} 612q-2-16 10-16t9 12-10 7`, 'none', this.line(10)) + this.path(`M${x - 62} 752L${x - 50} 612q-2-16 10-16t9 12-10 7`, 'none', this.line(5.5, W[300]))
            + this.rect(x - 38, 650, 78, 24, PALETTE.wrathRoom.cold[500], 11, L) + this.rect(x - 44, 664, 90, 90, W[500], 18, L)
            + this.path(`M${x - 44} 690q45 28 90 0v-8q0-18-18-18h-54q-18 0-18 18z`, W[300], L) + this.rect(x - 6, 698, 15, 19, PALETTE.wrathRoom.paper[500], 3, L)
            + (sense ? this.eye(x + 1, 736, 0.8) : ''));
    }
};

if (typeof window !== 'undefined') window.WrathRoomBlock = WrathRoomBlock;
