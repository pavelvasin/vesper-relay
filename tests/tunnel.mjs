// Eight local checks. Each starts at the recorded door, not at the beginning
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
 },
 // Two flights from X102, followed by launches from X166 and X38.
 // In the last two runs the cartridge stays on the floor until we walk into it.
 {first:74,start:17495,end:17660,x:6,dir:1,form:1,hp:53,score:4000,seed:45733,
  inputs:[[17495,"left"],[17519,"2"],[17537,"shift ne"],[17552,"nw"],[17574,"up"],[17591,"down"],[17617,"right"],[17644,""]],
  digest:"d3aa40c09f0332cd68ebfa42e53147b190eba4bcab4db54765a8280b2923e6be"},
 {first:74,start:17495,end:23641,x:6,dir:1,form:1,hp:53,score:4000,seed:45733,
  inputs:[[17495,"left"],[17519,"2"],[17537,"shift ne"],[17552,"nw"],[17574,"up"],[17591,""],[23592,"down"],[23600,"right"],[23624,""]],
  digest:"82c3992fb40402603a68be451f6c6a7fbaf9abd9768f3ade48361ac68ace1185"},
 {first:74,start:17495,end:17770,x:6,dir:1,form:1,hp:53,score:4000,seed:45733,
  inputs:[[17495,"left"],[17535,"2"],[17553,"shift ne"],[17568,"nw"],[17601,"up"],[17607,"down"],[17633,"right"],[17666,""],[17736,"right"]],
  digest:"ba6012956da3da00379898b4b510b70a93ab138148bd785826c0b9fada2ba042"},
 {first:74,start:17495,end:17654,x:6,dir:1,form:1,hp:53,score:4000,seed:45733,
  inputs:[[17495,"left"],[17503,"2"],[17521,"shift ne"],[17536,"nw"],[17549,"up"],[17575,"down"],[17601,"right"],[17619,""],[17639,"left"]],
  digest:"161dc1d3c3a6627a8d0eea2f4e8f07b92543f7eed1572700911a51b424a298ef"},
 // Leaving Z7 on the ground and returning from 073.
 {first:74,start:17673,end:17700,x:6,dir:1,form:2,hp:53,score:4000,seed:52516,reentry:true,
  inputs:[[17673,"left"]],
  digest:"3461bdfbcfcfca30e4fd54092bf28965ae11656179a19e7a01dc6781ef1b5dde"}
];
for(const a of trials){
  const g=new Game(1,null,188),p=g.p;
  while(g.time<.12-1e-8)g.update(1/120);
  g.run.gear=[1,2,3,5,8,21,41];
  if(a.first===74){g.run.gear.push(6);g.run.shieldStored=true}
  if(a.reentry)g.flag('z7Released');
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
    const tangible=!off&&!(!q.slowMorph&&p.morph>0&&q.frame>=q.shift?.at);
    const d=(id===65||id===74)&&g.drone&&q.launch!=null&&q.frame>=q.launch?g.drone:null;
    const row=[g.room.id,off?null:p.x/X(1),off?null:Math.round((436-p.y)/2.2),
      p.hp,g.run.score,g.run.seed,p.form,draws.splice(0),tangible,d?[d.x/X(1),Math.round((436-d.y)/2.2)]:null];
    if(a.first===74)row.push(q.z7?[q.z7.x/X(1),Math.round((436-q.z7.y)/2.2)]:null,g.has(7));
    samples.push(row)
  }
  if(a.first===74)assert(g.has(7)&&!g.drone);
  assert.equal(createHash('sha256').update(JSON.stringify(samples)).digest('hex'),a.digest,'segment '+a.start+'–'+a.end)
}
console.log('Doors, scout flights, docking and Z7 verified across 7373 frames.');
