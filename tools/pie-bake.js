// ================= ПЕКАРЬ ПИРОГА: РАМКА И ПЕРЕХОД КУХНИ =================
// Печёт картинки шкурки чревоугодия (src/minigames/gluttony/kitchen-pie.js) в
// src/minigames/gluttony/pie/. Пирог — поле высот: бортик-жгут, полоски
// теста с переплётом, вишни, варенье; нормаль, тень и затенение щелей
// считаются из высоты, цвет — из палитры (PALETTE.kitchenPie), румянец ложится
// на выпуклое. Рельеф такой подробности на телефоне считался бы секунды
// (замер: ~4 с на картинку на этой машине), поэтому печётся заранее.
//
//   rim    — корка с обкусанным краем и тенью на сцену (с прозрачностью)
//   gold   — готовый пирог целиком
//   raw    — он же из сырого теста
//   raw-v  — сырые продольные полоски с вишней между ними: то, что видно на
//            входе, пока поперечные ещё не легли
//   bars-v, bars-h — готовые полоски без пирога, с прозрачностью: их крестик
//            кладёт поверх кухни, и край у них свой, волнистый
//
// Запуск из корня: node tools/pie-bake.js     (нужен python3 с Pillow)
// Геометрия (rim, cross, STRIP) берётся из kitchen-pie.js — менять там, потом
// перепечь.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { spawn, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'src/minigames/gluttony/pie');

const box = { console };
vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/core/palette.js'), 'utf8') + ';this.PALETTE = PALETTE;', box);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/minigames/gluttony/kitchen-pie.js'), 'utf8') + ';this.PIE = KitchenPie;', box);
const PIE = box.PIE, W = 390, H = 844, X = PIE.cross, XR = X.size / 2;
const K = (W - 2 * PIE.rim.side) / W;
const I = { x0: PIE.rim.side, y0: PIE.rim.top, x1: W - PIE.rim.side, y1: PIE.rim.top + 800 * K };
const { S, OX, OY, HALF: SW } = PIE.STRIP;

