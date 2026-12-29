// ================= ГНЕВ: КОЖА ПОВЕРХ МЯСА =================
// Самый верхний слой перехода (wrath-gore-veil.js): тонкая, на просвет, кожа
// цвета свиночервя. Последней затягивается и первой рвётся. Просьба игрока:
// вести себя она должна не как мясо, а как ткань, которую рвут. Лежит она на
// весь экран, поверх рамки: разрыв её и оголяет.
//
// ---------- СИМУЛЯЦИЯ ЗАПЕЧЕНА ----------
// Натянутая сетка с трещинами посчитана заранее (tools/gore-bake/skin-tear.js):
// здесь только кадры — где каждый из трёх тысяч узлов. Видеокарта сама смешивает два
// соседних кадра, код за кадр меняет одно число. Записей две:
//   tear — кожа лопается в нескольких местах, рвётся, куски падают;
//   grow — задом наперёд: из-за края экрана лезут лоскуты, цепляются, дыры стягиваются.
// Обе начинаются с целой кожи, на ней запись и меняется.
//
// ---------- КРАЙ ДЫРЫ ----------
// У узла есть w: 1 — цело, ниже половины — дыра. Граница проходит по половине
// ВНУТРИ треугольника, поэтому край дыры гладкий, а не лесенкой сетки; шум
// добавляет ему рванины, полоса вдоль — завёрнутую кромку с кровью.
const GoreSkin = {
    VS: `attribute vec2 r;attribute vec2 p0;attribute vec4 q0;attribute vec2 p1;attribute vec4 q1;
uniform vec4 m;uniform vec4 g;uniform float f;varying highp vec2 v;varying highp vec4 k;
void main(){vec4 q=mix(q0,q1,f);vec2 p=mix(p0,p1,f)/g.x-g.y;v=r;
k=vec4(q.x*(g.w-g.z)+g.z,q.y*3.1875+.25,(q.zw*1.0625-.5)*2.);
gl_Position=vec4(p*m.xy+m.zw,0.,1.);}`,
    FS: `#extension GL_OES_standard_derivatives : enable
precision highp float;varying highp vec2 v;varying highp vec4 k;uniform sampler2D T,N;uniform float u;uniform vec3 thin,rim,cut,wet;
void main(){
float n=texture2D(N,v*vec2(6.,13.)).r-.5;
float f=k.x-.5+n*.34;
if(f<-.6)discard;
#ifdef GL_OES_standard_derivatives
float d=f/(length(vec2(dFdx(k.x),dFdy(k.x)))+.0004);
#else
float d=f*30.*u;
#endif
float c=clamp(d+.5,0.,1.),e=max(d,0.)/u;
vec4 t=texture2D(T,v);vec3 a=t.rgb/max(t.a,.02);
float s=clamp((k.y-1.)*.55,0.,1.),z=clamp((1.-k.y)*1.5,0.,1.);
// Натянутая — бледнее и прозрачнее, ссохшаяся — плотная и в складках.
float o=t.a*mix(1.,.62,s)+z*.3;
a=mix(a,thin,s*.45);
float w=texture2D(N,v*vec2(3.,8.)+k.zw*.1).r-texture2D(N,v*vec2(3.,8.)+vec2(.012,.02)).r;
float l=1.+z*w*4.5-dot(k.zw,vec2(.5,.7))*.8;
vec3 h=normalize(vec3(k.zw+vec2(w*z*2.),1.));
float g=pow(max(dot(h,normalize(vec3(-.38,-.52,1.5))),0.),60.)*(.1+.5*z);
a=a*l+wet*g;
// Кромка: снаружи кровь, следом светлый завёрнутый край, за ним тень.
float r1=exp(-e*e/3.2),r2=exp(-(e-3.)*(e-3.)/3.),r3=exp(-(e-7.)*(e-7.)/14.);
a=mix(a,cut,r1*.85);a=mix(a,rim*(1.05+n*.4),r2*.75);a*=1.-r3*.22;
o=clamp(o+r1*.5+r2*.4,0.,.97)*c;
gl_FragColor=vec4(clamp(a,0.,1.)*o,o);}`,

    // Кадры записи из картинки: разница с прошлым кадром, x и y по два байта.
    // Браузер вправе вернуть пиксели чуть не теми (защита от слежки подмешивает
    // шум), а тут один битый байт — клочья по всему экрану. Поэтому сумма: не
    // сошлась — null, и переход идёт на одном мясе.
    unpack(im) {
        const K = GORE_SKIN, n = K.cols * K.rows, c = document.createElement('canvas'), g = (c.width = n, c.height = K.frames * 3, c.getContext('2d', { willReadFrequently: true }));
        g.drawImage(im, 0, 0);
        const D = g.getImageData(0, 0, n, K.frames * 3).data, buf = new ArrayBuffer(n * K.frames * 8), P = new Int16Array(buf), B = new Uint8Array(buf);
        c.width = c.height = 0;
        let sum = 0, want = 0;
        for (let i = 0; i < D.length; i += 4) for (let q = 0; q < 3; q++) { let v = D[i + q]; const k = i / 4 - 2 * n; if (q === 2 && k >= 0 && k < 4) { want |= v << k * 8; v = 0; } sum = Math.imul(sum, 31) + v | 0; }
        if (sum !== want) return null;
        for (let f = 0; f < K.frames; f++) for (let k = 0; k < n; k++) {
            const a = (f * 3 * n + k) * 4, b = a + n * 4, e = b + n * 4, o = (f * n + k) * 8, w = o - n * 8, q = o >> 1, was = f > 0;
            P[q] = (was ? P[w >> 1] : 0) + (D[a] << 8 | D[a + 1]);
            P[q + 1] = (was ? P[(w >> 1) + 1] : 0) + (D[a + 2] << 8 | D[b]);
            B[o + 4] = (was ? B[w + 4] : 0) + D[b + 1]; B[o + 5] = (was ? B[w + 5] : 0) + D[b + 2];
            B[o + 6] = (was ? B[w + 6] : 0) + D[e]; B[o + 7] = (was ? B[w + 7] : 0) + D[e + 1];
        }
        return buf;
    },

    make(R, imgs) {
        const gl = R.gl, K = GORE_SKIN, n = K.cols * K.rows, pr = R.prog(this.VS, this.FS, ['r', 'p0', 'q0', 'p1', 'q1'], ['T', 'N', 'm', 'g', 'f', 'u', 'thin', 'rim', 'cut', 'wet']);
        if (!pr) return null;
        const buf = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
        const S = { pr, tex: R.tex(imgs.skin), n, clip: {} };
        for (const c of ['tear', 'grow']) {
            const raw = this.unpack(imgs['skin-' + c]);
            if (!raw) return null;
            const P = new Int16Array(raw), r = new Float32Array(n * 2);
            for (let k = 0; k < n; k++) { r[k * 2] = (P[k * 4] / K.unit - K.pos - K.x0) / (K.dx * (K.cols - 0.5)); r[k * 2 + 1] = (P[k * 4 + 1] / K.unit - K.pos - K.y0) / (K.dy * (K.rows - 1)); }
            S.clip[c] = { rest: buf(gl.ARRAY_BUFFER, r), all: buf(gl.ARRAY_BUFFER, raw) };
        }
        const I = [];
        for (let j = 0; j < K.rows - 1; j++) for (let i = 0; i < K.cols - 1; i++) { const a = j * K.cols + i, b = a + 1, c = a + K.cols, d = c + 1; if (j & 1) I.push(a, b, d, a, d, c); else I.push(a, b, c, b, d, c); }
        S.idx = buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)); S.count = I.length;
        return S;
    },

    // gone: 0 — кожа цела, 1 — её нет.
    draw(R, clip, gone) {
        const S = R.skin, gl = R.gl, K = GORE_SKIN, p = S.pr, C = S.clip[clip], last = K.last[clip], at = Math.max(0, Math.min(1, gone)) * last, i = Math.min(last - 1, Math.floor(at)), size = S.n * 8;
        const hex = c => [1, 3, 5].map(q => parseInt(c.substr(q, 2), 16) / 255), P = PALETTE.wrathGore.skin;
        gl.useProgram(p.p);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.T.noise); gl.uniform1i(p.N, 1);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.uniform1i(p.T, 0);
        gl.uniform4f(p.m, 2 / STAGE_W, -2 / STAGE_H, -1, 1); gl.uniform4f(p.g, K.unit, K.pos, K.wMin, K.wMax);
        gl.uniform1f(p.f, at - i); gl.uniform1f(p.u, R.w / STAGE_W);
        for (const c of ['thin', 'rim', 'cut', 'wet']) gl.uniform3fv(p[c], hex(P[c]));
        gl.enableVertexAttribArray(3); gl.enableVertexAttribArray(4);
        gl.bindBuffer(gl.ARRAY_BUFFER, C.rest); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, C.all);
        [0, 1].forEach(q => { const o = (i + q) * size; gl.vertexAttribPointer(1 + q * 2, 2, gl.SHORT, false, 8, o); gl.vertexAttribPointer(2 + q * 2, 4, gl.UNSIGNED_BYTE, true, 8, o + 4); });
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.idx);
        gl.drawElements(gl.TRIANGLES, S.count, gl.UNSIGNED_SHORT, 0);
        gl.disableVertexAttribArray(3); gl.disableVertexAttribArray(4);
    }
};
