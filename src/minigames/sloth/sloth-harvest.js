// ================= ЛЕНЬ: СБОР УРОЖАЯ =================
// Продолжение SlothMinigame (sloth.js): тяга, пружина отпущенного растения,
// рывок. Рисунки и устройство — garden-harvest.js.
//
// Сбор — одно движение пальцем вверх (GARDEN.work.harvest): тянешь —
// растение вытягивается за кулаком на долю пройденного (w.pull), дотянул —
// выдернуто. Тяга видна НЕПРЕРЫВНО, а не одним кадром в миг зачёта: без
// этого рывок «по кнопке» не отличался от прежнего «пропало».
Object.assign(SlothMinigame, {
    // Палец ушёл вверх на долю pull от нужного (0..1).
    harvestMove(w, pull) {
        if (w.spring) { w.spring.dead = true; w.spring = null; }
        w.pull = pull;
        this.harvestApply(w);
        // Земля поддаётся рывками: на каждой трети — щелчок в пальце и
        // крошки с краёв бугра.
        const step = Math.floor(pull * 3 + 0.001);
        if (step > (w.pullStep || 0) && step < 3) {
            const bx = GARDEN_ART.bedX(w.i), y = GARDEN_ART.SOIL_Y - 17, H = GARDEN_ART.HARVEST.heave, rx = H[0] + H[1] * pull;
            GardenDigFx.crumbs(bx - rx * 0.8, y, 3, { side: -1, up: 0.7, spread: 3 });
            GardenDigFx.crumbs(bx + rx * 0.8, y, 3, { side: 1, up: 0.7, spread: 3 });
            if (typeof Haptics !== 'undefined') Haptics.tick();
        }
        w.pullStep = step;
    },

    // Растение и корнеплод — за кулаком: подняты на liftOf(pull),
    // вытянуты и дрожат от натуги. Узлы грядки правятся напрямую: собирать
    // грядку заново на каждое движение пальца незачем.
    harvestApply(w) {
        const p = w.pull || 0, H = GARDEN_ART.HARVEST, y0 = GARDEN_ART.SOIL_Y - 18;
        const lift = GARDEN_ART.liftOf(p), rest = Math.abs(p) < 0.002;
        const pl = document.querySelector(`#gd-bed-${w.i} .gd-plant`);
        if (pl) {
            const a = (Math.random() - 0.5) * 2.6 * Math.max(0, p) * Math.max(0, p);
            if (rest) pl.removeAttribute('transform');
            else pl.setAttribute('transform', `translate(0 ${(y0 - lift).toFixed(2)}) rotate(${a.toFixed(2)}) scale(${(1 - 0.03 * p).toFixed(3)} ${(1 + H.stretch * p).toFixed(3)}) translate(0 ${-y0})`);
        }
        const rt = document.querySelector(`#gd-bed-${w.i} .gd-root`);
        if (rt) {
            if (rest) rt.removeAttribute('transform');
            else rt.setAttribute('transform', `translate(0 ${(-lift).toFixed(2)})`);
        }
    },

    // Отпустил, не дотянув: растение пружинит обратно — чуть проседает
    // ниже земли и выравнивается. Схватил снова — пружина отдаёт палец.
    harvestRelease(w) {
        const p0 = w.pull || 0;
        w.pullStep = 0;
        if (p0 < 0.02) { w.pull = 0; this.harvestApply(w); this.renderWork(); return; }
        if (w.spring) w.spring.dead = true;
        w.spring = GardenDigFx.fn(460, (q) => {
            if (this.work !== w || this.stroke) return;
            w.pull = q >= 1 ? 0 : p0 * Math.exp(-4 * q) * Math.cos(q * Math.PI * 2.6) * (1 - q);
            this.harvestApply(w);
            this.renderWork();
        });
    },

    // Дотянул: рывок. Растение в грядке прячется, вместо него — частица:
    // выдернутое с корнями в кулаке. Состояние грядки действие меняет сразу
    // (act → Backend), так что любая перерисовка после рывка уже пустая —
    // прятать нужно только узлы, нарисованные до него.
    harvestSnap(w) {
        const i = w.i, bx = GARDEN_ART.bedX(i), y0 = GARDEN_ART.SOIL_Y - 18, H = GARDEN_ART.HARVEST;
        const bed = Backend.gardenBed(i) || {};
        const key = (GARDEN.species[bed.species] || {}).fruit || null;
        const seed = bed.seed || (i + 1) * 17;
        const plant = bed.species ? PlantModel.generate(bed.species, bed.seed || 1) : null;
        const art = plant ? GARDEN_ART.plant(plant, this.growthOf(bed), 'ripe', key, seed, 'yank' + i) : '';
        ['.gd-plant', '.gd-root-wrap'].forEach(s => {
            const el = document.querySelector(`#gd-bed-${i} ${s}`);
            if (el) el.style.visibility = 'hidden';
        });

        // Земля брызжет из-под корня, клуб пыли, остаётся ямка и затягивается.
        GardenDigFx.crumbs(bx, y0 + 1, 16, { up: 1.9, spread: 14 });
        GardenDigFx.dust(bx, y0 + 2, 6, 1.4);
        GardenDigFx.fade(bx, `<g transform="translate(0 -9)">${GARDEN_ART.hole(0.38)}</g>`, 1100);
        if (typeof Haptics !== 'undefined') Haptics.impact('medium');

        const L = GardenDigFx.layer();
        if (!L) return;
        const g = GardenDigFx.make('g', {}, L);
        const fistAt = (lift) => `translate(1 ${(y0 - lift - H.grip).toFixed(1)}) rotate(-5) scale(${H.s})`;
        g.innerHTML = `<g class="gd-yank-in">${GARDEN_ART.uprooted(art, key, seed)}</g>
            <g class="gd-yank-fist" transform="translate(1 ${-H.grip}) rotate(-5) scale(${H.s})">${GARDEN_ART.fist({ dirt: 0.4 })}</g>`;
        const inner = g.firstElementChild, fist = g.lastElementChild;
        const lift0 = GARDEN_ART.liftOf(1), UP = 30, T = 780;
        let shakes = 0, poofed = false;
        const part = GardenDigFx.fn(T, (q) => {
            const t = q * T;
            let lift = lift0 + UP, rot = 0, sc = 1, op = 1, st = 1;
            if (t < 150) {
                // Вылетело: вверх с разгона, вытянутый стебель отпружинивает.
                const u = t / 150, e = 1 - Math.pow(1 - u, 3);
                lift = lift0 + UP * e;
                st = 1 + H.stretch * Math.cos(u * Math.PI * 1.5) * (1 - u);
            } else if (t < 560) {
                // Кулак трясёт его — с корней сыплется земля.
                const u = (t - 150) / 410;
                rot = 9 * (1 - u) * Math.sin(u * Math.PI * 6);
                lift = lift0 + UP + 1.6 * Math.sin(u * Math.PI * 6);
                const n = Math.floor(u * 6);
                if (n > shakes) {
                    shakes = n;
                    this.harvestCrumbs(bx + (n % 2 ? 6 : -6), y0 - lift + 10, 3, y0);
                    if (n % 2 && typeof Haptics !== 'undefined') Haptics.tick();
                }
            } else {
                // Лопнуло искрами — на его месте всплывает добыча (act).
                const u = (t - 560) / (T - 560);
                if (!poofed) {
                    poofed = true;
                    fist.setAttribute('visibility', 'hidden');
                    GardenDigFx.exit(bx, `<g transform="${fistAt(lift)}">${GARDEN_ART.fist({ dirt: 0.4 })}</g>`);
                    const cy = y0 - lift - 22;
                    for (let j = 0; j < 10; j++) {
                        const a = j / 10 * Math.PI * 2;
                        GardenDigFx.spark(bx, cy, bx + Math.cos(a) * (18 + Math.random() * 14), cy + Math.sin(a) * (14 + Math.random() * 12), j * 18);
                    }
                    if (typeof Haptics !== 'undefined') Haptics.impact('light');
                }
                sc = 1 - 0.85 * u * u;
                op = 1 - u * u;
            }
            g.setAttribute('transform', `translate(${bx} ${(y0 - lift).toFixed(2)}) translate(0 ${-H.grip}) rotate(${rot.toFixed(2)}) scale(${sc.toFixed(3)}) translate(0 ${H.grip})`);
            inner.setAttribute('transform', st === 1 ? '' : `scale(1 ${st.toFixed(3)})`);
            g.setAttribute('opacity', op.toFixed(2));
            if (q >= 1 && g.parentNode) g.parentNode.removeChild(g);
        });
        part.el = g;      // GardenDigFx.clear уберёт и его
    },

    // Земля с корней: падает до самой грядки (ground), а не на пару единиц
    // ниже, как крошки из-под инструмента.
    harvestCrumbs(x, y, n, ground) {
        const L = GardenDigFx.layer();
        if (!L) return;
        const k = gdPal(), now = performance.now(), ink = gdMix(gdInk(), k.soil[700], 0.4);
        for (let j = 0; j < n; j++) {
            const el = GardenDigFx.make('circle', { r: (1 + Math.random() * 1.3).toFixed(1), fill: j % 2 ? k.soil[300] : k.soil[500], stroke: ink, 'stroke-width': '0.6' }, L);
            GardenDigFx.parts.push({ el, kind: 'crumb', t0: now, life: 520 + Math.random() * 160,
                x0: x + (Math.random() - 0.5) * 8, y0: y, vx: (Math.random() - 0.5) * 0.06, vy: 0.01, g: 0.0012,
                ground: ground + Math.random() * 6 });
        }
        GardenDigFx.loop();
    }
});