// ---------- шум ----------
const NT = 256, nt = new Float32Array(NT * NT);
{ let a = 12345; for (let i = 0; i < nt.length; i++) { a = (a * 1664525 + 1013904223) >>> 0; nt[i] = a / 4294967296; } }
const vn = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
    const a = nt[y0 + x0], b = nt[y0 + x1], c = nt[y1 + x0], d = nt[y1 + x1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
const fbm = (x, y) => vn(x, y) * 0.5 + vn(x * 2.03 + 17, y * 2.03 + 5) * 0.3 + vn(x * 4.1 + 3, y * 4.1 + 31) * 0.2;
const rnd = (s) => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// ---------- бортик: расстояние до края экрана и путь вдоль него ----------
const CR = 46, PER = 2 * (W - 2 * CR) + 2 * (H - 2 * CR) + 2 * Math.PI * CR;
function border(x, y) {
    const lw = W - 2 * CR, lh = H - 2 * CR, qa = Math.PI / 2 * CR;
    const cx = x < CR ? CR : x > W - CR ? W - CR : x, cy = y < CR ? CR : y > H - CR ? H - CR : y;
    if (cx !== x && cy !== y) {
        const dx = x - cx, dy = y - cy, a = Math.atan2(dy, dx);
        let s;
        if (dx > 0 && dy < 0) s = lw + (a + Math.PI / 2) * CR;
        else if (dx > 0) s = lw + qa + lh + a * CR;
        else if (dy > 0) s = 2 * lw + 2 * qa + lh + (a - Math.PI / 2) * CR;
        else s = 2 * lw + 3 * qa + 2 * lh + (a + Math.PI) * CR;
        return [CR - Math.hypot(dx, dy), s];
    }
    const m = Math.min(x, W - x, y, H - y);
    if (m === y) return [y, x - CR];
    if (m === W - x) return [m, lw + qa + (y - CR)];
    if (m === H - y) return [m, lw + 2 * qa + lh + (W - CR - x)];
    return [x, 2 * lw + 3 * qa + lh + (H - CR - y)];
}

// ---------- кромка: укусы, в каждом следы зубов ----------
// Ряд кругов вдоль внутреннего прямоугольника; внутри укуса круги уходят в
// корку глубже к его середине, между укусами остаётся мысок.
const teeth = [];
{
    const R = rnd(77), r = 34, x0 = I.x0 + 8, y0 = I.y0 + 8, x1 = I.x1 - 8, y1 = I.y1 - 8;
    const lw = x1 - x0 - 2 * r, lh = y1 - y0 - 2 * r, qa = Math.PI / 2 * r, per = 2 * lw + 2 * lh + 4 * qa;
    const arc = (cx, cy, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
    const segs = [
        [lw, t => [x0 + r + t, y0, 0, -1]], [qa, t => arc(x1 - r, y0 + r, -Math.PI / 2 + t / r)],
        [lh, t => [x1, y0 + r + t, 1, 0]], [qa, t => arc(x1 - r, y1 - r, t / r)],
        [lw, t => [x1 - r - t, y1, 0, 1]], [qa, t => arc(x0 + r, y1 - r, Math.PI / 2 + t / r)],
        [lh, t => [x0, y1 - r - t, -1, 0]], [qa, t => arc(x0 + r, y0 + r, Math.PI + t / r)]
    ];
    const at = (s) => { s = ((s % per) + per) % per; for (const [l, f] of segs) { if (s <= l) return f(s); s -= l; } return segs[0][1](0); };
    let s = 0;
    while (s < per - 40) {
        let L = 92 + R() * 40;
        if (per - s - L < 70) L = per - s;
        const n = Math.max(4, Math.round(L / 23)), deep = 10 + R() * 5;
        for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n, p = at(s + t * L), rr = L / n * 0.6 + R() * 1.5;
            const out = Math.pow(Math.sin(Math.PI * t), 0.75) * deep - 8 + (R() - 0.5) * 1.6 - rr;
            teeth.push([p[0] + p[2] * out, p[1] + p[3] * out, rr]);
        }
        s += L;
    }
}
const sdBox = (x, y, x0, y0, x1, y1, r) => {
    const qx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, qy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r;
    return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
};
// Больше нуля — корка, меньше — дыра.
function sdHole(x, y) {
    let d = sdBox(x, y, I.x0 + 22, I.y0 + 22, I.x1 - 22, I.y1 - 22, 24);
    if (d < -20) return d;
    for (const t of teeth) {
        const q = Math.hypot(x - t[0], y - t[1]) - t[2];
        if (q > d + 3) continue;
        const u = Math.max(0, 1 - Math.abs(d - q) / 3);
        d = Math.min(d, q) - u * u * 0.75;
    }
    // Вокруг крестика корка цела: он всегда на пироге, а не на весу.
    const c = XR + 16 - Math.hypot(x - X.x, y - X.y), u = Math.max(0, 1 - Math.abs(d - c) / 8);
    return Math.max(d, c) + u * u * 2;
}

// ---------- вишни в варенье ----------
const CG = 25, cherries = {};
{ const R = rnd(5); for (let j = -1; j < H / CG + 1; j++) for (let i = -1; i < W / CG + 1; i++) cherries[i + ',' + j] = [(i + 0.5 + (R() - 0.5) * 0.5) * CG, (j + 0.5 + (R() - 0.5) * 0.5) * CG, 11.5 + R() * 3.5, R()]; }
function jam(x, y) {
    if (Math.hypot(x - X.x, y - X.y) < XR + 4) return [1, 0];   // окошко крестика — чистое варенье
    let h = 1.5 + fbm(x * 0.06, y * 0.06) * 2, id = 0;
    const ci = Math.floor(x / CG), cj = Math.floor(y / CG);
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
        const c = cherries[i + ',' + j];
        if (!c) continue;
        const d2 = (x - c[0]) ** 2 + (y - c[1]) ** 2, r2 = c[2] * c[2];
        if (d2 < r2) { const q = Math.sqrt(r2 - d2) * 0.75 - 1.5; if (q > h) { h = q; id = c[3] + 0.01; } }
    }
    return [h, id];
}

