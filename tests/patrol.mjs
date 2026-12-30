import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const name of ['../route','../kronox'])vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX,KZ]=vm.runInContext('[Kronox,KX,KZ]',ctx);
const load=(id=71,form=2)=>{
  const g=new Game(1,null,188);g.run.gear=[5,6,35];g.p.form=form;g.enter(id,375);g.edgeWait=0;return g
};
const tap=(g,key)=>{g.key(key,true);g.key(key,false)};
const run=(g,n,dt=1/120)=>{while(n-->0)g.update(dt)};
const byFrame=(g,n)=>{const e=g.foes[0];e.clock=.06*n+.00001;g.bossStep(e)};
{
 const g=load(),e=g.foes[0],rolls=[0,1,2,2,1,0,0,1],xs=[],shots=[];
 g.patrolRandom=()=>rolls.shift()??0;
 for(let i=0;i<=100;i++){
   let x=e.x,k=g.shots.length;byFrame(g,i);
   if(e.x!==x)xs.push([i,e.x/KX(1)]);
   if(g.shots.length>k)shots.push(i)
 }
 assert.deepEqual(shots,[22,28,34,88,94]);
 assert.deepEqual(xs,[[4,73],[7,94],[10,98],[13,114],[46,127],[49,148],[52,152],[55,168],[58,152],[61,148],[64,127],[67,114],[70,98],[73,94],[76,73],[79,60]]);
 const b=g.shots[0];assert.deepEqual([b.x,b.y,b.vx,b.vy,b.hit],[KX(164),KZ(67),KX(22)/.06,4.4/.06,103]);
}
for(let x of [149,150,177,178]){
 const g=load(),e=g.foes[0];g.pit=true;e.x=KX(x);e.next=64;let heights=[];
 for(let i=0;i<=19;i++){byFrame(g,i);if(i>=9&&i%2===1)heights.push(Math.round((436-e.y-64)/2.2))}
 assert.equal(g.done('stomach'),x===150||x===177);
 if(g.done('stomach'))assert.deepEqual(heights.slice(0,5),[5,-15,-43,-79,-123])
}
for(let i=0;i<=4;i++){
 const g=load(29);g.run.patrolLevel=g.run.floor=i;g.exit(1);assert(g.intercept);assert.equal(g.p.x,KX(30));
 assert.equal(g.foes[0].x,KX(330));tap(g,'shield');run(g,6000);assert.equal(g.p.hp,100);assert(g.p.guard);
 tap(g,'scout');assert(g.drone);run(g,600);assert(g.p.guard);tap(g,'scout');
 g.key('left',true);run(g,1);assert(!g.p.guard);run(g,1200);assert.equal(g.p.hp,0)
}
for(const form of [1,2,3]){
 const g=load(29,form),p=g.p;g.run.seed=188;g.key('right',true);
 const z=p.y;run(g,4,.06);const x=p.x;
 run(g,3,.06);assert.equal(p.y,z-(form===1?13.2:0));run(g,3,.06);assert.equal(p.y,z);
 assert.equal(x===p.x,form===1);run(g,2,.06);assert(p.x>x)
}
for(let shield of [false,true]){
 const g=load();if(shield){tap(g,'shield');run(g,48)}tap(g,'scout');assert(g.drone);
 run(g,2400);assert.equal(g.p.hp,shield?100:0)
}
for(const action of ['attack','3','right']){
 const g=load();tap(g,'shield');run(g,600);assert(g.p.guard);g.key(action,true);run(g,2);assert(!g.p.guard)
}
let longest=0;
for(let i=0;i<100;i++){
 const g=load();g.run.seed=i;g.pit=true;
 let j=0;while(j<2000&&!g.done('stomach'))byFrame(g,j++);
 longest=Math.max(longest,j);assert(g.done('stomach'));
}
console.log('pol checks passed, max frames to pit',longest)
for(let i=0;i<12;i++){
 const g=load();g.run.seed=123*i;
 tap(g,'shield');run(g,30);tap(g,'scout');
 const d=g.drone;assert(d);
 const press=(key,pred)=>{g.key(key,true);let n=0;while(!pred()&&n++<600)run(g,1);g.key(key,false);assert(pred())};
 g.key('left',true);press('up',()=>d.y<=d.target[1]);press('left',()=>d.returning);
 assert(g.pit);press('down',()=>d.y>=d.target[1]);press('right',()=>d.x>=d.target[0]);press('left',()=>!g.drone);assert(g.p.guard);
 run(g,9000);assert(g.done('stomach'));assert.equal(g.p.hp,100);
 g.exit(1);assert.equal(g.room.id,29)
}
console.log('12 shielded scout missions completed with keyboard controls');

// At point blank the first step is safe. From column 222 the next
// projectile covers Cyborg centres 283..304 on its second step.
for(const [x,hit] of [[282,0],[283,52],[304,52],[305,53]]){
  const g=load(71,1);g.run.seed=46877;
  for(let frame=1;frame<=55;frame++){
    if(frame===50)g.p.x=KX(x);
    g.p.hp=200;
    while(g.age<frame*.06-1e-8)g.update(1/120);
    assert.equal(g.p.hp,frame===hit?97:200,'POL4 '+x+' / '+frame)
  }
}
