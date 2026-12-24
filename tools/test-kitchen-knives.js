// Девять орудий кухни: каждое — своей картинкой и в своей руке — доводит
// нарезку до горок настоящим пальцем; бензопила — шнуром и ходом.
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
    // Счётчик движений ножа: сколько раз разрезал и кого.
    await get(() => { const G = GluttonyMinigame, h = G.knifeHit; G._n = 0; G.knifeHit = function (o, l) { this._n++; return h.call(this, o, l); }; });
    // Насколько рисунок сжат на экране вдоль клинка, пока нож в руке: сильный
    // наклон вытягивал его в планку, и видно было, что он плоский.
    await get(() => { const G = GluttonyMinigame, P = G.poseKnife; G._len = [9, 0]; G.poseKnife = function (q) { P.call(this, q);
      if (q.k < 1) return;
      const m = /matrix\(([-\d.]+) ([-\d.]+)/.exec(document.getElementById('kt-knife-arm').getAttribute('transform')), l = Math.hypot(+m[1], +m[2]);
      this._len = [Math.min(this._len[0], l), Math.max(this._len[1], l)]; }; });
    const cuts = () => get(() => GluttonyMinigame.onBoard.map(o => +o.cut.hits.toFixed(2)));
    const still = () => p.waitForFunction(() => !GluttonyMinigame.kn.beat && GluttonyMinigame.kn.queue < 1, null, { timeout: 6000 }).catch(() => {});
    const all = await get(() => !!GluttonyMinigame.knifeKind.all);
    check((await cuts()).every(h => h === 0), tag + 'сам нож не режет');
    // Тап по продукту — один удар, и именно по нему.
    const last = items.length - 1;
    for (const i of [0, last]) {
      const was = await cuts();
      const b = await p.evaluate(i => { const g = GluttonyMinigame, q = g.knifeBox(g.onBoard[i]); return { x: q.c, y: q.y }; }, i);
      await move(b.x, b.y, 1); await p.mouse.down(); await p.mouse.up();
      await p.waitForTimeout(120); await still(); await p.waitForTimeout(60);
      const now = await cuts(), diff = now.map((h, j) => +(h - was[j]).toFixed(2));
      check(diff.every((d, j) => d === (all || j === i ? 1 : 0)), tag + `тап по «${items[i]}» — один удар по нему: ${diff}`);
    }
    // Водим по кругу под доской — шинкует; палец встал — нож встал.
    await move(270, 690); await p.mouse.down();
    const T = await get(() => GluttonyMinigame.CHOPS_TOTAL), done = () => get(() => GluttonyMinigame.chops >= GluttonyMinigame.CHOPS_TOTAL);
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
    const n = await get(() => GluttonyMinigame._n / (GluttonyMinigame.knifeKind.beats || 1) / (GluttonyMinigame.knifeKind.all ? GluttonyMinigame.onBoard.length : 1));
    const len = await get(() => GluttonyMinigame._len), layers = await get(() => GluttonyMinigame._solid.length);
    check(len[1] / len[0] < 1.35 && layers > 8, tag + `нож объёмный (${layers} слоёв) и на ударе не сплющивается: ${len.map(v => v.toFixed(2)).join('…')}`);
    check(n === T, tag + `ударов ровно по ступени: ${n} из ${T}`);
  } else {
    const c = await get(() => GluttonyMinigame.sawAt(KitchenKnifePaint.SAW.cord.x, KitchenKnifePaint.SAW.cord.y));
    await move(c.x, c.y); await p.mouse.down(); await move(c.x, c.y + 50); await p.mouse.up();
    await p.waitForTimeout(900);
    check(await get(() => !GluttonyMinigame.saw.on), tag + 'короткий рывок мотор не заводит');
    await move(100, 640); await p.mouse.down(); await move(60, 640); await p.mouse.up();
    check(await get(() => !GluttonyMinigame.saw.on && GluttonyMinigame.saw.span.every(s => s.min == null)), tag + 'незаведённая не режет');
    await move(c.x, c.y); await p.mouse.down(); await move(c.x, c.y + 120, 6);
    check(await get(() => GluttonyMinigame.saw.on), tag + 'полный рывок заводит');
    await p.mouse.up(); await p.waitForTimeout(1300);
    check(await get(() => GluttonyMinigame.saw.span.every(s => s.min == null)), tag + 'на холостом ходу не режет');
    const h = await get(() => GluttonyMinigame.saw.hand);
    // Рывок пальца сразу к левому краю: пила обязана пройти всё сама, по порядку.
    await move(h[1], 500); await p.mouse.down(); await p.waitForTimeout(150); await move(h[0] - 30, 520, 2);
    await p.waitForTimeout(420);
    const mid = await get(() => GluttonyMinigame.saw && GluttonyMinigame.saw.span.map(s => s.min != null));
    check(mid && mid[0] && (mid.length < 2 || !mid[mid.length - 1]), tag + 'режет справа налево, не перескакивая: ' + mid);
    await shot('b');
    await p.waitForFunction(() => GluttonyMinigame.chops >= GluttonyMinigame.CHOPS_TOTAL, null, { timeout: 9000 }).catch(() => {});
    await p.mouse.up();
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
