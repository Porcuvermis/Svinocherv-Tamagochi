// Три холодильника: на каждом настоящим пальцем взять по продукту с КАЖДОЙ
// полки и закрыть; всё, что открыто ступенью, лежит на полках, лишнего нет.
// Плюс то, на чём держится прокачка: семена новых видов заперты до покупки,
// стопка не растёт выше потолка, старые сейвы попадают на верную ступень.
//   python3 -m http.server 8777
//   NODE_PATH=/opt/node22/lib/node_modules node tools/test-kitchen-fridges.js [/tmp/fr-]
//   LEVELS=0,2 — только эти ступени; по-айфонски — как у всех (SVINO_…).
const { chromium } = require('playwright');
const H = require('./harness.js');
const out = process.argv[2];
const LEVELS = (process.env.LEVELS || '0,1,2').split(',').map(Number);
let bad = 0;
const check = (ok, text) => { console.log((ok ? '  ok  ' : '  ✗ FAIL ') + text); if (!ok) bad++; };

async function page(browser) {
  const p = await browser.newPage(H.viewport());
  await H.prepare(p);
  p.on('pageerror', e => check(false, 'ошибка: ' + e.message));
  await p.goto('http://127.0.0.1:8777/index.html');
  await p.waitForFunction(() => typeof GluttonyMinigame !== 'undefined' && GameState.data, null, { timeout: 20000 });
  await p.waitForTimeout(1200);
  return p;
}

