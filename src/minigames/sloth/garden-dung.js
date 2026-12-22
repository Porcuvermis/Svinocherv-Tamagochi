// ================= САД: УДОБРЕНИЕ КАКАШКОЙ =================
// Продолжение GARDEN_ART. Подключается после garden-rake.js: перчатка — из
// garden-sow.js, частицы — общий движок GardenDigFx (garden-dig.js).
//
// ---------- ЗАЧЕМ ----------
// Было: три маленькие какашки на грядке убывали по одной, вместо них
// появлялись тёмные пятна, ладонь возила туда-сюда над ними. Игрок просил
// классную анимацию. Теперь, дешёвыми приёмами, как у лопаты и граблей:
//   • какашка ОДНА и крупная — она падает на грядку перед растением,
//     сплющивается от удара и пружинит обратно, брызги;
//   • над ней кружат две мухи и поднимается вонь (волнистые струйки):
//     смешно, сразу ясно, что это, и ни одного слова;
//   • перчатка, вдавив пальцы, растирает её влево-вправо: за перчаткой
//     тянется мокрый мазок (шире — куда дотянулся, темнее — чем дольше
//     растираешь), какашка оседает и расплющивается, а когда перчатка
//     проезжает по ней — приминается;
//   • засчитанное движение — шлепок: брызги, зелёные искорки поднимаются
//     из земли в растение, и растение подпрыгивает — его кормят;
//   • пальцы перчатки бурые;
//   • в конце мухи улетают, мазок впитывается, искорки фонтаном, растение
//     подпрыгивает сильнее.
// Мазок и какашка рисуются в слое работы, а не в грядке: они меняются на
// каждом движении пальца, а грядка перерисовывается только по зачёту.
Object.assign(GARDEN_ART, {
    // x, y — где лежит какашка (y — от линии земли; перед растением, чуть
    // левее стебля, чтобы не закрывать его целиком). range — на сколько
    // перчатка уходит в стороны. yS — линия земли под пальцами.
    DUNG: { x: -12, y: -5, s: 0.62, range: 44, yS: -5 },

    // Какашка: три витка (как значок удобрения), свет слева сверху, тень
    // справа снизу и мокрый блик. Начало — середина основания.
    dungArt() {
        const k = gdPal(), ink = gdInk(), S = gdS();
        const line = `stroke="${ink}" stroke-width="${S.structure}" stroke-linejoin="round"`;
        return `<g transform="translate(0 -21)">
            <path d="M-22 14 Q-24 4 -12 3 Q-2 1 10 3 Q24 4 22 14 Q20 21 0 21 Q-20 21 -22 14 Z" fill="url(#gdg-dung)" ${line}/>
            <path d="M-15 3.5 Q-18 -6 -6 -7 Q4 -8 12 -5 Q18 -2 14 4 Q2 7 -15 3.5 Z" fill="url(#gdg-dung)" ${line}/>
            <path d="M-8 -6.5 Q-9 -15 0 -16 Q4 -21 7 -18 Q5 -16 6 -13 Q10 -10 6 -6 Q0 -4 -8 -6.5 Z" fill="url(#gdg-dung)" ${line}/>
            <path d="M-16 13 Q-4 16 14 12 M-10 2 Q0 4 10 1" fill="none" stroke="${k.dung[700]}" stroke-width="${S.detail}" opacity="0.8"/>
            <path d="M-17 8 Q-15 5 -10 5.4 M-10 -3 Q-8 -5.6 -3 -5.6 M-4.6 -12 Q-3 -14.4 0.4 -14.6" fill="none" stroke="${k.cloud.lit}" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>
        </g>`;
    },

    // Где перчатка (кончики пальцев) при фазе пальца.
    fertX(w) {
        const D = this.DUNG, ph = Math.max(0, Math.min(1, w.phase == null ? 0.5 : w.phase));
        return D.x + (ph - 0.5) * 2 * D.range;
    },

    // Слой работы удобрения: мазок, какашка, перчатка.
    // part: 'base' — только мазок и какашка, 'glove' — только перчатка
    // (финал уносит перчатку вверх, а мазок тает на месте).
    fertTool(w, part) {
        const k = gdPal(), D = this.DUNG, P = this.SOW, y0 = this.SOIL_Y;
        const r = Math.max(0, 1 - w.done / w.need), x = this.fertX(w), yS = y0 + D.yS;
        const out = [part === 'glove' ? '' : this.fertSmear(w)];
        if (part !== 'glove' && w.dropped && r > 0.02) {
            // Оседает и расплющивается по мере работы; под перчаткой —
            // приминается (чем ближе пальцы, тем сильнее).
            const near = Math.max(0, 1 - Math.abs(x - D.x) / 16);
            const s = D.s * (0.3 + 0.7 * r), sy = s * (0.5 + 0.5 * r) * (1 - 0.28 * near), sx = s * (1 + 0.3 * (1 - r)) * (1 + 0.12 * near);
            out.push(`<ellipse cx="${(D.x + 2).toFixed(1)}" cy="${(y0 + D.y + 1).toFixed(1)}" rx="${(24 * sx).toFixed(1)}" ry="${(3.2 * sx).toFixed(1)}" fill="${k.shadow}" opacity="0.25"/>
                <g transform="translate(${D.x} ${y0 + D.y}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})">${this.dungArt()}</g>`);
        }
        if (part === 'base') return out.join('');
        // Перчатка — та же поза, что при прикапывании, но всегда прижата:
        // какашку растирают, а не переносят. Пальцы чуть уходят в мазок.
        const id = 'gd-fert-cut-' + (this._fertCut = (this._fertCut || 0) + 1);
        const tr = `translate(${x.toFixed(1)} ${(yS + 2.4).toFixed(1)}) rotate(${(180 + (w.lean || 0)).toFixed(1)}) scale(${P.s}) translate(0 ${P.tip})`;
        out.push(`<ellipse cx="${(x + 7).toFixed(1)}" cy="${(yS + 3).toFixed(1)}" rx="13" ry="3" fill="${k.shadow}" opacity="0.2"/>
            <clipPath id="${id}"><rect x="-400" y="-2000" width="800" height="${(2000 + yS).toFixed(1)}"/></clipPath>
            <g clip-path="url(#${id})"><g transform="${tr}">${this.glove({ inv: true, dirt: Math.min(1, 0.25 + w.done / w.need), stain: k.dung[500] })}</g></g>
            ${this.fertCollar(x, yS)}`);
        return out.join('');
    },

    // Мазок: мокрая бурая полоса от левого края, куда дотянулась перчатка,
    // до правого. Шире — где растирали, темнее и плотнее — чем дольше;
    // волнистые следы пальцев вдоль и мокрый блик.
    fertSmear(w) {
        if (!w.dropped) return '';
        const k = gdPal(), D = this.DUNG, y = this.SOIL_Y + D.yS + 0.5;
        const f = Math.min(1, w.done / w.need), L = (w.smL == null ? D.x : w.smL) - 8, R = (w.smR == null ? D.x : w.smR) + 8;
        const h = 3.6 + 2.6 * f, m = (L + R) / 2;
        const band = `M${L.toFixed(1)} ${y.toFixed(1)} Q${(L + 2).toFixed(1)} ${(y - h).toFixed(1)} ${(m - 6).toFixed(1)} ${(y - h * 1.05).toFixed(1)}
                      Q${(m + 4).toFixed(1)} ${(y - h * 0.8).toFixed(1)} ${(R - 2).toFixed(1)} ${(y - h * 0.9).toFixed(1)} Q${(R + 1).toFixed(1)} ${y.toFixed(1)} ${(R - 2).toFixed(1)} ${(y + h * 0.75).toFixed(1)}
                      Q${m.toFixed(1)} ${(y + h * 1.05).toFixed(1)} ${(L + 2).toFixed(1)} ${(y + h * 0.8).toFixed(1)} Q${(L - 1).toFixed(1)} ${(y + 0.4).toFixed(1)} ${L.toFixed(1)} ${y.toFixed(1)}Z`;
        const streaks = [-0.45, 0.05, 0.5].map((dy, j) => {
            const yy = y + dy * h;
            return `M${(L + 4 + j * 2).toFixed(1)} ${yy.toFixed(1)} Q${(m - 10).toFixed(1)} ${(yy - 0.9).toFixed(1)} ${m.toFixed(1)} ${yy.toFixed(1)} T${(R - 4 - j).toFixed(1)} ${yy.toFixed(1)}`;
        }).join(' ');
        return `<path d="${band}" fill="${k.dung[700]}" opacity="${(0.6 + 0.35 * f).toFixed(2)}"/>
            <path d="${streaks}" fill="none" stroke="${k.dung[500]}" stroke-width="0.9" stroke-linecap="round" opacity="0.85"/>
            <path d="M${(L + 6).toFixed(1)} ${(y - h * 0.55).toFixed(1)} Q${(m - 4).toFixed(1)} ${(y - h * 0.85).toFixed(1)} ${(m + 6).toFixed(1)} ${(y - h * 0.6).toFixed(1)}"
                  fill="none" stroke="${k.cloud.lit}" stroke-width="0.9" stroke-linecap="round" opacity="${(0.25 + 0.15 * (1 - f)).toFixed(2)}"/>`;
    },

    // Валик у пальцев: бурая масса, которую пальцы гонят перед собой.
    fertCollar(x, y) {
        const k = gdPal(), ink = gdInk(), S = gdSZ();
        return `<path d="M${(x - 11).toFixed(1)} ${(y + 0.8).toFixed(1)} Q${(x - 8).toFixed(1)} ${(y - 3.4).toFixed(1)} ${(x - 2).toFixed(1)} ${(y - 3).toFixed(1)}
                         Q${(x + 4).toFixed(1)} ${(y - 3.8).toFixed(1)} ${(x + 10).toFixed(1)} ${(y + 0.8).toFixed(1)} Q${x.toFixed(1)} ${(y + 2.4).toFixed(1)} ${(x - 11).toFixed(1)} ${(y + 0.8).toFixed(1)}Z"
                      fill="url(#gdg-dung)" stroke="${gdMix(ink, k.dung[700], 0.4)}" stroke-width="${S.detail}"/>
            <path d="M${(x - 7).toFixed(1)} ${(y - 2).toFixed(1)} Q${(x - 4).toFixed(1)} ${(y - 3).toFixed(1)} ${(x - 1).toFixed(1)} ${(y - 2.6).toFixed(1)}"
                  fill="none" stroke="${k.cloud.lit}" stroke-width="0.8" stroke-linecap="round" opacity="0.5"/>`;
    },

    // Муха: тёмное тельце, голова, два прозрачных крылышка (их машет
    // кадровый цикл — первый дочерний узел).
    flyArt() {
        const k = gdPal(), ink = gdInk();
        return `<g><ellipse cx="-1.3" cy="-1.6" rx="1.7" ry="1" fill="${k.cloud.lit}" opacity="0.75" transform="rotate(-30 -1.3 -1.6)"/>
                   <ellipse cx="1.3" cy="-1.6" rx="1.7" ry="1" fill="${k.cloud.lit}" opacity="0.75" transform="rotate(30 1.3 -1.6)"/></g>
            <ellipse rx="1.6" ry="1.15" fill="${ink}"/><circle cx="-1.6" cy="-0.2" r="0.8" fill="${ink}"/>`;
    }
});

