// ============ ПРОВЕРКА ПОДГОНКИ КУХНИ ПОД ГЕЙМПЛЕЙ ============
//
// Прогонные тесты (test-kitchen.js, test-kitchen-block.js) отвечают на
// вопрос «дошло ли до конца». Они были зелёными, когда нижняя полка уехала
// за доску, кучки летели мимо кастрюли, а доска при нарезке висела ниже
// стола (docs/traps.md, п. 12а). Здесь — СТОИТ ЛИ ВСЁ ТАМ, ГДЕ ДОЛЖНО.
//
// Кухня теперь — каркас в метрах и одна камера (kitchen-room.js), и места
// выводятся из него проекцией. Поэтому «парит над столешницей» и «не под
// тем углом» не бывает по построению; проверяется то, что построение не
// гарантирует:
//   1. ВИДИМОСТЬ   — гнездо видно в своём кадре камеры, а не за краем;
//   2. ЗАЗОР       — то, что берут пальцем, не налезает друг на друга;
//   3. ХОЛОДИЛЬНИКИ — на каждой ступени все открытые продукты на полках, в
//                    кадре, не на раме и не под доской в руках;
//   4. ДОСКА НА СТОЛЕ — в нарезке доска в руках совпадает с доской стола
//                    и лежит в пределах столешницы;
//   5. ЦЕЛЬ        — зона кастрюли накрывает кастрюлю и не накрывает бутыли;
//   6. ДОСЯГАЕМОСТЬ — бутыль, кастрюля крупнее пальца в своём кадре;
//   7. РАКОВИНА    — доска вдоль закрывает кран и бутыли, но не кастрюлю
//                    (план 35, п. 9).
//
// Запуск: node tools/check-kitchen-fit.js   (секунда, без браузера)

const fs = require('fs');
const load = (f) => fs.readFileSync(f, 'utf8');
const scope = eval(
    'var window = {};\n' +
    load('src/core/palette.js') + '\n' +
    load('src/config/kitchen.js') + '\n' +
    load('src/minigames/gluttony/kitchen-room.js') + '\n' +
    load('src/minigames/gluttony/kitchen-room-paint.js') + '\n' +
    load('src/minigames/gluttony/kitchen-room-paint-fridge.js') + '\n' +
    load('src/minigames/gluttony/kitchen-fridge-old.js') + '\n' +
    load('src/minigames/gluttony/kitchen-fridge-flesh.js') + '\n' +
    load('src/minigames/gluttony/kitchen-fridges.js') + '\n' +
    load('src/minigames/gluttony/kitchen-room-paint-board.js') + '\n' +
    load('src/minigames/gluttony/kitchen-room-sprites.js') + '\n' +
    load('src/minigames/gluttony/kitchen-art.js') + '\n' +
    '({ ART: KITCHEN_ART, R: KITCHEN_ROOM, CFG: KITCHEN, FR: KITCHEN_FRIDGES, SP: KitchenRoomSprites, P: KitchenRoomPaint })');
const ART = scope.ART, R = scope.R;

let bad = 0, total = 0;
const ok = (name, cond, detail) => {
    total++;
    if (!cond) bad++;
    console.log(`${cond ? '  ok  ' : ' ПЛОХО'} ${name}${detail ? '   ' + detail : ''}`);
};
const head = (t) => console.log('\n--- ' + t + ' ---');
const f1 = (v) => v.toFixed(1);

// Камера: тот же расчёт, что в GluttonyMinigame.setCamera. Повторён здесь
// намеренно — проверка должна считать сама, а не спрашивать у проверяемого.
function cam(name) {
    const f = ART.FOCUS[name];
    const s = Math.min(390 / f.w, 844 / f.h);
    return {
        s,
        tx: 195 - s * (f.x + f.w / 2),
        ty: 422 - s * (f.y + f.h / 2),
        at(p) { return { x: this.s * p.x + this.tx, y: this.s * p.y + this.ty }; }
    };
}

// Безопасная зона экрана: сверху шапка окна, снизу — край пальца у рамки.
const SAFE = { x0: 14, x1: 376, y0: 70, y1: 820 };
const onScreen = (q, m) => q.x >= SAFE.x0 + (m || 0) && q.x <= SAFE.x1 - (m || 0) &&
                           q.y >= SAFE.y0 + (m || 0) && q.y <= SAFE.y1 - (m || 0);

const S = ART.SLOTS, FG = ART.FG;

