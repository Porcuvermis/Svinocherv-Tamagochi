const { chromium } = require('playwright');
const harness = require('./harness');

// ============ СЪЁМКА САДА ПО ГРЯДКАМ (docs/plan/33-sloth-redraw.md) ============
// Не тест, а глаза: открывает сад, раскладывает по грядкам все состояния
// (завал, ровная земля, лунка, семя, рост, сорняки, налив, урожай) и снимает
// каждую грядку в центре кадра. Дальше — tools/sheet.py, один лист.
//
//   node tools/shot-garden.js /tmp/g-          все грядки
//   BEDS=0,3 node tools/shot-garden.js /tmp/g- только эти
//   SHOP=1 / SACK=1                           ещё кадр магазина / мешка
//   VEIL=1                                    ещё кадры перехода (облака)
(async () => {
  const out = process.argv[2] || '/tmp/garden-';
  const browser = await chromium.launch();
  const page = await browser.newPage(harness.viewport({ deviceScaleFactor: +(process.env.DPR || 1) }));
  await harness.prepare(page);
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  await page.goto('http://127.0.0.1:8777/index.html');
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    const now = GameTime.now();
    const g = GameState.data.garden;
    const plan = [
      { stage: 'empty' }, { stage: 'dug' }, { stage: 'sown', species: 'potato' },
      { stage: 'growing', species: 'carrot', at: now - 3600000 * 2 },
      { stage: 'weedy', species: 'potato' }, { stage: 'ripening', species: 'carrot', at: now - 60000 },
      { stage: 'ripe', species: 'potato' }, { stage: 'growing', species: 'grass', at: now - 3600000 * 5 },
      { stage: 'ripe', species: 'carrot' }, { stage: 'locked' }
    ];
    plan.forEach((p, i) => { g.beds[i] = Object.assign({ seed: 101 + i * 37 }, p); });
    GameState.data.currencies = GameState.data.currencies || {};
    GameState.addCurrency && GameState.addCurrency('dung', 3);
    GameState.save();
  });
  await page.evaluate(() => GameManager.handleSinAction('sloth'));
  await page.waitForTimeout(600);
  await page.evaluate(() => SlothMinigame.veilReady());
  // Рамка из листвы рисуется в простое через пару секунд после сборки окна
  // (MinigameWindow.SKIN_DELAY) — дорисовать сразу, чтобы попала в кадр.
  await page.evaluate(() => SlothMinigame.win && SlothMinigame.win.ensureSkin && SlothMinigame.win.ensureSkin());
  await page.waitForTimeout(300);
  const want = (process.env.BEDS || '0,1,2,3,4,5,6,7,8,9').split(',').map(Number);
  for (const i of want) {
    await page.evaluate((i) => { SlothMinigame.goToBed(i, true); SlothMinigame.render(); }, i);
    await page.waitForTimeout(120);
    await page.screenshot({ path: `${out}${String(i).padStart(2, '0')}.png` });
  }
  if (process.env.SACK) {
    await page.evaluate(() => { SlothMinigame.goToBed(0, true); SlothMinigame.openSack(); });
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${out}sack.png` });
    await page.evaluate(() => SlothMinigame.closeSack());
  }
  if (process.env.SHOP) {
    await page.evaluate(() => SlothShop.show && SlothShop.show());
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}shop.png` });
  }
  if (process.env.VEIL) {
    // Облака: кадры хода по часам. Покров в автотестах выключен — здесь
    // его ходы зовутся руками на холсте во весь экран.
    // Занавес смыкается к ~500 мс, раскрывается к ~600 (garden-clouds-veil.js).
    for (const [mode, ts] of [['cover', [150, 300, 450, 850]], ['reveal', [150, 300, 480, 1000]]]) {
      for (const t of ts) {
        await page.evaluate(({ mode, t }) => {
          let cv = document.getElementById('probe-veil');
          if (!cv) {
            cv = document.createElement('canvas'); cv.id = 'probe-veil';
            cv.width = 390; cv.height = 844;
            Object.assign(cv.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', zIndex: 9999999, background: 'none', pointerEvents: 'none', visibility: 'visible', display: 'block' });
            document.getElementById('game-container').appendChild(cv);
          }
          const g = cv.getContext('2d');
          const now = performance.now();
          if (!window._veilT0 || window._veilMode !== mode) { window._veilT0 = now; window._veilMode = mode; GardenClouds.veilStart(g, mode); }
          const fake = window._veilT0 + t;
          GardenClouds.render(g, fake);
        }, { mode, t });
        await page.screenshot({ path: `${out}veil-${mode}-${t}.png` });
      }
    }
  }
  if (errors.length) console.log(errors.join('\n'));
  console.log('снято', want.length);
  await browser.close();
})();
