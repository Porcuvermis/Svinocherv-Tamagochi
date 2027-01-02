// ================= 3D-ЧЕРВЬ: КАДР =================
// Голый WebGL2, без three.js: библиотека весит 600 КБ и в игре грузится
// только ради зависти, а персонажу нужны две матрицы и четыре программы.
//
// ---------- ПОРЯДОК СЛОЁВ ----------
//   1. НУТРО — в отдельную картинку: кости и органы.
//   2. ТОЛСТЫЙ КОНТУР — оболочки всех частей на самой дальней глубине:
//      остаётся только кайма вокруг фигуры целиком.
//   3. КОЖА. Там, где она тонкая, подмешивает картинку нутра.
//   4. ТОНКИЙ КОНТУР — те же оболочки на своей глубине: линии внутри фигуры.
//   5. ЩЕТИНА.
// Нутро отдельной картинкой, а не прозрачностью: прозрачное тело просвечивало
// бы и собственным контуром, и задней стенкой, и порядок частей пришлось бы
// сортировать на каждом ракурсе.

const Worm3D = (() => {
    const { V, K, clamp, ease, ROOT } = Worm3DSim, H = Worm3DHead, L = Worm3DGLSL, Kin = Worm3DKin;
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
    const M4 = {
        mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
        t: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
        rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
        ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
        persp(fov, asp, n, f) { const k = 1 / Math.tan(fov / 2); return [k / asp, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
    };
    const ID = M4.t(0, 0, 0), chain = (...m) => m.reduce((a, b) => M4.mul(a, b));
    // Манеры: мягкость тона, толщина линий снаружи и внутри, свет на листе.
    const STYLES = { draw: { soft: 0, out: 4.0, in: 2.3, draw: 1 }, paint: { soft: 0.55, out: 3.0, in: 1.5 }, plain: { soft: 1, out: 0, in: 0, world: 1 } };

    let CLAY = null;                                         // лепка головы — одна на все открытия
    function create(canvas) {
        const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
        if (!gl) return null;
        const P = window.PALETTE, sim = Worm3DSim.create(), body = Worm3DBody.create(sim), Builder = Worm3DBody.Builder; CLAY = CLAY || H.bake();

        const shader = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('worm3d: ' + gl.getShaderInfoLog(o)); return o; };
        const program = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, v)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('worm3d: ' + gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
        const PAINT = program(L.VS, L.FS), HULL = program(L.VS, L.FS_INK), FLOOR = program(L.VS, L.FS_FLOOR), SKY = program(L.VS_SKY, L.FS_SKY), PAGE = program(L.VS_SKY, L.FS_PAGE), KMAP = program(Kin.VS_MAP, Kin.FS_MAP), SPAINT = program(Kin.VS_SWIM, L.FS), SHULL = program(Kin.VS_SWIM, L.FS_INK), KPAINT = program(Kin.VS, L.FS), KHULL = program(Kin.VS, L.FS_INK);

        // ---------- СЕТКИ ----------
        const mesh = (v, i, live) => {
            const vao = gl.createVertexArray(), use = live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW, vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao);
            gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, use); [[3, 0], [3, 3], [3, 6], [4, 9]].forEach(([n, o], k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 52, o * 4); });
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, use); gl.bindVertexArray(null);
            return { vao, n: live ? 0 : i.length, type: i instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, sync(b) { gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.v, 0, b.nv * 13); gl.bindVertexArray(vao); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, b.i, 0, b.ni); gl.bindVertexArray(null); this.n = b.ni; } };
        };
        const once = f => { const b = new Builder(16000, 60000); f(b); return mesh(b.v.slice(0, b.nv * 13), b.i.slice(0, b.ni)); };
        const live = (nv, ni) => { const b = new Builder(nv, ni), m = mesh(b.v, b.i, true); m.b = b; m.make = f => { b.reset(); f(b); m.sync(b); }; return m; };
        // Волосок: лента из четырёх звеньев, шейдер сам повернёт её к листу.
        const hair = (b, p, d, len, w, curl, jaw = 0) => { const s = b.nv; for (let j = 0; j <= 4; j++) for (const e of [-1, 1]) b.put(p, d, curl, [j / 4, e * w, len, jaw]); for (let j = 0; j < 4; j++) { const o = s + j * 2; b.i.set([o, o + 1, o + 2, o + 1, o + 3, o + 2], b.ni); b.ni += 6; } };
        const rnd = (() => { let s = 4711; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
        const headHairs = b => {
            // Ни бровей, ни чуба: только редкий пух под подбородком.
            for (let i = 0; i < 24; i++) { const a = (rnd() - 0.5) * 2.2, z = 0.85 - 0.9 * rnd(), d = [Math.sin(a), -Math.cos(a), 0], p = H.root(V.mad([0, 0, z], d, 1.3), V.mul(d, -1)); hair(b, p, V.norm(V.add(d, [0, -0.3, -0.2])), 0.04 + 0.08 * rnd(), 0.0045, [0, -0.3, 0.1], p[2] > 0.2 ? 1 : 0.4); }
        };
        const ME = {
            head: mesh(CLAY.skin.v, CLAY.skin.i), skull: mesh(CLAY.skull.v, CLAY.skull.i), teeth: once(b => H.teeth(b)), hair: once(headHairs), eye: once(b => b.sac([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 1, 0, 0], null, 36, 24)), pad: once(b => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.put([x * 6, 0, z * 6], [0, 1, 0], [x, 0, z], [0, 0, 0, 0]); b.i.set([0, 2, 1, 1, 2, 3]); b.ni = 6; }),
            skin: live(11000, 62000), flesh: live(11000, 62000), organs: live(4000, 20000), bones: live(9000, 50000), lids: live(1400, 7000), ears: live(1200, 6000), tongue: live(400, 2000), drool: live(260, 1100)
        };

        // ---------- КИШЕНИЕ ----------
        // Каждый рисунок черви заново ложатся в развёртку кожи (worm3d-kin.js):
        // одна лента, размноженная видеокартой. Выше тот, кто выше: глубина.
        const kin = (() => {
            const g = Kin.grid(body, sim), vao = gl.createVertexArray(), belt = gl.createVertexArray(), put = (d, t) => { gl.bindBuffer(t, gl.createBuffer()); gl.bufferData(t, d, gl.STATIC_DRAW); }, at = (i, n, all, o, each) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, all * 4, o * 4); if (each) gl.vertexAttribDivisor(i, 1); };
            gl.bindVertexArray(vao); put(g.v, gl.ARRAY_BUFFER); at(0, 4, 10, 0); at(1, 3, 10, 4); at(2, 3, 10, 7); put(g.i, gl.ELEMENT_ARRAY_BUFFER);
            const many = Kin.crowd(), strip = []; for (let i = 0; i <= Kin.SEG; i++) strip.push(i / Kin.SEG, -1, i / Kin.SEG, 1); gl.bindVertexArray(belt); put(new Float32Array(strip), gl.ARRAY_BUFFER); at(0, 2, 2, 0); put(many, gl.ARRAY_BUFFER); at(1, 4, 8, 0, 1); at(2, 4, 8, 4, 1);
            const tb = Kin.tube(), pool = gl.createVertexArray(), few = many.subarray(Kin.FIRST * 8); gl.bindVertexArray(pool); put(tb.v, gl.ARRAY_BUFFER); at(0, 2, 2, 0); put(few, gl.ARRAY_BUFFER); at(1, 4, 8, 0, 1); at(2, 4, 8, 4, 1); put(tb.i, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
            const image = (w, h, kind, levels) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, kind, w, h); const q = levels > 1 ? [gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT] : [gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE]; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, q[0]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, q[1]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, q[2]); return t; };
            const crown = image(Kin.CU, Kin.CV * 2, gl.RGBA32F, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, Kin.CU, Kin.CV * 2, gl.RGBA, gl.FLOAT, g.crown);
            const skin = image(body.S, (body.M + 1) * 2, gl.RGBA32F, 1), map = image(Kin.W, Kin.T, gl.RGBA8, 7), deep = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, deep); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, Kin.W, Kin.T);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            return {
                vao, n: g.i.length, type: gl.UNSIGNED_SHORT, root: g.root, count: many.length / 8,
                // Развёртка как есть — для проверки (tools/test-worm3d.js).
                peek() { const o = new Uint8Array(Kin.W * Kin.T * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.readPixels(0, 0, Kin.W, Kin.T, gl.RGBA, gl.UNSIGNED_BYTE, o); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return o; },
                swim() { gl.bindVertexArray(pool); gl.drawElementsInstanced(gl.TRIANGLES, tb.i.length, gl.UNSIGNED_SHORT, 0, Kin.SWIM); },
                bind() { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, crown); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, skin); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, map); gl.activeTexture(gl.TEXTURE0); },
                sync(b, clock, stir) {
                    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, skin); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, body.S, (body.M + 1) * 2, gl.RGBA, gl.FLOAT, Kin.pour(body, b));
                    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, Kin.W, Kin.T); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.clearColor(0.5, 0.5, 0, 0.5); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
                    gl.useProgram(KMAP.p); gl.uniform1f(KMAP.u.uClock, clock); gl.uniform1f(KMAP.u.uStir, stir); gl.uniform1fv(KMAP.u.uR, Kin.R); gl.bindVertexArray(belt);
                    for (const w of [-1, 0, 1]) { gl.uniform1f(KMAP.u.uWrap, w); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (Kin.SEG + 1) * 2, this.count); }
                    gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, map); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
                }
            };
        })();

        // Картинка нутра: вполовину мельче экрана — сквозь кожу резкости нет.
        const inn = { w: 0, h: 0 };
        const fit = (w, h) => { if (inn.w === w && inn.h === h) return; if (inn.f) { gl.deleteFramebuffer(inn.f); gl.deleteTexture(inn.t); gl.deleteRenderbuffer(inn.d); } inn.w = w; inn.h = h; inn.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, inn.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); inn.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, inn.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); inn.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, inn.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, inn.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, inn.d); };

        const flat = a => new Float32Array(a.flatMap(rgb)), INK = rgb(P.ink);
        const COL = { uF: flat([900, 700, 500, 300, 100].map(k => P.flesh[k])), uG: flat([700, 500, 300].map(k => P.viscera[k])), uBile: flat([600, 400, 200].map(k => P.bile[k])), uBone: flat([P.plaster[200], P.bile[200], P.bile[600]]), uWood: flat([700, 500, 300, 100].map(k => P.timber[k])) };

        // Лист: кадр рисуется сюда сглаженным, а на экран попадает уже через
        // бумагу (FS_PAGE). Своё сглаживание у холста поэтому выключено —
        // иначе память ушла бы дважды.
        const pg = { f: gl.createFramebuffer(), f2: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer(), t: null, w: 0, h: 0 };
        const sheet = (w, h) => {
            if (pg.w === w && pg.h === h) return; pg.w = w; pg.h = h; const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); if (pg.t) gl.deleteTexture(pg.t); pg.t = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, pg.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
            gl.bindRenderbuffer(gl.RENDERBUFFER, pg.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, pg.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
            gl.bindFramebuffer(gl.FRAMEBUFFER, pg.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, pg.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pg.d);
            gl.bindFramebuffer(gl.FRAMEBUFFER, pg.f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pg.t, 0);
        };

        // ---------- ЛИЦО ----------
        // Мышцы лица тоже не прыгают: каждая догоняет приказ пружиной, у
        // каждой свой норов, поэтому гримаса расползается, а не включается.
        const F = H.mood('calm'), FV = {}, pace = { jaw: 1.5, upL: 1.9, upR: 1.7, gx: 2.4, gy: 2.4, eaL: 0.7, eaR: 0.8, tongue: 0.8, flush: 0.35, sick: 0.35, drool: 0.5, tilt: 0.6, nod: 0.6, turn: 0.6 }; for (const k in F) FV[k] = 0;
        const S = { sim, body, gl, face: F, mood: 'calm', style: 'draw', peel: 0, twos: true, cam: { yaw: 0, pitch: 0.06, zoom: 1, rise: 0, at: [0, 2.05, 0] }, floor: true, lair: false, bg: rgb(P.plaster[400]), frames: 0, gaze: null, blink: 0 };
        let drawn = -1, HEAD_M = ID.slice(), V4, PM, ppu, blinkAt = 1.5, glance = [0, 0], glanceAt = 2, jowl = [0, 0, 0], jv = [0, 0, 0], hv = [0, 0, 0], sq = 0, sqv = 0; const earS = [[0, 0], [0, 0]], earV = [[0, 0], [0, 0]], tg = [0, 0], tv = [0, 0], trail = [], drip = [];
        const spring = (x, v, to, w, z, dt) => { const n = Math.ceil(dt * 120), h = dt / n; for (let i = 0; i < n; i++) { v += (w * w * (to - x) - 2 * z * w * v) * h; x += v * h; } return [x, v]; };

        S.kin = kin;

        function act(t, dt) {
            const want = Object.assign(H.mood(S.mood), S.pose || {}); sim.look = [F.turn, F.nod, F.tilt];
            // Моргает, косится, принюхивается сам: живой, пока никто не просит.
            if (t > blinkAt) { S.blink = 1; blinkAt = t + 1.6 + Math.random() * 3.4; if (Math.random() < 0.2) blinkAt = t + 0.35; } else S.blink = Math.max(0, S.blink - dt * 6);
            if (t > glanceAt) { glanceAt = t + 1.2 + Math.random() * 2.6; glance = Math.random() < 0.4 ? [0, 0] : [(Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.5]; }
            if (S.gaze) { want.gx = S.gaze[0]; want.gy = S.gaze[1]; } else { want.gx += glance[0]; want.gy += glance[1]; }
            if (S.mood === 'wrath') { want.jaw += 0.05 * Math.sin(t * 19); want.tilt += 0.025 * Math.sin(t * 23); want.sniff += Math.sin(t * 8) * 0.5; }
            if (S.mood === 'gluttony') want.jaw += 0.10 * Math.sin(t * 3.4);
            if (S.mood === 'lust') { want.boL += 0.5 * Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 0.9) > 0.3 ? 1 : 0); want.boR += 0.5 * Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 0.9) > 0.3 ? 1 : 0); }
            if (S.mood === 'fear') { want.tilt += 0.03 * Math.sin(t * 26); want.jaw += 0.05 * Math.sin(t * 31); }
            if (S.mood === 'joy') want.jaw += 0.10 * Math.max(0, Math.sin(t * 9)) * (Math.sin(t * 1.1) > -0.2 ? 1 : 0);
            if (S.mood === 'greed') want.gx = Math.sin(t * 1.3) > 0 ? 0.75 : -0.6;
            if (S.mood === 'calm') want.sniff += Math.max(0, Math.sin(t * 0.8) - 0.8) * 5 * Math.sin(t * 16);
            S.crept = (S.crept || 0) + dt * (0.5 + F.stir * 1.5) * (0.4 + 0.6 * sim.tone); const limp = 1 - sim.tone; want.upL *= 1 - limp; want.upR *= 1 - limp; want.jaw += 0.22 * limp; want.tongue += limp;
            for (const k in F) [F[k], FV[k]] = spring(F[k], FV[k], want[k] || 0, 13 * (pace[k] || 1), 0.62, dt);
            F.jaw = Math.max(0, F.jaw); F.tongue = Math.max(0, F.tongue); F.blink = S.blink;
            // Инерция висячего: брыли, уши, язык тянет за разгоном головы.
            const v = sim.head.v, a = V.sub(v, hv), hm = sim.head, loc = [V.dot(a, hm.X), V.dot(a, hm.Y), V.dot(a, hm.Z)].map(x => clamp(x, -4, 4)); hv = v;
            for (let i = 0; i < 3; i++) { [jowl[i], jv[i]] = spring(jowl[i], jv[i] - loc[i] * 0.45, 0, 15, 0.16, dt); jowl[i] = clamp(jowl[i], -0.16, 0.16); }
            const tip = hm.Y[1], roll = Math.asin(clamp(hm.X[1], -1, 1));
            for (const k of [0, 1]) { const o = k ? 1 : -1; [earS[k][0], earV[k][0]] = spring(earS[k][0], earV[k][0] - (o * loc[0] * 0.7 - loc[1] * 0.9), (1 - tip) * 0.4 - o * roll * 0.5, 9 + k * 2.5, 0.16, dt); [earS[k][1], earV[k][1]] = spring(earS[k][1], earV[k][1] + loc[2] * 0.8, 0, 9 + k * 2, 0.16, dt); earS[k] = earS[k].map(x => clamp(x, -0.9, 0.9)); }
            [tg[0], tv[0]] = spring(tg[0], tv[0] - loc[0] * 2, 0, 9, 0.15, dt); [tg[1], tv[1]] = spring(tg[1], tv[1] + loc[1] * 2, 0, 9, 0.15, dt);
            [sq, sqv] = spring(sq, sqv + loc[1] * 0.22, 0, 17, 0.22, dt); sq = clamp(sq, -0.16, 0.16);
            // Слюна: копится на губе, тянется и падает.
            if (F.drool > 0.3 && !drip.length) drip.push({ l: 0.02, x: -0.13 + 0.2 * Math.random() }); drip.forEach(d => { d.l += dt * (0.10 + d.l * 0.9); }); if (drip.length && (drip[0].l > 1.1 || F.drool < 0.15)) drip.shift();
            // Слизь остаётся там, где полз.
            if (sim.crawl > 0.2) { const r = sim.ring[ROOT + 1], l = trail[trail.length - 1]; if (!l || Math.hypot(l[0] - r.c[0], l[1] - r.c[2]) > 0.30) trail.push([r.c[0], r.c[2], r.r * 0.72, 1]); if (trail.length > 24) trail.shift(); } trail.forEach(p => { p[3] = Math.max(0, p[3] - dt * 0.07); });
        }
        const headM = () => { const h = sim.head; return [...h.X, 0, ...h.Y, 0, ...h.Z, 0, ...h.c, 1]; };
        const gazeOf = (e, k) => { const g = [clamp(F.gx, -1.2, 1.2) * 0.62 + (k ? -1 : 1) * F.cross * 0.9, clamp(F.gy, -1, 1) * 0.5], c = Math.cos(g[1]); return V.norm(V.add(V.add(V.mul(e.s, Math.sin(g[0]) * c), V.mul(e.u, Math.sin(g[1]))), V.mul(e.f, Math.cos(g[0]) * c))); };

        // ---------- КАДР ----------
        S.render = now => {
            const st = STYLES[S.style], w = canvas.width, h = canvas.height, peel = S.peel, fps = S.twos && S.style !== 'plain' ? 12 : 30, k = Math.floor(now * fps);
            if (k !== drawn) {
                const dt = clamp((k - drawn) / fps, 1 / 60, 0.15); drawn = k; const t = k / fps; S.t = t; sim.run(dt); act(t, dt); body.live(dt); HEAD_M = headM();
                ME.organs.make(b => body.buildOrgans(b, t)); if (peel !== 1) ME.bones.make(b => body.buildBones(b));
                if (peel !== 1) { ME.skin.make(b => body.skin(b)); kin.sync(ME.skin.b, S.crept || 0, clamp(F.stir, 0, 1.1)); } else ME.flesh.make(b => body.skin(b, 0.055, true));
                ME.lids.make(b => H.lids(b, F)); ME.ears.make(b => H.ears(b, F, earS)); ME.tongue.make(b => H.tongue(b, F, tg));
                ME.drool.make(b => { for (const d of drip) { const p = [], r = [], top = H.swing([d.x, -0.245, 0.97], F.jaw); for (let i = 0; i <= 20; i++) { const q = i / 20; p.push([top[0] + tg[0] * q * 0.05, top[1] - d.l * q, top[2] + 0.03]); r.push(0.016 * Math.pow(1 - q, 2) + 0.005 + 0.024 * Math.exp(-Math.pow((q - 0.93) / 0.05, 2)) * (q > 0.99 ? 0 : 1)); } b.tube(p, r, 8, () => [0, 1, 0, 0]); } });
            }
            const fov = 0.24, asp = w / h, half = 2.40 / Math.min(asp, 1) / S.cam.zoom, dist = half / Math.tan(fov / 2), c = sim.ring[ROOT].c, hd = sim.head.c;
            const tl = sim.ring[ROOT + 5].c, mid = [0, 2].map(i => c[i] * 0.4 + hd[i] * 0.3 + tl[i] * 0.3); mid.splice(1, 0, 0); S.mid = S.mid ? V.mix(S.mid, mid, V.len(V.sub(mid, S.mid)) > 0.02 ? 0.12 : 0) : mid;
            PM = M4.persp(fov, asp, Math.max(1, dist - 9), dist + 9); ppu = h / 2 / half; // Осел — кадр опускается за ним.
            S.sink = (S.sink || 0) + (clamp((hd[1] - 3.3) * 0.22, -0.6, 0.3) - (S.sink || 0)) * 0.1; const A = V.add(S.mid, V.add(S.cam.at, [0, S.sink, 0]));
            V4 = chain(M4.t(0, S.cam.rise, -dist), M4.rx(S.cam.pitch), M4.ry(-S.cam.yaw - 0.28), M4.t(-A[0], -A[1], -A[2])); S.V4 = V4; S.PM = PM;

            const px = (canvas.width / 390), flick = F.glow * 0.10 * Math.sin(S.t * 3.1) * Math.sin(S.t * 1.7), E = new Float32Array([F.jaw, F.jx, F.jf, F.sniff, F.smL, F.smR, F.snL, F.snR, F.biL, F.biR, F.boL, F.boR, F.puff, F.wide, clamp(F.flush, 0, 1.2), clamp(F.sick, 0, 1), ...jowl, sq, clamp(F.glow + flick, 0, 1.1), F.stir, F.lift, F.long]), EC = new Float32Array(H.EYES.flatMap(e => e.c));
            const use = pr => { gl.useProgram(pr.p); const u = pr.u, s = (n, f) => u[n] !== undefined && f(u[n]); s('uV', l => gl.uniformMatrix4fv(l, false, V4)); s('uPj', l => gl.uniformMatrix4fv(l, false, PM)); s('uRes', l => gl.uniform2f(l, w, h)); s('uE', l => gl.uniform4fv(l, E)); s('uOpen', l => gl.uniform1f(l, H.OPEN)); s('uEyeC', l => gl.uniform3fv(l, EC)); s('uLair', l => gl.uniform1f(l, S.lair ? 1 : 0)); s('uHinge', l => gl.uniform3fv(l, H.HINGE)); s('uTime', l => gl.uniform1f(l, S.twos ? (Math.floor(now * 6) % 3) * 7.3 : 0)); s('uInk', l => gl.uniform3fv(l, INK)); s('uWhite', l => gl.uniform3fv(l, rgb(P.plaster[200]))); s('uAcid', l => gl.uniform3fv(l, rgb(P.acid[200]))); s('uSoft', l => gl.uniform1f(l, st.soft)); s('uDraw', l => gl.uniform1f(l, st.draw || 0)); s('uPic', l => gl.uniform1i(l, 0)); s('uWorld', l => gl.uniform1f(l, st.world || 0)); s('uSway', l => gl.uniform3f(l, -hv[0] * 0.012, 0, -hv[2] * 0.012)); s('uIn', l => gl.uniform1i(l, 0)); for (const c in COL) s(c, l => gl.uniform3fv(l, COL[c])); s('uFog0', l => gl.uniform1f(l, fog)); s('uHair', l => gl.uniform1f(l, 0)); s('uFar', l => gl.uniform1f(l, 0)); s('uPull', l => gl.uniform1f(l, 0)); s('uHull', l => gl.uniform1f(l, 0)); s('uSee', l => gl.uniform1f(l, 1)); s('uSkin', l => gl.uniform1i(l, 1)); s('uSpan', l => gl.uniform4f(l, body.S0, body.S1, body.M, body.S)); s('uKin', l => gl.uniform1i(l, 2)); s('uCrown', l => gl.uniform1i(l, 3)); s('uClock', l => gl.uniform1f(l, S.crept || 0)); s('uStir', l => gl.uniform1f(l, clamp(F.stir, 0, 1.1))); s('uR', l => gl.uniform1fv(l, Kin.R)); s('uRoot', l => gl.uniform3fv(l, kin.root)); s('uBoil', l => gl.uniform1f(l, peel === 0 ? 1 : 0)); return u; };
            const bc = sim.ring[ROOT].c, fog = V4[2] * bc[0] + V4[6] * bc[1] + V4[10] * bc[2] + V4[14] + 0.35;
            const draw = m => { if (!m.n) return; gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.type, 0); };
            // Часть: сетка, краска, оболочка мимики, матрица, черты головы.
            const part = (u, m, mat, rig, M, hd) => { if (u.uMat) gl.uniform1i(u.uMat, mat); if (u.uHead) gl.uniform1i(u.uHead, hd || 0); gl.uniform1i(u.uRig, rig); gl.uniformMatrix4fv(u.uM, false, M); draw(m); };

            kin.bind();
            // 1. Нутро.
            fit(Math.ceil(w / 2), Math.ceil(h / 2)); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.activeTexture(gl.TEXTURE0);
            if (peel < 2) { gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, inn.f); gl.viewport(0, 0, inn.w, inn.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const u = use(PAINT); part(u, ME.organs, 8, 0, ID); if (peel === 0) part(u, ME.bones, 9, 0, ID);
                // В рисунке и нутро обведено: плоским пятнам без линии не разойтись.
                if (st.draw) { const k = use(HULL); gl.uniform1f(k.uHull, 1.1 * px); gl.uniform1f(k.uFar, 0); gl.uniform1f(k.uPull, 0.00002); gl.uniform3fv(k.uInk, COL.uF.slice(0, 3)); gl.uniform1f(k.uA, 1); gl.uniform1f(k.uCut, -99); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); part(k, ME.organs, 8, 0, ID); if (peel === 0) part(k, ME.bones, 9, 0, ID); gl.disable(gl.CULL_FACE); } }
            sheet(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, pg.f); gl.viewport(0, 0, w, h); gl.clearColor(...S.bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, inn.t);

            if (S.lair) { use(SKY); gl.depthMask(false); draw(ME.pad); gl.depthMask(true); }
            // Пол.
            if (S.floor && V4[6] >= -0.02) { const u = use(FLOOR), sh = new Float32Array(48), tr = new Float32Array(96); for (let i = 0; i < 11; i++) { const r = sim.ring[[2, 5, 7, 8, 9, 10, 12, 14, 16, 18, 21][i]]; sh.set([...r.c, r.r], i * 4); } sh.set([...hd, 0.7], 44); trail.forEach((p, i) => tr.set(p, i * 4)); gl.uniform4fv(u.uSh, sh); gl.uniform4fv(u.uTrail, tr); gl.uniform3fv(u.uMid, S.mid); if (u.uWet) gl.uniform3fv(u.uWet, rgb(P.acid[200])); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1i(u.uRig, 0); gl.uniformMatrix4fv(u.uM, false, M4.t(S.mid[0], 0, S.mid[2])); draw(ME.pad); gl.depthMask(true); gl.disable(gl.BLEND); }

            const HM = HEAD_M, soft = peel < 2, skin = [];
            if (peel === 0) skin.push([ME.head, 0, 1, HM], [ME.ears, 2, 0, HM], [ME.lids, 4, 0, HM]);
            if (peel === 1) skin.push([ME.flesh, 10, 0, ID, 0], [ME.head, 10, 1, HM, 1]);
            if (peel >= 2) skin.push([ME.bones, 9, 0, ID, 0], [ME.skull, 9, 1, HM, 1]); if (peel === 2) skin.push([ME.organs, 8, 0, ID]);
            // Закрытый рот зубов не кажет: кончики прошли бы сквозь губу.
            if (peel || F.jaw > 0.03 || Math.max(F.snL, F.snR) > 0.5) skin.push([ME.teeth, 5, 1, HM]); if (peel < 3) skin.push([ME.tongue, 6, 0, HM]); 
            // 2. Толстый контур.
            const ink = (far, wd, a) => { if (peel === 0) for (const pr of [KHULL, SHULL]) { const k = use(pr); gl.uniform1f(k.uHull, wd * px); gl.uniform1f(k.uFar, far); gl.uniform1f(k.uPull, far ? 0 : 0.00002); gl.uniform3fv(k.uInk, INK); gl.uniform1f(k.uA, a); gl.uniform1f(k.uCut, -99); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniformMatrix4fv(k.uM, false, HM); if (pr === KHULL) draw(kin); else kin.swim(); } const u = use(HULL); gl.uniform1f(u.uHull, wd * px); gl.uniform1f(u.uFar, far); gl.uniform1f(u.uPull, far ? 0 : 0.00002); gl.uniform3fv(u.uInk, INK); gl.uniform1f(u.uA, a); gl.uniform1f(u.uCut, -99); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); for (const s of skin) { gl.uniform1f(u.uCut, peel === 0 && s[0] === ME.head ? -0.5 : -99); part(u, s[0], 0, s[2], s[3]); } gl.disable(gl.CULL_FACE); };
            if (st.out) { gl.depthMask(false); ink(1, st.out, 1); gl.depthMask(true); }
            // 3. Кожа.
            { const u = use(PAINT); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); for (const s of skin) part(u, ...s); if (peel === 0) { const k = use(KPAINT); gl.uniform1i(k.uMat, 1); gl.uniformMatrix4fv(k.uM, false, HM); draw(kin); const z = use(SPAINT); gl.uniform1i(z.uMat, 13); gl.uniformMatrix4fv(z.uM, false, HM); kin.swim(); gl.useProgram(PAINT.p); } gl.disable(gl.CULL_FACE);
              if (peel < 3 || 1) H.EYES.forEach((e, i) => { const g = gazeOf(e, i), up = (i ? F.upR : F.upL) * (1 - F.blink); gl.uniform4f(u.uBall, ...e.c, e.r); gl.uniform4f(u.uGaze, ...g, clamp(F.pup, 0.3, 1.7)); gl.uniform4f(u.uEye, i * 11 + 3, peel ? 2 : Math.sin(clamp(-0.34 + 1.42 * up + F.gy * 0.18, -0.4, 1.4)) + 0.02, 0, 0); gl.uniformMatrix3fv(u.uEyeM, false, [...e.s, ...e.u, ...e.f]); part(u, ME.eye, 3, 2, HM); }); }
            // 4. Тонкий контур.
            if (st.in) ink(0, st.in, 1);
            // 5. Щетина.
            if (peel === 0) { const u = use(PAINT); gl.uniform1i(u.uMat, 7); gl.uniform1f(u.uHair, 1); part(u, ME.hair, 7, 3, HM); gl.uniform1f(u.uHair, 0); }
            if (soft && ME.drool.n) { const u = use(PAINT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); part(u, ME.drool, 12, 0, HM); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); }
            // Призрак кожи поверх органов и костей: видно, где что лежало.
            if (peel >= 2) { const u = use(PAINT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); part(u, ME.skin, 11, 0, ID); part(u, ME.head, 11, 1, HM); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); }
            // Рисунок — на бумагу.
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER, pg.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, pg.f2); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, pg.t); use(PAGE); draw(ME.pad); gl.enable(gl.DEPTH_TEST);
            gl.bindVertexArray(null); S.frames++;
        };

        // ---------- ПАЛЕЦ ----------
        // Луч из точки экрана (0…1) в кольца и голову.
        S.ray = (x, y) => { const nx = (x * 2 - 1) / PM[0], ny = (1 - y * 2) / PM[5], r = i => [V4[i], V4[4 + i], V4[8 + i]], t = [V4[12], V4[13], V4[14]], o = [0, 1, 2].map(i => -(V4[i * 4] * t[0] + V4[i * 4 + 1] * t[1] + V4[i * 4 + 2] * t[2])), d = V.norm(V.add(V.add(V.mul(r(0), nx), V.mul(r(1), ny)), V.mul(r(2), -1))); return { o, d }; };
        S.pick = (x, y) => { const { o, d } = S.ray(x, y); let best = null; const ball = (c, r, i) => { const e = V.sub(c, o), b = V.dot(e, d), q = V.dot(e, e) - b * b; if (q < r * r) { const t = b - Math.sqrt(r * r - q); if (!best || t < best.t) best = { t, i, p: V.mad(o, d, t), d }; } }; sim.ring.forEach((r, i) => ball(r.c, r.r * 1.05, i)); ball(sim.head.c, 0.62, -1); ball(V.add(sim.head.c, V.mul(sim.head.Z, 0.7)), 0.36, -1); return best; };
        S.poke = (hit, k = 1) => { sim.push(hit.p, V.norm(V.add(hit.d, [0, 0.15, 0])), 3.2 * k); if (hit.i < 0) { jv = V.mad(jv, [V.dot(hit.d, sim.head.X), 0.4, V.dot(hit.d, sim.head.Z)], 3 * k); S.blink = 1.6; for (const e of earV) { e[0] += 4 * k; e[1] -= 3 * k; } sqv -= 1.6 * k; } else S.blink = Math.max(S.blink, 0.8); };
        // Взгляд за пальцем: куда показали на экране — туда и косится.
        S.lookAt = (x, y) => { if (x == null) { S.gaze = null; return; } const { o, d } = S.ray(x, y), h = sim.head, n = [-V4[2], -V4[6], -V4[10]], far = V.mad(h.c, n, -3), t = V.dot(V.sub(far, o), n) / V.dot(d, n), v = V.sub(V.mad(o, d, t), V.mad(h.c, h.Y, 0.4)), q = V.norm([V.dot(v, h.X), V.dot(v, h.Y), V.dot(v, h.Z)]); S.gaze = [clamp(Math.atan2(q[0], Math.max(0.15, q[2])) / 0.62, -1.15, 1.15), clamp(Math.asin(q[1]) / 0.5, -1, 1)]; };
        S.destroy = () => { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
        return S;
    }
    return { create, STYLES };
})();
if (typeof window !== 'undefined') window.Worm3D = Worm3D;
