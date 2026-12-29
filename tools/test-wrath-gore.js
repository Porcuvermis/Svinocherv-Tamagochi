// ================= ГНЕВ: РАМКА ИЗ МЯСА И ПЕРЕХОД =================
// Шкурка wrath-gore.js и покров wrath-gore-veil.js. Часы страницы — в руках
// прогона (page.clock), кадры снимаются на точной миллисекунде хода.
//   1. вход: мясо смыкается без дыр, под ним открывается гнев, после разрыва
//      на покрове ничего не остаётся, а рамка окна снова на месте;
//   2. крестик: в лобби — одно нажатие; посреди боя — три, а после первого без
//      продолжения мясо отползает и бой жив;
//   3. передумал на входе; память холстов отдана; картинок нет — всё равно
//      можно войти и выйти;
//   4. рамка не лезет на экран дальше предела игрока.
//     NODE_PATH=/opt/node22/lib/node_modules node tools/test-wrath-gore.js /tmp/gore-
//     python3 tools/sheet.py /tmp/gore- 6 200
const { chromium } = require('playwright');
const harness = require('./harness');

(async () => {
    const out = process.argv[2] || '/tmp/gore-';
    const browser = await chromium.launch({ executablePath: require('./chrome-path') });
    let bad = 0;
    const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) bad++; };

    const open = async (noPics) => {
        const page = await browser.newPage(harness.viewport({ deviceScaleFactor: 1 }));
        await harness.prepare(page);
        page.errors = [];
        page.on('pageerror', e => page.errors.push(e.message));
        if (noPics) await page.route('**/wrath/gore/*.webp', r => r.abort());
        await page.addInitScript(() => { window.SVINO_VEIL = 1; });
        await page.clock.install();
        await page.goto('http://127.0.0.1:8777/index.html');
        if (!noPics) await page.waitForFunction(() => typeof WrathGore !== 'undefined' && WrathGore.imgs.ready, null, { polling: 100 });
        await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
        await page.clock.runFor(4000);
        page.run = async (ms) => { await page.clock.runFor(ms); };
        page.state = () => page.evaluate(() => {
            const w = WrathMinigame.win;
            return { open: WrathMinigame.screenElement.classList.contains('active'), scr: WrathMinigame.current, busy: MgVeil.busy, st: MgVeil.state, n: MgVeil.knocks,
                px: WrathGore._sw ? WrathGore._sw[0].width : 0, rim: !!w.rimEl && w.rimEl.style.visibility !== 'hidden', r: WrathGore._r };
        });
        // Доля холста покрова, где мяса нет.
        page.holes = () => page.evaluate(() => {
            const c = document.createElement('canvas'); c.width = 390; c.height = 844;
            const g = c.getContext('2d'); g.drawImage(MgVeil.cv, 0, 0, 390, 844);
            const d = g.getImageData(0, 0, 390, 844).data; let n = 0;
            for (let i = 3; i < d.length; i += 4) if (d[i] < 250) n++;
            return n / (d.length / 4);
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
        const real = (ms) => new Promise(r => setTimeout(r, ms));     // вздутие ведёт видеокарта — по настоящим часам
        await p.enter();
        await p.run(260); await shot('in');
        await p.run(120); await shot('in');
        await p.wait(s => s.r === 0, 400);
        ok(await p.holes() === 0, 'мясо сомкнулось без дыр');
        await p.wait(s => s.open, 1000);
        ok(!(await p.state()).rim || (await p.state()).st === 'enter', 'гнев открылся под мясом');
        await real(330); await shot('swell');
        await real(500); await shot('swell');
        await p.wait(s => s.r > 0, 1500);
        await shot('tear');
        for (const [ms, n] of [[60, 'tear'], [80, 'tear'], [160, 'fly'], [300, 'fly']]) { await p.run(ms); await shot(n); }
        ok(await p.holes() === 1, 'после разрыва мяса на сцене нет');
        ok(!(await p.state()).rim, 'оконная рамка ждёт, пока летящая встанет');
        ok(await p.wait(s => !s.busy, 2500), 'вход закончился');
        let s = await p.state();
        ok(s.open && s.rim && s.px === 0, 'гнев открыт, рамка на месте, память холстов отдана');
        await shot('lobby');

        await p.fight();
        await shot('duel');
        await p.cross(); await p.run(260); await shot('knock1');
        s = await p.state(); ok(s.open && s.n === 1, 'посреди боя одно нажатие не закрывает');
        await p.run(1800);
        s = await p.state(); ok(s.open && s.n === 0 && s.st === null, 'не нажал дальше — мясо отползло');
        await p.cross(); await p.run(400); const r1 = (await p.state()).r;
        await p.cross(); await p.run(300); await shot('knock2');
        s = await p.state(); ok(s.n === 2 && s.r < r1, `второе нажатие смыкает теснее (${Math.round(r1)} → ${Math.round(s.r)})`);
        await p.cross(); await p.run(230); await real(250); await shot('close');
        await p.wait(x => !x.open, 1500);
        ok(!(await p.state()).open, 'третье нажатие закрывает бой');
        await p.wait(x => x.r > 0, 600);
        await p.run(70); await shot('out');
        await p.run(110); await shot('out');
        ok(await p.wait(x => !x.busy, 2500), 'выход закончился');
        s = await p.state(); ok(!s.open && s.px === 0 && s.rim, 'комната, память холстов отдана');
        await shot('room');

        await p.enter(); await p.wait(x => x.open && !x.busy, 6000);
        await p.cross(); await p.wait(x => !x.busy, 4000);
        ok(!(await p.state()).open, 'в лобби хватает одного нажатия');
        ok(!p.errors.length, 'ошибок нет ' + p.errors.join('; '));
        await p.close();
    };
    const cancel = async () => {
        const p = await open();
        await p.enter(); await p.run(240); await p.cross();
        await p.wait(s => !s.busy, 4000);
        ok(!(await p.state()).open, 'передумал, пока мясо смыкается, — остался в комнате');
        await p.enter(); await p.wait(s => s.open, 3000); await p.run(200); await p.cross();
        await p.wait(s => !s.busy, 4000);
        let s = await p.state(); ok(!s.open && s.rim, 'передумал, пока вздувается, — гнев закрылся');
        await p.enter(); await p.wait(s => s.open && s.r > 0, 5000); await p.run(200); await p.cross();
        await p.wait(s => !s.busy, 4000);
        s = await p.state(); ok(!s.open && s.rim, 'передумал посреди разрыва — гнев закрылся, рамка цела');
        ok(!p.errors.length, 'ошибок нет ' + p.errors.join('; '));
        await p.close();
    };
    const blank = async () => {
        const p = await open(true);
        await p.evaluate(() => { PicLoad.TRIES = 2; });
        await p.enter(); await p.wait(s => s.open && !s.busy, 40000);
        ok((await p.state()).open, 'без картинок гнев открывается');
        await p.screenshot({ path: `${out}90-plain.png` });
        await p.fight();
        for (let i = 0; i < 3; i++) { await p.cross(); await p.run(300); }
        await p.wait(s => !s.busy, 4000);
        ok(!(await p.state()).open, 'без картинок три нажатия выпускают');
        ok(!p.errors.length, 'ошибок нет ' + p.errors.join('; '));
        await p.close();
    };
    // Предел принят игроком: дальше кусками на экран не лезть.
    const reach = async () => {
        const p = await browser.newPage(harness.viewport({ deviceScaleFactor: 1 }));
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
        await p.close();
    };
    await Promise.all([main(), cancel(), blank(), reach()]);
    await browser.close();
    console.log(bad ? `\nПРОВАЛОВ: ${bad}` : '\nВсё сошлось');
    process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
