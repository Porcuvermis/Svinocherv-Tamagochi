// ================= 3D-ЧЕРВЬ: ШЕЙДЕРЫ =================
// Манера — средняя по игре: тёмный живой контур, мягкая лепка света, фактура
// почти настоящая (поры, складки, мокрый блеск), а пропорции дурацкие.
//
// ---------- МАНЕРА «РИСУНОК» (uDraw) ----------
// Разобрано по референсу игрока (модель из Blender рядом с иллюстрацией).
// Рисунком её делает не один приём, а отказ от света:
//   1. ФОРМУ ДЕРЖИТ ЛИНИЯ, а не лепка. Тонов три, близких, и границу между
//      ними чертит БОЛЬШАЯ форма (vF — нормаль тела без червей и складок):
//      иначе тень дробится на каждом бугорке.
//   2. Цвет ПОЛОЖЕН, а не освещён: пятна акварели, нос, уши и щёки краснее.
//      Пятна приклеены к телу и едут вместе с ним.
//   3. ЛИНИЙ ТРИ СОРТА, и путать их нельзя. Силуэт — толстая тушь. Большая
//      форма поверх большой (голова на шее, хвост на теле) — тушь тоньше.
//      Мелочь (черви, складки, морщины) — тонко и ЦВЕТОМ КОЖИ, темнее на
//      тон. Когда мелочь обводилась тушью, вместо тела выходила рябь.
//   4. Линия живёт на вещи, а не на свете и ракурсе: толщина задана в
//      единицах тела (groove). Штрих, зависящий от света, при повороте
//      выскакивал на лице внезапной чёрной полосой — штриховку поэтому сняли.
//   5. Линия и края пятен шершавые, по листу идёт зерно бумаги. Это общий
//      проход поверх кадра (FS_PAGE): он чуть сбивает пиксели шумом. Там же
//      ближняя форма роняет тень на дальнюю — хвост отделяется от тела.
// Не взято: сплошная заливка тёмным и плоский живот — у нас в живот смотрят.
//
// ---------- ЧЕМ ЭТО РИСУНОК, А НЕ «3D-МОДЕЛЬКА» ----------
//   1. Свет закреплён на листе, а не в мире: с любого ракурса светлое слева
//      сверху — так рисует художник, а не солнце.
//   2. Свет не множит цвет, а ВЫБИРАЕТ его из рампы мяса: тень уходит в
//      сливу, свет в сливки. Серого и чёрного в тенях нет вовсе.
//   3. Тон ложится мазками: граница света неровная, как кистью.
//   4. Складки и поры — линии на коже, и собирает их мимика: нахмурился —
//      легли между бровей, оскалился — побежали по рылу.
//   5. Контур — вывернутая оболочка: вокруг фигуры толстый, внутри тонкий.

