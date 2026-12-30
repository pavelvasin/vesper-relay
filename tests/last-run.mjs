import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({structuredClone,T:en=>en,read:()=>null,storeLocal:()=>true,
  sound:{play(){},tone(){}},clamp:(x,l,h)=>Math.min(h,Math.max(l,x))});
for(const name of ['../route','../kronox'])vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),ctx);
const [Game,KX]=vm.runInContext('[Kronox,KX]',ctx);

// Raw key changes from the room entry clock through the last accepted
// AROD-7 signal. No teleport, clock reset or answers injected during playback.
// With Z41 installed, left means walk right. The scout ignores the inverter.
// Compare room, random state, form, HP and coordinates every 60 ms. During
// loading the previous room's exit column and the next entry differ by 320.
const trials=[
  {
    start:126,seed:46,frames:553,turbo:false,
    hash:'23fa6c5b7cf2be2e4b8ea1e624b28c922427df1c796b7ed5fb4447ca5899f855',
    order:'jump shield axe scout radar bite jupiter cannon flame hypno cable fork torpedo',
    keys:{
      1:'left',128:'',136:'shift up',140:'',148:'2',149:'shift sw',159:'1',
      162:'',172:'shift left',174:'',191:'2',192:'shift ne',209:'',216:'right',
      244:'',257:'3',258:'shift se',268:'',310:'2',311:'shift left',321:'',
      335:'1',336:'shift nw',346:'',414:'3',415:'shift left',425:'',433:'2',
      434:'shift up',444:'',457:'shift nw',459:'',466:'1',468:'shift ne',478:'',
      523:'shift sw',526:'',541:'3',543:'shift sw',553:''
    }
  },
  {
    start:126,seed:69,frames:510,turbo:false,
    hash:'b509680a459fc444a6d161fb14316c6c8d6718748796981decad8d533ecedfe8',
    order:'axe flame cannon jupiter fork cable hypno jump shield bite scout radar torpedo',
    keys:{
      1:'left',92:'',100:'shift left',102:'',119:'2',120:'shift up',130:'',
      143:'3',144:'shift left',154:'',162:'1',163:'shift nw',173:'',241:'shift sw',
      243:'',258:'shift ne',261:'',306:'2',308:'shift nw',318:'',324:'1',
      325:'shift up',337:'',345:'2',346:'shift sw',356:'1',359:'',369:'2',
      370:'shift left',387:'',402:'shift ne',405:'',412:'right',440:'',453:'3',
      454:'shift se',464:'',507:'shift sw',510:''
    }
  },
  {
    start:126,seed:134,frames:535,turbo:false,
    hash:'260a8b1949a095797ede2be9f44ce8b3e9b86949dff33a5002d3b299b7556186',
    order:'jupiter axe fork cable bite jump radar shield hypno flame cannon scout torpedo',
    keys:{
      1:'left',116:'',124:'shift nw',127:'',195:'shift left',197:'',214:'shift sw',
      216:'',231:'shift ne',234:'',278:'2',279:'shift left',289:'',303:'1',
      304:'shift up',316:'',324:'3',325:'shift se',335:'',377:'2',378:'shift sw',
      388:'1',391:'',402:'2',404:'shift nw',421:'',427:'shift up',429:'',
      442:'3',443:'shift left',453:'',462:'2',464:'shift ne',474:'',481:'right',
      509:'',523:'3',525:'shift sw',535:''
    }
  },
  {
    start:126,seed:139,frames:511,turbo:false,
    hash:'5308283d95491315b4641084f207081071d40f04370f417395e018c1539803b1',
    order:'shield cable axe fork jump radar hypno bite scout cannon flame jupiter torpedo',
    keys:{
      1:'left',98:'',106:'2',107:'shift sw',117:'1',120:'',131:'shift ne',
      134:'',178:'shift left',180:'',198:'shift sw',201:'',215:'shift up',219:'',
      227:'3',228:'shift se',238:'',281:'2',283:'shift nw',300:'',306:'shift left',
      308:'',323:'shift ne',326:'',333:'right',361:'',375:'3',377:'shift left',
      387:'',395:'2',396:'shift up',406:'',419:'1',420:'shift nw',430:'',
      499:'3',501:'shift sw',511:''
    }
  },
  {
    start:126,seed:78,frames:563,turbo:false,
    hash:'aa32fdcff3e28b50fcb391d6bc5a325f145bb339e1431e046e6f30c2a7928b66',
    order:'bite jump flame cannon jupiter scout fork cable hypno radar axe shield torpedo',
    keys:{
      1:'left',116:'',124:'2',125:'shift left',135:'',149:'1',150:'shift up',
      162:'',170:'2',171:'shift up',181:'',194:'3',195:'shift left',205:'',
      213:'1',214:'shift nw',224:'',292:'2',293:'shift ne',303:'',310:'right',
      338:'',351:'1',352:'shift sw',362:'',377:'shift ne',380:'',425:'2',
      427:'shift nw',437:'',443:'3',444:'shift se',454:'',496:'1',497:'shift left',
      507:'',525:'2',527:'shift sw',537:'1',540:'',551:'3',553:'shift sw',
      563:''
    }
  },
  {
    start:126,seed:90,frames:544,turbo:false,
    hash:'d74ccdfa48d5e1da0960bf4ba6e752dc5833100f8e159d75076073b2acd16bd1',
    order:'jupiter shield fork flame cannon axe jump bite radar scout cable hypno torpedo',
    keys:{
      1:'left',110:'',118:'shift nw',120:'',188:'2',189:'shift sw',199:'1',
      202:'',212:'shift sw',214:'',228:'2',229:'shift up',246:'',259:'3',
      260:'shift left',270:'',278:'1',279:'shift left',289:'',306:'shift up',310:'',
      318:'2',319:'shift left',329:'',343:'3',344:'shift se',354:'',396:'2',
      397:'shift ne',407:'',414:'right',442:'',456:'1',458:'shift ne',468:'',
      513:'2',515:'shift nw',525:'',532:'3',534:'shift sw',544:''
    }
  },
  {
    start:126,seed:100,frames:548,turbo:false,
    hash:'53bb4d93a56b15fc22c96f96c23277ecfbbbe2d4375bd9b3c6684aa7f99e58fb',
    order:'jump radar flame jupiter scout bite fork cannon cable hypno axe shield torpedo',
    keys:{
      1:'left',110:'',118:'shift up',122:'',130:'3',131:'shift se',141:'',
      183:'2',184:'shift up',194:'',207:'1',208:'shift nw',218:'',286:'2',
      287:'shift ne',297:'',304:'right',332:'',345:'shift left',347:'',361:'1',
      362:'shift sw',372:'',386:'3',387:'shift left',397:'',406:'1',408:'shift ne',
      418:'',463:'2',465:'shift nw',475:'',481:'1',482:'shift left',492:'',
      510:'2',512:'shift sw',522:'1',525:'',536:'3',538:'shift sw',548:''
    }
  },
  {
    start:126,seed:108,frames:533,turbo:false,
    hash:'8e48c3fe630e5008d0d8abd1ab3092ad394504d8ee6981c69ba3acd7f0077c8f',
    order:'hypno fork jupiter jump shield flame radar cannon axe bite scout cable torpedo',
    keys:{
      1:'left',110:'',118:'2',119:'shift nw',129:'',135:'1',136:'shift sw',
      146:'',160:'shift nw',162:'',230:'shift up',234:'',242:'2',243:'shift sw',
      253:'1',256:'',266:'2',267:'shift up',284:'',297:'3',298:'shift se',
      308:'',350:'shift left',352:'',360:'1',361:'shift left',371:'',388:'2',
      389:'shift left',399:'',413:'shift ne',415:'',422:'right',450:'',464:'1',
      466:'shift ne',476:'',521:'3',523:'shift sw',533:''
    }
  },
  {
    start:126,seed:136,frames:556,turbo:false,
    hash:'873da9e983d844e2f64080d1a27389a1fbb42b742e23842cf9f051d0e51f2808',
    order:'jump hypno axe jupiter radar fork cannon shield bite cable scout flame torpedo',
    keys:{
      1:'left',122:'',130:'shift up',134:'',142:'2',143:'shift nw',153:'',
      159:'1',160:'shift left',170:'',187:'shift nw',189:'',257:'3',258:'shift se',
      268:'',310:'1',311:'shift sw',321:'',335:'3',336:'shift left',346:'',
      354:'2',355:'shift sw',365:'1',368:'',378:'2',379:'shift left',396:'',
      411:'1',413:'shift ne',423:'',468:'2',470:'shift ne',480:'',487:'right',
      515:'',528:'shift up',530:'',544:'3',546:'shift sw',556:''
    }
  },
  {
    start:128,seed:8,frames:573,turbo:true,
    hash:'989c9ddaef0de164bbf0f27314ca3501a8f30a096da21944d5ad1c222879cf06',
    order:'axe jump cannon flame bite fork scout shield cable radar hypno jupiter torpedo',
    keys:{
      1:'',17:'shift left',21:'',45:'shift up',49:'',73:'3',74:'shift left',
      85:'',109:'2',111:'shift up',121:'',145:'shift left',149:'',173:'1',
      175:'shift sw',185:'',209:'2',210:'shift ne',221:'',227:'right',255:'',
      277:'shift sw',281:'1',283:'',309:'shift ne',313:'',361:'3',362:'shift se',
      373:'',425:'2',427:'shift nw',445:'',469:'1',471:'shift nw',481:'',
      561:'3',562:'shift sw',573:''
    }
  },
];

