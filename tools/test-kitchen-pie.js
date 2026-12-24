// ================= КУХНЯ: РАМКА-ПИРОГ И ПЕРЕХОД =================
// Шкурка kitchen-pie.js и покров kitchen-pie-veil.js. Часы страницы — в руках
// прогона (page.clock): кадры снимаются на точной миллисекунде хода, а не
// «как успел снимок».
//   1. вход: решётка смыкается без единой дырки, под ней открывается кухня,
//      после укусов на холсте покрова над сценой ничего не остаётся;
//   2. крестик: вне готовки — одно нажатие; посреди готовки — три, а после
//      первого без продолжения полоски уезжают и кухня жива;
//   3. передумал на входе; память холстов отдана; картинок нет — всё равно
//      можно войти и выйти.
//     NODE_PATH=/opt/node22/lib/node_modules node tools/test-kitchen-pie.js /tmp/pie-
//     python3 tools/sheet.py /tmp/pie- 6 200
const { chromium } = require('playwright');
const harness = require('./harness');

(async () => {
    const out = process.argv[2] || '/tmp/pie-';
    const browser = await chromium.launch({ executablePath: require('./chrome-path') });
    let bad = 0;
    const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) bad++; };

    const open = async (noPics) => {
        const page = await browser.newPage(harness.viewport({ deviceScaleFactor: 1 }));
        await harness.prepare(page);
        page.errors = [];
        page.on('pageerror', e => page.errors.push(e.message));
        if (noPics) await page.route('**/gluttony/pie/*.webp', r => r.abort());
        await page.addInitScript(() => { window.SVINO_VEIL = 1; });
        await page.clock.install();
        await page.goto('http://127.0.0.1:8777/index.html');
        if (!noPics) await page.waitForFunction(() => typeof KitchenPie !== 'undefined' && KitchenPie.imgs.ready, null, { polling: 100 });
        // Дальше время идёт только по команде.
        await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
        await page.clock.runFor(4000);
        page.run = async (ms) => { await page.clock.runFor(ms); };
        page.state = () => page.evaluate(() => ({ open: GluttonyMinigame.screenElement.classList.contains('active'), busy: MgVeil.busy, st: MgVeil.state, n: MgVeil.knocks, phase: GluttonyMinigame.phase, px: KitchenPie._cv ? KitchenPie._cv.width : 0 }));
        // Непокрытые точки холста пирога (в четверть размера), в долях.
        page.holes = (inner) => page.evaluate((inner) => {
            const s = KitchenPie._cv, c = document.createElement('canvas'); c.width = 390; c.height = 844;
            const g = c.getContext('2d'); g.drawImage(s, 0, 0, 390, 844);
            const I = MinigameWindow.skinGeometry(KitchenPie).inner, q = inner ? [I.x0 + 18, I.y0 + 24, I.x1 - I.x0 - 36, I.y1 - I.y0 - 42] : [0, 0, 390, 844];
            const d = g.getImageData(...q.map(Math.round)).data; let n = 0;
            for (let i = 3; i < d.length; i += 4) if (d[i] < 250) n++;
            return n / (d.length / 4);
        }, inner);
        // Касание крестика — в экранных точках, как пальцем.
        page.cross = async () => {
            const p = await page.evaluate(() => { const r = document.getElementById('game-container').getBoundingClientRect(), C = KitchenPie.cross; return { x: r.left + C.x / 390 * r.width, y: r.top + C.y / 844 * r.height }; });
            await page.mouse.click(p.x, p.y);
        };
        page.enter = () => page.evaluate(() => { MgVeil.enter(GluttonyMinigame); });
        page.wait = async (f, max) => { for (let t = 0; t < max; t += 50) { if (f(await page.state())) return true; await page.run(50); } return false; };
        return page;
    };
    const cook = (page) => page.evaluate(() => { GluttonyMinigame.phase = 'chop'; });

    const main = async () => {
        const p = await open();
        let k = 0;
        const shot = (n) => p.screenshot({ path: `${out}${String(++k).padStart(2, '0')}-${n}.png` });
        await p.enter();
        await p.run(240); await shot('in');
        await p.run(200); await shot('in');
        await p.run(330);
        ok(await p.holes() === 0, 'решётка сомкнулась без дырок');
        await p.wait(s => s.open, 1000);
        await shot('raw');
        await new Promise(r => setTimeout(r, 900));       // румянец — css, идёт по настоящим часам
        await shot('gold');
        await p.wait(s => false, 850);
        await p.run(250); await shot('bite');
        await p.run(300); await shot('bite');
        const left = await p.holes(true);
        ok(left === 1 || (await p.run(400), await p.holes(true)) === 1, 'внутри рамки пирог съеден целиком');
        ok(await p.wait(s => !s.busy, 2500), 'вход закончился');
        let s = await p.state();
        ok(s.open && s.px === 0, 'кухня открыта, память холста отдана');
        await shot('kitchen');

        await cook(p);
        await p.cross(); await p.run(420); await shot('knock1');
        s = await p.state(); ok(s.open && s.n === 1, 'посреди готовки одно нажатие кухню не закрывает');
        await p.run(1800);
        s = await p.state(); ok(s.open && s.n === 0 && s.st === null, 'не нажал дальше — полоски уехали');
        await p.cross(); await p.run(400); await p.cross(); await p.run(420); await shot('knock2');
        ok((await p.state()).n === 2, 'второе нажатие засчитано');
        await p.cross(); await p.run(200); await shot('close');
        await p.wait(x => !x.open, 1500);
        await p.run(330); await shot('eat');
        await p.run(400); await shot('eat');
        ok(await p.wait(x => !x.busy, 2500), 'третье нажатие — выход');
        s = await p.state(); ok(!s.open && s.px === 0, 'кухня закрыта, память холста отдана');
        await shot('room');

        await p.enter(); await p.wait(x => x.open && !x.busy, 6000);
        await p.cross(); await p.wait(x => !x.busy, 4000);
        ok(!(await p.state()).open, 'вне готовки хватает одного нажатия');
        ok(!p.errors.length, 'ошибок нет' + p.errors.join('; '));
        await p.close();
    };
    const cancel = async () => {
        const p = await open();
        await p.enter(); await p.run(300); await p.cross();
        await p.wait(s => !s.busy, 4000);
        ok(!(await p.state()).open, 'передумал, пока решётка кладётся, — остался в комнате');
        await p.enter(); await p.wait(s => s.open, 3000); await p.run(200); await p.cross();
        await p.wait(s => !s.busy, 4000);
        ok(!(await p.state()).open, 'передумал, пока пирог румянится, — кухня закрылась');
        ok(!p.errors.length, 'ошибок нет' + p.errors.join('; '));
        await p.close();
    };
    const blank = async () => {
        const p = await open(true);
        await p.enter(); await p.wait(s => s.open && !s.busy, 6000);
        ok((await p.state()).open, 'без картинок кухня открывается');
        await p.screenshot({ path: `${out}90-plain.png` });
        await cook(p);
        for (let i = 0; i < 3; i++) { await p.cross(); await p.run(300); }
        await p.wait(s => !s.busy, 4000);
        ok(!(await p.state()).open, 'без картинок три нажатия выпускают');
        ok(!p.errors.length, 'ошибок нет' + p.errors.join('; '));
        await p.close();
    };
    // Три страницы разом: каждая со своими часами, друг другу не мешают.
    await Promise.all([main(), cancel(), blank()]);
    await browser.close();
    console.log(bad ? `\nПРОВАЛОВ: ${bad}` : '\nВсё сошлось');
    process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