const Worm3DGLSL = (() => {
    const { NOSE, RING, BROW, OPEN, HINGE } = Worm3DHead, f = x => x.toFixed(4), v3 = a => `vec3(${a.map(f).join(',')})`;
    const HEAD = `#version 300 es
precision highp float; precision highp int; precision mediump sampler3D;
`;
    // Где на развёртке кишения (worm3d-kin.js) точка тела и точка головы. Шов
    // развёртки — по самому низу брюха: там червей нет.
    const FROM = -3, TO = Worm3DSim.N + 0.2, KUV = `
vec2 kinUV(float s, float th){ return vec2((s-(${f(FROM)}))/${f(TO - FROM)}, (th+1.5708)/6.2831853); }
vec2 kinHead(vec3 p, vec3 root){ float y = root.y*(1.-smoothstep(-.5,.3,p.z)); return vec2((root.z-p.z)/${f(Worm3DSim.DS)}, 1.5708-atan(-p.x,p.y-y)); }
// На морду черви не лезут: к скулам кишение сходит на нет.
// К хвосту рельеф ниже: он тонкий, и те же бугры сделали бы из него ком.
float kinAmp(float s){ return .105*mix(1.,.38,smoothstep(7.,15.,s)); }
float kinMask(vec3 p, float th){ return smoothstep(.34,-.28,p.z)*smoothstep(-1.4,-.55,sin(th)); }
`;
    const NOISE = `
float hash(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
// Шум — из готовой объёмной картинки (worm3d-gl.js), а не формулой: формула
// считала восемь хешей на выборку, а выборок на точку тела до десятка.
uniform sampler3D uNoise;
float noise(vec3 p){ vec3 i = floor(p), f = p-i; f = f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/64.,0.).r; }
float fbm(vec3 p){ return noise(p)*.55 + noise(p*2.1+7.)*.3 + noise(p*4.3+3.)*.15; }
`;
    // Мышцы лица: одна функция двигает и кожу, и череп, и зубы.
    // j — чья точка: 0 верх головы, 1 нижняя челюсть.
    const RIG = `
uniform vec4 uE[6]; uniform float uOpen; uniform vec3 uHinge;
float bell(vec3 p, vec3 c, float r){ vec3 d = p - c; return exp(-dot(d,d)/(r*r)); }
vec3 rig(vec3 p, float j){
  float X = abs(p.x), sd = sign(p.x), R = smoothstep(-.12,.12,p.x); vec3 m = vec3(X,p.yz), q = p;
  float a = (uE[0].x - uOpen) * j, c = cos(a), s = sin(a); vec2 h = q.yz - uHinge.yz; q.yz = uHinge.yz + vec2(h.x*c - h.y*s, h.x*s + h.y*c);
  q.x += uE[0].y * j; q.z += uE[0].z * j;
  // Рот мышцы тянут по ЗАКРЫТОМУ положению: вылеплен он открытым, и нижняя
  // губа иначе оказалась бы вдали от мышцы — угол рта разъезжался, а не гнулся.
  float c0 = cos(-uOpen*j), s0 = sin(-uOpen*j); vec2 h0 = p.yz - uHinge.yz; vec3 g = vec3(X, uHinge.yz + vec2(h0.x*c0 - h0.y*s0, h0.x*s0 + h0.y*c0));
  float sm = mix(uE[1].x,uE[1].y,R), sn = mix(uE[1].z,uE[1].w,R), bi = mix(uE[2].x,uE[2].y,R), bo = mix(uE[2].z,uE[2].w,R);
  q += bell(g, vec3(.38,-.19,.36), .21) * sm * (sm > 0. ? vec3(sd*.045,.135,-.060) : vec3(sd*-.015,.125,-.045));
  q.y += bell(g, vec3(.30,-.19,.64), .18) * sm * .045;
  q += bell(m, vec3(.40,.04,.28), .18) * max(sm,0.) * vec3(sd*.050,.050,.040);      // щека поднялась
  q += bell(g, vec3(.33,-.20,.50), .27) * uE[3].y * vec3(sd*.105,0.,-.05);           // рот шире или дудочкой
  q.y += bell(m, vec3(.18,-.10,.76), .23) * sn * .085 * (1.-j);
  q.y += bell(g, vec3(.16,-.26,.84), .20) * min(sm,0.) * -.050 * j;                  // дрожащая нижняя губа
  float bf = smoothstep(.235,.31,p.y);
  // Бровь вниз — ещё и вперёд, и к переносице: нависает, а не сплющивается.
  q += bell(m, vec3(.13,.36,.42), .155) * bi * bf * (bi > 0. ? vec3(0.,.130,.015) : vec3(sd*.030,.088,-.055));
  q += bell(m, vec3(.41,.30,.25), .155) * bo * bf * (bo > 0. ? vec3(0.,.115,.015) : vec3(0.,.080,-.030));
  q.x += sd * bell(m, vec3(.42,-.10,.24), .24) * uE[3].x * .12;
  float n = smoothstep(.80,1.05,p.z) * (1.-j); q.y += n * uE[0].w * .035;
  // Рыло: задирается, утыкается вниз, вытягивается и морщится гармошкой.
  float zt = smoothstep(.42,1.05,p.z)*(1.-j*.55); q.y += zt*uE[5].z*.17; q.z -= zt*abs(uE[5].z)*.03; q.z += max(p.z-.42,0.)*uE[5].w*.26*(1.-j*.4);
  // Брыли и подбородок болтаются отдельно от черепа.
  q += uE[4].xyz * smoothstep(-.12,-.60,p.y) * (1.-j*.55) * smoothstep(1.,.5,p.z) * smoothstep(-.44,-.05,p.z);
  float k = uE[4].w*smoothstep(-.44,-.05,p.z); q *= vec3(1.-k*.5, 1.+k, 1.-k*.5); return q; }
vec3 rigN(vec3 p, vec3 n, float j){ vec3 t = normalize(abs(n.y) < .9 ? cross(n, vec3(0,1,0)) : cross(n, vec3(1,0,0))), b = cross(n,t), o = rig(p,j); const float e = .012;
  vec3 r = cross(rig(p+t*e,j)-o, rig(p+b*e,j)-o); float l = length(r); return l > 1e-9 ? r/l : n; }
`;
    const VS = HEAD + RIG + KUV + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aB; layout(location=3) in vec4 aQ;
uniform mat4 uV, uPj, uM; uniform int uRig, uMat; uniform float uHull, uFar, uTime, uPull, uGap; uniform vec2 uRes; uniform vec4 uBall; uniform vec3 uRoot; uniform sampler2D uKin; uniform float uBoil;
out vec3 vN, vP, vB, vW, vF; out vec4 vQ;
void main(){
  vec3 p = aP, n = aN; vF = vec3(0,0,1);
  if (uRig == 1){ if (uBoil > 0. && p.z < .34){ vec2 q = kinHead(p,uRoot); p += n*textureLod(uKin,kinUV(q.x,q.y),1.).b*kinMask(p,q.y)*.105; } n = rigN(p,n,aQ.x); p = rig(p,aQ.x); }
  if (uRig == 2){ p = uBall.xyz + aP*uBall.w; }
  vec4 w = uM * vec4(p,1.); vec3 wn = mat3(uM)*n;
  vec4 v = uV*w; vec3 vn = mat3(uV)*wn; vN = vn; vF = vn; vB = uRig == 2 ? aP : aB; vQ = aQ; vW = w.xyz;
  if (uHull > 0.){
    // Толщина линии живая: в тени жирнее, на свету тоньше, и чуть дышит.
    float lit = dot(normalize(vn), vec3(-.45,.72,.53)), live = .80 - .34*lit + .22*sin(w.x*5.+w.y*4.1+uTime*2.) * sin(w.z*6.3 - w.y*3.);
    vec4 c = uPj*v; vec2 e = vn.xy/(length(vn.xy)+.12); c.xy += e*uHull*live*2./uRes*c.w; c.z += uPull*c.w; if (uGap > 0.){ vec4 g = uPj*vec4(v.xy,v.z-uGap,1.); c.z = g.z/g.w*c.w; } if (uFar > 0.) c.z = c.w*.99995; gl_Position = c; vP = v.xyz; return; }
  vP = v.xyz; gl_Position = uPj*v; }`;

    // Глубина едет в альфе листа: по ней FS_PAGE роняет тень ближней формы на
    // дальнюю. Своей текстуры глубины не заводим: из сглаженного кадра её
    // пришлось бы сводить отдельно.
    const DEEP = `uniform float uD; float deep(vec3 p){ return uD > 0. ? clamp((-p.z-uD)/6.+.5,0.,.97) : 1.; }
`;
    const FS_INK = HEAD + DEEP + `in vec3 vB, vP; uniform vec3 uInk; uniform float uCut; out vec4 o;
//@
void main(){
#ifdef CUT
  if (vB.z < uCut) discard;
#endif
  o = vec4(uInk,deep(vP)); }`;
    // ---------- СВОЯ ПРОГРАММА НА МАТЕРИАЛ ----------
    // Метка «//@» — место для #define. Манера и материал подставляются числом,
    // и компилятор выбрасывает всё, что к ним не относится. Важнее самого
    // счёта то, что из тела и контуров уходит discard: пока он в программе
    // есть, видеокарта айфона честно красит и то, что потом закроют.
    const kind = (src, defs) => src.replace('//@', () => Object.entries(defs).map(([k, v]) => `#define ${k} ${v}`).join('\n'));

    // ---------- КРАСКА ----------
    // uMat: 0 голова · 1 тело · 2 ухо · 3 глаз · 4 веко · 5 зуб · 6 язык ·
    //       8 органы · 9 кость · 10 мышцы · 11 призрак кожи · 12 слюна · 13 червь-пловец
    const FS = HEAD + NOISE + KUV + DEEP + `
in vec3 vN, vP, vB, vW, vF; in vec4 vQ; out vec4 o;
uniform int uMat, uHead; uniform vec4 uHeart; uniform float uHero; uniform vec3 uBrood[15], uF[5], uG[3], uBile[3], uBone[3], uInk, uWhite, uAcid; uniform vec2 uRes; uniform float uTime, uSee, uSoft, uWorld, uFog0;
uniform vec4 uE[6], uGaze, uEye; uniform vec3 uEyeC[2], uRoot; uniform float uLair, uBoil, uDraw; uniform sampler2D uKin; uniform mat3 uEyeM; uniform sampler2D uIn; uniform mat4 uV;
//@
vec3 ramp(float t){ t = clamp(t,0.,1.)*4.; return t<1.?mix(uF[0],uF[1],t):t<2.?mix(uF[1],uF[2],t-1.):t<3.?mix(uF[2],uF[3],t-2.):mix(uF[3],uF[4],t-3.); }
// Складка: острая ложбина между двумя пухлыми валиками.
float crease(float x){ float s = abs(sin(x*3.14159)), w = fwidth(x)*3.; return pow((s+w*.35)/(1.+w*.35), .55); }
// Линия-бороздка: где x целое. Ширина w — в единицах тела, поэтому с любого
// ракурса она та же; не влезает в пиксель — честно тает, а не рябит.
float groove(float x, float w){ float a = fwidth(x)*.8, d = abs(fract(x+.5)-.5); return smoothstep(w+a,max(0.,w-a),d)*min(1.,w/max(a,1e-4)*1.4)*smoothstep(.45,.15,a); }
// Где мы в пасти: x — вглубь от зубной дуги (0 на зубах), yz — место в
// закрытом положении своей челюсти. Дуга та же, что в Worm3DHead.arc.
vec3 arch(vec3 p, float j){ vec2 h = p.yz-vec2(${f(HINGE[1])},${f(HINGE[2])}), y = vec2(h.x*${f(Math.cos(OPEN))}+h.y*${f(Math.sin(OPEN))},-h.x*${f(Math.sin(OPEN))}+h.y*${f(Math.cos(OPEN))})+vec2(${f(HINGE[1])},${f(HINGE[2])}); y = mix(p.yz,y,j);
  float x = max(abs(p.x)-.004,0.)/.312, z = (.90-y.y)/.57; z *= 1.-.085*z; return vec3((z-pow(x,1.43))*.57/sqrt(1.+6.8*pow(x,.86)),y); }
float edge(float a, float x){ float w = fwidth(x)*.8+1e-5; return smoothstep(a-w,a+w,x); }
vec3 bump(vec3 n, float h, float k){ vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy,n), r2 = cross(n,dx); float det = dot(dx,r1); vec3 g = sign(det)*(dFdx(h)*r1 + dFdy(h)*r2); return normalize(abs(det)*n - k*g); }
void main(){
  vec3 N = normalize(vN), V = normalize(-vP); if (uMat != 3 && dot(N,V) < -.25 && uMat != 1 && uMat != 11) N = -N;
  vec3 P = vB; float ao = vQ.y, h = 0., line = 0., wet = .25, blush = 0., tint = 0., maw = 0., thin = 0., dark = 0., gl = 24., glow = 0., tone = 0., see_ = 0., lk = 0., key = 0., band = 0., nos = 0., blot = 0.;
  float fr = 1. - max(dot(N,V),0.); bool dr = uDraw > .5;
  if (uMat == 0){
    float X = abs(P.x), R = smoothstep(-.1,.1,P.x), sn = max(mix(uE[1].z,uE[1].w,R),0.), sm = max(mix(uE[1].x,uE[1].y,R),0.), fw = max(-mix(uE[2].x,uE[2].y,R),0.), ra = max(mix(uE[2].x,uE[2].y,R),0.), w = noise(P*5.); vec3 M = vec3(X,P.yz);
    maw = vQ.z;
    // Кольца рыла — те же, что вылеплены: линия ложится точно в борозду.
    float m1 = smoothstep(.34,.50,P.z)*(1.-smoothstep(1.,1.06,P.z))*smoothstep(-.11,.0,P.y)*(1.-maw), c1 = crease((P.z+.42*X*X-.12*P.y)*${f(RING)});
    sn = min(sn + max(uE[5].z,0.)*.5 + max(-uE[5].w,0.)*.6, 1.6); line += m1*(1.-c1)*(.22+.50*sn); h += m1*c1*(.5+.7*sn); 
    // Круги вокруг глаза: кожа собрана к нему, как к воронке.
    vec3 ec = P.x < 0. ? uEyeC[0] : uEyeC[1]; float er = length(P-ec), m2 = smoothstep(.13,.17,er)*smoothstep(.36,.20,er)*(1.-m1*.8), c2 = crease(er*17.+w*1.1); line += m2*(1.-c2)*(.07+.22*max(sm,fw)); h += m2*c2*(.12+.2*max(sm,fw));
    // Валик брови темнее лица: издали эмоцию читают по двум этим линиям.
    vec3 bd = vec3(X,P.yz)-vec3(.09,.365,.40), be = vec3(.35,-.065,-.18); float bt = clamp(dot(bd,be)/dot(be,be),0.,1.), br = length(bd-be*bt)*(1.+.25*bt), bm = smoothstep(.105,.045,br); dark += bm*.26*(1.-uDraw); blush += bm*.35; line += bm*(1.-crease(bt*7.+w*1.2))*.16;
    // Лоб: поперечные складки, от гнева — ещё и продольные между бровей.
    float m3 = smoothstep(.26,.40,P.y)*smoothstep(-.20,.10,P.z)*(1.-m1), c3 = crease(P.z*6.+P.y*4.+w*1.6+X*X*3.); line += m3*(1.-c3)*(.02+.55*ra); h += m3*c3*(.08+.5*ra);
    float m4 = bell_(M,vec3(.0,.36,.42),.15), c4 = crease(P.x*15.+.5+w*.7); line += m4*(1.-c4)*fw*.9; h += m4*c4*fw*.8;
    // Улыбка отодвигает щёку: складка дугой вокруг угла рта.
    float m5 = bell_(M,vec3(.44,-.10,.30),.20), c5 = crease(length(vec2(P.z-.62,(P.y+.20)*1.1))*9.+w*.8); line += m5*(1.-c5)*(.02+.5*sm); h += m5*c5*(.04+.35*sm);
    // Затылок и щёки сзади: складки тянутся вдоль — отсюда и растут черви.
    float an = atan(P.y+.05,P.x), m6 = smoothstep(.28,-.10,P.z), c6 = crease(an*5.5+w*1.3+P.z*1.2); line += m6*(1.-c6)*.16*smoothstep(-.45,-.2,P.z); h += m6*c6*.3*smoothstep(-.45,-.2,P.z); dark += -.15*smoothstep(-.3,.5,P.z);
    float m7 = smoothstep(-.36,-.50,P.y)*smoothstep(-.6,.1,P.z), c7 = crease(P.y*9.+w*1.2+X*.8); line += m7*(1.-c7)*.24*smoothstep(-.45,-.2,P.z); h += m7*c7*.4*smoothstep(-.45,-.2,P.z);
    float nose = smoothstep(${f(NOSE.z-.085)},${f(NOSE.z-.045)},P.z + (P.y-${f(NOSE.y)})*.20)*(1.-maw); vec2 nq = (vec2(X+(P.y-${f(NOSE.y)})*.25,P.y-${f(NOSE.y)})-vec2(${f(NOSE.hole[0])},${f(NOSE.hole[1])}))/vec2(${f(NOSE.hole[2])},${f(NOSE.hole[3])}); float hole = smoothstep(1.05,.60,length(nq))*nose;
    blush += nose*.62 + bell_(M,vec3(.42,-.02,.30),.22)*(.15+.6*uE[3].z) + uE[3].z*.28 + smoothstep(.2,.14,er)*.5; wet += nose*.9 + .22*smoothstep(.35,.7,w) + smoothstep(.2,.14,er)*.5;
    nos = hole; dark += hole*.9; maw = max(maw, hole*.55);
    // Губы: влажный край вдоль всей пасти.
    float lips = smoothstep(.075,.02,abs(P.y+.20))*smoothstep(mix(.1,.34,uDraw),mix(.3,.46,uDraw),P.z)*(1.-nose)*(1.-maw); blush += lips*mix(.45,.25,uDraw); wet += lips*.7; h += lips*crease(P.z*13.+w*1.5)*.25;
    h += (noise(P*30.)*.13+noise(P*60.)*.05)*(1.-nose*.7); dark += (w-.5)*.10;
    tint = uE[3].w; thin = .15 + nose*.3;
    glow = exp(-er*er*48.)*uE[5].x;
    if (dr){
      // Лицо раскрашено, а не освещено: глазницы в сливу, щёки горят, морда
      // светлее лба, под челюстью тень. Переходы мягкие, мокрой кистью.
      float soc = smoothstep(.30,.15,er)*(1.-m1); dark = hole*.9 + soc*.20 + .34*smoothstep(-.20,-.46,P.y)*smoothstep(-.5,.1,P.z) - .10*smoothstep(.30,.80,P.z)*smoothstep(-.3,.0,P.y) - .07*smoothstep(.18,.42,P.y) + .05*m1*(1.-c1);
      blush += .55*bell_(M,vec3(.43,-.05,.26),.20) + soc*.25 - .25*smoothstep(.2,.45,P.y)*smoothstep(.6,.2,P.z);
      // Морщина растёт из нуля: мышца потянула — волосок стал линией.
      float a3 = P.z*6.+P.y*4.+w*1.2+X*X*3.; lk = m1*(.30+.45*min(sn,1.))*groove((P.z+.42*X*X-.12*P.y)*${f(RING)},.030+.050*min(sn,1.5));
      lk = max(lk,m3*min(ra*1.2,.8)*groove(a3,.060*min(ra,1.3))); lk = max(lk,m4*min(fw,1.)*.9*groove(P.x*9.+.5+w*.4,.075*min(fw,1.4)));
      lk = max(lk,m5*min(sm*.8,.8)*groove(length(vec2(P.z-.62,(P.y+.20)*1.1))*5.2+w*.4,.040*min(sm,1.6)));
      // Бровь — мазок туши, к концам тоньше.
      vec3 b0 = ${v3(BROW[0])}, b1 = ${v3(BROW[1])}, b2 = ${v3(BROW[2])}; float u0 = clamp(dot(M-b0,b1-b0)/dot(b1-b0,b1-b0),0.,1.), u1 = clamp(dot(M-b1,b2-b1)/dot(b2-b1,b2-b1),0.,1.), e0 = length(M-b0-(b1-b0)*u0), e1 = length(M-b1-(b2-b1)*u1), bu = e0 < e1 ? u0*.5 : .5+u1*.5;
      key = smoothstep(.005,-.004,min(e0,e1)-.027*pow(max(0.,1.-pow(abs(bu*2.-.85)*.87,2.)),.7)*(.8+.4*w)); }
  } else if (uMat == 1 || uMat == 11){
    float s = P.x, sq = P.z, cover = vQ.z, w = fbm(vec3(s*2.,cos(P.y)*2.,sin(P.y)*2.)); thin = vQ.x;
    // Под червями темно, на груди — кольца, на брюхе гладко: там плёнка.
    float wb = .35*sin(s*1.9)+.22*sin(s*4.3+1.), c = crease(s/.44 + wb*.35), fat = clamp(1.5-sq,.1,1.1)*(1.-thin*.82)*(1.-cover*.6)*smoothstep(-.4,.2,s);
    line += (1.-c)*fat*.70; h += c*fat*.9;
    float c2 = crease(s*6.4 + w*1.6 + sin(P.y*3.)*.25); line += (1.-c2)*fat*.16; h += c2*fat*.18;
    h += noise(vec3(s*16.,cos(P.y)*9.,sin(P.y)*9.))*.09*(1.-thin*.7);
    blush += thin*.24; wet += thin*.75 + .2; dark += cover*.03 + (w-.5)*.12*(1.-thin*.5);
    tint = uE[3].w*max(smoothstep(8.,-1.,s),cover);
    // Кольца большого червя: ровный ритм поперёк тела от шеи до хвоста. Они и
    // держат форму — по ним глаз читает объём и куда хвост повернул.
    if (dr){ float a = s*1.55+.10*sin(P.y*2.+s*.6), f1 = fract(a); band = smoothstep(.55,1.,f1)*smoothstep(1.02,.97,f1)*(1.-thin*.85)*smoothstep(-.6,.6,s); lk = groove(a,.045)*(1.-thin*.80)*smoothstep(-.6,.6,s)*.62; dark = 0.; }
    // Жилки под тонкой кожей.
    float ve = abs(noise(vec3(s*1.7,cos(P.y)*2.6,sin(P.y)*2.6)+2.)-.5); line += thin*smoothstep(.020,.0,ve)*.28;
  } else if (uMat == 13){                                   // червь-пловец
    float g = crease(P.x*16.55), be = vQ.z; line += (1.-g)*(.30-.18*be)*(1.-smoothstep(.5,1.,fr)*.6); lk = groove(P.x*9.6,.050)*.32; h += g*.42; wet = 1.05; tone = (vQ.x-.5)*mix(.62,.46,uDraw) + be*.16; blush += .22+.3*be; thin = .45; tint = uE[3].w*.9; dark += -.05;
  } else if (uMat == 2){
    float in_ = vQ.z, u = P.x, t = P.y, w = fbm(vec3(u*3.,t*4.,P.z*9.)); blush += in_*(.50-.30*u*u)+.10; thin = .9; tint = uE[3].w*.75; dark += -.06*in_ + .08*(1.-in_); wet += .1;
    float ve = abs(noise(vec3(u*3.+t*1.5,t*3.4,P.z*5.))-.5); line += in_*smoothstep(.035,.0,ve)*.34*smoothstep(.05,.3,t); h += in_*crease(u*3.2+t*.6+w)*.35*(1.-t) + noise(vec3(u*14.,t*20.,1.))*.10;
  } else if (uMat == 4){
    float w = fbm(P*7.), c = crease(P.y*3.6+w*.7); float body = smoothstep(.98,.80,abs(P.y)); line += (1.-c)*body*.12; h += c*body*.14; blush += .25 + .5*vQ.z; wet += .2+vQ.z*.9; dark += .03*(1.-vQ.w); glow = uE[5].x*.55*vQ.z; h += noise(P*40.)*.08; tint = uE[3].w; blush += uE[3].z*.2;
  }
  if (uMat == 3){
    // Глаз зверя: белка почти не видно, радужка во весь глаз и тлеет изнутри,
    // зрачок лежачий. Зрачок ищем по углу от взгляда — он честно едет по шару.
    vec3 q = normalize(P), g = uGaze.xyz; vec3 tx = normalize(cross(vec3(0,1,0),g)), ty = cross(g,tx); vec2 e = vec2(dot(q,tx),dot(q,ty)); float a = acos(clamp(dot(q,g),-1.,1.)), an = atan(e.y,e.x), ir = .58, gw = uE[5].x;
    float pa = a*length(vec2(cos(an)*.86,sin(an)*1.04)), pu = .21*uGaze.w;
    vec3 L = normalize(vec3(-.45,.72,.55)); float d = mix(dot(N,L)*.5+.5,.8,uDraw), v1 = abs(noise(vec3(an*2.2,a*5.,uEye.x))-.5);
    vec3 c = mix(uBile[2],uWhite,.72); c = mix(c,uG[2],smoothstep(.06,.0,v1)*.35+.06); c = mix(c,uF[1],smoothstep(1.05,1.6,a)*.5);
    float fib = noise(vec3(an*9.,a*3.,uEye.x+9.)); vec3 ic = mix(mix(uBile[2],uBile[1],.45),uBile[1],smoothstep(pu,ir,a)*.9); ic = mix(ic,uBile[2],fib*.35*smoothstep(ir,pu,a)); ic = mix(ic,uInk,smoothstep(ir*.84,ir,a)*.85);
    c = mix(ic,c,smoothstep(ir-.02,ir+.04,a)); c *= mix(mix(uF[1],vec3(1),.25),vec3(1),smoothstep(.15,.75,d)*.8+.2*gw);
    c = mix(c,mix(uBile[2],uAcid,.45),gw*gw*.85*smoothstep(ir*1.1,pu,a)); c = mix(uInk,c,smoothstep(pu-.03,pu+.03,pa)); c = mix(c,uAcid,gw*gw*smoothstep(.09,.0,abs(pa-pu-.05))*.5);
    c = mix(c,uF[0],(1.-smoothstep(.05,.50,uEye.y-dot(q,uEyeM[1])))*(.70-.45*gw));      // тень от века
    vec3 H = normalize(L+V); float s = pow(max(dot(N,H),0.),90.); c = mix(c,uWhite,smoothstep(.25,.5,s)); float s2 = (1.-uDraw)*pow(max(dot(N,normalize(vec3(.55,-.45,.7)+V)),0.),40.); c = mix(c,uWhite,smoothstep(.35,.9,s2)*.25);
    o = vec4(c,deep(vP)); return; }
  if (uMat == 12){ vec3 H2 = normalize(normalize(vec3(-.46,.74,.56))+V); float s = pow(max(dot(N,H2),0.),30.); o = vec4(mix(mix(uF[4],uAcid,.25),uWhite,smoothstep(.3,.7,s)),.38+.5*fr+.5*smoothstep(.3,.7,s)); return; }
  // ---------- КИШЕНИЕ ----------
  // Рельеф червей из развёртки: наклон ложится поверх кожи, щели между ними
  // темнее. Где червь поднят, свои складки большого тела под ним гаснут.
  if (uBoil > 0. && uMat < 2){
    if (uMat == 0 && P.z < -.5) discard;                     // дальше кожа уже тела: поверхность одна
    vec2 q = uMat == 1 ? vB.xy : kinHead(P,uRoot), uv = kinUV(q.x,q.y), du = dFdx(uv), dv = dFdy(uv); du.y -= round(du.y); dv.y -= round(dv.y); float cv = uMat == 1 ? vQ.z : kinMask(P,q.y);
    vec4 k = textureGrad(uKin,uv,du,dv); vec2 m = (k.rg*2.-1.)*cv; float hh = k.b*cv, l = length(vec3(m,hh)), near = textureLod(uKin,uv,4.).b*cv, free = smoothstep(.32,.72,l);
    vec3 a = dFdx(vP), b = dFdy(vP); float det = du.x*dv.y-du.y*dv.x, sg = det < 0. ? -1. : 1.; vec3 Ts = normalize((a*dv.y-b*du.y)*sg+1e-9), Tt = normalize((b*du.x-a*dv.x)*sg+1e-9);
    // Складки кожи — до рельефа: погасишь их уже в высоте — по краю червя
    // встанут зубцы (высота там прыгает, а нормаль берётся из её разностей).
    line *= 1.-free*.85; if (!dr) N = normalize(mix(bump(N,h,.030),N,free*.9)); vec3 rel = Ts*m.x+Tt*m.y; if (!dr) N = normalize(rel+N*(hh+max(0.,1.-l)));
    line += smoothstep(.80,1.,length(m)/max(l,.05))*free*.75;
    // В рисунке у рельефа нет туши вовсе: червь под кожей — это тон, теневой
    // бок и тонкий край, слитые черви — одни мягкие ложбины.
    if (dr){ float seam = textureLod(uKin,uv,2.).b*cv-hh; lk = max(lk*(1.-free),smoothstep(.62,.88,length(m)/max(l,.05))*free*.55); band = band*(1.-free) + .9*smoothstep(.15,.55,-dot(rel,normalize(vec3(-.46,.74,.3)))) + .8*smoothstep(.02,.10,seam); }
 ao *= 1.-clamp((near*1.15-hh)*1.5,0.,.55); ao *= 1.-.62*smoothstep(.24,.03,k.a)*cv; tone = k.a < .25 ? 0. : (k.a-.5)*cv*(.35+.65*free); wet += free*.35; blush += cv*.16; dark += cv*.035*(1.-free); }
  else if (!dr) N = bump(N,h,.030);
  vec3 L = uWorld > .5 ? normalize(mat3(uV)*vec3(-.5,.8,.35)) : normalize(vec3(-.46,.74,.56)); float nl = dot(N,L), up = (mat3(uV)*vec3(0,1,0)).y;
  float brush = fbm(vW*5.+vec3(0,uTime*.0,0))-.5, d = nl*.5+.5 + brush*.07;
  // Мягкая лепка и мазки пополам: uSoft 1 — гладко, 0 — чёткими пятнами.
  float t = smoothstep(.10,1.02,d), st = t*5., q = (floor(st)+smoothstep(.5-.34*uSoft-.12,.5+.34*uSoft+.12,fract(st)))/5.; t = mix(t,q,.75);
  t = mix(.10,.80,t); t *= mix(.42,1.,ao); t += .10*max(-N.y,0.)*ao; t -= dark*.55 + line*.26; t -= pow(fr,2.6)*.16;
  vec3 H = normalize(L+V); float nh = max(dot(N,H),0.), sp = smoothstep(.45,.95,pow(nh,gl)*(1.+brush*1.6))*.30*wet + smoothstep(.35,.60,pow(nh,110.))*.75*smoothstep(.3,1.,wet);
  if (dr){
    // Место на самой вещи, а не в мире: пятна не плывут по телу.
    vec3 Q = uMat == 1 ? vec3(P.x*.31,cos(P.y)*.7,sin(P.y)*.7) : uMat == 13 ? vec3(P.x,cos(P.y)*.1,sin(P.y)*.1)+vQ.x*17. : uMat == 2 ? vec3(P.x*.3,P.y*.8,P.z*5.) : P;
    float bl = fbm(Q*2.6)-.5, dry = noise(Q*40.)-.5, dd = dot(normalize(vF),L)*.5+.5+bl*.09+dry*.035-(1.-ao)*.26;
    t = .715 - .105*smoothstep(.50,.45,dd) - .125*smoothstep(.27,.22,dd) + bl*.09 + dry*.02 - dark*.42 - band*.050; blush += bl*.4 + .14*smoothstep(.50,.45,dd); blot = bl;
    if (uMat == 4) key = smoothstep(.90,.95,abs(P.y));      // край века: ею глаз и говорит
    sp = uMat == 9 || uMat == 8 ? 0. : smoothstep(.50,.56,pow(nh,46.)*(1.+dry*.3))*smoothstep(.85,1.,wet)*(uMat == 13 ? .0 : .55); }
  float rim = (1.-uDraw)*pow(fr,3.5)*smoothstep(.1,.9,N.y*.6+.5-N.x*.5)*.30;
  vec3 c;
  if (uMat == 5 && dr){ float k = vQ.z, sh = smoothstep(.50,.44,dot(N,L)*.5+.5); c = mix(mix(uBone[1],uBone[0],smoothstep(.25,.55,k)*.75+.25),uWhite,.08*smoothstep(.6,.9,k)); c = mix(c,uBile[2],.10+.22*vQ.w*(1.-k)); c = mix(c,mix(uBone[2],uF[3],.30),sh*.45);
    if (uHead == 0) c = mix(mix(uG[1],uF[3],.62-.25*sh),c,edge(.10,k)); }
  else if (uMat == 6 && dr){ float u = vB.y, mid = abs(cos(vB.x)), top = step(0.,sin(vB.x)), sh = smoothstep(.47,.42,dot(N,L)*.5+.5);
    c = mix(mix(uG[1],uF[3],.34),mix(uG[0],uG[1],.62),max(sh*.8,1.-top)); if (vQ.x < .5){
      c = mix(c,mix(uG[0],uG[1],.35),top*smoothstep(.11,.05,mid)*smoothstep(.18,.34,u)*smoothstep(.95,.84,u)*.85); c = mix(c,mix(uF[3],uF[4],.45),top*smoothstep(.10,.06,abs(mid-.44-.10*(u-.7)))*smoothstep(.55,.62,u)*smoothstep(.86,.78,u)*step(0.,cos(vB.x)*-1.)*.60);
      c = mix(c,mix(uG[0],uF[0],.35),.38*smoothstep(.40,.37,u)); c = mix(c,uF[0]*.8,.60*smoothstep(.20,.17,u)); } else c = mix(c,mix(uG[0],uF[0],.2),.35); }
  else if (uMat == 5){ float k = vQ.z; c = mix(uBone[1],uBone[0],t*1.15); c = mix(c,uBile[1],(.55-.5*k)*.8); c = mix(uF[1],c,smoothstep(-.1,.5,t+.18)); c = mix(c,uWhite,sp*1.4); c = mix(c,uF[0],(1.-vQ.y)*.55); }
  else if (uMat == 6){ float gr = smoothstep(.0,.5,abs(vB.x-4.712)), pa = noise(vec3(vB.x*9.,vB.y*60.,3.)); t = t*mix(.72,1.,gr)+(pa-.5)*.14; c = mix(uG[0],uG[1],t*1.5); c = mix(c,uF[3],smoothstep(.45,.85,t)*.55); c = mix(uF[0],c,mix(.35,1.,vQ.y)); c = mix(c,uWhite,smoothstep(.5,.9,pow(nh,40.)*(1.+brush*2.))*.55); }
  else if (uMat == 8){
    // Нутро. Вид — vQ.x (worm3d-guts.js). Еда под стенкой: стенка тянется и
    // светлеет, а комок просвечивает — жёлтый в пищеводе, бурый к выходу.
    float k = vQ.x, far = smoothstep(.0,1.3,-(vP.z-uFog0)); vec3 mud = mix(uBile[0],uG[0],.42);
    if (k < .5){ c = mix(ramp(t*.75+.18),uG[2],.30); if (k > .2) c = mix(c,uF[3],.30); float seg = crease(vQ.z*58.); c = mix(c,uF[1],(1.-seg)*.55); c = mix(c,mix(mix(uBile[2],uBile[1],.45),mud,k > .35 ? 1. : k > .2 ? 0. : smoothstep(.1,.85,vQ.z))*(.60+.85*t),vQ.w*.92*(.60+.40*seg)); }
    else if (k < 1.5){
      // Желудок: мешок в цвет тела, в нём сок — у голодного на донышке. Ручка
      // uHero ведёт его от «как соседние кишки» до бледной стенки с кислотным соком.
      float ru = noise(vec3(cos(vB.x)*3.2,sin(vB.x)*3.2,vB.y*2.4)), fo = crease(vB.x*1.27+ru*1.4), in_ = vQ.w, dp = smoothstep(.0,.35,in_), ed = pow(fr,1.6); vec2 bq = vec2(vB.x*2.6,vW.y*9.-uTime*.35), bc = fract(bq)-.5; float bu = smoothstep(.055,.03,abs(length(bc+(hash(vec3(floor(bq),3.))-.5)*.5)-.13-.10*hash(vec3(floor(bq),5.))))*step(.55,hash(vec3(floor(bq),9.)));
      c = mix(mix(uF[2],uBile[2],mix(.06,.34,uHero)),mix(uF[3],uBile[2],mix(.06,.56,uHero))*mix(.90,1.,uHero),smoothstep(.46,.72,t)); c = mix(c,uF[2],(1.-fo)*.55*smoothstep(.06,.2,vB.y));
      vec3 ju = mix(mix(uBile[0],uAcid,.34*uHero),mix(mix(uBile[1],uF[2],.34*(1.-uHero)),uAcid,.78*uHero),clamp(t*.9+.25*vQ.y,0.,1.)); ju = mix(ju,uBile[2],bu*mix(.18,.55,uHero)); c = mix(c,ju,dp*(mix(.62,.84,uHero)-.42*ed)); c = mix(c,mix(uBile[2],mix(uAcid,uWhite,.45),uHero),smoothstep(.5,.0,abs(in_-.5))*mix(.22,.75,uHero));
      c = mix(c,uF[4],ed*.45*uHero*step(.5,t)); far *= mix(1.,.3,uHero); }
    else if (k < 2.5){ c = mix(mix(uF[0],uG[0],.55),mix(uF[1],uG[0],.30+.25*vQ.w),smoothstep(.44,.72,t)); far = 0.; }
    else if (k < 3.5){
      // Сердце: мышца с косым волокном, жир в бороздах, сосуды каждый своего тона.
      float pt = smoothstep(.2,.8,vQ.z), fb = noise(vec3(P.x*9.+P.y*16.,P.y*7.-P.x*9.,P.z*9.)), fat = smoothstep(.62,.40,abs(P.y-.085+P.x*.35)*13.+noise(P*26.)*.9)*(1.-pt); int id = int(vQ.w+.5);
      c = mix(mix(mix(uG[0],uF[1],.35),mix(uG[0],uG[1],.35),uHero),mix(mix(uG[1],uF[2],.42),mix(uG[1],uG[2],.55),uHero),smoothstep(.46,.72,t)); far *= mix(1.,.2,uHero); c = mix(c,uG[0],smoothstep(.56,.74,fb)*.40); c = mix(c,mix(uF[3],uBile[2],.45)*(.5+.75*t),fat*mix(.45,.80,uHero));
      vec3 ve = id == 0 ? mix(mix(uF[1],uG[0],.4),mix(uBrood[1],uG[1],.4),t*1.3) : id == 1 ? mix(uBrood[6],uBrood[7],t*1.45) : id == 2 ? mix(uBrood[9],uBrood[10],t*1.35) : mix(uF[0],uBrood[9],t*1.5);
      c = mix(c,mix(ve,mix(uF[1],uF[2],t*1.5),.38*(1.-uHero)),pt); c *= mix(.58,1.,vQ.y); c = mix(c,mix(uG[2],uF[4],.45),pow(fr,2.2)*.55*uHero*step(.5,t)); }
    else if (k < 4.5){ int f = int(vQ.w+.5)*3, g = (f+6)%15; float u = vQ.z, seg = crease(u); c = mix(uBrood[f],uBrood[f+1],t*1.45); c = mix(c,uBrood[f+2],smoothstep(.62,.72,t)*.35+.30*smoothstep(.45,.75,noise(vec3(u*.7,vQ.w*9.,3.)))); c = mix(c,uBrood[g+1]*(.6+.6*t),smoothstep(.052,.040,abs(vB.y-.27))*.8); c = mix(c,uBrood[f]*.62,(1.-seg)*.62); c = mix(mix(uG[0],uF[1],.55),c,vQ.y*(k < 3.9 ? .62 : mix(.60,1.,uHero))); }
    else if (k < 5.5){ float sd = smoothstep(.10,.34,sin(vB.x+.6)*.5+.5-.30*noise(vec3(cos(vB.x)*2.,sin(vB.x)*2.,vB.y*1.5))+.06*sin(vB.x*23.)*smoothstep(.2,.9,vB.y))*smoothstep(.30,.75,vB.y)*smoothstep(2.9,2.3,vB.y); c = mix(mix(uBile[0],uAcid,.42),mix(uBile[1],uAcid,.62),smoothstep(.45,.72,t)); c = mix(c,mix(uG[0],mix(uG[1],uBrood[4],.25),smoothstep(.40,.66,t)),sd*.94); c = mix(c,uBile[0],smoothstep(.34,.08,vB.y)*.7); far = 0.; }
    else { c = k < 6.5 ? mix(uF[0],uBile[0],t) : mix(mix(uF[0],uG[0],.35),mix(mud,mix(uBile[1],uG[1],.35),.45),t*1.4); far = 0.; }
    if (k < .5) c = mix(c,mix(uG[0],uF[1],.45),.34*(1.-vQ.w)); c = mix(c,uWhite,smoothstep(.4,.9,pow(nh,46.))*(k > 6.5 ? .25 : k < .5 ? .25 : k > 1.5 && k < 2.5 ? .06 : k < 4.5 ? mix(.16,.62,uHero) : .62)); c = mix(c,uF[1],far*.55); }
  else if (uMat == 9){ c = mix(uBone[2],uBone[0],t*1.25); if (uD <= 0. && uHead == 0) c = mix(c,mix(uG[0],uF[1],.45),.46); c = mix(uF[1],c,smoothstep(.02,.45,t)); if (uHead==1) { c = mix(c,uF[0],(1.-vQ.y)*.8); c = mix(c,uBone[2],smoothstep(.02,.0,abs(noise(vB*5.)-.5))*.5); } c = mix(c,uF[2],uFog0 < 90. ? smoothstep(.0,1.3,-(vP.z-uFog0))*.5 : 0.); c = mix(c,uWhite,sp*.5); }
  else if (uMat == 10){
    // Мышцы. Волокна тянутся вдоль тела, между ними видны кольцевые, а
    // цвет честный: сократилась — налилась кровью.
    float a, b, ac = clamp(vQ.w,0.,1.), sq;
    if (uHead==1){ float X = abs(P.x); vec2 e = vec2(X-.33,P.y-.19), mo = vec2(P.z-.66,P.y+.20); float we = smoothstep(.30,.18,length(e))*smoothstep(.1,.25,P.z), wm = smoothstep(.17,.10,abs(mo.y))*smoothstep(.25,.45,P.z)*(1.-we);
      // Круговые мышцы глаза и рта, жевательная — веером от скулы.
      a = atan(P.y-.10,P.z-.20)*3.6; b = length(vec2(P.y-.10,P.z-.20)); if (P.z > .5) { a = atan(P.y,P.x)*3.; b = P.z; } if (wm > .5) { a = mo.y*22.; b = mo.x; } if (we > .5) { a = length(e)*17.; b = atan(e.y,e.x); } sq = 1.; ac = .25+uE[3].z*.6; }
    else { a = P.y*2.86+.3*sin(P.x*.7); b = P.x; sq = P.z; ac = clamp(ac + (1.-sq)*1.3,0.,1.); }
    float band = crease(a*.5+.5), fib = noise(vec3(a*7.,b*(uHead==1?4.:1.3),1.)), cr2 = uHead==1 ? 1. : crease(b*2.27);
    if (uDraw > .5) t = mix(.34,.72,smoothstep(.35,.39,dot(N,L)*.5+.5-(1.-ao)*.4+(fib-.5)*.12)); else { N = bump(N,band*2.2+fib*.22+cr2*.10,.03); t = mix(.05,.98,smoothstep(.1,1.,dot(N,L)*.5+.5))*mix(.5,1.,ao); }
    vec3 mr = mix(uF[2],uG[1],.35+.45*ac), mh = mix(uF[3],uG[2],.35+.35*ac); c = mix(mix(uG[0],uF[0],.35),mr,smoothstep(.0,.5,t)); c = mix(c,mh,smoothstep(.5,1.,t)*.85); c = mix(c,uF[4],smoothstep(.60,.9,fib)*.22*(1.-ac*.6)*band);
    c = mix(c,mix(uF[2],uF[4],t),smoothstep(.55,.30,band)*.55); c = mix(c,uF[0],smoothstep(.30,.0,band)*.85); c = mix(c,uF[4],(1.-cr2)*.10); c = mix(c,uWhite,smoothstep(.5,.9,pow(max(dot(N,H),0.),38.))*.5*(1.-uDraw));
    if (uHead==0 && uSee > 0. && uDraw < .5){ vec4 i = texture(uIn,gl_FragCoord.xy/uRes); c = mix(c,mix(uF[1],i.rgb,i.a),smoothstep(.55,1.,vQ.x)*(1.-fr)*.9*smoothstep(.72,.45,band)); }
    if (uHead==1) { c = mix(c,uG[0]*.6,vQ.z); vec2 nq = (vec2(abs(P.x)+(P.y-${f(NOSE.y)})*.25,P.y-${f(NOSE.y)})-vec2(${f(NOSE.hole[0])},${f(NOSE.hole[1])}))/vec2(${f(NOSE.hole[2])},${f(NOSE.hole[3])}); c = mix(c,uF[0]*.6,smoothstep(1.05,.6,length(nq))*step(1.02,P.z)); } }
  else {
    vec3 ring = mix(uF[1],uF[2],.22); c = ramp(t); c = mix(c,mix(uG[1],uG[2],t),clamp(blush,0.,1.3)*mix(.26,.44,uDraw)*smoothstep(.02,.35,t)); c = mix(c,mix(uBile[0],mix(uBile[1],uAcid,.42),smoothstep(.1,.7,t)),tint*.56);
    c = mix(c,tone > 0. ? mix(uF[2],uF[4],t) : mix(uG[0],mix(uF[2],uBile[2],.25),t),clamp(abs(tone)*3.0,0.,.62));
    // ---------- ВЫЛЕЗ — СТАЛ ОТДЕЛЬНЫМ ----------
    // Внутри червь цвета тела, снаружи — сам по себе: чем выше над кожей, тем
    // дальше его цвет. Семейств пять (PALETTE.brood), все розовые, но розовый
    // разный: вишня, малина, лосось, пыльная роза, кость. Было два — багровый и
    // бледный, — и читалось это «темнее да светлее», а не разными червями.
    // И он не крашеная колбаска: у живого червя своя карта. Передний конец
    // гуще, хвост бледнее, поясок другого оттенка, спина темнее боков, сквозь
    // кожу идёт кишка, кольца чуть разные. Одним ровным цветом он переставал
    // читаться червём (игрок). Тонов три, m — который из них.
    if (uMat == 13){ float lit = smoothstep(.47,.70,t), id = vQ.x*41., u = P.z, top = smoothstep(.1,.95,sin(P.y)), fm = fract(vQ.x*7.31); int f = int(fm*4.999)*3, g = (f+(fm*4.999-floor(fm*4.999) < .5 ? 3 : 12))%15;
      float m = .56 + (noise(vec3(P.x*3.4,id,1.))-.5)*1.15 + (hash(vec3(floor(P.x*9.6),floor(id),2.))-.5)*.26 - .34*smoothstep(.70,1.,u) + .20*smoothstep(.30,.0,u) - .16*top;
      float gut = top*smoothstep(.10,.25,u)*smoothstep(.66,.52,u)*smoothstep(.34,.60,noise(vec3(P.x*6.,id,7.))+.12);
      vec3 own = mix(mix(uBrood[f],uBrood[f+1],smoothstep(.10,.48,m)),uBrood[f+2],smoothstep(.58,1.,m)); own = mix(own,uBrood[g+1],smoothstep(.62,.34,noise(vec3(P.x*1.7,id,13.)))*.34);
      own = mix(own,uBrood[f]*.86,gut*.50); own = mix(own,uBrood[g+1],vQ.z*.78);
      c = mix(c,own*mix(vec3(.86,.74,.76),vec3(1),lit),vQ.w*.95); ring = mix(ring,uBrood[f]*.72,vQ.w*.7); }
    // Свет, прошедший сквозь плоть: тёплая кайма на границе тени.
    c += (1.-uDraw)*(uG[2]-c)*exp(-pow((nl+.02)/.26,2.))*(.10+.20*thin)*ao;
    if (uMat == 1 && uSee > 0.){
      // Живот-плёнка: чем круче к нам повёрнут, тем глубже видно. Картинку
      // нутра чуть сдвигает рельеф кожи — как через мокрый целлофан.
      vec2 uv = gl_FragCoord.xy/uRes + N.xy*vec2(.010,.006); vec4 i = texture(uIn,uv); float see = smoothstep(.12,.95,thin)*pow(max(dot(normalize(vN),V),0.),.55)*uSee*(1.-line*.5);
      float own = smoothstep(.80,.97,i.a)*smoothstep(.12,.55,see)*uHero; vec2 hq = (gl_FragCoord.xy-uHeart.xy)/uHeart.z; float lamp = exp(-dot(hq,hq)*1.1)*uHeart.w*uHero;
      vec3 deep = mix(uG[0],uF[1],.45), in_ = mix(deep,i.rgb,clamp(i.a*1.25,0.,1.)*.94); in_ = mix(in_,mix(uF[2],uG[2],.25),(.18+.10*t)*(1.-own*.80)); in_ *= mix(.74+.42*t,1.04,own*.75); in_ += uG[2]*lamp*(.34-.16*own); c = mix(c,in_,see*mix(.86,.97,own)); c += (uG[2]-c*.4)*lamp*.20*(1.-see); see_ = see; sp *= .55; }
    if (uMat == 0 && dr && nos > 0.){ c = mix(c,uF[0]*.6,nos*.85); sp *= 1.-nos; }
    // Только там, где рот: остальной голове этот счёт ни к чему.
    if (uMat == 0 && dr && abs(P.x) < .47 && abs(P.y+.32) < .40 && P.z > -.36){
      // ---------- ПАСТЬ ----------
      // Раскрашена зонами, свет сюда не заходит: десна светлая полосой вдоль
      // зубов, нёбо с рёбрышками, дно темнее, горло — провал. Глубину дают две
      // ступени тона дугой, а не чернота: чёрная дыра и читалась заглушкой.
      float j = smoothstep(.40,.60,vQ.x), X = abs(P.x); vec3 g = arch(P,j); float in_ = g.x, w = blot*.05;
      float my = max(vQ.z,smoothstep(-.060,-.024,in_)*mix(smoothstep(.090,.115,-g.y)*smoothstep(-.245,-.225,g.y),smoothstep(-.300,-.270,g.y),j)*edge(.16,g.z));
      float gum = edge(-.060,in_)*edge(-.056+w*.5,-in_), z = g.z+w+.55*X*X, pal = (1.-j)*(1.-gum);
      vec3 m = mix(mix(uG[1],uF[2],.42),mix(uG[0],uG[1],.55),j); m = mix(m,mix(uG[1],uF[3],.60),pal*groove((g.z+1.5*X*X)*9.,.17)*.75*edge(.24,g.z)*edge(.012,X)*edge(.075,in_));
      m = mix(m,mix(uG[0],uF[0],.25),.38*edge(-.52,-z)*(1.-gum*.6)); m = mix(m,mix(uG[0],uF[0],.50),.58*edge(-.28,-z)); // Глотка — провал в арке: вокруг неё нёбная занавеска. Само нёбо с
      // обычного ракурса прячут верхние зубы, а арку видно спереди.
      vec2 th = vec2(X/.150,(P.y+.265)/.125); float bk = edge(-.10,-P.z), hol = bk*edge(-1.,-length(th)+w*2.); m = mix(m,mix(uG[0],uG[1],.28),bk*.85); m = mix(m,uG[0],bk*edge(-1.28,-length(th)+w*2.)*.55); m = mix(m,uF[0]*.55,hol);
      m = mix(m,mix(mix(uG[1],uF[3],.62),uG[0],.50*edge(-.34,-z)),gum*edge(.12,z)); m = mix(m,uG[0],.45*gum*edge(.040,in_));
      c = mix(c,m,smoothstep(.44,.56,my)); lk = lk*(1.-my); key = max(key*(1.-my),.0); c = mix(c,uF[0],.72*smoothstep(.22,.42,my)*smoothstep(.72,.52,my)); sp *= (1.-my)*(1.-nos); }
    else if (uMat == 0 && !dr){ vec3 m = mix(uF[0]*.55,mix(uG[0],uG[1],.55),smoothstep(.05,.75,t)*ao*ao); m = mix(m,uWhite,smoothstep(.5,.9,pow(nh,50.))*.35*ao); c = mix(c,m,smoothstep(.25,.75,maw)); sp *= 1.-maw; }
    c += (uAcid*1.05-c)*clamp(glow*(.25+.55*glow)*(.5+.5*ao),0.,.75);
    c = dr ? mix(mix(c,ring,lk),uF[0],key*.92) : mix(c,uF[0],line*.34); c = mix(c,uF[4],sp); c = mix(c,uWhite,smoothstep(.5,1.,sp)*.5); c = mix(c,mix(uF[3],uF[4],.5),rim); }
  if (uLair > 0.){ vec3 c0 = c;
    // Логово: свет один, сверху, низ тонет; сзади кайма цвета глаз. Брюхо
    // тлеет изнутри — иначе в темноте его прозрачность пропадает.
    vec3 wn = N*mat3(uV); float top = smoothstep(-.55,.85,wn.y*.75+N.z*.25)*smoothstep(-.6,3.2,vW.y); c = mix(c*mix(uF[0],uF[1],.35)*1.1,c*mix(vec3(1),uF[4],.35)*1.12,clamp(max(top*1.15+glow,see_*.80),0.,1.)); c += uG[2]*see_*.06; if (uMat == 8 || uMat == 9) c = c0; c += mix(uBile[1],uAcid,.3)*pow(fr,3.)*smoothstep(-.1,.8,N.x*.8+N.y*.3)*.42*(1.-line*.6); }
  if (uMat == 11){ o = vec4(mix(uF[2],uF[4],pow(fr,1.5)),.06+.46*pow(fr,2.2)); return; }
  // В картинке нутра альфа — метка: 1 — герой (сердце, желудок), меньше —
  // массовка. По ней кожа решает, сколько мути положить сверху (uHero).
  o = vec4(c,uD <= 0. && (uMat == 9 || uMat == 8 && (vQ.x < .5 || vQ.x > 1.5 && vQ.x < 2.5 || vQ.x > 3.6 && vQ.x < 3.9)) ? .78 : deep(vP)); }`.replace('void main(){', 'float bell_(vec3 p, vec3 c, float r){ vec3 d = p-c; return exp(-dot(d,d)/(r*r)); }\nvoid main(){');

    // ---------- ПОЛ ----------
    // Доски комнаты, пятно света и тень, собранная из колец тела.
    const FS_FLOOR = HEAD + NOISE + `
in vec3 vW, vP; in vec4 vQ; out vec4 o; uniform vec3 uWood[4], uInk, uF[5], uWet; uniform vec4 uSh[12], uTrail[24]; uniform vec3 uMid; uniform float uLair, uDraw;
//@
void main(){ vec2 p = vW.xz, c = p-uMid.xz; float r = length(c); float sh = 1., near = 1.;
  for (int i=0;i<12;i++){ vec4 s = uSh[i]; float d = length(p-s.xz-vec2(.10,-.06)*s.y)/(s.w*(1.05+s.y*.25)); float k = .80/(1.+pow(max(s.y-s.w,0.)*1.1,2.)); sh *= 1.-k*.62*exp(-d*d*1.35); near *= 1.-.55*k*smoothstep(1.02,.55,d); }
  float row = floor(p.y/.62), x = p.x+hash(vec3(row,3.,1.))*5., pl = floor(x/2.6), id = hash(vec3(row,pl,7.)), g = noise(vec3(x*1.1,p.y*14.,id*9.)); vec3 w = mix(uWood[1],uWood[2],.35+.65*id); w = mix(w,uWood[3],smoothstep(.55,.8,g)*.35); w = mix(w,uWood[1],smoothstep(.45,.2,g)*.30);
  float e1 = abs(fract(p.y/.62)-.5)*2., e2 = abs(fract(x/2.6)-.5)*2.; w = mix(w,uWood[0],max(smoothstep(.95,.985,e1),smoothstep(.988,.996,e2))*.8);
  float wet = 0.; for (int i=0;i<24;i++){ vec4 s = uTrail[i]; if (s.w<=0.) continue; vec2 d = p-s.xy; wet = max(wet,s.w*smoothstep(s.z,s.z*.55,length(d)+noise(vec3(p*7.,2.))*.12)); }
  w = mix(w,uWood[0],wet*.28); w = mix(w,uWet,wet*smoothstep(.56,.72,noise(vec3(p*5.,4.)))*.32);
  // В рисунке тень — одно пятно с рваным краем, а пол — клочок на бумаге.
  if (uDraw > .5){ float j = noise(vec3(p*9.,1.))*.16+noise(vec3(p*2.2,5.))*.14; sh = mix(.45,1.,smoothstep(.60,.64,sh+j*.6-.08)); near = mix(.55,1.,smoothstep(.55,.60,near+j*.5)); w = mix(w,uWood[2],.35); }
  w = mix(mix(uInk,uWood[0],.45),w,sh); w = mix(uInk,w,mix(.35,1.,near)); w = mix(w,uWood[3],.16*exp(-r*r*.10)*sh);
  float n = noise(vec3(atan(c.y,c.x)*5.,1.,2.))*.25; if (uLair > 0.) { w = mix(w*uF[1]*.55,w*mix(uF[3],uF[4],.5)*1.05,exp(-r*r*.16)); n += .6; } if (uDraw > .5) { n = noise(vec3(p.x*1.3,p.y*7.,2.))*1.5+noise(vec3(p.x*9.,p.y*22.,2.))*.5; o = vec4(w,1.-smoothstep(4.35,4.5,r+n)); return; } o = vec4(w,1.-smoothstep(4.2,5.7,r+n)); }`;
    // ---------- ТЬМА ----------
    // Фон логова: столб света сверху и пыль в нём. Один прямоугольник.
    const VS_SKY = HEAD + `layout(location=0) in vec3 aP; out vec2 q; void main(){ q = sign(aP.xz); gl_Position = vec4(q,.9999,1.); }`;
    const FS_SKY = HEAD + NOISE + `in vec2 q; out vec4 o; uniform vec3 uF[5], uInk, uWhite; uniform float uTime; uniform vec2 uRes;
void main(){ float y = q.y*.5+.5, w = .20+.55*(1.-y), b = exp(-pow(abs(q.x)/w,2.4))*smoothstep(-.1,1.,y)*(.8+.35*noise(vec3(q.x*4./w,y*.6,2.))); vec2 d = vec2(q.x*uRes.x/uRes.y,q.y)*26.; float m = smoothstep(.985,1.,noise(vec3(floor(d),uTime)))*smoothstep(.35,.1,length(fract(d)-.5)); vec3 c = mix(uInk*.55,uF[0],.25+.35*y); c = mix(c,mix(uF[1],uF[3],.4),b*.55); o = vec4(mix(c,uWhite,m*b*.5),1.); }`;
    // ---------- ЛИСТ ----------
    // Последний проход: весь кадр ложится на бумагу. Шум сбивает пиксели на
    // полтора — и линия, и край пятна становятся шершавыми разом, а зерно
    // садится в краску. Дрожь линии живёт тактами (uTime), зерно стоит: бумага
    // под рисунком не шевелится.
    // ---------- БУМАГА ----------
    // Зерно, волокна и разводы от кадра к кадру не меняются: пекутся один раз
    // на размер холста (r — зерно, g — волокна и разводы, b и a —
    // неподвижная часть шершавого края).
    const FS_PAPER = HEAD + `in vec2 q; out vec4 o; uniform vec2 uRes;
float h2(vec2 p){ vec3 a = fract(vec3(p.xyx)*.1031); a += dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }
void main(){ vec2 p = gl_FragCoord.xy/(uRes.x/390.); float f = n2(vec2(p.x*.9+p.y*.25,p.y*.16))*.6+n2(vec2(p.x*.14,p.y*.8+p.x*.2)+50.)*.4-.5, b = n2(p*.035+3.)-.5;
  vec2 w = (vec2(n2(p*.42),n2(p*.42+17.))+vec2(n2(p*1.3+5.),n2(p*1.3+71.)))*.5; o = vec4(n2(p*1.15)*.5+n2(p*2.6+9.)*.5, (f*.07+b*.05)/.12+.5, w); }`;
    // Сцена (uPic) может быть мельче листа: край всё равно шершавит шум, а
    // зерно остаётся в полную резкость — подмены не видно.
    const FS_PAGE = HEAD + `in vec2 q; out vec4 o; uniform sampler2D uPic, uPaper; uniform sampler3D uNoise; uniform vec2 uRes; uniform float uTime, uDraw, uCast; uniform vec3 uF[5];
//@
float h2(vec2 p){ vec3 a = fract(vec3(p.xyx)*.1031); a += dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
vec2 nn(vec2 p, float z){ vec2 i = floor(p), f = p-i; f = f*f*(3.-2.*f); return textureLod(uNoise,(vec3(i+f,z)+.5)/64.,0.).rg-.5; }
void main(){ vec2 u = gl_FragCoord.xy; if (uDraw < .5){ o = vec4(texture(uPic,u/uRes).rgb,1.); return; }
  float px = uRes.x/390.; vec2 p = u/px, w; vec4 pp = texelFetch(uPaper,ivec2(u),0)-.5; w = nn(p*.10+uTime,3.)*.9 + pp.ba*1.5;
  vec4 k = texture(uPic,(u+w*px)/uRes); vec3 c = k.rgb;
  // Ближняя форма роняет тень на дальнюю: идём к свету и ищем, кто загородил.
  // Одна чистая тень вместо каши — по ней хвост отделяется от тела. Что
  // дальше середины, ещё и чуть темнее.
  if (k.a < .975){ float sh = 0.; float ji = h2(floor(u))-.5; for (int i=1;i<=8;i++){ float f = (float(i)+ji)/8.5; float d = k.a-textureLod(uPic,(u+w*px+vec2(-.50,.86)*uCast*f)/uRes,0.).a; sh = max(sh,smoothstep(.026,.040,d)*(1.-.35*f)); }
    c *= mix(vec3(1),uF[2]/uF[3]*.94,min(1.,sh*.95)+.34*smoothstep(.50,.72,k.a)); }
  float l = dot(c,vec3(.3,.6,.1)), g = pp.r, f = pp.g;
  c *= 1.+(g*.15+f*.12)*smoothstep(.02,.30,l); c += smoothstep(.22,.42,g)*smoothstep(.30,.04,l)*.10; o = vec4(c,1.); }`;
    return { kind, VS, FS, FS_PAPER, FS_PAGE, FS_INK, FS_FLOOR, VS_SKY, FS_SKY, RIG, KUV, FROM, TO };
})();
if (typeof window !== 'undefined') window.Worm3DGLSL = Worm3DGLSL;
