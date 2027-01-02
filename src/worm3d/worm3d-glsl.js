// ================= 3D-ЧЕРВЬ: ШЕЙДЕРЫ =================
// Из чего складывается «это нарисовано», а не «это 3D». По силе действия:
//
// 1. СВЕТ НА ЛИСТЕ. Источник прибит не к миру, а к экрану: сверху-слева.
//    Художник, рисуя десять ракурсов, на каждом листе кладёт тень одинаково.
//    Как только тень едет по телу вслед за камерой — глаз видит 3D.
// 2. СТУПЕНИ ВМЕСТО ПЕРЕХОДА. Тень — одно пятно с чётким краем, а цвет её —
//    соседняя ступень рампы palette.js, не «тот же, но темнее».
// 3. ПЕРО. Контур — отдельная оболочка наизнанку (inverted hull), толще с
//    теневой стороны, с неровностью руки. Снаружи толстый, внутри тонкий.
// 4. ШТРИХ. Край тени не ровный, а «расчёсан» — клинышки вдоль света. Одна
//    треугольная волна, сдвигающая порог: бесплатно.
// 5. МАЗКИ. Черты лица — ленты, всегда повёрнутые к зрителю.
// 6. КАДРЫ. Поза меняется 12 раз в секунду, вместе с ней чуть дрожит линия:
//    каждый кадр — как бы новый рисунок. Это уже в worm3d-gl.js.

