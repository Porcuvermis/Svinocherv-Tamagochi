// ============ ТЕМП ПРОКАЧКИ: ДОЛГО ЛИ И ЧАСТО ЛИ ============
// Отвечает на два вопроса, которые в конфиге не видны ни по отдельности, ни
// вместе, и которые тянут в РАЗНЫЕ стороны:
//
//   1. СКОЛЬКО ВСЕГО. Полная прокавка должна занимать от полугода до года.
//      Выкупить всё за месяц — значит остаться без игры на второй месяц.
//   2. КАК ЧАСТО. Игрок должен покупать что-нибудь примерно раз в неделю,
//      иначе он не видит прогресса и уходит задолго до всякого «потолка».
//
// Одно без другого делается тривиально и оба раза неправильно: дешёвая
// лестница даёт частые покупки и кончается за месяц, дорогая тянется год и
// стоит игроку двух месяцев тишины между ступенями.
//
// ---------- ЧЕМ ЭТО ОТЛИЧАЕТСЯ ОТ progression.js ----------
// `tools/progression.js` считает СИЛУ: во сколько раз ступень сильнее и как
// цена обязана обгонять силу (docs/plan/15-progression.md, разд. 4). Здесь
// сила не считается вовсе — считается КАЛЕНДАРЬ: в какой день игрок нажмёт
// кнопку «купить» и сколько дней между соседними нажатиями.
//
// ---------- МОДЕЛЬ ИГРОКА ----------
// Покупает ЖАДНО: как только хватает на самую дешёвую доступную ступень —
// берёт её. Так и ведёт себя живой игрок, и так получается САМАЯ ЧАСТАЯ из
// возможных раскладок покупок: если даже она даёт провалы, у живого игрока
// они будут больше.
//
// Доход у каждого греха свой и объявлен ниже, в INCOME: это не «числа из
// конфига», а предположения о ПРИСУТСТВИИ игрока, и врать они могут только
// явно — их видно и можно оспорить.
//
// Запуск из корня:  node tools/sim-progression.js
// Печатает все три профиля присутствия сразу; проверки ставятся на среднего.

const fs = require('fs');
const root = __dirname + '/..';
const src = fs.readFileSync(root + '/src/config/kitchen.js', 'utf8') + '\n'
          + fs.readFileSync(root + '/src/config/wrath-gear.js', 'utf8') + '\n'
          + fs.readFileSync(root + '/src/config/garden.js', 'utf8') + '\n'
          + require('./economy-src.js') + '\n'
          + 'module.exports = { KITCHEN, WRATH_GEAR, GARDEN, ECONOMY };';
const mod = { exports: {} };
new Function('module', 'window', src)(mod, {});
const { KITCHEN, WRATH_GEAR, GARDEN, ECONOMY } = mod.exports;

const say = console.log;
let bad = 0;
const check = (ok, text) => { say((ok ? '  ✓ ' : '  ✗ ') + text); if (!ok) bad++; };

