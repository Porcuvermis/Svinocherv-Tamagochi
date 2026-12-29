// ================= ГНЕВ: РАМКА ОКНА — МЯСО И КРОВЬ =================
// Шкурка окна (MinigameWindow.attach, опция skin; CLAUDE.md, инвариант 8;
// docs/plan/37-wrath-polish.md, шаг 4). Материал выбрал игрок: «кровь, кишки,
// распидорасило». Экран затягивает мясом, мясо вздувается и рвётся, а рамка —
// то, что осталось на краях. Крестик — два обломка кости, стянутых жилой.
//
// Вид испечён заранее (tools/gore-bake/run.js → gore/*.webp): рельеф, плёнка
// крови и тени считаются десятки секунд. Здесь — геометрия и вывод рамки,
// переход — wrath-gore-veil.js.
const WrathGore = {
    // Верх = низ, как у камер и пирога. Та же геометрия — в пекаре
    // (tools/gore-bake/base.js): поменял здесь — поменяй там и перепеки.
    rim: { side: 22, top: 67 },
    cross: { x: 343, y: 44, size: 56 },
    DIR: 'src/minigames/wrath/gore/',

    get bg() { return PALETTE.wrathGore.bg; },
    // Сами куски заходят на сцену до 25 единиц (предел игрока), мягкая тень под
    // ними — до 37: по ней и режутся полосы рамки, иначе виден её срез.
    reach() { return 38; },

    // ---------- картинки грузятся сразу при подключении файла ----------
    // done — пришли или не придут; не пришли — следующий вход попросит снова.
    imgs: null,
    load() {
        if (this.imgs && !this.imgs.failed) return this.imgs;
        const M = this.imgs = { ready: false, failed: false }, names = ['rim', 'bed', 'strands', 'skin', 'skin-tear', 'skin-grow'];
        M.done = Promise.all(names.map(n => PicLoad.img(this.DIR + n + (/-/.test(n) ? '.png' : '.webp')).then((im) => { M[n] = im; }))).then(() => {
            M.ready = true;
            // Рамку уже нарисовали без картинок — перерисовать.
            const el = document.getElementById('wrath-game'), w = el && el._mgWindow;
            if (w && this._drewPlain) { this._drewPlain = false; w._rimScale = null; w.ensureSkin(); }
        }).catch((e) => { M.failed = true; console.warn('[Гнев] картинки рамки не загрузились', e); });
        return M;
    },

    veilLoad() { return this.load().done; },

    *drawGen(ctx) {
        const M = this.load();
        if (M.ready) ctx.drawImage(M.rim, 0, 0, STAGE_W, STAGE_H);
        else { this._drewPlain = true; this.plain(ctx); }
        yield;
    },

    // Картинок нет: гладкое мясо и крестик — выйти из игры можно всегда.
    plain(ctx) {
        const P = PALETTE.wrathGore, I = MinigameWindow.skinGeometry(this).inner, C = this.cross;
        ctx.fillStyle = P.torn.wet;
        ctx.beginPath();
        ctx.rect(0, 0, STAGE_W, STAGE_H);
        ctx.rect(I.x0 + 4, I.y0 + 4, I.x1 - I.x0 - 8, I.y1 - I.y0 - 8);
        ctx.fill('evenodd');
        ctx.strokeStyle = P.bake.bA; ctx.lineWidth = 11; ctx.lineCap = 'round';
        const a = C.size / 3;
        ctx.beginPath();
        ctx.moveTo(C.x - a, C.y - a); ctx.lineTo(C.x + a, C.y + a);
        ctx.moveTo(C.x + a, C.y - a); ctx.lineTo(C.x - a, C.y + a);
        ctx.stroke();
    }
};

if (typeof window !== 'undefined') { window.WrathGore = WrathGore; WrathGore.load(); }
