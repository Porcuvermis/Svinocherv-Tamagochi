// ================= ЧРЕВОУГОДИЕ: ПИЩЕБЛОК ВМОРОЖЕН В ПОЛКУ =================
// План 35, п. 1.3. Морозилка заросла инеем, и кирпич сидит в этой шубе по
// самые края: ниша — в фоне, кромка поверх него — здесь, в svg (рисунок —
// kitchen-ice-paint.js, крошка и пыль — kitchen-ice-fx.js).
//
//   • ТЯНУТ — иней трещит: кромка раскалывается на куски, они расходятся,
//     в шубу бегут трещины; на каждой четверти пути щелчок и крошка.
//     Отпустили раньше — всё садится на место.
//   • ВЫРВАЛИ — те же куски, что держали кирпич, летят наружу, а в шубе
//     остаётся пустая ниша с рваным краем.
//   • ТАПНУЛИ — то же само за ICE.tap: доска решает сразу, кирпич просто
//     вылетает чуть позже остальных. Передумали, пока трещит, — не летит.
//   • ВЕРНУЛИ — вмораживается СРАЗУ: удар, куски схлопываются со всех
//     сторон за четверть секунды, кирпич седеет от холода.
//
// Порог отрыва маленький, чтобы перетаскивание одним движением (как у
// остальных продуктов) работало как прежде: хруст случается на первом же
// сантиметре пути.
Object.assign(GluttonyMinigame, {
    ICE: {
        pull: 46,            // точек стейджа до отрыва
        tap: 0.3,            // сколько трещит от тапа, с
        give: 0.24,          // какую долю хода пальца кирпич проходит, пока держится
        snaps: [0.12, 0.36, 0.6, 0.82],                       // где щёлкает
        spots: [[-38, 20], [38, -12], [-12, 27], [30, 24]]    // откуда сыплется
    },

    // Точка кирпича → стейдж; u — точек стейджа на единицу продукта.
    iceAt(src) {
        const q = this.homeAt(src), u = q.s * KITCHEN_ART.ITEM;
        return { u, p: (a, b) => ({ x: q.x + a * u, y: q.y + b * u }) };
    },
    icePieces(src) { return Array.from(src.querySelectorAll('.kt-ice-p')); },

    // ---------- ОДЕТЬ В ИНЕЙ ----------
    // Кирпич уже в узле (KITCHEN_ART.ingredient). Собирается ОДИН раз на
    // открытие холодильника, дальше узел только переключается классами:
    // пересборка полутора десятков картинок приходилась ровно на удар и
    // рвала кадр.
    //   в покое — цельная кромка (kt-ice-rim);
    //   kt-apart — вместо неё куски: тянут, трещит, нарастает;
    //   kt-holed — кирпича нет: видна ниша в фоне, осталась зона касания.
    iceDress(node) {
        const P = KitchenIcePaint, body = node.querySelector('.kt-body');
        if (!body || node.querySelector('.kt-ice')) return;
        const next = body.nextSibling, put = (html, cls, before) => {
            const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            g.setAttribute('class', cls);
            g.innerHTML = html;
            body.parentNode.insertBefore(g, before);
        };
        put(P.halo(), 'kt-ice', body);
        put(P.full(P.rim()), 'kt-ice kt-ice-rim', next);
        put(P.pieces(), 'kt-ice kt-ice-parts', next);
        put(P.cracks(), 'kt-ice', next);
        put(P.full(P.veil()), 'kt-ice kt-ice-veil', next);
        put(KITCHEN_ART.ghost('block'), 'kt-ice-hole', null);
        node.querySelector('.kt-ice-hole .kt-frost').remove();
        const gl = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        gl.innerHTML = P.glint();
        body.appendChild(gl);
        clearTimeout(this._beckonT);
        this._beckonT = setTimeout(() => this.iceBeckon(node), 1500);
    },
    // Зовёт: дёрнулся в инее, по стеклу пробежал блик, с кромки посыпалось.
    // Разовая анимация раз в несколько секунд — бесконечная красила бы всю
    // кухню каждый кадр (ловушка 37). Молчит, пока выбрано другое, пока
    // тянут и пока кирпича нет.
    iceBeckon(node) {
        clearTimeout(this._beckonT);
        if (!node.isConnected || this.phase !== 'fridge') return;
        this._beckonT = setTimeout(() => this.iceBeckon(node), 3400);
        const body = node.querySelector('.kt-body'), gl = node.querySelector('.kt-ice-glint');
        if (this.drag || this._air.size || node.dataset.where !== 'fridge' || node.classList.contains('kt-idle') || !body.animate) return;
        const t = (x, y, r) => ({ transform: `translate(${x}px, ${y}px) rotate(${r}deg)` });
        body.animate([t(0, 0, 0), t(-1.6, 0.6, -1.2), t(1.8, -0.4, 1.4), t(-1.2, 0.3, -0.9), t(0.7, 0, 0.5), t(0, 0, 0)], { duration: 420, easing: 'linear' });
        gl.animate([{ transform: 'translateX(0)', opacity: 0 }, { opacity: 0.75, offset: 0.2 }, { opacity: 0.75, offset: 0.75 }, { transform: 'translateX(125px)', opacity: 0 }], { duration: 760, delay: 120, easing: 'ease-in-out' });
        const A = this.iceAt(node), X = KitchenIceFx;
        [[-22, -24], [30, -24], [48, -4]].forEach(([x, y]) => {
            const q = A.p(x, y);
            X.shards(1, q.x, q.y, { dir: Math.PI / 2, spread: 0.5, v: 40, s: 11, w: 20 * A.u, ttl: 0.6 });
            X.snow(3, q.x, q.y, { v: 26, w: 24 * A.u, ttl: 0.8 });
        });
    },
    // Ниша вместо инеевого силуэта: кирпич не взяли, а вырвали.
    iceHollow(node) {
        this.iceStop(node);
        this.iceCalm(node);
        node.classList.add('kt-holed');
    },
    // Позу напряжения снять разом, без анимации.
    iceCalm(node) {
        node.classList.remove('kt-apart');
        node.querySelectorAll('.kt-ice-p, .kt-body').forEach(n => { n.style.transform = ''; });
        node.querySelectorAll('.kt-crack').forEach(n => n.setAttribute('opacity', 0));
    },
    // frost/unfrost кирпича (gluttony-cook.js).
    iceFrost(node) {
        node.dataset.where = 'lifted';
        node.classList.remove('kt-appear', 'kt-idle');
        if (!this._iceWait) this.iceHollow(node);      // ещё трещит — ниша откроется, когда вырвется
    },
    iceUnfrost(node) {
        node.dataset.where = 'fridge';
        node.classList.remove('kt-holed');
        if (!this._airQuiet) this.iceSeal(node);
        this.shelfSync();
    },

    // ---------- ТЯНУТ ----------
    startUnstick(e, node, key) {
        this.iceStop(node);
        node.classList.add('kt-strain');
        this.drag = { kind: 'unstick', key, source: node, from: this.toStage(e), k: 0, dx: 0, dy: 0, step: 0, pid: this._pid };
        this.iceHold();
    },
    strain(d, p) {
        d.dx = p.x - d.from.x;
        d.dy = p.y - d.from.y;
        const dist = Math.hypot(d.dx, d.dy);
        if (dist >= this.TAP_PX) d.far = 1;
        d.k = dist / this.ICE.pull;
        if (d.k >= 1) this.unstick(d, p);
    },
    // Дрожь и трещины — своим циклом, а не из движения пальца: замерший
    // палец держит лёд в напряжении, и он продолжает подрагивать.
    iceHold() {
        const step = () => {
            const d = this.drag;
            if (!d || d.kind !== 'unstick') return;
            const g = this.ICE.give / this.iceAt(d.source).u;
            this.icePose(d.source, d.dx * g, d.dy * g, d.k);
            d.step = this.iceSnaps(d.source, d.k, d.step);
            requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    },
    // Поза напряжённого льда: k — 0 спокоен, 1 — сейчас лопнет.
    icePose(src, dx, dy, k) {
        const j = () => (Math.random() - 0.5) * k * k * 2, f = v => v.toFixed(2), P = KitchenIcePaint.parts();
        src.classList.toggle('kt-apart', k > 0.04);
        const body = src.querySelector('.kt-body');
        if (body) body.style.transform = `translate(${f(dx + j())}px, ${f(dy + j())}px) rotate(${f(dx * 0.35 + j() * 0.6)}deg) scale(${f(1 - k * 0.03)}, ${f(1 + k * 0.05)})`;
        // Куски расходятся от кирпича — щели между ними и есть трещины.
        this.icePieces(src).forEach(n => {
            const i = +n.dataset.id, o = P[i].out, w = k * (1.2 + (i % 3) * 0.7) + k * k * 2;
            n.style.transform = `translate(${f(o[0] * w + dx * 0.2 + j())}px, ${f(o[1] * w + dy * 0.12 + j())}px) rotate(${f(k * (i % 2 ? 3 : -3) + j())}deg)`;
        });
        src.querySelectorAll('.kt-crack').forEach((n, i) => {
            const t = Math.max(0, Math.min(1, (k * 1.25 - i * 0.09) / 0.4));
            n.setAttribute('opacity', t > 0 ? 1 : 0);
            Array.from(n.children).forEach(c => c.setAttribute('stroke-dashoffset', f(1 - t)));
        });
    },
    // Щелчки по дороге: крошка из свежей трещины, толчок, отдача.
    iceSnaps(src, k, step) {
        const S = this.ICE.snaps;
        while (step < S.length && k >= S[step]) {
            const A = this.iceAt(src), at = this.ICE.spots[step], q = A.p(at[0], at[1]), X = KitchenIceFx;
            X.shards(4 + step * 2, q.x, q.y, { dir: -Math.PI / 2, spread: 1.7, v: 200 + step * 60, s: 17 + step * 3, ttl: 0.6, w: 20 * A.u });
            X.dust(2 + step, q.x, q.y, { dir: -1.5, spread: 1.6, v: 70, s: 30, ttl: 0.55 });
            X.snow(4 + step * 2, q.x, q.y, { v: 90, w: 24 * A.u, ttl: 0.8 });
            this.iceShake(0.8 + step * 0.5, 0);
            if (typeof Haptics !== 'undefined') Haptics.impact(step < 2 ? 'light' : 'rigid', true);
            step++;
        }
        return step;
    },

    // ---------- ОТОРВАЛСЯ ----------
    unstick(d, p) {
        const src = d.source, l = Math.hypot(d.dx, d.dy) || 1;
        src.classList.remove('kt-strain');
        this.iceBreak(src, [d.dx / l, d.dy / l]);
        this.liftFromShelf(p, src, d.key);
    },
    // Палец отпустил. Тапнули — трещит и вылетает само; тянули, но не
    // дотянули — лёд схватывается обратно.
    unstrain(d) {
        const src = d.source;
        src.classList.remove('kt-strain');
        if (d.far) { this.iceHeal(src); return; }
        this._iceWait = true;
        this.liftFromShelf(this.sceneToStage(this.nodePos(src)), src, d.key);
        this._iceWait = false;
        const h = this.drag, f = h.air;
        this.drag = null;
        f.wait = this.ICE.tap;
        f.step = d.step;
        f.node.style.visibility = 'hidden';
        src.classList.add('kt-strain');
        this.tossToBoard(h);
    },
    // Кадр ожидания (airFrame): лёд трещит, кирпич ещё в нём.
    iceWait(f, dt) {
        f.wait -= dt;
        if (f.wait <= 0) { this.iceGo(f); return; }
        const k = 1 - f.wait / this.ICE.tap;
        this.icePose(f.src, 0, 7 * k * k, k);
        f.step = this.iceSnaps(f.src, k, f.step);
    },
    iceGo(f, quiet) {
        f.wait = 0;
        f.node.style.visibility = '';
        f.src.classList.remove('kt-strain');
        if (!quiet) this.iceBreak(f.src, [0, 1]);
        this.iceHollow(f.src);
    },
    // Передумали, пока трещало: никуда не летел.
    iceStay(f) {
        f.wait = 0;
        this._air.delete(f.key);
        f.node.remove();
        f.src.classList.remove('kt-strain');
        f.src.dataset.where = 'fridge';
        this.iceHeal(f.src);
        this.shelfSync();
    },

    // Иней лопнул. dir — куда рванули.
    iceBreak(src, dir) {
        const X = KitchenIceFx, A = this.iceAt(src), u = A.u, R = Math.random, up = -Math.PI / 2;
        X.hush();
        const c = A.p(1, 6);
        X.flash(c.x, c.y, 170 * u, 0.9, 0.18);
        X.dust(10, c.x, c.y, { dir: up, spread: 3.1, v: 260, s: 50 * u, w: 96 * u, h: 50 * u, ttl: 0.95, a: 0.95 });
        // Те же куски, что держали кирпич: наружу и к игроку, потом вниз.
        KitchenIcePaint.parts().forEach(p => {
            const q = A.p(p.at[0], p.at[1]), v = 150 + R() * 190;
            X.piece(p, q.x, q.y, u, 0, { vx: p.out[0] * v + dir[0] * 80, vy: p.out[1] * v * 0.8 - 110 - R() * 130 + dir[1] * 60, vr: (p.out[0] || 0.4) * (3 + R() * 6), grow: 0.35 });
        });
        X.shards(30, c.x, c.y, { dir: up, spread: 1.6, v: 600, s: 22, w: 96 * u, h: 56 * u, ttl: 1 });
        X.shards(12, c.x, c.y, { dir: Math.atan2(dir[1], dir[0]), spread: 0.9, v: 420, s: 30, w: 70 * u, h: 30 * u, ttl: 0.9 });
        X.snow(34, c.x, c.y, { v: 260, w: 100 * u, h: 60 * u, ttl: 1.3 });
        // Дотрескивает: с края ниши ещё сыплется, когда кирпич уже в руке.
        [[90, -46, 6], [170, 40, -14], [260, -8, -26], [380, 20, -26]].forEach(([ms, x, y], i) => X.at(ms, () => {
            const q = A.p(x, y);
            X.shards(6 - i, q.x, q.y, { dir: -up, spread: 0.9, v: 90, s: 15, w: 26 * u, ttl: 0.7, floor: A.p(0, 36).y });
            X.snow(5, q.x, q.y, { v: 40, w: 30 * u, ttl: 0.9 });
            if (typeof Haptics !== 'undefined') Haptics.tick();
        }));
        this.iceShake(4, 2.5);
        if (typeof Haptics !== 'undefined') { Haptics.impact('heavy', true); Haptics.burst('rigid', 4, 36); }
        if (typeof KitchenRoomFx !== 'undefined') KitchenRoomFx.exhale();
    },

    // Не дотянули (или передумали): куски садятся, трещины затягиваются.
    iceHeal(src) {
        const body = src.querySelector('.kt-body'), done = () => { if (!src.classList.contains('kt-strain')) src.classList.remove('kt-apart'); };
        if (body) body.style.transform = '';
        this.icePieces(src).forEach(n => {
            const from = n.style.transform;
            n.style.transform = '';
            if (from && n.animate) n.animate([{ transform: from }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(0.3, 0.9, 0.4, 1)' });
        });
        setTimeout(done, 210);
        src.querySelectorAll('.kt-crack').forEach(n => {
            const was = +n.getAttribute('opacity');
            n.setAttribute('opacity', 0);
            if (was && n.animate) n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-in' });
        });
        const c = this.iceAt(src).p(1, 4);
        KitchenIceFx.snow(10, c.x, c.y, { v: 60, w: 110, h: 60, ttl: 0.8 });
        if (typeof Haptics !== 'undefined') Haptics.impact('soft', true);
    },

    // ---------- ВМОРОЗИЛСЯ ----------
    // Мощно и СРАЗУ (игрок): кирпич вбивается в нишу, и в тот же миг кромка
    // смыкается на нём кусок за куском — вразнобой, а не волной: волна
    // читалась медленным ростом. Куски — Web Animations: у каждого свой срок.
    iceSeal(node) {
        const X = KitchenIceFx, A = this.iceAt(node), u = A.u, up = -Math.PI / 2, H = typeof Haptics !== 'undefined' ? Haptics : null;
        const c = A.p(1, 5), P = KitchenIcePaint.parts(), R = Math.random;
        const go = (n, frames, o) => { if (n && n.animate) n.animate(frames, Object.assign({ fill: 'backwards' }, o)); };
        X.hush();
        node.classList.add('kt-apart');
        this.iceShake(2, 5);
        if (H) { H.impact('heavy', true); H.burst('rigid', 5, 38); }
        go(node.querySelector('.kt-body'), [
            { transform: 'scale(1.1)' }, { transform: 'scale(0.95, 0.9)', offset: 0.3 }, { transform: 'scale(1.02, 1.03)', offset: 0.65 }, { transform: 'none' }
        ], { duration: 260, easing: 'ease-out' });
        // Воздух из ниши выбивает наружу вместе со снегом.
        X.dust(9, c.x, c.y, { dir: up, spread: 3.1, v: 420, s: 44 * u, w: 90 * u, h: 50 * u, ttl: 0.8, a: 1 });
        X.shards(18, c.x, c.y, { dir: up, spread: 1.8, v: 520, s: 20, w: 104 * u, h: 64 * u, ttl: 0.8 });
        this.icePieces(node).forEach((n, i) => {
            const p = P[+n.dataset.id], delay = 30 + (i * 5 % P.length) * 11;
            go(n, [
                { transform: `translate(${p.out[0] * 26}px, ${p.out[1] * 22}px) rotate(${i % 2 ? 24 : -24}deg) scale(0.5)`, opacity: 0 }, { opacity: 1, offset: 0.2 },
                { transform: `translate(${-p.out[0] * 3}px, ${-p.out[1] * 3}px) scale(1.12)`, offset: 0.55 }, { transform: 'scale(0.97)', offset: 0.78 }, { transform: 'none' }
            ], { duration: 190, delay, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' });
            X.at(delay + 95, () => {
                const q = A.p(p.at[0], p.at[1]);
                X.shards(2, q.x, q.y, { dir: Math.atan2(p.out[1], p.out[0]), spread: 0.9, v: 260, s: 17, w: 20 * u, ttl: 0.6 });
                X.snow(2, q.x, q.y, { v: 110, w: 24 * u, ttl: 0.9 });
            });
        });
        // Кирпич седеет от холода и медленно проступает обратно.
        go(node.querySelector('.kt-ice-veil'), [{ opacity: 0, transform: 'none' }, { opacity: 1, transform: 'none', offset: 0.3 }, { opacity: 0, transform: 'none' }], { duration: 620, delay: 60 });
        // Схватилось: второй удар, с потолка сыплется снег, выдох холода.
        X.at(330, () => {
            node.classList.remove('kt-apart');
            X.snow(30, c.x, A.p(0, -34).y, { v: 90, w: 140 * u, h: 20 * u, ttl: 1.5 });
            X.dust(5, c.x, A.p(0, 30).y, { dir: -up, spread: 1.4, v: 120, s: 40 * u, w: 110 * u, ttl: 0.9, a: 0.8 });
            this.iceShake(2.5, 1.5);
            if (H) H.impact('heavy', true);
            if (typeof KitchenRoomFx !== 'undefined') KitchenRoomFx.exhale();
        });
    },
    // Тронули, пока смыкается: иней сразу стоит целиком и трещит как готовый.
    iceStop(node) {
        KitchenIceFx.hush();
        node.classList.remove('kt-apart');
        node.querySelectorAll('.kt-ice-p, .kt-body, .kt-ice-veil').forEach(n => { if (n.getAnimations) n.getAnimations().forEach(a => a.cancel()); });
    },

    // ---------- В ПОЛЁТЕ И НА ДОСКЕ ----------
    // За кирпичом тянется холод: снег сыплется, пока он движется.
    iceTrail(f, dt) {
        f.trail = (f.trail || 0) + Math.min(40, Math.hypot(f.vx, f.vy) * dt);
        while (f.trail > 26) {
            f.trail -= 26;
            KitchenIceFx.snow(2, f.x, f.y, { v: 50, w: 70 * f.s, h: 30 * f.s, ttl: 0.7 });
            if (Math.random() < 0.5) KitchenIceFx.dust(1, f.x, f.y, { dir: -1.5, v: 30, s: 40 * f.s, w: 50 * f.s, ttl: 0.6, a: 0.55 });
        }
    },
    // Ледяной кирпич о доску: стукнул и рассыпал остатки льда.
    iceThud(at) {
        const u = at.s * KITCHEN_ART.ITEM, y = at.y + 30 * u, X = KitchenIceFx;
        [[-34, Math.PI + 0.6], [30, -0.6]].forEach(([x, dir]) => {
            X.shards(7, at.x + x * u, y, { dir, spread: 0.5, v: 300, s: 15, w: 20 * u, ttl: 0.6, floor: y + 4 });
            X.dust(3, at.x + x * u, y, { dir, spread: 0.4, v: 170, s: 34, ttl: 0.6 });
        });
        X.snow(12, at.x, y, { v: 130, w: 70 * u, ttl: 0.8 });
        if (typeof Haptics !== 'undefined') Haptics.impact('heavy', true);
    },
    // Толчок всей картинки: svg и холсты кухни под ним одним движением.
    // Края прячет рамка-пирог.
    iceShake(x, y) {
        [this.svgEl, document.getElementById('kt-bg')].forEach(n => {
            if (!n || !n.animate) return;
            const f = [0, 1, -0.75, 0.5, -0.3, 0.12, 0];
            n.animate(f.map((k, i) => ({ transform: `translate(${(x * k * (i % 3 ? 1 : 0.6)).toFixed(1)}px, ${(y * k).toFixed(1)}px)` })), { duration: 60 + 44 * Math.max(x, y) + 60, easing: 'linear' });
        });
    }
});
