// Additional DOS object coordinates for the skyport segment. The pilot is
// hidden in flight, so the pilot-only checksums cannot detect a wrong arc.
// Each checksum includes the relative frame number, column and elevation.
// Replay the original controls from the entrance to 054 to return pad B.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const ctx=vm.createContext({structuredClone,T:en=>en,read:(_,fallback)=>fallback,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(n,a,b)=>Math.min(b,Math.max(a,n))});
for(const file of ['route','kronox'])vm.runInContext(readFileSync(new URL('../'+file+'.js',import.meta.url),'utf8'),ctx);
const [Game,X]=vm.runInContext('[Kronox,KX]',ctx);
const g=new Game(1,null,188),p=g.p;
Object.assign(g.run,{seed:16068,gear:[1,8,2,3,21,41,5,6],floor:4,score:2660});
g.enter(54,X(6));p.hp=85;g.rolls.arriving=true;g.age=-.06;
const height=y=>Math.round((436-y)/2.2),hash=a=>createHash('sha256').update(JSON.stringify(a)).digest('hex');
const paths={boots:[],bombers:[],lift:[],guard:[]};
const keys=new Map([
  [0, ['left']],
  [11, ['shift', 'up']],
  [21, ['shift', 'right']],
  [29, ['right']],
  [56, ['left']],
  [111, ['shift', 'ne']],
  [129, ['left']],
  [204, ['3']],
  [219, ['shift', 'nw']],
  [238, ['1']],
  [256, ['left']],
  [267, ['shift', 'up']],
  [280, ['left']],
  [314, ['3']],
  [329, ['left']],
  [362, ['shift', 'up']],
  [449, ['1']],
  [463, ['left']],
  [537, ['shift', 'ne']],
  [555, ['left']],
  [616, ['shift', 'ne']],
  [634, ['left']],
  [712, []],
  [732, ['shift', 'up']],
  [740, []],
  [772, ['shift', 'up']],
  [780, ['left']],
  [792, ['shift', 'up']],
  [804, ['shift', 'left']],
  [923, ['left']],
  [1018, []],
  [1028, ['shift', 'se']],
  [1040, []],
  [1085, ['right']],
  [1089, []],
  [1100, ['shift']],
  [1105, []],
  [1135, ['left']],
  [1139, []],
  [1153, ['left']],
  [1157, []],
  [1171, ['shift']],
  [1176, []],
  [1206, ['left']],
  [1282, []]
]);
let held=[];
for(let i=0;i<=1290;i++){
 const next=keys.get(i)??held;
 for(const key of held)if(!next.includes(key))g.key(key,false);
 for(const key of next)if(!held.includes(key))g.key(key,true);
 held=next;
 for(let tick=0;g.time<(i+1)*.06-1e-8;tick++){
   assert(tick<10,'stalled at '+i);g.update(1/120)
 }
 const q=g.rolls,e=g.foes[0],id=g.room.id;
 if(q.boots&&q.frame>=4)paths.boots.push([i,q.boots.col,q.boots.z]);
 if(e?.type==='Blinzx'&&q.swoop&&e.hp)paths.bombers.push([i,e.x/X(1),height(e.y)]);
 if(id===59&&q.frame>=4)paths.lift.push([i,g.platformX/X(1),height(g.platformY)-1]);
 if(id===60&&e?.hp&&q.frame>=4)paths.guard.push([i,e.col,height(e.y+64)]);
}
assert(g.run.systems[1]);
assert.equal(g.room.id,62);
assert.equal(hash(paths.boots),'c612fb34f8f246a46003c57b898878ee533d2de39582f02b762036a2154544f7');
assert.equal(hash(paths.bombers),'e5c01bc5c3ffca59c433e73a238144c721d3a227fc8b8eb4351bd80db597785a');
assert.equal(hash(paths.lift),'612872fffa5ddce3672161d8ad6bd94910407b4e574fe5a4dec0929f29684d25');
assert.equal(hash(paths.guard),'15182078474c2d157bc693d1dd452c752aae6ee03d057f1432c69013e2f7a7f4');
console.log('Skyport • 392 DOS positions for boots, Blinzx, lift and Harp');
