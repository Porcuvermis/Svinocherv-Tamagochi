// ================= ПРОГРЕВ МИНИ-ИГР ПОД ЭКРАНОМ ЗАГРУЗКИ =================
// Игрок: «во время загрузки пусть подгрузятся все переходы в другие игры».
//
// ---------- ЗАЧЕМ ----------
// Первый вход в каждую игру был в разы дольше второго (замер под 4×
// замедлением, ноябрь→декабрь 2026): ванная 14 с против 2,6, аппарат
// алчности 21 с против 3,5, сад 10,6 против 5,5. Первый раз платится за всё
// сразу: рамка-шкурка дорисовывается (ensureSkin), картинки впервые
// разжимаются, шейдеры компилируются, текстуры едут в видеокарту, код
// впервые разгоняется. Плюс шкурки пяти игр дорисовывались в фоне ПОСЛЕ
// открытия комнаты — комната и первый вход делили процессор с ними.
//
// ---------- КАК ----------
// Пока экран загрузки чёрный (boot-screen.js, держатель 'warm'), каждая
// игра по очереди:
//   1. дорисовывает рамку и покров перехода (win.warmSkin — то же, что
//      рисовалось бы в простое, но сейчас и крупными кусками);
//   2. открывается и закрывается ПО-НАСТОЯЩЕМУ — open(), ждём её же
//      veilReady() (то, чего ждёт покров перехода), два кадра, close().
// Настоящий заход — единственный способ прогреть ВСЁ: у каждой игры свои
// ленивые куски, и список «что прогреть» отстал бы от кода в первый же
// месяц. Игры открываются строго по одной: память на всё сразу не
// рассчитана (алчность падала от памяти, docs/plan/31-greed-premium.md).
// Открытие ничего не начисляет и не пишет (инвариант 2): open() читает
// состояние, результат игра сообщает только из забега.
//
// Под пеленой #game-container обрезан в точку — открытая игра не видна и
// пальцем не достаётся.
//
// ---------- ПРОГРЕСС ----------
// Семь огоньков по кругу, цвета грехов (ни одного слова, инвариант 9):
// игра прогрета — её огонёк зажёгся. Вид — инлайном в <head> index.html,
// как и у самой пелены.
//
// ---------- ПРЕДОХРАНИТЕЛИ ----------
// Игра не дозрела за GAME_MS — закрываем и идём дальше. Весь прогрев
// дольше CAP_MS — бросаем остаток (дальше игры прогреваются как раньше,
// первым заходом), пелену отпускаем. Упала одна игра — остальные греются.
//
// В автотестах (navigator.webdriver) прогрева нет, если страница не просит
// его сама (window.SVINO_WARM = 1): каждый прогон ждал бы его.
const BootWarm = {
    SLICE: 40,         // мс работы за кусок рамки: огоньки не замирают
    GAME_MS: 9000,     // сколько ждать одну игру
    CAP_MS: 15000,     // весь прогрев, дальше — как есть

    on: false,
    active: false,     // идёт прогрев: игре знать, что её открыли не для игрока
    done: {},

    enabled() {
        if (typeof BootScreen === 'undefined' || !BootScreen.isVeiled()) return false;
        if (typeof navigator !== 'undefined' && navigator.webdriver && !window.SVINO_WARM) return false;
        return true;
    },

    // Держатель — сразу при загрузке файла: main.js отпускает свой ('game')
    // раньше, чем дойдёт до run(), и пелена успела бы открыться.
    hold() {
        this.on = this.enabled();
        if (this.on) BootScreen.hold('warm');
    },

    order() {
        const all = (typeof ECONOMY !== 'undefined' && ECONOMY.sinOrder) || ['pride', 'greed', 'envy', 'wrath', 'lust', 'gluttony', 'sloth'];
        return all.filter(s => typeof GameManager !== 'undefined' && GameManager.minigames[s]);
    },

    // Кадр, который не повиснет: в свёрнутом приложении rAF не приходит.
    frame() {
        return new Promise(r => { requestAnimationFrame(() => r()); setTimeout(r, 120); });
    },
    wait(ms) { return new Promise(r => setTimeout(r, ms)); },

    async run() {
        if (!this.on || this.active) return;
        this.active = true;
        const t0 = performance.now(), sins = this.order();
        BootScreen.extend(this.CAP_MS + 3000);
        this.lights(sins);
        try {
            for (const sin of sins) {
                const left = this.CAP_MS - (performance.now() - t0);
                if (left <= 0) { console.warn('[Прогрев] не уложился, дальше без него'); break; }
                const mg = GameManager.minigames[sin]();
                if (!mg) continue;
                const a = performance.now();
                let b = a;
                try {
                    if (mg.win && mg.win.warmSkin) await mg.win.warmSkin(this.SLICE);
                    b = performance.now();
                    await this.visit(mg, Math.min(this.GAME_MS, left));
                } catch (err) {
                    console.warn('[Прогрев]', sin, err);
                }
                // Сколько ушло на рамку и на заход — видно в 🐞 и прогонах.
                this.done[sin] = [Math.round(b - a), Math.round(performance.now() - b)];
                this.light(sin);
                await this.frame();
            }
        } finally {
            this.active = false;
            this.total = Math.round(performance.now() - t0);
            BootScreen.release('warm');
            document.addEventListener('boot:revealed', () => this.unlight(), { once: true });
        }
    },

    // Один заход: открыть, дождаться готовности, показать два кадра (первая
    // отрисовка — тоже прогрев: загрузка в видеокарту), закрыть.
    async visit(mg, ms) {
        if (!mg.open) return;
        mg.open();
        try {
            const ready = mg.veilReady ? mg.veilReady() : null;
            await Promise.race([Promise.resolve(ready), this.wait(ms)]);
            await this.frame();
            await this.frame();
        } finally {
            if (mg.close) mg.close();
        }
        await this.frame();
    },

    // ---------- ОГОНЬКИ ----------
    lights(sins) {
        const box = document.createElement('div');
        box.id = 'boot-warm';
        const R = 46;
        sins.forEach((sin, i) => {
            const a = -Math.PI / 2 + i * 2 * Math.PI / sins.length;
            const d = document.createElement('i');
            d.dataset.sin = sin;
            d.style.left = (R * Math.cos(a)).toFixed(1) + 'px';
            d.style.top = (R * Math.sin(a)).toFixed(1) + 'px';
            const c = typeof ECONOMY !== 'undefined' && ECONOMY.sins[sin] && ECONOMY.sins[sin].color;
            if (c) d.style.setProperty('--c', c);
            box.appendChild(d);
        });
        (document.body || document.documentElement).appendChild(box);
        this.box = box;
    },
    light(sin) {
        const d = this.box && this.box.querySelector(`[data-sin="${sin}"]`);
        if (d) d.classList.add('on');
    },
    unlight() {
        if (this.box) this.box.remove();
        this.box = null;
    }
};

if (typeof window !== 'undefined') {
    window.BootWarm = BootWarm;
    BootWarm.hold();
}
