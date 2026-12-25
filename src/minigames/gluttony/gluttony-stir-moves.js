// ================= ЧРЕВОУГОДИЕ: КАК МЕШАЕТ КАЖДАЯ КАСТРЮЛЯ =================
// План 35, п. 2.10. Продолжение GluttonyMinigame.
//
// Девять кастрюль — девять повадок, как у ножей (KNIFE_MOVES). Игрок делает
// одно и то же — водит пальцем по кругу, целиться не нужно; разное — что
// отвечает кастрюля:
//   РУКАМИ, ДОЛГО   rattle — гнутая ложка заедает и срывается, ковшик
//                   дребезжит и плюётся на конфорку;
//                   dig — лопатка скребёт дно, куски подскакивают;
//                   ladle — половник зачерпывает и льёт обратно.
//   ТЯЖЁЛАЯ ПОСУДА  skim — шумовка поднимает куски, сквозь дырки льёт;
//                   whirl — воронка: раскрутил, отпустил — ложка ходит сама;
//                   beat — венчик взбивает, пена, брызги.
//   МЕХАНИКА        crank — шестерни на борту, маховик докручивает;
//                   mixer — держишь палец, моторы мешают сами;
//                   beton — строительный миксер, отдельная постановка
//                   (gluttony-beton.js).
//
// Поля: sway — как сильно кастрюлю водит за мешалкой; coast — сколько секунд
// мешалка идёт без пальца; orbit — при этом сама ходит по кругу; auto —
// мешает, пока держат; follow — жёсткость за пальцем;
// beat(S, n) — на каждом помешивании; pose(S, g, dt, now, stirring) —
// добавка к позе { x, y, sub, th }; rig — своя постановка вместо ложки.
// Скорость этапа (мс на помешивание) — в конфиге: ECONOMY, pot.ms.
Object.assign(GluttonyMinigame, {
    STIR_MOVES: {
        rattle: {
            sway: 1,
            beat(S, n) {
                if (n % 4 === 2) this.spit(S);
                // Заела: пара десятых мёртвой ложки, потом срыв с плеском.
                if (n % 6 === 5 && !this.stirDone) { S.stuck = 0.3; S.jam = true; }
            },
            pose(S, g, dt, now, stirring) {
                if (S.jam && S.stuck <= 0) { S.jam = false; this.potKick(5.5 * (S.n.x < 0 ? -1 : 1), 1); this.spoonSplash(S.E, 1.1, 7); this.spit(S); if (typeof Haptics !== 'undefined') Haptics.impact('rigid'); }
                const j = S.stuck > 0 ? 1 : 0, v = Math.min(1, Math.hypot(S.v.x, S.v.y) / 8);
                // Скребёт по дну: мелкая дробь, гнутая ручка болтается.
                return { x: j * Math.sin(now * 0.09) * 0.9, sub: Math.sin(now * 0.05) * 1.1 * v + j * 2, th: Math.sin(now * 0.034) * 3.4 * v + j * Math.sin(now * 0.08) * 5 };
            }
        },
        dig: {
            sway: 0.4,
            beat(S, n) { this.hopChunk(S, n % 3 === 0 ? 2 : 1); if (n % 2) this.spoonSplash(S.E, 0.7, 3); },
            pose(S, g, dt, now) {
                // Ныряет ко дну и выгребает вверх — по пути ложки, а не по часам.
                S.ph += Math.min(14, Math.hypot(S.v.x, S.v.y)) * dt * 0.9;
                const u = Math.sin(S.ph);
                return { sub: -1 + 6 * u, th: 9 * Math.cos(S.ph) };
            }
        },
        ladle: {
            sway: 0.45,
            beat(S, n) { if (n % 4 === 0 && !this.stirDone) S.act = { t: 0, k: 'ladle' }; },
            pose(S, g, dt, now) {
                const A = S.act, fill = v => this.put('kt-rig-fill', 'opacity', v);
                if (!A) return null;
                A.t += dt;
                const up = 0.24, hold = 0.1, pour = 0.5, down = 0.2, e = x => x * x * (3 - 2 * x), T = up + hold + pour + down;
                const h = A.t < up ? e(A.t / up) : A.t < T - down ? 1 : Math.max(0, 1 - e((A.t - T + down) / down)), p = Math.max(0, Math.min(1, (A.t - up - hold) / pour)), tip = Math.sin(Math.PI * Math.min(1, p * 1.05));
                fill(h > 0.5 && p < 0.8 ? '1' : '0');
                if (A.t >= T) { S.act = null; fill('0'); this.streamOff(); return null; }
                if (!A.out && h > 0.75) { A.out = true; this.spoonSplash(S.E, 0.9, 4); }
                // Льёт через край: струя от губы половника до супа.
                if (p > 0.12 && p < 0.9) this.stream(S, now, tip * 3.4, 0.4); else this.streamOff();
                return { sub: -(this.stirTool.sub + 20) * h, th: 40 * tip * h, y: 0 };
            }
        },
        skim: {
            sway: 0.12, coast: 0.45, follow: 17,
            beat(S, n) { if (n % 4 === 0 && !this.stirDone) S.act = { t: 0 }; else this.hopChunk(S, 1, 0.6); },
            pose(S, g, dt, now) {
                const A = S.act, rain = v => this.put('kt-rig-rain', 'opacity', v);
                if (!A) return null;
                A.t += dt;
                const up = 0.26, hold = 0.42, down = 0.22, T = up + hold + down, e = x => x * x * (3 - 2 * x);
                const h = A.t < up ? e(A.t / up) : A.t < up + hold ? 1 : Math.max(0, 1 - e((A.t - up - hold) / down));
                if (A.t >= T) { S.act = null; rain('0'); return null; }
                if (!A.out && h > 0.7) { A.out = true; this.spoonSplash(S.E, 1, 4); this.hopChunk(S, 3, 1.25); }
                // Дождик — до самой поверхности: сколько до неё от тарелки.
                const H = (this.stirTool.sub + 18) * h - this.stirTool.sub;
                if (H > 2) { rain('0.9'); const r = this.el('kt-rig-rain'); this.put(r, 'transform', `translate(0 ${(-H - 3).toFixed(1)}) scale(1 ${(H + 3).toFixed(1)})`); if (now - (A.drop || 0) > 90) { A.drop = now; const q = KITCHEN_ART.potToScene(this.potAt || 'stove', { x: S.E.x + (Math.random() - 0.5) * 18, y: S.E.y }); this.potRing(q.x, q.y, 0.4); } } else rain('0');
                return { sub: -(this.stirTool.sub + 18) * h, th: Math.sin(A.t * 38) * 3 * h };
            }
        },
        whirl: {
            sway: 0.16, coast: 1.5, orbit: true, deep: 1.25,
            beat(S, n) { if (n % 3 === 0) this.spoonSplash(S.E, 0.8, 2); }
        },
        beat: {
            sway: 0.3, coast: 0.3, follow: 30, foam: 0.95,
            beat(S) { this.spoonSplash(S.E, 0.6, 3); },
            pose(S, g, dt, now, stirring) {
                const v = this.flow || 0;
                S.ph += dt * 74 * v;
                this.put('kt-rig-blur', 'opacity', v > 0.4 ? '1' : '0');
                if (v > 0.3 && now - (S.fleck || 0) > 90) { S.fleck = now; this.fleck(S.E, 60, 90); }
                return v > 0.02 ? { x: Math.sin(S.ph) * 5.5 * v, y: Math.cos(S.ph) * 1.1 * v, th: Math.sin(S.ph + 0.9) * 7 * v } : null;
            }
        },
        mixer: {
            sway: 0.2, auto: true, coast: 0.22, foam: 1, follow: 14,
            beat(S, n) { this.potKick((n % 2 ? 1 : -1) * 1.6, 0.4); if (typeof Haptics !== 'undefined') Haptics.impact('light'); },
            pose(S, g, dt, now) {
                const v = this.flow || 0;
                S.ph += dt * 62 * v;
                // Венчики «вращаются»: проволочная рамка сжимается по ширине.
                [0, 1.57].forEach((o, i) => this.put('kt-rig-w' + i, 'transform', `scale(${(0.3 + 0.7 * Math.abs(Math.cos(S.ph * 0.61 + o))).toFixed(2)} 1)`));
                if (v > 0.3 && now - (S.fleck || 0) > 55) { S.fleck = now; this.fleck(S.E, 130, 150); }
                if (v > 0.3 && typeof Haptics !== 'undefined' && now - (S.hap || 0) > 120) { S.hap = now; Haptics.tick(); }
                return { x: Math.sin(S.ph) * 0.7 * v, y: Math.cos(S.ph * 1.3) * 0.6 * v, th: Math.sin(now / 260) * 3 * v };
            }
        },
        crank: {
            sway: 0.06, coast: 1.7,
            beat(S, n) { this.potKick(n % 2 ? 0.7 : -0.7, 0.2); this.hopChunk(S, 1, 0.7); },
            rig(S, g, dt, now, sw) { this.crankTick(S, g, dt, now, sw); }
        },
        beton: { sway: 0.2, show: true, pose(S, g, dt, now) { return this.betonIdle(S, dt, now); } }
    },

    // ================= КАКАЯ СТОИТ =================
    // По купленной ступени: меняется в магазине посреди захода. Рисунок и
    // размеры — KITCHEN_ART.dressPot.
    dressPot() {
        const i = Math.min(KitchenPotPaint.level(), KitchenPotPaint.LIST.length - 1), B = ECONOMY.minigames.gluttony.upgrades.pot;
        this.potKind = KitchenPotPaint.at(i);
        this.stirWay = this.STIR_MOVES[this.potKind.move];
        this.stirTool = KitchenStirrers.of(this.potKind);
        this.stirMs = (i ? B.levels[i - 1] : B).ms || 380;
        if (this._potDrawn === i || !this.camEl) return;
        this._potDrawn = i;
        KITCHEN_ART.dressPot(i, this.camEl);
        this._rim = this._stirGeo = this._swirlKey = null;
    },

    // ================= КАСТРЮЛЯ КАЧАЕТСЯ =================
    // Лёгкую тащит за ложкой, тяжёлая стоит. Пружина вокруг дна.
    potKick(vx, r) { const w = this.sway || (this.sway = { x: 0, v: 0, r: 0, w: 0 }); w.v += vx * 22; w.w += vx * 18 * (r || 1); },
    swayTick(dt, S, W) {
        if (this.betonOn) return;            // ведёт постановка (betonPot)
        const w = this.sway || (this.sway = { x: 0, v: 0, r: 0, w: 0 }), pull = S && !S.anim && !S.gone && S.v && S.sub > 0 ? Math.max(-9, Math.min(9, S.v.x)) * W.sway : 0;
        w.v += (-520 * (w.x - pull * 0.26) - 19 * w.v) * dt; w.x += w.v * dt;
        w.w += (-640 * (w.r - pull * 0.16) - 17 * w.w) * dt; w.r += w.w * dt;
        const still = Math.abs(w.x) + Math.abs(w.r) < 0.04 && Math.abs(w.v) + Math.abs(w.w) < 0.6, b = KITCHEN_ART.POT_BASE;
        this.put('kt-pot-sway', 'transform', still ? '' : `translate(${w.x.toFixed(2)} 0) rotate(${w.r.toFixed(2)} ${b.x.toFixed(1)} ${b.y.toFixed(1)})`);
    },

    // ================= СТРУЯ, БРЫЗГИ, КУСКИ =================
    // Из половника: от губы вниз до супа. Губа — точка рисунка, прошедшая
    // те же сдвиг и поворот, что и половник.
    stream(S, now, w, wob) {
        const l = this.stirTool.lip, r = (S.th || 0) * Math.PI / 180, x0 = l.x * 0.96, y0 = l.y + S.sub, x = S.E.x + x0 * Math.cos(r) - y0 * Math.sin(r), y = S.E.y + x0 * Math.sin(r) + y0 * Math.cos(r), n = this.el('kt-rig-stream'), b = S.E.y + 1.5;
        if (!n || y > b) return;
        const k = Math.sin(now * 0.03) * wob;
        this.put(n, 'd', `M${x.toFixed(1)} ${y.toFixed(1)} Q${(x + 2.4).toFixed(1)} ${(y + 1).toFixed(1)} ${(x + 2.6 + k).toFixed(1)} ${((y + b) / 2).toFixed(1)} L${(x + 2.4 - k).toFixed(1)} ${b.toFixed(1)}`);
        this.put(n, 'stroke-width', Math.max(0.8, w).toFixed(1)); this.put(n, 'opacity', '0.95');
        if (now - (S.wet || 0) > 70) { S.wet = now; this.fleck({ x: x + 2.4, y: b }, 40, 60); const q = KITCHEN_ART.potToScene(this.potAt || 'stove', { x: x + 2.4, y: b }); this.potRing(q.x, q.y, 0.7); }
    },
    streamOff() { this.put('kt-rig-stream', 'opacity', '0'); },
    // Капля веером: vx — разброс вбок, vy — вверх (точек сцены в секунду).
    fleck(E, vx, vy) {
        this.sprayInit();
        const q = KITCHEN_ART.potToScene(this.potAt || 'stove', E), R = Math.random;
        LiquidSpray.drop(this.potSpray, q.x + (R() - 0.5) * 9, q.y - 1, (R() - 0.5) * vx, -(0.35 + R() * 0.65) * vy, 0.6 + R() * 0.8, q.y + (R() - 0.3) * 4, R() < 0.3);
    },
    // Через край на раскалённую конфорку: капля и шипящий парок.
    spit(S) {
        this.sprayInit();
        const s = S.n.x < 0 ? -1 : 1, rim = this.stirRim(), base = KITCHEN_ART.POT_BASE, at = { x: rim.x + s * rim.rx * 0.9, y: rim.y }, R = Math.random;
        for (let i = 0; i < 4; i++) LiquidSpray.drop(this.potSpray, at.x, at.y - 2, s * (26 + R() * 40), -(30 + R() * 50), 0.8 + R() * 0.8, base.y + R() * 5, false);
        setTimeout(() => this.hiss(at.x + s * (12 + R() * 6), base.y + 2), 330);
    },
    hiss(x, y) {
        const host = this.el('kt-pot-hop');
        if (!host || this.phase !== 'potzoom') return;
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(0.55)`);
        g.innerHTML = `<g class="kt-hiss">${KitchenSteamPaint.image(1)}</g>`;
        g.firstElementChild.addEventListener('animationend', () => g.remove());
        host.appendChild(g);
    },
    // Подбросить n ближних к мешалке кусков: h — высота (1 — обычная).
    hopChunk(S, n, h) {
        const host = this.el('kt-pot-hop'), L = (this.chunks || []).filter(c => !c.hop && c.t);
        if (!host || !S.E) return;
        const b = this.stirGeo().box, d = c => Math.hypot(b.x + Math.cos(c.a) * c.r * b.rx - S.E.x, (b.y + Math.sin(c.a) * c.r * b.ry - S.E.y) * 3);
        L.sort((p, q) => d(p) - d(q)).slice(0, n).forEach((c, i) => { c.hop = { t: -i * 0.05, h: (15 + Math.random() * 9) * (h || 1), v: 260 + Math.random() * 260 }; host.appendChild(c.el); });
    },
    hopTick(dt, g) {
        const b = g.box;
        (this.chunks || []).forEach(c => {
            const H = c.hop;
            if (!H) return;
            H.t += dt;
            const T = 0.34 + H.h * 0.012, u = Math.max(0, Math.min(1, H.t / T)), x = b.x + Math.cos(c.a) * c.r * b.rx, y = b.y + Math.sin(c.a) * c.r * b.ry;
            c.rot += H.v * dt;
            this.put(c.el, 'transform', `translate(${x.toFixed(1)} ${(y - H.h * 4 * u * (1 - u)).toFixed(1)}) rotate(${c.rot.toFixed(0)}) scale(${(c.s * (1 + 0.25 * Math.sin(Math.PI * u))).toFixed(2)})`);
            if (u < 1) return;
            c.hop = null; c.t = performance.now();
            const host = this.el('kt-pot-chunks'), q = KITCHEN_ART.potToScene(this.potAt || 'stove', { x, y });
            if (host) host.appendChild(c.el);
            this.potRing(q.x, q.y, 0.7); this.fleck({ x, y }, 60, 60);
        });
    },
    // Пена поверх супа: v — густота.
    foam(v, g, a) {
        this.put('kt-foam', 'opacity', v.toFixed(2));
        if (!g || v <= 0) return;
        const b = g.box;
        this.put('kt-foam', 'transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) scale(${b.rx.toFixed(1)} ${b.ry.toFixed(1)})`);
        this.put('kt-foam-rot', 'transform', `rotate(${(a * 57.3).toFixed(0)})`);
    },

    // ================= МЕХАНИЗМ =================
    // Палец водит — рукоять догоняет, маховик держит ход сам. Большая
    // шестерня — на рукояти, малая — навстречу, лопасти — в супе.
    crankTick(S, g, dt, now, sw) {
        if (S.gone) return;
        const A = S.anim, T = this.stirTool, rim = this.stirRim();
        let off = 0;
        if (A) {
            A.t += dt;
            if (A.kind === 'in') {
                // Сверху на борт: стук и один отскок.
                const u = A.t / 0.34;
                off = u < 1 ? -120 * (1 - u * u) : -7 * Math.abs(Math.sin((u - 1) * 3.6)) * Math.exp(-(u - 1) * 3);
                S.op = Math.min(1, A.t / 0.12);
                if (u >= 1 && !S.plop) { S.plop = true; this.potKick(2.4, 0.5); if (typeof Haptics !== 'undefined') Haptics.impact('rigid'); }
                if (u > 2.6) S.anim = null;
            } else {
                const u = Math.min(1, A.t / 0.7), e = u * u * (3 - 2 * u);
                off = -150 * e; S.op = 1 - Math.max(0, (u - 0.75) * 4);
                if (u >= 1) { S.gone = true; S.anim = null; this.setOpacity('kt-spoon', 0); this.stirLeave(); return; }
            }
        }
        const v = Math.max(this.flow || 0, this.coachStir ? 0.3 : 0);
        S.w = 9.5 * v; S.ph += S.w * dt; S.v.x = Math.cos(S.ph) * 6 * v; S.sub = A ? -1 : 1;
        S.E = { x: g.cx, y: g.cy };
        this.put('kt-spoon-pose', 'transform', `translate(${rim.x.toFixed(1)} ${(rim.y + off + (v > 0.2 ? Math.sin(now * 0.05) * 0.3 * v : 0)).toFixed(1)})`);
        this.put('kt-spoon', 'opacity', S.op.toFixed(2));
        const d = S.ph * 57.3;
        this.put('kt-rig-g0', 'transform', `rotate(${d.toFixed(0)})`); this.put('kt-rig-arm', 'transform', `rotate(${(d - 40).toFixed(0)})`);
        this.put('kt-rig-g1', 'transform', `rotate(${(-d * T.big.n / T.small.n + 9).toFixed(0)})`);
        [0, 1].forEach(i => {
            const a = S.ph * 0.8 + i * Math.PI, x = g.cx + Math.cos(a) * g.box.rx * 0.6, y = g.cy + Math.sin(a) * g.ay * 1.1;
            this.put('kt-rig-b' + i, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(0.35 + 0.65 * Math.abs(Math.sin(a))).toFixed(2)} 1)`);
            this.put('kt-rig-b' + i, 'opacity', A && (A.kind === 'out' || !S.plop) ? '0' : '1');
            if (v > 0.35 && now - (S['k' + i] || 0) > 170) { S['k' + i] = now; const q = KITCHEN_ART.potToScene(this.potAt || 'stove', { x, y }); this.potRing(q.x, q.y, 0.7); if (v > 0.7) this.fleck({ x, y }, 50, 60); }
        });
    }
});
