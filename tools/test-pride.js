const { chromium } = require('playwright');

// ================= ПРОВЕРКА: ВЫХОД ПО КОВРОВОЙ ДОРОЖКЕ =================
// Открывает тщеславие и играет за игрока с заданной точностью: тапает в
// центр той зоны, которой осталось жить меньше всех, а с вероятностью
// (1 − точность) намеренно мажет мимо всех зон.
//
// Проверяется ЧЕТЫРЕ вещи, и каждая ловилась глазами плохо:
//   • выход кончается сам и ровно за 20 секунд — дорожка и есть шкала;
//   • поцелуи растут с ажиотажем, а не по одному за зону;
//   • начисление доехало до кошелька через конфиг наград, а не из игры;
//   • покупка на поцелуи меняет числа СЛЕДУЮЩЕГО выхода.
//
// Тапает по координатам сцены, переведённым в экранные, — заодно проверка,
// что перевод «экран → сцена» не врёт.
//
// Запуск (из корня, при поднятом `python3 -m http.server 8777`):
//     node tools/test-pride.js 1.0     # безошибочная игра
//     node tools/test-pride.js 0.85    # нормальный игрок
(async () => {
  const accuracy = parseFloat(process.argv[2] || '0.85');
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

  await page.goto('http://127.0.0.1:8777/index.html');
  await page.waitForTimeout(2300);
  await page.evaluate(() => GameManager.handleSinAction('pride'));
  await page.waitForTimeout(1000);

  const params = await page.evaluate(() => PrideMinigame.params);
  const wardrobe = await page.evaluate(() => ({
    фаза: PrideMinigame.phase,
    слотов: document.querySelectorAll('#pr-ui .pr-slot').length,
    старт: !!document.querySelector('#pr-start-btn'),
    // Кнопки магазина больше нет: окно покупок открывает тап по червю,
    // зеркалу или шкафу — одна большая зона (docs/plan/17-pride.md, разд. 8).
    магазин: document.querySelectorAll('#pr-ui .pr-open-store').length > 0
  }));
  console.log(`костюмерная: ${wardrobe.фаза}, слотов ${wardrobe.слотов}, ` +
              `кнопка старта ${wardrobe.старт ? 'есть' : 'НЕТ'}, ` +
              `магазин ${wardrobe.магазин ? 'есть' : 'НЕТ'}`);
  console.log(`выход: ${params.runMs / 1000} с   зона каждые ${params.spawnMs} мс   ` +
              `радиус ${params.radius}   потолок ×${params.multCap}`);

  // Точка сцены → экран: тем же преобразованием, которым игра переводит тап
  // обратно. Если оно врёт, тест мажет мимо всех зон и это сразу видно.
  const toScreen = (p) => page.evaluate(([x, y]) => {
    const m = PrideMinigame.svgEl.getScreenCTM();
    const pt = PrideMinigame.svgEl.createSVGPoint();
    pt.x = x; pt.y = y;
    const s = pt.matrixTransform(m);
    return { x: s.x, y: s.y };
  }, [p.x, p.y]);

  // Старт — кнопка под червём в костюмерной. Дальше смена декораций и
  // отсчёт: до первой зоны игра доходит сама, тест только ждёт.
  const btn = await page.evaluate(() => {
    const b = document.querySelector('#pr-start-btn').getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  });
  await page.mouse.click(btn.x, btn.y);
  await page.waitForFunction(() => PrideMinigame.phase === 'run', null, { timeout: 8000 });
  const started = Date.now();

  // Главная проверка новых правил, и её нельзя заменить чтением кода:
  // поцелуйная зона НЕ ИМЕЕТ ПРАВА висеть на экране, пока стрик нулевой.
  // Считаем кадры, где это правило нарушено, — их обязано быть ноль.
  let taps = 0, maxOnScreen = 0, closedWithKiss = 0, kissSeen = 0, maxStreak = 0;
  while (Date.now() - started < 40000) {
    const shot = await page.evaluate(() => ({
      phase: PrideMinigame.phase,
      kisses: PrideMinigame.kisses,
      streak: PrideMinigame.streak,
      targets: PrideMinigame.targets.slice()
        .sort((a, b) => a.diesAt - b.diesAt)
        .map(t => ({ x: t.x, y: t.y, kiss: t.kiss }))
    }));
    if (shot.phase !== 'run') break;
    maxOnScreen = Math.max(maxOnScreen, shot.targets.length);
    maxStreak = Math.max(maxStreak, shot.streak);
    const kissesUp = shot.targets.filter(t => t.kiss).length;
    kissSeen += kissesUp;
    if (!shot.streak && kissesUp) closedWithKiss++;
    if (shot.targets.length) {
      const t = shot.targets[0];
      // Промах моделируем честно: тапаем туда, куда не дотягивается ни одна
      // живая зона, — так же, как мажет живой палец. Точка ИЩЕТСЯ, а не
      // берётся из угла: угол кадра при обрезке холста может оказаться за
      // пределами видимой области, и тогда тап уходит мимо игры вовсе —
      // «промахов: 0» при точности 85% ловится только так.
      const miss = Math.random() >= accuracy;
      let aim = t;
      if (miss) {
        const cands = [{ x: 60, y: 300 }, { x: 330, y: 300 }, { x: 195, y: 780 },
                       { x: 60, y: 760 }, { x: 330, y: 760 }];
        aim = cands.map(c => ({
          c, d: Math.min(...shot.targets.map(z => Math.hypot(z.x - c.x, z.y - c.y)))
        })).sort((a, b) => b.d - a.d)[0].c;
      }
      const pt = await toScreen(aim);
      await page.mouse.click(pt.x, pt.y);
      taps++;
    }
    await page.waitForTimeout(70);
  }
  const sec = ((Date.now() - started) / 1000).toFixed(1);

  await page.waitForTimeout(600);
  const res = await page.evaluate(() => ({
    phase: PrideMinigame.phase,
    hits: PrideMinigame.hits, misses: PrideMinigame.misses,
    awarded: PrideMinigame.awardedKisses,
    sin: Math.round(GameState.sinValue('pride')),
    kiss: GameState.currency('pride_kiss'),
    token: GameState.currency('pride_token'),
    purse: !!document.querySelector('#pr-hud .pr-purse-host .token-art-g'),
    gold: GameState.currency('gold')
  }));

  console.log(`тапов: ${taps}   попаданий: ${res.hits}   промахов: ${res.misses}   ` +
              `зон на экране разом: ${maxOnScreen}`);
  console.log(`выход занял ${sec} с   собрано поцелуев: ${res.awarded}`);
  // ---------- РАЗРЫВ ОБЯЗАН ЧИСТИТЬ ЭКРАН ----------
  // Пока он гасил только розовые, мисклик не стоил ничего: игрок тыкал в
  // пустоту при живой белой зоне, тут же добивал её и возвращал стрик. Ловится
  // это только так — тапом в пустоту при заведомо живой зоне.
  const wipe = await page.evaluate(async () => {
    const was = PrideMinigame.phase;
    PrideMinigame.phase = 'run';
    PrideMinigame.streak = 0;
    PrideMinigame.clearTargets();
    PrideMinigame.spawnTarget();
    const before = PrideMinigame.targets.length;
    PrideMinigame.registerMissclick();
    const after = PrideMinigame.targets.length;
    PrideMinigame.clearTargets();
    PrideMinigame.phase = was;
    return { before, after };
  });
  console.log(`разрыв: зон до ${wipe.before}, после ${wipe.after}   ` +
              (wipe.before && !wipe.after ? 'экран чистится'
                                          : '✗ ЗОНЫ ПЕРЕЖИЛИ РАЗРЫВ'));

  // ---------- РАЗГОН ВНУТРИ СЕРИИ ----------
  // Мельче, короче и чаще — только СЛЕДУЮЩИЕ зоны; у разгона есть предел,
  // срыв возвращает стартовые числа. И главное: тап засчитывается ровно по
  // видимому кругу — зона мельче стартовой обязана промахиваться там, где
  // стартовая ещё попала бы.
  const ramp = await page.evaluate(() => {
    const M = PrideMinigame, was = M.phase, R = ECONOMY.minigames.pride.ramp;
    if (!R) return { off: true };
    M.params = Backend.prideRun(); M.phase = 'run';
    const at = (n) => M.zoneAt(n), p = M.params;
    const spawn = (n) => { M.streak = n; M.spawnTarget(); return M.targets[M.targets.length - 1]; };
    const tap = (t, d) => {
      const c = SvgSpace.toClient(M.svgEl, t.x + (t.x < 195 ? d : -d), t.y);
      M.onDown({ preventDefault() {}, target: M.svgEl, clientX: c.x, clientY: c.y });
    };
    M.clearTargets();
    const old = spawn(0), oldR = old.r;
    M.streak = 20;
    const kept = old.r === oldR && old.r === p.radius && old.lifeMs === p.lifeMs;
    M.clearTargets();
    const z = spawn(20), seen = +z.el.querySelector('.pr-ring').getAttribute('r');
    const hits = M.hits;
    tap(z, z.r - 2); const inside = M.hits === hits + 1;
    M.clearTargets();
    const z2 = spawn(20); tap(z2, z2.r + 2);
    const outside = M.hits === hits + 1 && M.streak === 0;
    const back = spawn(0).r === p.radius;
    const far = at(500);
    const out = {
      r: [at(0).r, at(10).r, at(20).r], life: [at(0), at(10), at(20)].map(q => Math.round(q.lifeMs)),
      gap: [at(0), at(10), at(20)].map(q => Math.round(q.gapMs)),
      старт: at(0).r === p.radius && at(0).lifeMs === p.lifeMs && at(0).gapMs === p.spawnMs,
      предел: far.r >= Math.max(R.sizeMin, p.radius * R.size) - 0.1 && far.lifeMs >= Math.min(R.lifeMin, p.lifeMs) && far.gapMs >= p.spawnMs * R.gap - 0.1,
      kept, круг: seen === z.r, inside, outside, back
    };
    M.streak = 0; M.clearTargets(); M.phase = was;
    return out;
  });
  const down = (a) => a[0] > a[1] && a[1] > a[2];
  const rampBad = ramp.off ? [] : ['старт', 'предел', 'kept', 'круг', 'inside', 'outside', 'back'].filter(k => !ramp[k])
    .concat(['r', 'life', 'gap'].filter(k => !down(ramp[k])));
  console.log(ramp.off ? 'разгон серии выключен' :
    `разгон (серия 0 → 10 → 20): радиус ${ramp.r.join(' → ')}   висит ${ramp.life.join(' → ')} мс   ` +
    `раз в ${ramp.gap.join(' → ')} мс   ` + (rampBad.length ? '✗ НЕ ТО: ' + rampBad.join(', ') : 'ок'));

  console.log(`стрик доходил до ${maxStreak}   поцелуйных зон замечено ${kissSeen}   ` +
              (closedWithKiss ? `✗ ПОЦЕЛУЙ ПРИ НУЛЕВОМ СТРИКЕ: ${closedWithKiss} кадров`
                              : 'при нулевом стрике поцелуев не было — правило держится'));
  console.log(`начислено: шкала греха ${res.sin}   поцелуи ${res.kiss}   золото ${res.gold}`);

  // ---------- ПОРОГ ГОЛОДА ----------
  // Главное правило антифарма, и проверять его надо в обе стороны: сытому
  // червю не платят И не спавнят поцелуйных зон, голодному — платят целиком,
  // без всяких долей.
  const gate = await page.evaluate(() => {
    const out = {};
    const was = PrideMinigame.phase;
    ['сыт', 'голоден'].forEach((label, i) => {
      GameState.setSinValue('pride', i ? 20 : 100);
      PrideMinigame.params = Backend.prideRun();
      PrideMinigame.phase = 'run';
      PrideMinigame.streak = 5;
      PrideMinigame.clearTargets();
      // Сорок попыток: доля поцелуйных зон 1 из 4, и ни одной при сытом черве
      // быть не должно ни разу.
      for (let n = 0; n < 40; n++) PrideMinigame.spawnTarget();
      out[label] = {
        платят: PrideMinigame.params.pays,
        поцелуйных: PrideMinigame.targets.filter(t => t.kiss).length
      };
      PrideMinigame.clearTargets();
    });
    PrideMinigame.phase = was;
    return out;
  });
  const gateOk = !gate['сыт'].платят && !gate['сыт'].поцелуйных &&
                 gate['голоден'].платят && gate['голоден'].поцелуйных > 0;
  console.log(`порог: сыт — платят ${gate['сыт'].платят}, поцелуйных зон ${gate['сыт'].поцелуйных};  ` +
              `голоден — платят ${gate['голоден'].платят}, поцелуйных ${gate['голоден'].поцелуйных}   ` +
              (gateOk ? 'правило держится' : '✗ ПОРОГ НЕ РАБОТАЕТ'));

  // Начисление при сытом черве: шкала закрывается, кошелёк не трогается.
  const fed = await page.evaluate(async () => {
    GameState.setSinValue('pride', 100);
    // Кошелёк — в поцелуях целиком: жетоны ×10 плюс остаток.
    const total = () => GameState.currency('pride_token') * 10 + GameState.currency('pride_kiss');
    const before = total();
    await Backend.minigameResult({ sin: 'pride', mode: 'parade', outcome: 'win',
                                   meta: { kisses: 14, hits: 20, misses: 0 } });
    return { before, after: total(),
             шкала: Math.round(GameState.sinValue('pride')) };
  });
  console.log(`сытый выход: собрал 14, кошелёк ${fed.before} → ${fed.after}, шкала ${fed.шкала}   ` +
              (fed.before === fed.after && fed.шкала === 100
                ? 'не заплатили, но шкалу закрыли' : '✗ НЕ ТО'));

  // ---------- РАЗМЕН 10 ПОЦЕЛУЕВ = ЖЕТОН ----------
  // Поцелуи не копятся россыпью: начисленное складывается в жетоны сразу,
  // остаток 0..9 — заполненность жетона-кошелька. И старый сейв, где
  // поцелуи лежали сотнями, переводится миграцией, а не обнуляется.
  const exch = await page.evaluate(() => {
    const t0 = GameState.currency('pride_token'), k0 = GameState.currency('pride_kiss');
    Backend.grantCurrency('pride_kiss', 23);
    const t1 = GameState.currency('pride_token'), k1 = GameState.currency('pride_kiss');
    const okGrant = (t1 * 10 + k1) === (t0 * 10 + k0 + 23) && k1 < 10;
    const save = JSON.parse(JSON.stringify(GameState.data));
    GameState.data.schema_version = 2;
    GameState.data.currencies.pride_kiss = 345;
    GameState.data.currencies.pride_token = 1;
    GameState.migrate();
    const okMig = GameState.currency('pride_token') === 35 && GameState.currency('pride_kiss') === 5;
    GameState.data = save;
    GameState.save();
    return { okGrant, okMig, k1 };
  });
  console.log(`размен: +23 поцелуя → остаток ${exch.k1}  ${exch.okGrant ? 'сложились в жетоны' : '✗ НЕ СЛОЖИЛИСЬ'}   ` +
              `миграция 345💋+1👑 → ${exch.okMig ? '35👑 5💋' : '✗ НЕ ТО'}`);

  // ---------- ПОКУПКА ----------
  // Проверяем не «списались ли деньги», а то, ради чего покупка существует:
  // числа следующего выхода обязаны стать другими.
  const buy = await page.evaluate(() => {
    Backend.grantCurrency('pride_token', 30);
    const before = Backend.prideRun();
    const a = Backend.buyUpgrade('crowd', 'pride');
    const b = Backend.buyUpgrade('car', 'pride');
    const c = Backend.buyUpgrade('carpet', 'pride');
    PrideMinigame.resetRun();
    const after = Backend.prideRun();
    return { ok: a.ok && b.ok && c.ok, before, after, wallet: GameState.currency('pride_token') };
  });
  console.log(`покупка: интервал ${buy.before.spawnMs} → ${buy.after.spawnMs} мс   ` +
              `потолок ×${buy.before.multCap} → ×${buy.after.multCap}   ` +
              `радиус ${buy.before.radius} → ${buy.after.radius}   осталось 👑 ${buy.wallet}`);

  // ---------- НАРЯД ----------
  // Проверяется не «списались ли жетоны», а то, ради чего наряд есть:
  // купленное надевается и оказывается НА ТЕЛЕ — в самой мини-игре и в
  // комнате, то есть везде.
  const dress = await page.evaluate(() => {
    Backend.grantCurrency('pride_token', 300);
    const buy = Backend.buyWardrobe('top-hat');
    PrideMinigame.refreshWorm();
    return { ok: buy.ok, надето: GameState.data.cosmetics.hat };
  });
  await page.waitForTimeout(600);
  const onBody = await page.evaluate(() => ({
    вИгре: document.querySelectorAll('#pr-worm [data-cosmetic]').length,
    вКомнате: document.querySelectorAll('#worm-stage [data-cosmetic]').length
  }));
  console.log(`наряд: куплен ${dress.ok}, надет «${dress.надето}», ` +
              `на червe в игре ${onBody.вИгре}, в комнате ${onBody.вКомнате}`);

  // ---------- ВИТРИНА ПО СЛОТАМ И ИНВЕНТАРЬ СЛОТА ----------
  // Проверяется не «нарисовалось ли», а два правила раскладки: на полке
  // лежат предметы ТОЛЬКО своего слота, а в инвентаре последняя строка —
  // всегда «ничего», сколько бы вещей ни было куплено.
  const shop = await page.evaluate(() => {
    PrideMinigame.openSlot = null;
    PrideMinigame.storeOpen = true;
    const out = { полки: {} };
    const owned = GameState.data.wardrobe || {};
    PRIDE_WARDROBE.slots.forEach(sl => {
      PrideMinigame.storeTab = sl.key;
      PrideMinigame.renderStore();
      const ids = [...document.querySelectorAll('.pr-item')].map(e => e.dataset.item);
      const ждём = PRIDE_WARDROBE.items
        .filter(i => i.slot === sl.key && !owned[i.id]).map(i => i.id);
      // Полка обязана показывать РОВНО некупленное своего слота: ни чужого
      // слота, ни того, за что уже заплачено (иначе витрина работает второй
      // раздевалкой — тап по своей же шляпе её надевает).
      out.полки[sl.key] = ids.join() === ждём.join();
    });
    PrideMinigame.storeTab = 'boost';
    PrideMinigame.renderStore();
    out.прокачка = document.querySelectorAll('.pr-boost').length;
    PrideMinigame.storeOpen = false;
    return out;
  });
  const shelvesOk = Object.values(shop.полки).every(Boolean) && shop.прокачка === 3;
  console.log(`витрина: полок ${Object.keys(shop.полки).length}, на каждой ровно некупленное ` +
              `своего слота ${Object.values(shop.полки).every(Boolean)}, ` +
              `линий прокачки ${shop.прокачка}   ` +
              (shelvesOk ? 'ок' : '✗ ПОЛКИ НЕ ТЕ'));

  // Полка, раскупленная целиком, обязана быть ПУСТОЙ — и не сломанной:
  // вместо карточек там галочка.
  const sold = await page.evaluate(() => {
    PRIDE_WARDROBE.items.filter(i => i.slot === 'hat')
      .forEach(i => { GameState.data.wardrobe[i.id] = true; });
    PrideMinigame.storeOpen = true;
    PrideMinigame.storeTab = 'hat';
    PrideMinigame.renderStore();
    const out = { карточек: document.querySelectorAll('.pr-item').length,
                  галочка: !!document.querySelector('.pr-shelf-done') };
    PrideMinigame.storeOpen = false;
    PrideMinigame.renderStore();
    return out;
  });
  console.log(`раскупленная полка: карточек ${sold.карточек}, галочка ${sold.галочка}   ` +
              (!sold.карточек && sold.галочка ? 'ок' : '✗ НЕ ТО'));

  const inv = await page.evaluate(() => {
    // Пустой шкаф: в слоте, где ничего не куплено, строка должна быть одна.
    const empty = (() => {
      PrideMinigame.openSlot = 'tailTip';
      PrideMinigame.renderStore();
      return [...document.querySelectorAll('.pr-slot-item')].map(e => e.dataset.slotItem);
    })();
    // Полный: две шляпы + «ничего», и «ничего» — последняя строка.
    Backend.buyWardrobe('shades');
    PrideMinigame.openSlot = 'hat';
    PrideMinigame.renderStore();
    const rows = [...document.querySelectorAll('.pr-slot-item')].map(e => e.dataset.slotItem);
    // Сколько строк ждём — из каталога, а не числом: в гнезде макушки было
    // по одной вещи, потом добавили корону, и проверка «ровно две строки»
    // молча стала ложной.
    const ждём = PRIDE_WARDROBE.items.filter(i => i.slot === 'hat' && GameState.data.wardrobe[i.id]).length + 1;
    // Выбор пустой строки = снять.
    PrideMinigame.pickSlotItem('');
    const afterNude = GameState.data.cosmetics.hat || null;
    PrideMinigame.openSlot = null;
    PrideMinigame.renderStore();
    return { empty, rows, afterNude, ждём };
  });
  // В гнезде макушки один предмет: очки уехали в своё гнездо, когда голову
  // разделили на четыре точки. Строк в шкафу = купленное плюс пустая.
  const invOk = inv.empty.length === 1 && inv.empty[0] === '' &&
                inv.rows.length === inv.ждём && inv.rows[inv.rows.length - 1] === '' &&
                inv.afterNude === null;
  console.log(`инвентарь гнезда: пустой шкаф — строк ${inv.empty.length}; ` +
              `после покупки — строки [${inv.rows.join(', ')}]; пустая строка снимает ${inv.afterNude === null}   ` +
              (invOk ? 'ок' : '✗ НЕ ТО'));

  const bad = [];
  if (!dress.ok || dress.надето !== 'top-hat') bad.push('наряд не купился или не надет');
  if (!onBody.вИгре) bad.push('купленный наряд не появился на червe в игре');
  if (!onBody.вКомнате) bad.push('купленный наряд не появился на червe в комнате');
  if (res.phase !== 'done' && res.phase !== 'wardrobe') bad.push('выход не завершился сам');
  if (wardrobe.фаза !== 'wardrobe') bad.push('игра открылась не костюмерной');
  // Гнёзд семь: четыре на голове (макушка, глаза, рот, уши), шея, верхняя
  // одежда на двух сегментах и кончик хвоста.
  if (wardrobe.слотов !== 7) bad.push(`гнёзд наряда ${wardrobe.слотов} вместо семи`);
  if (!wardrobe.старт || !wardrobe.магазин) bad.push('нет кнопки старта или магазина');
  if (Math.abs(sec - params.runMs / 1000) > 4) bad.push(`длина выхода ${sec} с вместо ${params.runMs / 1000}`);
  if (res.sin !== 100) bad.push('шкала греха не закрылась');
  if (!buy.ok) bad.push('покупка не прошла');
  if (buy.after.spawnMs >= buy.before.spawnMs) bad.push('массовка не участила зоны');
  if (buy.after.multCap <= buy.before.multCap) bad.push('машина не подняла потолок');
  if (buy.after.radius <= buy.before.radius) bad.push('дорожка не расширила зоны');
  if (accuracy > 0.9 && res.awarded < 8) bad.push('безошибочная игра принесла подозрительно мало');
  if (!exch.okGrant) bad.push('поцелуи не сложились в жетоны 10 к 1');
  if (!exch.okMig) bad.push('миграция не перевела старые поцелуи в жетоны');
  if (!res.purse) bad.push('нет жетона-шкалы в кошельке');
  if (rampBad.length) bad.push('разгон внутри серии: ' + rampBad.join(', '));
  if (!invOk) bad.push('список гнезда: не те строки или «ничего» не последняя');

  console.log(bad.length ? 'ПРОВАЛ:\n  ' + bad.join('\n  ') : 'ВСЁ СОШЛОСЬ');
  if (errors.length) { console.log('\nОШИБКИ:'); errors.forEach(e => console.log('  ' + e)); }

  await browser.close();
  process.exit(bad.length || errors.length ? 1 : 0);
})();
