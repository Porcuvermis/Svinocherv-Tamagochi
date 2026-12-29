// ================= МЯСНОЙ ПЕКАРЬ: ЗАПУСК =================
// Печёт картинки рамки и перехода гнева. Из корня:
//   node tools/gore-bake/run.js <папка>            — всё сразу, параллельно
//   node tools/gore-bake/run.js <папка> rim 2      — одну, быстро и грубо
//   node tools/gore-bake/run.js <папка> skin-tear preview — разрыв кожи листом кадров
// Числа: точность счёта → точек на единицу холста в картинке. Нужен Pillow.
const JOBS={rim:[4,2,86],bed:[2.5,1.5,78],strands:[3,1.5,86],skin:[2,1.25,72],'skin-tear':0,'skin-grow':0},[,,out,one,sc]=process.argv;
if(!out){console.error('куда печь?');process.exit(1)}
if(/^skin-/.test(one))require('./skin-tear.js')(out,one,sc==='preview');
else if(one){const make=require('./'+one+'.js'),B=make(+sc||JOBS[one][0]),to=[require('path').join(out,one+'.webp'),JOBS[one][1],JOBS[one][2]];make.save?make.save(B,...to):B.save(...to)}
else Promise.all(Object.keys(JOBS).map(n=>new Promise(ok=>require('child_process').spawn(process.execPath,[__filename,out,n],{stdio:'inherit'}).on('exit',ok)))).then(c=>process.exit(c.some(Boolean)?1:0));
