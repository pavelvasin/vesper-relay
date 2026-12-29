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
