// ================= КУХНЯ: ПОТОК ВАРЕВА — СТРУЯ, УДАР, БРЫЗГИ, ПАР =================
// План 35, п. 13. Игрок о прежней струе: «абсолютно плоская, неинтересная, не
// выглядит как поток из кастрюли, жидкость на жидкость не похожа», а
// расплёскивание — «вялое». Прежняя была цепочкой шариков одного цвета под
// фильтром-«гуашью»: силуэт есть, объёма и движения внутри нет.
//
// Здесь поток собран из того, по чему глаз узнаёт льющуюся жидкость:
//
//   • ТРАЕКТОРИЯ — частицы вылетают из носика со скоростью и падают по
//     баллистике. Кастрюлю качнули — уже вылетевшее летит по старой дуге,
//     и поток изгибается сам, как настоящий, а не поворачивается палкой.
//   • ТОЛЩИНА — у носика толсто, ниже тоньше: жидкость разгоняется, а объём
//     тот же (неразрывность, ширина ~ 1/√скорости). По длине бежит волна
//     перетяжек — неустойчивость струи, — растущая к низу.
//   • ОБЪЁМ — струя круглая: тёмный край, тело, светлая полоса со стороны
//     лампы, отражённый свет по теневому краю и блики-штрихи, которые
//     едут ВМЕСТЕ с жидкостью (фаза приклеена к частице, а не к экрану).
//     Куски сваренного супа плывут внутри струи — по ним видно течение.
//   • РАСПАД — оторвавшийся хвост рвётся на капли; с боков струи срываются
//     брызги.
//   • УДАР — червь — набор эллипсоидов (голова, звенья). Частица летит
//     перед ним в своей глубине z и бьёт в поверхность там, где та до неё
//     дотянулась: не по контуру силуэта, а в лицо. Удар даёт плёнку,
//     которая растекается по поверхности и стекает вниз (с края —
//     срывается каплями), коронку брызг по нормали — в анфас она бьёт во все
//     стороны, у края уходит наружу, — и клубы пара: варево горячее.
//
// Всё рисуется в одном холсте, слоями «один путь на тон для всех сразу»:
// сотня брызг — это одна заливка, а не сто узлов. Узлов DOM нет вовсе.
//
// Единицы — пиксели сцены кормёжки (390×844 при масштабе холста 1), время —
// секунды. Числа подобраны на глаз по кадрам, а не из физики: g втрое больше
// земного в этих единицах, иначе суп летит как во сне.
const SoupGush = {
    G: 1900,              // тяготение, px/с²
    EMIT: 1 / 150,        // шаг выпуска частиц потока
    POOL: { drop: 280, film: 230, steam: 64, sheet: 28 },
    FILM_G: 420,          // плёнка стекает медленнее свободного падения
    LIGHT: { x: -0.78, y: -0.62 },  // откуда лампа: слева сверху, как у всей кухни

    make(canvas, cfg) {
        const g = {
            cv: canvas, ctx: canvas.getContext('2d'), cfg: cfg || {},
            runs: [], run: null, acc: 0, t: 0, ph: 0,
            drops: [], film: [], steam: [], sheets: [], live: 0, splash: 0,
            colliders: [], mouth: null,
            W: 390, H: 844, S: 1,
            C: null, chunkCols: [], dribble: 0, steamAcc: 0
        };
        for (let i = 0; i < this.POOL.drop; i++) g.drops.push({ on: false });
        for (let i = 0; i < this.POOL.film; i++) g.film.push({ on: false });
        for (let i = 0; i < this.POOL.steam; i++) g.steam.push({ on: false });
        for (let i = 0; i < this.POOL.sheet; i++) g.sheets.push({ on: false });
        g.puff = this.puffSprite();
        return g;
    },

    // Холст по размеру слоя. Разрешение — не больше полутора точек на
    // пиксель сцены: жидкость мягкая, края у неё не ловят глазом, а холст во
    // весь экран в трёх точках — двенадцать мегабайт ровно там, где айфон и
    // так вылетает по памяти. 2× против 1.5× — в замере те же частицы, но
    // кадров на четверть меньше (заливка) и на 2 МБ больше памяти.
    resize(g, w, h, scale) {
        g.W = w; g.H = h;
        g.S = Math.max(1, Math.min(1.5, scale || 1));
        const cw = Math.ceil(w * g.S), ch = Math.ceil(h * g.S);
        if (g.cv.width !== cw || g.cv.height !== ch) { g.cv.width = cw; g.cv.height = ch; }
        g.cv.style.width = w + 'px'; g.cv.style.height = h + 'px';
        KitchenHeldPaint.cache = null;
    },

    // C = { hi, mid, lo } — цвет сваренного супа; chunks — цвета кусков.
    colors(g, C, chunks) {
        const A = (h, a) => KitchenRoomPaint.A(h, a), M = (a, b, t) => KitchenRoomPaint.mix(a, b, t);
        g.C = { hi: C.hi, mid: C.mid, lo: C.lo, deep: M(C.lo, PALETTE.kitchenRoom.shadow, 0.35),
                spec: A(PALETTE.kitchenScene.food.spec, 0.85), rim: A(C.hi, 0.5) };
        g.chunkCols = (chunks || []).map(c => ({ c, lo: M(c, PALETTE.kitchenRoom.shadow, 0.35) }));
    },

    // Тело червя: [{ x, y, rx, ry, rz, kind }]; рот — { x, y, rx, ry } или null.
    setBody(g, list, mouth) { g.colliders = list || []; g.mouth = mouth || null; },

    clear(g) {
        g.runs = []; g.run = null; g.acc = 0;
        g.drops.forEach(d => { d.on = false; });
        g.film.forEach(f => { f.on = false; });
        g.steam.forEach(s => { s.on = false; });
        g.sheets.forEach(s => { s.on = false; });
        g.live = 0; g.splash = 0;
    },

    // ---------- ТИК ----------
    // src — носик: { x, y, z, vz, dx, dy, speed, w, rate, mvx, mvy } или null.
    tick(g, dt, src) {
        g.t += dt;
        g.src = src;
        this.emit(g, dt, src);
        this.moveRuns(g, dt);
        this.moveFilm(g, dt);
        this.moveDrops(g, dt);
        this.moveSteam(g, dt);
        this.moveSheets(g, dt);
        let live = g.runs.length;
        for (const s of g.sheets) if (s.on) live++;
        for (const d of g.drops) if (d.on) live++;
        for (const f of g.film) if (f.on) live++;
        for (const s of g.steam) if (s.on) live++;
        g.live = live;
        return live;
    },

    emit(g, dt, src) {
        const rate = src ? src.rate : 0;
        // Струя тоньше нитки не льётся — капает: в конце налива с кромки
        // срываются редкие тяжёлые капли, а не висит волосок.
        if (!src || rate < 0.1) {
            if (g.run) { g.run.det = g.t; g.run = null; }
            if (src && rate > 0.02) {
                g.dribble += dt * (3 + 20 * rate);
                while (g.dribble >= 1) {
                    g.dribble -= 1;
                    this.drop(g, src.x, src.y, src.z, src.dx * 40 + src.mvx * 0.5, src.dy * 40 + src.mvy * 0.5,
                              2.2 + Math.random() * 2.5);
                }
            }
            return;
        }
        if (!g.run) { g.run = { ps: [], det: 0 }; g.runs.push(g.run); g.acc = 0; }
        g.acc += dt;
        while (g.acc >= this.EMIT) {
            g.acc -= this.EMIT;
            // Частица рождается не в носике, а там, куда долетела бы за
            // остаток шага: без этого при толчке кадра поток идёт ступеньками.
            const back = g.acc;
            // Без случайного разброса скорости: соседние частицы с разной
            // скоростью расходятся, и край потока идёт зубцами («молния»).
            // Живость даёт «бульканье» — толщина дышит, кастрюля выплёскивает
            // порциями — и волна перетяжек при рисовании.
            const vx = src.dx * src.speed + src.mvx * 0.3;
            const vy = src.dy * src.speed + src.mvy * 0.3;
            const glug = 1 + 0.16 * Math.sin(g.t * 8.5) + 0.08 * Math.sin(g.t * 21 + 1.3);
            const p = {
                x: src.x + vx * back, y: src.y + vy * back + 0.5 * this.G * back * back,
                z: src.z, vx, vy: vy + this.G * back, vz: src.vz,
                age: back, s0: Math.max(80, Math.hypot(vx, vy)), ty: src.ty,
                w: src.w * glug, ph: g.t * 34, dead: false,
                chunk: null
            };
            if (g.chunkCols.length && Math.random() < 0.12) {
                const k = g.chunkCols[(Math.random() * g.chunkCols.length) | 0];
                p.chunk = { k, s: 2.2 + Math.random() * 2.6, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 14,
                            off: (Math.random() - 0.5) * 0.9 };
            }
            g.run.ps.push(p);
        }
    },

    moveRuns(g, dt) {
        const G = this.G;
        let anyDead = false;
        for (const r of g.runs) {
            for (const p of r.ps) {
                p.vy += G * dt;
                p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
                p.age += dt;
                if (p.chunk) p.chunk.rot += p.chunk.spin * dt;
                // Долетела до высоты прицела — бьёт в то, что под ней. Глубину
                // считали под прицел, а рука догоняет его с запаздыванием: без
                // этого струя, легшая чуть мимо, шла ПЕРЕД мордой до шеи.
                if (p.ty != null && p.y >= p.ty && p.z > 0) p.z = 0;
                const h = this.hit(g, p.x, p.y, p.z);
                if (h) { p.dead = true; anyDead = true; this.impact(g, p, h, true); continue; }
                if (p.y > g.H + 40) { p.dead = true; anyDead = true; continue; }
                // Кипяток парит и в полёте — редкими клубами вдоль струи.
                if (p.age > 0.08 && Math.random() < dt * 0.12) this.puff(g, p.x, p.y, 0.8, 0.32);
                // Срыв брызг с боков: струя не трубка, по краю её рвёт.
                if (p.age > 0.16 && Math.random() < dt * 0.8) {
                    const sp = Math.hypot(p.vx, p.vy) || 1, nx = -p.vy / sp, ny = p.vx / sp;
                    const side = Math.random() < 0.5 ? -1 : 1, kick = 40 + Math.random() * 90;
                    this.drop(g, p.x + nx * side * p.w * 0.4, p.y + ny * side * p.w * 0.4, p.z,
                              p.vx * 0.9 + nx * side * kick, p.vy * 0.9 + ny * side * kick, 1 + Math.random() * 1.8);
                }
            }
            // Оторвавшийся хвост рвётся: сначала перетяжками на куски по
            // три-пять частиц, куски сжимаются в капли.
            if (r.det && !r.split && g.t - r.det > 0.05) {
                r.split = true;
                anyDead = true;
                let n = 0, lim = 3 + (Math.random() * 3 | 0);
                for (const p of r.ps) {
                    if (++n > lim) { p.cut = true; n = 0; lim = 2 + (Math.random() * 3 | 0); }
                }
            }
            if (r.split) for (const p of r.ps) p.w *= Math.pow(0.55, dt);
        }
        if (!anyDead) return;
        // Пересобрать ленты: мёртвые и перерезанные частицы делят их на куски.
        const out = [];
        let keep = null;
        for (const r of g.runs) {
            let cur = null;
            for (const p of r.ps) {
                if (p.dead) { cur = null; continue; }
                if (!cur || p.cut) {
                    p.cut = false;
                    cur = { ps: [], det: r.det || g.t, split: r.split };
                    out.push(cur);
                }
                cur.ps.push(p);
            }
            // Живой поток — тот кусок, что держится за носик (последний).
            if (r === g.run) {
                const last = out.length && out[out.length - 1];
                if (last && r.ps.length && last.ps[last.ps.length - 1] === r.ps[r.ps.length - 1] && !r.det) {
                    last.det = 0; last.split = false; keep = last;
                }
            }
        }
        g.runs = out;
        if (g.run) g.run = keep;
    },

    // Хлопок всплеска: языки жидкости выстреливают из точки удара — вверх
    // и в стороны (поток бьёт сверху, отскок туда же), растут, загибаются
    // под тяжестью и на концах рвутся каплями. Плюс веер капель сразу.
    burst(g, x, y, z, k, w, tx) {
        const nT = 3 + (Math.random() * 3 | 0);
        for (let i = 0; i < nT; i++) {
            let sh = null;
            for (const q of g.sheets) if (!q.on) { sh = q; break; }
            if (!sh) break;
            // Полукруг сверху с заходом чуть ниже горизонта; вниз не бьёт —
            // туда уходит сам поток.
            const a = -Math.PI - 0.3 + (i + Math.random() * 0.8) / nT * (Math.PI + 0.6);
            const len = (26 + Math.random() * 34) * Math.min(1.4, 0.6 + k * 0.5);
            Object.assign(sh, { on: true, x, y, z, a, len, w: w * (0.35 + Math.random() * 0.2),
                                age: 0, life: 0.11 + Math.random() * 0.08,
                                sp: len / 0.12, tx: tx * 0.1 });
        }
        const nD = 5 + (Math.random() * 5 | 0);
        for (let i = 0; i < nD; i++) {
            const a = -Math.PI - 0.4 + Math.random() * (Math.PI + 0.8);
            const s = (220 + Math.random() * 360) * Math.min(1.4, 0.6 + k * 0.5);
            const r = Math.random() < 0.5 ? 1.8 + Math.random() * 1.8 : 3.4 + Math.random() * 3.4;
            this.drop(g, x + Math.cos(a) * w * 0.4, y + Math.sin(a) * w * 0.3, z,
                      Math.cos(a) * s + tx * 0.1, Math.sin(a) * s - 120, r);
        }
        this.puff(g, x, y - 8, 1.6 + Math.random() * 0.6, 0.7);
    },

    moveSheets(g, dt) {
        for (const sh of g.sheets) {
            if (!sh.on) continue;
            sh.age += dt;
            if (sh.age < sh.life) continue;
            // Конец языка рвётся: две-три капли летят дальше по нему.
            sh.on = false;
            const tip = this.sheetTip(sh, sh.life), c = Math.cos(sh.a), s = Math.sin(sh.a);
            const n = 2 + (Math.random() < 0.5 ? 1 : 0);
            for (let i = 0; i < n; i++) {
                const v = sh.sp * (0.7 + Math.random() * 0.5), r = sh.w * (0.22 + Math.random() * 0.16);
                this.drop(g, tip.x - c * r * i * 1.6, tip.y - s * r * i * 1.6, sh.z,
                          c * v + sh.tx + (Math.random() - 0.5) * 40, s * v - 60 + (Math.random() - 0.5) * 40, Math.max(1.6, r));
            }
        }
    },

    // Где кончик языка: растёт с замедлением и провисает под тяжестью.
    sheetTip(sh, age) {
        const t = Math.min(1, age / sh.life), l = sh.len * (1 - (1 - t) * (1 - t));
        return { x: sh.x + Math.cos(sh.a) * l, y: sh.y + Math.sin(sh.a) * l + 0.5 * this.G * age * age * 0.7, l };
    },

    // Язык — клин от корня к круглому кончику, корень шире. Тон — как у
    // струи: тёмный край, тело, блик по верхней кромке.
    drawSheets(g) {
        const x = g.ctx, C = g.C;
        if (!C) return;
        const shape = (grow) => {
            x.beginPath();
            let any = false;
            for (const sh of g.sheets) {
                if (!sh.on) continue;
                any = true;
                const tip = this.sheetTip(sh, sh.age), dx = tip.x - sh.x, dy = tip.y - sh.y;
                const l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
                const t = sh.age / sh.life, r0 = sh.w * 0.5 * (1 - 0.4 * t) + grow;
                const rt = sh.w * (0.2 + 0.12 * t) + grow;
                const mx = sh.x + dx * 0.5, my = sh.y + dy * 0.5 - l * 0.12;
                const a0 = Math.atan2(ny, nx);
                x.moveTo(sh.x + nx * r0, sh.y + ny * r0);
                x.quadraticCurveTo(mx + nx * rt * 0.7, my + ny * rt * 0.7, tip.x + nx * rt, tip.y + ny * rt);
                x.arc(tip.x, tip.y, rt, a0, a0 - Math.PI, true);
                x.quadraticCurveTo(mx - nx * rt * 0.7, my - ny * rt * 0.7, sh.x - nx * r0, sh.y - ny * r0);
                x.arc(sh.x, sh.y, r0, a0 + Math.PI, a0, true);
                x.closePath();
            }
            return any;
        };
        if (!shape(0.9)) return;
        x.fillStyle = C.lo; x.fill('nonzero');
        shape(0); x.fillStyle = C.mid; x.fill('nonzero');
        x.strokeStyle = C.hi; x.lineCap = 'round'; x.globalAlpha = 0.85;
        x.beginPath();
        for (const sh of g.sheets) {
            if (!sh.on) continue;
            const tip = this.sheetTip(sh, sh.age);
            x.moveTo(sh.x + (tip.x - sh.x) * 0.2, sh.y + (tip.y - sh.y) * 0.2 - 1.5);
            x.lineTo(sh.x + (tip.x - sh.x) * 0.8, sh.y + (tip.y - sh.y) * 0.8 - 1.5);
        }
        x.lineWidth = 1.4; x.stroke();
        x.globalAlpha = 1;
    },

    // Попала ли точка в тело. Эллипсоид: в проекции эллипс (rx, ry), в глубину
    // rz. Поверхность в точке (x, y) выступает к камере на zs; частица с
    // z ≤ zs уже в теле. Рот — дырка в голове: что попало в него — проглочено.
    hit(g, x, y, z) {
        const L = g.colliders;
        for (let i = 0; i < L.length; i++) {
            const c = L[i], u = (x - c.x) / c.rx, v = (y - c.y) / c.ry, q = 1 - u * u - v * v;
            if (q <= 0) continue;
            const zs = c.rz * Math.sqrt(q);
            if (z > zs) continue;
            const m = g.mouth;
            if (m && c.kind === 'head') {
                const mu = (x - m.x) / m.rx, mv = (y - m.y) / m.ry;
                if (mu * mu + mv * mv < 1) return { c, kind: 'mouth', zs, u, v, q };
            }
            return { c, kind: c.kind, zs, u, v, q };
        }
        return null;
    },

    // Нормаль поверхности в точке удара (3D, единичная).
    normal(h) {
        const c = h.c;
        let nx = h.u / c.rx, ny = h.v / c.ry, nz = Math.sqrt(Math.max(0, h.q)) / c.rz;
        const l = Math.hypot(nx, ny, nz) || 1;
        return { x: nx / l, y: ny / l, z: nz / l };
    },

    impact(g, p, h, main) {
        const onHit = g.cfg.onHit;
        if (h.kind === 'mouth') {
            // Проглочено: в рот летит не брызгами, но край рта плещет.
            if (main && Math.random() < 0.35) {
                const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, s = 60 + Math.random() * 160;
                this.drop(g, p.x, p.y, h.zs + 2, Math.cos(a) * s, Math.sin(a) * s, 1 + Math.random() * 2);
            }
            if (onHit) onHit('mouth', p.x, p.y, main ? p.w / 22 : 0.15);
            return;
        }
        const n = this.normal(h), w = main ? p.w : p.r * 2;
        const vx = p.vx, vy = p.vy;
        // Плёнка: удар расплющивает каплю по поверхности. Касательная доля
        // скорости остаётся, нормальная гасится.
        const vn = vx * n.x + vy * n.y;
        const tx = vx - vn * n.x, ty = vy - vn * n.y;
        // Плёнку выбрасывает из точки удара во все стороны по поверхности —
        // языками короны, — дальше она тормозит и стекает. Без разлёта она
        // копилась комом в точке удара: поток «втыкался», а не разбивался.
        const ra = Math.random() * Math.PI * 2, rs = main ? 120 + Math.random() * 260 : 40;
        this.filmAt(g, p.x, p.y, h.c,
                    tx * 0.3 + n.x * 70 * Math.random() + Math.cos(ra) * rs,
                    ty * 0.2 + n.y * 50 * Math.random() + Math.sin(ra) * rs * 0.8 - (main ? 40 : 0),
                    w * (main ? 0.42 : 0.6) * (0.8 + Math.random() * 0.4), main ? 0.45 + Math.random() * 0.7 : 0.4);
        if (main) {
            // Коронка: брызги по нормали, в анфас — во все стороны. Сила — от
            // скорости удара: тонкая струйка плещет, поток хлещет.
            const sp = Math.hypot(vx, vy), k = Math.min(1.6, sp / 650);
            const n2 = Math.hypot(n.x, n.y);
            const base = n2 > 0.25 ? Math.atan2(n.y, n.x) : Math.random() * Math.PI * 2;
            const spread = n2 > 0.25 ? 1.5 : Math.PI;
            // Брызг меньше, но они крупнее: сотня мелких точек читалась
            // посыпкой, а не плеском. Крупная капля летит дугой и видна.
            const cnt = Math.random() < 0.14 ? 1 : 0;
            for (let i = 0; i < cnt; i++) {
                const a = base + (Math.random() - 0.5) * 2 * spread;
                const s = (160 + Math.random() * 300) * k;
                const r = Math.random() < 0.45 ? 1.6 + Math.random() * 1.6 : 3 + Math.random() * 3.6;
                this.drop(g, p.x + Math.cos(a) * w * 0.3, p.y + Math.sin(a) * w * 0.3, h.zs + 3,
                          Math.cos(a) * s - tx * 0.15, Math.sin(a) * s - 160 * k - Math.abs(vy) * 0.08, r);
            }
            if (Math.random() < 0.22) this.puff(g, p.x, p.y - 6, 1.1 + Math.random() * 0.7, 0.6);
            // Всплеск — порциями. Удары копятся, и раз в долю секунды поток
            // «хлопает»: корона языков плюс веер крупных капель. Ровная
            // морось по капле на частицу читалась вялой, сколько её ни сыпь.
            g.splash += k * (p.w / 24);
            if (g.splash > 26 + Math.random() * 14) { g.splash = 0; this.burst(g, p.x, p.y, h.zs + 3, k, w, tx); }
        }
        if (onHit) onHit(h.kind, p.x, p.y, main ? p.w / 22 : 0.2, h.c);
    },

    filmAt(g, x, y, c, vx, vy, r, life) {
        const f = g.film.find(q => !q.on) || this.oldest(g.film);
        Object.assign(f, { on: true, x, y, tx: x, ty: y, vx, vy, r0: r, r: r * 0.5, age: 0, life: life + 0.4, c });
    },

    oldest(list) {
        let o = list[0];
        for (const q of list) if (q.age > o.age) o = q;
        return o;
    },

    moveFilm(g, dt) {
        const drag = Math.exp(-6 * dt);
        for (const f of g.film) {
            if (!f.on) continue;
            f.age += dt;
            if (f.age >= f.life) { f.on = false; continue; }
            f.vy += this.FILM_G * dt;
            f.vx *= drag; f.vy *= f.vy < 0 ? drag : Math.exp(-1.6 * dt);
            f.x += f.vx * dt; f.y += f.vy * dt;
            // Хвост отстаёт: стекающая плёнка тянется потёком, а не катится
            // шариком.
            const tk = 1 - Math.exp(-5 * dt);
            f.tx += (f.x - f.tx) * tk; f.ty += (f.y - f.ty) * tk;
            // Удар расплющивает за 60 мс, дальше плёнка тонеет.
            const a = f.age / f.life;
            f.r = f.r0 * (f.age < 0.06 ? 0.5 + f.age / 0.12 : 1) * (1 - a * a * 0.85);
            // Сошла с поверхности — сорвалась каплей. Проверка по проекции:
            // плёнка лежит на теле, глубину ей хранить незачем.
            if (!this.onBody(g, f.x, f.y)) {
                f.on = false;
                if (f.r > 1.4) this.drop(g, f.x, f.y, 0, f.vx * 0.6, Math.max(f.vy, 30), Math.min(4.5, f.r * 0.7));
                continue;
            }
            if (Math.random() < dt * 0.9) this.puff(g, f.x, f.y - 4, 0.7, 0.35);
        }
    },

    onBody(g, x, y) {
        const L = g.colliders;
        for (let i = 0; i < L.length; i++) {
            const c = L[i], u = (x - c.x) / c.rx, v = (y - c.y) / c.ry;
            if (u * u + v * v < 0.96) return true;
        }
        return false;
    },

    drop(g, x, y, z, vx, vy, r) {
        let d = null;
        for (const q of g.drops) if (!q.on) { d = q; break; }
        if (!d) return;
        Object.assign(d, { on: true, x, y, z: z || 0, vx, vy, r, age: 0 });
    },

    moveDrops(g, dt) {
        const G = this.G;
        for (const d of g.drops) {
            if (!d.on) continue;
            d.vy += G * dt;
            d.x += d.vx * dt; d.y += d.vy * dt;
            d.age += dt;
            if (d.y > g.H + 20 || d.x < -40 || d.x > g.W + 40 || d.age > 2.5) { d.on = false; continue; }
            // Падающая капля, долетев до тела, становится плёнкой — суп
            // стекает с морды на грудь, а не проходит её насквозь.
            if (d.vy > 0 && d.age > 0.04) {
                const h = this.hit(g, d.x, d.y, d.z);
                if (h) {
                    d.on = false;
                    if (h.kind === 'mouth') { if (g.cfg.onHit) g.cfg.onHit('mouth', d.x, d.y, d.r * 0.02); continue; }
                    if (d.r > 1.3) this.impact(g, d, h, false);
                }
            }
        }
    },

    // ---------- ПАР ----------
    puff(g, x, y, size, a) {
        let s = null;
        for (const q of g.steam) if (!q.on) { s = q; break; }
        if (!s) return;
        Object.assign(s, { on: true, x, y, vx: (Math.random() - 0.5) * 16, vy: -30 - Math.random() * 30,
                           age: 0, life: 1.2 + Math.random() * 1.0, size: (20 + Math.random() * 14) * size,
                           a: a, ph: Math.random() * 6 });
    },

    moveSteam(g, dt) {
        for (const s of g.steam) {
            if (!s.on) continue;
            s.age += dt;
            if (s.age >= s.life) { s.on = false; continue; }
            s.vy -= 26 * dt;                         // тёплое всплывает всё быстрее
            s.x += (s.vx + Math.sin(g.t * 2.1 + s.ph) * 10) * dt;
            s.y += s.vy * dt;
        }
    },

    // Клуб пара — мягкий ком из нескольких кругов: один круглый градиент
    // читается шаром света, а не паром.
    puffSprite() {
        const N = 64, c = document.createElement('canvas');
        c.width = c.height = N;
        const x = c.getContext('2d'), col = PALETTE.kitchenRoom.steam, A = (h, a) => KitchenRoomPaint.A(h, a);
        [[0.5, 0.56, 0.36, 0.55], [0.36, 0.5, 0.24, 0.5], [0.64, 0.46, 0.26, 0.5], [0.5, 0.36, 0.22, 0.45]].forEach(b => {
            const gr = x.createRadialGradient(b[0] * N, b[1] * N, 0, b[0] * N, b[1] * N, b[2] * N);
            gr.addColorStop(0, A(col, b[3])); gr.addColorStop(1, A(col, 0));
            x.fillStyle = gr; x.fillRect(0, 0, N, N);
        });
        return c;
    },

    // ---------- РИСОВАНИЕ ----------
    // Порядок слоёв задаёт вызывающий (кастрюля между ними): плёнка на теле,
    // поток, брызги, пар.
    begin(g) {
        const x = g.ctx;
        x.setTransform(g.S, 0, 0, g.S, 0, 0);
        x.clearRect(0, 0, g.W, g.H);
    },

    // Плёнка — одна заливка на тон для всех: голова потёка (круг), хвост
    // (круг поменьше там, где плёнка была миг назад) и перемычка. Все
    // контуры по часовой — с правилом nonzero сливаются в лужу. Блики —
    // штрихом вдоль потёка, а не кружком на каждом: кружки читались пузырями.
    drawFilm(g) {
        const x = g.ctx, C = g.C;
        if (!C) return;
        const list = g.film.filter(f => f.on && f.r > 0.4);
        if (!list.length) return;
        const pass = (grow, style) => {
            x.beginPath();
            for (const f of list) {
                const r = f.r + grow, rt = f.r * 0.72 + grow;
                if (r <= 0.3) continue;
                x.moveTo(f.x + r, f.y); x.arc(f.x, f.y, r, 0, Math.PI * 2);
                const dx = f.x - f.tx, dy = f.y - f.ty, l = Math.hypot(dx, dy);
                if (l < 1) continue;
                x.moveTo(f.tx + rt, f.ty); x.arc(f.tx, f.ty, rt, 0, Math.PI * 2);
                const nx = -dy / l, ny = dx / l;
                // Обход по часовой в экранных координатах (y вниз).
                x.moveTo(f.tx - nx * rt, f.ty - ny * rt);
                x.lineTo(f.x - nx * r, f.y - ny * r);
                x.lineTo(f.x + nx * r, f.y + ny * r);
                x.lineTo(f.tx + nx * rt, f.ty + ny * rt);
                x.closePath();
            }
            x.fillStyle = style; x.fill('nonzero');
        };
        // Полупрозрачная: сквозь плёнку видна кожа. Непрозрачная бурая лужа
        // на морде читалась грязью, а не горячим бульоном.
        x.globalAlpha = 0.55;
        pass(1.2, C.lo);
        x.globalAlpha = 0.6;
        pass(0, C.mid);
        x.globalAlpha = 0.7;
        x.strokeStyle = C.hi; x.lineCap = 'round';
        x.beginPath();
        let lw = 0;
        // Блик — лишь на каждом третьем крупном потёке: на каждом они
        // сливались в солому.
        for (let i = 0; i < list.length; i += 3) {
            const f = list[i];
            if (f.r < 3) continue;
            const o = f.r * 0.38;
            x.moveTo(f.tx - o, f.ty - o); x.lineTo(f.x - o, f.y - o);
            lw += f.r;
        }
        x.lineWidth = Math.max(0.8, 0.3 * lw / Math.max(1, list.length));
        x.stroke();
        x.globalAlpha = 1;
    },

    drawStream(g) {
        const C = g.C;
        if (!C) return;
        for (const r of g.runs) {
            if (r.ps.length === 1) { this.blob(g, r.ps[0]); continue; }
            this.ribbonRun(g, r);
        }
    },

    // Кусок оторвавшегося потока из одной частицы — капля.
    blob(g, p) {
        const x = g.ctx, C = g.C, sp = Math.hypot(p.vx, p.vy), r = p.w * 0.42;
        const len = r * (1 + Math.min(1.6, sp * 0.0025)), a = Math.atan2(p.vy, p.vx);
        x.beginPath(); x.ellipse(p.x, p.y, len + 0.8, r + 0.8, a, 0, Math.PI * 2); x.fillStyle = C.lo; x.fill();
        x.beginPath(); x.ellipse(p.x, p.y, len, r, a, 0, Math.PI * 2); x.fillStyle = C.mid; x.fill();
        x.beginPath(); x.ellipse(p.x - r * 0.3, p.y - r * 0.35, len * 0.4, r * 0.35, a, 0, Math.PI * 2);
        x.fillStyle = C.hi; x.fill();
    },

    ribbonRun(g, r) {
        // Живой поток дотягивается до носика ТЕКУЩЕГО кадра (последняя
        // частица родилась долю шага назад и уже ушла вниз — между губой и
        // лентой зиял просвет) и дальше внутрь сосуда по src.lip: путь через
        // кромку — часть той же ленты.
        let ps = r.ps;
        const sr = g.src, live = r === g.run && sr && sr.rate >= 0.1;
        if (live) {
            const v = (x, y, k) => ({ x, y, vx: sr.dx * sr.speed, vy: sr.dy * sr.speed, age: 0,
                                      s0: Math.max(80, sr.speed), w: sr.w * k, ph: g.t * 34, chunk: null });
            ps = ps.concat([v(sr.x, sr.y, 1)], (sr.lip || []).map(l => v(l.x, l.y, l.k)));
        }
        const n = ps.length, x = g.ctx, C = g.C;
        // Центр, полутолщина и нормаль в каждой частице. Порядок частиц —
        // от старой (внизу, у удара) к новой (у носика).
        const cx = new Float32Array(n), cy = new Float32Array(n), hw = new Float32Array(n);
        const nx = new Float32Array(n), ny = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const p = ps[i], sp = Math.hypot(p.vx, p.vy) || 1;
            const grow = Math.min(1, p.age * 5);
            let h = 0.5 * p.w * Math.max(0.62, Math.min(1.1, Math.sqrt(p.s0 / sp)));
            h *= 1 + 0.2 * Math.sin(p.ph + p.age * 24) * grow;
            // Расширения у носика нет: язык через губу рисует кастрюля
            // (drawPotTongue) поверх начала ленты.
            hw[i] = h;
            cx[i] = p.x; cy[i] = p.y;
        }
        // Сгладить ось: три соседа. Частицы выпускаются часто, и любая
        // разница в их пути (толчок кастрюли) иначе видна ступенькой.
        if (n > 3) {
            let px = cx[0], py = cy[0];
            for (let i = 1; i < n - 1; i++) {
                const ox = cx[i], oy = cy[i];
                cx[i] = (px + 2 * ox + cx[i + 1]) / 4; cy[i] = (py + 2 * oy + cy[i + 1]) / 4;
                px = ox; py = oy;
            }
        }
        for (let i = 0; i < n; i++) {
            const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
            let tx = cx[b] - cx[a], ty = cy[b] - cy[a];
            const l = Math.hypot(tx, ty) || 1;
            tx /= l; ty /= l;
            nx[i] = -ty; ny[i] = tx;
            // Поперечная дрожь — струя не по линейке.
            const p = ps[i], wob = 1.4 * Math.sin(p.ph * 0.6 + p.age * 17) * Math.min(1, p.age * 3) * (hw[i] / 10);
            cx[i] += nx[i] * wob; cy[i] += ny[i] * wob;
        }
        // С какой стороны свет: знак — один на всю ленту, иначе на изгибе
        // светлая полоса перескакивает с края на край.
        const m = n >> 1;
        const sgn = (nx[m] * this.LIGHT.x + ny[m] * this.LIGHT.y) >= 0 ? 1 : -1;
        const cap = !!r.det || live;
        const band = (k, off, style, alpha) => {
            this.ribbon(x, cx, cy, hw, nx, ny, n, k, off * sgn, cap);
            x.globalAlpha = alpha; x.fillStyle = style; x.fill();
        };
        band(1, 0, C.lo, 1);
        band(0.78, 0.12, C.mid, 1);
        // Куски — между телом и светом: свет ложится поверх, и они внутри.
        for (let i = 0; i < n; i++) {
            const ch = ps[i].chunk;
            if (!ch) continue;
            const s = ch.s * Math.min(1, hw[i] / 6);
            const px = cx[i] + nx[i] * hw[i] * ch.off, py = cy[i] + ny[i] * hw[i] * ch.off;
            x.save(); x.translate(px, py); x.rotate(ch.rot);
            x.globalAlpha = 0.9;
            x.fillStyle = ch.k.lo; x.fillRect(-s * 0.5 - 0.5, -s * 0.5 - 0.5, s + 1, s + 1);
            x.fillStyle = ch.k.c; x.fillRect(-s * 0.5, -s * 0.5, s, s * 0.8);
            x.restore();
        }
        // Свет — двумя полосами: широкое мягкое свечение (бульон прозрачный,
        // свет проходит в толщу) и узкая яркая полоса по выпуклости.
        band(0.5, 0.24, C.hi, 0.5);
        band(0.2, 0.44, C.hi, 0.95);
        band(0.08, -0.82, C.rim, 1);
        x.globalAlpha = 1;
        // Блики — штрихами, и штрих приклеен к жидкости: где синус фазы
        // частицы выше порога, там блестит, и блеск уезжает вниз с потоком.
        x.strokeStyle = C.spec; x.lineCap = 'round';
        // Штрих сглажен так же, как края: через середины соседних точек.
        let open = false, lw = 0, lx = 0, ly = 0;
        x.beginPath();
        for (let i = 0; i < n; i++) {
            // На резком изгибе ленты штрих рвётся: иначе блик ломался
            // уголком «⌐» поперёк струи.
            const bend = i > 0 && nx[i] * nx[i - 1] + ny[i] * ny[i - 1] < 0.9;
            const on = Math.sin(ps[i].ph * 0.42) > 0.05 && !bend;
            const px = cx[i] + nx[i] * hw[i] * 0.5 * sgn, py = cy[i] + ny[i] * hw[i] * 0.5 * sgn;
            if (on) {
                if (!open) { x.moveTo(px, py); open = true; }
                else x.quadraticCurveTo(lx, ly, (lx + px) / 2, (ly + py) / 2);
                lw = Math.max(lw, hw[i]);
            } else open = false;
            lx = px; ly = py;
        }
        x.lineWidth = Math.max(1, lw * 0.16);
        x.stroke();
    },

    // Путь ленты: левый край вперёд (от удара к носику), торец, правый край
    // назад, торец. k — доля толщины, off — сдвиг центра поперёк (в долях
    // полутолщины). Нормаль n — касательная, повёрнутая по часовой; торец у
    // носика выгибается вдоль касательной, нижний — против неё.
    ribbon(x, cx, cy, hw, nx, ny, n, k, off, capEnd) {
        x.beginPath();
        let ax = 0, ay = 0, bx = 0, by = 0;
        const E = (i, s) => { const h = hw[i] * (off + s * k); ax = cx[i] + nx[i] * h; ay = cy[i] + ny[i] * h; };
        E(0, 1); x.moveTo(ax, ay);
        for (let i = 1; i < n - 1; i++) {
            E(i + 1, 1); bx = ax; by = ay;
            E(i, 1);
            x.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
        }
        E(n - 1, 1); x.lineTo(ax, ay);
        const j = n - 1;
        if (capEnd) {
            const a0 = Math.atan2(ny[j], nx[j]);
            x.arc(cx[j] + nx[j] * hw[j] * off, cy[j] + ny[j] * hw[j] * off, hw[j] * k, a0, a0 - Math.PI, true);
        }
        E(j, -1); x.lineTo(ax, ay);
        for (let i = n - 2; i > 0; i--) {
            E(i - 1, -1); bx = ax; by = ay;
            E(i, -1);
            x.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
        }
        E(0, -1); x.lineTo(ax, ay);
        // Нижний торец круглый всегда: у удара он под плёнкой, а в воздухе
        // струя обрубленной не бывает.
        const a0 = Math.atan2(ny[0], nx[0]);
        x.arc(cx[0] + nx[0] * hw[0] * off, cy[0] + ny[0] * hw[0] * off, hw[0] * k, a0 + Math.PI, a0, true);
        x.closePath();
    },

    // Капли: тёмный край, тело, яркая искра. Вытянуты по скорости, но не
    // больше чем в полтора раза — сильнее вытянутые читались семечками.
    drawDrops(g) {
        const x = g.ctx, C = g.C;
        if (!C) return;
        const shape = (grow) => {
            x.beginPath();
            let any = false;
            for (const d of g.drops) {
                if (!d.on) continue;
                any = true;
                const sp = Math.hypot(d.vx, d.vy), r = d.r + grow, len = r * (1 + Math.min(0.6, sp * 0.0012));
                const a = Math.atan2(d.vy, d.vx);
                x.moveTo(d.x + Math.cos(a) * len, d.y + Math.sin(a) * len);
                x.ellipse(d.x, d.y, len, r, a, 0, Math.PI * 2);
            }
            return any;
        };
        if (!shape(0.8)) return;
        x.fillStyle = C.lo; x.fill();
        shape(0);
        x.fillStyle = C.mid; x.fill();
        x.beginPath();
        for (const d of g.drops) {
            if (!d.on || d.r < 1.5) continue;
            const r = Math.max(0.6, d.r * 0.3), px = d.x - d.r * 0.35, py = d.y - d.r * 0.35;
            x.moveTo(px + r, py); x.arc(px, py, r, 0, Math.PI * 2);
        }
        x.fillStyle = C.spec; x.fill();
    },

    drawSteam(g) {
        const x = g.ctx;
        for (const s of g.steam) {
            if (!s.on) continue;
            const t = s.age / s.life, a = s.a * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - t * 0.3);
            if (a <= 0.01) continue;
            const sz = s.size * (0.7 + t * 1.8);
            x.globalAlpha = a;
            x.drawImage(g.puff, s.x - sz / 2, s.y - sz / 2, sz, sz);
        }
        x.globalAlpha = 1;
    }
};
