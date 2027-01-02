// ============ 3D-ЧЕРВЬ: СТЕНД ЖИВ И НЕ ТРОГАЕТ ИГРУ ============
// Опытная модель (src/worm3d/) грузится только по кнопке, крутится пальцем,
// раздевается по слоям, не роняет физику и уходит без следа.
//     node tools/test-worm3d.js [/tmp/shot-]
const { chromium } = require('playwright');
const harness = require('./harness');
(async () => {
  const out = process.argv[2] || '/tmp/worm3d-';
  const b = await chromium.launch({ executablePath: require('./chrome-path'), args: ['--enable-unsafe-swiftshader'] });
  const p = await b.newPage(harness.viewport({ deviceScaleFactor: 2 })); await harness.prepare(p); p.setDefaultTimeout(8000);
  const asked = [], errors = []; p.on('request', r => { if (/worm3d-(geo|body|gl)/.test(r.url())) asked.push(r.url()); }); p.on('pageerror', e => errors.push(e.message));
  let bad = 0; const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) bad++; };
  await p.goto('http://127.0.0.1:8777/index.html'); await p.waitForTimeout(2600);
  ok(!asked.length, 'при запуске игры модель не грузится');
  await p.evaluate(() => { DebugMode.toggle(); document.querySelector('[data-act="worm3d"]').click(); });
  await p.waitForFunction(() => Worm3DLab.worm && Worm3DLab.worm.frames > 3, null, { timeout: 12000 });
  ok(true, 'открылась кнопкой из debug-панели');
  await p.evaluate(() => { Worm3DLab.spin = false; Worm3DLab.sync(); });
  const box = await p.evaluate(() => { const r = Worm3DLab.cv.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  await p.screenshot({ path: out + 'skin.png' });
  const y0 = await p.evaluate(() => Worm3DLab.worm.cam.yaw);
  await p.mouse.move(box.x + box.w * .3, box.y + box.h * .2); await p.mouse.down(); await p.mouse.move(box.x + box.w * .6, box.y + box.h * .22, { steps: 6 }); await p.mouse.up();
  await p.waitForTimeout(900);
  ok(Math.abs(await p.evaluate(() => Worm3DLab.worm.cam.yaw) - y0) > 0.5, 'палец обводит червя кругом');
  // Тычок ищем по самому червю: точка живота на экране.
  const hit = await p.evaluate(() => { for (let y = .35; y < .75; y += .02) for (let x = .2; x < .9; x += .05) { const h = Worm3DLab.worm.pick(x, y); if (h && h.i === 3) return [x, y]; } return null; });
  ok(!!hit, 'живот находится под пальцем');
  if (hit) {
    await p.evaluate(() => { const f = Worm3DLab.worm.sim.flesh[3]; window.__m = 0; window.__i = setInterval(() => { window.__m = Math.max(window.__m, Math.hypot(...f.o)); }, 8); });
    await p.mouse.click(box.x + box.w * hit[0], box.y + box.h * hit[1]); await p.waitForTimeout(700);
    const m = await p.evaluate(() => { clearInterval(window.__i); return window.__m; }); ok(m > 0.03, `от тычка живот колышется (${m.toFixed(3)})`);
  }
  for (const [i, n] of ['skin', 'muscle', 'organs', 'bones'].entries()) { await p.evaluate(i => Worm3DLab.press({ layer: String(i) }), i); await p.waitForTimeout(350); if (i) await p.screenshot({ path: out + n + '.png' }); }
  for (const s of ['game', 'comic', 'ink', 'plain', 'draw']) { await p.evaluate(s => Worm3DLab.press({ style: s, layer: '0' }), s); await p.waitForTimeout(250); }
  await p.evaluate(() => { Worm3DLab.press({ act: 'crawl' }); Worm3DLab.press({ act: 'belly' }); Worm3DLab.press({ act: 'jump' }); }); await p.waitForTimeout(1500);
  const live = await p.evaluate(() => { const s = Worm3DLab.worm.sim; return { fin: s.balls.flat().every(isFinite) && s.head.p.every(isFinite), low: Math.min(...s.balls.map(b => b[1] - b[3])), err: Worm3DLab.worm.gl.getError() }; });
  ok(live.fin && live.low > -3.35, `ползёт, раздут и прыгает — физика цела (низ ${live.low.toFixed(2)})`); ok(live.err === 0, 'видеокарта без ошибок');
  await p.screenshot({ path: out + 'crawl.png' });
  await p.click('#w3-x'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !document.getElementById('w3-root') && !Worm3DLab.worm && getComputedStyle(document.getElementById('game-container').firstElementChild).visibility === 'visible'), 'закрылась, комната на месте');
  await p.evaluate(() => Worm3DLab.open()); await p.waitForFunction(() => Worm3DLab.worm && Worm3DLab.worm.frames > 2, null, { timeout: 12000 }).then(() => ok(true, 'открывается второй раз'), () => ok(false, 'открывается второй раз'));
  errors.forEach(e => console.log('  ОШИБКА ' + e)); ok(!errors.length, 'без ошибок в консоли');
  await b.close(); process.exit(bad ? 1 : 0);
})();