// ---------- тесто ----------
const HS = 7, AW = 4.2;       // толщина полоски, размах переплёта
const prof = (t) => t >= 1 ? -1 : Math.pow(1 - t * t * t * t, 0.6);
const seg = (x, y, ax, ay, bx, by, w) => {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), t = ((x - ax) * dx + (y - ay) * dy) / (L * L);
    const v = Math.abs((x - ax) * dy - (y - ay) * dx) / L, o = Math.max(0, Math.abs(t - 0.5) - 0.5) * L;
    return Math.hypot(v, o) / w;
};
// Полоски одного направления сами по себе: → [высота, доля полуширины до края].
function bar(x, y, v) {
    const a = v ? x : y, b = v ? y : x, n = Math.round((a - (v ? OX : OY)) / S);
    const wb = ((v ? fbm(n * 9.1, y * 0.02) : fbm(x * 0.02, n * 9.1 + 50)) - 0.5) * 5;
    const t = Math.abs(a - (v ? OX : OY) - n * S - wb) / (SW + (vn(b * 0.03, n * 7 + (v ? 0 : 90)) - 0.5) * 3);
    return [t < 1 ? 5 + HS * prof(t) : 0, t];
}
// → [высота, тесто ли, румянец, вишня]
function field(x, y, onlyV) {
    let [h, id] = jam(x, y), m = 0, br = 0;
    const put = (q, b) => { if (q > h) { h = q; m = 1; br = b; id = 0; } };
    const dq = Math.hypot(x - X.x, y - X.y);
    if (dq >= XR + 4) {
        const i = Math.round((x - OX) / S), wb = (fbm(i * 9.1, y * 0.02) - 0.5) * 5;
        const t = Math.abs(x - OX - i * S - wb) / (SW + (vn(y * 0.03, i * 7) - 0.5) * 3);
        if (t < 1) { const z = onlyV ? 0 : AW * Math.cos(Math.PI * ((y - OY) / S + i)); put(5 + z + HS * prof(t), 0.1 + z * 0.045 + 0.25 * t * t); }
        if (!onlyV) {
            const j = Math.round((y - OY) / S), wb2 = (fbm(x * 0.02, j * 9.1 + 50) - 0.5) * 5;
            const t2 = Math.abs(y - OY - j * S - wb2) / (SW + (vn(x * 0.03, j * 7 + 90) - 0.5) * 3);
            if (t2 < 1) { const z = -AW * Math.cos(Math.PI * ((x - OX) / S + j)); put(5 + z + HS * prof(t2), 0.1 + z * 0.045 + 0.25 * t2 * t2); }
        }
    }
    const rt = Math.abs(dq - XR - 4) / 7.5;              // колечко вокруг окошка крестика
    if (rt < 1) put(8 + 7 * prof(rt), 0.35);
    if (dq < XR + 3) {                                   // крестик: светлее всего теста
        const a = XR / 2;
        for (const g of [seg(x, y, X.x - a, X.y - a, X.x + a, X.y + a, 6), seg(x, y, X.x + a, X.y - a, X.x - a, X.y + a, 6)]) if (g < 1) put(11 + 6 * prof(g), -0.35);
    }
    const [d, s] = border(x, y), t = Math.abs(d - 9) / (d < 9 ? 26 : 15.5);
    if (t < 1) {
        const n = Math.round(PER / 25), fl = Math.cos((s / PER * n + (d - 9) * 0.028) * 2 * Math.PI), p = Math.sqrt(1 - t * t);
        put(6 + 13 * p + 3.4 * fl * p, 0.42 + fl * 0.22 + (1 - t) * 0.1);
    }
    return [h, m, br, id];
}

const lin = (c) => [1, 3, 5].map(i => (parseInt(c.substr(i, 2), 16) / 255) ** 2.2);
const C = {};
for (const k in box.PALETTE.kitchenPie) C[k] = lin(box.PALETTE.kitchenPie[k]);

