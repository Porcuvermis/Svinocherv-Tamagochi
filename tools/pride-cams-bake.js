const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

// ================= ПЕКАРЬ РАСКЛАДКИ КАМЕР (рамка тщеславия) =================
// Какими камерами закрыты дыры рамки и где у каждой вспыхивает — считается по
// пикселям, это полторы секунды на каждый запуск игры. Ответ при том же зерне
// один и тот же, поэтому он лежит готовым в pride-cameras-baked.js.
//
//     node tools/pride-cams-bake.js           # перепечь (менял камеры, зерно,
//                                             # размеры, FLASH_UV — обязательно)
//     node tools/pride-cams-bake.js --check   # запечённое не устарело?
//
// Нужен `python3 -m http.server 8777` из корня.
const OUT = path.join(__dirname, '..', 'src/minigames/pride/pride-cameras-baked.js');
(async () => {
  const check = process.argv.includes('--check');
  const b = await chromium.launch({ executablePath: require('./chrome-path') });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto('http://localhost:8777/index.html');
  await p.waitForFunction(() => typeof PrideCameras !== 'undefined' && PrideCameras.imgs.ready);
  const r = await p.evaluate(() => {
    const C = PrideCameras, r2 = (v) => Math.round(v * 100) / 100;
    C.layout();                    // ключ раскладки появляется вместе с ней
    const live = C.baked();
    C.noBaked = true; C._lay = C._flashPts = null;
    const L = C.layout(), cams = L.back.concat(L.mid, L.front);
    const fresh = { key: C._layKey,
      fill: L.mid.map(i => ({ id: i.id, x: r2(i.x), y: r2(i.y), rot: r2(i.rot), s: +i.s.toFixed(4) })),
      flash: C.camPoints(cams).map(f => Object.assign({ x: r2(f.x), y: r2(f.y), cam: f.cam, fam: f.fam }, f.moved ? { moved: true } : {})) };
    C.noBaked = false; C._lay = C._flashPts = null;
    C.BAKED = fresh;
    return { fresh, live, holes: C.holeReport().bad / C.holeReport().total };
  });
  await b.close();
  const { fresh, live, holes } = r;
  if (!check) {
    fs.writeFileSync(OUT, `// ================= КАМЕРЫ РАМКИ: ЗАПЕЧЁННОЕ =================
// Пишет tools/pride-cams-bake.js, руками не править. fill — камеры, которыми
// закрыты дыры раскладки, flash — где вспыхивает каждая камера. key — от какой
// раскладки: не совпал — pride-cameras.js считает всё сам, медленно.
PrideCameras.BAKED = {
    key: '${fresh.key}',
    fill: [
${fresh.fill.map(o => '        ' + JSON.stringify(o)).join(',\n')}
    ],
    flash: [
${fresh.flash.map(o => '        ' + JSON.stringify(o)).join(',\n')}
    ]
};
`);
    console.log(`испечено: камер в дырах ${fresh.fill.length}, точек вспышек ${fresh.flash.length}, щелей ${(holes * 100).toFixed(3)}%`);
    return;
  }
  // Точка вспышки могла уйти на пиксель от сглаживания — это не «устарело».
  const near = (a, c, d) => Math.abs(a - c) <= d;
  const ok = !!live && live.fill.length === fresh.fill.length && live.flash.length === fresh.flash.length
    && live.fill.every((o, i) => o.id === fresh.fill[i].id && near(o.x, fresh.fill[i].x, 3) && near(o.y, fresh.fill[i].y, 3))
    && live.flash.every((o, i) => o.cam === fresh.flash[i].cam && near(o.x, fresh.flash[i].x, 3) && near(o.y, fresh.flash[i].y, 3));
  console.log((ok ? '  ✓ ' : '  ✗ ') + `запечённые камеры ${ok ? 'свежие' : 'устарели — node tools/pride-cams-bake.js'}; щелей ${(holes * 100).toFixed(3)}%`);
  process.exit(ok ? 0 : 1);
})();
