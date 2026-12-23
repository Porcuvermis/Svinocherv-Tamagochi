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
    // Переезд кастрюли между плитой и раковиной — заодно с камерой (#kt-cam
    // едет 0.62 с): так кастрюлю несут в кадр, а не телепортируют.
    POT_MOVE_MS: 640,
    // Горка на доске вдоль — крупнее, чем при нарезке: доска здесь мельче
    // и дальше, а горку берут пальцем.
    HEAP_LONG: 1.12,
    // Кастрюля на место: 'stove' | 'sink'. ms — длительность переезда,
    // 0 — сразу, без него — обычный переход #kt-pot.
    potTo(name, ms) {
        const node = this.el('kt-pot'), p = KITCHEN_ART.potPlace(name);
        this.potAt = name;
        node.style.transition = ms == null ? '' :
            ms ? `transform ${ms}ms cubic-bezier(0.45, 0, 0.25, 1)` : 'none';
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
        // Нож в переднем плане камере не подчиняется — убрать руками.
        this.hideKnife();
        this.setCamera('sink');
        this.potTo('sink', this.POT_MOVE_MS);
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
            if (!on) { this.moveTo(o.el, F.slots[i] || F.slots[0], 0, this.BOARD_ITEM); return; }
            const p = L.at(n > 1 ? 1 - i / (n - 1) : 0.5);
            this.moveTo(o.el, p, 0, this.HEAP_LONG * p.k);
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

    // Горка с доски: в руке — её копия на переднем плане, на доске — пусто.
    grabHeap(e, entry) {
        e.preventDefault();
        const i = this.onBoard.indexOf(entry);
        const ghost = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        ghost.setAttribute('class', 'kt-item kt-dragging');
        ghost.innerHTML = KITCHEN_ART.chopped([entry.key], 2, i);
        this.fgEl.appendChild(ghost);
        const grab = this.HEAP_LONG * 1.1;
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

    // Отпустили горку: над кастрюлей — летит в горловину, мимо — обратно.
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
        const m = this.sceneToStage(this.potS().mouth);
        d.node.classList.remove('kt-dragging');
        d.node.style.transition = 'transform 0.32s cubic-bezier(0.5, 0, 0.75, 0.4), opacity 0.32s ease-in';
        requestAnimationFrame(() => {
            this.moveTo(d.node, { x: m.x, y: m.y + 10 }, 0, d.grab * 0.45);
            d.node.style.opacity = '0';
        });
        setTimeout(() => d.node.remove(), 360);
        setTimeout(() => this.updatePotLevel(), 260);
        this.touched();
        if (!this.onBoard.length) setTimeout(() => this.goToBoil(), 520);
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
        }, this.POT_MOVE_MS);
        setTimeout(() => {
            this.setOpacity('kt-spoon', 1);
            this.moveTo(this.el('kt-spoon'), this.potS().spoon);
            this.touched();
        }, this.POT_MOVE_MS + 260);
    }
});
