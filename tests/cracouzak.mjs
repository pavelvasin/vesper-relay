import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:(_,fallback)=>fallback,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X]=vm.runInContext('[Kronox,KX]',ctx);

// Independent entries into the same nest. The reference covers both actors,
// HP, facing, points and the seed after every poll, including coasts and misses.
const trials=[
  [[],'dd2e5abe7d6440e63a8317024edd693bab6aaf5a712926401e673319db2dc0ec'],
  [[[0,'shift nw']],'9690c38549ae8ef0cfef7a69cd6215411d606f1aaae94703b7fcb4c3b9f1cc32'],
  [[[0,'left'],[8,'shift nw']],'2aa60dd6cbddd9dda1930aa3dadf555ae9307cb8e01502f76c3c3084bdffbc71'],
  [[[0,'left'],[14,'shift nw']],'48f88e53f2fe8a6af62b4b57492a97407ed4a58149fa65325e327184e906e90a'],
  [[[0,'left'],[22,'shift nw']],'d312b53d2bc69655a32f4e1f7849653838fe106b5ee419327f479a943fc30a2a'],
  [[[0,'left'],[30,'shift nw']],'f730979213d478bff220778a91b9ab4dddfe8989da99942c0eac516f77990cb4'],
  [[[0,'left'],[40,'shift nw']],'1b840f7b80c8aa448ed972e5077016b4d2d1c2050f78b934c1be0efc48fdbadd'],
  [[[0,'left'],[46,'shift nw']],'741d01bda88c4f088bebec21e7231d0dde2dfd3fc46c05bc8ac0aa14a59a5cb8'],
  [[[0,'left'],[56,'shift nw']],'133375850caaa0a0469b0162a133d77e594358f43886ef5973eeeea886cd7199'],
  [[[0,'left'],[62,'shift nw']],'77dd56e20ab23525b6c1c5f8762f5177388d83b7fcaa26e0fa50902d19f2e888'],
  [[[0,'left'],[70,'shift nw']],'76202db25f30f374829aea26d29bab6bb725f5a07009c20ad5d15325301ac8ab'],
  [[[0,'left'],[23,'right'],[32,'shift ne'],[190,'left']],
    '467316aab7135fb3ef90dcfe5e933bd8a8c6cac8fea97d1636b7d44cea16683b']
];
for(const [keys,digest] of trials){
  const exit=keys.length===4;
  const g=new Game(1,null,188),p=g.p;
  Object.assign(g.run,{gear:[1,2,3,5,6,7,8,21,41],floor:-1,score:4900,seed:15837});
  g.enter(103,X(2));p.hp=47;g.rolls.arriving=true;g.age=-.06;
  const tape=new Map(keys);
  const draws=[],samples=[],draw=g.nextRandom.bind(g);
  g.nextRandom=n=>{const v=draw(n);draws.push([n,v]);return v};
  let held=[];
  for(let n=0;n<(exit?263:300);n++){
    if(tape.has(n)){
      const keys=tape.get(n).split(' ').filter(Boolean);
      for(const k of held)if(!keys.includes(k))g.key(k,false);
      for(const k of keys)if(!held.includes(k))g.key(k,true);
      held=keys
    }
    for(let i=0;i<10&&g.time<(n+1)*.06-1e-8;i++)g.update(1/120);
    const q=g.rolls,e=g.foes[0],off=!!(q.crossing||q.arriving&&q.frame<4);
    const x=off?null:p.x/X(1),z=off?null:Math.round((436-p.y)/2.2);
    const position=e&&n>=4?[e.col,e.z]:null;
    if(exit)samples.push([g.room.id,x,z,p.form,p.hp,g.run.score,g.run.seed,draws.splice(0),position,p.dir]);
    else samples.push([x,z,p.dir,p.hp,g.run.score,g.run.seed,position,position?e.hp:null])
  }
  assert.equal(createHash('sha256').update(JSON.stringify(samples)).digest('hex'),digest,JSON.stringify(keys));
  if(exit)assert.equal(g.room.id,104)
}
console.log('Cracouzak and Jupiter Alpha matched across 3563 DOS frames');
