const { chromium } = require('playwright');
const harness = require('./harness');

// ============ ПРОВЕРКА: С ПОЛКИ НА ДОСКУ (gluttony-pick.js) ============
// Настоящим касанием: тап кладёт продукт на доску, второй того же типа
// меняет первый, тап по лежащему или по отпечатку возвращает, пищеблок
// меняется со всем набором, соседи по полке подмерзают, доску утащить нельзя, резать ведёт кнопка.
//
//     node tools/test-kitchen-pick.js [/tmp/shot-]
//     SVINO_VIEWPORT=390x700 SVINO_FAKE_CTM=1 node tools/test-kitchen-pick.js
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch({ executablePath: require('./chrome-path') });
  const p = await b.newPage(harness.viewport({ deviceScaleFactor: out ? 2 : 1 }));
  await harness.prepare(p);
  let bad = 0;
  const check = (ok, name) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  ПРОВАЛ ') + name); };
  p.on('pageerror', e => { bad++; console.log('  ПРОВАЛ ' + e.message); });
  const shot = n => out ? p.screenshot({ path: out + n + '.png' }) : null;
  await p.goto('http://127.0.0.1:8777/index.html');
  await p.waitForTimeout(2300);
  await p.evaluate(() => {
    GameState.data.pantry = { pork: 2, rib: 3, potato: 4, carrot: 9, tomato: 9, berry: 3, herb: 4, pepper: 9 };
    GameState.setSinValue('gluttony', 0);
    GameManager.handleSinAction('gluttony');
  });
  await p.waitForTimeout(3300);
  await p.evaluate(() => GluttonyMinigame.openFridge());
  await p.waitForTimeout(2600);

  const stage = (x, y) => p.evaluate(([a, c]) => SvgSpace.toClient(document.getElementById('kt-svg'), a, c), [x, y]);
  // Где продукт на экране: на полке — через камеру, на доске — через доску.
  const shelfPt = key => p.evaluate(k => {
    const G = GluttonyMinigame, n = Array.from(document.querySelectorAll('#kt-loose .kt-item')).find(i => i.dataset.key === k);
    const q = G.sceneToStage(JSON.parse(n.dataset.home));
    return SvgSpace.toClient(document.getElementById('kt-svg'), q.x, q.y - 4);
  }, key);
  const boardPt = i => p.evaluate(n => {
    const G = GluttonyMinigame, F = KITCHEN_ART.FG, s = G.boardSpot(n, G.onBoard[n].type);
    return SvgSpace.toClient(document.getElementById('kt-svg'), F.board.fridge.x + s.x, F.board.fridge.y + s.y);
  }, i);
  // Под нагрузкой кадры редкие и полёт длиннее 750 мс: ждём посадки.
  const landed = () => p.waitForFunction(() => !GluttonyMinigame._air.size, null, { timeout: 3000 }).catch(() => {});
  const tap = async (pt, wait) => { await p.mouse.move(pt.x, pt.y); await p.mouse.down(); await p.waitForTimeout(40); await p.mouse.up(); await p.waitForTimeout(wait == null ? 750 : wait); if (wait == null) await landed(); };
  const drag = async (a, c) => {
    await p.mouse.move(a.x, a.y); await p.mouse.down();
    await p.mouse.move(c.x, c.y, { steps: 10 });
    await p.mouse.up(); await p.waitForTimeout(750);
  };
  const st = () => p.evaluate(() => ({
    on: GluttonyMinigame.onBoard.map(o => o.key).join(','),
    seen: Array.from(document.querySelectorAll('#kt-board-items .kt-item')).filter(n => n.style.visibility !== 'hidden').length,
    ghosts: Array.from(document.querySelectorAll('#kt-loose .kt-item')).filter(n => n.dataset.where === 'ghost').map(n => n.dataset.key).join(','),
    loose: Array.from(document.querySelectorAll('#kt-loose .kt-item')).filter(n => n.dataset.where === 'lifted').length,
    flying: document.querySelectorAll('.kt-fly').length + GluttonyMinigame._air.size,
    go: getComputedStyle(document.getElementById('kt-go')).display !== 'none', phase: GluttonyMinigame.phase
  }));
  // Кто подмёрз: с полки берут один, остальные на ней подмёрзли.
  const idle = () => p.evaluate(() => Array.from(document.querySelectorAll('#kt-loose .kt-item.kt-idle')).map(n => n.dataset.key).sort().join(','));
  const rime = key => p.evaluate(k => {
    const n = Array.from(document.querySelectorAll('#kt-loose .kt-item')).find(i => i.dataset.key === k), g = n.querySelector('.kt-rime');
    return g ? +getComputedStyle(g).opacity : 0;
  }, key);
  const clean = s => s.loose === 0 && s.flying === 0;

  let s = await st();
  check(!s.go, 'пустая доска: кнопки нет');
  await tap(await shelfPt('pork'), 60);
  // Полёт — 300 мс, а снимок до него мог и не успеть: спрашиваем разметку.
  const air = await p.evaluate(() => { const g = document.querySelector('#kt-board-items .kt-item'); return { fly: !!document.querySelector('.kt-fly'), vis: getComputedStyle(g).visibility }; });
  check(!air.fly || air.vis === 'hidden', 'пока летит — на доске его нет: ' + JSON.stringify(air));
  await shot('0-toss');
  await p.waitForTimeout(600);
  s = await st();
  check(s.on === 'pork' && s.seen === 1 && s.go && clean(s), 'тап: мясо на доске, кнопка появилась — ' + JSON.stringify(s));

  check(await idle() === 'block,rib' && await rime('rib') > 0.7 && await rime('carrot') === 0, 'сосед по полке подмёрз, другие полки живые — ' + await idle());

  for (const k of ['potato', 'carrot', 'tomato', 'berry']) {
    await tap(await shelfPt(k));
    s = await st();
    check(s.on === 'pork,' + k && s.ghosts.split(',').sort().join() === ['pork', k].sort().join() && clean(s), 'тап попал в ' + k + ' и заменил прежний овощ — ' + s.on);
  }
  check(await idle() === 'block,carrot,potato,rib,tomato', 'сменили овощ — прежний оттаял и подмёрз снова — ' + await idle());
  await tap(await shelfPt('rib'));
  s = await st();
  check(s.on === 'rib,berry' && s.seen === 2 && clean(s), 'мясо заменилось в своём гнезде — ' + s.on);

  await tap(await shelfPt('berry'));
  s = await st();
  check(s.on === 'rib' && s.ghosts === 'rib' && clean(s), 'тап по отпечатку на полке вернул — ' + s.on);
  check(await idle() === 'block,pork', 'вернули овощ — вся его полка оттаяла — ' + await idle());
  await tap(await boardPt(0));
  s = await st();
  check(s.on === '' && !s.go && clean(s), 'тап по продукту на доске вернул, кнопка ушла');
  check(await idle() === '', 'доска пуста — оттаяло всё');

  // ---------- ЖИВОЙ ПОЛЁТ ----------
  // Путь пишется с АТРИБУТА узла, а не с вычисленного стиля: css-переход по
  // атрибуту Chromium рисует, а Safari — нет, и возврат на полку на телефоне
  // просто пропадал, пока прогон был зелёным (ловушка 195).
  await p.evaluate(() => {
    const G = GluttonyMinigame, log = window.__path = [];
    const f = () => { G._air.forEach(a => { const q = G.nodePos(a.node); log.push([a.key, q.x, q.y, a.to]); }); window.__rec !== 0 && requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  const path = (key, to) => p.evaluate(([k, t]) => window.__path.filter(r => r[0] === k && (!t || r[3] === t)).map(r => [r[1], r[2]]), [key, to]);
  const jump = a => a.reduce((m, q, i) => i ? Math.max(m, Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1])) : 0, 0);
  await tap(await shelfPt('pork'));
  await tap(await shelfPt('pork'));
  let way = await path('pork', 'home');
  check((await st()).on === '' && way.length >= 8 && Math.abs(way[0][1] - way[way.length - 1][1]) > 150 && jump(way) < 90,
    `возврат — настоящий полёт: ${way.length} кадров, скачок не больше ${jump(way).toFixed(0)}`);

  // Разворот в воздухе, туда-сюда по одному месту.
  await p.evaluate(() => { window.__path.length = 0; });
  const pk = await shelfPt('pork');
  await tap(pk, 110); await tap(pk, 110); await tap(pk, 110); await tap(pk, 110); await tap(pk, 900);
  way = await path('pork');
  s = await st();
  check(s.on === 'pork' && s.seen === 1 && clean(s) && jump(way) < 90, `пять тапов на лету: развороты без рывков, скачок не больше ${jump(way).toFixed(0)} — ${s.on}`);
  check(await p.evaluate(() => window.__path.filter((r, i, a) => i && r[3] !== a[i - 1][3]).length) >= 3, 'разворачивался именно в воздухе');
  await tap(pk);

  // Шквал: сорок тапов по чему попало, пальцы не ждут ничего.
  const pts = {};
  for (const k of ['pork', 'rib', 'potato', 'carrot', 'tomato', 'berry', 'herb', 'pepper', 'block']) pts[k] = await shelfPt(k);
  const keys = Object.keys(pts);
  for (let i = 0; i < 40; i++) {
    const q = pts[keys[(i * 7 + (i >> 2)) % keys.length]];
    await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(20 + (i * 13) % 50);
  }
  await p.waitForTimeout(1000);
  s = await st();
  const books = await p.evaluate(() => {
    const G = GluttonyMinigame, t = G.onBoard.map(o => o.type), loose = Array.from(document.querySelectorAll('#kt-loose .kt-item'));
    return { dup: t.length !== new Set(t).size || (t.includes('block') && t.length > 1),
      els: document.querySelectorAll('#kt-board-items .kt-item').length === G.onBoard.length,
      ghosts: loose.filter(n => n.dataset.where === 'ghost').map(n => n.dataset.key).sort().join() === G.onBoard.map(o => o.key).sort().join() };
  });
  check(!books.dup && books.els && books.ghosts && clean(s) && s.seen === (s.on ? s.on.split(',').length : 0), 'сорок тапов подряд — доска и полки сходятся: ' + s.on + ' ' + JSON.stringify(books));
  for (const k of s.on.split(',').filter(Boolean)) await tap(pts[k]);
  check((await st()).on === '', 'разобрали');

  // Два пальца внахлёст: второй коснулся раньше, чем первый поднялся.
  await p.evaluate(([a, c]) => {
    const ev = (t, id, q, on) => (on || document.elementFromPoint(q.x, q.y)).dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: q.x, clientY: q.y, bubbles: true, cancelable: true }));
    ev('pointerdown', 11, a); ev('pointerdown', 12, c); ev('pointerup', 11, a); ev('pointermove', 11, { x: 5, y: 5 }); ev('pointerup', 12, c);
  }, [pts.rib, pts.pepper]);
  await p.waitForTimeout(900);
  s = await st();
  check(s.on === 'rib,pepper' && clean(s), 'два пальца внахлёст — оба продукта на доске: ' + s.on);
  await tap(pts.rib); await tap(pts.pepper);
  await p.evaluate(() => { window.__rec = 0; });

  // Быстро, не дожидаясь полёта.
  await tap(await shelfPt('pork'), 60); await tap(await shelfPt('carrot'), 60); await tap(await shelfPt('herb'), 900);
  s = await st();
  check(s.on === 'pork,carrot,herb' && s.seen === 3 && clean(s), 'три тапа подряд — ' + JSON.stringify(s));
  await shot('1-full');

  // Перетаскивание живо: и до доски, и «махнул вниз».
  await drag(await boardPt(2), await stage(200, 420));
  s = await st();
  check(s.on === 'pork,carrot' && clean(s), 'стащили с доски — ушло домой');
  const h = await shelfPt('pepper');
  await drag(h, await stage(230, 772));
  s = await st();
  check(s.on === 'pork,carrot,pepper' && clean(s), 'донесли до доски');
  const r = await shelfPt('rib');
  await drag(r, { x: r.x - 6, y: r.y + 70 });
  s = await st();
  check(s.on === 'rib,carrot,pepper' && s.seen === 3 && clean(s), 'махнули вниз — долетел сам');
  const t = await shelfPt('tomato');
  await drag(t, { x: t.x, y: t.y - 80 });
  s = await st();
  check(s.on === 'rib,carrot,pepper' && clean(s), 'увели вверх — вернулся на полку');

  // Пищеблок: тап отрывает и кладёт один вместо всех.
  await tap(await shelfPt('block'), 1000);
  s = await st();
  check(s.on === 'block' && s.seen === 1 && s.go && clean(s), 'пищеблок заменил весь набор — ' + JSON.stringify(s));
  check((await idle()).split(',').length === 8, 'с пищеблоком закрыты все полки — ' + await idle());
  await shot('2-block');
  await tap(await shelfPt('pork'), 900); await tap(await shelfPt('carrot')); await tap(await shelfPt('herb'));
  s = await st();
  check(s.on === 'pork,carrot,herb' && s.ghosts.indexOf('block') < 0 && clean(s), 'мясо вытеснило пищеблок — ' + s.on);

  // Доску не утащить: ни за край, ни за ручку.
  const e = await stage(300, 806);
  await drag(e, { x: e.x + 70, y: e.y });
  s = await st();
  const bx = await p.evaluate(() => [GluttonyMinigame.nodePos(document.getElementById('kt-board')).x, KITCHEN_ART.FG.board.fridge.x]);
  check(s.phase === 'fridge' && Math.abs(bx[0] - bx[1]) < 1 && s.on === 'pork,carrot,herb', 'доска под пальцем стоит на месте');

  const go = await p.evaluate(() => KITCHEN_ART.FG.go), gp = await stage(go.x, go.y);
  await drag(gp, { x: gp.x - 110, y: gp.y - 120 });
  check((await st()).phase === 'fridge', 'увёл палец с кнопки — передумал');
  // Последний продукт ещё летит — доска ждёт его и уезжает уже с ним.
  await tap(await boardPt(2));
  await tap(await shelfPt('herb'), 30);
  await tap(gp, 60);
  s = await st();
  check(s.phase === 'fridge' && s.flying > 0 || s.phase === 'chop' && s.flying === 0, 'кнопка нажата в полёте: ' + s.phase + ', в воздухе ' + s.flying);
  await p.waitForTimeout(2600);
  s = await st();
  check(s.phase === 'chop' && !s.go && s.seen === 3 && s.on === 'pork,carrot,herb', 'кнопка увела резать — ' + JSON.stringify(s));
  await shot('3-chop');
  await b.close();
  console.log(bad ? `ПРОВАЛОВ: ${bad}` : 'ВСЁ СОШЛОСЬ');
  process.exit(bad ? 1 : 0);
})();
