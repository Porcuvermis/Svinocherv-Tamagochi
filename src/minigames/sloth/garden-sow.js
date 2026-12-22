// ================= САД: ПЕРЧАТКА И ПРИКАПЫВАНИЕ =================
// Продолжение GARDEN_ART. Подключается после garden-dig.js: частицы — его
// же движок (GardenDigFx), они общие для лопаты и перчатки.
//
// ---------- ПЕРЧАТКА ВМЕСТО РУКИ ----------
// Игрок просил: в саду работает не голая рука, а рабочая перчатка — так
// логичнее (в земле копаются в перчатках) и рисовать проще. Она одна на
// весь сад: значок «руками», разбор завала, сбор урожая, прикапывание.
// Референс игрока: красный нейлон на тыльной стороне, серый большой палец
// из искусственной кожи, резинка-сборка на запястье, вязаная манжета,
// серая липучка. Деталей ровно столько, чтобы с одного взгляда читалось
// «перчатка», а не «красная рука»: сборка, манжета с рубчиком и серый палец.
//
// ---------- ПРИКАПЫВАНИЕ ----------
// Было: ладонь возила туда-сюда над ямой, рядом надувался бугорок — работа
// ничего не перемещала. Теперь каждое движение что-то переносит:
//   • в начале семечко падает в лунку (видно, ЧТО прикапываем);
//   • вправо — перчатка подъезжает к куче, поднятая над землёй, и в
//     развороте забирает верхний ком: куча убывает ком за комом — те самые
//     комья, что накидала лопата;
//   • влево — перчатка, вдавив пальцы в землю, гонит ком перед собой (с
//     него сыплются крошки) и в развороте сталкивает его в яму: крошки,
//     пыль, перчатка прихлопывает — яма засыпается, потом растёт бугорок;
//   • пальцы перчатки пачкаются землёй всё сильнее;
//   • в конце перчатка прихлопывает бугорок и уходит, на бугорке остаются
//     вмятины от пальцев.
// Перчатка ходит за пальцем по НЕПРЕРЫВНОЙ фазе (w.phase): 0 — над ямой,
// 1 — у кучи. Подъём и наклон сглажены по движению (w.lift, w.lean):
// переключать их скачком в миг зачёта — то же, что было с лопатой, поза
// прыгает.
Object.assign(GARDEN_ART, {
    // Перчатка в системе ладони: пальцы вверх, тыльная сторона к зрителю,
    // правая (большой палец слева). inv — рисунок для позы «пальцы вниз»
    // (повёрнутый на 180°): блики переезжают на другую сторону, иначе свет
    // после поворота шёл бы снизу справа. dirt (0..1) — земля на пальцах.
    //
    // «Контур под заливкой», как у прежней руки: все части сначала одним
    // тёмным силуэтом толстой линией, сверху заливки без линии — пальцы
    // срастаются с ладонью без шва. Между пальцами оставлен зазор, и силуэт
    // просвечивает в нём тонкой линией до костяшек: у перчатки пальцы
    // отдельные «рукава», у голой руки этого не было.
    GLOVE_F: [[-9.4, -15.6, 4.6], [-4.35, -17.8, 4.8], [0.9, -16.6, 4.6], [5.95, -12.6, 4.2]],
    glove(o) {
        const ink = gdInk(), S = gdS(), k = gdPal(), r = k.glove, g = k.gloveGrey;
        const inv = !!(o && o.inv), dirt = Math.max(0, Math.min(1, (o && o.dirt) || 0));
        const suf = inv ? '-inv' : '';
        const F = this.GLOVE_F;
        const palm = 'M-10.4 1.5 Q-10.6 -3.6 -4.5 -3.6 H4.8 Q10.6 -3.6 10.4 1.5 L10 8 Q9.6 12.6 7.6 14.6 H-7.6 Q-9.8 12.6 -10.2 8 Z';
        const cuff = 'M-8.2 13.8 H8.2 L8.9 23 Q0 24.4 -8.9 23 Z';
        // Большой палец короче и прижат к ладони: длинный, оттопыренный под
        // 42° он читался отдельной серой сосиской, а не частью перчатки.
        const thumb = '<rect x="-2.6" y="-10.6" width="5.2" height="11.6" rx="2.6" transform="translate(-9 6.6) rotate(-30)"/>';
        const fingers = F.map(f => `<rect x="${f[0]}" y="${f[1]}" width="${f[2]}" height="${(-f[1]).toFixed(1)}" rx="${(f[2] / 2).toFixed(2)}"/>`).join('');
        const hx = (f) => inv ? f[0] + f[2] - 1.25 : f[0] + 1.25;
        const out = [`
            <g fill="${ink}" stroke="${ink}" stroke-width="${(S.structure * 2).toFixed(1)}" stroke-linejoin="round">
                <path d="${cuff}"/><path d="${palm}"/>${fingers}${thumb}
            </g>
            <path d="${cuff}" fill="${r[700]}"/>
            <path d="M-7.6 15.3 H7.6" stroke="${r[500]}" stroke-width="1" stroke-linecap="round" opacity="0.8"/>
            ${[-6.6, -4.9, -3.2, -1.5, 0.2, 1.9, 3.6, 5.3, 7].map(x => `<path d="M${x} 16.2 L${(x * 1.06).toFixed(2)} 22.6" stroke="${r[900]}" stroke-width="${S.hairline}" opacity="0.6"/>`).join('')}
            <path d="${palm}" fill="url(#gdg-glove${suf})"/>
            <g fill="url(#gdg-glove${suf})">${fingers}</g>
            <g fill="url(#gdg-glove-grey${suf})">${thumb}</g>
            <path d="M-9.4 2.6 Q-7.2 4.8 -7.4 9.4" fill="none" stroke="${g[700]}" stroke-width="${S.hairline}" stroke-dasharray="1 0.8" opacity="0.9"/>
            <path d="M-9.6 -2.4 Q0.3 -4.2 9.8 -2.4" fill="none" stroke="${r[900]}" stroke-width="${S.hairline}" stroke-dasharray="1.1 0.9" opacity="0.65"/>
            ${F.map(f => `<path d="M${(f[0] + 0.9).toFixed(2)} -5 q${(f[2] / 2 - 0.9).toFixed(2)} 1 ${(f[2] - 1.8).toFixed(2)} 0" fill="none" stroke="${r[700]}" stroke-width="${S.hairline}" opacity="0.8"/>
                          <path d="M${hx(f).toFixed(2)} ${(f[1] + 2.6).toFixed(1)} V${(f[1] * 0.5).toFixed(1)}" stroke="${r[100]}" stroke-width="1" stroke-linecap="round" opacity="0.6"/>`).join('')}
            <path d="${inv ? 'M7 1.2 Q3 -1.2 -2 -0.6' : 'M-7 1.2 Q-3 -1.2 2 -0.6'}" fill="none" stroke="${r[100]}" stroke-width="1.4" stroke-linecap="round" opacity="0.4"/>
            ${[-5.6, -2.8, 0, 2.8, 5.6].map(x => `<path d="M${x} 10.6 q0.9 1.9 0 3.8" fill="none" stroke="${r[900]}" stroke-width="${S.hairline}" opacity="0.7"/>
                                             <path d="M${(x + (inv ? -0.8 : 0.8)).toFixed(1)} 10.9 q0.7 1.6 0 3.2" fill="none" stroke="${r[300]}" stroke-width="0.6" opacity="0.7"/>`).join('')}
            <rect x="1.6" y="16" width="6.2" height="5" rx="1.2" fill="url(#gdg-glove-grey${suf})" stroke="${ink}" stroke-width="${S.detail}"/>
            <rect x="2.3" y="16.7" width="4.8" height="3.6" rx="0.6" fill="none" stroke="${g[700]}" stroke-width="${S.hairline}" stroke-dasharray="0.8 0.7"/>`];
        // Земля на пальцах: от кончика вниз, тем выше, чем дольше работали;
        // внутри контура пальца (тот же радиус скругления), поверх — пара
        // крупинок, чтобы пятно читалось землёй, а не тенью.
        if (dirt > 0.02) {
            F.forEach((f, j) => {
                const h = 1.8 + 4.2 * dirt * (j === 3 ? 0.7 : 1);
                out.push(`<rect x="${(f[0] + 0.5).toFixed(2)}" y="${(f[1] + 0.5).toFixed(2)}" width="${(f[2] - 1).toFixed(2)}" height="${h.toFixed(1)}" rx="${((f[2] - 1) / 2).toFixed(2)}"
                                fill="${(o && o.stain) || k.soil[500]}" opacity="${(0.4 + 0.45 * dirt).toFixed(2)}"/>`);
            });
            out.push(`<circle cx="-6.6" cy="${(-12.6 + 3 * dirt).toFixed(1)}" r="0.7" fill="${k.soil[700]}"/>
                      <circle cx="3.4" cy="${(-13.4 + 3 * dirt).toFixed(1)}" r="0.6" fill="${k.soilDry}"/>`);
        }
        return out.join('');
    },

    // Значок и прочая работа руками зовут hand() — теперь это перчатка.
    hand() { return this.glove(); },

    // ---------- ПОЗА ПЕРЧАТКИ ПРИ ПРИКАПЫВАНИИ ----------
    // Перчатка тянется сверху, пальцами вниз. x0 — кончики над ямой, x1 —
    // у левого края кучи. sink — насколько пальцы уходят в рыхлую землю,
    // lift — насколько поднимаются на обратном ходе.
    SOW: { x0: -5, x1: 40, s: 1.55, tip: 17.8, sink: 3, lift: 13 },
    sowPose(w) {
        const P = this.SOW, ph = Math.max(0, Math.min(1, w.phase == null ? 1 : w.phase));
        const lift = Math.max(0, Math.min(1, w.lift || 0)), yS = this.SOIL_Y - 7;
        return { x: P.x0 + (P.x1 - P.x0) * ph, yS, lift,
                 y: yS + P.sink * (1 - lift) - P.lift * lift, a: 180 + (w.lean == null ? 14 : w.lean) };
    },

    // Перчатка в работе: тень, перчатка (кончики пальцев обрезаны по земле
    // и прикрыты валиком), ком перед пальцами, если он есть.
    sowTool(w) {
        const k = gdPal(), P = this.SOW, pose = this.sowPose(w);
        const id = 'gd-sow-cut-' + (this._sowCut = (this._sowCut || 0) + 1);
        const tr = `translate(${pose.x.toFixed(1)} ${pose.y.toFixed(1)}) rotate(${pose.a.toFixed(1)}) scale(${P.s}) translate(0 ${P.tip})`;
        const dirt = Math.min(1, 0.12 + (w.dumps || 0) / 7);
        const out = [`<ellipse cx="${(pose.x + 7).toFixed(1)}" cy="${(pose.yS + 3).toFixed(1)}" rx="${(13 + 4 * pose.lift).toFixed(1)}" ry="${(3 + pose.lift).toFixed(1)}"
                               fill="${k.shadow}" opacity="${(0.22 - 0.08 * pose.lift).toFixed(2)}"/>
            <clipPath id="${id}"><rect x="-400" y="-2000" width="800" height="${(2000 + pose.yS).toFixed(1)}"/></clipPath>
            <g clip-path="url(#${id})"><g transform="${tr}">${this.glove({ inv: true, dirt })}</g></g>`];
        const depth = pose.y - pose.yS;
        if (depth > 0.5) out.push(this.digCollar(pose.x, pose.yS, 6, depth * 3));
        if (w.loaded) out.push(this.sowLoad(pose.x - 9, pose.yS - 1.5, 0.85 + 0.3 * (1 - (w.phase == null ? 1 : w.phase))));
        return out.join('');
    },

    // Ком, который перчатка гонит перед собой: рыхлый, из трёх комков. На
    // ходу он чуть подрастает — земля сгребается, как перед отвалом.
    sowLoad(x, y, s) {
        const k = gdPal(), ink = gdInk(), S = gdSZ();
        return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})">
            <path d="${this.blob(8.5, 4.6, 91, 0.12, 9)}" transform="translate(0 1.6)" fill="${k.soil[700]}" stroke="${gdMix(ink, k.soil[700], 0.35)}" stroke-width="${S.detail}"/>
            ${this.clod(-3.2, -0.6, 4.4, 93, ink, k, S)}${this.clod(3.6, 0, 3.8, 95, ink, k, S, true)}${this.clod(0.4, -3.2, 3.6, 97, ink, k, S)}
            <circle cx="-8" cy="2.6" r="1" fill="${k.soilDry}"/><circle cx="7.6" cy="2.4" r="0.9" fill="${k.soil[500]}"/>
        </g>`;
    },

    // ---------- ЯМА ЗАСЫПАЕТСЯ ----------
    // q — сколько комьев уже сброшено, доля. Края ямы (вывороченная земля)
    // остаются, тёмная лунка затягивается рыхлой землёй от середины к
    // краям; с половины поверх растёт бугорок. Семечко лежит на дне, пока
    // его не засыпало.
    holeFill(q, seed, pressed) {
        const f = Math.max(0, Math.min(1, q)), k = gdPal(), ink = gdInk(), S = gdSZ(), y = this.SOIL_Y + this.HOLE_Y;
        const out = [this.hole(1)];
        if (seed) out.push(this.seedGrain(-1, y + 1.4, -18, seed));
        if (f > 0.01) {
            const rx = 22 * (0.32 + 0.74 * f), ry = 8.5 * (0.32 + 0.74 * f);
            out.push(`<g transform="translate(0.5 ${(y + 1).toFixed(1)})">
                <path d="${this.blob(rx, ry, 31, 0.13, 10)}" fill="url(#gdg-clod)" stroke="${gdMix(ink, k.soil[700], 0.35)}" stroke-width="${S.detail}"/>
                <circle cx="${(-rx * 0.4).toFixed(1)}" cy="${(-ry * 0.2).toFixed(1)}" r="1.2" fill="${k.soilDry}"/>
                <circle cx="${(rx * 0.35).toFixed(1)}" cy="${(ry * 0.25).toFixed(1)}" r="1" fill="${k.soil[700]}"/>
                <circle cx="${(rx * 0.1).toFixed(1)}" cy="${(-ry * 0.45).toFixed(1)}" r="0.9" fill="${k.soilDry}" opacity="0.8"/>
            </g>`);
        }
        if (f > 0.5) out.push(this.mound((f - 0.5) / 0.5, pressed));
        return out.join('');
    },

    // Семечко: зерно цвета вида (как в мешке), блик сверху.
    seedGrain(x, y, rot, color) {
        const ink = gdInk(), S = gdSZ();
        return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})">
            <ellipse rx="3.6" ry="2.3" fill="${color}" stroke="${ink}" stroke-width="${S.hairline}"/>
            <path d="M-2 -0.9 Q0 -1.8 1.8 -1" fill="none" stroke="${gdPal().cloud.lit}" stroke-width="0.7" stroke-linecap="round" opacity="0.8"/>
        </g>`;
    },

    seedColor(key) {
        const spec = (typeof GARDEN !== 'undefined' && key && GARDEN.species[key]) || null;
        const hue = spec ? Math.round((spec.hue[0] + spec.hue[1]) / 2) : 90;
        return `hsl(${hue}, 34%, 42%)`;
    }
});

