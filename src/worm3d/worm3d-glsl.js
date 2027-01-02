// ================= 3D-ЧЕРВЬ: ШЕЙДЕРЫ =================
// Манера — средняя по игре: тёмный живой контур, мягкая лепка света, фактура
// почти настоящая (поры, складки, мокрый блеск), а пропорции дурацкие.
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
    const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
    const NOISE = `
float hash(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*.55 + noise(p*2.1+7.)*.3 + noise(p*4.3+3.)*.15; }
`;
    // Мышцы лица: одна функция двигает и кожу, и череп, и зубы, и щетину.
    // j — чья точка: 0 верх головы, 1 нижняя челюсть.
    const RIG = `
uniform vec4 uE[6]; uniform float uOpen; uniform vec3 uHinge;
float bell(vec3 p, vec3 c, float r){ vec3 d = p - c; return exp(-dot(d,d)/(r*r)); }
vec3 rig(vec3 p, float j){
  float X = abs(p.x), sd = sign(p.x), R = smoothstep(-.12,.12,p.x); vec3 m = vec3(X,p.yz), q = p;
  float a = (uE[0].x - uOpen) * j, c = cos(a), s = sin(a); vec2 h = q.yz - uHinge.yz; q.yz = uHinge.yz + vec2(h.x*c - h.y*s, h.x*s + h.y*c);
  q.x += uE[0].y * j; q.z += uE[0].z * j;
  float sm = mix(uE[1].x,uE[1].y,R), sn = mix(uE[1].z,uE[1].w,R), bi = mix(uE[2].x,uE[2].y,R), bo = mix(uE[2].z,uE[2].w,R);
  q += bell(m, vec3(.54,-.28,.44), .25) * sm * vec3(sd*.06,.13,-.06);
  q += bell(m, vec3(.52,.02,.30), .22) * max(sm,0.) * vec3(sd*.07,.05,.05);
  q.y += bell(m, vec3(.26,-.16,.76), .24) * sn * .12 * (1.-j);
  q.y += bell(m, vec3(.22,-.42,.84), .22) * min(sm,0.) * .05 * j;
  float bf = smoothstep(.50,.62,p.y);
  q += bell(m, vec3(.13,.66,.44), .17) * bi * bf * vec3(0.,.12,.035);
  q += bell(m, vec3(.45,.64,.24), .17) * bo * bf * vec3(0.,.12,.02);
  q.x += sd * bell(m, vec3(.55,-.12,.28), .30) * uE[3].x * .17;
  float n = smoothstep(.70,1.0,p.z) * (1.-j); q.y += n * uE[0].w * .05;
  // Брыли и подбородок болтаются отдельно от черепа.
  q += uE[4].xyz * smoothstep(-.12,-.62,p.y) * (1.-j*.55) * smoothstep(1.,.5,p.z);
  float k = uE[4].w; q *= vec3(1.-k*.5, 1.+k, 1.-k*.5); return q; }
vec3 rigN(vec3 p, vec3 n, float j){ vec3 t = normalize(abs(n.y) < .9 ? cross(n, vec3(0,1,0)) : cross(n, vec3(1,0,0))), b = cross(n,t), o = rig(p,j); const float e = .012;
  vec3 r = cross(rig(p+t*e,j)-o, rig(p+b*e,j)-o); float l = length(r); return l > 1e-9 ? r/l : n; }
`;
    const VS = HEAD + RIG + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aB; layout(location=3) in vec4 aQ;