head('1. ВИДИМОСТЬ');
{
    const st = cam('sink'), PS = ART.potSlots('sink');
    S.bottles.forEach((b, i) => { const q = st.at(b); ok(`бутыль ${i + 1} в кадре раковины`, onScreen(q, 20), `${f1(q.x)}, ${f1(q.y)}`); });
    [['кастрюля', PS.pot], ['горловина', PS.mouth], ['лейка крана', S.hose]].forEach(([n, p]) => {
        const q = st.at(p); ok(`${n} в кадре раковины`, onScreen(q, 20), `${f1(q.x)}, ${f1(q.y)}`);
    });
    // Всё, чем наливают, — левая колонка (план 35, разд. 3): кран и бутыли
    // левее кастрюли.
    const pq = st.at(PS.pot), hq0 = st.at(S.hose);
    ok('кран у левого края', hq0.x < 130, `x ${f1(hq0.x)}`);
    ok('бутыли левее кастрюли', S.bottles.every(b => st.at(b).x < pq.x - 80), `кастрюля x ${f1(pq.x)}`);
    const pc = cam('pot'), PT = ART.potSlots('stove'), sp = pc.at(PT.spoon), pp = pc.at(PT.pot);
    ok('ложка в кадре кастрюли', onScreen(sp, 30), `${f1(sp.x)}, ${f1(sp.y)}`);
    ok('кастрюля в кадре плиты', onScreen(pp, 0), `${f1(pp.x)}, ${f1(pp.y)}`);
    const ov = cam('overview'), fs0 = ov.at(ART.FEED_SPOT);
    ok('место червя на общем виде', fs0.x > 120 && fs0.x < 300 && fs0.y > 500, `${f1(fs0.x)}, ${f1(fs0.y)}`);
}

head('2. ЗАЗОР');
{
    const st = cam('sink');
    const bw = 2 * R.BOTTLE.r * R.CAM.f / R.BOTTLES[0].z * st.s;
    for (let i = 1; i < S.bottles.length; i++) {
        const gap = (S.bottles[i].x - S.bottles[i - 1].x) * st.s;
        ok(`бутыли ${i}–${i + 1} не слиплись`, gap > bw + 8, `шаг ${f1(gap)} при ширине ${f1(bw)}`);
    }
    const hq = st.at(S.hose), b0 = st.at(S.bottles[0]);
    ok('лейка крана не на бутыли', Math.abs(hq.x - b0.x) > 30, `${f1(Math.abs(hq.x - b0.x))}`);
}

head('3. ХОЛОДИЛЬНИКИ');
scope.FR.LIST.forEach((D, lv) => {
    // У каждой ступени свои полки и свой кадр: на них видны ВСЕ виды
    // продуктов, открытые к этой ступени, ничто не налезает на раму и не
    // прячется под доской в руках.
    ART.dressFridge(lv, null);
    const c = cam('fridge'), n = `ступень ${lv}: `, F = R.FRIDGE, sh = FG.shape;
    const kinds = {};
    Object.keys(scope.CFG.ingredients).forEach(k => { const it = scope.CFG.ingredients[k]; if (!it.frozen && !((it.tier || 0) > lv)) (kinds[it.type] = kinds[it.type] || []).push(k); });
    const zf = F.z0 + scope.P.FRIDGE_T, left = R.project(F.x0 + F.wall, 1, zf).x, right = R.project(F.x1 - F.wall, 1, zf).x, half = 34 * ART.ITEM;
    Object.keys(kinds).forEach(type => {
        const at = scope.FR.spread(type, kinds[type], kinds[type]).map(p => Object.assign({ p }, ART.shelfSpot(p)));
        ok(n + `«${type}» — всем нашлось место`, at.length === kinds[type].length && new Set(at.map(a => f1(a.x) + ':' + f1(a.y))).size === at.length, `${at.length} видов`);
        ok(n + `«${type}» в кадре и в проёме`, at.every(a => onScreen(c.at(a), 20) && a.x - half * a.scale > left - 2 && a.x + half * a.scale < right + 2));
        let gap = Infinity;
        at.forEach((a, i) => at.slice(i + 1).forEach(b => { if (a.p.row === b.p.row) gap = Math.min(gap, Math.abs(a.x - b.x) * c.s); }));
        ok(n + `«${type}» — палец не путает соседей`, gap > 40, gap < 1e9 ? `шаг ${f1(gap)}` : 'по одному');
    });
    const fz = c.at(S.freezer), low = c.at({ x: S.shelf.cx, y: S.rows[S.rows.length - 1].edge });
    ok(n + 'морозилка в кадре', onScreen(fz, 20), `${f1(fz.x)}, ${f1(fz.y)}`);
    ok(n + 'доска в руках ниже нижней полки', FG.board.fridge.y + Math.min(sh.fl.y, sh.fr.y) > low.y + 10, `полка ${f1(low.y)}`);
    const d = cam('overview').at(S.fridgeDoor);
    ok(n + 'дверь на общем виде', onScreen(d, 30), `${f1(d.x)}, ${f1(d.y)}`);
});
{
    const sh = FG.shape, nearR = FG.board.fridge.x + Math.max(sh.nr.x, sh.fr.x), nearL = FG.board.fridge.x + Math.min(sh.nl.x, sh.fl.x);
    ok('доска в руках целиком по ширине экрана', nearL >= 0 && nearR <= 390, `${f1(nearL)}…${f1(nearR)}`);
}

