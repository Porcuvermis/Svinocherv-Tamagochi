// ================= 3D-ЧЕРВЬ: СТЕНД =================
// 🐞 → «3D-червь». Экран, где опытную модель можно покрутить пальцем,
// раздеть по слоям, потыкать и сравнить манеры рисования. Игра от него не
// зависит: в index.html подключён только этот файл, остальное доезжает по
// первому нажатию — запуск игры не тяжелеет ни на запрос.
//
// Жесты: палец — обойти кругом, два пальца (колесо) — ближе-дальше, тычок —
// ткнуть червя: плоть промнётся и качнётся, органы следом. Пока палец на
// экране, червь косится на него.

const Worm3DLab = {
    PARTS: ['worm3d-sim', 'worm3d-head', 'worm3d-body', 'worm3d-glsl', 'worm3d-kin', 'worm3d-gl'],
    // Метка сборки — с собственного адреса: деплой ставит её только в index.html.
    VER: (() => { const s = document.currentScript; return s && s.src.includes('?') ? s.src.slice(s.src.indexOf('?')) : ''; })(),
    on: false, worm: null, spin: false, vel: 0, full: false,

    load() {
        if (this.ready) return this.ready;
        const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'src/worm3d/worm3d-lab.css' + this.VER; document.head.appendChild(css);
        const styled = new Promise(r => { css.onload = css.onerror = r; });
        this.ready = this.PARTS.reduce((p, n) => p.then(() => PicLoad.script(`src/worm3d/${n}.js${this.VER}`)), styled);
        this.ready.catch(() => { this.ready = null; });     // отказ не запоминаем
        return this.ready;
    },

    async open() {
        if (this.on) return;
        this.on = true;
        try { await this.load(); } catch (e) { this.on = false; return; }
        if (!this.on) return;
        this.build();
        this.root.classList.add('active'); document.body.classList.add('w3-on');
        document.getElementById('game-container').classList.add('w3-open');
        // Сборка модели (сетки, шейдеры, первая укладка кишок) — доли
        // секунды, но кадр со словом «собираю» должен успеть показаться.
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (!this.worm) {
            try { this.worm = Worm3D.create(this.cv); } catch (e) { console.error(e); }
            this.wait.textContent = this.worm ? '' : 'Этот телефон не умеет WebGL 2';
            if (!this.worm) return;
        }
        // Внизу кнопки — червя поднимаем в середину свободного места.
        Object.assign(this.worm.cam, { yaw: 0.5, zoom: 1.12, rise: 1.12 });
        this.sync(); this.t0 = performance.now() - (this.past || 0) * 1000; this.dirty = true;
        this.raf = requestAnimationFrame(t => this.tick(t));
    },
    close() {
        if (!this.on) return;
        this.on = false; cancelAnimationFrame(this.raf); this.raf = 0;
        this.root.classList.remove('active'); document.body.classList.remove('w3-on');
        document.getElementById('game-container').classList.remove('w3-open');
        // Видеопамять возвращаем: мини-игры тоже держат свои холсты, а у
        // айфона их потолок общий.
        if (this.worm) { this.worm.destroy(); this.worm = null; this.root.remove(); this.root = null; this.past = 0; }
    },

    // Семь грехов и просто чувства: выражения мешаются, а не сменяются.
    FEELS: [['calm', 'Спокоен'], ['joy', 'Радость'], ['sad', 'Грусть'], ['awe', 'Изумлён'], ['fear', 'Страх'], ['disgust', 'Мерзко'], ['menace', 'Жуть']],
    MOODS: [ ['lust', 'Похоть'], ['gluttony', 'Обжорство'], ['sloth', 'Лень'], ['greed', 'Алчность'], ['pride', 'Гордыня'], ['wrath', 'Гнев'], ['envy', 'Зависть']],
    STYLES: [['draw', 'Рисунок'], ['paint', 'Живопись'], ['plain', 'Просто 3D']],
    LAYERS: [[0, 'Кожа'], [1, 'Мышцы'], [2, 'Органы'], [3, 'Скелет']],
    ACTS: [['crawl', 'Ползти'], ['jump', 'Прыжок'], ['full', 'Раздуть'], ['limp', 'Обмяк'], ['spin', 'Крутить']],
    LAIR: [['lair', 'Логово']],

    build() {
        if (this.root) return;
        const r = this.root = document.createElement('div'); r.id = 'w3-root';
        r.style.setProperty('--w3-ink', PALETTE.ink); r.style.setProperty('--w3-paper', PALETTE.plaster[200]); r.style.setProperty('--w3-hot', PALETTE.bile[400]); r.style.background = PALETTE.plaster[400];
        const row = (k, list) => `<div>${list.map(([v, n]) => `<button data-${k}="${v}">${n}</button>`).join('')}</div>`;
        r.innerHTML = `<div id="w3-wait">Собираю червя…</div><canvas></canvas><button id="w3-x" aria-label="Закрыть">✕</button>
            <div id="w3-bar">${row('mood', this.FEELS.slice(0, 4))}${row('mood', this.FEELS.slice(4))}${row('mood', this.MOODS.slice(0, 4))}${row('mood', this.MOODS.slice(4))}${row('act', this.ACTS)}${row('layer', this.LAYERS)}${row('style', this.STYLES).replace('</div>', row('act', this.LAIR).slice(5))}</div>`;
        document.getElementById('game-container').appendChild(r);
        this.cv = r.querySelector('canvas'); this.wait = r.querySelector('#w3-wait');
        r.querySelector('#w3-x').addEventListener('click', () => this.close());
        r.querySelector('#w3-bar').addEventListener('click', e => this.press(e.target.dataset || {}));
        this.hands();
    },

    press(d) {
        const w = this.worm; if (!w) return;
        if (d.style) w.style = d.style;
        if (d.layer) w.peel = +d.layer;
        if (d.mood) w.mood = d.mood;
        if (d.act === 'crawl') { w.sim.crawlOn = !w.sim.crawlOn; if (w.sim.crawlOn) w.sim.want = 1; }
        if (d.act === 'jump' && w.sim.tone > 0.5) w.sim.kick(5);
        if (d.act === 'full') this.full = !this.full;
        // Мышцы отпущены — дальше всё делает вес.
        if (d.act === 'limp') { w.sim.want = w.sim.want ? 0 : 1; w.sim.crawlOn = false; }
        if (d.act === 'lair') w.lair = !w.lair;
        if (d.act === 'spin') this.spin = !this.spin;
        this.dirty = true; this.sync();
    },
    sync() {
        const w = this.worm, is = { crawl: w.sim.crawlOn, full: this.full, limp: !w.sim.want, spin: this.spin, lair: w.lair };
        this.root.querySelectorAll('#w3-bar button').forEach(b => { const d = b.dataset; b.classList.toggle('on', d.style ? d.style === w.style : d.mood ? d.mood === w.mood : d.layer ? +d.layer === w.peel : !!is[d.act]); });
    },

    // ---------- ПАЛЬЦЫ ----------
    hands() {
        const P = new Map(); let moved = 0, gap = 0, t0 = 0;
        const box = () => this.cv.getBoundingClientRect();
        const look = e => { const b = box(); clearTimeout(this.calm); if (this.worm) this.worm.lookAt((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); };
        const spread = () => { const [a, b] = [...P.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
        this.cv.addEventListener('pointerdown', e => {
            e.preventDefault(); this.cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (P.size === 1) { moved = 0; t0 = performance.now(); this.vel = 0; this.held = true; look(e); } else if (P.size === 2) { gap = spread(); moved = 99; }
        });
        this.cv.addEventListener('pointermove', e => {
            const p = P.get(e.pointerId); if (!p || !this.worm) return;
            const dx = e.clientX - p.x, dy = e.clientY - p.y, cam = this.worm.cam, k = 390 / box().width; p.x = e.clientX; p.y = e.clientY;
            if (P.size === 2) { const g = spread(); cam.zoom = Math.max(0.7, Math.min(5, cam.zoom * g / (gap || g))); gap = g; this.dirty = true; return; }
            look(e); moved += Math.hypot(dx, dy) * k; if (moved < 6) return;
            // Вправо потянул — вправо повернулся: крутим предмет, не камеру.
            cam.yaw -= dx * k * 0.011; this.vel = -dx * k * 0.011; cam.pitch = Math.max(-1.2, Math.min(1.5, cam.pitch + dy * k * 0.008)); this.dirty = true;
        });
        const up = e => {
            if (!P.delete(e.pointerId)) return;
            if (P.size) { moved = 99; return; }
            this.held = false; this.calm = setTimeout(() => { if (this.worm) this.worm.lookAt(null); }, 1400);
            if (moved < 6 && performance.now() - t0 < 500 && this.worm) {
                const b = box(), hit = this.worm.pick((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
                if (hit) this.worm.poke(hit);
            }
        };
        this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
        this.cv.addEventListener('wheel', e => { e.preventDefault(); if (this.worm) { this.worm.cam.zoom = Math.max(0.7, Math.min(4, this.worm.cam.zoom * Math.exp(-e.deltaY * 0.0012))); this.dirty = true; } }, { passive: false });
    },

    // ---------- КАДР ----------
    // Рисуем только то, что изменилось: позу — 12 раз в секунду, камеру —
    // пока её ведут. Между рисунками телефон отдыхает.
    tick(t) {
        if (!this.on) return;
        this.raf = requestAnimationFrame(q => this.tick(q));
        const w = this.worm, now = this.past = (t - this.t0) / 1000, dt = Math.min(0.05, now - (this.last || now)); this.last = now;
        const b = this.cv.getBoundingClientRect(), k = Math.min(2.2, Math.max(1, (b.width / 390) * (window.devicePixelRatio || 1)));
        const W = Math.round(390 * k), H = Math.round(844 * k); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.dirty = true; }
        const fps = w.twos && w.style !== 'plain' ? 12 : 30, step = Math.floor(now * fps), fresh = step !== this.step;
        if (!this.held && Math.abs(this.vel) > 0.0004) { w.cam.yaw += this.vel; this.vel *= 0.93; this.dirty = true; }
        // Само вращение — тоже на двойках: оборот складывается из отдельных
        // рисунков, и это сильнее всего прячет 3D.
        else if (this.spin && !this.held && fresh) { w.cam.yaw += 0.55 * (fps === 12 ? 1 / 12 : dt); }
        w.sim.full += ((this.full ? 1 : 0) - w.sim.full) * Math.min(1, dt * 4);
        // Камеру ведём не чаще 30 раз в секунду: глазу хватает, телефон не греется.
        if (!fresh && (!this.dirty || t - (this.lastDraw || 0) < 30)) return;
        this.lastDraw = t;
        this.step = step; this.dirty = false; w.render(now);
    },
    toggle() { this.on ? this.close() : this.open(); }
};
if (typeof window !== 'undefined') window.Worm3DLab = Worm3DLab;
