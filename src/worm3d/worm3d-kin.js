// ================= 3D-ЧЕРВЬ: КИШЕНИЕ =================
// Тело состоит из червей (слова игрока): они сбились в кучу и слились в одного
// большого, отдельных уже не различить. Но их чуть больше, чем места, и они
// за него борются: один выполз наружу, прополз по поверхности и влился
// обратно, а вместо него выдавило другого. К животу всё сходит на нет — там
// прозрачная кожа.
//
// НЕ ДЕЛАТЬ (игрок отверг): червей отдельными трубками со свободным концом —
// выходят дреды; головки и глазки на концах — выходят змеи.
//
// ---------- ТРИ ЯРУСА ----------
//   слитые     широкие, еле приподняты: ими тело дышит;
//   кожные     ползут под самой поверхностью, видны наполовину;
//   пловцы     настоящие объёмные черви: скользят ПОВЕРХ тела, отрываясь от
//              него, и ныряют обратно.
// Первые два — рельеф: рисуются в РАЗВЁРТКУ кожи (картинка: вдоль тела ×
// вокруг), и кожа по ней вспухает. Одним рельефом не обойтись: он не может
// оторваться от тела, и выходит «ковыряются под кожей» (слова игрока). А
// одними трубками — тоже: воткнутая трубка видна швом. Поэтому пловец живёт
// в обоих: нырнул — по коже дальше бежит его бугор и тает.
//
// В развёртке у точки четыре числа: наклон вдоль, наклон вокруг, высота, тон.
// Наклон готовый, а не из разностей высоты: восьми бит на высоту хватает, на
// производную от неё — нет, по червям пошли бы ступеньки.
//
// Одна развёртка на тело и голову: червь уходит с затылка на спину, не
// заметив границы.

