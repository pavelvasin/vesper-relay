// The visit order and time spent in each room come from a keyboard run.
// These are controlled encounters, including revisits, with a fresh room
// setup in DOS and a single shared random stream. Movement, puzzle inputs
// and answers in 128 have separate tests. Tuple = room, last frame, end seed.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const name of ['../route','../kronox'])vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);
const route=[
  [1,64,31933],[129,315,56589],[130,160,15533],[2,155,59133],[3,306,14213],[4,206,38581],[5,346,41020],
  [6,79,59933],[7,51,63100],[8,357,28157],[9,245,27109],[10,6,63652],[9,175,15940],[10,150,32253],
  [11,55,24908],[12,195,54533],[13,55,1188],[14,31,21676],[15,45,44692],[16,325,31748],[17,554,10933],
  [18,186,46604],[19,79,37581],[20,129,24509],[21,87,37420],[22,154,18805],[23,157,46868],[24,75,63092],
  [25,177,41677],[26,150,43876],[27,185,18709],[28,85,27876],[29,87,53052],[53,127,8260],[29,112,8757],
  [50,180,36357],[51,390,1309],[52,97,7757],[51,112,34596],[50,112,58765],[29,93,16156],[53,127,2596],
  [29,81,35605],[30,106,59541],[31,218,31301],[32,121,63797],[33,62,40045],[34,86,38997],[35,474,21509],
  [36,155,57141],[37,147,65109],[38,598,17597],[39,283,57701],[40,387,31012],[41,150,19196],[42,728,3572],
  [43,80,57797],[44,154,13557],[45,61,19892],[46,52,4237],[47,192,60748],[48,91,11677],[49,42,63685],
  [29,57,2796],[64,112,14029],[65,163,47117],[66,189,37205],[67,103,13172],[66,87,33828],[65,87,39548],
  [64,93,40405],[29,93,13204],[53,106,18500],[54,42,20340],[63,59,21892],[55,110,57644],[56,123,13076],
  [57,207,26445],[58,78,26917],[59,87,10381],[60,117,37685],[61,110,19149],[62,48,35508],[29,45,15485],
  [71,125,38196],[29,75,62500],[68,75,63764],[69,167,9180],[70,97,2365],[69,93,15388],[68,100,19781],
  [29,87,28333],[72,108,25644],[73,185,24908],[74,168,49373],[75,80,52244],[76,57,58573],[77,90,12573],
  [78,185,44389],[79,124,44908],[80,81,29093],[81,144,39469],[82,53,16716],[83,94,62356],[84,109,18717],
  [85,70,54757],[86,45,31916],[87,77,8709],[88,48,37692],[97,15,44580],[98,189,12540],[99,110,11236],
  [100,127,1316],[99,87,45172],[98,87,597],[97,27,62085],[88,57,14124],[87,42,17244],[101,15,19524],
  [102,185,18540],[103,237,4853],[104,116,46804],[105,24,20997],[104,93,43180],[103,93,8092],[102,100,55853],
  [101,32,49524],[87,6,56940],[92,21,7637],[93,185,51868],[94,229,65532],[95,116,44533],[96,58,64005],
  [95,87,26421],[94,81,17037],[93,81,61237],[92,33,804],[87,51,58820],[88,106,57460],[89,124,18164],
  [90,98,3156],[91,154,41892],[106,298,1236],[107,173,42589],[108,204,492],[109,348,33397],[110,28,45684],
  [127,94,49804],[111,112,15452],[112,111,44365],[113,124,44892],[114,93,1516],[115,215,33540],[116,214,11701],
  [117,112,22820],[118,212,13564],[119,173,37461],[120,81,63853],[121,316,23916],[122,157,28645],[123,110,1532],
  [124,85,11637],[125,891,38940],[126,148,20901],[128,133,63277]
];
assert.equal(new Set(route.map(r=>r[0])).size,130);
function compare(){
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
  for(const [id,last,expected] of route){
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
    assert.equal(game.run.seed,expected,'end of room '+room)
  }
  assert.equal(calls.length,37471);
  assert.equal(createHash('sha256').update(JSON.stringify(calls)).digest('hex'),
    '4c90904f47b4abbf6d529521baf1d716e750409c3e8475eb96eb23544abb2b21');
  console.log(calls.length,'successive draws matched DOS across',route.length,'controlled visits including returns.');
}
compare();
