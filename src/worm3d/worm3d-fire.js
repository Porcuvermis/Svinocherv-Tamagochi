// ============ ПЛАМЯ ИЗ ГЛАЗНИЦ ============
// Зависть кожу не красит: позеленевший червь выглядел больным, а не завистливым
// (игрок отверг). Вместо этого глаза полыхают — полуогонь, полуплазма, сочно и
// напористо, как в аниме.
//
// ГЛАВНОЕ: глаз — это ГОРЕЛКА, а огонь — то, что из неё уже вылетело. Поэтому у
// пламени нет «размера», есть вентиль (valve) и память о том, сколько газа он
// давал в последнюю секунду. Огонь на высоте y — это газ, выпущенный y/V назад.
//   открыли — из глаза вырывается фронт и бьёт вверх;
//   закрыли — низ пустеет, а остаток летит дальше и догорает наверху.
// Первая версия меняла размер, и, угасая, пламя втягивалось обратно в глаз
// (игрок: «тупо, глаз — источник»).
//
// Давление даёт скорость: весь узор — рябь, языки, прожилки — едет вверх вместе с
// газом, вытянут по ходу и не качается на месте. Языки — иглы: тонкий хвост,
// острый нос, оторвались и догорели.
//
// Почему не частицы и не дым: рисованный огонь держится на СИЛУЭТЕ. Тон плоский,
// ступенями; край обведён своей тёмной зеленью. Плазму дают разряды: тонкие
// ломаные молнии, на каждый рисунок новые.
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
    // Поле вокруг глаза в его радиусах: влево-вправо, вниз, вверх. Скорость
    // струи — в них же за секунду. Память вентиля — N отсчётов через STEP.
    const BOX = [4.4, 2.3, 12.5], SPEED = 30, N = 18, STEP = 0.06, f2 = x => x.toFixed(2);
    const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; uniform mat4 uV, uPj; uniform vec3 uAt; uniform vec2 uAxis; uniform float uSize; out vec2 q;
void main(){ vec2 s = sign(aP.xz); q = vec2(s.x*${f2(BOX[0])},mix(-${f2(BOX[1])},${f2(BOX[2])},s.y*.5+.5)); vec4 v = uV*vec4(uAt,1.); v.xy += (vec2(uAxis.y,-uAxis.x)*q.x+uAxis*q.y)*uSize; v.z += uSize*2.3; gl_Position = uPj*v; }`;
    const FS = `#version 300 es
