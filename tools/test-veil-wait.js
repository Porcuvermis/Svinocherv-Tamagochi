const { chromium } = require('playwright');
const harness = require('./harness');

// ================= ПРОВЕРКА: ПОКРОВ ЖДЁТ ЗАГРУЗКУ =================
// Покров перехода — окно загрузки (docs/plan/25-lust-foam-transition.md, разд. 1):
// держит экран, пока игра не загрузит всё нужное, но не вечно. Прогон рвёт
// сеть и смотрит на три вещи у каждой игры:
//   1. пока файлов нет — экран закрыт; пришли — раскрылся на целую игру;
//   2. без сети совсем покров не висит, и следующий вход пробует заново —
//      прошлый отказ не запомнен;
//   3. фоновых заготовок после раскрытия не осталось.
// И отдельно — сам предел (MgVeil.MAX_HOLD) на игре, которая не готова никогда.
// Журнал похоти — test-lust-mag-net.js.
//
// Запуск (из корня, при поднятом `python3 -m http.server 8777`):
//     node tools/test-veil-wait.js            # все
//     node tools/test-veil-wait.js greed,envy # часть — удобно гонять разом
(async () => {
  const only = process.argv[2] && !/\//.test(process.argv[2]) ? process.argv[2].split(',') : null;
  const browser = await chromium.launch({ executablePath: require('./chrome-path'),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0;
  const check = (ok, text) => { console.log((ok ? '  ✓ ' : '  ✗ ') + text); if (!ok) bad++; };

  // net — какие файлы рвать; пока net.up = false, их нет.
  const game = async (net) => {
    const ctx = await browser.newContext(harness.viewport({ serviceWorkers: 'block' }));
    const page = await ctx.newPage();
    await harness.prepare(page);
    // Алчность — версия 2: у гаражного аппарата карт из сети нет.
    await page.addInitScript(() => { window.SVINO_VEIL = 1; ['wheel', 'pachinko'].forEach(k => localStorage.setItem('gj-' + k, '1')); localStorage.setItem('gj-skin-slots', '2'); });
    net.cut = 0;
    if (net.files) await page.route(net.files, (r) => { if (net.up) return r.continue(); net.cut++; return r.abort(); });
    await page.goto('http://localhost:8777/index.html');
    await page.waitForFunction(() => typeof SlothMinigame !== 'undefined' && typeof EnvyMinigame !== 'undefined');
    return page;
  };
  const enter = (page, name) => page.evaluate((name) => {
    const M = { gluttony: () => GluttonyMinigame, pride: () => PrideMinigame, greed: () => GreedMinigame, envy: () => EnvyMinigame, wrath: () => WrathMinigame }[name]();
    window.__seen = [];
    if (!window.__play) { window.__play = MgVeil.play.bind(MgVeil); MgVeil.play = (m, r) => { window.__seen.push(m); return window.__play(m, r); }; }
    MgVeil.enter(M);
  }, name);
  const held = (page) => page.evaluate(() => MgVeil.busy && !window.__seen.includes('reveal') && !window.__seen.includes('clear'));
  const opened = (page, ms) => page.waitForFunction(() => !MgVeil.busy, null, { timeout: ms }).then(() => true, () => false);
  const active = (page, sin) => page.evaluate((sin) => (sin === 'greed' ? GreedMinigame : EnvyMinigame).screenElement.classList.contains('active'), sin);

  // Сеть лежит, потом встаёт: держит — раскрывается — игра целая.
  const late = async (name, title, files, whole) => {
    const net = { files, up: false }, page = await game(net);
    await enter(page, name);
    await page.waitForTimeout(5000);
    check(net.cut > 0 && await held(page), `${title}: файлов нет — экран закрыт (оборвано ${net.cut})`);
    net.up = true;
    check(await opened(page, 40000), `${title}: файлы пришли — покров раскрылся`);
    const r = await page.evaluate(whole);
    check(r.ok, `${title}: под ним целая игра (${r.note})`);
    await page.context().close();
  };
  // Сети нет совсем: не висим, возвращаем в комнату, следующий вход живой.
  const dead = async (name, title, files, whole) => {
    const net = { files, up: false }, page = await game(net);
    await page.evaluate(() => { PicLoad.TRIES = 3; });
    await enter(page, name);
    check(await opened(page, 15000), `${title}: сети нет — покров не висит`);
    check(!await active(page, name), `${title}: и не оставляет в сломанной игре — назад в комнату`);
    net.up = true;
    await enter(page, name);
    check(await opened(page, 40000) && (await page.evaluate(whole)).ok, `${title}: сеть вернулась — следующий вход целый`);
    await page.context().close();
  };

  const pie = () => ({ ok: KitchenPie.imgs.ready && !KitchenPie._drewPlain && !Object.keys(KitchenPrep.list).length
      && KitchenFoodPaint.keys().every(k => KitchenFoodPaint.cache[k] && KitchenFoodPaint.cache['~' + k]),
      note: `рамка из картинок: ${KitchenPie.imgs.ready}, недоделанных очередей: ${Object.keys(KitchenPrep.list).length}` });
  const envy = () => ({ ok: EnvyMinigame.state === 'play' && !!EnvyMinigame.clouds.cur, note: 'состояние ' + EnvyMinigame.state });
  const greed = () => ({ ok: !!GreedLux.gl && !!GreedLux._kgl && GreedCoins.atlas.ready, note: `корпус ${!!GreedLux.gl}, свет канта ${!!GreedLux._kgl}, монеты ${GreedCoins.atlas.ready}` });

  const cases = {
    gluttony: () => late('gluttony', 'кухня', /\/pie\/[^/]+\.webp/, pie),
    wrath: () => late('wrath', 'гнев', /\/gore\/[^/]+\.webp/, () => ({
      ok: WrathGore.imgs.ready && !WrathGore._drewPlain && !!WrathLobby.wormHandle, note: `рамка из картинок: ${WrathGore.imgs.ready}` })),
    pride: () => late('pride', 'тщеславие', /\/cameras\/[^/]+\.svg/, () => ({
      ok: PrideCameras.imgs.ready && Object.values(PrideCameras.imgs.pic).every(i => i.naturalWidth > 0) && PrideMinigame.roomMode !== 'none' && PrideMinigame.runMode !== 'none',
      note: `гримёрка ${PrideMinigame.roomMode}, дорожка ${PrideMinigame.runMode}` })),
    envy: () => late('envy', 'зависть', /three\.min\.js/, envy),
    'envy-dead': () => dead('envy', 'зависть', /three\.min\.js/, envy),
    greed: () => late('greed', 'алчность', /\/minigames\/greed\/.*\.(png|json)/, greed),
    'greed-dead': () => dead('greed', 'алчность', /\/minigames\/greed\/.*\.(png|json)/, greed),
    cap: async () => {
      const page = await game({});
      const r = await page.evaluate(async () => {
        const run = async (ready) => {
          const M = { win: SlothMinigame.win, screenElement: SlothMinigame.screenElement, open() { this.screenElement.classList.add('active'); }, close() {}, veilReady: ready };
          const t0 = performance.now(); await MgVeil.enter(M); M.screenElement.classList.remove('active');
          return Math.round(performance.now() - t0);
        };
        const cap = MgVeil.MAX_HOLD;
        MgVeil.MAX_HOLD = 2500;
        return { cap, never: await run(() => new Promise(() => {})), broken: await run(() => Promise.reject(new Error('нарочно'))), thrown: await run(() => { throw new Error('нарочно'); }), busy: MgVeil.busy };
      });
      check(r.cap >= 20000 && r.cap <= 60000, `предел — стопор, а не график (${r.cap / 1000} с)`);
      check(r.never > 2400 && r.never < 12000 && !r.busy, `игра не готова никогда — предел отпускает (${r.never} мс при пределе 2500)`);
      check(r.broken < r.never && r.thrown < r.never, `готовность сорвалась ошибкой — не ждём предела (${r.broken} и ${r.thrown} мс)`);
      await page.context().close();
    }
  };
  for (const [name, fn] of Object.entries(cases)) if (!only || only.includes(name)) {
    try { await fn(); } catch (e) { check(false, name + ': ' + String(e.message).split('\n')[0]); }
  }
  await browser.close();
  console.log(bad ? `\nПРОВАЛОВ: ${bad}` : '\nВсё на месте.');
  process.exit(bad ? 1 : 0);
})();
