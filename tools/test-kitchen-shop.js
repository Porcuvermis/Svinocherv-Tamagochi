const { chromium } = require('playwright');
const harness = require('./harness');

// ================= ПРОВЕРКА: МАГАЗИН КУХНИ =================
// Телефон в углу общего вида и приложение доставки в нём
// (src/minigames/gluttony/kitchen-shop.js).
//
// Водит пальцем по координатам, а не жмёт селекторы: телефон живёт в
// ПЕРЕДНЕМ ПЛАНЕ, в экранных единицах, и промах перевода «экран → передний
// план» здесь ловится тем же прогоном, что и сама покупка.
//
// ---------- ЧТО ПРОВЕРЯЕТСЯ И ПОЧЕМУ ИМЕННО ЭТО ----------
//   1. Телефон открывает магазин, а НЕ холодильник. На общем виде тап по
//      чему угодно открывает холодильник, и телефон обязан перехватить свой.
//   2. Телефона нет в других фазах — и он там НЕ ЛОВИТ ПАЛЬЦЫ. Это не
//      придирка: его зона захвата накрывает ручку доски, и пока он ловил
//      сквозь невидимость, доску нельзя было отодвинуть вовсе. Спрятать в
//      svg оказалось нельзя ни через pointer-events (значение ребёнка
//      перебивает родительское), ни через visibility (её игнорируют
//      значения painted/fill/stroke/all) — разбор в GluttonyMinigame.showPhone.
//   3. Покупка продукта: золото ушло, в кладовой прибавилось.
//   4. Покупка утвари: жетон ушёл, число готовки СДВИНУЛОСЬ. Апгрейд,
//      который ничего не меняет, — это проданная пустота.
//   6. Телефон поднимается ИЗ УГЛА: первый кадр большого совпадает с местом
//      маленького. Однажды он всплывал снизу — под переход попадала сама
//      установка в угол.
//   7. Купленное уезжает: товар прыгает в короб, курьер едет, и после пачки
//      быстрых покупок на экране не остаётся забытых узлов.
//   8. Вкладка листается пальцем и при этом ничего не покупает; полоска
//      «домой» закрывает; выкупленная до потолка утварь уходит с полки.
//   5. Оба отказа ВИДНЫ и ничего не списывают: пустой кошелёк и полная
//      кладовая. Отказ, который ничего не показывает, выглядит как сломанная
//      игра (docs/traps.md, п. 91 и 99), а проверка на богатом состоянии
//      этого не ловит.
//
// Запуск (из корня, при поднятом `python3 -m http.server 8777`):
//     node tools/test-kitchen-shop.js /tmp/shots-
(async () => {
  const out = process.argv[2] || '/tmp/kitchen-shop-';
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  const page = await browser.newPage(harness.viewport({ deviceScaleFactor: 2 }));
  await harness.prepare(page);
  const errors = [];
  let bad = 0;
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  const say = console.log;
  const check = (ok, text) => { say((ok ? '  ✓ ' : '  ✗ ') + text); if (!ok) bad++; };

  await page.goto('http://127.0.0.1:8777/index.html');
  await page.waitForTimeout(2300);

  // Экранные координаты точки ПЕРЕДНЕГО ПЛАНА. Через SvgSpace, а не через
  // getScreenCTM: прогон, считающий матрицей, промахнётся вместе с ней
  // (tools/harness.js).
  const atStage = (x, y) => page.evaluate(([sx, sy]) =>
    SvgSpace.toClient(document.getElementById('kt-svg'), sx, sy), [x, y]);

  await page.evaluate(() => {
    GameState.setSinValue('gluttony', 0);
    GameManager.handleSinAction('gluttony');
  });
  await page.waitForTimeout(900);

  // ---------- 1. ТЕЛЕФОН ОТКРЫВАЕТ МАГАЗИН, А НЕ ХОЛОДИЛЬНИК ----------
  await page.evaluate(() => {
    Backend.grantCurrency('gold', 300);
    Backend.grantCurrency('glut_token', 9);
  });
  const phone = await page.evaluate(() => KITCHEN_ART.FG.phone);
  // Целимся в ВИДИМУЮ часть корпуса, а не в центр: центр телефона за краем
  // кадра, и тап туда игрок физически сделать не может.
  const spot = await atStage(phone.x - 26, phone.y - 54);
  await page.screenshot({ path: out + '1-overview.png' });
  const corner = await page.evaluate(() => {
    const p = SvgSpace.toClient(document.getElementById('kt-svg'), KITCHEN_ART.FG.phone.x, KITCHEN_ART.FG.phone.y);
    // Середину большого ловим в кадре, где он уже виден, но ещё не поехал.
    window.__lift = null;
    const root = document.getElementById('kt-shop');
    new MutationObserver((_, o) => {
      if (!root.classList.contains('held')) return;
      const b = document.getElementById('kt-shop-phone').getBoundingClientRect();
      window.__lift = { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width };
      o.disconnect();
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
    return p;
  });
  await page.mouse.click(spot.x, spot.y);
  await page.waitForTimeout(800);
  const lift = await page.evaluate(() => window.__lift);
  check(lift && Math.hypot(lift.x - corner.x, lift.y - corner.y) < 3 && lift.w < 200,
        'большой телефон стартует с места маленького' + (lift ? ` (мимо на ${Math.hypot(lift.x - corner.x, lift.y - corner.y).toFixed(1)})` : ''));

  let st = await page.evaluate(() => ({ open: KitchenShop.open, phase: GluttonyMinigame.phase }));
  check(st.open, 'тап по телефону открыл приложение');
  check(st.phase === 'overview', 'холодильник при этом НЕ открылся (фаза ' + st.phase + ')');
  await page.screenshot({ path: out + '2-gear.png' });

  // ---------- 4. УТВАРЬ: ЖЕТОН УШЁЛ, ЧИСЛО СДВИНУЛОСЬ ----------
  const before = await page.evaluate(() => ({
    tokens: GameState.currency('glut_token'),
    chops: Backend.upgradeValue('gluttony', 'knife'),
    way: JSON.stringify(GluttonyMinigame.cutWay),
    level: GameState.upgradeLevel(Backend.upgradeKey('gluttony', 'knife'))
  }));
  await page.evaluate(() => { KitchenShop.tab = 'gear'; KitchenShop.render(); });
  await page.waitForTimeout(200);
  let card = await page.locator('#bf-list .bf-card[data-key="knife"]').boundingBox();
  const knifePic = () => page.evaluate(() => document.querySelector('#bf-list .bf-card[data-key="knife"] .bf-pic image').getAttribute('href'));
  const picWas = await knifePic();
  await page.mouse.click(card.x + card.width / 2, card.y + card.height / 2);
  await page.waitForTimeout(400);
  const afterGear = await page.evaluate(() => ({
    tokens: GameState.currency('glut_token'),
    level: GameState.upgradeLevel(Backend.upgradeKey('gluttony', 'knife'))
  }));
  check(afterGear.tokens < before.tokens,
        `жетоны списаны: ${before.tokens} → ${afterGear.tokens}`);
  check(afterGear.level === before.level + 1, 'ступень ножа выросла на одну');
  check(await knifePic() !== picWas, 'на витрине уже следующее орудие, а не купленное');

  // Число готовки обязано сдвинуться, и не «когда-нибудь», а к закрытию
  // магазина: игрок покупает нож ровно затем, чтобы резать этой готовкой.
  await page.evaluate(() => KitchenShop.close());
  await page.waitForTimeout(400);
  const [chopsNow, wayNow] = await page.evaluate(() => [Backend.upgradeValue('gluttony', 'knife'), JSON.stringify(GluttonyMinigame.cutWay)]);
  check(chopsNow < before.chops && wayNow !== before.way,
        `движений на нарезку стало меньше: ${before.chops} → ${chopsNow} (${before.way} → ${wayNow})`);
  check(await page.evaluate(() => GluttonyMinigame.knifeKind === KitchenKnifePaint.at(KitchenKnifePaint.level())),
        'в руках — купленное орудие');
  check(await page.evaluate(() => !KitchenShop.open), 'приложение закрылось');

  // ---------- 2. ТЕЛЕФОН НЕ ЛОВИТ ПАЛЬЦЫ В ЧУЖОЙ ФАЗЕ ----------
  // Самая дорогая ошибка этой правки: зона захвата телефона накрывает ручку
  // доски, и, пока она отвечала сквозь невидимость, доску нельзя было
  // отодвинуть. Проверяется тем, что видит игра, — что лежит под пальцем.
  await page.evaluate(() => GluttonyMinigame.openFridge());
  await page.waitForTimeout(1500);
  const grip = await page.evaluate(() => {
    const b = KITCHEN_ART.FG.board.fridge;
    const p = SvgSpace.toClient(document.getElementById('kt-svg'), b.x + 150, b.y);
    const el = document.elementFromPoint(p.x, p.y);
    return { onPhone: !!(el && el.closest && el.closest('#kt-phone')),
             tag: el ? (el.id || el.tagName) : 'ничего' };
  });
  check(!grip.onPhone, 'под ручкой доски не телефон, а ' + grip.tag);
  await page.evaluate(() => GluttonyMinigame.closeFridge());
  await page.waitForTimeout(900);

  // ---------- 3. ПРОДУКТ: ЗОЛОТО УШЛО, В КЛАДОВОЙ ПРИБАВИЛОСЬ ----------
  await page.evaluate(() => KitchenShop.show());
  await page.waitForTimeout(400);
  await page.evaluate(() => { KitchenShop.tab = 'food'; KitchenShop.render(); });
  await page.waitForTimeout(250);
  await page.screenshot({ path: out + '3-food.png' });

  const was = await page.evaluate(() => ({
    gold: GameState.currency('gold'), herb: Backend.pantryCount('herb')
  }));
  card = await page.locator('#bf-list .bf-card[data-key="herb"]').boundingBox();
  await page.mouse.click(card.x + card.width / 2, card.y + card.height / 2);
  await page.waitForTimeout(400);
  const now = await page.evaluate(() => ({
    gold: GameState.currency('gold'), herb: Backend.pantryCount('herb')
  }));
  check(now.herb === was.herb + 1, `зелени прибавилось: ${was.herb} → ${now.herb}`);
  check(now.gold < was.gold, `золото списано: ${was.gold} → ${now.gold}`);

  // ---------- 5а. ПУСТОЙ КОШЕЛЁК: ОТКАЗ ВИДЕН, НИЧЕГО НЕ СПИСАНО ----------
  // Проверка на БЕДНОМ состоянии стоит здесь навсегда: жест, проверенный
  // только на полном кошельке, у игрока выглядит выключенным (ловушка №99).
  await page.evaluate(() => {
    GameState.addCurrency('gold', -GameState.currency('gold'));
    KitchenShop.render();
  });
  await page.waitForTimeout(200);
  const poorBefore = await page.evaluate(() => Backend.pantryCount('herb'));
  card = await page.locator('#bf-list .bf-card[data-key="herb"]').boundingBox();
  await page.mouse.click(card.x + card.width / 2, card.y + card.height / 2);
  await page.waitForTimeout(150);
  const refused = await page.evaluate(() => ({
    flash: document.getElementById('bf-wallet').classList.contains('lack'),
    herb: Backend.pantryCount('herb')
  }));
  check(refused.flash, 'не хватило золота — вздрогнул кошелёк, а не строка под пальцем');
  check(refused.herb === poorBefore, 'и ничего не выдано');
  await page.screenshot({ path: out + '4-lack.png' });

  // ---------- 5б. ПОЛНАЯ КЛАДОВАЯ: ОТКАЗ ВИДЕН НА ОСТАТКЕ ----------
  // Недостающее здесь не деньги, а МЕСТО, поэтому и ответ рисуется на
  // остатке, а не в кошельке.
  await page.evaluate(() => {
    Backend.grantCurrency('gold', 300);
    GameState.data.pantry.herb = Backend.pantryCap();
    KitchenShop.render();
  });
  await page.waitForTimeout(200);
  const capBefore = await page.evaluate(() => GameState.currency('gold'));
  card = await page.locator('#bf-list .bf-card[data-key="herb"]').boundingBox();
  await page.mouse.click(card.x + card.width / 2, card.y + card.height / 2);
  await page.waitForTimeout(150);
  const full = await page.evaluate(() => ({
    flash: !!document.querySelector('#bf-list .bf-card[data-key="herb"] .bf-have.lack'),
    gold: GameState.currency('gold')
  }));
  check(full.flash, 'кладовая полна — вздрогнул остаток на карточке');
  check(full.gold === capBefore, 'и золото осталось на месте');

  // ---------- 7. ПАЧКА БЫСТРЫХ ПОКУПОК ----------
  await page.evaluate(() => {
    Backend.grantCurrency('gold', 300);
    GameState.data.pantry.herb = 0;
    KitchenShop.render();
  });
  await page.waitForTimeout(700);
  const goldWas = await page.evaluate(() => GameState.currency('gold'));
  card = await page.locator('#bf-list .bf-card[data-key="herb"]').boundingBox();
  for (let i = 0; i < 4; i++) {
    await page.mouse.click(card.x + card.width / 2, card.y + card.height / 2);
    await page.waitForTimeout(110);
  }
  const pack = await page.evaluate(() => ({ herb: Backend.pantryCount('herb'), gold: GameState.currency('gold'),
    price: KITCHEN.shop.food.find(g => g.key === 'herb').price,
    shown: document.querySelector('.bf-card[data-key="herb"] .bf-have b').textContent,
    moving: document.querySelectorAll('.bf-hop, .bf-courier').length }));
  check(pack.herb === 4 && goldWas - pack.gold === 4 * pack.price, 'четыре быстрых тапа — четыре покупки, показ их не держит');
  check(pack.shown === '4', 'на карточке новое число сразу: ' + pack.shown);
  check(pack.moving > 1, 'купленное в дороге: узлов ' + pack.moving);
  await page.screenshot({ path: out + '4b-ride.png' });
  await page.waitForTimeout(2600);
  const rest = await page.evaluate(() => [document.querySelectorAll('.bf-hop').length, document.querySelectorAll('.bf-courier').length]);
  check(rest[0] === 0 && rest[1] === 1, `доехали: прыгунов ${rest[0]}, у магазина ждёт курьеров ${rest[1]}`);

  // ---------- 8. ВКЛАДКУ ЛИСТАЮТ ПАЛЬЦЕМ ----------
  const goldSwipe = await page.evaluate(() => GameState.currency('gold'));
  await page.mouse.move(card.x + 10, card.y + 30);
  await page.mouse.down();
  await page.mouse.move(card.x + 70, card.y + 34, { steps: 4 });
  await page.mouse.move(card.x + 170, card.y + 36, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const swiped = await page.evaluate(() => ({ tab: KitchenShop.tab, gold: GameState.currency('gold'),
    cur: document.getElementById('bf-wallet').dataset.cur }));
  check(swiped.tab === 'gear' && swiped.cur === 'glut_token', 'смахнули вправо — вкладка утвари, кошелёк с жетоном');
  check(swiped.gold === goldSwipe, 'и ничего при этом не купилось');

  // Последняя ступень кастрюли: карточка уходит, соседи остаются.
  await page.evaluate(() => {
    const lv = ECONOMY.minigames.gluttony.upgrades.pot.levels;
    Backend.grantCurrency('glut_token', 200);
    while (GameState.upgradeLevel(Backend.upgradeKey('gluttony', 'pot')) < lv.length - 1) Backend.buyUpgrade('pot', 'gluttony');
    KitchenShop.render();
  });
  card = await page.locator('#bf-list .bf-card[data-key="pot"]').boundingBox();
  await page.mouse.click(card.x + card.width / 2, card.y + card.height / 2);
  await page.waitForTimeout(1300);
  const shelf = await page.evaluate(() => [...document.querySelectorAll('.bf-page-gear .bf-card')].map(c => c.dataset.key).join());
  check(shelf === 'knife,fridge', 'выкупленная кастрюля ушла с полки: ' + shelf);
  await page.screenshot({ path: out + '4c-shelf.png' });

  // Полоска «домой» — тот же выход, что тап мимо.
  const bar = await page.locator('#bf-home').boundingBox();
  await page.mouse.click(bar.x + bar.width / 2, bar.y + bar.height / 2);
  await page.waitForTimeout(500);
  check(await page.evaluate(() => !KitchenShop.open && !document.getElementById('kt-shop').classList.contains('held')),
        'полоска «домой» положила телефон в угол');

  // Выкуплено всё — вместо полки пакет с галочкой, а не пустота.
  await page.evaluate(() => {
    const up = ECONOMY.minigames.gluttony.upgrades;
    Backend.grantCurrency('glut_token', 900);
    up.order.forEach(k => { for (let i = 0; i < up[k].levels.length; i++) Backend.buyUpgrade(k, 'gluttony'); });
    KitchenShop.show();
  });
  await page.waitForTimeout(700);
  check(await page.evaluate(() => KitchenShop.tab === 'food'), 'утварь выкуплена — открылись продукты');
  await page.evaluate(() => KitchenShop.go('gear'));
  await page.waitForTimeout(500);
  check(await page.evaluate(() => !!document.querySelector('.bf-page-gear .bf-empty svg')), 'на пустой полке — пакет с галочкой');
  await page.screenshot({ path: out + '4d-empty.png' });

  // ---------- ЗАКРЫТИЕ ТАПОМ МИМО ----------
  // Мимо — это ВНУТРИ затемнения, но вне телефона: слева от корпуса, на его
  // же высоте. Точка выше телефона попадает уже в шапку окна мини-игры и
  // проверяет не то.
  const box = await page.locator('#kt-shop-phone').boundingBox();
  // Середина зазора между краем ОКНА и телефоном: от края экрана при другом
  // масштабе холста точка попадала в поле мимо окна.
  const win = await page.locator('#kt-shop').boundingBox();
  await page.mouse.click((win.x + box.x) / 2, box.y + box.height / 2);
  await page.waitForTimeout(500);
  check(await page.evaluate(() => !KitchenShop.open), 'тап мимо телефона закрыл приложение');
  check(await page.evaluate(() =>
        getComputedStyle(document.getElementById('kt-phone')).display !== 'none'),
        'телефон вернулся в угол');
  await page.screenshot({ path: out + '5-closed.png' });

  if (errors.length) { say('\nОШИБКИ СТРАНИЦЫ:\n' + errors.join('\n')); bad += errors.length; }
  say('\n' + (bad ? `ПРОВАЛЕНО: ${bad}` : 'ВСЁ СОШЛОСЬ'));
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