precision highp float; precision mediump sampler3D;
in vec2 q; out vec4 o; uniform sampler3D uNoise; uniform vec3 uPlasma[4]; uniform float uT, uGas[${N}], uFlash, uSeed, uOut, uDraw;
float rnd(float n){ return fract(sin(n*127.1+uSeed*3.7)*43758.5453); }
float nz(vec2 p){ vec3 v = vec3(p,uSeed*5.3); vec3 i = floor(v), f = v-i; f = f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/64.,0.).r-.5; }
float fuse(float a, float b, float k){ float h = max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
// Сколько газа давал вентиль столько-то секунд назад.
float gas(float age){ float k = clamp(age/${f2(STEP)},0.,${f2(N - 1.01)}); int i = int(k); return mix(uGas[i],uGas[i+1],k-float(i)); }
void main(){
  float up = max(q.y,0.), run = q.y-uT*${f2(SPEED)};                       // run — место в самом газе: что на нём нарисовано, то летит
  // Струю водит: изгиб рождается у глаза слабым и нарастает кверху.
  vec2 p = q; p.x -= (nz(vec2(run*.13,3.))*2.6+nz(vec2(run*.34,9.))*1.1)*smoothstep(.4,7.,up)+uOut*up*up*.012;
  float rip = nz(vec2(p.x*1.5,run*.42))*1.15+nz(vec2(p.x*3.4+5.,run*.95))*.55;
  // Газ кончается не по линейке: край рваный, а середина идёт впереди, когда
  // струя вырывается, и тянется последней, когда обрывается. Берём худшее из
  // двух — и острым выходит и нос залпа, и хвост остатка.
  float age = up+.3+rip*2.4, nose = abs(p.x)*2.8, g = min(gas(max(age+nose,0.)/${f2(SPEED)}),gas(max(age-nose,0.)/${f2(SPEED)})), on = min(g,1.), L = (6.0+nz(vec2(uT*13.,2.))*2.4)*clamp(g,.2,1.3);
  // Ствол: у глаза обнимает глазницу, выше сходит на нет.
  float hw = 1.16*pow(clamp(1.-up/L,0.,1.),.90)+.34*max(g-1.,0.)*smoothstep(0.,1.5,up), lick = nz(vec2(atan(p.x,-p.y)*2.6+9.,uT*6.))*smoothstep(.2,-.8,p.y);
  float f = hw+lick*.42-length(vec2(p.x*.95,min(p.y,0.)))-max(up-L,0.)*.30-max(q.y-10.,0.)*.35+rip*(.16+.62*smoothstep(0.,4.5,up));
  // Языки: рождаются в глазу, проносятся и отрываются. Ниже глаза им быть
  // нечем: без этого струя торчала снизу, как луч, а не била из глазницы.
  float floor_ = min(p.y-.10,0.)*1.25;
  for (int i = 0; i < 8; i++){
    float k = float(i), r = 1.9+1.1*rnd(k+1.), life = uT*r+rnd(k+20.), n = floor(life), t = life-n, big = i < 4 ? 1. : .60;
    float tall = (9.4+4.6*rnd(k+n*5.1+40.))*big, len = tall*(.66-.40*t), tail = tall*1.42*t-len*.95, s = (p.y-tail)/len; if (s < 0. || s > 1.) continue;
    float x0 = (rnd(k*3.1+n*7.7)-.5)*1.5, c = x0*(.70+.22*up)+(rnd(k+n*3.3+60.)-.5)*1.9*s*s*big, w = (.50+.34*rnd(k+n*9.1+80.))*mix(.72,1.,big)*(1.-smoothstep(.55,1.,t)*.80);
    f = fuse(f,w*smoothstep(0.,.42,s)*pow(1.-s,.80)*1.5-length(vec2((p.x-c)*.95,floor_))+rip*.22-.05-.12*smoothstep(.6,1.,t),.30);
  }
  // Прорывы вбок: газу тесно, и он выстреливает из-под века короткими клиньями,
  // которые тут же сносит вверх.
  for (int i = 0; i < 4; i++){
    float k = float(i)+40., r = 3.1+1.7*rnd(k+1.), life = uT*r+rnd(k+20.), n = floor(life), t = life-n, sd = (i & 1) == 0 ? 1. : -1., an = sd*(.45+.75*rnd(k+n*5.7)); vec2 e = vec2(sin(an),cos(an)), v = vec2(q.x*e.y-q.y*e.x,dot(q,e));
    float len = (2.5+1.5*rnd(k+n*3.9))*(1.-pow(1.-min(t*2.2,1.),2.)), tail = max(t-.35,0.)*3.0, s = (v.y-tail)/max(len,.01); if (s < 0. || s > 1.) continue;
    f = fuse(f,.74*smoothstep(0.,.3,s+.3-tail)*pow(1.-s,.9)*(1.-t*t*.9)-abs(v.x+sd*s*s*1.15)*.95-.12-.34*t*t+(min(gas(t/r),1.)-1.)*.9,.30);
  }
  f -= (1.-on)*1.9;
  // Хлопок зажигания: колючая звезда на один-два рисунка.
  if (uFlash > .02){ float an = atan(q.x,q.y); f = max(f,((1.15+3.4*pow(abs(cos(an*3.5+uSeed)),38.)*(.62+.38*cos(an*2.)))*uFlash*1.15-length(q))*.8); }
  // Внутри бегут прожилки — по ним и видно, что газ прёт, а не стоит.
  float aa = fwidth(q.y)*.9, lip = mix(.0,.085,uDraw)*(.6+.6*smoothstep(0.,2.,up)), a = smoothstep(-lip-aa,-lip+aa,f), vein = nz(vec2(p.x*2.6+20.,run*.30))*.55*smoothstep(.3,2.5,up);
  vec3 c = mix(uPlasma[0],uPlasma[1],smoothstep(-aa,aa,f)); c = mix(c,uPlasma[2],smoothstep(-aa,aa,f+vein-.14-.040*up)); c = mix(c,uPlasma[3],smoothstep(-aa,aa,f+vein-.32-.075*up));
  // Искры: только снаружи — внутри огня ромбики читались карточной мастью. Живут
  // дольше огня и догорают последними.
  float out_ = step(f,-.16);
  for (int i = 0; i < 7; i++){ float k = float(i)+100., r = 1.15+.9*rnd(k), life = uT*r+rnd(k+9.), n = floor(life), t = life-n, born = min(gas(t/r),1.); vec2 d = q-vec2((rnd(k+n*3.)-.5)*(1.8+5.*t)+uOut*1.6*t,.8+(8.+5.*rnd(k+n))*t*(1.-.25*t)); float z = (.10+.12*rnd(k+n*2.))*(1.-t)*born, e = 1.-abs(d.x)/max(z,.001)-abs(d.y)/max(z*4.2,.001); c = mix(c,mix(uPlasma[1],uPlasma[3],step(.45,e)),step(0.,e)*out_); a = max(a,step(0.,e)*out_); }
  // Разряды: ломаная молния внутри огня, живёт кадр-два — потому и читается
  // током, а не волосом. Снаружи, на коже, она смотрелась царапиной.
  for (int i = 0; i < 3; i++){ float k = float(i)+200., n = floor(uT*12.+k*.37), lit = step(.45,rnd(k+n*1.7)), y = q.y*1.3, j = floor(y), h = y-j, x = mix(rnd(k+n*13.+j*5.),rnd(k+n*13.+(j+1.)*5.),h)-.5, side = (rnd(k+n*4.)-.5)*2.; float top = 3.+5.*rnd(k+n*6.), c0 = side*(.5+.24*up)+x*1.6, d = abs(q.x-c0)*.72, m = lit*smoothstep(-1.1,-.6,q.y)*step(q.y,top)*step(.0,f), w = .062*(1.-.6*clamp(q.y/top,0.,1.));
    c = mix(c,uPlasma[3],m*smoothstep(w+aa,w-aa,d)); }
  // Зарево: мягкое, только у самого огня. Сильнее нельзя: кожа зеленеет.
  vec2 z = q*vec2(.60,.34)-vec2(0.,.75); float halo = .32*exp(-dot(z,z)*.95)*on; vec3 h = mix(uPlasma[1],uPlasma[2],.35);
  float edge = smoothstep(${f2(BOX[0])},${f2(BOX[0] - 0.7)},abs(q.x))*smoothstep(${f2(BOX[2])},${f2(BOX[2] - 1.5)},q.y)*smoothstep(-${f2(BOX[1])},-${f2(BOX[1] - 0.5)},q.y), all = a+halo*(1.-a);
  o = vec4((c*a+h*halo*(1.-a))/max(all,1e-4),all*edge); }`;

    // ---------- ВЕНТИЛЬ ----------
    // want — сколько огня просит настроение, heat — насколько лицо уже приняло
    // его (сперва прищур, потом залп). Открываясь, бьёт с избытком, дальше держит
    // давление и время от времени поддаёт. Закрывается разом.
    const valve = () => {
        let log = [], open = -1, now = 0;
        return {
            feed(t, want, heat) {
                if (t < now) log = []; now = t; const on = want > 0.05 && heat > want * 0.35; if (!on) open = -1; else if (open < 0) open = t;
                const a = t - open, surge = Math.max(0, Math.sin(t * 5.3) * Math.sin(t * 3.1 + 1) - 0.35) * 0.9; log.push([t, on ? want * (1 + 0.75 * Math.exp(-a / 0.10) + surge) : 0]);
                while (log.length > 2 && log[1][0] < t - N * STEP) log.shift();
            },
            get live() { return log.some(x => x[1] > 0); },
            get flash() { return open < 0 ? 0 : Math.exp(-(now - open) / 0.055); },
            table() { const o = new Float32Array(N); for (let k = 0; k < N; k++) { const t = now - k * STEP; let i = log.length - 1; while (i > 0 && log[i - 1][0] >= t) i--; const b = log[i], a = log[i - 1]; o[k] = !b ? 0 : a ? a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1))) : t >= b[0] - 1e-6 ? b[1] : 0; } return o; }
        };
    };
    // Куда бьёт: вверх по миру, назад от морды, чуть в свою сторону и против
    // хода головы. В плоскости экрана — поэтому одна и та же ось с любого бока.
    const aim = (view, head, side) => {
        const d = V.add(V.add([0, 1, 0], V.mul(head.Z, -0.42)), V.add(V.mul(head.X, side * 0.26), V.mul(head.v, -0.16))), x = view[0] * d[0] + view[4] * d[1] + view[8] * d[2], y = view[1] * d[0] + view[5] * d[1] + view[9] * d[2], l = Math.hypot(x, y);
        return l < 0.2 ? [0, 1] : [x / l, y / l];
    };
    return { VS, FS, aim, valve };
})();
if (typeof window !== 'undefined') window.Worm3DFire = Worm3DFire;
