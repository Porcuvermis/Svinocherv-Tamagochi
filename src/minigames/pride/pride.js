// ================= ТЩЕСЛАВИЕ: ВЫХОД ПО КОВРОВОЙ ДОРОЖКЕ =================
// Червь выходит из машины на ковровую дорожку и идёт двадцать секунд НА
// ЗРИТЕЛЯ — как звезда идёт на камеры. По бокам — ограждения и толпа, они
// проплывают мимо и уходят за спину. Игрок ловит вспышки и поцелуи.
//
// Замысел целиком — docs/plan/17-pride.md. Здесь только правила и связь с
// картинкой; сама картинка и вся перспектива — в pride-art.js, числа
// баланса — в ECONOMY.minigames.pride (инвариант 3).
//
// ---------- ЧТО ЗАМЕНИЛО ШКАЛУ ----------
// Раньше был свой счётчик 0..100: попадание +8, промах −5, набрал сто —
// победа. Его больше нет. Прогресс — это сама дорожка, и читается он СЗАДИ:
// арка входа с машиной остаются позади и уезжают к горизонту ровно за время
// выхода. Червь идёт на камеру, значит впереди показывать нечего — там
// зритель; зато пройденное видно целиком. Одной сущностью в интерфейсе
// меньше, и ни одной цифры не надо.
//
// Проигрыша тоже нет: дойти до конца дорожки нельзя не суметь. Шкала греха
// закрывается всегда (правило «гарантия лежит в шкале»), а собранное внимание
// решает только размер выплаты.
//
// ---------- ТРИ ВЕЩИ, КОТОРЫЕ СЧИТАЮТСЯ ----------
//   • ВСПЫШКА — зона за ограждением, в толпе. Денег не даёт, даёт ажиотаж.
//   • ПОЦЕЛУЙ — зона на самом черве. Даёт и ажиотаж, и деньги.
//   • АЖИОТАЖ — во сколько раз дороже поцелуй. Копится с попаданий,
//     проседает с промахов и НИКОГДА не обнуляется (почему — в плане,
//     раздел 5: с обнулением покупка машины не давала ничего).
// Отсюда главное: вспышки нельзя игнорировать. Они не платят, но держат
// множитель, а множитель — это цена поцелуя.
//
// ---------- ЧЕГО ЗДЕСЬ НЕ БУДЕТ ----------
// Ускорения тайминга зон в любом виде: один раз уже сделали, и игра стала
// непроходимой. Сложность растёт ТОЛЬКО частотой появления зон, и её задаёт
// покупка массовки. Зона попадания при этом всегда равна видимому пятну:
// расхождение между тем, что видно, и тем, что засчитывается, — обман, а не
// сложность (docs/plan/17-pride.md, разделы 1–2 и 12).

// Числа ВИДА, а не баланса. Всё, что меняет сложность и доход, живёт в
// конфиге экономики и приезжает сюда через Backend.prideRun().
const PRIDE_VIEW = {
    CLUSTERS: 10,         // гроздей толпы на каждой стороне (от края кадра до горизонта)
    POST_STEP: 5.5,       // через сколько единиц глубины стоит столбик ограждения
    POST_LAT: 1.2,        // где он стоит поперёк: за бордюром (1.12), перед толпой (1.34)
    PETALS_MAX: 74,       // лепестков на всю длину на верхней ступени ковра;
                          // сколько из них лежит — PRIDE_RUN.carpetLook
    WEAR: 44,             // пятен и заплат на дешёвом ковре (две первые ступени)
    LIGHT_STEP: 1.4,      // огни вдоль ковра на верхней ступени — шаг по глубине
    // ---------- ПОПЕРЕЧНАЯ ДОРОГА (у начала ковра) ----------
    // В единицах глубины (1 ≈ 0.36 м). Едет вместе с машиной: бордюр — это
    // конец ковра (carpetEnd), за ним дорога, на ней машина боком.
    CURB_D: 0.6,          // верх ближнего бордюра
    CAR_GAP: 2.0,         // от бордюра до борта машины (≈ 0.7 м): полоса
                          // асфальта с краевой линией перед машиной — по ней
                          // и читается дорога, остальное машина закрывает
    ROAD_D: 17,           // ширина дороги — две полосы
    CROWD_CURB: 11,       // первая гроздь толпы — в четырёх метрах от бордюра:
                          // машина шире ковра вдвое, и толпа у самого бордюра
                          // закрывала ей нос и корму — дешёвую машину надо
                          // разглядеть целиком (ревизия 18.12)
    POST_CURB: 0.45,      // первый столбик — у самого бордюра
    CROWD_ROWS: 4,        // силуэтов в грозди без покупки массовки
    WORM_SCALE: 1.16,     // во сколько раз червь крупнее своего натурального
                          // размера. Он тут главный в кадре, а с хвостом,
                          // ушедшим за спину, фигура стала заметно компактнее
                          // и в полный кадр уже не читалась
    SPAWN_TRIES: 14,      // бросков при поиске места для зоны. Больше, чем
                          // было: поток гуще, и место искать труднее
    ZONE_GAP: 1.0,        // насколько зоны держатся друг от друга (в радиусах).
                          // Ровно радиус: центры не ближе, чем на радиус, —
                          // зоны касаются, но не наезжают. Больше — и на
                          // верхней ступени массовки места просто не хватает,
                          // спавн срывается, и купленная плотность не даётся
    FLASH_MAX_Z: 46,      // дальняя граница, где ещё вспыхивает толпа. Ближняя —
                          // не своя, а общая с толпой (PRIDE_ART.Z_CROWD_MIN):
                          // вспышка обязана приходить оттуда, где стоят люди
    AMBIENT_MS: 620,      // как часто щёлкает фоновая вспышка при нулевом ажиотаже
    CHANGE_MS: 750,       // сколько едут декорации при смене
    COUNT_STEP_MS: 500,   // одна цифра отсчёта: три цифры = полторы секунды
    END_HOLD_MS: 2400     // сколько кадр стоит на финише, прежде чем вернуться к старту.
                          // Меньше двух секунд — начисленное число не успевают прочитать
};

