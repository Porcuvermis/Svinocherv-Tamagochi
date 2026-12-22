// Кадры новой кухни (рисунок kitchen-room-paint.js): общий вид и все кадры
// камеры, как их видно через 🐞 → «новая кухня»; время выпечки кадра.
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
  await page.waitForTimeout(900);
  await page.evaluate(() => KitchenRoomPreview.open(KitchenDebug.host || document.getElementById('gluttony-game')));
  const names = await page.evaluate(() => KitchenRoomPreview.ORDER);
  for (let i = 0; i < names.length; i++) {
    if (i) await page.evaluate(() => KitchenRoomPreview.next());
    await page.waitForTimeout(1100);
    console.log(names[i].padEnd(9), 'печь', await page.evaluate(() => KitchenRoomPreview.lastBakeMs), 'мс');
    await page.screenshot({ path: `${out}${i}-${names[i]}.png` });
  }
  const f = await page.evaluate(() => KITCHEN_ROOM.focus());
  for (const k in f) console.log(k.padEnd(9), Object.values(f[k]).map(v => Math.round(v)).join(' '));
  console.log(errors.length ? errors.join('\n') : 'ошибок нет');
  await browser.close();
})();
