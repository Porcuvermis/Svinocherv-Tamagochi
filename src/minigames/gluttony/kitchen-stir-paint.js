// ================= КУХНЯ: ПОМЕШИВАНИЕ — ЛОЖКА И ПАР, РИСУНОК ХОЛСТОМ =================
// План 35, п. 12.
//
// ЛОЖКА. Прежняя ложка была палкой и овалом одной заливкой — игрок
// назвал её заглушкой. Теперь она нарисована по устройству, как нож:
// черпало (выпуклая чаша, обращённая к камере вогнутостью: верхняя левая
// внутренняя стенка в тени, нижняя правая — на свету, по краю — кромка),
// шейка, круглая ручка, расширенная к торцу, отверстие для крючка. Бук —
// цвета доски (одно дерево на кухне), волокна вдоль, лак — блик полосой.
// Свет слева сверху, как у всей кухни.
//
// Единицы — рисунка кастрюли у плиты (координаты #kt-pot). Ноль — кончик
// черпала, ручка вверх: игра опускает ложку в суп, сдвигая рисунок вниз от
// линии поверхности (gluttony-stir.js), и всё, что ниже линии, обрезается.
const W_SPEC = () => PALETTE.kitchenScene.food.spec;
const KitchenSpoonPaint = {
    K: 5,                                   // точек холста на единицу
    S: 0.88,                                // масштаб чертежа к кастрюле
    BOX: { x: -11, y: -110, w: 22, h: 114 },
    // Чертёж в своих единицах (до S): черпало и ручка. Пути — одного
    // направления, поэтому вместе (обрезка мокрого) они объединяются.
    BOWL: 'M-2.1 -25 C-5.6 -22.6 -8.9 -17.2 -8.9 -11 C-8.9 -4.2 -4.7 0 0 0 C4.7 0 8.9 -4.2 8.9 -11 C8.9 -17.2 5.6 -22.6 2.1 -25 Z',
    HANDLE: 'M-2.1 -24 C-2.4 -50 -2.9 -80 -3.15 -95 C-3.25 -101.5 -1.8 -104.6 0 -104.6 C1.8 -104.6 3.25 -101.5 3.15 -95 C2.9 -80 2.4 -50 2.1 -24 Z',
    LEN: 104.6,
    cache: {},

    C() { return PALETTE.kitchenScene.board; },
    A(h, a) { return KitchenRoomPaint.A(h, a); },
    mix(a, b, t) { return KitchenRoomPaint.mix(a, b, t); },
    // Полуширина ручки на высоте y (чертёж): от шейки к торцу шире.
    halfW(y) {
        const t = Math.max(0, Math.min(1, (-y - 24) / 71));
        return 2.1 + (3.15 - 2.1) * Math.pow(t, 1.3);
    },
    // Длина ложки в единицах кастрюли.
    length() { return this.LEN * this.S; },
    path() { return this.BOWL + ' ' + this.HANDLE; },

    url() {
        if (!this.cache.spoon) this.cache.spoon = KitchenFoodPaint.blob(this.draw().toDataURL());
        return this.cache.spoon;
    },
    // Картинка ложки: кончик черпала в нуле, ручка вверх.
    image() {
        const B = this.BOX, s = this.S;
        return `<image href="${this.url()}" x="${(B.x * s).toFixed(2)}" y="${(B.y * s).toFixed(2)}" `
            + `width="${(B.w * s).toFixed(2)}" height="${(B.h * s).toFixed(2)}"/>`;
    },

    draw() {
        const B = this.BOX, k = this.K * this.S, c = document.createElement('canvas');
        // Холст считается в чертёжных единицах; точек на единицу кастрюли — K.
        c.width = Math.round(B.w * k); c.height = Math.round(B.h * k);
        const g = c.getContext('2d');
        g.setTransform(k, 0, 0, k, -B.x * k, -B.y * k);
        g.lineJoin = 'round'; g.lineCap = 'round';
        const W = this.C(), bowl = new Path2D(this.BOWL), handle = new Path2D(this.HANDLE);
        const light = this.mix(W.hi, W_SPEC(), 0.35), deep = this.mix(W.shadow, W.dark, 0.35);

        // Контур — ДО заливок, двойной толщины: заливки закрывают его
        // внутреннюю половину, и остаётся обводка силуэта без шва поперёк
        // шейки (контуры черпала и ручки по отдельности его давали).
        g.strokeStyle = this.A(W.dark, 0.62); g.lineWidth = 1.2;
        g.stroke(bowl); g.stroke(handle);

        // ---- Черпало ----
        g.fillStyle = W[500];
        g.fill(bowl);
        g.save();
        g.clip(bowl);
        // Вогнутость: свет падает слева сверху, значит освещена ДАЛЬНЯЯ от
        // света (нижняя правая) внутренняя стенка, а ближняя — в тени.
        let gr = g.createRadialGradient(3.2, -6.5, 0.5, 2.2, -8, 10.5);
        gr.addColorStop(0, this.A(light, 0.95)); gr.addColorStop(0.55, this.A(W.hi, 0.55)); gr.addColorStop(1, this.A(W.hi, 0));
        g.fillStyle = gr; g.fillRect(-10, -26, 20, 27);
        gr = g.createRadialGradient(-4.2, -16, 0.5, -3.5, -15, 9);
        gr.addColorStop(0, this.A(deep, 0.55)); gr.addColorStop(1, this.A(deep, 0));
        g.fillStyle = gr; g.fillRect(-10, -26, 20, 27);
        // Кончик черпала темнее — им годами мешали суп.
        gr = g.createRadialGradient(0, 0, 0.5, 0, -1, 6);
        gr.addColorStop(0, this.A(W.shadow, 0.35)); gr.addColorStop(1, this.A(W.shadow, 0));
        g.fillStyle = gr; g.fillRect(-10, -9, 20, 10);
        // Волокна по черпалу — меридианами по овалу: дерево гнётся по форме.
        for (let i = -3; i <= 3; i++) {
            const u = i / 3.6;
            g.beginPath();
            for (let y = -24; y <= 0; y += 0.8) {
                const e = Math.max(0, 1 - Math.pow((y + 11) / 11.6, 2));
                const x = u * 8.4 * Math.sqrt(e) + Math.sin(y * 0.5 + i) * 0.18;
                if (y === -24) g.moveTo(x, y); else g.lineTo(x, y);
            }
            g.strokeStyle = this.A(W.line, i % 2 ? 0.22 : 0.32); g.lineWidth = i % 2 ? 0.22 : 0.32;
            g.stroke();
        }
        // Кромка: внутренний край обода — тонкая тёмная линия на копии
        // контура поменьше, по ней глаз и видит, что черпало — чаша.
        g.save();
        g.translate(0, -11.8); g.scale(0.8, 0.8); g.translate(0, 11.8);
        g.strokeStyle = this.A(W.dark, 0.38); g.lineWidth = 0.55; g.stroke(bowl);
        g.restore();
        // Лак: серп блика по освещённой стенке и искра.
        g.beginPath(); g.ellipse(3.4, -7.2, 3.2, 5.2, -0.35, -0.3, 1.9);
        g.strokeStyle = this.A(W_SPEC(), 0.55); g.lineWidth = 0.9; g.stroke();
        g.beginPath(); g.arc(4.6, -10.8, 0.55, 0, 6.3); g.fillStyle = this.A(W_SPEC(), 0.85); g.fill();
        g.restore();
        // Кромка снаружи светлее сверху слева — там её ловит свет.
        g.beginPath(); g.ellipse(0, -11.2, 8.4, 10.8, 0, Math.PI * 0.95, Math.PI * 1.45);
        g.strokeStyle = this.A(light, 0.8); g.lineWidth = 0.5; g.stroke();

        // ---- Ручка ----
        // Круглая: поперёк — рефлекс, свет, середина, тень, рефлекс. Ширина
        // ручки меняется, поэтому градиент строится на каждую строку по её
        // ширине, а не одним на всю: иначе у шейки свет съезжал на край.
        // Строка — ровно точка холста: строки дробной высоты сглаживались
        // по краям и ложились поперёк ручки полосками.
        g.save();
        g.clip(handle);
        for (let p = 0; p < (-23 - B.y) * k; p++) {
            const y = B.y + p / k, w = this.halfW(y);
            gr = g.createLinearGradient(-w, 0, w, 0);
            gr.addColorStop(0, W.side); gr.addColorStop(0.17, W.hi); gr.addColorStop(0.3, light);
            gr.addColorStop(0.5, W[500]); gr.addColorStop(0.78, W.side); gr.addColorStop(0.93, W.shadow);
            gr.addColorStop(1, this.mix(W.shadow, W.side, 0.6));
            g.fillStyle = gr; g.fillRect(-w - 0.2, y, w * 2 + 0.4, 1 / k);
        }
        // Волокна вдоль ручки: тонкие, чуть волной, пара тёмных поздних
        // слоёв — по ним дерево и читается деревом, а не пластмассой.
        const rng = KitchenRoomPaint.rng(917);
        for (let i = 0; i < 9; i++) {
            const u = -0.85 + i * 0.21 + (rng() - 0.5) * 0.08, ph = rng() * 6, dark = i === 2 || i === 6;
            g.beginPath();
            for (let y = -104; y <= -24; y += 1) {
                const x = u * this.halfW(y) + Math.sin(y * 0.11 + ph) * 0.22;
                if (y === -104) g.moveTo(x, y); else g.lineTo(x, y);
            }
            g.strokeStyle = this.A(dark ? W.dark : W.line, dark ? 0.22 : 0.3);
            g.lineWidth = dark ? 0.38 : 0.2;
            g.stroke();
        }
        // Шейка: переход ручки в черпало чуть темнее — там дерево тоньше и
        // в тени черпала.
        gr = g.createLinearGradient(0, -24, 0, -34);
        gr.addColorStop(0, this.A(W.shadow, 0.18)); gr.addColorStop(1, this.A(W.shadow, 0));
        g.fillStyle = gr; g.fillRect(-4, -34, 8, 10);
        // Лак: полоса блика по свету, с разрывом — лак лежит не идеально.
        for (const [y0, y1, a] of [[-101, -72, 0.6], [-68, -40, 0.45], [-37, -27, 0.3]]) {
            g.beginPath();
            for (let y = y0; y <= y1; y += 1) {
                const x = -0.42 * this.halfW(y);
                if (y === y0) g.moveTo(x, y); else g.lineTo(x, y);
            }
            g.strokeStyle = this.A(W_SPEC(), a); g.lineWidth = 0.6; g.stroke();
        }
        g.restore();
        // Отверстие под крючок: тёмная глубина, светлая нижняя кромка.
        g.beginPath(); g.ellipse(0, -98, 1.05, 1.5, 0, 0, 6.3);
        g.fillStyle = this.mix(W.dark, PALETTE.kitchenScene.knife.handle, 0.4); g.fill();
        g.beginPath(); g.ellipse(0, -98, 1.05, 1.5, 0, 0.2, 2.9);
        g.strokeStyle = this.A(light, 0.7); g.lineWidth = 0.35; g.stroke();
        return c;
    }
};