uniform mat4 uV, uPj, uM; uniform int uRig, uMat; uniform float uHull, uFar, uTime, uHair, uPull; uniform vec2 uRes; uniform vec4 uBall; uniform vec3 uSway;
out vec3 vN, vP, vB, vW; out vec4 vQ;
void main(){
  vec3 p = aP, n = aN;
  if (uRig == 1){ n = rigN(p,n,aQ.x); p = rig(p,aQ.x); }
  if (uRig == 2){ p = uBall.xyz + aP*uBall.w; }
  if (uRig == 3){ p = rig(aP,aQ.w); }                       // корень волоска на голове
  vec4 w = uM * vec4(p,1.); vec3 wn = mat3(uM)*n;
  if (uHair > 0.){                                          // волосок: лента, повёрнутая к листу
    float t = aQ.x; vec3 cv = mat3(uM)*aB, d = wn*aQ.z, o = d*t + (cv*aQ.z + uSway*aQ.z*6. + vec3(0,-.12*aQ.z,0))*t*t; w.xyz += o;
    vec4 v0 = uV*w, v1 = uV*vec4(w.xyz + d + cv*aQ.z*2.*t,1.); vec2 g = v1.xy-v0.xy; g = vec2(-g.y,g.x)/(length(g)+1e-5);
    v0.xy += g*aQ.y*uHair*min(1.,.25+t*4.)*(1.-t*.95); v0.z += .012; vP = v0.xyz; vN = vec3(0,0,1); vB = aB; vQ = aQ; vW = w.xyz; gl_Position = uPj*v0; return; }
  vec4 v = uV*w; vec3 vn = mat3(uV)*wn; vN = vn; vB = uRig == 2 ? aP : aB; vQ = aQ; vW = w.xyz;
  if (uHull > 0.){
    // Толщина линии живая: в тени жирнее, на свету тоньше, и чуть дышит.
    float lit = dot(normalize(vn), vec3(-.45,.72,.53)), live = .80 - .34*lit + .22*sin(w.x*5.+w.y*4.1+uTime*2.) * sin(w.z*6.3 - w.y*3.);
    vec4 c = uPj*v; vec2 e = vn.xy/(length(vn.xy)+.12); c.xy += e*uHull*live*2./uRes*c.w; c.z += uPull*c.w; if (uFar > 0.) c.z = c.w*.99995; gl_Position = c; vP = v.xyz; return; }
  vP = v.xyz; gl_Position = uPj*v; }`;

    const FS_INK = HEAD + `uniform vec3 uInk; uniform float uA; out vec4 o; void main(){ o = vec4(uInk,uA); }`;

    // ---------- КРАСКА ----------
    // uMat: 0 голова · 1 тело · 2 ухо · 3 глаз · 4 веко · 5 зуб · 6 язык ·
    //       7 волос · 8 органы · 9 кость · 10 мышцы · 11 призрак кожи
    const FS = HEAD + NOISE + `
