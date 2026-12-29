import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const name of ['../route','../kronox'])vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);

// Two room 128 runs from the same clock state, with and without Z99.
// Each row gives the signal draw frame, command, end-of-frame random state,
// and the frame the pilot starts the action. The final command requires no draw.
const trials=[
  {
    turbo:false,frames:372,seed:29220,
    forms:{8:3,71:1,96:2,122:1,147:2,222:1,278:2,303:1,332:3,359:1},
    signals:[
      [4,'cannon',5645,17],[24,'radar',35813,27],[68,'fork',7132,80],
      [93,'flame',40220,105],[117,'shield',27669,120],[132,'jump',60844,135],
      [144,'scout',18908,163],[210,'hypno',19572,213],[218,'cable',3197,232],
      [275,'bite',25468,287],[300,'axe',24773,312],[328,'torpedo',27509,342],
      [355,'jupiter',61460,369]
    ]
  },{
    turbo:true,frames:575,seed:23869,
    forms:{17:3,81:2,153:1,177:2,225:1,317:2,353:1,473:2,513:1,553:3},
    signals:[
      [4,'cannon',5645,27],[44,'torpedo',30717,53],[72,'scout',23748,90],
      [140,'shield',10453,150],[168,'bite',30724,193],[212,'cable',5781,234],
      [280,'axe',49420,290],[308,'flame',42460,326],[344,'jump',61309,362],
      [384,'jupiter',17093,394],[464,'hypno',28860,483],[500,'fork',32116,522],
      [540,'radar',33908,563]
    ]
  }
];
for(const {turbo,frames,seed,forms,signals} of trials){
  const g=new Game();
  g.run.gear=[1,2,3,5,6,7,8,21,35,41,64,...(turbo?[99]:[])];
  g.enter(128,KX(8));g.run.seed=53573;
  const tap=key=>{g.key(key,true);g.key(key,false)};
  for(let n=1;n<=frames;n++){
    if(forms[n])tap(String(forms[n]));
    const answer=signals.find(row=>row[3]===n);
    if(answer){
      const key=answer[1],i=signals.indexOf(answer);
      assert.equal(g.mode.index,i);
      tap(['cannon','bite','axe'].includes(key)?'attack':key);
      if(key==='scout')tap('scout');
      if(i!==12){
        assert.equal(g.mode.index,i+1);
        assert.equal(g.mode.remain,(27-i)*.06*(turbo?4:1))
      }
    }
    for(let i=0;i<8;i++)g.update(.06/8);
    const signal=signals.find(row=>row[0]===n);
    if(signal){
      const [,key,expected]=signal;
      assert.equal(g.mode.pick,null);
      assert.equal(g.mode.order[g.mode.index],key);
      assert.equal(g.run.seed,expected,'frame '+n+' / '+key)
    }
  }
  assert.equal(g.run.seed,seed);
  assert(g.done('arod'));assert.equal(g.p.hp,100)
}
console.log('AROD-7 verified across both thirteen-command sequences.');
