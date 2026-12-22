// ================= САД: ФОН, ПЕЧЁННЫЙ В ХОЛСТЫ =================
// docs/plan/33-sloth-redraw.md, задача 1.
//
// ---------- ПОЧЕМУ ХОЛСТЫ, А НЕ SVG ----------
// Фон сада неподвижен: небо, дали, деревья, газон не меняются ни от работы,
// ни от времени. А грядки перерисовываются раз в секунду (растение растёт), и
// пока фон лежал в том же svg, каждая такая перерисовка тащила за собой и
// его: любая правка внутри svg перекрашивает его холст (docs/bench/art.md,
// «Дёшево, а выглядит дорого»). Плоскому фону это ничего не стоило, богатому —
// стоит кадров.
//
// Поэтому фон рисуется SVG-строками, как и всё в саду, но ОДИН раз печётся в
// холсты при открытии сада. Холсты лежат ПОД svg участка, и камера двигает их
// css-трансформацией — видеокарта, без перерисовки. Доли хода у слоёв те же,
// что были у групп svg (GARDEN_ART.LAYERS), и перевод тот же
// (layerTransform): палец по-прежнему считается в координатах переднего слоя.
//
// Газон и земля за изгородью — ПЛИТКИ: однородную фактуру незачем печь на
// всю длину участка (2,5 тысячи единиц), хватает куска в две грядки, который
// холст повторяет. Память — главный риск (алчность падала от неё, план 31):
// разрешение каждого слоя ограничено (PX), холсты отпускаются при закрытии.
//
// ---------- СВЕТ ----------
// Один на всю сцену: низкое солнце слева сверху. Блик — на левом верхнем
// скате, тень — вправо вниз, у всех в одну сторону. Дальние слои уходят в
// дымку цветом (gdMix к haze), а не прозрачностью.
const GardenBackdrop = {
    // Точек холста на единицу сцены — ПОТОЛОК слоя. Нужное разрешение —
    // зум камеры × масштаб экрана; дальше его потолок: дальний слой в дымке и
    // так мягкий, его чёткость не видна, а память стоит.
    PX: { sky: 1.6, mid: 2.4, ground: 2.6, near: 2.8, lawn: 3.2 },
    TILE: { ground: 520, lawn: 476 },
    // Линия, на которой стоит ближний фон (выше грядок, см. GARDEN_ART).
    get BASE() { return GARDEN_ART.SOIL_Y - 104; },

    // Слои снизу вверх. factor — доля хода камеры (та же, что в LAYERS).
    specs(bedCount) {
        const A = GARDEN_ART;
        const W = (f) => A.layerW(bedCount, f);
        return [
            { key: 'sky',    factor: 0.08, x0: -60, y0: 200, w: W(0.08) + 120, h: 248, art: (s) => this.sky(s) },
            { key: 'mid',    factor: 0.28, x0: -60, y0: 350, w: W(0.28) + 120, h: 200, art: (s) => this.mid(s) },
            { key: 'ground', factor: 0.55, tile: this.TILE.ground, y0: 486, h: 160, art: (s) => this.groundTile(s) },
            { key: 'near',   factor: 0.55, x0: -60, y0: 250, w: W(0.55) + 120, h: 300, art: (s) => this.near(s) },
            { key: 'lawn',   factor: 1,    tile: this.TILE.lawn, y0: 570, h: 230, art: (s) => this.lawnTile(s) }
        ];
    },

    // ---------- ПЕЧЬ ----------
    // Разрешение: зум × масштаб экрана × точек на единицу, но не выше потолка.
    pxFor(key) {
        const st = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--stage-scale')) || 1;
        const want = (window.devicePixelRatio || 1) * st * GARDEN_ART.ZOOM;
        return Math.max(1, Math.min(this.PX[key], want));
    },

    // SVG-строка → картинка → холст. Собственный размер картинки = размер
    // холста: браузер растрирует svg в его родном размере, и растянутый потом
    // рисунок вышел бы мылом.
    raster(inner, x0, y0, w, h, W, H) {
        return new Promise((done) => {
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"
                viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" preserveAspectRatio="none">${inner}</svg>`;
            const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
            const im = new Image();
            im.onload = () => { URL.revokeObjectURL(url); done(im); };
            im.onerror = () => { URL.revokeObjectURL(url); done(null); };
            im.src = url;
        });
    },

    canvases: null,
    _bakeP: null,
    _bakedFor: null,

    // Печёт все слои (обещание). Повторный вызов с тем же числом грядок и
    // разрешением отдаёт готовое.
    bake(bedCount) {
        const sig = bedCount + ':' + this.pxFor('near').toFixed(2);
        if (this._bakeP && this._bakedFor === sig) return this._bakeP;
        this._bakedFor = sig;
        const run = this._run = (this._run || 0) + 1;
        const out = {};
        this._bakeP = (async () => {
            // Снимок персонажа для гамака — до ближнего слоя (рисунок слоя
            // синхронный, а снимок ждёт кадра рендерера).
            this._snapNow = await this.wormSnap();
            for (const sp of this.specs(bedCount)) {
                if (run !== this._run) return null;
                const px = this.pxFor(sp.key);
                if (sp.tile) {
                    // Плитка: ширина в точках — целая, иначе на стыке повторов
                    // пиксель делится и шов виден.
                    const T = sp.tile, Wt = Math.round(T * px), pxT = Wt / T, Ht = Math.round(sp.h * pxT);
                    const im = await this.raster(sp.art(sp), 0, sp.y0, T, sp.h, Wt, Ht);
                    const reps = Math.ceil((GARDEN_ART.viewW() + 8) / T) + 1;
                    const cv = document.createElement('canvas');
                    cv.width = Wt * reps; cv.height = Ht;
                    if (im) for (let k = 0; k < reps; k++) cv.getContext('2d').drawImage(im, k * Wt, 0, Wt, Ht);
                    out[sp.key] = { cv, sp, x0: 0, w: T * reps, px: pxT };
                } else {
                    const Wc = Math.round(sp.w * px), Hc = Math.round(sp.h * px);
                    const im = await this.raster(sp.art(sp), sp.x0, sp.y0, sp.w, sp.h, Wc, Hc);
                    const cv = document.createElement('canvas');
                    cv.width = Wc; cv.height = Hc;
                    if (im) cv.getContext('2d').drawImage(im, 0, 0, Wc, Hc);
                    out[sp.key] = { cv, sp, x0: sp.x0, w: sp.w, px };
                }
            }
            if (run !== this._run) return null;
            this.canvases = out;
            return out;
        })();
        return this._bakeP;
    },

    // ---------- НА ЭКРАН ----------
    // Обёртка повторяет посадку svg участка (viewBox 390×844,
    // xMidYMid slice): холсты встают ровно туда, где были группы слоёв.
    host: null,
    stageEl: null,
    mount(host) {
        this.host = host;
        if (!this.canvases) return;
        if (!this.stageEl) {
            this.stageEl = document.createElement('div');
            this.stageEl.className = 'gd-back-stage';
            host.appendChild(this.stageEl);
        }
        this.stageEl.textContent = '';
        Object.keys(this.canvases).forEach(key => {
            const c = this.canvases[key];
            c.cv.className = 'gd-back-layer';
            c.cv.dataset.layer = key;
            c.cv.style.width = c.w + 'px';
            c.cv.style.height = c.sp.h + 'px';
            this.stageEl.appendChild(c.cv);
        });
        this.fit();
    },

    fit() {
        if (!this.host || !this.stageEl) return;
        const cw = this.host.clientWidth, ch = this.host.clientHeight;
        if (!cw || !ch) return;
        const s = Math.max(cw / STAGE_W, ch / STAGE_H);
        this.stageEl.style.transform =
            `translate(${((cw - STAGE_W * s) / 2).toFixed(2)}px, ${((ch - STAGE_H * s) / 2).toFixed(2)}px) scale(${s.toFixed(4)})`;
    },

    // Камера: та же формула, что у svg-слоёв (GARDEN_ART.layerTransform), —
    // сдвиг на долю хода, зум вокруг линии земли.
    place(camX) {
        if (!this.canvases) return;
        const Z = GARDEN_ART.ZOOM, zy = GARDEN_ART.zoomY();
        Object.keys(this.canvases).forEach(key => {
            const c = this.canvases[key], f = c.sp.factor;
            let x0 = c.x0;
            if (c.sp.tile) {
                // Плитка встаёт так, чтобы её повтор накрыл видимое.
                x0 = Math.floor((camX * f - 2) / c.sp.tile) * c.sp.tile;
            }
            const tx = -camX * f * Z, ty = zy * (1 - Z);
            c.cv.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${Z}) ` +
                                   `translate(${x0.toFixed(2)}px, ${c.sp.y0}px)`;
        });
    },

    // Закрыли сад — память обратно. Холсты обнуляются, а не просто
    // выпадают из документа: на iPhone память холста отпускается по размеру.
    release() {
        this._run = (this._run || 0) + 1;
        if (this.canvases) Object.keys(this.canvases).forEach(k => { const cv = this.canvases[k].cv; cv.width = cv.height = 0; cv.remove(); });
        this.canvases = null;
        this._bakeP = null;
        this._bakedFor = null;
        // Следующий вход снимет персонажа заново: он мог вырасти или
        // поменять облик, пока сад был закрыт.
        this._wormSnap = null;
        this._snapNow = null; this._layNow = null;
    },

    // ---------- НЕБО ----------
    sky(sp) {
        const k = PALETTE.garden, H = GARDEN_ART.SKY_H;
        const x0 = sp.x0, x1 = sp.x0 + sp.w;
        const rng = gdRng(11);
        const out = [`<defs>
            <linearGradient id="sk" x1="0" y1="${sp.y0}" x2="0" y2="${H + 4}" gradientUnits="userSpaceOnUse">
                <stop offset="0"    stop-color="${k.dusk.zenith}"/>
                <stop offset="0.42" stop-color="${k.dusk.high}"/>
                <stop offset="0.8"  stop-color="${k.dusk.low}"/>
                <stop offset="1"    stop-color="${k.dusk.horizon}"/>
            </linearGradient>
            <radialGradient id="sun-g" cx="95" cy="376" r="210" gradientUnits="userSpaceOnUse">
                <stop offset="0"    stop-color="${k.sun.glow}" stop-opacity="0.75"/>
                <stop offset="0.25" stop-color="${k.sun.glow}" stop-opacity="0.32"/>
                <stop offset="1"    stop-color="${k.sun.glow}" stop-opacity="0"/>
            </radialGradient>
        </defs>`,
        `<rect x="${x0}" y="${sp.y0}" width="${sp.w}" height="${sp.h}" fill="url(#sk)"/>`,
        `<rect x="${x0}" y="${sp.y0}" width="${sp.w}" height="${sp.h}" fill="url(#sun-g)"/>`];

        // Облака: кучевые, плоское дно, тёплый освещённый верх слева и
        // сиреневая тень снизу справа. Ближе к горизонту — мельче и теплее.
        const n = Math.ceil(sp.w / 105);
        for (let i = 0; i < n; i++) {
            const cx = x0 + 40 + i * (sp.w - 60) / n + rng() * 40;
            const cy = 262 + rng() * 92;
            const w = 34 + rng() * 40 * (1 - (cy - 262) / 140);
            out.push(this.cloud(cx, cy, w, rng, i, (cy - 262) / 92));
        }

        // Солнце: диск низко слева. Ядро и кольцо — поверх облаков у
        // горизонта: за облаком оно бы терялось, а оно — источник всего света.
        out.push(`<circle cx="95" cy="376" r="24" fill="${k.sun.core}" opacity="0.45"/>
                  <circle cx="95" cy="376" r="15" fill="${k.sun.core}"/>`);
        // Две птицы далеко: живая точка на пустом небе.
        out.push(`<path d="M232 300 q4 -4 7 0 q3 -4 7 0 M258 312 q3 -3 5 0 q2 -3 5 0"
                        fill="none" stroke="${gdMix(PALETTE.ink, k.dusk.high, 0.55)}" stroke-width="0.9" stroke-linecap="round"/>`);
        return out.join('');
    },

    cloud(cx, cy, w, rng, i, low) {
        const k = PALETTE.garden;
        const puffs = [];
        const m = 4 + Math.floor(rng() * 3);
        for (let j = 0; j < m; j++) {
            const t = m === 1 ? 0.5 : j / (m - 1);
            const r = w * (0.22 + 0.2 * Math.sin(Math.PI * t) + rng() * 0.08);
            puffs.push({ x: cx - w * 0.55 + t * w * 1.1, y: cy - r * (0.55 + rng() * 0.25), r });
        }
        const circ = (dx, dy, mul, fill, op) => puffs.map(p =>
            `<circle cx="${(p.x + dx * p.r).toFixed(1)}" cy="${(p.y + dy * p.r).toFixed(1)}" r="${(p.r * mul).toFixed(1)}" fill="${fill}"${op ? ` opacity="${op}"` : ''}/>`).join('');
        // У горизонта облако теплее: его подсвечивает низкое солнце.
        const lit = gdMix(k.cloud.lit, k.sun.glow, 0.18 + low * 0.25);
        const shade = gdMix(k.cloud.shade, k.dusk.low, low * 0.4);
        return `<g opacity="${(0.96 - low * 0.18).toFixed(2)}">
            <clipPath id="cl${i}"><rect x="${cx - w * 2}" y="${cy - w * 2}" width="${w * 4}" height="${w * 2}"/></clipPath>
            <g clip-path="url(#cl${i})">
                ${circ(0, 0, 1, shade)}
                ${circ(-0.1, -0.16, 0.9, k.cloud.mid)}
                ${circ(-0.2, -0.3, 0.68, lit)}
            </g>
            <path d="M${(cx - w * 0.62).toFixed(1)} ${cy} H${(cx + w * 0.66).toFixed(1)}" stroke="${shade}" stroke-width="2.2" stroke-linecap="round" opacity="0.6"/>
        </g>`;
    },

    // ---------- ДАЛИ: ХОЛМЫ, ПОЛЯ, ЛЕС ----------
    ridgePath(x0, x1, base, amp, scale, seed, bottom) {
        const n = gdNoise(seed);
        let d = `M${x0} ${bottom}`;
        for (let x = x0; x <= x1 + 6; x += 6) d += ` L${x} ${(base + amp * n(x / scale)).toFixed(1)}`;
        return d + ` L${x1 + 6} ${bottom} Z`;
    },

    mid(sp) {
        const k = PALETTE.garden, H = GARDEN_ART.SKY_H, haze = k.haze;
        const x0 = sp.x0, x1 = sp.x0 + sp.w;
        const rng = gdRng(23);
        const out = [];
        // Земля до низа холста: на неё ложится всё остальное.
        out.push(`<defs>
            <linearGradient id="md-g" x1="0" y1="${H}" x2="0" y2="${sp.y0 + sp.h}" gradientUnits="userSpaceOnUse">
                <stop offset="0"   stop-color="${gdMix(k.lawn[300], haze, 0.5)}"/>
                <stop offset="0.5" stop-color="${gdMix(k.lawn[300], haze, 0.22)}"/>
                <stop offset="1"   stop-color="${k.lawn[300]}"/>
            </linearGradient>
            <clipPath id="hb"><path d="${this.ridgePath(x0, x1, 414, 12, 70, 5, H + 2)}"/></clipPath>
        </defs>`);

        // Дальняя гряда — почти дымка.
        out.push(`<path d="${this.ridgePath(x0, x1, 398, 17, 110, 3, H + 2)}" fill="${gdMix(k.hill.far, haze, 0.42)}"/>`);
        // Средняя гряда — лоскутами полей. Лоскут — косой четырёхугольник:
        // поля лежат на склоне, их границы уходят в даль, а не стоят столбом.
        out.push(`<path d="${this.ridgePath(x0, x1, 414, 12, 70, 5, H + 2)}" fill="${gdMix(k.hill.mid, haze, 0.3)}"/>`);
        const fieldC = [k.field.wheat, k.field.meadow, k.field.plough, k.hill.mid, k.field.straw];
        const patches = [];
        for (let x = x0 - 40, j = 0; x < x1 + 40; j++) {
            const w = 30 + rng() * 60, sk = -14 + rng() * 28;
            const c = gdMix(fieldC[Math.floor(rng() * fieldC.length)], haze, 0.4);
            patches.push(`<path d="M${x.toFixed(0)} 392 L${(x + w).toFixed(0)} 392 L${(x + w + sk).toFixed(0)} ${H + 2} L${(x + sk).toFixed(0)} ${H + 2} Z" fill="${c}" opacity="0.75"/>`);
            // Живая изгородь по меже: точки крон, а не линия.
            for (let y = 398; y < H; y += 3.2) {
                const t = (y - 392) / (H + 2 - 392);
                patches.push(`<circle cx="${(x + sk * t).toFixed(1)}" cy="${y.toFixed(1)}" r="${(1 + t * 0.7).toFixed(2)}" fill="${gdMix(k.field.hedge, haze, 0.45)}"/>`);
            }
            x += w;
        }
        out.push(`<g clip-path="url(#hb)">${patches.join('')}</g>`);

        // Мельница и хутор на гряде — мелко, в дымке: глазу есть за что
        // зацепиться, но спорить с участком им нечем.
        const ridge = gdNoise(5);
        const yAt = (x) => 414 + 12 * ridge(x / 70);
        const mx = x0 + sp.w * 0.34, my = yAt(mx) + 3;
        const far = (c) => gdMix(c, haze, 0.45);
        out.push(`<g>
            <path d="M${mx - 4} ${my} L${mx - 2.4} ${my - 17} L${mx + 2.4} ${my - 17} L${mx + 4} ${my} Z" fill="${far(k.stone[300])}"/>
            <path d="M${mx - 3} ${my - 17} Q${mx} ${my - 21} ${mx + 3} ${my - 17} Z" fill="${far(k.bark[500])}"/>
            <g transform="translate(${mx} ${my - 17}) rotate(22)" fill="${far(k.plank[300])}">
                <rect x="-0.8" y="-13" width="1.6" height="26"/><rect x="-13" y="-0.8" width="26" height="1.6"/>
            </g>
        </g>`);
        const hx = x0 + sp.w * 0.71, hy = yAt(hx) + 4;
        out.push(`<g>
            <rect x="${hx - 6}" y="${hy - 6}" width="12" height="6" fill="${far(k.enamel[300])}"/>
            <path d="M${hx - 7.5} ${hy - 6} L${hx} ${hy - 11} L${hx + 7.5} ${hy - 6} Z" fill="${far(k.bloom.red)}"/>
            <circle cx="${hx + 11}" cy="${hy - 5}" r="5" fill="${far(k.leaf[700])}"/>
        </g>`);

        // Лесополоса на самом горизонте: кроны с освещённой шапкой слева.
        const crowns = [], caps = [];
        const fn = gdNoise(9);
        for (let x = x0; x < x1 + 10; x += 5 + rng() * 4) {
            const r = 5 + rng() * 6 + 3 * Math.max(0, fn(x / 40));
            const y = H + 1 - r * 0.7;
            crowns.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`);
            caps.push(`<circle cx="${(x - r * 0.28).toFixed(1)}" cy="${(y - r * 0.3).toFixed(1)}" r="${(r * 0.55).toFixed(1)}"/>`);
        }
        out.push(`<g fill="${gdMix(k.leaf[700], haze, 0.34)}">${crowns.join('')}</g>`);
        out.push(`<g fill="${gdMix(k.leaf[300], haze, 0.38)}" opacity="0.75">${caps.join('')}</g>`);

        // Луг до ближнего фона.
        out.push(`<rect x="${x0}" y="${H}" width="${sp.w}" height="${sp.y0 + sp.h - H}" fill="url(#md-g)"/>`);
        // Полоса скошенного луга и пара стогов: даль между лесом и изгородью
        // иначе пустая.
        for (let i = 0; i < Math.ceil(sp.w / 140); i++) {
            const sx = x0 + 50 + i * 140 + rng() * 60, sy = 446 + rng() * 22, s = 0.7 + (sy - 446) / 40;
            out.push(`<g transform="translate(${sx.toFixed(0)} ${sy.toFixed(0)}) scale(${s.toFixed(2)})">
                <ellipse cx="3" cy="0" rx="10" ry="2" fill="${gdA(k.shadow, 0.18)}"/>
                <path d="M-8 0 Q-8 -11 0 -12 Q8 -11 8 0 Z" fill="${gdMix(k.field.straw, haze, 0.25)}"/>
                <path d="M-6 -2 Q-6 -9 -1 -10" fill="none" stroke="${gdMix(k.field.wheat, haze, 0.1)}" stroke-width="1.4"/>
            </g>`);
        }
        const tufts = [];
        for (let i = 0; i < sp.w / 4; i++) {
            const tx = x0 + rng() * sp.w, ty = H + 6 + Math.pow(rng(), 0.7) * (sp.y0 + sp.h - H - 6);
            const t = (ty - H) / (sp.y0 + sp.h - H);
            tufts.push(`<path d="M${tx.toFixed(1)} ${ty.toFixed(1)} l${(-0.6 - t).toFixed(1)} ${(-1.5 - 3 * t).toFixed(1)} M${tx.toFixed(1)} ${ty.toFixed(1)} l${(0.6 + t).toFixed(1)} ${(-1.3 - 3 * t).toFixed(1)}"/>`);
        }
        out.push(`<g fill="none" stroke="${gdMix(k.lawn[500], haze, 0.2)}" stroke-width="0.7" stroke-linecap="round" opacity="0.7">${tufts.join('')}</g>`);
        return out.join('');
    },

    // ---------- ЗЕМЛЯ ЗА ИЗГОРОДЬЮ (плитка, доля 0.55) ----------
    // Верх растворяется: выше изгороди земля — дальний луг из слоя mid, и
    // ровный срез плитки был бы виден швом.
    groundTile(sp) {
        const k = PALETTE.garden, T = sp.tile, y0 = sp.y0, y1 = sp.y0 + sp.h;
        const rng = gdRng(57);
        const wrap = (fn) => [-T, 0, T].map(dx => fn(dx)).join('');
        const out = [`<defs>
            <linearGradient id="gt-g" x1="0" y1="${y0}" x2="0" y2="${y1}" gradientUnits="userSpaceOnUse">
                <stop offset="0"    stop-color="${gdMix(k.lawn[300], k.haze, 0.2)}"/>
                <stop offset="0.45" stop-color="${k.lawn[300]}"/>
                <stop offset="1"    stop-color="${k.lawn[500]}"/>
            </linearGradient>
            <linearGradient id="gt-m" x1="0" y1="${y0}" x2="0" y2="${y0 + 22}" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/>
            </linearGradient>
            <mask id="gt-k"><rect x="-10" y="${y0}" width="${T + 20}" height="${sp.h}" fill="url(#gt-m)"/></mask>
        </defs><g mask="url(#gt-k)">`,
        `<rect x="-10" y="${y0}" width="${T + 20}" height="${sp.h}" fill="url(#gt-g)"/>`];
        // Солнечные пятна и тень облака: луг не одного тона.
        for (let i = 0; i < 6; i++) {
            const cx = rng() * T, cy = y0 + 30 + rng() * 90, rx = 30 + rng() * 50;
            const c = i % 2 ? k.lawn[100] : k.lawn[700];
            out.push(wrap(dx => `<ellipse cx="${(cx + dx).toFixed(0)}" cy="${cy.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${(rx * 0.2).toFixed(0)}" fill="${c}" opacity="0.16"/>`));
        }
        const strokes = [];
        for (let i = 0; i < 340; i++) {
            const gx = rng() * T, gy = y0 + 18 + Math.pow(rng(), 0.8) * (sp.h - 18);
            const t = (gy - y0) / sp.h, h = 2 + t * 5;
            const lean = (rng() * 2 - 1) * 1.6;
            const c = rng() < 0.3 ? k.lawn[100] : (rng() < 0.6 ? k.lawn[700] : k.lawn[500]);
            strokes.push(wrap(dx => `<path d="M${(gx + dx).toFixed(1)} ${gy.toFixed(1)} q${(lean * 0.3).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${lean.toFixed(1)} ${(-h).toFixed(1)}" stroke="${c}"/>`));
        }
        out.push(`<g fill="none" stroke-width="0.8" stroke-linecap="round" opacity="0.8">${strokes.join('')}</g>`);
        const dots = [];
        const tints = [k.bloom.white, k.bloom.yellow, k.bloom.violet, k.bloom.white];
        for (let i = 0; i < 26; i++) {
            const fx = rng() * T, fy = y0 + 30 + rng() * (sp.h - 40), c = tints[i % tints.length];
            dots.push(wrap(dx => `<circle cx="${(fx + dx).toFixed(1)}" cy="${fy.toFixed(1)}" r="${(0.9 + (fy - y0) / sp.h).toFixed(2)}" fill="${c}"/>`));
        }
        out.push(dots.join(''));
        out.push('</g>');
        return out.join('');
    },

    // ---------- ГАЗОН ПЕРЕДНЕГО ПЛАНА (плитка, доля 1) ----------
    // То, по чему ходят: крупные кочки с освещёнными кончиками, клевер,
    // ромашки, камушки, пара опавших листьев — те же листья, что в рамке.
    lawnTile(sp) {
        const k = PALETTE.garden, T = sp.tile, y0 = sp.y0, y1 = sp.y0 + sp.h;
        const rng = gdRng(71);
        const wrap = (fn) => [-T, 0, T].map(dx => fn(dx)).join('');
        const out = [`<defs>
            <linearGradient id="lw-g" x1="0" y1="${y0}" x2="0" y2="${y1}" gradientUnits="userSpaceOnUse">
                <stop offset="0"   stop-color="${k.lawn[300]}"/>
                <stop offset="0.3" stop-color="${k.lawn[500]}"/>
                <stop offset="1"   stop-color="${gdMix(k.lawn[700], k.lawn[900], 0.4)}"/>
            </linearGradient>
            <linearGradient id="lw-m" x1="0" y1="${y0}" x2="0" y2="${y0 + 26}" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/>
            </linearGradient>
            <mask id="lw-k"><rect x="-10" y="${y0}" width="${T + 20}" height="${sp.h}" fill="url(#lw-m)"/></mask>
        </defs><g mask="url(#lw-k)">`,
        `<rect x="-10" y="${y0}" width="${T + 20}" height="${sp.h}" fill="url(#lw-g)"/>`];

        // Полосы стрижки: косые, едва заметные — газон ухожен, но лень его
        // косить уже неделю.
        for (let i = 0; i < 4; i++) {
            const x = i * T / 4;
            out.push(wrap(dx => `<path d="M${(x + dx).toFixed(0)} ${y0} h${T / 8} l-40 ${sp.h} h${-T / 8} Z" fill="${k.lawn[100]}" opacity="0.07"/>`));
        }
        // Пятна: тень и свет.
        for (let i = 0; i < 7; i++) {
            const cx = rng() * T, cy = y0 + 40 + rng() * (sp.h - 50), rx = 24 + rng() * 40;
            const c = i % 3 ? k.lawn[700] : k.lawn[100];
            out.push(wrap(dx => `<ellipse cx="${(cx + dx).toFixed(0)}" cy="${cy.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${(rx * 0.3).toFixed(0)}" fill="${c}" opacity="0.13"/>`));
        }
        // Мелкая трава по всему полю.
        const fine = [];
        for (let i = 0; i < 520; i++) {
            const gx = rng() * T, gy = y0 + 16 + Math.pow(rng(), 0.85) * (sp.h - 16);
            const t = (gy - y0) / sp.h, h = 2.4 + t * 6;
            const lean = (rng() * 2 - 1) * 2;
            const c = rng() < 0.35 ? k.lawn[300] : k.lawn[700];
            fine.push(wrap(dx => `<path d="M${(gx + dx).toFixed(1)} ${gy.toFixed(1)} q${(lean * 0.3).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${lean.toFixed(1)} ${(-h).toFixed(1)}" stroke="${c}"/>`));
        }
        out.push(`<g fill="none" stroke-width="0.75" stroke-linecap="round" opacity="0.75">${fine.join('')}</g>`);

        // Камушки: свет слева сверху, тень справа.
        for (let i = 0; i < 9; i++) {
            const px = rng() * T, py = y0 + 30 + rng() * (sp.h - 40), r = 1.6 + rng() * 2.4 * (0.6 + (py - y0) / sp.h);
            out.push(wrap(dx => `<g transform="translate(${(px + dx).toFixed(1)} ${py.toFixed(1)})">
                <ellipse cx="${(r * 0.5).toFixed(1)}" cy="${(r * 0.45).toFixed(1)}" rx="${(r * 1.2).toFixed(1)}" ry="${(r * 0.5).toFixed(1)}" fill="${gdA(k.shadow, 0.25)}"/>
                <ellipse rx="${r.toFixed(1)}" ry="${(r * 0.7).toFixed(1)}" fill="${k.stone[500]}"/>
                <ellipse cx="${(-r * 0.3).toFixed(1)}" cy="${(-r * 0.25).toFixed(1)}" rx="${(r * 0.5).toFixed(1)}" ry="${(r * 0.3).toFixed(1)}" fill="${k.stone[100]}" opacity="0.8"/>
            </g>`));
        }

        // Клевер: россыпь трилистников.
        for (let i = 0; i < 8; i++) {
            const cx = rng() * T, cy = y0 + 34 + rng() * (sp.h - 44), s = 0.7 + (cy - y0) / sp.h * 0.8;
            const leaves = [];
            for (let j = 0; j < 5; j++) {
                const lx = (rng() * 2 - 1) * 9, ly = (rng() * 2 - 1) * 3;
                leaves.push(`<g transform="translate(${lx.toFixed(1)} ${ly.toFixed(1)})">
                    <circle cx="-1.3" cy="-0.6" r="1.5"/><circle cx="1.3" cy="-0.6" r="1.5"/><circle cx="0" cy="-2.2" r="1.5"/></g>`);
            }
            out.push(wrap(dx => `<g transform="translate(${(cx + dx).toFixed(1)} ${cy.toFixed(1)}) scale(${s.toFixed(2)})" fill="${k.lawn[300]}" stroke="${k.lawn[700]}" stroke-width="0.4">${leaves.join('')}</g>`));
        }
        // Ромашки.
        for (let i = 0; i < 12; i++) {
            const fx = rng() * T, fy = y0 + 30 + rng() * (sp.h - 40), s = 0.6 + (fy - y0) / sp.h * 0.9;
            const petals = [0, 1, 2, 3, 4, 5, 6].map(j => `<ellipse cx="0" cy="-2.3" rx="0.9" ry="1.9" transform="rotate(${j * 51.4})"/>`).join('');
            out.push(wrap(dx => `<g transform="translate(${(fx + dx).toFixed(1)} ${fy.toFixed(1)}) scale(${s.toFixed(2)})">
                <path d="M0 0 v5" stroke="${k.lawn[700]}" stroke-width="0.6"/>
                <g fill="${k.bloom.white}" stroke="${gdMix(k.bloom.white, k.lawn[700], 0.5)}" stroke-width="0.25">${petals}</g>
                <circle r="1.3" fill="${k.bloom.yellow}"/>
            </g>`));
        }
        // Кочки: пучок лезвий, левые (к солнцу) светлее.
        const tufts = [];
        for (let i = 0; i < 70; i++) {
            const cx = rng() * T, cy = y0 + 24 + Math.pow(rng(), 0.7) * (sp.h - 30);
            const s = 0.55 + (cy - y0) / sp.h * 1.1, nb = 4 + Math.floor(rng() * 4);
            const blades = [];
            for (let j = 0; j < nb; j++) {
                const a = -1 + 2 * j / (nb - 1), h = (7 + rng() * 7) * (1 - Math.abs(a) * 0.35);
                const c = a < -0.2 ? k.lawn[100] : (a < 0.4 ? k.lawn[300] : k.lawn[700]);
                blades.push(`<path d="M${(a * 2.4).toFixed(1)} 0 q${(a * 2).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${(a * 5 + (rng() - 0.5) * 2).toFixed(1)} ${(-h).toFixed(1)}" stroke="${c}"/>`);
            }
            tufts.push(wrap(dx => `<g transform="translate(${(cx + dx).toFixed(1)} ${cy.toFixed(1)}) scale(${s.toFixed(2)})">
                <ellipse cx="2" cy="0.4" rx="5" ry="1.2" fill="${gdA(k.shadow, 0.16)}"/>${blades.join('')}</g>`));
        }
        out.push(`<g fill="none" stroke-width="1.1" stroke-linecap="round">${tufts.join('')}</g>`);
        // Опавшие листья.
        const lc = [k.bloom.orange, k.bloom.yellow, k.leaf[300], k.bloom.red];
        for (let i = 0; i < 6; i++) {
            const lx = rng() * T, ly = y0 + 40 + rng() * (sp.h - 50), rot = rng() * 360, c = lc[i % lc.length];
            out.push(wrap(dx => `<g transform="translate(${(lx + dx).toFixed(1)} ${ly.toFixed(1)}) rotate(${rot.toFixed(0)}) scale(1, 0.55)">
                <path d="M-5 0 Q-1 -4 5 0 Q-1 4 -5 0 Z" fill="${c}" stroke="${gdMix(c, k.shadow, 0.45)}" stroke-width="0.4"/>
                <path d="M-5 0 H4" stroke="${gdMix(c, k.shadow, 0.35)}" stroke-width="0.35"/></g>`));
        }
        out.push('</g>');
        return out.join('');
    },
};

if (typeof window !== 'undefined') window.GardenBackdrop = GardenBackdrop;
