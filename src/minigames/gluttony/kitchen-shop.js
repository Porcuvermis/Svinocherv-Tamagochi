// ============ МАГАЗИН КУХНИ: ТЕЛЕФОН С ПРИЛОЖЕНИЕМ ДОСТАВКИ ============
// Вход — телефон, который выглядывает из нижнего правого угла общего вида
// (рисунок — KitchenShopArt.corner, место — KITCHEN_ART.FG.phone). Тап поднимает
// его к лицу, и в нём открыто приложение заказов (docs/plan/20-gluttony-kitchen.md,
// раздел 7).
//
// ---------- ПОЧЕМУ ТЕЛЕФОН, А НЕ ЭКРАН МАГАЗИНА ----------
// Интерфейс кухни диегетический: игрок пользуется предметами, а не меню.
// Список товаров — единственное место, где предмет придумать не из чего:
// «полка с товаром» в жилой кухне не стоит. Телефон эту дыру закрывает
// целиком — приложение доставки и ЕСТЬ список товаров, который игрок умеет
// читать до всякого обучения (ловушка №83: предмет, который игрок уже
// знает, объясняет экран лучше любой раскладки).
//
// ---------- ЕДИНСТВЕННЫЕ БУКВЫ В ИГРЕ ----------
// Инвариант 9 запрещает слова на игровых экранах. Логотип приложения —
// объявленное исключение, и оно ровно одно: логотип это КАРТИНКА, вся шутка
// в том, что его узнают с полувзгляда, а перевода он не требует ни на один
// язык. Исключение прописано в tools/test-no-words.js поимённо, чтобы
// проверка осталась настоящей: любые другие буквы здесь по-прежнему валят
// прогон.
//
// ---------- ДВЕ ВКЛАДКИ, ДВЕ ВАЛЮТЫ ----------
//   🍳 утварь   — жетон кухни. Покупается раз и навсегда, двигает числа
//                 готовки (ECONOMY.minigames.gluttony.upgrades).
//   🥕 продукты — золото. Кончается каждой готовкой (KITCHEN.shop.food).
//
// Валюта у вкладки одна, и в шапке висит ровно она: два ценника разных
// валют в одном столбце читаются как одно число, написанное дважды
// (ловушка №82). Заодно шапка объясняет вкладку без подписи.
//
// ---------- ПОКУПАЕТ НЕ ЭКРАН ----------
// Проверка цены и списание — Backend.buyKitchenFood() и Backend.buyUpgrade().
// Здесь только показ (инвариант 2).
//
// ---------- ТЕЛЕФОН ОДИН ----------
// Большой телефон стартует ровно с места, поворота и размера того, что лежал
// в углу, и туда же ложится (home). Поэтому маленький гаснет мгновенно, а не
// плавно: в этом кадре на его месте уже стоит большой.
//
// ---------- КУДА ДЕВАЕТСЯ КУПЛЕННОЕ ----------
// Товар прыгает с плитки в короб курьера внизу экрана, и тот увозит его к
// холодильнику (утварь — к дому). Так видно и что покупка прошла, и где её
// искать. Выдача при этом мгновенная: дорога — только показ, поездка
// ничего не задерживает, следующий тап её не ждёт (инвариант 2).

