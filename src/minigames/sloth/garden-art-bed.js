// ================= САД: ГРЯДКА, ИНСТРУМЕНТ В РАБОТЕ, РАСТЕНИЕ =================
// Продолжение GARDEN_ART (garden-art.js): свойства добавляются на тот же
// объект, `this` в методах — он же. Подключается сразу после garden-art.js.
Object.assign(GARDEN_ART, {

    // ---------- ОДНА ГРЯДКА ----------
    // Состояние грядки видно ПО НЕЙ САМОЙ, без подписей:
    //   locked   — завалена камнями, хворостом и старой доской, разбирают руками,
    //   empty    — расчищена, земля ровная, комья мелкие,
    //   dug      — вскопана: борозды и лунка под семя,
    //   sown     — в лунке семя, засыпанное бугорком,
    //   growing  — полито (земля тёмная, мокрая), росток тем выше, чем ближе срок,
    //   weedy    — выросло, но заросло сорняками,
    //   ripening — прополото, плод набухает,
    //   ripe     — плод налился, его видно целиком.
    //
    // Разница между «расчищена» и «вскопана» — не украшение: посадка идёт
    // только в лунку, и если ровную землю не отличить от вскопанной, игрок не
    // поймёт, почему семя не ложится.
    //
    // ---------- КОРОБ (план 33, задача 2) ----------
    // Приподнятая грядка из досок: видны верхние торцы бортов (самые светлые
    // — смотрят на солнце), лицевая доска в два ряда с волокном и гвоздями,
    // угловые столбики, внутренние стенки бортов над землёй. Свет слева:
    // левый внутренний борт в тени, правый — на свету; тень короба ложится на
    // газон вправо. Земля — на четыре единицы ниже торцов: грядку видно
    // ящиком, а не нарисованным на траве прямоугольником.
    BED_GEO: {
        oT: { bx: 90, by: -38, fx: 106, fy: 6 },      // внешний край торцов
        iT: { bx: 84, by: -34, fx: 100, fy: 1 },      // внутренний край торцов
        soilBack: -31,                                // задняя кромка земли
        front: { y0: 6, y1: 27, hw: 107 },            // лицевая доска
    },

    bed(state, opts) {
        const k = gdPal(), ink = gdInk(), S = gdSZ();
        const o = opts || {};
        const y = this.SOIL_Y;
        const hw = this.BED_W / 2;
        const out = [];
        // Доля выполненной ручной работы над этой грядкой. Грядка меняется ОТ
        // КАЖДОГО ДВИЖЕНИЯ игрока: камни разлетаются по одному, лунка
        // углубляется, сорняки убывают. Без этого работа читалась бы как
        // «дёргаю, и ничего не происходит».
        const w = o.work || null;
        const wf = w ? Math.max(0, Math.min(1, w.frac)) : 0;
        const wet = state === 'growing' || state === 'weedy' || state === 'ripening' || state === 'ripe';

        out.push(this.bedBox(o.seed || 3, wet, state === 'locked'));

        if (state === 'locked') {
            // Завал: камни, хворост, старая доска и сухая трава. Форма из сида
            // грядки — десять заваленных грядок не одинаковы. Пока его
            // разбирают, предметы убывают по одному за движение.
            const total = 7;
            const left = w && w.action === 'clear' ? Math.ceil(total * (1 - wf)) : total;
            out.push(this.rubble(o.seed || 3, left, total));
            out.push(gdGrab(0, y - 10, hw, 44));
            return out.join('');
        }

        if (state === 'empty' && !(w && w.action === 'dig')) {
            // Расчищено, но не тронуто: ровная земля и мелкие комья. Борозд
            // нет — им взяться неоткуда, лопата сюда ещё не приходила.
            out.push(this.clods((o.seed || 3) + 41, 16, 0.9));
            out.push(gdGrab(0, y - 20, hw, 56));
            return out.join('');
        }

        // Вскопанная земля: борозды — гребень на свету, канавка в тени. По
        // ним и видно, что грядку трогали лопатой. Пока копают — проступают.
        const furrow = (w && w.action === 'dig') ? wf : 1;
        out.push(this.furrows(furrow, wet));

        if (w && w.action === 'dig') {
            // Лунка углубляется с каждым рывком лопаты, а рядом растёт кучка
            // выброшенной земли: копание видно по тому, что земли стало где-то
            // больше, а где-то меньше.
            out.push(this.hole(wf));
            out.push(this.heap(hw * 0.46, y - 4, 0.35 + 0.65 * wf));
            out.push(gdGrab(0, y - 20, hw, 56));
            return out.join('');
        }

        if (state === 'dug') {
            out.push(this.hole(1));
            out.push(this.heap(hw * 0.46, y - 4, 1));
            // Пока приминают землю — над лункой растёт бугорок с семенем.
            if (w && w.action === 'sow') out.push(this.mound(0.4 + 0.6 * wf, false));
        }

        if (state === 'sown') out.push(this.mound(1, true));

        if (wet && state !== 'ripe') {
            // Полито: у корня тёмное мокрое пятно и пара бликов воды.
            out.push(`<ellipse cx="0" cy="${y - 12}" rx="58" ry="15" fill="url(#gdg-wet)"/>
                      <path d="M-30 ${y - 16} q6 -2 12 0 M14 ${y - 9} q5 -1.6 10 0" stroke="${k.water[300]}" stroke-width="${S.detail}" stroke-linecap="round" fill="none" opacity="0.55"/>`);
        }

        if (o.plant && (state === 'growing' || state === 'weedy' || state === 'ripening' || state === 'ripe')) {
            out.push(this.plant(o.plant, o.growth, state, o.fruitKey, o.seed || 1, o.uid == null ? 0 : o.uid));
        }

        if (state === 'growing' && w && w.action === 'fertilize') {
            // Какашку не кладут целиком — её растирают по грядке. Комков
            // становится меньше, тёмных пятен в земле больше.
            const rng = gdRng((o.seed || 7) + 13);
            const total = 3;
            const left = Math.ceil(total * (1 - wf));
            for (let i = 0; i < total; i++) {
                const px = (rng() * 2 - 1) * (hw - 46);
                if (i < left) {
                    out.push(`<g transform="translate(${px.toFixed(0)} ${(y - 6).toFixed(0)}) scale(0.42)">${this.tool('dung')}</g>`);
                } else {
                    out.push(`<ellipse cx="${px.toFixed(0)}" cy="${(y - 4).toFixed(0)}" rx="24" ry="7" fill="${k.dung[700]}" opacity="0.5"/>`);
                }
            }
        }

        if (state === 'weedy') {
            // Сорняки поверх растения: они и есть «граблями сюда». Выдираются по
            // одному, и рядом растёт кучка выдранного.
            const total = 6;
            const left = (w && w.action === 'weed') ? Math.ceil(total * (1 - wf)) : total;
            out.push(this.weeds((o.seed || 5) + 91, left, total));
            if (w && w.action === 'weed' && wf > 0) {
                out.push(`<g transform="translate(${(-hw * 0.6).toFixed(0)} ${(y - 2).toFixed(0)}) scale(${(0.5 + 0.5 * wf).toFixed(2)})">
                    ${this.weed(gdRng(5), 'grass', 0.8)}
                    <g transform="translate(9 2) rotate(70)">${this.weed(gdRng(9), 'rosette', 0.7)}</g>
                </g>`);
            }
        }

        out.push(gdGrab(0, y - 20, hw, 56));
        return out.join('');
    },

    // Короб с землёй. Без состояния: одинаков у всех грядок, кроме мокрой
    // земли и сучков (из сида).
    bedBox(seed, wet, bare) {
        const k = gdPal(), ink = gdInk(), S = gdSZ(), y = this.SOIL_Y, G = this.BED_GEO;
        const o = G.oT, i = G.iT, F = G.front;
        const P = (x, dy) => `${x} ${(y + dy).toFixed(1)}`;
        const soft = gdMix(ink, k.plank[900], 0.35);
        const out = [];
        // Тень короба на газоне: вправо и чуть вниз, солнце низко слева.
        out.push(`<path d="M${P(o.fx - 4, F.y1)} L${P(o.fx + 30, F.y1 + 4)} L${P(o.bx + 40, o.by + 12)} L${P(o.bx, o.by)} Z" fill="${k.shadow}" opacity="0.2"/>
                  <ellipse cx="8" cy="${y + F.y1 + 1}" rx="${F.hw + 8}" ry="5" fill="${k.shadow}" opacity="0.3"/>`);
        // Внешний контур всего короба — одна толстая линия, внутри — тоньше.
        const outline = `M${P(-o.bx, o.by)} L${P(o.bx, o.by)} L${P(o.fx, o.fy)} L${P(F.hw, F.y1)} L${P(-F.hw, F.y1)} L${P(-o.fx, o.fy)} Z`;
        out.push(`<path d="${outline}" fill="${k.plank[700]}"/>`);
        // Верхние торцы бортов.
        out.push(`<path d="M${P(-o.bx, o.by)} L${P(o.bx, o.by)} L${P(o.fx, o.fy)} L${P(-o.fx, o.fy)} Z
                           M${P(-i.bx, i.by)} L${P(-i.fx, i.fy)} L${P(i.fx, i.fy)} L${P(i.bx, i.by)} Z"
                        fill="url(#gdg-plank-top)" fill-rule="evenodd"/>`);
        // Стыки торцов в углах — короб собран из четырёх досок.
        out.push(`<path d="M${P(-o.bx, o.by)} L${P(-i.bx, i.by)} M${P(o.bx, o.by)} L${P(i.bx, i.by)}
                           M${P(-o.fx, o.fy)} L${P(-i.fx, i.fy)} M${P(o.fx, o.fy)} L${P(i.fx, i.fy)}"
                        stroke="${soft}" stroke-width="${S.hairline}" opacity="0.8"/>`);
        // Внутренние стенки над землёй: задняя к нам лицом, левая в тени,
        // правая на свету.
        const sb = G.soilBack;
        out.push(`<path d="M${P(-i.bx, i.by)} L${P(i.bx, i.by)} L${P(i.bx - 1, sb)} L${P(-i.bx + 1, sb)} Z" fill="url(#gdg-plank-in)"/>
                  <path d="M${P(-i.bx, i.by)} L${P(-i.bx + 1, sb)} L${P(-i.fx + 4, i.fy)} L${P(-i.fx, i.fy)} Z" fill="${k.plank[900]}"/>
                  <path d="M${P(i.bx, i.by)} L${P(i.bx - 1, sb)} L${P(i.fx - 4, i.fy)} L${P(i.fx, i.fy)} Z" fill="${k.plank[500]}"/>`);
        // Земля.
        const soil = `M${P(-i.bx + 1, sb)} L${P(i.bx - 1, sb)} L${P(i.fx - 4, i.fy)} L${P(-i.fx + 4, i.fy)} Z`;
        out.push(`<path d="${soil}" fill="url(#${wet ? 'gdg-soil-wet' : 'gdg-soil'})"/>`);
        // Тень левого борта на земле — свет слева, борт заслоняет полосу.
        out.push(`<path d="M${P(-i.bx + 1, sb)} L${P(-i.bx + 12, sb)} L${P(-i.fx + 18, i.fy)} L${P(-i.fx + 4, i.fy)} Z" fill="${k.soilDeep}" opacity="0.35"/>
                  <path d="M${P(-i.bx + 1, sb)} L${P(i.bx - 1, sb)} L${P(i.bx - 1, sb + 4)} L${P(-i.bx + 1, sb + 4)} Z" fill="${k.soilDeep}" opacity="0.3"/>`);
        if (!bare) out.push(this.clods(seed, 26, wet ? 0.55 : 1));
        else {
            // Заброшенная грядка: земля пересохла, посветлела и пошла
            // трещинами — видно, что её давно не трогали.
            const cr = gdRng(seed * 5 + 1), cracks = [];
            out.push(`<path d="${soil}" fill="${k.soilDry}" opacity="0.32"/>`);
            for (let j = 0; j < 7; j++) {
                const p0 = this.soilPoint(cr, 6);
                let x = p0.x, yy = p0.y, d = `M${x.toFixed(1)} ${yy.toFixed(1)}`;
                for (let q = 0; q < 3; q++) {
                    x += (cr() * 2 - 1) * 9; yy += (cr() * 2 - 1) * 2.6;
                    d += ` L${x.toFixed(1)} ${yy.toFixed(1)}`;
                }
                cracks.push(d);
            }
            out.push(`<path d="${cracks.join(' ')}" fill="none" stroke="${k.soil[700]}" stroke-width="${S.detail}" stroke-linejoin="round" opacity="0.7"/>`);
        }
        // Лицевая доска в два ряда.
        out.push(`<path d="M${P(-o.fx, o.fy)} L${P(o.fx, o.fy)} L${P(F.hw, F.y1)} L${P(-F.hw, F.y1)} Z" fill="url(#gdg-plank)"/>
                  <path d="M${P(-o.fx, o.fy + 0.6)} L${P(o.fx, o.fy + 0.6)}" stroke="${k.plank[100]}" stroke-width="${S.detail}" opacity="0.7"/>
                  <path d="M${P(-F.hw + 0.5, (o.fy + F.y1) / 2)} L${P(F.hw - 0.5, (o.fy + F.y1) / 2)}" stroke="${soft}" stroke-width="${S.detail}"/>
                  <path d="M${P(-F.hw + 0.5, (o.fy + F.y1) / 2 + 1)} L${P(F.hw - 0.5, (o.fy + F.y1) / 2 + 1)}" stroke="${k.plank[300]}" stroke-width="${S.hairline}" opacity="0.6"/>`);
        // Волокно и сучки: из сида, у каждой грядки свои.
        const rng = gdRng(seed * 3 + 7), grain = [];
        for (let r = 0; r < 2; r++) {
            const y0 = o.fy + 2.5 + r * 10.5;
            for (let j = 0; j < 3; j++) {
                const gy = y0 + j * 2.6 + rng() * 1.2, x0 = -F.hw + 6 + rng() * 30, x1 = F.hw - 6 - rng() * 30;
                const bump = (rng() * 2 - 1) * 1.4;
                grain.push(`M${x0.toFixed(0)} ${(y + gy).toFixed(1)} C${(x0 + (x1 - x0) * 0.3).toFixed(0)} ${(y + gy + bump).toFixed(1)} ${(x0 + (x1 - x0) * 0.6).toFixed(0)} ${(y + gy - bump).toFixed(1)} ${x1.toFixed(0)} ${(y + gy).toFixed(1)}`);
            }
        }
        out.push(`<path d="${grain.join(' ')}" fill="none" stroke="${k.plank[700]}" stroke-width="${S.hairline}" opacity="0.55"/>`);
        for (let n = 0; n < 2; n++) {
            const kx = -70 + rng() * 140, ky = y + o.fy + 4 + Math.floor(rng() * 2) * 10.5 + rng() * 3;
            out.push(`<ellipse cx="${kx.toFixed(0)}" cy="${ky.toFixed(1)}" rx="3.2" ry="1.4" fill="${k.plank[700]}" stroke="${soft}" stroke-width="${S.hairline}"/>`);
        }
        // Угловые столбики — чуть выше и выступают вперёд, с гвоздями.
        [-1, 1].forEach(sd => {
            const x0 = sd < 0 ? -F.hw - 4 : F.hw - 7, x1 = x0 + 11;
            out.push(`<path d="M${P(x0, 1)} L${P(x1, 1)} L${P(x1, F.y1 + 2)} L${P(x0, F.y1 + 2)} Z" fill="url(#gdg-post)" stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"/>
                      <path d="M${P(x0, 1)} L${P(x0 + 2.5, -2.5)} L${P(x1 + 2.5, -2.5)} L${P(x1, 1)} Z" fill="${k.plank[100]}" stroke="${ink}" stroke-width="${S.detail}" stroke-linejoin="round"/>
                      <circle cx="${sd < 0 ? x1 + 4 : x0 - 4}" cy="${y + o.fy + 5}" r="0.9" fill="${k.iron[700]}"/>
                      <circle cx="${sd < 0 ? x1 + 4 : x0 - 4}" cy="${y + o.fy + 15.5}" r="0.9" fill="${k.iron[700]}"/>`);
        });
        out.push(`<path d="${outline}" fill="none" stroke="${ink}" stroke-width="${S.contour}" stroke-linejoin="round"/>
                  <path d="M${P(-o.fx, o.fy)} L${P(o.fx, o.fy)}" stroke="${ink}" stroke-width="${S.structure}"/>`);
        return out.join('');
    },

    // Где на земле можно лежать предмету: внутри трапеции почвы.
    soilPoint(rng, pad) {
        const G = this.BED_GEO, y = this.SOIL_Y, p = pad || 0;
        const t = 0.12 + rng() * 0.8;
        const yy = G.soilBack + (G.iT.fy - G.soilBack) * t;
        const half = (G.iT.bx + (G.iT.fx - G.iT.bx) * t) - 8 - p;
        return { x: (rng() * 2 - 1) * half, y: y + yy, t };
    },

    // Комья: свет слева сверху, тень вправо. Мелкие — фактура, а не узор.
    clods(seed, n, amt) {
        const k = gdPal(), rng = gdRng(seed), out = [];
        for (let j = 0; j < n; j++) {
            const p = this.soilPoint(rng, 2), r = (0.9 + rng() * 2.2) * (0.7 + p.t * 0.5) * amt;
            out.push(`<ellipse cx="${(p.x + r * 0.45).toFixed(1)}" cy="${(p.y + r * 0.35).toFixed(1)}" rx="${(r * 1.1).toFixed(1)}" ry="${(r * 0.55).toFixed(1)}" fill="${k.soilDeep}" opacity="0.45"/>
                      <ellipse cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * 0.7).toFixed(1)}" fill="url(#gdg-clod)"/>`);
        }
        return out.join('');
    },

    // Борозды поперёк грядки: гребень на свету, канавка в тени.
    furrows(frac, wet) {
        const k = gdPal(), S = gdSZ(), y = this.SOIL_Y, G = this.BED_GEO;
        const out = [];
        for (let j = 0; j < 4; j++) {
            const t = 0.16 + j * 0.24, yy = y + G.soilBack + (G.iT.fy - G.soilBack) * t;
            const half = (G.iT.bx + (G.iT.fx - G.iT.bx) * t) - 6;
            out.push(`<path d="M${-half} ${(yy + 1.2).toFixed(1)} Q0 ${(yy + 2).toFixed(1)} ${half} ${(yy + 1.2).toFixed(1)}" stroke="${k.soilDeep}" stroke-width="${(S.structure * 1.4).toFixed(2)}" fill="none" stroke-linecap="round" opacity="${(0.55 * frac).toFixed(2)}"/>
                      <path d="M${-half} ${(yy - 1).toFixed(1)} Q0 ${(yy - 0.3).toFixed(1)} ${half} ${(yy - 1).toFixed(1)}" stroke="${wet ? k.soil[300] : k.soilDry}" stroke-width="${S.detail}" fill="none" stroke-linecap="round" opacity="${(0.7 * frac).toFixed(2)}"/>`);
        }
        return out.join('');
    },

    // Лунка: валик выброшенной земли, освещённая дальняя стенка, тёмное дно.
    // frac — насколько она уже выкопана.
    hole(frac) {
        const k = gdPal(), ink = gdInk(), S = gdSZ();
        const f = Math.max(0.08, Math.min(1, frac));
        const y = this.SOIL_Y - 8;
        return `
            <ellipse cx="2" cy="${y + 1}" rx="${(31 * f).toFixed(1)}" ry="${(12 * f).toFixed(1)}" fill="url(#gdg-clod)"/>
            <ellipse cx="0" cy="${y}" rx="${(21 * f).toFixed(1)}" ry="${(8 * f).toFixed(1)}" fill="${k.soilDeep}" stroke="${gdMix(ink, k.soil[700], 0.3)}" stroke-width="${S.detail}"/>
            <path d="M${(-19 * f).toFixed(1)} ${y} A${(21 * f).toFixed(1)} ${(8 * f).toFixed(1)} 0 0 1 ${(19 * f).toFixed(1)} ${y}
                     A${(19 * f).toFixed(1)} ${(5 * f).toFixed(1)} 0 0 0 ${(-19 * f).toFixed(1)} ${y} Z" fill="${k.soil[500]}" opacity="0.9"/>`;
    },

    // Кучка выброшенной земли рядом с лункой.
    heap(x, y, f) {
        const k = gdPal(), ink = gdInk(), S = gdSZ();
        const rx = 22 * f, ry = 9 * f;
        return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
            <ellipse cx="${(rx * 0.3).toFixed(1)}" cy="${(ry * 0.4).toFixed(1)}" rx="${(rx * 1.05).toFixed(1)}" ry="${(ry * 0.6).toFixed(1)}" fill="${k.soilDeep}" opacity="0.4"/>
            <path d="M${(-rx).toFixed(1)} 0 Q${(-rx * 0.6).toFixed(1)} ${(-ry * 1.4).toFixed(1)} 0 ${(-ry * 1.3).toFixed(1)} Q${(rx * 0.7).toFixed(1)} ${(-ry * 1.2).toFixed(1)} ${rx.toFixed(1)} 0 Z"
                  fill="url(#gdg-clod)" stroke="${gdMix(ink, k.soil[700], 0.35)}" stroke-width="${S.detail}"/>
            <circle cx="${(-rx * 0.3).toFixed(1)}" cy="${(-ry * 0.7).toFixed(1)}" r="${(1.4 * f).toFixed(1)}" fill="${k.soilDry}"/>
            <circle cx="${(rx * 0.25).toFixed(1)}" cy="${(-ry * 0.9).toFixed(1)}" r="${(1.1 * f).toFixed(1)}" fill="${k.soilDry}"/>
        </g>`;
    },

    // Бугорок над посаженным семенем; seed — видно ли кончик семечка.
    mound(f, seed) {
        const k = gdPal(), ink = gdInk(), S = gdSZ(), y = this.SOIL_Y - 8;
        const rx = 24 * f, ry = 10 * f;
        return `<ellipse cx="3" cy="${y + 3}" rx="${(rx * 1.1).toFixed(1)}" ry="${(ry * 0.5).toFixed(1)}" fill="${k.soilDeep}" opacity="0.4"/>
            <path d="M${(-rx).toFixed(1)} ${y + 2} Q${(-rx * 0.5).toFixed(1)} ${(y - ry).toFixed(1)} 0 ${(y - ry).toFixed(1)} Q${(rx * 0.5).toFixed(1)} ${(y - ry).toFixed(1)} ${rx.toFixed(1)} ${y + 2} Z"
                  fill="url(#gdg-clod)" stroke="${gdMix(ink, k.soil[700], 0.35)}" stroke-width="${S.detail}"/>
            ${seed ? `<ellipse cx="-2" cy="${y - ry + 2}" rx="3.2" ry="2" transform="rotate(-20 -2 ${y - ry + 2})" fill="${k.field.straw}" stroke="${gdMix(ink, k.field.straw, 0.4)}" stroke-width="${S.hairline}"/>
                    <path d="M-3.5 ${y - ry + 1.3} l2 -0.7" stroke="${k.cloud.lit}" stroke-width="${S.hairline}"/>` : ''}`;
    },

    // ---------- ЗАВАЛ ----------
    // Семь предметов: камни (купол со светом слева), хворост (палки с
    // развилкой), старая доска с гвоздём, сухая трава. Убывают по одному.
    rubble(seed, left, total) {
        const k = gdPal(), ink = gdInk(), S = gdSZ(), y = this.SOIL_Y;
        const rng = gdRng(seed);
        const kinds = ['stone', 'stick', 'stone', 'board', 'stone', 'straw', 'stick'];
        const items = [];
        for (let i = 0; i < total; i++) {
            const p = this.soilPoint(rng, 22);
            items.push({ kind: kinds[(i + seed) % kinds.length], x: p.x, y: p.y - 2, s: 1.35 + rng() * 0.55, rot: (rng() * 2 - 1) * 30, r2: rng(), i });
        }
        // Дальние раньше: завал лежит кучей, ближнее закрывает дальнее.
        items.sort((a, b) => a.y - b.y);
        const out = [];
        items.forEach(it => {
            if (it.i >= left) return;
            const tf = `translate(${it.x.toFixed(1)} ${it.y.toFixed(1)})`;
            if (it.kind === 'stone') {
                const r = 9 * it.s;
                out.push(`<g transform="${tf}">
                    <ellipse cx="${(r * 0.35).toFixed(1)}" cy="${(r * 0.3).toFixed(1)}" rx="${(r * 1.15).toFixed(1)}" ry="${(r * 0.45).toFixed(1)}" fill="${k.soilDeep}" opacity="0.45"/>
                    <path d="M${-r} 0 Q${(-r).toFixed(1)} ${(-r * 0.95).toFixed(1)} ${(-r * 0.1).toFixed(1)} ${(-r * 0.9).toFixed(1)} Q${(r * 1.05).toFixed(1)} ${(-r * 0.8).toFixed(1)} ${r.toFixed(1)} ${(r * 0.05).toFixed(1)} Q0 ${(r * 0.5).toFixed(1)} ${-r} 0 Z"
                          fill="url(#gdg-stone)" stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"/>
                    <path d="M${(-r * 0.5).toFixed(1)} ${(-r * 0.55).toFixed(1)} q${(r * 0.25).toFixed(1)} ${(-r * 0.2).toFixed(1)} ${(r * 0.55).toFixed(1)} ${(-r * 0.15).toFixed(1)}" stroke="${k.cloud.lit}" stroke-width="${S.detail}" stroke-linecap="round" fill="none" opacity="0.8"/>
                    <path d="M${(r * 0.1).toFixed(1)} ${(-r * 0.2).toFixed(1)} l${(r * 0.3).toFixed(1)} ${(r * 0.25).toFixed(1)}" stroke="${k.stone[700]}" stroke-width="${S.hairline}"/>
                </g>`);
            } else if (it.kind === 'stick') {
                const L = 30 * it.s;
                out.push(`<g transform="${tf} rotate(${it.rot.toFixed(0)})">
                    <path d="M${(-L / 2 + 3).toFixed(1)} 3 L${(L / 2 + 3).toFixed(1)} 3" stroke="${k.soilDeep}" stroke-width="3" opacity="0.4" stroke-linecap="round"/>
                    <path d="M${(-L / 2).toFixed(1)} 0 L${(L / 2).toFixed(1)} -1 M${(L * 0.1).toFixed(1)} -0.6 l${(L * 0.22).toFixed(1)} -6" stroke="${ink}" stroke-width="${(3.4 + S.structure).toFixed(2)}" stroke-linecap="round"/>
                    <path d="M${(-L / 2).toFixed(1)} 0 L${(L / 2).toFixed(1)} -1 M${(L * 0.1).toFixed(1)} -0.6 l${(L * 0.22).toFixed(1)} -6" stroke="${k.bark[500]}" stroke-width="3.4" stroke-linecap="round"/>
                    <path d="M${(-L / 2 + 1).toFixed(1)} -0.9 L${(L / 2 - 1).toFixed(1)} -1.8" stroke="${k.bark[300]}" stroke-width="1" stroke-linecap="round"/>
                </g>`);
            } else if (it.kind === 'board') {
                out.push(`<g transform="${tf} rotate(${(it.rot * 0.5 - 8).toFixed(0)})">
                    <rect x="-22" y="-1" width="46" height="9" rx="1" fill="${k.soilDeep}" opacity="0.35"/>
                    <rect x="-24" y="-6" width="46" height="8" rx="1" fill="${k.weathered[500]}" stroke="${ink}" stroke-width="${S.structure}"/>
                    <path d="M-23 -4.6 H21" stroke="${k.weathered[300]}" stroke-width="1"/>
                    <path d="M-18 -1.5 q10 -1 20 0 q8 1 16 -0.5" stroke="${k.weathered[700]}" stroke-width="${S.hairline}" fill="none"/>
                    <path d="M14 -3 l4 -6" stroke="${k.iron[500]}" stroke-width="1.1" stroke-linecap="round"/><circle cx="14" cy="-2.6" r="1" fill="${k.iron[700]}"/>
                </g>`);
            } else {
                out.push(`<g transform="${tf} scale(${it.s.toFixed(2)})">
                    <ellipse cx="3" cy="1" rx="12" ry="3" fill="${k.soilDeep}" opacity="0.35"/>
                    <path d="M-8 0 q2 -9 -4 -14 M-3 0 q0 -10 3 -16 M2 0 q3 -8 9 -12 M6 0 q5 -5 11 -6 M-6 0 q-5 -5 -11 -5"
                          stroke="${k.field.straw}" stroke-width="1.6" stroke-linecap="round" fill="none"/>
                    <path d="M-3 0 q0 -10 3 -16 M2 0 q3 -8 9 -12" stroke="${k.field.wheat}" stroke-width="0.7" stroke-linecap="round" fill="none"/>
                </g>`);
            }
        });
        return out.join('');
    },

    // ---------- СОРНЯКИ ----------
    // Розетка одуванчика с рваными листьями и пучок пырея. Выдираются по одному.
    weeds(seed, left, total) {
        const rng = gdRng(seed), out = [], items = [];
        for (let i = 0; i < total; i++) {
            const p = this.soilPoint(rng, 20);
            items.push({ x: p.x, y: p.y, i, kind: i % 3 === 1 ? 'grass' : 'rosette', s: 1.3 + rng() * 0.5 });
        }
        items.sort((a, b) => a.y - b.y);
        items.forEach(it => {
            if (it.i >= left) return;
            out.push(`<g transform="translate(${it.x.toFixed(1)} ${it.y.toFixed(1)})">${this.weed(gdRng(seed + it.i * 7), it.kind, it.s)}</g>`);
        });
        return out.join('');
    },

    weed(rng, kind, s) {
        const k = gdPal(), ink = gdInk(), S = gdSZ();
        const line = gdMix(ink, k.weed[700], 0.35);
        if (kind === 'grass') {
            const b = [];
            for (let j = 0; j < 6; j++) {
                const a = -1 + j * 0.4, h = (16 + rng() * 10) * s;
                b.push(`<path d="M${(a * 2).toFixed(1)} 0 q${(a * 4).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${(a * 9 + rng() * 3).toFixed(1)} ${(-h).toFixed(1)}" stroke="${a < 0 ? k.weed[300] : k.weed[500]}"/>`);
            }
            return `<ellipse cx="3" cy="1" rx="${8 * s}" ry="2" fill="${k.soilDeep}" opacity="0.4"/>
                    <g fill="none" stroke-width="${(1.6 * s).toFixed(2)}" stroke-linecap="round">${b.join('')}</g>`;
        }
        const leaves = [];
        const n = 7;
        for (let j = 0; j < n; j++) {
            const a = 180 + (j + 0.5) * (180 / n) + (rng() * 2 - 1) * 8, L = (12 + rng() * 6) * s;
            // Рваный край: зубцы назад по листу.
            const d = `M0 0 L${(L * 0.25).toFixed(1)} ${(-L * 0.12).toFixed(1)} L${(L * 0.32).toFixed(1)} ${(-L * 0.05).toFixed(1)}
                       L${(L * 0.55).toFixed(1)} ${(-L * 0.17).toFixed(1)} L${(L * 0.62).toFixed(1)} ${(-L * 0.07).toFixed(1)}
                       L${L.toFixed(1)} 0 L${(L * 0.6).toFixed(1)} ${(L * 0.12).toFixed(1)} L${(L * 0.3).toFixed(1)} ${(L * 0.1).toFixed(1)} Z`;
            const lit = Math.cos(a * Math.PI / 180) < 0;
            leaves.push(`<g transform="rotate(${a.toFixed(0)}) scale(1 ${0.7 + 0.3 * Math.abs(Math.sin(a * Math.PI / 180))})">
                <path d="${d}" fill="${lit ? k.weed[300] : k.weed[500]}" stroke="${line}" stroke-width="${S.hairline}" stroke-linejoin="round"/>
                <path d="M1 0 H${(L * 0.8).toFixed(1)}" stroke="${k.weed[700]}" stroke-width="${S.hairline}"/></g>`);
        }
        const flower = rng() < 0.5 ? `<path d="M0 -2 q2 -9 1 -16" stroke="${k.weed[500]}" stroke-width="${(1.2 * s).toFixed(2)}" fill="none"/>
            <circle cx="1" cy="${(-18 * s).toFixed(1)}" r="${(3.6 * s).toFixed(1)}" fill="${k.bloom.yellow}" stroke="${gdMix(ink, k.bloom.orange, 0.5)}" stroke-width="${S.hairline}"/>
            <circle cx="0.2" cy="${(-18.8 * s).toFixed(1)}" r="${(1.4 * s).toFixed(1)}" fill="${k.cloud.lit}" opacity="0.6"/>` : '';
        return `<ellipse cx="3" cy="1.5" rx="${(12 * s).toFixed(1)}" ry="${(2.6 * s).toFixed(1)}" fill="${k.soilDeep}" opacity="0.4"/>${leaves.join('')}${flower}`;
    },

    // ---------- ИНСТРУМЕНТ В РАБОТЕ ----------
    // Пока идёт работа, предмет стоит НАД грядкой в рабочем положении и
    // ходит вместе с пальцем. Он же — единственный отклик на движение: без
    // него игрок дёргает пальцем в пустоту и не понимает, засчитывается ли
    // это.
    //
    // swing — где сейчас палец в размахе (−1..1), frac — сколько работы уже
    // сделано. Рисуется в координатах грядки, как и всё остальное.
    workTool(action, swing, frac) {
        const y = this.SOIL_Y;
        const sw = Math.max(-1, Math.min(1, swing || 0));
        const f = Math.max(0, Math.min(1, frac || 0));

        if (action === 'dig') {
            // Лопата воткнута в землю и ходит вверх-вниз вместе с пальцем.
            // Уходит она тем глубже, чем больше выкопано.
            // Знак ПРЯМОЙ: палец вниз — лопата вниз. С обратным знаком
            // инструмент уезжал навстречу пальцу, и это читалось как поломка.
            const lift = sw * 26;
            return `<g transform="translate(-6 ${(y - 38 + 14 * f + lift).toFixed(1)}) rotate(${(-16 + sw * 7).toFixed(1)})">
                        <g transform="scale(1.25)">${this.tool('spade')}</g>
                    </g>`;
        }
        if (action === 'weed') {
            // Грабли стоят зубьями в земле, и их ТЯНУТ К СЕБЕ — то есть вниз
            // по экрану, а не возят вбок. Направление движения инструмента
            // обязано совпадать с тем, куда игрок ведёт палец: расхождение
            // читается как поломка (это и было первым отзывом).
            return `<g transform="translate(0 ${(y - 44 + sw * 30).toFixed(1)}) rotate(${(-6 + sw * 8).toFixed(1)})">
                        <g transform="scale(1.25)">${this.tool('rake')}</g>
                    </g>`;
        }
        if (action === 'clear') {
            // Завал разбирают рукой: она ходит вбок и откидывает камни.
            return `<g transform="translate(${(sw * 46).toFixed(1)} ${(y - 34).toFixed(1)}) rotate(${(sw * 18).toFixed(1)})">
                        <g transform="scale(1.7)">${this.hand()}</g>
                    </g>`;
        }
        if (action === 'harvest') {
            // Рука тянет плод вверх: чем сильнее рывок, тем выше она ушла.
            return `<g transform="translate(0 ${(y - 60 + sw * 30).toFixed(1)})">
                        <g transform="scale(1.7)">${this.hand()}</g>
                    </g>`;
        }
        // Посев и удобрение: ладонь приминает и растирает землю, прижимаясь к
        // ней в середине каждого движения.
        const press = 6 * (1 - Math.abs(sw));
        return `<g transform="translate(${(sw * 40).toFixed(1)} ${(y - 30 + press).toFixed(1)}) rotate(${(sw * 12).toFixed(1)})">
                    <g transform="scale(1.7)">${this.hand()}</g>
                </g>`;
    },

    // Ладонь. Одна на всё: значок над грядкой, работа руками, будущие
    // подсказки. Второй руки в игре быть не должно.
    // Рисуется «контур под заливкой»: все части сначала одним тёмным
    // силуэтом с толстой линией, сверху те же части заливкой без линии. Так
    // пальцы срастаются с ладонью без шва поперёк основания, а наружу
    // остаётся один чистый контур (план 33).
    hand() {
        const ink = gdInk(), S = gdS(), f = PALETTE.flesh;
        const parts = [
            'M-10 3 Q-10 -3 -4 -3 H4 Q10 -3 10 3 V7 Q10 14 2 14 H-3 Q-10 14 -10 7 Z',
            '<rect x="-8.6" y="-15" width="4.2" height="16" rx="2.1"/>',
            '<rect x="-4.1" y="-17" width="4.2" height="18" rx="2.1"/>',
            '<rect x="0.4" y="-16" width="4.2" height="17" rx="2.1"/>',
            '<rect x="4.9" y="-12" width="4" height="13" rx="2"/>',
            '<rect x="-2.2" y="-11" width="4.4" height="12" rx="2.2" transform="translate(-9 6) rotate(-38)"/>'
        ].map(d => d.charAt(0) === '<' ? d : `<path d="${d}"/>`).join('');
        return `<g>
            <g fill="${ink}" stroke="${ink}" stroke-width="${(S.structure * 2).toFixed(1)}" stroke-linejoin="round">${parts}</g>
            <g fill="url(#gdg-skin)">${parts}</g>
            <path d="M-4.3 -2 V2 M0.2 -2 V2.5 M4.7 -1.5 V2" stroke="${f[500]}" stroke-width="${S.detail}" stroke-linecap="round" opacity="0.8"/>
            <path d="M-7.6 -12 V-4 M-3 -14.5 V-6" stroke="${f[100]}" stroke-width="1" stroke-linecap="round" opacity="0.8"/>
            <path d="M-6 8 Q-1 11 5 8" fill="none" stroke="${f[500]}" stroke-width="${S.hairline}" opacity="0.7"/>
        </g>`;
    },
});
