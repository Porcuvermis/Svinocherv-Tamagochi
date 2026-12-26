// ================= ПОКРОВ: ВХОД В МИНИ-ИГРУ И ВЫХОД ИЗ НЕЁ =================
// Общий механизм перехода (CLAUDE.md, инвариант 8; docs/plan/
// 25-lust-foam-transition.md). Материал греха (у похоти — пена) заливает
// экран, под ним мини-игра открывается и дозревает, потом материал уходит,
// оставляя рамку окна. На выходе — обратно: рамка нарастает внутрь, под
// покровом игра закрывается и оживает комната, покров уходит целиком.
//
//   ВХОД                                  ВЫХОД
//   cover   — покров заливает экран       close — от рамки внутрь, до полного
//   open()  — под покровом                leave — мини-игра закрывается
//   ready   — ждём, пока игра дозреет      (кадр-другой на первый кадр комнаты)
//   reveal  — уходит, остаётся рамка      clear — покров уходит целиком
//
// Покров не знает, ЧТО рисует. Вид — у шкурки окна (MinigameWindow, опция
// skin): skin.veilStart(ctx, mode) — начало хода, skin.veil(ctx, mode, p,
// scale, fx) — кадр на доле p ∈ [0, 1] в единицах холста 390×844; fx — слой
// мгновенных украшений, чистится каждый кадр. Холст между кадрами
// не чистится (см. frame). Длительности — skin.VEIL_MS[mode]. У окна без шкурки (или шкурки без veil) перехода нет:
// игра открывается и закрывается как раньше.
//
// Время — только для картинки (rAF и performance.now): состояние игры покров
// не трогает (инварианты 1, 2). Пока покров на экране, он ловит касания:
// тап по пене в сцену не проходит.
//
// В автотестах (navigator.webdriver) покрова нет, если страница не просит
// его сама (window.SVINO_VEIL = 1): иначе каждый прогон ждал бы переходы.
const MgVeil = {
    el: null,
    cv: null,
    busy: false,     // идёт переход — второй вход/выход не начинается
    state: null,     // 'enter' | 'leave' | 'knock' — что сейчас на покрове
    knocks: 0,       // нажатий крестика подряд в забеге (knock)
    _run: 0,

    enabled() {
        if (typeof document === 'undefined') return false;
        if (typeof navigator !== 'undefined' && navigator.webdriver && !window.SVINO_VEIL) return false;
        return true;
    },

    // Есть ли у окна чем рисовать переход.
    skinOf(win) {
        return win && win.skin && typeof win.skin.veil === 'function' ? win.skin : null;
    },

    // Холст покрова — во весь холст сцены, поверх окон мини-игр. Живёт только
    // на время перехода: прозрачный слой во весь экран смешивается со сценой
    // каждый кадр (замер на рамке ванной), держать его просто так нельзя.
    show(skin) {
        this.make();
        const host = document.getElementById('game-container') || document.body;
        if (this.el.parentNode !== host) host.appendChild(this.el);
        this.measure();
        this.skin = skin;
        this.setScale(this.loScale);
        this.el.style.display = '';
    },

    // ---------- РАЗРЕШЕНИЕ ----------
    // Пока покров ДВИЖЕТСЯ — холст в MOTION_SCALE (точка холста на единицу
    // сцены): на пене ванной в полном разрешении кадр перехода стоил 50–90 мс
    // под 4× замедлением, в единичном — 21–30, почти как без покрова. В
    // движении мягкость не видна. Пока покров СТОИТ (игра дозревает под ним
    // полсекунды-две) — он один раз перерисовывается в полном разрешении
    // (skin.veilStill): неподвижную мыльную пену уже видно
    // (docs/traps.md, п. 167).
    MOTION_SCALE: 1,
    MIN_HOLD: 300,
    setScale(s) {
        const W = Math.round(STAGE_W * s), H = Math.round(STAGE_H * s);
        if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
        if (this.fx.width !== W || this.fx.height !== H) { this.fx.width = W; this.fx.height = H; }
        this.scale = s;
    },
    still() {
        if (!this.skin.veilStill) return;
        this.setScale(this.hiScale);
        this.skin.veilStill(this.ctx());
    },

    // Элемент покрова и его холсты — один раз; прогрев и показ берут их
    // отсюда.
    make() {
        if (this.el) return;
        this.el = document.createElement('div');
        this.el.id = 'mg-veil';
        this.cv = document.createElement('canvas');
        this.el.appendChild(this.cv);
        // Слой мгновенного хода (вспухающие грозди, кольца лопнувших):
        // чистится каждый кадр, в отличие от холста покрова.
        this.fx = document.createElement('canvas');
        this.el.appendChild(this.fx);
        // Тап по покрову гасится: под ним либо собирается игра, либо
        // уже закрывается — ни туда, ни туда пальцу нельзя. Кроме места,
        // где нарисован крестик: на входе это отмена (cancelEnter).
        this.el.addEventListener('pointerdown', (e) => {
            e.stopPropagation(); e.preventDefault();
            if (this.state === 'enter' && this.onCross(e)) this.cancelEnter();
        });
    },

    // ---------- ЧАСЫ ХОДА ----------
    // Все шкурки берут время отсюда, а не у performance.now(). Телефон
    // задумался на 300 мс (сборка сцены, загрузка картинок в видеокарту) —
    // настенные часы за это время ушли на треть хода, и игрок видел уже конец
    // анимации. Эти часы за кадр не уходят дальше STEP_MAX: заминка ход
    // задерживает, но не съедает (docs/traps.md, п. 201). Между ходами идут как
    // обычные: вспышки, догорающие под стоящим покровом, догорают.
    // Телефон, который не тянет вовсе (SLOW_FRAMES медленных кадров за ход), —
    // это уже не заминка: шаг отпускаем, иначе переход тянулся бы вечно.
    STEP_MAX: 34, SLOW_FRAMES: 25, STEP_SLOW: 120,
    _t: 0, _real: 0, _clock: 0,      // _clock — чей ход держит часы (0 — ничей)
    now() { return this._clock ? this._t : this._t + (performance.now() - this._real); },
    clockHold(run) { this._t = this.now(); this._real = performance.now(); this._clock = run; },
    clockStep() {
        const r = performance.now(), d = r - this._real;
        this._real = r;
        if (d > this.STEP_MAX) this._slow++;
        this._t += Math.min(this._slow > this.SLOW_FRAMES ? this.STEP_SLOW : this.STEP_MAX, d);
    },
    clockFree(run) { if (this._clock === run) { this._clock = 0; this._real = performance.now(); } },
    _slow: 0,

    // ---------- ПРОГОН ВХОЛОСТУЮ ----------
    // Экран загрузки (src/core/boot-warm.js) проигрывает каждой шкурке все её
    // ходы невидимо и на подставных часах, по нескольку кадров: всё, что ход
    // считает или создаёт «в первый раз» (точки вспышек, расписание монет,
    // слои пирога, холст видеокарты, загрузка картинок в неё), случается
    // здесь, а не в миг нажатия. Готовить это списком руками пробовали —
    // забытое находил игрок.
    //
    // Генератор: шаг — один кадр. Начался настоящий переход — прогон уступает
    // и второй раз не начинается: холсты у них общие.
    REHEARSE: [['burst', 1], ['burst', 2], ['finish', 2], ['cover', 0], ['still', 0], ['reveal', 0], ['close', 0], ['clear', 0]],
    REHEARSE_AT: [0, 0.3, 0.6, 1],
    _did: new WeakSet(),             // кто уже прогнан: рамку перерисовали — ходы повторять незачем
    *rehearseGen(skin) {
        const free = () => !this.busy && !this.state;
        if (!this.enabled() || !skin || typeof skin.veil !== 'function' || this._did.has(skin)) return;
        yield 'veil';                // рамка готова, дальше — переход (ensureSkin здесь останавливается)
        if (!free()) return;
        this.make();
        const host = document.getElementById('game-container') || document.body;
        if (this.el.parentNode !== host) { this.el.style.display = 'none'; host.appendChild(this.el); }
        this.measure();
        // Каждый кадр — целиком в одной задаче: между ними покров снова ничей.
        const step = (mode, k, p, t) => {
            const was = [this.skin, this.knocks];
            this.skin = skin; this.knocks = k;
            this.clockHold('rehearse');
            try {
                if (mode === 'still') { this.still(); return; }
                if (p === 0) {
                    this.setScale(this.loScale);
                    if (skin.veilStart) skin.veilStart(this.ctx(), mode);
                }
                this._t += t;
                this.frame(mode, p);
            } finally { this.clockFree('rehearse'); [this.skin, this.knocks] = was; }
        };
        try {
            if (skin.veilWarm) { this.setScale(this.loScale); skin.veilWarm(this.cv.getContext('2d')); }
            yield;
            for (const [mode, k] of this.REHEARSE) {
                let at = 0;
                for (const p of mode === 'still' ? [0] : this.REHEARSE_AT) {
                    if (!free()) return;
                    step(mode, k, p, (p - at) * ((skin.VEIL_MS && skin.VEIL_MS[mode]) || 300));
                    at = p;
                    yield;
                }
            }
            this._did.add(skin);
        } finally {
            // Уступили чужому переходу — убираем только своё, холсты уже его.
            if (skin.veilHide) skin.veilHide();
            if (free()) this.wipe();
        }
    },

    measure() {
        const st = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--stage-scale')) || 1;
        this.hiScale = Math.min(2, (window.devicePixelRatio || 1) * st);
        this.loScale = Math.min(this.MOTION_SCALE, this.hiScale);
    },
    wipe() {
        for (const c of [this.cv, this.fx]) if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height);
        if (this.cv) this.cv.style.opacity = '';
    },

    hide() {
        // Шкурка со своими слоями внутри покрова (у алчности — холст
        // видеокарты) убирает их сама: следующий покров может быть чужим.
        if (this.skin && this.skin.veilHide) this.skin.veilHide();
        if (this.el) { this.el.style.display = 'none'; this.el.classList.remove('mg-veil-thru'); }
        this.wipe();
        this.state = null;
    },

    // Касание в зоне нарисованного крестика (та же зона, что у кнопки окна).
    onCross(e) {
        const C = this.win && this.win.skin && this.win.skin.cross;
        if (!C) return false;
        const r = this.el.getBoundingClientRect();
        const x = (e.clientX - r.left) * STAGE_W / r.width, y = (e.clientY - r.top) * STAGE_H / r.height;
        const h = Math.max(48, C.size + 12) / 2;
        return Math.abs(x - C.x) < h && Math.abs(y - C.y) < h;
    },

    // Холст между кадрами НЕ чистится: шкурка дорисовывает и стирает только
    // то, что изменилось за кадр (пена ванной — тысячи пузырей, целиком их
    // каждый кадр не перерисовать). Начало хода — skin.veilStart.
    ctx() {
        const ctx = this.cv.getContext('2d');
        ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
        return ctx;
    },

    frame(mode, p) {
        const fx = this.fx.getContext('2d');
        fx.setTransform(1, 0, 0, 1, 0, 0);
        fx.clearRect(0, 0, this.fx.width, this.fx.height);
        fx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
        this.skin.veil(this.ctx(), mode, p, this.scale, fx);
        // Растворение покрова целиком — прозрачностью элемента (видеокарта),
        // а не перерисовкой холста.
        const o = this.skin.veilOpacity ? this.skin.veilOpacity(mode, p) : 1;
        this.cv.style.opacity = o < 1 ? o.toFixed(3) : '';
    },

    // Один ход перехода: кадры от 0 до 1 за VEIL_MS[mode]. Последний кадр —
    // ровно p = 1, даже если вкладку усыпили посреди хода.
    play(mode, run) {
        const ms = (this.skin.VEIL_MS && this.skin.VEIL_MS[mode]) || 300;
        // Смена размера холста стирает его — шкурка в veilStart рисует
        // начальное состояние хода заново, в той же задаче, без пустого кадра.
        this.setScale(this.loScale);
        this.clockHold(run);
        const t0 = this.now();
        this._slow = 0;
        if (this.skin.veilStart) this.skin.veilStart(this.ctx(), mode);
        // Начало хода тоже может задуматься — в счёт времени оно не идёт.
        this._real = performance.now();
        return new Promise((done) => {
            const end = (ok) => { this.clockFree(run); done(ok); };
            const tick = () => {
                if (run !== this._run) return end(false);
                const p = Math.min(1, (this.now() - t0) / ms);
                this.frame(mode, p);
                // Ход кончается, когда кончилось время И шкурка дорисовала всё:
                // на медленном телефоне лопание растягивается (veilPending),
                // а не сваливается в один тяжёлый кадр.
                if (p >= 1 && !(this.skin.veilPending && this.skin.veilPending())) return end(true);
                requestAnimationFrame(() => { if (this._clock === run) this.clockStep(); tick(); });
            };
            tick();
        });
    },

    nextFrames(n) {
        return new Promise((done) => {
            const step = () => (--n <= 0 ? done() : requestAnimationFrame(step));
            requestAnimationFrame(step);
        });
    },

    // ---------- СКОЛЬКО ЖДАТЬ ----------
    // Покров — это и есть окно загрузки (решение игрока, 25.12): пока экран
    // закрыт, игра спокойно подгружает ВСЁ, что ей нужно, сколько бы это ни
    // заняло. Раскрыться раньше, с недогруженной сценой, — ошибка, а не «зато
    // быстрее». Поэтому своих пределов у игр нет, предел один, здесь, и это
    // стопор от вечной загрузки, а не график. Передумал ждать — крестик.
    // Сорвалась готовность (ошибка в игре) — тоже раскрываемся: висеть нельзя.
    MAX_HOLD: 30000,
    ready(minigame) {
        const own = Promise.resolve().then(() => minigame.veilReady ? minigame.veilReady() : this.nextFrames(2))
            .catch((e) => { console.error('[Покров] готовность сорвалась', e); });
        let t = 0;
        const cap = new Promise((r) => { t = setTimeout(() => { console.warn('[Покров] не дождались за', this.MAX_HOLD); r(); }, this.MAX_HOLD); });
        return Promise.race([own, cap]).then(() => clearTimeout(t));
    },

    // ---------- ВХОД ----------
    // minigame — объект мини-игры (open(), win). Готовность — minigame.veilReady():
    // обещание «всё нужное дозрело»; нет такого — ждём два кадра.
    // beforeOpen — что убрать со сцены прямо перед open() (колесо грехов):
    // у игры со шкуркой это случается уже под сплошной пеной.
    async enter(minigame, beforeOpen) {
        const win = minigame && minigame.win, skin = this.skinOf(win);
        if (this.busy) return;                       // двойной тап посреди перехода
        if (!skin || !this.enabled()) { if (beforeOpen) beforeOpen(); minigame.open(); return; }
        const run = ++this._run;
        this.busy = true;
        this.stopKnock();
        // Рамка уже нарисована в простое (MinigameWindow.wearSkin); не
        // успела — дорисуется здесь, до первого кадра покрова.
        if (win.ensureSkin) win.ensureSkin();
        this.show(skin);
        this.win = win;
        this.state = 'enter';
        this._entering = { minigame, opened: false };
        try {
            if (!await this.play('cover', run)) return;
            this.still();
            // Открываем ПОД покровом, а не одновременно с заливкой: сборка
            // сцены держит поток сотни миллисекунд, и ход заливки съела бы.
            if (beforeOpen) beforeOpen();
            minigame.open();
            this._entering.opened = true;
            // Пена стоит хотя бы MIN_HOLD, даже если игра дозрела мигом: иначе
            // заливка и раскрытие сливались в одно мигание. Шкурка может
            // попросить больше (HOLD_MS): у пирога кухни тесто румянится.
            await Promise.all([this.ready(minigame),
                               new Promise(r => setTimeout(r, Math.max(this.MIN_HOLD, skin.HOLD_MS || 0)))]);
            if (run !== this._run) return;
            // Игра закрылась сама (не загрузилось то, без чего играть нечем):
            // рамку оставлять не на чем — покров уходит целиком, в комнату.
            const scr = minigame.screenElement, gone = scr && !scr.classList.contains('active');
            if (!await this.play(gone ? 'clear' : 'reveal', run)) return;
        } finally {
            if (run === this._run) { this.hide(); this.busy = false; }
        }
    },

    // Передумал на входе: тап по месту крестика, пока пена заливает экран
    // или игра дозревает под ней. Ход разворачивается: игра (если уже
    // открыта) закрывается под пеной, пена уходит.
    async cancelEnter() {
        if (this.state !== 'enter') return;
        const run = ++this._run, E = this._entering;
        this.state = 'leave';
        try {
            if (E && E.opened && E.minigame.close) E.minigame.close();
            await this.nextFrames(2);
            if (run !== this._run) return;
            await this.play('clear', run);
        } finally {
            if (run === this._run) { this.hide(); this.busy = false; }
        }
    },

    // ---------- ВЫХОД ----------
    // win — окно мини-игры, onLeave — что закрывает игру. Без шкурки —
    // просто onLeave(), как раньше. fromKnock — третье нажатие в забеге:
    // экран уже наполовину в пене, она дорастает (finish), а не нарастает
    // от рамки заново.
    async leave(win, onLeave, fromKnock) {
        const skin = this.skinOf(win);
        if (this.busy) return;
        if (!skin || !this.enabled()) { onLeave(); return; }
        const run = ++this._run;
        this.busy = true;
        clearTimeout(this._popT);
        this.knocks = 0;
        if (!fromKnock || !this.state) this.show(skin);
        this.el.classList.remove('mg-veil-thru');
        this.win = win;
        this.state = 'leave';
        try {
            if (!await this.play(fromKnock ? 'finish' : 'close', run)) return;
            onLeave();
            // Комната под покровом оживает с первого кадра — его и ждём, чтобы
            // покров раскрылся на собранную комнату, а не на пустую.
            await this.nextFrames(2);
            if (run !== this._run) return;
            await this.play('clear', run);
        } finally {
            if (run === this._run) { this.hide(); this.busy = false; }
        }
    },

    // ---------- ВЫХОД ИЗ ЗАБЕГА: НЕСКОЛЬКО НАЖАТИЙ ----------
    // Окна «точно выйти?» у игры со шкуркой нет (CLAUDE.md, инвариант 8):
    // посреди забега крестик надо нажать KNOCKS раз подряд, и каждое нажатие
    // что-то делает с экраном (у пены — бросает грозди, skin: ход 'burst').
    // Последнее нажатие и есть начало выхода. Не нажал следующий раз за
    // POP_DELAY — брошенное уходит (ход 'pop'), счёт с нуля.
    //
    // Пока грозди висят, игра идёт: покров пропускает касания насквозь
    // (mg-veil-thru), в том числе на крестик окна — следующее нажатие.
    KNOCKS: 3,
    POP_DELAY: 1000,
    knock(win, onLeave) {
        const skin = this.skinOf(win);
        if (this.busy || !skin) return;
        clearTimeout(this._popT);
        this.knocks++;
        if (this.knocks >= this.KNOCKS) { this.leave(win, onLeave, true); return; }
        const run = ++this._run;
        if (this.state !== 'knock') this.show(skin);
        this.el.classList.add('mg-veil-thru');
        this.win = win;
        this.state = 'knock';
        this.play('burst', run);
        this._popT = setTimeout(() => this.pop(), this.POP_DELAY);
    },

    pop() {
        if (this.state !== 'knock') return;
        const run = ++this._run;
        this.knocks = 0;
        this.play('pop', run).then((ok) => { if (ok && run === this._run) this.hide(); });
    },

    // Брошенное убирается без хода: вход и выход начинают с чистого покрова.
    stopKnock() {
        clearTimeout(this._popT);
        this.knocks = 0;
    }
};
