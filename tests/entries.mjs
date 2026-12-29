// DOS reference for 130 scripted room entries. Each fixture supplies a
// starting position and form. Battles and puzzles are outside this check. The stream runs continuously
// through all fixtures, including ambient effects, actors and the hero.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const name of ['../route','../kronox'])vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const rooms=[1,129,130,...range(2,54),63,...range(55,62),...range(64,110),127,...range(111,126),128];
assert.equal(new Set(rooms).size,130);
function compare(last,expected,count,digest){
  const game=new Game(1,null,188),calls=[];
  assert.equal(game.run.seed,37164);
  let room,frame;
  const draw=game.nextRandom.bind(game);
  game.nextRandom=limit=>{
    const result=draw(limit);
    calls.push([room,frame,limit,result]);
    return result
  };
  for(const [index,id] of rooms.entries()){
    room=id;
    game.p.form=1;
    if(room!==1)game.enter(room,KX([5,12,16,39,42,50,51,56,57,65,79,89,103,109,129].includes(room)?6:room===128?8:32));
    for(frame=0;frame<=last;frame++){
      // Keep the reference pilot alive during unrestricted boss volleys.
      game.p.hp=200;
      // Entering the city from the marsh initializes the patrol floor.
      if(room===26&&frame===4)game.relocate();
      if(room===94)game.p.x=KX(frame===4?8:32);
      for(let i=0;i<8&&game.age<frame*.06-1e-8;i++)game.update(1/120);
      assert.ok(game.age>=frame*.06-1e-8,'frame '+frame+' of room '+room)
    }
    assert.equal(game.run.seed,expected[index],'end of room '+room)
  }
  assert.equal(calls.length,count);
  // This also detects calls swapped within a frame.
  assert.equal(createHash('sha256').update(JSON.stringify(calls)).digest('hex'),digest);
  console.log('Matched',count,'draws in 130 linked room-entry fixtures through frame',last);
}
compare(32,[
  51244,57197,37901,54541,35172,53149,7060,58477,31476,36116,
  14132,13373,25885,42069,53701,32989,24181,7228,36421,34085,
  59084,59133,35636,41612,51044,62404,59869,53789,21157,10428,
  19165,32396,52109,35604,34629,26908,48509,57508,58933,14764,
  5580,36429,15956,4173,52308,61445,42588,2621,30284,11069,
  12532,12708,34757,61868,365,29748,63269,59452,64308,65204,
  165,60092,21492,62821,64508,45469,7556,42597,48140,14861,
  43516,29597,60453,21740,43436,2413,38116,25285,28492,29708,
  29733,3308,36933,10268,30333,28580,20277,41052,57405,13284,
  10381,64196,11541,52804,15453,59124,55093,22620,59453,24957,
  29524,61909,56076,12101,11300,64901,62092,63373,48916,62277,
  27028,56517,35612,56285,16356,55653,17564,6772,36788,4629,
  57180,31917,41364,25101,39588,56981,60652,9173,29836,23276
],5392,'37363536bebd2b5936cc3e121523c98b6a224100bb4a50879831d6c038a4aab6');
compare(64,[
  31933,53076,27892,24661,44124,54693,40436,77,31893,6684,
  41276,34381,17453,34700,33980,7781,5261,23780,6004,53396,
  20644,13285,29644,51684,19836,37148,50181,64645,59101,11268,
  31253,57044,15813,64604,15485,17252,23989,31724,6509,60916,
  34580,22405,12444,38620,30205,54756,24373,34412,38669,2788,
  56101,13548,65245,5012,12037,5404,27069,36,19861,17524,
  50469,61436,56276,10437,26972,14205,8292,15036,10509,6996,
  58292,40933,33853,14164,40620,36013,62564,11397,76,27420,
  56764,35565,43268,58645,28556,33485,3988,21717,64972,59021,
  38125,58916,20725,5516,14917,54372,19589,57420,46125,54940,
  23821,15108,51509,56221,23685,20556,51933,26628,7701,65164,
  60877,64660,53957,33317,43837,8388,54781,57749,1797,30325,
  13860,36805,65317,59701,14476,42940,53229,23956,64501,65365
],11673,'a5e46c869ac2da696e2a5a11ecbd9ea96239c71c069efe8b166ff99af4f42bff');
