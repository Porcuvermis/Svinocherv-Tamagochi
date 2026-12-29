// ================= РАМКА ГНЕВА: ТО, ЧТО ОСТАЛОСЬ НА КРАЯХ =================
// Рамка держится за край: плотное заходит на сцену не дальше ~12 единиц, капли —
// до reach. В первой версии брызги доставали до середины экрана, а кишка
// свисала на сотню единиц — игрок: «слишком много места занимает».
const {Bake,rnd,vn,fbm,cl,ss,mix,W,H,I,X,around,PER,hole,wander,P,ridge}=require('./parts.js');
module.exports=function(sc,seed=8){const B=new Bake(sc),R=rnd(seed),toC=P.toC;B.reach={side:15,top:22};
 // первые брызги — под мясом, прямо на сцену
 for(let i=0;i<26;i++){const p=around(R()*PER,4);P.splash(B,R,p[0],p[1],toC(p)+(R()-.5)*.7,.5,8+R()*12,6,2.8)}
 P.splash(B,R,I.x1+6,150,2.9,.9,30,16,3);P.splash(B,R,I.x0-6,640,-.3,.9,30,16,3);P.splash(B,R,I.x1+6,560,3.3,.8,28,12,3);P.splash(B,R,210,I.y0-4,1.6,1,30,16,3);
 B.film(3.2,3.2);
 // тело рамки: запёкшаяся кровь
 const ed=(x,y)=>{const a=Math.atan2(y-422,(x-195)*1.6),c=Math.cos(a),s=Math.sin(a);return hole(x,y)+6+((vn(c*11+20,s*11+20)-.5)*7+(vn(c*34+60,s*34+60)-.5)*5)};
 B.solid([0,0,W,H],ed,'clot',{b:0,h:4,e:7,ink:0,f:(x,y,d,z)=>[z+(fbm(x*.06,y*.06)-.5)*5]});
 // мышцы: снаружи вглубь, черепицей
 for(let ring=0;ring<4;ring++)for(let s=0;s<PER;s+=(ring===3?9:10.5)+R()*6){const d=78-ring*21+R()*9,p=around(s,d);if(p[0]<-26||p[0]>W+26||p[1]<-26||p[1]>H+26)continue;P.muscle(B,R,p[0],p[1],toC(p)+(R()-.5)*.55,(ring===3?13:28)+R()*(ring===3?9:15),(ring===3?3.4:5.2)+R()*3.6,3+ring*2+R()*3)}
 [[232,18,30,14],[372,300,14,26],[12,250,12,22],[215,H-16,34,12],[8,590,12,18],[384,610,12,24]].forEach(f=>P.fat(B,R,f[0],f[1],f[2],f[3],26,12));
 for(let i=0;i<40;i++){const p=around(R()*PER,14+R()*30);P.splash(B,R,p[0],p[1],toC(p)+Math.PI+(R()-.5)*.6,.35,40+R()*30,5,4.5)}B.film(2.6,3);
 // рёбра
 [[132,1],[214,1],[292,1],[388,1],[470,1],[566,1],[222,-1],[306,-1],[378,-1],[474,-1],[552,-1],[640,-1]].forEach(([y,m],i)=>{const X0=m>0?-14:W+14,l=25+R()*11,dr=12+R()*9,r=5.6+R()*1.6;R.s=(R()-.5)*1.2;P.bone(B,R,[[X0,y-dr,r*1.15],[X0+m*l*.4,y-dr*.7,r*1.1],[X0+m*l*.75,y-dr*.1,r],[X0+m*l,y+dr*.45,r*.86]],22+R()*4);
  const ax=X0+m*(20+R()*6),ay=y-dr*.6;for(let k=0;k<4;k++)P.muscle(B,R,m>0?-6:W+6,ay+(k-1.5)*5,(m>0?0:Math.PI)+(R()-.5)*.9,20+R()*10,2+R()*1.6,27+R()*4)});
 // кишки
 const pile=(cx,cy,rx,ry,g)=>(x,y)=>Math.min(hole(x,y)+g,x+18,W+18-x,y+18,H+18-y,(1-Math.hypot((x-cx)/rx,(y-cy)/ry))*120)*.35;
 const gut=(x,y,a,len,r,z,ok,o={})=>{const p=wander(o.s?rnd(o.s):R,x,y,a,len,r,z,ok,o);B.tube(p,'gut',{gut:1,id:R()*60});const n=p.length,q=p[n-1],w=p[n-2],e=[q[0],q[1],Math.atan2(q[1]-w[1],q[0]-w[0]),q[2],q[3]];if(o.torn)P.torn(B,R,...e);return e};
 const bl=pile(60,H-14,180,96,-5),br=pile(W-60,H-14,180,96,-5),tp=pile(110,4,170,80,-5),U={up:.1,turn:.55},T={up:.12,turn:.5,torn:1};
 gut(-14,H-60,.2,560,12,36,bl,U);gut(W+14,H-46,3,560,12.5,36,pile(W-60,H-8,180,80,-15),U);const g1=gut(W-50,H+14,-1.6,480,13,112,br,{...T,s:45});
 gut(176,-14,1.2,330,11.5,36,pile(262,4,110,80,-5),{...U,s:31});
 // свисающая, оторванная — главная
 const g2p=[[-12,44,12,90],[12,60,12.2,92],[40,52,12.4,94],[62,30,12.2,98],[90,13,12.2,102],[122,16,12,104],[141,36,11.4,106],[147,58,10.4,107]];B.tube(g2p,'gut',{gut:1,id:33});P.torn(B,R,148,62,1.45,10.2,107);
 // жилы внатяг
 const S=(a,b,n,w,z,o)=>{P.sinew(B,R,a,b,n,w,z,o);const q=Math.atan2(b[1]-a[1],b[0]-a[0]);P.anchor(B,R,a[0],a[1],q,z+6,6,w/11);P.anchor(B,R,b[0],b[1],q+Math.PI,z+6,6,w/11)};
 S([-4,140],[62,40],13,9,124,{cut:.22});S([W+4,706],[312,H-30],14,10,126,{cut:.25});S([W-1,300],[W-26,196],8,6,60,{cut:.3});S([1,452],[26,548],8,6,60,{cut:.3});S([196,20],[284,44],10,9,64,{cut:.3,sag:4});
 P.hand(B,R,118,H-37,-.03,.98,150);
 // кровь поверх всего
 P.splash(B,R,30,H-74,-.6,.7,70,18,5);P.splash(B,R,W-24,H-110,2.6,.7,64,18,5);P.splash(B,R,238,30,.4,1.2,70,20,4.4);P.splash(B,R,66,H-50,3,.9,40,14,4.2);P.splash(B,R,60,30,.8,1.3,60,16,4);
 for(let i=0;i<8;i++){const y=160+R()*480,m=R()<.5;P.splash(B,R,m?6:W-6,y,m?0:Math.PI,1.1,26+R()*18,9,3)}
 [[214,34,26,12],[250,50,20,10],[186,56,16,8],[330,H-40,24,11],[20,H-96,14,16],[W-14,430,12,26],[10,372,10,24]].forEach(([x,y,a,b])=>{for(let i=0;i<16;i++){const q=R()*6.28,d=Math.sqrt(R());B.blob(x+Math.cos(q)*a*d,y+Math.sin(q)*b*d,9+R()*7,.8)}for(let i=0;i<4;i++)B.ray(x+(R()-.5)*a*1.6,y,Math.PI/2+(R()-.5)*.2,b+8+R()*26,4.4,2.6)});B.film(3.4,4);
 for(let i=0;i<13;i++){const x=40+R()*260;P.leak(B,R,x,I.y0-14+R()*8,10+R()*20,3,0)}
 B.film(2.4,2.8);
 P.leak(B,R,148,66,20,4.2);P.leak(B,R,143,65,13,2.8);P.leak(B,R,154,65,10,2.4);P.leak(B,R,g1[0],g1[1]+4,26,4);B.film(2.6,3,1);
 P.leak(B,R,151,68,18,2.2,0);P.leak(B,R,145,69,11,1.8,0);B.film(2.2,2.4);
 // крестик: два обломка, стянутых жилой
 {const a=16.5;B.solid([X.x-32,X.y-32,X.x+32,X.y+32],(x,y)=>{const t=Math.atan2(y-X.y,x-X.x);return 27+9*(vn(Math.cos(t)*2.4+7,Math.sin(t)*2.4+7)-.5)-Math.hypot(x-X.x,y-X.y)},'clot',{b:150,h:5,e:7,ink:0});R.s=.6;
  P.bone(B,R,[[X.x+a,X.y-a,6.6],[X.x+3,X.y-1,5.2],[X.x-a,X.y+a,6.6]],160,{both:1,mk:.45});R.s=-.6;P.bone(B,R,[[X.x-a,X.y-a+1,6.6],[X.x-1,X.y+2,5.2],[X.x+a,X.y+a,6.6]],167,{both:1,mk:.45});
  P.sinew(B,R,[X.x-8,X.y+6],[X.x+9,X.y-5],5,3,174,{cut:0,r:.9});for(let i=0;i<4;i++)B.blob(X.x-22+R()*44,X.y+22+R()*7,3+R()*3);B.film(1.6,2)}
 return B};
