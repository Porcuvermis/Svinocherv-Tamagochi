// ================= ТЩЕСЛАВИЕ: ЭФФЕКТЫ ДОРОЖКИ =================
// Отдача на каждое событие выхода: попал во вспышку, поймал поцелуй, ткнул
// мимо, сорвал серию, старт, финиш. Продолжение PrideMinigame (pride.js).
//
// ---------- ПОЧЕМУ ХОЛСТ, А НЕ SVG ----------
// Раньше каждый эффект был узлом svg с css-анимацией: кружок, эмодзи губ,
// цифра. Эффект из десятка искр так стоил бы десяток узлов и десяток
// анимаций на композиторе — и всё это в верхнем svg, который ловит ввод.
// Холст эффектов один, лежит между червём и верхним svg (#pr-fx-host),
// рисуется только пока жива хоть одна частица, и вписан тем же правилом, что
// сцена (fitRoomLit): координаты — единицы сцены.
//
// ---------- ЧТО ЧЕМ ГОВОРИТ (без слов, инвариант 9) ----------
//   вспышка  — белый ореол, звезда в лучах, искры и лёгкий белый кадр;
//   поцелуй  — губы-печать с отскоком, сердечки вверх, «+N» поцелуев;
//   мимо     — серый пшик на месте тапа и красная кайма по краю экрана;
//   разрыв   — каждая висевшая зона гаснет пшиком (её не закрыли — её сорвали);
//   старт    — толпа разом щёлкает;
//   финиш    — конфетти и град вспышек.
Object.assign(PrideMinigame, {
    fx: [],
    _fxDirty: false,
    FX_MAX: 420,             // предел частиц: дальше новые не заводятся

    fxDom() {
        if (this._fxCv) return this._fxCv;
        const host = document.getElementById('pr-fx-host');
        if (!host) return null;
        const cv = document.createElement('canvas');
        cv.className = 'pr-fx-canvas';
        host.appendChild(cv);
        this._fxCv = cv;
        return cv;
    },

    // Холст эффектов — не больше полутора точек на единицу: искры и ореолы
    // мягкие, резкость сверх этого не видна, а площадь холста, который
    // чистится каждый кадр, — видна в замере.
    fxSize() {
        const cv = this.fxDom();
        if (!cv) return null;
        const sc = Math.min(1.5, this.runScale ? this.runScale() : 1.5);
        const W = Math.round(PRIDE_ART.W * sc), H = Math.round(PRIDE_ART.H * sc);
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        this._fxSc = sc;
        return cv;
    },

    fxSprites() {
        if (this._fxS) return this._fxS;
        const C = PALETTE.redCarpet;
        const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
        // Кайма промаха: красное по краю экрана, середина чистая — палец и
        // червь не закрашиваются.
        const vig = document.createElement('canvas');
        vig.width = 96; vig.height = 208;
        const g = vig.getContext('2d');
        const gr = g.createRadialGradient(48, 104, 30, 48, 104, 118);
        gr.addColorStop(0, rgba(C.miss[500], 0));
        gr.addColorStop(0.55, rgba(C.miss[500], 0.08));
        gr.addColorStop(1, rgba(C.miss[500], 0.75));
        g.fillStyle = gr; g.fillRect(0, 0, 96, 208);
        const P = (d) => (typeof Path2D !== 'undefined' ? new Path2D(d) : null);
        this._fxS = {
            vig,
            lips: P('M-11 0 Q-6 -8 0 -3.6 Q6 -8 11 0 Q6 8.5 0 8.5 Q-6 8.5 -11 0 Z'),
            lipsLine: P('M-10 0.2 Q0 3 10 0.2'),
            heart: P('M0 5 C-7 0 -7 -6 -3.4 -6 C-1.6 -6 0 -4.8 0 -3.6 C0 -4.8 1.6 -6 3.4 -6 C7 -6 7 0 0 5 Z'),
            star: P('M0 -1 Q0.13 -0.13 1 0 Q0.13 0.13 0 1 Q-0.13 0.13 -1 0 Q-0.13 -0.13 0 -1 Z')
        };
        return this._fxS;
    },

    fxAdd(p) {
        if (this.fx.length >= this.FX_MAX) return;
        // Пустой холст спрятан: прозрачный слой во весь экран композитор
        // всё равно смешивает каждый кадр.
        const cv = this.fxDom();
        if (cv && cv.style.display) cv.style.display = '';
        p.t0 = performance.now() + (p.delay || 0);
        this.fx.push(p);
    },

    fxClear() {
        this.fx = [];
        this._fxDirty = true;
        this.fxStep(performance.now());
    },

    // ---------- СОБЫТИЯ ----------
    fxFlashHit(x, y) {
        const C = PALETTE.redCarpet, r = this.params ? this.params.radius : 50;
        this.fxAdd({ k: 'halo', x, y, r0: r * 0.6, r1: r * 2.4, life: 380 });
        this.fxAdd({ k: 'star', x, y, size: r * 1.5, rot: Math.random() * 0.6, vr: 2.4, life: 340, color: C.flash[300] });
        this.fxAdd({ k: 'ring', x, y, r0: r * 0.8, r1: r * 1.7, w: 3, life: 300, color: C.flash[500], add: true });
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4, v = 140 + Math.random() * 160;
            this.fxAdd({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 120, size: 2 + Math.random() * 2.2,
                         life: 320 + Math.random() * 200, color: i % 3 ? C.flash[300] : C.gold[300] });
        }
        // Лёгкий белый кадр: щёлкнули именно тебя. Сильнее — и на высоком
        // ажиотаже экран мигал бы стробоскопом.
        this.fxAdd({ k: 'screen', a: 0.13, life: 140, color: C.flash[300] });
    },

    fxKissHit(x, y, gain) {
        const C = PALETTE.redCarpet, r = this.params ? this.params.radius : 50;
        this.fxAdd({ k: 'ring', x, y, r0: r * 0.5, r1: r * 1.5, w: 4, life: 340, color: C.kiss[300], add: true });
        this.fxAdd({ k: 'lips', x, y, size: r * 0.06, life: 620 });
        for (let i = 0; i < 6; i++) {
            const a = -Math.PI / 2 + (i - 2.5) * 0.42 + (Math.random() - 0.5) * 0.3, v = 70 + Math.random() * 70;
            this.fxAdd({ k: 'heart', x: x + Math.cos(a) * r * 0.3, y: y + Math.sin(a) * r * 0.3,
                         vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, size: 1.1 + Math.random() * 0.9,
                         wob: Math.random() * 6, life: 700 + Math.random() * 300,
                         color: i % 2 ? C.kiss[300] : C.kiss[500], delay: i * 25 });
        }
        // Сколько дал ЭТОТ поцелуй — цифра (множитель уже в ней).
        this.fxAdd({ k: 'num', x: x + r * 0.55, y: y - r * 0.45, vy: -46, text: '+' + gain, size: 22 + Math.min(4, gain) * 2,
                     life: 760, color: C.kiss[300] });
    },

    fxMiss(x, y) {
        const C = PALETTE.redCarpet;
        for (let i = 0; i < 5; i++) {
            const a = Math.random() * Math.PI * 2;
            this.fxAdd({ k: 'puff', x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6, vx: Math.cos(a) * 24, vy: Math.sin(a) * 24 - 10,
                         r0: 5, r1: 14 + Math.random() * 6, life: 360, color: C.night[500] });
        }
        this.fxAdd({ k: 'cross', x, y, size: 11, life: 300, color: C.miss[300] });
        this.fxAdd({ k: 'vig', life: 420, a: 0.9 });
    },

    // Зона сорвана (разрыв) или погасла сама — пшик на её месте.
    fxFizzle(x, y, kiss) {
        const C = PALETTE.redCarpet, r = this.params ? this.params.radius : 50;
        this.fxAdd({ k: 'ring', x, y, r0: r, r1: r * 0.4, w: 2.5, life: 260, color: kiss ? C.kiss[500] : C.glow[300] });
        for (let i = 0; i < 4; i++) {
            const a = Math.random() * Math.PI * 2;
            this.fxAdd({ k: 'puff', x: x + Math.cos(a) * r * 0.4, y: y + Math.sin(a) * r * 0.4, vx: Math.cos(a) * 18, vy: -16,
                         r0: 6, r1: 16, life: 380, color: C.night[500] });
        }
    },

    fxStart() {
        for (let i = 0; i < 8; i++) setTimeout(() => { if (this.phase === 'run') this.ambientFlash(true); }, i * 70);
        this.fxAdd({ k: 'screen', a: 0.22, life: 200, color: PALETTE.redCarpet.flash[300] });
    },

    fxFinish() {
        const C = PALETTE.redCarpet, D = PALETTE.dressing, V = this.vis ? this.vis() : { x0: 0, x1: 390, y0: 0 };
        const cols = [C.gold[300], C.gold[500], D.ivory[300], C.kiss[300], C.kiss[500], C.flash[500]];
        for (let i = 0; i < 90; i++) {
            this.fxAdd({ k: 'confetti', x: V.x0 + Math.random() * (V.x1 - V.x0), y: V.y0 - 20 - Math.random() * 120,
                         vx: (Math.random() - 0.5) * 50, vy: 90 + Math.random() * 110, w: 6 + Math.random() * 5, h: 3 + Math.random() * 3,
                         rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, wob: Math.random() * 6,
                         life: 2200 + Math.random() * 600, color: cols[i % cols.length], delay: Math.random() * 500 });
        }
        for (let i = 0; i < 12; i++) setTimeout(() => this.ambientFlash(true), 80 + i * 110);
    },

    // ---------- КАДР ----------
    fxStep(now) {
        if (!this.fx.length && !this._fxDirty) return;
        const cv = this.fxSize();
        if (!cv) return;
        const g = cv.getContext('2d'), sc = this._fxSc, S = this.fxSprites();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, cv.width, cv.height);
        g.setTransform(sc, 0, 0, sc, 0, 0);
        this._fxDirty = this.fx.length > 0;
        const F = (typeof PrideFlash !== 'undefined') ? PrideFlash.bake() : null;
        const keep = [];
        for (const p of this.fx) {
            const age = now - p.t0;
            if (age < 0) { keep.push(p); continue; }
            const t = age / p.life;
            if (t >= 1) continue;
            keep.push(p);
            const sec = age / 1000;
            g.save();
            switch (p.k) {
                case 'halo': {
                    if (!F) break;
                    const r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - t, 3));
                    g.globalCompositeOperation = 'lighter';
                    g.globalAlpha = Math.pow(1 - t, 1.6);
                    g.drawImage(F.halo, p.x - r, p.y - r, r * 2, r * 2);
                    const c = r * 0.22;
                    g.drawImage(F.core, p.x - c, p.y - c, c * 2, c * 2);
                    break;
                }
                case 'star': {
                    if (!S.star) break;
                    const s = p.size * (t < 0.2 ? 0.4 + t * 3 : 1 - (t - 0.2) * 0.6);
                    g.globalCompositeOperation = 'lighter';
                    g.globalAlpha = 1 - t * t;
                    g.translate(p.x, p.y); g.rotate(p.rot + p.vr * sec); g.scale(s, s);
                    g.fillStyle = p.color; g.fill(S.star);
                    g.rotate(Math.PI / 4); g.scale(0.55, 0.55); g.fill(S.star);
                    break;
                }
                case 'ring': {
                    const r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - t, 2));
                    if (p.add) g.globalCompositeOperation = 'lighter';
                    g.globalAlpha = 1 - t;
                    g.strokeStyle = p.color; g.lineWidth = p.w * (1 - t * 0.6);
                    g.beginPath(); g.arc(p.x, p.y, Math.max(0.5, r), 0, Math.PI * 2); g.stroke();
                    break;
                }
                case 'spark': {
                    const x = p.x + p.vx * sec * (1 - t * 0.5), y = p.y + p.vy * sec * (1 - t * 0.5) + p.g * sec * sec;
                    g.globalCompositeOperation = 'lighter';
                    g.globalAlpha = 1 - t;
                    g.fillStyle = p.color;
                    g.beginPath(); g.arc(x, y, p.size * (1 - t * 0.5), 0, Math.PI * 2); g.fill();
                    break;
                }
                case 'lips': {
                    if (!S.lips) break;
                    // Печать: влетает крупнее, отскакивает и встаёт, потом тает.
                    const pop = t < 0.15 ? 1.6 - t / 0.15 * 0.75 : (t < 0.3 ? 0.85 + (t - 0.15) / 0.15 * 0.2 : 1.05 - (t - 0.3) * 0.1);
                    const C = PALETTE.redCarpet;
                    g.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
                    g.translate(p.x, p.y - t * 14); g.scale(p.size * pop, p.size * pop);
                    g.fillStyle = C.kiss[500]; g.fill(S.lips);
                    g.lineWidth = 1.2; g.strokeStyle = C.kiss[700]; g.stroke(S.lips);
                    g.lineWidth = 1; g.stroke(S.lipsLine);
                    break;
                }
                case 'heart': {
                    if (!S.heart) break;
                    const x = p.x + p.vx * sec + Math.sin(sec * 8 + p.wob) * 4, y = p.y + p.vy * sec;
                    g.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
                    g.translate(x, y); g.scale(p.size, p.size);
                    g.fillStyle = p.color; g.fill(S.heart);
                    break;
                }
                case 'num': {
                    const y = p.y + p.vy * sec * (1 - t * 0.4);
                    const s = t < 0.12 ? 0.6 + t / 0.12 * 0.5 : (t < 0.24 ? 1.1 - (t - 0.12) / 0.12 * 0.1 : 1);
                    g.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
                    g.translate(p.x, y); g.scale(s, s);
                    g.font = `800 ${p.size}px system-ui, -apple-system, sans-serif`;
                    g.textAlign = 'center'; g.textBaseline = 'middle';
                    g.lineWidth = 4; g.strokeStyle = PALETTE.ink; g.lineJoin = 'round';
                    g.strokeText(p.text, 0, 0);
                    g.fillStyle = p.color; g.fillText(p.text, 0, 0);
                    break;
                }
                case 'puff': {
                    const r = p.r0 + (p.r1 - p.r0) * t;
                    g.globalAlpha = 0.55 * (1 - t);
                    g.fillStyle = p.color;
                    g.beginPath(); g.arc(p.x + p.vx * sec, p.y + p.vy * sec, r, 0, Math.PI * 2); g.fill();
                    break;
                }
                case 'cross': {
                    const s = p.size * (t < 0.2 ? 0.6 + t * 2 : 1);
                    g.globalAlpha = 1 - t;
                    g.strokeStyle = p.color; g.lineWidth = 3.2; g.lineCap = 'round';
                    g.beginPath();
                    g.moveTo(p.x - s, p.y - s); g.lineTo(p.x + s, p.y + s);
                    g.moveTo(p.x + s, p.y - s); g.lineTo(p.x - s, p.y + s);
                    g.stroke();
                    break;
                }
                case 'screen': {
                    g.globalAlpha = p.a * (1 - t);
                    g.fillStyle = p.color;
                    g.fillRect(0, 0, PRIDE_ART.W, PRIDE_ART.H);
                    break;
                }
                case 'vig': {
                    g.globalAlpha = p.a * (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85);
                    g.drawImage(S.vig, 0, 0, PRIDE_ART.W, PRIDE_ART.H);
                    break;
                }
                case 'confetti': {
                    const x = p.x + p.vx * sec + Math.sin(sec * 4 + p.wob) * 14, y = p.y + p.vy * sec;
                    g.globalAlpha = t < 0.8 ? 1 : 1 - (t - 0.8) / 0.2;
                    g.translate(x, y); g.rotate(p.rot + p.vr * sec);
                    // Кувырок: ширина «моргает» — бумажка поворачивается ребром.
                    g.scale(Math.cos(sec * 7 + p.wob), 1);
                    g.fillStyle = p.color;
                    g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                    break;
                }
            }
            g.restore();
        }
        this.fx = keep;
        if (!keep.length) {
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, cv.width, cv.height);
            cv.style.display = 'none';
            this._fxDirty = false;
        }
    }
});