async function run(browser, lv) {
  const p = await page(browser), tag = `ступень ${lv}: `;
  await p.evaluate(lv => {
    const d = GameState.data;
    d.upgrades = Object.assign({}, d.upgrades, { [Backend.upgradeKey('gluttony', 'fridge')]: lv });
    d.pantry = {};
    Object.keys(KITCHEN.ingredients).forEach(k => { if (!KITCHEN.ingredients[k].infinite && Backend.foodOpen(k)) d.pantry[k] = 128; });
    GameManager.handleSinAction('gluttony');
  }, lv);
  await p.waitForFunction(() => GluttonyMinigame.phase === 'overview' && !KitchenRoomLayer.moving, null, { timeout: 20000 });
  await p.waitForTimeout(1800);
  if (out) await p.screenshot({ path: `${out}${lv}-over.png` });
  const at = (x, y) => p.evaluate(([a, b]) => { const g = GluttonyMinigame, q = g.sceneToStage({ x: a, y: b }); return SvgSpace.toClient(g.svgEl, q.x, q.y); }, [x, y]);
  const tap = async t => { await p.mouse.move(t.x, t.y); await p.mouse.down(); await p.waitForTimeout(40); await p.mouse.up(); };

  // Тап по двери на общем виде — туда же, куда зовёт подсказка.
  const door = await p.evaluate(() => KITCHEN_ART.SLOTS.fridgeDoor);
  await tap(await at(door.x, door.y));
  const opened = await p.waitForFunction(() => GluttonyMinigame.phase === 'fridge', null, { timeout: 5000 }).then(() => true, () => false);
  check(opened, tag + 'тап по двери открыл');
  // Пока дверь закрыта, продуктов не видно: их открывает она.
  check(await p.evaluate(() => document.getElementById('kt-loose').hasAttribute('clip-path') || KitchenRoomLayer.door > 0.98), tag + 'продукты открывает дверь');
  await p.waitForFunction(() => KitchenRoomLayer.door === 1 && KitchenRoomLayer.lamp === 1 && !KitchenRoomLayer.moving, null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(700);
  if (out) await p.screenshot({ path: `${out}${lv}-open.png` });

  const s = await p.evaluate(() => {
    const on = Array.from(document.querySelectorAll('#kt-loose .kt-item')).map(n => ({ key: n.dataset.key, home: JSON.parse(n.dataset.home) }));
    return { on, lamp: KitchenRoomLayer.lamp, clip: document.getElementById('kt-loose').hasAttribute('clip-path'), kinds: Backend.upgradeValue('gluttony', 'fridge'),
      want: Object.keys(KITCHEN.ingredients).filter(k => Backend.foodOpen(k)).sort(), art: KITCHEN_FRIDGES.at().art, now: KITCHEN_FRIDGES.now,
      rows: KITCHEN_ART.SLOTS.rows.length, tags: Array.from(document.querySelectorAll('#kt-loose .kt-count')).filter(n => n.textContent === '128').length };
  });
  const keys = s.on.map(o => o.key).sort();
  check(s.now === lv, tag + 'стоит купленный: ' + s.art);
  check(keys.join() === s.want.join(), tag + `на полках всё открытое и ничего лишнего: ${keys.length}`);
  check(keys.length - 1 === s.kinds && s.tags === s.kinds, tag + `видов — сколько обещает магазин: ${s.kinds}, бирок ${s.tags}`);
  check(s.lamp === 1, tag + 'свет горит');

  // С каждой полки — по одному, пальцем.
  const rows = {};
  s.on.filter(o => o.key !== 'block').forEach(o => { (rows[Math.round(o.home.y / 6)] = rows[Math.round(o.home.y / 6)] || []).push(o); });
  const list = Object.values(rows);
  check(list.length === s.rows, tag + `полок с продуктами: ${list.length}`);
  for (const r of list) {
    const o = r[r.length - 1];
    await tap(await at(o.home.x, o.home.y));
    const ok = await p.waitForFunction(k => GluttonyMinigame.onBoard.some(b => b.key === k), o.key, { timeout: 4000 }).then(() => true, () => false);
    check(ok, tag + `палец взял ${o.key}`);
    await p.waitForTimeout(500);
  }
  const inHand = await p.evaluate(() => GluttonyMinigame.onBoard.map(o => KITCHEN.ingredients[o.key].type).sort().join());
  check(inHand === 'meat,spice,veg', tag + 'по одному каждого типа: ' + inHand);

  // Закрыть: ищем, куда на экране реально достаёт палец, — по сетке точек
  // стейджа. Зона, спрятанная за край или под доску, не считается.
  const zone = await p.evaluate(() => {
    const g = GluttonyMinigame, hit = [];
    for (let y = 90; y < 760; y += 12) for (let x = 24; x < 370; x += 8) {
      const t = SvgSpace.toClient(g.svgEl, x, y), e = document.elementFromPoint(t.x, t.y);
      if (e && e.closest && e.closest('#kt-door-main, #kt-door-freezer')) hit.push(t);
    }
    return { n: hit.length, t: hit[hit.length >> 1] };
  });
  check(zone.n > 12, tag + `есть куда нажать, чтобы закрыть: точек ${zone.n}`);
  if (!zone.t) return p.close();
  await tap(zone.t);
  const closed = await p.waitForFunction(() => GluttonyMinigame.phase === 'overview' && KitchenRoomLayer.door === 0, null, { timeout: 8000 }).then(() => true, () => false);
  check(closed, tag + 'тап по двери закрыл');
  await p.waitForTimeout(500);
  check(await p.evaluate(() => !document.querySelector('#kt-loose .kt-item') && !GluttonyMinigame.onBoard.length && Backend.pantryCount('pork') === 128), tag + 'продукты вернулись, на виду ничего не осталось');
  // Память (ловушка 199): после закрытия живой холст — по холодильнику на
  // общем виде, а не от крупного плана; иначе айфон сбрасывал все холсты.
  await p.waitForFunction(() => !KitchenRoomLayer.moving, null, { timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(300);
  const mem = await p.evaluate(() => {
    const L = KitchenRoomLayer, a = c => c.width * c.height, S = Object.values(KitchenRoomPaint._sheets || {}).filter(s => s.cv).reduce((n, s) => n + a(s.cv), 0);
    return { base: a(L.base), live: L.liveOn ? a(L.live) : 0, sheets: S, pair: L.pair.reduce((n, c) => n + a(c), 0) };
  });
  check(mem.live + mem.sheets < mem.base * 0.4 && !mem.pair, tag + 'закрыли — холсты крупного плана отданы: ' + JSON.stringify(mem));
  // Телефон сбросил холсты — кухня замечает и рисует себя заново.
  const back = await p.evaluate(() => {
    const L = KitchenRoomLayer, all = [...document.querySelectorAll('#gluttony-game canvas')], full = c => c.width && c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] > 0;
    const rim = all.filter(c => c.closest('.mg-skin-rim, .mg-rim') && full(c)).length;
    all.concat(Object.values(KitchenRoomPaint._sheets || {}).map(s => s.cv).filter(Boolean)).forEach(c => { c.width = c.width; });
    const lost = !full(L.base), seen = L.check() === false;
    return { lost, seen, base: full(L.base), again: L.check(), rim, rimNow: [...document.querySelectorAll('#gluttony-game canvas')].filter(c => c.closest('.mg-skin-rim, .mg-rim') && full(c)).length };
  });
  check(back.lost && back.seen && back.base && back.again && back.rim === back.rimNow, tag + 'холсты пропали — кухня вернулась: ' + JSON.stringify(back));
  await p.close();
}

async function rules(browser) {
  const p = await page(browser);
  const r = await p.evaluate(() => {
    const d = GameState.data, up = lv => { d.upgrades = Object.assign({}, d.upgrades, { [Backend.upgradeKey('gluttony', 'fridge')]: lv }); };
    const out = { tiers: [], cap: KITCHEN.STACK_MAX };
    [0, 1, 2].forEach(lv => {
      up(lv);
      const seeds = Object.keys(GARDEN.species).filter(k => Backend.gardenSpeciesOpen(k) && GARDEN.species[k].fruit).map(k => GARDEN.species[k].fruit);
      out.tiers.push({ val: Backend.upgradeValue('gluttony', 'fridge'), kinds: Object.keys(KITCHEN.ingredients).filter(k => !KITCHEN.ingredients[k].infinite && Backend.foodOpen(k)).length, early: seeds.filter(k => (KITCHEN.ingredients[k] || {}).tier > lv) });
    });
    // Каждый новый овощ и специя растут в саду: открыть вид и не дать его
    // получить — обман.
    out.noSeed = Object.keys(KITCHEN.ingredients).filter(k => KITCHEN.ingredients[k].tier && KITCHEN.ingredients[k].type !== 'meat' && !Object.keys(GARDEN.species).some(s => GARDEN.species[s].fruit === k));
    d.pantry = { potato: KITCHEN.STACK_MAX - 1 };
    out.full = Backend.pantryCap();
    // Старые сейвы: шесть прежних ступеней сложены в две.
    const M = GameState.MIGRATIONS[3];
    out.mig = [0, 1, 5, 6, 9].map(v => { const q = { upgrades: { gluttony_fridge: v }, pantry: {} }; const z = M(q) || q; return z.upgrades.gluttony_fridge || 0; });
    return out;
  });
  r.tiers.forEach((t, i) => check(t.val === t.kinds, `ступень ${i}: в конфиге ${t.val}, видов в игре ${t.kinds}`));
  check(r.tiers.every(t => !t.early.length), 'семена заперты до своего холодильника: ' + JSON.stringify(r.tiers.map(t => t.early)));
  check(!r.noSeed.length, 'у каждого нового растения есть семечко' + (r.noSeed.length ? ': нет у ' + r.noSeed : ''));
  check(r.full === 999 && r.cap === 999, 'стопка до 999');
  check(r.mig.join() === '0,1,1,2,2', 'старые ступени 0,1,5,6,9 → ' + r.mig.join());

  // Покупка в магазине: новый холодильник встал на место старого.
  await p.evaluate(() => {
    const d = GameState.data;
    d.upgrades = Object.assign({}, d.upgrades, { [Backend.upgradeKey('gluttony', 'fridge')]: 0 });
    Backend.grantCurrency('glut_token', 60);
    GameManager.handleSinAction('gluttony');
  });
  await p.waitForFunction(() => GluttonyMinigame.phase === 'overview' && !KitchenRoomLayer.moving, null, { timeout: 20000 });
  await p.waitForTimeout(1200);
  const was = await p.evaluate(() => { const k = KITCHEN_FRIDGES.now; KitchenShop.show(); KitchenShop.tab = 'gear'; KitchenShop.render(); return k; });
  await p.waitForTimeout(1200);
  await p.evaluate(() => KitchenShop.buy('fridge'));
  await p.waitForTimeout(1500);
  await p.evaluate(() => KitchenShop.close());
  await p.waitForTimeout(900);
  const now = await p.evaluate(() => ({ lv: KITCHEN_FRIDGES.now, up: GameState.upgradeLevel(Backend.upgradeKey('gluttony', 'fridge')) }));
  check(was === 0 && now.lv === 1 && now.up === 1, 'купили — на кухне стоит следующий: ' + JSON.stringify(now));
  await p.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  // По двое: программная видеокарта одна, вчетвером сбиваются времена.
  const jobs = LEVELS.map(lv => () => run(browser, lv)).concat(process.env.LEVELS ? [] : [() => rules(browser)]);
  const lane = async () => { for (let j; (j = jobs.shift());) await j(); };
  await Promise.all([lane(), lane()]);
  await browser.close();
  console.log(bad ? `ПРОВАЛОВ: ${bad}` : 'ВСЁ СОШЛОСЬ');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
