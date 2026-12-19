// ================= САД: СВИНОЧЕРВЬ В ГАМАКЕ =================
// Продолжение GardenBackdrop. Хозяин сада лежит в гамаке первой грядки —
// лень во плоти. Печётся в ближний фон вместе с гамаком (garden-backdrop-near.js).
//
// ---------- ПОЧЕМУ НАРИСОВАН ЗАНОВО, А НЕ ВЗЯТ ИЗ МОДЕЛИ ----------
// Модель червя (worm-*.js) собирается из позы «стоит на полу»: голова над
// шеей, кольца цепью по земле. Положить её в гамак — значит гнуть цепь,
// которую под это не строили, и тащить в печёный фон живой SVG с одеждой,
// шрамами и подкожным слоем. На таком размере (голова ~20 единиц) всё это
// не видно, а стоит дорого. Поэтому — отдельный рисунок по тем же приметам:
// голова-свинья шире шеи, левое ухо круглое и оттопыренное, правое —
// острое торчком, тяжёлые веки, розовый пятак с двумя ноздрями, улыбка
// под ним, кольца тела темнеют к хвосту, хвост — тёмный конус. Одежды и
// отметин нет нарочно: игрок просил так.
//
// ---------- ЦВЕТ ----------
// PALETTE.flesh, но приглушённый так, как его приглушает кожа в комнате
// (тон + свет): чистый flesh[300] вышел бы рыжее самого червя.
Object.assign(GardenBackdrop, {

    wormTones() {
        const f = PALETTE.flesh;
        const skin = gdMix(gdMix(f[300], f[700], 0.3), PALETTE.sclera, 0.13);
        return {
            skin,
            lit: gdMix(skin, f[100], 0.4),
            shade: gdMix(skin, f[700], 0.55),
            deep: gdMix(f[700], f[900], 0.35),
            snout: gdMix(gdMix(f[500], f[300], 0.5), PALETTE.sclera, 0.08),
            snoutLo: gdMix(f[500], f[700], 0.45),
            earIn: gdMix(skin, f[500], 0.35),
            ink: gdMix(PALETTE.ink, f[900], 0.25)
        };
    },

    // Кольца тела: центр, полуоси. От шеи к хвосту. Самое высокое — живот,
    // на нём шляпа. Координаты — в системе гамака (garden-backdrop-near.js).
    WORM_RINGS: [
        { x: -22.5, y: -55.4, rx: 4, ry: 3.8 },     // шея
        { x: -15, y: -54.6, rx: 5.8, ry: 5.6 },
        { x: -5, y: -53.4, rx: 7, ry: 7 },
        { x: 6, y: -53, rx: 7.8, ry: 7.7 },          // живот
        { x: 17, y: -52.8, rx: 7.3, ry: 7.2 },
        { x: 27, y: -53.6, rx: 6.4, ry: 6.3 },
        { x: 35.5, y: -55, rx: 5.4, ry: 5.3 }
    ],

    // Что за тканью: подушка, тело и голова. Ткань гамака кладётся поверх и
    // прячет низ колец — так он лежит В гамаке, а не на нём.
    wormBack(lw) {
        const T = this.wormTones(), out = [];
        const R = this.WORM_RINGS, n = R.length;
        // Хвостовые кольца темнее: в комнате тело к хвосту уходит в сливу.
        const ringCol = i => {
            const t = Math.pow(i / (n - 1), 0.7);
            return gdMix(T.skin, T.deep, t * 0.92);
        };
        const defs = [];
        R.forEach((r, i) => {
            const id = this.uid('wr'), c = ringCol(i);
            r._g = id;
            defs.push(`<radialGradient id="${id}" cx="0.34" cy="0.28" r="0.8">
                <stop offset="0" stop-color="${gdMix(c, T.lit, 0.55)}"/>
                <stop offset="0.5" stop-color="${c}"/>
                <stop offset="1" stop-color="${gdMix(c, PALETTE.flesh[900], 0.55)}"/></radialGradient>`);
        });
        out.push(`<defs>${defs.join('')}</defs>`);
        // Кольца — от хвоста к шее: ближнее к голове ложится сверху, как в
        // комнате, где каждое кольцо чуть наползает на следующее.
        for (let i = n - 1; i >= 0; i--) out.push(this.wormRing(R[i], lw, T));
        out.push(this.wormHead(-36.5, -66, -22, 0.25, lw, T));
        return out.join('');
    },

    wormRing(r, lw, T) {
        const hx = (r.x - r.rx * 0.28).toFixed(1), hy = (r.y - r.ry * 0.55).toFixed(1);
        // Глянцевый блик сверху-слева: тело в комнате влажно блестит.
        return `<ellipse cx="${r.x}" cy="${r.y}" rx="${r.rx}" ry="${r.ry}" fill="url(#${r._g})"
                stroke="${T.ink}" stroke-width="${(lw * 1.15).toFixed(2)}"/>
            <ellipse cx="${hx}" cy="${hy}" rx="${(r.rx * 0.42).toFixed(1)}" ry="${(r.ry * 0.16).toFixed(1)}"
                transform="rotate(-14 ${hx} ${hy})" fill="${PALETTE.flesh[100]}" opacity="0.5"/>`;
    },

    // Последнее кольцо ещё раз, поверх хвоста, но только выше кромки ткани
    // (clip — область над бортом): основание хвоста уходит в кольцо, а не
    // торчит обрезом, и при этом низ кольца остаётся за тканью.
    wormRingOver(clipId, lw) {
        const R = this.WORM_RINGS, r = R[R.length - 1];
        return `<g clip-path="url(#${clipId})">${this.wormRing(r, lw, this.wormTones())}</g>`;
    },

    // Хвост перекинут через край ткани и висит снаружи — поза, в которой
    // модель червя не бывает. Рисуется ПОСЛЕ ткани.
    wormTail(lw) {
        const T = this.wormTones(), id = this.uid('wt');
        // Конус вдоль кривой: из последнего кольца вверх на кромку, через неё
        // и вниз по ткани. Ширина сходит на нет к кончику.
        const P = [[36, -56.5], [45, -62.5], [51.5, -56], [53.2, -42]];
        const d = this.taper(P, 9.6, 20);
        return `<defs><linearGradient id="${id}" x1="38" y1="-60" x2="53" y2="-40" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="${gdMix(T.deep, T.skin, 0.12)}"/>
                <stop offset="1" stop-color="${gdMix(T.deep, PALETTE.flesh[900], 0.65)}"/></linearGradient></defs>
            <path d="${d}" fill="url(#${id})" stroke="${T.ink}" stroke-width="${(lw * 1.1).toFixed(2)}" stroke-linejoin="round"/>
            <path d="${this.taper(P, 2.4, 12, -2.2, 0.55)}" fill="${PALETTE.flesh[100]}" opacity="0.32"/>`;
    },

    // Сужающаяся лента вдоль кубической кривой P0..P3: ширина w0 у начала,
    // ноль у конца. Края — смещения по нормали, конец острый.
    // off — сдвиг средней линии по нормали (для блика), tEnd — докуда.
    taper(P, w0, steps, off, tEnd) {
        off = off || 0; tEnd = tEnd || 1;
        const pt = t => {
            const u = 1 - t;
            return [0, 1].map(j => u * u * u * P[0][j] + 3 * u * u * t * P[1][j] + 3 * u * t * t * P[2][j] + t * t * t * P[3][j]);
        };
        const L = [], R = [];
        for (let i = 0; i <= steps; i++) {
            const t = i / steps * tEnd, a = pt(Math.max(0, t - 0.01)), b = pt(Math.min(1, t + 0.01)), c = pt(t);
            const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
            const nx = -dy / m, ny = dx / m;
            const hw = w0 / 2 * Math.pow(1 - i / steps, 0.65);
            const cx = c[0] + nx * off, cy = c[1] + ny * off;
            L.push([cx + nx * hw, cy + ny * hw]);
            R.push([cx - nx * hw, cy - ny * hw]);
        }
        const f = q => q[0].toFixed(2) + ' ' + q[1].toFixed(2);
        return 'M' + L.map(f).join(' L') + ' L' + R.reverse().map(f).join(' L') + ' Z';
    },

    // ---------- ГОЛОВА ----------
    // Рисуется в квадрате 100×100 с центром в нуле и вписывается масштабом s.
    // Повёрнута затылком к подушке (угол a): лицо смотрит вверх-на зрителя.
    // Глаза прикрыты наполовину — он дремлет; остальное как в комнате.
    wormHead(x, y, a, s, lw, T) {
        const w = (lw / s).toFixed(2), wc = (lw * 1.25 / s).toFixed(2);
        const id = this.uid('wh');
        const skull = `M-8 -50 C26 -54 49 -37 50 -9 C51 12 45 30 29 40 C17 48 -10 50 -25 43
                       C-43 35 -51 13 -48 -9 C-46 -33 -32 -48 -8 -50 Z`;
        // Левое ухо — круглое, оттопырено наружу; правое — острое торчком.
        const earL = `M-22 -45 C-34 -76 -80 -84 -80 -52 C-80 -30 -56 -22 -40 -27 Z`;
        const earLin = `M-30 -43 C-40 -67 -72 -73 -72 -51 C-72 -36 -55 -30 -43 -33 Z`;
        const earR = `M18 -47 C26 -62 36 -78 45 -88 C51 -72 52 -50 44 -30 Z`;
        const earRin = `M24 -45 C30 -58 37 -70 43 -78 C46 -64 46 -50 41 -38 Z`;
        // Глаз с тяжёлым веком: белок, радужка, веко поверх верхней половины.
        const eye = (cx, cy, rx, ry, tilt) => {
            const cid = this.uid('we');
            return `<g transform="rotate(${tilt} ${cx} ${cy})">
                <clipPath id="${cid}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>
                <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${PALETTE.sclera}"/>
                <g clip-path="url(#${cid})">
                    <circle cx="${cx + rx * 0.12}" cy="${cy + ry * 0.25}" r="${ry * 0.72}" fill="${T.ink}"/>
                    <circle cx="${cx + rx * 0.3}" cy="${cy + ry * 0.05}" r="${ry * 0.18}" fill="${PALETTE.sclera}"/>
                    <rect x="${cx - rx - 1}" y="${cy - ry - 1}" width="${rx * 2 + 2}" height="${ry * 1.05 + 1}" fill="${T.skin}"/>
                </g>
                <path d="M${cx - rx} ${cy + ry * 0.04} Q${cx} ${cy - ry * 0.16} ${cx + rx} ${cy + ry * 0.04}"
                      stroke="${T.ink}" stroke-width="${wc}" fill="none" stroke-linecap="round"/>
                <path d="M${cx - rx * 0.9} ${cy - ry * 0.55} Q${cx} ${cy - ry * 0.95} ${cx + rx * 0.9} ${cy - ry * 0.55}"
                      stroke="${T.shade}" stroke-width="${w}" fill="none" opacity="0.8"/>
                <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${T.ink}" stroke-width="${w}" opacity="0.6"/>
            </g>`;
        };
        return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
            <defs>
                <radialGradient id="${id}" cx="0.32" cy="0.26" r="0.85">
                    <stop offset="0" stop-color="${T.lit}"/><stop offset="0.55" stop-color="${T.skin}"/>
                    <stop offset="1" stop-color="${T.shade}"/></radialGradient>
                <radialGradient id="${id}e" cx="0.3" cy="0.3" r="0.9">
                    <stop offset="0" stop-color="${T.lit}"/><stop offset="1" stop-color="${T.shade}"/></radialGradient>
                <radialGradient id="${id}n" cx="0.35" cy="0.3" r="0.8">
                    <stop offset="0" stop-color="${gdMix(T.snout, T.lit, 0.35)}"/><stop offset="1" stop-color="${T.snoutLo}"/></radialGradient>
            </defs>
            <path d="${earR}" fill="url(#${id}e)" stroke="${T.ink}" stroke-width="${wc}" stroke-linejoin="round"/>
            <path d="${earRin}" fill="${T.earIn}" opacity="0.8"/>
            <path d="${earL}" fill="url(#${id}e)" stroke="${T.ink}" stroke-width="${wc}" stroke-linejoin="round"/>
            <path d="${earLin}" fill="${T.earIn}" opacity="0.75"/>
            <path d="M-64 -60 C-56 -55 -50 -48 -48 -40" stroke="${T.shade}" stroke-width="${w}" fill="none"/>
            <path d="${skull}" fill="url(#${id})" stroke="${T.ink}" stroke-width="${wc}" stroke-linejoin="round"/>
            <path d="M-36 30 C-22 42 4 44 24 36" stroke="${T.shade}" stroke-width="${(lw * 2.2 / s).toFixed(2)}" fill="none" opacity="0.35"/>
            <path d="M6 -20 C10 -6 12 6 8 18" stroke="${T.shade}" stroke-width="${(lw * 2.6 / s).toFixed(2)}" fill="none" opacity="0.3"/>
            ${eye(-12, -14, 10, 7.5, -4)}
            ${eye(29, -16, 7, 6.5, 6)}
            <path d="M-23 -32 Q-12 -37 -1 -33 M21 -34 Q29 -38 37 -34" stroke="${T.ink}" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="0.75"/>
            <ellipse cx="32" cy="9" rx="16.5" ry="13" transform="rotate(-10 32 9)" fill="url(#${id}n)" stroke="${T.ink}" stroke-width="${wc}"/>
            <ellipse cx="26" cy="10.5" rx="3" ry="4.8" transform="rotate(-10 26.5 10.5)" fill="${PALETTE.flesh[900]}"/>
            <ellipse cx="38" cy="8.4" rx="2.8" ry="4.6" transform="rotate(-10 37.5 8.6)" fill="${PALETTE.flesh[900]}"/>
            <path d="M-4 29 Q14 39 31 27" stroke="${T.ink}" stroke-width="${wc}" fill="none" stroke-linecap="round"/>
            <path d="M-6 26.5 Q-6 30 -3 31" stroke="${T.ink}" stroke-width="${w}" fill="none" stroke-linecap="round"/>
        </g>`;
    }
});