in vec3 vN, vP, vB, vW; in vec4 vQ; out vec4 o;
uniform int uMat, uHead; uniform vec3 uF[5], uG[3], uBile[3], uBone[3], uInk, uWhite, uAcid; uniform vec2 uRes; uniform float uTime, uSee, uSoft, uWorld, uFog0;
uniform vec4 uE[6], uGaze, uEye; uniform mat3 uEyeM; uniform sampler2D uIn; uniform mat4 uV;
vec3 ramp(float t){ t = clamp(t,0.,1.)*4.; return t<1.?mix(uF[0],uF[1],t):t<2.?mix(uF[1],uF[2],t-1.):t<3.?mix(uF[2],uF[3],t-2.):mix(uF[3],uF[4],t-3.); }
// Складка: острая ложбина между двумя пухлыми валиками.
float crease(float x){ float s = abs(sin(x*3.14159)), w = fwidth(x)*3.; return pow((s+w*.35)/(1.+w*.35), .55); }
vec3 bump(vec3 n, float h, float k){ vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy,n), r2 = cross(n,dx); float det = dot(dx,r1); vec3 g = sign(det)*(dFdx(h)*r1 + dFdy(h)*r2); return normalize(abs(det)*n - k*g); }
void main(){
  vec3 N = normalize(vN), V = normalize(-vP); if (uMat != 3 && dot(N,V) < -.25 && uMat != 1 && uMat != 11) N = -N;
  vec3 P = vB; float ao = vQ.y, h = 0., line = 0., wet = .25, blush = 0., tint = 0., maw = 0., thin = 0., dark = 0., gl = 24.;
  float fr = 1. - max(dot(N,V),0.);
  if (uMat == 0){
    float X = abs(P.x), R = smoothstep(-.1,.1,P.x), sn = max(mix(uE[1].z,uE[1].w,R),0.), fw = max(-mix(uE[2].x,uE[2].y,R),0.), ra = max(mix(uE[2].x,uE[2].y,R),0.), w = fbm(P*6.);
    maw = vQ.z;
    // Поперечные складки рыла: у свиньи они есть всегда, в оскале — глубже.
    float top = smoothstep(.02,.22,P.y)*smoothstep(.56,.70,P.z)*smoothstep(.95,.86,P.z)*smoothstep(.40,.18,X), c1 = crease(P.z*13.+w*1.1+X*X*9.);
    line += top*(1.-c1)*(.50+.55*sn); h += top*c1*(.55+.6*sn);
    float br = smoothstep(.70,.80,P.y)*smoothstep(-.15,.12,P.z)*smoothstep(.55,.25,X), c2 = crease(P.y*10.5+w*1.4-X*X*2.5);
    line += br*(1.-c2)*(.34+.6*ra); h += br*c2*(.4+.5*ra);
    float gb = bell_(vec3(X,P.yz),vec3(.0,.66,.46),.17), c3 = crease(P.x*13.+.5+w*.7); line += gb*(1.-c3)*fw*1.1; h += gb*c3*fw;
    float sl = bell_(vec3(X,P.yz),vec3(.62,.02,.32),.17), c4 = crease(length(vec2(X-.40,(P.y+.24)*.9))*9.+w*.8); line += sl*(1.-c4)*max(mix(uE[1].x,uE[1].y,R),0.)*.8; h += sl*c4*.3;
    float chin = smoothstep(-.52,-.66,P.y)*smoothstep(-.35,.1,P.z), c5 = crease(P.y*7.+w*.9+X*.8); line += chin*(1.-c5)*.55; h += chin*c5*.9;
    // Мешки под глазами и темнота вокруг глаз: он не высыпается никогда.
    float bag = 0.; bag += bell_(P,vec3(-.28,.14,.66),.20)+bell_(P,vec3(.27,.14,.68),.18); dark += bag*.10;
    float nose = smoothstep(.90,.96,P.z + (P.y-.115)*.20)*smoothstep(-.20,-.12,P.y)*(1.-maw); vec2 nq = vec2(X-.125+(P.y-.115)*.25,P.y-.115); float hole = smoothstep(1.,.66,length(nq/vec2(.070,.115)))*smoothstep(1.12,1.04,P.z + (P.y-.115)*.20)*nose;
    blush += nose*.75 + bell_(vec3(X,P.yz),vec3(.56,-.02,.36),.24)*(.38+.5*uE[3].z) + bell_(vec3(X,P.yz),vec3(.0,.9,.1),.4)*uE[3].z*.5 + uE[3].z*.20; wet += nose*.9 + .15*smoothstep(.3,.7,w);
    dark += hole*.9; maw = max(maw, hole*.55);
    float lips = bell_(vec3(X*.55,P.yz),vec3(.10,-.44,.90),.17); blush += lips*.3; wet += lips*.35; h += lips*crease(atan(P.x,P.z)*17.+w)*.25;
    h += (noise(P*26.)*.11+noise(P*52.)*.04)*(1.-nose*.75); float nape = smoothstep(-.25,-.42,P.z)*smoothstep(.34,.14,P.y)*smoothstep(-.75,-.6,P.y)*smoothstep(.52,.25,X), c6 = crease(P.y*5.2+w*.7+X*X*1.6); line += nape*(1.-c6)*.8; h += nape*c6*1.3; float mole = smoothstep(.045,.03,length(P-vec3(.50,.20,.40)))+smoothstep(.035,.022,length(P-vec3(-.36,-.10,.66)))+smoothstep(.03,.02,length(P-vec3(.12,-.50,.92))); dark += mole*.22; h += mole*.8;
    tint = uE[3].w; thin = .15 + nose*.3;
  } else if (uMat == 1 || uMat == 11){
    float s = P.x, sq = P.z, belt = vQ.z, w = fbm(vec3(s*2.,cos(P.y)*2.,sin(P.y)*2.)); thin = vQ.x;
    float wb = .35*sin(s*1.9)+.22*sin(s*4.3+1.), c = crease(s/.44 + wb*.35), fat = clamp(1.5-sq,.1,1.1)*(1.-belt)*smoothstep(.1,.5,s);
    line += (1.-c)*fat*(.62-.30*thin); h += c*fat*.9;
    float c2 = crease(s*6.4 + w*1.6 + sin(P.y*3.)*.25); line += (1.-c2)*fat*.16; h += c2*fat*.18;
    h += noise(vec3(s*16.,cos(P.y)*9.,sin(P.y)*9.))*.09*(1.-belt); h += belt*noise(vec3(s*9.,cos(P.y)*5.,sin(P.y)*5.))*.05;
    blush += belt*.22 + thin*.22 + smoothstep(13.,19.,s)*.35; wet += belt*.55 + thin*.55; dark += -.07*belt + .10*smoothstep(.3,1.,sin(P.y))*(1.-belt) + (w-.5)*.16;
    tint = uE[3].w*smoothstep(8.,-1.,s);
    // Жилки под тонкой кожей.
    float ve = abs(noise(vec3(s*1.7,cos(P.y)*2.6,sin(P.y)*2.6)+2.)-.5); line += thin*smoothstep(.022,.0,ve)*.5;
  } else if (uMat == 2){
    float in_ = vQ.z, u = P.x, t = P.y, w = fbm(vec3(u*3.,t*4.,P.z*9.)); blush += in_*(.62-.35*u*u)+.15; thin = .9; tint = uE[3].w*.75; dark += -.06*in_ + .08*(1.-in_); wet += .1;
    float ve = abs(noise(vec3(u*3.+t*1.5,t*3.4,P.z*5.))-.5); line += in_*smoothstep(.035,.0,ve)*.42*smoothstep(.05,.3,t); h += in_*crease(u*3.2+t*.6+w)*.35*(1.-t) + noise(vec3(u*14.,t*20.,1.))*.10;
  } else if (uMat == 4){
    float w = fbm(P*7.), c = crease(P.y*6.+w*.8); float body = smoothstep(.98,.80,abs(P.y)); line += (1.-c)*body*.42; h += c*body*.35; blush += .25 + .5*vQ.z; wet += .2+vQ.z*.9; dark += .10*(1.-vQ.w) + .04; h += noise(P*40.)*.08; tint = uE[3].w; blush += uE[3].z*.2;
  }
  if (uMat == 3){
    // Глазное яблоко. Зрачок ищем по углу от взгляда — он честно едет по шару.
    vec3 q = normalize(P), g = uGaze.xyz; float a = acos(clamp(dot(q,g),-1.,1.)), ir = .50, pu = .20*uGaze.w; vec3 tx = normalize(cross(vec3(0,1,0),g)), ty = cross(g,tx); float an = atan(dot(q,ty),dot(q,tx));
    vec3 L = normalize(vec3(-.45,.72,.55)); float d = dot(N,L)*.5+.5, red = smoothstep(.55,1.25,a), v1 = abs(noise(vec3(an*2.2,a*5.,uEye.x))-.5), v2 = abs(noise(vec3(an*5.,a*9.,uEye.x+4.))-.5);
    vec3 c = mix(uBile[2],uWhite,.62); c = mix(c,uG[2],red*.26 + uE[3].z*.10); c = mix(c,uG[1],(smoothstep(.045,.0,v1)*.55+smoothstep(.035,.0,v2)*.3)*red); c = mix(c,uBile[1],uE[3].w*.25);
    float fib = noise(vec3(an*9.,a*3.,uEye.x+9.)); vec3 ic = mix(uBile[0],uBile[1],smoothstep(pu,ir,a)*.75+fib*.45); ic = mix(ic,uInk,smoothstep(ir*.78,ir,a)*.85); ic = mix(ic,uBile[2],smoothstep(.06,.0,abs(a-pu-.05))*.35);
    ic += uBile[1]*.5*smoothstep(.1,.5,dot(normalize(q-g*dot(q,g)+1e-4),vec3(.4,-.8,0.)))*smoothstep(pu,ir*.9,a);
    c = mix(ic,c,smoothstep(ir-.02,ir+.03,a)); c = mix(uInk,c,smoothstep(pu-.025,pu+.025,a));
    c *= mix(mix(uF[1],vec3(1),.35),vec3(1),smoothstep(.15,.75,d)); c = mix(c,uF[0],(1.-smoothstep(.05,.42,uEye.y-dot(q,uEyeM[1])))*.55);      // тень от века
    vec3 H = normalize(L+V); float s = pow(max(dot(N,H),0.),150.); c = mix(c,uWhite,smoothstep(.25,.5,s)); float s2 = pow(max(dot(N,normalize(vec3(.55,-.45,.7)+V)),0.),60.); c = mix(c,uWhite,smoothstep(.35,.9,s2)*.35);
    o = vec4(c,1.); return; }
  if (uMat == 12){ vec3 H2 = normalize(normalize(vec3(-.46,.74,.56))+V); float s = pow(max(dot(N,H2),0.),30.); o = vec4(mix(mix(uF[4],uAcid,.25),uWhite,smoothstep(.3,.7,s)),.38+.5*fr+.5*smoothstep(.3,.7,s)); return; }
  if (uMat == 7){ o = vec4(mix(uInk,mix(uF[1],uF[3],.25),vQ.x*.55+.12),1.); return; }
  N = bump(N,h,.030);
  vec3 L = uWorld > .5 ? normalize(mat3(uV)*vec3(-.5,.8,.35)) : normalize(vec3(-.46,.74,.56)); float nl = dot(N,L), up = (mat3(uV)*vec3(0,1,0)).y;
  float brush = fbm(vW*5.+vec3(0,uTime*.0,0))-.5, d = nl*.5+.5 + brush*.07;
  // Мягкая лепка и мазки пополам: uSoft 1 — гладко, 0 — чёткими пятнами.
  float t = smoothstep(.10,1.02,d), st = t*5., q = (floor(st)+smoothstep(.5-.34*uSoft-.12,.5+.34*uSoft+.12,fract(st)))/5.; t = mix(t,q,.75);
  t = mix(.10,.80,t); t *= mix(.42,1.,ao); t += .10*max(-N.y,0.)*ao; t -= dark*.55 + line*.26; t -= pow(fr,2.6)*.16;
  vec3 H = normalize(L+V); float nh = max(dot(N,H),0.), sp = smoothstep(.45,.95,pow(nh,gl)*(1.+brush*1.6))*.30*wet + smoothstep(.35,.60,pow(nh,110.))*.75*smoothstep(.3,1.,wet);
  float rim = pow(fr,3.5)*smoothstep(.1,.9,N.y*.6+.5-N.x*.5)*.30;
  vec3 c;
  if (uMat == 5){ float k = vQ.z; c = mix(uBone[1],uBone[0],t*1.15); c = mix(c,uBile[1],(.55-.5*k)*.8); c = mix(uF[1],c,smoothstep(-.1,.5,t+.18)); c = mix(c,uWhite,sp*1.4); c = mix(c,uF[0],(1.-vQ.y)*.55); }
  else if (uMat == 6){ float gr = smoothstep(.0,.5,abs(vB.x-4.712)), pa = noise(vec3(vB.x*9.,vB.y*60.,3.)); t = t*mix(.72,1.,gr)+(pa-.5)*.14; c = mix(uG[0],uG[1],t*1.5); c = mix(c,uF[3],smoothstep(.45,.85,t)*.55); c = mix(uF[0],c,mix(.35,1.,vQ.y)); c = mix(c,uWhite,smoothstep(.5,.9,pow(nh,40.)*(1.+brush*2.))*.55); }
  else if (uMat == 8){
    float k = vQ.x; c = k<.5 ? mix(ramp(t*.75+.18),uG[2],.30) : k<1.5 ? mix(ramp(t*.8+.14),uBile[1],.35) : k<2.5 ? mix(uF[0],uG[0],t*1.9) : mix(uG[0],uG[2],t*1.1);
    if (k<.5){ float seg = crease(vQ.z*58.); c = mix(c,uF[1],(1.-seg)*.55); } c = mix(c,uG[1],.16); c = mix(c,uWhite,smoothstep(.4,.9,pow(nh,46.))*.55); c = mix(c,uF[1],smoothstep(.0,1.3,-(vP.z-uFog0))*.55); }
  else if (uMat == 9){ c = mix(uBone[2],uBone[0],t*1.25); c = mix(uF[1],c,smoothstep(.02,.45,t)); if (uHead==1) { c = mix(c,uF[0],(1.-vQ.y)*.8); c = mix(c,uBone[2],smoothstep(.02,.0,abs(noise(vB*5.)-.5))*.5); } c = mix(c,uF[2],uFog0 < 90. ? smoothstep(.0,1.3,-(vP.z-uFog0))*.5 : 0.); c = mix(c,uWhite,sp*.5); }
  else if (uMat == 10){
    // Мышцы. Волокна тянутся вдоль тела, между ними видны кольцевые, а
    // цвет честный: сократилась — налилась кровью.
    float a, b, ac = clamp(vQ.w,0.,1.), sq;
    if (uHead==1){ float X = abs(P.x); vec2 e = vec2(X-.26,P.y-.39), mo = vec2(X*.75,P.y+.26); float we = smoothstep(.52,.34,length(e))*smoothstep(.1,.3,P.z), wm = smoothstep(.46,.30,length(mo))*smoothstep(.30,.55,P.z)*(1.-we);
      // Круговые мышцы глаза и рта, жевательная — веером от скулы.
      a = atan(P.y-.25,P.z-.30)*3.2; b = length(vec2(P.y-.25,P.z-.30)); if (wm > .5) { a = length(mo)*9.; b = atan(mo.y,mo.x); } if (we > .5) { a = length(e)*11.; b = atan(e.y,e.x); } if (P.z > .90 && P.y > -.15) { a = atan(P.y-.11,P.x)*3.; b = length(vec2(P.x,P.y-.11)); } sq = 1.; ac = .25+uE[3].z*.6; }
    else { a = P.y*2.86+.3*sin(P.x*.7); b = P.x; sq = P.z; ac = clamp(ac + (1.-sq)*1.3,0.,1.); }
    float band = crease(a*.5+.5), fib = noise(vec3(a*7.,b*(uHead==1?4.:1.3),1.)), cr2 = uHead==1 ? 1. : crease(b*2.27);
    N = bump(N,band*2.2+fib*.22+cr2*.10,.03); t = mix(.05,.98,smoothstep(.1,1.,dot(N,L)*.5+.5))*mix(.5,1.,ao);
    vec3 mr = mix(uF[2],uG[1],.35+.45*ac), mh = mix(uF[3],uG[2],.35+.35*ac); c = mix(mix(uG[0],uF[0],.35),mr,smoothstep(.0,.5,t)); c = mix(c,mh,smoothstep(.5,1.,t)*.85); c = mix(c,uF[4],smoothstep(.60,.9,fib)*.22*(1.-ac*.6)*band);
    c = mix(c,mix(uF[2],uF[4],t),smoothstep(.55,.30,band)*.55); c = mix(c,uF[0],smoothstep(.30,.0,band)*.85); c = mix(c,uF[4],(1.-cr2)*.10); c = mix(c,uWhite,smoothstep(.5,.9,pow(max(dot(N,H),0.),38.))*.5);
    if (uHead==0 && uSee > 0.){ vec4 i = texture(uIn,gl_FragCoord.xy/uRes); c = mix(c,mix(uF[1],i.rgb,i.a),smoothstep(.55,1.,vQ.x)*(1.-fr)*.9*smoothstep(.72,.45,band)); }
    if (uHead==1) { c = mix(c,uG[0]*.6,vQ.z); vec2 nq = vec2(abs(P.x)-.125+(P.y-.115)*.25,P.y-.115); c = mix(c,uF[0]*.6,smoothstep(1.,.66,length(nq/vec2(.070,.115)))*step(.9,P.z)); } }
  else {
    c = ramp(t); c = mix(c,mix(uG[1],uG[2],t),clamp(blush,0.,1.2)*.26*smoothstep(.02,.35,t)); c = mix(c,mix(uBile[0],mix(uBile[1],uAcid,.16),smoothstep(.1,.7,t)),tint*.50);
    // Свет, прошедший сквозь плоть: тёплая кайма на границе тени.
    c += (uG[2]-c)*exp(-pow((nl+.02)/.26,2.))*(.10+.20*thin)*ao;
    if (uMat == 1 && uSee > 0.){
      // Живот-плёнка: чем круче к нам повёрнут, тем глубже видно. Картинку
      // нутра чуть сдвигает рельеф кожи — как через мокрый целлофан.
      vec2 uv = gl_FragCoord.xy/uRes + N.xy*vec2(.010,.006); vec4 i = texture(uIn,uv); float see = smoothstep(.12,.95,thin)*pow(max(dot(normalize(vN),V),0.),.55)*uSee*(1.-line*.5);
      vec3 deep = mix(uG[0],uF[1],.45), in_ = mix(deep,i.rgb,i.a*.92); in_ = mix(in_,mix(uF[2],uG[2],.25),.20+.12*t); in_ *= .74+.42*t; c = mix(c,in_,see*.86); sp *= 1.25; }
    if (uMat == 0){ vec3 m = mix(uF[0]*.55,mix(uG[0],uG[1],.55),smoothstep(.05,.75,t)*ao*ao); m = mix(m,uWhite,smoothstep(.5,.9,pow(nh,50.))*.35*ao); c = mix(c,m,smoothstep(.25,.75,maw)); sp *= 1.-maw; }
    c = mix(c,uF[0],line*.34); c = mix(c,uF[4],sp); c = mix(c,uWhite,smoothstep(.5,1.,sp)*.5); c = mix(c,mix(uF[3],uF[4],.5),rim); }
  if (uMat == 11){ o = vec4(mix(uF[2],uF[4],pow(fr,1.5)),.06+.46*pow(fr,2.2)); return; }
  o = vec4(c,1.); }`.replace('void main(){', 'float bell_(vec3 p, vec3 c, float r){ vec3 d = p-c; return exp(-dot(d,d)/(r*r)); }\nvoid main(){');

    // ---------- ПОЛ ----------
    // Доски комнаты, пятно света и тень, собранная из колец тела.
    const FS_FLOOR = HEAD + NOISE + `
