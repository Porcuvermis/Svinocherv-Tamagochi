// ================= ЛЕНЬ: ПОЛИВ =================
// Продолжение SlothMinigame (sloth.js): лейка над грядкой, душ, брызги,
// мокрое пятно, уход лейки. Вынесен из sloth-work.js, когда тот перерос
// 50 KB. Рисунок лейки, её устройство и брызги — garden-can.js.
//
// Полив — не мгновенное «сработало», а работа: лейка встаёт над грядкой и
// льёт, пока палец ДЕРЖАТ. Ровно как налив на кухне, и той же струёй
// (src/core/liquid-stream.js) — второй физики жидкости в игре быть не
// должно. Отпустил — лейка выпрямилась, с розы капает, налитое сохранилось;
// нажал снова — льёт дальше. Нажатие мимо грядки — полив отменён.
//
// Из этого следует главное для баланса: время полива — единственное
// ускорение в саду, которое игрок ВИДИТ. Часы роста он не ждёт, он уходит;
// а секунды с пальцем на экране стоят прямо сейчас. Поэтому ранние ступени
// лейки сокращают именно их (GARDEN.CAN_TIERS).
Object.assign(SlothMinigame, {
    pourHold(on) {
        const w = this.work;
        if (!w || w.action !== 'water') return;
        w.holding = !!on;
        if (on) this.startPour();
    },

    // Сколько шариков всех трёх струй ещё летит.
    streamLive() {
        return (this.streams || []).reduce((n, st) => n + st.live, 0);
    },

    canInit(w) {
        if (w.tilt != null) return;
        // Лейка входит, качнувшись: появляется чуть запрокинутой и
        // выпрямляется на пружине — её подхватила рука, а не вставили кадром.
        Object.assign(w, { tilt: 24, tiltV: 0, ph: 0, enter: 0, pouring: false, onAt: 0, offAt: -1e9,
                           drip: 0, dripAcc: 0, sprayAcc: 0, splashAcc: 0, ringAcc: 0, hapAt: 0 });
    },

    // Хват лейки на экране. Считается из ПОЛНОГО наклона: рука держит лейку
    // на месте, а та поворачивается вокруг ручки. Место выбрано так, чтобы
    // при наклоне роза висела над землёй на CAN.lift, чуть правее цели
    // (CAN.lead): все три струи тогда падают влево, веером, не перекрещиваясь.
    // ph — фаза «вожу лейкой туда-сюда»: хват ездит вместе с целью.
    canGrip(i, ph) {
        const C = GARDEN_ART.CAN, a = C.tilt * Math.PI / 180;
        const T = this.toStagePoint(GARDEN_ART.bedX(i) + C.sweep * Math.sin(ph), GARDEN_ART.SOIL_Y - 10);
        const rx = (C.rose.x * Math.cos(a) - C.rose.y * Math.sin(a)) * C.s;
        const ry = (C.rose.x * Math.sin(a) + C.rose.y * Math.cos(a)) * C.s;
        return { x: T.x + C.lead - rx, y: T.y - C.lift - ry, T };
    },

    // Что рисовать сейчас: хват, наклон, прозрачность, вода в лейке.
    canState(w) {
        this.canInit(w);
        const g = this.canGrip(w.i, w.ph), now = performance.now();
        const e = 1 - Math.pow(1 - w.enter, 3);
        let tilt = w.tilt, y = g.y - 40 * (1 - e);
        if (w.pouring) tilt += 3 * Math.cos(w.ph);            // рука покачивает, водя
        else { tilt += 1.2 * Math.sin(now / 520); y += 1.4 * Math.sin(now / 380); }  // в покое — живая
        return { x: g.x, y, tilt, op: 1, water: 1 - Math.min(1, w.done / w.need), T: g.T };
    },

    // Роза в координатах экрана: центр и куда смотрит (единичный вектор).
    // Из устройства лейки (CAN.rose), повёрнутого и увеличенного так же,
    // как сама лейка: точка, подобранная на глаз, совпала бы с розой ровно
    // при одном угле, а угол всё время меняется.
    roseAt(st) {
        const C = GARDEN_ART.CAN, a = st.tilt * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
        return {
            x: st.x + (C.rose.x * cos - C.rose.y * sin) * C.s,
            y: st.y + (C.rose.x * sin + C.rose.y * cos) * C.s,
            dx: C.rose.ax * cos - C.rose.ay * sin,
            dy: C.rose.ax * sin + C.rose.ay * cos
        };
    },

    // Лейка над грядкой — и пока льёт, и пока уходит (canOut). Рисунок
    // перестраивается, только когда заметно убыла вода в окошке: каждый кадр
    // заново собирать лейку — работа впустую.
    renderCan() {
        const layer = document.getElementById('gd-fg-can');
        if (!layer) return;
        const w = this.work, live = w && w.action === 'water';
        if (!live && !this.canOut) { if (layer.firstChild) layer.innerHTML = ''; return; }
        const st = live ? this.canState(w) : this.canOut;
        let node = layer.firstElementChild;
        if (!node) {
            layer.innerHTML = '<g class="gd-can-ready"><g class="gd-can-in"></g></g>';
            node = layer.firstElementChild;
        }
        const lvl = String(Math.round(st.water * 20) / 20);
        if (node.dataset.lvl !== lvl) {
            node.firstElementChild.innerHTML = GARDEN_ART.canArt({ water: +lvl });
            node.dataset.lvl = lvl;
        }
        node.setAttribute('transform', `translate(${st.x.toFixed(1)} ${st.y.toFixed(1)}) rotate(${st.tilt.toFixed(1)}) scale(${GARDEN_ART.CAN.s})`);
        node.setAttribute('opacity', st.op.toFixed(2));
    },

    startPour() {
        if (this.pourRaf) return;
        let last = performance.now();
        const step = (now) => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            const live = this.pourTick(dt);
            // Цикл живёт, пока лейка над грядкой или уходит, пока летит вода
            // и брызги: струя не может пропасть в воздухе посреди падения.
            if ((this.work && this.work.action === 'water') || live > 0) {
                this.pourRaf = requestAnimationFrame(step);
            } else {
                this.pourRaf = 0;
                (this.streams || []).forEach(st => LiquidStream.clear(st));
                CanSpray.clear();
            }
        };
        this.pourRaf = requestAnimationFrame(step);
    },

    pourTick(dt) {
        const now = performance.now(), C = GARDEN_ART.CAN, w = this.work;
        let live = this.canOutTick(dt);
        if (!w || w.action !== 'water') {
            this.renderCan();
            (this.streams || []).forEach(st => { live += LiquidStream.tick(st, dt, null, null); });
            return live + CanSpray.tick(dt);
        }
        this.canInit(w);
        // Наклон — пружина, а не догонялка: лейка чуть перелетает и
        // качается, как настоящая в руке. Прежняя плавная догонялка
        // читалась картинкой, которую поворачивают.
        const target = w.holding ? C.tilt : 0;
        w.tiltV += (170 * (target - w.tilt) - 15 * w.tiltV) * dt;
        w.tilt += w.tiltV * dt;
        w.enter = Math.min(1, w.enter + dt / 0.32);

        // Вода идёт, только когда лейка уже наклонена: из стоящей не льёт.
        const pouring = w.holding && Math.abs(w.tilt) > Math.abs(C.tilt) * 0.9 && !this.locked;
        if (pouring && !w.pouring) w.onAt = now;
        if (!pouring && w.pouring) { w.offAt = now; w.drip = 0.7; }
        w.pouring = pouring;
        if (pouring) {
            w.done += dt * 1000;
            w.ph += dt * Math.PI * 2 * C.sweepHz;
        }
        const st = this.canState(w);
        this.renderCan();

        // Душ: три струи из розы веером. Выходят из трёх точек поперёк розы,
        // верхняя падает дальше всех — так они не перекрещиваются. Цель
        // каждой чуть гуляет: струя «живая», а не натянутая нить.
        const R = this.roseAt(st), T = st.T, nx = -R.dy, ny = R.dx;
        this.streams.forEach((stm, j) => {
            const o = j - 1, off = o * C.rose.r * C.s * 0.8;
            live += LiquidStream.tick(stm, dt,
                pouring ? { x: R.x + nx * off, y: R.y + ny * off, dx: R.dx, dy: R.dy } : null,
                pouring ? { x: T.x - o * C.spread + 2.2 * Math.sin(now / 110 + j * 2.1), y: T.y + (o ? -1 : 2) } : null);
        });

        // Вода долетает до земли не сразу: брызги у земли, круги и отдача
        // идут, пока ДОЛЕТАЕТ, а не пока льётся (дальше на время падения).
        const FALL = 280;
        const impact = (pouring && now - w.onAt > FALL) || (!pouring && now - w.offAt < FALL && w.offAt - w.onAt > FALL);
        const rnd = Math.random;
        if (pouring) {
            // Мелкие брызги у самой розы — душ, а не шланг.
            for (w.sprayAcc += dt * 34; w.sprayAcc >= 1; w.sprayAcc--) {
                CanSpray.drop(R.x + (rnd() - 0.5) * 6, R.y + (rnd() - 0.5) * 6,
                    R.dx * 90 + (rnd() - 0.5) * 70, R.dy * 90 + (rnd() - 0.5) * 50 - 30,
                    0.8 + rnd() * 0.7, T.y - 3 + rnd() * 8, rnd() < 0.15);
            }
        }
        if (impact) {
            // Где бьёт вода — отскакивают капли и расходятся круги.
            for (w.splashAcc += dt * 42; w.splashAcc >= 1; w.splashAcc--) {
                const tx = T.x - (Math.floor(rnd() * 3) - 1) * C.spread;
                CanSpray.drop(tx + (rnd() - 0.5) * 5, T.y - 1, (rnd() - 0.5) * 130, -(70 + rnd() * 120),
                    1 + rnd() * 0.9, T.y - 1 + rnd() * 5, rnd() < 0.25);
            }
            for (w.ringAcc += dt * 7; w.ringAcc >= 1; w.ringAcc--) {
                CanSpray.ring(T.x + (rnd() - 0.5) * (C.spread * 2 + 8), T.y + rnd() * 3, 0.7 + rnd() * 0.5);
            }
            // Мелкая дробь в пальце — «дождь», не удар.
            if (now - w.hapAt > 210 && typeof Haptics !== 'undefined') { Haptics.tick(); w.hapAt = now; }
        } else {
            w.splashAcc = 0;
            w.ringAcc = 0;
        }
        // Отпустил — с розы ещё капает, всё реже.
        if (!pouring && w.drip > 0) {
            w.drip -= dt;
            w.dripAcc += dt;
            if (w.dripAcc > 0.07 + (0.7 - w.drip) * 0.35) {
                w.dripAcc = 0;
                CanSpray.drop(R.x + (rnd() - 0.5) * 3, R.y + 1, R.dx * 15, 20, 1.5 + rnd() * 0.6, T.y + rnd() * 3, true);
            }
        }

        // Мокрое пятно растёт вместе с налитым: это и есть шкала полива —
        // без цифр и подписи. Лежит в грядке (под бугорком), а бугорок сам
        // темнеет и блестит поверх.
        this.wetBed(w.i, Math.min(1, w.done / w.need));
        live += CanSpray.tick(dt);

        if (w.done >= w.need) {
            // Долил. Лейка выпрямляется и уходит (canOut), управление
            // отбирается на время действия — как сосуд на кухне встаёт на
            // место, когда кастрюля полна.
            this.canOut = { gx: st.x, gy: st.y, x: st.x, y: st.y, tilt: st.tilt, tiltV: w.tiltV, op: 1, water: 0,
                            t: 0, drip: 0.6, dripAcc: 0, T };
            this.work = null;
            this.renderWork();
            this.act(w.i, 'water');
            this.waterFinale(w.i);
            live++;
        }
        return live;
    },

    // Лейка уходит: выпрямляется на пружине (чуть перелетает), с розы
    // падают последние капли, потом поднимается и тает.
    canOutTick(dt) {
        const o = this.canOut;
        if (!o) return 0;
        o.t += dt;
        o.tiltV += (170 * (0 - o.tilt) - 15 * o.tiltV) * dt;
        o.tilt += o.tiltV * dt;
        const q = Math.max(0, Math.min(1, (o.t - 0.12) / 0.46));
        o.x = o.gx + 36 * q * q;
        o.y = o.gy - 110 * q * q;
        o.op = 1 - q * q;
        if (o.drip > 0) {
            o.drip -= dt;
            o.dripAcc += dt;
            if (o.dripAcc > 0.09) {
                o.dripAcc = 0;
                const R = this.roseAt(o);
                CanSpray.drop(R.x, R.y + 1, 0, 30, 1.6 + Math.random() * 0.5, o.T.y + Math.random() * 3, true);
            }
        }
        if (o.t >= 0.6) { this.canOut = null; this.renderCan(); return 0; }
        return 1;
    },

    // Мокрое в грядке: пятно под бугорком и мокрый блеск поверх него. Слои
    // заведены в рисунке грядки (garden-art-bed.js, .gd-bed-wet); пересобрать
    // грядку целиком — дорого, поэтому меняется только их содержимое.
    wetBed(i, f) {
        const q = Math.round(f * 40) / 40, key = String(q);
        const bed = (GameState.data.garden.beds || [])[i] || {};
        const under = document.querySelector(`#gd-bed-${i} .gd-bed-wet`);
        if (under && under.dataset.f !== key) { under.innerHTML = GARDEN_ART.wetPatch(q, bed.seed || 3); under.dataset.f = key; }
        const top = document.querySelector(`#gd-bed-${i} .gd-bed-wet-top`);
        if (top && top.dataset.f !== key) { top.innerHTML = GARDEN_ART.moundWet(q); top.dataset.f = key; }
    },

    // Долил: из земли проклёвывается росток — вырастает с пружиной, вверх
    // брызгают капли и тянутся зелёные искорки. Росток появится, когда
    // действие отыграет (act → render), — частица его дождётся.
    waterFinale(i) {
        const bx = GARDEN_ART.bedX(i), Y = GARDEN_ART.SOIL_Y, k = gdPal();
        GardenDigFx.emerge(`#gd-bed-${i} .gd-plant`, Y - 18, () => {
            GardenDigFx.crumbs(bx, Y - 14, 9, { colors: [k.water[300], k.cloud.lit, k.water[500]], up: 1.5, spread: 14 });
            for (let j = 0; j < 7; j++) {
                GardenDigFx.spark(bx + (Math.random() - 0.5) * 44, Y - 12, bx + (Math.random() - 0.5) * 12, Y - 30 - Math.random() * 30, j * 55);
            }
            if (typeof Haptics !== 'undefined') Haptics.impact('light');
        });
    }
});
