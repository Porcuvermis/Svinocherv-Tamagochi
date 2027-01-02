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
  const asked = [], errors = []; p.on('request', r => { if (/worm3d-(sim|head|body|gl)/.test(r.url())) asked.push(r.url()); }); p.on('pageerror', e => errors.push(e.message));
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
  const hit = await p.evaluate(() => { for (let y = .3; y < .75; y += .02) for (let x = .2; x < .9; x += .05) { const h = Worm3DLab.worm.pick(x, y); if (h && h.i >= 6 && h.i <= 8) return [x, y]; } return null; });
  ok(!!hit, 'живот находится под пальцем');
  if (hit) {
    await p.evaluate(() => { const f = Worm3DLab.worm.sim.flesh[7]; window.__m = 0; window.__i = setInterval(() => { window.__m = Math.max(window.__m, Math.hypot(...f.o)); }, 8); });
    await p.mouse.click(box.x + box.w * hit[0], box.y + box.h * hit[1]); await p.waitForTimeout(700);
    const m = await p.evaluate(() => { clearInterval(window.__i); return window.__m; }); ok(m > 0.03, `от тычка живот колышется (${m.toFixed(3)})`);
  }
  for (const [i, n] of ['skin', 'muscle', 'organs', 'bones'].entries()) { await p.evaluate(i => Worm3DLab.press({ layer: String(i) }), i); await p.waitForTimeout(350); if (i) await p.screenshot({ path: out + n + '.png' }); }
  for (const s of ['comic', 'plain', 'paint']) { await p.evaluate(s => Worm3DLab.press({ style: s, layer: '0' }), s); await p.waitForTimeout(250); }
  // Мимика: каждое выражение по-своему двигает лицо, два одинаковых — ошибка.
  const faces = await p.evaluate(() => { const H = Worm3DHead, k = Object.keys(H.MOODS).map(m => H.mood(m)); let near = 9; for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) near = Math.min(near, Math.hypot(...Object.keys(H.BASE).map(q => k[i][q] - k[j][q]))); return { n: k.length, near }; });
  ok(faces.n === 8 && faces.near > 0.8, `восемь разных лиц (самые похожие — на ${faces.near.toFixed(1)})`);
  // Тело держат мышцы. Физику гоняем без рисования: программная видеокарта
  // рисует в сотни раз дольше, чем считает.
  const pose = await p.evaluate(() => { const s = Worm3DSim.create(), go = t => { for (let i = 0; i < t * 12; i++) s.run(1 / 12); return s.head.c[1]; }, r = {}; r.up = go(3); const a = s.ring[7].c.slice(); go(12); r.still = Math.hypot(s.ring[7].c[0] - a[0], s.ring[7].c[2] - a[2]); s.want = 0; r.down = go(3); s.want = 1; r.again = go(6); const b = s.ring[7].c.slice(); s.crawlOn = true; go(6); r.way = Math.hypot(s.ring[7].c[0] - b[0], s.ring[7].c[2] - b[2]); s.crawlOn = false; s.kick(5); r.fly = 0; for (let i = 0; i < 20; i++) { s.run(1 / 24); r.fly = Math.max(r.fly, s.ring[7].c[1]); } r.land = go(4); return r; });
  ok(pose.up > 3 && pose.still < 0.1, `стоит сам и не уползает (голова ${pose.up.toFixed(2)}, сдвиг за 12 с ${pose.still.toFixed(3)})`);
  ok(pose.down < 1.2 && pose.again > 3, `отпустил мышцы — осел (${pose.down.toFixed(2)}), вернул — поднялся (${pose.again.toFixed(2)})`);
  ok(pose.way > 0.5 && pose.fly > 1.3 && pose.land > 3, `ползёт (${pose.way.toFixed(2)}), прыгает (${pose.fly.toFixed(2)}) и приземляется на место`);
  await p.evaluate(() => { Worm3DLab.press({ act: 'crawl' }); Worm3DLab.press({ act: 'full' }); Worm3DLab.press({ act: 'jump' }); Worm3DLab.press({ mood: 'gluttony' }); }); await p.waitForTimeout(1500);
  const live = await p.evaluate(() => { const w = Worm3DLab.worm, s = w.sim; return { fin: s.ring.every(r => r.c.every(isFinite)) && s.head.c.every(isFinite) && w.body.gut.every(g => g.p.every(isFinite)) && Object.values(w.face).every(isFinite), err: w.gl.getError() }; });
  ok(live.fin, 'ползёт, раздут, прыгает и кривляется — физика цела'); ok(live.err === 0, 'видеокарта без ошибок');
  await p.screenshot({ path: out + 'crawl.png' });
  await p.click('#w3-x'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !document.getElementById('w3-root') && !Worm3DLab.worm && getComputedStyle(document.getElementById('game-container').firstElementChild).visibility === 'visible'), 'закрылась, комната на месте');
  await p.evaluate(() => Worm3DLab.open()); await p.waitForFunction(() => Worm3DLab.worm && Worm3DLab.worm.frames > 2, null, { timeout: 12000 }).then(() => ok(true, 'открывается второй раз'), () => ok(false, 'открывается второй раз'));
  errors.forEach(e => console.log('  ОШИБКА ' + e)); ok(!errors.length, 'без ошибок в консоли');
  await b.close(); process.exit(bad ? 1 : 0);
})();
