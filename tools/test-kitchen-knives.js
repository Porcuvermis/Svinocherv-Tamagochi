// Девять орудий кухни: каждое — своей картинкой и в своей руке — доводит
// нарезку до горок настоящим пальцем; бензопилу просто держат.
//   python3 -m http.server 8777
//   NODE_PATH=/opt/node22/lib/node_modules node tools/test-kitchen-knives.js [/tmp/kn-]
//   LEVELS=0,8 — только эти ступени; по-айфонски — как у всех (SVINO_…).
const { chromium } = require('playwright');
const H = require('./harness.js');
const out = process.argv[2];
const LEVELS = (process.env.LEVELS || '0,1,2,3,4,5,6,7,8').split(',').map(Number);
let bad = 0;
const check = (ok, text) => { console.log((ok ? '  ok  ' : '  ✗ FAIL ') + text); if (!ok) bad++; };

async function run(browser, lv, items) {
  const p = await browser.newPage(H.viewport());
  await H.prepare(p);
  const errors = [], tag = `ступень ${lv} (${items.join('+')}): `;
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://127.0.0.1:8777/index.html');
  await p.waitForFunction(() => typeof GluttonyMinigame !== 'undefined' && GameState.data, null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  await p.evaluate(lv => {
    const d = GameState.data;
    d.pantry = { pork: 9, carrot: 9, herb: 9 };
    d.upgrades = Object.assign({}, d.upgrades, { [Backend.upgradeKey('gluttony', 'knife')]: lv });
    GameManager.handleSinAction('gluttony');
  }, lv);
  await p.waitForFunction(() => GluttonyMinigame.phase === 'overview' && GluttonyMinigame.knifeKind, null, { timeout: 15000 });
  await p.waitForTimeout(2500);
  await p.evaluate(() => GluttonyMinigame.openFridge());
  await p.waitForTimeout(1200);
  await p.evaluate(it => { const g = GluttonyMinigame; it.forEach(k => g.putOnBoard(k, null)); g.goToChop(); }, items);
  await p.waitForTimeout(2600);

  const move = async (x, y, steps) => {
    const q = await p.evaluate(([x, y]) => { const q = SvgSpace.toClient(GluttonyMinigame.svgEl, x, y); return { x: q.x, y: q.y }; }, [x, y]);
    await p.mouse.move(q.x, q.y, { steps: steps || 4 });
  };
  const get = fn => p.evaluate(fn);
  const shot = n => out ? p.screenshot({ path: `${out}${lv}-${n}.png` }) : null;

  check(await get(() => GluttonyMinigame.knifeKind === KitchenKnifePaint.at(KitchenKnifePaint.level())
      && !!document.querySelector('#kt-knife-art image')), tag + 'в руках орудие своей ступени');
  await get(() => { const G = GluttonyMinigame; G._leave = G.chopLeave; G.chopLeave = () => { G._held = true; }; });
  await shot('a');

  if (lv < 8) {
    // Счётчик движений ножа.
    await get(() => { const G = GluttonyMinigame, b = G.knifeBeat; G._n = 0; G.knifeBeat = function (n) { const q = n.beat; b.call(this, n); if (n.beat && n.beat !== q) this._n++; }; });
    // Насколько рисунок сжат на экране вдоль клинка, пока нож в руке: сильный
    // наклон вытягивал его в планку, и видно было, что он плоский.
    await get(() => { const G = GluttonyMinigame, P = G.poseKnife; G._len = [9, 0]; G.poseKnife = function (q) { P.call(this, q);
      if (q.k < 1) return;
      const m = /matrix\(([-\d.]+) ([-\d.]+)/.exec(document.getElementById('kt-knife-arm').getAttribute('transform')), l = Math.hypot(+m[1], +m[2]);
      this._len = [Math.min(this._len[0], l), Math.max(this._len[1], l)]; }; });
    const cuts = () => get(() => GluttonyMinigame.onBoard.map(o => +o.cut.hits.toFixed(2)));
    const still = () => p.waitForFunction(() => !GluttonyMinigame.kn.beat && GluttonyMinigame.kn.queue < 1, null, { timeout: 6000 }).catch(() => {});
    // Правило групп (план 35, п. 2.8): что даёт одно движение и сколько их
    // выйдет на эту доску; и сходится ли число в магазине с этим правилом.
    const way = await get(() => GluttonyMinigame.cutWay), all = !!way.all;
    const moves = S => { let n = 0; if (way.turns > 1) return S * way.turns; for (let h = 0; h < S; n++) h += way.slices[n % way.slices.length]; return n; };
    const first = +(way.turns > 1 ? 1 / way.turns : way.slices[0]).toFixed(2), tap = way.turns > 1 ? 1 : first;
    check(await get(() => Backend.upgradeValue('gluttony', 'knife')) === moves(5) * (all ? 1 : 3), tag + 'число в магазине — движений на три продукта по пять ломтиков');
    check([way.turns > 1 && !all, way.turns === 1 && !all, way.turns === 1 && all][Math.floor(lv / 3)], tag + `своя группа: ${JSON.stringify(way)}`);
    check((await cuts()).every(h => h === 0), tag + 'сам нож не режет');
    // Тап по продукту — целый ломтик, сколько бы движений он ни стоил, и
    // именно по нему.
    const last = items.length - 1;
    for (const i of [0, last]) {
      const was = await cuts();
      const b = await p.evaluate(i => { const g = GluttonyMinigame, q = g.knifeBox(g.onBoard[i]); return { x: q.c, y: q.y }; }, i);
      await move(b.x, b.y, 1); await p.mouse.down(); await p.mouse.up();
      await p.waitForTimeout(120); await still(); await p.waitForTimeout(60);
      const now = await cuts(), diff = now.map((h, j) => +(h - was[j]).toFixed(2));
      check(diff.every((d, j) => d === (all || j === i ? tap : 0)), tag + `тап по «${items[i]}» — ломтик от него: ${diff}`);
    }
    // Водим по кругу под доской — шинкует; палец встал — нож встал.
    await move(270, 690); await p.mouse.down();
    const T = (await get(() => GluttonyMinigame.onBoard.map(o => o.cut.need))).map(moves).reduce((a, n) => all ? Math.max(a, n) : a + n, 0), done = () => get(() => GluttonyMinigame.chops >= GluttonyMinigame.CHOPS_TOTAL);
    let held = lv > 5, t0 = Date.now();
    for (let i = 0; !(await done()) && Date.now() - t0 < 25000; i++) {
      const a = i * 0.5;
      await move(190 + 80 * Math.cos(a), 690 + 40 * Math.sin(a), 3);
      if (!held && await get(() => GluttonyMinigame.chops * 2 >= GluttonyMinigame.CHOPS_TOTAL)) {
        held = true;
        await shot('b');
        await still();
        const was = '' + await cuts();
        await p.waitForTimeout(700);
        check('' + await cuts() === was, tag + 'палец стоит — нож не режет');
      }
    }
    await p.mouse.up();
    const n = await get(() => GluttonyMinigame._n), spent = Date.now() - t0;
    const len = await get(() => GluttonyMinigame._len), layers = await get(() => GluttonyMinigame._solid.length);
    check(len[1] / len[0] < 1.35 && layers > 8, tag + `нож объёмный (${layers} слоёв) и на ударе не сплющивается: ${len.map(v => v.toFixed(2)).join('…')}`);
    check(n === T, tag + `движений ровно по ступени: ${n} из ${T}, ${(spent / 1000).toFixed(1)} с`);
  } else {
    // Бензопила: палец просто держат (план 35, п. 2.9).
    const T = () => get(() => KitchenWreckShow.game ? KitchenWreckShow.T : -1);
    const till = (fn, ms, a) => p.waitForFunction(fn, a, { timeout: ms }).then(() => true, () => false);
    await move(200, 640); await p.mouse.down(); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(500);
    check(await get(() => !GluttonyMinigame.saw.on && GluttonyMinigame.chops === 0), tag + 'короткое касание не заводит');
    await p.mouse.down();
    check(await till(() => GluttonyMinigame.saw.on, 6000), tag + 'держат — завелась сама');
    check(await till(() => KitchenWreckShow.T > 1.4, 15000), tag + 'и понеслась');
    check(await get(() => GluttonyMinigame.onBoard.every(o => o.el.style.visibility === 'hidden')), tag + 'продукты разорваны');
    await p.mouse.up(); await p.waitForTimeout(500);
    const t1 = await T(); await p.waitForTimeout(500);
    check(await T() === t1 && await get(() => KitchenWreck.on), tag + 'отпустили — тарахтит, дальше не ломает');
    // Кто бросил кухню посреди разгрома, находит её целой.
    if (items.length < 2) {
      await get(() => GluttonyMinigame.resetAll());
      check(await get(() => !KitchenWreck.on && !KitchenWreck.cv.width && !KitchenWreck.under.width && !GluttonyMinigame.wreck
        && document.getElementById('kt-board-turn').style.display === '' && !document.getElementById('kt-knife').style.visibility && !KitchenRoomLayer.el.style.transform), tag + 'прервали — кухня целая');
      check(!errors.length, tag + 'без ошибок ' + errors.join('; '));
      return p.close();
    }
    await p.mouse.down();
    check(await till(() => GluttonyMinigame.wreck === 'gone', 15000), tag + 'доска разлетелась');
    await shot('b');
    check(await till(() => GluttonyMinigame.chops >= GluttonyMinigame.CHOPS_TOTAL, 30000), tag + 'стол пополам');
    // Отпустили на последнем ударе — финал всё равно доигрывает сам.
    await p.mouse.up();
    check(await till(() => GluttonyMinigame.wreck === 'stub' && document.querySelector('#kt-board-stub image'), 12000), tag + 'прилетел огрызок доски');
    await till(() => !KitchenWreck.on, 15000);
    check(await get(() => !KitchenWreck.on && !KitchenWreck.cv.width && KitchenWreck.under.width > 0), tag + 'живой холст убран, разгром на фоне остался');
    // Живой разгром и выпечка для других камер рисуют одно и то же: разный
    // порядок следов был виден на отъезде к раковине (порез поверх дыры).
    const diff = await get(() => {
      const W = KitchenWreck, B = { x: 12, y: 240, w: 366, h: 318 }, k = W.under.width / 390, now = document.createElement('canvas');
      const baked = KitchenWreckPaint.bake(B, k, P => KitchenWreckPaint.scene(P)); now.width = baked.width; now.height = baked.height;
      const g = now.getContext('2d'); [W.bg, W.under].forEach(c => g.drawImage(c, B.x * k, B.y * k, B.w * k, B.h * k, 0, 0, now.width, now.height));
      const a = g.getImageData(0, 0, now.width, now.height).data, b = baked.getContext('2d').getImageData(0, 0, now.width, now.height).data;
      let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 90) n++;
      return +(n / (a.length / 4) * 100).toFixed(2);
    });
    check(diff < 0.1, tag + `следы на стене и шкафах те же, что покажет следующая камера: расходится ${diff}%`);
  }
  // Кухня уходит к раковине сама; здесь её придерживают, чтобы рассмотреть
  // конец нарезки (сам уход без придержки — test-kitchen, -block).
  await p.waitForFunction(() => GluttonyMinigame._held, null, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(600);
  const end = await get(() => {
    const g = GluttonyMinigame, k = document.getElementById('kt-knife'), at = g.nodePos(k), r = KITCHEN_ART.FG.knifeRest;
    return { heaps: g.onBoard.filter(o => o.cut && o.cut.heaped && o.cut.bits.querySelector('.kt-cut-heap')).length, n: g.onBoard.length,
      whole: g.onBoard.filter(o => o.cut.img.style.visibility !== 'hidden').length,
      rest: Math.abs(at.x - r.x) < 2 && Math.abs(at.y - r.y) < 40, pe: getComputedStyle(k).pointerEvents, saw: !!g.saw, locked: g.locked, phase: g.phase };
  });
  check(end.heaps === end.n && !end.whole, tag + `у каждого продукта горка: ${end.heaps} из ${end.n}`);
  check(end.rest && end.pe === 'none' && !end.saw && end.locked && end.phase === 'chop', tag + 'орудие на столе, касаний не ловит');
  await shot('c');
  // Дальше сама, при любом орудии: пальцем ничего не трогаем.
  await get(() => GluttonyMinigame._leave());
  await p.waitForTimeout(1200);
  check(await get(() => GluttonyMinigame.phase === 'sink' && !GluttonyMinigame.locked), tag + 'доска сама уехала к раковине');
  if (lv === 8) {
    check(await p.waitForFunction(() => document.getElementById('kt-board-long-art').dataset.kind === 'wreck' && KitchenRoomPaint.wreck && !KitchenWreck.under.width, null, { timeout: 5000 }).then(() => true, () => false), tag + 'у раковины доска обгрызенная, кухня в разгроме');
    await get(() => GluttonyMinigame.resetAll());
    check(await get(() => !KitchenRoomPaint.wreck && !KitchenWreck.under.width && !GluttonyMinigame.wreck && document.getElementById('kt-board-turn').style.display === ''
      && document.getElementById('kt-board-stub').style.display === 'none'), tag + 'новая готовка — всё целое');
  }
  check(!errors.length, tag + 'без ошибок ' + errors.join('; '));
  await p.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  const jobs = LEVELS.map(l => [l, ['pork', 'carrot', 'herb']]);
  if (LEVELS.includes(8)) jobs.push([8, ['block']]);
  if (LEVELS.includes(7)) jobs.push([7, ['carrot', 'pork']]);
  // По четыре вкладки: больше — и таймеры игры начинают голодать.
  while (jobs.length) await Promise.all(jobs.splice(0, 4).map(j => run(browser, ...j)));
  await browser.close();
  console.log(bad ? `ПРОВАЛОВ: ${bad}` : 'ВСЁ СОШЛОСЬ');
  process.exit(bad ? 1 : 0);
})();
