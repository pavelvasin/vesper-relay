// The two moving charges in 065 are driven by one right-wall switch.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X,Z]=vm.runInContext('[Kronox,KX,KZ]',ctx);
function run(form=2,x=102){
  const g=new Game(1,null,188);
  g.p.form=form;g.p.dir=x>160?-1:1;g.enter(65,X(x));return g
}
const step=(g,n=1)=>{for(let i=0;i<n;i++)g.update(1/120)};
const tap=(g,k)=>{g.key(k,true);g.key(k,false)};
function hold(g,k,done){
  g.key(k,true);
  for(let i=0;i<1500&&!done();i++)step(g);
  g.key(k,false);assert(done(),'Failed to reach '+done)
}
const off=g=>g.crossfire.every(b=>b.stopped);
{
  const g=run(1);assert(g.hint().includes('048'));
  g.key('fork',true);step(g,110);g.key('fork',false);
  assert(!off(g));hold(g,'right',()=>g.p.hp===0);assert.equal(g.room.id,65)
}
{
  const g=run();tap(g,'scout');assert(!g.drone);
  g.run.gear.push(5);tap(g,'scout');
  for(const [x,z,yes] of [[293,43,true],[314,60,true],[292,51,false],[315,51,false],[304,42,false],[304,61,false]])
    assert.equal(g.scoutContact({x:X(x),y:Z(z)}),yes);
  hold(g,'right',()=>!g.drone);assert(!off(g));assert.equal(g.p.hp,100)
}
for(const z of [46,52,58])for(let phase=0;phase<6;phase++){
  const g=run();g.run.gear.push(5);step(g,Math.ceil(phase*7.2));
  tap(g,'scout');const d=g.drone;assert(d.task);
  hold(g,'up',()=>d.y<=Z(z));hold(g,'right',()=>d.returning);
  assert(off(g));tap(g,'scout');assert(g.drone);
  hold(g,'left',()=>d.x<X(44));
  hold(g,'down',()=>d.y>=Z(41));
  hold(g,'right',()=>!g.drone);hold(g,'right',()=>g.room.id===66);
  assert.equal(g.p.hp,100)
}
for(const form of [1,2,3]){
  const g=run(form,form===3?318:314);
  hold(g,'left',()=>off(g));hold(g,'left',()=>g.room.id===64);
  assert.equal(g.p.hp,100)
}
console.log('065 • wall switch, drone loss, 18 crossings and three return forms verified.');
