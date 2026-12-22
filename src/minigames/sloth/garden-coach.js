// ================= САД: ПОДСКАЗКА ЖЕСТА — РИСУНОК =================
// Продолжение GARDEN_ART: призрачная рука, дорожка жеста с отметками
// размаха, круги касания и удержания. Когда и как показывать —
// sloth-coach.js. Подключается после garden-badge.js.
//
// Язык подсказки — «призрак»: всё молочно-белое, полупрозрачное, с тёмным
// подбоем для любого фона. Не неон (неон — ход работы, кольцо) и не
// материал (материал — кнопки): подсказку нельзя спутать ни с тем, ни с
// другим, и её не хочется нажимать.
Object.assign(GARDEN_ART, {
    // Призрачная рука: правая, тыльной стороной к нам, указательный палец
    // касается экрана. Кончик пальца — в начале координат, кисть уходит
    // вправо вниз (так держат телефон правой рукой). press — 0..1, насколько
    // прижата: прижатая чуть меньше, тень под ней ближе.
    ghostHand(press) {
        const k = gdPal(), p = press || 0;
        const ink = k.shadow, fill = k.cloud.lit;
        const line = `stroke="${ink}" stroke-width="1.3" stroke-linejoin="round" stroke-opacity="0.55"`;
        const body = `
            <path d="M-3.4 2 Q-3.6 -2.6 0 -3 Q3.6 -2.6 3.5 2 L4.6 16 L-2.2 17.4 Z" fill="${fill}" ${line}/>
            <path d="M-3.6 18 Q-4.6 14.5 -1.4 14 L15.5 15.5 Q20.5 16.5 20 22 L19 31 Q18 37 12 38 L4 38 Q-1.5 37.5 -2.5 32 L-4.2 24 Z" fill="${fill}" ${line}/>
            <path d="M4.5 16.4 Q8.6 13.4 10.6 17.6 M10 16.8 Q14 14.6 15.6 18.8 M15 17.6 Q19.2 16.4 19.6 21" fill="none" ${line}/>
            <path d="M-3.6 25 Q-9.6 22 -10.4 17.4 Q-10.6 14.4 -7.6 15 Q-4.6 16.4 -2.6 21" fill="${fill}" ${line}/>
            <path d="M-0.6 -0.6 Q-1.3 6 -0.4 12" fill="none" stroke="${k.cloud.mid}" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M1 37.4 L15 37.4 L14.4 43 L1.6 43 Z" fill="${k.cloud.mid}" ${line}/>`;
        const sh = 4.2 - 3 * p;
        return `<g transform="scale(${(1.3 - 0.1 * p).toFixed(3)})">
            <g transform="translate(${(sh * 0.7).toFixed(1)} ${sh.toFixed(1)})" opacity="0.22">${body.replace(/fill="[^"]*"/g, `fill="${ink}"`).replace(/stroke-opacity="0.55"/g, 'stroke-opacity="0"')}</g>
            ${body}
        </g>`;
    },

    // Дорожка жеста от a до b. both — размах туда-обратно (наконечники на
    // обоих концах), иначе в одну сторону (три шеврона бегут к b). dir —
    // куда сейчас ведут (−1 к a, 1 к b, 0 — стоит): этот наконечник ярче.
    // Отметки на концах — сам размах: «вот отсюда — вот досюда».
    coachTrack(a, b, both, dir, t) {
        const k = gdPal(), c = k.cloud.lit, ink = k.shadow;
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        const head = (x, y, sx, sy, on) => {
            const nx = -sy, ny = sx, s = 7.5;
            const d = `M${(x - sx * s + nx * s).toFixed(1)} ${(y - sy * s + ny * s).toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)} L${(x - sx * s - nx * s).toFixed(1)} ${(y - sy * s - ny * s).toFixed(1)}`;
            return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round" opacity="${on ? 0.32 : 0.16}"/>
                <path d="${d}" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity="${on ? 1 : 0.55}"/>`;
        };
        const ex = 11;                         // наконечник выносится за отметку
        const seg = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        const tick = (p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.4" fill="none" stroke="${ink}" stroke-width="4" opacity="0.22"/>
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.4" fill="${c}" fill-opacity="0.4" stroke="${c}" stroke-width="2"/>`;
        let heads = '';
        if (both) {
            heads = head(b.x + ux * ex, b.y + uy * ex, ux, uy, dir > 0) + head(a.x - ux * ex, a.y - uy * ex, -ux, -uy, dir < 0);
        } else {
            // Три шеврона бегут от a к b — «тяни туда».
            for (let j = 0; j < 3; j++) {
                const q = ((t || 0) / 700 + j / 3) % 1, x = a.x + dx * (0.2 + 0.8 * q) + ux * ex * q, y = a.y + dy * (0.2 + 0.8 * q) + uy * ex * q;
                heads += `<g opacity="${(Math.sin(q * Math.PI)).toFixed(2)}">${head(x, y, ux, uy, true)}</g>`;
            }
        }
        return `<g pointer-events="none">
            <path d="${seg}" stroke="${ink}" stroke-width="15" stroke-linecap="round" opacity="0.12"/>
            <path d="${seg}" stroke="${c}" stroke-width="11" stroke-linecap="round" opacity="0.3"/>
            <path d="${seg}" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.1 6" opacity="0.95"/>
            ${tick(a)}${tick(b)}${heads}
        </g>`;
    },

    // След пальца по дорожке: от начала хода до кончика — плотная белая
    // полоса, к началу тает.
    coachComet(a, b) {
        const k = gdPal(), id = 'gdc-comet';
        return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}">
                <stop offset="0" stop-color="${k.cloud.lit}" stop-opacity="0"/><stop offset="1" stop-color="${k.cloud.lit}" stop-opacity="0.95"/></linearGradient></defs>
            <path d="M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}" stroke="url(#${id})" stroke-width="7" stroke-linecap="round" pointer-events="none"/>`;
    },

    // Круг касания: расходится от кончика пальца в миг нажатия.
    coachRipple(x, y, q) {
        const k = gdPal();
        if (q <= 0 || q >= 1) return '';
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(5 + 19 * q).toFixed(1)}" fill="none" stroke="${k.cloud.lit}" stroke-width="${(3.2 * (1 - q) + 0.4).toFixed(2)}" opacity="${(0.9 * (1 - q)).toFixed(2)}" pointer-events="none"/>`;
    },

    // Удержание (лейка): под пальцем пятно касания и дуга, которая
    // набирается, пока держат, — «не отпускай».
    coachHold(x, y, q) {
        const k = gdPal(), r = 19, C = 2 * Math.PI * r;
        return `<g pointer-events="none" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
            <circle r="${r}" fill="${k.cloud.lit}" fill-opacity="0.16" stroke="${k.shadow}" stroke-width="5" stroke-opacity="0.12"/>
            <circle r="${r}" fill="none" stroke="${k.cloud.lit}" stroke-width="2" opacity="0.35"/>
            <circle r="${r}" fill="none" stroke="${k.cloud.lit}" stroke-width="3.4" stroke-linecap="round" transform="rotate(-90)"
                stroke-dasharray="${(C * Math.max(0, Math.min(1, q))).toFixed(1)} ${C.toFixed(1)}"/>
        </g>`;
    },

    // Пятно под прижатым пальцем.
    coachDot(x, y, p) {
        const k = gdPal();
        if (p <= 0.05) return '';
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(7 * p).toFixed(1)}" fill="${k.cloud.lit}" opacity="${(0.6 * p).toFixed(2)}" pointer-events="none"/>`;
    }
});