// ---------- ЧАСТИЦЫ ПРИКАПЫВАНИЯ ----------
// Дописаны в общий движок: виды частиц те же (крошки, пыль, дрожь), новые
// только падающее семечко, хлопок и крошки, сыплющиеся с кома на ходу.
Object.assign(GardenDigFx, {
    // Веер крошек из точки: n штук, side — куда сильнее летят (−1 влево,
    // 1 вправо, 0 во все стороны), up — насколько вверх.
    crumbs(x, y, n, o) {
        const L = this.layer();
        if (!L) return;
        const k = gdPal(), now = performance.now(), ink = gdMix(gdInk(), k.soil[700], 0.4);
        const side = (o && o.side) || 0, up = (o && o.up) || 1, spread = (o && o.spread) || 10;
        for (let i = 0; i < n; i++) {
            const c = Math.random();
            const pal = (o && o.colors) || [k.soilDry, k.soil[300], k.soil[500]];
            const el = this.make('circle', { r: (1.1 + Math.random() * 1.5).toFixed(1), fill: c < 0.4 ? pal[0] : c < 0.8 ? pal[1] : pal[2],
                stroke: ink, 'stroke-width': '0.6' }, L);
            this.parts.push({ el, kind: 'crumb', t0: now, life: 380 + Math.random() * 200,
                x0: x + (Math.random() - 0.5) * spread, y0: y - 1,
                vx: (Math.random() - 0.5) * 0.22 + side * (0.05 + Math.random() * 0.1), vy: -(0.06 + Math.random() * 0.12) * up, g: 0.0012,
                ground: y + 1 + Math.random() * 7 });
        }
        this.loop();
    },

    // Хлопок: перчатка вдавливается и пружинит обратно.
    press(el) {
        if (!el) return;
        this.parts.push({ el, kind: 'press', t0: performance.now(), life: 190 });
        this.loop();
    },

    // Семечко падает в лунку с отскоком; land — когда легло.
    seed(bx, x, y, color, land) {
        const L = this.layer();
        if (!L) { if (land) land(); return; }
        const el = this.make('g', {}, L);
        el.innerHTML = GARDEN_ART.seedGrain(0, 0, 0, color);
        this.parts.push({ el, kind: 'seed', t0: performance.now() + 140, life: 420, x0: bx + x + 6, y0: y - 78, x1: bx + x, y1: y, land });
        this.loop();
    }
});

