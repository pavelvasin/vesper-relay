import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';

// Difficulty 1. No movement after placing the Cyborg on each floor.
// Restore HP every frame to isolate the sentry. Digest the draw order,
// XYL coordinates, per-frame damage and RNG state over DOS frames 4..320.
const reference = new Map([
  [22,'5ed99962ecf01a48fb584db7bbd5ffc8070e4744302e57481fc3b38ca7d44352'],
  [23,'e62ee121e8a46570a47a519efc019cdd4ef0ab4283560a1aa011717f8155fc03'],
  [25,'c7c6a2f267a72a22774ffbf0d4a11508ef3f0eac03d0ec1341419806273c8327'],
]);
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])
  vm.runInContext(fs.readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);
for(const [id,expected] of reference){
  const rows=[];
  for(const [x,start,count] of [[6,100,32],[90,100,6],[160,100,6],[244,100,6],[122,450,18],[183,450,18],[228,450,18]]){
    const seeds=Array.from({length:count},(_,i)=>start+i);
    for(const seed of [...seeds,63221,62277,28324]){
      const game=new Game(1,null,seed);
      game.enter(id,KX(x));
      game.run.seed=seed;
      const draws=[],draw=game.nextRandom.bind(game);
      game.nextRandom=limit=>{
        const value=draw(limit);
        draws.push([limit,value]);
        return value
      };
      let tick=0;
      for(let frame=1;frame<=320;frame++){
        game.p.hp=200;
        draws.length=0;
        while(tick*5<frame*36){game.update(1/120);tick++}
        if(frame<4)continue;
        const {col,z}=game.foes[0];
        rows.push([draws.slice(),[col,z],200-game.p.hp,game.run.seed]);
      }
    }
  }
  assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),expected,'room '+id);
}
console.log('Matched 118,875 DOS frames in 375 sentry encounters, rooms 022/023/025');
