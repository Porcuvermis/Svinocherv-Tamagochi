// ================= ТЩЕСЛАВИЕ: КОШЕЛЁК-ЖЕТОН =================
// Число целых жетонов и жетон-шкала на десять долек (рисунок —
// PRIDE_UI.purse, кольцо — TokenArt.ring). Здесь — КАК поцелуи в неё
// ссыпаются.
//
// ---------- ПОЧЕМУ ССЫПАНИЕ ТОЛЬКО ПОСЛЕ ФИНИША ----------
// Поцелуи выхода — ещё не деньги: начисляет их ядро по итогу (инвариант 2),
// а уйти с дорожки посреди выхода значит всё собранное потерять. Если бы
// шкала заполнялась на ходу, игрок видел бы жетоны, которые потом исчезают.
// Поэтому на дорожке шкала стоит, копится только бирка «+N», а после
// финиша начисленное ссыпается в жетон по дольке — и бирка тает ровно на
// столько, на сколько растёт шкала.
//
// ---------- ВРЕМЯ — ТОЛЬКО АНИМАЦИЯ ----------
// Деньги уже лежат в состоянии целиком в момент начисления; здесь отстаёт
// лишь ПОКАЗ (инвариант 1: таймер только для анимации). Траты не
// анимируются: показ просто прыгает вниз — «кошелёк похудел медленно»
// читалось бы как торможение покупки.
//
// Продолжение PrideMinigame (pride.js), подключается после pride-show.js.
Object.assign(PrideMinigame, {

    PURSE: {
        POUR_MS: 1600,   // на сколько растягивается одно ссыпание целиком
        STEP_MIN: 35,    // мс на дольку, не быстрее — иначе это не ссыпание, а прыжок
        STEP_MAX: 110,   // и не медленнее: пять поцелуев не должны ползти секунду
        POP_MS: 240,     // жетон сложился: шкала горит целой, ссыпание ждёт
        FLY_MS: 320,     // целый жетон перелетает к числу
        BUMP_MS: 260,    // число подскакивает, приняв жетон
        HOLD_MS: 450,    // после финиша: сперва табличка итога, потом ссыпание
        KEEP_TOKENS: 3   // при огромной сумме анимируются последние три жетона
    },

    purseAnim: null,

    purseRate() {
        const r = ECONOMY.exchange && ECONOMY.exchange.pride_kiss;
        return (r && r.per) || 10;
    },

    // Всё в поцелуях: жетон = rate поцелуев. Так шкала и число — одно
    // непрерывное значение, и ссыпание через границу жетона ничем не
    // отличается от ссыпания внутри него.
    purseTarget() {
        return GameState.currency('pride_token') * this.purseRate() + GameState.currency('pride_kiss');
    },

    purseState() {
        if (!this.purseAnim) this.purseAnim = { shown: null, hold: 0, next: 0, step: 0, popAt: -1e9, base: 0, raf: null };
        return this.purseAnim;
    },

    // Сколько показывать СЕЙЧАС: число, долька, фазы вспышки/перелёта/подскока.
    purseView(now) {
        const P = this.purseState(), C = this.PURSE, per = this.purseRate();
        if (P.shown == null) P.shown = this.purseTarget();
        const t = now - P.popAt;
        const v = { tokens: Math.floor(P.shown / per), fill: P.shown % per };
        if (t < C.POP_MS) {
            // Только что сложился: шкала горит ЦЕЛОЙ, число ещё старое.
            v.pop = t / C.POP_MS; v.tokens -= 1;
        } else if (t < C.POP_MS + C.FLY_MS) {
            // Перелетает: шкала под ним уже пустая (или копит следующий),
            // число примет жетон, когда тот долетит.
            v.fly = (t - C.POP_MS) / C.FLY_MS; v.tokens -= 1;
        } else if (t < C.POP_MS + C.FLY_MS + C.BUMP_MS) {
            v.bump = (t - C.POP_MS - C.FLY_MS) / C.BUMP_MS;
        }
        return v;
    },

    purseBusy(now) {
        const P = this.purseState(), C = this.PURSE;
        return P.shown < this.purseTarget() || now - P.popAt < C.POP_MS + C.FLY_MS + C.BUMP_MS;
    },

    // Вызывается из renderHud: всё, что меняет кошелёк, так или иначе
    // перерисовывает счёт, — отдельной подписки на валюту не нужно.
    purseKick() {
        const P = this.purseState();
        const target = this.purseTarget();
        // Трата (или первый показ) — сразу, без анимации.
        if (P.shown == null || target < P.shown) { P.shown = target; P.popAt = -1e9; }
        if (P.raf || !this.purseBusy(performance.now())) return;
        P.raf = requestAnimationFrame((now) => this.purseTick(now));
    },

    // Начислили за выход: запомнить, откуда пошло ссыпание (по нему тает
    // бирка «+N»), и подержать паузу, пока выскакивает табличка итога.
    purseAwarded() {
        const P = this.purseState();
        if (P.shown == null) P.shown = this.purseTarget();
        P.base = P.shown;
        P.hold = performance.now() + this.PURSE.HOLD_MS;
        P.step = 0;
    },

    purseTick(now) {
        const P = this.purseState(), C = this.PURSE, per = this.purseRate();
        P.raf = null;
        if (!this.screenElement || !this.screenElement.classList.contains('active')) return;
        const target = this.purseTarget();
        if (target < P.shown) P.shown = target;
        const diff = target - P.shown;
        if (diff > 0 && now >= P.hold && now - P.popAt >= C.POP_MS && now >= P.next) {
            // Огромная сумма (отладка, пачинко алчности) — целые жетоны сверх
            // последних трёх кладутся сразу, иначе ссыпание шло бы минуту.
            const keep = C.KEEP_TOKENS * per;
            if (diff > keep + per) {
                P.shown += Math.floor((diff - keep) / per) * per;
                P.popAt = now - C.POP_MS - C.FLY_MS;      // сразу подскок числа
                P.step = 0;
            }
            // Темп выбирается на всё ссыпание разом: одинаковое время на
            // дольку от начала до конца, а не «быстро, потом еле-еле».
            if (!P.step) P.step = Math.max(C.STEP_MIN, Math.min(C.STEP_MAX, C.POUR_MS / (target - P.shown)));
            P.shown += 1;
            P.next = now + P.step;
            if (P.shown % per === 0) P.popAt = now;
        }
        if (P.shown >= target) P.step = 0;
        this.renderPurse();
        if (this.purseBusy(now)) P.raf = requestAnimationFrame((n) => this.purseTick(n));
    },

    purseStop() {
        const P = this.purseState();
        if (P.raf) cancelAnimationFrame(P.raf);
        P.raf = null;
        // При следующем открытии показ берётся заново с настоящего значения.
        P.shown = null;
        P.popAt = -1e9;
    },

    // Разметка кошелька (и бирки прибавки на дорожке) для текущей фазы.
    // Пусто, когда кошелька на экране нет.
    purseMarkup() {
        if (this.phase === 'change' || this.phase === 'count' || this.phase === 'idle') return '';
        const v = this.purseView(performance.now());
        if (this.phase !== 'run' && this.phase !== 'done') {
            if (this.storeOpen) return '';
            const L = this.roomLayout();
            return PRIDE_UI.purse(L.purse.x, L.purse.y, v);
        }
        const V = this.vis(), x = V.x0 + 4, top = V.y0 + 8;
        const pw = PRIDE_UI.purseWidth(v.tokens);
        let out = PRIDE_UI.purse(x, top, v, pw);
        if (!this.params.pays) return out;
        // Бирка: на дорожке — сколько поцелуев собрано, после начисления —
        // сколько ещё не ссыпалось в жетон. Дотаяла — бирки нет.
        let gain = this.kisses;
        if (this.phase === 'done' && this.awardedKisses != null) {
            const P = this.purseState();
            gain = Math.max(0, this.awardedKisses - Math.max(0, P.shown - P.base));
            if (!gain && this.awardedKisses > 0) return out;
        }
        const D = PALETTE.dressing, C = PALETTE.redCarpet;
        const gx = x + pw + PRIDE_UI.PURSE_OVER + 6, gw = 44 + String(gain).length * 11;
        out += `<g transform="translate(${gx},${top + 5})">
            <rect x="0" y="0" width="${gw}" height="24" rx="12" fill="${C.night[900]}" opacity="0.82"
                  stroke="${D.brass[500]}" stroke-width="${STROKE.detail}"/>
            <text x="${gw - 28}" y="17" text-anchor="end" font-size="16" font-weight="800"
                  fill="${gain > 0 ? D.bulb.body : D.ivory[700]}" style="font-variant-numeric:tabular-nums">+${gain}</text>
            ${PRIDE_UI.lips(gw - 15, 12, 0.6)}</g>`;
        return out;
    },

    // Перерисовка одного кошелька, не трогая остальной счёт: табличка итога
    // рядом держит css-анимацию выскакивания, и полная перерисовка
    // перезапускала бы её на каждой дольке.
    renderPurse() {
        const host = this.hudEl && this.hudEl.querySelector('.pr-purse-host');
        if (host) host.innerHTML = this.purseMarkup();
    }
});
