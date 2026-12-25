// Девять кастрюль: каждая — своей картинкой, своей мешалкой и своей повадкой
// — доводит помешивание до конца настоящим пальцем; последнюю держат, и
// дальше строительный миксер всё делает сам.
//   python3 -m http.server 8777
//   NODE_PATH=/opt/node22/lib/node_modules node tools/test-kitchen-pots.js [/tmp/pt-]
//   LEVELS=0,8 — только эти ступени; по-айфонски — как у всех (SVINO_…).
const { chromium } = require('playwright');
const H = require('./harness.js');
const out = process.argv[2];
const LEVELS = (process.env.LEVELS || '0,1,2,3,4,5,6,7,8').split(',').map(Number);
const MOVES = ['rattle', 'dig', 'ladle', 'skim', 'whirl', 'beat', 'crank', 'mixer', 'beton'];
let bad = 0;
const check = (ok, text) => { console.log((ok ? '  ok  ' : '  ✗ FAIL ') + text); if (!ok) bad++; };

async function run(browser, lv, cut) {
  const p = await browser.newPage(H.viewport());
  await H.prepare(p);
  const errors = [], tag = `ступень ${lv}${cut ? ' (бросили)' : ''}: `;
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://127.0.0.1:8777/index.html');
  await p.waitForFunction(() => typeof GluttonyMinigame !== 'undefined' && GameState.data, null, { timeout: 20000 });
  await p.waitForTimeout(1200);
  await p.evaluate(lv => {
    const d = GameState.data;
    d.upgrades = Object.assign({}, d.upgrades, { [Backend.upgradeKey('gluttony', 'pot')]: lv });
    GameManager.handleSinAction('gluttony');
  }, lv);
  await p.waitForFunction(() => GluttonyMinigame.phase === 'overview' && GluttonyMinigame.potKind, null, { timeout: 15000 });
  await p.waitForTimeout(1800);
  await p.evaluate(() => {
    const g = GluttonyMinigame;
    g.phase = 'sink'; g.potTo('sink', 0); g.setCamera('sink', true); g.showPhone(false);
    g.inPot = ['pork', 'carrot', 'herb']; g.liquid = 'broth'; g.liquidColors('broth'); g.pourLevel = 60; g.updatePotLevel();
    g.goToBoil();
  });
  await p.waitForFunction(() => GluttonyMinigame.spoon && !GluttonyMinigame.spoon.anim && GluttonyMinigame.spoon.op > 0.9, null, { timeout: 12000 }).catch(() => {});

  const get = (fn, a) => p.evaluate(fn, a);
  const till = (fn, ms, a) => p.waitForFunction(fn, a, { timeout: ms }).then(() => true, () => false);
  const shot = n => out ? p.screenshot({ path: `${out}${lv}-${n}.png` }) : null;
  const c = await get(() => { const g = GluttonyMinigame, q = g.sceneToStage(g.potS().spoon), t = SvgSpace.toClient(g.svgEl, q.x, q.y), e = SvgSpace.toClient(g.svgEl, q.x + 88, q.y + 40); return { x: t.x, y: t.y, rx: e.x - t.x, ry: e.y - t.y }; });

  const kind = await get(() => { const g = GluttonyMinigame; return { move: g.potKind.move, tool: g.stirTool.id, art: !!document.querySelector('#kt-pot-art image'), rig: !!document.querySelector('#kt-spoon-rig image'), n: g.STIR_SWINGS, ms: g.stirMs, cf: Backend.upgradeValue('gluttony', 'pot') }; });
  check(kind.move === MOVES[lv] && kind.art && kind.rig, tag + `своя повадка и мешалка: ${kind.move}, ${kind.tool}`);
  check(kind.n === kind.cf, tag + `помешиваний — как в магазине: ${kind.n}`);
  await shot('a');

  if (lv < 8) {
    // Палец не трогает — этап стоит.
    await p.waitForTimeout(500);
    check(await get(() => !GluttonyMinigame.stirPath), tag + 'сама не мешает');
    // Быстрее, чем мешает кастрюля, не выйдет: палец крутит вдвое скорее.
    const auto = await get(() => !!GluttonyMinigame.stirWay.auto), t0 = Date.now(), done = () => get(() => GluttonyMinigame.stirDone);
    // Время этапа — часами игры: сколько ей намерял цикл, а не сколько шёл
    // прогон (программная видеокарта вчетверо медленнее телефона). Маховик
    // идёт и без пальца — это время тоже в счёт.
    await get(() => { const g = GluttonyMinigame, a = g.stirAdvance; g._t = 0; g.stirAdvance = function (dt, S) { const was = this.stirPath; a.call(this, dt, S); if (this.drag || this.stirPath !== was) this._t += dt; }; });
    await p.mouse.move(c.x + c.rx, c.y); await p.mouse.down();
    let mid = false;
    for (let i = 0; !(await done()) && Date.now() - t0 < 50000; i++) {
      const a = i * 0.7;
      if (auto) await p.waitForTimeout(40); else await p.mouse.move(c.x + c.rx * Math.cos(a), c.y + c.ry * Math.sin(a), { steps: 2 });
      if (!mid && await get(() => GluttonyMinigame.stirSwings * 2 >= GluttonyMinigame.STIR_SWINGS)) {
        mid = true;
        await shot('b');
        // Палец встал — у лёгких мешалок этап встаёт, тяжёлые докручивают.
        await p.mouse.up(); await p.waitForTimeout(400);
        const q = () => get(() => GluttonyMinigame.stirPath), coast = await get(() => GluttonyMinigame.stirWay.coast || 0.1);
        await till(() => !(GluttonyMinigame.flow > 0.12), 12000); await p.waitForTimeout(150);
        const was = await q(); await p.waitForTimeout(400);
        check(await q() === was, tag + `отпустили — этап стоит (ход держится ${coast} с)`);
        await p.mouse.move(c.x + c.rx, c.y); await p.mouse.down();
      }
    }
    const r = await get(() => ({ n: GluttonyMinigame.stirSwings, t: GluttonyMinigame._t })), want = kind.n * kind.ms / 1000;
    check(r.n === kind.n, tag + `размешано: ${r.n} из ${kind.n}`);
    check(r.t > want * 0.85 && r.t < want * 2.2, tag + `этап длится ${r.t.toFixed(1)} с (по конфигу от ${want.toFixed(1)})`);
    await p.mouse.up();
  } else {
    // Строительный миксер: держат, пока не сорвётся; дальше — сам.
    await p.mouse.move(c.x, c.y); await p.mouse.down();
    check(await till(() => KitchenBetonShow.game && KitchenBetonShow.T > 1, 15000), tag + 'держат — завёлся');
    await p.mouse.up(); await p.waitForTimeout(700);
    const T = () => get(() => KitchenBetonShow.T), was = await T(), at = await get(() => KitchenBetonShow.pot);
    await p.waitForTimeout(400);
    check(await T() === was && await get(() => KitchenWreck.on), tag + 'отпустили — тарахтит, дальше не идёт');
    check(Math.abs(at.x - 185) < 8 && Math.abs(at.y - 644) < 8, tag + 'и кастрюля встала на конфорку');
    // Держать можно где угодно: кастрюля из-под пальца ускакала.
    await p.mouse.move(c.x, c.y - 150); await p.mouse.down();
    if (cut) {
      check(await till(() => KitchenBetonShow.T > 2.7, 30000), tag + 'дошло до середины');
      await get(() => GluttonyMinigame.resetAll());
      await p.waitForTimeout(300);
      check(await get(() => !KitchenWreck.on && !KitchenWreck.cv.width && !KitchenWreck.under.width && !KitchenRoomPaint.mess && !KitchenBetonShow.game && !GluttonyMinigame.potLost && !GluttonyMinigame.betonOn
        && !document.getElementById('kt-pot-sway').getAttribute('transform') && !document.getElementById('kt-pot-sway').style.visibility && !KitchenRoomLayer.el.style.transform), tag + 'кухня целая, кастрюля на месте');
      check(!errors.length, tag + 'без ошибок ' + errors.join('; '));
      return p.close();
    }
    check(await till(() => KitchenBetonShow.T > KitchenBetonShow.LOOSE + 0.1, 40000), tag + 'сорвался из рук');
    await p.mouse.up();
    await shot('b');
    check(await get(() => GluttonyMinigame.stirDone && GluttonyMinigame.stirSwings === GluttonyMinigame.STIR_SWINGS), tag + 'дальше палец не нужен');
    check(await till(() => KitchenBetonShow.away, 40000), tag + 'кастрюлю выбило за край кадра');
    check(await till(() => KitchenBetonShow.T > 9.4, 50000), tag + 'и она вернулась');
    const back = await get(() => ({ lost: GluttonyMinigame.potLost, n: GluttonyMinigame.chunks.length, x: KitchenBetonShow.pot.x, y: KitchenBetonShow.pot.y }));
    check(!back.lost && back.n > 0 && Math.abs(back.x - 185) < 3 && Math.abs(back.y - 644) < 3, tag + `на конфорке, суп и куски в ней: ${JSON.stringify(back)}`);
    await shot('c');
  }
  check(await till(() => GluttonyMinigame.phase === 'feed', 20000), tag + 'кастрюля сама ушла к червю');
  if (lv === 8) {
    check(await till(() => KitchenRoomPaint.mess && !KitchenWreck.under.width && !KitchenWreck.cv.width, 8000), tag + 'следы — в выпечке, живые холсты убраны');
    await get(() => GluttonyMinigame.resetAll());
    check(await get(() => !KitchenRoomPaint.mess), tag + 'новая готовка — всё целое');
  }
  check(!errors.length, tag + 'без ошибок ' + errors.join('; '));
  await p.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  const jobs = LEVELS.map(l => [l]);
  if (LEVELS.includes(8)) jobs.push([8, true]);
  // По три вкладки: больше — и таймеры игры начинают голодать.
  while (jobs.length) await Promise.all(jobs.splice(0, 3).map(j => run(browser, ...j)));
  await browser.close();
  console.log(bad ? `ПРОВАЛОВ: ${bad}` : 'ВСЁ СОШЛОСЬ');
  process.exit(bad ? 1 : 0);
})();
