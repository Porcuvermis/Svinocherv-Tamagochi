// ЛЕНЬ: ТАКТЫ РАБОТ — ПРИКОП, ПРОПОЛКА, УДОБРЕНИЕ
// Продолжение SlothMinigame (sloth-work.js): свойства добавляются на тот же
// объект, `this` в методах — он же. Подключается сразу после sloth-work.js.
Object.assign(SlothMinigame, {

    // Прикапывание на ходу: подъём и наклон перчатки сглажены по движению
    // (скачок в миг зачёта — рывок позы), с кома на ходу сыплются крошки.
    // Пустая перчатка, идущая вправо, поднята над землёй — возвращается за
    // следующим комом; влево она всегда вдавлена в землю.
    sowMove(w, d, dir) {
        const tl = (w.loaded || dir < 0) ? 0 : 1, tn = dir < 0 ? 16 : -8;
        w.lift = (w.lift || 0) + (tl - (w.lift || 0)) * 0.22;
        w.lean = (w.lean == null ? 14 : w.lean) + (tn - (w.lean == null ? 14 : w.lean)) * 0.2;
        if (w.loaded && dir < 0) {
            w.trk = (w.trk || 0) + Math.abs(d);
            if (w.trk > 9) {
                w.trk = 0;
                const p = GARDEN_ART.sowPose(w);
                GardenDigFx.crumbs(GARDEN_ART.bedX(w.i) + p.x - 3, p.yS - 3, 1, { side: 1, up: 0.4, spread: 6 });
            }
        }
    },

    // Такт прикапывания. Вправо дошёл — перчатка у кучи, забирает верхний
    // ком (куча убывает). Влево дошёл — ком сброшен в яму: крошки, пыль,
    // хлопок перчаткой, отдача. Пустой ход влево — просто прихлопнуть.
    sowBeat(w, dir) {
        const bx = GARDEN_ART.bedX(w.i), T = Math.max(1, w.need / 2), H = GARDEN_ART.HEAP.length;
        const haptic = typeof Haptics !== 'undefined';
        if (dir > 0) {
            if (w.loaded || w.scoops >= T) return;
            const left = Math.round(H * (1 - w.scoops / T));
            const s = GARDEN_ART.heapSlot(Math.max(0, left - 1));
            w.scoops++;
            w.loaded = true;
            GardenDigFx.crumbs(bx + s.x, s.y, 5, { side: -1, up: 0.8, spread: 8 });
            if (haptic) Haptics.tick();
            return;
        }
        const y = GARDEN_ART.SOIL_Y + GARDEN_ART.HOLE_Y, L = this.workLayers();
        if (w.loaded) {
            w.loaded = false;
            w.dumps++;
            GardenDigFx.crumbs(bx - 6, y, 10, { up: 1.1, spread: 16 });
            GardenDigFx.dust(bx - 4, y, 3, 1.1);
            if (haptic) Haptics.impact('light');
        } else {
            GardenDigFx.dust(bx - 2, y, 2, 0.8);
            if (haptic) Haptics.tick();
        }
        GardenDigFx.press(L && L.act);
    },

    // ---------- ПРОПОЛКА ----------
    // Куда ехать граблям: к сорняку, который выдерут следующим, но не за
    // край грядки — черенок не должен уходить в доску.
    rakeTarget(spots, ripped) {
        const s = spots[5 - Math.min(5, ripped)], lim = GARDEN_ART.BED_W / 2 - 34;
        return Math.max(-lim, Math.min(lim, s ? s.x : 0));
    },

    // Грабли на ходу. На себя (вниз) — зубья в земле, за ними тянется
    // борозда, из-под зубьев сыплются крошки. От себя (вверх) — подняты и
    // едут по ширине к следующему сорняку; наклон — от этого сдвига (грабли
    // тащат вбок, черенок отстаёт). Всё сглажено по движению: скачок позы
    // в миг зачёта — то, от чего уже лечили лопату.
    rakeMove(w, d, dir) {
        const pull = dir > 0;
        w.lift += ((pull ? 0 : 1) - w.lift) * 0.25;
        const ox = w.rx;
        if (!pull) w.rx += (w.tx - w.rx) * 0.14;
        w.lean += (Math.max(-9, Math.min(9, (w.rx - ox) * 2.5)) - w.lean) * 0.3;
        const p = GARDEN_ART.rakePose(w);
        if (pull && w.lift < 0.5) {
            if (!w.trail) w.trail = { x: w.rx, y0: p.yS, s0: p.s, y1: p.yS, s1: p.s };
            w.trail.y1 = p.yS; w.trail.s1 = p.s;
            w.trk += Math.abs(d);
            if (w.trk > 10) {
                w.trk = 0;
                const tx = GARDEN_ART.RAKE.tines[Math.floor(Math.random() * GARDEN_ART.RAKE.tines.length)];
                GardenDigFx.crumbs(GARDEN_ART.bedX(w.i) + p.x + tx * p.s, p.yS + 0.5, 1, { up: 0.5, spread: 2 });
            }
        } else if (w.trail) {
            // Борозда остаётся на грядке, даже если протяжку не засчитали:
            // зубья по земле прошли — след есть.
            if (w.trail.y1 - w.trail.y0 > 3) w.marks.push(w.trail);
            if (w.marks.length > 16) w.marks.shift();
            w.trail = null;
        }
    },

    // Такт прополки. На себя дотянул — рывок: сорняк (или два, если
    // протяжек меньше, чем сорняков) выдран — из его места брызжет земля,
    // сам он летит на зубья и висит там с корнями; если выдирать нечего —
    // просто прочесал землю. От себя дотянул — грабли подняты, висящее на
    // зубьях летит дугой в кучу выполотого.
    rakeBeat(w, dir) {
        const bx = GARDEN_ART.bedX(w.i), T = 6, P = Math.max(1, w.need / 2);
        const haptic = typeof Haptics !== 'undefined', A = GARDEN_ART.RAKE;
        const pose = GARDEN_ART.rakePose(w), L = this.workLayers();
        if (dir > 0) {
            w.pulls++;
            const target = Math.min(T, Math.round(T * w.pulls / P));
            if (target > w.ripped) {
                for (let j = w.ripped; j < target; j++) {
                    const idx = T - 1 - j, s = w.spots[idx];
                    const snag = GARDEN_ART.rakePoint(pose, -4 + (w.caught.length % 2) * 8, A.snag);
                    GardenDigFx.crumbs(bx + s.x, s.y, 10, { up: 1.3, spread: 9 });
                    GardenDigFx.dust(bx + s.x, s.y, 3, 0.9);
                    GardenDigFx.fly(bx, s, snag, `<g transform="scale(0.62)">${GARDEN_ART.weedTorn(w.wseed, idx, s)}</g>`, () => {
                        if (w.caught.indexOf(idx) < 0) w.caught.push(idx);
                        if (this.work === w) this.renderWork();
                    }, { arc: 12, life: 170, spin: 0 });
                }
                w.ripped = target;
                w.tx = this.rakeTarget(w.spots, w.ripped);
                if (haptic) Haptics.impact('light');
            } else {
                GardenDigFx.crumbs(bx + pose.x, pose.yS, 6, { up: 0.8, spread: 30 * pose.s });
                if (haptic) Haptics.tick();
            }
            GardenDigFx.press(L && L.act);
            return;
        }
        if (dir < 0 && w.caught.length) {
            const left = w.caught.slice();
            w.caught = [];
            left.forEach((idx, j) => {
                const from = GARDEN_ART.rakePoint(pose, -4 + j * 8, A.snag);
                GardenDigFx.fly(bx, from, GARDEN_ART.weedPileSlot(w.flung + j),
                    `<g transform="scale(0.62)">${GARDEN_ART.weedTorn(w.wseed, idx, w.spots[idx])}</g>`, () => {
                        w.flung++;
                        if (haptic) Haptics.tick();
                        if (this.work === w || (this.parked || {})[w.i] === w) this.render();
                    }, { arc: 34, life: 340 });
            });
            this.renderWork();
        }
    },

    // ---------- УДОБРЕНИЕ ----------
    // На ходу: перчатка наклоняется против движения (пальцы волочатся),
    // мазок тянется туда, куда она дотянулась, с пальцев летят бурые капли.
    fertMove(w, d, dir) {
        w.lean += ((dir > 0 ? 12 : -12) - w.lean) * 0.25;
        if (!w.dropped) return;
        const x = GARDEN_ART.fertX(w);
        w.smL = Math.min(w.smL, x);
        w.smR = Math.max(w.smR, x);
        w.trk += Math.abs(d);
        if (w.trk > 12) {
            w.trk = 0;
            const k = gdPal();
            GardenDigFx.crumbs(GARDEN_ART.bedX(w.i) + x, GARDEN_ART.SOIL_Y + GARDEN_ART.DUNG.yS, 1,
                { up: 0.5, spread: 6, side: -dir, colors: [k.dung[300], k.dung[500], k.dung[700]] });
        }
    },

    // Шлепок: брызги из-под пальцев, зелёные искорки поднимаются из мазка в
    // растение, растение подпрыгивает — его кормят.
    fertBeat(w) {
        if (!w.dropped) return;
        const k = gdPal(), bx = GARDEN_ART.bedX(w.i), x = GARDEN_ART.fertX(w), y = GARDEN_ART.SOIL_Y + GARDEN_ART.DUNG.yS;
        GardenDigFx.crumbs(bx + x, y, 6, { up: 0.9, spread: 10, colors: [k.dung[300], k.dung[500], k.dung[700]] });
        for (let j = 0; j < 3; j++) {
            GardenDigFx.spark(bx + x + (Math.random() - 0.5) * 16, y - 1, bx + (Math.random() - 0.5) * 10, GARDEN_ART.SOIL_Y - 30 - Math.random() * 26, j * 70);
        }
        GardenDigFx.bounce(`#gd-bed-${w.i} .gd-plant`, GARDEN_ART.SOIL_Y - 18, 0.05);
        if (typeof Haptics !== 'undefined') Haptics.tick();
    },
});
