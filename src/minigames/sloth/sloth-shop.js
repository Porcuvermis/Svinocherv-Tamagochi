// ================= МАГАЗИН ЛЕНИ: САДОВАЯ ЛАВКА =================
// Всё покупаемое в саду — за кнопкой с корзиной внизу экрана. Две
// вкладки-вывески под тентом:
//
//   инструменты — ступени лейки, граблей, лопаты и возврата семян.
//                 Платятся ЖЕТОНОМ ЛЕНИ.
//   семена      — семечка открытого вида за СЕНО, новый вид за ЖЕТОН.
//
// ---------- ЧТО БЫЛО ДО И ПОЧЕМУ ПОМЕНЯЛОСЬ ----------
// Сначала покупки висели прямо на предметах: ценник над инструментом на
// полке, цена в пустой ячейке мешка. Диегетично и без единого меню — но
// РАЗБРОСАНО: чтобы узнать, что вообще можно купить, игроку приходилось
// обойти полку, открыть мешок и посмотреть на завалы. Потом цены собрались
// в один экран — белые карточки в деревянной шапке: механика заработала,
// но рядом с садом, где у каждой вещи объём, свет и жест, экран читался
// таблицей настроек.
//
// Теперь это лавка (рисунок — garden-shop-art.js): вещи стоят на полках,
// под каждой на бечёвке бирка с ценой, прокачка инструмента — мелом на
// табличке, кошелёк — на прилавке. Покупка отвечает самой вещью: она
// подпрыгивает, вокруг разлетаются искры, на табличке загорается новая
// точка; у закрытого вида отскакивает замок и пакет наливается цветом.
//
// ---------- ВАЛЮТА У ВКЛАДКИ ОДНА ----------
// Кроме вкладки семян, где их честно две: сено на расход, жетон на доступ
// (docs/plan/19-sloth-garden.md, раздел 4а). Поэтому значок валюты стоит НА
// КАЖДОЙ бирке, а не один на всю вкладку, — иначе два разных ценника в
// одном ряду читались бы как одно число (docs/traps.md, п. 82).
//
// ---------- ПОКУПАЕТ НЕ ЭКРАН ----------
// Проверка цены и списание — Backend.buyGardenTool(), buyGardenSeed() и
// unlockGardenSpecies(). Здесь только показ (инвариант 2).

