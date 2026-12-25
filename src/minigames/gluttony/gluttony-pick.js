// ================= ЧРЕВОУГОДИЕ: С ПОЛКИ НА ДОСКУ =================
// План 35, п. 1.5. Продолжение GluttonyMinigame: как продукт попадает на
// доску, как возвращается и чем подтверждают, что набрано.
//
//   • ТАП по продукту — сам прыгает на доску. Тащить тоже можно; отпустил
//     не над доской, но увёл к ней (вниз) — долетит сам.
//   • ТАП по лежащему на доске или по его отпечатку на полке — домой.
//   • ЖДАТЬ НЕЧЕГО: доска решает сразу, полёт только догоняет. Тап по
//     летящему (по его месту или по нему самому) разворачивает его в
//     воздухе, остальные летят дальше; хоть двумя пальцами.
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
    FLING: 600,            // бросок вниз (точек/с) — тоже
    // Полёт: время — по расстоянию; hop — подскок с места; fall — с какой
    // скоростью садится (сверху вниз, отсюда и дуга; пищеблок — с размаху,
    // ему вмерзать); max — быстрее в
    // разворот не входит, иначе петля вылетает за кадр.
    FLY: { min: 0.3, max: 0.44, perPx: 1 / 1500, hop: 620, fallBoard: 900, fallHome: 560, fallIce: 1250, vmax: 1500, tilt: 16 },
    _air: new Map(),       // ключ продукта → его полёт (или рука)

    // ---------- КАСАНИЕ ----------
    fridgeDown(e, item, inId) {
        if (this._goWait) return;          // нажали «резать», ждём летящих
        const d = this.drag;
        if (d) {
            // Второй палец, пока первый ещё не поднят: быстрые тапы двумя
            // большими пальцами перекрываются. Первый был тапом — он и
            // сработал; если им несут или держат кнопку — второй ни при чём.
            if (d.pid !== e.pointerId && (d.kind === 'go' || (d.kind === 'unstick' ? d.far : d.far >= this.TAP_PX))) return;
            this.drag = null;
            this.dropTap(d);
        }
        this._pid = e.pointerId;
        if (inId('kt-go')) { this.goDown(e); return; }
        const where = item && item.dataset.where;
        if (where === 'board') {
            const entry = this.onBoard.find(o => o.el === item);
            if (!entry) return;
            // Ещё летит сюда — разворот; уже лежит — в руку.
            if (this._air.has(entry.key)) { e.preventDefault(); this.sendHome(entry); }
            else this.grabFromBoard(e, entry);
            return;
        }
        if (where) {
            const n = this.nearestOnShelf(item, e);
            if (n.dataset.where === 'fridge') { this.grabFromShelf(e, n); return; }
            e.preventDefault();
            const entry = this.onBoard.find(o => o.ghost === n);
            if (entry) this.sendHome(entry); else this.recall(n.dataset.key);
            return;
        }
        // Мимо мест, но по самому летящему.
        const f = this.airNear(this.toStage(e));
        if (f) { if (f.to === 'board') this.sendHome(f.entry); else this.recall(f.key); return; }
        // Доску с продуктами никуда не тянут: с неё всё время цеплялся
        // продукт. Дальше ведёт кнопка — касание доски на неё кивает.
        if (inId('kt-board')) { this.goNod(); return; }
        // Тап по открытой дверце закрывает холодильник — тем же жестом,
        // которым открывали.
        if (inId('kt-door-main') || inId('kt-door-freezer')) this.closeFridge();
    },

    // На тесной полке зоны касания соседей перекрываются, и верхний в
    // разметке забирал чужое: берём того, чья середина ближе к пальцу.
    nearestOnShelf(item, e) {
        const p = this.toScene(e), row = Array.from(this.el('kt-loose').children)
            .filter(n => n.dataset.where && n.dataset.type === item.dataset.type);
        // И по высоте: овощи бывают на двух полках сразу.
        const far = n => { const q = this.nodePos(n); return Math.hypot(q.x - p.x, q.y - p.y); };
        return row.reduce((a, b) => far(b) < far(a) ? b : a, item);
    },

    // ---------- В РУКУ ----------
    // Копия появляется РОВНО на месте продукта и оттуда догоняет палец,
    // вырастая до GRAB_ZOOM: под пальцем он иначе прячется. Тап отпускает
    // её раньше, чем она успела сдвинуться, — рывка нет.
    liftFromShelf(p, node, key) {
        const h = this.homeAt(node), f = this.airTake(key, node, h);
        f.to = 'hand';
        f.hand = { x: p.x, y: p.y, s: +(node.dataset.scale || KITCHEN_ART.SHELF_SCALE) * this.GRAB_ZOOM };
        this.frost(node, key);
        this.drag = { kind: 'shelf', key, source: node, air: f, from: p, far: 0, pid: this._pid };
        this.shelfSync();
        this.airRun();
    },
    grabFromBoard(e, entry) {
        e.preventDefault();
        const p = this.toStage(e), f = this.airTake(entry.key, entry.ghost, this.slotAt(entry));
        f.to = 'hand';
        f.entry = entry;
        f.hand = { x: p.x, y: p.y, s: this.boardScale(entry.type) * this.GRAB_ZOOM };
        entry.el.style.visibility = 'hidden';
        this.drag = { kind: 'unboard', entry, air: f, from: p, far: 0, pid: this._pid };
        this.airRun();
    },
    handMove(d, p) {
        d.far = Math.max(d.far, Math.hypot(p.x - d.from.x, p.y - d.from.y));
        d.air.hand.x = p.x; d.air.hand.y = p.y;
    },
    dropTap(d) {
        if (d.kind === 'shelf') this.tossToBoard(d);
        else if (d.kind === 'unboard') this.sendHome(d.entry);
        else if (d.kind === 'unstick') this.unstrain(d);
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
        const tap = d.far < this.TAP_PX;
        if (tap || this.overBoard(p) || p.y - d.from.y > this.TOSS_DOWN || d.air.vy > this.FLING) { this.tossToBoard(d); return; }
        this.flyTo(d.air, 'home');
        this.shelfSync();
    },
    tossToBoard(d) {
        this.makeRoom(d.key);
        this.flyTo(d.air, 'board', this.putOnBoard(d.key, d.source, true));
    },
    // Передумал, пока летел домой, — обратно на доску с того же места.
    recall(key) {
        const f = this._air.get(key);
        if (!f || f.to !== 'home') return;
        this.makeRoom(key);
        this.flyTo(f, 'board', this.putOnBoard(key, f.src, true));
        if (typeof Haptics !== 'undefined') Haptics.tick();
    },

    // Место под продукт: кто с ним не уживается, уходит домой. На доске —
    // по одному каждого типа; пищеблок лежит только один.
    makeRoom(key) {
        const type = KITCHEN.ingredients[key].type;
        this.onBoard.filter(o => type === 'block' || o.type === 'block' || o.type === type)
            .forEach(o => this.sendHome(o));
    },

    // ---------- ДОМОЙ ----------
    // С доски (или из полёта к ней, или из руки) на свою полку. С доски
    // продукт снят сразу: полка оттаивает, пока он ещё в воздухе.
    sendHome(entry) {
        const i = this.onBoard.indexOf(entry), src = entry.ghost;
        if (i !== -1) this.onBoard.splice(i, 1);
        const at = this.slotAt(entry);
        entry.el.remove();
        if (src) {
            src.dataset.where = 'lifted';
            this.flyTo(this._air.get(entry.key) || this.airTake(entry.key, src, at), 'home');
        }
        this.goSync();
        this.hint.kick();
        if (typeof Haptics !== 'undefined') Haptics.tick();
    },
    dropFromBoard(d, p) {
        if (d.far < this.TAP_PX || !this.overBoard(p)) { this.sendHome(d.entry); return; }
        this.flyTo(d.air, 'board', d.entry);
    },

    // ================= ПОЛЁТ =================
    // Один продукт — один узел и один полёт. Узел ведёт цикл кадров, а не
    // css: переход по svg-атрибуту в Safari не едет, а прыгает (ловушка
    // 195) — возврата на полку на телефоне не было видно вовсе. И только
    // так продукт можно развернуть с любого места: новый полёт начинается
    // с той же точки и С ТОЙ ЖЕ СКОРОСТЬЮ, поэтому разворот — дуга, а не рывок.
    //
    // Путь — кривая Эрмита: откуда и с какой скоростью → куда и с какой.
    // Садится всегда сверху (fall), поэтому и вниз, и вверх выходит дуга.
    // Цель спрашивается каждый кадр: доска в это время сама может ехать.
    homeAt(src) {
        const h = JSON.parse(src.dataset.home), q = this.sceneToStage(h);
        return { x: q.x, y: q.y, s: +(src.dataset.scale || KITCHEN_ART.SHELF_SCALE) * this.camScale() };
    },
    slotAt(entry) {
        const b = this.nodePos(this.el('kt-board')), q = this.boardSpot(0, entry.type);
        return { x: b.x + q.x, y: b.y + q.y, s: this.boardScale(entry.type) };
    },
    airTake(key, src, at) {
        let f = this._air.get(key);
        if (!f) {
            const node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            node.setAttribute('class', 'kt-item kt-fly');
            node.innerHTML = KITCHEN_ART.ingredient(key);
            f = { key, node, x: at.x, y: at.y, s: at.s, r: 0, vx: 0, vy: 0, t: 0 };
            this._air.set(key, f);
            this.airPose(f);
            // Под кнопкой: летящий не должен её закрывать.
            this.fgEl.insertBefore(node, this.el('kt-go').parentNode);
        }
        f.src = src;
        return f;
    },
    flyTo(f, to, entry) {
        if (f.wait > 0 && to === 'home') { this.iceStay(f); return; }   // ещё не вырвался изо льда
        const F = this.FLY, was = f.to, v = Math.hypot(f.vx, f.vy), k = v > F.vmax ? F.vmax / v : 1;
        f.to = to;
        f.entry = entry || null;
        const b = this.airGoal(f), d = Math.hypot(b.x - f.x, b.y - f.y);
        f.t = 0;
        f.T = Math.min(F.max, F.min + d * F.perPx);
        // С места — подскок; в воздухе и с броска скорость уже есть.
        f.a = { x: f.x, y: f.y, s: f.s, vx: f.vx * k, vy: f.vy * k - ((!was || was === 'hand') && v < this.FLING ? F.hop : 0) };
        this.airRun();
    },
    airGoal(f) {
        return f.to === 'board' ? this.slotAt(f.entry) : this.homeAt(f.src);
    },
    airPose(f) {
        this.moveTo(f.node, f, Math.abs(f.r) > 0.3 ? +f.r.toFixed(1) : 0, +f.s.toFixed(3));
    },
    airNear(p) {
        let best = null, r = 46;
        this._air.forEach(f => {
            const d = f.to === 'hand' ? 99 : Math.hypot(f.x - p.x, f.y - p.y);
            if (d < r) { r = d; best = f; }
        });
        return best;
    },
    airRun() {
        if (this._airRaf) return;
        this._airLast = 0;
        const step = (t) => {
            this._airRaf = 0;
            // Кадр пропал — полёт чуть дольше, а не прыжок.
            const dt = this._airLast ? Math.min(0.04, Math.max(0.001, (t - this._airLast) / 1000)) : 1 / 60;
            this._airLast = t;
            Array.from(this._air.values()).forEach(f => this.airFrame(f, dt));
            if (this._air.size) this._airRaf = requestAnimationFrame(step);
        };
        this._airRaf = requestAnimationFrame(step);
    },
    airFrame(f, dt) {
        if (f.wait > 0) { this.iceWait(f, dt); return; }                // пищеблок: лёд трещит
        if (f.key === 'block') this.iceTrail(f, dt);
        const F = this.FLY, px = f.x, py = f.y;
        if (f.to === 'hand') {
            const k = 1 - Math.exp(-dt * 34), z = 1 - Math.exp(-dt * 16);
            f.x += (f.hand.x - f.x) * k;
            f.y += (f.hand.y - f.y) * k;
            f.s += (f.hand.s - f.s) * z;
            f.vx += ((f.x - px) / dt - f.vx) * 0.5;
            f.vy += ((f.y - py) / dt - f.vy) * 0.5;
        } else {
            f.t += dt;
            const u = Math.min(1, f.t / f.T), T = f.T, a = f.a, b = this.airGoal(f);
            const u2 = u * u, u3 = u2 * u, fall = f.to === 'board' ? F.fallBoard : f.key === 'block' ? F.fallIce : F.fallHome;
            const h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2;
            f.x = a.x * h0 + a.vx * T * h1 + b.x * h2;
            f.y = a.y * h0 + a.vy * T * h1 + b.y * h2 + fall * T * h3;
            f.s = a.s + (b.s - a.s) * h2;
            const d0 = (6 * u2 - 6 * u) / T, d1 = 3 * u2 - 4 * u + 1, d3 = 3 * u2 - 2 * u;
            f.vx = (a.x - b.x) * d0 + a.vx * d1;
            f.vy = (a.y - b.y) * d0 + a.vy * d1 + fall * d3;
            if (u >= 1) { this.airLand(f); return; }
        }
        // Клонится по ходу, к посадке выпрямляется.
        const lean = Math.max(-F.tilt, Math.min(F.tilt, f.vx * 0.02));
        f.r += (lean - f.r) * (1 - Math.exp(-dt * 14));
        this.airPose(f);
    },
    airLand(f) {
        if (f.wait > 0) this.iceGo(f, true);
        this._air.delete(f.key);
        f.node.remove();
        if (f.to === 'board') {
            const g = f.entry.el;
            g.style.visibility = '';
            g.classList.add('kt-land');
            setTimeout(() => g.classList.remove('kt-land'), 500);
            if (this.phase === 'fridge') this.boardPuff(this.slotAt(f.entry));
            if (f.key === 'block' && !this._airQuiet) this.iceThud(this.slotAt(f.entry));
            else if (typeof Haptics !== 'undefined') Haptics.impact('light');
        } else if (f.src && f.src.isConnected && f.src.dataset.where === 'lifted') this.unfrost(f.src, f.key);
        if (this._goWait && !this._air.size) { this._goWait = false; this.goToChop(); }
    },
    // Всех, кто в воздухе, — сразу на место: этап меняют из-под полёта.
    landAll() {
        this._goWait = false;
        if (this.drag && (this.drag.air || this.drag.kind === 'unstick')) this.drag = null;
        this._airQuiet = true;             // без хруста и осколков: этап уже другой
        Array.from(this._air.values()).forEach(f => { if (f.to === 'hand') f.to = f.entry ? 'board' : 'home'; this.airLand(f); });
        this._airQuiet = false;
        if (typeof KitchenIceFx !== 'undefined') KitchenIceFx.hush();   // что летит — долетит, нового не сыпать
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
        this.drag = { kind: 'go', in: true, pid: this._pid };
        if (typeof Haptics !== 'undefined') Haptics.tick();
    },
    goMove(d, e) {
        const p = this.toStage(e), g = KITCHEN_ART.FG.go;
        d.in = Math.hypot(p.x - g.x, p.y - g.y) < 60;
        this.el('kt-go').classList.toggle('down', d.in);
    },
    goUp(d) {
        if (!d.in || !this._goOn) { this.el('kt-go').classList.remove('down'); return; }
        if (typeof Haptics !== 'undefined') Haptics.impact('medium');
        // Кто-то ещё в воздухе — доска уедет, когда он сядет (доли секунды);
        // кнопка до тех пор нажата.
        if (this._air.size) { this._goWait = true; return; }
        this.goToChop();
    }
});
