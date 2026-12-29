// ================= ГНЕВ: ПЕРЕХОД — СРАСТАЕТСЯ И РВЁТСЯ =================
// Покров окна (src/core/mg-veil.js) для шкурки гнева (wrath-gore.js).
//   cover  — с краёв наползает рамка, из-под неё с противоположных сторон
//            тянутся волокна, цепляются нитями и срастаются в сплошное мясо —
//            слой за слоем, от глубины к глазам; последней затягивается кожа,
//            на весь экран, вместе с рамкой;
//   reveal — лопается кожа и оголяет рамку, под ней мясо растягивает в стороны, оно рвётся по
//            жилам, концы хлещут под рамку, рамка остаётся;
//   close / finish — срастается поверх игры;
//   clear  — рвётся вместе с рамкой, под ним комната;
//   burst  — нажатие крестика посреди боя: часть волокон схватывается
//            поперёк экрана, остальные тянутся и шарят; второе — больше, и
//            из-за края экрана лезет кожа;
//   pop    — не нажал дальше: что схватилось, рвётся, остальное отпускает.
//
// Кто куда тянется — wrath-gore-strands.js, кожа — wrath-gore-skin.js, чем
// рисуется — wrath-gore-gl.js,
// лист волокон — wrath-gore-atlas.js. Здесь — ходы: что сколько длится.
//
// Первая версия была картинкой мяса с дырой: дыра сужалась, картинка
// вздувалась двумя ударами и лопалась. Игрок: «как будто картинка выехала
// из-за экрана», а стук перед разрывом сбивал с толку. Поэтому стоящее мясо
// теперь просто стоит, а смыкание — это сами волокна (docs/plan/37).
Object.assign(WrathGore, {
    VEIL_MS: { cover: 1120, reveal: 1300, close: 1120, burst: 1100, pop: 680, finish: 760, clear: 1300 },
    // Подстилка: порог, при котором её нет совсем, и при котором она сплошная.
    BED_OFF: 2.05, BED_ON: -0.85,
    BED_KNOCK: [1.62, 1.25],     // после первого и второго нажатия — кружево у краёв
    SKIN_KNOCK: [1, 0.66],      // насколько кожи нет после первого и второго
    GL_SCALE: 1.5,              // точек на единицу — как в самих картинках

    // ---------- ХОЛСТ ВИДЕОКАРТЫ ----------
    // Один на всю жизнь страницы: собирается на экране загрузки, а не в миг
    // нажатия. Пока перехода нет, холст сжат в точку — память кадра отдана.
    // Контекст потерян (телефон отобрал) — следующий ход соберёт заново.
    screen() {
        const S = this._gl;
        if (S && !S.lost()) return S;
        if (S) { S.cv.remove(); this._gl = null; }
        if (this._noGl) return null;
        const cv = document.createElement('canvas');
        Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: STAGE_W + 'px', height: STAGE_H + 'px', background: 'none', pointerEvents: 'none' });
        cv.addEventListener('webglcontextlost', (e) => e.preventDefault());
        const R = GoreGL.make(cv, this.imgs);
        if (!R) { this._noGl = true; return null; }
        R.cv = cv;
        return (this._gl = R);
    },
    layer() {
        const R = this.screen();
        if (!R) return null;
        if (MgVeil.el && R.cv.parentNode !== MgVeil.el) MgVeil.el.insertBefore(R.cv, MgVeil.fx);
        const k = Math.min(this.GL_SCALE, MgVeil.hiScale || 1);
        R.size(Math.round(STAGE_W * k), Math.round(STAGE_H * k));
        R.cv.style.display = '';
        return R;
    },
    // Рамка окна под покровом: пока её место занимает живая, прячется — иначе
    // из-под отодвинутой торчала бы вторая.
    ownRim(on) {
        const w = MgVeil.win, el = w && w.skin === this && w.rimEl;
        if (on) { if (this._hid) this._hid.style.visibility = ''; this._hid = null; }
        else if (el) { el.style.visibility = 'hidden'; this._hid = el; }
    },

    // ---------- ХОДЫ ----------
    _bed: 2.05, _out: 1, _mass: 0, _gone: 1, _clip: 'grow',
    veilStart(ctx, mode) {
        this._R = this.imgs.ready ? this.layer() : null;
        if (!this._R) { this._plainMode = mode; return; }
        // Картинки пришли, пока покров стоял: гладкое мясо с холста — долой.
        const S = GoreStrands, now = MgVeil.now(), ms = this.VEIL_MS[mode];
        if (this._plainMode) { ctx.clearRect(0, 0, STAGE_W, STAGE_H); if (mode === 'reveal') { S.full(now); this._bed = this.BED_ON; this._out = 0; this._mass = 1; this._gone = 0; } }
        this._plainMode = null;
        this._rnd = this._rnd || this.rng(47);
        this._t0 = now; this._bed0 = this._bed; this._out0 = this._out; this._mass0 = this._mass; this._gone0 = this._gone;
        const k = Math.min(2, MgVeil.knocks || 1);
        if (mode === 'cover') { S.reset(); this._bed0 = this._bed = this.BED_OFF; this._out0 = this._out = 1; this._mass0 = 0; this._gone0 = this._gone = 1; }
        else { if (this._out0 > 0.99) this._out0 = this._out = mode === 'clear' ? 1 : 0; this.ownRim(false); }
        if (mode === 'cover' || mode === 'close' || mode === 'finish') { S.close(now, () => 1, (ms - 20) * (mode === 'finish' ? 1 : 0.9)); this._clip = 'grow'; }
        else if (mode === 'burst') S.close(now, P => P.lvl < k ? 1 : P.lvl === k ? 0.92 : P.lvl === k + 1 ? 0.24 + 0.3 * P.late : 0.08 + 0.14 * P.late, 680);
        else if (mode === 'pop') S.rip(now, ms, 0.3);
        // Целая кожа рвётся по своей записи; не доросшая — уползает, как росла.
        else { S.rip(now, ms, 1); this._clip = this._gone < 0.02 ? 'tear' : 'grow'; }
    },
    veil(ctx, mode, p) {
        if (this._plainMode) return this.plainVeil(ctx, mode, p);
        const now = MgVeil.now(), ms = now - this._t0, E = GoreStrands.ease, F = { bed: this._bed, zoom: 1, rim: null, pull: 0, mass: 0 };
        const to = (goal, q) => { F.bed = this._bed = this._bed0 + (goal - this._bed0) * q; };
        let out = 0, rim = null;
        if (mode === 'cover' || mode === 'close' || mode === 'finish') {
            const q = p >= 1 ? 1 : p;
            to(this.BED_ON, E(q / 0.72) ** 1.25);
            F.zoom = 1.12 - 0.12 * E(q);
            F.mass = Math.max(this._mass0, E((q - 0.45) / 0.45));
            const a = mode === 'finish' ? 0.2 : 0.42;
            this._gone = this._gone0 * (1 - Math.max(0, Math.min(1, (q - a) / (0.985 - a))));
            out = this._out0 * (1 - Math.min(1, ms / 300));
            // Каждый кусок рамки наползает в свой миг.
            if (out > 0) rim = h => { const x = Math.max(0, Math.min(1, (ms - 60 - 60 * h) / 190)); return this._out0 * (1 - x) ** 3; };
            F.pull = 5 * Math.sin(Math.PI * Math.min(1, q));
            F.calm = p >= 1;
        } else if (mode === 'burst') {
            to(this.BED_KNOCK[Math.min(2, MgVeil.knocks || 1) - 1], E(ms / 420));
            this._gone = this._gone0 + (Math.min(this._gone0, this.SKIN_KNOCK[Math.min(2, MgVeil.knocks || 1) - 1]) - this._gone0) * E((ms - 120) / 560);
            F.pull = 2 + 1.5 * (MgVeil.knocks || 1) * (1 + Math.exp(-ms / 130));
        } else {
            // Разрыв: подстилка сперва держится, потом расходится дырами.
            const pop = mode === 'pop', a = pop ? 0 : 330, d = pop ? 330 : 480, q = E((ms - a) / d);
            to(this.BED_OFF, p >= 1 ? 1 : q);
            F.zoom = 1 + 0.22 * q;
            F.mass = this._mass0 * (1 - E((ms - (pop ? 0 : 140)) / 380));
            this._gone = this._gone0 + (1 - this._gone0) * Math.min(1, ms / (pop ? 300 : 740));
            // Рамку тянет внутрь, пока за неё держатся; отпустило — отбросило.
            const x = Math.max(0, ms - (pop ? 240 : 560)) / 1000, w = pop ? 0.4 : 1;
            F.pull = 7 * w * E(ms / (pop ? 160 : 420)) * (x ? Math.exp(-14 * x) : 1);
            if (mode === 'clear') {
                out = this._out0 > 0.5 ? 1 : 0;
                rim = h => Math.max(this._out0, 1.25 * Math.max(0, Math.min(1, (ms - 620 - 70 * h) / 330)) ** 2);
                this._out = Math.max(this._out0, Math.min(1, Math.max(0, (ms - 640) / 330) ** 2));
                if (p >= 1) rim = null;
                else out = 0.5;
            } else if (x) rim = h => 0.16 * w * Math.exp(-7 * x) * Math.abs(Math.sin(15 * x + h));
        }
        if (mode !== 'clear') this._out = out;
        this._mass = F.mass;
        F.skin = [this._clip, p >= 1 && (mode === 'reveal' || mode === 'clear' || mode === 'pop') ? 1 : this._gone];
        F.rim = rim || (mode === 'clear' && p >= 1 ? null : () => 0);
        F.squash = mode === 'cover' || (mode === 'clear' && this._out0 > 0) ? 0.8 : 0;
        this._F = F;
        GoreStrands.draw(this._R, now, F);
    },
    // Стоит: тот же последний кадр. Под ним собирается бой, поток занят, и
    // двигать мясо кадрами нечем — оно и не движется.
    veilStill() { if (!this._plainMode && this._R && this._F) GoreStrands.draw(this._R, this._t0 + 5000, Object.assign({}, this._F, { calm: true })); },
    // Прогрев: контекст, шейдеры и картинки в видеокарте — на экране загрузки.
    veilWarm() { if (this.imgs.ready) this.screen(); },
    veilHide() {
        this.ownRim(true);
        this._bed = this.BED_OFF; this._out = 1; this._mass = 0; this._gone = 1; this._clip = 'grow'; this._plainMode = null; this._F = null;
        GoreStrands.reset();
        const R = this._gl;
        if (R && !R.lost()) { R.clear(); R.size(1, 1); }
        if (R) R.cv.style.display = 'none';
        this._R = null;
    },
    rng(a) {
        return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    },

    // Картинок или видеокарты нет: покров — тёмное мясо, проявляется и тает.
    plainVeil(ctx, mode, p) {
        const on = mode === 'cover' || mode === 'close' || mode === 'finish', off = mode === 'reveal' || mode === 'clear';
        ctx.clearRect(0, 0, STAGE_W, STAGE_H);
        ctx.globalAlpha = on ? p : off ? 1 - p : (mode === 'burst' ? 0.3 * (MgVeil.knocks || 1) : 0.3 * (1 - p));
        ctx.fillStyle = PALETTE.wrathGore.torn.wet; ctx.fillRect(0, 0, STAGE_W, STAGE_H); ctx.globalAlpha = 1;
        if (mode === 'reveal') this.plain(ctx);
    }
});
