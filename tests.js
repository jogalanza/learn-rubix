const assert=require('assert');const C=require('./engine.js');const {DEMOS,T,TD}=require('./demos.js');
let pass=0,fail=0;function t(name,fn){try{fn();pass++;console.log('PASS',name)}catch(e){fail++;console.log('FAIL',name,'-',e.message)}}
const orderOf=a=>{let s=C.solved(),n=0;do{C.apply(s,a);n++}while(C.displaced(s).length&&n<500);return n};
t('solved cube has 26 pieces (8 corners, 12 edges, 6 centers)',()=>{const s=C.solved();assert.equal(s.cubies.length,26);for(const [k,n] of [['corner',8],['edge',12],['center',6]])assert.equal(s.cubies.filter(c=>c.kind===k).length,n)});
for(const m of ['U','D','L','R','F','B','M','E','S','x','y','z'])t('four quarter turns of '+m+' = identity',()=>{assert.ok(C.sameState(C.apply(C.solved(),C.repeat(m,4)),C.solved()))});
t('move followed by its inverse = identity',()=>{for(const m of ["R","U'","F2","B","L'","D"]){assert.ok(C.sameState(C.apply(C.solved(),m+' '+C.invert(m)),C.solved()))}});
t('invert reverses order and flips turns',()=>{assert.equal(C.invert("R U F2 D'"),"D F2 U' R'")});
t('R moves front column up (white sticker of UFR goes to UBR)',()=>{const s=C.apply(C.solved(),'R');const c=s.cubies.find(c=>c.home.join()=='1,1,1');assert.equal(c.pos.join(),'1,1,-1')});
t('centers never change position under face turns',()=>{const s=C.apply(C.solved(),"R U F' D2 L B'");s.cubies.filter(c=>c.kind=='center').forEach(c=>assert.equal(c.pos.join(),c.home.join()))});
t('trigger R U R\' U\' has order 6 and moves 7 pieces',()=>{assert.equal(orderOf(T),6);assert.equal(C.displaced(C.apply(C.solved(),T)).length,7)});
t("R' D' R D has order 6",()=>assert.equal(orderOf(TD),6));
t('3-cycles have order 3 and move exactly 3 pieces',()=>{for(const a of ["U R U' L' U R' U' L","R U' R U R U R U' R' U' R2"]){assert.equal(orderOf(a),3);assert.equal(C.displaced(C.apply(C.solved(),a)).length,3)}});
t('mirror rule turns the right-edge recipe into the left one',()=>{const mir=a=>a.split(' ').map(m=>{const f=m[0],r=m.slice(1);const g=f=='R'?'L':f=='L'?'R':f;let nr=r==="'"?'':r===''?"'":r;return g+nr}).join(' ');assert.equal(mir("U R U' R' U' F' U F"),"U' L' U L U F U' F'".replace(/^/,''))});
t('corner loop: 1, 3 or 5 repeats finish the corner',()=>{for(const [k,rem] of [[5,1],[3,3],[1,5]]){const s=C.apply(C.solved(),C.repeat(TD,k));C.apply(s,C.repeat(TD,rem));assert.ok(C.sameState(s,C.solved()))}});
t('only the slot corner is out of place in the top layer during the loop',()=>{for(let k=1;k<6;k++){const s=C.apply(C.solved(),C.repeat(TD,k));C.displaced(s).map(i=>s.cubies[i]).filter(c=>c.home[1]==1).forEach(c=>assert.equal(c.home.join(),'1,1,1'))}});
for(const id of Object.keys(DEMOS)){const d=DEMOS[id];
  t('demo '+id+': setup builds, all beats parse and run',()=>{const st=C.makeStart(d.setup);d.beats.forEach(b=>{if(b.alg)C.apply(st.state,C.repeat(b.alg,b.repeat||1))});assert.ok(st.state)})}
for(const id of ['home','crossA','crossB','corner1','corner3','corner5','midR','midL','ycross','corners3','edges3','twist'])
  t('demo '+id+' ends exactly at the reference cube',()=>{const st=C.makeStart(DEMOS[id].setup);DEMOS[id].beats.forEach(b=>{if(b.alg)C.apply(st.state,C.repeat(b.alg,b.repeat||1))});assert.ok(C.sameState(st.state,st.ref))});
