const { chromium } = require('playwright');
const harness = require('./harness');

// ============ ПРОВЕРКА: САД ЛЕНИ И ЕГО СТЫК С КУХНЕЙ ============
// Сад и кухня — это ОДИН круг, а не две мини-игры:
//
//     сад растит продукт → продукт лежит в кладовой → кухня варит из него
//     блюдо → червь какает → какашка удобряет сад
//
// Каждое звено здесь проверяется отдельно, потому что рвётся круг тихо:
// продукт кладётся не в ту кладовую, потолок склада не работает, удобрение
// списывается, а час не снимается — всё это видно только числами.
//
// Отдельно проверяется главное требование инварианта 1: НИ ОДИН этап не
// «тикает». Время двигается отмоткой меток, как в самой игре, — тем же
// механизмом, что работает у шкал.
//
// Запуск (из корня, при поднятом `python3 -m http.server 8777`):
//     node tools/test-garden.js
(async () => {
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  const page = await browser.newPage(harness.viewport({ deviceScaleFactor: 2 }));
  await harness.prepare(page);
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  const say = console.log;

  await page.goto('http://127.0.0.1:8777/index.html');
  await page.waitForTimeout(2300);

  // Отмотка меток грядки назад — ровно то же, что делает машина времени в
  // debug-панели: двигаются метки в состоянии, а не системные часы.
  const rewind = (hours) => page.evaluate((h) => {
    GameState.data.garden.beds.forEach(b => { if (b.at) b.at -= h * 3600000; });
    GameState.save();
  }, hours);

  const bed = () => page.evaluate(() => JSON.stringify(GameState.data.garden.beds[0]));
  const act = (i, a, o) => page.evaluate(([i, a, o]) => JSON.stringify(Backend.gardenAct(i, a, o)), [i, a, o || null]);

  say('грядок на участке: ' + await page.evaluate(() => GameState.data.garden.beds.length) +
      ', открыто: ' + await page.evaluate(() => GameState.data.garden.beds.filter(b => b.stage !== 'locked').length) +
      ', семян: ' + await page.evaluate(() =>
          Object.keys(GameState.data.garden.seeds).map(k => k + ':' + GameState.data.garden.seeds[k]).join(' ')));

  // ---------- ЦИКЛ ГРЯДКИ ----------
  // Порядок жёсткий: сначала лунка лопатой, только потом семя. Проверяется
  // именно отказ — «посеял в нетронутую землю» должен быть невозможен, иначе
  // лопата снова окажется декорацией.
  say('\n--- цикл грядки ---');
  say('посев без лунки: ' + await act(0, 'sow', { species: 'potato' }) + '  (ok:false — верно)');
  say('лунка: ' + await act(0, 'dig'));
  say('посев:  ' + await act(0, 'sow', { species: 'potato' }));
  say('полив:  ' + await act(0, 'water'));
  say('состояние: ' + await bed());
  say('часов ждать: ' + await page.evaluate(() =>
      (Backend.gardenLeft(GameState.data.garden.beds[0]) / 3600000).toFixed(2)));

  // Прополоть раньше срока нельзя: этап 1 идёт оффлайн и часами.
  say('прополка раньше срока: ' + await act(0, 'weed'));

  await rewind(3);
  await page.evaluate(() => Backend.gardenSettle());
  say('после отмотки 3 ч: ' + await bed());

  say('прополка: ' + await act(0, 'weed'));
  say('минут ждать: ' + await page.evaluate(() =>
      (Backend.gardenLeft(GameState.data.garden.beds[0]) / 60000).toFixed(1)));
  say('сбор раньше срока: ' + await act(0, 'harvest'));

  await rewind(1);
  await page.evaluate(() => Backend.gardenSettle());
  const before = await page.evaluate(() => GameState.data.pantry.potato || 0);
  say('сбор: ' + await act(0, 'harvest'));
  const after = await page.evaluate(() => GameState.data.pantry.potato || 0);
  say('картошки в кладовой: ' + before + ' → ' + after + (after === before + 1 ? '  ✓' : '  ✗ ПЛОД НЕ ДОЕХАЛ'));

  // ---------- УДОБРЕНИЕ ----------
  say('\n--- удобрение: какашка снимает час ---');
  await page.evaluate(() => { GameState.addCurrency('dung', 5); GameState.save(); });
  await act(0, 'dig');
  await act(0, 'sow', { species: 'herb' });
  await act(0, 'water');
  const h0 = await page.evaluate(() => Backend.gardenLeft(GameState.data.garden.beds[0]) / 3600000);
  const dung0 = await page.evaluate(() => GameState.currency('dung'));
  await act(0, 'fertilize');
  const h1 = await page.evaluate(() => Backend.gardenLeft(GameState.data.garden.beds[0]) / 3600000);
  const dung1 = await page.evaluate(() => GameState.currency('dung'));
  say('ждать было ' + h0.toFixed(2) + ' ч, стало ' + h1.toFixed(2) + ' ч' +
      (Math.abs((h0 - h1) - 1) < 0.01 ? '  ✓ час снят' : '  ✗ ЧАС НЕ СНЯЛСЯ'));
  say('какашек ' + dung0 + ' → ' + dung1 + (dung1 === dung0 - 1 ? '  ✓ списана' : '  ✗ НЕ СПИСАЛАСЬ'));

  // Скипнуть можно хоть весь этап.
  await act(0, 'fertilize');
  await act(0, 'fertilize');
  say('после трёх удобрений: ' + await bed());

  // ---------- ПОТОЛОК СКЛАДА ----------
  say('\n--- потолок склада ---');
  const cap = await page.evaluate(() => Backend.pantryCap());
  await page.evaluate((c) => { GameState.data.pantry.potato = c; GameState.save(); }, cap);
  const put = await page.evaluate(() => Backend.pantryStore('potato', 1));
  say('потолок ' + cap + ', кладём ещё один → влезло ' + put +
      (put === 0 ? '  ✓ склад не резиновый' : '  ✗ ПОТОЛОК НЕ РАБОТАЕТ'));

  // ---------- ШКАЛА ЛЕНИ ----------
  // Лень — единственный грех, который наполняется и САМИМ ПРЕБЫВАНИЕМ на
  // экране: минута безделья закрывает шкалу целиком. Проверяется, что
  // пребывание считается ФОРМУЛОЙ от метки (инвариант 1), а не тикает: метку
  // отматываем на полминуты и ждём ровно половину шкалы.
  say('\n--- шкала лени: пребывание и действия ---');
  await page.evaluate(() => { GameState.setSinValue('sloth', 0); GameState.save(); });
  const half = await page.evaluate(() => {
    const r = Backend.slothWatch(GameTime.now() - 30000);   // «полминуты в саду»
    return Math.round(r.fill);
  });
  say('полминуты пребывания: +' + half + (Math.abs(half - 50) <= 2 ? '  ✓ половина шкалы' : '  ✗ НЕ ТА СКОРОСТЬ'));

  await page.evaluate(() => { GameState.setSinValue('sloth', 0); GameState.save(); });
  const s1 = await page.evaluate(() => Math.round(GameState.sinValue('sloth')));
  await act(1, 'dig');
  const s2 = await page.evaluate(() => Math.round(GameState.sinValue('sloth')));
  say('одно действие:        ' + s1 + ' → ' + s2 + (s2 - s1 === 20 ? '  ✓ пятая часть шкалы' : '  ✗ ДЕЙСТВИЕ НЕ СЧИТАЕТСЯ'));

  // Живьём: открытый сад сам наполняет шкалу, закрытый — нет.
  await page.evaluate(() => { GameState.setSinValue('sloth', 0); GameState.save(); GameManager.handleSinAction('sloth'); });
  await page.waitForTimeout(2400);
  const live = await page.evaluate(() => Math.round(GameState.sinValue('sloth')));
  await page.evaluate(() => SlothMinigame.close());
  const afterClose = await page.evaluate(() => Math.round(GameState.sinValue('sloth')));
  await page.waitForTimeout(1500);
  const idle = await page.evaluate(() => Math.round(GameState.sinValue('sloth')));
  say('две секунды в саду:   0 → ' + live + (live >= 2 ? '  ✓ капает' : '  ✗ ПРЕБЫВАНИЕ НЕ СЧИТАЕТСЯ'));
  say('полторы вне сада:     ' + afterClose + ' → ' + idle + (idle <= afterClose ? '  ✓ вне сада не капает' : '  ✗ КАПАЕТ ЗАКРЫТЫМ'));

  // ---------- ПАЛЬЦЕМ ПО ЭКРАНУ ----------
  // Всё, что выше, дёргает Backend напрямую. Здесь проверяется ровно то, что
  // делает игрок: приносит инструмент, а потом РАБОТАЕТ им — дёргает лопату,
  // приминает землю, водит граблями. Именно тут ломается тихо: подсчёт
  // движений, зоны захвата и таблица «что чем» живут отдельно от правил и
  // разъезжаются молча.
  say('\n--- пальцем по экрану ---');
  await page.evaluate(() => {
    GameState.data.garden.beds.forEach((b, i) => Object.assign(b, {
      stage: i === 0 ? 'locked' : 'empty', species: null, seed: 0, at: null, skipped: 0
    }));
    GameState.data.garden.seeds = { potato: 9 };
    GameState.setSinValue('sloth', 0);
    GameState.save();
    GameManager.handleSinAction('sloth');
  });
  await page.waitForTimeout(700);

  // Полки с инструментами нет: инструмент встаёт в работу по нажатию на
  // значок над грядкой. Внизу — одна кнопка магазина.
  const bottom = await page.evaluate(() => ({
    tools: document.querySelectorAll('#gd-fg .gd-tool').length,
    shop: document.querySelectorAll('#gd-fg-shop .gd-shop-btn').length
  }));
  say('низ экрана: инструментов ' + bottom.tools + ', кнопок магазина ' + bottom.shop +
      (bottom.tools === 0 && bottom.shop === 1 ? '  ✓ только магазин' : '  ✗ НЕ ТАК'));

  // Куда целиться пальцем: землю грядки берём из координат сцены, а не из
  // габаритов группы — значок над кустом уводит её центр в небо.
  // Через SvgSpace и сдвиг камеры, а не через getScreenCTM: прогон,
  // считающий матрицей, промахнётся вместе с ней и обвинит игру
  // (см. tools/harness.js).
  const bedPoint = (i, dy) => page.evaluate(([i, dy]) => {
    // Перевод «сцена → экран» берётся у САМОЙ ИГРЫ (toStagePoint): камера у
    // сада не только ездит, но и приближена, и списанная сюда формула
    // разъехалась бы с ней при первой же правке зума.
    const p = SlothMinigame.toStagePoint(GARDEN_ART.bedX(i), GARDEN_ART.SOIL_Y - 12);
    const q = SvgSpace.toClient(document.getElementById('gd-svg'), p.x, p.y);
    return { x: q.x, y: q.y + (dy || 0) };
  }, [i, dy || 0]);
  // Значок над грядкой — кнопка: на нём то, что грядка просит.
  const badgePoint = (i) => page.evaluate((i) => {
    const g = document.querySelector(`#gd-bed-${i} .gd-need`);
    if (!g) return null;
    const r = g.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, i);
  const stageOf = (i) => page.evaluate((i) => GameState.data.garden.beds[i].stage, i);
  const workOf = () => page.evaluate(() => SlothMinigame.work
    ? SlothMinigame.work.action + ' ' + SlothMinigame.work.done + '/' + SlothMinigame.work.need : 'нет');
  // Камера — обязательный шаг: грядки со второй стоят за краем экрана, и клик
  // по ним уходит мимо окна. Один раз это уже выглядело как «код не работает».
  const lookAt = async (i) => {
    await page.evaluate((i) => SlothMinigame.setCam(GARDEN_ART.camXForBed(i)), i);
    await page.waitForTimeout(200);
  };

  // Нажать на значок — это ТОЛЬКО начало работы: инструмент встаёт в
  // рабочее положение, грядка при этом не меняется.
  const tapBadge = async (bed) => {
    const a = await badgePoint(bed);
    if (!a) return false;
    await page.mouse.click(a.x, a.y);
    await page.waitForTimeout(300);
    return true;
  };
  // ---------- МЕШОК С СЕМЕНАМИ ----------
  // Открывается нажатием на семечко над вскопанной грядкой.
  const sackOpen = () => page.evaluate(() => !!SlothMinigame.sackOpen);
  const tapSack = async () => {
    await tapBadge(0);
    return await sackOpen();
  };
  // Выбрать семечко: мешок закрывается, семечко ложится в лунку той
  // грядки, для которой мешок открыли, — дальше игрок приминает землю.
  const seedFromSack = async (key) => {
    const cell = await page.evaluate((key) => {
      const g = document.querySelector(`#gd-fg-sack .gd-sack-cell[data-key="${key}"]`);
      if (!g) return null;
      const r = g.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, key);
    if (!cell) return 'нет ячейки ' + key;
    await page.mouse.click(cell.x, cell.y);
    await page.waitForTimeout(300);
    return 'ок';
  };

  // Сама работа: движения ТУДА-СЮДА по нужной оси. Засчитывается разворот с
  // достаточным размахом — ни длинный свайп в одну сторону, ни дрожание
  // работой не считаются.
  const strokes = async (bed, n, axis, len) => {
    const p = await bedPoint(bed, -60);
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    for (let k = 0; k <= n; k++) {
      const s = k % 2 === 0 ? 1 : -1;
      if (axis === 'y') await page.mouse.move(p.x, p.y + s * len, { steps: 4 });
      else await page.mouse.move(p.x + s * len, p.y, { steps: 4 });
      await page.waitForTimeout(40);
    }
    await page.mouse.up();
    await page.waitForTimeout(650);
  };
  // Один длинный свайп в одну сторону — это НЕ работа: так весь этап
  // проскакивался за долю секунды одним махом.
  const longSwipe = async (bed, axis, len) => {
    const p = await bedPoint(bed, -60);
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    if (axis === 'y') await page.mouse.move(p.x, p.y - len, { steps: 12 });
    else await page.mouse.move(p.x + len, p.y, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(400);
  };

  // ---------- ЗАВАЛ СТОИТ ЖЕТОНА ----------
  await lookAt(0);
  const p0 = await bedPoint(0);
  await page.mouse.click(p0.x, p0.y);
  await page.waitForTimeout(300);
  say('завал без жетона:  работа «' + await workOf() + '», грядка ' + await stageOf(0) +
      (await workOf() === 'нет' ? '  ✓ не начали' : '  ✗ РАЗГРЕБАЕМ БЕСПЛАТНО'));
  // Кладём РОВНО столько, сколько просит завал, и спрашиваем цену у самой
  // игры: она растёт с каждой открытой грядкой, и вписанная сюда единица
  // молча превращала весь прогон в «ничего не работает».
  await page.evaluate(() => {
    const c = Backend.gardenBedCost();
    Backend.award({ currencies: {} }, c.currency, c.amount, 'test');
    GameState.save();
  });
  await page.mouse.click(p0.x, p0.y);
  await page.waitForTimeout(250);
  say('завал с жетоном:   работа «' + await workOf() + '»' +
      (await workOf() !== 'нет' ? '  ✓ начали' : '  ✗ НЕ НАЧАЛИ'));
  await strokes(0, 22, 'x', 60);
  const token = await page.evaluate(() => GameState.currency('sloth_token'));
  say('после разбора:     ' + await stageOf(0) + ', жетонов ' + token +
      (await stageOf(0) === 'empty' && token === 0 ? '  ✓ разобрано, жетон списан' : '  ✗ НЕ ТАК'));

  // ---------- ЛУНКА ДЁРГАНЬЕМ ЛОПАТЫ ----------
  await tapBadge(0);
  say('нажали на лопату:  работа «' + await workOf() + '», грядка ' + await stageOf(0) +
      (await stageOf(0) === 'empty' ? '  ✓ встала в работу, но не сработала' : '  ✗ СРАБОТАЛА САМА'));
  // Длинный свайп в одну сторону работой не считается — иначе весь этап
  // проскакивал за долю секунды одним махом.
  await longSwipe(0, 'y', 300);
  say('длинный свайп:     работа «' + await workOf() + '»' +
      ((await workOf()).endsWith('0/20') ? '  ✓ не засчитан' : '  ✗ ОДНИМ МАХОМ'));
  await strokes(0, 6, 'y', 50);
  const midway = await workOf();
  await strokes(0, 16, 'y', 50);
  say('дёргаем лопату:    ' + midway + ' → ' + await stageOf(0) +
      (await stageOf(0) === 'dug' ? '  ✓ лунка' : '  ✗ ЛУНКА НЕ ВЫКОПАНА'));

  // ---------- ПОСЕВ ИЗ МЕШКА ----------
  say('тап по мешку: ' + (await tapSack() ? 'открылся  ✓' : '✗ НЕ ОТКРЫЛСЯ'));
  // Тап мимо закрывает: крестика у мешка нет и не будет.
  // Мимо — это НЕБО НАД ТЕКУЩЕЙ грядкой, а не соседняя грядка: камера
  // приближена, соседней в кадре нет вовсе, и тап по её координатам уходил
  // за окно — мешок оставался открытым, а за ним сыпался весь остаток
  // прогона.
  const away = await bedPoint(0, -330);
  await page.mouse.click(away.x, away.y);
  await page.waitForTimeout(200);
  say('тап мимо мешка: ' + (await sackOpen() ? '✗ ОСТАЛСЯ ОТКРЫТ' : 'закрылся  ✓'));
  await tapSack();
  const cells = await page.evaluate(() =>
    Array.from(document.querySelectorAll('#gd-fg-sack .gd-sack-cell')).map(g => g.dataset.key).join(','));
  say('в мешке: ' + cells + (cells.split(',')[0] === 'grass' ? '  ✓ трава первой, места закреплены' : '  ✗ ПОРЯДОК ЯЧЕЕК ПЛЫВЁТ'));
  const seedsBefore = await page.evaluate(() => GameState.data.garden.seeds.potato || 0);
  say('взяли картошку: ' + await seedFromSack('potato') +
      ', мешок ' + (await sackOpen() ? '✗ ОСТАЛСЯ ОТКРЫТ' : 'закрылся  ✓'));

  // ---------- ПЕРЕВЫБОР СЕМЕЧКИ ----------
  // Пока прикоп не начался всерьёз, у кольца висит мешочек: промахнулся
  // видом — открыл и взял другой. Одно засчитанное движение прощается,
  // со второго мешочка нет.
  const repick = () => page.evaluate(() => {
    const g = document.querySelector('#gd-bed-0 .gd-repick');
    if (!g || getComputedStyle(g).opacity === '0') return null;
    const r = g.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  const speciesNow = () => page.evaluate(() => SlothMinigame.work && SlothMinigame.work.opts ? SlothMinigame.work.opts.species : null);
  const sackChip = await repick();
  say('мешочек перевыбора: ' + (sackChip ? 'есть  ✓' : '✗ НЕТ'));
  if (sackChip) {
    await page.mouse.click(sackChip.x, sackChip.y);
    await page.waitForTimeout(300);
    const st = await page.evaluate(() => ({ open: !!SlothMinigame.sackOpen, work: !!SlothMinigame.work }));
    say('тап по мешочку: мешок ' + (st.open ? 'открыт' : 'закрыт') + ', работа ' + (st.work ? 'осталась' : 'снята') +
        (st.open && !st.work ? '  ✓' : '  ✗ НЕ ПЕРЕВЫБРАТЬ'));
    await seedFromSack('grass');
    say('взяли траву вместо картошки: ' + await speciesNow() + ((await speciesNow()) === 'grass' ? '  ✓' : '  ✗'));
    await strokes(0, 1, 'x', 56);
    const one = await repick();
    say('одно движение (' + await workOf() + '): мешочек ' + (one ? 'есть  ✓ прощается' : '✗ ПРОПАЛ'));
    if (one) {
      await page.mouse.click(one.x, one.y);
      await page.waitForTimeout(300);
      await seedFromSack('potato');
      say('снова картошка: ' + await speciesNow() + ', работа «' + await workOf() + '»' +
          ((await speciesNow()) === 'potato' && (await workOf()).endsWith('0/20') ? '  ✓ прикоп заново' : '  ✗'));
    }
  }

  // Мелкое дрожание работой не считается: иначе действие делается само.
  await strokes(0, 8, 'x', 6);
  say('дрожание пальцем:  работа «' + await workOf() + '»' +
      ((await workOf()).endsWith('0/20') ? '  ✓ не засчитано' : '  ✗ ЗАСЧИТАНО'));
  await strokes(0, 2, 'x', 56);
  say('два движения (' + await workOf() + '): мешочек ' + (await repick() ? '✗ ВСЁ ЕЩЁ ВИСИТ' : 'пропал  ✓'));
  await strokes(0, 22, 'x', 56);
  const seedsAfter = await page.evaluate(() => GameState.data.garden.seeds.potato || 0);
  say('приминаем землю:   ' + await stageOf(0) +
      (await stageOf(0) === 'sown' ? '  ✓ посеяно' : '  ✗ НЕ ПОСЕЯНО'));
  say('семечек картошки:  ' + seedsBefore + ' → ' + seedsAfter +
      (seedsAfter === seedsBefore - 1 ? '  ✓ потрачена' : '  ✗ СЕМЕНА БЕСКОНЕЧНЫ'));

  // ---------- ПОЛИВ УДЕРЖАНИЕМ ----------
  // Нажатие на лейку ставит её над грядкой, и она льёт, пока палец держат.
  // Отпустил — налитое осталось, нажал снова (где угодно над грядкой) —
  // льёт дальше; долил — полито, лейка ушла.
  const hold = async (bed, ms) => {
    const a = (await badgePoint(bed)) || (await bedPoint(bed, -240));
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.waitForTimeout(ms);
    const st = await page.evaluate((i) => ({
      stage: GameState.data.garden.beds[i].stage,
      live: SlothMinigame.streamLive()
    }), bed);
    await page.mouse.up();
    await page.waitForTimeout(700);
    return st;
  };

  const need = await page.evaluate(() => Backend.gardenPourMs());
  const early = await hold(0, Math.round(need * 0.35));
  const kept = await page.evaluate(() => SlothMinigame.work ? Math.round(SlothMinigame.work.done) : -1);
  say('держим треть срока:' + early.stage + ', струя из ' + early.live + ' шариков, налито ' + kept + ' мс' +
      (early.stage === 'sown' && early.live > 0 && kept > 0 ? '  ✓ льётся, но не полито, налитое осталось' : '  ✗ ПОЛИВ НЕ ТАК'));
  const full = await hold(0, need + 500);
  say('держим ещё:        ' + full.stage + (full.stage === 'growing' ? '  ✓ полито' : '  ✗ НЕ ПОЛИТО'));
  const cleaned = await page.evaluate(() => ({
    can: document.querySelectorAll('#gd-fg-can > *').length,
    live: SlothMinigame.streamLive()
  }));
  say('после долива:      лейка ушла: ' + (cleaned.can === 0) + ', струя: ' + cleaned.live +
      (cleaned.can === 0 && cleaned.live === 0 ? '  ✓ прибрано' : '  ✗ ОСТАЛСЯ МУСОР'));

  // Ступени лейки: ранние сокращают полив, поздние — часы роста.
  const tiers = await page.evaluate(() => {
    const out = [];
    for (let i = 0; i < GARDEN.CAN_TIERS.length; i++) {
      GameState.data.garden.tools.can = i;
      out.push(Backend.gardenPourMs() + 'мс/' + Backend.canTier().hours + 'ч');
    }
    GameState.data.garden.tools.can = 0;
    return out;
  });
  say('ступени лейки:     ' + tiers.join('  '));

  // ---------- ПРОПОЛКА И СБОР ----------
  await page.evaluate(() => {
    const b = GameState.data.garden.beds[0];
    b.at -= 4 * 3600000; GameState.save(); Backend.gardenSettle(); SlothMinigame.render();
  });
  await page.waitForTimeout(250);
  await tapBadge(0);
  // Грабли тянут К СЕБЕ, то есть вверх-вниз: ось работы обязана совпадать с
  // тем, куда движется инструмент на картинке.
  await strokes(0, 22, 'y', 50);
  say('тянем грабли:      ' + await stageOf(0) +
      (await stageOf(0) === 'ripening' ? '  ✓ прополото' : '  ✗ НЕ ПРОПОЛОТО'));

  await page.evaluate(() => {
    const b = GameState.data.garden.beds[0];
    b.at -= 60 * 60000; GameState.save(); Backend.gardenSettle(); SlothMinigame.render();
  });
  await page.waitForTimeout(250);
  // Сбор — рывок ВВЕРХ, а не тап: короткого движения мало.
  const rp = await bedPoint(0, -40);
  await page.mouse.move(rp.x, rp.y); await page.mouse.down();
  await page.mouse.move(rp.x, rp.y - 20, { steps: 3 });
  const shortPull = await stageOf(0);
  await page.mouse.move(rp.x, rp.y - 140, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(700);
  say('короткий рывок:    ' + shortPull + (shortPull === 'ripe' ? '  ✓ мало' : '  ✗ СОРВАЛОСЬ САМО'));
  say('полный рывок:      ' + await stageOf(0) +
      (await stageOf(0) === 'empty' ? '  ✓ собрано' : '  ✗ НЕ СОБРАНО'));
  const sh = await page.evaluate(() => GameState.currency('sloth_shard'));
  say('осколков за урожай: ' + sh + (sh >= 1 ? '  ✓ капнул' : '  ✗ НЕ КАПНУЛ'));

  // ---------- ТРАВА: БЕСКОНЕЧНАЯ СЕМЕЧКА ----------
  // Аналог пищеблока: потребность закрывает, экономику не двигает. Проверяем
  // ровно это — сено даёт вдвое больше, плода и осколка не даёт вовсе, а
  // семечка на неё не тратится.
  const grass = await page.evaluate(() => {
    const b = GameState.data.garden.beds[0];
    const before = { hay: GameState.currency('hay'), shard: GameState.currency('sloth_shard'),
                     pantry: JSON.stringify(GameState.data.pantry) };
    Object.assign(b, { stage: 'dug', species: null, seed: 0, at: null, skipped: 0 });
    const sow = Backend.gardenAct(0, 'sow', { species: 'grass' });
    Object.assign(b, { stage: 'ripe' });
    const cut = Backend.gardenAct(0, 'harvest');
    return {
      бесконечна: Backend.gardenSeedCount('grass') === Infinity,
      посев: sow.ok,
      сено: GameState.currency('hay') - before.hay,
      осколок: GameState.currency('sloth_shard') - before.shard,
      кладовая: JSON.stringify(GameState.data.pantry) === before.pantry ? 'не тронута' : 'ИЗМЕНИЛАСЬ'
    };
  });
  say('трава: ' + JSON.stringify(grass) +
      (grass.бесконечна && grass.сено === 2 && grass.осколок === 0 && grass.кладовая === 'не тронута'
        ? '  ✓ пищеблок сада' : '  ✗ ТРАВА ДВИГАЕТ ЭКОНОМИКУ'));

  // Сено капает и с плодового — вдвое меньше.
  const hayFruit = await page.evaluate(() => {
    const b = GameState.data.garden.beds[0];
    const before = GameState.currency('hay');
    GameState.data.garden.seeds.potato = 5;
    Object.assign(b, { stage: 'dug', species: null, seed: 0, at: null, skipped: 0 });
    Backend.gardenAct(0, 'sow', { species: 'potato' });
    Object.assign(b, { stage: 'ripe' });
    Backend.gardenAct(0, 'harvest');
    return GameState.currency('hay') - before;
  });
  say('сено с плодового:  ' + hayFruit + (hayFruit === 1 ? '  ✓ вдвое меньше травы' : '  ✗ НЕ ТО'));

  // Возврат семечки — редкий и ступенчатый.
  const ret = await page.evaluate(() => {
    const out = [];
    for (let lvl = 0; lvl < GARDEN.SEED_TIERS.length; lvl++) {
      GameState.data.garden.tools.seed = lvl;
      out.push(Math.round(Backend.gardenSeedReturn() * 100) + '%');
    }
    GameState.data.garden.tools.seed = 0;
    // Сто сборов подряд: сколько семечек вернулось на самом деле.
    let back = 0;
    const b = GameState.data.garden.beds[0];
    for (let n = 0; n < 200; n++) {
      GameState.data.garden.seeds.potato = 5;
      Object.assign(b, { stage: 'dug', species: null, seed: 0, at: null, skipped: 0 });
      Backend.gardenAct(0, 'sow', { species: 'potato' });   // 5 → 4
      Object.assign(b, { stage: 'ripe' });
      if (Backend.gardenAct(0, 'harvest').seedBack) back++;
    }
    return { ступени: out.join(' '), из200: back };
  });
  say('возврат семечки:   ' + JSON.stringify(ret) +
      (ret.из200 > 5 && ret.из200 < 40 ? '  ✓ около десятой части' : '  ✗ ШАНС НЕ ТОТ'));

  // Три осколка складываются в жетон сами — как у гнева и кухни.
  const made = await page.evaluate(() => {
    GameState.data.currencies.sloth_shard = 0;
    GameState.data.currencies.sloth_token = 0;
    Backend.award({ currencies: {} }, 'sloth_shard', 3, 'test');
    Backend.settleExchange(null, null);
    return GameState.currency('sloth_token') + 'ж/' + GameState.currency('sloth_shard') + 'о';
  });
  say('три осколка:       ' + made + (made === '1ж/0о' ? '  ✓ сложились в жетон' : '  ✗ РАЗМЕН НЕ РАБОТАЕТ'));

  // ---------- УДОБРЕНИЕ ТОЖЕ РУКАМИ ----------
  // Какашку не кладут на грядку, её РАСТИРАЮТ: то же правило, что и у
  // остальных действий. Предложение — диск с какашкой у часов роста;
  // нажатие по часам ставит её в работу.
  await page.evaluate(() => {
    const b = GameState.data.garden.beds[0];
    Object.assign(b, { stage: 'growing', species: 'potato', seed: 5, at: GameTime.now(), skipped: 0 });
    GameState.addCurrency('dung', 3);
    GameState.save(); SlothMinigame.render();
  });
  await page.waitForTimeout(250);
  const chip = await page.evaluate(() => !!document.querySelector('#gd-bed-0 .gd-dung-chip'));
  say('какашка у часов:   ' + (chip ? 'есть  ✓' : '✗ НЕТ'));
  await tapBadge(0);
  const fertWork = await workOf();
  await strokes(0, 22, 'x', 56);
  const skipped = await page.evaluate(() => GameState.data.garden.beds[0].skipped);
  say('растираем какашку: «' + fertWork + '» → снято часов ' + skipped +
      (fertWork.startsWith('fertilize') && skipped === 1 ? '  ✓ руками' : '  ✗ НЕ ТАК'));

  // Ступени инструмента сокращают РАБОТУ, а не ожидание: то же правило, что
  // у ранних ступеней лейки.
  const ladder = await page.evaluate(() => {
    const out = [];
    for (let i = 0; i < GARDEN.work.dig.cycles.length; i++) {
      GameState.data.garden.tools.spade = i;
      out.push(Backend.gardenWorkNeed('dig') / 2 + ' циклов');
    }
    GameState.data.garden.tools.spade = 0;
    return out;
  });
  say('ступени лопаты:    ' + ladder.join('  '));

  // ---------- ШКАЛА ЛЕНИ НЕ УСКОРЯЕТСЯ ОТ РАБОТЫ ----------
  // Отзыв с живого прогона: «во время копания шкала наполняется быстрее».
  // Значение росло одинаково, а вот ПОЛОСА обновлялась раз в секунду и
  // отставала, догоняя на частых перерисовках. Здесь сверяются оба: и
  // значение, и ширина полосы на экране.
  const rate = async (work) => {
    await page.evaluate(() => { GameState.setSinValue('sloth', 0); GameState.save(); });
    const t0 = Date.now();
    // Читается ЗАСЧИТАННОЕ ПЛЮС НАБЕЖАВШЕЕ — ровно то, что видит игрок и что
    // запишется при выходе. Одно засчитанное значение отстаёт на время с
    // последней перерисовки и врёт тем сильнее, чем реже они идут.
    const v0 = await page.evaluate(() => GameState.sinValue('sloth') + SlothMinigame.pendingWatch());
    if (work) {
      // Дёргаем лопату, не доводя действие до конца: нас интересует сам
      // процесс, а не награда за него.
      await page.evaluate(() => {
        const b = GameState.data.garden.beds[1];
        Object.assign(b, { stage: 'empty', species: null, at: null, seed: 0, skipped: 0 });
        GameState.save(); SlothMinigame.render();
      });
      await lookAt(1);
      await tapBadge(1);
      await strokes(1, 10, 'y', 50);
    } else {
      await page.waitForTimeout(3000);
    }
    const v1 = await page.evaluate(() => GameState.sinValue('sloth') + SlothMinigame.pendingWatch());
    // Полоса живёт РАСТЯЖЕНИЕМ, а не шириной: ширина — свойство раскладки, и
    // пересчитывать её шестьдесят раз в секунду дороже всей отрисовки сада.
    // Прогон читал style.width, получал NaN и ругался на начисление —
    // проверка была зелена ровно до тех пор, пока её предмет не переехал.
    const bar = await page.evaluate(() => {
      const t = document.getElementById('gd-gauge-bar').style.transform || '';
      const m = /scaleX\(([\d.]+)\)/.exec(t);
      return m ? parseFloat(m[1]) * 100 : NaN;
    });
    const dt = (Date.now() - t0) / 1000;
    return { перс: (v1 - v0) / dt, полоса: bar / dt };
  };
  const restRate = await rate(false);
  const busy = await rate(true);
  const same = Math.abs(restRate.перс - busy.перс) < 0.25 && Math.abs(restRate.полоса - busy.полоса) < 0.6;
  say('шкала: безделье ' + restRate.перс.toFixed(2) + '/с (полоса ' + restRate.полоса.toFixed(2) + '%/с), ' +
      'работа ' + busy.перс.toFixed(2) + '/с (полоса ' + busy.полоса.toFixed(2) + '%/с)' +
      (same ? '  ✓ одинаково' : '  ✗ РАБОТА НАПОЛНЯЕТ БЫСТРЕЕ'));
  await page.evaluate(() => { SlothMinigame.cancelWork(); });

  // ---------- РАБОТА НА НЕСКОЛЬКИХ ГРЯДКАХ ----------
  // Посреди работы стрелки работают: работа остаётся на своей грядке,
  // вернулся — продолжаешь с того же движения. Пока она висит, крестик
  // просит три нажатия (canLeave → hasPendingWork).
  const arrowAt = (dir) => page.evaluate((dir) => {
    const a = document.querySelector(`#gd-fg-nav .gd-arrow[data-dir="${dir}"]`);
    if (!a) return null;
    const r = a.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, dir);
  await page.evaluate(() => {
    const S = SlothMinigame, B = GameState.data.garden.beds;
    for (const i of [0, 1]) Object.assign(B[i], { stage: 'empty', species: null, seed: 0, at: null, skipped: 0 });
    GameState.save(); S.goToBed(0, true); S.render();
    S.startWork(0, 'dig'); S.work.done = 5; S.render();
  });
  const pendingStart = await page.evaluate(() => SlothMinigame.hasPendingWork());
  const right = await arrowAt(1);
  if (right) { await page.mouse.click(right.x, right.y); await page.waitForTimeout(900); }
  const away1 = await page.evaluate(() => ({ bed: SlothMinigame.bed, work: !!SlothMinigame.work,
    parked: Object.keys(SlothMinigame.parked || {}).join(','), pending: SlothMinigame.hasPendingWork() }));
  say('стрелка посреди работы: грядка ' + away1.bed + ', оставлена на ' + away1.parked + ', выход ' + (away1.pending ? 'в три нажатия' : 'в одно') +
      (pendingStart && away1.bed === 1 && !away1.work && away1.parked === '0' && away1.pending ? '  ✓' : '  ✗ НЕ ПЕРЕКЛЮЧИЛИСЬ'));
  const left = await arrowAt(-1);
  if (left) { await page.mouse.click(left.x, left.y); await page.waitForTimeout(900); }
  const back1 = await page.evaluate(() => SlothMinigame.work ? SlothMinigame.work.i + ':' + SlothMinigame.work.done : 'нет');
  say('вернулись: работа ' + back1 + (back1 === '0:5' ? '  ✓ прогресс на месте' : '  ✗ ПРОГРЕСС ПОТЕРЯН'));
  await page.evaluate(() => { SlothMinigame.cancelWork(); });
  say('работы нет — выход ' + (await page.evaluate(() => SlothMinigame.hasPendingWork()) ? '✗ ВСЁ ЕЩЁ В ТРИ' : 'в одно нажатие  ✓'));

  // Находка всплывает над грядкой и живёт свою анимацию целиком: пока она
  // лежала внутри грядки, её сносила секундная перерисовка на полпути.
  const findAlive = await page.evaluate(async () => {
    SlothMinigame.showGain(0, { what: 'gold', amount: 2 });
    await new Promise(r => setTimeout(r, 900));
    const n = document.querySelector('#gd-finds .gd-find-fly .gd-find');
    if (!n) return null;
    const r = n.getBoundingClientRect();
    return { w: Math.round(r.width), y: Math.round(r.y), число: n.querySelector('.gd-gain').textContent };
  });
  say('находка через 0.9 с: ' + JSON.stringify(findAlive) +
      (findAlive && findAlive.w > 0 && findAlive.число === '+2' ? '  ✓ долетела с числом' : '  ✗ ПРОПАЛА ИЛИ БЕЗ ЧИСЛА'));

  // ---------- ВСЯ ДОБЫЧА СО СБОРА ПОКАЗЫВАЕТСЯ ----------
  // Каждый ресурс — своим значком и своим числом, по очереди от ценного к
  // дешёвому. Сноп сена рисуется один, а трава даёт два: без цифры значок
  // врёт.
  // Ловим ПОЯВЛЕНИЯ, а не снимок: предметы живут по секунде и разъезжаются во
  // времени, поэтому в один момент их всех на экране не бывает.
  const shown = await page.evaluate(async () => {
    const layer = document.getElementById('gd-finds');
    layer.innerHTML = '';
    const order = [];
    const obs = new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => {
      const g = n.querySelector && n.querySelector('.gd-find');
      if (g) order.push(g.dataset.gain + g.querySelector('.gd-gain').textContent);
    })));
    obs.observe(layer, { childList: true });
    SlothMinigame.showGains(0, [
      { what: 'hay', amount: 2 },
      { what: 'fruit', key: 'potato', amount: 1 },
      { what: 'sloth_shard', amount: 1 },
      { what: 'seed', key: 'potato', amount: 1 },
      { what: 'gold', amount: 0 }        // ноль показывать нечего
    ]);
    await new Promise(r => setTimeout(r, SlothMinigame.GAIN_STEP_MS * 6));
    obs.disconnect();
    return order;
  });
  const wantOrder = 'fruit+1,seed+1,sloth_shard+1,hay+2';
  say('добыча по очереди: ' + shown.join(',') +
      (shown.join(',') === wantOrder ? '  ✓ от ценного к дешёвому, ноль не показан' : '  ✗ ПОРЯДОК ИЛИ СОСТАВ НЕ ТОТ'));

  // Трава плода не даёт — и не должна отращивать чужой значок.
  const grassFruit = await page.evaluate(() => {
    const b = GameState.data.garden.beds[0];
    Object.assign(b, { stage: 'ripe', species: 'grass', seed: 5, at: null, skipped: 0 });
    GameState.save(); SlothMinigame.render();
    // Пищеблок — запасной рисунок кухни для неизвестного ключа, и именно он
    // вырастал на траве: прямоугольник с кирпичной расшивкой. Ищем его.
    const html = document.getElementById('gd-bed-0').innerHTML;
    return html.indexOf('width="88" height="56"') !== -1;
  });
  say('плод у травы: ' + (grassFruit ? '✗ ВЫРОС ЧУЖОЙ' : 'нет  ✓'));

  // Грядка не должна прыгать по экрану, когда по ней работают: анимация,
  // правящая transform, однажды уже стирала её позицию в сцене.
  const bx0 = await page.evaluate(() => document.getElementById('gd-bed-0').getBoundingClientRect().x);
  await page.evaluate(() => SlothMinigame.act(0, 'dig'));
  await page.waitForTimeout(150);
  const bx1 = await page.evaluate(() => document.getElementById('gd-bed-0').getBoundingClientRect().x);
  say('грядка при работе: ' + bx0.toFixed(0) + ' → ' + bx1.toFixed(0) +
      (Math.abs(bx0 - bx1) < 3 ? '  ✓ стоит на месте' : '  ✗ ПРЫГАЕТ ПО ЭКРАНУ'));

  // Время в кольце — цифрами, иначе «два часа» и «двадцать минут» на глаз
  // неразличимы.
  await page.evaluate(() => {
    const b = GameState.data.garden.beds[1];
    Object.assign(b, { stage: 'growing', species: 'potato', seed: 7, at: GameTime.now(), skipped: 0 });
    GameState.save(); SlothMinigame.render();
  });
  await page.waitForTimeout(200);
  const clock = await page.evaluate(() => {
    const t = document.querySelector('.gd-clock');
    return t ? t.textContent.trim() : '';
  });
  say('в кольце: «' + clock + '»' + (/^\d+:\d\d$/.test(clock) ? '  ✓ цифры на месте' : '  ✗ ЧАСОВ НЕ ВИДНО'));
  await page.evaluate(() => SlothMinigame.close());

  // ---------- ЗАМКНУТЫЙ КРУГ ----------
  say('\n--- круг: сад → кухня → какашка → сад ---');
  const loop = await page.evaluate(() => {
    // Готовим блюдо из трёх типов ровно так, как это делает кухня: сообщаем
    // результат, а награду считает конфиг (инвариант 2).
    const meta = { types: ['meat', 'veg', 'spice'], richLiquid: true,
                   items: ['pork', 'potato', 'herb'], liquid: 'broth' };
    const dish = Backend.dishQuality(meta);
    const dungBefore = GameState.currency('dung');
    // Сытый грех не платит (порог ECONOMY.sins.<грех>.payAt), а проверяется
    // здесь именно круг «блюдо → кучка → удобрение».
    GameState.setSinValue('gluttony', 0);
    Backend.minigameResult({ sin: 'gluttony', mode: 'feast', outcome: 'win', meta });
    const poopSize = GameState.data.digestion.poop_size;
    // Час спустя червь какает. Отматываем метку кормёжки — тем же способом,
    // что и машина времени в debug: цикл пищеварения длиннее часа, и ждать
    // его вживую ради проверки бессмысленно.
    GameState.data.digestion.fed_at -= 6 * 3600000;
    const poop = Backend.settleDigestion() || { id: null };
    const got = poop.id ? Backend.removePoop(poop.id) : { dung: 0 };
    return JSON.stringify({ dish, poopSize, dungBefore, gained: got.dung,
                            dungAfter: GameState.currency('dung') });
  });
  say(loop);

  say('\n' + (errors.length ? 'ОШИБКИ:\n  ' + errors.join('\n  ') : 'ошибок нет'));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
