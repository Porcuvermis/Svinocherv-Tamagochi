// ================= ЧРЕВОУГОДИЕ: РАКОВИНА =================
// План 35, разд. 3, п. 9. Продолжение GluttonyMinigame.
//
// Доску с нарезанным унесли — камера едет к раковине, и туда же приносят
// кастрюлю: кран к плите не подвинешь. Всё, чем наливают, — одна левая
// колонка кадра: кран у края, бутыли над ним на подоконнике. Налито до
// полного — доска с горками прилетает в руки и закрывает кран и бутыли (они
// больше не нужны), горки кидают в кастрюлю, и кастрюля едет обратно на
// плиту — варить.
Object.assign(GluttonyMinigame, {
    // Переезд кастрюли от раковины к плите — заодно с камерой, ТОЙ ЖЕ
    // кривой и длительностью, что #kt-cam (kitchen.css): кастрюлю несут
    // вместе с кадром. Своя кривая (медленный старт) отставала от камеры и
    // догоняла её — кастрюля «прилетала отдельно».
    POT_MOVE_MS: 620,
    POT_EASE: 'cubic-bezier(0.32, 0.72, 0.2, 1)',
    // Горка на доске вдоль — крупнее, чем при нарезке: доска здесь мельче
    // и дальше, а горку берут пальцем.
    HEAP_LONG: 1.12,
    // Кастрюля на место: 'stove' | 'sink'. ms — длительность переезда,
    // 0 — сразу, без него — обычный переход #kt-pot.
    potTo(name, ms) {
        const node = this.el('kt-pot'), p = KITCHEN_ART.potPlace(name);
        this.potAt = name;
        node.style.transition = ms == null ? '' :
            ms ? `transform ${ms}ms ${this.POT_EASE}` : 'none';
        this.moveTo(node, p, 0, p.k);
        // Свой переход снимается, когда кастрюля доехала: строчный стиль
        // сильнее .kt-dragging, и кастрюля в руке отставала бы от пальца.
        clearTimeout(this._potT);
        if (ms != null) this._potT = setTimeout(() => { node.style.transition = ''; }, (ms || 0) + 60);
    },
    // Места у кастрюли там, где она сейчас (KITCHEN_ART.potSlots).
    potS() { return KITCHEN_ART.potSlots(this.potAt || 'stove'); },

    // ================= К РАКОВИНЕ =================
    goToSink() {
        this.phase = 'sink';
        this.boardIn = false;
        // Доска уходит вверх за кадр: горки на ней ждут конца налива.
        this.boardTo(KITCHEN_ART.FG.board.away, { exit: true });
        // Нож в переднем плане камере не подчиняется — уносят за край.
        this.knifeOut();
        this.setCamera('sink');
        // Кастрюля уже у раковины (goToChop); сюда — только если нет.
        if (this.potAt !== 'sink') this.potTo('sink', 0);
        setTimeout(() => this.touched(), 420);
        // Камера доехала, игрок ещё тянется к крану — самое тихое место,
        // чтобы испечь доску вдоль (≈20 мс на телефоне).
        // Там же — пустое стекло бутылей (под жидкостью, gluttony-pour.js).
        setTimeout(() => { this.warmLongBoard(); this.warmBottles(); }, this.POT_MOVE_MS + 120);
    },

    warmLongBoard() {
        const host = this.el('kt-board-long-art');
        if (host && !host.firstChild) host.innerHTML = KitchenRoomSprites.boardLong(KITCHEN_ART.BOARD_LONG_S).svg;
    },

    // Доска вдоль (у раковины) или как при нарезке. Рисунок вдоль — свой
    // (KitchenRoomSprites.boardLong), горки переезжают на его среднюю линию:
    // дальняя горка мельче, ближняя крупнее — доска в перспективе.
    boardTurn(on) {
        const L = KitchenRoomSprites.longShape(KITCHEN_ART.BOARD_LONG_S), F = KITCHEN_ART.FG, n = this.onBoard.length;
        this.el('kt-board-long').style.display = on ? '' : 'none';
        this.el('kt-board-turn').style.display = on ? 'none' : '';
        this.onBoard.forEach((o, i) => {
            if (!on) { this.moveTo(o.el, this.boardSpot(i, o.type), 0, this.boardScale(o.type)); return; }
            const p = L.at(n > 1 ? 1 - i / (n - 1) : 0.5);
            this.moveTo(o.el, p, 0, this.heapLong(o) * p.k);
        });
    },

    // Налито: доска с горками влетает в руки снизу слева и встаёт вдоль
    // левого края — поверх крана и бутылей. Камера стоит.
    bringBoard() {
        if (this.phase !== 'sink' || this.boardIn) return;
        const F = KITCHEN_ART.FG.board;
        this.warmLongBoard();
        this.boardStop();
        this.boardTurn(true);
        this.boardEnter(F.sinkFrom, F.sink, 1500);
        this.boardIn = true;
        this.touched();
    },

    // Горка пищеблока крупнее: он на доске один (KITCHEN_ART.BLOCK_LONG).
    heapLong(o) {
        return this.HEAP_LONG * (o && o.type === 'block' ? KITCHEN_ART.BLOCK_LONG : 1);
    },

    // Горка с доски: в руке — её копия на переднем плане, на доске — пусто.
    grabHeap(e, entry) {
        e.preventDefault();
        const i = this.onBoard.indexOf(entry);
        const ghost = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        ghost.setAttribute('class', 'kt-item kt-dragging');
        ghost.innerHTML = KITCHEN_ART.chopped([entry.key], 2, i);
        this.fgEl.appendChild(ghost);
        const grab = this.heapLong(entry) * 1.1;
        this.moveTo(ghost, this.heapGrip(e, grab), 0, grab);
        entry.el.style.opacity = '0';
        this.drag = { kind: 'heap', node: ghost, entry, grab };
        this.el('kt-pot').classList.add('kt-target');
    },
    // Горка нарисована ниже начала группы (KITCHEN_ART.chopped); в руке она
    // чуть выше пальца — иначе палец её и закрывает.
    heapGrip(e, grab) {
        const p = this.toStage(e), A = KITCHEN_ART;
        return { x: p.x, y: p.y - (A.FOOD_SOLE + 8) * A.ITEM * grab - 14 };
    },

    // Отпустили горку: над кастрюлей — ссыпается кусками (gluttony-drop.js),
    // мимо — обратно.
    dropHeap(d, e) {
        const entry = d.entry;
        if (!this.overPot(this.toScene(e))) {
            d.node.remove();
            entry.el.style.opacity = '';
            this.pop(entry.el);
            return;
        }
        const i = this.onBoard.indexOf(entry);
        if (i !== -1) this.onBoard.splice(i, 1);
        entry.el.remove();
        this.inPot.push(entry.key);
        this.el('kt-pot').classList.remove('kt-target');
        this.heapPour(d);
        this.touched();
        // На плиту — когда последние куски долетели и ушли под воду.
        if (!this.onBoard.length) setTimeout(() => this.goToBoil(), this.HEAP_POUR_MS + 900);
    },

    // ================= ОБРАТНО НА ПЛИТУ =================
    // Горки в кастрюле — доска уходит, камера наезжает на плиту, кастрюля
    // едет туда же. Встала на конфорку — накал, пузырьки и пар (п. 8): варят
    // только на огне, у раковины вода холодная.
    goToBoil() {
        if (this.phase !== 'sink') return;
        this.phase = 'potzoom';
        this.touched();
        this.boardTo(KITCHEN_ART.FG.board.sinkAway, { exit: true });
        this.setCamera('pot');
        this.potTo('stove', this.POT_MOVE_MS);
        setTimeout(() => {
            this.boardTurn(false);
            this.setOpacity('kt-flame', 1);
            this.setOpacity('kt-steam', 1);
            this.updatePotLevel();
            this.boilStart();
        }, this.POT_MOVE_MS);
        // Ложку опускают в суп (gluttony-stir.js), когда кастрюля встала.
        setTimeout(() => { this.spoonIn(); this.touched(); }, this.POT_MOVE_MS + 260);
    }
});