// ---------- ЧАСТИЦЫ УДОБРЕНИЯ ----------
Object.assign(GardenDigFx, {
    // Какашка падает и шлёпается: летит с ускорением, у земли сплющивается
    // и пружинит обратно. land — когда легла (её начинает рисовать слой
    // работы).
    plop(bx, x, y, markup, land) {
        const L = this.layer();
        if (!L) { if (land) land(); return; }
        const el = this.make('g', {}, L);
        el.innerHTML = markup;
        this.parts.push({ el, kind: 'plop', t0: performance.now() + 120, life: 420, x: bx + x, y, land });
        this.loop();
    },

    // Мухи и вонь над какашкой — живут, пока жива работа (alive()), и
    // редеют вместе с какашкой (amount() — сколько её осталось).
    aura(bx, x, y, alive, amount) {
        const L = this.layer();
        if (!L) return;
        const el = this.make('g', {}, L);
        const flies = [0, 1].map(j => {
            const f = this.make('g', {}, el);
            f.innerHTML = GARDEN_ART.flyArt();
            return { el: f, wing: f.firstChild, ph: j * 2.4, sp: j ? 2.3 : 3.1, rx: j ? 15 : 11, ry: j ? 5 : 4, lift: j ? 13 : 19 };
        });
        this.parts.push({ el, kind: 'aura', t0: performance.now(), life: 1, x: bx + x, y, alive, amount, flies, next: 0 });
        this.loop();
    },

    // Искорка: зелёная точка с бликом поднимается из земли в растение.
    spark(x0, y0, x1, y1, delay) {
        const L = this.layer();
        if (!L) return;
        const k = gdPal();
        const el = this.make('g', { opacity: 0 }, L);
        el.innerHTML = `<circle r="2.6" fill="${k.leaf[300]}" opacity="0.45"/><circle r="1.3" fill="${k.leaf[100]}"/><circle cx="-0.4" cy="-0.4" r="0.5" fill="${k.cloud.lit}"/>`;
        this.parts.push({ el, kind: 'spark', t0: performance.now() + (delay || 0), life: 560 + Math.random() * 160, x0, y0, x1, y1, wob: (Math.random() - 0.5) * 10 });
        this.loop();
    },

    // Растение подпрыгивает: вытягивается вверх и пружинит. Узел ищется по
    // селектору каждый кадр — грядку на зачёте перерисовывают целиком.
    bounce(sel, base, amp) {
        this.parts.push({ kind: 'bounce', sel, base, amp, t0: performance.now(), life: 460 });
        this.loop();
    }
});