// ---------- ЦЕЛЕВЫЕ ЧИСЛА ----------
// Полгода–год на всё и покупка примерно раз в неделю. Разбор, почему
// недельный темп меряется ПО ИГРЕ ЦЕЛИКОМ, а внутри одного греха допускается
// втрое реже, — docs/plan/15-progression.md, раздел 4а.
// ---------- ПОЧЕМУ ПОРОГ НЕ НА САМОМ ХУДШЕМ ПРОМЕЖУТКЕ ----------
// Самый долгий промежуток в любой лестнице — ПОСЛЕДНИЙ, и это не дефект, а
// определение: последняя ступень самая дорогая, копить на неё дольше всего.
// Порог, поставленный на него, требует уравнять все ступени — то есть убрать
// лестницу вовсе.
//
// Поэтому меряется РАСПРЕДЕЛЕНИЕ: медиана (типичная неделя игрока) и худший
// провал среди первых 90% покупок (вся игра, кроме финишной прямой). Хвост
// из нескольких дорогих ступеней в конце — это и есть ощущение «добрался до
// края», ради которого лестница и строится.
const TARGET = {
    fullDaysMin: 180,
    fullDaysMax: 365,
    gameMedianDays: 7,   // по игре целиком: типичная неделя с покупкой
    gameBulkGapDays: 14, // и на первых 90% покупок — без месячной тишины
    sinMedianDays: 14,   // внутри одного греха реже: у игрока ещё шесть лавок
    firstBuyDays: 2,     // первую покупку игрок обязан сделать почти сразу
    // Порог первой покупки — ориентир, а не закон: главное, чтобы первый
    // апгрейд не затягивался. Игрок, чьи усилия уже превратились в ступень,
    // держится за игру; тот, у кого ещё ничего нет, бросает её без сожаления.
    // Поэтому исключения допустимы, но только ОБЪЯВЛЕННЫЕ, поимённо и с
    // причиной — как логотип кухни в инварианте 9.
    //
    // Похоть: низ лестницы хвоста нарочно бедный (0.7 осколка за игру, а на
    // первый жетон нужно три), и каждый пятый заход у среднего игрока
    // попадает на «награда ещё не готова». Выходит четвёртый день — решение
    // автора (docs/plan/21-lust-bath.md, разд. 7а).
    //
    // Алчность: первая покупка — целая игра аппарата (копилка колеса, 6
    // жетонов), но жетон в банку у среднего игрока падает почти каждый день
    // (раз в ~78 круток при ~50 крутках в сутки) — прогресс виден в копилке
    // ежедневно. Цены высокие, главная награда частая — решение игрока
    // (18.11, docs/plan/31-greed-premium.md).
    firstBuyDaysBySin: { lust: 4, greed: 10 }
};

// Проверки ставятся на СРЕДНЕГО игрока: ленивый и усердный печатаются рядом
// как вилка, но подгонять числа под них нельзя — цель одна, и она посередине.
const CHECK_PROFILE = 'средний';

// ---------- ПРОФИЛИ ПРИСУТСТВИЯ ----------
// Сколько раз в сутки игрок заходит В КАЖДЫЙ грех. Это вилка, а не гадание:
// по ней видно, во сколько раз расходятся сроки у разного игрока.
const PROFILES = {
    'ленивый':  0.5,
    'средний':  1.5,
    'усердный': 3
};
// Текущий профиль прогона. Меняется в report() — модели дохода читают его.
let visits = PROFILES['средний'];

// ---------- ОПЛАЧЕННЫЕ ЗАХОДЫ ПРИ ТАЙМЕРЕ НАГРАДЫ ----------
// Сколько заходов в сутки оплачено, если игрок заходит `perDay` раз в
// СЛУЧАЙНОЕ время бодрствования (с 8 до 24), а награда открывается через
// `cooldownH` часов после прошлой оплаченной игры. Зерно фиксированное:
// календарь обязан давать одно и то же число при каждом прогоне.
const paidCache = {};
function paidVisits(perDay, cooldownH) {
    const key = perDay + '|' + cooldownH;
    if (paidCache[key] != null) return paidCache[key];
    let seed = 7, last = -1e9, paid = 0;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const DAYS = 20000;
    for (let d = 0; d < DAYS; d++) {
        const n = Math.floor(perDay) + (rnd() < perDay - Math.floor(perDay) ? 1 : 0);
        const times = Array.from({ length: n }, () => d * 24 + 8 + rnd() * 16).sort((a, b) => a - b);
        for (const t of times) if (t - last >= cooldownH) { paid++; last = t; }
    }
    return (paidCache[key] = paid / DAYS);
}

