// ================= КУХНЯ: ШКАЛА СЫТОСТИ =================
// План 35, п. 17. Была чёрная полоса с оранжевой заливкой — чужая вещь из
// интерфейса поверх нарисованной кухни. Теперь это предмет кухни из её же
// материалов: планка из того же бука, что разделочная доска, в ней желобок,
// в желобке стеклянная трубка с латунными заглушками (латунь — ручки
// шкафов), трубку наполняет ТОТ ЖЕ суп, что льётся в червя (soupTint): цвет
// сваренного и куски в нём. Насечки на дереве — четверти; слов и цифр нет
// (инвариант 9).
//
// Движение — только transform и opacity (видеокарта): въезд сверху с
// перелётом, толчок на каждой насечке, блик по стеклу, когда полно. Сама
// заливка — ширина обрезки и сдвиг мениска, одна запись на кадр.
//
// Цвета — из палитры (PALETTE.kitchenScene.board, kitchenRoom.brass/shadow),
// суп — снаружи: set(t, tint).
const KitchenGauge = {
    // Размер в пикселях стейджа: планка, желобок, трубка.
    W: 300, H: 44,
    TUBE: { x0: 26, x1: 274, y0: 16, y1: 30 },
    NOTCHES: [0.25, 0.5, 0.75],

    host: null,
    t: 0,
    passed: 0,

    // host — .glut-gauge-wrap. Рисунок ставится один раз.
    build(host) {
        if (!host || this.host === host) return;
        this.host = host;
        host.innerHTML = this.markup();
        host.classList.add('kg');
        this.fillR = host.querySelector('.kg-fill-r');
        this.men = host.querySelector('.kg-men');
        this.stops = Array.from(host.querySelectorAll('.kg-soup-g stop'));
        this.menEl = host.querySelectorAll('.kg-men ellipse');
        this.bits = Array.from(host.querySelectorAll('.kg-bit'));
        this.notchEls = Array.from(host.querySelectorAll('.kg-notch'));
    },

    markup() {
        const S = PALETTE.kitchenScene, B = S.board, Br = PALETTE.kitchenRoom.brass, sh = PALETTE.kitchenRoom.shadow;
        const glass = S.sill.hi, T = this.TUBE, W = this.W, H = this.H, r = (T.y1 - T.y0) / 2;
        const tubeD = `M${T.x0 + r} ${T.y0} H${T.x1 - r} A${r} ${r} 0 0 1 ${T.x1 - r} ${T.y1} H${T.x0 + r} A${r} ${r} 0 0 1 ${T.x0 + r} ${T.y0} Z`;
        // Волокна бука: пологие волны вдоль планки, каждая своя.
        const grain = [11, 15.5, 34, 37.5].map((y, i) => {
            const a = 1.2 + (i % 2) * 0.8, ph = i * 37;
            let d = `M6 ${y}`;
            for (let x = 26; x <= W - 6; x += 20) d += ` Q${x - 10} ${(y + Math.sin((x + ph) / 23) * a).toFixed(1)} ${x} ${(y + Math.sin((x + ph + 11) / 19) * a * 0.6).toFixed(1)}`;
            return `<path d="${d}" fill="none" stroke="${B.line}" stroke-width="0.8" opacity="${(0.35 + (i % 2) * 0.15).toFixed(2)}"/>`;
        }).join('');
        // Насечки: выжженная риска и светлая кромка под ней — врезано, не
        // нарисовано. Суп дошёл — риска наливается латунью (kg-notch-lit).
        const notches = this.NOTCHES.map(u => {
            const x = (T.x0 + (T.x1 - T.x0) * u).toFixed(1);
            return `<g class="kg-notch"><line x1="${x}" y1="${T.y1 + 3}" x2="${x}" y2="${T.y1 + 8}" stroke="${B.dark}" stroke-width="1.8" stroke-linecap="round"/>` +
                `<line x1="${+x + 1}" y1="${T.y1 + 3.5}" x2="${+x + 1}" y2="${T.y1 + 8.5}" stroke="${B.hi}" stroke-width="0.8" stroke-linecap="round" opacity="0.8"/>` +
                `<line class="kg-notch-lit" x1="${x}" y1="${T.y1 + 3}" x2="${x}" y2="${T.y1 + 8}" stroke="${Br[500]}" stroke-width="2.2" stroke-linecap="round" opacity="0"/></g>`;
        }).join('');
        // Куски в супе: проступают, когда суп до них дошёл (они внутри той же
        // обрезки, что и суп).
        const bits = [0.09, 0.2, 0.33, 0.45, 0.58, 0.7, 0.83, 0.93].map((u, i) => {
            const x = T.x0 + (T.x1 - T.x0) * u, y = T.y0 + r + (i % 3 - 1) * 2.6, rr = 1.5 + (i % 2) * 0.8;
            return `<ellipse class="kg-bit" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(rr * 1.3).toFixed(1)}" ry="${rr.toFixed(1)}" opacity="0.85"/>`;
        }).join('');
        const cap = (x, flip) => {
            const w = 12, x0 = flip ? x - w : x;
            return `<rect x="${x0}" y="${T.y0 - 3}" width="${w}" height="${T.y1 - T.y0 + 6}" rx="3" fill="url(#kg-brass)"/>` +
                `<rect x="${x0 + 1.5}" y="${T.y0 - 2}" width="${w - 3}" height="2" rx="1" fill="${Br.hi}" opacity="0.7"/>` +
                `<line x1="${flip ? x0 : x0 + w}" y1="${T.y0 - 2}" x2="${flip ? x0 : x0 + w}" y2="${T.y1 + 2}" stroke="${Br.lo}" stroke-width="1"/>`;
        };
        const screw = x => `<circle cx="${x}" cy="${H / 2}" r="3.4" fill="url(#kg-brass)"/>` +
            `<line x1="${x - 2.2}" y1="${H / 2 + 1.2}" x2="${x + 2.2}" y2="${H / 2 - 1.2}" stroke="${Br.lo}" stroke-width="1.1" stroke-linecap="round"/>`;
        return `<svg class="kg-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
  <defs>
    <linearGradient id="kg-wood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${B.hi}"/><stop offset="0.55" stop-color="${B[500]}"/><stop offset="1" stop-color="${B.side}"/>
    </linearGradient>
    <linearGradient id="kg-groove" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${B.dark}"/><stop offset="1" stop-color="${B.shadow}"/>
    </linearGradient>
    <linearGradient id="kg-brass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${Br.hi}"/><stop offset="0.5" stop-color="${Br[500]}"/><stop offset="1" stop-color="${Br.lo}"/>
    </linearGradient>
    <linearGradient class="kg-soup-g" id="kg-soup" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0"/><stop offset="0.45"/><stop offset="1"/>
    </linearGradient>
    <linearGradient id="kg-sheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${glass}" stop-opacity="0"/><stop offset="0.5" stop-color="${glass}" stop-opacity="0.85"/><stop offset="1" stop-color="${glass}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="kg-tube"><path d="${tubeD}"/></clipPath>
    <clipPath id="kg-fill"><rect class="kg-fill-r" x="0" y="0" width="0" height="${H}"/></clipPath>
  </defs>
  <!-- Тень планки на стене и её нижняя грань: планка висит, а не нарисована. -->
  <rect x="5" y="9" width="${W - 6}" height="${H - 6}" rx="10" fill="${sh}" opacity="0.22"/>
  <rect x="2" y="7" width="${W - 4}" height="${H - 10}" rx="10" fill="${B.dark}"/>
  <rect x="2" y="4" width="${W - 4}" height="${H - 10}" rx="10" fill="url(#kg-wood)"/>
  ${grain}
  <path d="M12 5 H${W - 12}" stroke="${B.hi}" stroke-width="1.4" stroke-linecap="round" opacity="0.9"/>
  <!-- Желобок: вырезан, свет сверху — тень у верхней кромки, свет у нижней. -->
  <rect x="${T.x0 - 4}" y="${T.y0 - 3}" width="${T.x1 - T.x0 + 8}" height="${T.y1 - T.y0 + 6}" rx="${r + 3}" fill="url(#kg-groove)"/>
  <path d="M${T.x0 + 2} ${T.y1 + 2.6} H${T.x1 - 2}" stroke="${B.hi}" stroke-width="1" stroke-linecap="round" opacity="0.7"/>
  ${notches}
  <!-- Трубка: пустое стекло — холодный отблеск поверх тёмного желобка. -->
  <path d="${tubeD}" fill="${glass}" opacity="0.3"/>
  <path d="M${T.x0 + 4} ${T.y0 + 1.4} H${T.x1 - 4}" stroke="${B.dark}" stroke-width="2" opacity="0.35"/>
  <g clip-path="url(#kg-tube)">
    <g clip-path="url(#kg-fill)">
      <rect x="${T.x0}" y="${T.y0}" width="${T.x1 - T.x0}" height="${T.y1 - T.y0}" fill="url(#kg-soup)"/>
      <g class="kg-bits">${bits}</g>
    </g>
    <!-- Мениск: выпуклый край супа, бежит впереди заливки. -->
    <g class="kg-men"><ellipse cx="0" cy="${T.y0 + r}" rx="3" ry="${r}"/><ellipse cx="-0.6" cy="${T.y0 + r - 2}" rx="1.4" ry="${r * 0.55}" opacity="0.8"/></g>
    <rect class="kg-sheen" x="${T.x0 - 60}" y="${T.y0}" width="60" height="${T.y1 - T.y0}" fill="url(#kg-sheen)"/>
  </g>
  <!-- Блики стекла поверх супа: длинный сверху, короткий снизу. -->
  <path d="M${T.x0 + 6} ${T.y0 + 3} H${T.x1 - 8}" stroke="${glass}" stroke-width="2.2" stroke-linecap="round" opacity="0.6"/>
  <path d="M${T.x0 + 14} ${T.y1 - 2.6} H${T.x0 + 70}" stroke="${glass}" stroke-width="1" stroke-linecap="round" opacity="0.35"/>
  <path d="${tubeD}" fill="none" stroke="${glass}" stroke-width="0.8" opacity="0.5"/>
  ${cap(T.x0 - 6, false)}${cap(T.x1 + 6, true)}
  ${screw(10)}${screw(W - 10)}
</svg>`;
    },

    // Цвет супа — сваренного (gluttony-stir.js, soupTint) и кусков в нём.
    colors(tint, bits) {
        if (!this.host || !tint) return;
        this.stops[0].setAttribute('stop-color', tint.hi);
        this.stops[1].setAttribute('stop-color', tint.mid);
        this.stops[2].setAttribute('stop-color', tint.lo);
        this.menEl[0].setAttribute('fill', tint.mid);
        this.menEl[1].setAttribute('fill', tint.hi);
        this.bits.forEach((b, i) => b.setAttribute('fill', bits && bits.length ? bits[i % bits.length] : tint.lo));
    },

    // Наполненность 0…1. Мениск выпирает тем сильнее, чем быстрее льют.
    set(t) {
        if (!this.host) return;
        t = Math.max(0, Math.min(1, t));
        const T = this.TUBE, x = T.x0 + (T.x1 - T.x0) * t, now = performance.now();
        const v = this._at ? (t - this.t) / Math.max(1, now - this._at) * 1000 : 0;
        this._at = now;
        this.t = t;
        this.fillR.setAttribute('width', x.toFixed(1));
        // Пустая трубка — без мениска: иначе у левой заглушки висит капля.
        const k = t > 0.004 ? 1 + Math.min(1.2, Math.max(0, v) * 6) : 0;
        this.men.setAttribute('transform', `translate(${x.toFixed(1)} 0) scale(${k.toFixed(2)} 1)`);
        // Насечки: суп дошёл — латунная искра и толчок планки.
        let n = 0;
        this.NOTCHES.forEach(u => { if (t >= u) n++; });
        if (n > this.passed) {
            // Рывком через несколько насечек (сохранённый прогресс) —
            // зажечь все пройденные, а не только последнюю.
            for (let i = this.passed; i < n; i++) this.notchLit(i);
            this.passed = n;
            this.bump();
        }
        if (t >= 1 && !this.full) { this.full = true; this.host.classList.add('kg-full'); this.bump(); }
    },

    notchLit(i) {
        const el = this.notchEls[i] && this.notchEls[i].querySelector('.kg-notch-lit');
        if (el) el.classList.add('on');
    },

    bump() {
        const h = this.host;
        h.classList.remove('kg-bump');
        void h.offsetWidth;
        h.classList.add('kg-bump');
    },

    // Въезд сверху, когда камера встала у стола (как передний план кухни —
    // из-за края, а не проявлением на месте).
    show(on) {
        if (!this.host) return;
        this.host.classList.toggle('kg-in', !!on);
    },

    reset() {
        if (!this.host) return;
        this.t = 0; this.passed = 0; this.full = false; this._at = 0;
        this.host.classList.remove('kg-in', 'kg-full', 'kg-bump');
        this.notchEls.forEach(n => { const l = n.querySelector('.kg-notch-lit'); if (l) l.classList.remove('on'); });
        this.fillR.setAttribute('width', '0');
        this.men.setAttribute('transform', 'translate(0 0) scale(0 1)');
    }
};
