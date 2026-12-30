import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:(_,fallback)=>fallback,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X]=vm.runInContext('[Kronox,KX]',ctx);

const keys=[[0,'2'],[13,'shift nw'],[32,'left'],[60,'shift nw'],[78,'shift sw'],[98,'shift nw'],[113,'shift up'],[125,'shift nw'],[174,''],[188,'1'],[200,'left']];
const g=new Game(1,null,188),p=g.p;
// From the second manifold, alternate Z7, Globos and flame under fire.
Object.assign(g.run,{gear:[1,2,3,5,6,7,8,21,41],floor:-1,score:5600,seed:31924});
g.enter(89,X(3));p.hp=35;g.rolls.arriving=true;g.age=-.06;
const tape=new Map(keys);
const draws=[],samples=[],draw=g.nextRandom.bind(g);
g.nextRandom=n=>{const v=draw(n);draws.push([n,v]);return v};
let held=[];
for(let n=0;n<269;n++){
  if(tape.has(n)){
    const keys=tape.get(n).split(' ').filter(Boolean);
    for(const k of held)if(!keys.includes(k))g.key(k,false);
    for(const k of keys)if(!held.includes(k))g.key(k,true);
    held=keys
  }
  for(let i=0;i<10&&g.time<(n+1)*.06-1e-8;i++)g.update(1/120);
  const q=g.rolls,e=g.foes[0],off=!!(q.crossing||q.arriving&&q.frame<4);

  samples.push([g.room.id,off?null:p.x/X(1),off?null:Math.round((436-p.y)/2.2),p.form,p.hp,g.run.score,g.run.seed,
    draws.splice(0),e&&n>4?[e.col,e.z,e.hp]:null,p.dir,
    g.shots.filter(b=>b.life>0&&(b.cervax||b.bio)).map(b=>[b.x/X(1),Math.round((436-b.y)/2.2)]).sort((a,b)=>a[0]-b[0])])
}
assert.equal(createHash('sha256').update(JSON.stringify(samples)).digest('hex'),
  'd5b2cabe214ec693ac7e6c7eb0f90d2ac985c74cfc426d0ba7e6edfa1b217d36');
assert.equal(g.room.id,90);
console.log('Pressure guard, Globos and Z7 matched across 269 DOS frames');
