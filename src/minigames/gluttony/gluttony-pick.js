// ================= ЧРЕВОУГОДИЕ: С ПОЛКИ НА ДОСКУ =================
// План 35, п. 1.5. Продолжение GluttonyMinigame: как продукт попадает на
// доску, как возвращается и чем подтверждают, что набрано.
//
//   • ТАП по продукту — сам прыгает на доску. Тащить тоже можно; отпустил
//     не над доской, но увёл к ней (вниз) — долетит сам.
//   • ТАП по лежащему на доске или по его отпечатку на полке — домой.
//   • Второй продукт того же типа не отказывает, а МЕНЯЕТ первый: тот
//     улетает на свою полку. Пищеблок так же меняется со всем набором.
//   • С ПОЛКИ — ОДИН. Взяли — соседи по полке отступают вглубь и
//     покрываются инеем, волной от пустого места (shelfSync); вернули —
//     оттаивают и подпрыгивают. Инеем же отмечено место взятого, так что
//     новых значков учить не надо. Подмёрзшие живые: тап меняет выбор.
//   • КНОПКА С ГАЛОЧКОЙ — резать. Раньше доску тянули вправо, и вместо
//     доски палец всё время цеплял продукт (игрок).
Object.assign(GluttonyMinigame, {
    TAP_PX: 14,            // палец не ушёл дальше — это тап
    TOSS_DOWN: 46,         // увёл к доске хотя бы на столько — долетит сам
    TOSS_MS: 300,
    _toss: [],             // кто сейчас в воздухе: функции «приземлиться»

    // На тесной полке зоны касания соседей перекрываются, и верхний в
    // разметке забирал чужое: берём того, чья середина ближе к пальцу.
    nearestOnShelf(item, e) {
        const p = this.toScene(e), row = Array.from(this.el('kt-loose').children)
            .filter(n => n.dataset.where === 'fridge' && n.dataset.type === item.dataset.type);
        const far = n => Math.abs(this.nodePos(n).x - p.x);
        return row.reduce((a, b) => far(b) < far(a) ? b : a, item);
    },

    // ---------- С ПОЛКИ — ОДИН ----------
    // Кто сейчас закрыт выбором, решает доска (и продукт в руке), а не
    // память о касаниях: пересчитывается целиком. Раз в кадр — замена
    // продукта это «убрал» и «положил» подряд, и полка успевала бы моргнуть.
    shelfSync() {
        if (this._shelfRaf) return;
        this._shelfRaf = requestAnimationFrame(() => { this._shelfRaf = 0; this.shelfDress(); });
    },
    shelfDress() {
        if (this.phase !== 'fridge') return;
        const all = Array.from(this.el('kt-loose').children), home = n => JSON.parse(n.dataset.home);
        const hand = this.drag && this.drag.kind === 'shelf' ? this.drag.source : null;
        const taken = this.onBoard.map(o => o.ghost).concat(hand || []).filter(Boolean);
        const block = taken.some(n => n.dataset.type === 'block');
        const sleep = [], wake = [];
        all.forEach(n => {
            const free = n.dataset.where === 'fridge', was = n.classList.contains('kt-idle');
            const by = !free ? null : block || n.dataset.type === 'block'
                ? taken[0] : taken.find(t => t.dataset.type === n.dataset.type);
            // Волна бежит от взятого; обратно — от того, кто вернулся.
            const from = by || this._shelfFrom;
            if (from && was !== !!by) {
                const a = home(from), b = home(n);
                n.style.setProperty('--kt-wave', Math.round(Math.min(260, Math.hypot(a.x - b.x, a.y - b.y) * 0.7)) + 'ms');
            }
            if (by && !was) sleep.push(n); else if (!by && was) wake.push(n);
        });
        sleep.forEach(n => {
            const body = n.querySelector('.kt-body');
            if (!body || body.querySelector('.kt-rime')) return;
            const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            g.setAttribute('class', 'kt-rime');
            g.innerHTML = KitchenFoodPaint.image(n.dataset.key, true);
            body.appendChild(g);
        });
        if (sleep.length) void this.el('kt-loose').getBoundingClientRect();   // иней проступает, а не стоит сразу
        sleep.forEach(n => n.classList.add('kt-idle'));
        wake.forEach(n => n.classList.remove('kt-idle'));
        this._shelfFrom = taken[taken.length - 1] || this._shelfFrom;
    },

    // ---------- НА ДОСКУ ----------
    dropFromShelf(d, p) {
        if (this.overBoard(p) && d.far >= this.TAP_PX) {
            const i = this.makeRoom(d.key);
            this.putOnBoard(d.key, d.source, p, i);
            d.node.remove();
            return;
        }
        if (d.far < this.TAP_PX || p.y - d.from.y > this.TOSS_DOWN) { this.tossToBoard(d); return; }
        this.flyHome(d);
    },

    // Место под продукт: кто с ним не уживается, уходит домой. На доске —
    // по одному каждого типа; пищеблок лежит только один.
    makeRoom(key) {
        const type = KITCHEN.ingredients[key].type;
        const out = this.onBoard.filter(o => type === 'block' || o.type === 'block' || o.type === type);
        const i = out.length ? this.onBoard.indexOf(out[0]) : this.onBoard.length;
        out.forEach(o => this.sendHome(o, true));
        return Math.min(i, this.onBoard.length);
    },

    // Полёт дугой. На доске продукт числится сразу — следующий тап уже
    // видит занятое гнездо, — а виден становится, когда долетел.
    tossToBoard(d) {
        const i = this.makeRoom(d.key), g = this.putOnBoard(d.key, d.source, null, i);
        const type = g.dataset.type, spot = this.boardSpot(i, type), B = KITCHEN_ART.FG.board.fridge;
        g.classList.remove('kt-plop');
        // visibility, а не opacity: у прозрачности продукта есть переход, и
        // он светился на доске раньше, чем прилетал, а сев — мигал.
        g.style.visibility = 'hidden';
        const n = d.node, a = this.nodePos(n), b = { x: B.x + spot.x, y: B.y + spot.y }, s = this.boardScale(type);
        n.classList.remove('kt-dragging');
        n.classList.add('kt-toss');
        this.moveTo(n, b, 0, s);
        if (n.animate) {
            const at = (x, y, k) => ({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${k.toFixed(3)})` });
            const top = Math.min(a.y, b.y) - 26, k = d.grab;
            n.animate([
                Object.assign(at(a.x, a.y - 8, k * 0.92), { easing: 'cubic-bezier(0.2, 0.7, 0.6, 1)' }),
                Object.assign(at(a.x + (b.x - a.x) * 0.34, top, k * 0.9), { offset: 0.34, easing: 'cubic-bezier(0.5, 0, 0.9, 0.7)' }),
                at(b.x, b.y, s)
            ], { duration: this.TOSS_MS });
        }
        let done = false;
        const land = () => {
            if (done) return;
            done = true;
            this._toss = this._toss.filter(f => f !== land);
            n.remove();
            g.style.visibility = '';
            if (!g.isConnected) return;
            g.classList.add('kt-land');
            setTimeout(() => g.classList.remove('kt-land'), 500);
            this.boardPuff(b);
            if (typeof Haptics !== 'undefined') Haptics.impact('light');
        };
        this._toss.push(land);
        setTimeout(land, this.TOSS_MS);
    },
    // Шлепок о доску: кольцо воздуха от подошвы и несколько крошек.
    boardPuff(at) {
        const ns = 'http://www.w3.org/2000/svg', C = PALETTE.kitchenRoom, y = at.y + KITCHEN_ART.FOOD_SOLE * this.BOARD_ITEM * KITCHEN_ART.ITEM;
        const g = document.createElementNS(ns, 'g');
        g.setAttribute('class', 'kt-chips');
        g.innerHTML = `<ellipse cx="${at.x}" cy="${y}" rx="30" ry="8" fill="none" stroke="${C.frame.hi}" stroke-width="3"/>`
            + [-1, -0.45, 0.45, 1].map(k => `<circle cx="${at.x + k * 26}" cy="${y}" r="${2.6 - Math.abs(k)}" fill="${C.frame.hi}"/>`).join('');
        this.fgEl.insertBefore(g, this.el('kt-knife'));
        Array.from(g.children).forEach((n, i) => {
            if (!n.animate) return;
            n.style.transformBox = 'fill-box';
            n.style.transformOrigin = 'center';
            const k = [0, -1, -0.45, 0.45, 1][i];
            n.animate(i ? [
                { transform: 'none', opacity: 0.9 },
                { transform: `translate(${(k * 14).toFixed(1)}px, -13px)`, opacity: 0.9, offset: 0.45, easing: 'ease-in' },
                { transform: `translate(${(k * 26).toFixed(1)}px, 2px)`, opacity: 0 }
            ] : [
                { transform: 'scale(0.7)', opacity: 0.75 },
                { transform: 'scale(1.75, 1.5)', opacity: 0 }
            ], { duration: 380, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)', fill: 'both' });
        });
        setTimeout(() => g.remove(), 420);
    },
    // Всех, кто в воздухе, — на место: доска уезжает или набор меняют.
    landAll() { this._toss.slice().forEach(f => f()); },

    // ---------- ДОМОЙ ----------
    // С доски на свою полку. node — копия, если продукт уже в руке.
    sendHome(entry, swap, node) {
        this.landAll();
        const src = entry.ghost;
        if (!node && src) {
            const b = this.nodePos(this.el('kt-board')), at = this.nodePos(entry.el);
            node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            node.setAttribute('class', 'kt-item');
            node.innerHTML = KITCHEN_ART.ingredient(entry.key);
            this.moveTo(node, { x: b.x + at.x, y: b.y + at.y }, 0, this.boardScale(entry.type));
            this.fgEl.appendChild(node);
            void node.getBoundingClientRect();
        }
        if (src) src.dataset.where = 'lifted';
        this.takeOffBoard(entry, swap);
        if (src) this.flyHome({ node, source: src, key: entry.key });
        else if (node) node.remove();
        if (typeof Haptics !== 'undefined') Haptics.tick();
    },

    dropFromBoard(d, p) {
        if (d.far < this.TAP_PX || !this.overBoard(p)) { this.sendHome(d.entry, false, d.node); return; }
        d.entry.el.style.visibility = '';
        d.node.remove();
    },

    // ---------- КНОПКА ----------
    // Стоит, пока холодильник открыт и есть что резать. fresh — продукт
    // добавился: кнопка кивает, «можно дальше».
    goSync(fresh) {
        this.shelfSync();
        const n = this.el('kt-go');
        if (!n) return;
        const on = this.phase === 'fridge' && this.onBoard.length > 0;
        if (on !== !!this._goOn) {
            this._goOn = on;
            clearTimeout(this._goT);
            n.classList.remove('down', 'nod');
            if (on) { n.style.display = ''; void n.getBoundingClientRect(); n.classList.add('on'); }
            else {
                n.classList.remove('on');
                // Спрятать совсем: прозрачная зона касания ловила бы пальцы
                // у доски (ловушка кухни — «pointer-events: all» сквозь
                // невидимость).
                this._goT = setTimeout(() => { n.style.display = 'none'; }, 220);
            }
        } else if (on && fresh) this.goNod();
    },
    goNod() {
        const n = this.el('kt-go');
        if (!n || !this._goOn) return;
        n.classList.remove('nod');
        void n.getBoundingClientRect();
        n.classList.add('nod');
        clearTimeout(this._nodT);
        this._nodT = setTimeout(() => n.classList.remove('nod'), 450);
    },
    // Нажатие — как у обычной кнопки: срабатывает на отпускании, увёл палец —
    // передумал.
    goDown(e) {
        e.preventDefault();
        this.el('kt-go').classList.add('down');
        this.drag = { kind: 'go', in: true };
        if (typeof Haptics !== 'undefined') Haptics.tick();
    },
    goMove(d, e) {
        const p = this.toStage(e), g = KITCHEN_ART.FG.go;
        d.in = Math.hypot(p.x - g.x, p.y - g.y) < 60;
        this.el('kt-go').classList.toggle('down', d.in);
    },
    goUp(d) {
        this.el('kt-go').classList.remove('down');
        if (!d.in || !this._goOn) return;
        if (typeof Haptics !== 'undefined') Haptics.impact('medium');
        this.goToChop();
    }
});
