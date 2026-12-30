import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:(_,fallback)=>fallback,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X]=vm.runInContext('[Kronox,KX]',ctx);
const g=new Game(1,null,188);
const wait=()=>{for(let n=0;n<100;n++)g.update(1/120)};
const tap=key=>{g.key(key,true);g.key(key,false)};
for(const [id,hp] of [[47,40],[69,45]]){
  g.enter(id,X(24));
  assert.equal(g.foes[0].hp,hp);assert.equal(g.foes[0].max,hp)
}
g.flag('stomach');
for(const key of ['cancel','shift','use']){
 g.enter(70,X(159));tap('use');assert(g.menu);
 if(key==='cancel')assert(g.cancel());
 else if(key==='shift'){
  g.key('shift',true);g.key('se',true);
  wait();assert(g.menu);assert(!g.done('underworld'));
  g.key('shift',false);g.key('se',false);
 }else tap('use');
 assert(!g.menu);wait();assert(!g.menu,key+' reopened');
 assert.equal(g.p.x,X(159));assert.equal(g.done('underworld'),key!=='cancel');
 g.key('left',true);wait();g.key('left',false);assert.notEqual(g.p.x,X(159))
}

// From the console door through the first two furnaces. Z41 inverts
// horizontal movement. Only game commands enter the modern terminal.
{
  const g=new Game(1,null,188),p=g.p;
  Object.assign(g.run,{gear:[1,8,2,3,21,41,5,6],seed:5421,score:3950,floor:0,cleared:[69],done:['stomach']});
  g.enter(70,X(6));Object.assign(p,{hp:59,form:1,dir:1});
  g.age=-.06;g.rolls.arriving=true;
  const controls=new Map([
    [0,['left']],[41,[]],[51,['shift','se']],[55,[]],[61,['use']],[87,[]],
    [112,['shift']],[117,[]],[147,['right']],[386,[]],[397,['down']],[403,[]],
    [425,['left']],[469,['shift','up']],[476,['left']]
  ]);
  const samples=[],draws=[],next=g.nextRandom.bind(g);
  g.nextRandom=n=>{const v=next(n);draws.push([n,v]);return v};
  let held=[];
  for(let i=0;i<514;i++){
    const keys=controls.get(i);
    if(keys){
      for(const k of held)if(!keys.includes(k))g.key(k,false);
      for(const k of keys)if(!held.includes(k))g.key(k,true);
      held=keys
    }
    for(let j=0;j<10&&g.time<(i+1)*.06-1e-8;j++)g.update(1/120);
    const q=g.rolls,off=q.crossing||q.arriving&&q.frame<4;
    samples.push([g.room.id,off?null:p.x/X(1),off?null:Math.round((436-p.y)/2.2),
      p.form,p.hp,g.run.score,g.run.seed,draws.splice(0)]);
    if(i===61)assert(g.done('underworld')&&g.menu);
    if(i===117)assert(!g.menu);
    if(i===482)assert.equal(p.hp,59);
    if(i===483)assert.equal(p.hp,55)
  }
  assert.equal(g.run.floor,-1);
  assert.equal(g.room.id,73);
  assert.equal(createHash('sha256').update(JSON.stringify(samples)).digest('hex'),
    'eb86534f8ae6c7f556a3e1eb58ffd4ff806c872bb5d0e29200c6ffaea73b6477')
}
