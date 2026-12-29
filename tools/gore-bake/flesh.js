// ================= МЯСНОЙ ПЕКАРЬ: ЛЕПКА И СВЕТ =================
// Рисованный реализм (решение игрока): мультяшная розовая кишка отклонена. Кровь — ПЛЁНКА по толщине (тонкая алая, густая чёрная), затекает в складки;
// у каждого материала свой рисунок цвета (жилы, синяки, волокна, грязь), блик рваный, а не полоской.
const c0=require('./base.js');const {rnd,vn,fbm,cl,ss,mix,W,H,I,X,around,PER,segd,smax,wander,hole}=c0;
const lin=c=>[1,3,5].map(i=>(parseInt(c.substr(i,2),16)/255)**2.2);
const L3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const Q=Object.fromEntries(Object.entries({
 gA:'#a98078',gB:'#c3a28c',bru:'#5b3549',grn:'#7f7a5a',vein:'#4d1526',old:'#3a0609',
 mA:'#5e1217',mB:'#93302b',mC:'#30060b',fas:'#c9a08c',
 bA:'#e6dbbd',bB:'#c4ab80',mar:'#5a0d0e',
 fA:'#cfae72',fB:'#a06a3a',tA:'#d9bfa6',tB:'#a8645a',
 pA:'#c2bba4',pB:'#969589',liv:'#5e3a56',pv:'#5f7180',nail:'#75637a',
 clot:'#2a0306',red:'#c4130b',blk:'#1c0002',bi1:'#8a6420',bi2:'#2e1807',sand:'#c9a56a',dirt:'#2c1a10'
}).map(([k,v])=>[k,lin(v)]));
// материал: [блеск, цвет контура]
const M={gut:0,meat:1,bone:2,fat:3,tend:4,skin:5,nail:6,clot:7,lum:8,mar:9};
const GL=[.9,.75,.35,.7,.8,.38,.6,.9,.5,.6],INK=['#2a0d16','#1f0205','#2a1208','#3a1708','#2c1210','#22181c','#22181c','#120103','#100102','#1c0204'].map(lin);
const ridge=(x,y)=>1-Math.abs(2*vn(x,y)-1);
class Bake{
 constructor(sc){const s=this.sc=sc;this.w=Math.round(W*s);this.h=Math.round(H*s);const N=this.N=this.w*this.h,f=()=>new Float32Array(N);this.z=f().fill(-99);this.m=new Uint8Array(N);this.e=new Uint8Array(N);this.u=f();this.v=f();this.id=f();this.T=f();this.K=new Uint8Array(N);this.D=f();this.S=f();this.V=f();this.G=new Int32Array(N);this.g=0;this.F=null}
 box(x0,y0,x1,y1,f){const s=this.sc,a=Math.max(0,Math.floor(x0*s)),b=Math.min(this.w-1,Math.ceil(x1*s)),c=Math.max(0,Math.floor(y0*s)),d=Math.min(this.h-1,Math.ceil(y1*s));for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)f((i+.5)/s,(j+.5)/s,j*this.w+i)}
 put(k,z,m,e,u,v,id){if(z>this.z[k]+this.T[k]*.5){this.z[k]=z;this.m[k]=m;this.e[k]=e;this.u[k]=u;this.v[k]=v;this.id[k]=id;this.T[k]=0}}
 spline(pts,step=3){const P=[],n=pts.length;for(let i=0;i<n-1;i++){const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(n-1,i+2)],q=Math.max(2,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/step));for(let k=0;k<q;k++){const t=k/q,t2=t*t,t3=t2*t;P.push([0,1,2,3].map(z=>.5*((2*b[z])+(-a[z]+c[z])*t+(2*a[z]-5*b[z]+4*c[z]-d[z])*t2+(-a[z]+3*b[z]-3*c[z]+d[z])*t3)))}}P.push(pts[n-1].slice());return P}
 // o.gut — кишка: неровные перетяжки, местами опала; o.fib — продольные волокна
 tube(pts,mat,o={}){const P=this.spline(pts,o.step),m=M[mat],S=[0],ow=o.ink===undefined?1.1:o.ink,id=o.id||pts[0][0]*.37+pts[0][1]*.11,st=4,pad=5,flat=o.flat||.85;for(let i=1;i<P.length;i++)S.push(S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  for(let c=0;c<P.length-1;c+=st){const g=++this.g,lo=Math.max(0,c-pad),hi=Math.min(P.length-2,c+st+pad),list=[];
   for(let i=lo;i<=hi;i++){const a=P[i],b=P[i+1],R=Math.max(a[2],b[2])*1.2+ow+1,dx=b[0]-a[0],dy=b[1]-a[1],LL=dx*dx+dy*dy||1e-6,l=Math.sqrt(LL);this.box(Math.min(a[0],b[0])-R,Math.min(a[1],b[1])-R,Math.max(a[0],b[0])+R,Math.max(a[1],b[1])+R,(x,y,k)=>{const t=cl(((x-a[0])*dx+(y-a[1])*dy)/LL,0,1),px=x-a[0]-dx*t,py=y-a[1]-dy*t,d=Math.hypot(px,py);if(this.G[k]!==g||d<this.D[k]){if(this.G[k]!==g){this.G[k]=g;list.push(k)}this.D[k]=d;this.S[k]=i+t;this.V[k]=(dx*py-dy*px)/l}})}
   for(const k of list){const f=this.S[k];if((f<=lo+.001&&lo>0)||(f>=hi+.999&&hi<P.length-2))continue;const i=Math.min(P.length-2,Math.floor(f)),t=f-i,r=mix(P[i][2],P[i+1][2],t),zb=mix(P[i][3],P[i+1][3],t),s=mix(S[i],S[i+1],t),v=this.V[k]/r;let R=r,dip=0,add=0;
    if(o.gut){const L=r*1.7,ph=s/L+1.5*(fbm(s*.018+id,id)-.5)*2+v*v*.16+.1*v,n=Math.round(ph),w=Math.abs(ph-n)*2,dep=.35+.65*vn(n*7.3+id,3.1),sd=vn(n*3.7+id,9.2)-.5,cr=Math.pow(cl(1-w*.92,0,1),5)*dep*cl(1+sd*v*1.8,0,1.4);
     R=r*(1+.2*(fbm(s*.03+id*3,5)-.5)-.16*cr);dip=cr*.42;add=-.5*Math.pow(cl(1-w,0,1),1.5)*Math.abs(Math.sin(v*9+id))*dep+(fbm(s*.12+id,v*1.4+id)-.5)*1.4}
    if(o.fib)add=(ridge(v*o.fib+id*9+s*.01,s*.03+id)-.5)*r*.34+(ridge(v*o.fib*2.7+id*5,s*.05)-.5)*r*.14;
    const d=this.D[k];if(d<R){const a=d/R;this.put(k,zb+R*flat*Math.pow(1-a*a,.55)*(1-dip)+add*Math.sqrt(1-a*a),m,0,s,v,id)}else if(d<R+ow)this.put(k,zb-.5,m,1,s,v,id)}}
  return P}
 solid(bb,sdf,mat,o){const m=M[mat],ow=o.ink===undefined?1.1:o.ink,id=o.id||1;this.box(bb[0]-3,bb[1]-3,bb[2]+3,bb[3]+3,(x,y,k)=>{const d=sdf(x,y);if(d<=-ow)return;if(d<=0){this.put(k,o.b-.5,m,1,0,0,id);return}const q=1-Math.min(d/o.e,1);let z=o.b+o.h*Math.sqrt(1-q*q),mm=m;if(o.f){const r=o.f(x,y,d,z);z=r[0];if(r[1])mm=M[r[1]]}this.put(k,z,mm,0,d,0,id)})}
 // Слитная форма из капсул [ax,ay,ar,bx,by,br,zb]: рука
 limb(C,mat,b,o={}){const m=M[mat];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const c of C){const r=Math.max(c[2],c[5])+3;x0=Math.min(x0,c[0]-r,c[3]-r);x1=Math.max(x1,c[0]+r,c[3]+r);y0=Math.min(y0,c[1]-r,c[4]-r);y1=Math.max(y1,c[1]+r,c[4]+r)}
  this.box(x0,y0,x1,y1,(x,y,k)=>{let h=-9,sd=-9;for(const c of C){const[d,t]=segd(x,y,c[0],c[1],c[3],c[4]),r=mix(c[2],c[5],t),q=r-d;if(q<-5)continue;const z=(c[6]||0)+(q>0?Math.sqrt(r*r-d*d)*.8:q*1.4);h=smax(h,z,2.2);sd=smax(sd,q,1.6)}if(sd>0)this.put(k,b+h+(o.f?o.f(x,y):0),m,0,x,y,7);else if(sd>-1.1)this.put(k,b-.5,m,1,x,y,7)})}
 // ---------- кровь ----------
 blob(x,y,R,q=1){if(this.reach){const lim=y<I.y0+150?this.reach.top:this.reach.side;R*=ss(-lim,-lim*.55,hole(x,y)-3*(vn(x*.3,y*.3)-.5));if(R<.5)return}if(!this.F)this.F=new Float32Array(this.N);this.box(x-R,y-R,x+R,y+R,(a,b,k)=>{const d=((a-x)**2+(b-y)**2)/(R*R);if(d<1)this.F[k]+=q*(1-d)*(1-d)})}
 ray(x,y,a,len,r0,r1,bend=0){const n=Math.max(2,Math.ceil(len/Math.max(.7,Math.min(r0,r1)*.6)));for(let i=0;i<=n;i++){const t=i/n;this.blob(x,y,mix(r0,r1,t)*1.7,.62);a+=bend/n;x+=Math.cos(a)*len/n;y+=Math.sin(a)*len/n}return[x,y,a]}
 film(T,e,kind=0,o={}){const thr=o.thr||.36,F=this.F,N=this.N;const D=c0.edt(F,thr,this.w,this.h);let t=new Float32Array(N);for(let k=0;k<N;k++)if(D[k]>0){const q=1-Math.min(Math.sqrt(D[k])/this.sc/e,1);t[k]=T*Math.sqrt(1-q*q)}t=this.blur(t,Math.max(1,Math.round(.35*this.sc)));
  for(let j=0,k=0;j<this.h;j++)for(let i=0;i<this.w;i++,k++)if(D[k]>0){const x=i/this.sc,y=j/this.sc;let q=t[k]*(o.even?.8+.4*fbm(x*.05+9,y*.05):.55+.9*fbm(x*.07+9,y*.07));if(q>this.T[k]){this.T[k]=q;this.K[k]=kind}}this.F=null}
 blur(s,r){return c0.blur(s,r,this.w,this.h)}
 shade(){const{w,h,sc,N,z,m,e,T,K}=this,al=new Float32Array(N),hf=new Float32Array(N);for(let k=0;k<N;k++){const on=z[k]>-50;al[k]=on?1:T[k]>.02?1-Math.exp(-T[k]*3.2):0;hf[k]=on?z[k]:-3}
  const b1=this.blur(hf,Math.round(1.6*sc)),b2=this.blur(hf,Math.round(4.5*sc)),b3=this.blur(hf,Math.round(12*sc)),sm=this.blur(al,Math.round(5*sc));
  // кровь стекает в складки: толщина плёнки растёт там, где ниже соседей
  const H2=new Float32Array(N);for(let k=0;k<N;k++){if(T[k]>0&&z[k]>-50)T[k]=Math.max(0,T[k]+cl(b1[k]-z[k],-2.5,3)*.5);H2[k]=hf[k]+T[k]*.9}
  const hs=this.blur(H2,Math.max(1,Math.round(.3*sc)));
  const L=[-.42,-.68,.6],V=(a)=>{const q=Math.hypot(...a);return a.map(c=>c/q)},h1=V([L[0],L[1],L[2]+1]),hh2=V([.5,-.35,1.4]),out=Buffer.alloc(N*4);
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
   const x=(i+.5)/sc,y=(j+.5)/sc,on=z[k]>-50;
   if(al[k]<.004){const a=.7*sm[Math.max(0,j-Math.round(6*sc))*w+Math.max(0,i-Math.round(3*sc))];out[k*4]=12;out[k*4+1]=1;out[k*4+2]=4;out[k*4+3]=Math.round(255*cl(a,0,1));continue}
   const jj=Math.min(h-1,j+1)*w,j0=Math.max(0,j-1)*w,i1=Math.min(w-1,i+1),i0=Math.max(0,i-1);
   let hx=(hs[j*w+i1]-hs[j*w+i0])*sc/2,hy=(hs[jj+i]-hs[j0+i])*sc/2;
   const wet=T[k]>.15,bm=wet?.05:.16;hx+=(vn(x*1.3,y*1.3)-.5)*bm+(vn(x*.5+7,y*.5)-.5)*bm*1.6;hy+=(vn(x*1.3+50,y*1.3+9)-.5)*bm+(vn(x*.5+70,y*.5+3)-.5)*bm*1.6;
   const q=1/Math.hypot(hx,hy,1),nx=-hx*q,ny=-hy*q,dif=nx*L[0]+ny*L[1]+q*L[2];
   let sh=0;for(const n of[1.5,3,5,8,12,18]){const a=i+Math.round(L[0]*n*sc),b=j+Math.round(L[1]*n*sc);if(a<0||b<0)continue;const dd=hf[b*w+a]-hf[k]-n*.75;if(dd>0)sh=Math.max(sh,Math.min(1,dd/5))}
   const ao=cl(1-Math.max(0,b1[k]-hf[k])*.085-Math.max(0,b2[k]-hf[k])*.035-Math.max(0,b3[k]-hf[k])*.012,.12,1),cav=cl((b1[k]-hf[k])*.22+.1,0,1);
   let c=Q.red,gl=1,trans=.18;
   if(on){const u=this.u[k],v=this.v[k],id=this.id[k],mm=m[k];gl=GL[mm];
    const st=ss(.44,.66,fbm(x*.045+30,y*.045+8)+cav*.35-.06);                 // заляпано старой кровью, гуще в складках
    if(mm===0){const n=fbm(x*.03+id,y*.03),n2=fbm(x*.022+80,y*.022+id);c=L3(Q.gA,Q.gB,ss(.35,.65,n));c=L3(c,Q.bru,ss(.5,.72,n2)*.8);c=L3(c,Q.grn,ss(.58,.75,fbm(x*.026+200,y*.026))*.55);
     const wx=(fbm(u*.05+id,v*1.3)-.5)*3,vr=Math.pow(ridge(u*.035+id,v*.9+wx),16)*.95+Math.pow(ridge(u*.09+id*2,v*2.1+wx*1.4),18)*.7;c=L3(c,Q.vein,cl(vr,0,.85));c=L3(c,Q.old,cl(st*1.05,0,.92));trans=.3}
    else if(mm===1){const n=fbm(u*.03+id,v*2.4+id*7);c=L3(Q.mC,Q.mA,ss(.25,.5,n));c=L3(c,Q.mB,ss(.5,.72,n));c=L3(c,Q.fas,Math.pow(ridge(v*2.2+id*3,u*.025),12)*.65*ss(.4,.6,vn(id*9,u*.03)));c=L3(c,Q.old,st*.5);trans=.22}
    else if(mm===2){c=L3(Q.bA,Q.bB,ss(.35,.7,fbm(x*.09,y*.09)));c=L3(c,Q.old,Math.max(st*.8,cav*.9));trans=.08}
    else if(mm===3){c=L3(Q.fA,Q.fB,ss(.35,.7,fbm(x*.08,y*.08)));c=L3(c,Q.mA,cl(cav*1.2+st*.5,0,.9));trans=.35}
    else if(mm===4){c=L3(Q.tA,Q.tB,ss(.3,.7,fbm(u*.05+id,v+id)));c=L3(c,Q.mA,cl(st*.6+cav*.5+ss(.55,.75,vn(u*.05,id*5))*.6,0,.9));trans=.25}
    else if(mm===5){const n=fbm(x*.035+4,y*.035);c=L3(Q.pA,Q.pB,ss(.35,.65,n));c=L3(c,Q.pv,Math.pow(ridge(x*.045+fbm(x*.05,y*.05)*2,y*.05),14)*.45);const lv=this.liv?this.liv(x,y):0;c=L3(c,Q.liv,cl(lv,0,.85));c=L3(c,Q.old,cl(cav*1.1-.1,0,.8));trans=.16}
    else if(mm===6){c=L3(Q.nail,Q.old,cav*.8);trans=.05}
    else if(mm===7){c=Q.clot;trans=.05}else if(mm===8){c=L3(Q.mC,Q.blk,.5);trans=0}else c=L3(Q.mar,Q.blk,ss(.4,.6,vn(x*1.6,y*1.6)));
    // песок арены и грязь, прилипшие комками
    if(mm!==7&&mm!==8){const cl0=fbm(x*.06+400,y*.06);if(cl0>.56){const cx=Math.floor(x/1.1),cy=Math.floor(y/1.1),g=vn(cx*13.71+.3,cy*7.93+.7),g2=vn(cx*5.3+9,cy*11.9+4);if(g>.86-(cl0-.56)*1.6&&Math.hypot(x/1.1-cx-.25-g2*.5,y/1.1-cy-.3-g*.4)<.16+g2*.4){c=L3(c,g2>.55?Q.sand:Q.dirt,.62);gl*=.35}}c=L3(c,Q.dirt,ss(.58,.78,fbm(x*.035+600,y*.035))*.5)}}
   const a0=on?ao:1,wrap=cl(dif*.72+.28,0,1);
   let lit=(wrap*1.12*(1-.72*sh)+.2)*a0,R=[c[0]*(lit+trans*.5*a0),c[1]*lit*.98,c[2]*lit*.96];
   if(on&&e[k]){R=INK[m[k]].slice();gl=.1}
   const t=T[k];
   if(t>.02){const kk=K[k],thin=kk?Q.bi1:Q.red,thick=kk?Q.bi2:Q.blk,cov=1-Math.exp(-t*(on?1.9:9)),dk=1-Math.exp(-t/(kk?2.2:1.7)),B=L3(thin,thick,dk),l=(wrap*.95*(1-.6*sh)+.28)*(on?Math.sqrt(a0):1);R=L3(R,[B[0]*l,B[1]*l,B[2]*l],cov);gl=mix(gl,1.15,cov)}
   // блик: узкий мокрый + широкий, рваный; и холодный отсвет справа сверху
   const nh=Math.max(0,nx*h1[0]+ny*h1[1]+q*h1[2]),nk=Math.max(0,nx*hh2[0]+ny*hh2[1]+q*hh2[2]),br=wet?1:ss(.3,.62,fbm(x*.16+20,y*.16));
   const s1=(Math.pow(nh,150)*1.5+Math.pow(nh,26)*.16)*gl*(1-.9*sh)*ao*(wet?1:.35+.75*br),s2=Math.pow(nk,70)*.13*gl*ao,fr=Math.pow(1-q,3)*.05*gl*ao;
   R=[R[0]+s1+s2*.7+fr,R[1]+s1*.95+s2*.85+fr*.6,R[2]+s1*.88+s2+fr*.7];
   const vg=on?mix(1,.34,ss(4,60,hole(x,y)))*1.25:1.25;for(let a=0;a<3;a++){const g=R[a]*vg;out[k*4+a]=Math.round(255*cl(g*(1+g*.12)/(1+g*.42),0,1)**(1/2.2))}out[k*4+3]=Math.round(255*(on?1:al[k]))}
  return out}
 save(f,size,q){c0.save(this.shade(),this.w,this.h,f,size,q)}
}
module.exports={...c0,Bake,M,ridge,Q,lin};
