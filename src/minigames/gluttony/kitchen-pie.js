// ================= ЧРЕВОУГОДИЕ: РАМКА ОКНА — ВИШНЁВЫЙ ПИРОГ =================
// Шкурка окна (MinigameWindow.attach, опция skin; CLAUDE.md, инвариант 8;
// docs/plan/36-gluttony-pie.md). Материал греха — еда, и её едят: экран закрыт
// пирогом с решёткой, пирог съедают, и рамка — это обкусанная корка.
// Крестик — две полоски теста в круглом окошке с вареньем: единственное
// светлое тесто на тёмном, поэтому в решётке не теряется.
//
// Пирог испечён заранее (tools/pie-bake.js → pie/*.webp): рельеф, свет и
// румянец считаются секунды, на телефоне им не место. Здесь — геометрия (её же
// читает пекарь) и вывод рамки; переход — kitchen-pie-veil.js.
const KitchenPie = {
    // Верх = низ: top = (844 − 800·k) / 2, k = (390 − 2·side) / 390 (то же
    // правило, что у камер тщеславия). Поменял — перепеки.
    rim: { side: 22, top: 67 },
    cross: { x: 343, y: 45, size: 56 },
    // Решётка: шаг, середина первой продольной и первой поперечной полоски,
    // половина ширины теста. Ячейки шириной S покрывают экран без щелей.
    STRIP: { S: 58, OX: 21, OY: 22, HALF: 18.5, NV: 7, NH: 15 },
    DIR: 'src/minigames/gluttony/pie/',

    get bg() { return PALETTE.kitchenPie.dark; },
    // Укусы заходят на сцену до 16 единиц, тень корки — ещё на 14.
    reach() { return 34; },

    // ---------- картинки грузятся сразу при подключении файла ----------
    imgs: null,
    load() {
        if (this.imgs) return this.imgs;
        const M = this.imgs = { ready: false }, names = ['rim', 'gold', 'raw', 'raw-v', 'bars-v', 'bars-h'];
        let left = names.length, bad = false;
        names.forEach(n => {
            const im = M[n] = new Image();
            im.onerror = () => { bad = true; im.onload(); };
            im.onload = () => {
                if (--left) return;
                if (bad) { console.warn('[Пирог] картинки не загрузились'); return; }
                M.ready = true;
                // Рамку уже нарисовали без картинок — перерисовать.
                const el = document.getElementById('gluttony-game'), w = el && el._mgWindow;
                if (w && this._drewPlain) { this._drewPlain = false; w._rimScale = null; w.ensureSkin(); }
            };
            im.src = this.DIR + n + '.webp';
        });
        return M;
    },

    *drawGen(ctx) {
        const M = this.load();
        if (M.ready) ctx.drawImage(M.rim, 0, 0, STAGE_W, STAGE_H);
        else { this._drewPlain = true; this.plain(ctx); }
        yield;
    },

    // Скруглённый прямоугольник; на старых iOS (до 16) — прямой.
    box(p, x, y, w, h, r) { if (p.roundRect) p.roundRect(x, y, w, h, r); else p.rect(x, y, w, h); },

    // Картинок ещё нет (или сеть их не отдала): гладкая корка и крестик —
    // выйти из игры можно всегда.
    plain(ctx) {
        const P = PALETTE.kitchenPie, I = MinigameWindow.skinGeometry(this).inner, C = this.cross;
        ctx.fillStyle = P.gold;
        ctx.beginPath();
        ctx.rect(0, 0, STAGE_W, STAGE_H);
        this.box(ctx, I.x0 + 6, I.y0 + 6, I.x1 - I.x0 - 12, I.y1 - I.y0 - 12, 24);
        ctx.fill('evenodd');
        ctx.fillStyle = P.jam;
        ctx.beginPath(); ctx.arc(C.x, C.y, C.size / 2, 0, 7); ctx.fill();
        ctx.strokeStyle = P.raw; ctx.lineWidth = 12; ctx.lineCap = 'round';
        const a = C.size / 4;
        ctx.beginPath();
        ctx.moveTo(C.x - a, C.y - a); ctx.lineTo(C.x + a, C.y + a);
        ctx.moveTo(C.x + a, C.y - a); ctx.lineTo(C.x - a, C.y + a);
        ctx.stroke();
    }
};

if (typeof window !== 'undefined') { window.KitchenPie = KitchenPie; KitchenPie.load(); }