t('loop demo returns to start after 6 repeats',()=>{const s=C.apply(C.solved(),C.repeat(T,6));assert.ok(C.sameState(s,C.solved()))});
t('twist loop solves 300 random twisted-corner cubes',()=>{
  const cs=[[1,1,1],[-1,1,1],[-1,1,-1],[1,1,-1]],up=(s)=>s.cubies.find(c=>c.pos.join()=='1,1,1').st.find(x=>x.c=='Y').n.join()=='0,1,0';
  for(let n=0;n<300;n++){const ref=C.apply(C.solved(),'x2'),s=C.clone(ref);let tw=[0,0,0,0],sum=0;for(let i=0;i<3;i++){tw[i]=Math.floor(Math.random()*3);sum+=tw[i]}tw[3]=(3-sum%3)%3;cs.forEach((p,i)=>C.twist(s,p,tw[i]));
    for(let i=0;i<4;i++){let g=0;while(!up(s)&&g<4){C.apply(s,TD+' '+TD);g++}C.apply(s,'U')}
    let ok=false;for(let k=0;k<4;k++){if(C.sameState(s,ref)){ok=true;break}C.apply(s,'U')}assert.ok(ok,'trial '+n)}});
t('net maps all 54 stickers to distinct cells',()=>{const s=C.solved();const out=C.renderNet(s);assert.equal((out.match(/<rect/g)||[]).length,54)});
t('3D render culls hidden faces and draws stickers',()=>{const out=C.renderCube(C.solved(),{yaw:-0.62,pitch:0.5});assert.ok((out.match(/<polygon/g)||[]).length>=54+27)});

// ---- coach and PWA
const Coach=require('./coach.js'),fs=require('fs');
function rscr(n){const f='UDLRFB';let last='',a=[];for(let i=0;i<n;i++){let x;do{x=f[Math.floor(Math.random()*6)]}while(x===last);last=x;a.push(x+['',"'",'2'][Math.floor(Math.random()*3)])}return a.join(' ')}
t('coach solves 400 random scrambles (some with the cube turned) and its beats replay exactly',()=>{
  for(let i=0;i<400;i++){const s=C.solved();C.apply(s,rscr(i%6==0?2:25));if(i%3==0)C.apply(s,['x','y2',"z'",'x2 y'][i%4]);
    const plans=Coach.solveAll(s),last=plans.length?plans[plans.length-1].end:s;
    assert.ok(C.isSolvedAny(last)&&Coach.currentStage(last)===8,'scramble '+i);
    const sim=C.clone(s);plans.forEach(p=>p.beats.forEach(b=>{if(b.alg)C.apply(sim,b.alg)}));assert.ok(C.sameState(sim,last),'replay '+i)}});
t('coach reports 8 stages and a solved cube has none left',()=>{assert.equal(Coach.STAGES.length,8);assert.equal(Coach.planNext(C.solved()),null)});
t('every stage of one scramble is complete when its plan ends',()=>{const s=C.apply(C.solved(),rscr(25));let cur=s;for(let k=0;k<8;k++){const p=Coach.planNext(cur);if(!p)break;assert.ok(Coach.done(p.end,p.stage),'stage '+p.stage);cur=p.end}});
t('manifest is valid and its icons exist',()=>{const m=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));assert.equal(m.display,'standalone');assert.ok(m.icons.length>=3);m.icons.forEach(i=>assert.ok(fs.existsSync(i.src),i.src))});
t('service worker precaches only files that exist',()=>{const sw=fs.readFileSync('sw.js','utf8');const list=eval(sw.match(/const SHELL = (\[[\s\S]*?\]);/)[1]);list.forEach(f=>{if(f!=='./')assert.ok(fs.existsSync(f),f)})});
t('page links manifest, local stylesheet and coach script',()=>{const h=fs.readFileSync('index.html','utf8');for(const x of ['manifest.webmanifest','styles.css','coach.js','apple-touch-icon'])assert.ok(h.includes(x),x);assert.ok(!h.includes('cdn.tailwindcss.com'))});

console.log('\n'+pass+' passed, '+fail+' failed');process.exit(fail?1:0);
