// ================= ГНЕВ: ПЛОТЬ НА ВИДЕОКАРТЕ =================
// Рисует переход гнева (wrath-gore-veil.js): волокна — ленты с испечённой
// картинкой, которую тянет и гнёт сетка (wrath-gore-strands.js решает, куда).
//
// ---------- КАК ПЛОТЬ СРАСТАЕТСЯ ----------
// Прозрачность в картинке волокон — не край, а расстояние до него: на кромке
// ровно половина, дальше плавно до нуля (tools/gore-bake/strands.js). Ленты
// одного плана складываются на своём холсте, и только потом всё, что ниже
// половины, отрезается. Две кромки рядом в сумме дают больше половины — между
// ними сама вырастает перемычка, а при разрыве так же сама истончается.
//
// ---------- ПЛАНЫ ----------
// Их три: задний с подстилкой, средний, передний. Каждый отрезается отдельно и
// роняет тень на то, что под ним, поэтому видно, что волокна идут на разной
// глубине. Поверх мяса — рамка сеткой (на входе она наползает кусками), поверх
// всего — кожа (wrath-gore-skin.js).
const GoreGL = {
    VS: 'attribute vec2 p;attribute vec2 t;attribute vec4 c;varying highp vec2 v;varying lowp vec4 k;uniform vec4 m;void main(){v=t;k=c;gl_Position=vec4(p*m.xy+m.zw,0.,1.);}',
    // Лента: картинка уже умножена на прозрачность. Растянутая жила втрое уже
    // своей картинки — по одной пробе на точку она рябит бисером, поэтому четыре.
    FS: `#extension GL_OES_standard_derivatives : enable
precision highp float;varying highp vec2 v;varying lowp vec4 k;uniform sampler2D T;
void main(){
#ifdef GL_OES_standard_derivatives
vec2 a=dFdx(v)*.25,b=dFdy(v)*.25;
vec4 c=.25*(texture2D(T,v+a*1.5+b*.5)+texture2D(T,v-a*.5+b*1.5)+texture2D(T,v-a*1.5-b*.5)+texture2D(T,v+a*.5-b*1.5));
#else
vec4 c=texture2D(T,v);
#endif
gl_FragColor=vec4(c.rgb*k.rgb*k.a,c.a*k.a);}`,
    // Подстилка: сплошное мясо, которое есть там, где поле f выше порога q.x.
    // Поле растёт к краям и изрезано волокнами вдоль тяги и пятнами: порог
    // ползёт — подстилка затягивается от краёв кружевом, а не сплошной стеной.
    BED: `precision highp float;varying highp vec2 v;uniform sampler2D T,N;uniform vec4 q;
void main(){vec2 d=v*2.-1.;vec2 a=abs(d);float D=pow(a.x*a.x*a.x+a.y*a.y*a.y,.3333);
float w=atan(d.y,d.x)/6.28318;
float n=texture2D(N,vec2(w*5.,D*.35+.1)).r,s=texture2D(N,vec2(v.x*.9+.08*sin(v.y*9.),v.y*5.5)+.37).r;
float f=D+(n-.5)*.55+(s-.5)*.95-q.x;
float e=clamp(f*7.+.5,0.,1.);
vec4 c=texture2D(T,(v-.5)/q.y+.5);
gl_FragColor=vec4(c.rgb*mix(.35,1.,smoothstep(0.,.3,f))*q.z*e,e);}`,
    // Сведение плана: отрезать, скруглить кромку светом слева сверху, уронить тень.
    MIX: `precision highp float;varying highp vec2 v;uniform sampler2D T;uniform vec4 o;uniform vec4 h;
void main(){vec4 c=texture2D(T,v);float e=smoothstep(.44,.56,c.a);
vec2 g=vec2(texture2D(T,v+vec2(o.x,0.)).a-texture2D(T,v-vec2(o.x,0.)).a,texture2D(T,v+vec2(0.,o.y)).a-texture2D(T,v-vec2(0.,o.y)).a);
float l=dot(g,vec2(.53,-.85));
vec3 r=c.rgb/max(c.a,.02)*(o.z*(1.+.42*l))+vec3(.16,.09,.08)*pow(max(l,0.),3.);
float s=.5*(texture2D(T,v-h.xy).a+texture2D(T,v-h.xy*.6).a);
float b=h.z*smoothstep(.25,.85,s)*(1.-e);
gl_FragColor=vec4(r*e,e+b);}`,

    // Сведение плёнки: она полупрозрачна сама, резать её нечего — только тень вниз.
    FILM: `precision highp float;varying highp vec2 v;uniform sampler2D T;uniform vec4 h;
void main(){vec4 c=texture2D(T,v);float s=.5*(texture2D(T,v-h.xy).a+texture2D(T,v-h.xy*.5).a);gl_FragColor=vec4(c.rgb,c.a+h.z*s*(1.-c.a));}`,

    make(cv, imgs) {
        const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
        if (!gl) return null;
        gl.getExtension('OES_standard_derivatives');
        const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
        const prog = (vs, fs, attrs, names) => {
            const p = gl.createProgram();
            gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
            attrs.forEach((n, i) => gl.bindAttribLocation(p, i, n));
            gl.linkProgram(p);
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn('[Гнев] шейдер перехода', gl.getProgramInfoLog(p)); return null; }
            const u = { p }; names.forEach(n => { u[n] = gl.getUniformLocation(p, n); });
            return u;
        };
        const own = (fs, names) => prog(this.VS, fs, ['p', 't', 'c'], names);
        const S = own(this.FS, ['T', 'm']), B = own(this.BED, ['T', 'N', 'q', 'm']), X = own(this.MIX, ['T', 'o', 'h', 'm']), Y = own(this.FILM, ['T', 'h', 'm']);
        if (!S || !B || !X || !Y) return null;
        const tex = (src, wrap) => {
            const t = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
            if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
            [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
            return t;
        };
        // Рамка — в той же плотности, что и волокна: двойная стоила бы вдвое
        // больше памяти, а в конце хода её всё равно сменяет рамка окна.
        const small = document.createElement('canvas');
        small.width = imgs.bed.naturalWidth; small.height = imgs.bed.naturalHeight;
        small.getContext('2d').drawImage(imgs.rim, 0, 0, small.width, small.height);
        const R = { gl, T: { rim: tex(small), bed: tex(imgs.bed), strands: tex(imgs.strands), noise: tex(this.noise(), gl.REPEAT) }, w: 0, h: 0 };
        small.width = small.height = 0;
        const flat = tex(null), fb = gl.createFramebuffer();
        const vb = gl.createBuffer(), ib = gl.createBuffer(), full = gl.createBuffer();
        const V = new Float32Array(8 * 16000), I = new Uint16Array(6 * 16000);
        let vn = 0, n = 0;
        gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V.byteLength, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I.byteLength, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, full);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        [0, 1, 2].forEach(i => gl.enableVertexAttribArray(i));
        const bind = (b) => {
            gl.bindBuffer(gl.ARRAY_BUFFER, b);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 8); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
        };
        const use = (p, t) => { gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.T, 0); };
        const quad = () => { bind(full); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
        R.prog = prog; R.tex = tex;
        R.size = (w, h) => {
            if (R.w === w && R.h === h) return;
            R.w = cv.width = w; R.h = cv.height = h;
            gl.bindTexture(gl.TEXTURE_2D, flat);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, flat, 0);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, w, h);
        };
        R.clear = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
        // Вершина ленты; пара вершин на сечение, сечения сшиваются в quads().
        R.v = (x, y, u, w, r, g, b, a) => { const o = vn * 8; V[o] = x; V[o + 1] = y; V[o + 2] = u; V[o + 3] = w; V[o + 4] = r; V[o + 5] = g; V[o + 6] = b; V[o + 7] = a; return vn++; };
        R.t = (a, b, c) => { I[n++] = a; I[n++] = b; I[n++] = c; };
        R.room = (k) => vn + k < 15900;
        const flush = (t) => {
            if (!n) { vn = 0; return; }
            use(S, t);
            gl.uniform4f(S.m, 2 / STAGE_W, -2 / STAGE_H, -1, 1);
            bind(vb);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, V.subarray(0, vn * 8));
            gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, I.subarray(0, n));
            gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0);
            vn = n = 0;
        };
        // План: draw() кладёт ленты; bed = [порог, растяжка, яркость] — подстилка под ними.
        R.plane = (draw, bed, light, dx, dy, dark) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
            if (bed) {
                use(B, R.T.bed);
                gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.T.noise); gl.uniform1i(B.N, 1);
                gl.uniform4f(B.q, bed[0], bed[1], bed[2], 0); gl.uniform4f(B.m, 2, -2, -1, 1);
                quad();
            }
            draw();
            const any = n > 0;
            flush(R.T.strands);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            if (!any && !bed) return;
            use(X, flat);
            // Холст плана лежит вверх ногами относительно картинок: сетка кладёт
            // y вниз, а текстура читается снизу, поэтому v идёт как есть.
            gl.uniform4f(X.m, 2, 2, -1, -1);
            gl.uniform4f(X.o, 2.4 / STAGE_W, 2.4 / STAGE_H, light, 0);
            gl.uniform4f(X.h, dx / STAGE_W, -dy / STAGE_H, dark, 0);
            quad();
        };
        // Кожа: draw() рисует её на холст плана, дальше — на экран с тенью.
        R.film = (draw, dx, dy, dark) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
            draw();
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            use(Y, flat);
            gl.uniform4f(Y.m, 2, 2, -1, -1); gl.uniform4f(Y.h, dx / STAGE_W, -dy / STAGE_H, dark, 0);
            quad();
        };
        R.rim = (draw) => { draw(); flush(R.T.rim); };
        R.lost = () => gl.isContextLost();
        R.skin = GoreSkin.make(R, imgs);      // null — переход идёт на одном мясе
        return R;
    },

    // Плитка шума для подстилки: два слоя пятен, края сходятся.
    noise() {
        const n = 128, c = document.createElement('canvas'), r = WrathGore.rng(5), g = (c.width = c.height = n, c.getContext('2d')), D = g.createImageData(n, n);
        const grid = k => { const a = Array.from({ length: k * k }, r); return (x, y) => { x *= k / n; y *= k / n; const i = x | 0, j = y | 0, s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), q = (p, o) => a[(o % k) * k + p % k]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
        const A = grid(8), B = grid(16), C = grid(32);
        for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) { D.data[o] = D.data[o + 1] = D.data[o + 2] = 255 * (A(x, y) * 0.5 + B(x, y) * 0.32 + C(x, y) * 0.18); D.data[o + 3] = 255; }
        g.putImageData(D, 0, 0);
        return c;
    }
};