// ---------- ДОХОД ПО ГРЕХАМ ----------
// Возвращает, сколько ВАЛЮТЫ ЛЕСТНИЦЫ набегает за сутки при текущих уровнях.
// Доход зависит от уровней намеренно: прокачка, которая не ускоряет добычу,
// упирается в стену ровно посередине.
const INCOME = {

    // ---------- КУХНЯ ----------
    // Осколок падает за БЛЮДО, блюд в сутки столько, сколько раз успела
    // опуститься шкала до порога голода (payAt). Золото темп не двигает
    // вовсе — это и проверяет sim-kitchen-shop.js.
    //
    // Осколков за блюдо тем больше, чем больше РАЗНЫХ типов удалось собрать.
    // Решает это не кухня, а сад (овощи, специи) и боссы гнева (мясо): в
    // первые дни чего-то вечно нет, к концу есть всё. Их лестницы идут
    // вровень с кухонной, поэтому рост берётся по доле купленных ступеней
    // кухни: 1.5 осколка за блюдо в начале, 3 (потолок таблицы качества) в
    // конце. Раньше рост висел на одном холодильнике — на потолке склада, —
    // но потолок никого не держал: двенадцати штук на вид хватало сразу.
    gluttony(levels, conf) {
        const steps = conf.order.reduce((s, k) => s + (levels[k] || 0), 0);
        const all = conf.order.reduce((s, k) => s + conf[k].levels.length, 0);
        const shards = 1.5 + (3 - 1.5) * steps / all;
        const cooksCap = 24 / (ECONOMY.sins.gluttony.drainHours *
                               (1 - ECONOMY.sins.gluttony.payAt / ECONOMY.sins.gluttony.max));
        return Math.min(visits, cooksCap) * shards / ECONOMY.exchange.glut_shard.per;
    },

    // ---------- ГНЕВ ----------
    // Доход здесь НЕ выводится, а взят готовым: его считает tools/sim-wrath-year.js
    // по настоящим боям — темп задаёт полоса здоровья и её регенерация, а не
    // число заходов, и повторять эту модель тут значило бы завести ей вторую
    // копию. Оттуда же взят и рост вдоль лестницы: 1.86 → 2.55 жетона в сутки
    // у среднего игрока (прокачка окупается). Профиль двигает это число
    // пропорционально присутствию.
    //
    // Числа сверяются запуском sim-wrath-year.js: разъедутся — увидим там.
    wrath(levels, conf) {
        const steps = (conf.order || []).reduce((s, k) => s + (levels[k] || 0), 0);
        const maxSteps = (conf.order || []).reduce(
            (s, k) => s + ((conf[k] && conf[k].levels) ? conf[k].levels.length : 0), 0);
        const share = maxSteps ? steps / maxSteps : 0;
        return (1.86 + (2.55 - 1.86) * share) * visits / PROFILES['средний'];
    },

    // ---------- ЛЕНЬ ----------
    // Осколок лени падает за СОБРАННЫЙ ПЛОД, три осколка — жетон. Урожаев в
    // сутки с грядки считает tools/sim-garden.js: около 0.5 при заходе раз в
    // день и около 1.5 при трёх — числа взяты оттуда, а не выведены заново.
    //
    // Доход растёт вдвойне: от КОЛИЧЕСТВА грядок (их покупают тут же) и от
    // граблей, которые вводят второй этап в полосу терпения игрока. Трава
    // сюда не считается вовсе — она даёт сено, но ни плода, ни осколка.
    sloth(levels, conf) {
        const beds = GARDEN.BEDS_OPEN + (levels.beds || 0);
        // Грабли ниже порога терпения (8 мин) удваивают число урожаев: игрок
        // дожидается второго этапа, не уходя.
        const rakeMin = GARDEN.RAKE_TIERS[Math.min(levels.rake || 0,
                        GARDEN.RAKE_TIERS.length - 1)].minutes;
        const perBed = (rakeMin <= 8 ? 1.0 : 0.5) * visits;
        return beds * perBed * GARDEN.HARVEST_SHARDS / ECONOMY.exchange.sloth_shard.per;
    },

    // ---------- ПОХОТЬ ----------
    // Шкала над головой — жетон из трёх частей разной цены (2, 5, 8
    // попаданий), по осколку за часть. Потолок ЖЁСТКИЙ: один жетон за забег.
    //
    // Осколков за оплаченный забег — по ступени хвоста, таблица
    // tools/sim-lust.js (там средний игрок честно играет финал свайпами).
    // Здесь она не выводится заново: копия модели однажды разошлась бы с
    // оригиналом.
    //
    // Сколько заходов ОПЛАЧЕНО — решает таймер награды (мочалка, 6 → 3 ч), и
    // считается он НЕ как «24 / таймер». Живой игрок заходит когда придётся,
    // а не по расписанию: утром и вечером, иногда дважды за час. Поэтому
    // часть заходов попадает на «награда ещё не готова» — это забег «только
    // помыть», и за него ничего не дают. Равномерные заходы этого не видят
    // вовсе и завышали доход похоти на четверть. Мыло доход не двигает: оно
    // замедляет потребность, а не открывает награду.
    lust(levels, conf) {
        const PER_RUN = [0.67, 0.77, 0.86, 0.92, 1.19, 1.51, 1.81, 2.01, 2.49, 2.89, 2.99];
        const lvl = Math.min(PER_RUN.length - 1, levels.tail || 0);
        const cl = conf.cloth, cl_lvl = Math.min(levels.cloth || 0, cl.levels.length);
        const cooldown = cl_lvl ? cl.levels[cl_lvl - 1].bonus.cooldown : cl.base.cooldown;
        return paidVisits(visits, cooldown) * PER_RUN[lvl] / ECONOMY.exchange.lust_shard.per;
    },

    // ---------- АЛЧНОСТЬ ----------
    // Жетоны алчности за сутки: крутки по нужде плюс азарт сверх неё (выше,
    // GREED). Крутки делятся поровну между открытыми играми аппарата: колесо
    // даёт жетон чаще бандита, пачинко — реже (оно платит жетонами всех
    // грехов вперемешку). Золото азарта тратится по средней потере крутки.
    greed(levels) {
        const open = ['slots'].concat(levels.wheel ? ['wheel'] : [], levels.pachinko ? ['pachinko'] : []);
        const avg = (f) => open.reduce((s, g) => s + GREED[g][f], 0) / open.length;
        const spins = greedNeedSpins(visits) + GREED_GOLD_SHARE * goldDay() / avg('loss');
        return spins * avg('tok');
    },

    // ---------- ТЩЕСЛАВИЕ ----------
    // Поцелуи за выход, размена на жетоны нет — валюта прямая. Темп и здесь
    // держит не число заходов, а порог голода: платят только за выход, до
    // которого червь успел проголодаться. Числа сверены с tools/sim-pride.js
    // (у него всё выкупается на 199-й день при частых заходах).
    pride(levels, conf) {
        const steps = (conf.order || []).reduce((s, k) => s + (levels[k] || 0), 0);
        const maxSteps = (conf.order || []).reduce((s, k) => s + conf[k].levels.length, 0);
        const share = maxSteps ? steps / maxSteps : 0;
        const perRun = 12 + 30 * share;       // от 12 поцелуев за выход до 42
        const runsCap = 24 / (ECONOMY.sins.pride.drainHours *
                              (1 - ECONOMY.sins.pride.payAt / ECONOMY.sins.pride.max));
        return Math.min(visits, runsCap) * perRun;
    }
};