function bake({ done, hole, onlyV, bars }, sc) {
    const w = Math.round(W * sc), hh = Math.round(H * sc), N = w * hh;
    const hf = new Float32Array(N), mt = new Uint8Array(N), br = new Float32Array(N), ids = new Float32Array(N), ed = hole ? new Float32Array(N) : null, al = bars ? new Float32Array(N) : null;
    for (let j = 0, k = 0; j < hh; j++) for (let i = 0; i < w; i++, k++) {
        const x = (i + 0.5) / sc, y = (j + 0.5) / sc;
        const wx = x + (vn(x * 0.11, y * 0.11) - 0.5) * 1.6, wy = y + (vn(x * 0.11 + 60, y * 0.11) - 0.5) * 1.6;
        if (hole) { ed[k] = sdHole(wx, wy); if (ed[k] < -30) continue; }
        let f;
        if (bars) {
            const [q, t] = bar(wx, wy, bars === 'v');
            f = [q, 1, 0.1 + 0.25 * Math.min(1, t * t), 0];
            al[k] = Math.max(0, Math.min(1, (1 - t) * SW * sc + 0.5));
        } else f = field(wx, wy, onlyV);
        let h = f[0];
        if (f[1]) h += (vn(x * 0.09, y * 0.09) - 0.5) * 1.5 + (vn(x * 0.25, y * 0.25) - 0.5) * 0.5 + (vn(x * 0.7, y * 0.7) - 0.5) * 0.12;
        mt[k] = f[1]; br[k] = f[2]; ids[k] = f[3];
        if (hole) {                                      // срез укуса: мякиш у теста, варенье у вишни
            const e = ed[k], E = 6 + (vn(x * 0.3, y * 0.3) - 0.5) * 4;
            if (e < E) { h = Math.min(h, mix(-3, h, Math.sqrt(Math.max(0, e) / E))); mt[k] = e < 0 ? 9 : (f[1] ? 2 : 3); }
        }
        hf[k] = h;
    }
    const blur = (src, r) => {
        let a = src;
        for (let p = 0; p < 2; p++) {
            const b = new Float32Array(N), c = new Float32Array(N), n = 2 * r + 1;
            for (let j = 0; j < hh; j++) { const o = j * w; let s = 0; for (let i = -r; i <= r; i++) s += a[o + Math.max(0, Math.min(w - 1, i))]; for (let i = 0; i < w; i++) { b[o + i] = s / n; s += a[o + Math.min(w - 1, i + r + 1)] - a[o + Math.max(0, i - r)]; } }
            for (let i = 0; i < w; i++) { let s = 0; for (let j = -r; j <= r; j++) s += b[Math.max(0, Math.min(hh - 1, j)) * w + i]; for (let j = 0; j < hh; j++) { c[j * w + i] = s / n; s += b[Math.min(hh - 1, j + r + 1) * w + i] - b[Math.max(0, j - r) * w + i]; } }
            a = c;
        }
        return a;
    };
    const bl = blur(hf, Math.round(3.2 * sc)), sm = hole ? blur(ed.map(e => e > 0 ? 1 : 0), Math.round(4 * sc)) : null;
    const L = [-0.46, -0.66, 0.6], hn = Math.hypot(L[0], L[1], L[2] + 1), hv = [L[0] / hn, L[1] / hn, (L[2] + 1) / hn];
    const out = Buffer.alloc(N * 4), SH = box.PALETTE.kitchenPie.shade, sh8 = [1, 3, 5].map(i => parseInt(SH.substr(i, 2), 16));
    for (let j = 0, k = 0; j < hh; j++) for (let i = 0; i < w; i++, k++) {
        if (hole && ed[k] <= -0.5) {                     // тень корки на сцене
            const a = 0.62 * sm[Math.max(0, j - Math.round(4 * sc)) * w + Math.max(0, i - Math.round(2 * sc))];
            out[k * 4] = sh8[0]; out[k * 4 + 1] = sh8[1]; out[k * 4 + 2] = sh8[2]; out[k * 4 + 3] = Math.round(255 * a);
            continue;
        }
        const x = (i + 0.5) / sc, y = (j + 0.5) / sc, h = hf[k], m = mt[k], soft = m === 1 ? 0.75 : 1;
        const hx = (hf[j * w + Math.min(w - 1, i + 1)] - hf[j * w + Math.max(0, i - 1)]) * sc / 2;
        const hy = (hf[Math.min(hh - 1, j + 1) * w + i] - hf[Math.max(0, j - 1) * w + i]) * sc / 2;
        const q = 1 / Math.hypot(hx * soft, hy * soft, 1), nx = -hx * soft * q, ny = -hy * soft * q;
        const dif = Math.max(0, nx * L[0] + ny * L[1] + q * L[2]), nh = Math.max(0, nx * hv[0] + ny * hv[1] + q * hv[2]);
        let sh = 0;
        for (const n of [2, 4, 7, 11]) {
            const a = i + Math.round(L[0] * n * sc), b = j + Math.round(L[1] * n * sc);
            if (a < 0 || b < 0) continue;
            const dd = hf[b * w + a] - h - n * 0.75;
            if (dd > 0) sh = Math.max(sh, Math.min(1, dd / 3.5));
        }
        const ao = Math.max(0.35, Math.min(1.08, 1 - (bl[k] - h) * 0.075));
        let c, spec;
        if (m === 1) {
            const n1 = fbm(x * 0.045, y * 0.045) - 0.5, n2 = fbm(x * 0.35, y * 0.35) - 0.5;
            const b = (br[k] + (h - 11) * 0.035 + n1 * 0.8 + n2 * 0.16 + 0.12) * done;
            c = [0, 1, 2].map(z => mix(mix(mix(C.raw[z], C.gold[z], Math.min(1, done * 1.15)), C.brown[z], ss(0.15, 0.85, b)), C.dark[z], ss(0.8, 1.5, b) * 0.75));
            spec = (0.1 + 0.3 * done) * Math.pow(nh, 26) + 0.14 * done * Math.pow(nh, 7);
            const gx = Math.floor(x / 5), gy = Math.floor(y / 5), g = nt[((gy * 7 & 255) << 8) + (gx * 13 & 255)];   // сахар
            if (g > 0.955 && Math.hypot(x - (gx + 0.3 + (g - 0.955) * 8) * 5, y - (gy + 0.5) * 5) < 0.95) { c = C.sugar; spec += 0.25; }
        } else if (m === 2) {
            const l = fbm(x * 0.5, y * 0.5);
            c = [0, 1, 2].map(z => mix(C.crumb[z], C.crumbLo[z], ss(0.35, 0.65, l) * 0.8) * mix(1, 0.92, done));
            spec = 0;
        } else {
            const t = ids[k];
            c = t ? [0, 1, 2].map(z => mix(C.cherry[z], C.cherryLo[z], t)) : C.jam;
            spec = 0.95 * Math.pow(nh, 60) + (t ? 0.12 : 0.02) * Math.pow(nh, 9);
        }
        const flat = m === 2, key = (flat ? 0.72 : dif) * (1 - (flat ? 0.2 : 0.62) * sh) * 1.2, amb = 0.4 * (flat ? 1 : ao);
        const wm = [1.05, 0.98, 0.86], cl = [0.92, 0.8, 0.82], sp = [1, 0.93, 0.8];
        for (let z = 0; z < 3; z++) {
            const v = c[z] * (key * wm[z] + amb * cl[z]) * mix(1, ao, flat ? 0 : 0.55) + spec * (1 - sh) * sp[z];
            out[k * 4 + z] = Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2));
        }
        out[k * 4 + 3] = hole ? Math.round(255 * Math.min(1, ed[k] + 0.5)) : bars ? Math.round(255 * al[k]) : 255;
    }
    return { w, h: hh, out };
}

