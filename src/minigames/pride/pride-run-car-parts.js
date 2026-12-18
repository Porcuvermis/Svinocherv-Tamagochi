// ================= ТЩЕСЛАВИЕ: МАШИНА У СТАРТА — ДЕТАЛИ =================
// Продолжение pride-run-car.js: колёса, детали бока, проём и открытая дверь,
// бамперы и фонари. Координаты и ракурс — там же (carPr, carPath).
Object.assign(PRIDE_RUN, {
    // ---------- КОЛЕСО ----------
    // Шина — купол (боковина круглится), диск поверх. У корыта шины
    // приспущены, на переднем колесе — пластиковый колпак набекрень, на
    // заднем колпака нет: штампованный диск в ржавчине.
    carWheel(cx, cy, c, l, i) {
        const K = this.KS, CC = PALETTE.redCarpet.car, P = PALETTE, f = K.f, r = c.r, rr = c.rim;
        const U = 7, ln = (k) => (STROKE[k] * U).toFixed(1);
        const ink = `stroke="${P.ink}" stroke-width="${ln('structure')}"`;
        let s = '';
        const tyre = l === 0
            ? `<ellipse cx="${f(cx)}" cy="${cy + 4}" rx="${r + 3}" ry="${r - 4}" fill="${CC.tyre}" ${ink}/>`
            : `<circle cx="${f(cx)}" cy="${cy}" r="${r}" fill="${CC.tyre}" ${ink}/>`;
        let wall = `<circle class="nh" cx="${f(cx)}" cy="${cy}" r="${f(r * 0.86)}" fill="none" stroke="${CC.tyreHi}" stroke-width="${f(r * 0.1)}" opacity="0.8"/>`;
        // Белая боковина — у лимузина.
        if (c.wheel === 'chrome') wall += `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr + (r - rr) * 0.45)}" fill="none" stroke="${P.dressing.ivory[300]}" stroke-width="${f((r - rr) * 0.42)}"/>`;
        s += K.T(6, 'rubber', tyre + K.domeH(cx, cy, r, 7) + wall);

        let d = '';
        const spokes = (n, w, col, r0, r1) => {
            let o = '';
            for (let k = 0; k < n; k++) {
                const a = (k / n) * Math.PI * 2 + 0.3;
                o += `<path d="M${f(cx + Math.cos(a) * r0)} ${f(cy + Math.sin(a) * r0)} L${f(cx + Math.cos(a) * r1)} ${f(cy + Math.sin(a) * r1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
            }
            return o;
        };
        if (c.wheel === 'steel') {
            d += K.T(9, 'paint', `<circle cx="${f(cx)}" cy="${cy}" r="${rr}" fill="${CC.rim[500]}" ${ink}/>` + K.domeH(cx, cy, rr, -3) +
                `<g class="pit" fill="${CC.under}">` + [0, 1, 2, 3, 4, 5].map(k => {
                    const a = k * Math.PI / 3 + 0.4;
                    return `<ellipse cx="${f(cx + Math.cos(a) * rr * 0.64)}" cy="${f(cy + Math.sin(a) * rr * 0.64)}" rx="15" ry="10" transform="rotate(${f(a * 180 / Math.PI)} ${f(cx + Math.cos(a) * rr * 0.64)} ${f(cy + Math.sin(a) * rr * 0.64)})"/>`;
                }).join('') + '</g>');
            d += K.T(10, 'paint', `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.34)}" fill="${CC.rim[300]}"/>` + K.domeH(cx, cy, rr * 0.34, 2) +
                [0, 1, 2, 3].map(k => { const a = k * Math.PI / 2 + 0.8; return `<circle cx="${f(cx + Math.cos(a) * rr * 0.2)}" cy="${f(cy + Math.sin(a) * rr * 0.2)}" r="6" fill="${CC.rim[700]}"/>`; }).join(''));
            if (i === 0) {
                // Колпак: дешёвый пластик под хром, съехал и треснул.
                d += `<g transform="rotate(-14 ${f(cx)} ${cy}) translate(6 4)">` + K.T(11, 'plastic',
                    `<circle cx="${f(cx)}" cy="${cy}" r="${rr + 8}" fill="${CC.alloy[500]}" ${ink}/>` + K.domeH(cx, cy, rr + 8, 4) +
                    `<g class="nh">${spokes(8, 9, CC.rim[300], rr * 0.3, rr * 0.9)}</g>` +
                    `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.26)}" fill="${CC.alloy[300]}"/>` +
                    `<path class="nh" d="M${f(cx + rr * 0.2)} ${f(cy - rr * 0.9)} L${f(cx + rr * 0.32)} ${f(cy - rr * 0.5)} L${f(cx + rr * 0.18)} ${f(cy - rr * 0.3)}" fill="none" stroke="${CC.rim[700]}" stroke-width="5"/>`) + '</g>';
            } else {
                d += `<g class="nh" fill="${CC.rust[500]}" opacity="0.75"><path d="M${f(cx - rr * 0.8)} ${f(cy + rr * 0.1)} q20 -40 50 -10 q10 40 -30 46 Z"/>` +
                    `<path d="M${f(cx + rr * 0.3)} ${f(cy + rr * 0.55)} q30 -12 40 14 q-20 22 -40 -14 Z"/></g>`;
            }
        } else if (c.wheel === 'alloy' || c.wheel === 'sport') {
            const n = c.wheel === 'sport' ? 10 : 5, sw = c.wheel === 'sport' ? 22 : 46;
            d += K.T(8, 'alu', `<circle cx="${f(cx)}" cy="${cy}" r="${rr}" fill="${CC.under}" ${ink}/>` +
                `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.72)}" fill="${CC.rim[300]}"/>` +
                (c.wheel === 'sport' ? `<rect x="${f(cx + rr * 0.2)}" y="${f(cy - rr * 0.62)}" width="${f(rr * 0.34)}" height="${f(rr * 0.6)}" rx="18" fill="${CC.amber[500]}" transform="rotate(30 ${f(cx)} ${cy})"/>` : ''));
            d += K.T(10, 'alu', `<g>${spokes(n, sw, CC.alloy[500], rr * 0.22, rr * 0.95)}</g>` +
                `<circle cx="${f(cx)}" cy="${cy}" r="${rr}" fill="none" stroke="${CC.alloy[300]}" stroke-width="${f(rr * 0.1)}"/>` +
                `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.24)}" fill="${CC.alloy[300]}" ${ink}/>` + K.domeH(cx, cy, rr * 0.24, 3));
        } else {
            d += K.T(9, 'chrome', `<circle cx="${f(cx)}" cy="${cy}" r="${rr}" fill="${CC.chrome}" ${ink}/>` + K.domeH(cx, cy, rr, 5) +
                `<g class="nh">${spokes(14, 7, CC.alloy[500], rr * 0.3, rr * 0.92)}</g>` +
                `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.3)}" fill="${CC.chrome}" ${ink}/>`);
        }
        return s + d;
    },

    // ---------- ДЕТАЛИ БОКА ----------
    carSideExtras(c, l, X, pr, poly, clipped, U, line) {
        const K = this.KS, CC = PALETTE.redCarpet.car, f = K.f, body = CC.body[l];
        let s = '';
        if (l === 0) {
            // Молдинг — чёрный пластик по борту (на двери уехал с ней).
            s += K.T(14, 'plastic', `<rect x="${f(X(c.door.x1 + 10))}" y="-352" width="${c.xr - c.arch - c.door.x1 - 30}" height="34" rx="12" fill="${CC.trim[500]}"/>` +
                `<rect x="${f(X(c.xf + c.arch + 10))}" y="-352" width="${c.door.x0 - c.xf - c.arch - 30}" height="34" rx="12" fill="${CC.trim[500]}"/>`);
            // Ржавчина: по кромкам арок и порогу — пятнами и вздутиями.
            const lip = (xc, a0, a1) => {
                const R = c.arch + 18, p0 = [X(xc) + Math.cos(a0) * R, -c.r + Math.sin(a0) * R], p1 = [X(xc) + Math.cos(a1) * R, -c.r + Math.sin(a1) * R];
                return `M${f(p0[0])} ${f(p0[1])} A${R} ${R} 0 0 1 ${f(p1[0])} ${f(p1[1])}`;
            };
            s += clipped(`<g class="nh" fill="none" stroke-linecap="round">` +
                `<path d="${lip(c.xr, -2.9, -1.2)}" stroke="${CC.rust[500]}" stroke-width="44" opacity="0.85"/>` +
                `<path d="${lip(c.xr, -2.7, -1.6)}" stroke="${CC.rust[700]}" stroke-width="16" stroke-dasharray="30 40" opacity="0.9"/>` +
                `<path d="${lip(c.xf, -2.2, -0.5)}" stroke="${CC.rust[500]}" stroke-width="30" opacity="0.6"/>` +
                `<path d="M${f(X(c.door.x1 + 40))} ${c.clear + 14} H${f(X(c.xr - c.arch - 20))}" stroke="${CC.rust[500]}" stroke-width="40" stroke-dasharray="70 30 120 50" opacity="0.8"/>` +
                `</g>`);
            s += K.T(12, 'paint', `<g class="bump">` + [[c.xr - c.arch - 40, -300, 16], [c.xr + 40, -390, 12], [c.door.x1 + 160, c.clear + 30, 14]]
                .map(([x, y, r]) => `<circle cx="${f(X(x))}" cy="${y}" r="${r}" fill="${CC.rust[300]}"/>` + K.domeH(X(x), y, r, 1.5)).join('') + '</g>');
            // Вмятина на заднем крыле: купол вниз — свет ложится в чашу.
            const dx = X(c.door.x1 + 230);
            const dg = K.gid('dn');
            s += K.T(12, 'paint', `<defs><radialGradient id="${dg}"><stop offset="0" stop-color="${body[700]}" stop-opacity="0.45"/><stop offset="1" stop-color="${body[700]}" stop-opacity="0"/></radialGradient></defs>` +
                `<ellipse class="nh" cx="${f(dx)}" cy="-430" rx="110" ry="70" fill="url(#${dg})"/>` +
                `<path class="nh" d="M${f(dx - 70)} -470 Q${f(dx)} -505 ${f(dx + 60)} -470" fill="none" stroke="${body[300]}" stroke-width="10" opacity="0.6"/>` + K.domeH(dx, -430, 110, -3.5, 70));
        }
        if (c.chrome) {
            // Хромовый молдинг по поясу — и у лимузина по порогу.
            // От основания лобового до кормы — и по кузову, а не в воздухе над капотом.
            s += K.T(14, 'chrome', clipped(`<rect x="${f(X(c.prof[5][0] + 40))}" y="${c.door.belt + 6}" width="${c.prof[c.prof.length - 5][0] - c.prof[5][0] - 60}" height="16" rx="8" fill="${CC.chrome}"/>`));
            if (c.limo) s += K.T(14, 'chrome', `<rect x="${f(X(c.xf + c.arch + 20))}" y="${c.clear - 50}" width="${c.xr - c.xf - c.arch * 2 - 40}" height="26" rx="12" fill="${CC.chrome}"/>`);
        }
        if (c.intake) {
            const [x0, x1, y0, y1] = c.intake;
            s += K.T(7, 'plastic', `<path d="M${f(X(x0))} ${y1} L${f(X(x0 + 60))} ${y0} L${f(X(x1))} ${y0 + 30} L${f(X(x1 - 20))} ${y1} Z" fill="${CC.trim[700]}"/>` +
                `<g class="nh" stroke="${CC.trim[300]}" stroke-width="8">${[0.3, 0.55, 0.8].map(t => `<path d="M${f(X(x0 + (x1 - x0) * t))} ${y0 + 20} V${y1 - 10}"/>`).join('')}</g>`);
            s += K.T(13, 'plastic', `<rect x="${f(X(c.xf + c.arch + 20))}" y="${c.clear - 30}" width="${c.xr - c.xf - c.arch * 2 - 40}" height="36" rx="10" fill="${CC.trim[500]}"/>`);
        }
        return s;
    },

    // ---------- ПРОЁМ ДВЕРИ ----------
    // Сквозь проём: дальняя дверь и её окно (небо за машиной), сиденье в
    // глубине, порог. У корыта — ёлочка-вонючка под зеркалом.
    carOpening(c, l, X, pr, poly, U, line, ink) {
        const K = this.KS, C = PALETTE.redCarpet, CC = C.car, f = K.f, D = c.door, body = CC.body[l];
        const op = poly(D.open, 0), id = K.gid('co');
        const lux = l === 3;
        const W = c.W;
        let s = `<path d="${op}" fill="${CC.inner}"/>`;
        // Дальняя дверь: обивка и окно над ней.
        const fd = poly([[D.x0 - 40, D.bot - 20], [D.x0 - 40, D.belt], [D.x1 + 40, D.belt], [D.x1 + 40, D.bot - 20]], W - 120);
        const fw = poly([[D.x0 - 40, D.belt], [D.x0 - 40, D.top - 20], [D.x1 + 40, D.top - 20], [D.x1 + 40, D.belt]], W - 160);
        s += `<path d="${fw}" fill="${C.sky[300]}" opacity="${lux ? 0.3 : 0.42}"/>`;
        s += `<path d="${fd}" fill="${lux ? CC.leather[500] : (l === 0 ? CC.seat[300] : CC.seat[500])}"/>`;
        const fb = pr(D.x0, D.belt, W - 120), fb2 = pr(D.x1, D.belt, W - 120);
        s += `<path d="M${f(fb[0])} ${f(fb[1])} L${f(fb2[0])} ${f(fb2[1])}" stroke="${lux ? CC.chrome : CC.trim[500]}" stroke-width="22"/>`;
        // Сиденье — в профиль: подушка, спинка, подголовник.
        const sx0 = D.x0 + (D.x1 - D.x0) * 0.22, sx1 = D.x0 + (D.x1 - D.x0) * 0.82;
        const seat = [[sx0, -300, 40], [sx1, -320, 30], [sx1 + 40, -380, 20], [sx1 + 90, -700, 40], [sx1 + 10, -720, 40], [sx1 - 40, -420, 20], [sx0, -420, 40]];
        const seatCol = lux ? CC.leather[300] : CC.seat[300];
        s += `<path d="${poly(seat, W * 0.45)}" fill="${seatCol}" ${ink} stroke-width="${line('detail')}"/>`;
        const hr = pr(sx1 + 70, -780, W * 0.45);
        s += `<rect x="${f(hr[0] - 60)}" y="${f(hr[1] - 50)}" width="120" height="100" rx="38" fill="${seatCol}" ${ink} stroke-width="${line('detail')}"/>`;
        // Швы сиденья — чтобы ткань читалась тканью, а не пластиком.
        const s1 = pr(sx0 + 40, -360, W * 0.45), s2 = pr(sx1 - 20, -370, W * 0.45);
        s += `<path class="nh" d="M${f(s1[0])} ${f(s1[1])} L${f(s2[0])} ${f(s2[1])}" stroke="${lux ? CC.leather[500] : CC.seat[500]}" stroke-width="10" stroke-dasharray="24 16"/>`;
        // Ремень безопасности — диагональю от стойки к сиденью: самый
        // короткий знак «это салон машины».
        const b1 = pr(D.x1 - 40, D.top + 70, W * 0.15), b2 = pr(sx0 + 60, -380, W * 0.3);
        s += `<path d="M${f(b1[0])} ${f(b1[1])} L${f(b2[0])} ${f(b2[1])}" stroke="${CC.trim[700]}" stroke-width="30" stroke-linecap="round"/>`;
        // Подлокотник дальней двери.
        const a1 = pr(D.x0 + 120, D.belt + 120, W - 140), a2 = pr(D.x1 - 60, D.belt + 120, W - 140);
        s += `<path d="M${f(a1[0])} ${f(a1[1])} L${f(a2[0])} ${f(a2[1])}" stroke="${lux ? CC.leather[300] : CC.seat[500]}" stroke-width="34" stroke-linecap="round"/>`;
        if (D.x0 < 0 && l !== 3) {
            // Передняя дверь: край торпедо у переднего края проёма.
            s += `<path d="${poly([[D.x0 - 80, -480, 30], [D.x0 + 150, -520, 40], [D.x0 + 180, -580, 20], [D.x0 - 80, -600, 0]], W * 0.4)}" fill="${CC.trim[500]}"/>`;
        }
        if (l === 0) {
            // Ёлочка на нитке под зеркалом заднего вида.
            const m = pr(D.x0 + 300, -720, W * 0.5), t = pr(D.x0 + 300, -600, W * 0.5);
            s += `<path d="M${f(m[0])} ${f(m[1])} V${f(t[1] - 40)}" stroke="${CC.tape}" stroke-width="4"/>` +
                `<path d="M${f(t[0])} ${f(t[1] - 46)} l30 40 h-16 l26 34 h-18 l20 30 h-84 l20 -30 h-18 l26 -34 h-16 Z" fill="${CC.amber[500]}" opacity="0.9"/>` +
                `<rect x="${f(m[0] - 46)}" y="${f(m[1] - 22)}" width="92" height="30" rx="10" fill="${CC.trim[700]}"/>`;
        }
        // Порог: накладка, затёртая ногами.
        const t0 = pr(D.x0, D.open[0][1], 0), t1 = pr(D.x1, D.open[0][1], 0);
        s += `<path d="M${f(t0[0])} ${f(t0[1] + 4)} L${f(t1[0])} ${f(t1[1] + 4)}" stroke="${lux ? CC.chrome : CC.trim[300]}" stroke-width="26"/>`;
        let out = `<defs><clipPath id="${id}"><path d="${op}"/></clipPath></defs>` + K.T(3, 'cloth', `<g clip-path="url(#${id})">${s}</g>`);
        // Уплотнитель по кромке проёма — тёмная резина, и сам край кузова.
        out += K.T(8, 'rubber', `<path d="${op}" fill="none" stroke="${CC.trim[700]}" stroke-width="${U * 4}"/>`);
        out += `<path d="${op}" fill="none" ${ink} stroke-width="${line('structure')}"/>`;
        return out;
    },

    // ---------- БАМПЕРЫ, ФОНАРИ, ЗЕРКАЛО ----------
    carTrim(c, l, X, pr, poly, clipped, U, line, ink) {
        const K = this.KS, C = PALETTE.redCarpet, CC = C.car, P = PALETTE, f = K.f, body = CC.body[l];
        let s = '';
        const bmp = (b, front) => {
            const [x0, x1, y0, y1] = b;
            const col = c.bumper === 'trim' ? CC.trim[500] : c.bumper === 'chrome' ? CC.chrome : body[500];
            const mat = c.bumper === 'trim' ? 'plastic' : c.bumper === 'chrome' ? 'chrome' : (l === 0 ? 'paint' : 'carpaint');
            const r = 40;
            let g = clipped(`<rect x="${f(X(x0))}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="${r}" fill="${col}"/>` +
                K.cylH(X(x0), y0, x1 - x0, y1 - y0, 14, 4, { vertical: false, rx: r }));
            if (c.bumper !== 'trim') {
                // Нижняя губа бампера — чёрный пластик.
                g += clipped(`<rect x="${f(X(x0))}" y="${y1 - 50}" width="${x1 - x0}" height="50" fill="${CC.trim[700]}"/>`);
            }
            g += `<path d="M${f(X(front ? x1 : x0))} ${y0 + 10} V${y1 - 10}" class="pit" stroke="${CC.trim[700]}" stroke-width="${line('detail')}" fill="none"/>`;
            return K.T(14, mat, g);
        };
        s += bmp(c.front, true) + bmp(c.rear, false);

        // Фары и фонари: стекло, светятся сами (ореол — в кадре).
        const H = c.head, T = c.tail;
        s += K.T(15, 'lens',
            `<rect x="${f(X(H[0]))}" y="${H[1]}" width="${H[2]}" height="${H[3]}" rx="${l === 2 ? 20 : 14}" fill="${l === 0 ? CC.amber[300] : CC.head[500]}" ${ink} stroke-width="${line('structure')}"/>` +
            `<rect class="nh" x="${f(X(H[0]) + 8)}" y="${H[1] + 8}" width="${H[2] - 16}" height="${H[3] * 0.4}" rx="8" fill="${CC.head[300]}" opacity="${l === 0 ? 0.4 : 0.9}"/>` +
            K.cylH(X(H[0]), H[1], H[2], H[3], 15, 3, { rx: 12 }) +
            `<rect x="${f(X(T[0]))}" y="${T[1]}" width="${T[2]}" height="${T[3]}" rx="12" fill="${CC.lamp[500]}" ${ink} stroke-width="${line('structure')}"/>` +
            `<rect x="${f(X(T[0]))}" y="${T[1]}" width="${T[2]}" height="${Math.round(T[3] * 0.26)}" rx="10" fill="${CC.amber[500]}"/>` +
            `<rect class="nh" x="${f(X(T[0]) + 6)}" y="${T[1] + T[3] * 0.32}" width="${T[2] - 12}" height="${T[3] * 0.3}" rx="6" fill="${CC.lamp[300]}" opacity="0.8"/>` +
            K.cylH(X(T[0]), T[1], T[2], T[3], 15, 3, { rx: 12 }) +
            `<ellipse cx="${f(X(c.amberS[0]))}" cy="${c.amberS[1]}" rx="26" ry="14" fill="${CC.amber[500]}" ${ink} stroke-width="${line('detail')}"/>`);
        // Корыто: треснувший поворотник и фара в мутном пластике.
        if (l === 0) s += `<path class="nh" d="M${f(X(H[0]) + 14)} ${H[1] + 10} l18 26 l-10 22" fill="none" stroke="${CC.trim[700]}" stroke-width="5"/>`;

        // Зеркало и ручки на закрытых дверях.
        if (Array.isArray(c.mirror)) {
            const [mx, my] = c.mirror;
            s += K.T(17, l === 0 ? 'plastic' : 'carpaint', `<path d="M${f(X(mx))} ${my} q-10 -70 70 -76 q70 4 60 60 q-6 40 -60 42 q-40 0 -70 -26 Z" fill="${c.chrome ? CC.chrome : body[500]}" ${ink} stroke-width="${line('structure')}"/>` + K.domeH(X(mx + 60), my - 20, 60, 4));
        }
        s += K.T(15, c.chrome ? 'chrome' : 'plastic', c.handle.map(([hx, hy]) =>
            `<rect x="${f(X(hx) - 50)}" y="${hy - 12}" width="100" height="26" rx="12" fill="${c.chrome ? CC.chrome : CC.trim[500]}" ${ink} stroke-width="${line('detail')}"/>`).join(''));

        if (l === 0) {
            // Бампер на скотче крест-накрест, выхлопная труба гнутая, антенна
            // согнута — три детали, по которым машину не надо разглядывать.
            const tx = X(c.rear[0] + 150), ty = -290;
            s += K.T(15, 'plastic', `<g transform="rotate(20 ${f(tx)} ${ty})"><rect x="${f(tx - 70)}" y="${ty - 18}" width="140" height="36" fill="${CC.tape}"/></g>` +
                `<g transform="rotate(-24 ${f(tx)} ${ty})"><rect x="${f(tx - 70)}" y="${ty - 18}" width="140" height="36" fill="${CC.tape}"/></g>` +
                `<path class="nh" d="M${f(tx - 50)} ${ty - 30} l20 10 M${f(tx + 30)} ${ty + 20} l24 6" stroke="${CC.tapeLo}" stroke-width="6"/>`);
            const ex = X(c.rear[0] + 110);
            s += K.T(5, 'paint', `<path d="M${f(ex)} -150 q50 0 90 30" fill="none" stroke="${CC.rust[700]}" stroke-width="40" stroke-linecap="round"/>` +
                `<ellipse cx="${f(ex + 92)}" cy="-118" rx="18" ry="22" fill="${CC.under}"/>`);
            const a0 = pr(-80, -812, 200);
            s += K.T(16, 'paint', `<path d="M${f(a0[0])} ${f(a0[1])} l70 -260 l90 -70" fill="none" stroke="${CC.trim[700]}" stroke-width="10" stroke-linecap="round"/>`);
            // Передний бампер треснул и отвис углом.
            s += `<path class="nh" d="M${f(X(c.front[0] + 120))} ${c.front[2] + 10} l30 60 l-18 40 l26 50" fill="none" stroke="${CC.trim[700]}" stroke-width="7"/>`;
        }
        if (c.spoiler) {
            const x0 = X(c.rear[0] - 40), x1 = X(c.rear[1] - 30);
            s += K.T(18, 'carpaint', `<rect x="${f(x0 + 80)}" y="-560" width="26" height="80" fill="${body[700]}"/>` +
                `<path d="M${f(x0)} -580 Q${f((x0 + x1) / 2)} -610 ${f(x1)} -600 L${f(x1)} -566 L${f(x0)} -556 Z" fill="${body[500]}" ${ink} stroke-width="${line('structure')}"/>` +
                K.cylH(x0, -604, x1 - x0, 46, 18, 3, { vertical: false }));
        }
        if (c.limo) {
            // Фигурка на капоте — хром.
            const h0 = pr(-2200, -500, 520);
            s += K.T(18, 'chrome', `<path d="M${f(h0[0])} ${f(h0[1])} l20 -70 l40 -16 l-26 30 l10 56 Z" fill="${CC.chrome}" ${ink} stroke-width="${line('detail')}"/>`);
        }
        return s;
    },

    // ---------- ОТКРЫТАЯ ДВЕРЬ ----------
    // Повёрнута на петлях к камере: свободный край ближе — ниже и крупнее,
    // виден его торец с уплотнителем. Видна наружная сторона двери: она
    // смотрит на камеру, пока дверь открыта меньше чем на прямой угол.
    carDoor(c, l, X, U, line, ink) {
        const K = this.KS, C = PALETTE.redCarpet, CC = C.car, P = PALETTE, f = K.f, D = c.door, body = CC.body[l];
        const th = 62 * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th), Ld = D.x1 - D.x0;
        const dp = (u, v, t) => {
            const tt = t || 0;
            return this.carPr(X(D.x0 + u * cs + tt * sn), v, -u * sn + tt * cs);
        };
        const path = (pts, t) => this.carPath(pts.map(p => { const q = dp(p[0], p[1], t); return [q[0], q[1], p[2] || 0]; }));
        const win = D.win;
        const wc = win.reduce((a, p) => [a[0] + p[0] / win.length, a[1] + p[1] / win.length], [0, 0]);
        const frame = win.map(p => [p[0] + Math.sign(p[0] - wc[0]) * 34, p[1] + Math.sign(p[1] - wc[1]) * 34, 20]);
        // Контур двери: нижняя панель + рамка стекла.
        const fr0 = frame.filter(p => p[1] < D.belt - 1);
        const outline = [[0, D.bot, 20], [Ld, D.bot, 20], [Ld, D.belt, 0]].concat(
            fr0.slice().sort((a, b) => b[0] - a[0]).map(p => [Math.min(Ld, Math.max(-20, p[0])), p[1], 30]), [[0, D.belt, 0]]);
        const col = l === 0 ? CC.primer[500] : body[500];
        const mat = l === 0 ? 'paint' : 'carpaint';
        const od = path(outline);
        let s = '';
        // Торец свободного края: от наружной обшивки к внутренней.
        // Толщина двери — 8 см внизу; рамка стекла тоньше, её торец не виден.
        const tq = [[Ld, D.bot], [Ld, D.belt]];
        const e0 = dp(tq[0][0], tq[0][1]), e1 = dp(tq[1][0], tq[1][1]), e2 = dp(tq[1][0], tq[1][1], 48), e3 = dp(tq[0][0], tq[0][1], 48);
        s += K.T(17, mat, `<path d="M${f(e0[0])} ${f(e0[1])}L${f(e1[0])} ${f(e1[1])}L${f(e2[0])} ${f(e2[1])}L${f(e3[0])} ${f(e3[1])}Z" fill="${l === 0 ? CC.primer[700] : body[700]}" ${ink} stroke-width="${line('structure')}"/>` +
            `<path d="M${f((e0[0] + e3[0]) / 2)} ${f((e0[1] + e3[1]) / 2 - 20)} L${f((e1[0] + e2[0]) / 2)} ${f((e1[1] + e2[1]) / 2 + 20)}" stroke="${CC.trim[700]}" stroke-width="${U * 1.6}"/>`);
        // Наружная сторона.
        const id = K.gid('cd');
        const b0 = dp(0, D.top - 60), b1 = dp(Ld, D.bot + 10);
        let face = this.carProfH(Math.min(b0[0], b1[0]) - 20, b0[1] - 40, Math.abs(b1[0] - b0[0]) + 60, b1[1] - b0[1] + 120, 18,
            [[0, 0], [0.45, 1.5], [0.6, 4], [0.85, 2], [1, -1]]);
        // Светлая полоса плеча и на корыте — пятно ржавчины у низа.
        const p0 = dp(20, D.belt + 50), p1 = dp(Ld - 20, D.belt + 50);
        face += `<path class="nh" d="M${f(p0[0])} ${f(p0[1])} L${f(p1[0])} ${f(p1[1])}" stroke="${l === 0 ? CC.primer[300] : body[300]}" stroke-width="${U * 2.4}" opacity="0.6"/>`;
        if (l === 0) {
            const r0 = dp(Ld * 0.6, D.bot + 30);
            face += `<g class="nh"><ellipse cx="${f(r0[0])}" cy="${f(r0[1])}" rx="80" ry="30" fill="${CC.rust[500]}" opacity="0.8"/>` +
                `<ellipse cx="${f(r0[0] - 30)}" cy="${f(r0[1] + 6)}" rx="22" ry="12" fill="${CC.rust[700]}"/></g>`;
            // Молдинг на двери.
            const m0 = dp(10, -335), m1 = dp(Ld - 10, -335);
            face += `<path d="M${f(m0[0])} ${f(m0[1])} L${f(m1[0])} ${f(m1[1])}" stroke="${CC.trim[500]}" stroke-width="34" stroke-linecap="round"/>`;
        }
        if (c.chrome) {
            const m0 = dp(10, D.belt + 14), m1 = dp(Ld - 10, D.belt + 14);
            face += `<path d="M${f(m0[0])} ${f(m0[1])} L${f(m1[0])} ${f(m1[1])}" stroke="${CC.chrome}" stroke-width="16"/>`;
        }
        // Ручка — у свободного края.
        const h = dp(Ld - 110, D.belt + 60);
        face += `<rect x="${f(h[0] - 30)}" y="${f(h[1] - 13)}" width="60" height="26" rx="12" fill="${c.chrome ? CC.chrome : CC.trim[500]}"/>`;
        // Всё на двери — внутри её контура: пятна и молдинг не вылезают за край.
        s += `<defs><clipPath id="${id}"><path d="${od}"/></clipPath></defs>` +
            K.T(18, mat, `<path d="${od}" fill="${col}"/><g clip-path="url(#${id})">${face}</g>`);
        // Стекло двери.
        const wd = path(win.map(p => [p[0], p[1], 16]));
        const g0 = dp(win[0][0] + 60, win[1][1] + 20), g1 = dp(win[2][0] - 80, win[0][1] - 10);
        s += K.T(16, 'glass', `<path d="${wd}" fill="${CC.glass}" stroke="${c.chrome ? CC.chrome : CC.trim[700]}" stroke-width="${U * 2.4}"/>` +
            `<path class="nh" d="M${f(g0[0])} ${f(g0[1])} L${f(g0[0] + 50)} ${f(g0[1])} L${f(g1[0] - 30)} ${f(g1[1])} L${f(g1[0] - 80)} ${f(g1[1])} Z" fill="${CC.glassHi}" opacity="0.4"/>`);
        s += `<path d="${od}" fill="none" ${ink} stroke-width="${line('contour')}"/>`;
        // Зеркало на передней двери — торчит наружу, к камере.
        if (c.mirror === 'door') {
            const m = dp(70, D.belt - 30, -170), mc = l === 0 ? CC.trim[500] : body[500];
            s += K.T(20, l === 0 ? 'plastic' : 'carpaint', `<rect x="${f(m[0] - 80)}" y="${f(m[1] - 64)}" width="150" height="110" rx="40" fill="${mc}" ${ink} stroke-width="${line('structure')}"/>` + K.domeH(m[0], m[1] - 10, 70, 4) +
                (l === 0 ? `<rect x="${f(m[0] - 90)}" y="${f(m[1] - 20)}" width="170" height="32" rx="4" fill="${CC.tape}" transform="rotate(-8 ${f(m[0])} ${f(m[1])})"/>` : ''));
        }
        return s;
    }
});