// Своя часть кадра для новых видов: общий tick о них не знает и вернёт
// «не мой» — обработаем здесь, до него.
(function () {
    const base = GardenDigFx.tick;
    GardenDigFx.tick = function (p, now) {
        if (p.kind === 'press') {
            const t = now - p.t0, q = Math.min(1, t / p.life);
            if (q >= 1) { p.el.removeAttribute('transform'); return false; }
            // Вниз быстро, обратно с маленьким перелётом — пружина.
            const v = q < 0.35 ? q / 0.35 : 1 - (q - 0.35) / 0.65;
            const dy = 3.2 * v - (q > 0.6 ? 0.8 * Math.sin((q - 0.6) / 0.4 * Math.PI) : 0);
            p.el.setAttribute('transform', `translate(0 ${dy.toFixed(2)})`);
            return true;
        }
        if (p.kind === 'seed') {
            const t = now - p.t0;
            if (t < 0) return true;
            const q = Math.min(1, t / p.life);
            // Падение с ускорением, у дна — отскок на треть высоты кадра.
            let yy, xx = p.x0 + (p.x1 - p.x0) * Math.min(1, q / 0.7);
            if (q < 0.7) { const u = q / 0.7; yy = p.y0 + (p.y1 - p.y0) * u * u; }
            else { const u = (q - 0.7) / 0.3; yy = p.y1 - 5 * 4 * u * (1 - u); }
            p.el.setAttribute('transform', `translate(${xx.toFixed(1)} ${yy.toFixed(1)}) rotate(${(-18 * Math.min(1, q / 0.7) + 300 * (1 - Math.min(1, q / 0.7))).toFixed(0)})`);
            if (q >= 0.7 && !p.hit) {
                p.hit = true;
                this.dust(p.x1, p.y1 + 1, 2, 0.55);
            }
            if (q >= 1) {
                if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
                if (p.land) p.land();
                return false;
            }
            return true;
        }
        return base.call(this, p, now);
    };
})();