// ---------- АЛЧНОСТЬ: ЖЕТОН ЗА КРУТКУ ----------
// Сколько жетонов алчности (осколок — треть) приносит одна крутка каждой
// игры аппарата и сколько ЗОЛОТА она в среднем съедает (ставка минус
// возврат монетами и вещами по их цене; жетоны в возврат не идут — они и
// есть доход лестницы). Бандит — та же точная цепь гарантии, что в
// tools/sim-slots.js (там печатается «жетон алчности раз в N круток» —
// числа обязаны совпадать).
const GREED = (() => {
    const C = ECONOMY.minigames.greed, R = C.reel, T = R.reduce((s, x) => s + x.weight, 0);
    const tok = (give) => Object.keys(give || {}).filter(k => /^greed_/.test(k))
        .reduce((s, k) => s + give[k] * (/_shard$/.test(k) ? 1 / 3 : 1), 0);
    const gold = (it) => (it.give && it.give.gold) || (it.value ? it.value * (it.n || 1) : 0) || it.pay || 0;
    let hit = 0, pay = 0, tk = 0;
    R.forEach(a => R.forEach(b => R.forEach(c => {
        const p = a.weight * b.weight * c.weight / (T * T * T);
        const tri = a.key === b.key && b.key === c.key;
        const pr = !tri && [a, b, c].filter(x => x.key === C.pair.key).length === 2 ? C.pair.pay : 0;
        const pv = tri ? (a.pay || 0) : pr;
        if (pv <= 0 && !(tri && a.give)) return;
        hit += p; pay += p * pv; if (tri) tk += p * tok(a.give);
    })));
    const q = 1 - hit, n = C.pity.spins, pi0 = (1 - q) / (1 - Math.pow(q, n));
    let sl = { tok: 0, gold: 0 };
    for (let d = 0; d < n - 1; d++) { sl.tok += pi0 * Math.pow(q, d) * tk; sl.gold += pi0 * Math.pow(q, d) * pay; }
    sl.gold += pi0 * Math.pow(q, n - 1) * R.find(x => x.key === C.pity.key).pay;
    const pool = (list) => {
        const W = list.reduce((s, x) => s + x.weight, 0);
        return { tok: list.reduce((s, x) => s + x.weight / W * tok(x.give), 0),
                 gold: list.reduce((s, x) => s + x.weight / W * gold(x), 0) };
    };
    const out = { slots: sl, wheel: pool(C.wheel.sectors), pachinko: pool(C.pachinko.pockets) };
    Object.keys(out).forEach(k => { out[k].loss = C.spinCost - out[k].gold; });
    return out;
})();

