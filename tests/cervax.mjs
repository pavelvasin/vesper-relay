import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:(_,fallback)=>fallback,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X]=vm.runInContext('[Kronox,KX]',ctx);

// Each trial starts at the same entrance. Match both sets of active
// projectiles, health, transformations, positions, score and every draw.
const trials=[
  ['tap',98,[[0,"2"],[15,"shift nw"],[18,""]],
    '22993636cd1adaef52a32795f2a15c849d36794aa020585d50e21f98ddab8b1c'],
  ['held',145,[[0,"2"],[15,"shift nw"]],
    '939b49ed1cb0ca0a3423dfb6644018b8fb4d6baa714c4ac4747f174f7ea6c157'],
  ['late',87,[[0,"2"],[21,"shift nw"],[27,""]],
    'b7209875fb5c2a5da10bbe459f154d1afe1ca106d53fa89e051f0259da6d475b'],
  ['shift',153,[[0,"2"],[15,"shift nw"],[39,"3"],[63,"2"],[72,"shift nw"],[86,"3"],[94,"2"],[103,""]],
    '5f84dfac8905c5c6904b094bbd910498a815cfc72689247bba8abacb84d74d82'],
  ['exit',245,[[0,"2"],[15,"shift nw"],[39,"3"],[63,"2"],[72,"shift nw"],[86,"3"],[94,"2"],[103,"shift nw"],[122,""],[150,"1"],[164,"left"]],
    'abf36e9de89e4ffb1c349abb81e4f5f9f3f999db9bf80fdc187be239cba99d8a']
];
for(const [name,frames,keys,digest] of trials){
  const g=new Game(1,null,188),p=g.p;
  // Local replay from the 078 exit, at the original low energy level and RNG state.
  Object.assign(g.run,{gear:[1,2,3,5,6,7,8,21,41],floor:-1,score:4300,seed:42556});
  g.enter(79,X(8));p.hp=29;g.rolls.arriving=true;g.age=-.06;
  const tape=new Map(keys);
  const draws=[],samples=[],draw=g.nextRandom.bind(g);
  g.nextRandom=n=>{const v=draw(n);draws.push([n,v]);return v};
  let held=[];
  for(let n=0;n<frames;n++){
    if(tape.has(n)){
      const keys=tape.get(n).split(' ').filter(Boolean);
      for(const k of held)if(!keys.includes(k))g.key(k,false);
      for(const k of keys)if(!held.includes(k))g.key(k,true);
      held=keys
    }
    for(let i=0;i<10&&g.time<(n+1)*.06-1e-8;i++)g.update(1/120);
    const q=g.rolls,e=g.foes[0],off=!!(q.crossing||q.arriving&&q.frame<4);
    const bolts=g.shots.filter(b=>b.life>0&&(b.cervax||b.bio)).map(b=>[b.x/X(1),Math.round((436-b.y)/2.2)]).sort(([x],[y])=>x-y);
    samples.push([g.room.id,off?null:p.x/X(1),off?null:Math.round((436-p.y)/2.2),p.form,p.hp,g.run.score,g.run.seed,
      draws.splice(0),!off&&!(p.morph>0&&q.frame>=q.shift?.at),e&&n>4?[e.col,e.z,e.hp]:null,bolts])
  }
  assert.equal(createHash('sha256').update(JSON.stringify(samples)).digest('hex'),digest,'079 '+name);
  if(name==='exit')assert.equal(g.room.id,80)
}
console.log('Cervax and Z7 matched across',trials.reduce((sum,t)=>sum+t[1],0),'DOS frames');
