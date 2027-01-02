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
  const asked = [], errors = []; p.on('request', r => { if (/worm3d-(sim|head|guts|body|gl)/.test(r.url())) asked.push(r.url()); }); p.on('pageerror', e => errors.push(e.message));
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
    // Угасание: глаз — источник. Закрыли вентиль — низ пустеет первым, остаток
    // догорает вверху. Втягиваться обратно огню нельзя (так было, игрок поймал).
    const burn = [], shoot = () => { const cv = Worm3DLab.cv; g.drawImage(cv, 0, (cv.height - cv.width) / 2, cv.width, cv.width, 0, 0, N, N); const a = g.getImageData(0, 0, N, N).data; let n = 0, y = 0; for (let q = 0; q < a.length; q += 4) if (a[q + 1] > a[q] + 50 && a[q + 1] > a[q + 2] + 50) { n++; y += Math.floor(q / 4 / N); } return [n, n ? y / n : 0]; };
    // Камера дальше, чем для лиц: срежь кадр верх огня — и середина зелени стоит на месте.
    const near_ = { zoom: w.cam.zoom, at: w.cam.at }; Object.assign(w.cam, { zoom: 1.5, at: [0.42, 3.9, 0.42] });
    w.mood = 'envy'; for (let i = 0; i < 40; i++) { t += 1 / 24; for (const q of all) if (i < 39) w.gl[q] = () => {}; else delete w.gl[q]; w.render(t); } burn.push(shoot()); w.mood = 'calm'; let dry = false;
    for (let i = 1; i <= 36; i++) { t += 1 / 24; const see = i === 3 || i === 5 || i === 36; for (const q of all) if (!see) w.gl[q] = () => {}; else delete w.gl[q]; w.render(t); if (i === 3) { const m = w.fire.table(); dry = m[0] === 0 && m[1] === 0 && m[5] > 0.5; } if (see) burn.push(shoot()); }
    Object.assign(w.cam, near_);
    // Гнев: глаза залиты углём, огонь стоит отвесно; ушёл гнев — уголь остыл и сошёл.
    const go = (m, n) => { w.mood = m; for (let i = 1; i <= n; i++) { t += 1 / 24; for (const q of all) if (i < n) w.gl[q] = () => {}; else delete w.gl[q]; w.render(t); } }, row = [];
    go('wrath', 8); row.push([w.coal.fill, w.camp.live]); go('wrath', 40); row.push([w.coal.fill, w.camp.live, w.coal.heat]); const up = Worm3DFire.rise(w.V4, { v: [0, 0, 0] }), rage = { row, tilt: Math.abs(up[0]), red: 0, green: 0 };
    { const cv = Worm3DLab.cv; g.drawImage(cv, 0, (cv.height - cv.width) / 2, cv.width, cv.width, 0, 0, N, N); const a = g.getImageData(0, 0, N, N).data; for (let q = 0; q < a.length; q += 4) { if (a[q] > 200 && a[q] > a[q + 2] + 130) rage.red++; if (a[q + 1] > a[q] + 20) rage.green++; } }
    go('calm', 10); row.push([w.coal.heat, w.camp.table()[0]]); go('calm', 44); row.push([w.coal.fill, w.camp.live]);
    Math.random = rnd; w.mood = 'calm'; Object.assign(w.cam, cam); Worm3DLab.past = t; Worm3DLab.t0 = performance.now() - t * 1000; Worm3DLab.dirty = true; Worm3DLab.raf = requestAnimationFrame(x => Worm3DLab.tick(x));
    let near = [999]; const K = Object.keys(pic); for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = pic[K[i]], b = pic[K[j]]; let d = 0; for (let q = 0; q < a.length; q += 4) d += Math.abs(a[q] + a[q + 1] + a[q + 2] - b[q] - b[q + 1] - b[q + 2]) / 3; d /= N * N; if (d < near[0]) near = [d, K[i], K[j]]; } // Зависть красит не кожу, а глаза: сколько сочной зелени и сколько розового против покоя.
    const part = (k, f) => { const a = pic[k]; let n = 0; for (let q = 0; q < a.length; q += 4) if (f(a[q], a[q + 1], a[q + 2])) n++; return n / (N * N); }, green = (r, g, b) => g > r + 50 && g > b + 50, pink = (r, g, b) => r > g + 30 && b > g - 12; // второе отсекает охру
    return { n: K.length, near, burn, dry, rage, live: w.fire.live, fire: [part('envy', green), part('calm', green)], skin: part('envy', pink) / part('calm', pink), ill: part('disgust', pink) / part('calm', pink) };
  });
  ok(faces.n === 14 && faces.near[0] > 7, `${faces.n} лиц различимы мелко (ближе всех ${faces.near[1]} и ${faces.near[2]}: ${faces.near[0].toFixed(1)})`);
  ok(faces.fire[0] > 0.03 && faces.fire[1] < 0.005 && faces.skin > 0.6, `зависть: глаза полыхают зелёным, кожа остаётся розовой (огня ${(faces.fire[0] * 100).toFixed(1)}% кадра, розового ${(faces.skin * 100).toFixed(0)}% от покоя)`);
  const [b0, b1, b2, b3] = faces.burn; ok(faces.dry && b2[0] > 2 && b1[1] < b0[1] && b2[1] < b1[1] - 1 && b2[1] < b0[1] - 5 && b3[0] === 0 && !faces.live, `огонь гаснет снизу и догорает вверху (высота от верха кадра ${[b0, b1, b2].map(b => `${b[1].toFixed(0)} (${b[0]} точек)`).join(' → ')}, в конце пусто)`);
  const { row: [r0, r1, r2, r3], red, green: gr, tilt } = faces.rage;
  ok(r0[0] > 0.3 && r0[0] < 1 && !r0[1] && r1[0] === 1 && r1[1] && r1[2] === 1 && red > 60 && gr < 4 && tilt < 0.01, `гнев: глаза заливает углём, потом отвесно горит огонь (жара ${(red / 23.04).toFixed(1)}% кадра, наклон ${tilt.toFixed(3)})`);
  ok(r2[0] < 0.6 && r2[1] === 0 && r3[0] === 0 && !r3[1], 'гнев ушёл: огню нечего гореть, уголь остыл и сошёл');
  ok(faces.ill > 0.75, `отвращение: кожа не желтеет (розового ${(faces.ill * 100).toFixed(0)}% от покоя)`);
  // Кожа лица не проходит сквозь себя и не сминается (worm3d-folds.js). На этом
  // игрок поймал прошлую мимику: складки проваливались друг в друга. Второй
  // заход — с запасом силы: пружины лица на смене чувства перелетают цель.
  const two = await b.newPage(); two.on('pageerror', e => errors.push(e.message)); await two.goto('http://127.0.0.1:8777/tools/worm3d.html'); await two.waitForFunction(() => window.shot && window.folds);
  const skin = await two.evaluate(() => { shot({ w: 60, h: 60, steps: 2 }); const worst = (r, k, f) => Object.entries(r).reduce((a, [m, o]) => f(o[k], a[0]) ? [o[k], m] : a, [k === 'least' ? 9 : -1, '']); const all = Object.keys(Worm3DHead.MOODS), r = folds(all), q = folds(all, 1.5); return { thin: worst(r, 'least', (x, y) => x < y), bent: worst(r, 'broken', (x, y) => x > y), sum: Object.values(r).reduce((s, o) => s + o.broken, 0), over: worst(q, 'least', (x, y) => x < y) }; }); await two.close();
  ok(skin.thin[0] > 0.1 && skin.over[0] > 0, `кожа лица нигде не вывернута (сжата сильнее всего: ${skin.thin[1]} ${skin.thin[0].toFixed(2)}, с запасом ${skin.over[1]} ${skin.over[0].toFixed(2)})`);
  ok(skin.bent[0] < 10 && skin.sum < 20, `складки не сломаны (изломов всего ${skin.sum}, больше всех ${skin.bent[1]} — ${skin.bent[0]})`);
  // Рябь: доля точек тела, где соседняя резко другой светлоты. Мелочь на
  // теле (черви, складки, кольца) обязана быть тихой, иначе на весу с десятком
  // таких деталей фигура читается грязью — на этом игрок поймал версию, где
  // каждый бугорок обводился тушью. Меряем по кругу: ракурса «похуже» быть не должно.
  const noisy = await p.evaluate(async () => {
    const w = Worm3DLab.worm, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), cam = { ...w.cam }, res = []; cancelAnimationFrame(Worm3DLab.raf); let t = w.t;
    w.q = 1;                                                 // чёткость на медленной машине уже могла упасть
    for (const yaw of [0.5, 1.7, 2.9, -2.1, -1.3]) { Object.assign(w.cam, { yaw, zoom: 1.2 }); t += 1 / 12; w.render(t); const cv = Worm3DLab.cv, W = c.width = 390, H = c.height = Math.round(390 * cv.height / cv.width); g.drawImage(cv, 0, 0, W, H); const a = g.getImageData(0, 0, W, H).data, L = new Float32Array(W * H), m = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) { const r = a[i * 4], q = a[i * 4 + 1], b = a[i * 4 + 2]; L[i] = r * .3 + q * .59 + b * .11; m[i] = (r - q > 35 && b > q * .8) || L[i] < 70 ? 1 : 0; }
      let n = 0, k = 0; for (let y = 6; y < H - 6; y++) for (let x = 6; x < W - 6; x++) { const i = y * W + x; if (!(m[i] && m[i - 6] && m[i + 6] && m[i - 6 * W] && m[i + 6 * W])) continue; n++; if (Math.max(Math.abs(L[i] - L[i - 1]), Math.abs(L[i] - L[i - W])) > 18) k++; }
      res.push(100 * k / n); }
    Object.assign(w.cam, cam); Worm3DLab.past = t; Worm3DLab.t0 = performance.now() - t * 1000; Worm3DLab.dirty = true; Worm3DLab.raf = requestAnimationFrame(x => Worm3DLab.tick(x)); return res;
  });
  ok(Math.max(...noisy) < 16.5, `тело не рябит ни с какой стороны (${noisy.map(x => x.toFixed(1)).join(' · ')}%)`);
  // Вылезший червь — другого цвета, чем кожа под ним: рисуем тот же миг с
  // пловцами и без них и сравниваем точки, которые они закрыли.
  const seen = await p.evaluate(() => {
    const w = Worm3DLab.worm, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), cam = { ...w.cam }, cv = Worm3DLab.cv, W = c.width = 195, H = c.height = Math.round(195 * cv.height / cv.width), swim = w.kin.swim, t = w.t, pic = () => { w.render(t); g.drawImage(cv, 0, 0, W, H); return g.getImageData(0, 0, W, H).data.slice(); }; cancelAnimationFrame(Worm3DLab.raf); Object.assign(w.cam, { yaw: 2.9, zoom: 1.2 });
    const a = pic(); w.kin.swim = () => {}; const b = pic(); w.kin.swim = swim; let n = 0, d = 0; for (let i = 0; i < a.length; i += 4) { const q = Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]); if (q > 12) { n++; d += q; } }
    Object.assign(w.cam, cam); Worm3DLab.dirty = true; Worm3DLab.raf = requestAnimationFrame(x => Worm3DLab.tick(x)); return { far: d / n, n };
  });
  ok(seen.far > 66, `вылезшие черви видны на коже (отличие цвета ${seen.far.toFixed(0)})`);
  // Живут по всей спине, а не по бокам: смотрим ровно со спины, какую долю
  // середины и краёв закрывают вылезшие (с ними и без них, пять моментов).
  const home = await p.evaluate(() => {
    const w = Worm3DLab.worm, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), cam = { ...w.cam }, cv = Worm3DLab.cv, W = c.width = 195, H = c.height = Math.round(195 * cv.height / cv.width), swim = w.kin.swim, all = ['drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'blitFramebuffer'], mid = [0, 0], side = [0, 0]; let t = w.t; cancelAnimationFrame(Worm3DLab.raf); Object.assign(w.cam, { yaw: 3.6, zoom: 1.2, rise: 0 });
    const pic = () => { w.render(t); g.drawImage(cv, 0, 0, W, H); return g.getImageData(0, 0, W, H).data.slice(); };
    for (let k = 0; k < 5; k++) { for (const q of all) w.gl[q] = () => {}; for (let i = 0; i < 18; i++) w.render(t += 1 / 12); for (const q of all) delete w.gl[q]; const a = pic(); w.kin.swim = () => {}; const b = pic(); w.kin.swim = swim;
      for (let y = Math.round(H * .30); y < H * .50; y++) { const on = x => { const i = (y * W + x) * 4; return b[i] - b[i + 1] > 35 && b[i + 2] > b[i + 1] * .8; }; let x0 = W, x1 = 0; for (let x = 0; x < W; x++) if (on(x)) { x0 = Math.min(x0, x); x1 = x; } if (x1 - x0 < 20) continue; for (let x = x0; x <= x1; x++) { const u = Math.abs((x - x0) / (x1 - x0) - .5) * 2, i = (y * W + x) * 4, hit = Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) > 20 ? 1 : 0, s = u < .4 ? mid : side; s[0] += hit; s[1]++; } } }
    Object.assign(w.cam, cam); Worm3DLab.past = t; Worm3DLab.t0 = performance.now() - t * 1000; Worm3DLab.dirty = true; Worm3DLab.raf = requestAnimationFrame(x => Worm3DLab.tick(x)); return { mid: mid[0] / mid[1], side: side[0] / side[1] };
  });
  ok(home.mid > home.side * .6, `хребет заселён не хуже боков (черви закрывают ${(home.mid * 100).toFixed(0)}% середины и ${(home.side * 100).toFixed(0)}% краёв)`);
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
  // Ритм: поза на двойках, быстрое на единицах, а камера и ход — ровно. Время
  // подставное, экран 60 Гц, рисование выключено: меряем решения, не машину.
  const beat = await p.evaluate(() => {
    const L = Worm3DLab, w = L.worm, all = ['drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'blitFramebuffer', 'generateMipmap'], raf = window.requestAnimationFrame, auto = L.auto, r = {}; cancelAnimationFrame(L.raf); window.requestAnimationFrame = () => 0; L.auto = false; for (const q of all) w.gl[q] = () => {}; let t = performance.now();
    const go = (sec, name) => { const f0 = w.frames, d0 = w.drawings, X = [[], []]; for (let i = 0; i < sec * 60; i++) { const f = w.frames; L.tick(t += 1000 / 60); if (w.frames > f) { const c = w.sim.ring[Worm3DSim.ROOT].c; X[0].push([c[0] + w.slide[0], c[2] + w.slide[2]]); X[1].push([c[0], c[2]]); } } const jerk = P => { const d = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])), m = d.reduce((a, b) => a + b, 0) / d.length; return Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / d.length) / m; }; if (name) r[name] = { pose: (w.drawings - d0) / sec, frames: (w.frames - f0) / sec, slid: jerk(X[0]), held: jerk(X[1]) }; };
    go(3); go(4, 'calm'); w.sim.crawlOn = true; go(2); go(4, 'crawl'); w.sim.crawlOn = false; go(4); L.spin = true; go(3, 'spin'); L.spin = false; go(1); L.press({ act: 'jump' }); go(0.4, 'jump'); go(3);
    for (const q of all) delete w.gl[q]; window.requestAnimationFrame = raf; L.auto = auto; L.past = (t - L.t0) / 1000; L.t0 = performance.now() - L.past * 1000; L.last = 0; L.lastRaf = L.lastDraw = 0; L.g = null; L.dirty = true; L.raf = raf(x => L.tick(x));
    // Хвост после остановки сворачивается, а не щёлкает.
    const s = Worm3DSim.create(); for (let i = 0; i < 72; i++) s.run(1 / 24); s.crawlOn = true; for (let i = 0; i < 120; i++) s.run(1 / 24); s.crawlOn = false; let was = s.ring.map(q => q.c.slice()), whip = 0; for (let i = 0; i < 72; i++) { s.run(1 / 24); s.ring.forEach((q, k) => { whip = Math.max(whip, Worm3DSim.V.len(Worm3DSim.V.sub(q.c, was[k])) * 24); }); was = s.ring.map(q => q.c.slice()); } r.whip = whip; return r;
  });
  const n1 = x => x.toFixed(0);
  ok(beat.calm.pose < 15 && beat.calm.frames < 15, `в покое телефон отдыхает: ${n1(beat.calm.frames)} кадров в секунду`);
  ok(beat.crawl.pose < 17 && beat.crawl.frames > 25, `ползёт: поза ${n1(beat.crawl.pose)} в секунду, экран ${n1(beat.crawl.frames)}`);
  ok(beat.crawl.slid < beat.crawl.held * 0.75, `между позами тело едет, а не стоит (рваность ${beat.crawl.slid.toFixed(2)} против ${beat.crawl.held.toFixed(2)})`);
  ok(beat.spin.pose < 17 && beat.spin.frames > 28, `вращение ровное: поза ${n1(beat.spin.pose)}, экран ${n1(beat.spin.frames)}`);
  ok(beat.jump.pose > 19, `прыжок — на единицах: ${n1(beat.jump.pose)} поз в секунду`);
  ok(beat.whip < 7, `хвост после остановки не щёлкает (${beat.whip.toFixed(1)})`);
  // Тело держат мышцы. Физику гоняем без рисования: программная видеокарта
  // рисует в сотни раз дольше, чем считает.
  const pose = await p.evaluate(() => { const s = Worm3DSim.create(), go = t => { for (let i = 0; i < t * 12; i++) s.run(1 / 12); return s.head.c[1]; }, r = {}; r.up = go(3); const a = s.ring[Worm3DSim.ROOT].c.slice(); go(12); r.still = Math.hypot(s.ring[Worm3DSim.ROOT].c[0] - a[0], s.ring[Worm3DSim.ROOT].c[2] - a[2]); s.want = 0; r.down = go(3); s.want = 1; r.again = go(6); const b = s.ring[Worm3DSim.ROOT].c.slice(); s.crawlOn = true; go(6); r.way = Math.hypot(s.ring[Worm3DSim.ROOT].c[0] - b[0], s.ring[Worm3DSim.ROOT].c[2] - b[2]); s.crawlOn = false; s.kick(5); r.fly = 0; for (let i = 0; i < 20; i++) { s.run(1 / 24); r.fly = Math.max(r.fly, s.ring[Worm3DSim.ROOT].c[1]); } r.land = go(4); return r; });
  ok(pose.up > 3 && pose.still < 0.1, `стоит сам и не уползает (голова ${pose.up.toFixed(2)}, сдвиг за 12 с ${pose.still.toFixed(3)})`);
  ok(pose.down < 1.2 && pose.again > 3, `отпустил мышцы — осел (${pose.down.toFixed(2)}), вернул — поднялся (${pose.again.toFixed(2)})`);
  ok(pose.way > 0.5 && pose.fly > 1.3 && pose.land > 3, `ползёт (${pose.way.toFixed(2)}), прыгает (${pose.fly.toFixed(2)}) и приземляется на место`);
  await p.evaluate(() => { Worm3DLab.press({ act: 'crawl' }); Worm3DLab.press({ act: 'full' }); Worm3DLab.press({ act: 'jump' }); Worm3DLab.press({ mood: 'gluttony' }); }); await p.waitForTimeout(1500);
  // Еда: съел — прошла весь путь. Гоняем без рисования: важны не кадры, а то,
  // что комок раздвигает место, где он сейчас, живот растёт и всё выходит.
  const ate = await p.evaluate(() => {
    const w = Worm3DLab.worm, b = w.body, s = w.sim, r = { zones: [], neck: 0, tail: 0, gut: 0, fill: 0, belly: 0, bag: 0, hop: 0, off: 0 }; cancelAnimationFrame(Worm3DLab.raf); let t = w.t; b.meals.length = b.drops.length = 0; s.crawlOn = false; s.want = 1;
    const go = n => { for (let i = 0; i < n; i++) { t += 1 / 12; s.run(1 / 12); b.live(1 / 12, t); } }, top = k => Math.max(...b.gut.map(g => g.r)); go(36);
    // Кишка упругая: петли держатся своих мест в теле и не скачут.
    const V = Worm3DSim.V, loc = () => b.gut.map(g => { const R = s.ring[g.home.i], d = V.sub(g.p, R.c); return [V.dot(d, R.X), V.dot(d, R.Y), V.dot(d, R.Z)]; }), at0 = loc(); let was = at0; const sway = () => { const l = loc(); l.forEach((x, k) => { r.hop = Math.max(r.hop, V.len(V.sub(x, was[k])) * 12); r.off = Math.max(r.off, V.len(V.sub(x, at0[k]))); }); was = l; };
    const r0 = s.ring[8].r, g0 = top(), b0 = b.sacs[0].r, f0 = b.fill; Worm3DLab.press({ act: 'feed' }); r.pressed = b.meals.length;
    const all = Object.values(b.PACE).reduce((a, x) => a + x, 0); for (let i = 0; i < all * 12 + 14; i++) { go(1); sway(); const m = b.meals[0]; if (m && m.w && r.zones[r.zones.length - 1] !== m.w.zone) r.zones.push(m.w.zone); for (let q = 0.5; q < 4; q += 0.25) r.neck = Math.max(r.neck, b.swell(q)); for (let q = 16; q < 23; q += 0.25) r.tail = Math.max(r.tail, b.swell(q)); r.gut = Math.max(r.gut, top() / g0); r.belly = Math.max(r.belly, s.ring[8].r / r0); r.bag = Math.max(r.bag, b.sacs[0].r / b0); r.fill = Math.max(r.fill, b.fill); }
    r.drops = b.drops.length; go(24); r.floor = b.drops.every(d => d.p[1] < 0.01); r.left = b.fill - f0; r.fin = b.gut.every(g => g.p.every(isFinite)) && b.sacs.every(o => o.p.every(isFinite));
    // Закрыл игру и вернулся через час: место куска — формула от времени.
    const W = Worm3DGuts.where; r.later = W(3600).zone; r.same = W(5).u === W(5).u && W(5).zone === 'cook'; b.drops.length = 0;
    Worm3DLab.past = t; Worm3DLab.t0 = performance.now() - t * 1000; Worm3DLab.dirty = true; Worm3DLab.raf = requestAnimationFrame(x => Worm3DLab.tick(x)); return r;
  });
  ok(ate.pressed === 1 && ate.zones.join() === 'fly,chew,gullet,cook,gut,tail,out', `яблоко прошло весь путь (${ate.zones.join(' → ')})`);
  ok(ate.neck > 0.1 && ate.gut > 1.3 && ate.tail > 0.1, `комок раздвигает горло, кишку и хвост (+${ate.neck.toFixed(2)}, ×${ate.gut.toFixed(2)}, +${ate.tail.toFixed(2)})`);
  ok(ate.hop < 1.5 && ate.off < 0.4, `кишка упругая, не желе (скачок ${ate.hop.toFixed(2)}, ушла с места на ${ate.off.toFixed(2)})`);
  ok(ate.bag > 1.2 && ate.belly > 1.08, `желудок вырос (×${ate.bag.toFixed(2)}), живот за ним (×${ate.belly.toFixed(2)})`);
  ok(ate.drops === 1 && ate.floor && ate.left < 0.02 && ate.fin, 'вышло сзади, лежит на полу, желудок снова пуст');
  ok(ate.later === 'out' && ate.same, 'место куска — формула от времени, а не счётчик');
  const live = await p.evaluate(() => { const w = Worm3DLab.worm, s = w.sim; return { fin: s.ring.every(r => r.c.every(isFinite)) && s.head.c.every(isFinite) && w.body.gut.every(g => g.p.every(isFinite)) && Object.values(w.face).every(isFinite), err: w.gl.getError() }; });
  ok(live.fin, 'ползёт, раздут, прыгает и кривляется — физика цела'); ok(live.err === 0, 'видеокарта без ошибок');
  await p.screenshot({ path: out + 'crawl.png' });
  await p.click('#w3-x'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !document.getElementById('w3-root') && !Worm3DLab.worm && getComputedStyle(document.getElementById('game-container').firstElementChild).visibility === 'visible'), 'закрылась, комната на месте');
  await p.evaluate(() => Worm3DLab.open()); await p.waitForFunction(() => Worm3DLab.worm && Worm3DLab.worm.frames > 2, null, { timeout: 12000 }).then(() => ok(true, 'открывается второй раз'), () => ok(false, 'открывается второй раз'));
  errors.forEach(e => console.log('  ОШИБКА ' + e)); ok(!errors.length, 'без ошибок в консоли');
  await b.close(); process.exit(bad ? 1 : 0);
})();