const Worm3DKin = (() => {
    const { V, ease, DS, N, R0 } = Worm3DSim, H = Worm3DHead, B3 = Worm3DBody;
    const { sin, cos, PI, min } = Math, W = 1536, T = 768, SEG = 26, CU = 41, CV = 30, C0 = -2.5, C1 = 1.3, { FROM, TO } = Worm3DGLSL;

    // ---------- КТО КИШИТ ----------
    // Число на червя: [зерно, толщина, подъём, тон] и [жизнь в секундах, длина,
    // путь по поверхности, ярус]. Сперва слитые, за ними кожные и пловцы.
    // У пловца целая часть зерна — номер его дорожки.
    const FUSED = 190, LOOSE = 96, SWIM = 100, RINGS = 26, ROUND = 9;
    function crowd() {
        let s = 2024; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [];
        for (let i = 0; i < FUSED; i++) out.push(r() * 97, 0.095 + 0.055 * r(), 0.22 + 0.20 * r(), 0.4 + 0.2 * r(), 22 + 16 * r(), 1.5 + 1.2 * r(), 1.6 + r(), 0);
        for (let i = 0; i < LOOSE; i++) out.push(r() * 97, 0.060 + 0.034 * r(), 0.72 + 0.28 * r(), r(), 9 + 9 * r(), 0.8 + 1.1 * r(), 0.9 + 1.2 * r(), 1);
        for (let i = 0; i < SWIM; i++) { const big = i % 6 === 2 ? 1 : 0; out.push(i + 0.5 * r(), 0.044 + 0.024 * r() + 0.028 * big, r(), r(), 10 + 9 * r() + 5 * big, 0.75 + 0.80 * r() + 0.4 * big, 1.5 + 0.9 * r() + 0.3 * big, 2); }   // мелочь и редкие толстяки: одинаковые сливаются в узор
        return new Float32Array(out);
    }

    const G = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
    // Червь ползёт по своей дорожке: вылез в её начале, нырнул в конце. Дорожка
    // стоит, едет тело — поэтому видно, что он ползёт, а не сдвигается.
    // Читают её оба: и развёртка, и пловцы, — иначе бугор отстал бы от червя.
    //
    // ---------- ПОТОК ----------
    // Третий заход. Сначала каждый полз куда хотел: дорожки перекрещивались, и
    // спина читалась грязью («нет творчески заданного вектора»). Потом все шли
    // одним потоком от хребта вниз по бокам — чисто, но бока зеркальны, а сам
    // хребет пуст: вылезший червь всегда успевал с него съехать.
    // Теперь поле с завихрениями (flow): в каждом месте свой ход, плавно
    // переходящий в соседний. Рядом ползут похоже — поэтому не каша; далеко —
    // по-разному, и левый бок не повторяет правый. Половина идёт навстречу.
    // Место дорожки — её СЕРЕДИНА, где червь вылез целиком, а не начало.
    const WAY = `
uniform float uClock, uStir, uR[${N}];
float h1(float n){ return fract(sin(n*91.3458)*47453.5453); }
float rad(float s){ s = clamp(s,0.,${(N - 1).toFixed(1)}-.001); int i = int(s); return mix(uR[i],uR[i+1],fract(s)); }
struct Way { float s0, t0, r, go, L, D, p1, back, bend; vec2 dir; };
// Угол хода: 0 — к хвосту, ±1.57 — поперёк. К хвосту поле слабеет: он тонкий,
// и поперечный червь обмотал бы его кольцом.
// Вдоль спины наверху — редкость: длинные пряди от затылка читались причёской.
float flow(float s, float t){ float u = t-1.5708; return (1.30*sin(s*.85+.9*sin(u*1.3)+2.3) + .55*sin(u*2.1-s*.45+1.2))*mix(1.,.22,smoothstep(9.,14.5,s)); }
Way way(vec4 A, vec4 B){ Way w;
  float ph = uClock/B.x + h1(A.x), k = A.x + floor(ph)*7.13, f = fract(ph), a = h1(k), b = h1(k+1.7), c = h1(k+3.1), d = h1(k+5.9); w.L = B.y; w.D = B.z;
  // У пловцов места разведены по номерам: двое не вылезут в одном. К хвосту их
  // реже: он тонкий, иначе на кончике собирался пучок.
  if (B.w > 1.5){ float id = floor(A.x); w.s0 = -1.5 + 15.8*(id+.5+(a-.5)*1.6)/${SWIM.toFixed(1)}; w.t0 = 1.5708 + (fract(id*.61803+.5+(b-.5)*.22)-.5)*2.9; }
  else { w.s0 = -2.6 + 24.*pow(a,1.12); w.t0 = 1.5708 + (b-.5)*mix(4.2,5.6,smoothstep(12.,16.,w.s0)); }
  float al = flow(w.s0,w.t0) + (d-.5)*.60*mix(1.,.35,smoothstep(8.,14.,w.s0)); w.r = A.y*min(1.,.25+rad(w.s0)*1.35); w.back = c < .5 ? 1. : 0.; w.bend = (h1(k+9.3)-.5)*.50*smoothstep(.25,.6,rad(w.s0));
  w.dir = vec2(cos(al),sin(al)); w.t0 -= w.dir.y*w.D*.5/max(rad(w.s0),.10); w.s0 -= w.dir.x*w.D*.5/${DS}; w.go = -w.L + (w.D+w.L)*f; w.p1 = h1(k+8.)*6.28; return w; }
// Дорожка чуть извилистая: червь не ходит по линейке, но и не мечется.
vec2 path(Way w, float q, out vec2 tn){ vec2 sd = vec2(-w.dir.y,w.dir.x); float g = w.back > .5 ? w.D-q : q, m = g-w.D*.5; tn = normalize(w.dir + sd*(.24*cos(g*4.+w.p1)+2.*w.bend*m))*(w.back > .5 ? -1. : 1.); return w.dir*g + sd*(.06*sin(g*4.+w.p1)+w.bend*m*m); }
vec2 onSkin(Way w, vec2 P){ float s = w.s0 + P.x/${DS}; return vec2(s, w.t0 + P.y/max(rad(s),.10)); }
`;
    const VS_MAP = G + WAY + `
layout(location=0) in vec2 aU; layout(location=1) in vec4 aA; layout(location=2) in vec4 aL; uniform float uWrap;
out vec2 vX; out vec3 vL; out vec4 vD;
void main(){
  Way w = way(aA,aL); bool swim = aL.w > 1.5; float E = swim ? .42 : 0., lo = max(-E,w.go), hi = min(w.D+E,w.go+w.L), q = mix(lo,max(lo,hi),aU.x), r = w.r*(swim ? 1.75 : 1.); vec2 tn, P = path(w,q,tn), nr = vec2(-tn.y,tn.x);
  float up = swim ? smoothstep(-E,.05,q)*smoothstep(w.D+E,w.D-.05,q)*mix(.95,.42,smoothstep(.0,.35,q)*smoothstep(w.D,w.D-.35,q)) : aA.z*smoothstep(0.,.34,q)*smoothstep(w.D,w.D-.34,q)*mix(1.,mix(.62,1.12,uStir),aL.w), e = min(q-w.go,w.go+w.L-q)/r; vec2 st = onSkin(w,P + nr*aU.y*r);
  vX = vec2(aU.y,e); vL = vec3(up,q-w.go,swim ? -1. : aA.w); vD = vec4(nr,tn*(q-w.go < w.go+w.L-q ? -1. : 1.));
  gl_Position = vec4((st.x-(${FROM.toFixed(1)}))/${(TO - FROM).toFixed(2)}*2.-1., (st.y+1.5708)/3.14159265-1.+uWrap*2., 0., 1.); }`;
    // Тон ниже 0.25 — не тон, а тень: её на кожу роняет пловец.
    const FS_MAP = G + `
in vec2 vX; in vec3 vL; in vec4 vD; out vec4 o;
void main(){ vec2 q = vec2(vX.x,max(0.,1.-vX.y)); float rr = dot(q,q); if (rr > 1. || vL.x < .004) discard;
  if (vL.z < 0.){ float b = (1.-rr)*(1.-rr)*vL.x; vec2 m = (vD.xy*q.x + vD.zw*q.y)*(1.-rr)*vL.x; o = vec4(m*.5+.5, b, .25*(1.-smoothstep(0.,.55,(1.-rr)*min(1.,vL.x*2.2)))); gl_FragDepth = 1.-b*.98; return; }
  // Колечки: тонкая борозда поперёк, у каждого червя свои.
  float g = pow(abs(sin(vL.y*52.)),.6), h = sqrt(1.-rr)*vL.x; vec2 m = (vD.xy*q.x + vD.zw*q.y)*vL.x;
  o = vec4(m*.5+.5, h*(.93+.07*g), max(.26,.5+(vL.z-.5)*.62*min(1.,vL.x*1.4) - (1.-g)*.10*vL.x)); gl_FragDepth = 1.-h*.98; }`;

    // ---------- КОЖА ----------
    // Частая сетка тела. Место берёт из физики (картинка с процессора), рельеф —
    // из развёртки. Начинается она прямо на затылке лепленой головы и
    // перетекает в тело: у головы и туловища одна поверхность.
    function grid(body, sim) {
        const h = sim.head, loc = p => { const d = V.sub(p, h.c); return [V.dot(d, h.X), V.dot(d, h.Y), V.dot(d, h.Z)]; }, root = loc(body.axis(0, {}).c), NU = 144, NV = 300, S0 = -0.95, v = [], idx = [];
        // Голова режется на z = −0.5 (uCut, discard), тело начинается чуть раньше и
        // на волос глубже: нахлёст. Без него по затылку шла щель.
        for (let j = 0; j <= NV; j++) {
            const s = S0 + (body.S1 - S0) * Math.pow(j / NV, 1.04), z = root[2] - min(s, 0.5) * DS;
            for (let i = 0; i <= NU; i++) {
                const th = -PI / 2 + i / NU * 2 * PI; let p = [0, 0, 0], n = [0, 0, 1];
                if (s < 1.2) { const d = [-cos(th), sin(th), 0], e = 0.012, f = H.head; p = H.root(V.mad([0, root[1], z], d, 1.25), V.mul(d, -1)); n = V.norm([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]); p = V.mad(p, n, -0.008 * (1 - ease(-0.86, -0.72, s))); }
                v.push(s, th, B3.thinAt(s, th), B3.coverAt(s, th), ...p, ...n);
            }
        }
        // Слепок загривка: где кожа головы в точке (s, th). Пловцу надо знать это
        // в любом месте, а не только в вершинах. Ось та же, что в kinHead.
        const crown = new Float32Array(CU * CV * 2 * 4);
        for (let j = 0; j < CV; j++) for (let i = 0; i < CU; i++) {
            const s = C0 + (C1 - C0) * j / (CV - 1), th = -PI / 2 + i / (CU - 1) * 2 * PI, z = root[2] - min(s, 0.5) * DS, y = root[1] * (1 - ease(-0.5, 0.3, z)), d = [-cos(th), sin(th), 0], e = 0.03, f = H.head, p = H.root(V.mad([0, y, z], d, 1.25), V.mul(d, -1)), n = V.norm([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]), a = (j * CU + i) * 4;
            crown.set([...p, 1], a); crown.set([...n, 0], a + CU * CV * 4);
        }
        for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
        // Кайме густота не нужна: те же вершины через одну, следом в том же списке.
        const n = idx.length; for (let j = 0; j < NV; j += 2) for (let i = 0; i < NU; i += 2) { const a = j * (NU + 1) + i, b = a + 2, c = a + 2 * (NU + 1), d = c + 2; idx.push(a, b, c, b, d, c); }
        return { v: new Float32Array(v), i: new Uint16Array(idx), root, crown, n, rn: idx.length - n };
    }
    // Кожа с процессора картинкой: места (и сжатие), под ними нормали (и тень).
    const pour = (body, b) => { const n = (body.M + 1) * body.S, v = b.v, o = body.sheet; for (let i = 0, a = 0, k = n * 4, q = 0; i < n; i++, a += 4, k += 4, q += 13) { o[a] = v[q]; o[a + 1] = v[q + 1]; o[a + 2] = v[q + 2]; o[a + 3] = v[q + 8]; o[k] = v[q + 3]; o[k + 1] = v[q + 4]; o[k + 2] = v[q + 5]; o[k + 3] = v[q + 10]; } return o; };

    // Место на коже тела по (s, th) из картинки физики.
    const SKIN = `
uniform sampler2D uSkin; uniform vec4 uSpan;
void bodyAt(float s, float th, out vec4 p, out vec4 n){ float j = clamp((s-uSpan.x)/(uSpan.y-uSpan.x),0.,.9999)*uSpan.z, i = fract(th/6.2831853)*(uSpan.w-1.); ivec2 a = ivec2(int(i),int(j)), m = ivec2(0,int(uSpan.z)+1), x = ivec2(1,0), y = ivec2(0,1); vec2 f = vec2(i,j)-vec2(a);
  p = mix(mix(texelFetch(uSkin,a,0),texelFetch(uSkin,a+x,0),f.x),mix(texelFetch(uSkin,a+y,0),texelFetch(uSkin,a+x+y,0),f.x),f.y); n = mix(mix(texelFetch(uSkin,a+m,0),texelFetch(uSkin,a+x+m,0),f.x),mix(texelFetch(uSkin,a+y+m,0),texelFetch(uSkin,a+x+y+m,0),f.x),f.y); }
`;
    const INKED = `float lit = dot(normalize(vN),vec3(-.45,.72,.53)), live = .80-.34*lit+.22*sin(p.x*5.+p.y*4.1+uTime*2.)*sin(p.z*6.3-p.y*3.); vec4 o = uPj*v; vec2 g = vN.xy/(length(vN.xy)+.12);`;
    const VS = G + Worm3DGLSL.RIG + Worm3DGLSL.KUV + SKIN + `
layout(location=0) in vec4 aS; layout(location=1) in vec3 aH; layout(location=2) in vec3 aHn;
uniform mat4 uV, uPj, uM; uniform float uHull, uFar, uTime, uPull, uGap; uniform vec2 uRes; uniform sampler2D uKin;
out vec3 vN, vP, vB, vW, vF; out vec4 vQ;
void main(){
  float s = aS.x; vec4 p, n; bodyAt(s,aS.y,p,n);
  float k = smoothstep(-.35,1.05,s); if (k < 1.){ p.xyz = mix((uM*vec4(rig(aH,0.),1.)).xyz,p.xyz,k); n = vec4(mix(mat3(uM)*aHn,n.xyz,k),mix(1.,n.w,k)); p.w = mix(1.,p.w,k); }
  vec3 up = normalize(n.xyz); p.xyz += up*textureLod(uKin,kinUV(s,aS.y),1.).b*aS.w*kinAmp(s)*smoothstep(${(N + 0.1).toFixed(1)},${(N - 5).toFixed(1)},s);
  vec4 v = uV*vec4(p.xyz,1.); vN = mat3(uV)*up; vF = vN; vB = vec3(s,aS.y,p.w);
  // Большая форма: та же кожа, но разглаженная вдоль тела. По ней ложится
  // тень в рисунке (FS, vF).
  if (uHull <= 0.){ vec3 fn = vec3(0); for (int i=-2;i<=2;i++){ vec4 a, b; bodyAt(s+float(i)*.85,aS.y,a,b); fn += b.xyz; } vF = mat3(uV)*normalize(mix(up,normalize(fn),k)); } vQ = vec4(aS.z*clamp(.55+p.w*.5,.5,1.15),n.w,aS.w,0.); vW = p.xyz; vP = v.xyz;
  if (uHull > 0.){ ${INKED} o.xy += g*uHull*live*smoothstep(-.90,-.62,s)*2./uRes*o.w; o.z += uPull*o.w; if (uGap > 0.){ vec4 b = uPj*vec4(v.xy,v.z-uGap,1.); o.z = b.z/b.w*o.w; } if (uFar > 0.) o.z = o.w*.99995; gl_Position = o; return; }
  gl_Position = uPj*v; }`;

    // ---------- ПЛОВЦЫ ----------
    // Ось червя идёт по коже и поднята над ней: лежит сверху, местами выгнулась
    // и оторвалась совсем. К концам дорожки ось уходит под кожу — там он
    // нырнул. Свободный конец бывает, но лежит на теле: свисать ему нельзя,
    // иначе снова дреды.
    const VS_SWIM = G + Worm3DGLSL.RIG + Worm3DGLSL.KUV + WAY + SKIN + `
layout(location=0) in vec2 aU; layout(location=1) in vec4 aA; layout(location=2) in vec4 aL;
uniform mat4 uV, uPj, uM; uniform float uHull, uFar, uTime, uPull, uGap; uniform vec2 uRes; uniform sampler2D uKin, uCrown;
out vec3 vN, vP, vB, vW, vF; out vec4 vQ;
void crownAt(float s, float th, out vec3 p, out vec3 n){ float j = clamp((s-(${C0.toFixed(1)}))/${(C1 - C0).toFixed(2)},0.,.9999)*${(CV - 1).toFixed(1)}, i = fract((th+1.5708)/6.2831853)*${(CU - 1).toFixed(1)}; ivec2 a = ivec2(int(i),int(j)), m = ivec2(0,${CV}), x = ivec2(1,0), y = ivec2(0,1); vec2 f = vec2(i,j)-vec2(a);
  p = mix(mix(texelFetch(uCrown,a,0),texelFetch(uCrown,a+x,0),f.x),mix(texelFetch(uCrown,a+y,0),texelFetch(uCrown,a+x+y,0),f.x),f.y).xyz; n = mix(mix(texelFetch(uCrown,a+m,0),texelFetch(uCrown,a+x+m,0),f.x),mix(texelFetch(uCrown,a+y+m,0),texelFetch(uCrown,a+x+y+m,0),f.x),f.y).xyz; }
// Кожа под червем: место, нормаль и сколько ему тут можно вылезти.
vec3 under(vec2 st, out vec3 n, out float ok){
  float s = st.x, k = smoothstep(-.35,1.05,s), sn = sin(st.y), a = smoothstep(13.,16.5,s), e = -.34-a-(1.-smoothstep(1.,6.,s)); vec4 p = vec4(0), m = vec4(0); ok = smoothstep(e-.05,e+.50,sn)*smoothstep(-.80,-.35,sn)*smoothstep(${(N - 1.2).toFixed(1)},${(N - 4).toFixed(1)},s); float cv = ok;
  if (k > 0.){ bodyAt(s,st.y,p,m); ok *= mix(1.,smoothstep(.60,.88,p.w),k); }      // в сгибе кожа сжата гармошкой: пловцу там не место
  if (k < 1.){ vec3 c, cn; crownAt(s,st.y,c,cn); float free = smoothstep(-.28,-.58,c.z)*smoothstep(-.9,-.3,sn); p.xyz = mix((uM*vec4(rig(c,0.),1.)).xyz,p.xyz,k); m.xyz = mix(mat3(uM)*cn,m.xyz,k); ok = mix(free,ok,k); }
  n = normalize(m.xyz); return p.xyz + n*textureLod(uKin,kinUV(s,st.y),3.).b*ok*kinAmp(s); }
float lift(Way w, float q, float ok){ float up = smoothstep(.0,.30,q)*smoothstep(w.D,w.D-.30,q)*ok, u = (q-w.go)/w.L, arch = .5+.5*sin(q*5.2-uClock*1.7+w.p1);
  return w.r*(mix(-1.45,.72,up) + up*up*arch*(.25+1.20*aA.z*aA.z)*mix(.7,1.25,uStir) + up*up*smoothstep(.80,1.,u)*.55*(.5+.5*sin(uClock*2.3+w.p1*1.7))); }
void main(){
  Way w = way(aA,aL); float lo = max(0.,w.go), hi = min(w.D,w.go+w.L), v = mix(aU.x,.5-.5*cos(aU.x*3.14159265),.6), q = mix(lo,max(lo,hi),v), e = .035, u = clamp((q-w.go)/w.L,0.,1.), an = aU.y*6.2831853; vec2 tn; vec3 n0, n1; float a0, a1;
  vec3 p0 = under(onSkin(w,path(w,q-e,tn)),n0,a0), p1 = under(onSkin(w,path(w,q+e,tn)),n1,a1), n = normalize(n0+n1); p0 += n0*lift(w,q-e,a0); p1 += n1*lift(w,q+e,a1);
  // Тупые концы без глаз и шеи, по телу бежит волна, у взрослого — поясок.
  vec3 T = normalize(p1-p0), S = normalize(cross(T,n)), U = cross(S,T), ring = S*cos(an)+U*sin(an); float cap = sqrt(max(0.,1.-pow(abs(u*2.-1.),12.))), belt = smoothstep(.60,.64,u)*smoothstep(.76,.72,u), r = w.r*mix(.80,1.,smoothstep(0.,.35,u))*(1.+.09*sin(q*17.-uClock*6.))*(1.+.13*belt)*step(.0005,hi-lo)*sqrt(min(1.,min(aU.x,1.-aU.x)*14.));   // торец закрыт и там, где дорожка обрезала червя
  vec3 p = (p0+p1)*.5 + ring*r*cap, nn = normalize(ring*max(cap,.05) + T*(u > .5 ? 1. : -1.)*(1.-cap)); vec4 v4 = uV*vec4(p,1.);
  #define v v4
  vN = mat3(uV)*nn; vF = mat3(uV)*normalize(n*.62+ring*.38); vB = vec3(q-w.go,an,u); vQ = vec4(aA.w,.52+.48*smoothstep(-.9,.35,sin(an)),belt,smoothstep(-.40,1.60,(lift(w,q-e,a0)+lift(w,q+e,a1))*.5/max(w.r,.001))); vW = p; vP = v.xyz;   // w — насколько вылез: по нему меняется цвет (FS, ВЫЛЕЗ)
  if (uHull > 0.){ ${INKED} o.xy += g*uHull*live*.8*2./uRes*o.w; o.z += uPull*o.w; if (uGap > 0.){ vec4 b = uPj*vec4(v.xy,v.z-uGap,1.); o.z = b.z/b.w*o.w; } if (uFar > 0.) o.z = o.w*.99995; gl_Position = o; return; }
  gl_Position = uPj*v; }`;
    // Трубка на одного пловца: остальных видеокарта размножит.
    function tube() { const v = [], i = []; for (let a = 0; a <= RINGS; a++) for (let b = 0; b < ROUND; b++) v.push(a / RINGS, b / (ROUND - 1)); for (let a = 0; a < RINGS; a++) for (let b = 0; b < ROUND - 1; b++) { const o = a * ROUND + b; i.push(o, o + ROUND, o + 1, o + 1, o + ROUND, o + ROUND + 1); } const n = i.length, R2 = ROUND * 2; for (let a = 0; a < RINGS; a += 2) for (let b = 0; b < ROUND - 1; b += 2) { const o = a * ROUND + b; i.push(o, o + R2, o + 2, o + 2, o + R2, o + R2 + 2); } return { v: new Float32Array(v), i: new Uint16Array(i), n, rn: i.length - n }; }

    return { W, T, SEG, CU, CV, SWIM, FIRST: FUSED + LOOSE, crowd, grid, pour, tube, VS_MAP, FS_MAP, VS, VS_SWIM, R: new Float32Array(R0) };
})();
if (typeof window !== 'undefined') window.Worm3DKin = Worm3DKin;
