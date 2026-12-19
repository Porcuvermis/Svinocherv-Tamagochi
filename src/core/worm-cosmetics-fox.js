// ================= ЛИСИЙ СЕТ =================
// Продолжение WormCosmetics.ITEMS: основной файл перерос 50 KB, и новый
// комплект живёт своим файлом (docs/structure.md, «продолжения»). Семь
// вещей — по одной в каждое гнездо, вместе они делают из свиночервя лису:
//
//   hat     — лисья меховая шапка
//   eyes    — маскарадная лисья маска
//   mouth   — лисья мордочка: белая муфта на пятачке, чёрный нос, вибриссы
//   ears    — лисьи уши: накладки на свои уши
//   neck    — меховой воротник с белой манишкой
//   coat    — лисья шубка: рыжая, с белой грудкой и меховым подолом
//   tailTip — пушистый лисий хвост с белым кончиком
//
// ---------- ПОЧЕМУ УШИ — НАКЛАДКИ, А НЕ ОБОДОК ----------
// Ободок с ушами на макушке — первое, что просится в «костюм лисы». Но у
// червя свои уши, и большие: с ободком выходило ЧЕТЫРЕ уха. Лисьи уши
// надеваются на свиные и закрывают их целиком (inEar — внутри узла уха,
// чтобы корень уходил за голову вместе с ухом), а на голову идёт шапка.
//
// ---------- МЕХ МАТОВЫЙ ----------
// Урок носка (docs/bench/wear.md, п. 12): ткань узнают по фактуре, а не по
// блику. Мех узнают по КРАЮ — пучками, а не гладкой линией (FOX.fur), и по
// прядям внутри тоном темнее и светлее. Белых бликов нет нигде, кроме
// мокрого носа: нос — кожа, и блестит по-настоящему.

const FOX = {
    n: (v) => v.toFixed(2),
    P: (q) => q[0].toFixed(2) + ',' + q[1].toFixed(2),
    // Пучки разной длины: ровный частокол читался зубцами пилы, а не мехом.
    J: [1, 0.78, 1.16, 0.9, 1.06, 0.84, 1.12, 0.94],

    // ---------- КРАЙ МЕХА ----------
    // Ломаная pts, на каждом отрезке — пучок наружу. side = +1, когда
    // контур обходится по часовой стрелке на экране (наружу — слева от
    // хода), −1 — против. lean — где вершина пучка вдоль отрезка: шерсть
    // лежит по направлению роста, и пучок клонится к кончику, а не торчит
    // перпендикуляром.
    fur(pts, amp, side, lean, k0) {
        const L = lean == null ? 0.62 : lean, P = FOX.P;
        let d = '';
        for (let i = 0; i + 1 < pts.length; i++) {
            const A = pts[i], B = pts[i + 1];
            const dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1;
            const nx = side * dy / len, ny = -side * dx / len;
            const a = amp * FOX.J[(i + (k0 || 0)) % FOX.J.length];
            const T = [A[0] + dx * L + nx * a, A[1] + dy * L + ny * a];
            const c1 = [A[0] + dx * L * 0.4 + nx * a * 0.8, A[1] + dy * L * 0.4 + ny * a * 0.8];
            const c2 = [T[0] + (B[0] - T[0]) * 0.5 + nx * a * 0.1, T[1] + (B[1] - T[1]) * 0.5 + ny * a * 0.1];
            d += ` Q ${P(c1)} ${P(T)} Q ${P(c2)} ${P(B)}`;
        }
        return d;
    },
    // Язык меха: выпуклый подъём и остриё, нависающее над началом
    // следующего языка (dir = +1 — остриё к концу отрезка, −1 — к
    // началу). Пряди ложатся внахлёст, как перья. Это ворс, который ЛЕЖИТ
    // по направлению; `fur` с вершиной над серединой отрезка — это
    // пушистый край без направления. Частые симметричные бугры по краю
    // читаются кудрями, пилой или гофрой пирога — направленные языки нет.
    flick(pts, a0, side, dir, k0) {
        const P = FOX.P;
        let d = '';
        for (let i = 0; i + 1 < pts.length; i++) {
            const A = pts[i], B = pts[i + 1];
            const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1;
            const nx = side * dy / l, ny = -side * dx / l;
            const a = a0 * FOX.J[(i + (k0 || 0)) % FOX.J.length];
            const o = (f, h) => [A[0] + dx * f + nx * a * h, A[1] + dy * f + ny * a * h];
            const di = typeof dir === 'function' ? dir(i) : dir;
            d += di > 0 ? ` Q ${P(o(0.55, 1.15))} ${P(o(1.08, 1))} Q ${P(o(0.98, 0.3))} ${P(B)}`
                        : ` Q ${P(o(0.02, 0.3))} ${P(o(-0.08, 1))} Q ${P(o(0.45, 1.15))} ${P(B)}`;
        }
        return d;
    },
    // Точки кубической кривой, концы включены.
    cubic(p0, p1, p2, p3, steps) {
        const out = [];
        for (let i = 0; i <= steps; i++) {
            const t = i / steps, u = 1 - t;
            out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
                      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
        }
        return out;
    },
    // Пряди: короткие изогнутые штрихи по направлению шерсти (ang — куда
    // она лежит, в градусах экрана; 90 — вниз). Тон темнее основы — мех,
    // светлее — освещённый мех. Прямой блик сюда не годится: он делает
    // мех пластмассовым.
    hairs(pts, a, ang, color, width, opacity) {
        const r = (ang == null ? 90 : ang) * Math.PI / 180, cx = Math.cos(r), cy = Math.sin(r);
        const ox = -cy, oy = cx, n = FOX.n;
        let d = '';
        pts.forEach(q => {
            const x = q[0], y = q[1];
            d += `M ${n(x - cx * a * 0.5)},${n(y - cy * a * 0.5)} Q ${n(x + ox * a * 0.22)},${n(y + oy * a * 0.22)} ${n(x + cx * a * 0.5 + ox * a * 0.08)},${n(y + cy * a * 0.5 + oy * a * 0.08)} `;
        });
        return `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none" opacity="${opacity}"/>`;
    },
    // Решётка точек со сдвигом через ряд — для прядей внутри фигуры.
    grid(x0, y0, x1, y1, step, keep) {
        const out = [];
        let row = 0;
        for (let y = y0; y <= y1; y += step * 0.8, row++) {
            for (let x = x0 + (row % 2 ? step * 0.5 : 0); x <= x1; x += step) {
                if (!keep || keep(x, y)) out.push([x, y]);
            }
        }
        return out;
    }
};

