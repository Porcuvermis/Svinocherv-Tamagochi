// ================= ГНЕВ: РАМКА ИЗ МЯСА И ПЕРЕХОД =================
// Шкурка wrath-gore.js и покров wrath-gore-veil.js. Часы страницы — в руках
// прогона (page.clock), кадры снимаются на точной миллисекунде хода.
//   1. вход: плоть тянется с обеих сторон, срастается без дыр, под ней
//      открывается гнев; после разрыва на покрове ничего не остаётся, а рамка
//      окна снова на месте;
//   2. крестик: в лобби — одно нажатие; посреди боя — три, а после первого без
//      продолжения схватившееся рвётся и бой жив;
//   3. передумал на входе; память кадра отдана; картинок или видеокарты нет —
//      всё равно можно войти и выйти; телефон отобрал контекст — собрался новый;
//   4. рамка не лезет на экран дальше предела игрока.
//     NODE_PATH=/opt/node22/lib/node_modules node tools/test-wrath-gore.js /tmp/gore-
//     python3 tools/sheet.py /tmp/gore- 6 200
const { chromium } = require('playwright');
const harness = require('./harness');

(async () => {
    const out = process.argv[2] || '/tmp/gore-';
    // Свой браузер каждой проверке: рисует за видеокарту процессор, и на один
    // браузер у него один поток — вместе они стояли бы в очереди друг за другом.
    const launch = () => chromium.launch({ executablePath: require('./chrome-path'), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    let bad = 0;
    const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) bad++; };

    const open = async (noPics, noGl) => {
        const browser = await launch(), page = await browser.newPage(harness.viewport({ deviceScaleFactor: 1 }));
        await harness.prepare(page);
        page.errors = [];
        // Рамка алчности без видеокарты сама уходит в бесконечный повтор — не наше.
        page.on('pageerror', e => { if (!noGl || !/\/greed\//.test(e.stack)) page.errors.push(e.message); });
        if (noPics) await page.route('**/wrath/gore/*.webp', r => r.abort());
        await page.addInitScript(() => { window.SVINO_VEIL = 1; });
        if (noGl) await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
        await page.clock.install();
        await page.goto('http://127.0.0.1:8777/index.html');
        if (!noPics) await page.waitForFunction(() => typeof WrathGore !== 'undefined' && WrathGore.imgs.ready, null, { polling: 100 });
        await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
        await page.clock.runFor(4000);
        page.run = async (ms) => { await page.clock.runFor(ms); };
        page.state = () => page.evaluate(() => {
            const w = WrathMinigame.win;
            return { open: WrathMinigame.screenElement.classList.contains('active'), scr: WrathMinigame.current, busy: MgVeil.busy, st: MgVeil.state, n: MgVeil.knocks,
                px: WrathGore._gl ? WrathGore._gl.w : 0, rim: !!w.rimEl && w.rimEl.style.visibility !== 'hidden', r: +(WrathGore._bed - WrathGore.BED_ON).toFixed(3) };
        });
        // Доля сцены внутри рамки, где плоти нет: вся, левая и правая трети, середина.
        page.holes = () => page.evaluate(() => {
            const R = WrathGore._R, c = document.createElement('canvas'); c.width = 390; c.height = 844;
            const g = c.getContext('2d', { willReadFrequently: true });
            if (R) { GoreStrands.draw(R, MgVeil.now(), WrathGore._F); g.drawImage(R.cv, 0, 0, 390, 844); }
            const d = g.getImageData(0, 0, 390, 844).data, part = (x0, x1) => { let n = 0, k = 0; for (let y = 120; y < 740; y++) for (let x = x0; x < x1; x++, k++) if (d[(y * 390 + x) * 4 + 3] < 250) n++; return n / k; };
            return { all: part(50, 340), left: part(50, 130), mid: part(165, 225), right: part(260, 340) };
        });
        page.cross = async () => {
            const p = await page.evaluate(() => { const r = document.getElementById('game-container').getBoundingClientRect(), C = WrathGore.cross; return { x: r.left + C.x / 390 * r.width, y: r.top + C.y / 844 * r.height }; });
            await page.mouse.click(p.x, p.y);
        };
        page.enter = () => page.evaluate(() => { MgVeil.enter(WrathMinigame); });
        page.wait = async (f, max) => { for (let t = 0; t < max; t += 50) { if (f(await page.state())) return true; await page.run(50); } return false; };
        page.fight = async () => { await page.evaluate(() => { Backend.setFighterHp(6); WrathMinigame.startFight('duel'); }); await page.run(1500); };
        return page;
    };

    const main = async () => {
        const p = await open();
        let k = 0;
        const shot = (n) => p.screenshot({ path: `${out}${String(++k).padStart(2, '0')}-${n}.png` });
        await p.enter();
        await p.run(200); await shot('in');
        let h = await p.holes();
        ok(h.left < 0.97 && h.right < 0.97 && h.mid > h.left && h.mid > h.right, `плоть тянется с обеих сторон к середине (пусто: ${[h.left, h.mid, h.right].map(v => Math.round(v * 100) + '%').join(' / ')})`);
        await p.run(150); await shot('in'); await p.run(150); await shot('in');
        await p.wait(s => s.r === 0, 600);
        await shot('whole');
        ok((await p.holes()).all === 0, 'срослось без дыр');
        await p.wait(s => s.open, 1000);
        ok((await p.state()).st === 'enter', 'гнев открылся под мясом');
        const a = await p.holes(); await p.run(120);
        ok((await p.state()).r === 0 && a.all === 0, 'пока игра собирается, мясо стоит');
        await p.wait(s => s.r > 0, 1500);
        for (const [ms, n] of [[60, 'tear'], [120, 'tear'], [120, 'tear'], [120, 'tear'], [140, 'tear'], [160, 'tear']]) { await p.run(ms); await shot(n); }
        ok(!(await p.state()).rim, 'оконная рамка ждёт, пока живая встанет');
        await p.run(280);
        ok((await p.holes()).all > 0.99, 'после разрыва плоти на сцене нет');
        ok(await p.wait(s => !s.busy, 2500), 'вход закончился');
        let s = await p.state();
        ok(s.open && s.rim && s.px <= 1, 'гнев открыт, рамка на месте, память кадра отдана');
        await shot('lobby');

        await p.fight();
        await shot('duel');
        await p.cross(); await p.run(420); await shot('knock1'); const h1 = (await p.holes()).all;
        s = await p.state(); ok(s.open && s.n === 1 && h1 > 0.25 && h1 < 0.95, `посреди боя одно нажатие только схватывает (пусто ${Math.round(h1 * 100)}%)`);
        await p.run(620); await shot('pop'); await p.run(200); await shot('pop');
        await p.run(1200);
        s = await p.state(); ok(s.open && s.n === 0 && s.st === null, 'не нажал дальше — порвалось и отпустило');
        await p.cross(); await p.run(400); const r1 = (await p.holes()).all;
        await p.cross(); await p.run(420); await shot('knock2'); const r2 = (await p.holes()).all;
        s = await p.state(); ok(s.n === 2 && r2 < r1 * 0.75, `второе нажатие стягивает теснее (пусто ${Math.round(r1 * 100)}% → ${Math.round(r2 * 100)}%)`);
        await p.cross(); await p.run(300); await shot('close');
        await p.wait(x => !x.open, 1500);
        ok(!(await p.state()).open, 'третье нажатие закрывает бой');
        await p.wait(x => x.r > 0, 600);
        for (let i = 0; i < 4; i++) { await p.run(150); await shot('out'); }
        ok(await p.wait(x => !x.busy, 2500), 'выход закончился');
        s = await p.state(); ok(!s.open && s.px <= 1 && s.rim, 'комната, память кадра отдана');
        await shot('room');

        await p.enter(); await p.wait(x => x.open && !x.busy, 6000);
        await p.cross(); await p.wait(x => !x.busy, 4000);
        ok(!(await p.state()).open, 'в лобби хватает одного нажатия');
        ok(!p.errors.length, 'ошибок нет ' + p.errors.join('; '));
        await p.context().browser().close();
    };
    const cancel = async () => {
        const p = await open();
        await p.evaluate(() => { WrathGore.GL_SCALE = 0.5; });       // кадров не снимаем — считать вчетверо меньше
        await p.enter(); await p.run(240); await p.cross();
        await p.wait(s => !s.busy, 4000);
        ok(!(await p.state()).open, 'передумал, пока мясо смыкается, — остался в комнате');
        await p.enter(); await p.wait(s => s.open, 3000); await p.run(200); await p.cross();
        await p.wait(s => !s.busy, 4000);
        let s = await p.state(); ok(!s.open && s.rim, 'передумал, пока мясо стоит, — гнев закрылся');
        await p.enter(); await p.wait(s => s.open && s.r > 0, 5000); await p.run(200); await p.cross();
        await p.wait(s => !s.busy, 4000);
        s = await p.state(); ok(!s.open && s.rim, 'передумал посреди разрыва — гнев закрылся, рамка цела');
        // Телефон отобрал видеокарту между заходами.
        await p.evaluate(() => { WrathGore._gl.gl.getExtension('WEBGL_lose_context').loseContext(); });
        await p.enter(); await p.wait(s => s.r === 0, 1500);
        ok((await p.holes()).all === 0, 'контекст видеокарты потерян — собрался новый, мясо на месте');
        await p.wait(s => s.open && !s.busy, 6000);
        ok(!p.errors.length, 'ошибок нет ' + p.errors.join('; '));
        await p.context().browser().close();
    };
    const blank = async (noGl) => {
        const p = await open(!noGl, noGl), T = noGl ? 'без видеокарты' : 'без картинок';
        await p.evaluate(() => { PicLoad.TRIES = 2; });
        await p.enter(); await p.wait(s => s.open && !s.busy, 40000);
        ok((await p.state()).open, T + ' гнев открывается');
        await p.screenshot({ path: `${out}9${noGl ? 1 : 0}-plain.png` });
        await p.fight();
        for (let i = 0; i < 3; i++) { await p.cross(); await p.run(300); }
        await p.wait(s => !s.busy, 4000);
        ok(!(await p.state()).open, T + ' три нажатия выпускают');
        ok(!p.errors.length, 'ошибок нет ' + p.errors.join('; '));
        await p.context().browser().close();
    };
    // Предел принят игроком: дальше кусками на экран не лезть.
    const reach = async () => {
        const browser = await launch(), p = await browser.newPage(harness.viewport({ deviceScaleFactor: 1 }));
        await harness.prepare(p);
        await p.goto('http://127.0.0.1:8777/index.html');
        await p.waitForFunction(() => typeof WrathGore !== 'undefined' && WrathGore.imgs.ready);
        const r = await p.evaluate(() => {
            const im = WrathGore.imgs.rim, c = document.createElement('canvas'); c.width = 390; c.height = 844;
            const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 390, 844);
            const d = g.getImageData(0, 0, 390, 844).data, I = MinigameWindow.skinGeometry(WrathGore).inner, a = (x, y) => d[(y * 390 + x) * 4 + 3], R = { left: 0, right: 0, top: 0, bottom: 0 };
            let shade = 0;
            for (let y = Math.ceil(I.y0); y < I.y1 - 1; y++) for (let x = Math.ceil(I.x0); x < I.x1 - 1; x++) {
                const v = a(x, y); if (v < 3) continue;
                const q = [x - I.x0, I.x1 - x, y - I.y0, I.y1 - y], m = Math.min(...q);
                shade = Math.max(shade, m);
                if (v > 200) { const k = ['left', 'right', 'top', 'bottom'][q.indexOf(m)]; R[k] = Math.max(R[k], Math.round(m)); }
            }
            return { R, shade, reach: WrathGore.reach() };
        });
        ok(r.R.left <= 26 && r.R.right <= 26 && r.R.top <= 30 && r.R.bottom <= 20, 'рамка в пределах, принятых игроком: ' + JSON.stringify(r.R));
        ok(r.shade <= r.reach, `полосы рамки не режут её тень (${r.shade.toFixed(1)} из ${r.reach})`);
        await p.context().browser().close();
    };
    await Promise.all([main(), cancel(), blank(), blank(true), reach()]);
    console.log(bad ? `\nПРОВАЛОВ: ${bad}` : '\nВсё сошлось');
    process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