// ПАР. Прежний пар — две толстые линии волной, мигавшие целиком. Теперь —
// клубы: мягкая струйка изгибом, нарисованная один раз (три варианта), а
// подъём, расширение и таяние каждой — css на видеокарте (kitchen.css,
// .kt-wisp). Гуще пар — больше одновременных струек, а не другой рисунок.
const KitchenSteamPaint = {
    K: 4,
    BOX: { x: -16, y: -64, w: 32, h: 68 },
    cache: {},
    url(v) {
        if (!this.cache[v]) this.cache[v] = KitchenFoodPaint.blob(this.draw(v).toDataURL());
        return this.cache[v];
    },
    image(v) {
        const B = this.BOX;
        return `<image href="${this.url(v)}" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}"/>`;
    },
    // Струйка: цепочка мягких пятен по изгибу, к верху шире и прозрачнее.
    // Пятна — радиальные градиенты, без фильтров: на телефоне фильтр
    // размытия на холсте стоит дороже всей струйки.
    draw(v) {
        const B = this.BOX, k = this.K, c = document.createElement('canvas');
        c.width = Math.round(B.w * k); c.height = Math.round(B.h * k);
        const g = c.getContext('2d');
        g.setTransform(k, 0, 0, k, -B.x * k, -B.y * k);
        const col = PALETTE.kitchenScene.wall.hi, A = KitchenRoomPaint.A.bind(KitchenRoomPaint);
        const rng = KitchenRoomPaint.rng(300 + v * 7), ph = v * 2.1, sw = 4 + v * 1.5;
        for (let i = 0; i <= 26; i++) {
            const t = i / 26, x = Math.sin(t * Math.PI * 1.5 + ph) * sw * t + (rng() - 0.5) * 1.2;
            const y = -t * 52, r = 2.6 + t * 7.5, a = 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05));
            const gr = g.createRadialGradient(x, y, 0, x, y, r);
            gr.addColorStop(0, A(col, a)); gr.addColorStop(0.6, A(col, a * 0.5)); gr.addColorStop(1, A(col, 0));
            g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
        }
        return c;
    }
};