const SlothShop = {

    host: null,
    root: null,
    panelEl: null,
    tabsEl: null,
    listEl: null,
    walletEl: null,
    lackTimer: null,
    busy: false,

    // Инструменты первыми: игрок заходит в магазин с вопросом «во что
    // вложиться», семена докупает попутно.
    tab: 'tools',
    open: false,

    // Какая лестница у какого предмета. Возврат семян — единственная, у
    // которой нет своего инструмента; по смыслу она про семена, и значком
    // ей служит мешок.
    TOOLS: [
        { key: 'can',   art: 'can' },
        { key: 'rake',  art: 'rake' },
        { key: 'spade', art: 'spade' },
        { key: 'seed',  art: 'sack' }
    ],

    // Как вещь стоит на полке: сдвиг и масштаб рисунка инструмента, чтобы
    // низ лёг на доску (у каждого рисунка свой ноль: рамки замерены
    // getBBox — лейка -41.6…30 × -26…26, грабли -26…26 × -39…34, лопата
    // -26…26 × -46…36.5, мешок -30…30 × -34…34), и наклон — длинные
    // прислонены к стенке. Рамка вещи — viewBox "-40 -104 80 106", низ = 0.
    POSE: {
        can:   'translate(5 -33) scale(1.26)',
        rake:  'translate(-4 -1) rotate(-13) translate(0 -43) scale(1.28)',
        spade: 'translate(-4 -1) rotate(-13) translate(0 -47.5) scale(1.3)',
        sack:  'translate(0 -42) scale(1.24)'
    },

    init(host) {
        this.host = host;
        this.root = document.getElementById('gd-shop');
        if (!this.root) return;
        this.panelEl = document.getElementById('gd-shop-panel');
        this.tabsEl = document.getElementById('gs-tabs');
        this.listEl = document.getElementById('gs-list');
        this.walletEl = document.getElementById('gs-wallet');

        // Закрывается тапом МИМО прилавка — тем же движением, каким в саду
        // закрывается мешок. Своего крестика нет: крестик в окне уже есть и
        // закрывает всю мини-игру, второй рядом читался бы тем же самым.
        this.root.addEventListener('pointerdown', (e) => {
            if (this.panelEl && this.panelEl.contains(e.target)) return;
            e.stopPropagation();
            this.close();
        });
    },

    // Неподвижная лавка рисуется один раз: палитра не меняется, а
    // градиенты живут в #gd-defs сада, которого до первого открытия нет.
    paintStall() {
        if (this.painted) return;
        const A = GARDEN_ART;
        const stall = document.getElementById('gs-stall');
        const awn = document.getElementById('gs-awning');
        if (stall) stall.innerHTML = A.shopStall();
        if (awn) awn.innerHTML = A.shopAwning();
        if (this.listEl) this.listEl.style.backgroundImage = A.shopShelfBg(A.SHOP.W - 2 * A.SHOP.post);
        // Пылинки в луче из-под тента: шесть точек, css гоняет их медленно
        // вверх-вбок. Дёшево, а лавка дышит.
        if (this.panelEl && !this.panelEl.querySelector('.gs-motes')) {
            const m = document.createElement('div');
            m.className = 'gs-motes';
            m.innerHTML = [[40, 150, 0], [86, 210, -2.1], [62, 300, -4.3], [128, 180, -1.2], [150, 260, -3.4], [30, 380, -5.6]]
                .map(([x, y, d]) => `<i style="left:${x}px;top:${y}px;animation-delay:${d}s"></i>`).join('');
            this.panelEl.insertBefore(m, this.listEl);
        }
        this.painted = true;
    },

    // ================= ОТКРЫТИЕ И ЗАКРЫТИЕ =================
    show() {
        if (!this.root) return;
        this.paintStall();
        this.open = true;
        this.busy = false;
        // Открывается вкладка, где ещё есть что купить: выкупленные
        // инструменты не должны встречать игрока пустой полкой.
        if (!this.rows(this.tab).length) {
            const other = ['tools', 'seeds'].find(t => this.rows(t).length);
            if (other) this.tab = other;
        }
        if (this.tabsEl) this.tabsEl.querySelectorAll('.gs-swing').forEach(b => b.classList.remove('gs-swing'));
        this.render({ appear: true });
        // Тент опускается, вывески раскачиваются — анимации входа
        // перезапускаются снятием и возвратом класса.
        this.root.classList.remove('gs-enter');
        void this.root.offsetWidth;
        this.root.classList.add('on', 'gs-enter');
        // Кошелёк сада прячется, пока открыта лавка: у неё свой, на
        // прилавке, и WalletFx выбрасывает трату из ПЕРВОГО видимого
        // счётчика — иначе «−4» вылетало бы из притушенного угла экрана,
        // а не там, где платят.
        this.setHud(false);
        if (typeof Haptics !== 'undefined') Haptics.impact('light');
    },

    close() {
        if (!this.root || !this.open) return;
        this.open = false;
        this.root.classList.remove('on');
        this.setHud(true);
        clearTimeout(this.lackTimer);
        clearTimeout(this.leaveTimer);
        this.lackTimer = null;
        this.busy = false;
        // Купленное меняет числа ЭТОГО захода: лейка, оплаченная секунду
        // назад, обязана поливать быстрее уже сейчас. Сад читает ступени из
        // состояния на каждой отрисовке, поэтому достаточно перерисовать.
        if (this.host) this.host.render();
    },

    setHud(on) {
        const hud = document.getElementById('gd-wallet');
        if (hud) hud.style.visibility = on ? '' : 'hidden';
    },

    // ================= СОДЕРЖИМОЕ =================
    // Выкупленная до потолка лестница с полки УХОДИТ: смотреть на то, что
    // уже своё, незачем — то же правило, что в лавке гнева и на кухне.
    rows(tab) {
        if ((tab || this.tab) === 'tools') {
            return this.TOOLS.filter(t => {
                const ladder = Backend.gardenToolLadder(t.key);
                return ladder && ladder.next;
            });
        }
        // Семена: все виды, кроме бесконечной травы — её покупать не в чем —
        // и тех, под чей плод ещё нет холодильника.
        return Object.keys(GARDEN.species)
            .filter(key => !GARDEN.species[key].infinite && Backend.gardenSpeciesOpen(key))
            .map(key => ({ key }));
    },

    // fx: { appear } — вход в вкладку (вещи выезжают по одной);
    //     { key, kind } — ответ на покупку у этой вещи: up / seed / unlock.
    render(fx) {
        if (!this.root || !this.listEl) return;
        fx = fx || {};
        this.renderTabs();
        this.renderWallet();
        const html = this.tab === 'tools' ? this.toolsHtml() : this.seedsHtml();
        this.listEl.className = `gs-list gs-${this.tab}${fx.appear ? ' gs-in' : ''}`;
        this.listEl.innerHTML = html || `<div class="gs-empty"><svg viewBox="-27 -46 54 54"><ellipse cx="2" cy="7" rx="18" ry="3" fill="${gdPal().shadow}" opacity="0.3"/><g transform="translate(0 -17) scale(1.2)">${GARDEN_ART.tagDone()}</g></svg></div>`;
        this.listEl.querySelectorAll('.gs-row[data-key]').forEach(row => {
            row.onclick = (e) => {
                e.stopPropagation();
                if (this.busy) return;
                if (this.tab === 'tools') this.buyTool(row.dataset.key);
                else this.buySeed(row.dataset.key);
            };
        });
        if (fx.key) this.celebrate(fx.key, fx.kind);
    },

    // Вкладки — дощечки на верёвках с выжженным знаком: лопата и грабли
    // накрест, завязанный мешок. Эмодзи рисует телефон своим шрифтом, и
    // рядом с нарисованными вещами он читался заглушкой.
    TABS: [{ key: 'tools' }, { key: 'seeds' }],

    tabArt(key) {
        const A = GARDEN_ART;
        return key === 'tools'
            ? `<g transform="scale(1.2)"><g transform="rotate(-36) scale(0.5) translate(0 2.5)">${A.tool('rake')}</g><g transform="rotate(36) scale(0.48) translate(0 4.5)">${A.tool('spade')}</g></g>`
            : `<g transform="scale(0.6) translate(0 -2)">${A.sackClosed()}</g>`;
    },

    // Кнопки вывесок создаются ОДИН раз, дальше меняется только краска на
    // доске: пересозданная кнопка заново играла бы раскачку входа на каждую
    // покупку (анимация привязана к элементу).
    renderTabs() {
        if (!this.tabsEl) return;
        if (!this.tabsEl.children.length) {
            this.tabsEl.innerHTML = this.TABS.map(t => `
                <button type="button" class="gs-tab" data-tab="${t.key}"><span class="gs-tab-in">
                    <svg class="gs-tab-art" viewBox="0 0 84 70"></svg></span></button>`).join('');
            this.tabsEl.querySelectorAll('.gs-tab').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    if (this.busy || btn.dataset.tab === this.tab) return;
                    this.tab = btn.dataset.tab;
                    this.render({ appear: true });
                    btn.classList.remove('gs-swing');
                    void btn.offsetWidth;
                    btn.classList.add('gs-swing');
                    if (typeof Haptics !== 'undefined') Haptics.impact('light');
                };
            });
        }
        this.tabsEl.querySelectorAll('.gs-tab').forEach(btn => {
            const on = btn.dataset.tab === this.tab;
            if (btn.dataset.on === String(on)) return;
            btn.dataset.on = String(on);
            btn.classList.toggle('on', on);
            btn.querySelector('svg').innerHTML = GARDEN_ART.shopSign(this.tabArt(btn.dataset.tab), on);
        });
    },

    // Кошелёк показывает ОБЕ валюты сада всегда: на вкладке семян в ходу обе
    // сразу, и прятать одну из них значило бы прятать половину ответа на
    // вопрос «на что мне хватает». Лежит на прилавке — там, где платят.
    //
    // data-cur на всём чипе: по этой метке WalletFx находит счётчик и сам
    // выбрасывает из него потраченное (src/core/wallet-fx.js).
    renderWallet() {
        if (!this.walletEl) return;
        const chip = (cur, art, n) =>
            `<span class="gs-coin" data-cur="${cur}">
                <svg viewBox="-20 -20 40 40" class="gs-coin-art">${art}</svg><b>${n}</b>
             </span>`;
        this.walletEl.innerHTML =
            chip('hay', GARDEN_ART.hay(), GameState.currency('hay')) +
            chip('sloth_token', GARDEN_ART.token(true), GameState.currency('sloth_token'));
    },

    // Бирка с ценой: крафт на бечёвке с крючка в кромке полки. Вешалка
    // (gs-tagw) раскачивается при входе, сама бирка (gs-tag) — чуть-чуть
    // всегда: анимации на разных элементах, иначе вторая стёрла бы первую.
    tagHtml(price, poor) {
        const cur = Object.keys(price)[0];
        const mark = cur === 'hay' ? GARDEN_ART.hay() : GARDEN_ART.token(!poor);
        return `<span class="gs-tagw"><span class="gs-tag">
            <svg class="gs-tag-art" viewBox="0 -16 64 60">${GARDEN_ART.shopTag(!poor)}</svg>
            <span class="gs-price"><svg viewBox="-20 -20 40 40" class="gs-coin-art">${mark}</svg><b>${price[cur]}</b></span>
            ${poor ? '' : `<svg class="gs-twk" viewBox="-7 -7 14 14">${GARDEN_ART.shopRay(1)}</svg>`}
        </span></span>`;
    },

    // ---------- ИНСТРУМЕНТЫ ----------
    // Картинка — САМ инструмент, тем же рисунком, каким он работает на
    // грядке (docs/traps.md, п. 83). «Было → станет» мелом на табличке
    // показывает, что именно покупается: у лейки секунды полива, у граблей
    // минуты дозревания, у лопаты движения, у мешка — процент возврата.
    toolsHtml() {
        return this.rows('tools').map((t, i) => {
            const ladder = Backend.gardenToolLadder(t.key);
            const price = ladder.next.price || {};
            const poor = !this.affordable(price);
            return `
            <button type="button" class="gs-row gs-tool${poor ? ' gs-poor' : ''}" data-key="${t.key}" style="--i:${i}">
                <span class="gs-item"><span class="gs-item-in">
                    <svg viewBox="-40 -104 80 106"><ellipse cx="2" cy="0" rx="26" ry="3.8" fill="${gdPal().shadow}" opacity="0.3"/><g transform="${this.POSE[t.art]}">${this.toolArt(t.art)}</g></svg>
                </span></span>
                <span class="gs-slate">
                    <svg class="gs-slate-art" viewBox="0 -14 70 66">${GARDEN_ART.shopSlate(68, 48)}</svg>
                    <span class="gs-step">
                        <b>${this.toolValue(t.key, ladder.level)}</b><i></i><b class="gs-next">${this.toolValue(t.key, ladder.level + 1)}</b>
                    </span>
                    <span class="gs-pips">${this.pips(ladder.level, ladder.tiers.length - 1)}</span>
                </span>
                ${this.tagHtml(price, poor)}
            </button>`;
        }).join('');
    },

    // Картинка предмета. Мешок рисуется не через tool(): у него своя
    // функция, потому что это закрытый куль, а не инструмент.
    toolArt(kind) {
        return kind === 'sack' ? GARDEN_ART.sackClosed() : GARDEN_ART.tool(kind);
    },

    // Число ступени в понятиях игрока. Единицы у веток разные, и это не
    // небрежность: у каждой строки своя картинка, и она же называет единицу —
    // лейка про секунды, грабли про минуты, лопата про движения.
    toolValue(tool, level) {
        const tiers = Backend.gardenToolLadder(tool).tiers;
        const t = tiers[Math.min(level, tiers.length - 1)];
        if (tool === 'can')   return (t.pour / 1000).toFixed(1);
        if (tool === 'rake')  return t.minutes;
        if (tool === 'spade') return t.cycles;
        return Math.round(t.chance * 100);
    },

    // ---------- СЕМЕНА ----------
    // Открытый вид докупается СЕНОМ, закрытый открывается ЖЕТОНОМ и сразу
    // даёт первую семечку: покупка, после которой ничего не произошло,
    // выглядит как сбой. Пакетик с окошком, наклейка — сколько уже есть;
    // закрытый — перевязан и на замке.
    seedsHtml() {
        const known = Backend.gardenSeedKeys();
        return this.rows('seeds').map((r, i) => {
            const sp = GARDEN.species[r.key];
            const open = known.indexOf(r.key) !== -1;
            const price = (open ? sp.seedPrice : sp.unlock) || {};
            const poor = !this.affordable(price);
            const tilt = [-3, 2, -1.5, 2.5, -2, 1][i % 6];
            return `
            <button type="button" class="gs-row gs-seed${poor ? ' gs-poor' : ''}${open ? '' : ' gs-locked'}" data-key="${r.key}" style="--i:${i}">
                <span class="gs-item"><span class="gs-item-in" style="--tilt:${tilt}deg">
                    <svg class="gs-pack" viewBox="-44 -96 88 100">${GARDEN_ART.seedPack(r.key, !open)}</svg>
                    ${open ? `<span class="gs-count"><svg viewBox="-14 -14 28 28">${GARDEN_ART.packCount()}</svg><b>${Backend.gardenSeedCount(r.key)}</b></span>`
                           : `<span class="gs-lock"><svg viewBox="-14 -20 28 36">${GARDEN_ART.shopLock()}</svg></span>`}
                </span></span>
                ${this.tagHtml(price, poor)}
            </button>`;
        }).join('');
    },

    // Точки ступеней — тот же вид, что в прокачке гнева и на кухне: одна и та
    // же вещь в игре обязана выглядеть одинаково. Здесь — мелом.
    pips(level, total) {
        let out = '';
        for (let i = 0; i < total; i++) out += `<i class="${i < level ? 'on' : ''}${i === level - 1 ? ' gs-last' : ''}"></i>`;
        return out;
    },

    affordable(price) {
        return !Object.keys(price || {}).some(cur => GameState.currency(cur) < price[cur]);
    },

    // ================= ПОКУПКА =================
    buyTool(tool) {
        const res = Backend.buyGardenTool(tool);
        if (!res || !res.ok) { this.answer(res, tool); return; }
        this.ok();
        const ladder = Backend.gardenToolLadder(tool);
        if (ladder && ladder.next) { this.render({ key: tool, kind: 'up' }); return; }
        // Последняя ступень: вещь уходит с полки — подпрыгивает и тает, и
        // только потом полка пересобирается. Мгновенная пропажа строки
        // читалась сбоем, а не покупкой.
        const row = this.listEl.querySelector(`.gs-row[data-key="${tool}"]`);
        this.renderWallet();
        if (!row) { this.render(); return; }
        this.busy = true;
        this.burst(row);
        row.classList.add('gs-leave');
        this.leaveTimer = setTimeout(() => {
            this.busy = false;
            if (!this.open) return;
            const before = this.boxes();
            this.render();
            this.flip(before);
        }, 620);
    },

    // Соседи по полке переезжают на освободившееся место, а не прыгают:
    // запомнить, где вещи стояли, после пересборки поставить их туда сдвигом
    // и отпустить (приём FLIP). Сдвиг — в точках холста: экранную разницу
    // делим на масштаб стейджа.
    boxes() {
        const m = {};
        this.listEl.querySelectorAll('.gs-row[data-key]').forEach(r => { m[r.dataset.key] = r.getBoundingClientRect(); });
        return m;
    },

    flip(before) {
        this.listEl.querySelectorAll('.gs-row[data-key]').forEach(r => {
            const a = before[r.dataset.key];
            if (!a) return;
            const b = r.getBoundingClientRect();
            const k = b.width / (r.offsetWidth || 1) || 1;
            const dx = (a.left - b.left) / k, dy = (a.top - b.top) / k;
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
            r.style.transition = 'none';
            r.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
            void r.offsetWidth;
            r.style.transition = 'transform 0.46s cubic-bezier(0.3, 1.25, 0.5, 1)';
            r.style.transform = '';
            setTimeout(() => { r.style.transition = ''; }, 500);
        });
    },

    buySeed(key) {
        const known = Backend.gardenSeedKeys().indexOf(key) !== -1;
        const res = known ? Backend.buyGardenSeed(key) : Backend.unlockGardenSpecies(key);
        if (!res || !res.ok) { this.answer(res, key); return; }
        this.ok();
        this.render({ key, kind: known ? 'seed' : 'unlock' });
    },

    ok() {
        if (typeof Haptics !== 'undefined') Haptics.notify('success');
    },

    // Отказ вздрагивает ТОЙ валютой, которой не хватило (docs/traps.md,
    // п. 91), а бирка под пальцем дёргается — «не по карману».
    answer(res, key) {
        if (res && res.currency) this.flashLack(res.currency);
        const tag = this.listEl.querySelector(`.gs-row[data-key="${key}"] .gs-tagw`);
        if (tag) { tag.classList.remove('gs-no'); void tag.offsetWidth; tag.classList.add('gs-no'); }
        if (typeof Haptics !== 'undefined') Haptics.notify('error', true);
    },

    // Ответ покупки на самой вещи. Классы ставятся на уже пересобранную
    // строку — анимации играют один раз и с начала.
    celebrate(key, kind) {
        const row = this.listEl.querySelector(`.gs-row[data-key="${key}"]`);
        if (!row) return;
        row.classList.add('gs-got', `gs-got-${kind}`);
        this.burst(row);
        if (kind === 'seed') {
            const plus = document.createElement('span');
            plus.className = 'gs-plus';
            plus.textContent = '+1';
            row.querySelector('.gs-item-in').appendChild(plus);
        }
        if (kind === 'unlock') {
            // Замок, которого в новой строке уже нет, — падает копией.
            const lock = document.createElement('span');
            lock.className = 'gs-lock gs-drop';
            lock.innerHTML = `<svg viewBox="-14 -20 28 36">${GARDEN_ART.shopLock()}</svg>`;
            row.querySelector('.gs-item-in').appendChild(lock);
        }
    },

    burst(row) {
        const item = row.querySelector('.gs-item');
        if (!item) return;
        const b = document.createElement('span');
        b.className = 'gs-burst';
        let html = '';
        for (let i = 0; i < 8; i++) html += `<i style="--a:${i * 45 + (i % 2 ? 12 : 0)}deg;--d:${i % 2 ? 30 : 42}px"><svg viewBox="-7 -7 14 14">${GARDEN_ART.shopRay(i)}</svg></i>`;
        b.innerHTML = html;
        item.appendChild(b);
        setTimeout(() => b.remove(), 800);
    },

    flashLack(cur) {
        // Запасной адресат — весь кошелёк: ответ рисуется на том, что есть
        // ВСЕГДА (docs/traps.md, п. 99).
        const el = this.walletEl.querySelector(`.gs-coin[data-cur="${cur}"]`) || this.walletEl;
        el.classList.remove('gs-no');
        void el.offsetWidth;
        el.classList.add('gs-no');
        clearTimeout(this.lackTimer);
        this.lackTimer = setTimeout(() => el.classList.remove('gs-no'), 900);
    }
};

if (typeof window !== 'undefined') window.SlothShop = SlothShop;
