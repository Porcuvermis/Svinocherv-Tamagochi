// ================= ТЩЕСЛАВИЕ: ВЫХОД НА ДОРОЖКУ =================
// Старт, зоны внимания, кому достаётся зона, ввод, разрыв серии, фоновые
// вспышки, счёт и множитель.
// Продолжение PrideMinigame (pride.js): свойства добавляются на тот же
// объект, `this` в методах — он же. Подключается сразу после pride.js.
Object.assign(PrideMinigame, {

    // ---------- СТАРТ ----------
    // Три шага, и каждый нужен: декорации меняются, потом отсчёт, потом
    // выход. Без отсчёта игрок оказывается на дорожке в тот момент, когда
    // ещё смотрит, как уезжает костюмерная, и первые зоны пропускает не по
    // своей вине.
    startShow() {
        if (this.phase !== 'wardrobe' || this.storeOpen || this.openSlot) return;
        // Числа берутся ЗАНОВО: в костюмерной можно просидеть час, и порог
        // голода за это время вполне переходится. Решать «платят ли» надо на
        // момент старта, а не на момент входа в грех.
        this.params = Backend.prideRun();
        // Покупки в гримёрке меняют машину и толпу: спрайты пересобираются
        // (только то, что поменялось), пока едут декорации и идёт отсчёт.
        if (this.runS && this._runP) this.runSprites(this.params.levels, this._runSc).then(() => this.placeMovers());
        else this.runLitStart();
        this.phase = 'change';
        this.renderUI();
        this.renderHud();
        this.setDecor('carpet', true);
        // Червь выходит из-за колонки ячеек на середину дорожки и вырастает в
        // полный рост — тем же ходом, что едут декорации.
        this.applyWormPose(false, true);
        setTimeout(() => {
            if (this.phase !== 'change') return;
            this.startCount();
        }, PRIDE_VIEW.CHANGE_MS);
    },

    startCount() {
        this.phase = 'count';
        this.countLeft = 3;
        const tick = () => {
            if (this.phase !== 'count') return;
            if (this.countLeft <= 0) { this.beginRun(); return; }
            this.showCount(this.countLeft);
            this.countLeft--;
            setTimeout(tick, PRIDE_VIEW.COUNT_STEP_MS);
        };
        tick();
    },

    showCount(n) {
        if (!this.countEl) return;
        this.ensureDefs();
        const D = PALETTE.dressing;
        // Цифра стоит ВЫШЕ середины: по центру она садится ровно на морду
        // червя, а он тут главный даже в отсчёте. Цифра — латунь и слоновая
        // кость, как таблички гримёрки; кольцо за ней расходится на каждом
        // счёте — счёт виден краем глаза, даже когда смотрят на червя.
        const y = this.safe.y0 + (this.safe.y1 - this.safe.y0) * 0.42;
        this.countEl.innerHTML =
            `<g transform="translate(${PRIDE_ART.CX},${(y - 54).toFixed(0)})">` +
            `<circle class="pr-count-ring" r="78" fill="none" stroke="${D.brass[300]}" stroke-width="4"/>` +
            `<circle class="pr-count-ring pr-count-ring2" r="78" fill="none" stroke="${D.bulb.glow}" stroke-width="2"/></g>` +
            `<text class="pr-count-digit" x="${PRIDE_ART.CX}" y="${y.toFixed(0)}"
                   text-anchor="middle" font-size="160" font-weight="900"
                   fill="url(#pru-count)" stroke="${D.brass[900]}" stroke-width="7" stroke-linejoin="round"
                   paint-order="stroke" style="font-variant-numeric:tabular-nums">${n}</text>`;
    },

    beginRun() {
        this.phase = 'run';
        // Нагрузку меряем заново: кадры отсчёта и смены декораций — не мерка.
        this._load = null;
        if (this.countEl) this.countEl.innerHTML = '';
        this.spawnAcc = this.params.spawnMs * 0.5;
        if (this.wormHandle && this.wormHandle.setTreadmill) this.wormHandle.setTreadmill(1);
        this.renderUI();
        this.placeMovers();
        this.renderHud();
        if (this.fxStart) this.fxStart();
    },

    finishRun() {
        if (this.phase !== 'run') return;
        this.phase = 'done';
        this.clearTargets();
        if (this.wormHandle && this.wormHandle.setTreadmill) this.wormHandle.setTreadmill(0);
        this.renderHud();
        if (this.fxFinish) this.fxFinish();

        // Мини-игра не начисляет сама: сообщает, сколько поцелуев собрано, а
        // выдавать ли их — решает конфиг наград через Backend (инвариант 2).
        // При сытом черве не выдаст ничего, но собирать там и нечего:
        // поцелуйных зон в таком выходе не появляется вовсе.
        GameEvents.emit('minigame:result', {
            sin: 'pride', mode: 'parade', outcome: 'win',
            meta: { kisses: this.kisses, hits: this.hits, misses: this.misses }
        });

        setTimeout(() => {
            if (this.phase !== 'done') return;
            if (!this.screenElement.classList.contains('active')) return;
            // Обратно в гримёрку — и декорации едут обратно тем же путём.
            this.setDecor('room', true);
            this.applyWormPose(true, true);
            setTimeout(() => this.enterWardrobe(), PRIDE_VIEW.CHANGE_MS);
        }, PRIDE_VIEW.END_HOLD_MS);
    },

    // ---------- ЗОНЫ ВНИМАНИЯ ----------
    // Тип зоны решается ПРИ ПОЯВЛЕНИИ, а не при тапе: поцелуй вспыхивает на
    // черве, вспышка — за ограждением, в толпе. Раньше это решалось по точке
    // тапа через elementFromPoint, и различие вырождалось: зона большая и
    // почти всегда цепляла силуэт краем.
    spawnTarget() {
        if (this.phase !== 'run') return;
        if (this.targets.length >= this.params.maxTargets) return;
        // Поцелуй возможен только при живом стрике: пока толпа не заведена,
        // на червя никто не прыгает, и мешок при этом НЕ трогаем — иначе
        // выпавшие впустую поцелуи съедали бы долю уже открытого периода.
        const kiss = this.kissesOpen() && this.nextIsKiss() && !!this.wormBox;
        const spot = kiss ? this.pickKissSpot() : this.pickFlashSpot();
        if (!spot) return;

        const r = this.params.radius;
        const g = this.svgNode('g');
        g.setAttribute('class', 'pr-zone' + (kiss ? ' pr-zone-k' : ''));
        g.setAttribute('transform', `translate(${spot.x.toFixed(1)},${spot.y.toFixed(1)})`);
        g.innerHTML = this.zoneArt(r, kiss);
        this.zonesEl.appendChild(g);

        this.tokenCounter++;
        this.targets.push({
            x: spot.x, y: spot.y, kiss, el: g,
            ring: g.querySelector('.pr-ring'),
            token: this.tokenCounter,
            bornAt: performance.now(),
            diesAt: performance.now() + this.params.lifeMs
        });
    },

    // ---------- ВИД ЗОНЫ ----------
    // Пятно света = ЗОНА ПОПАДАНИЯ, один в один и на всю жизнь зоны: чёткая
    // кромка стоит ровно на радиусе попадания. Таймер — дуга по этой же
    // кромке, она убывает; сама зона не меняется. Раньше таймером было
    // кольцо, стягивающееся к центру, и к концу жизни зона читалась
    // маленьким кружком — тапали в него, а не в пятно.
    //
    // Что это за зона — сказано значком в середине, а не только цветом:
    // вспышка — звезда в лучах, поцелуй — губы. Тёмный ореол снаружи —
    // чтобы белая зона читалась и на светлом (табличка, экран телефона).
    zoneArt(r, kiss) {
        const C = PALETTE.redCarpet, L = (2 * Math.PI * r).toFixed(1);
        const edge = kiss ? C.kiss[300] : C.flash[300];
        let icon;
        if (kiss) {
            icon = `<g class="pr-zone-icon">${PRIDE_UI.lips(0, 1, r * 0.046)}</g>`;
        } else {
            const star = (R, k) => {
                const q = (R * k).toFixed(1), Rf = R.toFixed(1);
                return `M0 ${-Rf} Q${q} ${-q} ${Rf} 0 Q${q} ${q} 0 ${Rf} Q${-q} ${q} ${-Rf} 0 Q${-q} ${-q} 0 ${-Rf} Z`;
            };
            icon = `<g class="pr-zone-icon">` +
                `<path d="${star(r * 0.5, 0.14)}" fill="${C.flash[300]}" stroke="${C.gold[500]}" stroke-width="${STROKE.detail}" stroke-linejoin="round"/>` +
                `<path d="${star(r * 0.26, 0.16)}" transform="rotate(45)" fill="${C.flash[300]}" stroke="${C.gold[500]}" stroke-width="${STROKE.hairline}"/>` +
                `<circle r="${(r * 0.09).toFixed(1)}" fill="${C.gold[300]}"/></g>`;
        }
        return `<circle r="${(r + 9).toFixed(1)}" fill="url(#pr-zone-shade)"/>` +
            `<circle r="${r}" fill="url(#${kiss ? 'pr-zone-kiss' : 'pr-zone-flash'})"/>` +
            `<circle r="${r}" fill="none" stroke="${edge}" stroke-width="${STROKE.structure}" opacity="0.5"/>` +
            `<circle class="pr-ring" r="${r}" fill="none" stroke="${edge}" stroke-width="4.5" stroke-linecap="round"` +
            ` stroke-dasharray="${L} ${L}" stroke-dashoffset="0" transform="rotate(-90)"/>` + icon;
    },

    // ---------- КОМУ ДОСТАЁТСЯ ЗОНА ----------
    // Мешок, а не бросок монетки на каждую зону: из `of` зон ровно столько-то
    // поцелуйных, порядок случайный, тянем без возврата. Разница не в
    // среднем, а в хвостах — монетка регулярно выдаёт выход, где поцелуев
    // почти не было, и виноватым себя чувствует игрок, хотя не виноват.
    //
    // Доля фиксированная. Раньше она зависела от ажиотажа, но теперь тем же
    // занят стрик, и занят жёстче: при нулевом стрике поцелуев нет вообще.
    nextIsKiss() {
        if (!this.bag || !this.bag.length) this.fillBag();
        return this.bag.pop();
    },

    // Открыт ли червь для поцелуев. Условий два, и второе важнее:
    //
    //   • живой стрик — хотя бы одна белая зона закрыта и с тех пор ничего
    //     не пропущено;
    //   • червь ГОЛОДЕН, то есть шкала гордыни опустилась до порога. Пока он
    //     сыт, целовать его никто не лезет: выход идёт, шкала закроется, но
    //     поцелуев в кадре не будет ни одного.
    //
    // Второе — то самое правило антифарма, и живёт оно ЗДЕСЬ, в спавне зон, а
    // не в начислении. Разница принципиальная: игрок видит пустую дорожку, а
    // не пустой кошелёк после честно собранных четырнадцати поцелуев.
    kissesOpen() {
        return this.params.pays && this.streak >= this.params.streak.needForKiss;
    },

    fillBag() {
        const b = this.params.kissBag;
        this.bag = Array.from({ length: b.of }, (_, i) => i < b.kisses);
        // Тасовка Фишера—Йетса: доля в мешке задана, а порядок нет — иначе
        // поцелуи шли бы строго через три вспышки и читались расписанием.
        for (let i = this.bag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = this.bag[i]; this.bag[i] = this.bag[j]; this.bag[j] = t;
        }
    },

    // Поцелуй — на черве. Точка берётся из измеренного габарита силуэта, с
    // тягой к середине тела: по краям коробки силуэта нет, там воздух.
    pickKissSpot() {
        const b = this.wormBox;
        for (let i = 0; i < PRIDE_VIEW.SPAWN_TRIES; i++) {
            const x = b.x + b.w * (0.5 + (Math.random() - 0.5) * 0.7);
            const y = b.y + b.h * (0.15 + Math.random() * 0.6);
            const spot = this.clampSpot(x, y);
            if (this.farEnough(spot)) return spot;
        }
        return this.clampSpot(b.x + b.w / 2, b.y + b.h * 0.4);
    },

    // Вспышка — за ограждением. Глубина случайна, но не дальше бордюра:
    // за ним дорога с машиной, людей там нет.
    pickFlashSpot() {
        const A = PRIDE_ART;
        const zMax = Math.max(A.Z_CROWD_MIN + 4, Math.min(PRIDE_VIEW.FLASH_MAX_Z, this.carpetEnd() - 1.5));
        for (let i = 0; i < PRIDE_VIEW.SPAWN_TRIES; i++) {
            const z = A.Z_CROWD_MIN + Math.random() * (zMax - A.Z_CROWD_MIN);
            const side = Math.random() < 0.5 ? -1 : 1;
            const x = A.CX + side * A.half(z) * A.LANE;
            const y = A.y(z) - A.CROWD_H * A.s(z) * (0.5 + Math.random() * 0.35);
            const spot = this.clampSpot(x, y);
            if (this.farEnough(spot)) return spot;
        }
        return null;
    },

    // Зона в кадре: половина зоны за краем экрана — это половина зоны, по
    // которой нельзя попасть. Край — НУТРО рамки, а не холста: фотоаппараты
    // заходят на сцену, и зона у края толпы вставала серединой под них —
    // пропущенная зона рвёт серию не по вине игрока (ревизия 11.12). Под
    // рамку может уйти только кромка зоны, кольцо-таймер всегда видно.
    clampSpot(x, y) {
        const r = this.params.radius, V = this.vis(), m = r * 0.6;
        return {
            x: Math.max(V.x0 + m, Math.min(V.x1 - m, x)),
            y: Math.max(Math.max(V.y0 + m, PRIDE_ART.HORIZON - r * 0.2),
                        Math.min(V.y1 - m, y))
        };
    },

    farEnough(spot) {
        const gap = this.params.radius * PRIDE_VIEW.ZONE_GAP;
        return !this.targets.some(t => Math.hypot(t.x - spot.x, t.y - spot.y) < gap);
    },

    tickTargets(now) {
        const r = this.params.radius;
        // Идём по КОПИИ, и каждую зону перед касанием проверяем на живость.
        // Погасшая зона рвёт стрик, а разрыв гасит ВЕСЬ экран — то есть
        // выносит тот самый массив, по которому идёт цикл. По живому массиву
        // это падало бы на первом же разрыве, и падало бы через кадр после
        // правки, а не в ней самой.
        for (const t of this.targets.slice()) {
            if (this.targets.indexOf(t) < 0) continue;
            const left = (t.diesAt - now) / this.params.lifeMs;
            if (left <= 0) {
                this.removeTarget(t);
                if (this.fxFizzle) this.fxFizzle(t.x, t.y, t.kiss);
                this.registerMiss();
                continue;
            }
            // Дуга-таймер ведётся кадром, а не css-переходом: переход
            // пришлось бы каждый раз перезапускать через принудительный
            // рефлоу, а тут и так есть кадровый цикл.
            t.ring.setAttribute('stroke-dashoffset', (2 * Math.PI * r * (1 - left)).toFixed(1));
            // Последняя треть — дуга краснеет: «сейчас погаснет».
            if (left < 0.33 && !t.late) { t.late = true; t.ring.setAttribute('stroke', PALETTE.redCarpet.miss[300]); }
        }
    },

    removeTarget(target) {
        if (target.el) target.el.remove();
        const i = this.targets.indexOf(target);
        if (i >= 0) this.targets.splice(i, 1);
    },

    clearTargets() {
        while (this.targets.length) this.removeTarget(this.targets[0]);
        if (this.zonesEl) this.zonesEl.innerHTML = '';
    },

    // ---------- ВВОД ----------
    // Один обработчик на весь экран, разведённый по фазам. Всё, что открыто
    // поверх костюмерной, съедает ввод целиком: тап мимо карточки закрывает
    // её, а не улетает в костюмерную под ней.
    onDown(e) {
        e.preventDefault();
        const hit = (sel) => (e.target.closest ? e.target.closest(sel) : null);

        // Список гнезда стоит ПЕРЕД окном покупок: он открывается тапом по
        // ячейке, окно при этом закрыто, и оба состояния одновременно
        // невозможны.
        if (this.openSlot) {
            const pick = hit('.pr-slot-item');
            if (pick) { this.buzz(); this.pickSlotItem(pick.dataset.slotItem); return; }
            // Тап по другой ячейке — её список; по той же или мимо — закрыть.
            const slot = hit('.pr-slot');
            if (slot && slot.dataset.slot !== this.openSlot) { this.buzz(); this.tapSlot(slot.dataset.slot); return; }
            this.openSlot = null;
            this.renderUI();
            this.renderStore();
            return;
        }

        // Окно покупок съедает ввод целиком: под ним гримёрка, и тап мимо
        // кнопки не должен улетать в неё.
        if (this.storeOpen) {
            if (hit('.pr-store-close')) { this.buzz(); this.closeStore(); return; }
            const tab = hit('.pr-tab');
            if (tab) { this.buzz(); this.storeTab = tab.dataset.tab === 'boost' ? 'boost' : 'wear'; this.trySel = null; this.renderStore(); return; }
            const cat = hit('.pr-hanger');
            if (cat) { this.buzz(); this.storeTab = cat.dataset.cat; this.wearCat = cat.dataset.cat; this.trySel = null; this.renderStore(); return; }
            const item = hit('.pr-item');
            if (item) { this.buzz(); this.tryOn(item.dataset.item); return; }
            if (hit('.pr-buy-wear')) { this.buySelected(); return; }
            const boost = hit('.pr-boost');
            if (boost) { this.buyBoost(boost.dataset.boost); return; }
            return;
        }

        if (this.phase === 'wardrobe') {
            const slot = hit('.pr-slot');
            if (slot) { this.buzz(); this.tapSlot(slot.dataset.slot); return; }
            if (hit('#pr-start-btn')) { this.buzz('medium'); this.startShow(); return; }
            // Червь, зеркало, шкаф — одна зона: окно покупок.
            if (hit('.pr-open-store')) { this.buzz(); this.openStore(); return; }
            return;
        }
        if (this.phase !== 'run') return;

        const p = this.fromScreen(e.clientX, e.clientY);
        // Тап засчитывается той зоне, которой осталось жить меньше всех: если
        // две наложились краями, справедливее закрыть ту, что вот-вот
        // погаснет, — вторую игрок ещё успеет добрать.
        let pick = null;
        for (const t of this.targets) {
            if (Math.hypot(p.x - t.x, p.y - t.y) > this.params.radius) continue;
            if (!pick || t.diesAt < pick.diesAt) pick = t;
        }
        if (pick) this.resolveTarget(pick, p);
        else this.registerMissclick(p);  // барабанить пальцем по полю невыгодно
    },

    resolveTarget(target, p) {
        this.removeTarget(target);
        this.hits++;
        if (target.kiss) {
            // Поцелуй ПЛАТИТ, но стрик не растит: он его только удерживает
            // (это не промах). Иначе деньги дорожали бы сами от себя, и
            // вспышки, ради которых всё затевалось, стали бы не нужны.
            const mult = this.multiplier();
            this.kisses += mult;
            this.kissFx(target.x, target.y, mult);
        } else {
            // Белая зона — единственное, что растит стрик. Она же открывает
            // червя для поцелуев, если стрик был нулевым.
            this.streak += this.params.streak.perHit;
            this.flashFx(target.x, target.y);
        }
        this.renderHud();
    },

    // Зона погасла сама — СЕРИЯ РВЁТСЯ. Раньше это было мягче (ажиотаж просто
    // проседал), потому что зон бывает больше, чем успевает палец, и рвать за
    // это значит наказывать за купленную прокачку. Теперь тормоз держит не
    // мягкость наказания, а spawnFloor: интервал не опускается ниже того, что
    // палец физически закрывает, — а всё, что игрок увидел и не тронул, он
    // пропустил сам.
    registerMiss() {
        this.misses++;
        if (this.params.streak.breakOnMiss) this.breakStreak();
        this.renderHud();
    },

    // Тап в пустоту — тоже разрыв. Дробь по экрану обязана стоить дорого:
    // иначе выгодно молотить пальцем вслепую, а зоны большие и слепая дробь
    // закрывала бы их сама.
    registerMissclick(p) {
        this.misses++;
        if (p && this.fxMiss) this.fxMiss(p.x, p.y);
        if (this.params.streak.breakOnMissclick) this.breakStreak();
        this.renderHud();
    },

    // ---------- РАЗРЫВ ----------
    // Стрик в ноль, и ЭКРАН ОЧИЩАЕТСЯ ЦЕЛИКОМ: гаснут все висящие зоны, и
    // розовые, и белые.
    //
    // Белые сначала оставляли жить, и это была дыра, а не мягкость. Игрок
    // тыкал в пустоту при живой белой зоне, тут же добивал её — и стрик
    // возвращался к единице, а с ним и доступ к поцелуям. Мисклик не стоил
    // ничего: наказание отменялось той самой зоной, которая висела в момент
    // наказания. Разрыв обязан быть разрывом — после него набирать серию
    // приходится с зон, которые ЕЩЁ НЕ ПОЯВИЛИСЬ.
    //
    // Гасим ТИХО, минуя registerMiss: рекурсия из разрывов внутри разрыва —
    // это не наказание, а поломка.
    breakStreak() {
        if (this.streak > 0) this.flashReset();
        this.streak = 0;
        if (this.fxFizzle) this.targets.forEach(t => this.fxFizzle(t.x, t.y, t.kiss));
        this.clearTargets();
    },

    // Сорванный множитель показывается тем же местом, где он рос: цифра
    // краснеет и дёргается. Без этого разрыв — самое обидное событие игры,
    // случившееся молча.
    flashReset() {
        const el = this.hudEl && this.hudEl.querySelector('.pr-mult');
        if (!el) return;
        el.classList.remove('pr-mult-drop');
        void el.getBBox();
        el.classList.add('pr-mult-drop');
    },

    // Множитель = длина стрика, потолок задаёт машина. При нулевом стрике
    // поцелуйных зон на экране нет, так что платить этой единицей нечему —
    // она нужна только показу.
    multiplier() {
        return Math.min(this.params.multCap, Math.max(1, this.streak));
    },

    // ---------- ФОНОВЫЕ ВСПЫШКИ ----------
    // Толпа щёлкает сама по себе, и тем чаще, чем выше ажиотаж. Это не зоны:
    // по ним не тапают, они ничего не дают. Это показ ажиотажа без единой
    // цифры — накал света (план, раздел 5).
    tickAmbient(dt) {
        this.ambientAcc += dt * 1000 * (1 + this.streak * 0.35);
        if (this.ambientAcc < PRIDE_VIEW.AMBIENT_MS) return;
        this.ambientAcc = 0;
        // Щёлкает конкретный фотограф в конкретной грозди и едет вместе с ней
        // (pride-run-lit.js): вспышка из пустого места читалась бликом экрана.
        this.ambientFlash(this.streak >= 3 && Math.random() < 0.3);
    },

    // Отдача на попадание — холст эффектов (pride-fx.js). Цифра рядом с
    // губами — весь рассказ о множителе: сколько дал ЭТОТ поцелуй.
    kissFx(x, y, mult) { if (this.fxKissHit) this.fxKissHit(x, y, mult); },
    flashFx(x, y) { if (this.fxFlashHit) this.fxFlashHit(x, y); },

    // ---------- СЧЁТ ----------
    // Две величины и ни одного слова: сколько поцелуев собрано и во сколько
    // раз дороже следующий. Множитель разгорается вместе с ажиотажем — это
    // тот же «накал света», только цифрой.
    renderHud() {
        if (!this.hudEl) return;
        const C = PALETTE.redCarpet;
        // ---------- КОШЕЛЁК И ПРИБАВКА — ДВА РАЗНЫХ ЧИСЛА ----------
        // Пока показывали одно, выход читался как ОБНУЛЕНИЕ кошелька: игрок
        // заканчивал выход с «💋 34», начинал следующий — и видел «💋 0».
        // Копилось при этом всё честно, врал именно показ.
        //
        // Теперь слева всегда КОШЕЛЁК (он не уменьшается никогда), а рядом со
        // знаком «плюс» — сколько добавит этот выход. В конце прибавка
        // складывается в кошелёк на глазах: число слева подскакивает ровно на
        // то, что стоит справа от плюса.
        const wallet = GameState.currency('pride_kiss');
        // Строка счёта — от ВИДИМОГО верха, а не от верха холста: иначе на
        // телефоне, где холст обрезан, цифры уезжают под край окна.
        // От видимого НУТРА рамки, а не от края холста: фотоаппараты рамки
        // заходят на сцену, и множитель справа уезжал под них целиком —
        // главная цифра выхода, которую игрок теряет за одну ошибку
        // (ревизия 11.12).
        const V = this.vis(), x = V.x0 + 6;
        // В гримёрке кошелёк — латунная плашка той же комнаты, что ячейки и
        // табличка выхода; на дорожке — она же, с биркой прибавки.
        // На переезде и отсчёте кошелька нет вовсе: плашка гримёрки висела
        // над уезжающими декорациями, а счёт дорожки ещё не к месту.
        if (this.phase === 'change' || this.phase === 'count') { this.hudEl.innerHTML = ''; return; }
        if (this.phase !== 'run' && this.phase !== 'done') {
            this.ensureDefs();
            const L = this.roomLayout();
            this.hudEl.innerHTML = this.storeOpen ? '' : PRIDE_UI.purse(L.purse.x, L.purse.y, wallet);
            return;
        }
        // На дорожке — те же латунные плашки, что в гримёрке: кошелёк слева,
        // прибавка выхода — бирка рядом, множитель — справа. Одна семья
        // вещей на оба экрана; голые цифры поверх толпы терялись.
        this.ensureDefs();
        const D = PALETTE.dressing, top = V.y0 + 8;
        const pw = 58 + String(wallet).length * 11;
        let out = PRIDE_UI.purse(x - 2, top, wallet, pw);
        // На финише показываем НАЧИСЛЕННОЕ, пока оно не пришло — собранное.
        const done = this.phase === 'done' && this.awardedKisses != null;
        const gain = done ? this.awardedKisses : this.kisses;
        // Урезания больше нет: начисленное либо равно собранному, либо выхода
        // просто не оплатили (сытый червь), и тогда собирать было нечего —
        // поцелуйных зон в таком выходе не появлялось. При неоплаченном выходе
        // прибавку не показываем вовсе: вместо неё говорит полоска голода.
        if (this.params.pays) {
            const gx = x - 2 + pw + 6, gw = 26 + String(gain).length * 11;
            out += `<g transform="translate(${gx},${top + 5})">
                <rect x="0" y="0" width="${gw}" height="24" rx="12" fill="${C.night[900]}" opacity="0.82"
                      stroke="${D.brass[500]}" stroke-width="${STROKE.detail}"/>
                <text x="${gw / 2}" y="17" text-anchor="middle" font-size="16" font-weight="800"
                      fill="${gain > 0 ? D.bulb.body : D.ivory[700]}" style="font-variant-numeric:tabular-nums">+${gain}</text></g>`;
        }
        out += this.multBadge(V.x1 - 2, top);
        if (this.phase === 'done' && this.params.pays) out += this.resultPlate(gain);
        this.hudEl.innerHTML = out;
    },

    // Итог выхода — посреди экрана, пока кадр стоит на финише: сколько
    // поцелуев принёс этот выход. Цифра и губы, ни одного слова.
    resultPlate(gain) {
        const D = PALETTE.dressing, V = this.vis();
        const cx = PRIDE_ART.CX, cy = V.y0 + (V.y1 - V.y0) * 0.3;
        const w = 120 + String(gain).length * 22, h = 72;
        return `<g class="pr-result" transform="translate(${cx},${cy.toFixed(0)})"><g class="pr-result-in">
            <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="url(#pru-pad)"
                  stroke="url(#pru-brass)" stroke-width="3"/>
            <rect x="${-w / 2 + 6}" y="${-h / 2 + 6}" width="${w - 12}" height="${h - 12}" rx="${h / 2 - 6}" fill="none"
                  stroke="${D.brass[500]}" stroke-width="${STROKE.hairline}" opacity="0.7"/>
            ${PRIDE_UI.lips(-w / 2 + 40, 0, 1.9)}
            <text x="${-w / 2 + 70}" y="14" font-size="40" font-weight="900" fill="url(#pru-count)"
                  stroke="${D.brass[900]}" stroke-width="3" paint-order="stroke"
                  style="font-variant-numeric:tabular-nums">+${gain}</text></g></g>`;
    },

    // ---------- МНОЖИТЕЛЬ НА ЭКРАНЕ ----------
    // Он теперь главное, что игрок теряет за одну ошибку, — значит должен
    // быть виден всё время и крупно, а не тускнеть в углу. Три вещи в одном
    // месте:
    //   • сама цифра — во сколько раз дороже следующий поцелуй;
    //   • лампочки под плашкой — насколько стрик подобрался к потолку машины;
    //   • размер — то же самое ростом, чтобы разрыв было видно боковым зрением.
    //
    // ПОГАШЕННЫЙ ВИД ПРИ НУЛЕВОМ СТРИКЕ — не украшение, а показ правила: пока
    // цифра серая, червя не целуют, и единственный способ это изменить —
    // закрыть белую зону. Ни одного слова на это не потрачено (инвариант 9).
    //
    // Упёрлись в потолок машины — горят все лампочки и плашка в ореоле:
    // видно, что упёрся не в игру, а в непокупленное.
    multBadge(x1, top) {
        const C = PALETTE.redCarpet, D = PALETTE.dressing;
        const live = this.kissesOpen();
        const mult = this.multiplier();
        const cap = this.params.multCap;
        const capped = live && mult >= cap;
        const lit = live ? Math.min(cap, this.streak) : 0;
        const size = 20 + (live ? Math.min(1, this.streak / cap) * 8 : 0);
        const face = !live ? D.ivory[700] : (capped ? C.gold[300] : D.ivory[300]);
        const w = Math.max(72, cap * 12 + 20), h = 34, x = x1 - w;
        // Лампочки под плашкой — по одной на ступень потолка: сколько горит,
        // столько серии набрано; все горят — упёрся в потолок машины.
        let bulbs = '';
        const step = Math.min(12, (w - 16) / Math.max(1, cap - 1));
        const bx0 = w / 2 - step * (cap - 1) / 2;
        for (let i = 0; i < cap; i++) bulbs += PRIDE_UI.bulb(bx0 + i * step, h + 9, 3.6, i < lit);
        return `<g class="pr-mult" transform="translate(${x.toFixed(0)},${top.toFixed(0)})" opacity="${live ? 1 : 0.62}">
            ${capped ? `<rect x="-5" y="-5" width="${w + 10}" height="${h + 10}" rx="${h / 2 + 5}" fill="url(#pru-halo)"/>` : ''}
            <rect x="0" y="0" width="${w}" height="${h}" rx="${h / 2}" fill="url(#pru-pad)"
                  stroke="${capped ? D.bulb.glow : 'url(#pru-brass)'}" stroke-width="${capped ? 2.6 : 2}"/>
            <text x="${w / 2}" y="${h / 2 + size * 0.36}" text-anchor="middle" font-size="${size.toFixed(0)}"
                  font-weight="900" fill="${face}" style="font-variant-numeric:tabular-nums">×${mult}</text>
            ${bulbs}
        </g>`;
    },
});
