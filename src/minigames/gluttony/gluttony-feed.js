// ================= ЧРЕВОУГОДИЕ: КОРМЁЖКА =================
// Сцена кормления, червь приходит сам, струя из кастрюли, итог.
// Продолжение GluttonyMinigame (gluttony.js): свойства добавляются на тот же
// объект, `this` в методах — он же. Подключается сразу после gluttony.js.
Object.assign(GluttonyMinigame, {

    // ================= КОРМЁЖКА =================
    // Кухня НЕ прячется: отдельная сцена читалась как переход в другую игру.
    // Но и не общий план (план 35, п. 13, решение игрока): камера наезжает к
    // столу — кадр «по пояс», FOCUS.feed, — кастрюля с плиты исчезает (её
    // понесли), справа приползает червь, рука вносит кастрюлю.
    goToFeed() {
        this.phase = 'feed';
        this.showPhone(false);
        this.setCamera('feed');
        // Кастрюля с плиты исчезает (её понесли), когда плита ушла за край
        // кадра: гасла в кадре в первый же миг переезда — «пропала в воздухе».
        this.whileOut([this.potBox(this.potAt || 'stove')], () => {
            if (this.phase !== 'feed') return;
            ['kt-pot', 'kt-flame', 'kt-bubbles', 'kt-spoon', 'kt-steam'].forEach(id => this.setOpacity(id, 0));
        });
        if (this.stageFeed) this.stageFeed.classList.add('active');
        this.ensureFeedMarkup();
        // Раскладка считается от точки НА КУХНЕ, поэтому её нельзя считать
        // посреди переезда камеры: червь пришёл бы в угол экрана.
        // Чуть больше переезда камеры (KitchenRoomLayer.MOVE_MS).
        setTimeout(() => this.setupFeedStage(), KitchenRoomLayer.MOVE_MS + 60);
    },

    dishMeta() {
        const types = [];
        this.inPot.forEach(key => {
            const t = KITCHEN.ingredients[key].type;
            if (types.indexOf(t) === -1) types.push(t);
        });
        const liq = this.liquid ? KITCHEN.liquids[this.liquid] : null;
        return {
            types,
            richLiquid: !!(liq && !liq.plain),
            items: this.inPot.slice(),
            liquid: this.liquid
        };
    },

    ensureFeedMarkup() {
        if (this.feedMarkupReady) return;
        if (!this.feedSceneEl) return;

        // Старая захардкоженная иллюстрация червя (ещё до перехода на
        // общую модельку) — прячем, если она осталась в разметке.
        const legacySvg = document.getElementById('glut-worm-lying');
        if (legacySvg) legacySvg.style.display = 'none';

        // Контейнер для WormRenderer (общая модель персонажа).
        this.wormStageEl = document.getElementById('glut-worm-stage');
        if (!this.wormStageEl) {
            this.wormStageEl = document.createElement('div');
            this.wormStageEl.id = 'glut-worm-stage';
            this.feedSceneEl.insertBefore(this.wormStageEl, this.feedSceneEl.firstChild);
        }
        Object.assign(this.wormStageEl.style, {
            position: 'absolute',
            left: '0', top: '0', width: '100%', height: '100%',
            zIndex: '2',
            pointerEvents: 'none',
            // Слой скрыт до первого шага прихода. Рендерер монтирует червя по
            // умолчанию в центр сцены и рисует его там же, ещё до того как
            // раскладка успеет посчитаться, — и он на кадр вспыхивал посреди
            // кухни, чтобы тут же исчезнуть и полезть из-за края.
            opacity: '0'
        });

        // Кастрюля, поток, брызги и пар — один холст (kitchen-gush.js,
        // kitchen-held-paint.js) над червём: носик и струя обязаны быть одним
        // кадром. #glut-tilt-bucket остался прозрачной мишенью над кастрюлей:
        // держать можно где угодно, но палец, нажавший на саму кастрюлю,
        // должен попасть — так и прогоны жмут.
        this.tiltBucket = document.getElementById('glut-tilt-bucket');
        if (this.tiltBucket) {
            this.tiltBucket.textContent = '';
            Object.assign(this.tiltBucket.style, {
                position: 'absolute', width: '44%', height: '17%', left: '4%', top: '16%',
                touchAction: 'none', zIndex: '6', transform: 'none', opacity: '1'
            });
        }
        if (this.pourLayer && !this.feedCanvas) {
            this.pourLayer.innerHTML = '';
            this.feedCanvas = document.createElement('canvas');
            this.feedCanvas.id = 'glut-gush';
            // Прозрачный фон — общим правилом кухни в kitchen.css (ловушка 181).
            Object.assign(this.feedCanvas.style, { position: 'absolute', left: '0', top: '0', pointerEvents: 'none' });
            this.pourLayer.appendChild(this.feedCanvas);
            this.feedGush = SoupGush.make(this.feedCanvas, {
                onHit: (kind, x, y, mass, c) => this.feedOnHit(kind, x, y, mass, c)
            });
        }
        this.bindFeedHold();

        this.feedMarkupReady = true;

        // Правка 17: раскладка (положение персонажа + кастрюли) зависит от
        // РЕАЛЬНОГО размера сцены — на смену ориентации/поворот экрана
        // пересчитываем её так же, как при входе на этап.
        if (!this._feedResizeHandlerBound) {
            this._feedResizeHandlerBound = true;
            window.addEventListener('resize', () => {
                if (this.stageFeed && this.stageFeed.classList.contains('active')) { this.feedFit(); this.layoutFeedStage(); }
            });
        }
    },

    setupFeedStage() {
        this.feedProgress = 0;
        this.feedFinished = false;
        this.ensureFeedMarkup();
        this.feedPourReset();
        this.feedFit();
        // Цвет варева — тот же, что сварили: куски дали супу свой тон
        // (soupTint, gluttony-stir.js), и те же куски плывут в потоке.
        if (this.feedGush) {
            SoupGush.clear(this.feedGush);
            SoupGush.colors(this.feedGush, this.soupTint || this.feedSoupC(),
                            this.inPot.map(k => KitchenCutPaint.side(k)));
        }

        // Персонаж — общая моделька игрока, не своя отрисовка. Монтируем
        // (один раз за сессию) именно здесь, когда .glut-stage-feed уже
        // получил класс .active и контейнер видим — иначе рендерер
        // измерит нулевые размеры контейнера.
        //
        // Раскладка этапа: персонаж лежит вдоль низа сцены, головой к
        // левому краю (flip — тело растёт вправо от головы), тело
        // неподвижно (idleWave:false — никакого шевеления/покачивания,
        // просто лежит), живот раздувается только вверх, от нижней
        // границы (bellyGrowthAnchor:'bottom') — как и просили: живот не
        // растёт "в сторону спины".
        if (!window.WormModelAPI || !window.WormRenderer) {
            alert('Чревоугодие: не найден WormModelAPI/WormRenderer — проверь, что src/core/worm-model.js и src/core/worm-renderer.js подключены в index.html до gluttony.js.');
        } else if (this.wormStageEl) try {
            const model = window.WormModelAPI.loadWormModel();
            if (!this.wormHandle) {
                this.wormHandle = window.WormRenderer.mount(this.wormStageEl, model, {
                    context: 'gluttony',
                    // pose явно не задаём — берётся дефолтная 'standing'
                    // (та же поза, что и на главном экране): персонаж
                    // кормится стоя, а не лёжа плашмя, как было раньше.
                    wander: false,
                    blink: true,
                    idleWave: false,
                    flip: true,
                    bellyGrowthAnchor: 'bottom',
                    // Стартовый анкор — просто разумная точка по
                    // умолчанию (совпадает с дефолтом самого рендерера).
                    // Точную позицию, при которой персонаж целиком
                    // помещается в сцену, а кастрюля стоит над головой,
                    // выставляет layoutFeedStage() сразу после монтажа —
                    // см. вызов ниже.
                    anchorX: 0.5,
                    anchorY: 0.55
                });
            } else {
                // На случай, если базовая модель поменялась где-то ещё
                // (например, отредактирована на главном экране) — всегда
                // подтягиваем актуальную версию при входе на этот этап.
                this.wormHandle.update(model);
            }
            // Живот сбрасывается к стандартному размеру на входе в этап —
            // раздувать его будет сама механика кормления ниже. Рот: только
            // ОТКРЫТОСТЬ (mouthOpenness) — "живой" параметр, который тут
            // анимируется вслед за наклоном ведра (см. feedTick()). Кривизну
            // (mouthCurve) НЕ трогаем и не переопределяем — она приходит из
            // той же базовой модели, что и на главном экране, без изменений:
            // если персонаж улыбается/грустит там, ровно то же самое видно и
            // здесь, в мини-игре. Раньше здесь стоял принудительный сброс к
            // нейтральной кривизне (mouthCurve:0) — убран по фидбеку: не
            // должно быть отдельного "состояния рта" для мини-игры, только
            // общая модель + живое открытие.
            this.wormHandle.setLivePose({ bellyScale: 1, mouthOpenness: 0, mouthFill: 0, cheekPuff: 0,
                                          eyelidLevel: null, eyeSmile: null, browRaise: null, earTilt: null,
                                          headTilt: 0, gazeX: null, gazeY: null });
            this.stainMount();
            // Раскладка (позиция персонажа + кастрюли над его головой)
            // требует реальных, уже отрисованных габаритов SVG — сегменты
            // напольной цепи получают свои transform только в первом тике
            // рендерера (requestAnimationFrame), не в момент mount()/update().
            // Двойной rAF — гарантированно ПОСЛЕ этого первого тика.
            requestAnimationFrame(() => requestAnimationFrame(() => {
                this.layoutFeedStage();
                this.startWormWalk();
            }));
        } catch (err) {
            alert('Чревоугодие: ошибка при отрисовке персонажа — ' + (err && err.message ? err.message : err));
            console.error(err);
        }

        // Шкала въезжает сверху, когда камера встала: на старте переезда
        // она появлялась сразу, посреди едущей кухни.
        if (typeof KitchenGauge !== 'undefined') {
            KitchenGauge.reset();
            KitchenGauge.colors(this.soupTint || this.feedSoupC(), this.inPot.map(k => KitchenCutPaint.side(k)));
            KitchenGauge.show(true);
        }
        this.updateFeedUI();
        if (!this.feedRafId) this.feedRafId = requestAnimationFrame((t) => this.feedTick(t));
    },

    // ---------- НАЕЗД ----------
    // Червя рендерер рисует в его собственном размере, и в кадре «по пояс» он
    // остался бы мелким, как на общем плане. Поэтому слой червя увеличен
    // css-масштабом ровно во столько, во сколько камера приблизила кухню
    // (feedZoom), вокруг точки, где он стоит (feedPivot): точка стояния не
    // сдвигается, червь растёт из неё и рядом со столом остаётся того же
    // роста, что на общем плане. Кастрюля и поток живут в пикселях сцены,
    // без масштаба: холст чёткий, а не растянутый.
    //
    // Точку меряем при снятом масштабе и относительно сцены кормёжки (она не
    // увеличена): SvgSpace.toLocal масштаб родителя не учитывает.
    feedFit() {
        const el = this.wormStageEl, sc = this.feedSceneEl;
        if (!el || !sc || !this.cam) return;
        el.style.transform = 'none';
        const st = this.sceneToStage(this.feedSpot());
        const F = SvgSpace.toLocal(this.svgEl, st.x, st.y, sc);
        const o = KITCHEN_ART.FOCUS.overview, s0 = Math.min(390 / o.w, 844 / o.h);
        this.feedZoom = this.cam.s / s0;
        this.feedPivot = F;
        el.style.transformOrigin = `${F.x.toFixed(1)}px ${F.y.toFixed(1)}px`;
        el.style.transform = `scale(${this.feedZoom.toFixed(4)})`;
        if (this.feedGush) {
            const r = sc.getBoundingClientRect(), k = r.width / (sc.clientWidth || r.width) || 1;
            SoupGush.resize(this.feedGush, sc.clientWidth, sc.clientHeight, k * (window.devicePixelRatio || 1));
        }
        // Кастрюля — по росту червя в кадре: голова крупнее — и кастрюля.
        if (this.fp) this.fp.potS = Math.max(0.8, Math.min(1.25, this.feedZoom / 1.75));
    },

    // Раскладка кормёжки — по РЕАЛЬНО измеренному силуэту уже отрисованного
    // персонажа: тело станет другим при взрослении — раскладка пересчитается
    // сама. Низ силуэта встаёт на точку стояния из СЦЕНЫ (у стола), хвост
    // уходит вправо за кадр.
    //
    // ВАЖНО про единицы. getBoundingClientRect отдаёт ВЬЮПОРТНЫЕ пиксели, а
    // весь холст отмасштабирован (--stage-scale) и слой червя ещё и увеличен
    // наездом. Раскладка живёт в css-пикселях слоя персонажа — на это и
    // делится k (в нём оба масштаба).
    layoutFeedStage() {
        if (!this.wormHandle || !this.wormStageEl || !this.feedPivot) return;
        const host = this.wormStageEl;
        const hostRect = host.getBoundingClientRect();
        if (hostRect.width < 1 || hostRect.height < 1) return;
        const k = (hostRect.width / (host.clientWidth || hostRect.width)) || 1;
        const headEl = this.wormHandle.svgRoot.querySelector('[data-part="head"]');
        // Габарит — по группе .worm-root (сам персонаж), а не по svgRoot:
        // внешний <svg> растянут на весь слой.
        const bodyGroup = this.wormHandle.svgRoot.querySelector('.worm-root');
        if (!headEl || !bodyGroup) return;
        const bodyRect = bodyGroup.getBoundingClientRect();
        const headRect = headEl.getBoundingClientRect();
        if (bodyRect.width < 1 || bodyRect.height < 1 || headRect.width < 1) return;
        const hx = headRect.left + headRect.width / 2, hy = headRect.top + headRect.height / 2;
        const downExtent = (bodyRect.bottom - hy) / k;
        const leftExtent = (hx - bodyRect.left) / k;
        const F = this.feedPivot;
        // Голова — на точке стояния по горизонтали, чуть левее: тело и хвост
        // лежат вправо, морда смотрит на кастрюлю слева.
        const x = F.x - leftExtent * 0.15;
        const y = F.y - downExtent;
        // Смещение «начало координат персонажа → центр головы» меряется
        // один раз: дальше позиция ставится арифметикой каждый кадр.
        const pos = this.wormHandle.getPosition();
        this.wormHeadOffset = {
            x: (hx - hostRect.left) / k - pos.x,
            y: (hy - hostRect.top) / k - pos.y
        };
        this.feedHead = { x, y };
        if (this.wormWalk) this.wormWalk.to = this.feedHead;
        else this.setWormHead(x, y);
        if (this.fp && this.fp.ready) this.feedMeasure(true);
    },

    setWormHead(x, y) {
        const o = this.wormHeadOffset;
        if (!this.wormHandle || !o) return;
        this.wormHandle.setPosition(x - o.x, y - o.y);
    },

    // ---------- ЧЕРВЬ ПРИХОДИТ САМ ----------
    // Без прихода еда просто появляется рядом с персонажем, и непонятно, как
    // он тут оказался. Ползёт справа за кадром: голова ведёт, тело тянется
    // следом. Своя анимация, а не шагающий цикл рендерера, потому что тот
    // включается только вместе с «прогулками» — а прогулки увели бы червя с
    // коврика прямо во время кормления.
    WALK_MS: 1500,

    startWormWalk() {
        if (!this.feedHead || !this.wormStageEl) return;
        this.stopWormWalk();
        const W = this.wormStageEl.clientWidth || 390;
        // Из-за правого края кадра: слой увеличен, так что в его пикселях
        // до края ближе, чем кажется.
        this.wormWalk = {
            from: { x: this.feedHead.x + W * 0.62, y: this.feedHead.y + 14 },
            to: this.feedHead,
            at: null
        };
        this.setWormHead(this.wormWalk.from.x, this.wormWalk.from.y);
        // Показываем ТОЛЬКО когда червь уже поставлен за край экрана.
        if (this.wormStageEl) this.wormStageEl.style.opacity = '1';
        this.wormWalkRaf = requestAnimationFrame(t => this.wormWalkTick(t));
    },

    wormWalkTick(now) {
        const w = this.wormWalk;
        if (!w) { this.wormWalkRaf = null; return; }
        if (w.at === null) w.at = now;
        const t = Math.min(1, (now - w.at) / this.WALK_MS);
        const e = 1 - Math.pow(1 - t, 2);        // трогается охотно, подъезжает мягко
        // Ползёт, а не едет: к прямой добавлена затухающая волна — тело идёт
        // рывками, как у гусеницы.
        const wob = Math.sin(t * Math.PI * 6) * 6 * (1 - t);
        this.setWormHead(w.from.x + (w.to.x - w.from.x) * e,
                         w.from.y + (w.to.y - w.from.y) * e + wob);
        if (t >= 1) {
            this.wormWalk = null;
            this.wormWalkRaf = null;
            this.setWormHead(w.to.x, w.to.y);
            // Червь на месте — рука вносит кастрюлю, можно держать палец.
            // Палец ловит весь слой: держать можно где угодно (как полив в
            // саду), а до прихода червя слой сквозной — жать там нечего.
            if (this.fp) { this.fp.ready = true; this.feedMeasure(true); this.hint.kick(); }
            if (this.stageFeed) this.stageFeed.style.pointerEvents = 'auto';
            return;
        }
        this.wormWalkRaf = requestAnimationFrame(x => this.wormWalkTick(x));
    },

    stopWormWalk() {
        if (this.wormWalkRaf) cancelAnimationFrame(this.wormWalkRaf);
        this.wormWalkRaf = null;
        this.wormWalk = null;
    },

    stopFeedTick() {
        if (this.feedRafId) {
            cancelAnimationFrame(this.feedRafId);
            this.feedRafId = null;
        }
        this.feedLastTick = null;
    },

    // Палец, наклон, поток и реакция червя — gluttony-feed-pour.js.

    // ================= СТРУЯ =================
    // ---------- СТРУЯ ----------
    // Движок живёт в ядре (`src/core/liquid-stream.js`): та же струя нужна
    // саду для лейки, а второй копии физики жидкости в игре быть не должно.
    // Здесь остались только переходники — кухня зовёт их так же, как раньше.
    makeStream(layer, cfg) { return LiquidStream.make(layer, cfg); },
    streamSpawn(st, from, to) { return LiquidStream.spawn(st, from, to); },
    streamTick(st, dt, from, to) { return LiquidStream.tick(st, dt, from, to); },
    streamClear(st) { return LiquidStream.clear(st); },

    // Цвет — единственное, что у кухни своё: ключ жидкости знает она, а не
    // ядро.
    streamColor(st, key) {
        const L = KITCHEN_ART.liquid(key);
        LiquidStream.color(st, L[500], L.hi);
    },

    updateFeedUI() {
        const t = this.feedProgress / 100;
        if (typeof KitchenGauge !== 'undefined') KitchenGauge.set(t);
        // Живот раздувается прямо на общей модельке персонажа через
        // "горячий" канал рендерера — без пересборки SVG на каждый кадр.
        if (this.wormHandle) this.wormHandle.setLivePose({ bellyScale: 1 + t * 0.9 });
    },

    finishFeeding() {
        this.feedFinished = true;
        this.hint.kick();
        const meta = this.dishMeta();

        // Продукты списываются ЗДЕСЬ, а не когда игрок ткнул в холодильник:
        // закрыл игру на середине готовки — всё осталось на месте.
        const spent = meta.items.slice();
        if (meta.liquid) spent.push(meta.liquid);
        if (typeof Backend !== 'undefined') Backend.spendIngredients(spent);

        // Мини-игра не начисляет сама: сообщает результат, а что за него
        // дать, решает конфиг наград (src/config/economy.js). Качество блюда
        // считает Backend.dishQuality по meta.
        GameEvents.emit('minigame:result', {
            sin: 'gluttony', mode: 'feast', outcome: 'win', meta
        });

        this.showResult(typeof Backend !== 'undefined' ? Backend.dishQuality(meta) : null);
    },

    // Итог без единого слова: кучка, которая получится, и осколки жетона.
    // Цифра — не слово, а пиктограмма количества (инвариант 9).
    showResult(dish) {
        if (!this.winOverlay) return;
        if (this.resultEl && dish) {
            const poop = dish.poop > 0 ? `💩<i>×${dish.poop}</i>` : '';
            const shards = dish.shards > 0 ? `🥄<i>×${dish.shards}</i>` : '';
            this.resultEl.innerHTML = [poop, shards].filter(Boolean).join(' ');
        }
        this.winOverlay.classList.remove('fade-out');
        this.winOverlay.classList.add('show');
        setTimeout(() => this.winOverlay.classList.add('fade-out'), 1800);
        setTimeout(() => this.winOverlay.classList.remove('show', 'fade-out'), 2800);
    },
});

// Запуск — здесь, а не в gluttony.js: этот файл подключается последним,
// и к этому моменту все методы уже на объекте.
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => GluttonyMinigame.init());
} else {
    GluttonyMinigame.init();
}
