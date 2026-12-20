const E=require('./engine.js'),C=require('./coach.js');
function scr(n){const f='UDLRFB';let last='',a=[];for(let i=0;i<n;i++){let x;do{x=f[Math.floor(Math.random()*6)]}while(x===last);last=x;a.push(x+['',"'",'2'][Math.floor(Math.random()*3)])}return a.join(' ')}
let ok=0,bad=0,maxMoves=0,tot=0;const t0=Date.now();const N=+process.argv[2]||200;
for(let i=0;i<N;i++){const s=E.solved();const sc=scr(i%5==0?3:25);E.apply(s,sc);if(i%3==0)E.apply(s,['x','y2',"z'",'x2 y'][i%4]);
  try{const plans=C.solveAll(s);const last=plans.length?plans[plans.length-1].end:s;
    if(!E.isSolvedAny(last)||C.currentStage(last)!==8)throw new Error('not solved');
    const sim=E.clone(s);plans.forEach(p=>p.beats.forEach(b=>{if(b.alg)E.apply(sim,b.alg)}));if(!E.sameState(sim,last))throw new Error('beats do not reproduce end');const mv=plans.reduce((n,p)=>n+p.beats.reduce((m,b)=>m+(b.alg?b.alg.split(' ').length:0),0),0);maxMoves=Math.max(maxMoves,mv);tot+=mv;ok++}
  catch(e){bad++;if(bad<4)console.log('FAIL',sc,e.message)}}
console.log({ok,bad,avgMoves:Math.round(tot/Math.max(ok,1)),maxMoves,ms:Date.now()-t0});
