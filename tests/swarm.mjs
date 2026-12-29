// Runtime-only checks. No DOS fixtures are required.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X,Z]=vm.runInContext('[Kronox,KX,KZ]',ctx);
function start(id,x,form=2){
  const g=new Game();g.p.form=form;g.enter(id,X(x));return g
}
function frame(g,n){
  while(g.age<n*.06-1e-8)g.update(.01)
}
for(let mask=0;mask<16;mask++){
  const g=start(9,108);
  g.targets.forEach((t,j)=>{if(!(mask&(1<<j)))t.hp=0});
  const i=31-Math.clz32(mask);
  if(i<0){frame(g,50);assert(!g.foes.length);continue}
  const birth=[13,11,9,6][i];
  frame(g,birth-1);assert(!g.foes.length);
  frame(g,birth);
  const e=g.foes[0];
  assert.equal(e.type,'Buzzy');
  assert.equal(e.x,X([7,112,199,295][i]));
  assert(Math.abs(e.y-Z([89,92,91,85][i]))<1e-6);
  frame(g,birth+7);assert(e.phased);
  frame(g,birth+8);assert(!e.phased)
}
{
  const g=start(9,198);
  frame(g,23);assert.equal(g.p.hp,100);
  frame(g,24);assert.equal(g.p.hp,97);
  frame(g,33);assert.equal(g.p.hp,97);
  frame(g,34);assert.equal(g.p.hp,94)
}
for(const id of [8,9])for(let roll=0;roll<140;roll++){
  const g=start(id,108),next=g.nextRandom.bind(g);
  let calls=0;
  g.nextRandom=n=>{if(n!==140)return next(n);calls++;return roll};
  const fire=id===8?59:50;
  frame(g,fire);
  const off=g.rolls?g.rolls.hero+11:fire+12;
  g.key('flame',true);g.key('flame',false);
  frame(g,off-1);assert.equal(g.foes.length,1);
  frame(g,off);assert(!g.foes.length);assert.equal(calls,1);
  assert.equal(g.run.score,0);
  const expiry=off+2*(5+roll);
  let birth=expiry;
  if(id===8){do birth++;while(birth%4!==2)}
  else if(!(birth%2))birth++;
  frame(g,birth-1);assert(!g.foes.length);
  frame(g,birth);
  assert.equal(g.foes[0].x,X(id===8?240:birth%4===3?112:199));
  assert.equal(calls,1)
}
// No queued respawn or pending flame can survive a change of room.
for(const when of ['active','flame','hidden']){
  const g=start(9,108),next=g.nextRandom.bind(g);
  let calls=0;
  g.nextRandom=n=>{if(n!==140)return next(n);calls++;return 24};
  frame(g,40);
  g.exit(1);assert.equal(g.room.id,9);frame(g,50);
  if(when!=='active'){g.key('flame',true);g.key('flame',false)}
  if(when==='hidden'){
    frame(g,70);assert(!g.foes.length);
    g.key('flame',true);g.key('flame',false);frame(g,87);assert.equal(calls,1)
  }
  // Remaining nests, not the swarm, keep the next room locked.
  for(const t of g.targets){t.hp=0;g.run.targets[t.key]=0}
  g.run.cleared.push(9);
  if(when!=='hidden')assert.equal(g.foes.length,1);
  g.exit(1);assert.equal(g.room.id,10);
  frame(g,110);assert(!g.foes.length);
  g.exit(-1);assert.equal(g.room.id,9);
  frame(g,110);assert(!g.foes.length);
  assert.equal(calls,when==='hidden'?1:0)
}
console.log('Buzzy: 16 nest combinations, contact intervals and all 140 delays in both rooms passed');
