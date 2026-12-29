import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';

// Local DOS runs, difficulty 1, Cyborg at x=6, room floor, no movement inputs.
// Restore HP before each step so deaths do not truncate the encounter.
// Digest rows in seed/frame order. Frames 4–350 or 4–600, positions from spawn on frame 6.
// Each row contains ordered [bound,result] pairs, enemy [x,z] pairs, damage
// taken in this step and the final RNG state. No game data required to run.
const reference = new Map([
  [39, 'f85a441bf4118154d996ad4f496a4ac5f84e880864d4d7d728bb5a519ab8a20c'],
  [42, 'c8ea277aa8783a0264d7717998e3a8862706ae6dcb8b7c804ab335d20f102c43'],
  [103,'d6bda61f65e56aca3f83bbaa5d54ed4045c9e9b7c9fe75ef3c65020661599182'],
  [109,'27707dc795799985dcc70be2c0dc4d789267ceef08a2ad69ab961983f20b7b1f']
]);
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])
  vm.runInContext(fs.readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);
for(const [id,expected] of reference){
  const rows=[];
  for(const [start,limit] of [[1,350],[3000,600]])for(let seed=start;seed<start+64;seed++){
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
    for(let frame=1;frame<=limit;frame++){
      game.p.hp=200;
      draws.length=0;
      while(tick*5<frame*36){game.update(1/120);tick++}
      if(frame<4)continue;
      const positions=frame>=6?game.foes.map(e=>[e.col,e.z]):[];
      rows.push([draws.slice(),positions,200-game.p.hp,game.run.seed]);
    }
  }
  assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),expected,'room '+id);
}
console.log('Matched 241,664 DOS frames in 512 stationary encounters, rooms 039/042/103/109');
