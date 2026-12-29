// ================= МЯСНОЙ ПЕКАРЬ: ОСНОВА =================
// Шум, геометрия рамки, путь вдоль кромки, расстояние до края. Лепка и свет —
// flesh.js, части тела — parts.js, что печётся — rim.js / bed.js / strands.js.
// План и решения игрока — docs/plan/37-wrath-polish.md, шаг 4.
const fs=require('fs'),{spawnSync}=require('child_process');
const W=390,H=844,I={x0:22,y0:67,x1:368,y1:776.7},X={x:343,y:44,size:56};
const rnd=s=>{let a=s>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296}};
const NT=256,nt=new Float32Array(NT*NT);{const r=rnd(9);for(let i=0;i<nt.length;i++)nt[i]=r()}
const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y);let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);const x0=xi&255,x1=(xi+1)&255,y0=(yi&255)<<8,y1=((yi+1)&255)<<8;const a=nt[y0+x0],b=nt[y0+x1],c=nt[y1+x0],d=nt[y1+x1];return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy};
const fbm=(x,y)=>vn(x,y)*.55+vn(x*2.03+17,y*2.03+5)*.3+vn(x*4.1+3,y*4.1+31)*.15;
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
// Путь вдоль внутреннего прямоугольника: d — наружу от кромки
const CR=40;function around(s,d){const x0=I.x0,y0=I.y0,x1=I.x1,y1=I.y1,lw=x1-x0-2*CR,lh=y1-y0-2*CR,qa=Math.PI/2*CR,per=2*lw+2*lh+4*qa;s=((s%per)+per)%per;const arc=(cx,cy,a)=>[cx+Math.cos(a)*(CR+d),cy+Math.sin(a)*(CR+d),a];
 if(s<lw)return[x0+CR+s,y0-d,-Math.PI/2];s-=lw;if(s<qa)return arc(x1-CR,y0+CR,-Math.PI/2+s/CR);s-=qa;if(s<lh)return[x1+d,y0+CR+s,0];s-=lh;if(s<qa)return arc(x1-CR,y1-CR,s/CR);s-=qa;if(s<lw)return[x1-CR-s,y1+d,Math.PI/2];s-=lw;if(s<qa)return arc(x0+CR,y1-CR,Math.PI/2+s/CR);s-=qa;if(s<lh)return[x0-d,y1-CR-s,Math.PI];s-=lh;return arc(x0+CR,y0+CR,Math.PI+s/CR)}
const PER=2*(I.x1-I.x0-2*CR)+2*(I.y1-I.y0-2*CR)+2*Math.PI*CR;
const segd=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=cl(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);return[Math.hypot(x-ax-dx*t,y-ay-dy*t),t]};
const smax=(a,b,k)=>{const h=cl(.5+.5*(a-b)/k,0,1);return mix(b,a,h)+k*h*(1-h)};
// Кишка «сама по себе»: бредёт, держась области ok(x,y) — чем дальше за ней, тем сильнее разворот; каждый виток ложится поверх
function wander(R,x,y,a,len,r,z0,ok,o={}){const P=[],st=o.st||9;let w=(R()-.5)*.1,z=z0;for(let s=0;s<len;s+=st){P.push([x,y,r*(.93+.14*R()),z]);z+=st*(o.up||.12);w+=(R()-.5)*(o.turn||.34);w=cl(w,-.52,.52)*.93;let best=0,bq=-1e9;for(const d of[0,.3,-.3,.62,-.62]){const q=Math.min(ok(x+Math.cos(a+w+d)*st*3,y+Math.sin(a+w+d)*st*3),0)-Math.abs(d)*.6;if(q>bq){bq=q;best=d}}a+=cl(w+best,-.66,.66);x+=Math.cos(a)*st;y+=Math.sin(a)*st}return P}
const hole=(x,y,g=0)=>{const qx=Math.abs(x-195)-(I.x1-I.x0)/2+34+g,qy=Math.abs(y-(I.y0+I.y1)/2)-(I.y1-I.y0)/2+34+g;return Math.min(Math.max(qx,qy),0)+Math.hypot(Math.max(qx,0),Math.max(qy,0))-34};
const edt=(F,thr,w,h)=>{const N=w*h,INF=1e9,D=new Float32Array(N);for(let k=0;k<N;k++)D[k]=F[k]>thr?INF:0;const n=Math.max(w,h),f=new Float32Array(n),v=new Int32Array(n),z=new Float32Array(n+1),o=new Float32Array(n);
 const go=(b,st,n)=>{let any=0;for(let q=0;q<n;q++){f[q]=D[b+q*st];if(f[q])any=1}if(!any)return;let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let q=1;q<n;q++){let s;do{s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k])}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=INF}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;o[q]=Math.min(INF,(q-v[k])**2+f[v[k]])}for(let q=0;q<n;q++)D[b+q*st]=o[q]};
 for(let i=0;i<w;i++)go(i,w,h);for(let j=0;j<h;j++)go(j*w,1,w);return D};
function blur(src,r,w,h){let a=src;const N=w*h;for(let p=0;p<2;p++){const b=new Float32Array(N),c=new Float32Array(N),n=2*r+1;for(let j=0;j<h;j++){const o=j*w;let s=0;for(let i=-r;i<=r;i++)s+=a[o+cl(i,0,w-1)];for(let i=0;i<w;i++){b[o+i]=s/n;s+=a[o+Math.min(w-1,i+r+1)]-a[o+Math.max(0,i-r)]}}for(let i=0;i<w;i++){let s=0;for(let j=-r;j<=r;j++)s+=b[cl(j,0,h-1)*w+i];for(let j=0;j<h;j++){c[j*w+i]=s/n;s+=b[Math.min(h-1,j+r+1)*w+i]-b[Math.max(0,j-r)*w+i]}}a=c}return a}
// Картинка RGBA → webp нужного размера (точек на единицу холста 390×844).
function save(buf,w,h,file,size,q=86){const raw=file+'.raw';fs.writeFileSync(raw,buf);const p=spawnSync('python3',['-c','import sys\nfrom PIL import Image\nn,w,h,o,s,q=sys.argv[1:]\nim=Image.frombytes("RGBA",(int(w),int(h)),open(n,"rb").read()).convert("RGBa").resize((round(390*float(s)),round(844*float(s))),Image.LANCZOS).convert("RGBA")\nim.save(o,quality=int(q),method=6,alpha_quality=90)',raw,w,h,file,size,q].map(String),{stdio:'inherit'});fs.unlinkSync(raw);if(p.status)process.exit(1)}
module.exports={rnd,vn,fbm,cl,ss,mix,W,H,I,X,around,PER,segd,smax,wander,hole,edt,blur,save};