// Крутки ПО НУЖДЕ: шкала алчности убывает от полной до нуля за drainHours,
// игрок заходит `perDay` раз в случайное время бодрствования (8–24) и
// доливает её до верха — по fillPerSpin за крутку. Сверх нужды не крутит.
const needCache = {};
function greedNeedSpins(perDay) {
    if (needCache[perDay] != null) return needCache[perDay];
    const S = ECONOMY.sins.greed, fill = ECONOMY.minigames.greed.fillPerSpin;
    let seed = 11, last = 0, spins = 0;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const DAYS = 20000;
    for (let d = 0; d < DAYS; d++) {
        const n = Math.floor(perDay) + (rnd() < perDay - Math.floor(perDay) ? 1 : 0);
        const times = Array.from({ length: n }, () => d * 24 + 8 + rnd() * 16).sort((a, b) => a - b);
        for (const t of times) {
            const drained = Math.min(S.max, (t - last) / S.drainHours * S.max);
            spins += Math.ceil(drained / fill); last = t;
        }
    }
    return (needCache[perDay] = spins / DAYS);
}

// ---------- ЗОЛОТО ИГРОКА ЗА СУТКИ ----------
// Потолок круток задаёт не конфиг автомата, а кошелёк: сколько золота за
// сутки игроку приходит из ВСЕЙ игры (игрок, 18.11). Источники и их темп —
// из профильных калькуляторов, а не выведены заново:
//   гнев     — дуэли: ~9.3 боя в сутки у среднего (sim-wrath-year.js, 90 мин),
//              побед ~43% (sim-wrath-regen.js), золото победы — goldBase с
//              убывающей доходностью по номеру победы за сутки (goldReturns);
//   гордыня  — goldBase за оплаченный выход, выходов — как в INCOME.pride;
//   сад      — монетки при копке: ~1.5 в сутки (sim-garden.js).
// Забег гнева и находки в нём не считаются: он стоит жетон гнева и случается
// редко. Профиль двигает всё пропорционально присутствию.
function goldDay() {
    const k = visits / PROFILES['средний'];
    const wins = 9.3 * 0.43 * k, win = ECONOMY.rewards.wrath.duel.win.goldBase;
    const share = (n) => { const t = ECONOMY.goldReturns.tiers.find(x => x.upTo === null || n <= x.upTo); return t ? t.share : 1; };
    let wrath = 0;
    for (let i = 1; i <= Math.ceil(wins); i++) wrath += win * share(i) * Math.min(1, wins - (i - 1));
    const P = ECONOMY.sins.pride, prideRuns = Math.min(visits, 24 / (P.drainHours * (1 - P.payAt / P.max)));
    const pride = prideRuns * ECONOMY.rewards.pride.parade.win.goldBase;
    return wrath + pride + 1.5 * k;
}

