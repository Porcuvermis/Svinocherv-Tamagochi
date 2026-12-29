// ================= ПЕРЕХОД ГНЕВА: КОЖА РВЁТСЯ =================
// Симуляция натянутой плёнки: сетка узлов, рёбра-пружины короче, чем растянуты,
// края держит край экрана (сетка шире его: кожа лежит и на рамке). В нескольких местах надрезано — дальше трещину ведёт само
// натяжение: узел, у которого ребро тянет сильнее его прочности, лопается, и
// тянуть начинает соседей. Прочность неровная, поэтому между дырами остаются
// перемычки: они вытягиваются в нити и лопаются последними. Оборвавшиеся лоскуты
// ссыхаются за край. Телефону достаётся готовое: положение каждого узла в
// каждом кадре. Записей две, счёт один:
//   skin-tear — на разрыв: куски отрываются и падают;
//   skin-grow — на сращивание, играется задом наперёд. В ней каждый лоскут до
//     конца держится за край, поэтому кожа растёт от краёв навстречу, а не
//     проступает островами посреди экрана.
//     node tools/gore-bake/run.js <папка> skin-tear preview
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process');
const {rnd,vn,fbm,cl,mix,ss}=require('./base.js');
module.exports=function(out,name,prev){const GROW=name==='skin-grow';
const box={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/minigames/wrath/wrath-gore-atlas.js'),'utf8')+';this.K=GORE_SKIN',box);const K=box.K;
const {cols:C,rows:Rw,frames:FR}=K,N=C*Rw,h=K.dx,R=rnd(GROW?58:31);
const x=new Float32Array(N),y=new Float32Array(N),z=new Float32Array(N),px=new Float32Array(N),py=new Float32Array(N),pz=new Float32Array(N),pin=new Uint8Array(N),dead=new Float32Array(N).fill(-1),str=new Float32Array(N),rx=new Float32Array(N),ry=new Float32Array(N),lost=new Float32Array(N).fill(-1);
const id=(i,j)=>j*C+i;
for(let j=0;j<Rw;j++)for(let i=0;i<C;i++){const k=id(i,j),e=i===0||j===0||i===C-1||j===Rw-1;x[k]=K.x0+(i+(j&1)*.5)*K.dx+(e?0:(R()-.5)*h*.5);y[k]=K.y0+j*K.dy+(e?0:(R()-.5)*h*.5);z[k]=(R()-.5)*.8;pin[k]=e?1:0;rx[k]=x[k];ry[k]=y[k];
 // прочность: пятна плюс волокна поперёк, у края крепче — там останутся лоскуты
 const d=Math.min(x[k]+6,396-x[k],y[k]+6,850-y[k]);str[k]=2.62+.9*(fbm(x[k]*.022+4+GROW*40,y[k]*.03)-.5)*2+.5*(fbm(x[k]*.05+9,y[k]*.05)-.5)*2+R()*.25+1.2*ss(46,4,d);
 // затягивается над крестиком последней: пока жмут, он виден
 if(GROW)str[k]-=1.5*Math.exp(-(((x[k]-355)/62)**2+((y[k]-46)/70)**2))}
// треугольники и рёбра
const T=[],E=new Map(),nb=Array.from({length:N},()=>[]);
for(let j=0;j<Rw-1;j++)for(let i=0;i<C-1;i++){const a=id(i,j),b=a+1,c=a+C,d=c+1;(j&1?[[a,b,d],[a,d,c]]:[[a,b,c],[b,d,c]]).forEach(t=>T.push(t))}
for(const t of T)for(let q=0;q<3;q++){const a=t[q],b=t[(q+1)%3],o=t[(q+2)%3],k=a<b?a*N+b:b*N+a;if(E.has(k))E.get(k)[2].push(o);else{E.set(k,[a,b,[o]]);nb[a].push(b);nb[b].push(a)}}
const PRE=.5,ed=[...E.values()].map(([a,b,o])=>({a,b,L:Math.hypot(x[a]-x[b],y[a]-y[b])*PRE,k:.85,s:1}));
const bend=[...E.values()].filter(e=>e[2].length===2).map(([,,o])=>({a:o[0],b:o[1],L:Math.hypot(x[o[0]]-x[o[1]],y[o[0]]-y[o[1]])*PRE,k:.05,s:0}));
const cons=[...ed,...bend];for(let i=cons.length-1;i>0;i--){const j=R()*(i+1)|0;[cons[i],cons[j]]=[cons[j],cons[i]]}
px.set(x);py.set(y);pz.set(z);
// надрезы: [миг, x, y, угол, длина]
const cuts=GROW?[[0,186,470,1.5,40],[.02,268,330,1.3,30],[.03,110,560,1.7,28],[.04,150,250,1.2,32],[.06,262,610,1.5,30],[.07,206,140,.3,34],[.09,96,390,1.5,26],[.1,304,470,1.6,24],[.12,180,690,.2,34],[.13,298,210,1.5,24],[.15,204,370,1.4,20],[.17,110,160,1.4,20]]:[[0,206,404,1.45,40],[.02,118,300,1.2,28],[.03,286,506,1.8,30],[.05,250,214,1.9,30],[.06,128,560,1.2,30],[.08,196,664,.4,34],[.09,300,350,1.4,24],[.1,140,170,1.3,26],[.12,88,430,1.5,22],[.13,256,130,.4,26],[.14,300,640,1.6,26],[.15,196,500,1.5,20],[.16,106,680,1.2,24],[.17,190,262,1.6,18]];
cuts.forEach(c=>{c[1]=195+(c[1]-195)*1.2;c[2]=422+(c[2]-422)*1.14});if(GROW)cuts.push([.01,346,62,.8,36]);
const DT=1/432,IT=12,SUB=432/K.fps;
const kill=(k,t)=>{if(dead[k]<0&&!pin[k]){dead[k]=t;lost[k]=lost[k]<0?-1:lost[k]}};
// Оторвёт ли эта смерть кусок от края. Крошку в два узла не жалко — уходит с ним.
const seen=new Int32Array(N);let mark=0;
function cutsOff(k){for(const b of nb[k])if(dead[b]<0&&!pin[b]){const st=[b],got=[b];mark++;seen[k]=mark;seen[b]=mark;let ok=0;while(st.length&&!ok){const q=st.pop();for(const c of nb[q])if(dead[c]<0&&seen[c]!==mark){if(pin[c]){ok=1;break}seen[c]=mark;st.push(c);got.push(c)}}if(!ok){if(got.length>2)return true;got.forEach(q=>dead[q]=dead[k]<0?1e-6:dead[k])}}return false}
// up — сосед, через которого узел держится за край: по нему лоскут и сматывает
const up=new Int32Array(N).fill(-1),far=new Float32Array(N),rim=new Float32Array(N);   // rim — далеко ли до края дыры
const frames=[],W=new Float32Array(N),S=new Float32Array(N);
function snap(t){
 // кто ещё держится за край
 const on=new Uint8Array(N),st=[];for(let k=0;k<N;k++)if(pin[k]){on[k]=1;far[k]=0;st.push(k)}for(let i=0;i<st.length;i++){const k=st[i];for(const b of nb[k])if(!on[b]&&dead[b]<0){on[b]=1;up[b]=k;far[b]=far[k]+h*(.8+.4*vn(rx[b]*.06,ry[b]*.06));st.push(b)}}
 rim.fill(1e3);const sq=[];for(let k=0;k<N;k++)if(dead[k]>=0){rim[k]=0;sq.push(k)}for(let i=0;i<sq.length;i++)for(const b of nb[sq[i]])if(rim[b]>999){rim[b]=rim[sq[i]]+h;sq.push(b)}
 const F=new Float32Array(N*8),q=ss(GROW?.24:.3,GROW?.76:.6,t),reach=GROW?mix(470,0,1-(1-q)**1.35):mix(520,0,q);
 for(let k=0;k<N;k++){let g=0,n=0,m=0,edge=0,sm=0;for(const b of nb[k]){const d=Math.hypot(x[k]-x[b],y[k]-y[b],z[k]-z[b]),l=Math.hypot(rx[k]-rx[b],ry[k]-ry[b]);if(dead[b]<0){g+=d/l;n++;sm+=d/l}else edge++}
  if(dead[k]<0&&!on[k]&&lost[k]<0)lost[k]=t;
  const s=n?sm/n:1;S[k]=s;
  // w: 1 — цело, ниже половины — дыра. У лопнувшего узла тем ниже, чем дальше
  // его растащило: видимая бахрома остаётся одной длины, а не тянется в дыру.
  let w=dead[k]<0?1-(edge?cl((s-1.25)*.34,0,.4):0):(n?1-.5*(g/n)/.46:-3);
  // оторванный кусок съёживается от краёв к середине: гасить его разом нельзя —
  // шум кромки в игре рассыпает его крупой
  if(dead[k]<0&&lost[k]>=0)w-=1.7*cl(((t-lost[k]-.02)*360-rim[k])/14,0,1);
  // и всё, что ещё висит под конец разрыва, — тоже
  if(!GROW&&dead[k]<0)w-=1.7*cl(((t-.45)*460-rim[k])/14,0,1);
  // лоскут уходит за край от кончика к основанию: длина, что ещё торчит, тает
  if(dead[k]<0&&on[k])w-=1.7*cl((far[k]-reach)/16,0,1);else if(dead[k]<0)w-=1.4*ss((FR-6)/K.fps,(FR-2)/K.fps,t);
  W[k]=cl(w,K.wMin,K.wMax)}
 const nx=new Float32Array(N),ny=new Float32Array(N),nz=new Float32Array(N);
 for(const [a,b,c] of T){if(dead[a]>=0||dead[b]>=0||dead[c]>=0)continue;const ux=x[b]-x[a],uy=y[b]-y[a],uz=z[b]-z[a],vx=x[c]-x[a],vy=y[c]-y[a],vz=z[c]-z[a];let qx=uy*vz-uz*vy,qy=uz*vx-ux*vz,qz=ux*vy-uy*vx;if(qz<0){qx=-qx;qy=-qy;qz=-qz}for(const k of [a,b,c]){nx[k]+=qx;ny[k]+=qy;nz[k]+=qz}}
 for(let k=0;k<N;k++){const l=Math.hypot(nx[k],ny[k],nz[k])||1;F.set([x[k],y[k],W[k],S[k],nx[k]/l,ny[k]/l,z[k],dead[k]],k*8)}
 frames.push(F)}
snap(0);let budget=0;
const total=(FR-1)*SUB;
for(let q=1;q<=total;q++){const t=q*DT;
 for(const c of cuts)if(!c.done&&t>=c[0]){c.done=1;for(let k=0;k<N;k++){const dx=rx[k]-c[1],dy=ry[k]-c[2],u=dx*Math.cos(c[3])+dy*Math.sin(c[3]),v=-dx*Math.sin(c[3])+dy*Math.cos(c[3]);if(Math.abs(u)<c[4]/2&&Math.abs(v)<h*.5)kill(k,t)}}
 // край подаётся наружу, порванное ссыхается
 const out=46*ss(.0,.45,t)+52*ss(.42,.74,t),dry=1-.78*ss(.2,.7,t);
 for(let k=0;k<N;k++)if(pin[k]){const i=k%C,j=k/C|0;x[k]=rx[k]+(i===0?-out:i===C-1?out:0);y[k]=ry[k]+(j===0?-out*1.1:j===Rw-1?out*1.1:0)}
 const damp=Math.exp(-mix(26,9,ss(.3,.45,t))*DT),reel=(GROW?20000:11000)*ss(.24,.6,t)*DT*DT;
 for(let k=0;k<N;k++){if(pin[k])continue;const vx=(x[k]-px[k])*damp,vy=(y[k]-py[k])*damp,vz=(z[k]-pz[k])*damp;px[k]=x[k];py[k]=y[k];pz[k]=z[k];x[k]+=vx;y[k]+=vy+(lost[k]>=0?1500:160)*DT*DT;z[k]=(z[k]+vz)*.996;if(up[k]>=0&&lost[k]<0&&dead[k]<0){const u=up[k],ux=x[u]-x[k],uy=y[u]-y[k],l=Math.hypot(ux,uy)||1;x[k]+=ux/l*reel;y[k]+=uy/l*reel}}
 for(let i=0;i<IT;i++)for(const c of cons){const {a,b}=c;if(dead[a]>=0||dead[b]>=0)continue;const dx=x[b]-x[a],dy=y[b]-y[a],dz=z[b]-z[a],d=Math.hypot(dx,dy,dz)||1e-6,L=c.L*dry*(lost[a]>=0?Math.max(.45,1-(t-lost[a])*4):1),k=(d>L?c.k:c.k*.35),wa=pin[a]?0:1,wb=pin[b]?0:1;if(!(wa+wb))continue;const f=(d-L)/d*k/(wa+wb)*.55;x[a]+=dx*f*wa;y[a]+=dy*f*wa;z[a]+=dz*f*wa;x[b]-=dx*f*wb;y[b]-=dy*f*wb;z[b]-=dz*f*wb}
 // лопается самое перетянутое, понемногу за шаг: у трещины есть скорость
 const cand=[];for(let k=0;k<N;k++)if(dead[k]<0&&!pin[k]){let m=0;for(const b of nb[k])if(dead[b]<0){const d=Math.hypot(x[k]-x[b],y[k]-y[b],z[k]-z[b])/(Math.hypot(rx[k]-rx[b],ry[k]-ry[b])*PRE);if(d>m)m=d}let n=0,g=0;for(const b of nb[k])dead[b]<0?n++:g++;const r=m/(str[k]*(n<4?1.75:n<5?1.25:1)*(1+.5*(1-dry))*(1-.62*ss(.38,.56,t)));if(r>1&&g)cand.push([r,k])}
 cand.sort((a,b)=>b[0]-a[0]);budget=Math.min(3,budget+.35+2.1*ss(0,.2,t)+1.2*ss(.36,.55,t));for(const [,k] of cand.slice(0,budget|0)){if(GROW&&!pin[k]&&cutsOff(k))continue;kill(k,t);budget--}budget=Math.min(budget,3);
 // лопнувший узел висит посреди своей дыры
 for(let k=0;k<N;k++)if(dead[k]>=0){let sx=0,sy=0,n=0;for(const b of nb[k]){sx+=x[b];sy+=y[b];n++}x[k]=px[k]=mix(x[k],sx/n,.5);y[k]=py[k]=mix(y[k],sy/n,.5);z[k]=pz[k]=0}
 if(q%SUB===0)snap(t)}
const alive=frames.map(F=>{let n=0;for(let k=0;k<N;k++)if(F[k*8+2]>.5&&F[k*8]>0&&F[k*8]<390&&F[k*8+1]>0&&F[k*8+1]<844)n++;return n});
console.log(name,'— целых узлов на экране по кадрам:',alive.join(' '));
if(prev){ // лист кадров: видимое — где поле выше половины
 const w=195,hh=422,cn=9,rows=Math.ceil(FR/cn),im=Buffer.alloc(w*cn*hh*rows*3,30);
 frames.forEach((F,f)=>{const ox=f%cn*w,oy=(f/cn|0)*hh;for(const [a,b,c] of T){const P=[a,b,c].map(k=>[F[k*8]/2,F[k*8+1]/2,F[k*8+2],F[k*8+3],F[k*8+4],F[k*8+5]]),A=(P[1][0]-P[0][0])*(P[2][1]-P[0][1])-(P[2][0]-P[0][0])*(P[1][1]-P[0][1]);if(Math.abs(A)<1e-6)continue;
  const x0=Math.max(0,Math.floor(Math.min(P[0][0],P[1][0],P[2][0]))),x1=Math.min(w-1,Math.ceil(Math.max(P[0][0],P[1][0],P[2][0]))),y0=Math.max(0,Math.floor(Math.min(P[0][1],P[1][1],P[2][1]))),y1=Math.min(hh-1,Math.ceil(Math.max(P[0][1],P[1][1],P[2][1])));
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const l1=((i-P[0][0])*(P[2][1]-P[0][1])-(P[2][0]-P[0][0])*(j-P[0][1]))/A,l2=((P[1][0]-P[0][0])*(j-P[0][1])-(i-P[0][0])*(P[1][1]-P[0][1]))/A,l0=1-l1-l2;if(l0<-.001||l1<-.001||l2<-.001)continue;const v=q=>P[0][q]*l0+P[1][q]*l1+P[2][q]*l2,ww=v(2);if(ww<.5)continue;const e=ww<.72?.55:1,L=cl(.75-.5*v(4)-.6*v(5),.2,1.5)*e,s=cl((v(3)-1)*.7,0,1),o=((oy+j)*w*cn+ox+i)*3;im[o]=cl((205+40*s)*L,0,255);im[o+1]=cl((140+70*s)*L,0,255);im[o+2]=cl((132+60*s)*L,0,255)}}});
 fs.writeFileSync(out+'/'+name+'.raw',im);spawnSync('python3',['-c','import sys\nfrom PIL import Image\nn,w,h,o=sys.argv[1:]\nImage.frombytes("RGB",(int(w),int(h)),open(n,"rb").read()).save(o)',out+'/'+name+'.raw',w*cn,hh*rows,out+'/'+name+'-preview.png'].map(String),{stdio:'inherit'});fs.unlinkSync(out+'/'+name+'.raw')}
// Файл: три точки RGB на узел — x, y (по два байта), w, растяжение, наклон.
// Кадры — разницей с прошлым, иначе он вчетверо тяжелее; узел, которого уже не
// видно, стоит где стоял.
const buf=Buffer.alloc(N*FR*9),q5=v=>Math.round(cl(v,0,1)*30)*8;
frames.forEach((F,f)=>{for(let k=0;k<N;k++){const o=k*8,p=frames.q||(frames.q=new Int32Array(N*7)),gone=F[o+2]<-1.5,X=gone&&f?p[k*7]:Math.round((F[o]+K.pos)*K.unit),Y=gone&&f?p[k*7+1]:Math.round((F[o+1]+K.pos)*K.unit),b=v=>Math.round(cl(v,0,1)*255);
  const cur=[X,Y,b((F[o+2]-K.wMin)/(K.wMax-K.wMin)),gone?p[k*7+3]:q5((F[o+3]-.25)/3),gone?120:q5(F[o+4]*.5+.5),gone?120:q5(F[o+5]*.5+.5),0];
  const d=cur.map((v,q)=>{const r=v-p[k*7+q];p[k*7+q]=v;return r});const bytes=[d[0]>>8,d[0],d[1]>>8,d[1],d[2],d[3],d[4],d[5],d[6]];
  for(let q=0;q<9;q++)buf[(f*3+(q/3|0))*N*3+k*3+q%3]=bytes[q]&255}});
// Контрольная сумма — в свободный девятый байт первых четырёх узлов.
let sum=0;for(const v of buf)sum=(Math.imul(sum,31)+v)|0;for(let k=0;k<4;k++)buf[(2*N+k)*3+2]=sum>>>(k*8)&255;
fs.writeFileSync(out+'/'+name+'.raw',buf);spawnSync('python3',['-c','import sys\nfrom PIL import Image\nn,w,h,o=sys.argv[1:]\nImage.frombytes("RGB",(int(w),int(h)),open(n,"rb").read()).save(o,optimize=True)',out+'/'+name+'.raw',N,FR*3,out+'/'+name+'.png'].map(String),{stdio:'inherit'});fs.unlinkSync(out+'/'+name+'.raw');
console.log(name,Math.round(fs.statSync(out+'/'+name+'.png').size/1024)+' КБ, узлов',N);
};