for(const {start,seed,frames,turbo,hash,order,keys} of trials){
  const g=new Game();
  g.run.gear=[1,2,3,5,6,7,8,21,35,41,64,...(turbo?[99]:[])];
  g.enter(start,46);g.run.seed=seed;
  // The 126 starting snapshots have an empty chamber, before the first input.
  if(start===126)g.bubble=null;
  const digest=createHash('sha256'),signals=[];
  let held=[];
  for(let frame=1;frame<=frames;frame++){
    const {x,y,form,hp}=g.p;
    const col=Math.round(x/KX(1))%320,z=Math.round((436-y)/2.2);
    digest.update([g.room.id,g.run.seed,form,hp,col,z].join(',')+'\n');
    if(g.mode?.pick===null&&g.mode.index===signals.length)signals.push(g.mode.order[g.mode.index]);
    if(frame===frames)break;
    if(frame in keys){
      const next=keys[frame].split(' ').filter(Boolean);
      for(const k of held)if(!next.includes(k))g.key(k,false);
      for(const k of next)if(!held.includes(k))g.key(k,true);
      held=next
    }
    for(let i=0;i<8;i++)g.update(.06/8)
  }
  assert.equal(digest.digest('hex'),hash,'Frame mismatch, seed '+seed);
  assert.equal(signals.join(' '),order);
  assert(g.done('arod'))
}
console.log('Final signal tapes verified:',trials.length,'runs,',trials.reduce((n,t)=>n+t.frames,0),'frames.');
