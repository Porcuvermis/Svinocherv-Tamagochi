// ================= ПЕРЕХОД ГНЕВА: ВОЛОКНА =================
// Лист волокон: каждое лежит слева направо, основание слева, рваный конец справа;
// тянет, гнёт и рвёт их видеокарта (wrath-gore-strands.js). Места на листе — там же,
// ATLAS: одна таблица на пекаря и на игру.
const fs=require('fs'),path=require('path'),vm=require('vm'),{spawnSync}=require('child_process');
const {Bake,rnd,vn,fbm,cl,ss,mix,W,H,P,edt,lin}=require('./parts.js');
const box={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/minigames/wrath/wrath-gore-atlas.js'),'utf8')+';this.A=GORE_ATLAS',box);const A=box.A;
// длинная волнистая нить: x0→x1, y — середина, радиус по доле пути
const line=(R,x0,x1,y,dy,r,z,o={})=>{const n=o.n||9,q=[],f=R()*6,k=o.k||2.2;for(let i=0;i<=n;i++){const t=i/n;q.push([mix(x0,x1,t),y+dy*(1-(o.pinch||0)*t)+Math.sin(t*6.28*k/2+f)*(o.w||1.5)+(R()-.5)*(o.j||1),r*(o.r?o.r(t):1),z+Math.sin(t*5+f)*1.2])}return q};
module.exports=function(sc){const B=new Bake(sc),R=rnd(77),X0=A.x0-8,X1=A.x1;B.even=true;
 // мышца: пучок волокон, по нему плёнка, жилки и жир; конец размочален
 A.muscle.forEach(([y,h],i)=>{const c=y+h/2,w=h/2-7,n=8+i%3;
  for(let k=0;k<n;k++){const v=(k/(n-1)-.5)*2,e=X1-14-R()*46-Math.abs(v)*14,r=(4.6+R()*2.6)*(w/19),d=v*(w-r);B.tube(line(R,X0,e,c,d,r,9+(1-v*v)*9+R()*2,{pinch:.18,w:1.6,r:t=>t>.86?1-(t-.86)*5:1}),'meat',{fib:2.4,ink:.8,id:R()*90});
   // нитки на конце
   for(let j=0;j<2+R()*2;j++){const b=(R()-.5)*1.1,l=9+R()*24,yy=c+d*.82;B.tube([[e-8,yy,r*.34,14],[e+l*.5,yy+b*l*.35,r*.2,15],[Math.min(X1,e+l),yy+b*l*.8+(R()-.5)*4,.35,12]],R()<.4?'tend':'meat',{ink:.5,id:R()*50})}}
  for(let k=0;k<4;k++)B.tube(line(R,X0+R()*90,X1-60-R()*120,c,(R()-.5)*w*1.4,.5+R()*.8,24,{w:3,pinch:.2}),'tend',{ink:.4,id:R()*50,step:2});
  if(i%2)P.fat(B,R,X0+60+R()*200,c-w*.5,16,4,14,20);
  for(let k=0;k<5;k++)P.splash(B,R,X0+20+R()*(X1-130),c+(R()-.5)*w*.6,(R()-.5)*.2,.12,20+R()*30,2,3)});
 B.film(2.4,3);
 // кишка: рваный конец, стенка вывернута
 A.gut.forEach(([y,h],i)=>{const c=y+h/2,r=h/2-13,p=line(R,X0,X1-26,c,0,r,12,{w:3.5,n:14,k:3,j:2});B.tube(p,'gut',{gut:1,id:R()*90});const e=p[p.length-1];P.torn(B,R,e[0],e[1],0,r,12)});
 // пучок жил: у основания веером, к концу собран и размочален
 A.sinew.forEach(([y,h],i)=>{const c=y+h/2,w=h/2-6,n=11+i*2;for(let k=0;k<n;k++){const v=(R()-.5)*2,e=X1-R()*R()*130,r=.7+R()*R()*1.9,q=line(R,X0,e,c,v*w,r,10+R()*7,{pinch:.55,w:1.2,k:3,r:t=>1-.45*t});
   if(e<X1-50){let a=0,x=q[9][0],yy=q[9][1];const tw=(R()<.5?-1:1)*(.55+R()*.4);for(let j=0;j<5;j++){a+=tw;x+=Math.cos(a)*3.4;yy+=Math.sin(a)*3.4;q.push([x,cl(yy,c-w,c+w),r*(.5-.07*j),17])}}
   B.tube(q,'tend',{ink:.6,id:R()*90,step:2})}
  P.anchor(B,R,X0+8,c,0,16,5,.8)});
 // сосуд: синюшный, с веточками
 A.vein.forEach(([y,h],i)=>{const c=y+h/2,q=line(R,X0,X1-6,c,0,2.5,10,{w:2,n:16,k:7,r:t=>1-.55*t});B.tube(q,'gut',{ink:.7,id:R()*90});for(let k=0;k<7;k++){const e=q[2+k*2],s=R()<.5?-1:1;B.tube([[e[0],e[1],1.1,9],[e[0]+9,e[1]+s*3.4,.8,9],[e[0]+17,e[1]+s*(h/2-4),.3,8]],'gut',{ink:.4,id:R()*50})}});
 // нить: одна-две, скрученные
 A.fiber.forEach(([y,h],i)=>{const c=y+h/2;for(let k=0;k<2;k++)B.tube(line(R,X0,X1,c,0,1.25-.25*k,10+k,{w:1,n:22,k:12+k*3}),i===1?'meat':'tend',{ink:.55,id:R()*90,step:2})});
 // узел сращения: волокна слева и справа вплетены друг в друга, сверху кровь
 A.knot.forEach(([x,y,w,h],i)=>{const cx=x+w/2,cy=y+h/2,n=7+i%2;for(let k=0;k<n;k++){const v=(k/(n-1)-.5)*2,s=k%2?1:-1,r=2.8+R()*1.7,l=w*.36*(1-.35*v*v);B.tube([[cx-s*l,cy+v*h*.3,r*.5,8],[cx-s*l*.4,cy+v*h*.27+(R()-.5)*4,r,15],[cx+s*l*.35,cy+v*h*.27+(R()-.5)*6,r,17+R()*3],[cx+s*l,cy+v*h*.32+(R()-.5)*5,r*.35,9]],R()<.22?'tend':'meat',{fib:2,ink:.7,id:R()*90})}
  B.blob(cx,cy,9);for(let k=0;k<5;k++)B.blob(cx+(R()-.5)*w*.4,cy+(R()-.5)*h*.5,3+R()*4)});
 B.film(3,4);
 // капли: тяжёлая с хвостом и круглые
 A.drop.forEach(([x,y,w,h],i)=>{const cx=x+w/2,cy=y+h/2;if(i<2){B.ray(cx-w*.32,cy,0,w*.5,1.4,4.6+i*1.6);B.blob(cx+w*.2,cy,8+i*3)}else{B.blob(cx,cy,12);for(let k=0;k<4;k++)B.blob(cx+(R()-.5)*16,cy+(R()-.5)*14,3+R()*2)}});
 B.film(4.2,5,0,{even:1});return B};
// Прозрачность — не край, а РАССТОЯНИЕ до него: 0.5 на кромке, снаружи сходит на
// нет за SKIRT единиц. Два волокна рядом складывают свои полы, и между ними
// вырастает перемычка — так они и сращиваются.
const SKIRT=5;
module.exports.save=function(B,file,size,q){const rgb=B.shade(),{w,h,sc,N}=B,on=new Float32Array(N);for(let k=0;k<N;k++)on[k]=B.z[k]>-50||B.T[k]>.12?1:0;
 const off=on.map(v=>1-v),dn=edt(on,.5,w,h),df=edt(off,.5,w,h),wet=[0x5a,0x0d,0x0e];
 // цвет за кромку — от ближайшего мяса, дальше в мокрое красное
 const C=[0,1,2].map(a=>{const f=new Float32Array(N);for(let k=0;k<N;k++)f[k]=on[k]?rgb[k*4+a]:0;return f}),out=Buffer.alloc(N*4),r=Math.round(2.2*sc),bw=B.blur(on,r),bc=C.map(f=>B.blur(f,r));
 for(let k=0;k<N;k++){const di=Math.sqrt(dn[k])/sc,d=Math.sqrt(df[k])/sc;for(let a=0;a<3;a++){const n=bw[k]>.004?bc[a][k]/bw[k]:wet[a];out[k*4+a]=on[k]?rgb[k*4+a]:Math.round(mix(n,wet[a],ss(0,2.5,d)*.75))}
  out[k*4+3]=Math.round(255*(on[k]?.5+.5*Math.min(1,di/1.1):.5*Math.max(0,1-d/SKIRT)))}
 const raw=file+'.raw';fs.writeFileSync(raw,out);const p=spawnSync('python3',['-c','import sys\nfrom PIL import Image\nn,w,h,o,s,q=sys.argv[1:]\nim=Image.frombytes("RGBA",(int(w),int(h)),open(n,"rb").read()).convert("RGBa").resize((round(390*float(s)),round(844*float(s))),Image.LANCZOS).convert("RGBA")\nim.save(o,quality=int(q),method=6,alpha_quality=95)',raw,w,h,file,size,q].map(String),{stdio:'inherit'});fs.unlinkSync(raw);if(p.status)process.exit(1)};
