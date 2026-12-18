// ================= ТЩЕСЛАВИЕ: МАШИНА У СТАРТА — ДЕТАЛИ =================
// Продолжение pride-run-car.js: колёса, проём и открытая дверь, бамперы и
// фонари, износ корыта. Все функции берут контекст кузова G (carCtx).
//
// Правило деталей: крупно и мало. Машина в кадре — 250 точек в длину; всё,
// что меньше пятидесяти единиц, на телефоне превращается в шум, а шум —
// это и есть «каша». Каждая примета дешёвой машины одна и читается сразу.
Object.assign(PRIDE_RUN, {
    // ---------- КОЛЕСО ----------
    // Свет сверху-слева: блик боковины — дугой на верхней левой четверти.
    carWheel(G, cx, cy, i) {
        const { K, CC, P, f, l, c, U, line } = G;
        const r = c.r, rr = c.rim;
        const ink = `stroke="${P.ink}" stroke-width="${line('structure')}"`;
        const arc = (R, a0, a1) => `M${f(cx + Math.cos(a0) * R)} ${f(cy + Math.sin(a0) * R)} A${f(R)} ${f(R)} 0 0 1 ${f(cx + Math.cos(a1) * R)} ${f(cy + Math.sin(a1) * R)}`;
        // Шина. У корыта приспущена: внизу шире, сверху ниже.
        const sq = l === 0 ? 5 : 0;
        let t = `<ellipse cx="${f(cx)}" cy="${f(cy + sq)}" rx="${r + sq}" ry="${r - sq}" fill="${CC.tyre}" ${ink}/>` + K.domeH(cx, cy, r, 7);
        t += `<g class="nh" fill="none"><circle cx="${f(cx)}" cy="${cy}" r="${f(rr + (r - rr) * 0.5)}" stroke="${CC.tyreHi}" stroke-width="${f((r - rr) * 0.62)}"/>` +
            `<path d="${arc(rr + (r - rr) * 0.55, Math.PI * 1.08, Math.PI * 1.42)}" stroke="${CC.trim[300]}" stroke-width="${U * 2.2}" stroke-linecap="round" opacity="0.9"/></g>`;
        if (c.wheel === 'chrome') t += `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr + (r - rr) * 0.42)}" fill="none" stroke="${CC.chromeHi}" stroke-width="${f((r - rr) * 0.4)}"/>`;
        let s = K.T(6, 'rubber', t);

        let d = '';
        if (c.wheel === 'steel') {
            // Штампованный диск: тарелка с кольцевым выступом, овальные
            // окна, ступица с гайками. Переднее колесо — в пластиковом
            // колпаке «под литьё», треснувшем; на заднем колпака нет вовсе.
            d += K.T(9, 'paint', `<circle cx="${f(cx)}" cy="${cy}" r="${rr}" fill="${CC.rim[500]}" ${ink}/>` + K.domeH(cx, cy, rr, -3) +
                `<circle class="nh" cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.8)}" fill="none" stroke="${CC.rim[300]}" stroke-width="${U * 1.6}"/>` +
                `<g class="pit" fill="${CC.under}">` + [0, 1, 2, 3, 4, 5].map(k => {
                    const a = k * Math.PI / 3 + 0.3, ex = cx + Math.cos(a) * rr * 0.56, ey = cy + Math.sin(a) * rr * 0.56;
                    return `<ellipse cx="${f(ex)}" cy="${f(ey)}" rx="${f(rr * 0.15)}" ry="${f(rr * 0.09)}" transform="rotate(${f(a * 180 / Math.PI + 90)} ${f(ex)} ${f(ey)})"/>`;
                }).join('') + '</g>');
            d += K.T(10, 'paint', `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.3)}" fill="${CC.rim[300]}" ${ink}/>` + K.domeH(cx, cy, rr * 0.3, 2) +
                [0, 1, 2, 3].map(k => { const a = k * Math.PI / 2 + 0.8; return `<circle cx="${f(cx + Math.cos(a) * rr * 0.17)}" cy="${f(cy + Math.sin(a) * rr * 0.17)}" r="7" fill="${CC.rim[700]}"/>`; }).join(''));
            if (i === 0) {
                // Колпак съехал набок и треснул от края к центру.
                const hc = `<circle cx="${f(cx)}" cy="${cy}" r="${rr + 10}" fill="${CC.alloy[500]}" ${ink}/>` + K.domeH(cx, cy, rr + 10, 4) +
                    `<g class="nh">` + [0, 1, 2, 3, 4, 5, 6, 7].map(k => {
                        const a = k * Math.PI / 4;
                        return `<path d="M${f(cx + Math.cos(a) * rr * 0.34)} ${f(cy + Math.sin(a) * rr * 0.34)} L${f(cx + Math.cos(a) * rr * 0.86)} ${f(cy + Math.sin(a) * rr * 0.86)}" stroke="${CC.rim[500]}" stroke-width="${U * 1.6}" stroke-linecap="round"/>`;
                    }).join('') +
                    `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr + 2)}" fill="none" stroke="${CC.alloy[300]}" stroke-width="${U * 1.4}"/>` +
                    `<path d="M${f(cx + rr * 0.3)} ${f(cy - rr * 1.02)} l${f(rr * 0.12)} ${f(rr * 0.3)} l-${f(rr * 0.1)} ${f(rr * 0.22)} l${f(rr * 0.08)} ${f(rr * 0.2)}" fill="none" stroke="${P.ink}" stroke-width="${line('detail')}"/></g>` +
                    `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.26)}" fill="${CC.alloy[300]}" ${ink}/>`;
                d += `<g transform="rotate(-10 ${f(cx)} ${cy}) translate(5 4)">` + K.T(11, 'plastic', hc) + '</g>';
            } else {
                // Ржавые потёки от гаек.
                d += `<g class="nh" fill="${CC.rust[500]}" opacity="0.8">` +
                    `<path d="M${f(cx - rr * 0.2)} ${f(cy + rr * 0.1)} q-${f(rr * 0.1)} ${f(rr * 0.4)} ${f(rr * 0.04)} ${f(rr * 0.62)} q${f(rr * 0.1)} -${f(rr * 0.2)} ${f(rr * 0.06)} -${f(rr * 0.62)} Z"/>` +
                    `<path d="M${f(cx + rr * 0.22)} ${f(cy + rr * 0.12)} q0 ${f(rr * 0.3)} ${f(rr * 0.1)} ${f(rr * 0.46)} q${f(rr * 0.04)} -${f(rr * 0.24)} -${f(rr * 0.02)} -${f(rr * 0.46)} Z"/></g>`;
            }
        } else if (c.wheel === 'alloy' || c.wheel === 'sport') {
            // Литьё: за спицами тёмный тормозной диск, спицы — клиньями,
            // шире у обода (линией они выходят проволокой).
            const sport = c.wheel === 'sport', n = sport ? 10 : 5;
            let back = `<circle cx="${f(cx)}" cy="${cy}" r="${rr}" fill="${CC.rim[700]}" ${ink}/>` +
                `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.66)}" fill="${CC.rim[500]}"/>`;
            if (sport) back += `<path d="${arc(rr * 0.56, -0.2, 0.9)}" fill="none" stroke="${CC.lamp[500]}" stroke-width="${f(rr * 0.24)}" stroke-linecap="round"/>`;
            d += K.T(8, 'alu', back);
            let sp = '';
            for (let k = 0; k < n; k++) {
                const a = (k / n) * Math.PI * 2 - Math.PI / 2;
                const w0 = sport ? 0.05 : 0.11, w1 = sport ? 0.07 : 0.3, r0 = rr * 0.22, r1 = rr * 0.9;
                const pt = (R, da) => [cx + Math.cos(a + da) * R, cy + Math.sin(a + da) * R];
                const q = [pt(r0, -w0 * 2), pt(r1, -w1 / 2), pt(r1, w1 / 2), pt(r0, w0 * 2)];
                sp += `<path d="M${q.map(p => f(p[0]) + ' ' + f(p[1])).join('L')}Z" fill="${CC.alloy[500]}"/>`;
                // Блик по ребру спицы, со стороны света.
                const e0 = pt(r0 + 6, -w0 * 2 + 0.02), e1 = pt(r1 - 6, -w1 / 2 + 0.03);
                sp += `<path class="nh" d="M${f(e0[0])} ${f(e0[1])} L${f(e1[0])} ${f(e1[1])}" stroke="${CC.alloy[300]}" stroke-width="${U * (sport ? 0.8 : 1.4)}"/>`;
            }
            d += K.T(10, 'alu', sp + `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.95)}" fill="none" stroke="${CC.alloy[300]}" stroke-width="${f(rr * 0.1)}"/>` +
                `<circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.24)}" fill="${CC.alloy[300]}" ${ink}/>` + K.domeH(cx, cy, rr * 0.24, 3));
        } else {
            // Хромовая тарелка лимузина с турбинными рёбрами.
            d += K.T(9, G.chromeMat, `<circle cx="${f(cx)}" cy="${cy}" r="${rr}" fill="${CC.chrome}" ${ink}/>` + K.domeH(cx, cy, rr, 5) +
                `<g class="nh">` + Array.from({ length: 16 }, (_, k) => {
                    const a = k * Math.PI / 8;
                    return `<path d="M${f(cx + Math.cos(a) * rr * 0.36)} ${f(cy + Math.sin(a) * rr * 0.36)} Q${f(cx + Math.cos(a + 0.25) * rr * 0.7)} ${f(cy + Math.sin(a + 0.25) * rr * 0.7)} ${f(cx + Math.cos(a + 0.3) * rr * 0.9)} ${f(cy + Math.sin(a + 0.3) * rr * 0.9)}" fill="none" stroke="${CC.alloy[500]}" stroke-width="${U}"/>`;
                }).join('') + `</g><circle cx="${f(cx)}" cy="${cy}" r="${f(rr * 0.3)}" fill="${CC.chrome}" ${ink}/>`);
        }
        return s + d;
    },

    // ---------- ВЕРХ: ВЫГОРЕВШИЙ ЛАК, БЛИК ----------
    // Рисуется внутри полосы верха (её вырезка — у вызова).
    carTopWear(G, top) {
        const { CC, f, l, c, pr } = G;
        const roofY = Math.min(...c.prof.map(p => p[1]));
        if (l === 0) {
            // Крыша и капот корыта выгорели пятнами: лак сошёл, краска мелом.
            const spot = (x, y, d, rx, ry, op) => { const q = pr(x, y, d); return `<ellipse cx="${f(q[0])}" cy="${f(q[1])}" rx="${rx}" ry="${ry}" fill="${CC.primer[300]}" opacity="${op}"/>`; };
            return `<g class="nh">` + spot(150, roofY, 380, 260, 24, 0.55) + spot(520, roofY, 520, 170, 16, 0.45) +
                spot(-60, roofY, 640, 120, 12, 0.35) + spot(-760, -540, 420, 190, 30, 0.4) + spot(-560, -566, 700, 90, 14, 0.35) + '</g>';
        }
        // Лак: длинный блик вдоль крыши и капота.
        const r0 = pr(-200, roofY, c.W * 0.35), r1 = pr(300, roofY, c.W * 0.35);
        const hood = c.prof.find(p => p[3] === 'p');
        const h0 = pr(hood[0] + 200, hood[1] - 30, c.W * 0.4);
        return `<g class="nh" fill="${CC.glassHi}">` +
            `<ellipse cx="${f((r0[0] + r1[0]) / 2)}" cy="${f(r0[1] - 6)}" rx="${f((r1[0] - r0[0]) / 2 + 80)}" ry="12" opacity="${c.limo ? 0.35 : 0.5}"/>` +
            `<ellipse cx="${f(h0[0] + 160)}" cy="${f(h0[1])}" rx="220" ry="14" opacity="0.35"/></g>`;
    },

    // ---------- ДЕТАЛИ БОКА ----------
    carSideExtras(G) {
        const { K, CC, f, l, c, D, U, X, clipped } = G;
        let s = '';
        if (c.molding) {
            // Чёрный молдинг по борту — примета дешёвой машины; на двери
            // уехал вместе с ней.
            const [m0, m1] = c.molding;
            const piece = (x0, x1) => x1 > x0 ? `<rect x="${f(X(x0))}" y="${m0}" width="${f(x1 - x0)}" height="${m1 - m0}" rx="${(m1 - m0) / 2}" fill="${CC.trim[500]}"/>` +
                `<path class="nh" d="M${f(X(x0) + 14)} ${m0 + 6} h${f(x1 - x0 - 28)}" stroke="${CC.trim[300]}" stroke-width="${U}" stroke-linecap="round"/>` : '';
            const hf = Math.sqrt(Math.max(0, c.arch * c.arch - (m1 + c.r) * (m1 + c.r))) + 30;
            s += K.T(19, 'plastic', piece(c.xf + hf, D.x0 - 14) + piece(D.x1 + 14, c.xr - hf));
        }
        if (c.chrome) {
            // Хромовая нитка по поясу — от основания лобового до кормы.
            const xs = c.prof.filter(p => p[3] === 'g').map(p => p[0]);
            const x0 = xs[0] + 60, x1 = c.wins.length ? Math.max(...c.wins.flat().map(p => p[0])) + 40 : 0;
            s += K.T(16, G.chromeMat, clipped(`<rect x="${f(X(x0))}" y="${c.belt + 6}" width="${f(Math.max(x1, D.x1) - x0)}" height="16" rx="8" fill="${CC.chrome}"/>`));
            if (c.limo) s += K.T(14, G.chromeMat, `<rect x="${f(X(c.xf + c.arch + 30))}" y="${c.clear - 54}" width="${c.xr - c.xf - c.arch * 2 - 60}" height="26" rx="13" fill="${CC.chrome}"/>`);
        }
        if (c.intake) {
            // Воздухозаборник за дверью и чёрный порог-юбка.
            const p = c.intake.map(q => [X(q[0]), q[1]]);
            s += K.T(7, 'plastic', `<path d="M${p.map(q => f(q[0]) + ' ' + f(q[1])).join('L')}Z" fill="${CC.trim[700]}" stroke="${G.body[700]}" stroke-width="${U * 1.6}" stroke-linejoin="round"/>` +
                `<g class="nh" stroke="${CC.trim[300]}" stroke-width="${U}">` + [0.3, 0.55, 0.8].map(t => {
                    const a = [p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1] + (p[1][1] - p[0][1]) * t + 14];
                    const b = [p[3][0] + (p[2][0] - p[3][0]) * t, p[3][1] + (p[2][1] - p[3][1]) * t - 10];
                    return `<path d="M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}"/>`;
                }).join('') + '</g>');
            s += K.T(13, 'plastic', `<rect x="${f(X(c.xf + c.arch + 24))}" y="${c.clear - 34}" width="${c.xr - c.xf - c.arch * 2 - 48}" height="40" rx="12" fill="${CC.trim[500]}"/>`);
        }
        return s;
    },

    // ---------- ПРОЁМ ДВЕРИ ----------
    // Тёмная глубина салона, на просвет — окно дальней двери (небо за
    // машиной), сиденье силуэтом, у переднего края — торпедо. Ничего
    // поперёк проёма: всё, что режет его линией, читается трещиной.
    carOpening(G) {
        const { K, C, CC, P, f, l, c, D, U, line, ink, pr, poly } = G;
        const op = poly(D.poly, 0), id = K.gid('co');
        const lux = !!c.limo, W = c.W;
        const ys = D.poly.map(p => p[1]), bot = Math.max(...ys), topY = Math.min(...ys);
        const fx0 = D.x0 - 80, fx1 = D.x1 + 80;
        let s = `<path d="${op}" fill="${CC.inner}"/>`;
        // Дальняя дверь: окно (небо) и обивка под ним.
        s += `<path d="${poly([[fx0, c.belt + 8], [fx0, topY - 60], [fx1, topY - 60], [fx1, c.belt + 8]], W - 160)}" fill="${C.sky[300]}" opacity="${lux ? 0.24 : 0.36}"/>`;
        s += `<path d="${poly([[fx0, bot + 60], [fx0, c.belt + 8], [fx1, c.belt + 8], [fx1, bot + 60]], W - 120)}" fill="${lux ? CC.leather[500] : CC.seat[500]}" opacity="${lux ? 0.75 : 1}"/>`;
        const fb0 = pr(fx0, c.belt + 8, W - 120), fb1 = pr(fx1, c.belt + 8, W - 120);
        s += `<path d="M${f(fb0[0])} ${f(fb0[1])} L${f(fb1[0])} ${f(fb1[1])}" stroke="${lux ? CC.chrome : CC.trim[300]}" stroke-width="16"/>`;
        // Сиденье.
        s += this.carSeat(G);
        // Передняя дверь: торпедо у переднего края проёма.
        if (D.seat === 'front') {
            const dd = W * 0.3;
            s += `<path d="${poly([[D.x0 - 100, -520, 0], [D.x0 + 120, -548, 50], [D.x0 + 190, -628, 30], [D.x0 + 80, -672, 30], [D.x0 - 100, -684, 0]], dd)}" fill="${CC.trim[500]}"/>`;
            const e0 = pr(D.x0 - 100, -680, dd), e1 = pr(D.x0 + 120, -668, dd);
            s += `<path class="nh" d="M${f(e0[0])} ${f(e0[1])} L${f(e1[0])} ${f(e1[1])}" stroke="${CC.trim[300]}" stroke-width="${U * 1.4}" stroke-linecap="round"/>`;
        }
        if (l === 0) {
            // Ёлочка-вонючка на нитке под зеркалом заднего вида.
            const m = pr(D.x0 + 330, topY + 10, W * 0.5), t = pr(D.x0 + 330, -650, W * 0.5);
            s += `<rect x="${f(m[0] - 50)}" y="${f(m[1] - 4)}" width="100" height="34" rx="10" fill="${CC.trim[700]}"/>` +
                `<path d="M${f(m[0])} ${f(m[1] + 30)} V${f(t[1] - 50)}" stroke="${CC.tape}" stroke-width="5"/>` +
                `<path d="M${f(t[0])} ${f(t[1] - 54)} l32 42 h-16 l28 36 h-18 l22 32 h-96 l22 -32 h-18 l28 -36 h-16 Z" fill="${CC.amber[500]}"/>`;
        }
        // Глубина: к краям проёма темнее — салон уходит в тень кузова.
        s += `<path d="${op}" fill="none" stroke="${CC.under}" stroke-width="${U * 9}" opacity="0.45"/>`;
        // Порог: накладка, затёртая ногами.
        const t0 = pr(D.x0, bot - 16, 0), t1 = pr(D.x1, bot - 16, 0);
        s += `<path d="M${f(t0[0])} ${f(t0[1])} L${f(t1[0])} ${f(t1[1])}" stroke="${lux ? CC.chrome : CC.trim[300]}" stroke-width="30"/>`;
        let out = `<defs><clipPath id="${id}"><path d="${op}"/></clipPath></defs>` + K.T(3, 'cloth', `<g clip-path="url(#${id})">${s}</g>`);
        // Уплотнитель по кромке проёма и сам край кузова.
        out += K.T(8, 'rubber', `<path d="${op}" fill="none" stroke="${CC.trim[700]}" stroke-width="${U * 3.4}"/>`);
        out += `<path d="${op}" fill="none" ${ink} stroke-width="${line('structure')}"/>`;
        void P;
        return out;
    },

    // Сиденье в профиль: переднее кресло (подушка, спинка, подголовник на
    // штырях) или задний диван. Без контура: в тёмном проёме его вырезает
    // сам цвет, а линия добавила бы ещё одну черту поперёк.
    carSeat(G) {
        const { CC, f, l, c, D, U, pr, poly } = G;
        const lux = !!c.limo, W = c.W;
        const col = lux ? CC.leather[300] : CC.seat[300], lo = lux ? CC.leather[500] : CC.seat[500];
        const dS = W * 0.34, low = l === 2 ? 70 : 0;
        let s = '';
        if (D.seat === 'front') {
            const sb = D.x1 - 160;
            const pts = [[sb - 450, -306 + low, 40], [sb - 460, -380 + low, 40], [sb - 70, -410 + low, 40], [sb - 50, -600 + low, 60],
                         [sb + 6, -650 + low, 40], [sb + 104, -640 + low, 40], [sb + 92, -420 + low, 40], [sb + 60, -306 + low, 30]];
            // Подголовник на двух штырях (у спорткара — сплошная спинка).
            if (l !== 2) {
                const h0 = pr(sb + 30, -646, dS), h1 = pr(sb + 86, -644, dS);
                s += `<path d="M${f(h0[0])} ${f(h0[1])} v-40 M${f(h1[0])} ${f(h1[1])} v-40" stroke="${CC.trim[300]}" stroke-width="${U * 1.4}"/>`;
                const hr = poly([[sb - 10, -676, 30], [sb, -748, 30], [sb + 150, -742, 30], [sb + 140, -676, 30]], dS);
                s += `<path d="${hr}" fill="${col}"/>` +
                    `<path class="nh" d="${poly([[sb + 4, -740], [sb + 140, -736]], dS, true)}" stroke="${CC.seat[100]}" stroke-width="${U * 1.6}" stroke-linecap="round"/>`;
            }
            s += `<path d="${poly(pts, dS)}" fill="${col}"/>`;
            // Свет по кромке подушки и спинки — сиденье читается формой.
            if (!lux) s += `<path class="nh" d="${poly([[sb - 430, -386 + low], [sb - 80, -412 + low, 40], [sb - 56, -600 + low, 60], [sb + 10, -646 + low]], dS, true)}" fill="none" stroke="${CC.seat[100]}" stroke-width="${U * 1.8}" stroke-linecap="round"/>`;
            // Тень под подушкой и по заднему краю спинки — объём без контура.
            s += `<path d="${poly([[sb - 450, -306 + low, 30], [sb - 456, -340 + low, 30], [sb + 76, -340 + low, 30], [sb + 60, -306 + low, 30]], dS)}" fill="${lo}"/>`;
            s += `<path d="${poly([[sb + 50, -630 + low, 20], [sb + 104, -640 + low, 30], [sb + 92, -420 + low, 30], [sb + 50, -416 + low, 20]], dS)}" fill="${lo}"/>`;
            if (l === 2) {
                // Ковш спорткара: красная строчка по боковине.
                const a = pr(sb - 380, -392 + low, dS - 20), b = pr(sb - 40, -420 + low, dS - 20), e = pr(sb - 20, -640 + low, dS - 20);
                s += `<path d="M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])} L${f(e[0])} ${f(e[1])}" fill="none" stroke="${CC.lamp[500]}" stroke-width="${U * 0.9}" stroke-dasharray="18 12"/>`;
            }
        } else {
            // Задний диван: подушка во всю дверь, спинка у задней стойки.
            const bx = D.x1 - 210;
            const pts = [[D.x0 + 20, -306, 30], [D.x0 + 10, -396, 40], [bx - 40, -424, 40], [bx - 16, -700, 70],
                         [bx + 60, -744, 40], [bx + 170, -730, 40], [bx + 160, -306, 20]];
            s += `<path d="${poly(pts, dS)}" fill="${col}"/>`;
            s += `<path d="${poly([[D.x0 + 20, -306, 30], [D.x0 + 14, -342, 30], [bx + 160, -342, 30], [bx + 160, -306, 30]], dS)}" fill="${lo}"/>`;
            if (lux) {
                // Стёганая кожа лимузина: вертикальные строчки по спинке.
                s += `<g class="nh" stroke="${CC.leather[500]}" stroke-width="${U}">` + [0, 1, 2].map(k => {
                    const a = pr(bx + 10 + k * 46, -680, dS), b = pr(bx + 20 + k * 46, -450, dS);
                    return `<path d="M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}"/>`;
                }).join('') + '</g>';
            }
        }
        return s;
    },

    // ---------- БАМПЕРЫ, ФОНАРИ, ЗЕРКАЛО, РУЧКИ ----------
    carTrim(G) {
        const { K, CC, P, f, l, c, U, line, ink, X, pr, clipped, body } = G;
        let s = '';
        const bmp = (b, front) => {
            const [x0, x1, y0, y1] = b;
            const col = c.bumper === 'trim' ? CC.trim[500] : c.bumper === 'chrome' ? CC.chrome : body[500];
            const hi = c.bumper === 'trim' ? CC.trim[300] : c.bumper === 'chrome' ? CC.chromeHi : body[300];
            const mat = c.bumper === 'trim' ? 'plastic' : c.bumper === 'chrome' ? G.chromeMat : G.paint;
            let g = clipped(`<rect x="${f(X(x0))}" y="${y0}" width="${x1 - x0}" height="${y1 - y0 + 10}" rx="30" fill="${col}"/>` +
                `<rect class="nh" x="${f(X(x0))}" y="${y0}" width="${x1 - x0}" height="24" fill="${hi}" opacity="0.6"/>` +
                K.cylH(X(x0), y0, x1 - x0, y1 - y0, 14, 4, { vertical: false, rx: 30 }));
            if (c.bumper === 'trim') {
                // Ребро-отбойник посередине — дешёвый пластик всегда в рёбрах.
                g += clipped(`<rect class="nh" x="${f(X(x0))}" y="${f((y0 + y1) / 2 - 6)}" width="${x1 - x0}" height="12" fill="${CC.trim[700]}"/>`);
            } else {
                // Нижняя губа — чёрный пластик.
                g += clipped(`<rect x="${f(X(x0))}" y="${y1 - 44}" width="${x1 - x0}" height="54" fill="${CC.trim[700]}"/>`);
            }
            // Щель бампера и кузова — по верху и по внутреннему торцу.
            g += `<path class="pit" d="M${f(X(front ? x1 : x0))} ${y1 - 8} V${y0} H${f(X(front ? x0 - 20 : x1 + 20))}" stroke="${c.bumper === 'trim' ? CC.trim[700] : body[700]}" stroke-width="${line('detail')}" fill="none"/>`;
            return K.T(14, mat, g);
        };
        s += bmp(c.front, true) + bmp(c.rear, false);

        // Фары и фонари: стекло, светятся сами (ореол — в кадре).
        const H = c.head, T = c.tail;
        let lamp = '';
        if (l === 0) {
            // Дешёвая прямоугольная фара в чёрной рамке, стекло пожелтело
            // и треснуло.
            lamp += `<rect x="${f(X(H[0]) - 10)}" y="${H[1] - 10}" width="${H[2] + 20}" height="${H[3] + 20}" rx="10" fill="${CC.trim[500]}" ${ink} stroke-width="${line('structure')}"/>` +
                `<rect x="${f(X(H[0]))}" y="${H[1]}" width="${H[2]}" height="${H[3]}" rx="6" fill="${CC.head[500]}"/>` +
                `<rect class="nh" x="${f(X(H[0]))}" y="${H[1]}" width="${H[2]}" height="${H[3]}" rx="6" fill="${CC.amber[300]}" opacity="0.45"/>` +
                `<g class="nh" stroke="${CC.head[300]}" stroke-width="${U * 0.8}">` + [0.25, 0.5, 0.75].map(t => `<path d="M${f(X(H[0]) + 8)} ${f(H[1] + H[3] * t)} h${H[2] - 16}"/>`).join('') + '</g>' +
                `<path class="nh" d="M${f(X(H[0]) + H[2] * 0.3)} ${H[1]} l${f(H[2] * 0.25)} ${f(H[3] * 0.35)} l-${f(H[2] * 0.15)} ${f(H[3] * 0.3)} l${f(H[2] * 0.3)} ${f(H[3] * 0.35)}" fill="none" stroke="${P.ink}" stroke-width="${line('hairline')}"/>`;
        } else {
            lamp += `<rect x="${f(X(H[0]))}" y="${H[1]}" width="${H[2]}" height="${H[3]}" rx="${f(Math.min(H[2], H[3]) * 0.4)}" fill="${CC.head[500]}" ${ink} stroke-width="${line('structure')}"/>` +
                `<rect class="nh" x="${f(X(H[0]) + 8)}" y="${H[1] + 8}" width="${H[2] - 16}" height="${f(H[3] * 0.36)}" rx="8" fill="${CC.head[300]}" opacity="0.95"/>`;
        }
        lamp += K.cylH(X(H[0]), H[1], H[2], H[3], 15, 3, { rx: 10 });
        lamp += `<rect x="${f(X(T[0]))}" y="${T[1]}" width="${T[2]}" height="${T[3]}" rx="10" fill="${CC.lamp[500]}" ${ink} stroke-width="${line('structure')}"/>` +
            `<rect x="${f(X(T[0]))}" y="${T[1]}" width="${T[2]}" height="${Math.round(T[3] * 0.24)}" rx="8" fill="${CC.amber[500]}"/>` +
            `<g class="nh" stroke="${CC.lamp[300]}" stroke-width="${U * 0.8}" opacity="0.85">` + [0.45, 0.62, 0.79].map(t => `<path d="M${f(X(T[0]) + 6)} ${f(T[1] + T[3] * t)} h${T[2] - 12}"/>`).join('') + '</g>' +
            K.cylH(X(T[0]), T[1], T[2], T[3], 15, 3, { rx: 10 }) +
            `<rect x="${f(X(c.amberF[0]) - 22)}" y="${c.amberF[1] - 16}" width="44" height="32" rx="8" fill="${CC.amber[500]}" ${ink} stroke-width="${line('detail')}"/>` +
            `<ellipse cx="${f(X(c.amberS[0]))}" cy="${c.amberS[1]}" rx="30" ry="15" fill="${CC.amber[500]}" ${ink} stroke-width="${line('detail')}"/>`;
        s += K.T(17, 'lens', lamp);

        // Зеркало на кузове (на открытой двери — у двери) и ручки.
        if (Array.isArray(c.mirror)) {
            const [mx, my] = c.mirror;
            const mc = c.chrome ? CC.chrome : body[500];
            s += K.T(21, c.chrome ? G.chromeMat : G.paint, `<path d="M${f(X(mx))} ${my + 30} l30 -40 h40 l-10 30 Z" fill="${CC.trim[500]}"/>` +
                `<path d="M${f(X(mx) - 40)} ${my - 20} q0 -64 80 -66 q86 2 84 56 q-2 46 -70 48 q-60 0 -94 -38 Z" fill="${mc}" ${ink} stroke-width="${line('structure')}"/>` +
                `<path class="nh" d="M${f(X(mx) - 14)} ${my - 54} q40 -26 100 -10" fill="none" stroke="${P.dressing.ivory[300]}" stroke-width="${U * 1.2}" stroke-linecap="round" opacity="0.6"/>` + K.domeH(X(mx) + 42, my - 30, 70, 4));
        }
        s += K.T(19, c.chrome ? G.chromeMat : 'plastic', (c.handle || []).map(([hx, hy]) =>
            `<rect x="${f(X(hx) - 60)}" y="${hy - 8}" width="120" height="34" rx="14" fill="${CC.trim[700]}"/>` +
            `<rect x="${f(X(hx) - 56)}" y="${hy - 14}" width="112" height="26" rx="12" fill="${c.chrome ? CC.chrome : CC.trim[500]}" ${ink} stroke-width="${line('detail')}"/>`).join(''));

        if (l === 0) {
            // Антенна у лобового, согнута.
            const a0 = pr(-40, Math.min(...c.prof.map(p => p[1])) + 4, 180);
            s += K.T(16, 'paint', `<path d="M${f(a0[0])} ${f(a0[1])} l50 -230 l80 -60" fill="none" stroke="${CC.trim[700]}" stroke-width="9" stroke-linecap="round"/>` +
                `<circle cx="${f(a0[0])}" cy="${f(a0[1])}" r="12" fill="${CC.trim[500]}"/>`);
        }
        if (c.spoiler) {
            const x0 = X(c.rear[0] - 30), x1 = X(c.rear[1] - 20), y = c.prof[8][1];
            s += K.T(18, G.paint, `<path d="M${f(x0 + 90)} ${y - 4} l-6 -70 h28 l14 70 Z" fill="${body[700]}" ${ink} stroke-width="${line('detail')}"/>` +
                `<path d="M${f(x0)} ${y - 96} Q${f((x0 + x1) / 2)} ${y - 122} ${f(x1)} ${y - 112} L${f(x1 + 6)} ${y - 74} L${f(x0)} ${y - 66} Z" fill="${body[500]}" ${ink} stroke-width="${line('structure')}"/>` +
                `<path class="nh" d="M${f(x0 + 20)} ${y - 92} Q${f((x0 + x1) / 2)} ${y - 114} ${f(x1 - 10)} ${y - 106}" fill="none" stroke="${body[300]}" stroke-width="${U * 1.4}"/>` +
                K.cylH(x0, y - 120, x1 - x0, 54, 18, 3, { vertical: false }));
        }
        if (c.limo) {
            // Фигурка на капоте — хром.
            const h0 = pr(c.prof[4][0] + 60, c.prof[4][1] - 6, 520);
            s += K.T(18, G.chromeMat, `<path d="M${f(h0[0])} ${f(h0[1])} l22 -76 l44 -18 l-28 34 l10 60 Z" fill="${CC.chrome}" ${ink} stroke-width="${line('detail')}"/>`);
        }
        return s;
    },

    // ---------- ИЗНОС КОРЫТА ----------
    // Ржавчина по кромкам арок и по порогу, шпаклёвка на заднем крыле,
    // скотч на бампере, ржавая гнутая выхлопная. Всё внутри силуэта.
    carWear(G) {
        const { K, CC, P, f, c, D, U, X, clipped } = G;
        const wy = -c.r;
        void U;
        const lip = (xc, a0, a1, R) => `M${f(X(xc) + Math.cos(a0) * R)} ${f(wy + Math.sin(a0) * R)} A${R} ${R} 0 0 1 ${f(X(xc) + Math.cos(a1) * R)} ${f(wy + Math.sin(a1) * R)}`;
        let s = '';
        // Ржавчина — неровными пятнами вдоль кромки: рыжий ореол, бурое
        // пятно, тёмная сердцевина. Пунктир и ровная полоса читались
        // строчкой шва, а не ржавчиной (снимок 18.12).
        let seed = 7;
        const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        const blob = (cx, cy, rx, ry) => {
            const n = 9, pts = [];
            for (let k = 0; k < n; k++) {
                const a = k / n * Math.PI * 2, m = 0.7 + rnd() * 0.5;
                pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m, Math.min(rx, ry) * 0.5]);
            }
            return this.carPath(pts);
        };
        const spots = [];
        const along = (xc, a0, a1, n, R, size) => {
            for (let k = 0; k < n; k++) {
                const a = a0 + (a1 - a0) * (k + rnd() * 0.6) / n, rr = R + (rnd() - 0.4) * 22;
                spots.push([X(xc) + Math.cos(a) * rr, wy + Math.sin(a) * rr, size * (0.6 + rnd() * 0.6)]);
            }
        };
        // Пятна внахлёст: сливаются в рваную полосу по кромке арки, а
        // поодиночке читались камешками.
        along(c.xr, -3.05, -1.05, 16, c.arch + 18, 34);
        along(c.xf, -1.35, -0.45, 6, c.arch + 16, 24);
        for (let k = 0; k < 7; k++) spots.push([X(D.x1 + 40 + k * 26 + rnd() * 14), c.clear - 6 - rnd() * 14, 22 + rnd() * 12]);
        for (let k = 0; k < 3; k++) spots.push([X(c.xf + c.arch + 40 + k * 30), c.clear - 6, 18 + rnd() * 8]);
        let halo = '', rust = '', core = '';
        spots.forEach(([x, y, r]) => {
            halo += `<path d="${blob(x, y, r * 1.35, r * 1.1)}"/>`;
            rust += `<path d="${blob(x, y, r, r * 0.8)}"/>`;
            if (r > 30) core += `<path d="${blob(x + r * 0.1, y + r * 0.1, r * 0.5, r * 0.4)}"/>`;
        });
        s += clipped(`<g class="nh"><g fill="${CC.rust[300]}" opacity="0.55">${halo}</g><g fill="${CC.rust[500]}">${rust}</g><g fill="${CC.rust[700]}">${core}</g></g>`);
        // Шпаклёвка на заднем крыле: серое пятно с зашкуренным краем.
        const px = X(c.xr - 80), py = -446;
        const patch = (sc) => this.carPath([[-110, -10], [-80, -52], [-10, -60], [60, -48], [104, -14], [96, 30], [30, 52], [-60, 44], [-104, 22]]
            .map(([x, y]) => [px + x * sc, py + y * sc, 30 * sc]));
        s += K.T(17.5, 'paint', `<path d="${patch(1.14)}" fill="${CC.primer[300]}" opacity="0.55"/>` +
            `<path d="${patch(1)}" fill="${CC.primer[500]}"/>` +
            `<path class="nh" d="M${f(px - 60)} ${py - 30} q50 -14 110 6" fill="none" stroke="${CC.primer[300]}" stroke-width="${U * 1.2}" opacity="0.7"/>`);
        // Скотч держит задний бампер: лента через щель бампер/кузов, по
        // кромке не вылезает за силуэт.
        const tx = X(c.rear[0] + 90), ty = c.rear[2];
        s += K.T(15, 'plastic', clipped(`<g transform="rotate(-70 ${f(tx)} ${ty})"><rect x="${f(tx - 90)}" y="${ty - 21}" width="180" height="42" rx="3" fill="${CC.tape}" stroke="${CC.tapeLo}" stroke-width="3"/>` +
            `<path class="nh" d="M${f(tx - 70)} ${ty - 6} h50 M${f(tx + 10)} ${ty + 8} h46" stroke="${CC.tapeLo}" stroke-width="4"/></g>`));
        // Выхлопная: ржавая, гнутая, торчит из-под бампера.
        const ex = X(c.rear[0] + 40);
        s += K.T(5, 'paint', `<path d="M${f(ex)} ${c.clear + 30} q60 6 100 40" fill="none" stroke="${CC.rust[700]}" stroke-width="40" stroke-linecap="round"/>` +
            `<path class="nh" d="M${f(ex + 10)} ${c.clear + 20} q50 6 84 32" fill="none" stroke="${CC.rust[300]}" stroke-width="${U}" stroke-linecap="round"/>` +
            `<ellipse cx="${f(ex + 102)}" cy="${c.clear + 72}" rx="16" ry="20" fill="${CC.under}" transform="rotate(-30 ${f(ex + 102)} ${c.clear + 72})"/>`);
        void P;
        return s;
    },

    // ---------- ОТКРЫТАЯ ДВЕРЬ ----------
    // Тот же многоугольник, что и проём (door.poly), повёрнутый на петлях к
    // камере: свободный край ближе — ниже и крупнее. Видна наружная сторона
    // двери: она смотрит на камеру, пока дверь открыта меньше чем на прямой
    // угол. Толщина — та же дверь на внутренней обшивке, позади: она
    // выглядывает каймой по краям, обращённым к камере.
    carDoor(G) {
        const { K, CC, P, f, l, c, D, body, U, line, ink, sx } = G;
        const th = this.CAR_DOOR * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th);
        const dp = (x, y, t) => { const u = x - D.x0, tt = t || 0; return this.carPr(D.x0 + u * cs + tt * sn + sx, y, -u * sn + tt * cs); };
        const dpoly = (pts, t) => this.carPath(pts.map(p => { const q = dp(p[0], p[1], t); return [q[0], q[1], p[2] || 0]; }));
        const line2 = (a, b) => `M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}`;
        const mat = G.paint;
        const od = dpoly(D.poly, 0), id = K.gid('cd');
        const xs = D.poly.map(p => p[0]), ys = D.poly.map(p => p[1]);
        const xL = Math.min(...xs) - 40, xR = Math.max(...xs) + 40, bot = Math.max(...ys);
        const band = (y0, y1) => G.quad(dp(xL, y0), dp(xR, y0), dp(xR, y1), dp(xL, y1));
        let s = '';
        // Толщина двери.
        s += K.T(16, mat, `<path d="${dpoly(D.poly, 64)}" fill="${body[700]}" ${ink} stroke-width="${line('structure')}"/>`);

        // Наружная сторона: те же тона, что у бока.
        let face = `<path d="${band(-1200, c.crease)}" fill="${body[300]}" opacity="0.45"/>` +
            `<path d="${band(c.rocker, 20)}" fill="${body[700]}" opacity="0.7"/>` +
            `<path d="${band(c.rocker - 26, c.rocker)}" fill="${body[700]}" opacity="0.3"/>` +
            `<g class="nh" fill="none"><path d="${line2(dp(xL, c.crease), dp(xR, c.crease))}" stroke="${body[300]}" stroke-width="${U * 1.6}" opacity="0.85"/>` +
            `<path d="${line2(dp(xL, c.crease + U * 1.8), dp(xR, c.crease + U * 1.8))}" stroke="${body[700]}" stroke-width="${U}" opacity="0.35"/></g>`;
        // Профиль высот: плечо выпуклое (по рамке, а не по точному
        // ракурсу — разница на свету не видна).
        const b0 = dp(xL, c.belt - 120), b1 = dp(xR, bot + 20);
        const bx0 = Math.min(b0[0], b1[0]), bw = Math.abs(b1[0] - b0[0]), hT = Math.min(b0[1], dp(xR, c.belt - 120)[1]), hB = Math.max(b1[1], dp(xL, bot + 20)[1]);
        face += this.carProfH(bx0, hT, bw, hB - hT, 18, [[0, 0], [0.45, 4], [0.55, 6], [0.85, 3], [1, -2]]);
        if (c.molding) {
            const [m0, m1] = c.molding;
            const xm = D.x0 + (D.x1 - D.x0) * 0.55;
            // Кусок молдинга отвалился — остался след клея.
            face += `<path d="${G.quad(dp(D.x0 + 10, m0), dp(xm - 40, m0), dp(xm - 40, m1), dp(D.x0 + 10, m1))}" fill="${CC.trim[500]}"/>` +
                `<path d="${G.quad(dp(xm + 70, m0), dp(D.x1 - 10, m0), dp(D.x1 - 10, m1), dp(xm + 70, m1))}" fill="${CC.trim[500]}"/>` +
                `<path class="nh" d="${line2(dp(xm - 30, (m0 + m1) / 2), dp(xm + 60, (m0 + m1) / 2))}" stroke="${CC.primer[300]}" stroke-width="${U * 1.4}" stroke-dasharray="14 10" opacity="0.8"/>`;
        }
        if (c.chrome) face += `<path d="${line2(dp(D.x0 + 10, c.belt + 14), dp(D.x1 - 10, c.belt + 14))}" stroke="${CC.chrome}" stroke-width="16"/>`;
        // Ручка — у свободного края.
        const hx = D.x1 - (l === 0 ? 150 : 130), hy = c.crease + 50;
        face += `<path d="${G.quad(dp(hx - 60, hy - 14), dp(hx + 60, hy - 14), dp(hx + 60, hy + 18), dp(hx - 60, hy + 18))}" fill="${c.chrome ? CC.chrome : CC.trim[500]}" stroke="${P.ink}" stroke-width="${line('detail')}" stroke-linejoin="round"/>`;
        if (l === 0) {
            // Ржавчина по низу двери.
            const r = [[D.x0 + 180, bot], [D.x0 + 220, bot - 46], [D.x0 + 330, bot - 30], [D.x0 + 400, bot - 70], [D.x0 + 470, bot - 24], [D.x0 + 560, bot - 40], [D.x0 + 620, bot]]
                .map(([x, y]) => dp(x, y));
            face += `<path class="nh" d="M${r.map(q => f(q[0]) + ' ' + f(q[1])).join('L')}Z" fill="${CC.rust[500]}" opacity="0.9"/>`;
        }
        s += `<defs><clipPath id="${id}"><path d="${od}"/></clipPath></defs>` +
            K.T(18, mat, `<path d="${od}" fill="${body[500]}"/><g clip-path="url(#${id})">${face}</g>`);

        // Стекло двери: на просвет видно кузов за ним.
        const wd = dpoly(D.win, 0);
        const wx = D.win.map(p => p[0]), wy = D.win.map(p => p[1]);
        const gx0 = Math.min(...wx), gx1 = Math.max(...wx), gy0 = Math.min(...wy), gy1 = Math.max(...wy);
        const gw = gx1 - gx0;
        const streak = (a, b) => G.quad(dp(gx0 + gw * a, gy0), dp(gx0 + gw * b, gy0), dp(gx0 + gw * (b - 0.24), gy1), dp(gx0 + gw * (a - 0.24), gy1));
        const gid = K.gid('cdw');
        s += K.T(16, 'glass', `<defs><clipPath id="${gid}"><path d="${wd}"/></clipPath></defs>` +
            `<path d="${wd}" fill="${CC.glass}" opacity="0.66"/>` +
            `<g class="nh" fill="${CC.glassHi}" clip-path="url(#${gid})"><path d="${streak(0.4, 0.62)}" opacity="0.22"/><path d="${streak(0.7, 0.76)}" opacity="0.18"/></g>` +
            (c.chrome ? `<path d="${wd}" fill="none" stroke="${CC.chrome}" stroke-width="${U * 3.6}"/>` : '') +
            `<path d="${wd}" fill="none" stroke="${CC.trim[700]}" stroke-width="${U * 2.2}"/>`);
        // Контур — на высоте двери: снаружи от неё он канавкой рисовал бы
        // тёмное кольцо света вокруг двери.
        s += K.T(18, mat, `<path d="${od}" fill="none" ${ink} stroke-width="${line('contour')}"/>`);

        // Зеркало на двери — у переднего угла стекла, торчит наружу.
        if (c.mirror === 'door') {
            const mx = D.win[0][0] + 50, my = c.belt - 10;
            const a = dp(mx, my), b = dp(mx + 20, my - 40, -110), m = dp(mx + 40, my - 70, -170);
            const mc = l === 0 ? CC.trim[500] : body[500];
            s += K.T(20, l === 0 ? 'plastic' : mat,
                `<path d="M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}" stroke="${CC.trim[700]}" stroke-width="34" stroke-linecap="round"/>` +
                `<path d="M${f(m[0] - 86)} ${f(m[1] + 20)} q-4 -66 70 -72 q80 -2 92 54 q4 44 -62 52 q-62 4 -100 -34 Z" fill="${mc}" ${ink} stroke-width="${line('structure')}"/>` +
                `<path class="nh" d="M${f(m[0] - 60)} ${f(m[1] - 22)} q40 -28 96 -16" fill="none" stroke="${l === 0 ? CC.trim[300] : body[300]}" stroke-width="${U * 1.4}" stroke-linecap="round"/>` +
                K.domeH(m[0], m[1] - 10, 70, 4) +
                (l === 0 ? `<rect x="${f(m[0] - 100)}" y="${f(m[1] - 14)}" width="190" height="34" rx="3" fill="${CC.tape}" stroke="${CC.tapeLo}" stroke-width="3" transform="rotate(-10 ${f(m[0])} ${f(m[1])})"/>` : ''));
        }
        return s;
    },

    // ---------- ФЛАЖКИ НА КРЫЛЬЯХ ----------
    // Примета «президентской» машины — флажки на передних крыльях: их
    // узнают издалека, раньше, чем цвет отделки. Два: ближний и дальний
    // (дальний торчит над капотом). Полотнище — цвет греха, звезда — золото
    // отделки; держится на флагштоке того же металла, что хром машины.
    carFlags(G) {
        const { K, CC, P, f, c, U, line, ink, pr } = G;
        const F = CC.flag, x0 = c.prof[4][0] + 300;
        // высота капота в точке флагштока — по верхнему контуру
        const a = c.prof[4], b = c.prof[5], t = (x0 - a[0]) / (b[0] - a[0]);
        const yb = a[1] + (b[1] - a[1]) * t, H = 420, fw = 290, fh = 170;
        const one = (d) => {
            const q = (x, y) => { const p = pr(x, y, d); return f(p[0]) + ' ' + f(p[1]); };
            const yt = yb - H;
            // Полотнище чуть в волну: стоящую машину обдувает, и плоский
            // прямоугольник читался табличкой, а не тканью.
            const cloth = `M${q(x0, yt)} Q${q(x0 + fw * 0.5, yt - 26)} ${q(x0 + fw, yt + 14)}` +
                ` L${q(x0 + fw, yt + fh + 14)} Q${q(x0 + fw * 0.5, yt + fh - 26)} ${q(x0, yt + fh)} Z`;
            // звезда — по масштабу глубины: дальний флажок мельче
            const sc = pr(x0 + fw * 0.48, yt + fh * 0.5, d), sr = 44 * this.CAR_BAKE / (this.CAR_BAKE + d * this.CAR_DU);
            const top = pr(x0, yt - 34, d);
            let star = '';
            for (let i = 0; i < 10; i++) {
                const ang = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? sr * 0.42 : sr;
                star += (i ? 'L' : 'M') + f(sc[0] + Math.cos(ang) * rr) + ' ' + f(sc[1] + Math.sin(ang) * rr);
            }
            return K.T(22, G.chromeMat, `<path d="M${q(x0, yb)} L${q(x0, yt - 30)}" stroke="${P.ink}" stroke-width="${f(U * 4.4)}" stroke-linecap="round"/>` +
                    `<path d="M${q(x0, yb)} L${q(x0, yt - 30)}" stroke="${CC.chrome}" stroke-width="${f(U * 2.4)}" stroke-linecap="round"/>` +
                    `<circle cx="${f(top[0])}" cy="${f(top[1])}" r="${f(U * 3.4)}" fill="${CC.chrome}" ${ink} stroke-width="${line('detail')}"/>`) +
                K.T(24, 'cloth', `<path d="${cloth}" fill="${F[500]}" ${ink} stroke-width="${line('structure')}"/>` +
                    `<path class="nh" d="M${q(x0 + fw * 0.15, yt + fh * 0.2)} Q${q(x0 + fw * 0.55, yt - 4)} ${q(x0 + fw * 0.95, yt + 30)}" fill="none" stroke="${F[300]}" stroke-width="${f(U * 2)}" stroke-linecap="round" opacity="0.8"/>` +
                    `<path class="nh" d="M${q(x0 + fw * 0.1, yt + fh * 0.92)} Q${q(x0 + fw * 0.55, yt + fh - 30)} ${q(x0 + fw * 0.95, yt + fh + 4)}" fill="none" stroke="${F[700]}" stroke-width="${f(U * 2.4)}" opacity="0.7"/>` +
                    `<path d="${star}Z" fill="${CC.chromeHi}" stroke="${CC.chrome}" stroke-width="${f(U)}" stroke-linejoin="round"/>`);
        };
        return one(c.W - 120) + one(90);
    }
});