// Стоячие картинки — в двух точках на единицу, как рамки остальных игр; те,
// что видны только в движении, — в полутора: разницы не видно, а в
// памяти они вдвое легче.
const JOBS = {
    'rim':    { done: 1, hole: true, size: 2 },
    'gold':   { done: 1, size: 2 },
    'raw':    { done: 0, size: 1.5 },
    'raw-v':  { done: 0, onlyV: true, size: 1.5 },
    'bars-v': { done: 1, bars: 'v', size: 1.5 },
    'bars-h': { done: 1, bars: 'h', size: 1.5 }
};
module.exports = { sdHole, I };
if (require.main === module) {
    const one = process.argv[2];
    if (one) {
        const J = JOBS[one], r = bake(J, 2), raw = path.join(require('os').tmpdir(), `pie-${process.pid}.raw`), f = path.join(OUT, one + '.webp');
        fs.mkdirSync(OUT, { recursive: true });
        fs.writeFileSync(raw, r.out);
        const py = 'import sys\nfrom PIL import Image\nn,w,h,k,a,o=sys.argv[1:]\nim=Image.frombytes("RGBA",(int(w),int(h)),open(n,"rb").read())\nif a=="0": im=im.convert("RGB")\nif k!="2":\n s=(round(390*float(k)),round(844*float(k)))\n im=im.convert("RGBa").resize(s,Image.LANCZOS).convert("RGBA") if a=="1" else im.resize(s,Image.LANCZOS)\nim.save(o,quality=84,method=6)';
        const p = spawnSync('python3', ['-c', py, raw, r.w, r.h, J.size, J.hole || J.bars ? 1 : 0, f].map(String), { stdio: 'inherit' });
        fs.unlinkSync(raw);
        if (p.status) process.exit(1);
        console.log(one, Math.round(fs.statSync(f).size / 1024) + ' КБ');
    } else {
        const kids = Object.keys(JOBS).map(k => new Promise(ok => spawn(process.execPath, [__filename, k], { stdio: 'inherit' }).on('exit', ok)));
        Promise.all(kids).then(c => process.exit(c.some(Boolean) ? 1 : 0));
    }
}
