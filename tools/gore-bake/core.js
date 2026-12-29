// ================= ПЕРЕХОД ГНЕВА: ЭКРАН ЗАТЯНУТ МЯСОМ =================
// Экран затянуло: мясо сошлось к середине. Лежит ПОД рамкой, крестика и дыры нет
const {Bake,rnd,vn,fbm,W,H,wander,P}=require('./parts.js');
module.exports=function(sc,seed=14){const B=new Bake(sc),R=rnd(seed),cx=195,cy=422;
 B.solid([0,0,W,H],()=>50,'clot',{b:0,h:4,e:7,ink:0,f:(x,y,d,z)=>[z+(fbm(x*.06,y*.06)-.5)*5]});
 for(let q=520,k=0;q>24;q-=24,k++){const n=Math.max(7,Math.round(q*6.28/19));for(let i=0;i<n;i++){const a=(i+R())/n*6.283,r=q+R()*12,x=cx+Math.cos(a)*r*.8,y=cy+Math.sin(a)*r;if(x<-40||x>W+40||y<-40||y>H+40)continue;P.muscle(B,R,x,y,Math.atan2(cy-y,cx-x)+(R()-.5)*.4,40+R()*30,5.4+R()*5.6,3+k*.7+R()*3)}}
 for(let i=0;i<70;i++){const a=R()*6.28,r=60+R()*380;P.splash(B,R,cx+Math.cos(a)*r*.8,cy+Math.sin(a)*r,a+(R()-.5)*.5,.4,40+R()*50,5,5)}B.film(2.8,3);
 const gt=p=>{B.tube(p,'gut',{gut:1,id:R()*90});const n=p.length;[[0,1],[n-1,n-2]].forEach(([i,j])=>P.torn(B,R,p[i][0],p[i][1],Math.atan2(p[i][1]-p[j][1],p[i][0]-p[j][0]),p[i][2],p[i][3]))};
 const reg=(x0,y0,rx,ry)=>(x,y)=>Math.min(x+24,W+24-x,y+24,H+24-y,(1-Math.hypot((x-x0)/rx,(y-y0)/ry))*130,(Math.hypot(x-cx,y-cy)-62))*.35;
 [[70,190,150,130],[330,250,120,150],[60,610,130,150],[320,640,140,130],[200,110,170,90],[200,740,180,90]].forEach(([x,y,a,b],i)=>gt(wander(R,x+(i%2?70:-70),y,R()*6,620,13,30+i*3,reg(x,y,a,b),{up:.09,turn:.55})));
 [[40,300],[350,560],[300,90],[90,770]].forEach(([x,y],i)=>gt(wander(R,x,y,R()*6,420,14.5,110+i*3,reg(x,y,150,150),{up:.1,turn:.5})));
 [[-10,60],[W+10,120],[W+10,760],[-10,740],[30,-10],[W-20,H+10]].forEach(([x,y],i)=>{P.sinew(B,R,[x,y],[cx+(x-cx)*.06,cy+(y-cy)*.06],15,15,160+i*4,{cut:.15,r:1.25});P.anchor(B,R,x,y,Math.atan2(cy-y,cx-x),168+i*4,7,1.4)});
 for(let i=0;i<26;i++){const a=R()*6.28,r=30+R()*330;P.splash(B,R,cx+Math.cos(a)*r*.7,cy+Math.sin(a)*r,a,.6,50+R()*40,9,5)}B.film(2.6,3);
 return B};
