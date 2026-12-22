// ================= САД: ГРАБЛИ И ПРОПОЛКА =================
// Продолжение GARDEN_ART. Подключается после garden-sow.js: частицы — общий
// движок GardenDigFx (garden-dig.js) с его crumbs/press (garden-sow.js).
//
// ---------- ЗАЧЕМ ОТДЕЛЬНО ----------
// Было: грабли ездили вверх-вниз посреди грядки поверх земли, сорняки
// пропадали по одному сами, сбоку надувалась кучка — грабли ни за что не
// цеплялись. Игрок просил перерисовать грабли и сделать прополку живой.
// Теперь, дешёвыми приёмами, как у лопаты:
//   • зубья обрезаны по земле, перед каждым — комочек земли, который зуб
//     гонит перед собой;
//   • протяжка оставляет борозды от зубьев — сначала за граблями, пока их
//     тянут, потом на грядке насовсем: прополотое видно по причёсанной
//     земле, а не по шкале;
//   • грабли едут по глубине грядки: дальние меньше, ближние крупнее, и
//     борозды расходятся к зрителю — перспектива одним масштабом;
//   • на обратном ходе грабли поднимаются и переезжают к следующему
//     сорняку — сами, плавно, по движению пальца;
//   • в конце протяжки сорняк выдран: из его места брызжет земля, остаётся
//     ямка, а сам он с корнями висит на зубьях; поднял грабли — сорняк
//     полетел дугой в кучу выполотого, куча прирастает в миг приземления.
// Скачки состояния (сорняк исчез) приходятся на мгновение рывка и прячутся
// под крошками и летящим сорняком.
//
// ---------- УСТРОЙСТВО ГРАБЕЛЬ (общее для всех ступеней) ----------
// Грабли будут меняться с прокачкой (RAKE_TIERS) — от старых ржавых до
// «девайса», — а анимация у всех одна. Она знает о граблях только это:
//   • начало координат — линия КОНЧИКОВ ЗУБЬЕВ посередине, ось — вверх;
//   • tines — где стоят зубья (x); по ним идут борозды и комочки земли,
//     так что новая ступень с другим числом зубьев получит свои борозды
//     без правки анимации; размах зубьев — рабочая ширина: сорняк в
//     пределах неё и цепляется;
//   • tineLen — длина зуба (от кончика до перекладины); в землю уходит
//     только зуб, не глубже sink его длины; перекладина — никогда;
//   • bar, neck, shaft — перекладина, «лук» с втулкой, черенок: над землёй;
//   • snag — высота на зубьях, где висит выдранный сорняк;
//   • hold — хват (черенок): пальцу при работе отдана вся грядка, так что
//     попадать в грабли не нужно; hold — чтобы новая ступень не уводила
//     черенок за край экрана.
// Новая ступень: свой рисунок в той же системе и свои числа (те же ключи).
Object.assign(GARDEN_ART, {
    RAKE: {
        tines: [-15, -10, -5, 0, 5, 10, 15],
        tineLen: 15,
        bar: [-20.5, -14.5],
        neck: [-33, -20.5],
        shaft: [-74, -31],
        sink: 0.4,
        snag: -8,
        hold: { y0: -74, y1: -33, r: 9 }
    },
    // Поза в грядке: y0/y1 — линия земли под зубьями в глубине и у края,
    // s0/s1 — масштаб там же (перспектива), lift — подъём на обратном ходе.
    RAKE_POSE: { y0: -27, y1: -3, s0: 1.08, s1: 1.34, lift: 9 },

    // Рисунок граблей в системе кончиков зубьев. Старые садовые грабли:
    // черенок с дырочкой для гвоздя в сарае, железная втулка с заклёпкой,
    // «лук» — две дуги от втулки к концам перекладины (по нему грабли
    // узнаются с одного взгляда), перекладина с пятнами ржавчины и семь
    // зубьев, стёртых о землю до блеска на концах.
    rakeArt() {
        const k = gdPal(), ink = gdInk(), S = gdS(), A = this.RAKE;
        const line = `stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"`;
        const tine = (x) => `M${x - 1.35} ${-A.tineLen} L${x + 1.35} ${-A.tineLen} L${x + 0.75} -2.2 Q${x + 0.1} 0.2 ${x - 0.45} -1.8 Z`;
        const bow = (sx) => `M${sx * 16.5} -19.5 Q${sx * 15.5} -29.5 ${sx * 3.4} -30.6`;
        return `
            <rect x="-3.2" y="-74" width="6.4" height="44" rx="3" fill="url(#gdg-wood)" ${line}/>
            <circle cx="0" cy="-69.4" r="1.3" fill="${ink}"/>
            <path d="M-1.9 -65 V-35" stroke="${k.plank[100]}" stroke-width="1" stroke-linecap="round" opacity="0.6"/>
            <path d="M1.7 -61 V-40 M1.2 -50 q0.6 3 0 6" fill="none" stroke="${k.wood[700]}" stroke-width="${S.hairline}" stroke-linecap="round" opacity="0.55"/>
            <path d="${bow(-1)} ${bow(1)}" fill="none" stroke="${ink}" stroke-width="${(S.structure * 2 + 2.2).toFixed(1)}" stroke-linecap="round"/>
            <path d="${bow(-1)} ${bow(1)}" fill="none" stroke="${k.iron[500]}" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M-15.6 -21.5 Q-14.9 -28.4 -4.5 -29.6" fill="none" stroke="${k.stone[100]}" stroke-width="0.8" stroke-linecap="round" opacity="0.8"/>
            <rect x="-1.6" y="-28" width="3.2" height="8" fill="url(#gdg-iron)" ${line}/>
            <path d="M-4.6 -33.5 L4.6 -33.5 L5.4 -27.2 L-5.4 -27.2 Z" fill="url(#gdg-iron)" ${line}/>
            <circle cx="0" cy="-30.4" r="0.95" fill="${k.iron[700]}"/>
            <path d="${A.tines.map(tine).join(' ')}" fill="url(#gdg-iron-v)" ${line}/>
            ${A.tines.map(x => `<path d="M${x - 0.55} ${-A.tineLen + 1.5} L${x - 0.3} -3.5" stroke="${k.stone[100]}" stroke-width="0.7" stroke-linecap="round" opacity="0.85"/>
                                <path d="M${x - 0.6} -3.2 L${x + 0.55} -3.2 L${x + 0.1} -0.9 Z" fill="${k.stone[100]}" opacity="0.8"/>`).join('')}
            <rect x="-18.6" y="${A.bar[0]}" width="37.2" height="${A.bar[1] - A.bar[0]}" rx="2.6" fill="url(#gdg-iron-v)" ${line}/>
            <path d="M-16.8 ${A.bar[0] + 1.4} H16.8" stroke="${k.stone[100]}" stroke-width="${S.detail}" stroke-linecap="round" opacity="0.9"/>
            <path d="M-16.4 ${A.bar[1] - 1.1} H16.4" stroke="${k.iron[700]}" stroke-width="${S.hairline}" opacity="0.6"/>
            <path d="${this.blob(3.2, 1.5, 61, 0.25, 7)}" transform="translate(-9.5 -16.8)" fill="${k.rust[500]}" opacity="0.85"/>
            <path d="${this.blob(2.2, 1.2, 63, 0.25, 7)}" transform="translate(11.5 -18.4)" fill="${k.rust[300]}" opacity="0.8"/>
            <circle cx="-8.4" cy="-17.4" r="0.6" fill="${k.rust[700]}"/>`;
    },

    // ---------- ПОЗА ----------
    // phase: 0 — грабли в глубине грядки, 1 — притянуты к краю. rx — где
    // они по ширине (едут к следующему сорняку), lift — подняты ли.
    rakePose(w) {
        const A = this.RAKE, P = this.RAKE_POSE;
        const ph = Math.max(0, Math.min(1, w.phase == null ? 0 : w.phase));
        const lift = Math.max(0, Math.min(1, w.lift || 0));
        const yS = this.SOIL_Y + P.y0 + (P.y1 - P.y0) * ph, s = P.s0 + (P.s1 - P.s0) * ph;
        const depth = A.tineLen * A.sink * s;
        return { x: w.rx || 0, yS, s, lift, depth, y: yS + depth * (1 - lift) - P.lift * lift, a: w.lean || 0 };
    },

    // Точка рисунка граблей → координаты грядки.
    rakePoint(pose, x, y) {
        const r = pose.a * Math.PI / 180, lx = x * pose.s, ly = y * pose.s;
        return { x: pose.x + lx * Math.cos(r) - ly * Math.sin(r), y: pose.y + lx * Math.sin(r) + ly * Math.cos(r) };
    },

    // Грабли в работе: борозда за ними, тень, обрезанные по земле грабли,
    // комочки у зубьев, сорняки на зубьях.
    rakeTool(w) {
        const k = gdPal(), A = this.RAKE, pose = this.rakePose(w);
        const id = 'gd-rake-cut-' + (this._rakeCut = (this._rakeCut || 0) + 1);
        const out = [];
        if (w.trail) out.push(this.rakeMarks([w.trail], 1));
        out.push(`<ellipse cx="${(pose.x + 6).toFixed(1)}" cy="${(pose.yS + 2).toFixed(1)}" rx="${(20 * pose.s).toFixed(1)}" ry="${(2.6 + pose.lift).toFixed(1)}"
                           fill="${k.shadow}" opacity="${(0.12 + 0.14 * pose.lift).toFixed(2)}"/>`);
        const caught = (w.caught || []).map((idx, j) => {
            const it = (w.spots || [])[idx];
            if (!it) return '';
            return `<g transform="translate(${(-4 + j * 8)} ${A.snag}) rotate(${j ? 24 : -18}) scale(0.62)">${this.weedTorn(w.wseed, idx, it)}</g>`;
        }).join('');
        out.push(`<clipPath id="${id}"><rect x="-400" y="-2000" width="800" height="${(2000 + pose.yS).toFixed(1)}"/></clipPath>
            <g clip-path="url(#${id})"><g transform="translate(${pose.x.toFixed(1)} ${pose.y.toFixed(1)}) rotate(${pose.a.toFixed(1)}) scale(${pose.s.toFixed(3)})">
                ${this.rakeArt()}${caught}
            </g></g>`);
        const sunk = pose.y - pose.yS;
        if (sunk > 0.6) out.push(this.tineCollars(pose, Math.min(1, sunk / pose.depth)));
        return out.join('');
    },

    // Комочки земли у зубьев: каждый зуб гонит перед собой свой. Без них
    // обрезка зубьев по земле выглядела как «зубья кончились».
    tineCollars(pose, q) {
        const k = gdPal(), ink = gdInk(), S = gdSZ(), line = gdMix(ink, k.soil[700], 0.35);
        return this.RAKE.tines.map((tx, j) => {
            const x = pose.x + tx * pose.s, h = (1.3 + 1.3 * q) * (0.85 + 0.3 * ((j * 37) % 5) / 4), w = 1.9 * pose.s;
            return `<path d="M${(x - w).toFixed(1)} ${(pose.yS + 0.6).toFixed(1)} Q${(x - w * 0.6).toFixed(1)} ${(pose.yS - h).toFixed(1)} ${x.toFixed(1)} ${(pose.yS - h).toFixed(1)}
                             Q${(x + w * 0.7).toFixed(1)} ${(pose.yS - h * 0.9).toFixed(1)} ${(x + w).toFixed(1)} ${(pose.yS + 0.6).toFixed(1)} Z"
                          fill="url(#gdg-clod)" stroke="${line}" stroke-width="${S.hairline}"/>`;
        }).join('');
    },

    // Борозды от зубьев: тёмная канавка и светлый гребень рядом. Каждая
    // протяжка — пучок линий от места, где зубья вошли, до места, где их
    // подняли; к зрителю пучок расходится (масштаб растёт). fresh — свежая,
    // ещё под граблями: она темнее.
    rakeMarks(marks, fresh) {
        const k = gdPal(), A = this.RAKE, out = [];
        (marks || []).forEach(m => {
            if (!m || m.y1 - m.y0 < 2) return;
            const g = [], r = [];
            A.tines.forEach(tx => {
                const xa = m.x + tx * m.s0, xb = m.x + tx * m.s1;
                g.push(`M${xa.toFixed(1)} ${m.y0.toFixed(1)} L${xb.toFixed(1)} ${m.y1.toFixed(1)}`);
                r.push(`M${(xa + 1.1).toFixed(1)} ${m.y0.toFixed(1)} L${(xb + 1.3).toFixed(1)} ${m.y1.toFixed(1)}`);
            });
            out.push(`<path d="${g.join(' ')}" stroke="${k.soilDeep}" stroke-width="1.4" stroke-linecap="round" opacity="${fresh ? 0.85 : 0.6}"/>
                      <path d="${r.join(' ')}" stroke="${k.soilDry}" stroke-width="0.8" stroke-linecap="round" opacity="${fresh ? 0.75 : 0.5}"/>`);
        });
        return out.join('');
    },

    // ---------- СОРНЯКИ ----------
    // Где растут сорняки грядки: тот же порядок случайных чисел, что и в
    // weeds(), — чтобы грабли ехали к сорняку, который нарисован, а ямка
    // оставалась там, где он рос.
    weedSpots(seed, total) {
        const rng = gdRng(seed), items = [];
        for (let i = 0; i < total; i++) {
            const p = this.soilPoint(rng, 20);
            items.push({ x: p.x, y: p.y, i, kind: i % 3 === 1 ? 'grass' : 'rosette', s: 1.3 + rng() * 0.5 });
        }
        return items;
    },

    // Выдранный сорняк: тот же самый (тот же сид), снизу — корни с комом
    // земли. Корни и делают его выдранным, а не сорванным.
    weedTorn(seed, idx, it) {
        const k = gdPal(), S = gdSZ();
        return `<path d="M-1 0 q-2 4 -1 8 M0.5 0 q1 5 3 7 M-0.2 0 q0 4 -3.6 6" fill="none" stroke="${k.bark[500]}" stroke-width="${S.hairline}" stroke-linecap="round"/>
            <path d="${this.blob(3.4, 2.4, 71 + idx, 0.2, 7)}" transform="translate(-0.3 3.6)" fill="url(#gdg-clod)"/>
            ${this.weed(gdRng(seed + idx * 7), it.kind, it.s)}`;
    },

    // Ямка на месте выдранного сорняка: неровный валик рыхлой земли и
    // тёмная лунка, смещённая к дальнему краю. Ровные эллипсы читались
    // бубликами, а не вырванным корнем.
    weedDivot(x, y) {
        const k = gdPal(), sd = Math.round(x * 3 + y) & 63;
        return `<path d="${this.blob(7.6, 2.9, 41 + sd, 0.22, 9)}" transform="translate(${(x + 0.6).toFixed(1)} ${(y + 0.7).toFixed(1)})" fill="url(#gdg-clod)" opacity="0.9"/>
            <path d="${this.blob(3.8, 1.4, 43 + sd, 0.25, 7)}" transform="translate(${(x - 0.4).toFixed(1)} ${(y - 0.2).toFixed(1)})" fill="${k.soilDeep}"/>
            <circle cx="${(x - 6.4).toFixed(1)}" cy="${(y - 1.2).toFixed(1)}" r="0.9" fill="${k.soilDry}"/>
            <circle cx="${(x + 5.6).toFixed(1)}" cy="${(y + 1.6).toFixed(1)}" r="0.8" fill="${k.soil[700]}"/>`;
    },

    // Куча выполотого: сорняки лежат вповалку, корнями в разные стороны,
    // каждый следующий — чуть выше. n — сколько долетело.
    WEED_PILE: { x: -0.62, y: -3 },
    weedPileSlot(j) {
        const hw = this.BED_W / 2;
        return { x: hw * this.WEED_PILE.x + ((j % 3) - 1) * 7 + (j % 2 ? 1.5 : -1), y: this.SOIL_Y + this.WEED_PILE.y - Math.floor(j / 3) * 4.5 };
    },
    weedPile(seed, spots, order, n) {
        const k = gdPal(), out = [];
        const m = Math.min(n, order.length);
        if (!m) return '';
        const c = this.weedPileSlot(0);
        out.push(`<ellipse cx="${(c.x + 3).toFixed(1)}" cy="${(c.y + 2.5).toFixed(1)}" rx="${(10 + 4 * Math.min(3, m)).toFixed(1)}" ry="3" fill="${k.soilDeep}" opacity="0.4"/>`);
        for (let j = 0; j < m; j++) {
            const it = spots[order[j]], p = this.weedPileSlot(j);
            if (!it) continue;
            out.push(`<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${j % 2 ? 78 : -84}) scale(0.62)">${this.weedTorn(seed, order[j], it)}</g>`);
        }
        return out.join('');
    }
});