head('4. ДОСКА НА СТОЛЕ');
{
    const c = cam('chop'), B = R.BOARD, T = R.TABLE, y = R.boardTop(), sh = FG.shape;
    const at = FG.board.chop;
    const corners = [['ближний левый', sh.nl, B.x0, B.z0], ['ближний правый', sh.nr, B.x1, B.z0],
                     ['дальний левый', sh.fl, B.x0, B.z1], ['дальний правый', sh.fr, B.x1, B.z1]];
    corners.forEach(([n, q, x, z]) => {
        const w = c.at(R.project(x, y, z));
        const d = Math.hypot(w.x - (at.x + q.x), w.y - (at.y + q.y));
        ok(`угол «${n}» доски в руках = угол доски стола`, d < 1.5, `промах ${f1(d)}`);
    });
    ok('доска в пределах столешницы', B.x0 > T.x0 && B.x1 < T.x1 && B.z0 > T.z0 && B.z1 < T.z1);
    const kn = FG.knife;
    ok('нож в кадре нарезки', kn.x - 190 > -60 && kn.x + 80 < 400 && kn.y > 100, `${f1(kn.x)}, ${f1(kn.y)}`);
}

head('5. ЦЕЛЬ');
{
    // Налив — у раковины: зона и края кастрюли там, где она стоит.
    const PS = ART.potSlots('sink'), z = PS.zone, inZ = (p) => p.x > z.x && p.x < z.x + z.w && p.y > z.y && p.y < z.y + z.h;
    const P = R.POT, top = R.COUNTER.h + R.COUNTER.top, o = ART.POT_BASE, pl = ART.potPlace('sink');
    const T = q => ({ x: pl.x + (q.x - o.x) * pl.k, y: pl.y + (q.y - o.y) * pl.k });
    const pr = (x, y, zz) => T(R.projectRound(x, y, zz, P.x, P.z));
    const edge = [pr(P.x - P.r, top + P.h, P.z), pr(P.x + P.r, top + P.h, P.z), pr(P.x, top, P.z - P.r)];
    ok('зона кастрюли накрывает её края и дно', edge.every(inZ));
    ok('горловина в зоне', inZ(PS.mouth));
    S.bottles.forEach((b, i) => {
        const half = R.BOTTLE.r * R.CAM.f / R.BOTTLES[i].z;
        ok(`бутыль ${i + 1} на месте не в зоне кастрюли`, b.x + half < z.x, `край ${f1(b.x + half)} < ${f1(z.x)}`);
    });
}

head('6. ДОСЯГАЕМОСТЬ');
{
    // Палец ≈ 44 точки. В руке вещи растут вдвое (GRAB_ZOOM), но взять их
    // надо ДО этого — на месте.
    const st = cam('sink');
    const bh = R.BOTTLE.h * R.CAM.f / R.BOTTLES[0].z * st.s;
    ok('бутыль на месте выше 30 точек', bh > 30, `${f1(bh)}`);
    const pw = 2 * R.POT.r * R.CAM.f / R.SINK_POT.z * st.s;
    ok('кастрюля в кадре раковины шире пальца', pw > 44, `${f1(pw)}`);
    const pc = cam('pot'), pw2 = 2 * R.POT.r * R.CAM.f / R.POT.z * pc.s;
    ok('кастрюля в своём кадре — в полэкрана', pw2 > 190, `${f1(pw2)}`);
}

// Выпуклая оболочка, точка внутри, правая кромка многоугольника на высоте y.
function hull(pts) {
    pts = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), lo = [], up = [];
    pts.forEach(p => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    pts.slice().reverse().forEach(p => { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
    return lo.slice(0, -1).concat(up.slice(0, -1));
}
function inPoly(poly, p) {
    let r = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], b = poly[j];
        if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) r = !r;
    }
    return r;
}
function rightAt(poly, y) {
    let x = -Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], b = poly[j];
        if ((a.y > y) !== (b.y > y)) x = Math.max(x, a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y));
    }
    return x === -Infinity ? null : x;
}

