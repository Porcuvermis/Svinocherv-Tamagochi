// ============ ПЛАМЯ ИЗ ГЛАЗНИЦ ============
// Зависть кожу не красит: позеленевший червь выглядел больным, а не завистливым
// (игрок отверг). Вместо этого глаза полыхают — полуогонь, полуплазма, сочно и
// напористо, как в аниме.
//
// Почему не частицы и не дым: рисованный огонь держится на СИЛУЭТЕ. Языков мало,
// каждый — ясная капля с острым хвостом; тон плоский, ступенями; край обведён
// своей тёмной зеленью. У языка своя жизнь: выстрелил, вытянулся, оторвался от
// глаза и улетел, — поэтому огонь прёт вверх, а не колышется на месте.
// Плазму дают разряды: тонкие ломаные молнии, на каждый рисунок новые.
//
// Всё — формула от времени позы, на одном прямоугольнике у каждого глаза. Он
// повёрнут к камере, но ось его честная: вверх и назад от морды, и отстаёт от
// движения головы.
//
// Огонь ложится на всю глазницу, вместе с веками, а глаз и кромка век рисуются
// поверх ещё раз (worm3d-gl.js): косой взгляд цел — по нему зависть и узнают.
// Дыра под глаз в самом огне давала розовый овал, и пламя читалось наклейкой.
// ==========================================
const Worm3DFire = (() => {
    const { V } = Worm3DSim;
    // Поле вокруг глаза в его радиусах: влево-вправо, вниз, вверх.
    const BOX = [4.2, 2.1, 9.4];
    const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; uniform mat4 uV, uPj; uniform vec3 uAt; uniform vec2 uAxis; uniform float uSize; out vec2 q;
void main(){ vec2 s = sign(aP.xz); q = vec2(s.x*${BOX[0].toFixed(2)},mix(-${BOX[1].toFixed(2)},${BOX[2].toFixed(2)},s.y*.5+.5)); vec4 v = uV*vec4(uAt,1.); v.xy += (vec2(uAxis.y,-uAxis.x)*q.x+uAxis*q.y)*uSize; v.z += uSize*2.3; gl_Position = uPj*v; }`;
    const FS = `#version 300 es
precision highp float; precision mediump sampler3D;
in vec2 q; out vec4 o; uniform sampler3D uNoise; uniform vec3 uPlasma[4]; uniform float uT, uFire, uSeed, uOut, uDraw;
float rnd(float n){ return fract(sin(n*127.1+uSeed*3.7)*43758.5453); }
float nz(vec2 p){ vec3 v = vec3(p,uSeed*5.3); vec3 i = floor(v), f = v-i; f = f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/64.,0.).r-.5; }
float fuse(float a, float b, float k){ float h = max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
void main(){
  // Струя рвёт край: рябь бежит вверх быстрее самих языков.
  vec2 p = q; float up = max(p.y,0.); p.x += nz(vec2(p.y*.75-uT*5.5,1.))*1.0*smoothstep(.2,3.,up) + nz(vec2(p.y*2.3-uT*9.,7.+p.x))*.42*smoothstep(.0,1.6,up); p.x -= uOut*up*up*.022;
  // Разгорается и гаснет размером, а не прозрачностью: полупрозрачный огонь
  // ложился на веко синяком.
  // Корона вокруг глаза: из щели глазницы бьёт во все стороны, вверх сильнее.
  float an = atan(p.x,p.y), r = length(p*vec2(.92,1.)), lick = .5+.5*sin(an*5.+uSeed*2.-uT*7.)*.6+nz(vec2(an*2.2+9.,uT*3.5))*.9, f = mix(.35,1.10,smoothstep(0.,.55,uFire))+.50*lick*(.55+.45*cos(an))*uFire-r;
  for (int i = 0; i < 7; i++){
    float k = float(i), life = uT*(1.15+.55*rnd(k+1.))+rnd(k+20.), n = floor(life), t = life-n, big = i < 3 ? 1. : .62;
    float x0 = (rnd(k*3.1+n*7.7)-.5)*1.9+uOut*.25, tall = (4.4+4.0*rnd(k+n*5.1+40.))*big*uFire, grow = 1.-pow(1.-min(t/.38,1.),3.), y0 = -.25+max(t-.42,0.)*max(t-.42,0.)*17.*min(uFire*1.4,1.), len = tall*grow*(1.-.45*smoothstep(.45,1.,t));
    float s = (p.y-y0)/max(len,.01), bend = (rnd(k+n*3.3+60.)-.5)*2.6, c = x0*(1.-.35*s)+bend*s*s+sin(s*4.2-uT*6.+k*2.)*.20*s, w = (.60+.40*rnd(k+n*9.1+80.))*mix(.75,1.,big)*(1.-smoothstep(.55,1.,t)*.75)*smoothstep(.0,.6,uFire);
    float body = w*pow(clamp(1.-s,0.,1.),.85)*smoothstep(-.28,.22,s)*1.18; if (s > -.3 && s < 1.) f = fuse(f,body-abs(p.x-c)*.92,.34);
  }
  float aa = fwidth(q.y)*.9, lip = mix(.0,.085,uDraw)*(.6+.6*smoothstep(0.,2.,up)), a = smoothstep(-lip-aa,-lip+aa,f);
  vec3 c = mix(uPlasma[0],uPlasma[1],smoothstep(-aa,aa,f)); c = mix(c,uPlasma[2],smoothstep(-aa,aa,f-.15-.045*up)); c = mix(c,uPlasma[3],smoothstep(-aa,aa,f-.34-.10*up));
  // Искры: только снаружи — внутри огня ромбики читались карточной мастью.
  float out_ = step(f,-.16);
  for (int i = 0; i < 6; i++){ float k = float(i)+100., life = uT*(.9+.8*rnd(k))+rnd(k+9.), n = floor(life), t = life-n; vec2 d = q-vec2((rnd(k+n*3.)-.5)*(2.4+3.2*t)+uOut*1.2*t,.8+6.2*t*(.7+.5*rnd(k+n))); float z = (.10+.13*rnd(k+n*2.))*(1.-t)*uFire, e = 1.-abs(d.x)/max(z,.001)-abs(d.y)/max(z*2.6,.001); c = mix(c,mix(uPlasma[1],uPlasma[3],step(.45,e)),step(0.,e)*out_); a = max(a,step(0.,e)*out_); }
  // Разряды: ломаная молния, на каждый рисунок своя. Внутри огня белая, снаружи
  // сочная; живёт кадр-два — потому и читается током, а не волосом.
  for (int i = 0; i < 3; i++){ float k = float(i)+200., n = floor(uT*11.+k*.37), on = step(.42,rnd(k+n*1.7)), y = q.y*1.5, j = floor(y), g = y-j, x = mix(rnd(k+n*13.+j*5.),rnd(k+n*13.+(j+1.)*5.),g)-.5, side = (rnd(k+n*4.)-.5)*2.; float top = 2.2+3.6*rnd(k+n*6.), c0 = side*(.5+.28*up)+x*1.5, d = abs(q.x-c0)*.72, m = on*smoothstep(-1.1,-.6,q.y)*step(q.y,top)*uFire, w = .060*(1.-.7*clamp(q.y/top,0.,1.));
    float b = m*smoothstep(w+aa,w-aa,d); c = mix(c,mix(uPlasma[2],uPlasma[3],step(0.,f)),b); a = max(a,b); }
  // Зарево: мягкое, только у самого огня. Сильнее нельзя: кожа зеленеет.
  float halo = .34*exp(-dot(q*vec2(.62,.42)-vec2(0.,.75),q*vec2(.62,.42)-vec2(0.,.75))*.95)*uFire; vec3 h = mix(uPlasma[1],uPlasma[2],.35);
  float edge = smoothstep(${BOX[0].toFixed(2)},${(BOX[0] - 0.7).toFixed(2)},abs(q.x))*smoothstep(${BOX[2].toFixed(2)},${(BOX[2] - 1).toFixed(2)},q.y)*smoothstep(-${BOX[1].toFixed(2)},-${(BOX[1] - 0.5).toFixed(2)},q.y), all = a+halo*(1.-a);
  o = vec4((c*a+h*halo*(1.-a))/max(all,1e-4),all*edge); }`;
    // Куда бьёт: вверх по миру, назад от морды, чуть в свою сторону и против
    // хода головы. В плоскости экрана — поэтому одна и та же ось с любого бока.
    const aim = (view, head, side) => {
        const d = V.add(V.add([0, 1, 0], V.mul(head.Z, -0.42)), V.add(V.mul(head.X, side * 0.26), V.mul(head.v, -0.16))), x = view[0] * d[0] + view[4] * d[1] + view[8] * d[2], y = view[1] * d[0] + view[5] * d[1] + view[9] * d[2], l = Math.hypot(x, y);
        return l < 0.2 ? [0, 1] : [x / l, y / l];
    };
    return { VS, FS, aim };
})();
if (typeof window !== 'undefined') window.Worm3DFire = Worm3DFire;
