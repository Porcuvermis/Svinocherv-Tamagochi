// ================= БРЫЗГИ ЖИДКОСТИ =================
// Капли и круги на воде — общие для всех наливов, как и сама струя
// (liquid-stream.js). Жили они в саду (garden-can.js, CanSpray), пока не
// понадобились кухне: в кастрюлю льют так же, как на грядку, и вода в двух
// местах не должна разлетаться по-разному без единой причины. Поэтому
// фабрика, а не копия: сад и кухня различаются слоем, цветом и тем, как
// сплюснут круг (земля в саду, поверхность супа в кастрюле).
//
// Узлы заводятся один раз и переиспользуются: полсотни узлов в секунду
// создавать и удалять — работа для сборщика мусора ровно там, где нужен
// ровный кадр.
//
// cfg: { color, drops, rings, gravity, ringMs, ringRx: [от, до], flat,
//        ringW, onLand(x, y) } — onLand вместо своего круга: у кухни капли
// летят над кастрюлей, а круги расходятся в ней самой, в другом слое.
const LiquidSpray = {
    make(layer, cfg) {
        const NS = 'http://www.w3.org/2000/svg', c = cfg || {};
        const sp = {
            layer, drops: [], rings: [],
            gravity: c.gravity || 760,
            ringMs: c.ringMs || 500,
            ringRx: c.ringRx || [2, 13],
            flat: c.flat || 0.32,
            onLand: c.onLand || null
        };
        if (!layer) return sp;
        for (let i = 0; i < (c.drops == null ? 56 : c.drops); i++) {
            const el = document.createElementNS(NS, 'circle');
            el.setAttribute('r', '0');
            el.setAttribute('fill', c.color);
            layer.appendChild(el);
            sp.drops.push({ el, alive: false });
        }
        for (let i = 0; i < (c.rings == null ? 10 : c.rings); i++) {
            const el = document.createElementNS(NS, 'ellipse');
            el.setAttribute('rx', '0');
            el.setAttribute('fill', 'none');
            el.setAttribute('stroke', c.color);
            el.setAttribute('stroke-width', String(c.ringW || 1.2));
            layer.appendChild(el);
            sp.rings.push({ el, alive: false });
        }
        return sp;
    },

    // Капля: x, y, скорость, радиус, земля (где пропадает); ring — оставить
    // круг, упав.
    drop(sp, x, y, vx, vy, r, ground, ring) {
        const d = sp && sp.drops.find(p => !p.alive);
        if (!d) return;
        Object.assign(d, { alive: true, x, y, vx, vy, r, ground, ring: !!ring });
    },

    // Круг: s — размер, flat — сплюснутость (ry/rx) взамен общей.
    ring(sp, x, y, s, flat) {
        const g = sp && sp.rings.find(p => !p.alive);
        if (!g) return;
        Object.assign(g, { alive: true, x, y, t: 0, s: s || 1, flat: flat || sp.flat });
    },

    tick(sp, dt) {
        if (!sp) return 0;
        let live = 0;
        sp.drops.forEach(d => {
            if (!d.alive) return;
            d.vy += sp.gravity * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            if (d.y >= d.ground && d.vy > 0) {
                d.alive = false;
                d.el.setAttribute('r', '0');
                if (d.ring) { if (sp.onLand) sp.onLand(d.x, d.ground); else this.ring(sp, d.x, d.ground, 0.6); }
                return;
            }
            live++;
            d.el.setAttribute('cx', d.x.toFixed(1));
            d.el.setAttribute('cy', d.y.toFixed(1));
            d.el.setAttribute('r', d.r.toFixed(1));
        });
        const R = sp.ringRx;
        sp.rings.forEach(g => {
            if (!g.alive) return;
            g.t += dt * 1000 / sp.ringMs;
            if (g.t >= 1) { g.alive = false; g.el.setAttribute('rx', '0'); g.el.setAttribute('ry', '0'); return; }
            live++;
            const e = 1 - Math.pow(1 - g.t, 2), rx = (R[0] + (R[1] - R[0]) * e) * g.s;
            g.el.setAttribute('cx', g.x.toFixed(1));
            g.el.setAttribute('cy', g.y.toFixed(1));
            g.el.setAttribute('rx', rx.toFixed(1));
            g.el.setAttribute('ry', (rx * g.flat).toFixed(1));
            g.el.setAttribute('opacity', (0.85 * (1 - g.t)).toFixed(2));
        });
        return live;
    },

    // Цвет всех капель и кругов (у кухни он — цвет налитого).
    color(sp, value) {
        if (!sp) return;
        sp.drops.forEach(d => d.el.setAttribute('fill', value));
        sp.rings.forEach(g => g.el.setAttribute('stroke', value));
    },

    clear(sp) {
        if (!sp) return;
        sp.drops.forEach(d => { d.alive = false; d.el.setAttribute('r', '0'); });
        sp.rings.forEach(g => { g.alive = false; g.el.setAttribute('rx', '0'); g.el.setAttribute('ry', '0'); });
    }
};
if (typeof window !== 'undefined') window.LiquidSpray = LiquidSpray;