// Азарт сверх нужды — доля суточного золота (goldDay), которую игрок
// спускает в аппарат ради жетонов; остальное — продукты кухни и прочее.
// Это предположение о поведении, а не число конфига: печатается вилкой
// (GREED_GOLD_SHARES), проверяется по GREED_GOLD_SHARE.
const GREED_GOLD_SHARES = [0, 0.25, 0.5];
let GREED_GOLD_SHARE = 0.25;

// ---------- ЛЕСТНИЦЫ САДА ----------
// У лени нет записи в ECONOMY.minigames: её ступени живут в GARDEN рядом с
// тем, что они меняют (миллисекунды полива, минуты прополки, циклы копания,
// шанс возврата семечки), а не отдельной таблицей бонусов. Собираем их к
// общей форме здесь — в календаре важна только ЦЕНА.
//
// Сюда же идут грядки и открытие новых видов: для игрока это такие же
// покупки за жетон, и пропустить их значит посчитать половину сада.
function slothLadders() {
    const price = (p) => ({ price: p });
    const out = {
        can:   { levels: GARDEN.CAN_TIERS.slice(1).map(t => price(t.price)) },
        rake:  { levels: GARDEN.RAKE_TIERS.slice(1).map(t => price(t.price)) },
        seed:  { levels: GARDEN.SEED_TIERS.slice(1).map(t => price(t.price)) },
        spade: { levels: (GARDEN.work.dig.price || []).filter(Boolean).map(price) },
        beds:  { levels: GARDEN.BED_COST.amounts.map(
                    n => price({ [GARDEN.BED_COST.currency]: n })) }
    };
    // Виды: каждый — своя одноступенчатая «лестница». Порядок в кошельке
    // игрока они делят с остальным, и жадная покупка возьмёт самый дешёвый.
    Object.keys(GARDEN.species).forEach(key => {
        const sp = GARDEN.species[key];
        if (sp.unlock) out['species_' + key] = { levels: [price(sp.unlock)] };
    });
    return out;
}

// Снаряжение гнева, разложенное по слотам, — те же лестницы: в слоте
// покупают по порядку, от дешёвого к дорогому.
function gearLadders() {
    const out = {};
    Object.keys(WRATH_GEAR.items).forEach(id => {
        const it = WRATH_GEAR.items[id];
        const key = 'gear_' + it.slot;
        (out[key] = out[key] || { name: it.slot, levels: [] }).levels.push(
            { price: it.price, bonus: it.tier || 0, tier: it.tier || 0 });
    });
    Object.keys(out).forEach(k =>
        out[k].levels.sort((a, b) => a.tier - b.tier));
    return out;
}

// ---------- ЛЕСТНИЦА АЛЧНОСТИ: КОПИЛКИ БАНКИ ----------
// Колесо и пачинко — параллельные ветки, версия 2 копится, только когда
// открыты обе (requires). Цена — жетоны в копилку узла.
function greedLadder() {
    const J = ECONOMY.minigames.greed.jar;
    const one = (n, requires) => ({ levels: [{ price: { greed_token: n } }], requires });
    return { order: ['wheel', 'pachinko', 'v2'], wheel: one(J.wheel), pachinko: one(J.pachinko), v2: one(J.v2, ['wheel', 'pachinko']) };
}

// Худший промежуток БЕЗ финишной прямой: последние 10% покупок отбрасываются.
const bulkWorst = (gaps) => {
    const keep = gaps.slice(0, Math.max(1, Math.ceil(gaps.length * 0.9)));
    return keep.length ? Math.max(...keep) : 0;
};

