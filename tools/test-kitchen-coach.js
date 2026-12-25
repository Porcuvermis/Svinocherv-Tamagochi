const { chromium } = require('playwright');
const harness = require('./harness');

// ============ ПРОВЕРКА: ПОДСКАЗКА ЖЕСТА НА КУХНЕ (gluttony-coach.js) ============
// Призрачная рука на каждом шаге готовки: появляется сама и скоро; тычки мимо
// её не гасят и не откладывают; сделанное — гасит; настоящее ходит в такт, но
// ничего не засчитывается; касания идут сквозь неё; в магазине её нет.
//
//     node tools/test-kitchen-coach.js [/tmp/shot-]
//     SVINO_VIEWPORT=390x700 SVINO_FAKE_CTM=1 node tools/test-kitchen-coach.js
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch({ executablePath: require('./chrome-path') });
  const p = await b.newPage(harness.viewport({ deviceScaleFactor: out ? 2 : 1 }));
  await harness.prepare(p);
  let bad = 0, n = 0;
  const check = (ok, name, more) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  ПРОВАЛ ') + name + (ok || more == null ? '' : ' — ' + more)); };
  p.on('pageerror', e => { bad++; console.log('  ПРОВАЛ ' + e.message); });
  const shot = name => out ? p.screenshot({ path: out + String(n++).padStart(2, '0') + '-' + name + '.png' }) : null;
  const ev = (f, a) => p.evaluate(f, a);
  await p.goto('http://127.0.0.1:8777/index.html');
  await p.waitForFunction(() => typeof GluttonyMinigame !== 'undefined' && GameState.data, null, { timeout: 20000 });
  await p.waitForTimeout(600);
  await ev(() => {
    GameState.data.pantry = { pork: 5, potato: 5, herb: 5, wine: 3, oil: 3, milk: 3 };
    Object.keys(KITCHEN.liquids).forEach(k => { GameState.data.pantry[k] = 3; });
    GameManager.handleSinAction('gluttony');
  });
  const stage = (x, y) => ev(([a, c]) => SvgSpace.toClient(document.getElementById('kt-svg'), a, c), [x, y]);
  const tap = async (pt, wait) => { await p.mouse.move(pt.x, pt.y); await p.mouse.down(); await p.waitForTimeout(40); await p.mouse.up(); await p.waitForTimeout(wait || 0); };
  // Ждём подсказку шага. Ответ — через сколько появилась, мс.
  const wait = async (key, ms) => {
    const t = Date.now();
    try { await p.waitForFunction(k => GluttonyMinigame.hint.show && GluttonyMinigame.hint.show.key === k && GluttonyMinigame.hint.show.shown, key, { timeout: ms || 6000 }); } catch (e) { return -1; }
    return Date.now() - t;
  };
  const step = async (key, name) => { const t = await wait(key); check(t >= 0, name + ': рука появилась', await ev(() => [GluttonyMinigame.coachKey(), GluttonyMinigame.coachBusy(), GluttonyMinigame.coachMark()].join(' | '))); await p.waitForTimeout(500); await shot(key); return t; };
  // Кончик пальца на экране и что под ним.
  const tip = () => ev(() => {
    const M = GluttonyMinigame, c = M.hint.show, K = GhostHand.K, q = c.path.at(c.segs[0].u);
    const r = SvgSpace.toClient(M.svgEl, q.x * K, q.y * K), L = M.hint.el, b = L.getBoundingClientRect(), v = L.viewBox.baseVal;
    const e = document.elementFromPoint(r.x, r.y);
    return { x: r.x, y: r.y, lx: b.x + (q.x - v.x) * b.width / v.width, ly: b.y + (q.y - v.y) * b.height / v.height, through: !!e && !L.contains(e) };
  });

  // ---------- ОБЩИЙ ВИД ----------
  await step('open', 'общий вид');
  let q = await tip();
  check(Math.hypot(q.x - q.lx, q.y - q.ly) < 1.5, 'рука стоит ровно на цели', JSON.stringify(q));
  check(q.through, 'касание проходит сквозь руку');
  await ev(() => GluttonyMinigame.openShop());
  await p.waitForTimeout(700);
  check(!await ev(() => GluttonyMinigame.hint.show), 'в магазине руки нет');
  await ev(() => KitchenShop.close());
  check(await wait('open', 3000) >= 0, 'магазин закрыли — рука вернулась');
  await tap(await tip());
  check(await ev(() => GluttonyMinigame.phase === 'fridge'), 'касание там, куда она показала, открыло холодильник');

  // ---------- ТЫЧКИ МИМО ----------
  check(await ev(() => !GluttonyMinigame.hint.show), 'камера едет — руки нет');
  const miss = await stage(195, 690);
  for (let i = 0; i < 9; i++) await tap(miss, 160);         // по полке у дна, пустое место
  check(await ev(() => GluttonyMinigame.phase === 'fridge' && !!GluttonyMinigame.hint.show), 'тычут мимо — рука всё равно появилась');
  const same = await ev(() => { window._c = GluttonyMinigame.hint.show; return 1; });
  await tap(miss, 120); await tap(miss, 120);
  check(same && await ev(() => window._c === GluttonyMinigame.hint.show), 'и новые тычки её не гасят');
  await p.waitForTimeout(300); await shot('take');
  await tap(await tip(), 60);
  check(await ev(() => GluttonyMinigame.onBoard.length === 1 && !GluttonyMinigame.hint.show), 'взяли продукт — рука погасла');
  check(await ev(() => Backend.gestureLearned('gluttony', 'take') === 1 && Backend.gestureLearned('gluttony', 'open') === 1), 'пройденное пошло в опыт');
  await step('go', 'кнопка');
  await tap(await tip());
  check(await ev(() => GluttonyMinigame.phase === 'chop'), 'кнопка нажата там, куда показала');

  // ---------- НОЖ ----------
  await step('chop', 'нож');
  const pose = () => ev(() => GluttonyMinigame.el('kt-knife-arm').getAttribute('transform') + GluttonyMinigame.el('kt-knife').getAttribute('transform'));
  const seen = new Set();
  for (let i = 0; i < 6; i++) { seen.add(await pose()); await p.waitForTimeout(90); }
  check(seen.size >= 3, 'нож ходит в такт руке', seen.size);
  check(await ev(() => GluttonyMinigame.chops === 0 && !GluttonyMinigame.kn.beat), 'и ничего не режет');
  q = await tip();
  await p.mouse.move(q.x, q.y); await p.mouse.down();
  for (let i = 0; i < 14; i++) await p.mouse.move(q.x + (i % 2 ? 60 : 0), q.y, { steps: 3 });
  const cut = await p.waitForFunction(() => GluttonyMinigame.chops > 0, null, { timeout: 4000 }).then(() => 1, () => 0);
  await p.waitForTimeout(60);
  check(cut && await ev(() => !GluttonyMinigame.hint.show), 'повторили за рукой — режет, рука погасла');
  await p.mouse.up();
  check(await wait('chop', 3500) >= 0, 'бросили — рука вернулась');

  // ---------- НАЛИВ ----------
  await ev(() => { const M = GluttonyMinigame; M.onBoard.forEach(o => { M.cutOne(o, o.cut.need); o.cut.hits = o.cut.need; }); M.chops = M.CHOPS_TOTAL; M.locked = true; M.hint.kick(); M.cutFinale(); });
  await step('vessel', 'бутыль');
  const home = () => ev(() => GluttonyMinigame.el('kt-bottles').querySelector('.kt-bottle').getAttribute('transform'));
  const h0 = await home();
  await p.waitForTimeout(700);
  check(h0 === await home() && await ev(() => GluttonyMinigame.pourLevel === 0 && +GluttonyMinigame.hint.show.thingEl.getAttribute('opacity') > 0.3), 'несёт копию, сама бутыль на месте и не льётся');
  q = await tip();
  const end = await ev(() => { const M = GluttonyMinigame, c = M.hint.show, K = GhostHand.K, e = c.path.at(1); return SvgSpace.toClient(M.svgEl, e.x * K, e.y * K); });
  await p.mouse.move(q.x, q.y); await p.mouse.down();
  await p.waitForTimeout(80);
  check(await ev(() => !!GluttonyMinigame.drag && !GluttonyMinigame.hint.show), 'взяли бутыль — рука погасла');
  await p.mouse.move((q.x + end.x) / 2, q.y - 20, { steps: 4 });
  await p.mouse.up();
  check(await wait('vessel', 1500) >= 0, 'не донесли — рука показывает снова');
  await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.move(end.x, end.y, { steps: 6 });
  const full = await p.waitForFunction(() => GluttonyMinigame.liquid, null, { timeout: 5000 }).then(() => 1, () => 0);
  check(full, 'донесли туда, куда показала, — налилось');
  await p.mouse.up();

  // ---------- ГОРКИ ----------
  await step('heap', 'горка');
  q = await tip();
  const to = await ev(() => { const M = GluttonyMinigame, c = M.hint.show, K = GhostHand.K, e = c.path.at(1); return SvgSpace.toClient(M.svgEl, e.x * K, e.y * K); });
  await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.move(to.x, to.y, { steps: 8 }); await p.mouse.up();
  check(await ev(() => GluttonyMinigame.inPot.length === 1), 'донесли туда, куда показала, — в кастрюле');

  // ---------- ПО КРУГУ ----------
  await step('stir', 'мешалка');
  const spoon = () => ev(() => GluttonyMinigame.el('kt-spoon-pose').getAttribute('transform'));
  const sp = new Set();
  for (let i = 0; i < 6; i++) { sp.add(await spoon()); await p.waitForTimeout(90); }
  check(sp.size >= 4 && await ev(() => !(GluttonyMinigame.stirPath > 0)), 'ложка ходит в такт, а не засчитывается', sp.size);
  await ev(() => { const M = GluttonyMinigame; M.stirSwings = M.STIR_SWINGS; M.stirFinish(); });

  // ---------- КОРМЁЖКА ----------
  const t = await wait('feed', 9000);
  check(t >= 0, 'кормёжка: рука появилась');
  await p.waitForTimeout(700); await shot('feed');
  check(await ev(() => GluttonyMinigame.fp.th > 4 && GluttonyMinigame.fp.rate === 0 && GluttonyMinigame.feedProgress === 0), 'кастрюля приклоняется, но не льёт');
  q = await tip();
  check(q.through && Math.hypot(q.x - q.lx, q.y - q.ly) < 1.5, 'рука на кастрюле, касание насквозь');
  await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.waitForTimeout(150);
  check(await ev(() => GluttonyMinigame.fp.hold && !GluttonyMinigame.hint.show), 'держат — рука погасла');
  await p.waitForTimeout(500); await p.mouse.up();
  check(await wait('feed', 4500) >= 0, 'отпустили раньше — рука вернулась');

  // ---------- ЗАКРЫЛИ ----------
  await ev(() => GluttonyMinigame.close());
  await p.waitForTimeout(500);
  check(await ev(() => { const M = GluttonyMinigame, L = M.hint.el; return !M.hint.show && !M.hint.timer && L.style.display === 'none' && !M.coachStir && !M.coachTilt; }), 'закрыли кухню — руки и таймера нет');

  await b.close();
  console.log(bad ? `ПРОВАЛОВ: ${bad}` : 'ВСЁ ВЕРНО');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
