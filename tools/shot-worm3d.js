// Лист кадров 3D-червя: node tools/shot-worm3d.js <куда.png> '<json-массив кадров>' [колонок] [масштаб]
// Каждый кадр — объект для window.shot() в tools/worm3d.html. Без массива —
// круговой обход (8 ракурсов). Нужен `python3 -m http.server 8777` из корня.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '/tmp/worm3d.png';
  const list = process.argv[3] ? JSON.parse(process.argv[3]) : Array.from({ length: 8 }, (_, i) => ({ yaw: i * Math.PI / 4 }));
  const cols = +(process.argv[4] || 4), dpr = +(process.argv[5] || 1);
  const b = await chromium.launch({ executablePath: require('./chrome-path'), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 420, height: 900 }, deviceScaleFactor: dpr });
  p.on('pageerror', e => { console.log('ОШИБКА', e.message); }); p.on('console', m => { if (m.type() !== 'log' && !/GL Driver|404/.test(m.text())) console.log(m.text()); });
  await p.goto('http://127.0.0.1:8777/tools/worm3d.html');
  const urls = [];
  for (const o of list) urls.push(await p.evaluate(o => { shot(o); return cv.toDataURL('image/png'); }, o));
  const size = await p.evaluate(async ([urls, cols]) => {
    const im = await Promise.all(urls.map(u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; })));
    const w = im[0].width, h = im[0].height, c = document.createElement('canvas'); c.width = w * Math.min(cols, im.length); c.height = h * Math.ceil(im.length / cols);
    const g = c.getContext('2d'); im.forEach((m, i) => g.drawImage(m, (i % cols) * w, Math.floor(i / cols) * h)); window.__sheet = c.toDataURL('image/png'); return [c.width, c.height];
  }, [urls, cols]);
  const data = await p.evaluate(() => window.__sheet);
  require('fs').writeFileSync(out, Buffer.from(data.split(',')[1], 'base64')); console.log(out, size.join('×'));
  await b.close();
})();
