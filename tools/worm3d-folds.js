// Ломается ли кожа лица (грузит tools/worm3d.html, зовёт test-worm3d.js).
// Настоящий шейдер мышц гоняется по вершинам головы без рисования, и
// считается два числа на каждое лицо:
//   least — насколько сжат самый сжатый кусочек. Ноль и меньше — кожа вывернута
//           наизнанку, прошла сквозь себя;
//   broken — рёбер сетки, сложенных пополам там, где в покое было гладко.
// Глаз видит это как скомканные складки; сами складки нарисованы и не в счёт.
window.folds = (moods, force = 1) => {
    const H = Worm3DHead, { V } = Worm3DSim, gl = document.createElement('canvas').getContext('webgl2'), own = W.gl, real = own.uniform4fv.bind(own); let E = null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, H.RIG + `layout(location=0) in vec3 aP; layout(location=1) in float aJ; out vec3 oP; out float oD;
void main(){ const float e = .004; const vec2 k = vec2(e,0); oP = rig(aP,aJ); oD = dot(cross(rig(aP+k.xyy,aJ)-rig(aP-k.xyy,aJ),rig(aP+k.yxy,aJ)-rig(aP-k.yxy,aJ)),rig(aP+k.yyx,aJ)-rig(aP-k.yyx,aJ))/(8.*e*e*e); gl_Position = vec4(0); }`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'out vec4 o; void main(){ o = vec4(0); }')); gl.transformFeedbackVaryings(pr, ['oP', 'oD'], gl.INTERLEAVED_ATTRIBS); gl.linkProgram(pr); gl.useProgram(pr);
    const { v, i } = H.bake().skin, n = v.length / 13, T = i.length / 3, out = gl.createBuffer(), u = s => gl.getUniformLocation(pr, s);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); [[0, 3, 0], [1, 1, 36]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 52, o); });
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out); gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, n * 16, gl.DYNAMIC_READ); gl.uniform1f(u('uOpen'), H.OPEN); gl.uniform3fv(u('uHinge'), H.HINGE); gl.enable(gl.RASTERIZER_DISCARD);
    const run = e => { gl.uniform4fv(u('uE'), e); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback(); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out); const r = new Float32Array(n * 4); gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, r); return r; };
    const at = (r, w, k) => [r[k * w], r[k * w + 1], r[k * w + 2]], faces = (r, w) => Array.from({ length: T }, (_, t) => { const [a, b, c] = [0, 1, 2].map(k => at(r, w, i[t * 3 + k])); return V.norm(V.cross(V.sub(b, a), V.sub(c, a))); });
    // Ребро, две его грани; внутренность пасти не в счёт — там губы и смыкаются.
    const pair = new Map(), calm = faces(v, 13); for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { const a = i[t * 3 + k], b = i[t * 3 + (k + 1) % 3]; if (v[a * 13 + 11] > 0.3 || v[b * 13 + 11] > 0.3) continue; const q = a < b ? a * 65536 + b : b * 65536 + a; if (pair.has(q)) pair.get(q).push(t); else pair.set(q, [t]); }
    const edges = [...pair.values()].filter(e => e.length > 1 && V.dot(calm[e[0]], calm[e[1]]) > 0.85), res = {};
    own.uniform4fv = (l, a) => { if (a.length === 24) E = Array.from(a); return real(l, a); };
    for (const m of moods) { for (let k = 0; k < 2; k++) shot({ w: 60, h: 60, mood: m, steps: 20 }); const e = E.slice(); for (let k = 4; k < 13; k++) e[k] *= force; const r = run(e), f = faces(r, 4); let least = 9; for (let k = 0; k < n; k++) if (v[k * 13 + 11] < 0.5) least = Math.min(least, r[k * 4 + 3]); res[m] = { least, broken: edges.filter(q => V.dot(f[q[0]], f[q[1]]) < 0.35).length }; }
    delete own.uniform4fv; return res;
};
