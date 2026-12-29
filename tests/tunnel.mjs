// Three local checks. Each starts at the recorded door, not at the beginning
// of the expedition. Directions are raw inputs, before Z41 is applied.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:(_,fallback)=>fallback,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X]=vm.runInContext('[Kronox,KX]',ctx);
const trials=[
 {
  "first": 64,
  "start": 12755,
  "end": 13093,
  "x": 30,
  "dir": 1,
  "form": 1,
  "hp": 100,
  "score": 2460,
  "seed": 30052,
  "inputs": [
   [
    12755,
    "left"
   ],
   [
    12859,
    "2"
   ],
   [
    12875,
    "shift ne"
   ],
   [
    12883,
    ""
   ],
   [
    12903,
    "up"
   ],
   [
    12905,
    "right"
   ],
   [
    12951,
    "left"
   ],
   [
    13003,
    "down"
   ],
   [
    13005,
    "right"
   ],
   [
    13017,
    ""
   ],
   [
    13037,
    "left"
   ]
  ],
  "digest": "d3f5495f39835990c0909e3f3ab8749d143dfd81f036599dd2486f146a9c5556"
 },
 {
  "first": 65,
  "start": 14339,
  "end": 14515,
  "x": 314,
  "dir": -1,
  "form": 1,
  "hp": 85,
  "score": 2660,
  "seed": 45157,
  "inputs": [
   [
    14339,
    "right"
   ]
  ],
  "digest": "219edf19f5229d01136332c9d8c2561b62e00536260c2fdc4b9c5ecd26ab2dd5"
 },
 {
  "first": 68,
  "start": 16445,
  "end": 16524,
  "x": 30,
  "dir": 1,
  "form": 1,
  "hp": 69,
  "score": 3850,
  "seed": 4820,
  "inputs": [
   [
    16445,
    "left"
   ]
  ],
  "digest": "5cb6c7f77e5eaf12db412ce4e79ce39bdf31432f8c5327c8c8b932eb08ba0c77"
 }
];
for(const a of trials){
  const g=new Game(1,null,188),p=g.p;
  while(g.time<.12-1e-8)g.update(1/120);
  g.run.gear=[1,2,3,5,8,21,41];
  g.enter(a.first,X(a.x));
  Object.assign(p,{form:a.form,dir:a.dir,hp:a.hp});
  Object.assign(g.run,{score:a.score,seed:a.seed});
  g.time=Math.ceil((a.start-1)*7.2-1e-9)/120;
  g.age=g.time-a.start*.06;g.rolls.arriving=true;
  const next=g.nextRandom.bind(g),draws=[],tape=new Map(a.inputs),samples=[];
  g.nextRandom=n=>{const v=next(n);draws.push([n,v]);return v};
  let held=[];
  for(let j=a.start;j<=a.end;j++){
    if(tape.has(j)){
      const keys=tape.get(j).split(' ').filter(Boolean);
      for(const k of held)if(!keys.includes(k))g.key(k,false);
      for(const k of keys)if(!held.includes(k))g.key(k,true);
      held=keys
    }
    const id=g.room.id;
    for(let i=0;i<10&&g.time<j*.06-1e-8;i++)g.update(1/120);
    const q=g.rolls,off=!!(q.crossing||q.arriving&&q.frame<4);
    const tangible=!off&&!(p.morph>0&&q.frame>=q.shift?.at);
    const d=id===65&&g.drone&&q.launch!=null&&q.frame>=q.launch?g.drone:null;
    samples.push([g.room.id,off?null:p.x/X(1),off?null:Math.round((436-p.y)/2.2),
      p.hp,g.run.score,g.run.seed,p.form,draws.splice(0),tangible,d?[d.x/X(1),Math.round((436-d.y)/2.2)]:null])
  }
  assert.equal(createHash('sha256').update(JSON.stringify(samples)).digest('hex'),a.digest,'segment '+a.start)
}
console.log('Door, scout flight and return verified across 596 frames.');
