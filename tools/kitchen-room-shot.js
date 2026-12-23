// Кадры кухни в самой игре: общий вид и все кадры камеры (выпечка
// KitchenRoomLayer + живое svg), двери холодильника открыты и на полпути;
// время выпечки кадра и худший кадр живого слоя. Плюс снимок посреди
// переезда камеры — видно, не съезжает ли svg с выпечки. И открытие
// холодильника по кадрам: двери, лампа, дымка, блики (план 35, п. 1.1).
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
  const names = ['overview', 'fridge', 'chop', 'sink', 'pot'];
  for (let i = 0; i < names.length; i++) {
    await page.evaluate((n) => {
      const g = GluttonyMinigame;
      if (n === 'fridge') { g.setCamera('fridge'); g.doors(1); }
      else { g.doors(0); g.setCamera(n); }
      // У раковины кастрюля стоит у мойки; на кадре кастрюли видно огонь,
      // пар и уровень.
      g.potTo(n === 'sink' ? 'sink' : 'stove', 0);
      g.setOpacity('kt-flame', n === 'pot' ? 1 : 0);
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
  await page.evaluate(() => GluttonyMinigame.setCamera('sink'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}6-mid-move.png` });
  await page.waitForTimeout(900);
  // Открытие холодильника по кадрам (план 35, п. 1.1): время остановлено —
  // двери и лампа выставляются по той же кривой, что в игре, а дымка и
  // блики (Web Animations) ставятся на паузу в нужный миг.
  await page.evaluate(() => { GluttonyMinigame.setCamera('fridge', true); });
  await page.waitForTimeout(700);
  const times = [60, 180, 300, 420, 600, 900, 1500, 2600];
  for (const t of times) {
    const st = await page.evaluate((t) => {
      const L = KitchenRoomLayer, path = L.path(0, 1);
      let tl = null;
      for (let u = 0; u < 2000; u += 5) if (L.sample(path, 0, u) >= L.LAMP_AT) { tl = u; break; }
      if (!window._fxOn) { KitchenRoomFx.open(); window._fxOn = true; }
      L.door = L.sample(path, 0, t);
      L.doorHi = L.sample(path, 0, t - L.DOOR_LAG);
      L.lamp = t < tl ? 0 : L.flicker(t - tl);
      L.drawLive();
      document.getAnimations().forEach(a => { a.pause(); a.currentTime = Math.max(0, t - tl); });
      return { door: +L.door.toFixed(3), hi: +L.doorHi.toFixed(3), lamp: +L.lamp.toFixed(2) };
    }, t);
    await page.waitForTimeout(120);
    await page.screenshot({ path: `${out}7-open-${String(t).padStart(4, '0')}.png` });
    console.log('открытие', String(t).padStart(4), 'мс', JSON.stringify(st));
  }
  // То же вживую, полным ходом игры: продукты, доска, струйка дымки.
  await page.evaluate(() => {
    KitchenRoomFx.clear(); window._fxOn = false;
    KitchenRoomLayer.door = KitchenRoomLayer.doorHi = KitchenRoomLayer.lamp = 0; KitchenRoomLayer._lampT0 = null;
    GluttonyMinigame.setCamera('overview', true);
  });
  await page.waitForTimeout(800);
  await page.evaluate(() => GluttonyMinigame.openFridge());
  await page.waitForTimeout(3200);
  await page.screenshot({ path: `${out}8-fridge-game.png` });
  console.log('живой слой с лампой, худший кадр:', await page.evaluate(() => KitchenRoomLayer.lastLiveMs), 'мс');
  console.log(errors.length ? errors.join('\n') : 'ошибок нет');
  await browser.close();
})();
