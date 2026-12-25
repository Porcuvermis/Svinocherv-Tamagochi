// ================= ЧРЕВОУГОДИЕ: КОРМЁЖКА — ОКАТИТЬ ЧЕРВЯ =================
// План 35, п. 13. Продолжение GluttonyMinigame (после gluttony-feed.js).
//
// Решения игрока (макеты «Кухня: кормёжка — макеты»):
//   • кадр у стола «по пояс» (камера FOCUS.feed, червь увеличен вместе с ней);
//   • управление как у лейки в саду: ДЕРЖИШЬ палец — рука сама опрокидывает
//     кастрюлю и льёт, отпустил — кастрюля выпрямляется. Где держать — не
//     важно: жест один, целиться им не нужно;
//   • льётся не струйкой в рот, а потоком прямо на червя — морда, грудь,
//     рот, — с брызгами и паром (поток — kitchen-gush.js);
//   • червь комично обжигается: дёргается, краснеет, от него валит пар,
//     но хлебает дальше; пятна супа остаются до выхода (gluttony-feed-stain.js).
//
// Рука ведёт кастрюлю сама: чем меньше в ней супа, тем глубже надо
// наклонять, чтобы лилось (как в жизни), и тем ниже уходит носик — рука
// подстраивается, чтобы поток бил туда же. Куда бить, решает «прицел»: он
// гуляет по морде, рту и груди, и поток гуляет следом.
Object.assign(GluttonyMinigame, {
    // Вид, а не баланс: баланс — FEED_RATE_PER_SEC (сколько секунд лить).
    FEED_HOLD: {
        rest: { x: 0.17, y: 0.25 },      // хват в покое, доли сцены
        spring: 70, damp: 12,            // пружина наклона: чуть перелетает — суп плещет
        on: [46, 98],                    // угол, с которого льётся: полная → пустая
        over: 28,                        // насколько рука держит глубже начала
        lead: 200,                       // носик выше цели
        speed: [160, 170],               // скорость вытекания: база + доля потока
        width: [11, 21],                 // толщина у носика: ручеёк → поток
        hand: 9                          // жёсткость руки, догоняющей прицел
    },

    feedPourReset() {
        this.fp = {
            ready: false, hold: false, t: 0, enter: 0, leave: 0,
            th: 0, thV: 0, rate: 0, fill: 1, G: null, sp: null, steamAcc: 0,
            body: null, bodyAt: -1, heat: 0, fl: 0, flAt: -9, first: true,
            hapAt: -9, gulp: 0, mouthLvl: 0, mouthOpen: 0, pourT: 0, dt: 0
        };
    },

    // ---------- ПАЛЕЦ ----------
    feedHold(on) {
        const fp = this.fp;
        if (!fp) return;
        if (on && (!fp.ready || this.feedFinished)) return;
        fp.hold = !!on;
    },

    bindFeedHold() {
        const st = this.stageFeed;
        if (!st || st._holdBound) return;
        st._holdBound = true;
        st.addEventListener('pointerdown', (e) => {
            if (this.phase !== 'feed') return;
            this.hint.touch();
            this.feedHold(true);
            try { st.setPointerCapture(e.pointerId); } catch (err) { /* не беда */ }
        });
        const up = () => { this.feedHold(false); this.hint.untouch(); };
        st.addEventListener('pointerup', up);
        st.addEventListener('pointercancel', up);
        st.addEventListener('lostpointercapture', up);
    },

    // ---------- ТЕЛО ЧЕРВЯ ДЛЯ ПОТОКА ----------
    // Эллипсоиды по ЭКРАННЫМ прямоугольникам частей: getBoundingClientRect
    // честно учитывает все css-масштабы (холст, наезд камеры) на любом
    // браузере. Голова дёргается, рот открывается — меряем 8 раз в секунду.
    feedMeasure(force) {
        const fp = this.fp, h = this.wormHandle;
        if (!h || !this.feedSceneEl) return;
        if (!force && fp.t - fp.bodyAt < 0.12) return;
        fp.bodyAt = fp.t;
        const root = h.svgRoot, sc = this.feedSceneEl.getBoundingClientRect();
        const k = sc.width / (this.feedSceneEl.clientWidth || sc.width) || 1;
        const box = (el, shrink) => {
            const r = el.getBoundingClientRect();
            if (r.width < 1) return null;
            return { x: (r.left - sc.left + r.width / 2) / k, y: (r.top - sc.top + r.height / 2) / k,
                     rx: r.width / 2 / k * shrink, ry: r.height / 2 / k * shrink };
        };
        const headEl = root.querySelector('[data-part="head-tilt"] > .worm-part-shape');
        const head = headEl && box(headEl, 0.9);
        if (!head) return;
        head.rz = Math.min(head.rx, head.ry) * 0.95;
        head.kind = 'head'; head.part = 'head';
        const list = [head];
        root.querySelectorAll('[data-part^="segment-"], [data-part="belly"]').forEach(n => {
            if (n.style.display === 'none') return;
            const s = n.querySelector(':scope > .worm-part-shape');
            const b = s && box(s, 0.94);
            if (!b || b.y - b.ry > head.y + head.ry * 3.2) return;
            b.rz = Math.min(b.rx, b.ry);
            b.kind = 'body'; b.part = n.getAttribute('data-part');
            list.push(b);
        });
        const mEl = root.querySelector('[data-anchor="mouth"]');
        const mb = mEl && box(mEl, 1);
        fp.mouthAt = mb ? { x: mb.x, y: mb.y } : { x: head.x, y: head.y + head.ry * 0.45 };
        // Рот ловит, только когда открыт: закрытый — часть морды, и в него
        // плещет, как в щёку.
        const open = fp.mouthOpen || 0;
        const mouth = mb && open > 0.35
            ? { x: mb.x, y: mb.y, rx: Math.max(mb.rx * 1.15, head.rx * 0.2), ry: Math.max(mb.ry * 1.3, head.ry * 0.12) }
            : null;
        fp.body = { head, list, mouth };
        if (this.feedGush) SoupGush.setBody(this.feedGush, list, mouth);
    },

    // Куда бить. Прицел гуляет между лбом, мордой и ртом, иногда срывается
    // на грудь: «на лицо, на грудь, прямо в рот».
    feedTarget() {
        const b = this.fp.body, t = this.fp.pourT;
        if (!b) return null;
        const h = b.head, m = this.fp.mouthAt;
        // Прицел гуляет по морде: лоб ↔ рот, щёки. На грудь не целимся:
        // струя к груди падает ПЕРЕД лицом и читается пролетевшей сквозь
        // морду. Грудь заливает стекающим с лица и брызгами.
        const s = 0.5 + 0.5 * Math.sin(t * 1.35 - 1.2);            // 0 — лоб, 1 — рот
        const fx = h.x - h.rx * 0.05, fy = h.y - h.ry * 0.25;
        return {
            x: fx + (m.x - fx) * s + h.rx * (0.3 * Math.sin(t * 2.1) + 0.1 * Math.sin(t * 5.3)),
            y: fy + (m.y - fy) * s
        };
    },

    // Глубина поверхности тела под точкой (для прицела по глубине).
    feedDepthAt(x, y) {
        const b = this.fp.body;
        if (!b) return 0;
        for (const c of b.list) {
            const u = (x - c.x) / c.rx, v = (y - c.y) / c.ry, q = 1 - u * u - v * v;
            if (q > 0) return c.rz * Math.sqrt(q);
        }
        return 0;
    },

    // ---------- КАСТРЮЛЯ ----------
    // Возвращает носик для потока или null.
    potPose(dt) {
        const fp = this.fp, H = this.FEED_HOLD, P = KitchenHeldPaint.POT;
        const W = this.feedGush.W, Hh = this.feedGush.H;
        const on = H.on[0] + (H.on[1] - H.on[0]) * (1 - fp.fill);
        // Подсказка чуть приклоняет кастрюлю в такт руке — не доливая.
        const target = fp.hold && !this.feedFinished ? on + H.over : on * 0.3 * (this.coachTilt || 0);
        fp.thV += (H.spring * (target - fp.th) - H.damp * fp.thV) * dt;
        fp.th += fp.thV * dt;
        fp.on = on;
        fp.rate = Math.max(0, Math.min(1, (fp.th - on) / 20));
        if (fp.rate > 0) fp.pourT += dt;

        const S = fp.potS || 1, th = fp.th * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th);
        const rel = (lx, ly) => {
            const x = (lx - P.grip.x) * S, y = (ly - P.grip.y) * S;
            return { x: x * cs - y * sn, y: x * sn + y * cs };
        };
        const spR = rel(P.spout.x, P.spout.y);
        // Рука в покое: чуть дышит, кастрюля покачивается — держат живые.
        const rest = { x: W * H.rest.x + 3 * Math.sin(fp.t * 1.7), y: Hh * H.rest.y + 2.5 * Math.sin(fp.t * 2.3) };
        let goal = rest;
        const T = this.feedTarget();
        const k = Math.max(0, Math.min(1, fp.th / on));
        const ease = k * k * (3 - 2 * k);
        if (T && ease > 0) {
            // Где упадёт поток из носика при номинальной скорости: настолько
            // и сдвинуть носик, чтобы удар пришёлся в прицел.
            const ox = P.out.x, oy = P.out.y;
            const dx = ox * cs - oy * sn, dy = ox * sn + oy * cs;
            const sp = H.speed[0] + H.speed[1] * 0.8, vy = dy * sp, G = SoupGush.G;
            const tt = (-vy + Math.sqrt(vy * vy + 2 * G * H.lead)) / G;
            const aim = { x: T.x - dx * sp * tt - spR.x, y: T.y - H.lead - spR.y };
            goal = { x: rest.x + (aim.x - rest.x) * ease, y: rest.y + (aim.y - rest.y) * ease };
        }
        // Вход и уход: рука вносит кастрюлю из-за левого верхнего угла.
        const e = fp.enter, eb = e < 1 ? 1 + 2.4 * Math.pow(e - 1, 3) + 1.4 * Math.pow(e - 1, 2) : 1;
        const away = fp.leave;
        const off = (1 - eb) + away * away;
        goal = { x: goal.x - 230 * off, y: goal.y - 260 * off };
        if (!fp.G) fp.G = { x: goal.x, y: goal.y };
        const a = 1 - Math.exp(-H.hand * dt);
        fp.G.x += (goal.x - fp.G.x) * a;
        fp.G.y += (goal.y - fp.G.y) * a;
        if (e < 1 || away > 0) { fp.G.x = goal.x; fp.G.y = goal.y; }

        const sx = fp.G.x + spR.x, sy = fp.G.y + spR.y;
        const prev = fp.sp || { x: sx, y: sy };
        const mvx = Math.max(-400, Math.min(400, (sx - prev.x) / Math.max(dt, 1e-3)));
        const mvy = Math.max(-400, Math.min(400, (sy - prev.y) / Math.max(dt, 1e-3)));
        fp.sp = { x: sx, y: sy };
        fp.pose = { G: fp.G, th, cs, sn, S, rel };
        if (fp.rate <= 0 && fp.th < on * 0.9) return null;

        // Поток. Глубина: стартует перед лицом и приходит к поверхности
        // ровно в прицеле — иначе он бил бы в первую точку силуэта, в
        // макушку, а не в морду.
        const dx = P.out.x * cs - P.out.y * sn, dy = P.out.x * sn + P.out.y * cs;
        const speed = H.speed[0] + H.speed[1] * fp.rate;
        const b = fp.body, z0 = b ? b.head.rz * 1.4 : 100;
        let vz = 0;
        if (T && b) {
            const vy = dy * speed, G = SoupGush.G, fall = Math.max(20, T.y - sy);
            const tt = (-vy + Math.sqrt(vy * vy + 2 * G * fall)) / G;
            vz = (this.feedDepthAt(T.x, T.y) * 0.97 - z0) / Math.max(0.08, tt);
        }
        // Путь жидкости через губу — продолжение ленты внутрь кастрюли: от
        // супа у стенки по кромке к носику. Одной лентой со струёй, иначе на
        // стыке был обрез или «воротник». k — доля толщины: внутри кастрюли
        // струя уже — её ширина там упирается в кромку (ry эллипса).
        const lip = [[P.spout.x - 7, P.spout.y - 0.5, 0.86], [P.spout.x - 17, P.spout.y + 1, 0.55]].map(([lx, ly, k]) => {
            const q = rel(lx, ly);
            return { x: fp.G.x + q.x, y: fp.G.y + q.y, k };
        });
        return {
            x: sx, y: sy, z: z0, vz, dx, dy, speed, lip, ty: T ? T.y : null,
            w: (H.width[0] + H.width[1] * fp.rate) * S, rate: fp.rate, mvx, mvy
        };
    },

    // ---------- ЧЕРВЬ: ОБЖЁГСЯ, НО ХЛЕБАЕТ ----------
    feedOnHit(kind, x, y, mass, c) {
        const fp = this.fp;
        if (!fp) return;
        if (kind === 'mouth') { fp.mouthLvl = Math.min(1.3, fp.mouthLvl + mass * 0.045); return; }
        fp.heat = Math.min(1, fp.heat + mass * 0.03);
        // Вздрагивает от первого же удара, потом — «ай!» раз в пару секунд.
        if (fp.first || (fp.heat > 0.55 && fp.t - fp.flAt > 2.1 && Math.random() < 0.025)) {
            fp.first = false; fp.fl = 1; fp.flAt = fp.t;
            if (typeof Haptics !== 'undefined') Haptics.impact('medium');
            for (let i = 0; i < 5; i++) SoupGush.puff(this.feedGush, x + (Math.random() - 0.5) * 40, y - 10, 1.3, 0.55);
        }
        if (fp.t - fp.hapAt > 0.16 && mass > 0.3) {
            fp.hapAt = fp.t;
            if (typeof Haptics !== 'undefined') Haptics.tick();
        }
        this.coatHit(mass);
    },

    feedReact(dt) {
        const fp = this.fp, h = this.wormHandle;
        if (!h || !this.feedHead) return;
        const pouring = fp.rate > 0;
        fp.heat = Math.max(0, fp.heat - dt * (pouring ? 0.12 : 0.22));
        fp.fl = Math.max(0, fp.fl - dt * 2.4);
        // Глоток: рот налился — захлопнулся, щёки надулись, проглотил.
        if (fp.gulp > 0) {
            fp.gulp -= dt;
            if (fp.gulp <= 0.12 && fp.mouthLvl > 0.2) fp.mouthLvl = 0.1;
        } else if (fp.mouthLvl >= 1) {
            fp.gulp = 0.34;
            if (typeof Haptics !== 'undefined') Haptics.impact('soft');
        }
        if (!pouring) fp.mouthLvl = Math.max(0, fp.mouthLvl - dt * 0.6);
        const gulping = fp.gulp > 0.1;
        const waiting = fp.hold || pouring || this.coachTilt > 0.5;
        const heat = fp.heat, fl = fp.fl;
        let open = gulping ? 0.08 : waiting ? 0.82 + 0.18 * fl : Math.max(0.6 * fl, 0.12 * heat);
        if (this.feedFinished) open = Math.max(0.6 * fl, 0.05);
        fp.mouthOpen += (open - fp.mouthOpen) * Math.min(1, dt * 14);
        const C = this.soupTint || { mid: KITCHEN_ART.liquid(this.liquid)[500] };
        h.setLivePose({
            mouthOpenness: +fp.mouthOpen.toFixed(3),
            mouthFill: +Math.min(1, fp.mouthLvl * 0.85).toFixed(2),
            mouthFillColor: C.mid,
            cheekPuff: gulping ? 0.75 : 0,
            // Жмурится от горячего, а когда дёрнулся — зажмурился совсем.
            eyelidLevel: heat > 0.05 || fl > 0 ? +Math.min(1, 0.45 + 0.4 * heat + 0.6 * fl).toFixed(2) : null,
            eyeSmile: heat > 0.05 ? +(0.35 * heat).toFixed(2) : null,
            browRaise: heat > 0.05 || fl > 0 ? +Math.min(1, 0.5 * heat + fl).toFixed(2) : null,
            earTilt: heat > 0.02 || fl > 0 ? +(-28 * heat - 22 * fl).toFixed(1) : null,
            headTilt: +(-13 * fl * Math.sin(Math.min(1, (fp.t - fp.flAt) * 5) * Math.PI * 0.5 + 0.6) +
                         (waiting ? -4 : 0)).toFixed(1),
            gazeY: waiting && !gulping ? -0.7 : null,
            gazeX: waiting && !gulping ? -0.4 : null,
            bellyScale: 1 + (this.feedProgress / 100) * 0.9
        });
        // Дрожь от горячего и подскок при «ай!»: весь червь, не только лицо.
        const z = this.feedZoom || 1;
        const jx = Math.sin(fp.t * 61) * 1.6 * heat + 7 * fl * fl;
        const jy = Math.sin(fp.t * 47 + 1) * 1.1 * heat - 12 * fl * fl;
        this.setWormHead(this.feedHead.x + jx / z, this.feedHead.y + jy / z);
        this.blushSet(heat);
        // Пар валит с облитого: с головы и груди, гуще, пока горячо.
        const b = fp.body;
        if (b && heat > 0.05) {
            fp.steamAcc += dt * 9 * heat;
            while (fp.steamAcc >= 1) {
                fp.steamAcc -= 1;
                const c = b.list[Math.random() < 0.6 ? 0 : (Math.random() * b.list.length) | 0];
                const a = -Math.PI * (0.15 + Math.random() * 0.7);
                SoupGush.puff(this.feedGush, c.x + Math.cos(a) * c.rx * 0.8, c.y + Math.sin(a) * c.ry * 0.8,
                              0.9 + heat * 0.6, 0.28 + 0.25 * heat);
            }
        }
    },

    // ---------- КАДР ----------
    feedDraw() {
        const g = this.feedGush, fp = this.fp;
        if (!g) return;
        SoupGush.begin(g);
        SoupGush.drawFilm(g);
        if (fp.pose && (fp.enter > 0)) this.drawHeldPot(g);
        SoupGush.drawStream(g);
        SoupGush.drawSheets(g);
        SoupGush.drawDrops(g);
        if (fp.pose && (fp.enter > 0)) this.drawHeldMitt(g);
        SoupGush.drawSteam(g);
    },

    drawHeldPot(g) {
        const x = g.ctx, fp = this.fp, p = fp.pose, P = KitchenHeldPaint.POT, C = g.C;
        x.save();
        x.translate(p.G.x, p.G.y); x.rotate(p.th); x.scale(p.S, p.S); x.translate(-P.grip.x, -P.grip.y);
        KitchenHeldPaint.drawPot(x);
        x.restore();
        // Суп в кастрюле лежит по горизонту, а не по кастрюле: в наклонённой
        // он собирается у носика. Клип — нутро (эллипс кромки), заливка —
        // всё, что ниже уровня.
        const m = p.rel(P.cx, 0.6), cx = p.G.x + m.x, cy = p.G.y + m.y;
        const a = P.inner.rx * p.S, b = P.inner.ry * p.S;
        const ext = Math.sqrt(a * a * p.sn * p.sn + b * b * p.cs * p.cs);
        const k = Math.max(0, Math.min(1, fp.th / (fp.on || 60)));
        // Уровень опускается и от наклона, и от вылитого: пустеющая
        // кастрюля в конце не должна стоять полной.
        const f = fp.fill == null ? 1 : fp.fill;
        const yl = cy - ext + 2 * ext * Math.min(0.92, 0.04 + 0.6 * k + 0.4 * (1 - f) * (1 - 0.5 * k)) - 1;
        x.save();
        x.beginPath(); x.ellipse(cx, cy, a, b, p.th, 0, Math.PI * 2); x.clip();
        const gr = x.createLinearGradient(0, yl, 0, cy + ext);
        gr.addColorStop(0, C.hi); gr.addColorStop(0.25, C.mid); gr.addColorStop(1, C.lo);
        x.fillStyle = gr; x.fillRect(cx - a - 4, yl, 2 * a + 8, 2 * ext + 8);
        x.strokeStyle = C.spec; x.lineWidth = 1.2; x.globalAlpha = 0.6;
        x.beginPath(); x.moveTo(cx - a * 0.6, yl + 1.2); x.lineTo(cx + a * 0.2, yl + 1.2); x.stroke();
        x.globalAlpha = 1;
        // Куски в супе — те же, что плывут в потоке.
        const cols = g.chunkCols;
        for (let i = 0; i < Math.min(5, cols.length * 2); i++) {
            const u = Math.sin(i * 2.7 + fp.t * 0.8) * a * 0.7, s = 3 + (i % 3);
            x.fillStyle = cols[i % cols.length].c;
            x.fillRect(cx + u - s / 2, yl + 2 + (i % 2) * 2.5 + Math.sin(fp.t * 3 + i) * 0.6, s, s * 0.7);
        }
        x.restore();
        x.save();
        x.translate(p.G.x, p.G.y); x.rotate(p.th); x.scale(p.S, p.S); x.translate(-P.grip.x, -P.grip.y);
        KitchenHeldPaint.drawLipFront(x);
        x.restore();
        // Пар над кастрюлей: суп только что с огня.
        fp.steamAcc2 = (fp.steamAcc2 || 0) + fp.dt * 7;
        if (fp.steamAcc2 >= 1) {
            fp.steamAcc2 -= 1;
            SoupGush.puff(g, cx + (Math.random() - 0.5) * a, cy - 6, 0.9, 0.3);
        }
    },

    drawHeldMitt(g) {
        const x = g.ctx, p = this.fp.pose;
        x.save();
        x.translate(p.G.x, p.G.y);
        // Кисть поворачивается вместе с кастрюлей, но меньше: рука ведёт
        // кастрюлю, а не вращается вокруг ручки. Больше пятой доли — и рукав
        // при полном наклоне вставал столбом из верхнего края.
        x.rotate((18 * Math.PI / 180) + p.th * 0.22);
        x.scale(p.S, p.S);
        KitchenHeldPaint.drawMitt(x);
        x.restore();
    },

    // ---------- ЦИКЛ ----------
    feedTick(now) {
        if (!this.feedLastTick) this.feedLastTick = now;
        // Потолок шага: свернули вкладку — без него весь поток разом
        // пролетает сквозь червя.
        const dt = Math.min(0.05, (now - this.feedLastTick) / 1000);
        this.feedLastTick = now;
        const fp = this.fp, g = this.feedGush;
        if (fp && g) {
            fp.t += dt; fp.dt = dt;
            if (fp.ready) fp.enter = Math.min(1, fp.enter + dt / 0.6);
            if (this.feedFinished && fp.th < 6) fp.leave = Math.min(1, fp.leave + dt / 0.7);
            if (fp.ready) this.feedMeasure(false);
            const src = fp.enter > 0 ? this.potPose(dt) : null;
            if (!this.feedFinished && fp.rate > 0) {
                this.feedProgress = Math.min(100, this.feedProgress + this.FEED_RATE_PER_SEC * fp.rate * dt);
                fp.fill = 1 - 0.8 * this.feedProgress / 100;
                this.updateFeedUI();
                if (this.feedProgress >= 100) { fp.hold = false; this.finishFeeding(); }
            }
            SoupGush.tick(g, dt, src);
            this.feedReact(dt);
            this.stainTick(dt);
            this.feedDraw();
        }
        this.feedRafId = requestAnimationFrame((t) => this.feedTick(t));
    }
});
