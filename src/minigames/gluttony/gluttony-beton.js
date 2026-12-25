// ================= ЧРЕВОУГОДИЕ: СТРОИТЕЛЬНЫЙ МИКСЕР =================
// План 35, п. 2.10. Продолжение GluttonyMinigame: палец и сама кастрюля для
// последней ступени. Что и когда ломается — KitchenBetonShow.
//
//   держат    — мотор схватывает, идёт время постановки;
//   отпустили — миксер тарахтит вхолостую, кастрюля встаёт на конфорку;
//   взлетели  — дальше палец не нужен: миксер вырвался из рук.
//
// Пока идёт разгром, ложки в svg нет — миксер на холсте; кастрюля остаётся
// в svg и двигается той же группой, что качает её на других ступенях.
Object.assign(GluttonyMinigame, {
    potLost: 0,            // сколько супа выплеснуто (0…1): уровень — potLevel

    // Стоит в кастрюле и ждёт: чуть покачивается. Палец лёг раньше, чем
    // миксер опустился, — заводится, как только встанет.
    betonIdle(S, dt, now) {
        if (this.betonHeld && !this.betonOn) { this.betonOn = true; requestAnimationFrame(() => this.betonStart()); }
        return { th: Math.sin(now / 700) * 1.6 };
    },
    betonDown(e) {
        e.preventDefault();
        if (this.stirDone) return;
        this.drag = { kind: 'stir', pid: e.pointerId };
        this.betonHeld = true;
        if (KitchenBetonShow.game) KitchenBetonShow.held = true;
        if (typeof Haptics !== 'undefined') Haptics.tick();
        this.touched();
        this.pourLoop();
    },
    betonUp() {
        this.betonHeld = false;
        if (KitchenBetonShow.game) KitchenBetonShow.held = false;
    },
    betonStart() {
        const S = this.spoon;
        if (!S || this.phase !== 'potzoom' || this.stirDone) { this.betonOn = false; return; }
        S.gone = true; S.sub = -1;
        this.setOpacity('kt-spoon', 0); this.setOpacity('kt-hint', 0); this.setOpacity('kt-steam', 0); this.setOpacity('kt-bubbles', 0);
        this.soupColors(0);
        KitchenBetonShow.start(this);
        KitchenBetonShow.held = this.betonHeld;
        this.touched();
    },
    // Вырвался: ввод отобран до самой кормёжки.
    betonLoose() {
        this.stirDone = true;
        this.drag = null;
        this.betonHeld = false;
        this.stirSwings = this.STIR_SWINGS;
        this.soupTo = 1;
        this.touched();
    },
    // Кастрюля: середина дна в точках стейджа и наклон.
    betonPot(p, k, away) {
        const b = KITCHEN_ART.POT_BASE, H = KitchenBetonShow.HOME;
        this.el('kt-pot-sway').style.visibility = away ? 'hidden' : '';
        this.put('kt-pot-sway', 'transform', `translate(${((p.x - H.x) / k).toFixed(2)} ${((p.y - H.y) / k).toFixed(2)}) rotate(${p.a.toFixed(2)} ${b.x.toFixed(1)} ${b.y.toFixed(1)})`);
    },
    // Накал конфорки: мигает от удара, потом гаснет — и видно, что стекло в
    // трещинах (накал лежит в svg поверх них).
    betonHob(v) { const n = this.el('kt-flame'); n.style.transition = 'none'; n.setAttribute('opacity', v); },
    betonLost(v) { this.potLost = v; this.updatePotLevel(); this.setOpacity('kt-bubbles', 0); },
    // Куски: улетели — и вернулись вместе с супом.
    betonChunks(on) {
        if (on) { this.buildChunks(); (this.chunks || []).forEach((c, i) => { c.at = performance.now() + i * 40; }); this.soupT = this.soupTo = 1; this.soupColors(1); return; }
        const host = this.el('kt-pot-chunks');
        if (host) host.innerHTML = '';
        this.chunks = [];
    },
    betonFinish() {
        this.betonOn = false;
        this.betonLost(0);
        this.setOpacity('kt-steam', 1); this.steamLevel(3);
        this.swirl.w = 0;
        this.stirLeave();
        // Камера ушла — следы теперь в самой выпечке, холст над фоном лишний.
        setTimeout(() => { if (this.phase === 'feed') KitchenWreck.wipe(); }, this.STIR_LEAVE.dip + KitchenRoomLayer.MOVE_MS + 400);
    },
    // Кухню закрыли или начали заново посреди разгрома.
    betonReset() {
        this.betonHeld = this.betonOn = false;
        this.potLost = 0;
        if (typeof KitchenBetonShow !== 'undefined') { KitchenBetonShow.game = null; KitchenBetonShow.full = false; }
        const n = this.el('kt-pot-sway'), f = this.el('kt-flame');
        if (n) n.style.visibility = '';
        if (f) f.style.transition = '';
    }
});
