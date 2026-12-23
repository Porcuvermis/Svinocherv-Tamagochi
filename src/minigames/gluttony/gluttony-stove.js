// ================= ЧРЕВОУГОДИЕ: ПЛИТА =================
// План 35, разд. 3. Продолжение GluttonyMinigame.
//
// Накал конфорки — картинки и css (kitchen-room-paint-heat.js, kitchen.css):
// здесь его не трогают. Здесь — пузырьки в кастрюле (п. 3.8): как только
// на раскалённой плите в кастрюле есть жидкость, со дна идут пузырьки —
// сначала тусклые точки в глубине, на подъёме растут и светлеют, у
// поверхности лопаются колечком. Задержки у всех разные и только
// положительные: включились разом — а пузырьков с каждой секундой больше,
// жидкость «нагревается» без единого таймера.
Object.assign(GluttonyMinigame, {
    BUBBLES: 16,

    buildBubbles() {
        const host = this.el('kt-bubbles');
        if (!host || host.childNodes.length) return host;
        const rng = KitchenRoomPaint.rng(4242), spec = PALETTE.kitchenScene.food.spec;
        let html = '';
        for (let i = 0; i < this.BUBBLES; i++) {
            const a = rng() * 6.28, d = 0.12 + Math.sqrt(rng()) * 0.7;
            const t = `animation-duration:${(1.5 + rng() * 1.2).toFixed(2)}s;animation-delay:${(0.3 + i * 0.22 + rng() * 0.5).toFixed(2)}s`;
            html += `<g class="kt-bub" data-u="${(Math.cos(a) * d).toFixed(3)}" data-v="${(Math.sin(a) * d).toFixed(3)}" data-s="${(0.65 + rng() * 0.7).toFixed(2)}">`
                + `<g class="kt-bub-dome" style="${t}"><circle r="1" fill="url(#kt-bub-g)"/>`
                + `<circle cx="-0.36" cy="-0.4" r="0.26" fill="${spec}" opacity="0.9"/></g>`
                + `<ellipse class="kt-bub-ring" rx="1" ry="0.4" fill="none" stroke="${spec}" stroke-width="0.24" style="${t}"/></g>`;
        }
        host.innerHTML = html;
        return host;
    },

    // Пузырьки идут за поверхностью: она поднимается с наливом.
    potBubbles(level) {
        const host = this.el('kt-bubbles');
        if (!host) return;
        const box = KITCHEN_ART.potSurfaceBox(level), flame = this.el('kt-flame');
        const on = !!box && !!flame && flame.classList.contains('on');
        if (!on) { if (host.classList.contains('on')) this.setOpacity('kt-bubbles', 0); return; }
        this.buildBubbles();
        const key = box.x.toFixed(1) + ',' + box.y.toFixed(1) + ',' + box.rx.toFixed(1);
        if (host.dataset.box !== key) {
            host.dataset.box = key;
            const flat = (box.ry / box.rx).toFixed(3);
            host.querySelectorAll('.kt-bub').forEach(b => {
                const r = box.rx * 0.06 * b.dataset.s;
                b.setAttribute('transform', `translate(${(box.x + b.dataset.u * box.rx).toFixed(1)} ${(box.y + b.dataset.v * box.ry).toFixed(1)}) scale(${r.toFixed(2)})`);
                b.lastElementChild.setAttribute('ry', flat);
            });
        }
        if (!host.classList.contains('on')) this.setOpacity('kt-bubbles', 1);
    }
});
