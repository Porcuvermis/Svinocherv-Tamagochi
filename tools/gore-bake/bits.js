// ================= ПЕРЕХОД ГНЕВА: ОШМЁТКИ ВЗРЫВА =================
// Ошмётки: лист 3×5, ячейка 130×168. 0–2 кишки, 3–5 мясо, 6 рука, 7–8 кость, 9 жила, 10–11 веер крови, 12–14 капли
const {Bake,rnd,vn,W,H,P}=require('./parts.js');
module.exports=function(sc){const B=new Bake(sc),R=rnd(31),at=i=>[65+(i%3)*130,84+Math.floor(i/3)*168];
 [[[-34,-46],[4,-42],[26,-14],[-6,8],[-24,34],[14,50]],[[-36,24],[-26,-22],[14,-32],[34,4],[8,34]],[[-12,-56],[14,-28],[-12,2],[14,30],[-4,56]]].forEach((p,i)=>{const[x,y]=at(i),q=p.map((a,k)=>[x+a[0],y+a[1],13,10+k*2.5]);B.tube(q,'gut',{gut:1,id:i*17+5});const n=q.length;P.torn(B,R,q[0][0],q[0][1],Math.atan2(q[0][1]-q[1][1],q[0][0]-q[1][0]),12.5,10);P.torn(B,R,q[n-1][0],q[n-1][1],Math.atan2(q[n-1][1]-q[n-2][1],q[n-1][0]-q[n-2][0]),12.5,q[n-1][3])});
 for(let i=3;i<6;i++){const[x,y]=at(i),a=R()*3;for(let k=0;k<26;k++){const s=(R()-.5)*30,d=R()<.5?1:-1;P.muscle(B,R,x-Math.sin(a)*s-d*Math.cos(a)*8,y+Math.cos(a)*s-d*Math.sin(a)*8,a+(d<0?Math.PI:0)+(R()-.5)*.8,26+R()*18,3.4+R()*3.6,6+R()*9)}P.fat(B,R,x+8,y-6,12,8,8,15);for(let k=0;k<3;k++)P.splash(B,R,x,y,R()*6,1,40,9,5)}
 {const[x,y]=at(6);P.hand(B,R,x-4,y,-.5,1,20)}
 [7,8].forEach((i,k)=>{const[x,y]=at(i);P.bone(B,R,k?[[x-30,y-26,6.4],[x,y-4,6],[x+22,y+30,6.6]]:[[x-34,y+22,7],[x-4,y-8,6.4],[x+34,y-20,6.6]],10,{both:1});P.anchor(B,R,x,y,k?.8:-.5,14,5,.8)});
 {const[x,y]=at(9);P.sinew(B,R,[x-44,y-40],[x+42,y+44],13,11,10,{cut:.4});P.anchor(B,R,x-40,y-36,.8,16,7,.9)}
 for(let i=12;i<15;i++){const[x,y]=at(i);if(i<14)B.ray(x-46,y,0,90,2.4+i%2,9+i%2*3);else B.blob(x,y,24);for(let k=0;k<8;k++)B.blob(x+(R()-.5)*80,y+(R()-.5)*26,2+R()*4)}
 B.film(4.6,5,0,{even:1});
 // веер — тонкой плёнкой: толстая темнела и читалась листом, а не брызгом
 [10,11].forEach(i=>{const[x,y]=at(i);P.splash(B,R,x-58,y,0,.62,108,46,3);P.splash(B,R,x-50,y,0,.3,96,14,3.6)});B.film(1.5,2.6,0,{even:1});return B};
