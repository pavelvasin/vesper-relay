import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';

// DOS samples with one stationary Cyborg, room floor, x=6, difficulty 1.
// Restore HP each frame. Digest rows in seed/frame order for frames 4..350:
// ordered draw pairs, main actor position, incoming damage and final RNG state.
const reference = new Map([
  [73,'cbf15c28ca2be6a7416b4b6c93ae6275b6890daeaba7033775aa70b4f40c590a'],
  [78,'d28cd7fa71b90ac06c5220bedf330e2f2b1293541d6ed3c4053432a06aebe21d'],
  [79,'9965e009fe4417394ad67ecc14c33d0cb59d2f053891dce30acaa13cae4ced12'],
  [89,'9965e009fe4417394ad67ecc14c33d0cb59d2f053891dce30acaa13cae4ced12'],
  [93,'447b9728fd51cba471070ff1cba6706a02ba22910d0070af959175dc2a871312'],
  [98,'447b9728fd51cba471070ff1cba6706a02ba22910d0070af959175dc2a871312'],
  [102,'447b9728fd51cba471070ff1cba6706a02ba22910d0070af959175dc2a871312'],
]);
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])
  vm.runInContext(fs.readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);
for(const [id,expected] of reference){
  const rows=[];
  const seeds=Array.from({length:32},(_,i)=>100+i);
  for(const seed of [...seeds,37189,5732,22908,18964,30940,33637]){
    const game=new Game(1,null,seed);
    game.enter(id,KX(6));
    game.run.seed=seed;
    const draws=[],draw=game.nextRandom.bind(game);
    game.nextRandom=limit=>{
      const value=draw(limit);
      draws.push([limit,value]);
      return value
    };
    let tick=0;
    for(let frame=1;frame<=350;frame++){
      game.p.hp=200;
      draws.length=0;
      while(tick*5<frame*36){game.update(1/120);tick++}
      if(frame<4)continue;
      const {col,z}=game.foes[0];
      rows.push([draws.slice(),[col,z],200-game.p.hp,game.run.seed]);
    }
  }
  assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),expected,'room '+id);
}
console.log('Matched 92,302 DOS frames in 266 stationary encounters with Zombie and Cervax');

// Moving Cyborg with Z41. Include the altitude of the furnace drop, every
// active Zombie position, the pilot, score, draws and both room handoffs.
for(const [room,x,hp,score,seed,last,keys,expected] of [
  [73,6,55,3950,32269,242,
    [[0,['left']],[12,['1']],[27,['shift','sw']],[164,['left']]],
    '8c8ae97d5ad837b1bea181d4c7267ee8d1e80bb2d8f2df4403c5f1ce5b80e69e'],
  [77,8,53,4100,4508,371,
    [[0,['left']],[149,['shift','sw']],[323,['left']]],
    '1973ef7d1874946d267729efa3d64f3f79f9b139f5e3fabe212d0d2fe05bce09']
]){
  const g=new Game(1,null,188),p=g.p;
  Object.assign(g.run,{floor:-1,gear:[1,8,2,3,21,41,5,6],score,seed});
  g.enter(room,KX(x));p.hp=hp;g.rolls.arriving=true;g.age=-.06;
  const calls=[],rows=[],draw=g.nextRandom.bind(g);
  g.nextRandom=limit=>{
    const v=draw(limit);calls.push([limit,v]);return v
  };
  const tape=new Map(keys);
  let held=[];
  for(let n=0;n<=last;n++){
    if(tape.has(n)){
      for(const key of held)g.key(key,false);
      held=tape.get(n);
      for(const key of held)g.key(key,true)
    }
    for(let t=0;g.time<(n+1)*.06-1e-8;t++){assert(t<10);g.update(1/120)}
    if(n<4)continue;
    const foe=g.foes[0],off=g.rolls.crossing||g.rolls.arriving&&g.rolls.frame<4;
    rows.push([n,g.room.id,off?null:p.x/KX(1),off?null:Math.round((436-p.y)/2.2),
      p.hp,g.run.score,g.run.seed,calls.splice(0),foe?.hp&&foe.type==='Zombie'?foe.col:null])
  }
  assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),expected,'moving encounter from '+room);
  console.log('Matched',rows.length,'DOS frames from',room,'to',g.room.id)
}
