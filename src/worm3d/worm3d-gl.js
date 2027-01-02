// ================= 3D-ЧЕРВЬ: КАДР =================
// Голый WebGL2, без three.js: библиотека весит 600 КБ и в игре грузится
// только ради зависти, а персонажу нужны две матрицы и шесть программ.
//
// ---------- ПОРЯДОК СЛОЁВ ----------
//   1. НУТРО — в отдельную картинку: кости, органы, мышцы, со своей тушью.
//   2. ТОЛСТЫЙ КОНТУР — оболочки всех частей, загнанные на самую дальнюю
//      глубину: остаётся только кайма вокруг фигуры целиком.
//   3. КОЖА. Там, где она тонкая, подмешивает картинку нутра.
//   4. ТОНКИЙ КОНТУР — те же оболочки на своей глубине: линии внутри фигуры
//      (подбородок поверх шеи, ухо поверх головы).
//   5. МАЗКИ — рот, брови, щетина.
// Нутро отдельной картинкой, а не прозрачностью: прозрачное тело просвечивало
// бы и собственным контуром, и задней стенкой, и порядок частей пришлось бы
// сортировать на каждом ракурсе.

const Worm3D = (() => {
    const G = Worm3DGeo, V = G.V, L = Worm3DGLSL;
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
    const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

    // ---------- МАТРИЦЫ (по столбцам) ----------
    const M4 = {
        mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
        t: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
        s: k => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1],
        rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
        ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
        rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
        persp(fov, asp, n, f) { const k = 1 / Math.tan(fov / 2); return [k / asp, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
        pt: (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]),
        dir: (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2])
    };
    const chain = (...m) => m.reduce((a, b) => M4.mul(a, b));
    const ID = M4.s(1);
    const rigidInv = m => { const t = [0, 1, 2].map(i => -(m[i * 4] * m[12] + m[i * 4 + 1] * m[13] + m[i * 4 + 2] * m[14])); return [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, ...t, 1]; };

    // ---------- СТИЛИ ----------
    // Один шейдер, разные числа. th/st/ht/mix — те же вектора, что в FS.
    const STYLES = {
        draw: {    // рисунок: чистые пятна, живая линия — основной вид
            th: [0.10, -0.46, 0.82, 0], st: [0.62, 0.36, 0.36, 0.30], ht: [0.15, 0.085, 0, 0.55], mix: [0, 0.16, 1, 0],
            ink: [0.050, 0.34, 0.20], inner: 0.55, paint: 0.16, see: 0.92, wob: 0.5
        },
        game: {    // как в игре сейчас: мягкие переходы, ровный толстый контур
            th: [0.10, -0.46, 0.82, 0], st: [0.5, 0.3, 0.3, 0.3], ht: [0, 0.085, 0, 0.55], mix: [0.85, 0.05, 1, 0],
            ink: [0.056, 0.06, 0.04], inner: 0.62, paint: 0.10, see: 0.85, wob: 0.1
        },
        comic: {   // комикс: грубая расчёска теней, жирное перо
            th: [0.18, -0.30, 0.78, 0], st: [0.85, 0.55, 0.50, 0.55], ht: [0.55, 0.105, 0, 0.75], mix: [0, 0.10, 1, 0],
            ink: [0.064, 0.60, 0.26], inner: 0.62, paint: 0.06, see: 0.95, wob: 0.7
        },
        ink: {     // гравюра: тень положена тушью поверх светлой краски
            th: [0.34, -0.22, 0.80, 0], st: [0.22, 0.22, 0.25, 0.1], ht: [0.10, 0.072, 0.92, 1.1], mix: [0, 0.12, 0.6, 0],
            ink: [0.048, 0.45, 0.30], inner: 0.6, paint: 0.10, see: 0.90, wob: 0.8
        },
        plain: {   // обычное 3D — для сравнения: та же модель без приёмов
            th: [0.10, -0.46, 0.82, 0], st: [0, 0, 0, 0], ht: [0, 0.085, 0, 0], mix: [1, 0, 0, 1],
            ink: [0, 0, 0], inner: 0, paint: 0, see: 0.75, wob: 0, world: true, smooth: true
        }
    };

    function create(canvas) {
        const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
        if (!gl) return null;
        const P = window.PALETTE, sim = Worm3DBody.create();

        const shader = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('worm3d: ' + gl.getShaderInfoLog(o)); return o; };
        const ATTR = ['aPos', 'aN', 'aSn', 'aA', 'aPrev', 'aNext', 'aS', 'aC'];
        const program = (v, f) => {
            const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, v)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f));
            ATTR.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('worm3d: ' + gl.getProgramInfoLog(p));
            const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
            for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
            return { p, u };
        };
        const PR = {
            body: program(L.VS(true), L.FS(true)), mesh: program(L.VS(false), L.FS(false)),
            bodyHull: program(L.VS(true, true), L.FS_INK), meshHull: program(L.VS(false, true), L.FS_INK),
            bodyStroke: program(L.STROKE_VS(true), L.STROKE_FS), stroke: program(L.STROKE_VS(false), L.STROKE_FS)
        };

        // ---------- СЕТКИ ----------
        const buf = (data, target, use) => { const b = gl.createBuffer(); gl.bindBuffer(target || gl.ARRAY_BUFFER, b); gl.bufferData(target || gl.ARRAY_BUFFER, data, use || gl.STATIC_DRAW); return b; };
        const attr = (i, n, stride, off) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, (stride || 0) * 4, (off || 0) * 4); };
        const upload = m => {
            const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
            buf(m.pos); attr(0, 3); if (m.n) { buf(m.n); attr(1, 3); buf(m.sn); attr(2, 3); buf(m.a); attr(3, 4); }
            buf(m.idx, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
            return { vao, n: m.idx.length };
        };
        const live = b => {
            const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
            const vb = buf(b.v, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); attr(0, 3, 10, 0); attr(1, 3, 10, 3); attr(2, 3, 10, 3); attr(3, 4, 10, 6);
            const ib = buf(b.i, gl.ELEMENT_ARRAY_BUFFER, gl.DYNAMIC_DRAW); gl.bindVertexArray(null);
            return { vao, get n() { return b.ni; }, sync() {
                gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.v, 0, b.nv * 10);
                gl.bindVertexArray(vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, b.i, 0, b.ni); gl.bindVertexArray(null); } };
        };
        // Мазок → лента: каждая точка дважды (левый и правый край).
        const INKS = { ink: [...rgb(P.ink), 1], brow: [...mixc(rgb(P.ink), rgb(P.flesh[700]), 0.22), 1], soft: [...mixc(rgb(P.ink), rgb(P.flesh[700]), 0.75), 0.85] };
        const ribbon = list => {
            const a = { p: [], q: [], r: [], n: [], s: [], c: [], i: [] };
            list.forEach(k => {
                const N = k.p.length, base = a.p.length / 3, c = INKS[k.c];
                for (let i = 0; i < N; i++) for (const e of [-1, 1]) {
                    a.p.push(...k.p[i]); a.n.push(...(k.n ? k.n[i] : [0, 0, 1])); a.s.push(e, k.w[i], k.free ? 1 : 0); a.c.push(...c);
                    // Соседи на концах — отражением, иначе у торца нет направления.
                    a.q.push(...(i ? k.p[i - 1] : V.sub(V.mul(k.p[0], 2), k.p[1]))); a.r.push(...(i < N - 1 ? k.p[i + 1] : V.sub(V.mul(k.p[N - 1], 2), k.p[N - 2])));
                }
                for (let i = 0; i < N - 1; i++) { const o = base + i * 2; a.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
            });
            const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const f = x => new Float32Array(x);
            buf(f(a.p)); attr(0, 3); buf(f(a.n)); attr(1, 3); buf(f(a.q)); attr(4, 3); buf(f(a.r)); attr(5, 3); buf(f(a.s)); attr(6, 3); buf(f(a.c)); attr(7, 4);
            buf(new Uint16Array(a.i), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
            return { vao, n: a.i.length };
        };
        const eyeL = G.eyeFrame(-1), eyeR = G.eyeFrame(1), DISC = { c: [-1.03, G.FLOOR - 0.005, -0.62], r: 2.5 };
        const MESH = {
            body: upload(G.bodyMesh()), head: upload(G.headMesh()), earL: upload(G.earMesh(-1)), earR: upload(G.earMesh(1)),
            eye: upload(G.puck(...G.EYE.r, 1)), snout: upload(G.puck(...G.SNOUT.r, 0.62)), skull: upload(G.skullMesh()), disc: upload(G.discMesh(DISC.r, 0.22)),
            sHead: ribbon(G.headStrokes()), sEarL: ribbon(G.earStrokes(-1)), sEarR: ribbon(G.earStrokes(1)), sBody: ribbon(G.bodyStrokes())
        };
        const LIVE = {}; for (const k in sim.layers) LIVE[k] = live(sim.layers[k]);

        // ---------- ДАННЫЕ ПОЗЫ КАРТИНКАМИ ----------
        const tex = (w, h, data) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)); return t; };
        const RW = G.RINGS + G.CAP, tRing = tex(RW, 4, sim.ring), tTone = tex(8, G.NB, sim.tone);

        // Картинка нутра: рисуется со сглаживанием, потом сводится в обычную.
        const inside = { w: 0, h: 0 };
        const fit = (w, h) => {
            if (inside.w === w && inside.h === h) return;
            if (inside.fb) { gl.deleteFramebuffer(inside.fb); gl.deleteFramebuffer(inside.out); gl.deleteRenderbuffer(inside.c); gl.deleteRenderbuffer(inside.d); gl.deleteTexture(inside.t); }
            const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), rb = (f, at) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); return r; };
            inside.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, inside.fb); inside.c = rb(gl.RGBA8, gl.COLOR_ATTACHMENT0); inside.d = rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
            inside.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, inside.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            inside.out = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, inside.out); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, inside.t, 0);
            inside.w = w; inside.h = h;
        };

        // ---------- КРАСКИ ----------
        const F = [100, 300, 500, 700, 900].map(k => rgb(P.flesh[k])), INK = rgb(P.ink), vis = k => rgb(P.viscera[k]);
        const tri3 = (l, b, d) => [...l, ...b, ...d];
        const MATS = new Float32Array([
            ...tri3(rgb(P.sclera), mixc(rgb(P.sclera), rgb(P.bile[400]), 0.30), mixc(rgb(P.bile[400]), F[3], 0.55)),         // кость
            ...tri3(mixc(F[1], F[0], 0.3), mixc(F[1], vis(500), 0.30), mixc(F[2], vis(700), 0.6)),                          // кишка
            ...tri3(mixc(F[1], rgb(P.bile[200]), 0.5), mixc(F[2], rgb(P.bile[400]), 0.35), mixc(F[3], rgb(P.bile[600]), 0.35)), // желудок
            ...tri3(vis(300), vis(500), vis(700)),                                                                          // сердце
            ...tri3(mixc(F[2], vis(500), 0.4), mixc(vis(700), F[2], 0.35), mixc(vis(700), F[4], 0.55)),                       // печень
            ...tri3(mixc(vis(300), F[1], 0.55), mixc(vis(500), F[2], 0.45), mixc(vis(700), F[3], 0.35)),                      // мышца
            ...tri3(F[0], mixc(F[0], F[1], 0.55), mixc(F[1], F[2], 0.6)),                                                    // сухожилие
            ...tri3(mixc(vis(500), F[2], 0.3), vis(700), mixc(vis(700), F[4], 0.5)),                                         // сосуд
            ...tri3(rgb(P.bile[200]), rgb(P.bile[400]), rgb(P.bile[600]))
        ]);
        const SCL = rgb(P.sclera), T = P.timber;
        const EX = {
            eye: [...SCL, ...mixc(SCL, F[2], 0.42), ...rgb(P.plaster[200]), ...F[3], ...F[3], ...F[3]],
            snout: [...SCL, ...SCL, ...SCL, ...mixc(vis(700), F[4], 0.3), ...F[3], ...F[3]],
            disc: [...SCL, ...SCL, ...SCL, ...rgb(T[300]), ...rgb(T[100]), ...rgb(T[700])]
        };
        const BG = rgb(P.plaster[400]), CAVITY = mixc(vis(700), F[3], 0.45);

        const S = {
            sim, style: 'draw', peel: 0, twos: true, boil: true, earCheat: true, world: null,
            cam: { yaw: 0, pitch: 0.10, zoom: 1, target: [-0.68, -1.28, -0.38] }, disc: true, frames: 0, bg: BG
        };
        let drawn = -1, V4, PM, ppu;

        // ---------- КАДР ----------
        S.render = now => {
            const st = STYLES[S.style], w = canvas.width, h = canvas.height, peel = S.peel;
            const see = peel === 0 ? st.see : 0;
            const need = { muscles: peel === 0 || peel === 1, bones: true, organs: peel <= 2 };
            // «На двойках»: поза — 12 рисунков в секунду, камера — каждый кадр.
            const fps = S.twos && !st.smooth ? 12 : 60, k = Math.floor(now * fps);
            if (k !== drawn) {
                drawn = k; sim.update(k / fps, need);
                for (const l in LIVE) if (need[l]) LIVE[l].sync();
                gl.bindTexture(gl.TEXTURE_2D, tRing); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RW, 4, gl.RGBA, gl.FLOAT, sim.ring);
                gl.bindTexture(gl.TEXTURE_2D, tTone); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 8, G.NB, gl.RGBA, gl.FLOAT, sim.tone);
            }
            // Дрожь линии: три варианта руки по кругу, меняются вместе с рисунком.
            const boil = S.boil && !st.smooth ? (Math.floor(now * 6) % 3) * 7.3 : 0;

            // Длинный фокус: перспектива почти плоская, как на листе.
            const fov = 0.24, asp = w / h, half = Math.max(2.95 / Math.min(asp, 1.15), 2.95) / S.cam.zoom, dist = half / Math.tan(fov / 2);
            PM = M4.persp(fov, asp, dist - 9, dist + 9); ppu = h / 2 / half;
            V4 = chain(M4.t(0, S.cam.rise || 0, -dist), M4.rx(S.cam.pitch), M4.ry(-S.cam.yaw), M4.t(...V.mul(S.cam.target, -1)));
            const PAPER = V.norm([-0.52, 0.66, 0.54]), light = (S.world == null ? st.world : S.world) ? V.norm(M4.dir(V4, V.norm([-0.5, 0.75, 0.45]))) : PAPER;

            const hd = sim.head, HM = chain(M4.t(...hd.p), M4.t(0, -0.7, 0), M4.ry(hd.yaw), M4.rx(-hd.pitch), M4.rz(hd.roll), M4.t(0, 0.7, 0));
            // Взгляд камеры в осях головы — для глаз и ушей.
            const toCam = V.norm([0, 1, 2].map(i => { const c = [0, 0, 1], d = [0, 1, 2].map(r => V4[i * 4 + r]); return V.dot(d, c); }));
            const inHead = [0, 1, 2].map(i => V.dot([HM[i * 4], HM[i * 4 + 1], HM[i * 4 + 2]], toCam)), az = Math.atan2(inHead[0], inHead[2]);
            // «Уши Микки»: ухо доворачивается к зрителю и никогда не встаёт
            // ребром. В 3D это неправда, в рисунке — так рисуют всегда.
            const ear = side => {
                const e = sim.ear[side > 0 ? 1 : 0].a, base = 0.30 * side, turn = S.earCheat && !st.smooth ? 0.62 * Math.sin(az - base) : 0;
                return chain(HM, M4.t(G.EAR_PIVOT[0] * side, G.EAR_PIVOT[1], -0.10), M4.ry(base + turn), M4.rz(e * 0.6 * side), M4.rx(e * 0.8), M4.t(0, 0, 0.04));
            };
            const EL = ear(-1), ER = ear(1), SM = chain(HM, G.snoutMat()), 
                // Без кожи глаз — целое яблоко, и сидит он в глазнице.
                ball = peel >= 2 ? [0.95, 0, 0, 0, 0, 0.98, 0, 0, 0, 0, 1.75, 0, 0, 0, -0.13, 1] : ID, eL = chain(HM, eyeL.m, ball), eR = chain(HM, eyeR.m, ball);

            // ---------- ОБЩИЕ ЧИСЛА ----------
            const ballV = new Float32Array(40), ballK = new Float32Array(10);
            sim.balls.forEach((b, i) => { ballV.set([b[0], b[1], b[2], b[3]], i * 4); ballK[i] = b[5]; });
            const headC = M4.pt(HM, [0, 0, 0]);
            const use = (pr, far, thick) => {
                const u = pr.u; gl.useProgram(pr.p);
                gl.uniformMatrix4fv(u.uV, false, V4); gl.uniformMatrix4fv(u.uP, false, PM); if (u.uM) gl.uniformMatrix4fv(u.uM, false, ID);
                if (u.uRes) gl.uniform2f(u.uRes, w, h); if (u.uL) gl.uniform3fv(u.uL, light); if (u.uBoil) gl.uniform1f(u.uBoil, boil);
                if (u.uPpu) gl.uniform1f(u.uPpu, ppu); if (u.uWob) gl.uniform1f(u.uWob, st.wob); if (u.uLift) gl.uniform1f(u.uLift, 0.035);
                if (u.uFar) gl.uniform1f(u.uFar, far ? 1 : 0); if (u.uPull) gl.uniform1f(u.uPull, 0.02); if (u.uInk) gl.uniform4f(u.uInk, ...INK, 1);
                if (u.uInkW) gl.uniform4f(u.uInkW, st.ink[0] * (thick || 1), st.ink[1], st.ink[2], 0.6);
                if (u.uBall) gl.uniform4fv(u.uBall, ballV); if (u.uBk) gl.uniform1fv(u.uBk, ballK); if (u.uFloor) gl.uniform1f(u.uFloor, sim.air > 0.02 ? -99 : G.FLOOR);
                if (u.uRing) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tRing); gl.uniform1i(u.uRing, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tTone); gl.uniform1i(u.uTone, 2); gl.activeTexture(gl.TEXTURE0); }
                if (u.uInside) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, see > 0 && inside.ready ? inside.t : null); gl.uniform1i(u.uInside, 0); }
                if (u.uFlesh) gl.uniform3fv(u.uFlesh, F.flat()); if (u.uInk3) gl.uniform3fv(u.uInk3, INK); if (u.uMat) gl.uniform3fv(u.uMat, MATS);
                if (u.uTh) gl.uniform4fv(u.uTh, st.th); if (u.uSt) gl.uniform4fv(u.uSt, st.st); if (u.uHt) gl.uniform4fv(u.uHt, st.ht); if (u.uMix) gl.uniform4fv(u.uMix, st.mix);
                if (u.uHeadC) gl.uniform3fv(u.uHeadC, headC); if (u.uSeeThru) gl.uniform1f(u.uSeeThru, see); if (u.uPaint) gl.uniform1f(u.uPaint, st.paint);
                if (u.uEye) gl.uniform4fv(u.uEye, [-G.EYE.x, G.EYE.y, 0, 0, G.EYE.x, G.EYE.y, 0, 0]);
                return u;
            };
            const put = (u, m, model, kind, extra) => {
                if (u.uM && model) gl.uniformMatrix4fv(u.uM, false, model); if (u.uKind && kind != null) gl.uniform1i(u.uKind, kind);
                if (u.uExtra && extra) gl.uniform3fv(u.uExtra, extra);
                gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
            };
            const eyes = (u, hull) => {
                // Зрачки следят за зрителем, но не дальше уголка глаза.
                [[eL, eyeL], [eR, eyeR]].forEach(([m, e]) => {
                    if (!hull && u.uGaze) { const g = [V.dot(e.X, inHead), V.dot(e.Y, inHead)], k = Math.min(1, 0.55 / (Math.hypot(...g) + 1e-4)); gl.uniform3f(u.uGaze, g[0] * k, g[1] * k, 0); gl.uniform1f(u.uBlink, peel >= 2 ? -1 : sim.blink); }
                    put(u, MESH.eye, m, 3, EX.eye);
                });
            };
            // Кости, органы, мышцы: заливка и тонкая тушь по краю.
            const innards = (lay, line) => {
                let u = use(PR.mesh); gl.disable(gl.CULL_FACE);
                lay.forEach(l => put(u, LIVE[l], ID, 6));
                if (peel === 1) put(u, MESH.head, chain(HM, M4.t(0, -0.02, 0), M4.s(0.955)), 8);
                if (peel >= 2) put(u, MESH.skull, HM, 7);
                if (st.ink[0]) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); u = use(PR.meshHull, false, line); lay.forEach(l => put(u, LIVE[l], ID)); if (peel === 1) put(u, MESH.head, chain(HM, M4.t(0, -0.02, 0), M4.s(0.955))); if (peel >= 2) put(u, MESH.skull, HM); }
                gl.disable(gl.CULL_FACE);
            };

            gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.viewport(0, 0, w, h);
            if (see > 0) {
                fit(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, inside.fb); gl.clearColor(...CAVITY, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
                inside.ready = false; innards(['bones', 'organs', 'muscles'], 0.26);
                gl.bindFramebuffer(gl.READ_FRAMEBUFFER, inside.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, inside.out); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
                inside.ready = true;
            }
            gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(...S.bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

            const showDisc = S.disc && S.cam.pitch > -0.02, hulls = (far, line, who) => {
                if (!st.ink[0]) return;
                gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
                let u; if (who !== 'head') { u = use(PR.bodyHull, far, line); put(u, MESH.body); }
                u = use(PR.meshHull, far, line * (far ? 1 : 1.35));
                gl.uniform1f(u.uPull, 0.12); put(u, MESH.head, HM); gl.uniform1f(u.uPull, 0.075); put(u, MESH.earL, EL); put(u, MESH.earR, ER); gl.uniform1f(u.uPull, 0.08);
                gl.uniform4f(u.uInkW, st.ink[0] * (far ? 0.6 : 0.62), st.ink[1] * 0.5, st.ink[2], 0.6); put(u, MESH.snout, SM);
                gl.uniform4f(u.uInkW, st.ink[0] * (far ? 0.5 : 0.34), st.ink[1] * 0.5, st.ink[2], 0.6); eyes(u, true);
                gl.disable(gl.CULL_FACE);
            };
            if (showDisc) {
                const DM = M4.t(...DISC.c);
                if (st.ink[0]) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); const u = use(PR.meshHull, true, 0.8); put(u, MESH.disc, DM); gl.disable(gl.CULL_FACE); }
                put(use(PR.mesh), MESH.disc, DM, 5, EX.disc);
                gl.clear(gl.DEPTH_BUFFER_BIT);          // доска всегда позади червя
            }
            if (peel === 0) {
                hulls(true, 1);
                put(use(PR.body), MESH.body, null, 1);
                const u = use(PR.mesh); gl.uniform3fv(u.uExtra, [...SCL, ...SCL, ...SCL, ...SCL, ...SCL, ...V.sub(M4.pt(HM, [0, -0.34, 1.2]), headC)]);
                put(u, MESH.head, HM, 0);
                [[MESH.earL, EL], [MESH.earR, ER]].forEach(([m, E]) => { gl.uniformMatrix4fv(u.uToHead, false, M4.mul(rigidInv(HM), E)); put(u, m, E, 2); });
                put(u, MESH.snout, SM, 4, EX.snout); eyes(u);
                hulls(false, st.inner);
                if (st.ink[0]) {
                    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
                    put(use(PR.bodyStroke), MESH.sBody);
                    const s = use(PR.stroke); put(s, MESH.sHead, HM); put(s, MESH.sEarL, EL); put(s, MESH.sEarR, ER);
                    gl.depthMask(true); gl.disable(gl.BLEND);
                }
            } else {
                // Кожа снята: слои прямо на экран, глаза остаются — без них
                // это уже не он.
                innards(peel === 1 ? ['bones', 'organs', 'muscles'] : peel === 2 ? ['bones', 'organs'] : ['bones'], 0.5);
                if (peel < 3) { const u = use(PR.mesh); eyes(u); if (peel === 1) put(u, MESH.snout, SM, 4, EX.snout); if (st.ink[0]) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); const q = use(PR.meshHull, false, 0.5); eyes(q, true); if (peel === 1) put(q, MESH.snout, SM); gl.disable(gl.CULL_FACE); } }
            }
            S.frames++;
        };

        // Что под пальцем: x, y — доли холста 0…1. Возвращает точку и
        // направление «вглубь» в мировых осях либо null.
        S.pick = (x, y) => {
            if (!V4) return null;
            const X = (x * 2 - 1) * canvas.width / 2 / ppu, Y = (1 - y * 2) * canvas.height / 2 / ppu; let best = null, bz = -1e9;
            const all = sim.balls.map((b, i) => [b, b[3], i]).concat([[M4.pt(M4.t(...sim.head.p), [0, 0, 0]), 1, -1]]);
            all.forEach(([c, r, i]) => { const v = M4.pt(V4, c), d = Math.hypot(v[0] - X, v[1] - Y); if (d < r && v[2] + Math.sqrt(r * r - d * d) > bz) { bz = v[2] + Math.sqrt(r * r - d * d); best = { i, c: c.slice(0, 3), off: [X - v[0], Y - v[1]] }; } });
            if (!best) return null;
            const back = v => [0, 1, 2].map(i => V4[i * 4] * v[0] + V4[i * 4 + 1] * v[1] + V4[i * 4 + 2] * v[2]);
            best.dir = V.norm(back([-best.off[0] * 1.4, -best.off[1] * 1.4, -1])); best.p = V.add(best.c, back([best.off[0], best.off[1], 0]));
            return best;
        };
        S.destroy = () => { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); };
        S.gl = gl;
        return S;
    }
    return { create, STYLES };
})();
if (typeof window !== 'undefined') window.Worm3D = Worm3D;
