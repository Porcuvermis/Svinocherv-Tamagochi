// ================= ПРОГРЕВ ПЕРЕХОДОВ ПОД ЭКРАНОМ ЗАГРУЗКИ =================
// Игрок: «во время загрузки пусть подгрузятся все переходы в другие игры».
//
// ---------- ЗАЧЕМ ----------
// Рамка-шкурка и покров перехода у пяти игр (пена, глаза, монеты, камеры,
// облака) рисовались в простое ПОСЛЕ открытия комнаты, кусками, начиная
// через 2,5 с (MinigameWindow.wearSkin). Тапнул игру раньше — недорисованное
// доделывалось разом в миг нажатия (ensureSkin): под 4× замедлением ванная
// стояла 3 с, сад — 2,8 с, и всё это время комната делила процессор с
// пятью фоновыми рисовальщиками.
//
// ---------- КАК ----------
// Пока экран загрузки чёрный (boot-screen.js, держатель 'warm'), игры по
// очереди дорисовывают рамку и переход (win.warmSkin — та же работа, что
// шла бы в простое, но сейчас и крупными кусками). Комната открывается,
// когда всё готово, и фоновой работы после неё не остаётся.
//
// ---------- ЧЕГО ЗДЕСЬ НЕТ И ПОЧЕМУ ----------
// Первая версия ещё и ОТКРЫВАЛА каждую игру под пеленой и закрывала
// (прогрев картинок, шейдеров, кода). На iPhone загрузка обрывалась,
// начиналась заново и вставала чёрным экраном: семь игр за несколько
// секунд — память холстов 175 МБ на пике против 71 и семь контекстов
// видеокарты против двух (замер при плотности экрана 3), а сборщик мусора
// между заходами не успевает. WebKit убивал страницу за память. Здесь —
// только то, что и без прогрева рисовалось в первые секунды: памяти не
// больше, чем было (docs/traps.md, п. 186).
//
// ---------- ПРОГРЕСС ----------
// Семь огоньков по кругу, цвета грехов (ни одного слова, инвариант 9): игра
// готова — её огонёк зажёгся. Вид — инлайном в <head> index.html, как и у
// самой пелены.
//
// ---------- ПРЕДОХРАНИТЕЛИ ----------
// Весь прогрев дольше CAP_MS — остаток дорисуется в простое, как раньше.
// Упала одна игра — остальные греются. Прошлый прогрев оборвался (страница
// умерла посреди него, метка в localStorage осталась) — этот запуск идёт без
// прогрева: петля «упал — перезапустился — упал» невозможна.
//
// В автотестах (navigator.webdriver) прогрева нет, если страница не просит
// его сама (window.SVINO_WARM = 1): каждый прогон ждал бы его.
const BootWarm = {
    SLICE: 40,         // мс работы за кусок рамки: огоньки не замирают
    CAP_MS: 10000,     // весь прогрев, дальше — в простое, как раньше
    MARK: 'svino.bootWarm',

    on: false,
    active: false,
    done: {},

    enabled() {
        if (typeof BootScreen === 'undefined' || !BootScreen.isVeiled()) return false;
        if (typeof navigator !== 'undefined' && navigator.webdriver && !window.SVINO_WARM) return false;
        // Метка прошлого прогрева на месте — он не дошёл до конца, и страница
        // не выгружалась штатно (pagehide снимает метку): умерла посреди.
        try {
            if (localStorage.getItem(this.MARK)) {
                localStorage.removeItem(this.MARK);
                console.warn('[Прогрев] прошлый оборвался — этот запуск без него');
                this.skipped = true;
                return false;
            }
        } catch (e) { /* без хранилища — без предохранителя */ }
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

    mark(on) {
        try { if (on) localStorage.setItem(this.MARK, String(Date.now())); else localStorage.removeItem(this.MARK); } catch (e) { /* нет хранилища */ }
    },

    async run() {
        if (!this.on || this.active) return;
        this.active = true;
        const t0 = performance.now(), sins = this.order();
        BootScreen.extend(this.CAP_MS + 3000);
        this.mark(true);
        // Штатная выгрузка (перезагрузка на новую сборку посреди прогрева) —
        // не обрыв: метку снять, иначе следующий запуск прошёл бы без прогрева.
        const unload = () => this.mark(false);
        window.addEventListener('pagehide', unload);
        this.lights(sins);
        try {
            for (const sin of sins) {
                if (performance.now() - t0 > this.CAP_MS) { console.warn('[Прогрев] не уложился, остаток — в простое'); break; }
                const mg = GameManager.minigames[sin]();
                const a = performance.now();
                try {
                    if (mg && mg.win && mg.win.warmSkin) await mg.win.warmSkin(this.SLICE);
                } catch (err) {
                    console.warn('[Прогрев]', sin, err);
                }
                this.done[sin] = Math.round(performance.now() - a);   // видно в 🐞
                this.light(sin);
                await this.frame();
            }
        } finally {
            this.active = false;
            this.total = Math.round(performance.now() - t0);
            this.mark(false);
            window.removeEventListener('pagehide', unload);
            BootScreen.release('warm');
            document.addEventListener('boot:revealed', () => this.unlight(), { once: true });
        }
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
