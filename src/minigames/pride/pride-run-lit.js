// ================= ТЩЕСЛАВИЕ: ДОРОЖКА НА ЭКРАНЕ =================
// Как рисунок дорожки (pride-run.js) попадает на экран и едет. Продолжение
// PrideMinigame (pride.js): `this` в методах — он же.
//
// ---------- СЛОИ ----------
// Слой #pr-run-lit лежит ПОД svg сцены и вписан тем же правилом (как свет
// гримёрки, fitRoomLit): пиксель внутри — единица сцены. В нём два куска,
// и каждый едет при смене декораций своим путём, как в театре:
//   небо  — холст неба и лучи прожекторов (вверх);
//   земля — холст улицы с ковром, крышка нераскатанного ковра, пятно
//           прожектора на ковре, холст ПОДВИЖНОГО и дымка (вниз).
//
// ---------- ПОЧЕМУ ВСЁ ПОДВИЖНОЕ НА ОДНОМ ХОЛСТЕ ----------
// Раньше толпа, машина и поперечины ехали узлами svg: каждый кадр — запись в
// дерево и перерисовка всей сцены. Теперь это картинки, нарисованные один раз
// (машина и столбик — светом видеокарты, толпа — кистью), и кадр — это
// пара десятков drawImage на одном холсте. Порядок в глубину — сортировка
// массива, а не перестановка узлов.
//
// ---------- ПОЧЕМУ ЗАДНИК БЕЗ НАКЛОНА ----------
// Задник собирается видеокартой ОДИН раз и копируется в два обычных холста,
// а контекст отдаётся сразу. Улица плоская, а на дорожке телефон держат
// ровно и тапают: блеск каймы от наклона не стоит второго полноэкранного
// контекста рядом с гримёркой (видеопамять в Telegram не бесконечна).
Object.assign(PrideMinigame, {
    runS: null,          // спрайты: машина, столбик, толпа, лепестки, тень, ореол
    runMode: 'none',     // 'gl' | 'baked' — чем собран задник
    _runP: null,
    _runSc: 2,

    // ---------- ЧИСЛА ВИДА ДОРОЖКИ ----------
    RUN: {
        CROWD_SEEDS: 3,      // разных гроздей на сторону (холсты — память)
        GAP_LAT: 1.06,       // откуда брать асфальт для крышки: между ковром и бордюром
        ROPE_W: 34,          // толщина каната, местные единицы (1000 — рост)
        ROPE_SAG: 110,       // провис каната посередине
        FLASH_MS: 260,       // жизнь фоновой вспышки в толпе
        // Холст подвижного перерисовывается КАЖДЫЙ кадр, и его цена — это
        // его площадь. Поэтому он начинается ниже неба (выше MOVERS_TOP не
        // поднимается ни одна голова) и не плотнее MOVERS_SC точек на
        // единицу: замер под 4× замедлением — площадь холста отнимала
        // больше кадров, чем всё нарисованное на нём.
        MOVERS_TOP: 130,
        MOVERS_SC: 2
    },

    runScale() {
        // Шаг полпикселя: шов неба и земли ложится ровно на пиксель холста.
        return Math.max(1.5, Math.min(2.5, Math.round(this.litScale() * 2) / 2));
    },

    // ---------- КАРКАС СЛОЯ ----------
    runDom() {
        if (this._runDom) return this._runDom;
        const host = document.getElementById('pr-run-lit');
        if (!host) return null;
        const A = PRIDE_ART, C = PALETTE.redCarpet, HZ = A.HORIZON, W = A.W, H = A.H;
        const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
        // Лучи прожекторов — css-анимация на видеокарте, вне холста: качающийся
        // луч внутри общей картинки заставлял бы перерисовывать её всю
        // (docs/traps.md, п. 36). Основание луча прозрачное: он выходит из-за
        // домов, а не стоит на крыше.
        const beam = (x, h, a0, a1, d, delay) => `<div class="pr-beam" style="left:${x - 50}px;top:${HZ - h}px;height:${h}px;` +
            `--a0:${a0}deg;--a1:${a1}deg;animation-duration:${d}s;animation-delay:${delay}s;` +
            `background:linear-gradient(to top, ${rgba(C.window[300], 0)} 0%, ${rgba(C.window[300], 0.2)} 30%, ${rgba(C.window[300], 0.08)} 72%, ${rgba(C.window[300], 0)} 100%)"></div>`;
        // Слоёв — меньше некуда: небо с лучами и улица с подвижным. Пятно
        // прожектора впечатано в холст улицы, а крышка ковра и дымка рисуются
        // холстом подвижного. Каждый лишний слой во весь экран композитор
        // смешивает каждый кадр — замер под 4× замедлением: семь слоёв дорожки
        // съедали треть кадра, хотя шесть из них стояли на месте.
        host.innerHTML =
            `<div id="pr-run-skyset" class="pr-run-set">` +
                `<canvas class="pr-run-sky" style="left:0;top:0;width:${W}px;height:${HZ}px"></canvas>` +
                `<div class="pr-run-beams">${beam(120, 250, -32, 6, 7.5, -2)}${beam(268, 270, -4, 30, 9, -5)}${beam(196, 230, -18, 18, 11, -1)}</div>` +
            `</div>` +
            `<div id="pr-run-groundset" class="pr-run-set">` +
                `<canvas class="pr-run-ground" style="left:0;top:${HZ}px;width:${W}px;height:${H - HZ}px"></canvas>` +
                `<canvas class="pr-run-movers" style="left:0;top:${this.RUN.MOVERS_TOP}px;width:${W}px;height:${H - this.RUN.MOVERS_TOP}px"></canvas>` +
            `</div>`;
        this._runDom = {
            host,
            sky: host.querySelector('.pr-run-sky'),
            ground: host.querySelector('.pr-run-ground'),
            // Крышка — холст вне страницы: из него каждый кадр берётся кусок.
            cover: document.createElement('canvas'),
            movers: host.querySelector('.pr-run-movers')
        };
        return this._runDom;
    },

    // Крышка нераскатанного ковра: прямоугольник от дальнего конца ковра до
    // машины на старте, по ширине ковра с каймой и щелью до бордюра.
    coverBox() {
        const A = PRIDE_ART;
        const y0 = Math.floor(A.y(A.Z_FAR) - 3), y1 = Math.ceil(A.y(A.Z_START) + 8);
        const hw = this.RUN.GAP_LAT * A.HALF0 * (y1 - A.HORIZON) / (A.GROUND - A.HORIZON);
        return { x0: Math.floor(A.CX - hw - 1), x1: Math.ceil(A.CX + hw + 1), y0, y1 };
    },

    // ---------- СБОРКА ----------
    // Свет гримёрки — первым: он нужен под покровом, а дорожка — только после
    // кнопки выхода. Две сборки видеокартой разом спорили бы за неё в тот
    // момент, когда покров ждёт гримёрку.
    runLitStart() {
        if (this._runP) return this._runP;
        const D = this.runDom();
        if (!D || typeof PRIDE_RUN === 'undefined' || !PRIDE_RUN.K) return Promise.resolve(false);
        this.fitRoomLit();
        const run = this._runRun = (this._runRun || 0) + 1;
        const sc = this._runSc = this.runScale();
        const A = PRIDE_ART;
        this._runP = (async () => {
            if (this._litP) await this._litP.catch(() => false);
            await LitGL.yieldFrame();
            if (run !== this._runRun) return false;
            let ok = false;
            const tmp = document.createElement('canvas');
            const R = await LitGL.create(tmp, PRIDE_RUN.litOptions(sc));
            if (run !== this._runRun) { if (R) R.destroy(); return false; }
            if (R) {
                // Буфер видеокарты не хранится между кадрами — копия в той же задаче.
                R.draw({ x: 0, y: 0 });
                this.runPaint(R.canvas, sc);
                R.destroy();
                this.runMode = 'gl';
                ok = true;
            }
            if (!ok) {
                const cv = await LitGL.raster(PRIDE_RUN.svg('baked'), Math.round(A.W * sc), Math.round(A.H * sc));
                if (run !== this._runRun) return false;
                this.runPaint(cv, sc);
                cv.width = 1; cv.height = 1;
                this.runMode = 'baked';
            }
            const P = this.params || Backend.prideRun();
            await this.runSprites(P.levels, sc, run);
            if (run !== this._runRun) return false;
            this.drawMovers();
            return true;
        })().catch((e) => {
            if (typeof console !== 'undefined') console.error('[lit] дорожка: ' + (e && e.message));
            return false;
        });
        return this._runP;
    },

    runLitStop() {
        this._runRun = (this._runRun || 0) + 1;
        this._runP = null;
        this.runMode = 'none';
        if (this._runDom) {
            ['sky', 'ground', 'cover', 'movers'].forEach(k => { const c = this._runDom[k]; if (c) { c.width = 1; c.height = 1; } });
            this._fog = null;
        }
        // Спрайты держим: при следующем входе машина и толпа те же, а память
        // холстов спрайтов мала против задника.
    },

    // Задник → два холста (небо, земля) и крышка ковра.
    runPaint(src, sc) {
        const D = this._runDom, A = PRIDE_ART, HZ = A.HORIZON;
        const W = Math.round(A.W * sc), hz = Math.round(HZ * sc), Hh = Math.round(A.H * sc);
        const put = (cv, w, h) => { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return cv.getContext('2d'); };
        put(D.sky, W, hz).drawImage(src, 0, 0, W, hz, 0, 0, W, hz);
        const gg = put(D.ground, W, Hh - hz);
        gg.drawImage(src, 0, hz, W, Hh - hz, 0, 0, W, Hh - hz);
        // Пятно следящего прожектора: звезда стоит в свету, куда бы ни шла, —
        // потому что свет идёт за ней. Овал: пятно лежит на полу в перспективе.
        // Червь не сходит с места, поэтому пятно впечатано в улицу навсегда.
        const C = PALETTE.redCarpet;
        const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
        gg.save();
        gg.setTransform(sc, 0, 0, sc * 0.36, A.CX * sc, (A.Y_FEET - HZ) * sc);
        const sp = gg.createRadialGradient(0, 0, 0, 0, 0, 170);
        sp.addColorStop(0, rgba(C.spot, 0.3)); sp.addColorStop(0.52, rgba(C.spot, 0.13)); sp.addColorStop(1, rgba(C.spot, 0));
        gg.fillStyle = sp;
        gg.fillRect(-170, -170, 340, 340);
        gg.restore();
        // ---------- КРЫШКА НЕРАСКАТАННОГО КОВРА ----------
        // Ковёр в заднике нарисован целиком, до горизонта, а раскатан он только
        // от машины до камеры. Дальнюю часть прячет крышка — асфальт, взятый
        // из щели между ковром и бордюром на ТОЙ ЖЕ строке и растянутый
        // вбок. Мостовая вдоль строки одинакова (туман, мокрый отлив, свет —
        // всё по строкам), поэтому шва не видно, а крышка — один холст,
        // который каждый кадр только подрезается снизу (clip-path).
        const B = this.coverBox();
        const g = put(D.cover, Math.round((B.x1 - B.x0) * sc), Math.round((B.y1 - B.y0) * sc));
        g.clearRect(0, 0, D.cover.width, D.cover.height);
        const band = 2;
        for (let y = B.y0; y < B.y1; y += band / sc) {
            const ym = y + band / sc / 2;
            const hw = this.RUN.GAP_LAT * A.HALF0 * (ym - HZ) / (A.GROUND - HZ);
            const sy = Math.round(y * sc), dy = Math.round((y - B.y0) * sc);
            const cl = Math.round((A.CX - hw) * sc), cr = Math.round((A.CX + hw) * sc) - 1;
            const dl = Math.round((A.CX - hw - B.x0) * sc), dm = Math.round((A.CX - B.x0) * sc), dr = Math.round((A.CX + hw - B.x0) * sc);
            g.drawImage(src, cl, sy, 1, band, dl, dy, dm - dl, band);
            g.drawImage(src, cr, sy, 1, band, dm, dy, dr - dm, band);
        }
        const ms = this._moversSc = Math.min(sc, this.RUN.MOVERS_SC, this._moversCap || 9);
        put(D.movers, Math.round(A.W * ms), Math.round((A.H - this.RUN.MOVERS_TOP) * ms));
        this._fog = null;
    },

    // ---------- ЛЕСТНИЦА ПО НАГРУЗКЕ ----------
    // Если телефон не вытягивает кадр (средний кадр дольше LOAD_MS), холст
    // подвижного становится реже на четверть точки — до 1.25. Толпа и
    // столбики чуть мягче, но идут плавно; дёргающаяся дорожка хуже мягкой.
    // Найденный предел помнится до конца сессии: следующий выход сразу
    // начинается с него.
    LOAD_MS: 24,
    runLoad(dtMs) {
        const L = this._load || (this._load = { ema: 16, n: 0 });
        L.ema += (Math.min(100, dtMs) - L.ema) * 0.05;
        if (++L.n < 90 || L.ema <= this.LOAD_MS || !this._runDom || (this._moversSc || 0) <= 1.25) return;
        const ms = this._moversSc = this._moversCap = Math.max(1.25, this._moversSc - 0.25);
        const c = this._runDom.movers;
        c.width = Math.round(PRIDE_ART.W * ms);
        c.height = Math.round((PRIDE_ART.H - this.RUN.MOVERS_TOP) * ms);
        L.n = 0; L.ema = 16;
    },

    // Сколько ковра раскатано: крышка показывает только то, что дальше
    // машины, — её верхний кусок до строки края ковра.
    drawCover(g, zEnd) {
        const cv = this._runDom.cover;
        if (!cv.width || cv.width < 2) return;
        const B = this.coverBox(), y = PRIDE_ART.y(zEnd);
        const h = Math.min(B.y1, y) - B.y0;
        if (h <= 0) return;
        const k = cv.height / (B.y1 - B.y0);
        g.drawImage(cv, 0, 0, cv.width, Math.max(1, Math.round(h * k)), B.x0, B.y0, B.x1 - B.x0, h);
    },

    // Дымка у горизонта ПОВЕРХ толпы и машины: дальнее уходит в ночь, а не
    // мельчает до точки.
    drawFog(g) {
        const A = PRIDE_ART, C = PALETTE.redCarpet, HZ = A.HORIZON;
        if (!this._fog) {
            const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
            const f = g.createLinearGradient(0, HZ - 4, 0, HZ + 150);
            f.addColorStop(0, rgba(C.sky[700], 0.6)); f.addColorStop(0.38, rgba(C.sky[700], 0.22));
            f.addColorStop(0.8, rgba(C.sky[700], 0.05)); f.addColorStop(1, rgba(C.sky[700], 0));
            this._fog = f;
        }
        g.fillStyle = this._fog;
        g.fillRect(0, Math.max(this.RUN.MOVERS_TOP, HZ - 4), A.W, HZ + 150 - Math.max(this.RUN.MOVERS_TOP, HZ - 4));
    },

    // ---------- СПРАЙТЫ ----------
    async runSprites(levels, sc, run) {
        const S = this.runS || (this.runS = {});
        if (!S.common) this.runCommon();
        const body = PRIDE_RUN.carBody(levels.car);
        const post = PRIDE_RUN.carpetLook(levels.carpet).post;
        const sheet = body + ':' + post;
        if (S.sheet !== sheet) {
            const ok = await this.runSheet(body, sc, post);
            if (run != null && run !== this._runRun) return;
            if (ok) S.sheet = sheet;
        }
        // По человеку в грозди на КАЖДУЮ ступень массовки (было ceil(ур/2):
        // толпа менялась через ступень, и +1 силуэт на три ступени глаз не
        // замечал — покупка была невидимой). К шестой — десять в грозди, стена.
        const rows = PRIDE_VIEW.CROWD_ROWS + (levels.crowd | 0);
        if (S.crowdRows !== rows) {
            // Текселей на единицу: ближняя гроздь (z≈1..7) на экране — 0.3–0.45
            // точки на единицу, на айфоне ×2.5. Больше 0.45 — шесть гроздей
            // съедают десяток мегабайт ради людей, которых видно наполовину.
            const k = Math.min(0.45, sc * 0.18), list = [];
            for (const side of [-1, 1]) {
                const B = PRIDE_RUN.box(side);
                for (let i = 0; i < this.RUN.CROWD_SEEDS; i++) {
                    const c = PRIDE_RUN.cluster(rows, 11 + i * 17 + (side > 0 ? 5 : 0), side);
                    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${B.x} ${B.y} ${B.w} ${B.h}">${c.svg}</svg>`;
                    list.push({ cv: await LitGL.raster(svg, Math.round(B.w * k), Math.round(B.h * k)), side, cams: c.cams, B });
                }
                await LitGL.yieldFrame();
                if (run != null && run !== this._runRun) return;
            }
            (S.crowd || []).forEach(c => { c.cv.width = 1; c.cv.height = 1; });
            S.crowd = list;
            S.crowdRows = rows;
        }
    },

    // Лист машины и столбика: свет видеокартой один раз, вырезка по силуэту.
    async runSheet(body, sc, postStyle) {
        const S = this.runS, SH = PRIDE_RUN.SHEET;
        // Текселей на местную единицу: столбик вблизи (z≈10) — самый крупный
        // спрайт листа; меньше — латунь мылится, больше — лишняя память.
        const k = Math.min(0.62, sc * 0.25);
        const W = Math.round(SH.W * k), H = Math.round(SH.H * k);
        const mask = await LitGL.raster(PRIDE_RUN.sheetSvg('mask', body, postStyle), W, H);
        const tmp = document.createElement('canvas');
        const R = await LitGL.create(tmp, PRIDE_RUN.sheetOptions(body, k, postStyle));
        let src = null;
        if (R) { R.draw({ x: 0, y: 0 }); src = R.canvas; }
        else src = await LitGL.raster(PRIDE_RUN.sheetSvg('baked', body, postStyle), W, H);
        const B = PRIDE_RUN.sprites(body);
        const cut = (b) => {
            const cv = document.createElement('canvas');
            cv.width = Math.round(b.w * k); cv.height = Math.round(b.h * k);
            const g = cv.getContext('2d');
            g.drawImage(src, Math.round(b.x * k), Math.round(b.y * k), cv.width, cv.height, 0, 0, cv.width, cv.height);
            g.globalCompositeOperation = 'destination-in';
            g.drawImage(mask, Math.round(b.x * k), Math.round(b.y * k), cv.width, cv.height, 0, 0, cv.width, cv.height);
            // В местные единицы: машина на листе мельче своих (CAR_K).
            return { cv, x: (b.x - b.ax) / b.k, y: (b.y - b.ay) / b.k, w: b.w / b.k, h: b.h / b.k };
        };
        const car = cut(B.car), post = cut(B.post);
        if (R) R.destroy(); else { src.width = 1; src.height = 1; }
        mask.width = 1; mask.height = 1;
        [S.car, S.post].forEach(o => { if (o) { o.cv.width = 1; o.cv.height = 1; } });
        S.car = car; S.post = post; S.carInfo = B.car;
        return true;
    },

    // Мелочь, которая не зависит от покупок: тень, ореол фонаря, лепестки.
    runCommon() {
        const S = this.runS, C = PALETTE.redCarpet;
        const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
        const radial = (N, stops) => {
            const cv = document.createElement('canvas'); cv.width = cv.height = N;
            const g = cv.getContext('2d'), gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
            stops.forEach(([o, c]) => gr.addColorStop(o, c));
            g.fillStyle = gr; g.fillRect(0, 0, N, N);
            return cv;
        };
        // Тень — мягкая, темно только под самим предметом (урок гримёрки:
        // ровный тёмный овал читался лужей).
        S.shadow = radial(128, [[0, rgba(PALETTE.ink, 0.62)], [0.45, rgba(PALETTE.ink, 0.3)], [1, rgba(PALETTE.ink, 0)]]);
        S.glow = radial(64, [[0, rgba(C.car.lamp[300], 0.95)], [0.25, rgba(C.car.lamp[500], 0.5)], [1, rgba(C.car.lamp[700], 0)]]);
        S.glowW = radial(64, [[0, rgba(C.car.head[300], 0.95)], [0.3, rgba(C.car.head[500], 0.4)], [1, rgba(C.car.head[500], 0)]]);
        S.glowA = radial(64, [[0, rgba(C.car.amber[300], 0.95)], [0.3, rgba(C.car.amber[500], 0.45)], [1, rgba(C.car.amber[500], 0)]]);
        S.petals = [0, 1, 2, 3].map(i => {
            const cv = document.createElement('canvas'); cv.width = 72; cv.height = 56;
            LitGL.raster(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -19 48 38">${PRIDE_RUN.petal(i)}</svg>`, 72, 56)
                .then(r => { cv.getContext('2d').drawImage(r, 0, 0); r.width = 1; r.height = 1; }).catch(() => {});
            return cv;
        });
        S.wear = [0, 1, 2, 3].map(i => {
            const cv = document.createElement('canvas'); cv.width = 120; cv.height = 72;
            LitGL.raster(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -24 80 48">${PRIDE_RUN.wear(i)}</svg>`, 120, 72)
                .then(r => { cv.getContext('2d').drawImage(r, 0, 0); r.width = 1; r.height = 1; }).catch(() => {});
            return cv;
        });
        S.common = true;
    },

    // ---------- КАДР ПОДВИЖНОГО ----------
    // Порядок: сначала всё, что ЛЕЖИТ на земле (тени, лепестки, торец ковра),
    // потом то, что СТОИТ, — от дальнего к ближнему.
    drawMovers() {
        const D = this._runDom, S = this.runS;
        if (!D || !S || !D.movers.width || !S.common) return;
        if (this._roadCtx !== D.movers) { this._roadG = null; this._roadCtx = D.movers; }
        const A = PRIDE_ART, sc = this._moversSc || this._runSc, g = D.movers.getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, D.movers.width, D.movers.height);
        g.setTransform(sc, 0, 0, sc, 0, -this.RUN.MOVERS_TOP * sc);
        const K = (z) => A.CROWD_H * A.s(z) / 1000;
        const zEnd = this.carpetEnd(), zCar = this.carZ();
        this.drawCover(g, zEnd);
        this.drawRoad(g, zEnd);

        const P0 = this.params || {}, look = PRIDE_RUN.carpetLook(P0.levels && P0.levels.carpet);
        this.drawCarpetDress(g, zEnd, look, S, K);

        // Торец ковра у бордюра — тёмная кромка поперёк.
        const yE = A.y(zEnd), hE = A.half(zEnd);
        g.fillStyle = PALETTE.redCarpet.carpetDeep;
        g.fillRect(A.CX - hE, yE - 0.4, hE * 2, Math.max(0.8, 1.6 * A.s(zEnd) * 4));

        // Тени.
        const shadow = (x, y, rx, ry) => { if (rx > 0.5) g.drawImage(S.shadow, x - rx, y - ry, rx * 2, ry * 2); };
        if (this.wormBox) shadow(A.CX, A.Y_FEET - 2, this.wormBox.w * 0.34, this.wormBox.w * 0.085);
        const CI = S.car && S.carInfo;
        if (this.car && CI) {
            // Под машиной — во всю длину и на всю её ширину в глубину.
            const k = K(zCar), yN = A.y(zCar), yF = A.y(zCar + 4.5);
            shadow(A.CX + (CI.x0 + CI.x1) / 2 * k, (yN + yF) / 2, (CI.x1 - CI.x0) * 0.54 * k, (yN - yF) * 0.7 + 3 * k);
            this.drawBeams(g, zCar, k, CI);
        }
        // Столбики, лепестки и толпа — только по эту сторону бордюра.
        const posts = (this.posts || []).filter(p => p.z < zEnd - 0.2);
        posts.forEach(p => {
            const k = K(p.z);
            if (k < 0.01) return;
            shadow(A.CX + p.side * A.half(p.z) * PRIDE_VIEW.POST_LAT, A.y(p.z) - 10 * k, 130 * k, 34 * k);
        });

        // Лепестки — лежат, сплюснуты перспективой. Сколько их — ступень ковра.
        const nPet = look.petals;
        (this.petals || []).forEach(p => {
            if (p.u >= nPet || p.z < -1.5 || p.z > zEnd - 0.3) return;
            const k = K(p.z) * 1.5, x = A.CX + p.lat * A.half(p.z), y = A.y(p.z);
            if (y > A.H + 10 || k * 48 < 0.8) return;
            g.save(); g.translate(x, y); g.rotate(p.rot); g.scale(1, 0.5);
            g.drawImage(S.petals[look.goldPetals && p.gold ? 3 : p.kind], -24 * k, -19 * k, 48 * k, 38 * k);
            g.restore();
        });

        // Стоящее — по глубине, от горизонта к камере.
        const items = [];
        (this.clusters || []).forEach(c => { if (c.z < zEnd - 0.2) items.push({ z: c.z, t: 0, o: c }); });
        posts.forEach(p => items.push({ z: p.z, t: 1, o: p }));
        if (this.car && S.car) items.push({ z: zCar, t: 2, o: this.car });
        items.sort((a, b) => b.z - a.z || a.t - b.t);
        // Соседи столбиков по стороне — канат натянут от ближнего к дальнему.
        const far = new Map();
        [-1, 1].forEach(side => {
            const list = posts.filter(p => p.side === side).sort((a, b) => a.z - b.z);
            for (let i = 0; i + 1 < list.length; i++) {
                if (list[i + 1].z - list[i].z < PRIDE_VIEW.POST_STEP * 1.5) far.set(list[i], list[i + 1]);
            }
        });
        const R = this.RUN, PT = PRIDE_RUN.POST_TOP;
        const postTop = (p) => { const k = K(p.z); return { x: A.CX + p.side * A.half(p.z) * PRIDE_VIEW.POST_LAT, y: A.y(p.z) - PT * k, k }; };
        for (const it of items) {
            const o = it.o, k = K(o.z);
            if (it.t === 0) {
                const spr = S.crowd && S.crowd[o.spr];
                if (!spr) continue;
                const B = spr.B, x = A.CX + o.side * A.half(o.z) * A.LANE, y = A.y(o.z);
                if (x + (B.x + B.w) * k < -4 || x + B.x * k > A.W + 4) continue;
                g.drawImage(spr.cv, x + B.x * k, y + B.y * k, B.w * k, B.h * k);
            } else if (it.t === 1) {
                const P = S.post;
                if (!P) continue;
                const t = postTop(o), x = A.CX + o.side * A.half(o.z) * PRIDE_VIEW.POST_LAT, y = A.y(o.z);
                const n = far.get(o);
                if (n) {
                    // Канат провисает дугой; толщина и провис — по средней глубине.
                    const q = postTop(n), km = (t.k + q.k) / 2;
                    const mx = (t.x + q.x) / 2, my = (t.y + q.y) / 2 + R.ROPE_SAG * km * 2;
                    this.drawRope(g, t, q, mx, my, km, look);
                }
                if (x + P.w * k < -4 || x - P.w * k > A.W + 4) continue;
                g.drawImage(P.cv, x + P.x * k, y + P.y * k, P.w * k, P.h * k);
            } else {
                const P = S.car, x = A.CX, y = A.y(it.z);
                g.drawImage(P.cv, x + P.x * k, y + P.y * k, P.w * k, P.h * k);
                this.drawLamps(g, x, y, k, CI);
            }
        }
        this.drawFog(g);
        this.drawAmbient(g, K);
    },

    // ---------- КОВЁР ПО СТУПЕНЯМ (PRIDE_RUN.carpetLook) ----------
    // Всё — кадром поверх задника: задник один на все ступени (он собирается
    // светом один раз за вход, пересобирать его от покупки — тяжело), а
    // ковёр лежит на земле, его продольные линии в перспективе прямые, и
    // любая лента — четырёхугольник от камеры до бордюра. Свет нарисован
    // цветом.
    //   дешёвый: кайма задника закрыта тоном ковра, сверху пыльная вуаль,
    //            по ковру — пятна, проплешины, скотч, заплаты (едут, как
    //            лепестки);
    //   галуны:  золотая лента снаружи каймы, вторая — внутри;
    //   огни:    лампочки вдоль кромки, едут, как столбики.
    drawCarpetDress(g, zEnd, look, S, K) {
        const A = PRIDE_ART, T = PRIDE_RUN.TRIM, C = PALETTE.redCarpet, Gd = C.gold, zN = this.Z_NEAR;
        const yN = A.y(zN), yE = A.y(zEnd), hN = A.half(zN), hE = A.half(zEnd);
        const strip = (a, b, fill, both = true) => {
            g.fillStyle = fill;
            g.beginPath();
            (both ? [-1, 1] : [1]).forEach(sd => {
                g.moveTo(A.CX + sd * a * hN, yN); g.lineTo(A.CX + sd * b * hN, yN);
                g.lineTo(A.CX + sd * b * hE, yE); g.lineTo(A.CX + sd * a * hE, yE); g.closePath();
            });
            g.fill();
        };
        if (look.plainEdge) {
            // Кайма задника — под тон ковра: тот же градиент по высоте, что
            // у заливки ковра в заднике (PRIDE_RUN.defs, prn-carpet).
            if (!this._carpetG || this._carpetGCtx !== g) {
                const gr = g.createLinearGradient(0, A.y(A.Z_FAR), 0, A.H);
                gr.addColorStop(0, C.carpetDeep); gr.addColorStop(0.3, C.carpet[700]); gr.addColorStop(1, C.carpet[500]);
                this._carpetG = gr; this._carpetGCtx = g;
            }
            strip(T - 0.016, T + 0.016, this._carpetG);
        }
        if (look.dust) {
            const n = parseInt(C.shabby.dust.slice(1), 16);
            strip(-1, 1, `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${look.dust})`, false);
        }
        if (look.wear && S.wear) {
            const nW = look.wear;
            (this.wear || []).forEach(p => {
                if (p.u >= nW || p.z < -1.5 || p.z > zEnd - 0.4) return;
                const k = K(p.z) * 2.6, x = A.CX + p.lat * A.half(p.z), y = A.y(p.z);
                if (y > A.H + 30 || k * 80 < 1) return;
                g.save(); g.translate(x, y); g.scale(1, 0.42); g.rotate(p.rot);
                g.drawImage(S.wear[p.kind], -40 * k, -24 * k, 80 * k, 48 * k);
                g.restore();
            });
        }
        const band = (a, b) => {
            const m = (a + b) / 2, w = (b - a);
            strip(a, b, Gd[700]);
            strip(a + w * 0.18, b - w * 0.18, Gd[500]);
            strip(m - w * 0.1, m + w * 0.1, Gd[300]);
        };
        if (look.galloon) band(T + 0.016, T + 0.042);
        if (look.galloon > 1) band(T - 0.075, T - 0.052);
        if (look.lights && S.glowW) {
            // Огни — по наружному галуну, мерцают вразнобой (только вид:
            // таймеров состояния тут нет, фаза — от часов кадра).
            const now = performance.now() / 1000, lat = T + 0.029;
            (this.lights || []).forEach(o => {
                if (o.z < -1.2 || o.z > zEnd - 0.3) return;
                const k = K(o.z), x = A.CX + o.side * lat * A.half(o.z), y = A.y(o.z);
                if (y > A.H + 10) return;
                const tw = 0.75 + 0.25 * Math.sin(now * 3.1 + o.i * 1.7 + o.side);
                const r = Math.max(1.6, 140 * k) * tw;
                // Тёплый белый, а не красный фонарный: красное на красном
                // ковре читалось светодиодной лентой, а не лампами премьеры.
                g.drawImage(S.glowW, x - r, y - r * 0.6, r * 2, r * 1.2);
                g.fillStyle = PALETTE.dressing.ivory[300];
                g.beginPath(); g.arc(x, y, Math.max(0.6, 13 * k), 0, Math.PI * 2); g.fill();
            });
        }
    },

    // Канат между столбиками по ступени ковра. t, q — точки крепления,
    // (mx, my) — середина провиса, km — масштаб глубины.
    //   chain  — пластиковая цепь: белая основа, красные звенья пунктиром;
    //   cord   — простой шнур, один тон;
    //   velvet — бархат с бликом, с третьей ступени — золотая нить
    //            (пунктир по блику читается витым шнуром);
    //   gold   — золотой целиком, на верхней ступени с кистями у столбиков.
    drawRope(g, t, q, mx, my, km, look) {
        const R = this.RUN, Vt = PALETTE.dressing.velvet, C = PALETTE.redCarpet, Gd = C.gold;
        const lw = Math.max(0.7, R.ROPE_W * km * look.ropeW);
        const arc = (dy) => { g.beginPath(); g.moveTo(t.x, t.y + dy); g.quadraticCurveTo(mx, my + dy, q.x, q.y + dy); g.stroke(); };
        g.lineCap = 'round';
        if (look.rope === 'chain') {
            // Цепь провисает сильнее каната: лёгкая.
            my += R.ROPE_SAG * km * 1.4;
            g.strokeStyle = C.shabby.chainWhite; g.lineWidth = lw; arc(0);
            g.lineCap = 'butt';
            g.strokeStyle = C.shabby.chainRed; g.setLineDash([lw * 1.4, lw * 1.4]); arc(0);
            g.setLineDash([]); g.lineCap = 'round';
            return;
        }
        if (look.rope === 'cord') {
            g.strokeStyle = C.shabby.cord; g.lineWidth = lw; arc(0);
            return;
        }
        const gold = look.rope === 'gold';
        g.strokeStyle = gold ? Gd[700] : Vt[700]; g.lineWidth = lw; arc(0);
        g.strokeStyle = gold ? Gd[300] : Vt[300]; g.lineWidth = lw * 0.4; arc(-lw * 0.22);
        if (look.thread && lw > 1.5) {
            g.strokeStyle = gold ? PALETTE.dressing.ivory[300] : Gd[300];
            g.lineWidth = lw * 0.22;
            g.setLineDash([lw * 0.5, lw * 0.7]); arc(lw * 0.12); g.setLineDash([]);
        }
        if (look.tassels && lw > 1.2) {
            // Кисти — у ближнего столбика пролёта: капля с бахромой.
            const x = t.x + (q.x - t.x) * 0.08, y = t.y + lw * 0.5, h = lw * 2.4;
            g.fillStyle = Gd[500];
            g.beginPath(); g.moveTo(x - lw * 0.5, y); g.lineTo(x + lw * 0.5, y);
            g.lineTo(x + lw * 0.8, y + h); g.lineTo(x - lw * 0.8, y + h); g.closePath(); g.fill();
            g.fillStyle = Gd[300];
            g.beginPath(); g.arc(x, y, lw * 0.6, 0, Math.PI * 2); g.fill();
        }
    },

    // ---------- ПОПЕРЕЧНАЯ ДОРОГА ----------
    // Полоса поперёк кадра от бордюра (конец ковра) вглубь: верх бордюра,
    // мостовая с разметкой, лицо дальнего бордюра, дальний тротуар, который
    // тает в задник. Вдоль строки всё одинаково, поэтому это не картинка, а
    // пять заливок — дешевле любого спрайта и точно в перспективе на любой
    // глубине. Свет нарисован цветом: дорога едет, видеокарта её не видит.
    drawRoad(g, zEnd) {
        const A = PRIDE_ART, V = PRIDE_VIEW, R = PALETTE.redCarpet.road, W = A.W;
        const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
        if (!this._roadG) {
            // Градиенты в единичной полосе: растягиваются на строку кадра.
            // Дальняя сторона — площадь до самого горизонта: за дорогой
            // улица не продолжается, иначе линии задника, сходящиеся к
            // точке схода, читались бы «ковровая улица идёт дальше». У
            // горизонта площадь тает — там зарево и дымка задника.
            const wg = g.createLinearGradient(0, 0, 0, 1);
            wg.addColorStop(0, rgba(R.walk, 0.15)); wg.addColorStop(0.3, rgba(R.walk, 0.85)); wg.addColorStop(1, rgba(R.walk, 1));
            const rg = g.createLinearGradient(0, 0, 0, 1);
            rg.addColorStop(0, R[500]); rg.addColorStop(0.35, R[700]); rg.addColorStop(1, R[900]);
            this._roadG = { walk: wg, road: rg };
        }
        const z0 = zEnd, z1 = z0 + V.CURB_D, z2 = z0 + V.ROAD_D;
        const y0 = A.y(z0), y1 = A.y(z1), y2 = A.y(z2);
        const kz = (z) => A.CROWD_H * A.s(z) / 1000;
        const band = (fill, ya, yb) => { g.save(); g.translate(0, ya); g.scale(1, yb - ya); g.fillStyle = fill; g.fillRect(0, 0, W, 1); g.restore(); };
        // Дальний тротуар и площадь за ним: верх — на высоте бордюра (15 см
        // ≈ 88 единиц), швы плит — поперечными линиями, сгущаются к горизонту.
        const lift = 88 * kz(z2);
        band(this._roadG.walk, A.HORIZON, y2 - lift);
        g.fillStyle = R[900]; g.globalAlpha = 0.5;
        for (let z = z2 + 3; z < z2 + 60; z += 3 + (z - z2) * 0.25) {
            const yz = A.y(z) - 88 * kz(z);
            g.fillRect(0, yz, W, Math.max(0.4, 6 * kz(z)));
        }
        g.globalAlpha = 1;
        // Лицо дальнего бордюра — смотрит на камеру, освещено.
        g.fillStyle = R.curbHi; g.fillRect(0, y2 - lift, W, Math.max(0.6, lift));
        // Мостовая: у дальнего края светлее — мокрый отлив зарева.
        band(this._roadG.road, y2, y1);
        // Разметка: прерывистая по оси, сплошная у дальнего края. Штрихи
        // стоят на месте вдоль дороги (мир едет только вглубь).
        const lane = (z, th, dash, gap, a) => {
            const ya = A.y(z + th / 2), yb = A.y(z - th / 2), mpx = A.half(z) / 0.95;
            g.globalAlpha = a; g.fillStyle = R.line;
            if (!dash) { g.fillRect(0, ya, W, Math.max(0.5, yb - ya)); g.globalAlpha = 1; return; }
            const step = (dash + gap) * mpx, x0 = A.CX - 1.3 * mpx - Math.ceil((A.CX + 2) / step) * step;
            for (let x = x0; x < W; x += step) g.fillRect(x, ya, dash * mpx, Math.max(0.5, yb - ya));
            g.globalAlpha = 1;
        };
        lane((z1 + z2) / 2, 0.45, 3, 3.5, 0.55);
        lane(z2 - 1, 0.35, 0, 0, 0.3);
        // Краевая линия у ближнего бордюра — единственная разметка, которую
        // не закрывает машина: по ней полоса перед колёсами и читается дорогой.
        lane(z1 + 0.7, 0.4, 0, 0, 0.75);
        // Верх ближнего бордюра и светлая кромка — по ней ковёр и кончается;
        // за бордюром — тень его спуска на мостовую.
        g.fillStyle = R.curb; g.fillRect(0, y1, W, y0 - y1);
        g.fillStyle = R.curbHi; g.fillRect(0, y0 - Math.max(0.5, (y0 - y1) * 0.35), W, Math.max(0.5, (y0 - y1) * 0.35));
        g.fillStyle = R[900]; g.fillRect(0, y1 - Math.max(0.5, (y0 - y1) * 0.3), W, Math.max(0.5, (y0 - y1) * 0.3));
    },

    // Фары светят на дорогу перед машиной, задний фонарь — красным пятном
    // на мокром асфальте за ней. Сложением, как ореолы.
    drawBeams(g, zCar, k, CI) {
        const A = PRIDE_ART, S = this.runS;
        const yN = A.y(zCar), yF = A.y(zCar + 5), ym = (yN + yF) / 2, ry = Math.max(1.5, (yN - yF) * 0.55);
        g.save(); g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.28;
        g.drawImage(S.glowW, A.CX + (CI.x0 - 520) * k, ym - ry, 1000 * k, ry * 2);
        g.globalAlpha = 0.22;
        g.drawImage(S.glow, A.CX + (CI.x1 - 120) * k, ym - ry * 0.7, 420 * k, ry * 1.4);
        g.restore();
    },

    // Огни: фара, задний фонарь и аварийка — машина стоит, высаживает.
    // Дальняя машина у горизонта — это огоньки, по ним и видно, сколько
    // осталось.
    drawLamps(g, x, y, k, CI) {
        const S = this.runS;
        if (!CI) return;
        const at = (p, spr, r) => { r = Math.max(2.5, r * k); g.drawImage(spr, x + p[0] * k - r, y + p[1] * k - r, r * 2, r * 2); };
        g.save(); g.globalCompositeOperation = 'lighter';
        at(CI.head, S.glowW, 170);
        at(CI.tail, S.glow, 150);
        if ((performance.now() % 900) < 470) CI.amber.forEach(p => at(p, S.glowA, 110));
        g.restore();
    },

    // ---------- ВСПЫШКИ В ТОЛПЕ ----------
    // Фоновые щелчки — не зоны: по ним не тапают. Вспыхивает конкретный
    // фотограф конкретной грозди и едет вместе с ней.
    ambientFlash(big) {
        const zE = this.carpetEnd() - 0.2;
        const list = (this.clusters || []).filter(c => c.z > 8 && c.z < Math.min(70, zE));
        const S = this.runS;
        if (!list.length || !S || !S.crowd) return;
        const c = list[Math.floor(Math.random() * list.length)];
        const spr = S.crowd[c.spr];
        if (!spr || !spr.cams.length) return;
        const cam = Math.floor(Math.random() * spr.cams.length);
        (this.flashes || (this.flashes = [])).push({ c, cam, t0: performance.now(), big: !!big });
    },
    drawAmbient(g, K) {
        if (!this.flashes || !this.flashes.length || typeof PrideFlash === 'undefined') return;
        const A = PRIDE_ART, now = performance.now(), F = PrideFlash.bake(), life = this.RUN.FLASH_MS;
        this.flashes = this.flashes.filter(f => now - f.t0 < life * (f.big ? 1.6 : 1));
        g.save();
        g.globalCompositeOperation = 'lighter';
        this.flashes.forEach(f => {
            const spr = this.runS.crowd[f.c.spr], cam = spr && spr.cams[f.cam];
            if (!cam) return;
            const k = K(f.c.z), x = A.CX + f.c.side * A.half(f.c.z) * A.LANE + cam.x * k, y = A.y(f.c.z) + cam.y * k;
            const t = (now - f.t0) / (life * (f.big ? 1.6 : 1));
            const a = t < 0.12 ? t / 0.12 : Math.pow(1 - (t - 0.12) / 0.88, 2);
            const R = Math.max(5, (cam.phone ? 260 : 520) * k * (f.big ? 1.5 : 1)) * (0.75 + 0.25 * a);
            g.globalAlpha = a;
            g.drawImage(F.halo, x - R, y - R, R * 2, R * 2);
            if (!cam.phone) {
                const L = R * 1.3;
                g.drawImage(F.ray, x - L, y - L * 0.05, L * 2, L * 0.1);
                g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.drawImage(F.ray, -L * 0.7, -L * 0.04, L * 1.4, L * 0.08); g.restore();
            }
            const c = R * 0.14;
            g.drawImage(F.core, x - c, y - c, c * 2, c * 2);
        });
        g.restore();
    }
});
