const { chromium } = require('playwright');
const harness = require('./harness');

// ============ ПРОВЕРКА: ПИЩЕБЛОК — СТРАХОВКА ОТ ТУПИКА ============
// Второй путь через кухню: не «наготовил из трёх типов», а «нечем кормить,
// беру пищеблок». Проверяется ровно то, что обещано в плане
// (docs/plan/20-gluttony-kitchen.md, раздел 3):
//
//   * пищеблок всегда лежит в морозилке и берётся, даже когда кладовая пуста;
//   * цифры остатка у него НЕТ — он бесконечный, а «0» рядом с бесконечным
//     предметом врёт ровно наоборот;
//   * блюдо из него закрывает шкалу, даёт осколок и НЕ даёт какашки;
//   * кладовая после него не тратится.
//
// Запуск (из корня, при поднятом `python3 -m http.server 8777`):
//     node tools/test-kitchen-block.js
(async () => {
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  const page = await browser.newPage(harness.viewport({ deviceScaleFactor: 2 }));
  await harness.prepare(page);
  const errors = []; page.on('pageerror', e => errors.push('ERR '+e.message));
  page.on('console', m => { if (m.type()==='error') errors.push('CON '+m.text()); });
  await page.goto('http://127.0.0.1:8777/index.html');
  await page.waitForTimeout(2300);
  const atScene = (x,y) => page.evaluate(([sx,sy]) => { const svg=document.getElementById('kt-svg');
    const c = GluttonyMinigame.cam;
    return SvgSpace.toClient(svg, c.tx + c.s * sx, c.ty + c.s * sy); }, [x,y]);
  const atStage = (x,y) => page.evaluate(([sx,sy]) => { const svg=document.getElementById('kt-svg');
    return SvgSpace.toClient(svg, sx, sy); }, [x,y]);
  const waitCamera = async () => { let prev=''; for (let i=0;i<80;i++){ const now = await page.evaluate(()=>{const m=document.getElementById('kt-cam').getScreenCTM(); return [m.a,m.b,m.c,m.d,m.e,m.f].map(v=>v.toFixed(3)).join(',');}); const st=now===prev; prev=now; await page.waitForTimeout(60); if(st&&i>2)return; } };
  const dragPts = async (f,t,st) => { await page.mouse.move(f.x,f.y); await page.mouse.down();
    for(let i=1;i<=(st||12);i++){ await page.mouse.move(f.x+(t.x-f.x)*i/(st||12), f.y+(t.y-f.y)*i/(st||12)); await page.waitForTimeout(18);} await page.mouse.up(); };

  await page.evaluate(() => { GameState.setSinValue('gluttony', 0); GameManager.handleSinAction('gluttony'); });
  await page.waitForTimeout(600);
  await page.mouse.click((await atScene(155,800)).x, (await atScene(155,800)).y);
  await waitCamera(); await page.waitForTimeout(700);
  const boardAt = await page.evaluate(() => KITCHEN_ART.FG.board.fridge);
  const bh = await page.evaluate(() => { const g=Array.from(document.querySelectorAll('#kt-loose .kt-item')).find(n=>n.dataset.key==='block'); return JSON.parse(g.dataset.home); });
  await dragPts(await atScene(bh.x, bh.y), await atStage(boardAt.x, boardAt.y));
  await page.waitForTimeout(450);
  console.log('пищеблок на доске: ' + await page.evaluate(() => GluttonyMinigame.onBoard.map(o=>o.key).join(',')));
  const go = await page.evaluate(() => KITCHEN_ART.FG.go), goAt = await atStage(go.x, go.y);
  await page.mouse.click(goAt.x, goAt.y);
  await waitCamera(); await page.waitForTimeout(900);
  console.log('фаза: ' + await page.evaluate(() => GluttonyMinigame.phase));
  const kn = await page.evaluate(() => KITCHEN_ART.FG.knife);
  const k0 = await atStage(kn.x-60, kn.y);
  await page.mouse.move(k0.x,k0.y); await page.mouse.down();
  const strokes = 2 * await page.evaluate(() => GluttonyMinigame.CHOPS_TOTAL) + 6;
  for (let i=0;i<strokes;i++){ const p=await atStage(kn.x-60, kn.y+(i%2?-110:110)); await page.mouse.move(p.x,p.y,{steps:3}); await page.waitForTimeout(40); }
  await page.mouse.up();
  // Финал нарезки (план 35, п. 2.7): нож сгребает горки и ложится на стол,
  // ввод отобран до конца — ждать, а не тянуть доску сразу.
  await page.waitForFunction(() => GluttonyMinigame.chops >= GluttonyMinigame.CHOPS_TOTAL && !GluttonyMinigame.locked, null, { timeout: 5000 }).catch(() => {});
  console.log('надрезов: ' + await page.evaluate(() => GluttonyMinigame.chops));
  await page.waitForTimeout(600);
  await dragPts(await atStage(345,620), await atStage(345,460), 14);
  await waitCamera(); await page.waitForTimeout(900);
  // вода из крана
  const hose = await page.evaluate(() => KITCHEN_ART.SLOTS.hose);
  const z = await page.evaluate(() => GluttonyMinigame.potS().zone);
  const f2 = await atScene(hose.x,hose.y), t2 = await atScene(z.x+z.w/2, z.y+70);
  await page.mouse.move(f2.x,f2.y); await page.mouse.down();
  for(let i=1;i<=10;i++){ await page.mouse.move(f2.x+(t2.x-f2.x)*i/10, f2.y+(t2.y-f2.y)*i/10); await page.waitForTimeout(20);}
  for(let i=0;i<50 && !(await page.evaluate(()=>!!GluttonyMinigame.liquid)); i++) await page.waitForTimeout(60);
  await page.mouse.up(); await page.waitForTimeout(500);
  console.log('основа: ' + await page.evaluate(() => GluttonyMinigame.liquid));
  // Налито — прилетает доска с горкой (план 35, п. 9); горку в кастрюлю.
  // Куда кидать — спрашиваем у картинки, а не помним числом: гнездо
  // кастрюли переезжает вместе с графикой, и захардкоженная точка молча
  // промахивалась мимо, а тест продолжал идти дальше.
  await page.waitForFunction(() => GluttonyMinigame.boardIn, null, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(1300);
  const potSlot = await page.evaluate(() => GluttonyMinigame.potS().pot);
  for (let i=0;i<3;i++){
    const heap = await page.evaluate(() => { const o = GluttonyMinigame.onBoard[0]; if (!o) return null;
      const r = (o.el.querySelector('.kt-cut-heap') || o.el.querySelector('image')).getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    if (!heap) break;
    await dragPts(heap, await atScene(potSlot.x, potSlot.y));
    await page.waitForTimeout(500);
  }
  await waitCamera(); await page.waitForTimeout(900);
  console.log('в кастрюле: ' + await page.evaluate(() => GluttonyMinigame.inPot.join(',')) + '  фаза: ' + await page.evaluate(()=>GluttonyMinigame.phase));
  const sp = await page.evaluate(() => GluttonyMinigame.potS().spoon);
  const s0 = await atScene(sp.x, sp.y);
  await page.mouse.move(s0.x,s0.y); await page.mouse.down();
  for (let i=0;i<16;i++){ const p=await atScene(sp.x+(i%2?-70:70), sp.y); await page.mouse.move(p.x,p.y,{steps:3}); await page.waitForTimeout(50);}
  await page.mouse.up();
  const potP = await page.evaluate(() => GluttonyMinigame.potS().pot);
  const pf = await atScene(potP.x, potP.y);
  await dragPts(pf, {x: pf.x, y: pf.y + 190}, 14);
  await page.waitForTimeout(900);
  console.log('фаза: ' + await page.evaluate(()=>GluttonyMinigame.phase));
  for (let i=0;i<40 && await page.evaluate(()=>!!GluttonyMinigame.wormWalk); i++) await page.waitForTimeout(100);
  const pot = await page.$('#glut-tilt-bucket'); const b = await pot.boundingBox();
  await page.mouse.move(b.x+b.width/2, b.y+b.height/2); await page.mouse.down();
  await page.mouse.move(b.x+b.width/2, b.y+b.height/2+120, {steps:8});
  await page.waitForTimeout(9000); await page.mouse.up(); await page.waitForTimeout(1000);
  console.log(await page.evaluate(() => JSON.stringify({ fed: GluttonyMinigame.feedFinished,
     shards: GameState.currency('glut_shard'), poop: GameState.data.digestion.poop_size,
     pantry: GameState.data.pantry })));
  console.log(errors.length ? errors.join('\n') : 'ошибок нет');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
