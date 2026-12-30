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
  // These fixture entries bypass the shaft. The recorded DOS actor log
  // for 034–038 has only pilot draws. The active colonies are exercised
  // separately by djabame.mjs starting from 001 and climbing through 033.
  game.run.cleared.push(34,35,36,37,38);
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
    if(room!==1)game.enter(room,KX([3,4,5,12,16,17,18,22,23,25,27,32,40,47,66,69,73,78,93,98,102,39,42,65,50,51,56,57,79,89,103,109,129].includes(room)?6:room===128?8:32));
    // This controlled entry to 126 has no active Z99 bubble in the reference.
    if(room===126)game.bubble=null;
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
  5580,2540,52013,26212,28277,4972,52653,10740,11069,12532,
  58069,34141,5380,61765,20252,1917,59044,4149,43133,14589,
  292,2485,63965,14148,5269,11852,31181,53028,60453,6972,
  31925,38700,54116,2117,25989,40156,57229,39876,18149,41204,
  37148,58701,48636,65437,16260,28245,33420,6493,54212,39957,
  26469,43948,5997,1836,24101,44621,2820,51621,59836,21285,
  50668,54525,17700,57972,3997,25140,11765,4076,62765,65140,
  30381,18676,48837,53820,58813,6772,39237,43964,32589,20324,
  51916,64941,59540,12180,16197,64668,5725,32085,9996,19420
],5492,'9a960c96f5c1b109781743575df24ecaab2da32cc87808d94b7987a6c89133ea');
compare(64,[
  31933,53076,27892,24661,44124,54693,40436,77,31893,6684,
  41276,34381,17453,34700,33980,7781,5261,23780,6004,53396,
  20644,13285,29644,51684,19836,37148,50181,64645,59101,11268,
  31253,57044,15813,64604,15485,17252,23989,31724,6509,60916,
  34580,17316,57205,18788,34741,41452,9069,13300,2788,56101,
  52876,38021,18461,7252,60485,49628,41725,4324,46156,46524,
  36381,16068,33572,39925,44972,941,54708,5388,25405,53924,
  26516,31493,48477,33588,4429,62740,27477,3580,38061,44684,
  39469,8932,30229,26252,17357,22164,1029,29900,10125,4308,
  3037,22708,53989,14108,25621,45101,64740,55301,62204,63301,
  29580,6557,49188,18420,46700,45501,17876,3781,45916,15741,
  25109,55948,37005,53981,52285,18372,53805,48324,25117,49372,
  46493,65012,12381,47237,42940,36076,25933,36797,68,3700
],11758,'938322d7d5ee0ad5ff474b9484bd86c72a1e538c69137c9b669d84ae8debddb5');