// ---------- ЧАСТИЦЫ: ПОЛЁТ ЛЮБОГО ПРЕДМЕТА ----------
// Сорняк с зубьев в кучу и из земли на зубья летит тем же видом частицы,
// что и ком с лопаты ('clod'): дуга, поворот, на земле — крошки и пыль.
Object.assign(GardenDigFx, {
    fly(bx, from, to, markup, land, o) {
        const L = this.layer();
        if (!L) { if (land) land(); return; }
        const el = this.make('g', {}, L);
        el.innerHTML = markup;
        this.parts.push({ el, kind: 'clod', t0: performance.now(), life: (o && o.life) || 320,
            x0: bx + from.x, y0: from.y, x1: bx + to.x, y1: to.y, arc: (o && o.arc) != null ? o.arc : 28,
            spin: (o && o.spin) != null ? o.spin : (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 100), land, bx });
        this.loop();
    },

    // Копия разметки тает на месте: выполотая куча уходит, когда грядка
    // стала чистой, а не пропадает одним кадром.
    fade(bx, markup, life) {
        const L = this.layer();
        if (!L) return;
        const el = this.make('g', { transform: `translate(${bx} 0)` }, L);
        el.innerHTML = markup;
        this.parts.push({ el, kind: 'fade', t0: performance.now(), life: life || 420 });
        this.loop();
    }
});

(function () {
    const base = GardenDigFx.tick;
    GardenDigFx.tick = function (p, now) {
        if (p.kind !== 'fade') return base.call(this, p, now);
        const q = Math.min(1, (now - p.t0) / p.life);
        p.el.setAttribute('opacity', (1 - q * q).toFixed(2));
        if (q >= 1) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); return false; }
        return true;
    };
})();
