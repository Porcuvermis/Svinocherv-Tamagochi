// ================= ПРОГОН: КАЗАРМА ГНЕВА =================
// Новое лобби (src/minigames/wrath/wrath-room.js): один палец и тянет комнату,
// и нажимает вещи, и держит червя. Проверяется, что жесты не путаются, что
// каждая вещь ведёт куда надо и что червь поворачивается вместе с камерой.
//
//   NODE_PATH=/opt/node22/lib/node_modules node tools/test-wrath-room.js
//   SVINO_VIEWPORT=390x700 SVINO_FAKE_CTM=1 … — по-айфонски
const { chromium } = require('playwright');
const H = require('./harness.js');
const WrathFiles = 8;   // WrathRoomArt.FILES: каждая картинка стоит в комнате один раз
let bad = 0;
const check = (ok, text) => { if (!ok) bad++; console.log((ok ? '  ok  ' : '  ПРОВАЛ  ') + text); };

(async () => {
  const browser = await chromium.launch({ executablePath: require('./chrome-path') });
  const page = await browser.newPage(H.viewport({ hasTouch: true, isMobile: true }));
  await H.prepare(page);
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://127.0.0.1:${process.env.PORT || 8777}/index.html`);
  await page.waitForTimeout(2300);
  await page.evaluate(() => {
    localStorage.setItem('svino_wrath_room', '1');
    Object.assign(GameState.data.currencies, { wrath_token: 14, wrath_shard: 1 });
    GameState.data.equipment = {}; GameState.data.inventory = { 'rusty-blade': 1 };
    Backend.setFighterHp(6);
    GameManager.handleSinAction('wrath');
  });
  await page.waitForFunction(() => document.getElementById('wrath-room').dataset.ready === '1');
  await page.waitForTimeout(400);

  // Точка мира → экран: через прямоугольник корня, как и сама игра.
  const at = (x, y) => page.evaluate(([x, y]) => {
    const n = document.getElementById('wrath-room'), r = n.getBoundingClientRect(), k = r.width / n.clientWidth;
    return { x: r.left + (x - WrathRoom.cam) * k, y: r.top + y * k };
  }, [x, y]);
  const cdp = await page.context().newCDPSession(page);
  const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  const tap = async (x, y, wait) => { const p = await at(x, y); await send('touchStart', p); await page.waitForTimeout(40); await send('touchEnd'); await page.waitForTimeout(wait || 120); };
  const drag = async (x, y, dx, o) => {
    const p = await at(x, y), k = await page.evaluate(() => { const n = document.getElementById('wrath-room'); return n.getBoundingClientRect().width / n.clientWidth; });
    const n = (o && o.steps) || 8;
    await send('touchStart', p);
    for (let i = 1; i <= n; i++) { await send('touchMove', { x: p.x + dx * k * i / n, y: p.y }); await page.waitForTimeout((o && o.gap) || 16); }
    if (o && o.rest) await page.waitForTimeout(o.rest);
    const mid = await page.evaluate(() => WrathRoom.cam);
    await send('touchEnd'); await page.waitForTimeout(460);
    return mid;
  };
  const st = () => page.evaluate(() => ({ cam: Math.round(WrathRoom.cam), side: WrathRoom.side, screen: WrathMinigame.current,
    turn: WrathLobby.wormHandle ? WrathLobby.wormHandle.getLivePose().headYaw : null,
    refused: document.querySelector('#wrath-room .wrath-lobby-box.refused') !== null }));
  const back = async () => { await page.evaluate(() => WrathMinigame.showLobby()); await page.waitForTimeout(350); };

  console.log('--- вход ---');
  let s = await st();
  check(s.screen === 'room' && s.side === 'arena' && s.cam === 210, 'открылась казарма, ракурс арены');
  check(s.turn > 0.4, `червь смотрит на ворота (${s.turn && s.turn.toFixed(2)})`);
  const small = await page.evaluate(() => WRATH_ROOM.zones().filter(([, r]) => Math.min(r.w, r.h) < 44).map(z => z[0]));
  check(!small.length, 'все зоны не меньше 44 ' + small.join());
  const wormBox = await page.evaluate(() => {
    const n = document.getElementById('wrath-room').getBoundingClientRect(), k = n.width / 390;
    const b = document.querySelector('#wrath-room .worm-root').getBoundingClientRect();
    return { top: (b.top - n.top) / k, bottom: (b.bottom - n.top) / k };
  });
  check(wormBox.bottom < 800 && wormBox.top > 480, `червь стоит внизу целиком (${wormBox.top.toFixed(0)}…${wormBox.bottom.toFixed(0)})`);

  console.log('--- вид ---');
  const pics = await page.evaluate(() => [...document.querySelectorAll('#wrath-room .wr-pic')].map(n => [n.src.split('/').pop(), n.complete && n.naturalWidth > 0]));
  check(pics.length === WrathFiles && pics.every(p => p[1]), `картинки комнаты загружены под покровом (${pics.length})`);
  // Даль отстаёт от стены: на любом месте камеры она обязана закрывать проём,
  // иначе сбоку от неё откроется пустота.
  const gaps = await page.evaluate(() => {
    const was = WrathRoom.cam, bad = [], box = n => n.getBoundingClientRect(), root = box(WrathRoom.root), k = root.width / WrathRoom.root.clientWidth;
    for (let c = -40; c <= 250; c += 10) {
      WrathRoom.cam = c; WrathRoom.place();
      for (const [el, hole] of [['farPath', WRATH_ROOM.path], ['farGate', WRATH_ROOM.gate]]) {
        const r = box(WrathRoom.el[el].querySelector('img')), l = (r.left - root.left) / k + c, R = (r.right - root.left) / k + c;
        const from = Math.max(hole.x, c), to = Math.min(hole.x + hole.w, c + 390);      // только то, что в кадре
        if (to > from && (l > from + 1 || R < to - 1)) bad.push(`${el}@${c}`);
      }
    }
    WrathRoom.cam = was; WrathRoom.place(); return bad;
  });
  check(!gaps.length, 'дали закрывают проёмы на всём ходу камеры ' + gaps.join());
  const words = await page.evaluate(() => document.getElementById('wrath-room').innerText.match(/\p{L}+/gu) || []);
  check(!words.length, 'в казарме ни одного слова ' + words.join());
  const blood = hp => page.evaluate(h => { Backend.setFighterHp(h); WrathRoom.refresh(); return parseFloat(WrathRoom.el.blood.style.clipPath.match(/[\d.]+/)[0]); }, hp);
  const full = await blood(10), half = await blood(5), none = await blood(0);
  check(full < half && half < none && Math.abs(half - (full + none) / 2) < 3, `кровь в пакете по здоровью (${full} / ${half} / ${none})`);
  await blood(6);

  console.log('--- поворот комнаты ---');
  await drag(300, 650, 150); s = await st();
  check(s.side === 'trail' && s.cam === 0, 'потянул червя вправо — открылся поход');
  check(s.turn < -0.4, `червь повернулся к дороге (${s.turn.toFixed(2)})`);
  check(!s.refused, 'поворот не прочитан как «шрамов мало»');
  const over = await drag(300, 650, 200);
  check(over < 0 && over > -60, `за край комната пружинит (${over.toFixed(0)})`);
  s = await st(); check(s.side === 'trail' && s.cam === 0, 'и возвращается к краю');
  await drag(100, 300, -28, { gap: 60, rest: 120 }); s = await st();
  check(s.side === 'trail' && s.cam === 0, 'чуть сдвинул и отпустил — осталась на месте');
  await drag(250, 300, -80, { steps: 2, gap: 4 }); s = await st();
  check(s.side === 'arena' && s.cam === 210, 'короткий быстрый взмах — уже поворот');
  check(s.screen === 'room', 'взмах над лавкой её не открыл');

  console.log('--- нажатия ---');
  await tap(300, 660); s = await st();
  check(s.refused, 'тап по червю без шрамов — красный отказ');
  await tap(426, 720, 350);
  check(await page.evaluate(() => WrathLobby.openSlot === 'weapon' && document.querySelector('#wrath-room .wrath-slot-card.show') !== null), 'место на вешалке открывает выбор вещи');
  await page.evaluate(() => document.querySelector('#wrath-room .card-item[data-item="rusty-blade"]').click());
  check(await page.evaluate(() => GameState.data.equipment.weapon === 'rusty-blade' && WrathRoom.el.damage.textContent === '2–4'), 'вещь надета, плита показывает новый урон');
  // Выбор вещи карточку закрывает; открываем заново — проверить тап мимо.
  await tap(426, 720, 350); await tap(520, 300); s = await st();
  check(s.screen === 'room' && await page.evaluate(() => !WrathLobby.openSlot), 'тап мимо карточки только закрывает её');
  await tap(300, 300, 250); s = await st(); check(s.screen === 'shop', 'лавка открывает лавку'); await back();
  s = await st(); check(s.screen === 'room' && s.side === 'arena', 'возврат — в ту же сторону');

  await page.evaluate(() => { Backend.setFighterHp(0); WrathRoom.refresh(); });
  await tap(520, 300); s = await st();
  check(s.screen === 'room' && await page.evaluate(() => WrathRoom.el.drip.classList.contains('swing')), 'нет сил — ворота не пускают, качается пакет');
  check(await page.evaluate(() => WrathRoom.root.classList.contains('hurt') && /^0\//.test(WrathRoom.el.hp.textContent)), 'решётка опущена, на бирке ноль');
  await page.evaluate(() => { Backend.setFighterHp(6); WrathRoom.refresh(); });
  await tap(520, 300, 400); s = await st(); check(s.screen === 'duel', 'ворота ведут в бой');
  check(await page.evaluate(() => !document.querySelector('#wrath-room .worm-stage') && WrathLobby.wormStage.id === 'wrath-lobby-worm'), 'казарма убрала за собой и вернула узлы лобби');
  await back(); await drag(300, 650, 150);
  await tap(120, 250, 300); s = await st(); check(s.screen === 'rogue', 'проём ведёт в поход'); await back();

  console.log('--- удержание ---');
  await page.evaluate(() => { for (let i = 0; i < 16; i++) Backend.grantMark({ kind: 'scar', zone: 'body' }); });
  const batches = await page.evaluate(() => Backend.scarBatches());
  check(batches > 0, `шрамов хватает на обмен (${batches})`);
  if (batches > 0) {
    // 15 шрамов — осколок (треть жетона): собираемое кольцо прибавляет.
    const tokens = () => page.evaluate(() => GameState.currency('wrath_token') * 3 + GameState.currency('wrath_shard'));
    const was = await tokens();
    await drag(300, 650, -150, { steps: 10, gap: 90 });
    check(await tokens() === was, 'медленный поворот за червя шрамы не тратит');
    const p = await at(300, 650);
    await send('touchStart', p); await page.waitForTimeout(900); await send('touchEnd'); await page.waitForTimeout(500);
    check(await tokens() === was + 1, 'удержал — шрамы стали осколком');
    check(await page.evaluate(() => WrathRoom.shown.part === TokenArt.progress('wrath_token', 'wrath.duel.lose')), 'собираемый жетон на прилавке подрос сразу');
  }

  console.log('--- выход ---');
  await page.evaluate(() => WrathMinigame.close());
  check(await page.evaluate(() => !WrathRoom.active && !WrathRoom.clock && !WrathRoom.root.innerHTML), 'закрыли гнев — казарма пуста, часов нет');
  await page.evaluate(() => { localStorage.setItem('svino_wrath_room', '0'); GameManager.handleSinAction('wrath'); });
  await page.waitForTimeout(500);
  s = await st(); check(s.screen === 'lobby', 'выключено — открывается прежнее лобби');
  check(!errs.length, 'ошибок страницы нет ' + errs.join(' | '));
  await browser.close();
  console.log(bad ? `\nПРОВАЛОВ: ${bad}` : '\nвсё сошлось');
  process.exit(bad ? 1 : 0);
})();
