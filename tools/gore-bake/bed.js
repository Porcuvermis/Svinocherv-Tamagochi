// ================= ПЕРЕХОД ГНЕВА: ПОДСТИЛКА =================
// Сплошное мясо во весь экран, волокна к середине. Лежит под волокнами
// перехода (strands.js) и закрывает щели между ними, поэтому кишок и жил на нём нет.
const {Bake,rnd,vn,fbm,W,H,P}=require('./parts.js');
module.exports=function(sc,seed=14){const B=new Bake(sc);B.even=true;const R=rnd(seed),cx=195,cy=422;
 B.solid([0,0,W,H],()=>50,'clot',{b:0,h:4,e:7,ink:0,f:(x,y,d,z)=>[z+(fbm(x*.06,y*.06)-.5)*5]});
 for(let q=520,k=0;q>24;q-=24,k++){const n=Math.max(7,Math.round(q*6.28/19));for(let i=0;i<n;i++){const a=(i+R())/n*6.283,r=q+R()*12,x=cx+Math.cos(a)*r*.8,y=cy+Math.sin(a)*r;if(x<-40||x>W+40||y<-40||y>H+40)continue;P.muscle(B,R,x,y,Math.atan2(cy-y,cx-x)+(R()-.5)*.4,40+R()*30,5.4+R()*5.6,3+k*.7+R()*3)}}
 for(let i=0;i<70;i++){const a=R()*6.28,r=60+R()*380;P.splash(B,R,cx+Math.cos(a)*r*.8,cy+Math.sin(a)*r,a+(R()-.5)*.5,.4,40+R()*50,5,5)}B.film(2.8,3);
 for(let i=0;i<26;i++){const a=R()*6.28,r=30+R()*330;P.splash(B,R,cx+Math.cos(a)*r*.7,cy+Math.sin(a)*r,a,.6,50+R()*40,9,5)}B.film(2.6,3);
 return B};
