// ================= ГОТОВНОСТЬ ВАННОЙ К ПОКАЗУ =================
// Ванная — самая тяжёлая сцена игры: небо флакона печёт фоновый поток, журнал
// тянет картинки, червь мерится только после первых кадров. Всё это
// дозревает с РАЗНОЙ скоростью, и при входе игрок видел, как куски сцены
// выпрыгивают по одному. Поэтому вход закрыт, пока не дозрело всё нужное.
//
// Закрывает его теперь пена — покров перехода (src/core/mg-veil.js,
// lust-foam-veil.js); здесь только вопрос «дозрело ли». Прежний занавес с
// кольцом готовности снят: пена делает то же самое и она же становится
// рамкой окна (docs/plan/25-lust-foam-transition.md).
//
// Состояния не хранит и ничего не начисляет.
const LustLoading = {
    // Пена и ЕСТЬ окно загрузки (игрок, 25.12): пока экран закрыт, ждём
    // столько, сколько нужно, а не «шесть секунд и раскрылись с дырой». MAX —
    // только стопор от вечной пены; передумал ждать — крестик на пене.
    MAX: 30000,
    _run: 0,

    // ---------- КАРТИНКИ ЖУРНАЛА ----------
    // Грузятся с запуска игры (lust.js, init) и с ПОВТОРАМИ: запуск — самое
    // тесное место для сети, и запрос там обрывается. Раньше адрес стоял прямо
    // в разметке сцены, а svg-<image> после обрыва второй раз не просит — журнала
    // на унитазе не было до перезапуска игры, хотя предзагрузка здесь же картинку
    // благополучно докачивала (docs/traps.md, п. 200). Поэтому адрес сцене
    // (data-pic → href) отдаётся только у доехавшей картинки. Пена ждёт
    // её, пока не кончатся попытки (сети нет совсем); доедет позже — журнал
    // встанет на место сам.
    PICS: ['mag-cover.jpg', 'mag-flap.png', 'mag-top.png', 'mag-stack.png'].map(u => `src/minigames/lust/${u}`),
    // Пауза перед повтором: 0.5, 1 и дальше по 2 с — всего секунд пятнадцать.
    // Длиннее пауза — лишнее ожидание под пеной, когда сеть уже вернулась.
    TRIES: 10, RETRY: 500, RETRY_MAX: 2000,
    _pics: {},              // адрес → { loaded, ready (и раскодирована), busy, failed }

    loadPics() {
        for (const u of this.PICS) {
            const P = this._pics[u] || (this._pics[u] = { loaded: false, ready: false, busy: false, failed: false });
            if (P.loaded) this.hang(u);
            else if (!P.busy) { P.busy = true; P.failed = false; this.fetchPic(u, P, 1); }
        }
    },
    fetchPic(u, P, n) {
        const im = new Image();
        im.onload = () => {
            P.loaded = true; P.busy = false;
            this.hang(u);
            const ready = () => { P.ready = true; };
            (im.decode ? im.decode() : Promise.resolve()).then(ready, ready);
        };
        // Попытки кончились — следующий вход в ванную начнёт их заново.
        im.onerror = () => {
            if (n >= this.TRIES) { P.busy = false; P.failed = true; return; }
            setTimeout(() => this.fetchPic(u, P, n + 1), Math.min(this.RETRY_MAX, this.RETRY * 2 ** (n - 1)));
        };
        im.src = u;
    },
    // Отдать доехавшую картинку всем, кто её ждёт в сцене.
    hang(u) {
        document.querySelectorAll(`#lust-game [data-pic="${u}"]`).forEach((el) => {
            el.setAttribute(el.localName === 'img' ? 'src' : 'href', u);
            el.removeAttribute('data-pic');
        });
    },

    // Что должно дозреть до раскрытия. Каждое — { ok() } и общий отсчёт.
    needs() {
        const N = [];
        const tierIs = (M, name) => { try { return !!M && M.TIERS[M.tier()] === name; } catch (e) { return false; } };
        // Небо за стеклом флакона и в теле облака — печётся фоновым потоком.
        if (typeof BATH_SOAP !== 'undefined' && BATH_SOAP.skyReady
            && (tierIs(BATH_SOAP, 'magic') || tierIs(typeof BATH_CLOTH !== 'undefined' ? BATH_CLOTH : null, 'cloud'))) {
            BATH_SOAP.cosmosTex();
            N.push(() => BATH_SOAP.skyReady());
        }
        // Картинки журнала: декодированы заранее, а не при первом показе.
        this.loadPics();
        for (const u of this.PICS) N.push(() => this._pics[u].ready || this._pics[u].failed);
        // Червь: габарит мерится после первых кадров рендерера (lust.js,
        // mountWorm), раньше него раскладка скачет.
        const t0 = performance.now();
        let frames = 0;
        const tick = () => { if (++frames < 4) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
        N.push(() => frames >= 4 && performance.now() - t0 > 120);
        return N;
    },

    // Обещание «всё нужное дозрело» (или вышло MAX). false — заход
    // отменили (cancel), ждать больше нечего.
    wait() {
        const run = ++this._run, t0 = performance.now();
        const N = this.needs();
        return new Promise((done) => {
            const step = () => {
                if (run !== this._run) return done(false);
                if (N.every(f => f()) || performance.now() - t0 >= this.MAX) return done(true);
                requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        });
    },

    // Закрыли ванную — ожидание прошлого захода больше ничего не решает.
    cancel() { this._run++; }
};
