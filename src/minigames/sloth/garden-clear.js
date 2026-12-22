// ================= САД: РАСЧИСТКА ЗАВАЛА =================
// Продолжение GARDEN_ART: предметы завала, их раскладка, поза перчатки на
// текущем предмете, вмятина на месте вышвырнутого. Ход работы —
// sloth-clear.js. Подключается после garden-harvest.js.
//
// ---------- ЗАЧЕМ ----------
// Было: раскрытая перчатка возила вбок над кучкой мелких камней и палок, и
// те пропадали по одному. Теперь:
//   • завал богаче: камни (один со мхом), валун, сухая ветка с листьями,
//     выветренная доска с гнутым ржавым гвоздём, старый кирпич со сколом,
//     пук соломы;
//   • перчатка берёт ТЕКУЩИЙ предмет сверху и расшатывает его за пальцем
//     туда-сюда: на каждом движении он сильнее отрывается от земли
//     (приподнят, наклонён, под ним темнеет щель), из-под него крошки;
//   • на последнем движении предмет вышвыривается за край экрана в ту
//     сторону, куда ушёл палец, — с разгона, вращаясь; на его месте
//     остаётся сырая вмятина и тает; перчатка перескакивает к следующему;
//   • расчищено — перчатка отряхивается и уходит, над грядкой пыль.
Object.assign(GARDEN_ART, {
    // Набор завала. На каждой грядке тот же набор, сдвинутый по сиду: семь
    // разных предметов читаются завалом, семь камней — щебнем.
    JUNK_KINDS: ['stone', 'branch', 'boulder', 'board', 'brick', 'straw', 'mossy'],

    // Раскладка завала: где что лежит. i — очередь расчистки (уходят с
    // большего i), и она идёт слева направо: перчатка перескакивает к
    // соседу, а не мечется через всю грядку.
    rubbleItems(seed, total) {
        const rng = gdRng(seed), items = [];
        for (let j = 0; j < total; j++) {
            // Не друг на друге: из нескольких проб берётся точка дальше всех
            // от уже лежащих. Чистый случай сваливал всё в одну кучку у
            // задней кромки, и предметы перекрывали друг друга.
            let best = null, bestD = -1;
            for (let t = 0; t < 10; t++) {
                const p = this.soilPoint(rng, 26);
                const d = items.reduce((m, o) => Math.min(m, Math.hypot(o.x - p.x, (o.y - p.y + 2) * 2.2)), 1e9);
                if (d > bestD) { bestD = d; best = p; }
            }
            items.push({ kind: this.JUNK_KINDS[(j + seed) % this.JUNK_KINDS.length], x: best.x, y: best.y - 2,
                         s: 1.55 + rng() * 0.5, rot: (rng() * 2 - 1) * 30, seed: seed * 7 + j * 13 });
        }
        items.slice().sort((a, b) => a.x - b.x).forEach((it, r) => { it.i = total - 1 - r; });
        return items;
    },

    // Высота предмета над основанием (где его берёт перчатка) и полуширина
    // (щель под ним, вмятина).
    junkMeta(it) {
        const s = it.s;
        switch (it.kind) {
            case 'boulder': return { top: 9.4 * s, w: 12.5 * s };
            case 'stone': case 'mossy': return { top: 7.4 * s, w: 8.6 * s };
            case 'branch': return { top: 4.5, w: 13 * s };
            case 'board': return { top: 6.5, w: 21 };
            case 'brick': return { top: 9.5 * s * 0.8, w: 12 * s * 0.8 };
            default: return { top: 10 * s, w: 9 * s };
        }
    },

    // Тень предмета на земле — отдельно от рисунка: вышвырнутый предмет
    // уносит себя, а не пятно под собой.
    junkShadow(it) {
        const k = gdPal(), m = this.junkMeta(it);
        return `<ellipse cx="${(m.w * 0.18).toFixed(1)}" cy="1.6" rx="${(m.w * 1.12).toFixed(1)}" ry="${(2.4 + m.w * 0.16).toFixed(1)}" fill="${k.soilDeep}" opacity="0.42"/>`;
    },

    // Предмет в своей системе: начало — середина основания на земле.
    junk(it) {
        const k = gdPal(), ink = gdInk(), S = gdSZ(), s = it.s, rng = gdRng(it.seed || 1);
        const line = `stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"`;
        const dirt = (w, h) => `<path d="M${(-w).toFixed(1)} ${(-h * 0.1).toFixed(1)} Q0 ${(h * 0.45).toFixed(1)} ${w.toFixed(1)} ${(-h * 0.05).toFixed(1)}" fill="none" stroke="${k.soil[500]}" stroke-width="${(h * 0.32).toFixed(1)}" stroke-linecap="round" opacity="0.55"/>`;
        const moss = (r, cx, cy) => `<path d="M${(cx - r).toFixed(1)} ${cy.toFixed(1)} q${(r * 0.3).toFixed(1)} ${(-r * 0.7).toFixed(1)} ${r.toFixed(1)} ${(-r * 0.62).toFixed(1)} q${(r * 0.8).toFixed(1)} ${(-r * 0.1).toFixed(1)} ${r.toFixed(1)} ${(r * 0.55).toFixed(1)} q${(-r * 0.9).toFixed(1)} ${(r * 0.25).toFixed(1)} ${(-r * 2).toFixed(1)} ${(r * 0.07).toFixed(1)} Z" fill="${k.leaf[500]}" stroke="${gdMix(ink, k.leaf[700], 0.4)}" stroke-width="${S.hairline}"/>
            ${[[-0.5, -0.25], [0.1, -0.45], [0.55, -0.1]].map(([dx, dy]) => `<circle cx="${(cx + dx * r).toFixed(1)}" cy="${(cy + dy * r).toFixed(1)}" r="${(r * 0.13).toFixed(2)}" fill="${k.leaf[300]}"/>`).join('')}`;
        if (it.kind === 'stone' || it.kind === 'mossy' || it.kind === 'boulder') {
            const big = it.kind === 'boulder', r = (big ? 12.5 : 8.6) * s, h = r * (big ? 0.76 : 0.86);
            const b = 0.9 + rng() * 0.2;
            return `<path d="M${(-r).toFixed(1)} 0 Q${(-r * 1.04).toFixed(1)} ${(-h * 0.95).toFixed(1)} ${(-r * 0.18).toFixed(1)} ${(-h * b).toFixed(1)} Q${(r * 1.06).toFixed(1)} ${(-h * 0.9).toFixed(1)} ${r.toFixed(1)} ${(h * 0.04).toFixed(1)} Q0 ${(h * 0.42).toFixed(1)} ${(-r).toFixed(1)} 0 Z" fill="url(#gdg-stone)" ${line}/>
                ${dirt(r * 0.86, h * 0.45)}
                <path d="M${(-r * 0.6).toFixed(1)} ${(-h * 0.5).toFixed(1)} q${(r * 0.22).toFixed(1)} ${(-h * 0.32).toFixed(1)} ${(r * 0.6).toFixed(1)} ${(-h * 0.36).toFixed(1)}" stroke="${k.cloud.lit}" stroke-width="${S.detail}" stroke-linecap="round" fill="none" opacity="0.85"/>
                <path d="M${(r * 0.12).toFixed(1)} ${(-h * 0.62).toFixed(1)} l${(r * 0.14).toFixed(1)} ${(h * 0.22).toFixed(1)} l${(-r * 0.06).toFixed(1)} ${(h * 0.18).toFixed(1)} l${(r * 0.18).toFixed(1)} ${(h * 0.16).toFixed(1)}" fill="none" stroke="${k.stone[700]}" stroke-width="${S.hairline}" stroke-linejoin="round"/>
                ${[[0.45, -0.3, 0.06], [-0.3, -0.18, 0.05], [0.62, -0.58, 0.04]].map(([dx, dy, rr]) => `<circle cx="${(dx * r).toFixed(1)}" cy="${(dy * h).toFixed(1)}" r="${(rr * r).toFixed(2)}" fill="${k.stone[700]}" opacity="0.7"/>`).join('')}
                ${it.kind === 'mossy' || big ? moss(r * (big ? 0.42 : 0.38), -r * 0.12, -h * 0.78) : ''}`;
        }
        if (it.kind === 'branch') {
            // Сухая ветка: изгиб, развилка, обломанный торец светлым срезом,
            // кора чёрточками, пара сухих листьев.
            const L = 30 * s, a = it.rot * 0.6;
            const main = `M${(-L / 2).toFixed(1)} 0 Q${(-L * 0.1).toFixed(1)} ${(-3).toFixed(1)} ${(L / 2).toFixed(1)} -1.5`;
            const twig = `M${(-L * 0.05).toFixed(1)} -1.6 q${(L * 0.12).toFixed(1)} -3 ${(L * 0.26).toFixed(1)} -8 M${(L * 0.2).toFixed(1)} -2.2 l${(L * 0.14).toFixed(1)} -3.4`;
            const leaf = (x, y, r, c) => `<path d="M${x} ${y} q${(r * 0.4).toFixed(1)} ${(-r * 0.9).toFixed(1)} ${r.toFixed(1)} ${(-r * 0.6).toFixed(1)} q${(-r * 0.2).toFixed(1)} ${(r * 0.8).toFixed(1)} ${(-r).toFixed(1)} ${(r * 0.6).toFixed(1)} Z" fill="${c}" stroke="${gdMix(ink, k.bark[700], 0.4)}" stroke-width="${S.hairline}"/>`;
            return `<g transform="rotate(${a.toFixed(0)})">
                <path d="${main} ${twig}" fill="none" stroke="${ink}" stroke-width="${(3.8 + S.structure).toFixed(2)}" stroke-linecap="round"/>
                <path d="${main}" fill="none" stroke="${k.bark[500]}" stroke-width="3.8" stroke-linecap="round"/>
                <path d="${twig}" fill="none" stroke="${k.bark[500]}" stroke-width="2.2" stroke-linecap="round"/>
                <path d="M${(-L / 2 + 2).toFixed(1)} -1.1 Q${(-L * 0.1).toFixed(1)} -3.9 ${(L / 2 - 2).toFixed(1)} -2.5" fill="none" stroke="${k.bark[300]}" stroke-width="1" stroke-linecap="round"/>
                ${[-0.32, -0.14, 0.08, 0.3].map(u => `<path d="M${(u * L).toFixed(1)} ${(-1 - 1.2 * (1 - Math.abs(u))).toFixed(1)} l1.6 0.6" stroke="${k.bark[700]}" stroke-width="${S.hairline}"/>`).join('')}
                <ellipse cx="${(L / 2).toFixed(1)}" cy="-1.5" rx="1.3" ry="1.9" fill="${k.plank[300]}" stroke="${ink}" stroke-width="${S.hairline}"/>
                ${leaf((L * 0.21).toFixed(1), -9.4, 5.2, k.field.straw)}${leaf((-L * 0.3).toFixed(1), -2.6, 4.2, k.rust[300])}
            </g>`;
        }
        if (it.kind === 'board') {
            // Выветренная доска: обломанный край, волокна, сучок, гнутый
            // ржавый гвоздь и рыжий подтёк от второго.
            return `<g transform="rotate(${(it.rot * 0.4 - 6).toFixed(0)})">
                <path d="M-24 -6.5 H16 L19.5 -4 L17.6 -2.2 L22 -0.4 L19 1.6 H-24 Z" fill="url(#gdg-weathered)" ${line}/>
                <path d="M-23 -5.2 H15.4" stroke="${k.weathered[300]}" stroke-width="1" stroke-linecap="round"/>
                <path d="M-20 -2.6 q9 -1.2 18 0 q7 1 13 -0.4 M-22 -0.2 q12 0.8 22 -0.4" stroke="${k.weathered[700]}" stroke-width="${S.hairline}" fill="none"/>
                <ellipse cx="-6" cy="-2.4" rx="2.2" ry="1.2" fill="none" stroke="${k.weathered[700]}" stroke-width="${S.hairline}"/>
                <path d="M-15.6 -3.4 v4.6" stroke="${k.rust[500]}" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/><circle cx="-15.6" cy="-3.6" r="0.9" fill="${k.rust[700]}"/>
                <path d="M10 -6.2 l1.2 -5 q0.5 -2 2.8 -2.4" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
                <path d="M10 -6.2 l1.2 -5 q0.5 -2 2.8 -2.4" fill="none" stroke="${k.iron[500]}" stroke-width="1.1" stroke-linecap="round"/>
                <path d="M11.4 -10 q0.6 -2.1 2.6 -2.6" fill="none" stroke="${k.rust[300]}" stroke-width="0.9" stroke-linecap="round"/>
                <ellipse cx="10" cy="-6.2" rx="1.5" ry="0.7" fill="${k.iron[700]}"/>
            </g>`;
        }
        if (it.kind === 'brick') {
            // Кирпич в три четверти: перед, верх светлее, бок темнее; скол на
            // углу, поры, крошки раствора сверху.
            const q = s * 0.8;
            return `<g transform="scale(${q.toFixed(2)})">
                <path d="M-12 0 V-7.6 H10.4 V0 Z" fill="${k.brick[500]}" ${line}/>
                <path d="M-12 -7.6 L-8 -11.6 H14.4 L10.4 -7.6 Z" fill="${k.brick[300]}" ${line}/>
                <path d="M10.4 -7.6 L14.4 -11.6 V-4 L10.4 0 Z" fill="${k.brick[700]}" ${line}/>
                <path d="M-12 -7.6 L-8 -11.6 H-4.4 L-6.2 -9.4 L-8.8 -8.6 L-9.6 -5.4 L-12 -4.6 Z" fill="${k.brick[700]}" stroke="${ink}" stroke-width="${S.detail}" stroke-linejoin="round"/>
                ${[[-3, -4], [2.4, -2.4], [6.6, -5], [-6.4, -1.8], [4, -9.6], [9, -10.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.5" fill="${k.brick[700]}"/>`).join('')}
                <path d="M-1 -10.6 q2 0.6 4 -0.2 M6 -9.2 l1.6 0.3" stroke="${k.stone[100]}" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/>
                <path d="M-10.8 -1.4 H9.6" stroke="${k.soil[500]}" stroke-width="2.2" opacity="0.5"/>
            </g>`;
        }
        // Пук соломы: веер стеблей в два тона, пара переломанных, колосок.
        const blades = [];
        for (let j = 0; j < 9; j++) {
            const u = j / 8 - 0.5, hh = (12 + rng() * 6) * (1 - Math.abs(u) * 0.6), bend = u * 16 + (rng() - 0.5) * 3;
            const broken = j === 2 || j === 6;
            blades.push(broken
                ? `<path d="M${(u * 8).toFixed(1)} 0 q${(bend * 0.2).toFixed(1)} ${(-hh * 0.4).toFixed(1)} ${(bend * 0.35).toFixed(1)} ${(-hh * 0.55).toFixed(1)} l${(bend * 0.5).toFixed(1)} ${(hh * 0.18).toFixed(1)}" stroke="${k.field.straw}"/>`
                : `<path d="M${(u * 8).toFixed(1)} 0 q${(bend * 0.25).toFixed(1)} ${(-hh * 0.6).toFixed(1)} ${bend.toFixed(1)} ${(-hh).toFixed(1)}" stroke="${j % 2 ? k.field.straw : k.field.wheat}"/>`);
        }
        return `<g transform="scale(${(s * 0.85).toFixed(2)})">
            <g fill="none" stroke-width="1.7" stroke-linecap="round">${blades.join('')}</g>
            <path d="M0.5 0 q1 -9 4 -15" fill="none" stroke="${gdMix(k.field.straw, ink, 0.25)}" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M4.5 -15 q1.4 -2.4 0.6 -5.2 q-2 2 -0.6 5.2 Z" fill="${k.field.wheat}" stroke="${gdMix(ink, k.field.straw, 0.4)}" stroke-width="${S.hairline}"/>
            <ellipse cx="0" cy="-1" rx="6" ry="2" fill="${k.field.straw}" opacity="0.6"/>
        </g>`;
    },

    // Завал на грядке. left — сколько ещё лежит (уходят с большего i), cur
    // — предмет, который сейчас в руке: его рисует слой работы.
    rubble(seed, left, total, cur) {
        const items = this.rubbleItems(seed, total).sort((a, b) => a.y - b.y);
        return items.filter(it => it.i < left && it.i !== cur).map(it =>
            `<g transform="translate(${it.x.toFixed(1)} ${it.y.toFixed(1)})">${this.junkShadow(it)}${this.junk(it)}</g>`).join('');
    },

    // Поза на текущем предмете. push — куда отведён палец (−1..1), loose —
    // сколько раз его уже качнули: чем больше, тем выше он вывернут из
    // земли и тем сильнее наклоняется за перчаткой.
    clearPose(w) {
        const it = (w.items || []).find(x => x.i === w.cur);
        const push = Math.max(-1, Math.min(1, ((w.phase == null ? 0.5 : w.phase) - 0.5) * 2));
        const L = w.loose || 0, hop = w.hop || 0;
        if (!it) return { it: null, push, gx: w.gx || 0, gy: this.SOIL_Y - 16 - hop * 10, ga: 180 + push * 14 };
        const m = this.junkMeta(it), lift = Math.min(4.5, L * 1.6);
        const x = it.x + push * (2 + L * 1.4), y = it.y - lift, rot = push * (3 + L * 3);
        return { it, m, push, lift, x, y, rot,
                 gx: (w.gx == null ? it.x : w.gx) + push * 9, gy: y - m.top * Math.cos(rot * Math.PI / 180) + 1.5 - hop * 10,
                 ga: 180 + push * 18 };
    },

    gloveAt(pose, dirt) {
        return `<g transform="translate(${pose.gx.toFixed(1)} ${pose.gy.toFixed(1)}) rotate(${pose.ga.toFixed(1)}) scale(1.3) translate(0 17.8)">${this.glove({ inv: true, dirt })}</g>`;
    },

    // Слой работы расчистки: щель под качнутым предметом, сам предмет в
    // позе, перчатка на нём.
    clearTool(w) {
        const k = gdPal(), p = this.clearPose(w), out = [];
        const dirt = Math.min(1, 0.15 + (w.removed || 0) * 0.12);
        if (p.it) {
            const L = Math.min(1, (w.loose || 0) / 2);
            out.push(`<g transform="translate(${p.it.x.toFixed(1)} ${p.it.y.toFixed(1)})">
                ${L > 0 ? `<ellipse cx="0" cy="0.6" rx="${(p.m.w * (0.7 + 0.3 * L)).toFixed(1)}" ry="${(1.6 + 1.6 * L).toFixed(1)}" fill="${k.soilDeep}" opacity="${(0.4 + 0.4 * L).toFixed(2)}"/>` : this.junkShadow(p.it)}
            </g>
            <g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)})">${this.junk(p.it)}</g>`);
        }
        out.push(this.gloveAt(p, dirt));
        return out.join('');
    },

    // Вмятина на месте вышвырнутого: сырая тёмная земля, по краю светлые
    // крошки. Тает (sloth-clear.js), а не остаётся пятном навсегда.
    junkImprint(it) {
        const k = gdPal(), m = this.junkMeta(it);
        return `<g transform="translate(${it.x.toFixed(1)} ${(it.y + 0.6).toFixed(1)})">
            <path d="${this.blob(m.w * 0.9, 2.6 + m.w * 0.14, (it.seed || 3) + 5, 0.16, 10)}" fill="${k.soilDeep}" opacity="0.55"/>
            <path d="${this.blob(m.w * 0.6, 1.6 + m.w * 0.08, (it.seed || 3) + 9, 0.2, 9)}" fill="${k.soil[700]}" opacity="0.7"/>
            <circle cx="${(-m.w * 0.9).toFixed(1)}" cy="-0.6" r="1.1" fill="${k.soilDry}"/><circle cx="${(m.w * 0.85).toFixed(1)}" cy="0.4" r="0.9" fill="${k.soil[300]}"/>
        </g>`;
    }
});