// ВОРОНКА. Спирали в единичном круге — картинкой, а не линиями: игра
// растягивает её на поверхность супа и крутит. Линиями с неизменной
// толщиной (vector-effect) каждый кадр пересчитывалась обводка, и
// помешивание под 4× замедлением шло рывками. Цвета — светлый и тёмный
// поверх любого супа: перекрашивать картинку под суп не нужно.
const KitchenSwirlPaint = {
    N: 160,
    cache: null,
    url() {
        if (!this.cache) this.cache = KitchenFoodPaint.blob(this.draw().toDataURL());
        return this.cache;
    },
    image() { return `<image href="${this.url()}" x="-1" y="-1" width="2" height="2"/>`; },
    draw() {
        const N = this.N, c = document.createElement('canvas');
        c.width = c.height = N;
        const g = c.getContext('2d'), A = KitchenRoomPaint.A.bind(KitchenRoomPaint);
        const hi = PALETTE.kitchenScene.food.spec, lo = PALETTE.kitchenScene.knife.handle;
        g.setTransform(N / 2, 0, 0, N / 2, N / 2, N / 2);
        g.lineCap = 'round';
        // Впадина посередине: суп уходит вниз воронкой.
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, 0.45);
        gr.addColorStop(0, A(lo, 0.38)); gr.addColorStop(0.6, A(lo, 0.12)); gr.addColorStop(1, A(lo, 0));
        g.fillStyle = gr; g.fillRect(-1, -1, 2, 2);
        const arm = (a0, r0, r1, col, a, w) => {
            g.beginPath();
            for (let i = 0; i <= 28; i++) {
                const r = r1 + (r0 - r1) * i / 28, an = a0 + (1 - r) * 2.6;
                if (i === 0) g.moveTo(Math.cos(an) * r, Math.sin(an) * r); else g.lineTo(Math.cos(an) * r, Math.sin(an) * r);
            }
            g.strokeStyle = A(col, a); g.lineWidth = w; g.stroke();
        };
        for (let i = 0; i < 3; i++) {
            const a = i * 2.094;
            arm(a + 0.45, 0.8, 0.2, lo, 0.32, 0.035);
            arm(a, 0.92, 0.16, hi, 0.7, 0.04);
        }
        return c;
    }
};

