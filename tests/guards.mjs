// Standing Cyborg, 64 seeds per room. Compare guard positions, hit frames
// and every random limit, result and resulting state with the DOS trace.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const name of ['../route','../kronox'])vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);
const frames=[];
for(const room of [27,32,47,60,66,69])for(let seed=280;seed<344;seed++){
  const g=new Game(1,null,188);
  g.enter(room,KX(6));g.run.seed=seed;
  const draw=g.nextRandom.bind(g),calls=[];
  g.nextRandom=n=>{
    const r=draw(n);calls.push([n,r,g.run.seed]);return r
  };
  for(let frame=0;frame<=260;frame++){
    g.p.hp=200;
    while(g.age<frame*.06-1e-8)g.update(1/120);
    if(frame>=14)frames.push([room,seed,frame,g.p.hp,g.foes[0]?.col,calls.splice(0)]);
    calls.length=0
  }
}
assert.equal(createHash('sha256').update(JSON.stringify(frames)).digest('hex'),
  '32a38e71947769c9c96c82a61cf44e993580616d85fae8e1aa8bce1cf43a422f');
console.log('Guards and airlock •',frames.length,'frames across 384 DOS encounters.');
