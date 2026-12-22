// ================= САД: ЛЕЙКА =================
// Продолжение GARDEN_ART: устройство лейки, её рисунок, мокрое пятно и
// брызги (CanSpray). Сам полив — sloth-pour.js. Подключается после
// garden-dung.js.
//
// ---------- ЗАЧЕМ ----------
// Было: маленькая лейка висела высоко у забора, из носика лилась одна
// толстая струя — как из шланга, на грядке темнело ровное пятно, а в конце
// всё сменялось одним кадром. Игрок просил полив «на том же уровне», что
// лопата, прикапывание, грабли и удобрение. Теперь, дешёвыми приёмами:
//   • лейка ближе и крупнее, держат её за ручку: наклоняется вокруг ручки
//     с пружиной (чуть перелетает и качается), в покое чуть покачивается;
//   • из насадки-«розы» идёт душ — три струи веером (тот же движок струи,
//     что на кухне, второй физики жидкости в игре нет), вокруг — мелкие
//     брызги;
//   • пока льёт, лейку водят над грядкой туда-сюда — мокрое расползается
//     туда, куда попадала вода;
//   • где вода бьёт в землю — отскакивают капли и расходятся круги;
//   • мокрое пятно неровное: земля темнеет, на ней блики, с середины полива
//     собираются лужицы;
//   • отпустил — с розы ещё капает; в окошке лейки видно, как убывает вода;
//   • долил — лейка выпрямляется и уходит, из земли проклёвывается росток:
//     вырастает с пружиной, брызги и зелёные искорки.
//
// ---------- УСТРОЙСТВО ЛЕЙКИ (общее для всех ступеней) ----------
// Лейка будет меняться с прокачкой (CAN_TIERS) — от старой жестяной до
// «девайса», — а полив у всех один. Он знает о лейке только это:
//   • начало координат — ХВАТ: середина верхней ручки, там её держит рука;
//     вокруг этой точки лейка и наклоняется;
//   • rose — центр насадки, откуда выходит вода, ось — куда она смотрит
//     (вода выходит по оси и только потом падает), r — радиус насадки: на
//     столько разводятся три струи душа;
//   • mouth — окошко сверху, где видно воду (уровень убывает с поливом);
//   • tilt — угол, на который лейку наклоняют, чтобы полилось (знак SVG
//     rotate: против часовой — носик вниз); s — масштаб на экране;
//   • lift — на какой высоте над землёй (экран) висит роза, пока льёт, lead —
//     насколько правее цели; sweep — на сколько лейку водят по грядке
//     (сцена), sweepHz — как часто; spread — разлёт струй у земли (экран).
// Новая ступень: свой рисунок в той же системе и свои числа (те же ключи).
Object.assign(GARDEN_ART, {
    CAN: {
        rose: { x: -46.2, y: 18.2, ax: -0.702, ay: -0.712, r: 6 },
        mouth: { x: -9, y: 18.1, rx: 10 },
        tilt: -58,
        s: 1.9,
        lift: 112,
        lead: 24,
        sweep: 16,
        sweepHz: 0.65,
        spread: 20
    },

    // Рисунок в системе хвата. Старая оцинкованная лейка: кузов чуть шире
    // книзу, два обжимных пояска с заклёпками, вмятина, капли воды на боку;
    // длинный носик с распоркой и латунная роза с дырочками; дуга ручки.
    // water — сколько воды осталось (окошко сверху).
    canArt(o) {
        return `<g transform="translate(-8 30.5)">${this.canBody(o)}</g>`;
    },

    canBody(o) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const line = `stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"`;
        const lvl = Math.max(0, Math.min(1, o && o.water != null ? o.water : 1));
        const tube = (d, w, c) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${(w + S.structure).toFixed(1)}" stroke-linecap="round"/>
                                   <path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
        return `
            <path d="M-13.8 7.5 L-18.7 12.5 L-35.1 -6.9 L-32.9 -9.1 Z" fill="url(#gdg-iron-v)" ${line}/>
            <path d="M-33.5 -10 L-31.2 -7.6" stroke="${k.stone[100]}" stroke-width="0.8" stroke-linecap="round" opacity="0.8"/>
            ${tube('M-25.5 1.6 L-15.8 -3', 1.4, k.iron[500])}
            <path d="M-32.9 -9.1 L-33.5 -15.3 L-41.3 -7.5 L-35.1 -6.9 Z" fill="url(#gdg-coin)" ${line}/>
            <g transform="translate(-37.4 -11.4) rotate(-44.6)">
                <ellipse rx="6.3" ry="2.4" fill="${k.coin[300]}" ${line}/>
                <ellipse cx="0" cy="-0.6" rx="5" ry="1.4" fill="${k.coin[700]}"/>
                ${[-3.6, -1.8, 0, 1.8, 3.6].map(x => `<circle cx="${x}" cy="-0.6" r="0.45" fill="${ink}"/>`).join('')}
            </g>
            ${tube('M-3.5 -13 Q-4 -31 8 -30.5 Q21 -30 17.6 2', 3.8, k.iron[300])}
            <path d="M-2.6 -16 Q-3 -28.6 7.6 -28.6" fill="none" stroke="${k.stone[100]}" stroke-width="1" stroke-linecap="round" opacity="0.9"/>
            <path d="M-15 -12 L15 -12 L17 13 Q17 17.5 12.5 17.5 L-12.5 17.5 Q-17 17.5 -17 13 Z" fill="url(#gdg-iron)" ${line}/>
            <path d="M-15.7 -3.5 H15.7 M-16.6 9 H16.6" stroke="${k.iron[700]}" stroke-width="${S.detail}"/>
            <path d="M-15.6 -2.2 H15.6 M-16.5 10.3 H16.5" stroke="${k.stone[100]}" stroke-width="${S.hairline}" opacity="0.8"/>
            ${[[-14.4, -3.5], [14.4, -3.5], [-15.4, 9], [15.4, 9]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.8" fill="${k.iron[700]}"/>`).join('')}
            <path d="M-10.6 -8.6 L-12 15" stroke="${k.stone[100]}" stroke-width="2.6" stroke-linecap="round" opacity="0.55"/>
            <path d="M-6.4 -8.6 L-7.1 15" stroke="${k.stone[100]}" stroke-width="0.9" stroke-linecap="round" opacity="0.4"/>
            <path d="M6.6 12.6 q3 -2.2 6.2 0.2" fill="none" stroke="${k.iron[700]}" stroke-width="${S.hairline}"/>
            <path d="M7 13.8 q2.8 -1.6 5.6 0.2" fill="none" stroke="${k.stone[100]}" stroke-width="0.7" opacity="0.8"/>
            <ellipse cx="0" cy="-12" rx="15.6" ry="3.6" fill="${k.iron[500]}" ${line}/>
            <ellipse cx="-1" cy="-12.3" rx="11" ry="2.3" fill="${gdMix(k.iron[700], ink, 0.45)}"/>
            ${lvl > 0.02 ? `<ellipse cx="-1" cy="${(-12.2 + 0.5 * (1 - lvl)).toFixed(2)}" rx="${(10 * (0.45 + 0.55 * lvl)).toFixed(1)}" ry="${(1.9 * (0.45 + 0.55 * lvl)).toFixed(2)}" fill="${k.water[500]}"/>
                            <path d="M-6 ${(-12.6 + 0.5 * (1 - lvl)).toFixed(2)} q3 -0.7 6 -0.2" fill="none" stroke="${k.water[300]}" stroke-width="0.7" stroke-linecap="round"/>` : ''}
            ${this.drop(-4.5, 3, 1.4)}${this.drop(7, -7, 1.1)}`;
    },

    // Капля воды на боку лейки: тёмный контур, светлое тело, блик.
    drop(x, y, s) {
        const k = gdPal();
        return `<g transform="translate(${x} ${y}) scale(${s})">
            <path d="M0 -2.4 Q1.6 0 1.4 1 Q1 2.2 0 2.2 Q-1 2.2 -1.4 1 Q-1.6 0 0 -2.4 Z" fill="${k.water[300]}" stroke="${k.water[700]}" stroke-width="0.4"/>
            <circle cx="-0.4" cy="0.6" r="0.45" fill="${k.cloud.lit}"/>
        </g>`;
    },

    // ---------- МОКРОЕ ПЯТНО ----------
    // Координаты грядки, середина пятна — у корня. f — сколько налито. Земля
    // темнеет неровным пятном (форма от сида грядки — пятна на соседних
    // грядках не одинаковы), на нём блик; с середины полива в низинках
    // собираются лужицы — голубые, с бликом. При f = 1 это ровно тот рисунок,
    // которым политая грядка рисуется потом (garden-art-bed.js), — смена
    // состояния не дёргает картинку.
    wetPatch(f, seed) {
        const k = gdPal(), q = Math.max(0, Math.min(1, f)), y = this.SOIL_Y - 12;
        if (q <= 0) return '';
        const rx = 14 + 44 * q, ry = 4 + 11 * q, sd = (seed || 3) * 7 + 5;
        const out = [`<g transform="translate(0 ${y})">
            <path d="${this.blob(rx * 1.14, ry * 1.18, sd, 0.12, 12)}" fill="${k.soilDeep}" opacity="${(0.18 + 0.2 * q).toFixed(2)}"/>
            <path d="${this.blob(rx, ry, sd + 3, 0.14, 11)}" fill="${k.soilDeep}" opacity="${(0.35 + 0.35 * q).toFixed(2)}"/>
            <path d="M${(-rx * 0.5).toFixed(1)} ${(-ry * 0.4).toFixed(1)} q${(rx * 0.08).toFixed(1)} ${(-ry * 0.12).toFixed(1)} ${(rx * 0.16).toFixed(1)} ${(-ry * 0.1).toFixed(1)}
                     M${(rx * 0.12).toFixed(1)} ${(-ry * 0.55).toFixed(1)} q${(rx * 0.06).toFixed(1)} ${(-ry * 0.08).toFixed(1)} ${(rx * 0.12).toFixed(1)} ${(-ry * 0.05).toFixed(1)}"
                  fill="none" stroke="${k.water[300]}" stroke-width="1.1" stroke-linecap="round" opacity="${(0.15 + 0.3 * q).toFixed(2)}"/>`];
        if (q > 0.35) {
            const p = Math.min(1, (q - 0.35) / 0.45);
            [[-0.62, 0.2, 1], [0.58, -0.05, 0.8], [0.3, 0.5, 0.6]].forEach(([dx, dy, s]) => {
                const x = dx * rx, yy = dy * ry, a = 7 * s * p, b = 2 * s * p;
                if (a < 0.8) return;
                out.push(`<ellipse cx="${x.toFixed(1)}" cy="${(yy + 0.4).toFixed(1)}" rx="${(a + 1).toFixed(1)}" ry="${(b + 0.7).toFixed(1)}" fill="${k.soilDeep}" opacity="0.7"/>
                    <ellipse cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" rx="${a.toFixed(1)}" ry="${b.toFixed(1)}" fill="${k.water[500]}" opacity="${(0.5 + 0.3 * p).toFixed(2)}"/>
                    <path d="M${(x - a * 0.5).toFixed(1)} ${(yy - b * 0.25).toFixed(1)} q${(a * 0.3).toFixed(1)} ${(-b * 0.45).toFixed(1)} ${(a * 0.6).toFixed(1)} ${(-b * 0.2).toFixed(1)}"
                          fill="none" stroke="${k.cloud.lit}" stroke-width="0.8" stroke-linecap="round" opacity="0.85"/>`);
            });
        }
        out.push('</g>');
        return out.join('');
    },

    // Бугорок намокает: темнеет той же формой (mound при f = 1) и
    // блестит — на свету полоска воды и две капли.
    moundWet(f) {
        const k = gdPal(), q = Math.max(0, Math.min(1, f)), y = this.SOIL_Y - 8, rx = 24, ry = 10;
        if (q <= 0) return '';
        return `<path d="M${-rx} ${y + 2} Q${-rx * 0.5} ${y - ry} 0 ${y - ry} Q${rx * 0.5} ${y - ry} ${rx} ${y + 2} Z" fill="${k.soilDeep}" opacity="${(0.5 * q).toFixed(2)}"/>
            <path d="M-15 ${y - 3} Q-9 ${y - ry + 0.6} 0 ${y - ry + 0.8}" fill="none" stroke="${k.water[300]}" stroke-width="1.3" stroke-linecap="round" opacity="${(0.75 * q).toFixed(2)}"/>
            ${q > 0.3 ? this.drop(-6, y - 5, 1.1 * Math.min(1, (q - 0.3) / 0.4)) + this.drop(8, y - 3, 0.9 * Math.min(1, (q - 0.3) / 0.4)) : ''}`;
    }
});

// ---------- БРЫЗГИ ----------
// Мелкие капли у насадки, отскоки там, где вода бьёт в землю, круги на
// мокром и капель с розы, когда отпустили. Экранные координаты (как струя
// и лейка), свой слой поверх струи. Узлы заведены один раз и
// переиспользуются, как шарики струи: полсотни узлов в секунду создавать и
// удалять — работа для сборщика мусора ровно там, где нужен ровный кадр.
const CanSpray = {
    drops: [],
    rings: [],
    layer: null,

    init(layer) {
        this.layer = layer;
        this.drops = [];
        this.rings = [];
        if (!layer) return;
        const k = gdPal(), NS = 'http://www.w3.org/2000/svg';
        for (let i = 0; i < 56; i++) {
            const el = document.createElementNS(NS, 'circle');
            el.setAttribute('r', '0');
            el.setAttribute('fill', k.water[300]);
            layer.appendChild(el);
            this.drops.push({ el, alive: false });
        }
        for (let i = 0; i < 10; i++) {
            const el = document.createElementNS(NS, 'ellipse');
            el.setAttribute('rx', '0');
            el.setAttribute('fill', 'none');
            el.setAttribute('stroke', k.water[300]);
            el.setAttribute('stroke-width', '1.2');
            layer.appendChild(el);
            this.rings.push({ el, alive: false });
        }
    },

    // Капля: x, y, скорость, радиус, земля (где пропадает); ring — оставить
    // круг, упав.
    drop(x, y, vx, vy, r, ground, ring) {
        const d = this.drops.find(p => !p.alive);
        if (!d) return;
        Object.assign(d, { alive: true, x, y, vx, vy, r, ground, ring: !!ring });
    },

    ring(x, y, s) {
        const g = this.rings.find(p => !p.alive);
        if (!g) return;
        Object.assign(g, { alive: true, x, y, t: 0, s: s || 1 });
    },

    tick(dt) {
        let live = 0;
        this.drops.forEach(d => {
            if (!d.alive) return;
            d.vy += 760 * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            if (d.y >= d.ground && d.vy > 0) {
                d.alive = false;
                d.el.setAttribute('r', '0');
                if (d.ring) this.ring(d.x, d.ground, 0.6);
                return;
            }
            live++;
            d.el.setAttribute('cx', d.x.toFixed(1));
            d.el.setAttribute('cy', d.y.toFixed(1));
            d.el.setAttribute('r', d.r.toFixed(1));
        });
        this.rings.forEach(g => {
            if (!g.alive) return;
            g.t += dt / 0.5;
            if (g.t >= 1) { g.alive = false; g.el.setAttribute('rx', '0'); g.el.setAttribute('ry', '0'); return; }
            live++;
            const e = 1 - Math.pow(1 - g.t, 2);
            g.el.setAttribute('cx', g.x.toFixed(1));
            g.el.setAttribute('cy', g.y.toFixed(1));
            g.el.setAttribute('rx', ((2 + 13 * e) * g.s).toFixed(1));
            g.el.setAttribute('ry', ((0.8 + 4.2 * e) * g.s).toFixed(1));
            g.el.setAttribute('opacity', (0.85 * (1 - g.t)).toFixed(2));
        });
        return live;
    },

    clear() {
        this.drops.forEach(d => { d.alive = false; d.el.setAttribute('r', '0'); });
        this.rings.forEach(g => { g.alive = false; g.el.setAttribute('rx', '0'); g.el.setAttribute('ry', '0'); });
    }
};
if (typeof window !== 'undefined') window.CanSpray = CanSpray;

// ---------- РОСТОК ПРОКЛЁВЫВАЕТСЯ ----------
// После полива грядку перерисовывают с ростком не сразу (действие идёт
// ACT_MS), поэтому частица ждёт, пока росток появится, и только тогда
// выращивает его из земли с пружиной. onStart — в этот миг (брызги, искры).
Object.assign(GardenDigFx, {
    emerge(sel, base, onStart) {
        this.parts.push({ kind: 'emerge', sel, base, born: performance.now(), t0: 0, life: 700, onStart });
        this.loop();
    }
});
(function () {
    const base = GardenDigFx.tick;
    GardenDigFx.tick = function (p, now) {
        if (p.kind !== 'emerge') return base.call(this, p, now);
        const el = document.querySelector(p.sel);
        if (!el) return now - p.born < 2500;
        if (!p.t0) { p.t0 = now; if (p.onStart) p.onStart(); }
        const q = Math.min(1, (now - p.t0) / p.life);
        if (q >= 1) { el.removeAttribute('transform'); return false; }
        // Из земли с перелётом: 0.1 → 1.15 → 0.95 → 1.
        const s = 1 - 0.9 * Math.exp(-5 * q) * Math.cos(q * Math.PI * 2.6);
        el.setAttribute('transform', `translate(0 ${p.base}) scale(${(0.6 + 0.4 * s).toFixed(3)} ${s.toFixed(3)}) translate(0 ${-p.base})`);
        return true;
    };
})();