// ПЕНА — от венчика и миксера. В единичном круге, как воронка: растягивается
// на поверхность и крутится с супом. Гуще — непрозрачнее, рисунок один.
const KitchenFoamPaint = {
    N: 220,
    cache: null,
    url() { return this.cache || (this.cache = KitchenFoodPaint.blob(this.draw().toDataURL())); },
    image() { return `<g id="kt-foam-rot"><image href="${this.url()}" x="-1" y="-1" width="2" height="2"/></g>`; },
    draw() {
        const N = this.N, c = document.createElement('canvas'), A = KitchenRoomPaint.A.bind(KitchenRoomPaint), W = PALETTE.kitchenPots.white, r = KitchenRoomPaint.rng(64);
        c.width = c.height = N;
        const g = c.getContext('2d'); g.setTransform(N / 2, 0, 0, N / 2, N / 2, N / 2);
        // Гуще у стенок, к середине — рваные просветы.
        for (let i = 0; i < 420; i++) {
            const a = r() * 6.283, d = Math.pow(r(), 0.42) * 0.96, s = 0.025 + r() * r() * 0.075, x = Math.cos(a) * d, y = Math.sin(a) * d, q = g.createRadialGradient(x - s * 0.3, y - s * 0.3, 0, x, y, s);
            q.addColorStop(0, A(W.spec, 0.95)); q.addColorStop(0.6, A(W.hi, 0.75)); q.addColorStop(0.88, A(W.lo, 0.8)); q.addColorStop(1, A(W.lo, 0));
            g.fillStyle = q; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
        }
        return c;
    }
};

if (typeof window !== 'undefined') {
    window.KitchenFoamPaint = KitchenFoamPaint;
    window.KitchenSpoonPaint = KitchenSpoonPaint; window.KitchenSteamPaint = KitchenSteamPaint; window.KitchenSwirlPaint = KitchenSwirlPaint;
}
