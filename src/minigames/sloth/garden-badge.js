// ================= САД: ЗНАЧОК НАД ГРЯДКОЙ =================
// Продолжение GARDEN_ART: медальон значка, его иконки и жесты. Где висит и
// когда меняется — sloth.js (badgeFor, renderBadge). Движение — sloth.css,
// раздел «ЗНАЧОК НАД ГРЯДКОЙ». Подключается после garden-art-ui.js.
//
// ---------- ЗАЧЕМ ----------
// Было: кремовый диск в деревянном кольце, в нём уменьшенный в полтора раза
// инструмент стоймя, и всё это качалось вверх-вниз. Хуже того, сад
// перерисовывается раз в секунду целиком, и качание каждую секунду
// обрывалось и начиналось заново — значок дёргался. Теперь:
//   • медальон: обод из струганой доски со скосом (свет слева сверху, тень
//     справа снизу), четыре латунных гвоздика, эмаль утоплена в обод
//     (тень под верхней кромкой, отсвет снизу), выпуклая середина, глянец;
//     снизу хвостик к грядке — значок ГОВОРИТ от её имени;
//   • иконка крупная, по диагонали, концом заходит на обод — вещь лежит
//     в медальоне, а не нарисована в нём;
//   • жизнь — одним циклом на 2.6 с: подскок с приседанием, на приземлении
//     инструмент делает своё (лопата втыкает, грабли гребут, лейка
//     наклоняется и капает, мешок подпрыгивает и роняет семечки, перчатка
//     машет, жетон крутится монетой), по эмали пробегает блик, вспыхивают
//     две искры. Всё — css-преобразования на вложенных группах: дёшево и
//     на видеокарте;
//   • значок не пересобирается каждую секунду (sloth.js, renderBadge), а
//     при смене — выскакивает пружиной; по нажатию лопается (sloth-badge-fx
//     в sloth.js: копия раздувается и тает, кольцо волны, искры).
Object.assign(GARDEN_ART, {
    // Размеры медальона: r — эмаль, rim — обод, tail — хвостик вниз.
    // Под r подогнан клип блика gdc-face (garden-art.js) — менять вместе.
    BADGE: { r: 22, rim: 4.6, tail: 7, P: 2.6 },

    // Медальон без иконки. tail — хвостик к грядке (у значка над ней; у
    // кнопки магазина и фишки удобрения его нет).
    medal(r, o) {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const R = r + this.BADGE.rim, T = (o && o.tail) ? this.BADGE.tail : 0;
        const nail = (a) => {
            const x = Math.cos(a) * (R - 2.3), y = Math.sin(a) * (R - 2.3);
            return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.05" fill="${k.iron[300]}" stroke="${gdMix(ink, k.plank[700], 0.3)}" stroke-width="0.5"/>
                <circle cx="${(x - 0.35).toFixed(1)}" cy="${(y - 0.35).toFixed(1)}" r="0.4" fill="${k.cloud.lit}"/>`;
        };
        const arc = (rr, a0, a1) => {
            const p = (a) => `${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)}`;
            return `M${p(a0)} A${rr} ${rr} 0 0 1 ${p(a1)}`;
        };
        const D = Math.PI / 180;
        return `
            <circle cx="1.8" cy="3.2" r="${(R + 0.6).toFixed(1)}" fill="${k.shadow}" opacity="0.22"/>
            ${T ? `<path d="M-6.5 ${(R - 3).toFixed(1)} Q-1.5 ${(R + T * 0.55).toFixed(1)} 0 ${(R + T).toFixed(1)} Q1.5 ${(R + T * 0.55).toFixed(1)} 6.5 ${(R - 3).toFixed(1)} Z"
                  fill="${k.plank[500]}" stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"/>` : ''}
            <circle r="${R}" fill="url(#gdg-rim)" stroke="${ink}" stroke-width="${S.structure}"/>
            <path d="${arc(R - 1.3, 190 * D, 290 * D)}" fill="none" stroke="${k.plank[100]}" stroke-width="1.3" stroke-linecap="round" opacity="0.9"/>
            <path d="${arc(R - 1.3, 10 * D, 110 * D)}" fill="none" stroke="${k.plank[900]}" stroke-width="1.3" stroke-linecap="round" opacity="0.45"/>
            <path d="${arc(R - 3.2, 300 * D, 340 * D)} ${arc(R - 2.6, 140 * D, 165 * D)}" fill="none" stroke="${k.plank[700]}" stroke-width="${S.hairline}" opacity="0.7"/>
            ${R > 18 ? [225, 315, 45, 135].map(a => nail(a * D)).join('') : ''}
            <circle r="${r}" fill="url(#gdg-face)" stroke="${gdMix(ink, k.plank[700], 0.45)}" stroke-width="${S.detail}"/>
            <path d="${arc(r - 1.6, 200 * D, 340 * D)}" fill="none" stroke="${k.plank[900]}" stroke-width="2.6" stroke-linecap="round" opacity="0.13"/>
            <path d="${arc(r - 1.4, 40 * D, 140 * D)}" fill="none" stroke="${k.cloud.lit}" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>`;
    },

    // Глянец поверх иконки: дуга и точка — эмаль под стеклом.
    gloss(r) {
        const k = gdPal();
        return `<path d="M${(-r * 0.7).toFixed(1)} ${(-r * 0.36).toFixed(1)} A${(r * 0.78).toFixed(1)} ${(r * 0.78).toFixed(1)} 0 0 1 ${(-r * 0.2).toFixed(1)} ${(-r * 0.76).toFixed(1)}"
                fill="none" stroke="${k.cloud.lit}" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
            <circle cx="${(-r * 0.74).toFixed(1)}" cy="${(-r * 0.08).toFixed(1)}" r="1" fill="${k.cloud.lit}" opacity="0.7"/>`;
    },

    // Блик, пробегающий по эмали. Клип — на неподвижной группе, двигается
    // вложенная: клип на движущейся уехал бы вместе с бликом.
    shine() {
        const k = gdPal();
        return `<g clip-path="url(#gdc-face)" pointer-events="none"><g class="gd-shine">
            <path d="M-7 -30 L3 -30 L-9 30 L-19 30 Z" fill="${k.cloud.lit}" opacity="0.55"/>
            <path d="M6 -30 L9 -30 L-3 30 L-6 30 Z" fill="${k.cloud.lit}" opacity="0.4"/>
        </g></g>`;
    },

    // Искра: четырёхлучевая звёздочка. Своя задержка — внутри цикла.
    spark(x, y, s, n) {
        const k = gdPal();
        return `<g transform="translate(${x} ${y}) scale(${s})" pointer-events="none"><g class="gd-twinkle gd-tw${n}">
            <path d="M0 -5 Q0.8 -0.8 5 0 Q0.8 0.8 0 5 Q-0.8 0.8 -5 0 Q-0.8 -0.8 0 -5 Z" fill="${k.cloud.lit}" stroke="${k.coin[300]}" stroke-width="0.6"/>
        </g></g>`;
    },

    // Иконка значка. Анимируемая группа (gd-ic-…) без своего transform —
    // css-анимация стёрла бы его (docs/traps.md, п. 2); поза и размер — на
    // вложенной.
    badgeIcon(kind) {
        const k = gdPal();
        if (kind === 'spade') {
            return `<g class="gd-ic gd-ic-spade"><g transform="rotate(38) scale(0.62) translate(0 4.5)">${this.tool('spade')}</g></g>`;
        }
        if (kind === 'rake') {
            return `<g class="gd-ic gd-ic-rake"><g transform="rotate(-38) scale(0.66) translate(0 2.5)">${this.tool('rake')}</g></g>`;
        }
        if (kind === 'can') {
            // Три капли под розой — падают, пока лейка наклонена.
            const drop = (x, n) => `<g class="gd-drip gd-drip${n}"><path d="M${x} 8 q-1.9 2.6 0 4.2 q1.9 -1.6 0 -4.2 Z" fill="${k.water[500]}" stroke="${k.water[700]}" stroke-width="0.5"/></g>`;
            return `<g class="gd-ic gd-ic-can"><g class="gd-can-tilt"><g transform="translate(4 1) scale(0.66)">${this.tool('can')}</g></g>
                <g transform="translate(-19 -3.5)">${drop(-1.6, 1)}${drop(1.6, 2)}${drop(0, 3)}</g></g>`;
        }
        if (kind === 'seed') {
            const seed = (x, n) => `<g class="gd-seedpop gd-seedpop${n}"><ellipse cx="${x}" cy="-14" rx="2.2" ry="1.5" fill="${k.burlap[700]}" stroke="${gdInk()}" stroke-width="0.6"/></g>`;
            return `<g class="gd-ic gd-ic-seed">${seed(-3, 1)}${seed(3, 2)}<g transform="scale(0.76) translate(0 -2.5)">${this.sackClosed()}</g></g>`;
        }
        if (kind === 'hand') {
            return `<g class="gd-ic gd-ic-hand"><g transform="rotate(-14) scale(1.02) translate(3.5 -3)">${this.hand()}</g></g>`;
        }
        return '';
    },

    // Значок-просьба: медальон, иконка, глянец, блик, искры.
    needBadge(kind) {
        const r = this.BADGE.r;
        return `<g class="gd-badge gd-badge-need gd-k-${kind}">
            ${this.medal(r, { tail: true })}
            ${this.badgeIcon(kind)}
            ${this.shine()}
            ${this.gloss(r)}
            ${this.spark(18, -19, 1, 1)}${this.spark(-21, 9, 0.75, 2)}
        </g>`;
    },

    // Цена заваленной грядки: жетон в медальоне, число — на дощечке,
    // прибитой к низу обода. Внутри эмали числу было тесно, и оно
    // жалось к краю жетона. Не хватает — жетон серый, не крутится, число
    // красное: отказ виден до того, как начнёшь разгребать.
    priceBadge(enough) {
        const k = gdPal(), ink = gdInk(), S = gdS(), r = this.BADGE.r, R = r + this.BADGE.rim;
        return `<g class="gd-badge gd-badge-need gd-k-price${enough ? '' : ' gd-poor'}">
            ${this.medal(r, { tail: true })}
            <g class="gd-ic gd-ic-coin"><g transform="translate(0 -3) scale(0.95)">${this.token(enough)}</g></g>
            ${enough ? this.shine() : ''}
            ${this.gloss(r)}
            <rect x="-14" y="${(R - 9).toFixed(1)}" width="28" height="15" rx="5" fill="url(#gdg-plank)" stroke="${ink}" stroke-width="${S.structure}"/>
            <rect x="-11.5" y="${(R - 7).toFixed(1)}" width="23" height="11" rx="3.5" fill="url(#gdg-enamel)" stroke="${gdMix(ink, k.plank[700], 0.4)}" stroke-width="${S.hairline}"/>
            <text class="gd-price gd-price-s" x="0" y="${(R + 2.1).toFixed(1)}">${Backend.gardenBedCost().amount}</text>
            ${enough ? this.spark(18, -19, 1, 1) + this.spark(-21, 6, 0.75, 2) : ''}
        </g>`;
    },

    // Значок исчезает по нажатию: копия раздувается и тает, от неё
    // расходится кольцо, разлетаются искры. Координаты — сцены (слой
    // частиц лопаты); cx, cy — центр медальона.
    badgeBurst(node, cx, cy) {
        const L = GardenDigFx.layer();
        if (!L || !node) return;
        const k = gdPal();
        // Всё в одной группе: прерванная работа (GardenDigFx.clear) убирает
        // её целиком, без висящего кольца.
        const wrap = GardenDigFx.make('g', { transform: `translate(${cx.toFixed(1)} ${cy.toFixed(1)})` }, L);
        const g = GardenDigFx.make('g', {}, wrap);
        const inner = node.cloneNode(true);
        inner.removeAttribute('transform');
        inner.classList.remove('gd-out');
        // Жесты внутри копии замирают: раздуваться должна вещь, а не
        // продолжающийся цикл.
        [inner, ...inner.querySelectorAll('*')].forEach(e => { e.style.animation = 'none'; });
        g.appendChild(inner);
        const ring = GardenDigFx.make('circle', { r: 26, fill: 'none', stroke: k.cloud.lit, 'stroke-width': 3 }, wrap);
        const stars = [];
        for (let j = 0; j < 7; j++) {
            const a = j / 7 * Math.PI * 2 + Math.random() * 0.6, d = 36 + Math.random() * 16;
            const el = GardenDigFx.make('path', { d: 'M0 -4 Q0.6 -0.6 4 0 Q0.6 0.6 0 4 Q-0.6 0.6 -4 0 Q-0.6 -0.6 0 -4 Z',
                fill: j % 2 ? k.coin[300] : k.cloud.lit }, wrap);
            stars.push({ el, a, d, s: 0.7 + Math.random() * 0.6 });
        }
        const p = GardenDigFx.fn(340, (q) => {
            const e = 1 - Math.pow(1 - q, 2.2);
            g.setAttribute('transform', `scale(${(1 + 0.42 * e).toFixed(3)})`);
            g.setAttribute('opacity', Math.max(0, 1 - q * 1.4).toFixed(2));
            ring.setAttribute('r', (27 + 28 * e).toFixed(1));
            ring.setAttribute('stroke-width', (3.4 * (1 - q) + 0.3).toFixed(2));
            ring.setAttribute('opacity', (0.9 * (1 - q)).toFixed(2));
            stars.forEach(st => {
                const r = 14 + (st.d - 14) * e;
                st.el.setAttribute('transform', `translate(${(Math.cos(st.a) * r).toFixed(1)} ${(Math.sin(st.a) * r).toFixed(1)}) rotate(${(q * 160).toFixed(0)}) scale(${(st.s * (1 - q * 0.8)).toFixed(2)})`);
            });
            if (q >= 1 && wrap.parentNode) wrap.parentNode.removeChild(wrap);
        });
        p.el = wrap;
    }
});
