// ================= САД: БЛИЖНИЙ ФОН (за грядками) =================
// Продолжение GardenBackdrop (garden-backdrop.js). Всё, что стоит сразу за
// участком: изгородь, деревья, гамак, сарай, колодец, подсолнухи, кусты,
// тачка. Печётся в холст вместе с остальным фоном, едет с долей хода 0.55.
//
// ---------- ГДЕ ЧТО СТОИТ ----------
// Не россыпью из случайных, а РАССТАНОВКОЙ: у каждой грядки в кадре свой
// предмет-примета. Камера на грядке i видит полосу этого слоя
// [42 + 131·i, 278 + 131·i] (зум 1.65, доля 0.55, шаг грядок 238), и
// предметы расставлены по этим окнам: первая грядка — гамак (лень!), вторая —
// подсолнухи, третья — сарай, дальше колодец, тачка, деревья разных пород.
// Ряд одинаковых предметов читался обоями, а не садом.
//
// ---------- ТРИ РЯДА ----------
// Дальние деревья в дымке (за изгородью, мельче) → задний ряд (деревья,
// гамак, сарай) → изгородь → передний ряд (колодец, кусты, подсолнухи,
// тачка, трава у столбов). Порядок рисования — это глубина.
//
// Линии тонкие (деталь / зум) и не чистые чернила, а чернила, разбавленные
// цветом предмета: контур во всю силу — только у того, что трогает палец.
Object.assign(GardenBackdrop, {

    NEAR_PLAN: {
        far:   [ { x: 8, s: 0.62 }, { x: 290, s: 0.7 }, { x: 372, s: 0.58 }, { x: 515, s: 0.66 },
                 { x: 745, s: 0.6 }, { x: 905, s: 0.7 }, { x: 1065, s: 0.58 }, { x: 1195, s: 0.66 },
                 { x: 1345, s: 0.62 }, { x: 1485, s: 0.7 } ],
        back:  [ { k: 'hammock', x: 165 }, { k: 'shed', x: 430 }, { k: 'apple', x: 568, s: 1 },
                 { k: 'birch', x: 652, s: 0.95 }, { k: 'oak', x: 800, s: 1.05 }, { k: 'apple', x: 1012, s: 0.95 },
                 { k: 'birch', x: 1118, s: 1 }, { k: 'oak', x: 1262, s: 1 }, { k: 'apple', x: 1420, s: 1.05 },
                 { k: 'birch', x: 1528, s: 0.9 } ],
        front: [ { k: 'flowers', x: 58 }, { k: 'sunflowers', x: 300 }, { k: 'bush', x: 362, v: 'pink' },
                 { k: 'bush', x: 612, v: 'white' }, { k: 'well', x: 704 }, { k: 'barrow', x: 884 },
                 { k: 'sunflowers', x: 962 }, { k: 'flowers', x: 1060 }, { k: 'bush', x: 1182, v: 'berry' },
                 { k: 'sunflowers', x: 1334 }, { k: 'bush', x: 1468, v: 'pink' } ]
    },

    // Цвет с поправкой на даль: дальние деревья те же, но ушедшие в дымку.
    _hz: 0,
    C(hex) { return this._hz ? gdMix(hex, PALETTE.garden.haze, this._hz) : hex; },
    uid(p) { this._uidN = (this._uidN || 0) + 1; return 'n' + p + this._uidN; },
    lw() { return STROKE.detail / GARDEN_ART.ZOOM; },
    inkOf(hex, t) { return this.C(gdMix(PALETTE.ink, hex, t == null ? 0.4 : t)); },

    near(sp) {
        const B = this.BASE, P = this.NEAR_PLAN;
        const rng = gdRng(41);
        this._uidN = 0;
        const out = [];
        // Дальние деревья — дымка 0.24, стоят чуть выше (дальше).
        this._hz = 0.24;
        P.far.forEach(t => out.push(`<g transform="translate(${t.x} ${B - 8}) scale(${t.s})">${this.tree(rng() < 0.5 ? 'oak' : 'apple', gdRng(t.x * 7 + 3), true)}</g>`));
        this._hz = 0;
        P.back.forEach(o => out.push(`<g transform="translate(${o.x} ${B - 6}) scale(${o.s || 1})">${this.thing(o, gdRng(o.x * 13 + 5))}</g>`));
        out.push(this.fence(sp.x0, sp.x0 + sp.w, B));
        // Трава у столбов — между предметами переднего ряда.
        for (let x = sp.x0 + 10; x < sp.x0 + sp.w; x += 16 + rng() * 26) {
            out.push(`<g transform="translate(${x.toFixed(0)} ${(B + 4 + rng() * 6).toFixed(0)}) scale(${(0.6 + rng() * 0.6).toFixed(2)})">${this.grass(gdRng(x * 3 + 1))}</g>`);
        }
        P.front.forEach(o => out.push(`<g transform="translate(${o.x} ${B + 12}) scale(${o.s || 1})">${this.thing(o, gdRng(o.x * 17 + 9))}</g>`));
        return out.join('');
    },

    thing(o, rng) {
        switch (o.k) {
            case 'hammock':    return this.hammock(rng);
            case 'shed':       return this.shed(rng);
            case 'well':       return this.well(rng);
            case 'sunflowers': return this.sunflowers(rng);
            case 'bush':       return this.bush(o.v, rng);
            case 'barrow':     return this.barrow(rng);
            case 'flowers':    return this.wildflowers(rng);
            default:           return this.tree(o.k, rng);
        }
    },

    // Тень на земле: вправо от предмета (солнце слева), мягкая.
    groundShadow(w, dx) {
        return `<ellipse cx="${(dx == null ? w * 0.45 : dx).toFixed(1)}" cy="1.5" rx="${(w * 0.95).toFixed(1)}" ry="${Math.max(3, w * 0.12).toFixed(1)}"
                         fill="${gdA(PALETTE.garden.shadow, 0.2)}"/>`;
    },

    // ---------- КРОНА ----------
    // Крона — гроздья, но освещённые ОДНИМ светом: заливка одна на всю крону
    // (радиальная, из левого верхнего края), а не своя у каждой грозди —
    // иначе каждая гроздь светится своей лампочкой и крона становится бусами
    // (palette.js, «единый источник света»). Объём между гроздьями даёт тень
    // верхней на нижнюю, контур — обводка ПОД заливкой (виден только внешний
    // край силуэта).
    crown(cx, cy, R, rng, o) {
        const k = PALETTE.garden, opt = o || {};
        const ry = opt.flat || 0.86, n = opt.n || 12;
        const cl = [];
        for (let i = 0; i < n; i++) {
            const a = -Math.PI + (i + rng() * 0.6) * 2 * Math.PI / n;
            const r = R * (0.32 + rng() * 0.14);
            let y = cy + Math.sin(a) * R * ry * 0.66;
            if (Math.sin(a) > 0.4) y -= R * 0.12;          // низ кроны плоский
            cl.push({ x: cx + Math.cos(a) * R * 0.68, y, r });
        }
        for (let i = 0; i < Math.round(n * 0.6); i++) {
            const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * 0.45;
            cl.push({ x: cx + Math.cos(a) * R * d, y: cy + Math.sin(a) * R * ry * d - R * 0.08, r: R * (0.36 + rng() * 0.14) });
        }
        // Нижние рисуются первыми: верхняя гроздь ложится поверх и бросает
        // на нижнюю тень.
        cl.sort((p, q) => q.y - p.y);
        const g = this.uid('g'), clip = this.uid('c'), lw = this.lw();
        const circles = (dx, dy, mul) => cl.map(c => `<circle cx="${(c.x + dx * c.r).toFixed(1)}" cy="${(c.y + dy * c.r).toFixed(1)}" r="${(c.r * mul).toFixed(1)}"/>`).join('');
        const out = [`<defs>
            <radialGradient id="${g}" cx="${(cx - R * 0.5).toFixed(1)}" cy="${(cy - R * 0.6).toFixed(1)}" r="${(R * 2).toFixed(1)}" gradientUnits="userSpaceOnUse">
                <stop offset="0"    stop-color="${this.C(gdMix(k.leaf[300], k.leaf[100], 0.35))}"/>
                <stop offset="0.32" stop-color="${this.C(k.leaf[500])}"/>
                <stop offset="0.7"  stop-color="${this.C(k.leaf[700])}"/>
                <stop offset="1"    stop-color="${this.C(k.leaf[900])}"/>
            </radialGradient>
            <clipPath id="${clip}">${circles(0, 0, 1)}</clipPath>
        </defs>`];
        if (!opt.noOutline) out.push(`<g fill="none" stroke="${this.inkOf(k.leaf[900], 0.3)}" stroke-width="${(lw * 2.2).toFixed(2)}">${circles(0, 0, 1)}</g>`);
        // Гроздь за гроздью: тень от неё на то, что под ней, потом она сама.
        const body = [];
        cl.forEach(c => {
            body.push(`<circle cx="${(c.x + c.r * 0.14).toFixed(1)}" cy="${(c.y + c.r * 0.2).toFixed(1)}" r="${c.r.toFixed(1)}" fill="${this.C(k.leaf[900])}" opacity="0.38"/>`);
            body.push(`<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${c.r.toFixed(1)}" fill="url(#${g})"/>`);
        });
        out.push(`<g clip-path="url(#${clip})">${body.join('')}`);
        // Мелкий лист: на свету светлый, в тени тёмный — фактура, а не узор.
        const lv = [];
        const m = Math.round(R * 1.6);
        for (let i = 0; i < m; i++) {
            const c = cl[Math.floor(rng() * cl.length)], a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * c.r * 0.9;
            const x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d;
            const L = (-(x - cx) * 0.6 - (y - cy) * 0.8) / R;
            const col = L > 0.15 ? k.leaf[100] : (L < -0.35 ? k.leaf[900] : k.leaf[300]);
            const op = L > 0.15 ? 0.75 : (L < -0.35 ? 0.45 : 0.35);
            lv.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(R * 0.045 + 0.8).toFixed(1)}" ry="${(R * 0.022 + 0.45).toFixed(1)}"
                     transform="rotate(${(rng() * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${this.C(col)}" opacity="${op}"/>`);
        }
        out.push(lv.join(''));
        // Кромка против солнца: светлая дужка по левому верху крайних гроздей.
        cl.forEach(c => {
            const L = (-(c.x - cx) * 0.6 - (c.y - cy) * 0.8) / R;
            if (L < 0.25) return;
            const r = c.r * 0.9, a0 = 3.5, a1 = 4.6;
            out.push(`<path d="M${(c.x + Math.cos(a0) * r).toFixed(1)} ${(c.y + Math.sin(a0) * r).toFixed(1)}
                         A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(c.x + Math.cos(a1) * r).toFixed(1)} ${(c.y + Math.sin(a1) * r).toFixed(1)}"
                         fill="none" stroke="${this.C(k.leaf[100])}" stroke-width="${(lw * 1.6).toFixed(2)}" stroke-linecap="round" opacity="0.8"/>`);
        });
        out.push('</g>');
        return { svg: out.join(''), cl };
    },

    // ---------- ДЕРЕВО ----------
    // Рисуется от подошвы (0,0). kind: apple (круглая крона, яблоки), oak
    // (широкая, неровная), birch (белый ствол с чёрными чёрточками, крона
    // выше и светлее).
    tree(kind, rng, far) {
        const k = PALETTE.garden, lw = this.lw();
        const birch = kind === 'birch', oak = kind === 'oak';
        const h = (birch ? 196 : oak ? 176 : 160) * (0.94 + rng() * 0.12);
        const R = (birch ? 40 : oak ? 62 : 52) * (0.92 + rng() * 0.16);
        const cy = -h + R * 0.9, tw = birch ? 5.5 : oak ? 11 : 9;
        const out = [];
        if (!far) out.push(this.groundShadow(R * 0.9, R * 0.55));
        // Ствол: сужается кверху, у земли — корневой раструб.
        const tg = this.uid('t');
        const bark = birch ? [k.stone[100], k.stone[300], k.stone[500]] : [k.bark[300], k.bark[500], k.bark[700]];
        out.push(`<defs><linearGradient id="${tg}" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="${this.C(bark[0])}"/><stop offset="0.5" stop-color="${this.C(bark[1])}"/><stop offset="1" stop-color="${this.C(bark[2])}"/>
        </linearGradient></defs>`);
        const top = cy + R * 0.2;
        out.push(`<path d="M${-tw * 1.5} 0 Q${-tw * 0.55} -3 ${-tw * 0.55} -12 L${-tw * 0.4} ${top.toFixed(1)} L${tw * 0.4} ${top.toFixed(1)} L${tw * 0.55} -12 Q${tw * 0.55} -3 ${tw * 1.5} 0 Z"
                        fill="url(#${tg})" stroke="${this.inkOf(bark[2], 0.35)}" stroke-width="${lw.toFixed(2)}" stroke-linejoin="round"/>`);
        // Ветви в крону — их видно в просветах снизу.
        const br = this.inkOf(bark[1], 0.75);
        out.push(`<path d="M0 ${(top + 18).toFixed(1)} Q${(-R * 0.2).toFixed(1)} ${(cy + R * 0.3).toFixed(1)} ${(-R * 0.45).toFixed(1)} ${(cy + R * 0.05).toFixed(1)}
                         M0 ${(top + 12).toFixed(1)} Q${(R * 0.25).toFixed(1)} ${(cy + R * 0.25).toFixed(1)} ${(R * 0.5).toFixed(1)} ${cy.toFixed(1)}"
                        fill="none" stroke="${this.C(bark[1])}" stroke-width="${(tw * 0.45).toFixed(1)}" stroke-linecap="round"/>`);
        if (birch) {
            // Чёрточки берёзы: короткие, поперёк ствола.
            for (let y = -10; y > top; y -= 7 + rng() * 9) {
                const w = tw * (0.35 + rng() * 0.5);
                out.push(`<path d="M${(-tw * 0.45).toFixed(1)} ${y.toFixed(1)} q${(w * 0.5).toFixed(1)} -1 ${w.toFixed(1)} 0" stroke="${this.C(PALETTE.ink)}" stroke-width="${(1 + rng()).toFixed(1)}" stroke-linecap="round" opacity="0.75"/>`);
            }
        } else {
            for (let i = 0; i < 4; i++) {
                const x = -tw * 0.3 + i * tw * 0.2;
                out.push(`<path d="M${x.toFixed(1)} -4 q${(rng() * 2 - 1).toFixed(1)} ${((top + 4) * 0.5).toFixed(1)} ${(rng() * 1.6 - 0.8).toFixed(1)} ${(top + 6).toFixed(1)}"
                                fill="none" stroke="${this.C(k.bark[700])}" stroke-width="${(lw * 0.7).toFixed(2)}" opacity="0.6"/>`);
            }
        }
        const c = this.crown(0, cy, R, rng, { n: oak ? 14 : 12, flat: oak ? 0.74 : birch ? 1.05 : 0.86 });
        out.push(c.svg);
        if (kind === 'apple' && !far) {
            // Яблоки — по нижней половине кроны, где их видно из-за листвы.
            for (let i = 0; i < 11; i++) {
                const cc = c.cl[Math.floor(rng() * c.cl.length)];
                const x = cc.x + (rng() * 2 - 1) * cc.r * 0.6, y = cc.y + rng() * cc.r * 0.5;
                if (y < cy - R * 0.4) continue;
                out.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
                    <circle r="3.1" fill="${k.bloom.red}" stroke="${this.inkOf(k.bloom.red, 0.4)}" stroke-width="${(lw * 0.7).toFixed(2)}"/>
                    <circle cx="-1.1" cy="-1.1" r="1.1" fill="${k.cloud.lit}" opacity="0.75"/>
                </g>`);
            }
        }
        return out.join('');
    },

    // ---------- ГАМАК ----------
    // Лень во плоти: гамак между двумя деревьями, в нём лежит сам свиночервь
    // (garden-backdrop-worm.js) — голова на подушке, шляпа на животе, хвост
    // через край. Порядок — это глубина: изнанка дальнего борта → подушка и
    // червь → ближний борт ткани (прячет низ колец) → хвост и шляпа поверх.
    hammock(rng) {
        const k = PALETTE.garden, lw = this.lw();
        const out = [this.groundShadow(70, 40)];
        out.push(`<g transform="translate(-62 0)">${this.tree('oak', gdRng(901))}</g>`);
        out.push(`<g transform="translate(62 0)">${this.tree('apple', gdRng(902))}</g>`);
        // Тень гамака на траве — под весом он провис, тень гуще.
        out.push(`<ellipse cx="10" cy="3" rx="48" ry="5.5" fill="${gdA(k.shadow, 0.22)}"/>`);
        const L = -55, Rx = 55, yE = -64;
        // Ближний борт провис сильнее дальнего: так видно, что внутри тяжело.
        const top = `M${L} ${yE} Q0 -30 ${Rx} ${yE}`;
        const far = `M${L} ${yE} Q0 -48 ${Rx} ${yE}`;
        const cid = this.uid('h');
        const stripes = [];
        const sc = [k.cloth.warm, k.cloth.pale, k.cloth.red, k.cloth.pale];
        for (let i = 0; i < 12; i++) {
            const x = L + i * (Rx - L) / 12;
            stripes.push(`<rect x="${x.toFixed(1)}" y="-80" width="${((Rx - L) / 12 + 0.4).toFixed(1)}" height="80" fill="${sc[i % 4]}"/>`);
        }
        const S = stripes.join('');
        out.push(`<defs><clipPath id="${cid}"><path d="${top} L${Rx} ${yE} Q0 -10 ${L} ${yE} Z"/></clipPath>
            <clipPath id="${cid}i"><path d="${far} L${Rx} ${yE} Q0 -30 ${L} ${yE} Z"/></clipPath>
            <clipPath id="${cid}a"><path d="${top} L${Rx} -100 L${L} -100 Z"/></clipPath>
            <linearGradient id="${cid}g" x1="0" y1="-58" x2="0" y2="-20" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${k.cloud.lit}" stop-opacity="0.25"/><stop offset="1" stop-color="${k.shadow}" stop-opacity="0.38"/>
            </linearGradient></defs>`);
        // Верёвки веером от ткани к стволам.
        const rope = this.inkOf(k.burlap[700], 0.5);
        out.push(`<path d="M${L} ${yE} L-58 -76 M${L} ${yE} L-57 -70 M${L} ${yE + 2} L-58 -66
                         M${Rx} ${yE} L58 -76 M${Rx} ${yE} L57 -70 M${Rx} ${yE + 2} L58 -66"
                        stroke="${rope}" stroke-width="${(lw * 0.9).toFixed(2)}" fill="none"/>`);
        // Изнанка дальнего борта — те же полосы в тени.
        out.push(`<g clip-path="url(#${cid}i)">${S}<rect x="${L}" y="-80" width="${Rx - L}" height="80" fill="${gdA(k.shadow, 0.45)}"/></g>`);
        // Подушка под головой.
        out.push(`<ellipse cx="-41" cy="-59" rx="12" ry="6" transform="rotate(16 -41 -59)" fill="${k.cloth.pale}" stroke="${this.inkOf(k.cloth.pale, 0.45)}" stroke-width="${(lw * 0.8).toFixed(2)}"/>`);
        out.push(this.wormBack(lw));
        // Ближний борт.
        out.push(`<g clip-path="url(#${cid})">${S}<rect x="${L}" y="-80" width="${Rx - L}" height="80" fill="url(#${cid}g)"/></g>`);
        // Тень тела на кромке: ткань под весом уходит внутрь.
        out.push(`<path d="M-30 -52 Q4 -42.5 40 -52" stroke="${k.shadow}" stroke-width="${(lw * 3).toFixed(2)}" fill="none" opacity="0.22" clip-path="url(#${cid})"/>`);
        out.push(`<path d="${top} L${Rx} ${yE} Q0 -10 ${L} ${yE} Z" fill="none" stroke="${this.inkOf(k.cloth.red, 0.35)}" stroke-width="${lw.toFixed(2)}"/>`);
        out.push(this.wormTail(lw));
        out.push(this.wormRingOver(cid + 'a', lw));
        // Шляпа на животе — прикрылся от солнца и бросил.
        out.push(`<g transform="translate(7 -61) rotate(-10) scale(0.82)">
            <ellipse rx="13" ry="3.6" fill="${k.field.wheat}" stroke="${this.inkOf(k.field.straw, 0.4)}" stroke-width="${(lw * 0.9).toFixed(2)}"/>
            <path d="M-6 -1 Q-6 -8 0 -8 Q6 -8 6 -1 Z" fill="${gdMix(k.field.wheat, k.cloud.lit, 0.25)}" stroke="${this.inkOf(k.field.straw, 0.4)}" stroke-width="${(lw * 0.9).toFixed(2)}"/>
            <path d="M-6 -2.4 Q0 -0.6 6 -2.4" stroke="${k.cloth.red}" stroke-width="1.4" fill="none"/>
        </g>`);
        return out.join('');
    },

    // ---------- САРАЙ ----------
    // Косая проекция: фасад прямо, бок уходит вправо вверх. Фасад на свету,
    // бок в тени — свет слева. Крыша — оцинкованный лист с волной.
    shed(rng) {
        const k = PALETTE.garden, lw = this.lw();
        const D = { x: 18, y: -9 }, W = 35, Hh = 50, G = 26;
        const ink = this.inkOf(k.weathered[700], 0.35);
        const out = [`<path d="M${W} 0 L${W + 44} 0 L${W + 30} -10 L${W + D.x} ${D.y} Z" fill="${gdA(k.shadow, 0.2)}"/>`];
        const wg = this.uid('w');
        out.push(`<defs>
            <linearGradient id="${wg}" x1="0" y1="${-Hh - G}" x2="0" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${k.weathered[300]}"/><stop offset="1" stop-color="${k.weathered[500]}"/></linearGradient>
            <linearGradient id="${wg}s" x1="0" y1="${-Hh}" x2="0" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${gdMix(k.weathered[500], k.weathered[700], 0.5)}"/><stop offset="1" stop-color="${k.weathered[700]}"/></linearGradient>
            <linearGradient id="${wg}r" x1="0" y1="-85" x2="0" y2="-50" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${k.roof[300]}"/><stop offset="1" stop-color="${k.roof[500]}"/></linearGradient>
            <linearGradient id="${wg}gl" x1="0" y1="-38" x2="0" y2="-22" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${k.dusk.high}"/><stop offset="1" stop-color="${k.dusk.low}"/></linearGradient>
        </defs>`);
        // Бок.
        out.push(`<path d="M${W} 0 L${W + D.x} ${D.y} L${W + D.x} ${-Hh + D.y} L${W} ${-Hh} Z" fill="url(#${wg}s)" stroke="${ink}" stroke-width="${lw.toFixed(2)}" stroke-linejoin="round"/>`);
        // Фасад с фронтоном одним куском.
        const face = `M${-W} 0 L${-W} ${-Hh} L0 ${-Hh - G} L${W} ${-Hh} L${W} 0 Z`;
        out.push(`<path d="${face}" fill="url(#${wg})"/>`);
        // Доски — вертикальные щели.
        const seams = [];
        for (let x = -W + 7; x < W; x += 7) {
            const yt = -Hh - G * (1 - Math.abs(x) / W);
            seams.push(`M${x} -1 L${x} ${yt.toFixed(1)}`);
        }
        out.push(`<path d="${seams.join(' ')}" stroke="${k.weathered[700]}" stroke-width="${(lw * 0.8).toFixed(2)}" opacity="0.55"/>`);
        out.push(`<path d="${face}" fill="none" stroke="${ink}" stroke-width="${lw.toFixed(2)}" stroke-linejoin="round"/>`);
        // Тень свеса крыши на фасаде.
        out.push(`<path d="M${-W} ${-Hh} L0 ${-Hh - G} L${W} ${-Hh} L${W} ${-Hh + 5} L0 ${-Hh - G + 5} L${-W} ${-Hh + 5} Z" fill="${k.shadow}" opacity="0.22"/>`);
        // Скат крыши (правый — левый за коньком).
        const rf = `M0 ${-Hh - G - 3} L${D.x} ${-Hh - G - 3 + D.y} L${W + 4 + D.x} ${-Hh + 3 + D.y} L${W + 4} ${-Hh + 3} Z`;
        out.push(`<path d="${rf}" fill="url(#${wg}r)"/>`);
        const wav = [];
        for (let i = 1; i < 8; i++) {
            const t = i / 8;
            wav.push(`M${(D.x * t).toFixed(1)} ${(-Hh - G - 3 + D.y * t).toFixed(1)} L${(W + 4 + D.x * t).toFixed(1)} ${(-Hh + 3 + D.y * t).toFixed(1)}`);
        }
        out.push(`<path d="${wav.join(' ')}" stroke="${k.roof[700]}" stroke-width="${(lw * 0.7).toFixed(2)}" opacity="0.6"/>`);
        out.push(`<path d="${rf}" fill="none" stroke="${this.inkOf(k.roof[700], 0.35)}" stroke-width="${lw.toFixed(2)}" stroke-linejoin="round"/>`);
        // Наличник фронтона.
        out.push(`<path d="M${-W - 4} ${-Hh + 3} L0 ${-Hh - G - 3} L${W + 4} ${-Hh + 3}" fill="none" stroke="${k.plank[700]}" stroke-width="2.6" stroke-linejoin="round"/>`);
        // Дверь с укосиной и окошко с отражением неба.
        out.push(`<rect x="5" y="-40" width="21" height="40" fill="${k.plank[500]}" stroke="${ink}" stroke-width="${lw.toFixed(2)}"/>
                  <path d="M5 -36 H26 M5 -4 H26 M6 -5 L25 -35" stroke="${k.plank[700]}" stroke-width="2.2"/>
                  <circle cx="22" cy="-20" r="1.3" fill="${k.iron[700]}"/>
                  <rect x="-27" y="-38" width="18" height="16" fill="url(#${wg}gl)" stroke="${k.plank[300]}" stroke-width="2"/>
                  <path d="M-18 -38 V-22 M-27 -30 H-9" stroke="${k.plank[300]}" stroke-width="1.4"/>
                  <path d="M-25 -25 L-20 -36" stroke="${k.cloud.lit}" stroke-width="1.6" opacity="0.6"/>
                  <rect x="-28" y="-39" width="20" height="18" fill="none" stroke="${ink}" stroke-width="${lw.toFixed(2)}"/>`);
        // У стены — грабли, прислонённые: сарай садовника.
        out.push(`<path d="M-34 -1 L-44 -46" stroke="${k.wood[500]}" stroke-width="2"/>
                  <path d="M-48 -45 L-40 -48 M-47 -44 l-1 4 M-44 -45 l-1 4 M-41 -46 l-1 4" stroke="${k.iron[500]}" stroke-width="1.2" stroke-linecap="round"/>`);
        return out.join('');
    },

    // ---------- КОЛОДЕЦ ----------
    well(rng) {
        const k = PALETTE.garden, lw = this.lw();
        const ink = this.inkOf(k.stone[700], 0.35);
        const g = this.uid('wl');
        const out = [this.groundShadow(30, 20)];
        out.push(`<defs><linearGradient id="${g}" x1="-22" y1="0" x2="22" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="${k.stone[100]}"/><stop offset="0.45" stop-color="${k.stone[300]}"/><stop offset="1" stop-color="${k.stone[700]}"/>
        </linearGradient></defs>`);
        // Столбы и перекладина — за срубом.
        out.push(`<path d="M-19 -22 V-62 M19 -22 V-62" stroke="${k.bark[500]}" stroke-width="3.4"/>
                  <path d="M-21 -56 H21" stroke="${k.bark[700]}" stroke-width="2.4"/>
                  <path d="M0 -56 V-40" stroke="${this.inkOf(k.burlap[700], 0.5)}" stroke-width="${(lw * 0.9).toFixed(2)}"/>
                  <path d="M-5 -41 H5 L4 -32 H-4 Z" fill="${k.iron[500]}" stroke="${ink}" stroke-width="${lw.toFixed(2)}"/>
                  <path d="M-4.6 -38 H4.6" stroke="${k.iron[700]}" stroke-width="0.9"/>
                  <path d="M21 -56 h5 v6" fill="none" stroke="${k.iron[700]}" stroke-width="1.6" stroke-linecap="round"/>`);
        // Крыша-домик.
        out.push(`<path d="M-30 -60 L0 -80 L30 -60 L26 -58 L0 -75 L-26 -58 Z" fill="${k.plank[500]}" stroke="${this.inkOf(k.plank[700], 0.35)}" stroke-width="${lw.toFixed(2)}" stroke-linejoin="round"/>
                  <path d="M-15 -70 L-12 -66 M-5 -76 L-2 -72 M6 -74 L9 -70 M16 -67 L19 -63" stroke="${k.plank[700]}" stroke-width="0.8"/>
                  <path d="M-30 -60 L0 -80" stroke="${k.plank[300]}" stroke-width="1.2"/>`);
        // Сруб: цилиндр из камня, свет слева.
        out.push(`<path d="M-22 -22 V-1 Q0 6 22 -1 V-22 Z" fill="url(#${g})" stroke="${ink}" stroke-width="${lw.toFixed(2)}"/>`);
        const joints = [];
        [-16, -9].forEach((y, row) => {
            joints.push(`M-22 ${y} Q0 ${y + 6} 22 ${y}`);
            for (let x = -18 + row * 5; x < 22; x += 10) joints.push(`M${x} ${y - 6 + (x * x) / 500} V${y + (x * x) / 500}`);
        });
        joints.push(`M-19 -3 V-9 M-8 -2 V-8 M3 -2 V-8 M14 -3 V-9`);
        out.push(`<path d="${joints.join(' ')}" fill="none" stroke="${k.stone[700]}" stroke-width="${(lw * 0.8).toFixed(2)}" opacity="0.6"/>`);
        out.push(`<ellipse cx="0" cy="-22" rx="22" ry="6" fill="${k.stone[300]}" stroke="${ink}" stroke-width="${lw.toFixed(2)}"/>
                  <ellipse cx="0" cy="-22" rx="17" ry="4" fill="${k.soilDeep}"/>
                  <path d="M-16 -23 Q0 -27 14 -23.5" stroke="${k.water[300]}" stroke-width="0.8" fill="none" opacity="0.6"/>`);
        return out.join('');
    },

    // ---------- ПОДСОЛНУХИ ----------
    // Головы смотрят влево — на солнце. Это и примета, и подпись света.
    sunflowers(rng) {
        const k = PALETTE.garden, lw = this.lw();
        const out = [this.groundShadow(22, 14)];
        const stalks = [{ x: -12, h: 64 }, { x: 6, h: 82 }, { x: 18, h: 56 }];
        stalks.forEach((s, i) => {
            const bend = -6 - rng() * 6;
            out.push(`<path d="M${s.x} 0 Q${s.x + 2} ${-s.h * 0.5} ${s.x + bend} ${-s.h}" fill="none" stroke="${k.leaf[700]}" stroke-width="2.4" stroke-linecap="round"/>`);
            [0.35, 0.6].forEach((t, j) => {
                const side = j % 2 ? 1 : -1, y = -s.h * t, x = s.x + bend * t * t;
                out.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${side > 0 ? -20 : 200})">
                    <path d="M0 0 Q6 -6 15 0 Q6 6 0 0 Z" fill="${side > 0 ? k.leaf[500] : k.leaf[300]}" stroke="${this.inkOf(k.leaf[900], 0.35)}" stroke-width="${(lw * 0.8).toFixed(2)}"/>
                    <path d="M1 0 H13" stroke="${k.leaf[700]}" stroke-width="0.5"/></g>`);
            });
            const hx = s.x + bend, hy = -s.h, r = 7 + i % 2 * 2;
            const petals = [];
            for (let p = 0; p < 15; p++) {
                const a = p * 24 + rng() * 6;
                petals.push(`<path d="M0 ${(-r * 0.7).toFixed(1)} Q${(r * 0.28).toFixed(1)} ${(-r * 1.35).toFixed(1)} 0 ${(-r * 1.75).toFixed(1)} Q${(-r * 0.28).toFixed(1)} ${(-r * 1.35).toFixed(1)} 0 ${(-r * 0.7).toFixed(1)} Z" transform="rotate(${a.toFixed(0)})"
                                   fill="${p % 3 ? k.bloom.yellow : k.bloom.orange}"/>`);
            }
            const seeds = [];
            for (let q = 0; q < 14; q++) {
                const a = q * 2.4, d = Math.sqrt(q / 14) * r * 0.62;
                seeds.push(`<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d).toFixed(1)}" r="0.55"/>`);
            }
            out.push(`<g transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(-18) scale(0.78 1)">
                <g stroke="${this.inkOf(k.bloom.orange, 0.45)}" stroke-width="${(lw * 0.6).toFixed(2)}">${petals.join('')}</g>
                <circle r="${(r * 0.78).toFixed(1)}" fill="${k.bark[500]}" stroke="${this.inkOf(k.bark[700], 0.3)}" stroke-width="${(lw * 0.8).toFixed(2)}"/>
                <circle cx="${(-r * 0.2).toFixed(1)}" cy="${(-r * 0.22).toFixed(1)}" r="${(r * 0.38).toFixed(1)}" fill="${k.bark[300]}" opacity="0.7"/>
                <g fill="${k.bark[700]}">${seeds.join('')}</g>
            </g>`);
        });
        return out.join('');
    },

    // ---------- КУСТ ----------
    bush(v, rng) {
        const k = PALETTE.garden, lw = this.lw();
        const R = 26 + rng() * 6;
        const out = [this.groundShadow(R * 0.9, R * 0.4)];
        const c = this.crown(0, -R * 0.52, R, rng, { n: 10, flat: 0.58 });
        out.push(c.svg);
        const col = v === 'pink' ? k.bloom.pink : v === 'white' ? k.bloom.white : k.bloom.red;
        for (let i = 0; i < (v === 'berry' ? 16 : 12); i++) {
            const cc = c.cl[Math.floor(rng() * c.cl.length)];
            const x = cc.x + (rng() * 2 - 1) * cc.r * 0.7, y = cc.y + (rng() * 2 - 1) * cc.r * 0.6;
            if (v === 'berry') {
                out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.5" fill="${col}"/><circle cx="${(x - 0.5).toFixed(1)}" cy="${(y - 0.5).toFixed(1)}" r="0.5" fill="${k.cloud.lit}"/>`);
            } else {
                const p = [0, 1, 2, 3, 4].map(j => `<circle cx="${(Math.cos(j * 1.256) * 1.6).toFixed(1)}" cy="${(Math.sin(j * 1.256) * 1.6).toFixed(1)}" r="1.3"/>`).join('');
                out.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g fill="${col}" stroke="${this.inkOf(col, 0.55)}" stroke-width="0.25">${p}</g><circle r="0.8" fill="${k.bloom.yellow}"/></g>`);
            }
        }
        return out.join('');
    },

    // ---------- ТАЧКА ----------
    barrow(rng) {
        const k = PALETTE.garden, lw = this.lw();
        const ink = this.inkOf(k.roof[700], 0.35), g = this.uid('b');
        const out = [this.groundShadow(30, 14)];
        out.push(`<defs><linearGradient id="${g}" x1="0" y1="-24" x2="0" y2="-8" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="${k.roof[300]}"/><stop offset="1" stop-color="${k.roof[700]}"/></linearGradient></defs>`);
        // Ручки и ножка — за кузовом.
        out.push(`<path d="M8 -12 L44 -16 M12 -10 L14 0" stroke="${k.wood[500]}" stroke-width="2.4" stroke-linecap="round"/>`);
        // Горка земли в кузове.
        out.push(`<path d="M-20 -22 Q-8 -36 6 -33 Q18 -31 24 -22 Z" fill="${k.soil[500]}" stroke="${this.inkOf(k.soil[700], 0.35)}" stroke-width="${lw.toFixed(2)}"/>
                  <path d="M-10 -28 q4 -4 9 -3 M6 -29 q4 0 7 3" stroke="${k.soilDry}" stroke-width="1.2" fill="none"/>`);
        out.push(`<path d="M-24 -23 H28 L20 -8 H-14 Z" fill="url(#${g})" stroke="${ink}" stroke-width="${lw.toFixed(2)}" stroke-linejoin="round"/>
                  <path d="M-23 -21 H27" stroke="${k.cloud.lit}" stroke-width="1" opacity="0.5"/>`);
        // Колесо.
        out.push(`<circle cx="-18" cy="-7" r="7" fill="${k.iron[700]}" stroke="${this.inkOf(k.iron[700], 0.2)}" stroke-width="${lw.toFixed(2)}"/>
                  <circle cx="-18" cy="-7" r="3" fill="${k.iron[300]}"/>
                  <path d="M-23 -11 A6 6 0 0 1 -18 -13" stroke="${k.iron[300]}" stroke-width="1" fill="none"/>`);
        return out.join('');
    },

    // ---------- ТРАВА И ЦВЕТЫ ----------
    grass(rng) {
        const k = PALETTE.garden;
        const nb = 5 + Math.floor(rng() * 4), b = [];
        for (let j = 0; j < nb; j++) {
            const a = -1 + 2 * j / (nb - 1), h = (10 + rng() * 9) * (1 - Math.abs(a) * 0.3);
            const c = a < -0.2 ? k.lawn[100] : (a < 0.4 ? k.lawn[300] : k.lawn[700]);
            b.push(`<path d="M${(a * 3).toFixed(1)} 0 q${(a * 3).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${(a * 7 + (rng() - 0.5) * 3).toFixed(1)} ${(-h).toFixed(1)}" stroke="${c}"/>`);
        }
        if (rng() < 0.35) b.push(`<path d="M0 0 Q1 -12 3 -22" stroke="${k.field.straw}"/><ellipse cx="3.2" cy="-24" rx="1.2" ry="3" fill="${k.field.wheat}"/>`);
        return `<g fill="none" stroke-width="1.2" stroke-linecap="round">${b.join('')}</g>`;
    },

    wildflowers(rng) {
        const k = PALETTE.garden;
        const out = [this.grass(rng)];
        const tints = [k.bloom.violet, k.bloom.white, k.bloom.yellow, k.bloom.pink];
        for (let i = 0; i < 9; i++) {
            const x = (rng() * 2 - 1) * 22, h = 10 + rng() * 16, c = tints[i % tints.length];
            out.push(`<path d="M${x.toFixed(1)} 0 q1 ${(-h / 2).toFixed(1)} ${(rng() * 4 - 2).toFixed(1)} ${(-h).toFixed(1)}" stroke="${k.leaf[700]}" stroke-width="0.8" fill="none"/>
                      <circle cx="${x.toFixed(1)}" cy="${(-h).toFixed(1)}" r="2" fill="${c}" stroke="${this.inkOf(c, 0.55)}" stroke-width="0.3"/>`);
        }
        out.push(`<g transform="translate(14 2)">${this.grass(rng)}</g>`);
        return out.join('');
    },

    // ---------- ИЗГОРОДЬ ----------
    // Жерди на столбах, выветренное дерево. Связывает разрозненные предметы
    // в один участок: без неё деревья стоят где попало.
    fence(x0, x1, B) {
        const k = PALETTE.garden, lw = this.lw();
        const rng = gdRng(77);
        const ink = this.inkOf(k.weathered[700], 0.35);
        const g = this.uid('f');
        const posts = [];
        for (let x = x0 + 12; x < x1; x += 52 + rng() * 6) posts.push({ x, h: 28 + rng() * 5, lean: (rng() * 2 - 1) * 1.2 });
        const out = [`<defs>
            <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="${k.weathered[300]}"/><stop offset="0.6" stop-color="${k.weathered[500]}"/><stop offset="1" stop-color="${k.weathered[700]}"/></linearGradient>
            <linearGradient id="${g}r" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="${k.weathered[300]}"/><stop offset="1" stop-color="${k.weathered[700]}"/></linearGradient>
        </defs>`];
        // Тени столбов на траве — вправо.
        posts.forEach(p => out.push(`<path d="M${(p.x + 3).toFixed(1)} ${B} l14 4 l2 -2 l-13 -4 Z" fill="${gdA(k.shadow, 0.2)}"/>`));
        posts.forEach(p => {
            const w = 5.4;
            out.push(`<path d="M${(p.x - w / 2).toFixed(1)} ${B} L${(p.x - w / 2 + p.lean).toFixed(1)} ${(B - p.h + 1).toFixed(1)} L${(p.x + p.lean).toFixed(1)} ${(B - p.h - 1.5).toFixed(1)} L${(p.x + w / 2 + p.lean).toFixed(1)} ${(B - p.h + 1).toFixed(1)} L${(p.x + w / 2).toFixed(1)} ${B} Z"
                            fill="url(#${g})" stroke="${ink}" stroke-width="${lw.toFixed(2)}" stroke-linejoin="round"/>
                      <path d="M${(p.x - 0.6).toFixed(1)} ${(B - 4).toFixed(1)} L${(p.x - 0.4 + p.lean).toFixed(1)} ${(B - p.h + 6).toFixed(1)}" stroke="${k.weathered[700]}" stroke-width="${(lw * 0.6).toFixed(2)}" opacity="0.5"/>`);
        });
        // Жерди — перед столбами, с провисом.
        [-21, -10].forEach(dy => {
            for (let i = 0; i + 1 < posts.length; i++) {
                const a = posts[i], b = posts[i + 1], sag = 1 + rng() * 1.6;
                const ya = B + dy + (rng() - 0.5), yb = B + dy + (rng() - 0.5);
                out.push(`<path d="M${(a.x - 2).toFixed(1)} ${(ya - 1.6).toFixed(1)} Q${((a.x + b.x) / 2).toFixed(1)} ${((ya + yb) / 2 + sag - 1.6).toFixed(1)} ${(b.x + 2).toFixed(1)} ${(yb - 1.6).toFixed(1)}
                                  L${(b.x + 2).toFixed(1)} ${(yb + 1.6).toFixed(1)} Q${((a.x + b.x) / 2).toFixed(1)} ${((ya + yb) / 2 + sag + 1.6).toFixed(1)} ${(a.x - 2).toFixed(1)} ${(ya + 1.6).toFixed(1)} Z"
                                fill="url(#${g}r)" stroke="${ink}" stroke-width="${lw.toFixed(2)}" stroke-linejoin="round"/>`);
            }
        });
        return out.join('');
    },
});
