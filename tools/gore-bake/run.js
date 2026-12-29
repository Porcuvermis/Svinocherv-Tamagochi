// ================= МЯСНОЙ ПЕКАРЬ: ЗАПУСК =================
// Печёт картинки рамки и перехода гнева. Из корня:
//   node tools/gore-bake/run.js <папка>            — всё сразу, параллельно
//   node tools/gore-bake/run.js <папка> rim 2      — одну, быстро и грубо
// Числа: точность счёта → точек на единицу холста в картинке. Нужен Pillow.
const JOBS={rim:[4,2,86],core:[3,1.5,80],bits:[3,1.5,86]},[,,out,one,sc]=process.argv;
if(!out){console.error('куда печь?');process.exit(1)}
if(one)require('./'+one+'.js')(+sc||JOBS[one][0]).save(require('path').join(out,one+'.webp'),JOBS[one][1],JOBS[one][2]);
else Promise.all(Object.keys(JOBS).map(n=>new Promise(ok=>require('child_process').spawn(process.execPath,[__filename,out,n],{stdio:'inherit'}).on('exit',ok)))).then(c=>process.exit(c.some(Boolean)?1:0));
