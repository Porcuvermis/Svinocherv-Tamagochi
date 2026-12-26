// ================= КУХНЯ: ЗАГОТОВКИ КАРТИНОК =================
// Продукты, иней, орудие и товары магазина рисуются холстом один раз и потом
// лежат картинками. Рисунок одной — 10–40 мс, всех разом — секунда паузы,
// поэтому они идут очередями: по одной, пока игрок занят другим.
//
// Главное время для этого — ПОД ПИРОГОМ: экран закрыт, рывка не видно, и
// покров ждёт (GluttonyMinigame.veilReady → finish). Раньше пирог раскрывался
// через 0.8 с, а очереди дорабатывали уже на виду: кухня подёргивалась первые
// секунды, а быстрый тап по холодильнику платил за недорисованное сразу.
const KitchenPrep = {
    list: {},          // имя → очередь
    hurry: false,      // экран закрыт пирогом: без пауз и отсрочек

    // Очередь работ. Новая с тем же именем заменяет прежнюю.
    //   first, gap — отсрочка и пауза между работами, мс;
    //   alive() — false: бросить; busy() — true: подождать; done() — всё готово.
    run(name, jobs, o) {
        this.stop(name);
        const q = this.list[name] = { t: 0, on: true };
        q.ready = new Promise((ready) => {
            q.end = () => {
                if (!q.on) return;
                q.on = false;
                clearTimeout(q.t);
                if (this.list[name] === q) delete this.list[name];
                ready();
            };
        });
        const next = (ms) => { q.t = setTimeout(q.step, this.hurry ? 0 : ms); };
        q.step = () => {
            clearTimeout(q.t);
            if (!q.on) return;
            if (o.alive && !o.alive()) { q.end(); return; }
            // Чужой переход важнее заготовок: рывок на нём виден.
            const veil = typeof MgVeil !== 'undefined' && MgVeil.busy;
            if (!this.hurry && (veil || o.busy && o.busy())) { next(300); return; }
            const job = jobs.shift();
            // Сорвалась одна картинка — остальные дорисуются, а экран не ждёт зря.
            try { if (job) job(); else if (o.done) o.done(); } catch (e) { console.error('[Кухня] заготовка «' + name + '»', e); }
            if (job) next(o.gap); else q.end();
        };
        next(o.first);
        return q.ready;
    },
    stop(name) { if (this.list[name]) this.list[name].end(); },

    // Доделать всё сейчас, уступая кадр между работами.
    async finish() {
        this.hurry = true;
        try {
            for (let q; (q = Object.values(this.list)[0]);) { q.step(); await q.ready; }
        } finally { this.hurry = false; }
    },

    // Картинки, вставленные в svg, пришли: у <image> своя загрузка, даже если
    // адрес — blob. Только загрузка, без раскодирования: разом распакованные
    // картинки всей кухни — это десятки мегабайт (ловушка 190).
    shown(root) {
        const urls = new Set(Array.from(root.querySelectorAll('image')).map(n => n.getAttribute('href')).filter(Boolean));
        return Promise.all(Array.from(urls).map(u => new Promise((r) => {
            const im = new Image();
            im.onload = im.onerror = r;
            im.src = u;
        })));
    }
};
