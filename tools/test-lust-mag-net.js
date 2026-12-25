const { chromium } = require('playwright');
const harness = require('./harness');

// ================= ПРОВЕРКА: ЖУРНАЛ ПОХОТИ НА ПЛОХОЙ СЕТИ =================
// Первый запуск новой сборки: кеш пуст, картинки журнала запрошены вместе с
// тремя сотнями файлов, и запрос обрывается. Журнал на унитазе обязан доехать
// со второй-третьей попытки, а не пропасть до перезапуска (docs/traps.md, п. 200).
//
// Что журнал ВИДЕН, спрашивается у снимка, а не у атрибутов: svg-<image> с
// адресом и сорванной загрузкой по разметке неотличим от целого. Кадр с
// журналом сравнивается с кадром без него (группа спрятана) — должны разойтись.
//
// Запуск (из корня, при поднятом `python3 -m http.server 8777`):
//     node tools/test-lust-mag-net.js /tmp/shots-
(async () => {
  const out = process.argv[2] || '/tmp/lust-mag-net-';
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  let bad = 0;
  const check = (ok, text) => { console.log((ok ? '  ✓ ' : '  ✗ ') + text); if (!ok) bad++; };

  // veil — войти настоящим переходом, через пену (в прогонах она выключена).
  const visit = async (name, drops, veil) => {
    // Прерываем сами, поэтому service worker не нужен: он забрал бы запросы себе.
    const ctx = await browser.newContext(harness.viewport({ serviceWorkers: 'block' }));
    const page = await ctx.newPage();
    await harness.prepare(page);
    const seen = {};
    await page.route(/\/mag-(cover|flap|top|stack)\.(png|jpg)/, (r) => {
      const u = r.request().url();
      seen[u] = (seen[u] || 0) + 1;
      return drops(seen[u]) ? r.abort() : r.continue();
    });
    await page.goto('http://localhost:8777/index.html');
    await page.waitForFunction(() => typeof LustMinigame !== 'undefined' && LustMinigame.screenElement);
    await page.evaluate((veil) => {
      if (!veil) return LustMinigame.open();
      window.SVINO_VEIL = 1;
      MgVeil.enter(LustMinigame);
    }, veil);
    return { ctx, page, name, seen };
  };
  // Доля точек журнала, которые меняются, если его группу спрятать.
  const seenMag = async ({ page, name }, id) => {
    const clip = await page.evaluate((id) => {
      BATH_MAG.call.stop();
      const r = document.getElementById(id).getBoundingClientRect();
      const s = document.getElementById('lust-game').getBoundingClientRect();
      const x = Math.max(r.x, s.x), y = Math.max(r.y, s.y);
      return { x, y, width: Math.min(r.right, s.right) - x, height: Math.min(r.bottom, s.bottom) - y };
    }, id);
    const on = await page.screenshot({ clip, path: `${out}${name}-${id}.png` });
    await page.evaluate((id) => { document.getElementById(id).style.visibility = 'hidden'; }, id);
    const off = await page.screenshot({ clip });
    await page.evaluate((id) => { document.getElementById(id).style.visibility = ''; }, id);
    return page.evaluate(async ([a, b]) => {
      const px = async (s) => {
        const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode();
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        return x.getImageData(0, 0, c.width, c.height).data;
      };
      const A = await px(a), B = await px(b);
      let n = 0;
      for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) n++;
      return n / (A.length / 4);
    }, [on.toString('base64'), off.toString('base64')]);
  };

  // 1. Два обрыва подряд — к раскрытию пены журнал уже на месте.
  const flaky = visit('flaky', (n) => n <= 2).then(async (v) => {
    await v.page.evaluate(() => LustMinigame.veilReady());
    await v.page.waitForTimeout(300);
    const top = await seenMag(v, 'bt-mag-top'), stack = await seenMag(v, 'bt-mag-stack');
    check(top > 0.3, `верхний журнал виден после двух обрывов (${(top * 100).toFixed(0)}% точек)`);
    check(stack > 0.05, `стопка под ним видна (${(stack * 100).toFixed(0)}% точек)`);
    check(await v.page.evaluate(() => document.querySelector('.bmc-flap img').naturalWidth > 0), 'лента уголка зова загрузилась');
    check(Object.values(v.seen).every(n => n >= 3), 'обрывы и правда были: каждая картинка просилась трижды');
    await v.ctx.close();
  });

  // 2. Сеть лежала, пока игрок уже в ванной, — журнал встаёт сам, без перезахода.
  let up = false;
  const late = visit('late', () => !up).then(async (v) => {
    await v.page.waitForTimeout(1000);
    const none = await seenMag(v, 'bt-mag-top');
    check(none < 0.02, 'пока сети нет — журнала нет (замер отличает пустое место)');
    up = true;
    await v.page.waitForFunction(() => !document.querySelector('#lust-game [data-pic]'), null, { timeout: 20000 });
    await v.page.waitForTimeout(500);
    const top = await seenMag(v, 'bt-mag-top');
    check(top > 0.3, `сеть вернулась — журнал появился сам (${(top * 100).toFixed(0)}% точек)`);
    await v.ctx.close();
  });

  // 3. Пена — окно загрузки: сеть лежит дольше прежнего предела в 6 секунд —
  //    экран закрыт; вернулась — раскрывается, и журнал уже на месте.
  const veilUp = (v) => v.page.evaluate(() => MgVeil.busy && MgVeil.state === 'enter');
  const opened = (v, ms) => v.page.waitForFunction(() => !MgVeil.busy, null, { timeout: ms }).then(() => true, () => false);
  let up3 = false;
  const foam = visit('foam', () => !up3, true).then(async (v) => {
    await v.page.waitForTimeout(9000);
    check(await veilUp(v), 'картинок нет девять секунд — пена держит экран закрытым');
    up3 = true;
    check(await opened(v, 15000), 'картинки доехали — пена раскрылась');
    const top = await seenMag(v, 'bt-mag-top');
    check(top > 0.3, `и журнал под ней уже на месте (${(top * 100).toFixed(0)}% точек)`);
    await v.ctx.close();
  });

  // 4. Стопор: картинок не будет вовсе — пена не вечная.
  const dead = visit('dead', () => true, true).then(async (v) => {
    check(await opened(v, 35000), 'картинок нет совсем — пена всё равно отпускает');
    await v.ctx.close();
  });

  await Promise.all([flaky, late, foam, dead]);
  await browser.close();
  console.log(bad ? `\nПРОВАЛОВ: ${bad}` : '\nВсё на месте.');
  process.exit(bad ? 1 : 0);
})();
