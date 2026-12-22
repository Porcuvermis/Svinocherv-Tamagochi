// ================= САД: СБОР УРОЖАЯ =================
// Продолжение GARDEN_ART и GardenDigFx: перчатка-кулак, вспученная земля,
// корнеплод в земле, выдернутое растение с корнями, рывок. Ход работы —
// sloth-harvest.js. Подключается после garden-can.js.
//
// ---------- ЗАЧЕМ ----------
// Было: раскрытая перчатка висела перед стеблем и ехала вверх за пальцем,
// растение пропадало одним кадром, а морковка и картошка росли на макушке
// стебля, как помидор. Теперь:
//   • корнеплоды (ROOT_FRUIT) сидят в земле: у созревшего из земли торчит
//     плечико морковки или бок картофелины, ботва над ними;
//   • перчатка сжимается кулаком на стебле у самой земли;
//   • тянешь пальцем вверх — растение вытягивается и дрожит, корнеплод
//     показывается из земли, земля у корня вспучивается и трескается,
//     сыплются крошки, в пальце щелчки;
//   • отпустил не дотянув — растение пружинит обратно в землю;
//   • дотянул — рывок: земля брызжет, клуб пыли, растение выскакивает с
//     корнями и комьями на них (корнеплод — целиком), кулак трясёт его —
//     с корней сыплется земля, — потом оно лопается искрами, и на его месте
//     всплывает добыча; на грядке остаётся ямка и затягивается.
Object.assign(GARDEN_ART, {
    // Корнеплоды: как лежит рисунок кухни в земле. rot — поворот (у кухни
    // морковь лежит наискось), s — масштаб, x, y — где после поворота её
    // «плечо» (верх) относительно корня растения, peek — сколько торчит над
    // землёй у созревшего. Остальные плоды висят на стебле (garden-art-plant).
    ROOT_FRUIT: {
        carrot: { rot: 50, s: 0.62, x: 3.6, y: 17.8, peek: 7 },
        potato: { rot: -12, s: 0.44, x: 0, y: 6.2, peek: 7 }
    },

    // Устройство сбора: grip — на какой высоте над корнем кулак берёт
    // стебель, s — масштаб кулака; насколько растение поднимается и
    // вытягивается за палец (liftOf); heave — как вспучивается земля.
    HARVEST: { grip: 25, s: 1.3, lift: [5, 13], stretch: 0.1, heave: [9, 9, 2, 3.5] },

    // Подъём от тяги: сначала туго (земля держит), к концу поддаётся.
    liftOf(pull) {
        const L = this.HARVEST.lift, p = Math.max(-0.4, Math.min(1, pull));
        return L[0] * p + L[1] * p * p * p;
    },

    // Рисунок кухни без её тени: тень лежит под предметом на полке, а в
    // земле и в воздухе она была бы пятном не к месту.
    fruitBare(key, seed) {
        return KITCHEN_ART.ingredient(key, seed).replace(/<ellipse class="kt-shade"[^>]*\/>/g, '');
    },

    // Корнеплод на месте: в системе корня растения (0, 0). full — целиком
    // (выдернутый); иначе — обрезан по земле, над землёй торчит peek.
    rootFruitArt(key, seed, scale) {
        const R = this.ROOT_FRUIT[key], s = R.s * (scale || 1);
        return `<g transform="translate(${(R.x * s / R.s).toFixed(2)} ${(R.y * s / R.s).toFixed(2)}) rotate(${R.rot}) scale(${s.toFixed(3)})">${this.fruitBare(key, seed)}</g>`;
    },

    // Корнеплод в грядке (координаты грядки): обрезан по земле, перед ним
    // валик земли. Внутренняя группа .gd-root — её поднимает тяга
    // (sloth-harvest.js), и корнеплод показывается из земли, а обрезка
    // остаётся на месте. ripening — ещё мелкий и едва торчит.
    rootFruit(key, seed, state, uid) {
        const R = this.ROOT_FRUIT[key];
        if (!R || typeof KITCHEN_ART === 'undefined') return '';
        const y0 = this.SOIL_Y - 18, sc = state === 'ripe' ? 1 : 0.7, peek = R.peek * (state === 'ripe' ? 1 : 0.5);
        const id = `gd-root-cut-${uid}`;
        return `<g class="gd-root-wrap">
            <clipPath id="${id}"><rect x="-60" y="${y0 - 120}" width="120" height="${120 + 1.2}"/></clipPath>
            <g clip-path="url(#${id})"><g class="gd-root"><g transform="translate(0 ${(y0 - peek).toFixed(1)})">${this.rootFruitArt(key, seed, sc)}</g></g></g>
            ${this.digCollar(0, y0 + 1.5, 7 * sc + 2, 5)}
        </g>`;
    },

    // ---------- КУЛАК ----------
    // Перчатка, сжатая на вертикальном стебле, вид спереди: четыре согнутых
    // пальца лежат поперёк стебля друг над другом, большой (серый, как у
    // перчатки) — поверх указательного, тыльная сторона и манжета уходят
    // вправо-вниз, к игроку. Начало координат — ось стебля в середине
    // хвата. Та же манера, что у раскрытой перчатки (garden-sow.js): тёмный
    // силуэт толстой линией, заливки поверх без линии.
    FIST_F: [[-9.6, -10.1, 13.8, 5.2], [-10.2, -4.9, 14.4, 5.2], [-9.8, 0.3, 14, 5], [-8.8, 5.3, 12.6, 4.4]],
    fist(o) {
        const ink = gdInk(), S = gdS(), k = gdPal(), r = k.glove, g = k.gloveGrey;
        const dirt = Math.max(0, Math.min(1, (o && o.dirt) || 0));
        const back = 'M0.5 -11.6 Q12.6 -12.6 13.6 -3 L14.2 6.4 Q13.6 11.4 7 11.6 L1 11 Z';
        const cuff = 'M7.6 3.6 L15.6 -1.2 L25.4 13.6 Q21 18.4 16 19.6 Z';
        const fingers = this.FIST_F.map(f => `<rect x="${f[0]}" y="${f[1]}" width="${f[2]}" height="${f[3]}" rx="${(f[3] / 2).toFixed(2)}"/>`).join('');
        const thumb = '<rect x="-7" y="-2.6" width="17.4" height="5.2" rx="2.6" transform="translate(1.2 -11.2) rotate(5)"/>';
        const out = [`
            <g fill="${ink}" stroke="${ink}" stroke-width="${(S.structure * 2).toFixed(1)}" stroke-linejoin="round">
                <path d="${cuff}"/><path d="${back}"/>${fingers}${thumb}
            </g>
            <path d="${cuff}" fill="${r[700]}"/>
            ${[0, 1, 2, 3, 4, 5, 6].map(j => { const u = j / 6, x0 = 9 + 8.2 * u, y0 = 4.4 - 4.8 * u;
                return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} l${(7.4 - 1.4 * u).toFixed(1)} ${(11.4 + 1.6 * u).toFixed(1)}" stroke="${r[900]}" stroke-width="${S.hairline}" opacity="0.6"/>`; }).join('')}
            <rect x="15.6" y="9" width="6" height="4.8" rx="1.2" transform="rotate(-34 18.6 11.4)" fill="url(#gdg-glove-grey)" stroke="${ink}" stroke-width="${S.detail}"/>
            <path d="${back}" fill="url(#gdg-glove)"/>
            <path d="M3 -9.6 Q11.4 -10 11.8 -2.6 L12.2 5.4" fill="none" stroke="${r[900]}" stroke-width="${S.hairline}" stroke-dasharray="1.1 0.9" opacity="0.65"/>
            <g fill="url(#gdg-glove)">${fingers}</g>
            ${this.FIST_F.map(f => `<path d="M${(f[0] + 2).toFixed(1)} ${(f[1] + 1.1).toFixed(1)} H${(f[0] + f[2] - 3).toFixed(1)}" stroke="${r[100]}" stroke-width="1" stroke-linecap="round" opacity="0.55"/>
                <path d="M${(f[0] + 1.2).toFixed(1)} ${(f[1] + f[3] - 0.5).toFixed(1)} H${(f[0] + f[2] - 1.6).toFixed(1)}" stroke="${r[900]}" stroke-width="${S.hairline}" opacity="0.7"/>
                <path d="M${(f[0] + 3).toFixed(1)} ${(f[1] + 0.9).toFixed(1)} q-1.8 ${(f[3] / 2 - 0.9).toFixed(1)} 0 ${(f[3] - 1.8).toFixed(1)}" fill="none" stroke="${r[700]}" stroke-width="${S.hairline}" opacity="0.8"/>`).join('')}
            <g fill="url(#gdg-glove-grey)">${thumb}</g>
            <path d="M-4.4 -12.9 Q2 -13.3 8.6 -12.2" fill="none" stroke="${g[100]}" stroke-width="0.9" stroke-linecap="round" opacity="0.7"/>
            <path d="M-3.8 -9.4 Q2.4 -9 8.6 -8.4" fill="none" stroke="${g[700]}" stroke-width="${S.hairline}" stroke-dasharray="1 0.8" opacity="0.9"/>`];
        // Земля — на нижних пальцах: ими перчатка берёт стебель у самой земли.
        if (dirt > 0.02) {
            this.FIST_F.slice(2).forEach(f => out.push(`<rect x="${(f[0] + 0.6).toFixed(1)}" y="${(f[1] + f[3] * 0.45).toFixed(1)}" width="${(f[2] * 0.55).toFixed(1)}" height="${(f[3] * 0.5).toFixed(1)}" rx="${(f[3] * 0.25).toFixed(2)}" fill="${k.soil[500]}" opacity="${(0.35 + 0.4 * dirt).toFixed(2)}"/>`));
            out.push(`<circle cx="-6.4" cy="8.4" r="0.7" fill="${k.soil[700]}"/><circle cx="-1.6" cy="3.6" r="0.6" fill="${k.soilDry}"/>`);
        }
        return out.join('');
    },

    // ---------- ВСПУЧЕННАЯ ЗЕМЛЯ ----------
    // Корень держит, земля вокруг стебля приподнимается бугром и трескается
    // лучами. Координаты грядки, у корня растения.
    heave(pull) {
        const p = Math.max(0, Math.min(1, pull));
        if (p < 0.03) return '';
        const k = gdPal(), ink = gdInk(), S = gdSZ(), H = this.HARVEST.heave, y = this.SOIL_Y - 17;
        const rx = H[0] + H[1] * p, ry = H[2] + H[3] * p;
        const out = [`<ellipse cx="1" cy="${(y + 1.6).toFixed(1)}" rx="${(rx * 1.15).toFixed(1)}" ry="${(ry * 0.7).toFixed(1)}" fill="${k.soilDeep}" opacity="${(0.25 + 0.2 * p).toFixed(2)}"/>
            <path d="M${(-rx).toFixed(1)} ${(y + 1).toFixed(1)} Q${(-rx * 0.55).toFixed(1)} ${(y - ry).toFixed(1)} 0 ${(y - ry * 1.05).toFixed(1)} Q${(rx * 0.55).toFixed(1)} ${(y - ry).toFixed(1)} ${rx.toFixed(1)} ${(y + 1).toFixed(1)} Q0 ${(y + 2.4).toFixed(1)} ${(-rx).toFixed(1)} ${(y + 1).toFixed(1)} Z"
                  fill="url(#gdg-clod)" stroke="${gdMix(ink, k.soil[700], 0.35)}" stroke-width="${S.detail}"/>
            <path d="M${(-rx * 0.6).toFixed(1)} ${(y - ry * 0.55).toFixed(1)} Q${(-rx * 0.3).toFixed(1)} ${(y - ry * 0.95).toFixed(1)} ${(rx * 0.05).toFixed(1)} ${(y - ry * 0.98).toFixed(1)}" fill="none" stroke="${k.soilDry}" stroke-width="1" stroke-linecap="round" opacity="0.8"/>`];
        if (p > 0.15) {
            const q = (p - 0.15) / 0.85;
            // Трещины лучами от стебля: тёмная щель и светлая кромка.
            [[-0.95, -0.15, 1], [-0.45, -0.85, 0.7], [0.35, -0.9, 0.8], [0.9, -0.2, 1], [0.15, 0.6, 0.6]].forEach(([dx, dy, s]) => {
                const x0 = dx * 2.5, y0 = y - ry * 0.6 + dy * 1.4, L = (3 + 9 * q) * s;
                const x1 = x0 + dx * L, y1 = y0 + dy * L * 0.35;
                out.push(`<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} L${((x0 + x1) / 2 + dy).toFixed(1)} ${((y0 + y1) / 2 - dx * 0.6).toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}"
                    fill="none" stroke="${k.soilDeep}" stroke-width="${(0.7 + 0.9 * q).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`);
            });
        }
        return out.join('');
    },

    // Кулак на стебле в работе: поднят вместе с растением на liftOf(pull),
    // дрожит от натуги, под ним бугор земли.
    harvestTool(w) {
        const H = this.HARVEST, p = Math.max(0, w.pull || 0), lift = this.liftOf(p);
        const j = 0.8 * p * p, jx = (Math.random() - 0.5) * j, jy = (Math.random() - 0.5) * j;
        const y = this.SOIL_Y - 18 - H.grip - lift;
        return `${this.heave(p)}
            <g transform="translate(${(1 + jx).toFixed(2)} ${(y + jy).toFixed(2)}) rotate(${(-5 * p).toFixed(1)}) scale(${H.s})">${this.fist({ dirt: 0.25 })}</g>`;
    },

    // ---------- ВЫДЕРНУТОЕ ----------
    // Корни в системе корня растения: тонкие бурые нити вниз, на них комья
    // земли и волоски. У корнеплода корень — он сам, и нити растут из его
    // кончика; у картошки на нитях висят клубни.
    roots(key, seed) {
        const k = gdPal(), ink = gdInk(), S = gdSZ(), rng = gdRng((seed || 3) * 13 + 7);
        const R = key && this.ROOT_FRUIT[key];
        const out = [];
        const base = key === 'carrot' ? { x: 2.5, y: 30 } : { x: 0, y: 0 };
        const n = key === 'carrot' ? 4 : 7;
        for (let i = 0; i < n; i++) {
            const a = (i / (n - 1) - 0.5) * (key === 'carrot' ? 1.2 : 2.2), L = (key === 'carrot' ? 6 : 11) + rng() * 8;
            const x1 = base.x + Math.sin(a) * L, y1 = base.y + Math.cos(a) * L * 0.9;
            const mx = base.x + Math.sin(a) * L * 0.5 + (rng() - 0.5) * 4, my = base.y + Math.cos(a) * L * 0.45;
            out.push(`<path d="M${base.x} ${base.y} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${k.bark[300]}" stroke-width="${(1.3 - i * 0.05).toFixed(2)}" stroke-linecap="round"/>
                <path d="M${mx.toFixed(1)} ${my.toFixed(1)} l${((rng() - 0.5) * 5).toFixed(1)} ${(2 + rng() * 2).toFixed(1)}" fill="none" stroke="${k.bark[300]}" stroke-width="0.6" stroke-linecap="round" opacity="0.8"/>`);
        }
        // Комья земли, налипшие на корни.
        if (key !== 'carrot') {
            out.push(`<path d="${this.blob(7, 4, 41, 0.18, 9)}" transform="translate(0 3.5)" fill="url(#gdg-clod)" stroke="${gdMix(ink, k.soil[700], 0.35)}" stroke-width="${S.detail}"/>`);
        }
        [[-6, 9, 2.4], [5, 12, 2], [-1, 15, 1.7], [8, 5, 1.6]].forEach(([x, y, r], j) => {
            if (key === 'carrot' && j > 1) return;
            out.push(`<circle cx="${(base.x + x * (key === 'carrot' ? 0.5 : 1)).toFixed(1)}" cy="${(base.y * 0.6 + y * 0.8).toFixed(1)}" r="${r}" fill="${j % 2 ? k.soil[500] : k.soil[300]}" stroke="${gdMix(ink, k.soil[700], 0.4)}" stroke-width="0.6"/>`);
        });
        if (key === 'potato' && R) {
            // Клубни на корнях: три, разной величины.
            [[-9, 12, 0.62, -20], [9, 16, 0.5, 25], [0, 22, 0.42, 5]].forEach(([x, y, s, a]) => {
                out.push(`<g transform="translate(${x} ${y}) rotate(${a}) scale(${(R.s * s).toFixed(3)})">${this.fruitBare('potato', seed + x)}</g>`);
            });
        }
        return out.join('');
    },

    // Выдернутое растение целиком, в системе корня: корни, корнеплод
    // (целиком), само растение.
    uprooted(plantArt, key, seed) {
        const y0 = this.SOIL_Y - 18;
        const root = key && this.ROOT_FRUIT[key] && key !== 'potato' ? this.rootFruitArt(key, seed) : '';
        return `${this.roots(key, seed)}${root}<g transform="translate(0 ${-y0})">${plantArt}</g>`;
    }
});

// ---------- РЫВОК И ЛЮБАЯ ФУНКЦИЯ ВРЕМЕНИ ----------
// fn — частица без своего рисунка: зовёт fn(q) каждый кадр, пока q < 1.
// Рывок и пружина отпущенного растения — ею, а не отдельными видами
// частиц: их ход целиком описан в одном месте (sloth-harvest.js).
Object.assign(GardenDigFx, {
    fn(life, fn) {
        const p = { kind: 'fn', t0: performance.now(), life, fn, dead: false };
        this.parts.push(p);
        this.loop();
        return p;
    }
});
(function () {
    const base = GardenDigFx.tick;
    GardenDigFx.tick = function (p, now) {
        if (p.kind !== 'fn') return base.call(this, p, now);
        if (p.dead) return false;
        const q = Math.min(1, (now - p.t0) / p.life);
        p.fn(q);
        return q < 1;
    };
})();