head('7. РАКОВИНА');
{
    // Доска вдоль прилетает и закрывает колонку крана и бутылей: ими больше
    // не пользуются. Кастрюля остаётся открытой — в неё кидают горки.
    const st = cam('sink'), L = scope.SP.longShape(ART.BOARD_LONG_S), at = FG.board.sink;
    const A = p => ({ x: at.x + p.x, y: at.y + p.y });
    // Внутри трапеции доски: по высоте — между торцами, по ширине — между
    // боковыми кромками на этой высоте.
    const inBoard = (p, m) => {
        const nl = A(L.nl), nr = A(L.nr), fl = A(L.fl), fr = A(L.fr);
        if (p.y < fl.y + m || p.y > nl.y - m) return false;
        const t = (p.y - fl.y) / (nl.y - fl.y);
        return p.x > fl.x + (nl.x - fl.x) * t + m && p.x < fr.x + (nr.x - fr.x) * t - m;
    };
    // Весь смеситель: низ корпуса, гребень дуги, конец излива, низ лейки,
    // конец рычага — излив повёрнут вбок, и одного стояка мало.
    const top = R.COUNTER.h + R.COUNTER.top, T = R.TAP, G = R.tapGeo();
    const tap = [[T.x, top + 0.05, T.z], [T.x + T.reach / 2, top + T.h, T.z], G.end, G.headBottom,
                 [T.x + T.bodyR + 0.046, G.y0 + T.body * 0.7 + 0.02, T.z]].map(q => st.at(R.project(q[0], q[1], q[2])));
    ok('доска закрывает кран', tap.every(p => inBoard(p, 0)), tap.map(p => `${f1(p.x)},${f1(p.y)}`).join(' '));
    R.BOTTLES.forEach((b, i) => {
        const pts = [[b.x - R.BOTTLE.r, b.y + R.BOTTLE.h], [b.x + R.BOTTLE.r, b.y + R.BOTTLE.h], [b.x + R.BOTTLE.r, b.y]]
            .map(([x, y]) => st.at(R.project(x, y, b.z)));
        ok(`доска закрывает бутыль ${i + 1}`, pts.every(p => inBoard(p, 0)), pts.map(p => `${f1(p.x)},${f1(p.y)}`).join(' '));
    });
    const PS = ART.potSlots('sink'), rim = st.at(PS.mouth), half = R.POT.r * R.CAM.f / R.SINK_POT.z * st.s;
    const right = Math.max(at.x + L.nr.x, at.x + L.fr.x);
    ok('доска не заходит на кастрюлю', right < rim.x - half - 8, `край доски ${f1(right)}, кастрюля с ${f1(rim.x - half)}`);
    [0, 0.5, 1].forEach(t => { const p = A(L.at(t)); ok(`горка (t=${t}) на экране`, onScreen(p, 30), `${f1(p.x)}, ${f1(p.y)}`); });
    // Мойка из-под доски: либо закрыта, либо видна явно. Уголок её белого
    // борта в пару пикселей у угла доски читался выщербиной в самой доске.
    // Доска здесь — весь силуэт бруска (верх, стенки, скруглённые углы), а
    // не один верх: уголок торчал как раз рядом со стенкой.
    const LB = scope.SP.LONG, PB = scope.P, s = ART.BOARD_LONG_S;
    const sil = hull(PB.plan(LB.x0, LB.z0, LB.x1, LB.z1, PB.BOARD_R).flatMap(([x, z]) => [LB.y, LB.y + R.BOARD.h].map(yy => {
        const p = R.project(x, yy, z); return { x: at.x + (p.x - L.c.x) * s, y: at.y + (p.y - L.c.y) * s };
    })));
    const S = R.SINK, sy = R.COUNTER.h + R.COUNTER.top, sr = 0.035, rimPts = [];
    [[S.x1 - sr, S.z0 + sr, -Math.PI / 2], [S.x1 - sr, S.z1 - sr, 0]].forEach(([cx, cz, a0]) => {
        for (let i = 0; i <= 12; i++) { const a = a0 + Math.PI / 2 * i / 12; rimPts.push(st.at(R.project(cx + sr * Math.cos(a), sy, cz + sr * Math.sin(a)))); }
    });
    const out = Math.max(0, ...rimPts.filter(p => !inPoly(sil, p) && rightAt(sil, p.y) != null).map(p => p.x - rightAt(sil, p.y)));
    ok('мойка из-под доски не торчит уголком', out === 0 || out > 28, `торчит на ${f1(out)}`);
}

console.log(`\n${bad ? 'ПЛОХО' : 'ВСЁ СОШЛОСЬ'}: ${total - bad}/${total}`);
process.exit(bad ? 1 : 0);
