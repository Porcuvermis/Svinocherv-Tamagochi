// ================= ПЕРЕХОД ГНЕВА: КОЖА — КАРТИНКА =================
// Тонкая кожа свиночервя, натянутая на рамку: поры, сетка мелких складок, вены
// на просвет, щетина, морщины от углов. Прозрачность — толщина плёнки: где
// тоньше, там видно мясо. Рвёт её skin-tear.js, рисует wrath-gore-skin.js.
const fs=require('fs'),{rnd,vn,fbm,cl,ss,mix,W,H,blur}=require('./base.js');const {spawnSync}=require('child_process');
const box={};require('vm').runInNewContext(fs.readFileSync(require('path').join(__dirname,'../../src/core/palette.js'),'utf8')+';this.P=PALETTE.wrathGore.bake',box);
const hex=c=>[1,3,5].map(i=>(parseInt(c.substr(i,2),16)/255)**2.2),L3=(a,b,t)=>[0,1,2].map(i=>mix(a[i],b[i],t)),C={};for(const k of['sA','sB','sC','sV','sP','sH'])C[k]=hex(box.P[k]);
module.exports=function(sc){let Z=new Float32Array(Math.round(W*sc)*Math.round(H*sc));const w=Math.round(W*sc),h=Math.round(H*sc),N=w*h,R=rnd(66),V=new Float32Array(N),Q=new Float32Array(N),B=new Float32Array(N);
 const dot=(A,x,y,r,v)=>{const x0=Math.max(0,Math.floor((x-r)*sc)),x1=Math.min(w-1,Math.ceil((x+r)*sc)),y0=Math.max(0,Math.floor((y-r)*sc)),y1=Math.min(h-1,Math.ceil((y+r)*sc));for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=Math.hypot(i/sc-x,j/sc-y)/r;if(d<1)A[j*w+i]=Math.max(A[j*w+i],v*(1-d*d))}};
 // вены: ветвятся от рамки к середине
 const vein=(x,y,a,r,n)=>{for(let k=0;k<n;k++){dot(V,x,y,r*1.6,1);a+=(R()-.5)*.5;x+=Math.cos(a)*1.6;y+=Math.sin(a)*1.6;r*=.994;if(R()<.017&&r>.6)vein(x,y,a+(R()<.5?-1:1)*(.5+R()*.5),r*.7,n-k|0);if(r<.45)return}};
 for(let i=0;i<13;i++){const s=i%4,x=s===0?0:s===1?W:R()*W,y=s<2?60+R()*720:s===2?20:H-20;vein(x,y,Math.atan2(422-y,195-x)+(R()-.5)*1.1,1.5+R()*1.1,130)}
 const vb=blur(V,Math.round(1.1*sc),w,h);
 // щетина: редкая, короткая, лежит в одну сторону
 for(let i=0;i<420;i++){let x=R()*W,y=R()*H,a=1.2+(fbm(x*.01,y*.01)-.5)*3;const l=4+R()*7;for(let k=0;k<l*2;k++){dot(B,x,y,.62*(1-k/l/2.4)+.2,1);x+=Math.cos(a)*.5;y+=Math.sin(a)*.5;a+=.012}}
 // поры
 for(let i=0;i<5200;i++)dot(Q,R()*W,R()*H,.55+R()*.6,.5+R()*.5);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=i/sc,y=j/sc,k=j*w+i,dx=x-195,dy=(y-422)*.5,a=Math.atan2(dy,dx)+(vn(x*.009+90,y*.009)-.5)*.3,r=Math.hypot(dx,dy)/210;
  // морщины натяжения: лучами от рамки, к середине разглаживаются
  const ca=Math.cos(a),sa=Math.sin(a),g=fbm(ca*7+30+r,sa*7+20)*.62+fbm(ca*17+60,sa*17+50+r)*.38,f=Math.pow(1-Math.abs(g*2-1),2.6)*ss(.35,1.05,r);
  // мелкие складки: две косые сетки, гнутые пятнами
  const wx=x+fbm(x*.05,y*.05)*22,wy=y+fbm(x*.05+30,y*.05)*22,lx=vn(wx*.34+wy*.2,wy*.07),ly=vn(wx*.05+50,wy*.32-wx*.2+90),cr=1-Math.min(Math.abs(lx-.5),Math.abs(ly-.5))*6;
  Z[k]=f*3.6+fbm(x*.03,y*.03)*7+fbm(x*.011+5,y*.011)*14-cl(cr,0,1)*.24-Q[k]*.34+vb[k]*1.1+B[k]*.4}Z=blur(Z,Math.max(1,Math.round(.45*sc)),w,h);
 const out=Buffer.alloc(N*4),Lx=-.45,Ly=-.62,Lz=.64;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,x=i/sc,y=j/sc,zx=(Z[j*w+Math.min(w-1,i+1)]-Z[j*w+Math.max(0,i-1)])*sc*.5,zy=(Z[Math.min(h-1,j+1)*w+i]-Z[Math.max(0,j-1)*w+i])*sc*.5,q=1/Math.sqrt(1+zx*zx+zy*zy),nx=-zx*q,ny=-zy*q,dif=Math.max(0,nx*Lx+ny*Ly+q*Lz)/Lz;
  const wx=x+(vn(x*.031+9,y*.031)-.5)*46+y*.35,wy=y+(vn(x*.031+70,y*.031+20)-.5)*46-x*.35,m=fbm(wx*.018+3,wy*.018+8),m2=fbm(wx*.05+40,wy*.05);let c=L3(C.sA,C.sB,ss(.42,.66,m));c=L3(c,C.sC,ss(.52,.78,fbm(wx*.024+60,wy*.024+11))*.75);c=L3(c,C.sP,ss(.62,.8,m2)*.3);c=L3(c,C.sV,cl(vb[k]*1.1,0,1)*.62);c=L3(c,C.sP,Q[k]*.42);c=L3(c,C.sH,B[k]*.8);
  const hx=-.33,hy=-.55,hz=.77,nh=Math.max(0,nx*hx+ny*hy+q*hz),br=ss(.4,.62,fbm(x*.03+7,y*.022+70)),sp=Math.pow(nh,60)*.55*br+Math.pow(nh,14)*.09;
  const l=.34+.72*Math.pow(dif,1.25);for(let a=0;a<3;a++)out[k*4+a]=Math.round(255*cl(c[a]*l*1.08+sp*[1,.93,.86][a],0,1)**(1/2.2));
  // толщина: на пятнах и венах плотнее, в проплешинах видно мясо; блик плотный
  out[k*4+3]=Math.round(255*cl(.43+.42*ss(.16,.84,.5+(m-.5)*1.1+(m2-.5)*.25)+vb[k]*.16+B[k]*.3+sp*.5,.36,.94))}
 return{save(file,size,q){const raw=file+'.raw';fs.writeFileSync(raw,out);const p=spawnSync('python3',['-c','import sys\nfrom PIL import Image\nn,w,h,o,s,q=sys.argv[1:]\nim=Image.frombytes("RGBA",(int(w),int(h)),open(n,"rb").read()).resize((round(390*float(s)),round(844*float(s))),Image.LANCZOS)\nim.save(o,quality=int(q),method=6,alpha_quality=80)',raw,w,h,file,size,q].map(String),{stdio:'inherit'});fs.unlinkSync(raw);if(p.status)process.exit(1)}}};