in vec3 vW, vP; in vec4 vQ; out vec4 o; uniform vec3 uWood[4], uInk, uF[5], uWet; uniform vec4 uSh[12], uTrail[24]; uniform vec3 uMid;
void main(){ vec2 p = vW.xz, c = p-uMid.xz; float r = length(c); float sh = 1., near = 1.;
  for (int i=0;i<12;i++){ vec4 s = uSh[i]; float d = length(p-s.xz-vec2(.10,-.06)*s.y)/(s.w*(1.05+s.y*.25)); float k = .80/(1.+pow(max(s.y-s.w,0.)*1.1,2.)); sh *= 1.-k*.62*exp(-d*d*1.35); near *= 1.-.55*k*smoothstep(1.02,.55,d); }
  float row = floor(p.y/.62), x = p.x+hash(vec3(row,3.,1.))*5., pl = floor(x/2.6), id = hash(vec3(row,pl,7.)), g = noise(vec3(x*1.1,p.y*14.,id*9.)); vec3 w = mix(uWood[1],uWood[2],.35+.65*id); w = mix(w,uWood[3],smoothstep(.55,.8,g)*.35); w = mix(w,uWood[1],smoothstep(.45,.2,g)*.30);
  float e1 = abs(fract(p.y/.62)-.5)*2., e2 = abs(fract(x/2.6)-.5)*2.; w = mix(w,uWood[0],max(smoothstep(.95,.985,e1),smoothstep(.988,.996,e2))*.8);
  float wet = 0.; for (int i=0;i<24;i++){ vec4 s = uTrail[i]; if (s.w<=0.) continue; vec2 d = p-s.xy; wet = max(wet,s.w*smoothstep(s.z,s.z*.55,length(d)+noise(vec3(p*7.,2.))*.12)); }
  w = mix(w,uWood[0],wet*.28); w = mix(w,uWet,wet*smoothstep(.56,.72,noise(vec3(p*5.,4.)))*.32);
  w = mix(mix(uInk,uWood[0],.45),w,sh); w = mix(uInk,w,mix(.35,1.,near)); w = mix(w,uWood[3],.16*exp(-r*r*.10)*sh);
  float n = noise(vec3(atan(c.y,c.x)*5.,1.,2.))*.25; o = vec4(w,1.-smoothstep(4.2,5.7,r+n)); }`;
    return { VS, FS, FS_INK, FS_FLOOR };
})();
if (typeof window !== 'undefined') window.Worm3DGLSL = Worm3DGLSL;
