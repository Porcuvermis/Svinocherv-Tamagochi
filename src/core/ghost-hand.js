// ================= ПОДСКАЗКА ЖЕСТА: ПРИЗРАЧНАЯ РУКА =================
// Одна на все игры: рисунок (рука, дорожка жеста, след, круги) и часы
// показа. ЧТО показать и КОГДА — решает мини-игра: сад — sloth-coach.js,
// кухня — gluttony-coach.js. Началось в саду; когда игрок попросил на кухне
// «точно так же», рисунок переехал сюда — двумя копиями они бы разошлись.
//
// Язык подсказки — «призрак»: всё молочно-белое, полупрозрачное, с тёмным
// подбоем для любого фона. Не неон (неон — ход работы, кольцо) и не
// материал (материал — кнопки): подсказку нельзя спутать ни с тем, ни с
// другим, и её не хочется нажимать.
const GhostHand = {
    // Во сколько раз рука на экране крупнее своего рисунка. В саду это
    // наезд камеры на грядку (GARDEN_ART.ZOOM): рука стоит внутри сцены.
    // Кто рисует вне сцены — увеличивает сам, чтобы рука была той же.
    K: 1.65,

    // ---------- ЧАСЫ ----------
    T: {
        appear: 240, press: 150, run: 440, dwell: 90, runs: 4, release: 220,
        pull: 620, top: 200, hold: 1500,
        gap: 600, gapLong: 1800, longAfter: 3,     // пауза между показами, со скольких — длинная
        // Задержки показа по опыту: [ни разу, один раз, два и больше].
        // start — шаг только начался, miss — касание мимо дела, idle —
        // начал и остановился.
        start: [250, 300, 450],
        miss: [150, 150, 200],
        idle: [900, 1100, 1600]
    },

    // Показ — отрезки по времени: { k, ms, u } или { k: 'run', ms, from, to }.
    // u — место на дорожке, 0…1 (у круга — обороты). k: appear, press, run,
    // dwell, hold (дуга удержания набирается), lift (палец приподняли), release.
    total(segs) { return segs.reduce((a, s) => a + s.ms, 0); },
    // Сколько прошло с начала показа; кончились показ и пауза — новый круг.
    beat(c, now) {
        let t = now - c.t0;
        if (t >= c.total + c.gap) {
            c.t0 += c.total + c.gap;
            c.cycles++;
            c.gap = c.cycles >= this.T.longAfter ? this.T.gapLong : this.T.gap;
            t = now - c.t0;
        }
        return t;
    },
    // Что делает рука в миг t. null — пауза между показами.
    at(segs, t) {
        let seg = null, acc = 0, down = null;
        for (const s of segs) {
            if (s.k === 'press') down = acc;           // круг касания — от начала нажатия
            if (t < acc + s.ms) { seg = s; break; }
            acc += s.ms;
        }
        if (!seg) return null;
        const q = Math.max(0, Math.min(1, (t - acc) / seg.ms));
        const s = { seg, q, u: seg.u, press: 1, alpha: 1, hover: 0, from: null, dir: 0, hold: -1,
                    ripple: down == null ? -1 : (t - down) / 380 };
        if (seg.k === 'appear') { s.press = 0; s.alpha = q; s.hover = 1 - q; }
        else if (seg.k === 'press') { s.press = q; }
        else if (seg.k === 'run') {
            const e = seg.ease === 'in' ? q * q * (2 - q * 0.6) / 1.4 : seg.ease === 'flat' ? q
                : q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
            s.u = seg.from + (seg.to - seg.from) * e;
            s.from = seg.from;
            s.dir = seg.to > seg.from ? 1 : -1;
        } else if (seg.k === 'hold') { s.hold = q; }
        else if (seg.k === 'lift') { s.press = 1 - Math.sin(Math.PI * Math.min(1, q * 1.1)); s.hover = 0.6 * Math.sin(Math.PI * q); }
        else if (seg.k === 'release') { s.press = 1 - q; s.alpha = 1 - q; s.hover = q; }
        return s;
    },

    // ---------- ДОРОЖКИ ----------
    // at(u) — точка и направление, d(u0, u1) — кусок пути для svg.
    line(a, b) {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        const at = u => ({ x: a.x + dx * u, y: a.y + dy * u, ux, uy });
        return { at, d: (p, q) => { const A = at(p), B = at(q); return `M${A.x.toFixed(1)} ${A.y.toFixed(1)} L${B.x.toFixed(1)} ${B.y.toFixed(1)}`; } };
    },
    sampled(at, step) {
        return { at, d: (p, q) => {
            const n = Math.max(1, Math.ceil(Math.abs(q - p) / step)), out = [];
            for (let i = 0; i <= n; i++) { const P = at(p + (q - p) * i / n); out.push(P.x.toFixed(1) + ' ' + P.y.toFixed(1)); }
            return 'M' + out.join(' L');
        } };
    },
    // Перенос: дуга, выгнутая вверх, — предмет поднимают и опускают.
    arc(a, b, bow) {
        const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - bow * 2 };
        return this.sampled(u => {
            const v = 1 - u, x = v * v * a.x + 2 * v * u * c.x + u * u * b.x, y = v * v * a.y + 2 * v * u * c.y + u * u * b.y;
            const dx = v * (c.x - a.x) + u * (b.x - c.x), dy = v * (c.y - a.y) + u * (b.y - c.y), l = Math.hypot(dx, dy) || 1;
            return { x, y, ux: dx / l, uy: dy / l };
        }, 0.05);
    },
    // По кругу: u — обороты, a0 — откуда начинают (радианы).
    ring(c, rx, ry, a0) {
        return this.sampled(u => {
            const a = a0 + u * Math.PI * 2, dx = -Math.sin(a) * rx, dy = Math.cos(a) * ry, l = Math.hypot(dx, dy) || 1;
            return { x: c.x + Math.cos(a) * rx, y: c.y + Math.sin(a) * ry, ux: dx / l, uy: dy / l };
        }, 0.03);
    },

    // ---------- РИСУНОК ----------
    // Призрачная рука: правая, тыльной стороной к нам, указательный палец
    // вытянут и касается экрана, остальные поджаты. Кончик пальца — в начале
    // координат, кисть уходит вправо вниз (так держат телефон правой рукой).
    //
    // Вся кисть — ОДИН контур: палец, костяшки, ладонь, запястье, большой
    // палец. Раньше она складывалась из отдельных фигур со своей обводкой у
    // каждой, и указательный палец выглядел приставленным (заметил игрок).
    // Внутри контура — только складки между пальцами, ноготь и тень сбоку.
    SHAPE: 'M-4.3 20.2 C-4.5 14.6 -4.4 6 -4 1.4 C-3.8 -1.8 -2.3 -3.3 0 -3.3 C2.3 -3.3 3.8 -1.8 4 1.4 C4.3 5.4 4.5 12.2 4.7 16 ' +
        'C5.5 14.3 7 13.5 8.7 13.8 C10.6 14.1 11.7 15.5 11.9 17.3 C12.7 16 14 15.4 15.4 15.7 C17.2 16.1 18.2 17.5 18.2 19.3 ' +
        'C18.9 18.5 20 18.2 21.1 18.7 C22.8 19.4 23.4 21 23.2 23 C22.9 26.2 22.6 29 21.8 32 C21.1 34.7 19.9 36.8 18.6 38.6 ' +
        'C18.4 41 18.5 43.2 18.9 45.4 C19.1 46.6 18.4 47.4 17.2 47.4 L5 47.4 C3.8 47.4 3.1 46.6 3.2 45.4 C3.4 43.4 3.4 41.6 3 39.8 ' +
        'C-0.4 37.6 -2.9 34.4 -5 31 C-6.8 28 -8.8 25.4 -10.7 22.8 C-12.1 20.8 -11.6 18.5 -9.7 17.7 C-8 17 -6.6 17.6 -5.6 18.8 Z',
    hand(press) {
        const k = PALETTE.ghost, p = press || 0, sh = 4.2 - 3 * p, d = this.SHAPE;
        // Контур и складки гаснут ВМЕСТЕ, одной группой: полупрозрачные
        // порознь, они темнели точками там, где складка входит в контур.
        return `<g transform="scale(${(1.3 - 0.1 * p).toFixed(3)}) rotate(-13)">
            <path d="${d}" transform="translate(${(sh * 0.7).toFixed(1)} ${sh.toFixed(1)})" fill="${k.ink}" opacity="0.22"/>
            <path d="${d}" fill="${k.lit}"/>
            <path d="M23.2 23 C22.9 26.2 22.6 29 21.8 32 C21.1 34.7 19.9 36.8 18.6 38.6 C18.4 41 18.5 43.2 18.9 45.4 C19.1 46.6 18.4 47.4 17.2 47.4 L5 47.4 C3.8 47.4 3.1 46.6 3.2 45.4 L3.3 42.2 C8 43.6 13.2 43 15.2 39 C17.6 34.2 19.2 29.6 19.4 23.2 C20.4 21.2 23 21 23.2 23 Z" fill="${k.mid}"/>
            <path d="M-2.3 1.8 C-2.3 -0.5 -1.4 -1.5 0 -1.5 C1.4 -1.5 2.3 -0.5 2.3 1.8 C2.3 3.8 1.6 4.7 0 4.7 C-1.6 4.7 -2.3 3.8 -2.3 1.8 Z" fill="${k.mid}"/>
            <g fill="none" stroke="${k.ink}" stroke-linecap="round" stroke-linejoin="round" opacity="0.58">
                <path d="M4.7 16 C4.9 18.6 4.9 21 4.6 23.2 M11.9 17.3 C12.1 19.6 12 21.6 11.6 23.8 M18.2 19.3 C18.3 21 18.2 22.6 17.8 24.4 M-4.3 20.2 C-4 22.6 -3.2 24.6 -1.8 26.4 M3.3 42 C8 43.2 14 43 18.4 41.6" stroke-width="0.8"/>
                <path d="${d}" stroke-width="1.4"/>
            </g>
        </g>`;
    },

    // Дорожка жеста. mode: 'both' — размах туда-обратно (наконечники на
    // обоих концах), 'one' — в одну сторону (три шеврона бегут к концу),
    // 'ring' — по кругу (шевроны бегут без остановки, концов нет). dir —
    // куда сейчас ведут (−1 к началу, 1 к концу, 0 — стоит): этот
    // наконечник ярче. Отметки на концах — сам размах: «отсюда — досюда».
    // under — во сколько раз гуще тёмный подбой: на светлой сцене белая
    // дорожка без него теряется.
    track(path, mode, dir, t, under) {
        const c = PALETTE.ghost.lit, ink = PALETTE.ghost.ink, m = under || 1;
        const head = (x, y, sx, sy, on) => {
            const nx = -sy, ny = sx, s = 7.5;
            const d = `M${(x - sx * s + nx * s).toFixed(1)} ${(y - sy * s + ny * s).toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)} L${(x - sx * s - nx * s).toFixed(1)} ${(y - sy * s - ny * s).toFixed(1)}`;
            return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round" opacity="${((on ? 0.32 : 0.16) * (m > 1 ? 1.6 : 1)).toFixed(2)}"/>
                <path d="${d}" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity="${on ? 1 : 0.55}"/>`;
        };
        const ex = 11;                         // наконечник выносится за отметку
        const a = path.at(0), b = path.at(1), seg = path.d(0, 1);
        const tick = (p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.4" fill="none" stroke="${ink}" stroke-width="4" opacity="${(0.22 * (m > 1 ? 1.6 : 1)).toFixed(2)}"/>
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.4" fill="${c}" fill-opacity="0.4" stroke="${c}" stroke-width="2"/>`;
        let heads = '';
        if (mode === 'both') {
            heads = head(b.x + b.ux * ex, b.y + b.uy * ex, b.ux, b.uy, dir > 0) + head(a.x - a.ux * ex, a.y - a.uy * ex, -a.ux, -a.uy, dir < 0);
        } else if (mode === 'one') {
            // Три шеврона бегут от начала к концу — «тяни туда».
            for (let j = 0; j < 3; j++) {
                const q = ((t || 0) / 700 + j / 3) % 1, p = path.at(0.2 + 0.8 * q);
                heads += `<g opacity="${(Math.sin(q * Math.PI)).toFixed(2)}">${head(p.x + p.ux * ex * q, p.y + p.uy * ex * q, p.ux, p.uy, true)}</g>`;
            }
        } else {
            for (let j = 0; j < 3; j++) { const p = path.at(((t || 0) / 2700 + j / 3) % 1); heads += head(p.x, p.y, p.ux, p.uy, true); }
        }
        return `<g pointer-events="none" fill="none">
            <path d="${seg}" stroke="${ink}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" opacity="${(0.12 * m).toFixed(2)}"/>
            <path d="${seg}" stroke="${c}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity="0.3"/>
            <path d="${seg}" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.1 6" opacity="0.95"/>
            ${mode === 'ring' ? '' : tick(a) + tick(b)}${heads}
        </g>`;
    },

    // След пальца по дорожке: от начала хода до кончика — плотная белая
    // полоса, к началу тает. id — свой у каждой игры: градиент чужого,
    // спрятанного экрана браузер может и не найти.
    comet(path, u0, u1, id) {
        const c = PALETTE.ghost.lit, a = path.at(u0), b = path.at(u1);
        return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}">
                <stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity="0.95"/></linearGradient></defs>
            <path d="${path.d(u0, u1)}" fill="none" stroke="url(#${id})" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
    },

    // Круг касания: расходится от кончика пальца в миг нажатия.
    ripple(x, y, q, under) {
        if (q <= 0 || q >= 1) return '';
        const r = (5 + 19 * q).toFixed(1), o = 0.9 * (1 - q);
        const back = under > 1 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="none" stroke="${PALETTE.ghost.ink}" stroke-width="${(6 * (1 - q) + 1).toFixed(2)}" opacity="${(o * 0.35).toFixed(2)}" pointer-events="none"/>` : '';
        return back + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="none" stroke="${PALETTE.ghost.lit}" stroke-width="${(3.2 * (1 - q) + 0.4).toFixed(2)}" opacity="${o.toFixed(2)}" pointer-events="none"/>`;
    },

    // Удержание: под пальцем пятно касания и дуга, которая набирается,
    // пока держат, — «не отпускай».
    holdArc(x, y, q, under) {
        const k = PALETTE.ghost, r = 19, C = 2 * Math.PI * r;
        return `<g pointer-events="none" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
            <circle r="${r}" fill="${k.lit}" fill-opacity="0.16" stroke="${k.ink}" stroke-width="${under > 1 ? 7 : 5}" stroke-opacity="${(0.12 * (under || 1)).toFixed(2)}"/>
            <circle r="${r}" fill="none" stroke="${k.lit}" stroke-width="2" opacity="0.35"/>
            <circle r="${r}" fill="none" stroke="${k.lit}" stroke-width="3.4" stroke-linecap="round" transform="rotate(-90)"
                stroke-dasharray="${(C * Math.max(0, Math.min(1, q))).toFixed(1)} ${C.toFixed(1)}"/>
        </g>`;
    },

    // Пятно под прижатым пальцем.
    dot(x, y, p) {
        if (p <= 0.05) return '';
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(7 * p).toFixed(1)}" fill="${PALETTE.ghost.lit}" opacity="${(0.6 * p).toFixed(2)}" pointer-events="none"/>`;
    },

    // Весь кадр: s — что делает рука (at), path — дорожка, mode — какая
    // (нет — касание или удержание на месте), t — для бегущих шевронов, id —
    // имя градиента следа, under — подбой (track).
    frame(s, path, mode, t, id, under) {
        const p = path.at(s.u), out = [];
        if (mode) out.push(this.track(path, mode, s.dir, t, under));
        // По кругу след — хвост в треть оборота, а не весь путь.
        if (s.from != null) out.push(this.comet(path, mode === 'ring' ? Math.max(s.from, s.u - 0.33) : s.from, s.u, id));
        if (s.hold >= 0) out.push(this.holdArc(p.x, p.y, s.hold, under));
        out.push(this.ripple(p.x, p.y, s.ripple, under), this.dot(p.x, p.y, s.press));
        out.push(`<g transform="translate(${(p.x + s.hover * 7).toFixed(1)} ${(p.y - s.hover * 9).toFixed(1)})">${this.hand(s.press)}</g>`);
        return `<g opacity="${(0.94 * s.alpha).toFixed(2)}">${out.join('')}</g>`;
    }
};

if (typeof window !== 'undefined') window.GhostHand = GhostHand;
