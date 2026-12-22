// Кадры кухни в самой игре: общий вид и все кадры камеры (выпечка
// KitchenRoomLayer + живое svg), двери холодильника открыты и на полпути;
// время выпечки кадра и худший кадр живого слоя. Плюс снимок посреди
// переезда камеры — видно, не съезжает ли svg с выпечки.
//   NODE_PATH=/opt/node22/lib/node_modules node tools/kitchen-room-shot.js /tmp/kr-
//   python3 tools/sheet.py /tmp/kr-      → лист кадров
const { chromium } = require('playwright');
const harness = require('./harness');

(async () => {
  const out = process.argv[2] || '/tmp/kr-';
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  const page = await browser.newPage(harness.viewport({ deviceScaleFactor: 2 }));
  await harness.prepare(page);
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  await page.goto('http://127.0.0.1:8777/index.html');
  await page.waitForTimeout(2300);
  await page.evaluate(() => { GameManager.handleSinAction('gluttony'); });
  await page.waitForTimeout(1200);
  const names = ['overview', 'fridge', 'chop', 'stove', 'pot'];
  for (let i = 0; i < names.length; i++) {
    await page.evaluate((n) => {
      const g = GluttonyMinigame;
      if (n === 'fridge') { g.setCamera('fridge'); g.doors(1); }
      else { g.doors(0); g.setCamera(n); }
      // На кадрах плиты и кастрюли видно огонь, пар и уровень.
      g.setOpacity('kt-flame', n === 'stove' || n === 'pot' ? 1 : 0);
      g.setOpacity('kt-steam', n === 'pot' ? 1 : 0);
      g.setAttr('kt-pot-fill', { d: n === 'pot' ? KITCHEN_ART.potSurface(0.7) : '' });
    }, names[i]);
    await page.waitForTimeout(1100);
    await page.screenshot({ path: `${out}${i}-${names[i]}.png` });
    console.log(names[i].padEnd(9), 'печь', await page.evaluate(() => KitchenRoomLayer.lastBakeMs), 'мс');
  }
  console.log('живой слой (двери), худший кадр:', await page.evaluate(() => KitchenRoomLayer.lastLiveMs), 'мс');
  // Двери на полпути — поворот не рвёт плиту двери.
  await page.evaluate(() => { GluttonyMinigame.setCamera('fridge', true); KitchenRoomLayer.door = 0.45; KitchenRoomLayer.drawLive(); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}5-door-half.png` });
  // Середина переезда: общий вид → кастрюля.
  await page.evaluate(() => { KitchenRoomLayer.door = 0; KitchenRoomLayer.drawLive(); GluttonyMinigame.setCamera('overview', true); });
  await page.waitForTimeout(800);
  await page.evaluate(() => GluttonyMinigame.setCamera('stove'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}6-mid-move.png` });
  await page.waitForTimeout(900);
  console.log(errors.length ? errors.join('\n') : 'ошибок нет');
  await browser.close();
})();
