// ================= ЛЕНЬ: ВВОД И РАБОТА НА ГРЯДКЕ =================
// Палец в саду, ручная работа, действие инструментом, полив.
// Продолжение SlothMinigame (sloth.js): свойства добавляются на тот же
// объект, `this` в методах — он же. Подключается сразу после sloth.js.
Object.assign(SlothMinigame, {

    // ---------- ВВОД ----------
    onDown(e) {
        if (this.locked) return;
        const t = e.target;

        // ---- стрелки перехода ----
        // Первыми: они лежат поверх всего и перекрывают края соседних
        // грядок, а дело у них своё.
        // Работают и посреди работы: она остаётся на своей грядке
        // (leaveWork). Раньше стрелки молчали, пока работа не доделана, и
        // сад превращался в очередь из одной грядки.
        const arrow = t.closest ? t.closest('.gd-arrow') : null;
        if (arrow) {
            e.preventDefault();
            if (this.sackOpen) this.closeSack();
            this.step(+arrow.dataset.dir);
            return;
        }

        // ---- открытый мешок ----
        if (this.sackOpen) {
            const cell = t.closest ? t.closest('.gd-sack-cell') : null;
            if (cell) {
                e.preventDefault();
                // Пустая ячейка не выбирается: семечки этого вида нет, и
                // палец должен это чувствовать. Купить её можно в магазине —
                // мешок только выдаёт.
                if (cell.dataset.state !== 'have') { this.refuseSack(cell); return; }
                // Семечко сразу в лунке — дальше игрок приминает землю.
                // Работа встаёт ДО закрытия мешка: закрывается он в мешочек
                // перевыбора, а тот появляется вместе с работой.
                this.startWork(this.sackBed, 'sow', { species: cell.dataset.key });
                this.closeSack();
                return;
            }
            // Нажатие мимо мешка — закрыть. Крестика у него нет и не будет:
            // это мешок, а не окно.
            this.closeSack();
            return;
        }

        // ---- магазин ----
        if (t.closest && t.closest('.gd-shop-btn')) {
            e.preventDefault();
            if (typeof SlothShop !== 'undefined') SlothShop.show();
            return;
        }

        const bed = t.closest ? t.closest('.gd-bed') : null;
        const bedIdx = bed ? +bed.dataset.bed : -1;

        // Мешок под кольцом прикопа — передумал с семечком. Срабатывает
        // только ТАП без движения (onUp): кнопка висит прямо над грядкой,
        // там же, где водят пальцем, и мазок, начатый на ней, — это прикоп.
        // Первая версия открывала мешок по нажатию, и прикоп, начатый с
        // кнопки, вместо работы вываливал мешок.
        if (this.work && t.closest && t.closest('.gd-repick')) {
            e.preventDefault();
            const p = this.toStage(e);
            this.repickPress = { x: p.x, y: p.y, path: 0, at: performance.now(), done: this.work.done };
            this.strokeStart(e);
            return;
        }

        // Идёт ручная работа — палец продолжает её. Нажатие мимо грядки
        // работу больше не отменяет: она держится, пока её не доделают,
        // даже если уйти к соседней грядке. Раньше промах отменял — и
        // вместе с ним пропадал набранный прогресс; выход из работы теперь
        // один, через крестик в три нажатия. Полив — исключение: налитое
        // уходит в землю (cancelWork).
        if (this.work) {
            if (bedIdx === this.work.i || this.workZone(e)) {
                if (this.work.action === 'water') this.pourHold(true);
                else this.strokeStart(e);
                return;
            }
            if (this.work.action === 'water') this.cancelWork();
            return;
        }

        // Нажали на грядку или на значок над ней — делаем то, что она просит.
        if (bedIdx >= 0) { e.preventDefault(); this.answer(bedIdx, e); }

        // Свободной панорамы нет: всё остальное — просто промах мимо
        // грядки, и он ничего не делает. Переезд к соседней грядке живёт на
        // стрелках (проверяются в самом начале onDown).
    },

    // Ответ на просьбу грядки: нужный инструмент встаёт над ней в рабочее
    // положение — ровно то, что раньше происходило, когда его дотаскивали с
    // полки. Тот же палец сразу может работать: нажатие и есть начало
    // первого движения (как у руки на завале и спелом плоде).
    //   завал    — рука (если жетона хватает, иначе вздрогнет кошелёк);
    //   пусто    — лопата;     лунка  — мешок для этой грядки;
    //   посеяно  — лейка, льёт, пока палец держат;
    //   сорняки  — грабли;     спелое — рука;
    //   растёт   — растереть какашку, если она есть.
    answer(i, e) {
        const bed = Backend.gardenBed(i);
        if (!bed) return;
        const go = (action, opts) => {
            this.startWork(i, action, opts);
            if (this.work && this.work.action !== 'water') this.strokeStart(e);
        };
        switch (bed.stage) {
            case 'locked':
                if (!Backend.gardenCan(i, 'clear')) {
                    this.refuse(i);
                    this.flashLack(Backend.gardenBedCost().currency);
                    return;
                }
                go('clear'); return;
            case 'empty': go('dig'); return;
            case 'dug': this.openSack(i); return;
            case 'sown': this.startWork(i, 'water'); this.pourHold(true); return;
            case 'weedy': go('weed'); return;
            case 'ripe': go('harvest'); return;
            case 'growing':
                if (GameState.currency('dung') > 0 && Backend.gardenCan(i, 'fertilize')) { go('fertilize'); return; }
                this.refuse(i); return;
            default: this.refuse(i);
        }
    },

    // Пустая ячейка отвечает движением: сказать «семечек нет» нечем.
    refuseSack(cell) {
        cell.classList.remove('gd-no');
        void cell.getBoundingClientRect();
        cell.classList.add('gd-no');
    },

    onMove(e) {
        // Тап — это мало ПРОЙДЕННОГО пути, а не мало смещения: палец,
        // елозящий на месте, не уходит далеко, но это работа, а не нажатие.
        if (this.repickPress) {
            const p = this.toStage(e), q = this.repickPress;
            q.path += Math.hypot(p.x - q.x, p.y - q.y);
            q.x = p.x; q.y = p.y;
            if (q.path > this.TAP_SLOP) this.repickPress = null;
        }
        if (this.stroke) this.strokeMove(e);
    },

    TAP_SLOP: 12,           // экранных единиц пути: больше — уже мазок, а не тап
    TAP_MS: 400,            // дольше — удержание, а не тап

    // Отпустили палец: движение кончилось, лейка перестаёт лить. Работа при
    // этом остаётся — следующее нажатие продолжит её с того же места.
    onUp() {
        const q = this.repickPress;
        this.repickPress = null;
        if (q && performance.now() - q.at < this.TAP_MS
              && this.work && this.work.action === 'sow' && this.work.done === q.done) {
            const i = this.work.i, from = this.needPoint(i);
            this.stroke = null;
            this.cancelWork();
            this.openSack(i, from);
            return;
        }
        this.stroke = null;
        if (this.work && this.work.action === 'water') this.pourHold(false);
    },

    // Какая грядка под пальцем. `tall` — зона на всю высоту НАД грядкой: в
    // ней продолжают работу. Палец, который дёргает лопату или держит
    // лейку, ходит выше короба, и требовать попадать в сам короб — значит
    // отменять работу на каждом втором движении.
    bedUnder(e, tall) {
        const p = this.toScene(e);
        for (let i = 0; i < this.beds; i++) {
            const x = GARDEN_ART.bedX(i);
            if (Math.abs(p.x - x) > GARDEN_ART.BED_W / 2 + 10) continue;
            const top = tall ? -200 : GARDEN_ART.SOIL_Y - 90;
            if (p.y > top && p.y < GARDEN_ART.SOIL_Y + 40) return i;
        }
        return -1;
    },

    // ---------- РУЧНАЯ РАБОТА ----------
    // Ни одно действие в саду не срабатывает от нажатия на значок.
    // Инструмент встаёт в рабочее положение, и дальше игрок РАБОТАЕТ
    // им сам: дёргает лопату, приминает землю ладонью, водит граблями. Ровно
    // тот же приём, что нож на кухне, и по той же причине — сад про возню
    // руками, а мгновенное срабатывание превращает его в список кнопок.
    //
    // Устроено это так:
    //   startWork  — инструмент занял позицию, дальше ждём движений;
    //   strokeMove — считаем движения: длина по нужной оси, разворот = мазок;
    //   finishWork — движений набралось, действие уходит в Backend.
    //
    // Отмена — нажатие мимо грядки. Без выхода работа была бы ловушкой:
    // передумал, а деться некуда.
    startWork(i, action, opts) {
        // Полив — тоже работа, но мерится не движениями, а налитым:
        // done/need — миллисекунды струи (GARDEN.CAN_TIERS).
        const cfg = action === 'water' ? { pour: true } : GARDEN.work[action];
        if (!cfg) { this.act(i, action, opts); return; }      // действие без возни
        // Проверяем ДО того, как инструмент встанет в позицию: разгребать
        // завал, за который нечем заплатить, игрок не должен.
        if (!Backend.gardenCan(i, action, opts)) { this.refuse(i); return; }

        this.work = {
            i, action, opts: opts || null, cfg,
            // Сколько движений нужно, решает Backend по ступени инструмента:
            // прокачка сокращает работу, и экрану об этом знать нечего.
            need: action === 'water' ? Backend.gardenPourMs() : Backend.gardenWorkNeed(action),
            done: 0, swing: 0,
            // Фаза пальца (0 — инструмент поднят, 1 — вогнан) и копание:
            // лежит ли ком на штыке, сколько комьев долетело до кучи.
            phase: 0.12, loaded: false, landed: 0
        };
        // Прикапывание начинается у кучи с комом в перчатке: первое же
        // естественное движение — влево, к яме — уже что-то переносит.
        // Начни перчатка пустой, первый ход влево ушёл бы вхолостую.
        const sow = action === 'sow';
        if (sow) Object.assign(this.work, { phase: 1, loaded: true, scoops: 1, dumps: 0, lift: 0, lean: 14, seedIn: false });
        // Прополка: грабли встают в глубине грядки над сорняком, который
        // выдерут первым (выдираются с последнего — так их снимает weeds()).
        // Сорняки — те же, что нарисованы: тот же сид, что у грядки.
        // Удобрение: перчатка ждёт сбоку, чтобы было видно, как шлёпается
        // какашка (над ней перчатка закрывала и падение, и растение);
        // первое естественное движение — влево, в какашку. Пока она падает
        // (частица), слой работы её не рисует.
        const fert = action === 'fertilize';
        if (fert) Object.assign(this.work, { phase: 0.9, lean: 0, smL: null, smR: null, dropped: false, trk: 0 });
        if (action === 'weed') {
            const bed = Backend.gardenBed(i) || {};
            const wseed = (bed.seed || (i + 1) * 17) + 91, spots = GARDEN_ART.weedSpots(wseed, 6);
            const tx = this.rakeTarget(spots, 0);
            Object.assign(this.work, { phase: 0, lift: 0, lean: 0, rx: tx, tx, wseed, spots,
                                       ripped: 0, flung: 0, pulls: 0, caught: [], marks: [], trail: null, trk: 0 });
        }
        this.stroke = null;
        this.renderWork(true);
        this.render();
        if (fert) {
            const w = this.work, D = GARDEN_ART.DUNG, bx = GARDEN_ART.bedX(i), y = GARDEN_ART.SOIL_Y + D.y;
            const alive = () => (this.work === w || (this.parked || {})[w.i] === w);
            GardenDigFx.plop(bx, D.x, y, GARDEN_ART.dungArt(), () => {
                w.dropped = true;
                w.smL = w.smR = D.x;
                if (this.work === w) this.renderWork();
                GardenDigFx.aura(bx, D.x, y, alive, () => Math.max(0, 1 - w.done / w.need));
            });
        }
        if (sow) {
            const w = this.work;
            GardenDigFx.seed(GARDEN_ART.bedX(i), -1, GARDEN_ART.SOIL_Y + GARDEN_ART.HOLE_Y + 1.4,
                GARDEN_ART.seedColor(opts && opts.species), () => {
                    w.seedIn = true;
                    if (typeof Haptics !== 'undefined') Haptics.tick();
                    if (this.work === w || (this.parked || {})[w.i] === w) this.render();
                });
        }
    },

    // ---------- РАБОТА НА НЕСКОЛЬКИХ ГРЯДКАХ ----------
    // Ушёл к другой грядке посреди работы — работа остаётся на своей
    // грядке (parked): инструмент в земле, кольцо висит, вернулся —
    // продолжаешь с того же движения. Полив не остаётся: налитое уходит в
    // землю, как при любом уходе от лейки.
    leaveWork(to) {
        const w = this.work;
        this.parked = this.parked || {};
        if (w && w.i !== to) {
            if (w.action === 'water') this.cancelWork();
            else {
                this.parked[w.i] = w;
                w.swing = 0;
                this.work = null;
                this.stroke = null;
            }
        }
        const back = this.parked[to];
        if (back) {
            delete this.parked[to];
            // Пока игрок был у соседей, грядка могла уйти дальше (растущая
            // поспела) или кончиться плата: такую работу не продолжаем.
            if (Backend.gardenCan(to, back.action, back.opts)) this.work = back;
        }
        this.renderParked();
        this.renderWork(true);
        this.render();
    },

    // Есть ли работа, которую бросают недоделанной: идущая или оставленная.
    // Полив не в счёт — у него нет кольца и нечего «бросить».
    hasPendingWork() {
        if (this.work && this.work.action !== 'water') return true;
        return !!this.parked && Object.keys(this.parked).length > 0;
    },

    // Не долил и ушёл — вода ушла в землю впустую: полив начнётся заново.
    // Иначе «полить по капле за десять заходов» было бы тем же поливом.
    cancelWork() {
        if (!this.work) return;
        this.work = null;
        this.stroke = null;
        this.renderWork();
        this.render();
    },

    // Зона работы — та же вертикальная полоса над грядкой, что у полива:
    // дёргать лопату игрок будет там, где ему удобно, а не строго в границах
    // короба.
    workZone(e) {
        return this.work && this.bedUnder(e, true) === this.work.i;
    },

    strokeStart(e) {
        if (!this.work) return;
        const p = this.toScene(e);
        // Отсчёт ведётся ОТ ПРЕДЫДУЩЕГО положения пальца, а не от начала
        // жеста: с отсчётом от начала инструмент «заводится» и уезжает
        // (docs/traps.md, п. 3).
        this.stroke = { last: this.work.cfg.axis === 'y' ? p.y : p.x, run: 0, dir: 0 };
    },

    // Считается РАЗВОРОТ, а не пройденное расстояние. Первая версия считала
    // расстояние и обнуляла набег после каждого зачёта — один длинный свайп
    // через весь экран засчитывался как десяток движений, и вся работа
    // делалась за долю секунды одним махом. Работа — это «туда и обратно»,
    // значит и засчитывать надо возврат.
    strokeMove(e) {
        const w = this.work, st = this.stroke;
        if (!w || !st) return;
        const p = this.toScene(e);
        const now = w.cfg.axis === 'y' ? p.y : p.x;
        const d = now - st.last;
        if (!d) return;
        st.last = now;
        const dir = d > 0 ? 1 : -1;
        // Фаза — НЕПРЕРЫВНОЕ положение инструмента: копит сдвиг пальца,
        // полный размах (cfg.min) проводит её от края до края. Размах
        // (swing) обнуляется на каждом развороте, и поза, посчитанная от
        // него, прыгала из глубины в середину ровно в миг зачёта.
        w.phase = Math.max(0, Math.min(1, (w.phase == null ? 0.12 : w.phase) + d / w.cfg.min));
        if (w.action === 'sow') this.sowMove(w, d, dir);
        if (w.action === 'weed' && w.spots) this.rakeMove(w, d, dir);
        if (w.action === 'fertilize' && w.smL !== undefined) this.fertMove(w, d, dir);

        // Рывок (сбор) — единственное движение без возврата: плод срывают в
        // одну сторону, и ждать, пока рука вернётся, незачем.
        if (w.cfg.dir) {
            if (dir !== w.cfg.dir) { st.run = 0; st.dir = dir; this.showSwing(0); return; }
            st.run += Math.abs(d);
            this.showSwing(Math.min(1, st.run / w.cfg.min) * dir);
            if (st.run >= w.cfg.min) { st.run = 0; this.countStroke(); }
            return;
        }

        if (st.dir === 0) st.dir = dir;
        if (dir !== st.dir) {
            // Развернулся. Засчитываем, только если размах добрал до
            // минимума: дрожание пальца туда-сюда работой не считается.
            const earned = st.run >= w.cfg.min;
            st.dir = dir;
            st.run = Math.abs(d);
            if (earned) { this.countStroke(-dir); return; }
        } else {
            st.run += Math.abs(d);
        }
        // Инструмент ходит ЗА ПАЛЬЦЕМ и ровно настолько, насколько тот ушёл:
        // это единственный отклик на движение, которое ещё не засчитано.
        this.showSwing(Math.min(1, st.run / w.cfg.min) * st.dir);
    },

    // Отклик на незасчитанное движение — только картинка, состояние не
    // трогается. Поэтому перерисовывается один слой работы, а не грядки.
    showSwing(v) {
        if (!this.work) return;
        this.work.swing = v;
        this.renderWork();
    },

    // dir — какое движение зачтено: 1 — вниз (по экрану), −1 — вверх.
    countStroke(dir) {
        const w = this.work;
        w.done++;
        w.swing = 0;
        if (w.action === 'dig') this.digBeat(w, dir);
        if (w.action === 'sow') this.sowBeat(w, dir);
        if (w.action === 'weed' && w.spots) this.rakeBeat(w, dir);
        if (w.action === 'fertilize' && w.smL !== undefined) this.fertBeat(w, dir);
        // Грядка меняется от КАЖДОГО засчитанного движения: камень отлетел,
        // лунка глубже, сорняк выдран. Перерисовывается она только здесь —
        // собирать шесть грядок заново на каждый кадр незачем.
        this.render();
        this.renderWork();
        if (w.done >= w.need) this.finishWork();
    },

    // Такт копания. Вниз — удар: штык вошёл, из среза крошки и пыль, лопата
    // дрожит, на штыке ком. Вверх — бросок: ком слетает в кучу, и куча
    // прирастает в миг его приземления (landed), а не в миг зачёта.
    digBeat(w, dir) {
        const bx = GARDEN_ART.bedX(w.i), f = w.done / w.need;
        if (dir > 0) {
            const pose = GARDEN_ART.digPose(1, f, false);
            w.loaded = true;
            const L = this.workLayers();
            GardenDigFx.thrust(bx, pose.ex, pose.ey, L && L.act);
            if (typeof Haptics !== 'undefined') Haptics.impact('light');
            return;
        }
        if (dir < 0 && w.loaded) {
            const pose = GARDEN_ART.digPose(w.phase, f, true);
            const from = GARDEN_ART.digPoint(pose, 0, GARDEN_ART.SPADE.scoop.y);
            const tosses = Math.max(1, w.need / 2), H = GARDEN_ART.HEAP.length;
            const slot = Math.min(H - 1, Math.max(0, Math.round(H * Math.min(1, (w.landed + 1) / tosses)) - 1));
            w.loaded = false;
            GardenDigFx.toss(bx, from, GARDEN_ART.heapSlot(slot), () => {
                w.landed++;
                if (this.work === w) this.render();
            });
        }
    },

    // Прикапывание на ходу: подъём и наклон перчатки сглажены по движению
    // (скачок в миг зачёта — рывок позы), с кома на ходу сыплются крошки.
    // Пустая перчатка, идущая вправо, поднята над землёй — возвращается за
    // следующим комом; влево она всегда вдавлена в землю.
    sowMove(w, d, dir) {
        const tl = (w.loaded || dir < 0) ? 0 : 1, tn = dir < 0 ? 16 : -8;
        w.lift = (w.lift || 0) + (tl - (w.lift || 0)) * 0.22;
        w.lean = (w.lean == null ? 14 : w.lean) + (tn - (w.lean == null ? 14 : w.lean)) * 0.2;
        if (w.loaded && dir < 0) {
            w.trk = (w.trk || 0) + Math.abs(d);
            if (w.trk > 9) {
                w.trk = 0;
                const p = GARDEN_ART.sowPose(w);
                GardenDigFx.crumbs(GARDEN_ART.bedX(w.i) + p.x - 3, p.yS - 3, 1, { side: 1, up: 0.4, spread: 6 });
            }
        }
    },

    // Такт прикапывания. Вправо дошёл — перчатка у кучи, забирает верхний
    // ком (куча убывает). Влево дошёл — ком сброшен в яму: крошки, пыль,
    // хлопок перчаткой, отдача. Пустой ход влево — просто прихлопнуть.
    sowBeat(w, dir) {
        const bx = GARDEN_ART.bedX(w.i), T = Math.max(1, w.need / 2), H = GARDEN_ART.HEAP.length;
        const haptic = typeof Haptics !== 'undefined';
        if (dir > 0) {
            if (w.loaded || w.scoops >= T) return;
            const left = Math.round(H * (1 - w.scoops / T));
            const s = GARDEN_ART.heapSlot(Math.max(0, left - 1));
            w.scoops++;
            w.loaded = true;
            GardenDigFx.crumbs(bx + s.x, s.y, 5, { side: -1, up: 0.8, spread: 8 });
            if (haptic) Haptics.tick();
            return;
        }
        const y = GARDEN_ART.SOIL_Y + GARDEN_ART.HOLE_Y, L = this.workLayers();
        if (w.loaded) {
            w.loaded = false;
            w.dumps++;
            GardenDigFx.crumbs(bx - 6, y, 10, { up: 1.1, spread: 16 });
            GardenDigFx.dust(bx - 4, y, 3, 1.1);
            if (haptic) Haptics.impact('light');
        } else {
            GardenDigFx.dust(bx - 2, y, 2, 0.8);
            if (haptic) Haptics.tick();
        }
        GardenDigFx.press(L && L.act);
    },

    // ---------- ПРОПОЛКА ----------
    // Куда ехать граблям: к сорняку, который выдерут следующим, но не за
    // край грядки — черенок не должен уходить в доску.
    rakeTarget(spots, ripped) {
        const s = spots[5 - Math.min(5, ripped)], lim = GARDEN_ART.BED_W / 2 - 34;
        return Math.max(-lim, Math.min(lim, s ? s.x : 0));
    },

    // Грабли на ходу. На себя (вниз) — зубья в земле, за ними тянется
    // борозда, из-под зубьев сыплются крошки. От себя (вверх) — подняты и
    // едут по ширине к следующему сорняку; наклон — от этого сдвига (грабли
    // тащат вбок, черенок отстаёт). Всё сглажено по движению: скачок позы
    // в миг зачёта — то, от чего уже лечили лопату.
    rakeMove(w, d, dir) {
        const pull = dir > 0;
        w.lift += ((pull ? 0 : 1) - w.lift) * 0.25;
        const ox = w.rx;
        if (!pull) w.rx += (w.tx - w.rx) * 0.14;
        w.lean += (Math.max(-9, Math.min(9, (w.rx - ox) * 2.5)) - w.lean) * 0.3;
        const p = GARDEN_ART.rakePose(w);
        if (pull && w.lift < 0.5) {
            if (!w.trail) w.trail = { x: w.rx, y0: p.yS, s0: p.s, y1: p.yS, s1: p.s };
            w.trail.y1 = p.yS; w.trail.s1 = p.s;
            w.trk += Math.abs(d);
            if (w.trk > 10) {
                w.trk = 0;
                const tx = GARDEN_ART.RAKE.tines[Math.floor(Math.random() * GARDEN_ART.RAKE.tines.length)];
                GardenDigFx.crumbs(GARDEN_ART.bedX(w.i) + p.x + tx * p.s, p.yS + 0.5, 1, { up: 0.5, spread: 2 });
            }
        } else if (w.trail) {
            // Борозда остаётся на грядке, даже если протяжку не засчитали:
            // зубья по земле прошли — след есть.
            if (w.trail.y1 - w.trail.y0 > 3) w.marks.push(w.trail);
            if (w.marks.length > 16) w.marks.shift();
            w.trail = null;
        }
    },

    // Такт прополки. На себя дотянул — рывок: сорняк (или два, если
    // протяжек меньше, чем сорняков) выдран — из его места брызжет земля,
    // сам он летит на зубья и висит там с корнями; если выдирать нечего —
    // просто прочесал землю. От себя дотянул — грабли подняты, висящее на
    // зубьях летит дугой в кучу выполотого.
    rakeBeat(w, dir) {
        const bx = GARDEN_ART.bedX(w.i), T = 6, P = Math.max(1, w.need / 2);
        const haptic = typeof Haptics !== 'undefined', A = GARDEN_ART.RAKE;
        const pose = GARDEN_ART.rakePose(w), L = this.workLayers();
        if (dir > 0) {
            w.pulls++;
            const target = Math.min(T, Math.round(T * w.pulls / P));
            if (target > w.ripped) {
                for (let j = w.ripped; j < target; j++) {
                    const idx = T - 1 - j, s = w.spots[idx];
                    const snag = GARDEN_ART.rakePoint(pose, -4 + (w.caught.length % 2) * 8, A.snag);
                    GardenDigFx.crumbs(bx + s.x, s.y, 10, { up: 1.3, spread: 9 });
                    GardenDigFx.dust(bx + s.x, s.y, 3, 0.9);
                    GardenDigFx.fly(bx, s, snag, `<g transform="scale(0.62)">${GARDEN_ART.weedTorn(w.wseed, idx, s)}</g>`, () => {
                        if (w.caught.indexOf(idx) < 0) w.caught.push(idx);
                        if (this.work === w) this.renderWork();
                    }, { arc: 12, life: 170, spin: 0 });
                }
                w.ripped = target;
                w.tx = this.rakeTarget(w.spots, w.ripped);
                if (haptic) Haptics.impact('light');
            } else {
                GardenDigFx.crumbs(bx + pose.x, pose.yS, 6, { up: 0.8, spread: 30 * pose.s });
                if (haptic) Haptics.tick();
            }
            GardenDigFx.press(L && L.act);
            return;
        }
        if (dir < 0 && w.caught.length) {
            const left = w.caught.slice();
            w.caught = [];
            left.forEach((idx, j) => {
                const from = GARDEN_ART.rakePoint(pose, -4 + j * 8, A.snag);
                GardenDigFx.fly(bx, from, GARDEN_ART.weedPileSlot(w.flung + j),
                    `<g transform="scale(0.62)">${GARDEN_ART.weedTorn(w.wseed, idx, w.spots[idx])}</g>`, () => {
                        w.flung++;
                        if (haptic) Haptics.tick();
                        if (this.work === w || (this.parked || {})[w.i] === w) this.render();
                    }, { arc: 34, life: 340 });
            });
            this.renderWork();
        }
    },

    // ---------- УДОБРЕНИЕ ----------
    // На ходу: перчатка наклоняется против движения (пальцы волочатся),
    // мазок тянется туда, куда она дотянулась, с пальцев летят бурые капли.
    fertMove(w, d, dir) {
        w.lean += ((dir > 0 ? 12 : -12) - w.lean) * 0.25;
        if (!w.dropped) return;
        const x = GARDEN_ART.fertX(w);
        w.smL = Math.min(w.smL, x);
        w.smR = Math.max(w.smR, x);
        w.trk += Math.abs(d);
        if (w.trk > 12) {
            w.trk = 0;
            const k = gdPal();
            GardenDigFx.crumbs(GARDEN_ART.bedX(w.i) + x, GARDEN_ART.SOIL_Y + GARDEN_ART.DUNG.yS, 1,
                { up: 0.5, spread: 6, side: -dir, colors: [k.dung[300], k.dung[500], k.dung[700]] });
        }
    },

    // Шлепок: брызги из-под пальцев, зелёные искорки поднимаются из мазка в
    // растение, растение подпрыгивает — его кормят.
    fertBeat(w) {
        if (!w.dropped) return;
        const k = gdPal(), bx = GARDEN_ART.bedX(w.i), x = GARDEN_ART.fertX(w), y = GARDEN_ART.SOIL_Y + GARDEN_ART.DUNG.yS;
        GardenDigFx.crumbs(bx + x, y, 6, { up: 0.9, spread: 10, colors: [k.dung[300], k.dung[500], k.dung[700]] });
        for (let j = 0; j < 3; j++) {
            GardenDigFx.spark(bx + x + (Math.random() - 0.5) * 16, y - 1, bx + (Math.random() - 0.5) * 10, GARDEN_ART.SOIL_Y - 30 - Math.random() * 26, j * 70);
        }
        GardenDigFx.bounce(`#gd-bed-${w.i} .gd-plant`, GARDEN_ART.SOIL_Y - 18, 0.05);
        if (typeof Haptics !== 'undefined') Haptics.tick();
    },

    finishWork() {
        const w = this.work;
        this.work = null;
        this.stroke = null;
        // Лопата не пропадает, а выдёргивается из земли и тает; из ямы —
        // последний клуб земли. Обрыв на полудвижении читался «отняли».
        if (w.action === 'dig') {
            const bx = GARDEN_ART.bedX(w.i), pose = GARDEN_ART.digPose(w.phase, 1, w.loaded);
            GardenDigFx.exit(bx, GARDEN_ART.digTool(Math.min(w.phase, 0.3), 1, w.loaded));
            GardenDigFx.dust(bx + pose.ex, pose.ey, 5, 1.3);
        }
        // Прополка кончается: грабли поднимаются и уходят, висящее на
        // зубьях улетает, куча выполотого тает — грядка стала чистой.
        if (w.action === 'weed' && w.spots) {
            const bx = GARDEN_ART.bedX(w.i), pose = GARDEN_ART.rakePose(w);
            GardenDigFx.exit(bx, GARDEN_ART.rakeTool(Object.assign({}, w, { lift: 1, trail: null, caught: [] })));
            w.caught.forEach((idx, j) => GardenDigFx.fly(bx, GARDEN_ART.rakePoint(pose, -4 + j * 8, GARDEN_ART.RAKE.snag),
                GARDEN_ART.weedPileSlot(w.flung + j), `<g transform="scale(0.62)">${GARDEN_ART.weedTorn(w.wseed, idx, w.spots[idx])}</g>`, null, { arc: 34, life: 340 }));
            GardenDigFx.fade(bx, GARDEN_ART.weedPile(w.wseed, w.spots, [5, 4, 3, 2, 1, 0], w.flung) + GARDEN_ART.rakeMarks(w.marks), 520);
            GardenDigFx.dust(bx + pose.x, pose.yS, 4, 1.2);
            if (typeof Haptics !== 'undefined') Haptics.impact('medium');
        }
        // Удобрение кончается: перчатка уходит, мазок впитывается в землю,
        // искорки фонтаном в растение, оно подпрыгивает сильнее; мухи
        // улетают сами — их работа кончилась.
        if (w.action === 'fertilize' && w.smL !== undefined) {
            const bx = GARDEN_ART.bedX(w.i), y = GARDEN_ART.SOIL_Y + GARDEN_ART.DUNG.yS;
            GardenDigFx.exit(bx, GARDEN_ART.fertTool(w, 'glove'));
            GardenDigFx.fade(bx, GARDEN_ART.fertTool(w, 'base'), 700);
            for (let j = 0; j < 9; j++) {
                const sx = (w.smL == null ? 0 : w.smL) + Math.random() * ((w.smR || 0) - (w.smL || 0));
                GardenDigFx.spark(bx + sx, y - 1, bx + (Math.random() - 0.5) * 14, GARDEN_ART.SOIL_Y - 34 - Math.random() * 30, j * 45);
            }
            GardenDigFx.bounce(`#gd-bed-${w.i} .gd-plant`, GARDEN_ART.SOIL_Y - 18, 0.1);
            if (typeof Haptics !== 'undefined') Haptics.impact('medium');
        }
        // Прикапывание кончается хлопком по бугорку: перчатка уходит вверх,
        // из-под неё крошки и пыль, отдача чуть сильнее обычной.
        if (w.action === 'sow') {
            const bx = GARDEN_ART.bedX(w.i), y = GARDEN_ART.SOIL_Y + GARDEN_ART.HOLE_Y;
            GardenDigFx.exit(bx, GARDEN_ART.sowTool(Object.assign({}, w, { loaded: false, lift: 0.4 })));
            GardenDigFx.crumbs(bx, y - 2, 9, { up: 0.9, spread: 28 });
            GardenDigFx.dust(bx, y, 4, 1.2);
            if (typeof Haptics !== 'undefined') Haptics.impact('medium');
        }
        this.renderWork();
        this.act(w.i, w.action, w.opts);
    },

    // Слой работы устроен тремя уровнями, и это не бюрократия:
    //   внешняя группа — ГДЕ грядка (transform с координатой в сцене);
    //   .gd-work-in    — анимация втыкания, играет ОДИН раз при заходе;
    //   внутри неё     — сам инструмент, он переписывается на каждое движение.
    // Собери это одним узлом — и либо анимация сотрёт позицию грядки
    // (docs/traps.md, п. 2), либо она будет запускаться заново на каждом
    // кадре, потому что узел пересоздаётся.
    //
    // Оставленные работы — отдельная группа (renderParked): она меняется,
    // только когда игрок уходит или возвращается, а не на каждое движение.
    workLayers() {
        const layer = document.getElementById('gd-work');
        if (!layer) return null;
        if (!layer.querySelector('.gd-work-act')) {
            layer.innerHTML = '<g class="gd-work-park"></g><g class="gd-work-act"></g><g class="gd-work-fx"></g>';
        }
        return { park: layer.querySelector('.gd-work-park'), act: layer.querySelector('.gd-work-act') };
    },

    renderWork(rebuild) {
        const L = this.workLayers();
        if (!L) return;
        const w = this.work;
        this.renderCan();
        if (!w || w.action === 'water') { L.act.innerHTML = ''; return; }
        const art = GARDEN_ART.workTool(w.action, w.swing, w.done / w.need, w);
        const inner = L.act.querySelector('.gd-work-in');
        if (rebuild || !inner) {
            L.act.innerHTML = `<g transform="translate(${GARDEN_ART.bedX(w.i)} 0)">`
                + `<g class="gd-work-in">${art}</g></g>`;
            return;
        }
        inner.innerHTML = art;
    },

    // Инструменты, оставленные в земле соседних грядок: видно, проезжая
    // мимо, что там не доделано.
    renderParked() {
        const L = this.workLayers();
        if (!L) return;
        L.park.innerHTML = Object.values(this.parked || {}).map(w =>
            `<g transform="translate(${GARDEN_ART.bedX(w.i)} 0)">${GARDEN_ART.workTool(w.action, 0, w.done / w.need, w)}</g>`).join('');
    },

    // ---------- ДЕЙСТВИЕ ----------
    // Действие занимает время и на это время отбирает управление: из
    // неспешности и складывается сад. Мгновенные действия превратили бы его в
    // список кнопок.
    act(i, action, opts) {
        if (this.locked) return;
        const res = Backend.gardenAct(i, action, opts);
        if (!res.ok) { this.refuse(i); return; }

        this.locked = true;
        this.bump(i, 'gd-act');

        setTimeout(() => {
            this.locked = false;
            GameState.save();
            this.render();
            if (res.grown) this.flyToPantry(i);
            // Что нашлось в земле — показывается ПРЕДМЕТОМ над грядкой.
            // Число в кошельке игрок не связывает с ямкой, которую только что
            // выкопал, а связь «копнул — нашёл» и есть весь смысл находок.
            // ВСЯ добыча за одно действие — одним списком, чтобы порядок и
            // разбежка считались в одном месте, а не собирались из
            // разбросанных таймеров.
            const gains = [];
            // Плод показывается только если он реально лёг в кладовую:
            // склад не резиновый, и «+1» при полном складе был бы враньём.
            if (res.grown && res.taken) {
                const fruit = (GARDEN.species[res.grown] || {}).fruit;
                if (fruit) gains.push({ what: 'fruit', key: fruit, amount: res.taken });
            }
            if (res.seedBack) gains.push({ what: 'seed', key: res.seedBack, amount: 1 });
            if (res.shards) gains.push({ what: 'sloth_shard', amount: res.shards });
            if (res.hay) gains.push({ what: 'hay', amount: res.hay });
            if (res.find) {
                gains.push({ what: res.find.what, key: res.find.key,
                             amount: res.find.amount == null ? 1 : res.find.amount });
            }
            this.showGains(i, gains);
            // Шкала дёргается на каждом действии: без этого игрок не связывает
            // «повозился в саду» с «лень закрылась», а связь тут и есть весь
            // смысл мини-игры.
            if (res.fill) {
                const w = document.getElementById('gd-gauge-wrap');
                if (w) { w.classList.remove('gd-bump'); void w.getBoundingClientRect(); w.classList.add('gd-bump'); }
            }
            if (typeof GameManager !== 'undefined' && GameManager.updateUI) GameManager.updateUI();
        }, this.ACT_MS);
    },

    // Отказ, сказанный движением: написать «сюда нельзя» нечем.
    refuse(i) { this.bump(i, 'gd-no'); },

    // Любая анимация грядки вешается на ВЛОЖЕННУЮ группу. На внешней записана
    // позиция грядки в сцене (`transform="translate(x 0)"`), и CSS-анимация,
    // правящая transform, стирала её на время проигрывания: грядка прыгала к
    // левому краю экрана и возвращалась. Ровно тот же случай, что с пульсом
    // значка (docs/traps.md, п. 2).
    bump(i, cls) {
        const g = document.getElementById('gd-bed-' + i);
        const inner = g && g.querySelector('.gd-bed-in');
        if (!inner) return;
        inner.classList.remove(cls);
        void inner.getBoundingClientRect();
        inner.classList.add(cls);
    },

    // ---------- ПОЛИВ ----------
    // Полив — не мгновенное «сработало», а работа: лейка встаёт над грядкой
    // и льёт, пока палец ДЕРЖАТ. Ровно как налив на кухне, и той же струёй
    // (src/core/liquid-stream.js) — второй физики жидкости в игре быть не
    // должно. Отпустил — лейка выпрямилась, налитое сохранилось; нажал
    // снова — льёт дальше. Нажатие мимо грядки — полив отменён.
    //
    // Из этого следует главное для баланса: время полива — единственное
    // ускорение в саду, которое игрок ВИДИТ. Часы роста он не ждёт, он
    // уходит; а секунды с пальцем на экране стоит прямо сейчас. Поэтому
    // ранние ступени лейки сокращают именно их (GARDEN.CAN_TIERS).
    pourHold(on) {
        const w = this.work;
        if (!w || w.action !== 'water') return;
        w.holding = !!on;
        if (on) this.startPour();
    },

    // Где стоит лейка: в координатах ЭКРАНА, носиком над серединой грядки.
    // Экран, а не сцена — потому что струя летит в экранных координатах
    // (как у кухни), и лейка с ней обязаны жить в одной системе.
    canAt(i) {
        const soil = this.toStagePoint(GARDEN_ART.bedX(i), GARDEN_ART.SOIL_Y - 10);
        const a = GARDEN_ART.CAN_TILT * Math.PI / 180, k = this.CAN_SCALE, SP = GARDEN_ART.CAN_SPOUT;
        const sx = (SP.x * Math.cos(a) - SP.y * Math.sin(a)) * k;
        return { x: soil.x - sx + 6, y: soil.y - 215 };
    },

    // Лейка над грядкой. Пока держат — наклонена (льёт), отпустили —
    // выпрямилась: предмет обязан выглядеть льющим ровно тогда, когда из
    // него льёт. Наклон доводится плавно в pourTick (w.tilt).
    renderCan() {
        const layer = document.getElementById('gd-fg-can');
        if (!layer) return;
        const w = this.work;
        if (!w || w.action !== 'water') { layer.innerHTML = ''; return; }
        if (w.tilt == null) w.tilt = 0;
        const c = this.canAt(w.i);
        let node = layer.firstElementChild;
        if (!node) {
            layer.innerHTML = `<g class="gd-can-ready"><g class="gd-can-in">${GARDEN_ART.tool('can')}</g></g>`;
            node = layer.firstElementChild;
        }
        node.setAttribute('transform',
            `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${w.tilt.toFixed(1)}) scale(${this.CAN_SCALE})`);
    },

    startPour() {
        if (this.pourRaf) return;
        let last = performance.now();
        const step = (now) => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            const live = this.pourTick(dt);
            // Цикл живёт, пока лейка над грядкой ИЛИ пока летит вода: струя
            // не может пропасть в воздухе посреди падения (та же причина, что
            // на кухне).
            if ((this.work && this.work.action === 'water') || live > 0) {
                this.pourRaf = requestAnimationFrame(step);
            } else {
                this.pourRaf = 0;
                LiquidStream.clear(this.stream);
                if (this.wetEl) this.wetEl.innerHTML = '';
            }
        };
        this.pourRaf = requestAnimationFrame(step);
    },

    pourTick(dt) {
        const w = this.work;
        if (!w || w.action !== 'water') {
            if (this.wetEl) this.wetEl.innerHTML = '';
            return LiquidStream.tick(this.stream, dt, null, null);
        }
        // Наклон догоняет палец за ~0,1 с: мгновенный рывок лейки читался
        // как дёрганая картинка, а не как рука, которая её наклонила.
        const target = w.holding ? GARDEN_ART.CAN_TILT : 0;
        w.tilt += (target - w.tilt) * Math.min(1, dt * 14);
        this.renderCan();
        // Вода идёт, только когда лейка уже наклонена: из стоящей не льёт.
        const pouring = w.holding && Math.abs(w.tilt) > Math.abs(GARDEN_ART.CAN_TILT) * 0.7 && !this.locked;
        const c = this.canAt(w.i);
        const to = this.toStagePoint(GARDEN_ART.bedX(w.i), GARDEN_ART.SOIL_Y - 10);
        LiquidStream.tick(this.stream, dt, pouring ? this.spoutPoint(c.x, c.y, w.tilt) : null, pouring ? to : null);
        if (pouring) w.done += dt * 1000;
        const frac = Math.min(1, w.done / w.need);

        // Лужа растёт вместе с налитым: сколько вылито, столько и мокрого.
        // Это и есть шкала полива — без цифр и без подписи.
        this.wetEl.innerHTML = frac > 0 ? `<g transform="translate(${to.x.toFixed(1)} ${(to.y + 8).toFixed(1)})">`
            + GARDEN_ART.puddle(frac) + `</g>` : '';

        if (w.done >= w.need) {
            // Долил. Лейка уходит, управление отбирается на время действия —
            // так же, как сосуд на кухне встаёт на место, когда кастрюля полна.
            this.work = null;
            this.renderWork();
            this.act(w.i, 'water');
        }
        return this.stream.live;
    },

    // Носик лейки в координатах экрана. Считается из ЕЁ ЖЕ рисунка
    // (GARDEN_ART.CAN_SPOUT/CAN_AXIS), повёрнутого и увеличенного так же, как
    // сама лейка: подобранная на глаз точка совпала бы с носиком ровно при
    // одном угле наклона, а он меняется.
    spoutPoint(x, y, tilt) {
        const a = tilt * Math.PI / 180;
        const cos = Math.cos(a), sin = Math.sin(a), k = this.CAN_SCALE;
        const SP = GARDEN_ART.CAN_SPOUT, AX = GARDEN_ART.CAN_AXIS;
        return {
            x: x + (SP.x * cos - SP.y * sin) * k,
            y: y + (SP.x * sin + SP.y * cos) * k,
            // Куда смотрит носик: направление его оси, повёрнутое вместе с
            // лейкой. Вода выходит ПО НЕМУ и только потом заворачивает вниз.
            dx: AX.x * cos - AX.y * sin,
            dy: AX.x * sin + AX.y * cos
        };
    },

    // Находка всплывает над грядкой и тает. Живёт в слое сцены грядки, чтобы
    // уехать вместе с участком, если игрок в этот момент ведёт панораму.
    // Что игрок получил — показывается ПРЕДМЕТАМИ над грядкой, по очереди,
    // с числами. Цифра в кошельке со сбором не связывается: связь «сорвал —
    // получил» держится на том, что вещь вылетает из той самой грядки.
    //
    // Порядок — от ценного к дешёвому: плод, семечко, осколок, сено. Первым
    // показывается то, ради чего сажали, а сено — то, что достаётся всегда.
    GAIN_ORDER: ['fruit', 'seed', 'gold', 'sloth_shard', 'wrath_shard', 'hay'],
    // Разбежка между предметами. Летит каждый секунду, поэтому шаг должен
    // быть заметно больше половины полёта — иначе следующий выходит из грядки
    // раньше, чем предыдущий отлетел, и вместо очереди получается куча.
    GAIN_STEP_MS: 480,

    showGains(i, list) {
        const sorted = (list || []).filter(g => g && (g.amount == null || g.amount > 0))
            .sort((a, b) => this.GAIN_ORDER.indexOf(a.what) - this.GAIN_ORDER.indexOf(b.what));
        // Вразбежку: два предмета, вылетевшие одновременно, читаются как один.
        sorted.forEach((g, n) => setTimeout(() => this.showGain(i, g), n * this.GAIN_STEP_MS));
    },

    showGain(i, g) {
        // Слой добычи отдельный: грядка перерисовывается целиком раз в
        // секунду, и предмет, положенный внутрь неё, пропадал бы на середине
        // полёта. Позиция — на внешней группе, анимация — на вложенной
        // (docs/traps.md, п. 2 и 2а).
        const layer = document.getElementById('gd-finds');
        if (!layer) return;
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        node.setAttribute('class', 'gd-find-fly');
        node.setAttribute('transform',
            `translate(${GARDEN_ART.bedX(i)} ${GARDEN_ART.SOIL_Y - 40})`);
        node.innerHTML = GARDEN_ART.gain(g.what, g.key, g.amount);
        layer.appendChild(node);
        setTimeout(() => node.remove(), 1100);
    },

    // Собранный плод улетает вниз — туда, где кладовая. Связь «сад кормит
    // кухню» показывается движением, а не объяснением.
    flyToPantry(i) { this.bump(i, 'gd-harvest'); },
});

// Запуск — здесь, а не в sloth.js: этот файл подключается последним, и к
// этому моменту все методы уже на объекте. Сразу при загрузке, а не при
// первом входе: колесо грехов входит в игру через покров (MgVeil.enter), а
// он берёт шкурку у окна — окна до init() нет, и первый вход шёл бы без
// листопада, а рамка не успевала бы нарисоваться в простое.
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { if (!SlothMinigame.screenElement) SlothMinigame.init(); });
    else if (!SlothMinigame.screenElement) SlothMinigame.init();
}