const KitchenShop = {

    host: null,
    root: null,
    phoneEl: null,
    tabsEl: null,
    listEl: null,
    walletEl: null,
    roadEl: null,
    trackEl: null,
    closeTimer: null,
    warmTimer: null,
    parkTimer: null,
    // Курьер, который стоит у магазина и ждёт заказа.
    parked: null,
    // Что сейчас стоит в разметке (build).
    built: null,
    goalTab: null,

    // Какая вкладка открыта. Утварь первой: игрок заходит в магазин с
    // вопросом «во что вложиться», продукты докупает попутно.
    tab: 'gear',
    open: false,

    // Семечко картинки товара постоянное: продукты рисуются с шумом, и без
    // фиксированного семечка карточка перерисовывалась бы другой морковкой
    // при каждой покупке.
    SEED: 7,

    // Время подъёма и укладки телефона, мс (css: --bf-up, --bf-down).
    UP_MS: 460,
    DOWN_MS: 320,
    // Прыжок товара с плитки в короб и дорога курьера до кухни.
    HOP_MS: 480,
    RIDE_MS: 900,

    // Картинки товаров, уменьшенные для прыжка в короб (thumb).
    thumbs: {},

    init(host) {
        this.host = host;
        this.root = document.getElementById('kt-shop');
        if (!this.root) return;
        const el = id => document.getElementById(id);
        this.phoneEl = el('kt-shop-phone');
        this.tabsEl = el('bf-tabs');
        this.listEl = el('bf-list');
        this.walletEl = el('bf-wallet');
        this.roadEl = el('bf-road');

        this.paint();
        el('bf-system').innerHTML = KitchenShopArt.system();
        this.trackEl = document.createElement('div');
        this.trackEl.className = 'bf-track';
        this.listEl.appendChild(this.trackEl);
        this.roadEl.innerHTML = `<span class="bf-store">${KitchenShopArt.store()}</span>
            <span class="bf-way" id="bf-way"></span><span class="bf-goal" id="bf-goal"></span>`;

        // Закрывается тапом МИМО телефона или полоской «домой». Своего
        // крестика у приложения нет намеренно: крестик в окне уже есть, он
        // закрывает всю мини-игру, и второй рядом читался бы тем же самым.
        this.root.addEventListener('pointerdown', (e) => {
            const home = e.target.closest && e.target.closest('#bf-home');
            if (!home && this.phoneEl.contains(e.target)) return;
            e.stopPropagation();
            this.close();
        });
        this.bindSwipe();
    },

    // Цвета приложения — в css переменными прямо из палитры: два списка
    // одних и тех же цветов однажды разъехались бы.
    paint() {
        const A = PALETTE.kitchenApp, set = (k, v) => this.root.style.setProperty(k, v);
        Object.keys(A).forEach(k => { if (typeof A[k] === 'string') set('--bf-' + k, A[k]); });
        set('--bf-frame-hi', A.frame.hi); set('--bf-frame', A.frame[500]); set('--bf-frame-lo', A.frame.lo);
        set('--bf-up', this.UP_MS + 'ms'); set('--bf-down', this.DOWN_MS + 'ms');
    },

    cats() { return (KITCHEN.shop && KITCHEN.shop.categories) || []; },

    cat(key) { return this.cats().find(c => c.key === (key || this.tab)) || this.cats()[0]; },

    gearConf() {
        return (ECONOMY.minigames.gluttony && ECONOMY.minigames.gluttony.upgrades) || { order: [] };
    },

    // ================= ОТКРЫТИЕ И ЗАКРЫТИЕ =================
    show() {
        if (!this.root || this.open) return;
        this.open = true;
        clearTimeout(this.closeTimer);
        clearTimeout(this.warmTimer);
        // Открывается вкладка, где ещё есть что купить: выкупленная утварь
        // не должна встречать игрока пустой полкой.
        if (!this.rows(this.tab).length) {
            const other = this.cats().find(c => this.rows(c.key).length);
            if (other) this.tab = other.key;
        }
        this.clock();
        this.render();
        // Большой телефон встаёт на место маленького и только через два кадра
        // трогается: первый кадр с картинками тяжёлый, и пущенные до него часы
        // съели бы начало подъёма (docs/traps.md, п. 158).
        this.home();
        this.root.classList.remove('down');
        this.root.classList.add('held');
        if (this.host) { this.host.showPhone(false); this.host.hintOff(); }
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (this.open) this.root.classList.add('on');
        }));
        if (typeof Haptics !== 'undefined') Haptics.impact('light');
    },

    // now — без укладки в угол: закрывается вся мини-игра.
    close(now) {
        if (!this.root || (!this.open && !now)) return;
        this.open = false;
        clearTimeout(this.closeTimer);
        clearTimeout(this.warmTimer);
        this.root.classList.remove('on');
        const laid = () => {
            if (!this.root.classList.contains('held')) return;
            this.root.classList.remove('held', 'down');
            this.clearRoad();
            if (this.host && this.host.phase === 'overview') this.host.showPhone(true);
        };
        if (now) { laid(); return; }
        this.root.classList.add('down');
        this.closeTimer = setTimeout(laid, this.DOWN_MS + 20);
        // Купленная утварь меняет числа ЭТОЙ готовки: нож, оплаченный
        // секунду назад, обязан резать быстрее уже сейчас.
        if (this.host) { this.host.applyGear(); this.host.touched(); }
    },

    // Место телефона в углу — сдвигом, размером и поворотом большого.
    // Считается от настоящих рамок, а не числами: холст кухни и окно магазина
    // кадрируются по-разному.
    home() {
        const svg = this.host && this.host.svgEl;
        if (!svg) return;
        const P = KITCHEN_ART.FG.phone, box = this.root.getBoundingClientRect();
        const k = box.width / (this.root.offsetWidth || 1) || 1;
        const c = SvgSpace.toClient(svg, P.x, P.y), el = this.phoneEl;
        const dx = (c.x - box.left) / k - (el.offsetLeft + el.offsetWidth / 2);
        const dy = (c.y - box.top) / k - (el.offsetTop + el.offsetHeight / 2);
        const s = KitchenShopArt.CORNER.w * SvgSpace.unit(svg) / (el.offsetWidth || 1);
        el.style.setProperty('--home',
            `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${P.rot}deg) scale(${s.toFixed(4)})`);
    },

    clock() {
        const d = new Date(GameTime.now()), two = n => String(n).padStart(2, '0');
        document.getElementById('bf-clock').textContent = d.getHours() + ':' + two(d.getMinutes());
    },

    // ---------- КАРТИНКИ ЗАРАНЕЕ ----------
    // Холодильник и бутыли для витрины больше никому не нужны и рисуются
    // здесь впервые — на телефоне это сотни миллисекунд, и пришлись бы они
    // ровно на подъём. Рисуем по одной, пока игрок оглядывает кухню; не
    // успели — дорисует render().
    warm() {
        clearTimeout(this.warmTimer);
        if (!this.root) return;
        const jobs = [];
        this.cats().forEach(c => this.rows(c.key).forEach(k => jobs.push(() => this.art(c.key, k))));
        jobs.push(() => this.build());
        const step = () => {
            if (this.open || !this.host || this.host.phase !== 'overview') return;
            if (typeof KitchenRoomLayer !== 'undefined' && KitchenRoomLayer.moving) { this.warmTimer = setTimeout(step, 300); return; }
            jobs.shift()();
            if (jobs.length) this.warmTimer = setTimeout(step, 90);
        };
        this.warmTimer = setTimeout(step, 1600);
    },

    art(tab, key) {
        return tab === 'gear' ? KITCHEN_ART.shopGearArt(key, this.onSale(key)) : KITCHEN_ART.shopFoodArt(key, this.SEED);
    },

    // Ступень, которая сейчас продаётся. У ножа и кастрюли каждая — своя
    // вещь: куплена одна — на её место встаёт следующая.
    SETS: ['knife', 'pot'],
    onSale(key) { return GameState.upgradeLevel(Backend.upgradeKey('gluttony', key)) + 1; },
    // Что стоит на полках: по этой подписи build() решает, пересобирать ли.
    sign() { return JSON.stringify(this.cats().map(c => this.rows(c.key)).concat(this.SETS.map(k => this.onSale(k)))); },

    // ================= СОДЕРЖИМОЕ =================
    // Что лежит на вкладке. Утварь, выкачанная до потолка, с полки уходит —
    // как и купленный предмет в лавке гнева: смотреть на то, что уже своё,
    // незачем.
    rows(key) {
        if ((key || this.tab) === 'gear') {
            const conf = this.gearConf();
            return (conf.order || []).filter(k => {
                const branch = conf[k];
                if (!branch || !branch.levels) return false;
                if (!Backend.isUnlocked(branch.unlock)) return false;
                return GameState.upgradeLevel(Backend.upgradeKey('gluttony', k)) < branch.levels.length;
            });
        }
        return ((KITCHEN.shop && KITCHEN.shop.food) || []).map(g => g.key);
    },

    // Обе страницы стоят в разметке рядом, вкладка их сдвигает. Собираются
    // они один раз, покупка меняет в них только числа (sync): пересобранная
    // карточка грузила бы картинку заново и моргала под пальцем.
    build() {
        const sig = this.sign();
        if (this.built === sig) return;
        this.built = sig;
        this.trackEl.innerHTML = this.cats().map(c => {
            const rows = this.rows(c.key);
            const html = rows.map(k => this.cardHtml(c.key, k)).join('');
            return `<div class="bf-page bf-page-${c.key}" data-tab="${c.key}">${html
                || `<div class="bf-empty">${KitchenShopArt.empty()}</div>`}</div>`;
        }).join('');
        this.tabsEl.innerHTML = '<i class="bf-pill"></i>' + this.cats().map(c => `
            <button type="button" class="bf-tab" data-tab="${c.key}">${KitchenShopArt.tab(c.key)}</button>`).join('');
        this.trackEl.querySelectorAll('.bf-card').forEach(card => {
            card.onclick = (e) => { e.stopPropagation(); this.buy(card.dataset.key); };
        });
        this.tabsEl.querySelectorAll('.bf-tab').forEach(btn => {
            btn.onclick = (e) => { e.stopPropagation(); this.go(btn.dataset.tab); };
        });
        this.thumbs = {};
        this.trackEl.querySelectorAll('.bf-card').forEach(card => this.thumb(card));
    },

    // Картинка — САМ предмет кухни, тем же рисунком, каким он живёт в кадре
    // (ловушка №83).
    //
    // Утварь: что станет («12 → 11», перед числом — чего именно столько) и
    // деления ступеней. Продукт: сколько уже лежит и каков потолок — покупка
    // в полный холодильник была бы отданным золотом за ничто, и узнать об
    // этом было бы неоткуда.
    cardHtml(tab, key) {
        const liquid = tab === 'food' && KITCHEN.liquids[key];
        const tint = PALETTE.kitchenApp.tints[key] || PALETTE.kitchenApp.tile;
        const info = tab === 'gear'
            ? `<span class="bf-step">${KitchenShopArt.unit(key)}<b class="now"></b><i>→</i><b class="next"></b></span>
               <span class="bf-pips">${this.pips(key)}</span>`
            : `<span class="bf-have">${KitchenShopArt.fridge()}<b></b><i></i></span>
               <span class="bf-bar"><u></u></span>`;
        return `
        <button type="button" class="bf-card ${tab === 'gear' ? 'is-gear' : liquid ? 'is-liquid' : 'is-cut'}"
                data-key="${key}" style="--t:${tint}">
            <span class="bf-pic">${this.art(tab, key)}</span>
            <span class="bf-body">${info}
                <span class="bf-buy"><b></b>${KitchenShopArt.check()}</span></span>
        </button>`;
    },

    // Деления ступеней. Сколько залито, столько куплено, и видно, где потолок.
    pips(key) {
        return '<i></i>'.repeat((this.gearConf()[key].levels || []).length);
    },

    render() {
        if (!this.root) return;
        this.build();
        this.place(false);
        this.sync();
    },

    // Числа и доступность на уже стоящих карточках.
    sync() {
        this.renderWallet();
        const conf = this.gearConf(), cap = Backend.pantryCap();
        this.trackEl.querySelectorAll('.bf-card').forEach(card => {
            if (card.classList.contains('leave')) return;
            const key = card.dataset.key, q = sel => card.querySelector(sel);
            const gear = card.classList.contains('is-gear');
            const cur = this.cat(gear ? 'gear' : 'food').currency;
            let price = 0, full = false;
            if (gear) {
                const level = GameState.upgradeLevel(Backend.upgradeKey('gluttony', key));
                const next = conf[key].levels[level];
                if (!next) return;
                price = next.price[cur] || 0;
                this.put(q('.bf-step .now'), Backend.upgradeValue('gluttony', key));
                this.put(q('.bf-step .next'), next.bonus);
                card.querySelectorAll('.bf-pips i').forEach((p, i) => {
                    p.className = i < level ? 'on' : i === level ? 'next' : '';
                });
            } else {
                const have = Backend.pantryCount(key);
                price = KITCHEN.shop.food.find(g => g.key === key).price;
                full = have >= cap;
                this.put(q('.bf-have b'), have);
                this.put(q('.bf-have i'), cap);
                q('.bf-bar u').style.transform = `scaleX(${Math.min(1, have / cap).toFixed(3)})`;
            }
            card.classList.toggle('full', full);
            card.classList.toggle('poor', full || GameState.currency(cur) < price);
            this.put(q('.bf-buy b'), price);
        });
    },

    put(node, v) { if (node && node.textContent !== String(v)) node.textContent = v; },

    // Кошелёк показывает валюту ОТКРЫТОЙ вкладки, и только её. data-cur на
    // всём чипе: по этой метке WalletFx находит счётчик сам, поэтому трата
    // улетает из него без единой строки здесь (src/core/wallet-fx.js).
    renderWallet() {
        const cur = this.cat().currency;
        if (this.walletEl.dataset.cur !== cur || !this.walletEl.firstChild) {
            this.walletEl.dataset.cur = cur;
            this.walletEl.innerHTML = `${currencyMark(cur)}<b></b>`;
        }
        this.put(this.walletEl.querySelector('b:last-child'), GameState.currency(cur));
    },

    // ================= ВКЛАДКИ =================
    index() { return Math.max(0, this.cats().findIndex(c => c.key === this.tab)); },

    // Страницы и метка вкладки на место; ride — съехать, а не прыгнуть.
    place(ride) {
        const i = this.index();
        this.listEl.classList.toggle('ride', !!ride);
        this.tabsEl.classList.toggle('ride', !!ride);
        this.trackEl.style.transform = `translate3d(${-100 * i}%, 0, 0)`;
        this.tabsEl.style.setProperty('--i', i);
        this.trackEl.querySelectorAll('.bf-page').forEach(p => p.classList.toggle('on', p.dataset.tab === this.tab));
        this.tabsEl.querySelectorAll('.bf-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === this.tab));
        if (this.goalTab !== this.tab) {
            this.goalTab = this.tab;
            document.getElementById('bf-goal').innerHTML = KitchenShopArt.goal(this.tab);
        }
        if (this.open && !this.parked) this.park();
    },

    go(tab) {
        const other = tab !== this.tab;
        this.tab = tab;
        this.place(true);
        this.renderWallet();
        if (other && typeof Haptics !== 'undefined') Haptics.tick();
    },

    // Страницу можно и смахнуть: она едет за пальцем, на краю упирается.
    // Захват пальца — только когда движение уже стало горизонтальным: взятый
    // сразу, он забрал бы у карточки её нажатие.
    bindSwipe() {
        let s = null;
        const list = this.listEl;
        list.addEventListener('pointerdown', (e) => {
            s = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, on: false,
                  k: list.getBoundingClientRect().width / (list.offsetWidth || 1) || 1 };
        });
        list.addEventListener('pointermove', (e) => {
            if (!s || e.pointerId !== s.id) return;
            const dx = (e.clientX - s.x) / s.k, dy = (e.clientY - s.y) / s.k;
            if (!s.on) {
                if (Math.abs(dy) > 12) { s = null; return; }
                if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
                s.on = true;
                list.classList.remove('ride');
                this.trackEl.querySelectorAll('.bf-page').forEach(p => p.classList.add('seen'));
                try { list.setPointerCapture(e.pointerId); } catch (_) { /* палец уже ушёл */ }
            }
            const i = this.index(), edge = (dx > 0 && i === 0) || (dx < 0 && i === this.cats().length - 1);
            s.dx = edge ? dx * 0.25 : dx;
            this.trackEl.style.transform = `translate3d(${(-i * list.offsetWidth + s.dx).toFixed(1)}px, 0, 0)`;
        });
        const done = (e) => {
            if (!s || e.pointerId !== s.id) return;
            const was = s; s = null;
            if (!was.on) return;
            this.trackEl.querySelectorAll('.bf-page').forEach(p => p.classList.remove('seen'));
            const fast = Math.abs(was.dx) / Math.max(1, e.timeStamp - was.at) > 0.35;
            const far = Math.abs(was.dx) > list.offsetWidth * 0.3;
            const next = this.cats()[this.index() + (was.dx < 0 ? 1 : -1)];
            this.go(e.type === 'pointerup' && next && (fast || far) ? next.key : this.tab);
        };
        list.addEventListener('pointerup', done);
        list.addEventListener('pointercancel', done);
    },

    // ================= ПОКУПКА =================
    buy(key) {
        const gear = this.tab === 'gear';
        const card = this.cardOf(key);
        if (card && card.classList.contains('leave')) return;
        const answer = gear ? Backend.buyUpgrade(key, 'gluttony') : Backend.buyKitchenFood(key);

        if (answer.ok) {
            if (typeof Haptics !== 'undefined') Haptics.notify('success');
            this.sync();
            this.celebrate(card);
            this.hop(card);
            if (gear && !this.rows('gear').includes(key)) this.leave(card);
            else if (this.SETS.includes(key)) this.restock(card);
            return;
        }
        // ---------- ОТКАЗ БЕЗ СЛОВ ----------
        // Не хватило денег — вздрагивает кошелёк: ответ рисуется ТАМ, ГДЕ
        // ЛЕЖИТ НЕДОСТАЮЩЕЕ (ловушка №91). Кладовая полна — вздрагивает
        // счётчик остатка на самой карточке и холодильник, куда не влезло:
        // недостающее там не деньги, а место. Молчания нет ни в одном из
        // двух случаев.
        if (answer.error === 'full') this.flashCard(key);
        else this.flashWallet();
        this.once(card && card.querySelector('.bf-buy'), 'no', 460);
        if (typeof Haptics !== 'undefined') Haptics.notify('error', true);
    },

    cardOf(key) { return this.listEl.querySelector(`.bf-card[data-key="${key}"]`); },

    // Класс-вспышка: играет один раз и с начала, сколько ни нажимай.
    once(node, cls, ms) {
        if (!node) return;
        node.classList.remove(cls);
        void node.offsetWidth;
        node.classList.add(cls);
        const timers = node._bf || (node._bf = {});
        clearTimeout(timers[cls]);
        timers[cls] = setTimeout(() => node.classList.remove(cls), ms);
    },

    // Цена на миг сменяется галочкой, число подпрыгивает, на плитке вырастает
    // следующий такой же товар.
    celebrate(card) { this.once(card, 'got', 720); },

    // Куплена вещь из набора — на её место встаёт следующая. Меняется одна картинка,
    // и сразу: прошлая уже улетела в короб копией (hop), а новая выезжает
    // общим bf-restock.
    restock(card) {
        card.querySelector('.bf-pic').innerHTML = this.art('gear', card.dataset.key);
        this.thumb(card);
        this.built = this.sign();
    },

    // Выкупленная до потолка утварь уходит с полки, соседи съезжаются на её
    // место (приём FLIP). Мгновенная пропажа строки читалась бы сбоем.
    leave(card) {
        card.classList.add('leave');
        setTimeout(() => {
            const page = card.parentNode;
            if (!page) return;
            const rest = [...page.querySelectorAll('.bf-card')].filter(c => c !== card);
            const was = rest.map(c => c.offsetTop);
            if (!rest.length) { this.render(); return; }
            card.remove();
            this.built = this.sign();
            rest.forEach((c, i) => {
                const dy = was[i] - c.offsetTop;
                if (dy) c.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }],
                                  { duration: 380, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' });
            });
        }, 640);
    },

    // ---------- ТОВАР → КОРОБ → КУХНЯ ----------
    // Копия для прыжка — маленький холст, а не клон svg: картинка в клоне
    // грузится заново, и первые кадры прыжка были бы пустыми.
    thumb(card) {
        const svg = card.querySelector('.bf-pic svg'), im = svg && svg.querySelector('image');
        if (!im) return;
        const key = card.dataset.key, vb = svg.viewBox.baseVal, img = new Image();
        const at = a => parseFloat(im.getAttribute(a)) || 0;
        img.onload = () => {
            const K = 150 / Math.max(vb.width, vb.height), c = document.createElement('canvas');
            c.width = Math.round(vb.width * K); c.height = Math.round(vb.height * K);
            const g = c.getContext('2d');
            g.setTransform(K, 0, 0, K, -vb.x * K, -vb.y * K);
            // Повороты и масштабы групп — от svg к картинке.
            const chain = [];
            for (let n = im.parentNode; n && n !== svg; n = n.parentNode) {
                const m = n.transform && n.transform.baseVal.consolidate();
                if (m) chain.unshift(m.matrix);
            }
            chain.forEach(m => g.transform(m.a, m.b, m.c, m.d, m.e, m.f));
            g.drawImage(img, at('x'), at('y'), at('width'), at('height'));
            this.thumbs[key] = c;
        };
        img.src = im.getAttribute('href');
    },

    // Рамка узла в единицах экрана телефона (холст игры масштабирован).
    boxOf(node) {
        const screen = document.getElementById('bf-screen');
        const o = screen.getBoundingClientRect(), b = node.getBoundingClientRect();
        const k = o.width / (screen.offsetWidth || 1) || 1;
        return { x: (b.left - o.left) / k, y: (b.top - o.top) / k, w: b.width / k, h: b.height / k };
    },

    hop(card) {
        const src = card && this.thumbs[card.dataset.key];
        if (!src || !card.animate) { this.ride(); return; }
        const a = this.boxOf(card.querySelector('.bf-pic')), way = this.boxOf(document.getElementById('bf-way'));
        const k = Math.min(a.w / src.width, a.h / src.height);
        const w = src.width * k, h = src.height * k;
        const c = document.createElement('canvas');
        c.width = src.width; c.height = src.height;
        c.getContext('2d').drawImage(src, 0, 0);
        const out = document.createElement('span');
        out.className = 'bf-hop';
        out.style.cssText = `left:${(a.x + a.w / 2 - w / 2).toFixed(1)}px;top:${(a.y + a.h / 2 - h / 2).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`;
        out.appendChild(c);
        document.getElementById('bf-screen').appendChild(out);
        // Короб стоящего курьера: левый край дороги (.bf-courier).
        const dx = way.x + 8 - (a.x + a.w / 2), dy = way.y + way.h - 31 - (a.y + a.h / 2);
        const small = 20 / Math.max(w, h);
        const t = { duration: this.HOP_MS, fill: 'forwards' };
        // Дуга: вбок ровно, вверх-вниз с подскоком — два узла, две кривые.
        out.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx.toFixed(1)}px)` }],
                    Object.assign({ easing: 'cubic-bezier(0.4, 0, 0.7, 1)' }, t));
        const up = Math.min(46, 18 + a.h * 0.25);
        const hop = c.animate([
            { transform: 'translateY(0) scale(1)', easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' },
            { transform: `translateY(${-up}px) scale(${(0.62 + small * 0.38).toFixed(3)}) rotate(-8deg)`, offset: 0.36, easing: 'cubic-bezier(0.45, 0, 0.8, 0.7)' },
            { transform: `translateY(${dy.toFixed(1)}px) scale(${small.toFixed(3)}) rotate(10deg)` }], t);
        hop.onfinish = () => { out.remove(); this.ride(); };
    },

    // Курьер у магазина. Уехал один — выкатывается следующий: пять тапов
    // подряд дают колонну из пяти мопедов, и ни одна покупка не ждёт другую.
    park(now) {
        const way = document.getElementById('bf-way');
        const c = document.createElement('span');
        c.className = 'bf-courier';
        c.innerHTML = KitchenShopArt.courier();
        way.appendChild(c);
        this.parked = c;
        if (!now && c.animate) c.animate([{ transform: 'translateX(-26px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
                                         { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.4, 1)' });
    },

    ride() {
        if (!this.open) return;
        clearTimeout(this.parkTimer);
        if (!this.parked) this.park(true);
        const c = this.parked;
        this.parked = null;
        this.parkTimer = setTimeout(() => { if (this.open && !this.parked) this.park(); }, 260);
        if (typeof Haptics !== 'undefined') Haptics.impact('light');
        const way = document.getElementById('bf-way');
        const run = way.offsetWidth - c.offsetWidth + 14;
        // Присел под коробом, встал на дыбы, доехал и растворился у двери.
        const go = c.animate([
            { transform: 'none', easing: 'ease-out' },
            { transform: 'translate(-2px, 2px) scale(1.04, 0.9)', offset: 0.09, easing: 'ease-in-out' },
            { transform: 'translate(-5px, 0) rotate(-13deg)', offset: 0.22, easing: 'cubic-bezier(0.5, 0, 0.6, 1)' },
            { transform: `translate(${(run * 0.72).toFixed(1)}px, 0) rotate(-3deg)`, opacity: 1, offset: 0.72, easing: 'cubic-bezier(0.3, 0.4, 0.4, 1)' },
            { transform: `translate(${(run * 0.94).toFixed(1)}px, 0) rotate(3deg)`, opacity: 1, offset: 0.9 },
            { transform: `translate(${run}px, 0) scale(0.7)`, opacity: 0 }
        ], { duration: this.RIDE_MS, fill: 'forwards' });
        go.onfinish = () => {
            c.remove();
            this.once(document.getElementById('bf-goal'), 'in', 420);
        };
    },

    clearRoad() {
        clearTimeout(this.parkTimer);
        this.parked = null;
        const way = document.getElementById('bf-way');
        if (way) way.innerHTML = '';
        document.querySelectorAll('#bf-screen .bf-hop').forEach(n => n.remove());
    },

    flashWallet() {
        this.once(this.walletEl, 'lack', 900);
    },

    flashCard(key) {
        const have = this.cardOf(key) && this.cardOf(key).querySelector('.bf-have');
        if (!have) { this.flashWallet(); return; }   // запасной адресат, ловушка №99
        this.once(have, 'lack', 900);
        this.once(document.getElementById('bf-goal'), 'lack', 500);
    }
};

if (typeof window !== 'undefined') window.KitchenShop = KitchenShop;