const Worm3DGLSL = (() => {
    const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
    const NOISE = `
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
    // ---------- ТЕЛО: ОБТЯЖКА ----------
    // (кольцо, угол) → точка кожи. Луч от позвоночника наружу до гладкого
    // объединения шаров: сколько ни гни, вершины лежат ровно на коже, даже
    // когда соседние кольца на сгибе перехлестнулись.
    const BODY = `
uniform vec4 uBall[10]; uniform float uBk[10]; uniform float uFloor;
uniform sampler2D uRing, uTone;
float sdBody(vec3 p){ float m = 1e9;
  for (int i = 0; i < 10; i++){ float q = length(p - uBall[i].xyz) - uBall[i].w, k = uBk[i];
    float h = max(k - abs(m - q), 0.) / k; m = min(m, q) - h*h*k*.25; } return m; }
vec4 ringRow(float r, int row){ int a = int(floor(r)); float f = r - float(a);
  vec4 x = texelFetch(uRing, ivec2(a, row), 0); if (f < .001) return x;
  return mix(x, texelFetch(uRing, ivec2(a + 1, row), 0), f); }
float tone1(int i, int m){ return texelFetch(uTone, ivec2((m + 8) % 8, clamp(i, 0, 9)), 0).r; }
// Рельеф мышц на коже: восемь валиков вокруг звена, пухнут от сокращения.
float bulge(float s, float th){
  float u = th / 6.2831853 * 8. - .5, m = floor(u), f = smoothstep(.3, .7, u - m); int i = int(floor(s + .5)), k = int(m);
  float c = mix(tone1(i, k), tone1(i, k + 1), f), w = cos((u - m) * 6.2831853) * .5 + .5, v = cos((s - floor(s + .5)) * 3.14159);
  return c * w * v * v; }
void bodyPt(float r, float th, out vec3 p, out vec3 n, out float s){
  vec4 C = ringRow(r, 0), X = ringRow(r, 1), Y = ringRow(r, 2), T = ringRow(r, 3); s = C.w;
  vec3 d = (normalize(X.xyz) * cos(th) + normalize(Y.xyz) * sin(th)) * X.w + T.xyz * Y.w;
  float t = .02; for (int i = 0; i < 10; i++) t -= sdBody(C.xyz + d * t);
  p = C.xyz + d * t; vec2 e = vec2(.006, -.006);
  n = normalize(e.xyy*sdBody(p+e.xyy) + e.yyx*sdBody(p+e.yyx) + e.yxy*sdBody(p+e.yxy) + e.xxx*sdBody(p+e.xxx));
  float b = bulge(s, th); p += n * b * .05;
  // Пол: прижатое брюхо уплощается, край мягко заворачивает.
  float lo = uFloor + .012, h = max(.10 - abs(p.y - lo), 0.) / .10; if (uFloor > -90.) p.y = max(p.y, lo) + h*h*.10*.25; }
`;
    const VS = (body, hull) => HEAD + (body ? '#define BODY\n' : '') + NOISE + (body ? BODY : '') + `
uniform mat4 uV, uP, uM; uniform vec2 uRes; uniform vec3 uL;
uniform float uBoil; uniform vec4 uInkW; // толщина (в единицах), каллиграфия, неровность, минимум в пикселях
uniform float uFar, uPpu, uPull;
in vec3 aPos;
#ifndef BODY
in vec3 aN; in vec3 aSn; in vec4 aA;
#endif
out vec3 vP, vN, vSN, vO; out vec4 vA; out vec3 vW;
void main(){
#ifdef BODY
  vec3 p, n; float s; bodyPt(aPos.x, aPos.y, p, n, s); vec4 a = vec4(s, aPos.y, 0., 0.); vec3 sn = n; mat4 mv = uV; vW = p;
#else
  vec3 p = aPos, n = aN, sn = aSn; vec4 a = aA; mat4 mv = uV * uM; vW = (uM * vec4(p,1.)).xyz;
#endif
  vO = p; vA = a; vec4 q = mv * vec4(p, 1.); vP = q.xyz;
  mat3 r = mat3(mv); vN = normalize(r * n); vSN = normalize(r * sn);
` + (hull ? `  q.z += uPull; // линия чуть впереди своей глубины: иначе на стыке частей её съедает сосед
` : '') + `  gl_Position = uP * q;
` + (hull ? `
  vec2 d = vN.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0.);
  // Нажим пера: с теневой стороны линия толще, на свету почти исчезает.
  float k = 1. - uInkW.y * dot(d, normalize(uL.xy));
  k *= 1. + uInkW.z * (noise(p * 3.1 + uBoil) - .5) * 2. + uInkW.z * .5 * (noise(p * 11. - uBoil) - .5);
  float w = max(uInkW.x * uPpu * k, uInkW.w);
  gl_Position.xy += d * w * 2. / uRes * gl_Position.w;
  if (uFar > .5) gl_Position.z = gl_Position.w * .99995;
` : '') + `}`;

    // Изнанка, чья нормаль смотрит НА зрителя, — не контур, а складка сетки на
    // сгибе: без проверки она ложилась чёрным клином.
    const FS_INK = HEAD + `uniform vec4 uInk; in vec3 vN; out vec4 o; void main(){ if (vN.z > .2) discard; o = vec4(uInk.rgb, 1.); }`;

    const FS = (body) => HEAD + (body ? '#define BODY\n' : '') + NOISE + `
in vec3 vP, vN, vSN, vO; in vec4 vA; in vec3 vW; out vec4 o;
uniform int uKind; uniform vec3 uL, uFlesh[5], uInk3, uMat[27], uExtra[6];
uniform vec4 uBall[10]; uniform mat4 uV; uniform vec2 uRes;
uniform vec4 uTh;      // пороги: тень, глубокая тень, свет, блик
uniform vec4 uSt;      // сила ступеней: тень, глубокая, свет, отражённый свет
uniform vec4 uHt;      // штрих: расчёска края, шаг, тушь, изгиб по форме
uniform vec4 uMix;     // мягкость (0 ступени … 1 градиент), неровность края, глянец, обычное 3D
uniform vec3 uHeadC; uniform float uSeeThru, uBoil; uniform sampler2D uInside;
uniform mat4 uToHead; uniform vec4 uEye[2]; uniform vec3 uGaze; uniform float uBlink, uPaint;
float aa(float e, float x){ float w = fwidth(x) * .7 + 1e-5; return smoothstep(e - w, e + w, x); }
float tri(float x){ return abs(fract(x) - .5) * 2.; }
vec3 ramp(float c){ c = clamp(c, 0., 4.); int i = int(min(floor(c), 3.)); return mix(uFlesh[i], uFlesh[i+1], c - float(i)); }
struct Sh { float d, ink, sh, hi; };
// Светотень в ступенях рампы: + темнее, − светлее.
Sh shade(vec3 n, float occ){
  Sh r; vec2 ld = normalize(uL.xy), lp = vec2(ld.y, -ld.x);
  float u = dot(vP.xy, lp) / uHt.y + n.z * uHt.w + (noise(vO * 2.3) - .5) * .5;
  float t = tri(u), L = dot(n, uL) + (noise(vO * 2.7 + 3.) - .5) * uMix.y;
  L = mix(L, min(L, uTh.x - .22), occ);
  float f = (t - .5) * uHt.x, s1 = 1. - aa(uTh.x, L + f), s2 = 1. - aa(uTh.y, L + f), hi = aa(uTh.z, L + f * .4);
  float soft = -(L - .32) * 1.05;
  float rim = aa(.80, 1. - n.z + f * .25) * aa(.02, -dot(n.xy, ld)) * s1;
  r.d = mix(s1 * uSt.x + s2 * uSt.y - hi * uSt.z, soft, uMix.x) - rim * uSt.w; r.sh = s1; r.hi = hi;
  // Тушь: тот же штрих, но краской — чем глубже тень, тем шире линия.
  float dk = clamp((uTh.x + .12 - L) * .95, 0., .8);
  r.ink = (1. - aa(dk, t)) * aa(.02, dk) * uHt.z;
  float t2 = tri(dot(vP.xy, ld) / uHt.y * .9 + n.z * uHt.w), d2 = clamp((uTh.y - L) * 1.1, 0., .6);
  r.ink = max(r.ink, (1. - aa(d2, t2)) * aa(.02, d2) * uHt.z * .8);
  return r; }
// Блик — серпом, вогнутым от света: кругляш читается пластиком, а серп —
// мазком белил по мокрому.
float gloss(vec3 n, float k){ vec3 h = normalize(uL + vec3(0., 0., 1.05)), h2 = normalize(h - vec3(uL.xy, 0.) * .15);
  float a = dot(n, h) + (noise(vO * 5.) - .5) * .010; k = 1. - (1. - k) * 1.7; return aa(k, a) * (1. - aa(k + (1. - k) * .06, dot(n, h2))); }
vec3 mat3t(int m, float d){ vec3 b = uMat[m*3+1]; return d > 0. ? mix(b, uMat[m*3+2], clamp(d, 0., 1.)) : mix(b, uMat[m*3], clamp(-d * 1.6, 0., 1.)); }
float ballShadow(vec3 p, vec3 c, float r){ vec3 d = c - p; float k = dot(d, uL); return k > 0. ? 1. - aa(r, length(d - uL * k)) : 0.; }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)); }
float ell(vec3 p, vec3 c, vec3 r){ p -= c; float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
// Кусок поля головы у висков (те же числа, что headSdf в worm3d-geo.js).
float skull(vec3 p){ float a = ell(p, vec3(0., .17, -.10), vec3(.80, .79, .84)), b = ell(p, vec3(0., -.19, -.02), vec3(.95, .60, .80)), h = max(.3 - abs(a - b), 0.) / .3; return min(a, b) - h*h*.3*.25; }
void main(){
  vec3 n = normalize(vN), sn = normalize(vSN), col; float occ = 0., see = 0.;
  if (uMix.w > .5) sn = n;
  if (uKind == 0) {                                   // ---- голова
    Sh s = shade(sn, ballShadow(vP, (uV * vec4(uHeadC + uExtra[5], 1.)).xyz, .30));
    float c = 1.08 + smoothstep(.5, 1.15, vO.z) * .22 + smoothstep(-.35, -.9, vO.y) * .22;
    // Тени под глазами — пятном с краем, а не дымкой.
    for (int i = 0; i < 2; i++) { vec2 e = (vO.xy - uEye[i].xy) / vec2(.30, .285); e.y += .12;
      c += (1. - aa(1., length(e) + (noise(vO * 9.) - .5) * .12)) * step(0., vO.z) * .42; }
    c += (noise(vO * 1.9) - .5) * uPaint;
    col = ramp(c + s.d); col = mix(col, ramp(max(0., c - 1.15)), gloss(sn, .985) * uMix.z * .55); col = mix(col, uInk3, s.ink);
  } else if (uKind == 1) {                            // ---- тело
    for (int i = 0; i < 5; i++) { float far = abs(vA.x - float(i)); if (far > 1.25) occ = max(occ, ballShadow(vP, (uV * vec4(uBall[i].xyz, 1.)).xyz, uBall[i].w * .96)); }
    occ = max(occ, ballShadow(vP, (uV * vec4(uHeadC + vec3(0., -.1, .1), 1.)).xyz, .88));
    Sh s = shade(sn, occ);
    float i = clamp(floor(vA.x), 0., 8.), f = vA.x - i, up = sin(vA.y);
    float rc[10] = float[10](1.15, 1.25, 1.65, 2., 2.75, 3.05, 3.45, 3.6, 3.75, 3.9);
    float c = mix(rc[int(i)], rc[int(i) + 1], smoothstep(.3, .7, f));
    c += smoothstep(.3, 1., up) * .22 - smoothstep(.2, 1., -up) * .18 + (noise(vO * 2.1) - .5) * uPaint;
    // Борозды между звеньями: видны в тени, на свету линия сходит на нет.
    float gr = abs(fract(vA.x) - .5), w = .05 * clamp(.25 - dot(sn, uL), 0., 1.);
    float groove = (1. - aa(w, gr)) * step(.012, w) * step(.6, vA.x) * step(vA.x, 6.);
    col = ramp(c + s.d);
    // ---- КОЖА ТОНКАЯ НЕ ВЕЗДЕ. Толщина — по месту на теле (живот
    // насквозь, хвост глухой) и по углу взгляда: вскользь луч идёт сквозь
    // кожу долго, поэтому у края живот снова непрозрачный.
    float th = smoothstep(2.1, 2.62, vA.x) * (1. - smoothstep(3.42, 3.85, vA.x));
    th = max(th, .30 * smoothstep(1.2, 1.9, vA.x) * (1. - smoothstep(4.1, 4.9, vA.x)));
    th *= 1. - .45 * smoothstep(.55, .98, up);
    float fz = (tri(dot(vP.xy, vec2(.7, .7)) / uHt.y) - .5) * uHt.x * .35;
    see = th * mix(smoothstep(.16, .62, n.z), .55 * aa(.34, n.z + fz) + .45 * aa(.55, n.z + fz), 1. - uMix.x) * uSeeThru;
    if (see > .003) {
      // Чуть преломляем: нутро за выпуклой стенкой, как в капле.
      vec4 in4 = texture(uInside, (gl_FragCoord.xy - n.xy * uRes.y * .004) / uRes);
      vec3 wet = mix(in4.rgb, ramp(c + .05 + s.d * .5), .30 + .12 * s.sh);
      col = mix(col, wet, see * in4.a);
    }
    col = mix(col, ramp(c + 1.15), groove * .7);
    col = mix(col, ramp(max(0., c - 1.3)), gloss(sn, .965) * uMix.z * .62); col = mix(col, uInk3, s.ink * (1. - see * .6));
  } else if (uKind == 2) {                            // ---- ухо
    Sh s = shade(sn, 0.); float c = 1.12 + (noise(vO * 2.5) - .5) * uPaint; float rho = vA.z;
    if (vA.w > 0.) { float e = rho + (noise(vO * 4.) - .5) * .03; c += (1. - aa(.74, e)) * .62; c -= (aa(.72, e) - aa(.765, e)) * .75; }
    col = ramp(c + s.d * .9); col = mix(col, uInk3, s.ink);
    // Корень уха: линия там, где хрящ входит в голову. Контура на этом стыке
    // нет (силуэт не рвётся), а на рисунке его всегда обводят.
    float rt = skull((uToHead * vec4(vO, 1.)).xyz);
    if (uPaint > 0.) { col = mix(col, ramp(c + .8), (1. - aa(.10, rt + (noise(vO * 7.) - .5) * .05)) * .55); col = mix(col, uInk3, 1. - aa(.020 + .012 * noise(vO * 5.), rt)); }
  } else if (uKind == 3) {                            // ---- глаз
    vec3 q = vec3(vA.xy, max(0., vA.z)); float a = length(q.xy - uGaze.xy * .42), lid = mix(.40, -1.05, uBlink);
    col = uExtra[0]; float shd = aa(lid - .26, q.y + .16 * q.x * q.x); col = mix(col, uExtra[1], shd);
    col = mix(col, uInk3, 1. - aa(.60, a)); col = mix(col, uFlesh[4], 1. - aa(.545, a));
    col = mix(col, uFlesh[3], (1. - aa(.47, a)) * aa(.02, -(q.y - uGaze.y * .42) - .10));
    col = mix(col, uInk3, 1. - aa(.33, a));
    // Блик глаза — тоже «на листе»: сверху-слева при любом повороте.
    col = mix(col, uExtra[2], (1. - aa(.155, length(vec2(1., 1.2) * (q.xy - uGaze.xy * .42 - vec2(-.20, .22))))) );
    col = mix(col, uExtra[1], (1. - aa(.07, length(q.xy - uGaze.xy * .42 - vec2(.22, -.24)))) * .8);
    float ly = q.y + .16 * q.x * q.x; float up = aa(lid, ly);
    col = mix(col, ramp(1.75 + (1. - aa(lid + .30, ly)) * .35), up); col = mix(col, uInk3, up * (1. - aa(lid + .11, ly)));
  } else if (uKind == 4) {                            // ---- пятачок
    Sh s = shade(sn, 0.); float c = 1.95 + s.d * .85 + (noise(vO * 6.) - .5) * uPaint; vec2 q = vA.xy; float fr = step(0., vA.z);
    c += smoothstep(-.1, -.9, q.y) * .25; col = ramp(c);
    col = mix(col, ramp(.75), (1. - aa(1., length((q - vec2(-.34, .48)) / vec2(.36, .17)))) * fr * .75 * step(.01, uMix.z));
    for (int i = -1; i <= 1; i += 2) { float e = float(i); vec2 r = q - vec2(.33 * e, -.04); r = vec2(r.x * .97 + r.y * .22 * e, r.y * .97 - r.x * .22 * e);
      col = mix(col, uExtra[3], (1. - aa(1., length(r / vec2(.155, .30)))) * fr);
      col = mix(col, uInk3, (1. - aa(1., length((r + vec2(0., .06)) / vec2(.105, .21)))) * fr); }
    col = mix(col, ramp(c + 1.0), (1. - aa(.022, seg(q, vec2(0., .12), vec2(0., -.75)))) * fr);
    vec2 fk[6] = vec2[6](vec2(.05,.66), vec2(-.66,.02), vec2(-.72,-.18), vec2(.62,.24), vec2(.34,-.52), vec2(-.5,-.42));
    for (int i = 0; i < 6; i++) col = mix(col, ramp(c + .75), (1. - aa(.05, length(q - fk[i]))) * fr * .8);
    col = mix(col, uInk3, s.ink);
  } else if (uKind == 5) {                            // ---- круглая доска-подставка
    vec2 q = vW.xz; float top = step(.5, vA.y);
    float pl = floor(q.x / .62 + 20.), e = abs(fract(q.x / .62) - .5), jo = abs(fract((q.y + hash(vec3(pl)) * 3.) / 2.4) - .5);
    col = mix(uExtra[3], uExtra[4], step(.5, hash(vec3(pl, 2., 5.))) * .55);
    float gn = noise(vec3(q.x * 9., q.y * .7, pl)); col = mix(col, uExtra[5], (aa(.66, gn) - aa(.72, gn)) * .5);
    col = mix(col, uExtra[5], max(aa(.482, e), aa(.4955, jo)) * .9);
    vec2 off = vec2(0.); float m = 9.; for (int i = 0; i < 10; i++) { float d = length((q - uBall[i].xz) * vec2(1.)) - uBall[i].w * .9; float h = max(.3 - abs(m - d), 0.) / .3; m = min(m, d) - h*h*.3*.25; }
    vec3 rr = vec3(uV[0].x, uV[1].x, uV[2].x), fw = vec3(uV[0].z, uV[1].z, uV[2].z); vec2 hd = q - uHeadC.xz - rr.xz * .9 + fw.xz * .55; m = min(m, length(hd) - .62);
    float f = (tri(dot(q, normalize(vec2(1., .6))) / .085) - .5) * uHt.x * .55, sd = 1. - aa(.05, m + f);
    col = mix(col, uExtra[5], sd * .62); col = mix(col, uInk3, sd * uHt.z * (1. - aa(.55, tri(dot(q, vec2(.7, .7)) / .085))));
    if (top < .5) col = mix(uExtra[5], uInk3, .25);
  } else {                                            // ---- нутро: кости, органы, мышцы
    Sh s = shade(n, 0.); int m = uKind == 7 ? 0 : uKind == 8 ? 5 : int(vA.x + .5); float d = s.d;
    if (m == 5) { // мышца: волокна вдоль, сухожилия на концах, налилась — краснее
      float an = uKind == 8 ? atan(vO.x, vO.y) * 9. + noise(vO * 3.) * 2. : vA.z * 1.9, u = uKind == 8 ? .5 : vA.y;
      col = mat3t(5, d - vA.w * .15 * float(uKind != 8)); col = mix(col, uMat[17], (1. - aa(.26, tri(an))) * .55);
      float tn = max(1. - aa(.13, u + (tri(an) - .5) * .10), aa(.87, u + (tri(an) - .5) * .10)) * float(uKind != 8); col = mix(col, mat3t(6, d), tn);
    } else if (m == 1) { col = mat3t(1, d); col = mix(col, uMat[5], (1. - aa(.18, tri(vA.y * 34.))) * .4); }
    else if (m == 3) { col = mat3t(3, d - vA.w * .3); col = mix(col, uMat[11], 1. - aa(.10, abs(sin(vA.z * 2. + vA.y * 5.)))); }
    else if (uKind == 7) {
      // Глазница тёмная там, где её вычли из черепа (skullSdf).
      col = mat3t(0, d); col = mix(col, uInk3, 1. - aa(.262, length(vec3(abs(vO.x), vO.yz) - vec3(.47, .32, .60))));
      vec2 q = vec2(abs(vO.x) - .10, vO.y + .32) / vec2(.075, .12); col = mix(col, uInk3, (1. - aa(1., length(q))) * step(.8, vO.z));
      float tooth = abs(vO.y + .50 + .05 * vO.z); float band = (1. - aa(.065, tooth)) * step(.15, vO.z); float an = atan(vO.x, vO.z - .2) * 11.;
      col = mix(col, uInk3, band * (1. - aa(.14, tri(an)))); col = mix(col, uInk3, (1. - aa(.011, tooth)) * step(.05, vO.z));
    } else col = mat3t(m, d);
    if (uMix.w < .5 || m == 2 || m == 1) col = mix(col, uMat[m*3], gloss(n, .972) * step(.5, float(m)) * .8);
    col = mix(col, uInk3, s.ink * .8);
  }
  if (uMix.w > .5 && uKind != 3 && uKind != 5) { vec3 h = normalize(uL + vec3(0.,0.,1.)); col += pow(max(0., dot(n, h)), 34.) * .28; }
  o = vec4(col, 1.);
}`;

    // ---------- МАЗОК ----------
    // Лента в плоскости экрана. Гаснет, когда кожа под ней отворачивается, —
    // иначе рот продолжал бы торчать из-за щеки проволокой.
    const STROKE_VS = (body) => HEAD + (body ? '#define BODY\n' : '') + NOISE + (body ? BODY : '') + `
uniform mat4 uV, uP, uM; uniform vec2 uRes; uniform float uPpu, uBoil, uWob, uLift;
in vec3 aPos, aPrev, aNext; in vec3 aN; in vec3 aS; in vec4 aC; out vec4 vC; // aS: сторона, толщина, «стоит дыбом»
void main(){
  vec3 p, a, b, n;
#ifdef BODY
  float s; vec3 m; bodyPt(aPrev.x, aPrev.y, a, m, s); bodyPt(aNext.x, aNext.y, b, m, s); bodyPt(aPos.x, aPos.y, p, n, s);
  p += n * aPos.z; a += n * aPrev.z; b += n * aNext.z; mat4 mv = uV;
#else
  p = aPos; a = aPrev; b = aNext; n = aN; mat4 mv = uV * uM;
#endif
  vec4 P = mv * vec4(p, 1.), A = mv * vec4(a, 1.), B = mv * vec4(b, 1.); vec3 nn = normalize(mat3(mv) * n);
  // Волосок, глядящий прямо в глаз, на рисунке не ставят: вышла бы клякса.
  vec3 along = (B - A).xyz; float f = aS.z > .5 ? smoothstep(.25, .6, length(along.xy) / (length(along) + 1e-5)) : smoothstep(.02, .48, nn.z);
  P.z += uLift * (1. - aS.z); vec4 q = uP * P, qa = uP * A, qb = uP * B;
  vec2 d = (qb.xy / qb.w - qa.xy / qa.w) * uRes; float l = length(d); d = l > 1e-5 ? d / l : vec2(1., 0.);
  float w = aS.y * uPpu * f * (1. + uWob * (noise(p * 9. + uBoil) - .5) * 1.6);
  q.xy += vec2(-d.y, d.x) * aS.x * w * 2. / uRes * q.w; gl_Position = q; vC = vec4(aC.rgb, aC.a * step(.05, f)); }`;
    const STROKE_FS = HEAD + `in vec4 vC; out vec4 o; void main(){ o = vec4(vC.rgb * vC.a, vC.a); }`;

    return { VS, FS, FS_INK, STROKE_VS, STROKE_FS };
})();
if (typeof window !== 'undefined') window.Worm3DGLSL = Worm3DGLSL;