Object.assign(WormCosmetics.ITEMS, {

    // ---------- ШАПКА ----------
    // Вязаная шапка в лисьих цветах: рыжая, с белым узором-«ёлочкой»,
    // отворот резинкой и белый пушистый помпон.
    //
    // ---------- ПОЧЕМУ НЕ МЕХОВАЯ ----------
    // Три меховых захода подряд читались волосами: купол из пучков с белым
    // отворотом — «рыжий кудрявый парик со спортивной лентой из 80-х»
    // (слова игрока), низкий цилиндр с гофрой — формой для пирога, высокий
    // с прядями — стрижкой «площадка». Рыжий мех на голове в этом размере
    // неотличим от рыжих волос, что ему ни рисуй. Шапку без ошибки узнают
    // по ВЯЗКЕ (столбики петель, резинка отворота) и помпону — у причёски
    // их не бывает. Лисье в ней — цвета; ушей нет: уши — своё гнездо, и
    // шапка с ушами при лисьих ушах дала бы четыре.
    'fox-hat': {
        kind: 'rigid', halfW: 0.86,
        draw(g) {
            const C = g.C, r = g.rx, ry = g.ry, P = FOX.P, n = FOX.n;
            const by = g.eye.y - g.eye.r * 1.75 - ry * 0.05;    // низ отворота
            const ch = ry * 0.24, ct = by - ch;                   // высота и верх отворота
            const wc = r * 0.8, wd = wc * 0.95, H = ry * 0.64, top = ct - H;
            const sag = ry * 0.06;
            const arcY = (y0, x, k) => y0 + sag * k * (1 - (x / wc) ** 2);
            // Купол: низ уходит под отворот, поэтому замыкается по нему.
            const dome = `M ${P([-wd, ct + sag])} C ${P([-wd * 1.03, ct - H * 0.62])} ${P([-wd * 0.58, top])} ${P([r * 0.02, top])}
                C ${P([wd * 0.62, top])} ${P([wd * 1.03, ct - H * 0.62])} ${P([wd, ct + sag])} Q 0 ${n(ct + sag * 3)} ${P([-wd, ct + sag])} Z`;
            const hwAt = (y) => wd * Math.sqrt(Math.max(0, 1 - ((ct - y) / H) ** 2));
            // Вязка: столбики «галочек», у боков теснее и к макушке сходятся
            // — так видно, что ткань облегает круглое.
            const row = ry * 0.075, K = 6;
            let knit = '';
            for (let y = ct + sag; y > top + row * 0.8; y -= row) {
                const hw = hwAt(y);
                for (let k = -K; k <= K; k++) {
                    const sn = Math.sin(k / (K + 0.5) * Math.PI / 2), x = hw * sn;
                    const a = hw / K * 0.42 * Math.cos(sn * Math.PI / 2.4), b = row * 0.36;
                    const yy = y + sag * (1 - sn * sn);
                    knit += `M ${n(x - a)} ${n(yy - b)} L ${n(x)} ${n(yy + b)} L ${n(x + a)} ${n(yy - b)} `;
                }
            }
            // Узор — белая полоса с зубцами («ёлочка» скандинавских шапок).
            const z0 = ct - H * 0.32, z1 = ct - H * 0.5, zN = 9;
            const zUp = [], zLo = [];
            for (let i = 0; i <= zN * 2; i++) {
                const x = -wd * 1.05 + 2.1 * wd * i / (zN * 2), up = i % 2 ? H * 0.06 : 0;
                zLo.push([x, arcY(z0, x, 1) + (i % 2 ? 0 : H * 0.05)]);
                zUp.push([x, arcY(z1, x, 1) - up]);
            }
            const zig = 'M ' + zUp.map(P).join(' L ') + ' L ' + zLo.reverse().map(P).join(' L ') + ' Z';
            const clipId = 'fox-knit-' + (FOX.seq = (FOX.seq || 0) + 1);
            // Отворот: резинка — частые продольные рубчики, у боков теснее.
            const cuff = `M ${P([-wc, arcY(ct, -wc, 1)])} Q 0 ${n(ct + sag * 2)} ${P([wc, arcY(ct, wc, 1)])}
                L ${P([wc * 1.01, by])} Q 0 ${n(by + sag * 2)} ${P([-wc * 1.01, by])} Z`;
            let ribs = '';
            for (let k = -10; k <= 10; k++) {
                const x = wc * Math.sin(k / 10.5 * Math.PI / 2);
                ribs += `M ${n(x)} ${n(arcY(ct, x, 1) + ry * 0.02)} L ${n(x * 1.01)} ${n(arcY(by, x, 1) - ry * 0.02)} `;
            }
            // Помпон — белый и пушистый, пучки во все стороны (он круглый,
            // направления ворса у него нет).
            const pc = [r * 0.04, top - ry * 0.1], pr = ry * 0.19, pp = [];
            for (let i = 0; i <= 11; i++) { const t = Math.PI - 2 * Math.PI * i / 11; pp.push([pc[0] + pr * Math.cos(t), pc[1] - pr * Math.sin(t)]); }
            const pom = `M ${P(pp[0])}` + FOX.fur(pp, pr * 0.32, 1, 0.5) + ' Z';
            return `<g transform="rotate(-5)">
                <defs><clipPath id="${clipId}"><path d="${dome}"/></clipPath></defs>
                <path d="${dome}" fill="${C.fox[500]}"/>
                <g clip-path="url(#${clipId})">
                    <path d="${zig}" fill="${C.cream[500]}"/>
                    <ellipse cx="${n(wd * 0.85)}" cy="${n(ct - H * 0.3)}" rx="${n(wd * 0.6)}" ry="${n(H * 1.0)}" fill="${C.fox[700]}" opacity="0.4"/>
                    <ellipse cx="${n(-wd * 0.42)}" cy="${n(top + H * 0.32)}" rx="${n(wd * 0.3)}" ry="${n(H * 0.24)}" fill="${C.fox[300]}" opacity="0.5"/>
                    <path d="${knit}" stroke="${C.fox[900]}" stroke-width="${STROKE.hairline}" fill="none" opacity="0.22" stroke-linejoin="round"/>
                </g>
                <path d="${dome}" fill="none" stroke="${g.ink}" stroke-width="${STROKE.structure}" stroke-linejoin="round"/>
                <path d="${cuff}" fill="${C.fox[700]}"/>
                <path d="M ${P([wc * 0.35, arcY(ct, wc * 0.35, 1)])} L ${P([wc, arcY(ct, wc, 1)])} L ${P([wc * 1.01, by])} L ${P([wc * 0.35, arcY(by, wc * 0.35, 1)])} Z" fill="${C.fox[900]}" opacity="0.18"/>
                <path d="${ribs}" stroke="${C.fox[900]}" stroke-width="${STROKE.detail}" fill="none" opacity="0.35" stroke-linecap="round"/>
                <path d="${cuff}" fill="none" stroke="${g.ink}" stroke-width="${STROKE.structure}" stroke-linejoin="round"/>
                <path d="${pom}" fill="${C.cream[500]}"/>
                <circle cx="${n(pc[0] + pr * 0.3)}" cy="${n(pc[1] + pr * 0.3)}" r="${n(pr * 0.65)}" fill="${C.cream[700]}" opacity="0.6"/>
                ${FOX.hairs([[pc[0] - pr * 0.3, pc[1] - pr * 0.2], [pc[0] + pr * 0.35, pc[1] + pr * 0.1], [pc[0] - pr * 0.05, pc[1] + pr * 0.45]], pr * 0.4, 70, C.cream[700], STROKE.detail, 0.9)}
                <path d="${pom}" fill="none" stroke="${g.ink}" stroke-width="${STROKE.detail}" stroke-linejoin="round"/>
            </g>`;
        }
    },

    // ---------- МАСКА ----------
    // Маскарадная лисья маска: рыжая, с белыми щеками, острые уголки
    // уходят к вискам — «лисий прищур», над носом — арка.
    //
    // ---------- ОДНА ФИГУРА, А НЕ ОЧКИ ----------
    // Две половины вокруг глаз с перемычкой читались очками в оправе, а с
    // перемычкой во всю высоту — прямоугольным забралом. Маска — ОДНА
    // фигура: каждая половина заходит за середину лица (заливки
    // перекрываются), а обводка у каждой доходит ровно до середины — там
    // верхний край проваливается «галочкой», нижний поднимается аркой над
    // переносицей. Половина сидит на СВОЁМ глазу (data-eye): при повороте
    // глаза сужаются по-разному, и одним узлом маску не посадить.
    'fox-mask': {
        kind: 'rigid', halfW: 0.8,
        draw(g) {
            const C = g.C, R = g.eye.r, P = FOX.P, n = FOX.n;
            // Середина лица от глаза — по разметке глаз (fit.eyeX).
            const M = Math.max(R * 2.2, Math.min(R * 3.6, g.eye.x));
            const piece = (o) => {
                const i = -o, X = (k) => k * R;
                const A = [X(i * 1.5), X(1.1)];           // низ у переносицы
                const D = [X(o * 2.55), X(0.15)];         // наружная щека
                const mid = i * M, over = i * (M + R * 0.6);
                // Прорезь: шире яблока, наружный угол приподнят.
                const hole = `M ${n(X(i * 1.35))} ${n(X(0.1))} C ${n(X(i * 1.0))} ${n(X(-1.25))} ${n(X(o * 1.0))} ${n(X(-1.45))} ${n(X(o * 1.5))} ${n(X(-0.45))}
                    C ${n(X(o * 1.15))} ${n(X(1.3))} ${n(X(i * 0.95))} ${n(X(1.4))} ${n(X(i * 1.35))} ${n(X(0.1))} Z`;
                // Низ — белый мех щеки, пучками. Обход у правой половины по
                // часовой, у левой (зеркало) — против: знак наружу = o.
                const cheek = FOX.cubic(D, [X(o * 2.3), X(1.4)], [X(o * 0.6), X(2.0)], A, 6);
                const bottom = FOX.fur(cheek, R * 0.32, o, 0.55);
                // Видимый край: от «галочки» на середине через верх и
                // остриё, по щеке и аркой обратно к середине.
                const edge = `M ${n(mid)} ${n(X(-1.25))}
                    C ${n(mid * 0.7)} ${n(X(-1.45))} ${n(X(i * 0.9))} ${n(X(-1.75))} 0 ${n(X(-1.72))}
                    C ${n(X(o * 1.1))} ${n(X(-1.68))} ${n(X(o * 2.1))} ${n(X(-1.95))} ${n(X(o * 2.85))} ${n(X(-2.2))}
                    C ${n(X(o * 2.85))} ${n(X(-1.3))} ${n(X(o * 2.75))} ${n(X(-0.4))} ${P(D)}` + bottom + `
                    C ${n(X(i * 1.9))} ${n(X(0.95))} ${n(mid * 0.85)} ${n(X(0.3))} ${n(mid)} ${n(X(0.25))}`;
                // Заливка — тот же край плюс заход за середину.
                const fill = edge + ` L ${n(over)} ${n(X(0.3))} L ${n(over)} ${n(X(-1.32))} Z`;
                // Белое — от щеки до линии под прорезью; прорезь не задевает.
                const white = `M ${P(A)} C ${n(X(i * 0.4))} ${n(X(1.75))} ${n(X(o * 1.6))} ${n(X(1.3))} ${P(D)}` + bottom + ' Z';
                // Тёмная «подводка» по прорези и стрелка к острому уголку.
                const wing = `M ${n(X(o * 1.1))} ${n(X(-0.95))} L ${n(X(o * 2.3))} ${n(X(-1.6))} L ${n(X(o * 1.55))} ${n(X(-0.05))} Z`;
                return `<path d="${fill} ${hole}" fill="${C.fox[500]}" fill-rule="evenodd"/>
                    <path d="${white}" fill="${C.cream[500]}"/>
                    ${FOX.hairs([[X(i * 0.6), X(-1.15)], [X(o * 0.5), X(-1.3)], [X(o * 1.6), X(-1.5)], [mid * 0.8, X(-0.6)]], R * 0.55, 200 + o * 20, C.fox[700], STROKE.hairline, 0.7)}
                    <path d="${wing}" fill="${C.fox[900]}"/>
                    <path d="${hole}" fill="none" stroke="${C.fox[900]}" stroke-width="${n(R * 0.18)}" stroke-linejoin="round"/>
                    <path d="${edge}" fill="none" stroke="${g.ink}" stroke-width="${STROKE.structure}" stroke-linejoin="round" stroke-linecap="round"/>`;
            };
            return `<g data-eye="left">${piece(-1)}</g>
                <g data-eye="right">${piece(1)}</g>`;
        }
    },

    // ---------- МОРДОЧКА ----------
    // Белая муфта закрывает пятачок целиком, на ней маленький чёрный нос и
    // вибриссы. Большой чёрный нос во весь пятачок читался собачьим, а
    // лису узнают как раз по белой морде с крошечным носом.
    //
    // Всё в координатах ПЯТАЧКА (data-snout, см. «НА ПЯТАЧОК — СВОЯ
    // ПОСАДКА» в worm-build.js): он выступает вперёд и при повороте уезжает
    // дальше рта, и муфта, посаженная на рот, сползала с него вбок.
    'fox-nose': {
        kind: 'rigid', halfW: 0.5,
        draw(g) {
            const C = g.C, F = WormSilhouette.face, sx = F.snoutRx, sy = F.snoutRy, P = FOX.P, n = FOX.n;
            // Верх муфты — гладкая дуга над пятачком, низ — две подушечки
            // усов мехом. Низ не ниже 1.12 полуоси: под пятачком рот, и
            // муфта, налезшая на улыбку, прятала её.
            const lobes = [[sx * 1.2, sy * 0.1], [sx * 1.1, sy * 0.78], [sx * 0.62, sy * 1.12], [0, sy * 1.02],
                           [-sx * 0.62, sy * 1.12], [-sx * 1.1, sy * 0.78], [-sx * 1.2, sy * 0.1]];
            const muzzle = `M ${n(-sx * 1.2)} ${n(sy * 0.1)} C ${n(-sx * 1.2)} ${n(-sy * 1.05)} ${n(-sx * 0.6)} ${n(-sy * 1.3)} 0 ${n(-sy * 1.3)}
                C ${n(sx * 0.6)} ${n(-sy * 1.3)} ${n(sx * 1.2)} ${n(-sy * 1.05)} ${P(lobes[0])}` + FOX.fur(lobes, sy * 0.16, 1, 0.5) + ' Z';
            const nose = `M ${n(-sx * 0.55)} ${n(-sy * 0.62)} C ${n(-sx * 0.55)} ${n(-sy * 1.0)} ${n(sx * 0.55)} ${n(-sy * 1.0)} ${n(sx * 0.55)} ${n(-sy * 0.62)}
                C ${n(sx * 0.55)} ${n(-sy * 0.2)} ${n(sx * 0.14)} ${n(sy * 0.12)} 0 ${n(sy * 0.15)}
                C ${n(-sx * 0.14)} ${n(sy * 0.12)} ${n(-sx * 0.55)} ${n(-sy * 0.2)} ${n(-sx * 0.55)} ${n(-sy * 0.62)} Z`;
            const whisk = (s) => `M ${n(s * sx * 0.85)} ${n(sy * 0.45)} Q ${n(s * sx * 1.6)} ${n(sy * 0.15)} ${n(s * sx * 2.35)} ${n(sy * 0.05)}
                M ${n(s * sx * 0.9)} ${n(sy * 0.62)} Q ${n(s * sx * 1.7)} ${n(sy * 0.6)} ${n(s * sx * 2.45)} ${n(sy * 0.75)}
                M ${n(s * sx * 0.85)} ${n(sy * 0.8)} Q ${n(s * sx * 1.55)} ${n(sy * 1.0)} ${n(s * sx * 2.2)} ${n(sy * 1.35)}`;
            const dots = [-1, 1].map(s => [[0.42, 0.5], [0.66, 0.42], [0.58, 0.72]].map(q =>
                `<circle cx="${n(s * sx * q[0])}" cy="${n(sy * q[1])}" r="${n(sx * 0.045)}" fill="${C.fox[900]}"/>`).join('')).join('');
            return `<g data-snout="1">
                <path d="${muzzle}" fill="${C.cream[500]}"/>
                <path d="M ${n(-sx * 1.05)} ${n(sy * 0.55)} Q 0 ${n(sy * 1.25)} ${n(sx * 1.05)} ${n(sy * 0.55)} Q 0 ${n(sy * 0.95)} ${n(-sx * 1.05)} ${n(sy * 0.55)} Z"
                      fill="${C.cream[700]}" opacity="0.7"/>
                ${dots}
                <path d="M 0 ${n(sy * 0.15)} V ${n(sy * 0.8)}" stroke="${C.fox[900]}" stroke-width="${STROKE.detail}" stroke-linecap="round"/>
                <path d="${muzzle}" fill="none" stroke="${g.ink}" stroke-width="${STROKE.structure}" stroke-linejoin="round"/>
                <path d="${nose}" fill="${C.fox[900]}" stroke="${g.ink}" stroke-width="${STROKE.detail}" stroke-linejoin="round"/>
                <ellipse cx="${n(-sx * 0.2)}" cy="${n(-sy * 0.66)}" rx="${n(sx * 0.15)}" ry="${n(sy * 0.09)}" fill="${C.pearl[500]}" opacity="0.55"/>
                <path d="${whisk(-1)} ${whisk(1)}" stroke="${C.fox[900]}" stroke-width="${n(STROKE.detail * 0.8)}" stroke-linecap="round" fill="none"/>
            </g>`;
        }
    },

    // ---------- УШИ ----------
    // Накладка ВЫШЕ и острее свиного уха и закрывает его целиком (опорные
    // точки свиного — WORM_EAR_ANCHORS, worm-head.js: кончик 19,−32; у лисьего
    // 22,−54). Лису узнают по трём приметам: остриё, ЧЁРНЫЙ кончик, белый
    // мех внутри. Рисуется для правого уха, левое — отражение.
    'fox-ears': {
        kind: 'rigid', halfW: 0.4, inEar: true,
        draw(g) {
            const C = g.C, P = FOX.P;
            // Передний и задний край — кубические кривые; их же делим для
            // чёрного кончика, чтобы он лёг ровно по краю.
            const front = [[-23, 15], [-22, -12], [-8, -42], [17, -56]];
            const back = [[17, -56], [26, -38], [33, -16], [31, 0]];
            const ear = `M ${P(front[0])} C ${P(front[1])} ${P(front[2])} ${P(front[3])} C ${P(back[1])} ${P(back[2])} ${P(back[3])}
                C 31,9 24,16 15,17 C 2,18 -12,18 -23,15 Z`;
            // Кусок кривой [t0, t1] — по де Кастельжо.
            const sub = (b, t0, t1) => {
                const at = (t) => FOX.cubic(b[0], b[1], b[2], b[3], 1000)[Math.round(t * 1000)];
                const a = at(t0), d = at(t1), k = (t1 - t0) / 3;
                const der = (t) => { const u = 1 - t; return [
                    3 * (u * u * (b[1][0] - b[0][0]) + 2 * u * t * (b[2][0] - b[1][0]) + t * t * (b[3][0] - b[2][0])),
                    3 * (u * u * (b[1][1] - b[0][1]) + 2 * u * t * (b[2][1] - b[1][1]) + t * t * (b[3][1] - b[2][1]))]; };
                const da = der(t0), dd = der(t1);
                return [a, [a[0] + da[0] * k, a[1] + da[1] * k], [d[0] - dd[0] * k, d[1] - dd[1] * k], d];
            };
            const f = sub(front, 0.68, 1), b2 = sub(back, 0, 0.3);
            // Граница чёрного — пучками вниз: кончик не «покрашен», а мех на
            // нём темнеет.
            const edge = FOX.cubic(b2[3], [b2[3][0] - 8, b2[3][1] + 3], [f[0][0] + 9, f[0][1] + 4], f[0], 5);
            const tip = `M ${P(f[0])} C ${P(f[1])} ${P(f[2])} ${P(f[3])} C ${P(b2[1])} ${P(b2[2])} ${P(b2[3])}` + FOX.fur(edge, 3.2, 1, 0.5) + ' Z';
            // Белый мех внутри: от основания к кончику, по краю пучки.
            const inner = FOX.cubic([-12, 13], [-10, -6], [2, -24], [16, -36], 6)
                .concat(FOX.cubic([16, -36], [19, -24], [22, -9], [19, 9], 5).slice(1));
            const innerD = `M ${P(inner[0])}` + FOX.fur(inner, 2.6, 1, 0.45) + ' Q 4,15 -12,13 Z';
            return `<path d="${ear}" fill="${C.fox[500]}"/>
                <path d="M -23,15 C -22,-12 -8,-42 17,-56 C 5,-38 -4,-12 -10,14 Z" fill="${C.fox[300]}" opacity="0.55"/>
                <path d="${innerD}" fill="${C.cream[500]}"/>
                <path d="M -6,12 C -4,-6 6,-20 14,-30" stroke="${C.cream[700]}" stroke-width="${STROKE.detail}" fill="none" stroke-linecap="round"/>
                <path d="${tip}" fill="${C.fox[900]}"/>
                <path d="${ear}" fill="none" stroke="${g.ink}" stroke-width="${STROKE.contour}" stroke-linejoin="round"/>`;
        }
    },

    // ---------- ВОРОТНИК ----------
    // Меховой воротник-валик: толстая пушистая полоса вокруг шеи, спереди
    // провисает ниже. Первый заход — серп с высокими концами и белым клином
    // посередине — читался наплечниками с галстуком. Валик РОВНОЙ толщины с
    // пучками по обоим краям узнаётся мехом сразу, а белое — пушок грудки
    // на самом валике, а не отдельная вещь под ним.
    'fox-collar': {
        kind: 'rigid', halfW: 1.18,
        draw(g) {
            const C = g.C, R = g.rx, H = g.ry, P = FOX.P;
            // Ось валика и его толщина. Голова закрывает верх сегмента, и
            // валик сидит ниже середины — там его видно из-под подбородка.
            const axis = (k) => { const x = (2 * k - 1) * R * 1.12; return [x, H * (0.34 - 0.3 * (x / R) ** 2)]; };
            const th = H * 0.4;
            // По часовой: верх слева направо, правый торец, низ справа
            // налево, левый торец.
            const top = [], bot = [];
            for (let i = 0; i <= 8; i++) {
                const a = axis(i / 8);
                top.push([a[0], a[1] - th]);
                bot.push([a[0], a[1] + th]);
            }
            bot.reverse();
            const endR = [top[8], [R * 1.36, axis(1)[1]], bot[0]];
            const endL = [bot[8], [-R * 1.36, axis(0)[1]], top[0]];
            // Верхний край ГЛАДКИЙ: пучки по нему на концах торчали рожками,
            // и весь воротник читался буквой «М».
            let topD = '';
            for (let i = 1; i <= 8; i++) topD += ` L ${P(top[i])}`;
            const roll = `M ${P(top[0])}` + topD
                       + FOX.fur(endR, H * 0.16, 1, 0.5, 2) + FOX.fur(bot, H * 0.17, 1, 0.5, 4)
                       + FOX.fur(endL, H * 0.16, 1, 0.5, 6) + ' Z';
            // Тень под валиком — гладкая полоса вдоль нижнего края.
            let shade = `M ${P([bot[8][0] * 0.96, bot[8][1] - th * 0.05])}`;
            for (let i = 0; i <= 8; i++) { const a = axis(i / 8); shade += ` L ${P([a[0] * 0.96, a[1] + th * 0.95])}`; }
            for (let i = 8; i >= 0; i--) { const a = axis(i / 8); shade += ` L ${P([a[0] * 0.96, a[1] + th * 0.35])}`; }
            shade += ' Z';
            // Пушок грудки — белый пучок спереди, свисает чуть ниже валика.
            // Широкий и короткий: узкий клин до середины груди читался
            // зубом или галстуком.
            const c = axis(0.5);
            const fl = FOX.cubic([R * 0.5, c[1] - th * 0.5], [R * 0.6, c[1] + th * 0.8], [R * 0.3, c[1] + th * 1.45], [0, c[1] + th * 1.5], 4)
                .concat(FOX.cubic([0, c[1] + th * 1.5], [-R * 0.3, c[1] + th * 1.45], [-R * 0.6, c[1] + th * 0.8], [-R * 0.5, c[1] - th * 0.5], 4).slice(1));
            const fluff = `M ${P(fl[fl.length - 1])} Q 0 ${FOX.n(c[1] - th * 0.85)} ${P(fl[0])}` + FOX.fur(fl, H * 0.15, 1, 0.5, 1) + ' Z';
            const hp = [];
            for (let i = 1; i < 8; i++) {
                const a = axis(i / 8);
                if (Math.abs(a[0]) > R * 0.45) hp.push([a[0], a[1] - th * 0.3], [a[0] + R * 0.12, a[1] + th * 0.35]);
            }
            return `<path d="${roll}" fill="${C.fox[500]}"/>
                <path d="${shade}" fill="${C.fox[700]}" opacity="0.55"/>
                ${FOX.hairs(hp, R * 0.22, 100, C.fox[700], STROKE.detail, 0.6)}
                <path d="${roll}" fill="none" stroke="${g.ink}" stroke-width="${STROKE.structure}" stroke-linejoin="round"/>
                <path d="${fluff}" fill="${C.cream[500]}" stroke="${g.ink}" stroke-width="${STROKE.detail}" stroke-linejoin="round"/>
                ${FOX.hairs([[-R * 0.14, c[1]], [R * 0.16, c[1] + th * 0.5], [0, c[1] + th * 1.15]], R * 0.2, 90, C.cream[700], STROKE.detail, 0.9)}`;
        }
    },

    // ---------- ШУБКА ----------
    // Лисья шубка на два сегмента, как фрак: рыжая, с белой грудкой во всю
    // середину (по ней лису и узнают спереди) и меховым подолом. Грудка —
    // ЛИЦО (сужается при развороте). Бока грудки ГЛАДКИЕ: пучки по ним
    // делали из грудки стопку белых облачков (две части — два облака), а
    // в профиле — лохматую ленточку. Мех — только по низу брюшка и подолу.
    'fox-suit': {
        kind: 'cloth',
        parts: {
            upper: {
                cover: [-0.80, 0.78], swing: 0, seam: 'bottom',
                base: g => g.C.fox[500],
                paint(g) {
                    const C = g.C, a = Math.min(g.rx, g.ry) * 0.16, pts = [];
                    for (let v = 0.12; v < 0.98; v += 0.2) {
                        for (let u = -0.86; u <= 0.86; u += 0.24) {
                            if (Math.abs(u) > 0.42) pts.push([g.at(u, v).x, g.at(u, v).y]);
                        }
                    }
                    return FOX.hairs(pts, a, 100, C.fox[700], STROKE.detail, 0.5);
                },
                faceHalf: 0.6,
                face(g) {
                    const C = g.C, P = FOX.P;
                    // Грудка от шеи расширяется книзу плавно, без «плеч»:
                    // трапеция с прямыми боками читалась белой плашкой.
                    const w0 = g.uOf(0.04, 0.16), w1 = g.uOf(1, 0.42);
                    const side = (s) => {
                        const pts = [];
                        for (let i = 0; i <= 10; i++) {
                            const v = 0.04 + 0.96 * i / 10;
                            const u = s * (w0 + (w1 - w0) * Math.pow(i / 10, 0.7));
                            const q = g.at(u, v); pts.push([q.x, q.y]);
                        }
                        return s > 0 ? pts : pts.reverse();
                    };
                    const R = side(1), L = side(-1);
                    const bib = 'M ' + L.map(P).join(' L ') + ' L ' + R.map(P).join(' L ') + ' Z';
                    const sh = Math.min(g.rx, g.ry) * 0.14;
                    const pts = [[0, 0.35], [-0.12, 0.6], [0.14, 0.82]].map(q => { const p = g.at(q[0], q[1]); return [p.x, p.y]; });
                    return `<path d="${bib}" fill="${C.cream[500]}"/>
                        ${FOX.hairs(pts, sh, 90, C.cream[700], STROKE.detail, 0.9)}`;
                }
            },
            lower: {
                cover: [-0.92, 0.10], swing: 1, seam: 'top',
                base: g => g.C.fox[500],
                paint(g) {
                    const C = g.C, a = Math.min(g.rx, g.ry) * 0.14, pts = [];
                    for (let v = 0.12; v < 0.95; v += 0.17) {
                        for (let u = -0.88; u <= 0.88; u += 0.2) {
                            if (Math.abs(u) > 0.5 || v > 0.86) pts.push([g.at(u, v).x, g.at(u, v).y]);
                        }
                    }
                    return FOX.hairs(pts, a, 100, C.fox[700], STROKE.detail, 0.5);
                },
                faceHalf: 0.58,
                // Белое брюшко: продолжает грудку сверху и кончается
                // округло, мехом — над подолом остаётся рыжая полоса.
                face(g) {
                    const C = g.C, P = FOX.P;
                    const w0 = g.uOf(0, 0.42);
                    // Бока гладкие (продолжают грудку), низ — мехом.
                    const toXY = q => { const p = g.at(q[0], q[1]); return [p.x, p.y]; };
                    const sR = FOX.cubic([w0, 0], [w0 * 1.2, 0.3], [w0 * 1.05, 0.55], [w0 * 0.7, 0.72], 8).map(toXY);
                    const low = FOX.cubic([w0 * 0.7, 0.72], [w0 * 0.4, 0.9], [-w0 * 0.4, 0.9], [-w0 * 0.7, 0.72], 4).map(toXY);
                    const sL = FOX.cubic([-w0 * 0.7, 0.72], [-w0 * 1.05, 0.55], [-w0 * 1.2, 0.3], [-w0, 0], 8).map(toXY);
                    const amp = Math.min(g.rx, g.ry) * 0.09;
                    const belly = 'M ' + sR.map(P).join(' L ') + FOX.fur(low, amp, 1, 0.5)
                                + ' L ' + sL.slice(1).map(P).join(' L ') + ' Z';
                    const sh = Math.min(g.rx, g.ry) * 0.13;
                    const hp = [[0.1, 0.25], [-0.15, 0.45], [0.05, 0.66]].map(q => { const p = g.at(q[0], q[1]); return [p.x, p.y]; });
                    return `<path d="${belly}" fill="${C.cream[500]}"/>
                        ${FOX.hairs(hp, sh, 90, C.cream[700], STROKE.detail, 0.9)}`;
                },
                // Меховой подол: пучки ИЗ-ПОД края шубы, качаются на ходу.
                pivot: g => ({ x: 0, y: g.y(1) }),
                hang(g) {
                    const C = g.C, P = FOX.P;
                    const pts = [];
                    for (let i = 0; i <= 10; i++) {
                        const u = 0.92 - 1.84 * i / 10;
                        const q = g.out(u, 1, -0.06);
                        pts.push([q.x, q.y]);
                    }
                    const amp = g.ry * 0.17;
                    const top = g.out(-0.92, 1, -0.16), top2 = g.out(0.92, 1, -0.16);
                    const d = `M ${P([top2.x, top2.y])} L ${P(pts[0])}` + FOX.fur(pts, amp, 1, 0.5) + ` L ${P([top.x, top.y])} Z`;
                    return `<path d="${d}" fill="${C.fox[700]}" stroke="${g.ink}" stroke-width="${STROKE.detail}" stroke-linejoin="round"/>`;
                }
            }
        }
    },

    // ---------- ХВОСТ ----------
    // Пушистый хвост надет на хвост червя целиком, как носок: обходит его
    // НАСТОЯЩИЙ силуэт (`g.shape`) и уходит далеко за кончик. Силуэт —
    // лисий: от основания пухнет, самый толстый в середине, к белому
    // кончику сходится в остриё и загибается вверх. Вверх — это −Y, а +Y у
    // вещи всегда низ экрана (`downY`, как у носка).
    //
    // ---------- ДЛИННЫЕ ЯЗЫКИ, А НЕ ЗУБЦЫ ----------
    // Первые заходы — по пучку на каждые 4–5 px края — читались кисточкой
    // для клея и пилой: пучок, у которого высота сравнима с длиной, это
    // зубец. Мех хвоста узнают по РЕДКИМ длинным языкам (высота — четверть
    // длины), загнутым к кончику, и по силуэту «капли». Коротышка (длина
    // меньше двух толщин) читался колбаской — хвост втрое длиннее толщины.
    //
    // Оси — как у носка: X вдоль хвоста (+X к основанию), начало — середина
    // гнезда (cx). Хвост строится по хребту spine(t), t = 0 у основания,
    // 1 — остриё; края — отступ по нормали.
    'fox-tail': {
        kind: 'rigid', halfW: 1, tailShape: true, cardRot: -20, downY: true,
        draw(g) {
            const C = g.C, P = FOX.P;
            const s = g.shape || WormCosmetics.cardTail(g.rx);
            const T = s.tip, len = s.len;
            const m = STROKE.contour * 0.55 + len * 0.012;
            // Основание — вплотную к телу: между последним кольцом и мехом
            // торчала тёмная полоска хвоста червя.
            const X0 = T + len * 0.9, XE = T - len * 1.5;
            const wb = s.half(X0) + m, Hmax = s.half(X0) * 1.75;
            const spine = (t) => [X0 + (XE - X0) * t, -len * 0.55 * Math.pow(Math.max(0, t - 0.35) / 0.65, 2)];
            const w = (t) => {
                const X = X0 + (XE - X0) * t;
                const bushy = t < 0.45 ? wb + (Hmax - wb) * Math.sin(t / 0.45 * Math.PI / 2)
                                       : Hmax * Math.pow(Math.cos((t - 0.45) / 0.55 * Math.PI / 2), 0.85);
                return Math.max(bushy, X >= T ? s.half(X) + m : 0);
            };
            // Точка края: k = −1 верх, +1 низ, между ними — доли толщины.
            const at = (t, k) => {
                const a = spine(Math.max(0, t - 0.01)), b = spine(Math.min(1, t + 0.01)), c = spine(t);
                const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
                const nx = ty / l, ny = -tx / l;          // нормаль вниз экрана
                return [c[0] + nx * w(t) * k, c[1] + ny * w(t) * k];
            };
            const flick = FOX.flick;
            const ts = [0, 0.27, 0.5, 0.72, 0.87, 1];
            const iw = 3;                                   // с какого узла кончик белый
            const amp = len * 0.15;
            // Обход против часовой (верх от основания к кончику): наружу = −1.
            const upEdge = ts.map(t => at(t, -1));
            const loEdge = ts.slice().reverse().map(t => at(t, 1));
            const base = [loEdge[loEdge.length - 1], [X0 + len * 0.025, spine(0)[1]], upEdge[0]];
            const outline = `M ${P(upEdge[0])}` + flick(upEdge, amp, -1, 1)
                          + flick(loEdge, amp * 0.85, -1, -1, 3) + FOX.fur(base, len * 0.03, -1, 0.5, 2) + ' Z';
            // Белое: тот же край от iw до острия и назад, поперёк — языками
            // к основанию (белый мех налезает на рыжий).
            const wUp = upEdge.slice(iw), wLo = loEdge.slice(0, ts.length - iw);
            const tw = ts[iw];
            const across = FOX.cubic(wLo[wLo.length - 1], at(tw - 0.06, 0.4), at(tw - 0.06, -0.4), wUp[0], 3);
            const white = `M ${P(wUp[0])}` + flick(wUp, amp, -1, 1, iw)
                        + flick(wLo, amp * 0.85, -1, -1, 3) + FOX.fur(across, len * 0.1, -1, 0.5, 1) + ' Z';
            // Тень снизу (свет сверху, как у всех вещей) и освещённая спинка —
            // гладкими полосами вдоль хребта.
            const strip = (k0, k1, t1) => {
                const n = 10, a = [], b = [];
                for (let i = 0; i <= n; i++) { const t = t1 * i / n; a.push(at(t, k0)); b.push(at(t, k1)); }
                return 'M ' + a.map(P).join(' L ') + ' L ' + b.reverse().map(P).join(' L ') + ' Z';
            };
            // Пряди — длинные штрихи по хребту, вразбежку.
            const flow = (list, color, op) => {
                let d = '';
                list.forEach(([t, k]) => {
                    const t2 = Math.min(0.97, t + 0.13);
                    d += `M ${P(at(t, k))} Q ${P(at(t + 0.065, k * 0.97))} ${P(at(t2, k * 0.82))} `;
                });
                return `<path d="${d}" stroke="${color}" stroke-width="${STROKE.detail}" stroke-linecap="round" fill="none" opacity="${op}"/>`;
            };
            return `<path d="${outline}" fill="${C.fox[500]}"/>
                <path d="${strip(0.42, 0.9, tw)}" fill="${C.fox[700]}" opacity="0.5"/>
                <path d="${strip(-0.88, -0.5, tw)}" fill="${C.fox[300]}" opacity="0.55"/>
                ${flow([[0.1, -0.25], [0.22, 0.3], [0.33, -0.55], [0.42, 0.05], [0.5, 0.55], [0.56, -0.3]], C.fox[700], 0.6)}
                <path d="${white}" fill="${C.cream[500]}"/>
                ${flow([[0.8, -0.25], [0.83, 0.3]], C.cream[700], 0.9)}
                <path d="${outline}" fill="none" stroke="${g.ink}" stroke-width="${STROKE.contour}" stroke-linejoin="round"/>`;
        }
    }
});
