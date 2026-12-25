const { chromium } = require('playwright');
const harness = require('./harness');

// ================= ПРОВЕРКА: КУХНЯ ЧРЕВОУГОДИЯ =================
// Проходит весь цикл готовки так же, как игрок: тащит продукты пальцем,
// держит доску, качает нож, льёт жидкость, мешает ложкой. Селекторов не
// жмёт — только координаты, и это заодно проверка, что перевод «экран →
// сцена» и «экран → передний план» не врут.
//
// Запуск (из корня, при поднятом `python3 -m http.server 8777`):
//     node tools/test-kitchen.js /tmp/shots-
(async () => {
  const out = process.argv[2] || '/tmp/kitchen-';
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  const page = await browser.newPage(harness.viewport({ deviceScaleFactor: 2 }));
  await harness.prepare(page);
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  const say = console.log;

  await page.goto('http://127.0.0.1:8777/index.html');
  await page.waitForTimeout(2300);
  const before = await page.evaluate(() => Object.assign({}, GameState.data.pantry));
  say('кладовая до: ' + JSON.stringify(before));

  // Координаты сцены → экранные (внутри камеры).
  // Через SvgSpace и числа камеры, а не через getScreenCTM: прогон,
  // считающий матрицей, промахнётся вместе с ней (см. tools/harness.js).
  const atScene = (x, y) => page.evaluate(([sx, sy]) => {
    const c = GluttonyMinigame.cam;
    return SvgSpace.toClient(document.getElementById('kt-svg'),
                             c.tx + c.s * sx, c.ty + c.s * sy);
  }, [x, y]);
  // Координаты стейджа → экранные (передний план).
  const atStage = (x, y) => page.evaluate(([sx, sy]) =>
    SvgSpace.toClient(document.getElementById('kt-svg'), sx, sy), [x, y]);

  // Ждём, пока камера ДОЕДЕТ. Сравнивать атрибут бесполезно: его ставят один
  // раз, а двигает картинку CSS-переход — атрибут «замирает» сразу, и тест
  // считал координаты на лету, попадая пальцем не туда. Смотрим на реальную
  // матрицу отрисовки.
  const waitCamera = async () => {
    let prev = '';
    for (let i = 0; i < 80; i++) {
      const now = await page.evaluate(() => {
        const m = document.getElementById('kt-cam').getScreenCTM();
        return [m.a, m.b, m.c, m.d, m.e, m.f].map(v => v.toFixed(3)).join(',');
      });
      const settled = now === prev; prev = now;
      await page.waitForTimeout(60);
      if (settled && i > 2) return;
    }
  };
  const dragPts = async (from, to, steps, holdMs) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= (steps || 12); i++) {
      await page.mouse.move(from.x + (to.x - from.x) * i / (steps || 12),
                            from.y + (to.y - from.y) * i / (steps || 12));
      await page.waitForTimeout(18);
    }
    if (holdMs) {
      // Держим на месте: наливание идёт, пока сосуд над кастрюлей.
      for (let i = 0; i < holdMs / 40; i++) { await page.mouse.move(to.x + (i % 2), to.y); await page.waitForTimeout(40); }
    }
    await page.mouse.up();
  };

  // Шкала в ноль: сытый грех не платит (порог ECONOMY.sins.<грех>.payAt),
  // а проверять здесь надо именно награду за блюдо.
  await page.evaluate(() => { GameState.setSinValue('gluttony', 0); GameManager.handleSinAction('gluttony'); });
  await page.waitForTimeout(700);
  await page.screenshot({ path: out + '1-overview.png' });

  // Тап по кухне открывает холодильник.
  const mid = await atScene(155, 800);
  await page.mouse.click(mid.x, mid.y);
  await waitCamera();
  await page.waitForTimeout(700);
  await page.screenshot({ path: out + '2-fridge.png' });

  // По одному продукту каждого типа перетаскиваем на доску.
  const shelf = await page.evaluate(() => Array.from(document.querySelectorAll('#kt-loose .kt-item'))
    .filter(g => g.dataset.where === 'fridge')
    .map(g => ({ key: g.dataset.key, type: g.dataset.type, home: JSON.parse(g.dataset.home) })));
  say('на полках: ' + shelf.map(s => s.key + '/' + s.type).join(', '));

  // Полки раскладываются сами: два продукта одного типа не имеют права
  // оказаться в одной точке. Так уже было — четвёртый овощ (ягода) ложился
  // ровно на картошку, потому что мест на полке было ровно три.
  const stacked = await page.evaluate(() => {
    const at = {};
    const dup = [];
    Array.from(document.querySelectorAll('#kt-loose .kt-item')).forEach(g => {
      const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(g.getAttribute('transform'));
      const spot = m[1] + ':' + m[2];
      if (at[spot]) dup.push(at[spot] + ' и ' + g.dataset.key); else at[spot] = g.dataset.key;
    });
    return dup;
  });
  say('продуктов в одной точке: ' + (stacked.length ? stacked.join(', ') : 'нет'));

  const boardAt = await page.evaluate(() => KITCHEN_ART.FG.board.fridge);
  const seen = {};
  for (const s of shelf) {
    if (s.type === 'block' || seen[s.type]) continue;
    seen[s.type] = true;
    await dragPts(await atScene(s.home.x, s.home.y), await atStage(boardAt.x, boardAt.y));
    await page.waitForTimeout(400);
  }
  say('на доске: ' + await page.evaluate(() => GluttonyMinigame.onBoard.map(o => o.key).join(', ')));
  await page.screenshot({ path: out + '3-board.png' });

  // ПЕРЕДУМАЛ: продукт с доски тащат обратно в холодильник. Проверка стоит
  // здесь навсегда: зона захвата доски однажды уже накрыла продукты целиком,
  // и снять их с доски было нельзя вообще ничем.
  const slot1 = await page.evaluate(() => KITCHEN_ART.FG.slots[1]);
  await dragPts(await atStage(boardAt.x + slot1.x, boardAt.y + slot1.y),
                await atScene(155, 700), 12);
  await page.waitForTimeout(450);
  say('после возврата на доске: ' + await page.evaluate(() => GluttonyMinigame.onBoard.map(o => o.key).join(', ')) +
      '   на полках снова: ' + await page.evaluate(() => Array.from(document.querySelectorAll('#kt-loose .kt-item'))
        .filter(g => g.dataset.where === 'fridge').map(g => g.dataset.key).join(', ')));

  // и кладём обратно, чтобы блюдо осталось из трёх типов
  const again = await page.evaluate(() => {
    const g = Array.from(document.querySelectorAll('#kt-loose .kt-item'))
      .find(n => n.dataset.where === 'fridge' && n.dataset.type === 'veg');
    return g ? JSON.parse(g.dataset.home) : null;
  });
  if (again) {
    await dragPts(await atScene(again.x, again.y), await atStage(boardAt.x, boardAt.y));
    await page.waitForTimeout(400);
  }

  // Дальше ведёт кнопка с галочкой на конце доски (gluttony-pick.js).
  const go = await page.evaluate(() => KITCHEN_ART.FG.go);
  const goAt = await atStage(go.x, go.y);
  await page.mouse.click(goAt.x, goAt.y);
  await waitCamera();
  await page.waitForTimeout(900);
  say('фаза после кнопки: ' + await page.evaluate(() => GluttonyMinigame.phase));
  await page.screenshot({ path: out + '4-chop.png' });

  // Нарезка: палец водит туда-сюда ниже доски, нож шинкует, пока водят.
  const k0 = await atStage(90, 700), k1 = await atStage(300, 700);
  await page.mouse.move(k0.x, k0.y);
  await page.mouse.down();
  for (let i = 0, t0 = Date.now(); Date.now() - t0 < 25000; i++) {
    const p = i % 2 ? k0 : k1;
    await page.mouse.move(p.x, p.y, { steps: 30 });
    if (await page.evaluate(() => GluttonyMinigame.chops >= GluttonyMinigame.CHOPS_TOTAL)) break;
  }
  await page.mouse.up();
  // Финал нарезки (план 35, п. 2.7): нож сгребает горки и ложится на стол.
  await page.waitForFunction(() => GluttonyMinigame.chops >= GluttonyMinigame.CHOPS_TOTAL
    && GluttonyMinigame.onBoard.every(o => o.cut && o.cut.heaped), null, { timeout: 5000 }).catch(() => {});
  say('надрезов: ' + await page.evaluate(() => GluttonyMinigame.chops) +
      '   нож: ' + await page.evaluate(() => {
        const k = document.getElementById('kt-knife');
        return 'class=' + k.getAttribute('class') + ' pe=' + k.getAttribute('pointer-events') +
               ' css=' + getComputedStyle(k).pointerEvents;
      }));
  await page.screenshot({ path: out + '5-chopped.png' });

  // Дальше кухня идёт сама: доска уходит, камера едет к раковине — пальцем
  // ничего не трогаем (решение игрока).
  await page.waitForFunction(() => GluttonyMinigame.phase === 'sink', null, { timeout: 4000 })
    .catch(() => errors.push('после нарезки кухня не ушла к раковине сама'));
  if (await page.evaluate(() => GluttonyMinigame.locked)) errors.push('у раковины ввод остался отобран');
  await waitCamera();
  await page.waitForTimeout(900);
  say('фаза после нарезки: ' + await page.evaluate(() => GluttonyMinigame.phase));
  await page.screenshot({ path: out + '6-sink.png' });

  // Жидкость: держим бутыль над кастрюлей, пока не нальётся.
  const bottle = await page.evaluate(() => {
    const g = document.querySelector('#kt-bottles .kt-bottle:not([data-empty])');
    return g ? JSON.parse(g.dataset.home) : null;
  });
  const potTop = await page.evaluate(() => {
    const z = GluttonyMinigame.potS().zone;
    return { x: z.x + z.w / 2, y: z.y + 60 };
  });
  say('бутыль: ' + JSON.stringify(bottle) + '   зона: ' + JSON.stringify(potTop));
  {
    const sp = await atScene(bottle.x, bottle.y);
    say('под бутылью: ' + await page.evaluate(([x, y]) => {
      const el = document.elementFromPoint(x, y);
      const chain = []; let n = el;
      while (n && chain.length < 5) { chain.push(n.tagName + (n.id ? '#' + n.id : '') + (n.getAttribute && n.getAttribute('class') ? '.' + n.getAttribute('class') : '')); n = n.parentElement; }
      return chain.join(' < ');
    }, [sp.x, sp.y]));
  }
  if (bottle) await dragPts(await atScene(bottle.x, bottle.y), await atScene(potTop.x, potTop.y), 12, 2200);
  say('основа: ' + await page.evaluate(() => GluttonyMinigame.liquid) +
      '   налито: ' + await page.evaluate(() => GluttonyMinigame.pourLevel || 0) +
      '   фаза: ' + await page.evaluate(() => GluttonyMinigame.phase));
  await page.screenshot({ path: out + '7-poured.png' });

  // Налито — прилетает доска с горками; горки с неё в кастрюлю.
  await page.waitForFunction(() => GluttonyMinigame.boardIn, null, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(1300);
  await page.screenshot({ path: out + '7b-board.png' });
  for (let i = 0; i < 5; i++) {
    const heap = await page.evaluate(() => {
      const g = GluttonyMinigame, o = g.onBoard[0];
      if (!o) return null;
      // Середина горки на экране — по её рамке: доска в переднем плане.
      const r = (o.el.querySelector('.kt-cut-heap') || o.el.querySelector('image')).getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    if (!heap) break;
    await dragPts(heap, await atScene(potTop.x, potTop.y + 80));
    await page.waitForTimeout(500);
  }
  say('в кастрюле: ' + await page.evaluate(() => GluttonyMinigame.inPot.join(', ')));
  await waitCamera();
  await page.waitForTimeout(900);
  say('фаза: ' + await page.evaluate(() => GluttonyMinigame.phase));
  await page.screenshot({ path: out + '8-potzoom.png' });

  // Помешивание — слева направо, сколько просит кастрюля: в ковшике это
  // тридцать помешиваний, и быстрее, чем он мешает, не выйдет.
  const sp = await page.evaluate(() => GluttonyMinigame.potS().spoon);
  const s0 = await atScene(sp.x, sp.y);
  await page.mouse.move(s0.x, s0.y);
  await page.mouse.down();
  for (let i = 0; i < 400 && !(await page.evaluate(() => GluttonyMinigame.stirDone)); i++) {
    const p = await atScene(sp.x + (i % 2 ? -70 : 70), sp.y);
    await page.mouse.move(p.x, p.y, { steps: 3 });
    await page.waitForTimeout(50);
  }
  await page.mouse.up();
  say('помешиваний: ' + await page.evaluate(() => GluttonyMinigame.stirSwings));

  // Дальше сама: ложку вынули, кастрюля ушла, приходит червь (решение игрока).
  await page.waitForFunction(() => GluttonyMinigame.phase === 'feed', null, { timeout: 5000 })
    .catch(() => errors.push('после помешивания кухня не ушла к червю сама'));
  await page.waitForTimeout(900);
  say('фаза: ' + await page.evaluate(() => GluttonyMinigame.phase));
  await page.screenshot({ path: out + '9-feed.png' });

  for (let i = 0; i < 40 && await page.evaluate(() => GluttonyMinigame.phase !== 'feed'); i++) await page.waitForTimeout(100);
  // Червю надо дать доползти: кастрюля появляется только когда он на месте.
  for (let i = 0; i < 40 && await page.evaluate(() => !!GluttonyMinigame.wormWalk); i++) await page.waitForTimeout(100);
  await page.waitForTimeout(400);
  say('пришёл на: ' + await page.evaluate(() => JSON.stringify(GluttonyMinigame.feedHead)) +
      '   кастрюля: ' + await page.evaluate(() => {
        const b = document.getElementById('glut-tilt-bucket');
        return b.style.left + ' / ' + b.style.top + ' op=' + getComputedStyle(b).opacity;
      }));
  await page.screenshot({ path: out + '9b-worm-arrived.png' });
  const pot = await page.$('#glut-tilt-bucket');
  if (pot) {
    const b = await pot.boundingBox();
    if (b) {
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 120, { steps: 8 });
      await page.waitForTimeout(9000);
      await page.mouse.up();
      await page.waitForTimeout(1200);
    }
  }
  await page.screenshot({ path: out + '10-result.png' });

  const after = await page.evaluate(() => ({
    finished: GluttonyMinigame.feedFinished,
    pantry: Object.assign({}, GameState.data.pantry),
    shards: GameState.currency('glut_shard'),
    tokens: GameState.currency('glut_token'),
    sin: Math.round(GameState.sinValue('gluttony')),
    poopSize: GameState.data.digestion.poop_size
  }));
  say('\nнакормлен: ' + after.finished + '   шкала: ' + after.sin);
  say('кладовая после: ' + JSON.stringify(after.pantry));
  say('осколки: ' + after.shards + '   жетоны: ' + after.tokens + '   кучка: ' + after.poopSize);
  if (errors.length) { console.log('\nОШИБКИ:'); errors.forEach(e => console.log('  ' + e)); }
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
