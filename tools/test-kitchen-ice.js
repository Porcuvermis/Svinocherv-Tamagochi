const { chromium } = require('playwright');
const harness = require('./harness');

// ============ ПРОВЕРКА: ПИЩЕБЛОК ВМОРОЖЕН (gluttony-ice.js) ============
// Настоящим касанием: в покое кирпич в инее; тянут — трещины растут;
// отпустили раньше порога — затянулись, кирпич на месте; дотянули — в
// полке ниша, иней разлетелся; тап — трещит и вылетает сам; передумали,
// пока трещит, — никуда не летел; вернули — снова в инее целиком.
//
//     node tools/test-kitchen-ice.js
//     SVINO_VIEWPORT=390x700 SVINO_FAKE_CTM=1 node tools/test-kitchen-ice.js
(async () => {
  const b = await chromium.launch({ executablePath: require('./chrome-path') });
  const p = await b.newPage(harness.viewport({ deviceScaleFactor: 1 }));
  await harness.prepare(p);
  let bad = 0;
  const check = (ok, name) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  ПРОВАЛ ') + name); };
  p.on('pageerror', e => { bad++; console.log('  ПРОВАЛ ' + e.message); });
  await p.goto('http://127.0.0.1:8777/index.html');
  await p.waitForTimeout(2300);
  await p.evaluate(() => {
    GameState.data.pantry = { pork: 2, carrot: 9 };
    GameState.setSinValue('gluttony', 0);
    GameManager.handleSinAction('gluttony');
  });
  await p.waitForTimeout(3300);
  // Подрагивание «тронь меня» проверяем отдельно, ниже: само по себе оно
  // будит холст частиц в случайный миг.
  await p.evaluate(() => { const G = GluttonyMinigame; G._beckon = G.iceBeckon; G.iceBeckon = () => {}; G.openFridge(); });
  await p.waitForTimeout(2600);

  const at = key => p.evaluate(k => {
    const G = GluttonyMinigame, n = Array.from(document.querySelectorAll('#kt-loose .kt-item')).find(i => i.dataset.key === k), q = G.homeAt(n);
    return SvgSpace.toClient(G.svgEl, q.x, q.y);
  }, key);
  const ice = () => p.evaluate(() => {
    const G = GluttonyMinigame, n = Array.from(document.querySelectorAll('#kt-loose .kt-item')).find(i => i.dataset.key === 'block');
    const seen = q => Array.from(n.querySelectorAll(q)).filter(e => e.getClientRects().length && e.getBoundingClientRect().width > 0).length;
    return {
      where: n.dataset.where, brick: seen('.kt-body') > 0, rim: seen('.kt-ice-rim'), pieces: seen('.kt-ice-p'), all: KitchenIcePaint.parts().length,
      veil: +getComputedStyle(n.querySelector('.kt-ice-veil')).opacity,
      cracks: Array.from(n.querySelectorAll('.kt-crack')).filter(c => +c.getAttribute('opacity') > 0).length,
      moved: Array.from(n.querySelectorAll('.kt-ice-p, .kt-body')).filter(c => c.style.transform).length,
      board: G.onBoard.map(o => o.key).join(), air: G._air.size, parts: KitchenIceFx.list.length, fx: KitchenIceFx.cv.style.display,
      nodes: document.querySelectorAll('.kt-fly').length
    };
  });
  const whole = s => s.where === 'fridge' && s.brick && s.rim === 1 && !s.pieces && !s.cracks && !s.moved;
  const hollow = s => !s.brick && !s.rim && !s.pieces;

  let s = await ice();
  check(whole(s), 'в покое кирпич целиком в инее — ' + JSON.stringify(s));

  // ---------- тянут и отпускают раньше ----------
  const q = await at('block');
  await p.mouse.move(q.x, q.y); await p.mouse.down();
  await p.mouse.move(q.x + 6, q.y + 30, { steps: 5 });
  await p.waitForTimeout(150);
  s = await ice();
  check(s.cracks >= 3 && s.moved > 5 && s.pieces === s.all && !s.rim && s.where === 'fridge' && s.brick, 'тянут — иней трещит, кирпич держится: трещин ' + s.cracks);
  await p.mouse.up(); await p.waitForTimeout(600);
  s = await ice();
  check(whole(s) && s.board === '', 'отпустили раньше — трещины затянулись — ' + JSON.stringify(s));

  // ---------- вырвали ----------
  await p.mouse.move(q.x, q.y); await p.mouse.down();
  for (let i = 1; i <= 5; i++) { await p.mouse.move(q.x, q.y + i * 14); await p.waitForTimeout(20); }
  s = await ice();
  check(hollow(s) && s.parts > 20, 'вырвали — ниша, иней летит: частиц ' + s.parts);
  await p.mouse.move(q.x, q.y + 260, { steps: 4 }); await p.mouse.up();
  await p.waitForTimeout(700);
  s = await ice();
  check(s.board === 'block' && hollow(s) && s.where === 'ghost', 'лёг на доску, ниша осталась — ' + s.board);

  // ---------- вернули тапом по нише ----------
  const still = () => p.waitForFunction(() => KitchenIceFx.cv.style.display === 'none', null, { timeout: 5000 }).catch(() => {});
  await p.mouse.click(q.x, q.y);
  await p.waitForTimeout(1300);
  await still();
  s = await ice();
  check(whole(s) && s.board === '' && s.fx === 'none', 'вернули — снова в инее, холст частиц спит — ' + JSON.stringify(s));

  // ---------- зовёт ----------
  const beckon = () => p.evaluate(() => {
    const G = GluttonyMinigame, n = Array.from(document.querySelectorAll('#kt-loose .kt-item')).find(i => i.dataset.key === 'block');
    G._beckon(n); clearTimeout(G._beckonT);
    return n.querySelector('.kt-body').getAnimations().filter(a => !(a instanceof CSSTransition)).length;
  });
  check(await beckon() > 0, 'лежит без дела — подрагивает');
  await still();

  // ---------- тап ----------
  await p.mouse.click(q.x, q.y);
  s = await ice();
  check(s.board === 'block' && s.brick, 'тап: доска решила сразу, кирпич ещё в инее');
  await p.waitForTimeout(1300);
  s = await ice();
  check(s.board === 'block' && hollow(s) && !s.air, 'вылетел сам и лёг — ' + JSON.stringify(s));
  await p.mouse.click(q.x, q.y); await p.waitForTimeout(1800);

  // ---------- передумали, пока трещит ----------
  const pork = await at('pork');
  await p.mouse.click(q.x, q.y);
  await p.mouse.click(pork.x, pork.y);
  await p.waitForTimeout(1200);
  s = await ice();
  check(s.board === 'pork' && whole(s) && s.veil > 0.6 && !s.nodes, 'взяли мясо, пока трещит, — кирпич не вылетал — ' + JSON.stringify(s));

  check(await beckon() === 0, 'выбрано другое — кирпич молчит');

  // ---------- тронули, пока нарастает ----------
  await p.mouse.click(q.x, q.y); await p.waitForTimeout(1300);
  await p.mouse.click(q.x, q.y); await p.waitForTimeout(520);
  await p.mouse.click(q.x, q.y); await p.waitForTimeout(1300);
  s = await ice();
  check(s.board === 'block' && hollow(s) && !s.nodes, 'тап по нарастающему льду — снова вырвался — ' + JSON.stringify(s));

  // ---------- закрыли посреди треска ----------
  await p.mouse.click(q.x, q.y); await p.waitForTimeout(1500);
  await p.mouse.click(q.x, q.y);
  await p.evaluate(() => GluttonyMinigame.closeFridge());
  await p.waitForTimeout(1200);
  await still();
  const end = await p.evaluate(() => ({ left: document.querySelectorAll('#kt-loose .kt-item, .kt-fly').length, air: GluttonyMinigame._air.size, fx: KitchenIceFx.cv.style.display }));
  check(!end.left && !end.air && end.fx === 'none', 'закрыли посреди треска — чисто — ' + JSON.stringify(end));

  console.log(bad ? `\nПРОВАЛОВ: ${bad}` : '\nвсё ок');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