// ---------- ЛИЦО ЗВЕЗДЫ ----------
// Покерфейс и надменность — это не улыбка и не злость, а ОТСУТСТВИЕ реакции
// на происходящее. Собирается из четырёх вещей, и каждая делает свою:
//   • веки приспущены — «мне всё это слегка утомительно»;
//   • брови опущены к переносице, но чуть-чуть: нахмуренность читается
//     злостью, а нужно безразличие;
//   • рот ровной чертой, без изгиба в любую сторону;
//   • голова откинута назад — смотрит сверху вниз даже на того, кто выше.
// Взгляд при этом строго прямо: бегающие глаза выдают интерес, а звезда
// заинтересованной быть не должна.
const PRIDE_FACE = {
    eyelidLevel: 0.34,
    browRaise: -0.22,
    mouthCurve: 0,
    mouthOpenness: 0,
    headTilt: -5,
    gazeX: 0,
    gazeY: 0.06,
    eyeSmile: 0
};

const PrideMinigame = {
    screenElement: null,
    win: null,
    svgEl: null,
    sceneEl: null,
    roomEl: null,
    zonesEl: null,
    fxEl: null,
    hudEl: null,
    uiEl: null,
    storeEl: null,
    countEl: null,
    wormHost: null,
    wormHandle: null,

    // ---------- СОСТОЯНИЕ ВЫХОДА ----------
    // 'wardrobe' — гримёрка: червь у зеркала, ячейки наряда, окно покупок;
    // 'change'   — смена декораций: гримёрка разъезжается, дорожка приезжает;
    // 'count'    — отсчёт 3-2-1 перед выходом;
    // 'run'      — идёт выход;
    // 'done'     — дошёл, награда показана, дальше обратно в гримёрку.
    phase: 'wardrobe',
    // Вкладка окна покупок: 'boost' — прокачка, ключ гнезда — полка магазина
    // одежды (pride-store.js). Полка на гнездо, а не «весь наряд одной
    // кучей»: на трёх десятках вещей куча — свалка, где шляпы вперемешку с
    // хвостами.
    storeTab: 'boost',
    // Гнездо, чей список раскрыт в гримёрке. Не магазин: здесь только
    // КУПЛЕННОЕ, и выбирается, что надеть (как карточка слота в лобби гнева).
    openSlot: null,
    storeOpen: false,
    countLeft: 0,
    params: null,        // числа этого выхода: интервал, потолок, радиус
    speed: 0,            // единиц глубины в секунду
    kisses: 0,
    // Стрик — сколько БЕЛЫХ зон закрыто подряд. Он же множитель, он же
    // разрешение червю быть поцелованным: при нуле поцелуйных зон нет вовсе.
    streak: 0,
    hits: 0,
    misses: 0,
    awardedKisses: null, // сколько НАЧИСЛИЛИ (публика могла устать) — приходит
                         // с той стороны, мини-игра этого не решает

    clusters: [],
    posts: [],
    petals: [],
    wear: [],
    lights: [],
    car: null,       // она же шкала выхода: см. шапку
    targets: [],
    bag: [],             // мешок типов зон, см. nextIsKiss()
    tokenCounter: 0,
    spawnAcc: 0,
    ambientAcc: 0,

    wormBox: null,       // габарит силуэта в единицах сцены — по нему кладутся поцелуи
    // ---------- ЧТО ИЗ ХОЛСТА РЕАЛЬНО ВИДНО ----------
    // Холст вписан в окно с ОБРЕЗКОЙ (slice): на узком экране срезаются верх
    // и низ, на широком — бока, и сколько именно, зависит от телефона. Всё,
    // что обязано быть видно целиком — счёт, ценники, зоны, — считается от
    // этого прямоугольника, а не от границ холста. Пока считалось от границ,
    // счёт на iPhone срезало верхним краем.
    safe: { x0: 0, y0: 0, x1: 390, y1: 844 },
    rafId: null,
    lastTs: null,
    _bound: false,

    // ---------- СБОРКА ----------
    init() {
        this.screenElement = document.getElementById('pride-game');
        if (!this.screenElement) return;

        if (typeof MinigameWindow !== 'undefined') {
            this.win = MinigameWindow.attach(this.screenElement, {
                sin: 'pride',
                // рамка из фотоаппаратов (pride-cameras.js), docs/plan/32-pride-cameras.md
                skin: typeof PrideCameras !== 'undefined' ? PrideCameras : null,
                onLeave: () => this.close(),
                // Пока червь идёт по дорожке — уходить есть откуда: собранное
                // за выход пропадёт. У машины терять нечего.
                canLeave: () => this.phase !== 'run'
            });
        }

        // Для перевода координат и для ввода берётся ВЕРХНИЙ холст: он ловит
        // касания. Оба холста заданы одним viewBox и вписаны одинаково,
        // поэтому единицы сцены у них общие.
        this.svgEl = document.getElementById('pr-svg-top');
        this.sceneEl = document.getElementById('pr-scene');
        this.roomEl = document.getElementById('pr-room');
        this.zonesEl = document.getElementById('pr-zones');
        this.fxEl = document.getElementById('pr-fx');
        this.hudEl = document.getElementById('pr-hud');
        this.uiEl = document.getElementById('pr-ui');
        this.storeEl = document.getElementById('pr-store');
        this.countEl = document.getElementById('pr-count');
        this.wormHost = document.getElementById('pr-worm');
        if (!this.svgEl) return;

        this.sceneEl.innerHTML = PRIDE_ART.scene();
        this.roomEl.innerHTML = PRIDE_ART.room();

        // Своя debug-панель: прокачка тщеславия меряется месяцами, и проверить
        // игру с широкой зоной или множителем ×7 честным путём нельзя.
        if (typeof PrideDebug !== 'undefined') PrideDebug.init(this.screenElement);

        if (!this._bound) {
            this._bound = true;
            this.svgEl.addEventListener('pointerdown', (e) => this.onDown(e));
            window.addEventListener('resize', () => {
                if (!this.screenElement.classList.contains('active')) return;
                // Изменился размер — изменилась и видимая область, а по ней
                // расставлен весь интерфейс.
                this.fitRoomLit();
                this.layoutWorm();
                this.renderAll();
            });
            // Что именно начислили за выход — говорит ядро, а не мини-игра
            // (инвариант 2). Показать ответ можно только дождавшись его.
            GameEvents.on('minigame:awarded', (awarded) => {
                if (!awarded || awarded.sin !== 'pride') return;
                this.awardedKisses = (awarded.currencies || {}).pride_kiss || 0;
                // Поцелуи уже сложились в жетоны (Backend.settleExchange), но
                // показ ссыпает их в шкалу по дольке (pride-purse.js).
                this.purseAwarded();
                this.renderHud();
            });
        }
    },

    open() {
        if (!this.screenElement) this.init();
        this.screenElement.classList.add('active');
        if (typeof MinigameWindow !== 'undefined') MinigameWindow.pauseRoom();
        this.roomPose = true;
        // Свет гримёрки собирается сразу: покров перехода ждёт его (veilReady,
        // pride-room-lit.js), а без покрова гримёрка проявится сама.
        this.roomLitStart();
        // Дорожка собирается следом, под тем же покровом: к старту выхода она
        // готова, и смена декораций не ждёт видеокарту.
        this.runLitStart();
        this.enterWardrobe();
        if (typeof PrideDebug !== 'undefined') PrideDebug.render();
        this.mountWorm();
        // Два вложенных кадра: сегменты напольной цепи получают свой
        // transform только в ПЕРВОМ тике рендерера, и до него габарит
        // силуэта врёт (та же причина, что и в старой версии этой игры).
        requestAnimationFrame(() => requestAnimationFrame(() => this.layoutWorm()));
        if (this.rafId) cancelAnimationFrame(this.rafId);
        this.lastTs = null;
        this.rafId = requestAnimationFrame((t) => this.loop(t));
    },

    close() {
        if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
        this.clearTargets();
        // Фаза сбрасывается ЗДЕСЬ, а не только при следующем открытии: с
        // застрявшим 'run' игра считает, что выход всё ещё идёт, и мешает
        // выйти по крестику в следующий раз.
        this.phase = 'idle';
        if (this.wormHandle && this.wormHandle.setTreadmill) this.wormHandle.setTreadmill(0);
        this.purseStop();
        this.closeStore();
        this.roomLitStop();
        this.runLitStop();
        this.screenElement.classList.remove('active');
        if (typeof MinigameWindow !== 'undefined') {
            MinigameWindow.resumeRoom();
            MinigameWindow.restoreHud();
        }
        if (typeof GameManager !== 'undefined' && GameManager.updateUI) GameManager.updateUI();
    },

    // ---------- КОСТЮМЕРНАЯ ----------
    // Точка входа в грех и точка возврата после выхода. Здесь одеваются,
    // покупают и отсюда стартуют — как в лобби гнева, только вместо брони
    // наряд, а вместо боя выход на публику.
    enterWardrobe() {
        this.resetRun();
        this.phase = 'wardrobe';
        this.closeStore();
        this.setDecor('room');
        // Червя пересобираем: наряд мог смениться, а он живёт в модели.
        this.mountWorm();
        // ---------- СНАЧАЛА РАСКЛАДКА, ПОТОМ ИНТЕРФЕЙС ----------
        // Видимый кусок холста (safe) считается в layoutWorm, а по нему
        // ставятся счёт, слоты, кнопки и ценники. Рисовать их ДО него значит
        // рисовать по границам холста, а не по границам экрана: на телефоне,
        // где холст обрезан сильнее, чем в тестовом окне, счёт уезжал под
        // шапку окна, а кнопка магазина — за нижний край.
        //
        // Два вложенных кадра — не суеверие: сегменты напольной цепи
        // получают свой transform только в первом тике рендерера, и до него
        // габарит силуэта врёт.
        requestAnimationFrame(() => requestAnimationFrame(() => {
            this.layoutWorm();
            this.renderAll();
        }));
        this.renderAll();
    },

    renderAll() {
        this.renderUI();
        this.renderStore();
        this.renderHud();
    },

    // Числа выхода берутся заново каждый раз: между двумя выходами игрок мог
    // что-то купить.
    resetRun() {
        this.params = Backend.prideRun();
        this.kisses = 0;
        this.streak = 0;
        this.hits = 0;
        this.misses = 0;
        this.awardedKisses = null;
        this.spawnAcc = 0;
        this.ambientAcc = 0;
        this.bag = [];
        // Скорость выводится из длины выхода, а не задаётся отдельно: машина
        // ОБЯЗАНА добраться до горизонта ровно тогда, когда кончится время,
        // иначе она приезжает то раньше, то позже и перестаёт быть шкалой.
        this.speed = (PRIDE_ART.Z_FAR - PRIDE_ART.Z_START) / (this.params.runMs / 1000);
        this.clearTargets();
        this.buildMovers();
        if (this.wormHandle && this.wormHandle.setTreadmill) this.wormHandle.setTreadmill(0);
    },

    // ---------- СМЕНА ДЕКОРАЦИЙ ----------
    // Один вызов на обе стороны: 'room' — костюмерная на месте, дорожка
    // разъехалась; 'carpet' — наоборот. Двигаются КУСКИ, и каждый в свою
    // сторону: задник гримёрки вверх, пол вниз, а
    // дорожка приезжает им на смену теми же путями. Читается это работой
    // сцены — увезли одно, привезли другое.
    //
    // Едет всё на css-переходах, то есть на композиторе: ни одной
    // перерисовки, что бы ни лежало внутри групп.
    setDecor(which, animated) {
        const room = which === 'room';
        const hide = [], moved = [];
        // Свет гримёрки едет КУСКАМИ: картинка шейдера одна, и на время
        // переезда она режется по линии пола на задник и пол (pride-room-lit.js).
        const litHost = document.getElementById('pr-room-lit');
        const gl = this.roomMode === 'gl' && this.lit && this.lit.alive;
        const pieces = gl && animated && this.splitRoom();
        if (litHost) {
            litHost.classList.remove('away');
            // Куски только что показаны: без чтения стиля браузер не знает их
            // начального положения, и первый переезд прыгнул бы без перехода.
            if (pieces) void litHost.offsetWidth;
        }
        const put = (id, x, y, on) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.style.transition = animated ? `transform ${PRIDE_VIEW.CHANGE_MS}ms cubic-bezier(.5,.05,.3,1)` : 'none';
            // Пока едет — видима любая декорация, даже уезжающая: иначе
            // половина смены пройдёт с пустым экраном.
            el.style.visibility = 'visible';
            // Слой композитора выдаётся ТОЛЬКО на время переезда: постоянный
            // will-change держал бы девять полноэкранных слоёв в памяти всё
            // время, пока игра открыта, ради трёх четвертей секунды.
            el.style.willChange = animated ? 'transform' : '';
            el.style.transform = on ? 'translate(0,0)' : `translate(${x}px,${y}px)`;
            if (!on) hide.push(el);
            moved.push(el);
        };
        const H = PRIDE_ART.H;
        // Гримёрка — двумя кусками, как задник и сценический пол: всё, что
        // стоит у стены (зеркало с лампами, шкаф), взлетает вместе со стеной.
        put('pr-room-back', 0, -H, room);
        put('pr-room-floor', 0, H, room);
        put('pr-room-l', 0, -H, room);
        put('pr-room-r', 0, -H, room);
        // Дорожка — тоже двумя кусками и по той же линии: небо с городом и
        // лучами уходит вверх, улица с ковром, толпой и машиной — вниз
        // (слой #pr-run-lit, pride-run-lit.js).
        const runHost = document.getElementById('pr-run-lit');
        if (runHost) runHost.classList.remove('away');
        put('pr-run-skyset', 0, -H, !room);
        put('pr-run-groundset', 0, H, !room);
        if (pieces) {
            put('pr-lit-back', 0, -H, room);
            put('pr-lit-floor', 0, H, room);
        } else if (litHost && room) {
            // Гримёрка на месте без переезда (закрыли посреди выхода, вошли
            // заново): куски обязаны стоять дома, иначе следующий старт
            // повёл бы их «из-за края за край» — и их не видно вовсе.
            litHost.querySelectorAll('.pr-lit-piece').forEach(c => {
                c.style.transition = 'none';
                c.style.transform = 'translate(0px, 0px)';
                c.style.visibility = 'visible';
            });
        }

        // Уехавшую декорацию ПРЯЧЕМ. Она за краем холста и не видна, но
        // браузер продолжает считать её слоем и растрировать: за экраном
        // лежит либо вся дорожка с толпой, либо вся костюмерная с занавесом
        // в тринадцать складок. Это ровно тот случай, когда «невидимое» и
        // «не отрисовывается» — разные вещи (docs/traps.md, п. 38).
        if (this._hideTimer) clearTimeout(this._hideTimer);
        const apply = () => {
            hide.forEach(el => { el.style.visibility = 'hidden'; });
            moved.forEach(el => { el.style.willChange = ''; });
            // Переезд кончился: куски не нужны, холст света — целый, а уехавшая
            // гримёрка не рисуется вовсе.
            if (this._pieces) this.joinRoom();
            if (litHost) litHost.classList.toggle('away', !room);
            if (runHost) runHost.classList.toggle('away', room);
        };
        if (animated) this._hideTimer = setTimeout(apply, PRIDE_VIEW.CHANGE_MS + 40);
        else apply();
    },

    // ---------- ПОДВИЖНОЕ: ТОЛПА, СТОЛБИКИ, ЛЕПЕСТКИ, МАШИНА ----------
    // Всё это стоит на одной плоскости и едет по одному правилу: глубина
    // растёт, остальное считает перспектива. Здесь только ЧИСЛА — где что
    // стоит; рисует их один холст за кадр (pride-run-lit.js, drawMovers).
    //
    // Всё подвижное едет С ОДНОЙ скоростью. Толпа раньше ехала медленнее
    // ковра (параллакс), но теперь между ковром и толпой стоят столбики с
    // канатом: толпа, отстающая от собственного ограждения, читается
    // ползущей по тротуару.
    //
    // Ближняя граница у всего — за краем кадра (Z_NEAR < 0): перескочивший
    // с горизонта предмет появляется снизу-сбоку из-за кадра, а не
    // вспыхивает посреди экрана.
    Z_NEAR: -3,

    buildMovers() {
        const A = PRIDE_ART, V = PRIDE_VIEW, NEAR = this.Z_NEAR;
        const rnd = A.rng(97);
        this.clusters = [];
        this.posts = [];
        this.petals = [];
        const L = A.Z_FAR - NEAR, span = L / V.CLUSTERS;
        const loop = (z, len) => NEAR + (((z - NEAR) % len) + len) % len;
        // Толпа и ограждение НАЧИНАЮТСЯ у бордюра: дальше — дорога с машиной,
        // и людей там нет. Всё едет с одной скоростью, поэтому раскладка,
        // заданная от бордюра на старте, держится весь выход: первая гроздь и
        // первый столбик так и стоят у бордюра, пока он уезжает к горизонту.
        for (let side = -1; side <= 1; side += 2) {
            for (let i = 0; i < V.CLUSTERS; i++) {
                // Стороны сдвинуты друг относительно друга: иначе толпа идёт
                // парами напротив и читается забором, а не людьми.
                this.clusters.push({
                    side, spr: (side < 0 ? 0 : 3) + i % 3,
                    z: loop(A.Z_START - V.CROWD_CURB - i * span - (side > 0 ? span * 0.42 : 0), L)
                });
            }
        }
        // Столбики — на всю длину, но видны только на расстеленном ковре
        // (drawMovers). Первая пара — у самого бордюра.
        const nPost = Math.ceil(L / V.POST_STEP), LP = nPost * V.POST_STEP;
        for (let side = -1; side <= 1; side += 2) {
            for (let i = 0; i < nPost; i++) this.posts.push({ side, z: loop(A.Z_START - V.POST_CURB - i * V.POST_STEP, LP) });
        }
        // Лепестки — сразу на шестую ступень ковра, а кадр рисует долю u <
        // нужного числа: раскладка по глубине ровная на любой ступени, и
        // покупка не перетасовывает те, что уже лежали. gold — кандидат в
        // золотые (с третьей ступени).
        const nPet = V.PETALS_MAX;
        for (let i = 0; i < nPet; i++) {
            this.petals.push({
                z: NEAR + (i + rnd()) * (A.Z_FAR - NEAR) / nPet,
                lat: (rnd() * 2 - 1) * 0.78, rot: rnd() * Math.PI * 2, kind: i % 3,
                u: rnd() * nPet, gold: rnd() < 0.3
            });
        }
        // Износ дешёвого ковра — тем же порядком, что лепестки.
        this.wear = [];
        for (let i = 0; i < V.WEAR; i++) {
            this.wear.push({
                z: NEAR + (i + rnd()) * (A.Z_FAR - NEAR) / V.WEAR,
                lat: (rnd() * 2 - 1) * 0.72, rot: (rnd() - 0.5) * 0.9, kind: i % 4, u: rnd()
            });
        }
        // Огни вдоль кромки — как столбики, на целое число шагов.
        this.lights = [];
        const nL = Math.ceil(L / V.LIGHT_STEP);
        for (let side = -1; side <= 1; side += 2) {
            for (let i = 0; i < nL; i++) this.lights.push({ side, i, z: loop(A.Z_START - 0.2 - i * V.LIGHT_STEP, nL * V.LIGHT_STEP) });
        }
        // Ковёр кончается у бордюра поперечной дороги, на дороге — машина
        // боком, дверь открыта над ковром: червь только что из неё вышел.
        // car.z — глубина бордюра (конец ковра); дорога, машина, толпа и
        // столбики уезжают к горизонту вместе с ним, и по ним видно, сколько
        // пройдено.
        this.car = { z: A.Z_START };
        this.flashes = [];
        this.placeMovers();
    },

    // Сдвиг всего подвижного на dz с перескоком через край.
    moveMovers(dz) {
        const A = PRIDE_ART, NEAR = this.Z_NEAR, L = A.Z_FAR - NEAR;
        const wrap = (o) => { o.z += dz; if (o.z > A.Z_FAR) o.z -= L; };
        this.clusters.forEach(wrap);
        this.petals.forEach(wrap);
        (this.wear || []).forEach(wrap);
        const LL = Math.ceil(L / PRIDE_VIEW.LIGHT_STEP) * PRIDE_VIEW.LIGHT_STEP;
        (this.lights || []).forEach(o => { o.z += dz; if (o.z > NEAR + LL) o.z -= LL; });
        // Столбики перескакивают на целое число шагов: иначе на шве
        // перескока два соседних столбика встали бы впритык.
        const LP = Math.ceil(L / PRIDE_VIEW.POST_STEP) * PRIDE_VIEW.POST_STEP;
        this.posts.forEach(p => { p.z += dz; if (p.z > NEAR + LP) p.z -= LP; });
        if (this.car) this.car.z += dz;
    },

    // Кадр подвижного. Имя прежнее: зовут его и старт, и смена поз.
    placeMovers() {
        if (this.drawMovers) this.drawMovers();
    },

    // Дальний край ковра — бордюр поперечной дороги.
    carpetEnd() {
        return Math.min(PRIDE_ART.Z_FAR, this.car ? this.car.z : PRIDE_ART.Z_START);
    },
    // Где стоит борт машины: за бордюром и щелью до колёс.
    carZ() {
        return this.carpetEnd() + PRIDE_VIEW.CURB_D + PRIDE_VIEW.CAR_GAP;
    },

    // ---------- ПЕРСОНАЖ ----------
    mountWorm() {
        if (!window.WormModelAPI || !window.WormRenderer || !this.wormHost) return;
        const model = window.WormModelAPI.loadWormModel();
        if (!this.wormHandle) {
            // Холст персонажа размером В ЕДИНИЦАХ СЦЕНЫ, а весь перевод в
            // пиксели — одним transform в layoutWorm(). Тогда координаты
            // червя и координаты дорожки — одни и те же числа, и зону
            // «поцелуй на черве» можно ставить прямо по его габариту.
            this.wormHost.style.width = PRIDE_ART.W + 'px';
            this.wormHost.style.height = PRIDE_ART.H + 'px';
            this.wormHandle = window.WormRenderer.mount(this.wormHost, model, {
                context: 'pride',
                wander: false,     // по дорожке он не бродит: мир едет мимо него
                blink: true,
                idleWave: true,
                pose: 'standing',
                // ---------- НА НЕГО СМОТРЯТ В ЛОБ ----------
                // Хвост уходит ОТ КАМЕРЫ за спину, а не вбок: боковой хвост
                // при взгляде в лоб превращает фигуру в букву «Г» — тело по
                // центру дорожки, а хвост зачем-то уехал влево. Число —
                // перспективное укорочение звена; виляние выносит кончик
                // из-за силуэта, и хвост в кадре только так и виден.
                tailDepth: 0.62,
                anchorX: 0.5,
                anchorY: 0.55
            });
            // Морда прямо на камеру и не двигается: звезда идёт на публику,
            // а не ищет её глазами.
            this.wormHandle.setHeadPose('center', { instant: true });
            this.wormHandle.setLivePose(PRIDE_FACE);
        } else {
            this.wormHandle.update(model);
            this.wormHandle.setHeadPose('center', { instant: true });
            this.wormHandle.setLivePose(PRIDE_FACE);
        }
    },

    // Ставит червя ногами на опорную строку кадра и запоминает его габарит в
    // единицах сцены. Габарит меряется, а не задаётся числом: персонаж
    // растёт, и захардкоженная коробка поехала бы вместе с взрослением.
    layoutWorm() {
        if (!this.wormHandle || !this.wormHost || !this.svgEl) return;
        const parent = this.wormHost.offsetParent || this.wormHost.parentElement;
        if (!parent) return;
        // Видимый кусок холста — в единицах сцены. Считается здесь, потому
        // что здесь уже дёрнута раскладка: второй раз за кадр её трогать
        // нельзя (docs/traps.md).
        const r = parent.getBoundingClientRect();
        const tl = this.fromScreen(r.left, r.top);
        const br = this.fromScreen(r.right, r.bottom);
        this.safe = {
            x0: Math.max(0, tl.x), y0: Math.max(0, tl.y),
            x1: Math.min(PRIDE_ART.W, br.x), y1: Math.min(PRIDE_ART.H, br.y)
        };
        // Единица сцены в пикселях РАСКЛАДКИ, то есть без масштаба холста:
        // им отмасштабирован и сам слой червя, и учесть его дважды значит
        // раздуть персонажа (в Telegram, где масштаб перестал быть единицей,
        // это и вылезало бы). SvgSpace считает обе величины сразу и без
        // getScreenCTM — см. src/core/svg-space.js.
        const p0 = SvgSpace.toLocal(this.svgEl, 0, 0, parent);
        const k = SvgSpace.unit(this.svgEl) || 1;
        // Червь крупнее сцены на WORM_SCALE, поэтому внутри его холста одна
        // единица длиннее единицы сцены ровно во столько же раз — и все
        // сдвиги, которые считаются в единицах сцены, надо делить на это
        // число, прежде чем отдавать рендереру.
        const S = PRIDE_VIEW.WORM_SCALE;
        this._wormBase = { x: p0.x, y: p0.y, k, S };
        // Раскладка — без перехода: замер по середине переезда врал бы.
        this.wormHost.style.transition = 'none';
        this.wormHost.style.transform = this.wormTransform(this.roomPose);

        const body = this.wormHandle.svgRoot.querySelector('.worm-root');
        if (!body) return;
        const box = body.getBoundingClientRect();
        if (box.width < 1) return;
        // ---------- ГАБАРИТ — В ПОЗЕ ДОРОЖКИ ----------
        // Меряется червь в той позе, в какой стоит сейчас (в гримёрке он левее
        // и мельче), а запоминается — в позе дорожки: по этому габариту на
        // выходе кладутся поцелуи. Обратный пересчёт — та же поза наоборот.
        const P = this.posePoint(this.roomPose);
        const back = (q) => ({ x: PRIDE_ART.CX + (q.x - P.x) / P.r,
                               y: PRIDE_ART.Y_FEET + (q.y - PRIDE_ART.Y_FEET) / P.r });
        const a = back(this.fromScreen(box.left, box.top));
        const b = back(this.fromScreen(box.right, box.bottom));
        const dx = PRIDE_ART.CX - (a.x + b.x) / 2;
        const dy = PRIDE_ART.Y_FEET - b.y;
        const pos = this.wormHandle.getPosition();
        this.wormHandle.setPosition(pos.x + dx / S, pos.y + dy / S);
        this.wormBox = { x: a.x + dx, y: a.y + dy, w: b.x - a.x, h: b.y - a.y };

        // Тень червя на ковре рисует холст подвижного по этому габариту.
        this.placeMovers();
        const rs = this.roomEl.querySelector('#pr-room-shadow');
        if (rs) {
            // Габарит червя — вместе с ушами, а стоит он на узком хвосте:
            // тень по полной ширине выходила втрое шире опоры.
            const r = PRIDE_ROOM.WORM_K;
            rs.setAttribute('rx', (this.wormBox.w * 0.3 * r).toFixed(1));
            rs.setAttribute('ry', (this.wormBox.w * 0.07 * r).toFixed(1));
        }
    },

    // ---------- ДВЕ ПОЗЫ: ГРИМЁРКА И ДОРОЖКА ----------
    // В гримёрке червь стоит левее (справа колонка ячеек) и чуть мельче, на
    // дорожке — по центру и в полный рост. Поза — это только сдвиг и масштаб
    // вокруг ног, поверх обычной раскладки: внутренняя позиция персонажа одна
    // на обе, и переезд из позы в позу — один css-переход слоя червя, на
    // композиторе, ровно за смену декораций.
    posePoint(room) {
        return room ? { x: PRIDE_ROOM.CX, r: PRIDE_ROOM.WORM_K } : { x: PRIDE_ART.CX, r: 1 };
    },
    wormTransform(room) {
        const B = this._wormBase;
        if (!B) return '';
        const P = this.posePoint(room);
        const fx = PRIDE_ART.CX / B.S, fy = PRIDE_ART.Y_FEET / B.S, tx = P.x / B.S;
        // Одинаковый список функций в обеих позах: переход тогда идёт по
        // каждой функции отдельно, а не через разложение матриц.
        return `translate(${B.x.toFixed(1)}px, ${B.y.toFixed(1)}px) scale(${(B.k * B.S).toFixed(4)}) ` +
               `translate(${tx.toFixed(2)}px, ${fy.toFixed(2)}px) scale(${P.r}) ` +
               `translate(${(-fx).toFixed(2)}px, ${(-fy).toFixed(2)}px)`;
    },
    applyWormPose(room, animated) {
        this.roomPose = room;
        if (!this.wormHost || !this._wormBase) return;
        this.wormHost.style.transition = animated
            ? `transform ${PRIDE_VIEW.CHANGE_MS}ms cubic-bezier(.5,.05,.3,1)` : 'none';
        this.wormHost.style.transform = this.wormTransform(room);
    },
    // Габарит червя в гримёрке — из габарита в позе дорожки.
    roomWormBox() {
        const b = this.wormBox;
        if (!b) return null;
        const P = this.posePoint(true);
        return { x: P.x + (b.x - PRIDE_ART.CX) * P.r, y: PRIDE_ART.Y_FEET + (b.y - PRIDE_ART.Y_FEET) * P.r,
                 w: b.w * P.r, h: b.h * P.r };
    },

    // ---------- ПЕРЕВОД КООРДИНАТ ----------
    // Через SvgSpace, а не через getScreenCTM: холст вписан в окно с
    // обрезкой, единицы сцены не равны пикселям (docs/traps.md), и вдобавок
    // вся игра лежит в контейнере с css-трансформацией — учитывает ли её CTM,
    // зависит от браузера (src/core/svg-space.js).
    fromScreen(x, y) {
        return SvgSpace.fromClient(this.svgEl, x, y);
    },

    svgNode(name) {
        return document.createElementNS('http://www.w3.org/2000/svg', name);
    },

    // ---------- КАДР ----------
    loop(now) {
        if (this.lastTs == null) this.lastTs = now;
        const dt = Math.min(0.25, Math.max(0, (now - this.lastTs) / 1000));
        this.lastTs = now;

        if (this.phase === 'run') {
            // ГЛУБИНА РАСТЁТ У ВСЕГО: мир уходит от камеры, а значит червь
            // идёт на зрителя. Предметы выплывают снизу кадра, проходят мимо
            // и уменьшаются к горизонту.
            this.moveMovers(this.speed * dt);
            this.placeMovers();
            if (this.runLoad) this.runLoad(dt * 1000);

            this.spawnAcc += dt * 1000;
            const gap = this.zoneAt(this.streak).gapMs;
            if (this.spawnAcc >= gap) {
                // Не больше одной зоны за кадр, даже если накопилось на
                // несколько: пачка, вылетевшая разом, читается багом.
                this.spawnAcc = Math.min(this.spawnAcc - gap, gap);
                this.spawnTarget();
            }
            this.tickTargets(now);
            this.tickAmbient(dt);

            // Машина добралась до горизонта — вся дорожка пройдена.
            if (this.car.z >= PRIDE_ART.Z_FAR) this.finishRun();
        }

        // Вспышки в толпе гаснут и после финиша — холст дорисовывает их.
        if (this.phase !== 'run' && this.flashes && this.flashes.length) this.placeMovers();
        this.litStep(now);
        if (this.fxStep) this.fxStep(now);
        this.rafId = requestAnimationFrame((t) => this.loop(t));
    },
};

// Запуск — в конце pride-store.js: он подключается последним из продолжений,
// и к этому моменту все методы уже на объекте.
