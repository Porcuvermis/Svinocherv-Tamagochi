const { chromium } = require('playwright');
const harness = require('./harness');

// ================= ПРОВЕРКА: ПЕРЕХОДЫ ГОТОВЫ С ЭКРАНА ЗАГРУЗКИ =================
// Правило игрока (25.12): экран загрузки подготавливает комнату И переходы всех
// игр; переход играет целиком и плавно, в какой бы миг его ни включили.
//   ready — комната открылась: рамка и ходы каждой шкурки готовы и прогнаны
//           вхолостую, в комнате после этого не догружается ничего;
//   late  — картинки переходов опоздали: экран загрузки ждёт их;
//   dead  — не придут вовсе: экран загрузки не висит;
//   hitch — телефон задумался на полсекунды на старте хода и посреди него:
//           ход стоит, а не перескакивает (MgVeil.now, ловушка 201);
//   crash — чужая ошибка посреди прогрева экран раньше времени не открывает;
//   mark  — один обрыв прогрева следующий запуск не портит, два подряд —
//           запуск без прогрева, а переходы доделываются в простое.
//
//     node tools/test-boot-warm.js               # все
//     node tools/test-boot-warm.js hitch,crash   # часть — удобно гонять разом
(async () => {
  const only = process.argv[2] && !/\//.test(process.argv[2]) ? process.argv[2].split(',') : null;
  const browser = await chromium.launch({ executablePath: require('./chrome-path'),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0;
  const check = (ok, text) => { console.log((ok ? '  ✓ ' : '  ✗ ') + text); if (!ok) bad++; };
  const PICS = /\/(cameras\/[^/]+\.svg|pie\/[^/]+\.webp|gore\/[^/]+\.webp|coins?-[^/]+\.png)/;

  const boot = async (o = {}) => {
    const page = await (await browser.newContext(harness.viewport({ serviceWorkers: 'block' }))).newPage();
    await harness.prepare(page);
    page.net = { up: !o.block, cut: 0 };
    if (o.block) await page.route(PICS, (r) => { if (page.net.up) return r.continue(); page.net.cut++; return r.abort(); });
    await page.addInitScript((o) => {
      window.SVINO_VEIL = 1; window.SVINO_WARM = 1;
      if (o.mark && !sessionStorage.getItem('m')) { sessionStorage.setItem('m', '1'); localStorage.setItem('svino.bootWarm', o.mark); }
      document.addEventListener('boot:revealed', () => { window.__rev = performance.now(); });
    }, o);
    await page.goto('http://localhost:8777/index.html');
    if (o.tries) await page.evaluate((n) => { PicLoad.TRIES = n; }, o.tries);
    return page;
  };
  const opened = (page, ms) => page.waitForFunction(() => window.__rev, null, { timeout: ms }).then(() => true, () => false);
  // Кто не готов: рамка или ходы ещё в работе.
  const raw = (page) => page.evaluate(() => BootWarm.order().filter((s) => {
    const w = GameManager.minigames[s]().win;
    return w && w.skin && (w._skinJob || !w._rimScale || !MgVeil._did.has(w.skin));
  }));

  const cases = {
    ready: async () => {
      const page = await boot();
      check(await opened(page, 60000), 'комната открылась');
      const left = await raw(page);
      check(!left.length, 'переходы всех игр готовы и прогнаны' + (left.length ? ': нет у ' + left : ''));
      check(await page.evaluate(() => !!PrideCameras._flashPts && !!PrideCameras.baked() && !!GreedCoins._vl), 'точки вспышек и холст монет — заранее, камеры — из запечённого');
      const st = await page.evaluate(() => ({ el: MgVeil.el.style.display, busy: MgVeil.busy, state: MgVeil.state, k: MgVeil.knocks, fl: PrideFlash.st.fl.length }));
      check(st.el === 'none' && !st.busy && !st.state && !st.k && !st.fl, 'прогон вхолостую следов не оставил');
      await page.waitForTimeout(2500);
      const after = await page.evaluate(() => performance.getEntriesByType('resource').filter(r => r.startTime > window.__rev).map(r => r.name.split('/').pop()));
      check(!after.length, 'после открытия комната ничего не догружает' + (after.length ? ': ' + after.slice(0, 5) : ''));
      await page.context().close();
    },
    late: async () => {
      const page = await boot({ block: 1 });
      await page.waitForTimeout(5000);
      check(page.net.cut > 0 && !await page.evaluate(() => window.__rev), `картинок переходов нет — экран загрузки стоит (оборвано ${page.net.cut})`);
      page.net.up = true;
      check(await opened(page, 60000) && !(await raw(page)).length, 'пришли — открылся, переходы готовы');
      check(await page.evaluate(() => !KitchenPie._drewPlain && KitchenPie.imgs.ready && !WrathGore._drewPlain && WrathGore.imgs.ready && PrideCameras.imgs.ready && GreedCoins.atlas.ready), 'рамки сразу настоящие, не запасные');
      await page.context().close();
    },
    dead: async () => {
      const page = await boot({ block: 1, tries: 2 });
      check(await opened(page, 45000), 'картинок не будет — экран загрузки не висит');
      await page.context().close();
    },
    hitch: async () => {
      const page = await boot();
      await opened(page, 60000);
      for (const sin of ['pride', 'greed', 'envy', 'wrath', 'lust', 'gluttony', 'sloth']) {
        const r = await page.evaluate(async (sin) => {
          const skin = GameManager.minigames[sin]().win.skin, V = MgVeil, out = {};
          const stall = (ms) => { const t = performance.now(); while (performance.now() - t < ms) { /* телефон задумался */ } };
          const frame = V.frame, start = skin.veilStart;
          for (const mode of ['cover', 'clear']) {
            const ps = []; let n = 0;
            skin.veilStart = function (c, m) { start.call(this, c, m); stall(500); };
            V.frame = function (m, p) { frame.call(this, m, p); ps.push(p); if (++n === 1 || n === 6) stall(500); };
            V.show(skin); V.busy = true; const run = ++V._run;
            await V.play(mode, run);
            V.frame = frame; skin.veilStart = start; V.hide(); V.busy = false;
            const ms = skin.VEIL_MS[mode];
            out[mode] = { second: ps[1] * ms, jump: Math.max(...ps.slice(1).map((p, i) => p - ps[i])) * ms };
          }
          return { out, max: V.STEP_MAX, slow: V.STEP_SLOW };
        }, sin);
        const o = Object.values(r.out);
        check(o.every(x => x.second <= r.max + 1), `${sin}: после заминки на старте ход идёт с начала (второй кадр — ${o.map(x => Math.round(x.second)).join(' и ')} мс хода)`);
        check(o.every(x => x.jump <= r.slow + 1), `${sin}: заминка посреди хода его не съедает (худший шаг ${o.map(x => Math.round(x.jump)).join(' и ')} мс из 500)`);
      }
      await page.context().close();
    },
    crash: async () => {
      const page = await boot();
      await page.waitForFunction(() => window.BootWarm && BootWarm.active, null, { polling: 20 });
      await page.evaluate(() => { setTimeout(() => { throw new Error('нарочно'); }, 0); Promise.reject(new Error('нарочно')); });
      check(await opened(page, 60000) && !(await raw(page)).length, 'чужая ошибка посреди прогрева — открылись всё равно готовыми');
      await page.context().close();
    },
    mark: async () => {
      let page = await boot({ mark: '1' });
      await opened(page, 60000);
      check(await page.evaluate(() => !BootWarm.skipped && !localStorage.getItem('svino.bootWarm')), 'прошлый запуск оборвали — этот всё равно готовит переходы');
      await page.context().close();
      page = await boot({ mark: '2' });
      await opened(page, 60000);
      check(await page.evaluate(() => BootWarm.skipped), 'два обрыва подряд — запуск без прогрева (петли не будет)');
      const t0 = Date.now(); let left;
      while ((left = await raw(page)).length && Date.now() - t0 < 40000) await page.waitForTimeout(500);
      check(!left.length, 'и переходы доделались в простое комнаты');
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