// ---------- ПРОГОН ОДНОГО ГРЕХА ----------
// Жадная покупка: каждый день копим доход, потом берём всё, на что хватает,
// начиная с самой дешёвой доступной ступени.
function run(sinKey) {
    // У лени лестницы лежат не в ECONOMY, а в GARDEN — рядом с тем, что они
    // меняют. Собираем их к общей форме (см. slothLadders).
    const base = (sinKey === 'sloth')
        ? Object.assign({ order: [] }, slothLadders(),
                        { order: Object.keys(slothLadders()) })
        : (sinKey === 'greed') ? greedLadder()
        : (ECONOMY.minigames[sinKey] && ECONOMY.minigames[sinKey].upgrades);
    if (!base || !INCOME[sinKey]) return null;

    // У гнева половина покупок — это НЕ прокачка, а снаряжение: оно
    // покупается из того же кошелька и в той же лавке. Считать лестницу
    // гнева без него значит считать половину его календаря.
    const extra = (sinKey === 'wrath') ? gearLadders() : {};
    const conf = Object.assign({}, base, extra);
    conf.order = (base.order || []).concat(Object.keys(extra));
    const branches = (conf.order || []).filter(k => conf[k] && conf[k].levels);
    const levels = {};
    branches.forEach(k => { levels[k] = 0; });
    const total = branches.reduce((s, k) => s + conf[k].levels.length, 0);

    let purse = 0, day = 0, done = 0;
    const buys = [];                 // дни покупок

    while (done < total && day < 3000) {
        day += 1;
        purse += INCOME[sinKey](levels, conf);
        // Внутри дня покупаем сколько влезет: игрок не станет ждать до завтра,
        // если денег хватило на две ступени сразу.
        for (;;) {
            let best = null;
            branches.forEach(k => {
                const next = conf[k].levels[levels[k]];
                if (!next) return;
                if ((conf[k].requires || []).some(r => !levels[r])) return;
                const price = Object.values(next.price)[0];
                if (best === null || price < best.price) best = { key: k, price };
            });
            if (!best || purse < best.price) break;
            purse -= best.price;
            levels[best.key] += 1;
            done += 1;
            buys.push(day);
        }
    }

    // Промежутки между покупками. Первый — от начала игры до первой покупки.
    const gaps = [];
    let prev = 0;
    buys.forEach(d => { gaps.push(d - prev); prev = d; });
    const bulk = bulkWorst(gaps);
    gaps.sort((a, b) => a - b);
    const median = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;

    return {
        sin: sinKey, steps: total, days: buys.length === total ? day : Infinity,
        buys, gaps, median, bulk, max: gaps.length ? gaps[gaps.length - 1] : 0,
        firstBuy: buys[0] || Infinity,
        overWeek: gaps.filter(g => g > TARGET.gameGapDays).length,
        cost: branches.reduce((s, k) =>
            s + conf[k].levels.reduce((t, l) => t + Object.values(l.price)[0], 0), 0)
    };
}

// ---------- ПРОГОН ТРЁХ ПРОФИЛЕЙ ----------
// Печатаются все три, проверяется средний: вилка нужна, чтобы видеть, во
// сколько раз расходятся сроки, но целиться можно только в одну точку.
function report(name) {
    visits = PROFILES[name];
    const runs = Object.keys(ECONOMY.minigames).concat(['sloth']).map(run).filter(Boolean);

    const all = [].concat(...runs.map(r => r.buys)).sort((a, b) => a - b);
    const gaps = [];
    let prev = 0;
    all.forEach(d => { gaps.push(d - prev); prev = d; });
    const bulk = bulkWorst(gaps);
    const sorted = gaps.slice().sort((a, b) => a - b);
    const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
    const days = Math.max(...runs.map(r => r.days === Infinity ? 0 : r.days));

    say('');
    say(`======== игрок «${name}»: ${visits} захода в грех в сутки ========`);
    say('  грех        ступеней  всё за   первая  промежутки между покупками');
    say('                        (дней)   покупка  медиана  без финиша   худший');
    runs.forEach(r => {
        say(`  ${r.sin.padEnd(11)} ${String(r.steps).padStart(6)}   ` +
            `${String(r.days === Infinity ? '—' : r.days).padStart(6)}   ` +
            `${String(r.firstBuy === Infinity ? '—' : r.firstBuy).padStart(6)}   ` +
            `${String(r.median).padStart(7)}  ${String(r.bulk).padStart(10)}  ` +
            `${String(r.max).padStart(7)}`);
    });
    say(`  ПО ИГРЕ:    ${String(all.length).padStart(6)}   ${String(days).padStart(6)}   ` +
        `${String(all[0] || '—').padStart(6)}   ${String(median).padStart(7)}  ` +
        `${String(bulk).padStart(10)}  ${String(sorted[sorted.length - 1] || 0).padStart(7)}`);

    return { runs, days, median, bulk };
}

