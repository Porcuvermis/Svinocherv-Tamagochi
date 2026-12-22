// ================= ЛЕНЬ: РАСЧИСТКА ЗАВАЛА =================
// Продолжение SlothMinigame (sloth.js): перчатка расшатывает текущий
// предмет и вышвыривает его. Рисунки и поза — garden-clear.js.
//
// Движение пальцем вбок (GARDEN.work.clear). Предметы уходят по счёту
// засчитанных движений: due = ⌊семь · сделано / нужно⌋ — тем же правилом
// грядка решает, сколько их ещё лежит (garden-art-bed.js), и две записи
// одного и того же не разъезжаются. Засчитанное движение, на котором
// предмет ещё не уходит, — качок: предмет сильнее вывернут из земли.
Object.assign(SlothMinigame, {
    clearInit(w) {
        const bed = Backend.gardenBed(w.i) || {};
        const items = GARDEN_ART.rubbleItems(bed.seed || (w.i + 1) * 17, 7);
        const it = items.find(x => x.i === items.length - 1);
        Object.assign(w, { items, cur: items.length - 1, removed: 0, loose: 0, gx: it ? it.x : 0, hop: 0, phase: 0.5 });
    },

    // dir — в какую сторону было засчитанное движение (1 — вправо).
    clearBeat(w, dir) {
        const total = w.items.length, due = Math.min(total, Math.floor(total * w.done / w.need));
        const pose = GARDEN_ART.clearPose(w);
        const it = pose.it, bx = GARDEN_ART.bedX(w.i);
        if (!it) return;
        if (due > w.removed) {
            this.clearFling(w, pose, dir || 1);
            w.removed = due;
            w.cur = total - 1 - due;
            w.loose = 0;
            w.phase = 0.5;
            const next = w.items.find(x => x.i === w.cur);
            this.clearTravel(w, next ? next.x : w.gx);
            return;
        }
        // Качок: предмет отрывается от земли, из-под него крошки на ту
        // сторону, куда его повело, лёгкий клуб пыли.
        w.loose++;
        const side = dir || 1;
        GardenDigFx.crumbs(bx + it.x - side * pose.m.w * 0.7, it.y, 5, { side: -side, up: 0.9, spread: 6 });
        GardenDigFx.dust(bx + it.x, it.y, 2, 0.8);
        if (it.kind === 'straw' || it.kind === 'branch') {
            const k = gdPal();
            GardenDigFx.crumbs(bx + it.x, it.y - pose.m.top, 3, { side, up: 0.5, spread: 8, colors: [k.field.straw, k.field.wheat, k.bark[300]] });
        }
        if (typeof Haptics !== 'undefined') Haptics.impact('light');
    },

    // Вышвырнуть: предмет срывается с разгона в сторону пальца, крутится и
    // улетает за край экрана; на его месте вмятина, брызги земли, пыль.
    clearFling(w, pose, dir) {
        const it = pose.it, bx = GARDEN_ART.bedX(w.i);
        GardenDigFx.crumbs(bx + it.x, it.y, 12, { side: dir, up: 1.5, spread: pose.m.w });
        GardenDigFx.dust(bx + it.x, it.y, 4, 1.1);
        GardenDigFx.fade(bx, GARDEN_ART.junkImprint(it), 1300);
        if (typeof Haptics !== 'undefined') Haptics.impact('medium');
        const L = GardenDigFx.layer();
        if (!L) return;
        const g = GardenDigFx.make('g', {}, L);
        g.innerHTML = GARDEN_ART.junk(it);
        const x0 = bx + pose.x, y0 = pose.y, x1 = bx + dir * (165 + Math.random() * 25), y1 = y0 - 40 - Math.random() * 20;
        const arc = 34 + Math.random() * 16, spin = dir * (420 + Math.random() * 240);
        const part = GardenDigFx.fn(520, (q) => {
            // Разгон: сначала резко, потом по дуге — бросок, а не плавный
            // переезд.
            const e = 1 - Math.pow(1 - q, 1.6);
            const x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - arc * 4 * e * (1 - e);
            g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(pose.rot + spin * e).toFixed(0)}) scale(${(1 + 0.18 * e).toFixed(3)})`);
            if (q >= 1 && g.parentNode) g.parentNode.removeChild(g);
        });
        part.el = g;
    },

    // Перчатка перескакивает к следующему предмету: подпрыгивает и едет.
    clearTravel(w, toX) {
        const from = w.gx == null ? toX : w.gx;
        if (w.travel) w.travel.dead = true;
        w.travel = GardenDigFx.fn(260, (q) => {
            const e = q * q * (3 - 2 * q);
            w.gx = from + (toX - from) * e;
            w.hop = Math.sin(Math.PI * q);
            if (q >= 1) { w.hop = 0; w.travel = null; }
            if (this.work === w || (this.parked || {})[w.i] === w) { this.renderWork(); if (this.work !== w) this.renderParked(); }
        });
    },

    // Расчищено: перчатка отряхивается — уходит вверх, — над грядкой пыль.
    clearFinish(w) {
        const bx = GARDEN_ART.bedX(w.i), pose = GARDEN_ART.clearPose(Object.assign({}, w, { hop: 0 }));
        if (w.travel) { w.travel.dead = true; w.travel = null; }
        GardenDigFx.exit(bx, GARDEN_ART.gloveAt(pose, 0.8));
        [-56, -18, 22, 60].forEach((x, j) => setTimeout(() => GardenDigFx.dust(bx + x, GARDEN_ART.SOIL_Y - 12 + (j % 2) * 4, 3, 1.3), j * 60));
    }
});
