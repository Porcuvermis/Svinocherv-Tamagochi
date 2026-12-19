// ================= САД: СВИНОЧЕРВЬ В ГАМАКЕ =================
// Продолжение GardenBackdrop. Хозяин сада лежит в гамаке первой грядки —
// лень во плоти. Печётся в ближний фон вместе с гамаком (garden-backdrop-near.js).
//
// ---------- ПОЧЕМУ СНИМОК МОДЕЛИ, А НЕ СВОЙ РИСУНОК ----------
// Первая версия была отдельным рисунком «по приметам»: голова-свинья,
// кольца, хвост-конус. Игрок: «слабо похож на нашего персонажа, и части
// тела оторваны» — кольца лежали отдельными шарами, шея висела между
// головой и телом. Похожесть рисунком по описанию не добыть: у персонажа
// своя голова (череп, уши, веки, морщины), единый силуэт тела, просвет
// органов — всё это уже нарисовано рендерером (worm-*.js).
//
// Поэтому в гамаке лежит САМ персонаж: модель монтируется в невидимый
// контейнер в позе «лёжа» (та, что у чревоугодия: тело прямой линией за
// головой), без наряда и отметин (игрок просил так), с сонными веками и
// поднятым хвостом.
// После первого кадра его SVG снимается строкой и уходит в печь вместе с
// гамаком, контейнер разбирается. Живым он в саду не остаётся: семьсот
// узлов в фоне, который и так картинка, — только трата кадров.
Object.assign(GardenBackdrop, {
    // Тело повторяет провис гамака (∪): голова поднята на подушке, тело
    // уходит вниз к середине (наклон снимка rot), хвост поднят к правому
    // краю (tailBendAngle). Хвост, опущенный вниз, давал горб ∩ поперёк
    // провиса — игрок: «выгнут в другую сторону».
    HAMMOCK_POSE: { eyelidLevel: 0.6, headTilt: -14, tailBendAngle: 45 },
    // Ширина снимка в единицах гамака, левый нижний угол и наклон.
    HAMMOCK_WORM: { w: 76, x: -52, y: -52, rot: 13 },

    _wormSnap: null,

    // Обещание { box, inner } или null (нет рендерера / не дождались кадра).
    wormSnap() {
        if (this._wormSnap) return this._wormSnap;
        if (typeof WormRenderer === 'undefined' || typeof WormModelAPI === 'undefined') return Promise.resolve(null);
        this._wormSnap = new Promise((done) => {
            let host = null, h = null;
            const finish = (res) => {
                try { if (h) h.destroy(); } catch (e) { /* пусть фон испечётся и без червя */ }
                if (host) host.remove();
                done(res);
            };
            try {
                // Невидимый, но «видимый» для рендерера: при display:none или
                // visibility:hidden он не считает кадр (worm-frames.js).
                host = document.createElement('div');
                host.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:200px;opacity:0;pointer-events:none;z-index:-1';
                document.body.appendChild(host);
                const m = WormModelAPI.loadWormModel();
                m.cosmetics = {}; m.scars = [];
                h = WormRenderer.mount(host, m, {
                    context: 'hammock', room: false, wander: false, blink: false,
                    idleWave: false, pose: 'lying', flip: true, anchorX: 0.5, anchorY: 0.5
                });
                h.setLivePose(this.HAMMOCK_POSE);
            } catch (e) { finish(null); return; }
            // Кадр считается на requestAnimationFrame. Два кадра — поза и
            // веки встали; таймер — страховка, если кадров нет (вкладка в фоне).
            let left = 3;
            const grab = () => {
                try {
                    const svg = host.querySelector('svg'), ch = svg && svg.querySelector('.worm-char-layer');
                    if (!ch) return finish(null);
                    const shadow = svg.querySelector('.worm-floor-shadow');
                    if (shadow) shadow.remove();
                    const sr = svg.getBoundingClientRect(), br = ch.getBoundingClientRect();
                    if (!br.width) return finish(null);
                    const box = [br.x - sr.x - 2, br.y - sr.y - 2, br.width + 4, br.height + 4];
                    const inner = new XMLSerializer().serializeToString(svg)
                        .replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
                    finish({ box, inner });
                } catch (e) { finish(null); }
            };
            const tick = () => { if (--left <= 0) grab(); else requestAnimationFrame(tick); };
            requestAnimationFrame(tick);
            setTimeout(() => { if (left > 0) { left = 0; grab(); } }, 700);
        });
        return this._wormSnap;
    },

    // Разметка червя для гамака из готового снимка (или пусто).
    wormInHammock(snap) {
        if (!snap) return '';
        const P = this.HAMMOCK_WORM, [bx, by, bw, bh] = snap.box, h = P.w * bh / bw;
        return `<g transform="rotate(${P.rot} ${P.x} ${P.y})"><svg x="${P.x}" y="${(P.y - h).toFixed(2)}" width="${P.w}" height="${h.toFixed(2)}"
            viewBox="${bx.toFixed(2)} ${by.toFixed(2)} ${bw.toFixed(2)} ${bh.toFixed(2)}" overflow="visible">${snap.inner}</svg></g>`;
    }
});