(function () {
    const base = GardenDigFx.tick;
    GardenDigFx.tick = function (p, now) {
        const t = now - p.t0;
        if (p.kind === 'plop') {
            if (t < 0) return true;
            const fall = 230, q = t / p.life;
            let y, sx = 1, sy = 1;
            if (t < fall) { const u = t / fall; y = p.y - 70 * (1 - u * u); sy = 1 + 0.12 * u; sx = 1 - 0.06 * u; }
            else {
                // Удар: сплющилась и пружинит — затухающее качание.
                const u = (t - fall) / (p.life - fall);
                const a = Math.exp(-4 * u) * Math.cos(u * Math.PI * 3);
                y = p.y; sy = 1 - 0.38 * a; sx = 1 + 0.3 * a;
                if (!p.hit) {
                    p.hit = true;
                    const k = gdPal();
                    this.crumbs(p.x, p.y - 2, 9, { up: 1.1, spread: 14, colors: [k.dung[300], k.dung[500], k.dung[700]] });
                    this.dust(p.x, p.y, 3, 1);
                    if (typeof Haptics !== 'undefined') Haptics.impact('light');
                }
            }
            p.el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${y.toFixed(1)}) scale(${(GARDEN_ART.DUNG.s * sx).toFixed(3)} ${(GARDEN_ART.DUNG.s * sy).toFixed(3)})`);
            if (q >= 1) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); if (p.land) p.land(); return false; }
            return true;
        }
        if (p.kind === 'aura') {
            const amt = p.alive() ? p.amount() : 0;
            if (amt <= 0.06) {
                // Работа кончилась (или ушла) — мухи улетают в разные стороны.
                p.flies.forEach((f, j) => {
                    const box = f.el.getAttribute('transform') || '';
                    const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(box);
                    this.parts.push({ el: f.el, kind: 'flyaway', t0: now, life: 650, x0: m ? +m[1] : p.x, y0: m ? +m[2] : p.y, dir: j ? 1 : -1, wing: f.wing });
                });
                // Сама группа остаётся носителем мух, пока они не улетят.
                setTimeout(() => { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); }, 700);
                return false;
            }
            p.flies.forEach(f => {
                const a = t / 1000 * f.sp + f.ph;
                const x = p.x + Math.cos(a) * f.rx * (0.6 + 0.4 * amt), y = p.y - f.lift * (0.7 + 0.3 * amt) + Math.sin(a) * f.ry + Math.sin(t / 95 + f.ph) * 1.6;
                // Муха смотрит туда, куда летит; размер 1.7 — меньше её не
                // видно на телефоне (первая проба читалась соринкой).
                f.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${Math.cos(a) > 0 ? -1.7 : 1.7} 1.7)`);
                f.wing.setAttribute('transform', `scale(1 ${(0.35 + 0.65 * Math.abs(Math.sin(t / 16 + f.ph))).toFixed(2)})`);
            });
            // Вонь: струйка раз в полсекунды, реже, когда какашки мало.
            if (t >= p.next) {
                p.next = t + 420 + 700 * (1 - amt);
                const k = gdPal(), L = this.layer();
                if (L) {
                    const el = this.make('path', { d: 'M0 0 q-2.4 -3 0 -6 q2.4 -3 0 -6 q-2.4 -3 0 -6', fill: 'none', stroke: k.weed[300],
                        'stroke-width': '1.6', 'stroke-linecap': 'round', opacity: 0 }, L);
                    this.parts.push({ el, kind: 'stink', t0: now, life: 1150, x0: p.x + (Math.random() - 0.5) * 14 * amt, y0: p.y - 10 * amt, amt });
                }
            }
            return true;
        }
        if (p.kind === 'flyaway') {
            const q = Math.min(1, t / p.life);
            const x = p.x0 + p.dir * 70 * q + Math.sin(t / 60) * 3, y = p.y0 - 60 * q * (2 - q);
            p.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${-p.dir * 1.7} 1.7)`);
            p.wing.setAttribute('transform', `scale(1 ${(0.35 + 0.65 * Math.abs(Math.sin(t / 14))).toFixed(2)})`);
            p.el.setAttribute('opacity', (1 - q * q).toFixed(2));
            if (q >= 1) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); return false; }
            return true;
        }
        if (p.kind === 'stink') {
            const q = Math.min(1, t / p.life);
            p.el.setAttribute('transform', `translate(${(p.x0 + Math.sin(q * 5) * 2.4).toFixed(1)} ${(p.y0 - 16 * q).toFixed(1)}) scale(${(0.8 + 0.4 * q).toFixed(2)})`);
            p.el.setAttribute('opacity', (Math.sin(Math.PI * q) * (0.35 + 0.35 * p.amt)).toFixed(2));
            if (q >= 1) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); return false; }
            return true;
        }
        if (p.kind === 'spark') {
            if (t < 0) return true;
            const q = Math.min(1, t / p.life), e = 1 - Math.pow(1 - q, 2);
            const x = p.x0 + (p.x1 - p.x0) * e + Math.sin(q * Math.PI) * p.wob, y = p.y0 + (p.y1 - p.y0) * e;
            p.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(0.6 + 0.6 * Math.sin(Math.PI * Math.min(1, q * 1.4))).toFixed(2)})`);
            p.el.setAttribute('opacity', (q < 0.2 ? q / 0.2 : 1 - (q - 0.2) / 0.8 * 0.9).toFixed(2));
            if (q >= 1) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); return false; }
            return true;
        }
        if (p.kind === 'bounce') {
            const q = Math.min(1, t / p.life), el = document.querySelector(p.sel);
            if (!el) return q < 1;
            if (q >= 1) { el.removeAttribute('transform'); return false; }
            const a = p.amp * Math.exp(-3.5 * q) * Math.sin(q * Math.PI * 3);
            el.setAttribute('transform', `translate(0 ${p.base}) scale(${(1 - a * 0.5).toFixed(3)} ${(1 + a).toFixed(3)}) translate(0 ${-p.base})`);
            return true;
        }
        return base.call(this, p, now);
    };
})();
