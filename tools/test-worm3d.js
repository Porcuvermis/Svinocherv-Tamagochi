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
  // Берём середину живота: на краю силуэта червь успевает качнуться мимо.
  const hit = await p.evaluate(() => { const on = []; for (let y = .3; y < .75; y += .02) for (let x = .1; x < .95; x += .05) { const h = Worm3DLab.worm.pick(x, y); if (h && h.i >= Worm3DSim.ROOT - 2 && h.i <= Worm3DSim.ROOT + 1) on.push([x, y]); } return on.length ? [0, 1].map(c => on.reduce((a, q) => a + q[c], 0) / on.length) : null; });
  ok(!!hit, 'живот находится под пальцем');
  if (hit) {
    // Оба события за один вызов: под нагрузкой между настоящими нажал и
    // отпустил проходит больше полсекунды, а это уже не тычок.
    const got = await p.evaluate(([x, y]) => { const s = Worm3DLab.worm.sim, f = s.push, c = Worm3DLab.cv; let n = 0; s.push = (...a) => { n++; f(...a); }; c.setPointerCapture = () => {}; for (const t of ['pointerdown', 'pointerup']) c.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: x, clientY: y, bubbles: true, cancelable: true })); s.push = f; return n; }, [box.x + box.w * hit[0], box.y + box.h * hit[1]]);
    ok(got === 1, 'тычок дошёл до тела');
    // Сколько качается — считаем на отдельном теле: в кадре пик зависит от
    // загрузки машины.
    const m = await p.evaluate(() => { const { V, create, ROOT } = Worm3DSim, s = create(); for (let i = 0; i < 36; i++) s.run(1 / 12); const r = s.ring[ROOT], o = s.ring.map(q => q.o.slice()); s.push(V.mad(r.c, r.Y, -r.r), V.norm([r.Y[0], 0.15, r.Y[2]]), 3.2); let m = 0; for (let i = 0; i < 24; i++) { s.run(1 / 24); s.ring.forEach((q, k) => { m = Math.max(m, V.len(V.sub(q.o, o[k]))); }); } return m; });
    ok(m > 0.04, `живот от тычка колышется (${m.toFixed(3)})`);
  }
  for (const [i, n] of ['skin', 'muscle', 'organs', 'bones'].entries()) { await p.evaluate(i => Worm3DLab.press({ layer: String(i) }), i); await p.waitForTimeout(350); if (i) await p.screenshot({ path: out + n + '.png' }); }
  for (const s of ['paint', 'plain', 'draw']) { await p.evaluate(s => Worm3DLab.press({ style: s, layer: '0' }), s); await p.waitForTimeout(250); }
  // Мимика: каждое выражение по-своему двигает лицо, два одинаковых — ошибка.
  // Различать их должен глаз, а не таблица, поэтому сравниваем КАРТИНКИ: лицо
  // мелко (48 точек), как его видно в игре. Прошлая версия на этом и погорела —
  // числа у эмоций были разные, а лица одинаково мрачные.
  const faces = await p.evaluate(async () => {
    const w = Worm3DLab.worm, H = Worm3DHead, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), pic = {}, N = 48; c.width = c.height = N; cancelAnimationFrame(Worm3DLab.raf); const cam = { ...w.cam }, rnd = Math.random; Math.random = () => 0.3; Object.assign(w.cam, { yaw: 0.5, zoom: 2.1, rise: 0, at: [0.42, 3.1, 0.42] });
    let t = w.t; const all = ['drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'blitFramebuffer'];
    for (const k of Object.keys(H.MOODS)) { w.mood = k; for (let i = 0; i < 22; i++) { t += 1 / 12; for (const q of all) if (i < 21) w.gl[q] = () => {}; else delete w.gl[q]; w.render(t); } const cv = Worm3DLab.cv; g.drawImage(cv, 0, (cv.height - cv.width) / 2, cv.width, cv.width, 0, 0, N, N); pic[k] = g.getImageData(0, 0, N, N).data.slice(); }
    Math.random = rnd; w.mood = 'calm'; Object.assign(w.cam, cam); Worm3DLab.past = t; Worm3DLab.t0 = performance.now() - t * 1000; Worm3DLab.dirty = true; Worm3DLab.raf = requestAnimationFrame(x => Worm3DLab.tick(x));
    let near = [999]; const K = Object.keys(pic); for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = pic[K[i]], b = pic[K[j]]; let d = 0; for (let q = 0; q < a.length; q += 4) d += Math.abs(a[q] + a[q + 1] + a[q + 2] - b[q] - b[q + 1] - b[q + 2]) / 3; d /= N * N; if (d < near[0]) near = [d, K[i], K[j]]; } return { n: K.length, near };
  });
  ok(faces.n === 14 && faces.near[0] > 7, `${faces.n} лиц различимы мелко (ближе всех ${faces.near[1]} и ${faces.near[2]}: ${faces.near[0].toFixed(1)})`);
  // Рябь: доля точек тела, где соседняя резко другой светлоты. Мелочь на
  // теле (черви, складки, кольца) обязана быть тихой, иначе на весу с десятком
  // таких деталей фигура читается грязью — на этом игрок поймал версию, где
  // каждый бугорок обводился тушью. Меряем по кругу: ракурса «похуже» быть не должно.
  const noisy = await p.evaluate(async () => {
    const w = Worm3DLab.worm, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), cam = { ...w.cam }, res = []; cancelAnimationFrame(Worm3DLab.raf); let t = w.t;
    for (const yaw of [0.5, 1.7, 2.9, -2.1, -1.3]) { Object.assign(w.cam, { yaw, zoom: 1.2 }); t += 1 / 12; w.render(t); const cv = Worm3DLab.cv, W = c.width = 390, H = c.height = Math.round(390 * cv.height / cv.width); g.drawImage(cv, 0, 0, W, H); const a = g.getImageData(0, 0, W, H).data, L = new Float32Array(W * H), m = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) { const r = a[i * 4], q = a[i * 4 + 1], b = a[i * 4 + 2]; L[i] = r * .3 + q * .59 + b * .11; m[i] = (r - q > 35 && b > q * .8) || L[i] < 70 ? 1 : 0; }
      let n = 0, k = 0; for (let y = 6; y < H - 6; y++) for (let x = 6; x < W - 6; x++) { const i = y * W + x; if (!(m[i] && m[i - 6] && m[i + 6] && m[i - 6 * W] && m[i + 6 * W])) continue; n++; if (Math.max(Math.abs(L[i] - L[i - 1]), Math.abs(L[i] - L[i - W])) > 18) k++; }
      res.push(100 * k / n); }
    Object.assign(w.cam, cam); Worm3DLab.past = t; Worm3DLab.t0 = performance.now() - t * 1000; Worm3DLab.dirty = true; Worm3DLab.raf = requestAnimationFrame(x => Worm3DLab.tick(x)); return res;
  });
  ok(Math.max(...noisy) < 16.5, `тело не рябит ни с какой стороны (${noisy.map(x => x.toFixed(1)).join(' · ')}%)`);
  // Кишение: часть червей наружу, через две секунды — уже другие. Брюхо чистое.
  const kin = await p.evaluate(async () => {
    const w = Worm3DLab.worm, up = () => { const a = w.kin.peek(), o = new Uint8Array(a.length / 4); for (let i = 0; i < o.length; i++) o[i] = a[i * 4 + 2] > 128 ? 1 : 0; return o; }, a = up(); cancelAnimationFrame(Worm3DLab.raf);
    // Две секунды — кадрами, а не по часам: программная видеокарта успевает за
    // них пару рисунков, и проверка мерила загрузку машины, а не червей.
    let t = w.t; const all = ['drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'blitFramebuffer']; for (let i = 0; i < 24; i++) { for (const q of all) if (i < 23) w.gl[q] = () => {}; else delete w.gl[q]; w.render(t += 1 / 12); }
    Worm3DLab.past = t; Worm3DLab.t0 = performance.now() - t * 1000; Worm3DLab.dirty = true; Worm3DLab.raf = requestAnimationFrame(x => Worm3DLab.tick(x)); const b = up(); let n = 0, moved = 0; for (let i = 0; i < a.length; i++) { n += a[i]; if (a[i] && !b[i]) moved++; }
    const C = Worm3DBody.coverAt; let belly = 0, back = 1; for (let s = 7; s < 12; s += 0.5) { belly = Math.max(belly, C(s, -Math.PI / 2)); back = Math.min(back, C(s, Math.PI / 2)); } return { part: n / a.length, moved: moved / n, belly, back, count: w.kin.count };
  });
  ok(kin.part > 0.04 && kin.part < 0.5, `черви вылезли на ${(kin.part * 100).toFixed(0)}% кожи (всего их ${kin.count})`);
  ok(kin.moved > 0.1, `за две секунды сменилось ${(kin.moved * 100).toFixed(0)}% — кишит`);
  ok(kin.belly < 0.02 && kin.back > 0.98, 'спина кишит вся, брюхо чистое');
  // Тело держат мышцы. Физику гоняем без рисования: программная видеокарта
  // рисует в сотни раз дольше, чем считает.
  const pose = await p.evaluate(() => { const s = Worm3DSim.create(), go = t => { for (let i = 0; i < t * 12; i++) s.run(1 / 12); return s.head.c[1]; }, r = {}; r.up = go(3); const a = s.ring[Worm3DSim.ROOT].c.slice(); go(12); r.still = Math.hypot(s.ring[Worm3DSim.ROOT].c[0] - a[0], s.ring[Worm3DSim.ROOT].c[2] - a[2]); s.want = 0; r.down = go(3); s.want = 1; r.again = go(6); const b = s.ring[Worm3DSim.ROOT].c.slice(); s.crawlOn = true; go(6); r.way = Math.hypot(s.ring[Worm3DSim.ROOT].c[0] - b[0], s.ring[Worm3DSim.ROOT].c[2] - b[2]); s.crawlOn = false; s.kick(5); r.fly = 0; for (let i = 0; i < 20; i++) { s.run(1 / 24); r.fly = Math.max(r.fly, s.ring[Worm3DSim.ROOT].c[1]); } r.land = go(4); return r; });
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