say('');
say('  «без финиша» — худший промежуток среди первых 90% покупок.');
say('  Последние ступени самые дорогие по построению, и мерить по ним нечего.');

let target = null;
Object.keys(PROFILES).forEach(name => {
    const r = report(name);
    if (name === CHECK_PROFILE) target = r;
});

// ---------- АЛЧНОСТЬ: ВИЛКА ПО АЗАРТУ ----------
// Доход алчности держится на предположении «сколько золота игрок спускает в
// аппарат сверх нужды» — печатается вилкой, чтобы цены копилок было видно не
// в одной точке.
say('');
say('======== алчность: жетон за крутку и копилки банки ========');
['slots', 'wheel', 'pachinko'].forEach(g => say(`  ${g.padEnd(9)} жетон раз в ${(1 / GREED[g].tok).toFixed(0).padStart(4)} круток, крутка съедает ${GREED[g].loss.toFixed(2)} золота`));
say(`  копилки: колесо ${ECONOMY.minigames.greed.jar.wheel}, пачинко ${ECONOMY.minigames.greed.jar.pachinko}, версия 2 ${ECONOMY.minigames.greed.jar.v2}`);
say('  игрок     золото/сут азарт  круток/сут  колесо  пачинко  версия 2   (день открытия)');
const keepShare = GREED_GOLD_SHARE;
Object.keys(PROFILES).forEach(name => GREED_GOLD_SHARES.forEach(sh => {
    visits = PROFILES[name]; GREED_GOLD_SHARE = sh;
    const r = run('greed');
    const need = greedNeedSpins(visits), gd = goldDay(), extra = sh * gd / GREED.slots.loss;
    say(`  ${name.padEnd(9)} ${String(Math.round(gd)).padStart(6)} ${String(Math.round(sh * 100) + '%').padStart(5)}   ${(need + extra).toFixed(0).padStart(8)}   ` +
        r.buys.map(d => String(d).padStart(7)).join('  '));
}));
GREED_GOLD_SHARE = keepShare;

say('');
say(`======== ПРОВЕРКИ (по игроку «${CHECK_PROFILE}») ========`);
check(target.days >= TARGET.fullDaysMin,
      `всё выкупается за ${target.days} дн. — не быстрее полугода (${TARGET.fullDaysMin})`);
check(target.days <= TARGET.fullDaysMax,
      `и не дольше года (${TARGET.fullDaysMax})`);
check(target.median <= TARGET.gameMedianDays,
      `типичный промежуток между покупками по игре — ${target.median} дн. ` +
      `(порог ${TARGET.gameMedianDays})`);
check(target.bulk <= TARGET.gameBulkGapDays,
      `худшая тишина до финишной прямой — ${target.bulk} дн. ` +
      `(порог ${TARGET.gameBulkGapDays})`);

say('');
target.runs.forEach(r => {
    const firstMax = (TARGET.firstBuyDaysBySin || {})[r.sin] || TARGET.firstBuyDays;
    check(r.firstBuy <= firstMax,
          `${r.sin}: первая покупка на ${r.firstBuy}-й день (порог ${firstMax})`);
    check(r.median <= TARGET.sinMedianDays,
          `${r.sin}: типичный промежуток ${r.median} дн. (порог ${TARGET.sinMedianDays})`);
});

say('');
say(bad ? `ПРОВАЛЕНО ПРОВЕРОК: ${bad}` : 'ВСЁ СОШЛОСЬ');
process.exit(bad ? 1 : 0);
