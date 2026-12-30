'use strict';
const KYO={
  1:['Battle axe','Боевой топор'],2:['Magnetic grapple','Магнитный трос'],3:['X44 torpedo','Торпеда X44'],
  5:['Cyberstyx 007','Киберстикс 007'],6:['Globos shield','Щит «Глобос»'],7:['Bio-Hypnotix','Биогипнотикс'],
  8:['Jupiter Alpha','Юпитер Альфа'],21:['POL4 radar','Радар ПОЛ4'],35:['Fortran alcohol','Спирт Фортрана'],
  41:['Bionic inverter','Бионический инвертор'],64:['Multilens','Мультилинза'],99:['Turbo Mutant','Турбомутант']
};
const MachineNames=()=>T(['Cyborg','Dino','Tank'],['Киборг','Дино','Танк']);
const KRank={Djabame:30,Gromx:12,Gromlo:9,Gromalin:45,Buzzy:15,Khoelmos:112,Zlorus:53,
  XYL4:32,XYL5:34,XYLO1:101,Chic:40,Harp:55,Grouch:70,Carryl:20,Drax:30,Razor:40,Blinzx:50,Rolo:50,
  POL4:1000,Cervax:100,Blacky:150,Polyglot:5,Zombie:58,Robodroop:500,Cracouzak:200,Vopapiersvp:200,
  AK48:200,Sauron7:200,Boozl:200,Skudar:200,Gosby:500,Termitator:1000,Double:0};
const KFLOOR=399;
const KBody=[[],[[-6,6,0,62]],[[-9,14,0,49],[-37,-9,4,10],[5,27,44,59]],[[-11,12,0,54]]]
  .map(parts=>parts.map(([l,r,b,t])=>[KX(l),KX(r),b*2.2,t*2.2]));
// Gameplay frames normally take three 50 Hz ticks. Effects can add individual ticks.
const FRAME=.06;
// Left and right reach, bottom, top, contact frame and held period.
const KReach={
  bite:[57,68,19,27,8,12],tail:[48,94,10,19,8,13],flame:[16,72,46,54,8,13],
  axe:[40,64,39,49,9,7],fork:[48,64,38,49,6,10],jupiter:[-69,69,0,86,54,68],
  punch:[20,38,39,47,3,6]
};
// Last walkable centre before the boss collision barrier.
const KBossEdge={81:210,94:197,113:94,116:96,118:166,119:94,122:94,125:172,129:177};
const KArc=[[0,0,0],[2,0,0],[3,9,40],[4,34,52],[5,60,43],[5.5,85,28],[6,110,13],[7,121,7],[8,128,0]];
function jumpAt(frame){
  let i=1;
  while(i<KArc.length-1&&frame>KArc[i][0])i++;
  const [a,x,y]=KArc[i-1],[b,u,v]=KArc[i],f=clamp((frame-a)/(b-a),0,1);
  return [KX(x+(u-x)*f),2.2*(y+(v-y)*f)]
}
function support(r,x){
  const y=KGround(r,clamp(x,0,999));
  return y===625?Math.min(KGround(r,x-KX(6)),KGround(r,x+KX(6))):y
}
function exposed(e){
  const n=e.frame??0;
  switch(e.type){
    case 'Double':return !!e.online;
    case 'Sauron7':return e.open>0;
    case 'AK48':case 'Robodroop':return n>=4;
    case 'Gosby':return e.phased===false;
    case 'Termitator':return n>=4&&!(e.closed>0);
    default:return true
  }
}
// Bit = open. Main pair, A, B and C in that order.
function airState(n){
  const open=bit=>Boolean(n&(1<<bit));
  const rupture=open(3)&&(open(2)||open(5)||(open(0)&&open(4)));
  const raised=open(3)&&open(0)&&open(7)&&!open(1)&&!open(6);
  return {rupture,raised}
}
const zoneTitle=z=>({marsh:T('Kronox wetlands','Болота Кронокса'),city:T('City of machines','Город машин'),
  cave:T('Carryl caves','Пещеры кэррилов'),forge:T('Underground foundry','Подземный завод'),kheops:T('Kheops 15000','Хеопс 15000')})[z];
const KSave=()=>{const s=read('kronox.3',null);return s&&Atlas[s.at]?.device==='alog'&&Array.isArray(s.gear)?s:null};
class Kronox {
  constructor(level=1,restore=null,seed){
    this.run=restore?structuredClone(restore):{at:1,level,gear:[],visits:[],cleared:[],done:[],floor:1,pressure:98,revision:33,patrolLevel:1,systems:[true,false,true,false],
      score:0,playTime:0};
    if(!this.run.revision){
      this.run.revision=31;this.run.floor=[1,2,4,3,0][this.run.floor]??this.run.floor;this.run.pressure=this.done('pressure')?137:98;
      if(this.run.at===46||this.run.at===53)this.run.done=this.run.done.filter(k=>k!=='boots')
    }
    const s=this.run;
    if(s.revision<32){
      s.patrolLevel=1;s.systems=[true,this.done('trap')||this.done('open'),true,false];s.revision=32;
      if(this.done('exam')&&!this.has(6))s.gear.push(6);
      if(!this.done('arod'))s.gear=s.gear.filter(k=>k!==99);
      if(s.at>=72&&s.at<=128&&(!this.has(21)||!this.has(41)))s.legacyWX=true
    }
    // Before 3.3 the early Jupiter pickup was assigned to an unrelated trap.
    if(s.revision<33){
      if(s.at>9&&s.at<129&&!this.has(8))s.gear.push(8);
      s.revision=33
    }
    if(restore){
      s.seed=(s.patrolSeed??s.seed)&65535;
      delete s.patrolSeed
    }else{
      // DOS used the low word of the BIOS time-of-day tick counter.
      const now=new Date();
      const ms=((now.getHours()*60+now.getMinutes())*60+now.getSeconds())*1000+now.getMilliseconds();
      s.seed=(seed??Math.floor(ms*0x1800b0/86400000))&65535;
      // The player object starts four passes before the first room is active.
      for(let i=0;i<4;i++)this.nextRandom(10)
    }
    s.targets??={};
    this.p={form:1,x:190,y:KFLOOR,dir:1,hp:100,walk:0,guard:0,inv:0,morph:0,lock:0,stun:0,attack:0};
    this.keys=new Set();this.time=0;this.menu=null;this.message='';this.until=0;
    this.enter(this.run.at,restore?Atlas[this.run.at].x:KX(62));
    if(s.legacyWX&&(!this.has(21)||!this.has(41))){
      const install=()=>{
        for(const n of [21,41])if(!this.has(n))this.acquire(n);
        delete s.legacyWX
      };
      this.panel('WX01',T('Older save beyond the lift. Install missing Z21 and Z41 for the pyramids? Z41 reverses horizontal controls.','Старое сохранение за лифтом. Загрузить недостающие Z21 и Z41 для пирамид? Z41 инвертирует управление по горизонтали.'),
        [[T('Install','Загрузить'),install],[T('Skip','Пропустить'),null]])
    }
  }
  has(k){return this.run.gear.includes(k)}
  done(k){return this.run.done.includes(k)}
  flag(k){if(!this.done(k))this.run.done.push(k)}
  tell(s,len=2.6){this.message=s;this.until=this.time+len}
  nextRandom(n){
    const s=this.run;
    s.seed=(Math.imul(s.seed,0x7ab7)+0xf881)&65535;
    return Math.floor(s.seed*n/65536)
  }
  // Room effects, enemies and the player share one stream. In the original,
  // a change in a background animation could change the next attack.
  roomRolls(n){
    const id=this.room.id,q=this.rolls;
    if(n<4||n===q.valvePause)return;
    if(id===74&&!this.has(7))this.z7Step(n);
    if(id===82&&this.drone?.coil)this.coilStep(n,this.drone);
    if(id===85)this.polyglotStep(n);
    if(id===107)this.visorStep(n);
    if(n===4&&q.padEntry)this.p.x=KX(158);
    if(n===4&&id!==45&&id!==48&&id!==61&&id!==66&&id!==67&&(q.cityEntry||q.liftEntry))this.relocate();
    if(id===28||id===29||id===44||id===45||id===47||id===48||id===50||id===53||id===60||id===61||id===64||id===66||id===67||id===68){
      // Door motors sample the previous footfall, before the pilot runs.
      const col=(q.doorX??this.p.x)/KX(1);
      const zone=id===28?col>=224:id===29?col>=144&&col<176:id===44?col>=260:id===66?col>=92&&col<228:(id===47||id===60)?col>=232:(id===53||id===45)?col>=50:col>=92;
      if(q.doorOpen!=null&&q.doorOpen!==zone)this.nextRandom(2);
      q.doorOpen=zone;q.doorX=this.p.x
    }
    if(id<=25||id>=129){
      if(n>=8&&[2,3,4,5,6,8,9,11,12,16,17,18,19,20,21,22,23,24,129,130].includes(id))this.nextRandom(100);
      // The burrower's or flyer's slot remains occupied for six frames after the lethal round.
      if(this.foes[0]?.grom&&n===this.foes[0].defeat+6&&this.pack.length){
        this.foes.length=0;this.spawn();this.foes[0].next=n
      }
      const mound=this.foes[0];
      if(mound?.grom&&mound.phase==='rise'&&!mound.rise&&mound.next===n)this.nextRandom(5);
      if(mound?.grom&&!mound.elder){
        mound.before=mound.x;mound.frame=n;
        if(!mound.contact&&mound.cue===n&&!this.nextRandom(2))this.nextRandom(3);
        this.gromStep(mound,n)
      }
      if(id===10&&n>=(q.splash??8)){
        this.nextRandom(10);this.nextRandom(15);q.splash=n+4*(1+this.nextRandom(6))
      }
      if(n>=8&&id>=13&&id<=15){
        // Spray and the passing flock share the gameplay generator.
        if(n>=(q.spray??8)){
          this.nextRandom(2);this.nextRandom(3);this.nextRandom(10);
          this.nextRandom(id===13?83:id===15?145:this.p.x<KX(160)?98:66);
          q.spray=n+2+this.nextRandom(3);this.nextRandom(5)
        }
        if(n===(q.flock??8))q.flight=n+10+this.nextRandom(20);
        if(n===q.flight){this.nextRandom(2);this.nextRandom(95);this.nextRandom(4)}
        if(n>=q.flight){
          if(n<q.flight+70)this.nextRandom(3);
          else{q.flock=n+10+this.nextRandom(100);q.flight=undefined}
        }
      }
      if(id===129)this.djabameStep(n);
      if([22,23,25].includes(id))this.xylStep(mound,n);
      if(n%2)return;
      if(id===1&&n>=8&&(q.dive==null||n<q.dive||n>=q.dive+34)){
        this.nextRandom(15);
        if(n===8)q.dive=98+2*this.nextRandom(35)
      }
      if([1,2,3,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20].includes(id)){
        if(n===4)this.nextRandom(2);
        if(!this.nextRandom(75)){
          this.nextRandom(2);this.nextRandom(2);this.nextRandom(50)
        }
        if(id===1||id===6||id===19){
          if(n===4){this.nextRandom(2);this.nextRandom(id===19?60:40)}
          if(!this.nextRandom(50)){
            const type=this.nextRandom(4);this.nextRandom(2);
            if(!type)this.nextRandom(2)
          }
        }
      }
    }else if(id===30&&n>=8&&n%2===Number(this.intercept)){
      // The sliding door temporarily replaces the three emitter draws.
      if(this.intercept||((q.previous?.x??this.p.x)>=KX(91))===!!q.beyond)
        for(let i=0;i<3;i++){this.nextRandom(92);this.nextRandom(26)}
    }else if([92,97,101].includes(id)&&!q.arrivingUpper&&n>=(id===92?28:37)&&n<=(id===92?52:61)&&(n-(id===92?28:37))%8===0){
      this.nextRandom(8);this.nextRandom(10)
    }else if(n>=7&&[72,73,75,76,77,78,79,80,81,86,89,90,93,94,95,96,98,99,100,102,103,104,105,109].includes(id)){
      this.nextRandom(25);this.nextRandom(120)
    }else if(id>=111&&id<=128){
      if(id===112&&!this.notes&&!this.done('piano')){
        const p=this.p;
        const idle=p.form===1&&!p.air&&!p.move&&!p.hiccup&&!q.strides&&!p.attack&&!p.morph&&!p.swing&&p.x>=KX(144)&&p.x<KX(176);
        if(!idle)q.listen=null;
        else{
          q.listen??=p.odometer>0?n-1:n;
          if(n-q.listen===11){q.listen=null;this.piano()}
        }
      }
      // The three pyramid lights have independent 12/16-frame cycles.
      // Solving the piano starts a second group without resetting the first.
      if(n===q.relight)q.lights.push(n,n+1,n+2);
      for(let i=0;i<q.lights.length;i++)if(n===q.lights[i]){
        const fixed=!this.nextRandom(10)&&[112,115,118,121].includes(id);
        if(fixed)this.nextRandom(5);
        else{this.nextRandom(320);this.nextRandom(110)}
        q.lights[i]+=this.nextRandom(2)&&!fixed?12:16
      }
      if(id===126&&this.bubble)this.bubbleStep(n);
      if([111,114,117,120,123].includes(id)&&!q.broadcastEnd){
        // Each burst spans four groups of seven pulses. The last group
        // starts the next delay after its first pulse.
        if(n===(q.delay??55)){
          q.pulse=n+6+2*this.nextRandom(5);q.delay=q.pulse+44;
          q.signal=(q.signal||0)+1
        }
        if(n>=q.pulse&&n<q.delay&&(n-q.pulse)%2===0){
          if(q.isaak&&q.signal===5){
            q.broadcastEnd=n+23+2*this.nextRandom(3);return
          }
          if((n-q.pulse)%14===0)this.nextRandom(2);
          for(let i=0;i<4;i++)this.nextRandom(2)
        }
      }
      // AROD-7 draws one signal at a time, after the pyramid lights.
      const m=this.mode;
      if(m?.type==='final'&&m.pick!=null&&n>=m.pick&&n%m.stride===0&&!this.p.guard&&!this.p.morph&&!this.p.air&&!this.drone){
        const count=m.order.length-m.index;
        const slot=m.index+(count===1?0:this.nextRandom(count));
        const [key]=m.order.splice(slot,1);
        m.order.splice(m.index,0,key);m.pick=null;
        m.reveal=n+2*m.stride;
        m.pause=(n+3*m.stride)*FRAME-this.age
      }
    }
  }
  bubbleStep(n){
    const b=this.bubble,p=this.p;
    if(b.fall){
      const t=n-b.fall;
      b.y=KZ(b.z-t*(t+6));
      if(Math.abs(p.x-b.x)<KX(17)&&b.y>=p.y-2.2*54&&b.y<=p.y){
        this.acquire(99);this.bubble=null
      }else if(b.y>p.y){
        this.bubble=null;this.tell(T('Missed • re-enter the chamber','Мимо • войди в зал ещё раз'))
      }
    }else if(n===b.burst){
      b.fall=n;this.burst(b.x,b.y,'#95fdfc',33);sound.play('break')
    }else if((n-4)%6===0){
      b.col=clamp(b.col+this.nextRandom(3)-1,135,185);
      b.z=clamp(b.z+this.nextRandom(3)-1,109,146);
      b.x=KX(b.col);b.y=KZ(b.z)
    }
  }
  arcShot(n,x,z,vx,vz,hit,gravity=0){
    this.shots.push({arcAt:n,x:KX(x),y:KZ(z),vx:KX(vx)/FRAME,vy:-vz*2.2/FRAME,gravity,owner:false,life:2,hit});
    sound.play('pulse')
  }
  arcImpact(b,n){
    const t=n-b.arcAt;
    if(!t)return;
    if(b.cervax){
      const q=this.rolls,p=this.p;
      if(b.spent){b.life=0;return}
      const changing=p.morph>0&&n>=q.shift?.at;
      // A dart becomes active after travelling once, before the next stride.
      const stride=p.step?.at===this.time&&this.room.id===89;
      const body=stride?{...p,x:p.x-p.step.dx}:p;
      if(t>=2&&!changing&&this.touches(b.x,b.y,KX(9),13.20001,body)){
        b.life=0;this.damage(4,true);
        if(q.hit){
          if(stride){p.x=body.x;p.step=null}
          q.strides=0;q.bioInterrupted=!!q.bio;
          q.bioResume=n+4;p.attack=0;
          p.stun=p.lock=q.bioResume*FRAME-this.age-1e-8
        }
        return
      }
      const pulse=t>=2&&this.shots.find(s=>s.bio&&s.life>0&&n-s.at>=2&&Math.abs(b.x-s.x)<=KX(19));
      if(pulse){
        b.life=pulse.life=0;this.burst(b.x,b.y,'#8af5ec',10);return
      }
      b.x+=b.vx*FRAME;
      return
    }
    // The spore grows for six frames, then moves twelve columns every other frame.
    if(b.spore){
      if(b.cleared){if(n>=b.cleared)b.life=0;return}
      if(t%2||t<6)return;
      if(t===6){b.x+=KX(5);b.y-=26.4}
      else b.x+=b.vx*FRAME*2;
      if(this.touches(b.x,b.y,KX(9),6.6)){
        this.rolls.spent=n;b.life=0;this.zombieHit(b.hit)
      }
      return
    }
    if(b.turnY!=null){
      // Blinzx locks onto the pilot's altitude at release. Its bomb turns
      // into a horizontal rocket, gaining one column of speed every frame.
      const d=Math.sign(b.vx);
      if(b.vy&&b.y+b.vy*FRAME>=b.turnY-1e-6){
        b.y=b.turnY;b.x+=KX(4*d);b.vy=0;b.vx=KX(2*d)/FRAME
      }else{
        b.x+=b.vx*FRAME;b.y+=b.vy*FRAME;
        if(!b.vy)b.vx+=KX(d)/FRAME
      }
      const p=this.p;
      const q=this.rolls,body=q.flightX!=null?{...p,x:q.flightX}:p;
      if(this.touches(b.x-KX(4.5*d),b.y,KX(9.5),4.4+1e-6,body)){
        const pending=q.shift?.at>n?q.shift:null;
        q.strides=0;
        const knock=body.x+KX(d*(p.form===3?4:8));
        if(!p.guard&&!p.air&&knock>0&&knock<KX(320))p.x=knock;
        b.life=0;this.damage(b.hit,true);
        if(pending){q.shift=pending;q.morph=7;q.shift.at=n+4;p.lock=p.morph=(n+11)*FRAME-this.age-1e-8}
      }
      return
    }
    if(b.gravity&&this.room.id===12&&this.touches(b.x-KX(.5),b.y,KX(8.5),15.40001)){
      this.khoelmosHit(n,b.hit);b.life=0;return
    }
    // Carryl's bolt passes through a creature in its lane before it can hit the pilot.
    if(b.carryl){
      const behind=this.foes.some(e=>{
        if(e.type!=='Razor')return false;
        const dx=(b.x/KX(1)-e.col)*e.dir,dz=(436-b.y)/2.2-e.z;
        return dx>=-20&&dx<=36&&dz>=-1e-6&&dz<=12
      });
      if(behind){b.x+=b.vx*FRAME;return}
    }
    // Rolo's level bolt is wider than its downward and diagonal ones.
    const radius=b.patrol?5:b.cervax?9:b.gravity?8:b.hit===4||b.hit===2&&!b.vy?5:2;
    if(this.touches(b.x,b.y,KX(radius),(b.gravity?15.4:4.4)+1e-7,this.probe||this.p)){
      if(b.carryl)this.rolls.carrylHit=n;
      b.life=0;this.damage(b.hit,true);
      if(b.carryl&&(this.room.id===34||this.room.id===35||this.room.id===42||this.room.id===43)&&this.rolls.hit){
        const q=this.rolls,p=this.p;
        q.strides=0;q.jaws=q.endBite=null;p.attack=0;
        p.stun=p.lock=(n+4)*FRAME-this.age-1e-8
      }
      if(b.hit===2&&this.p.form===3&&this.room.id===32){
        const p=this.p,q=this.rolls;
        q.strides=0;q.volleyEnd=n+4;p.attack=0;p.stun=p.lock=(n+4)*FRAME-this.age-1e-8;
        if(q.airlockLaunch>=n)delete q.airlockLaunch
      }
      if(b.hit===2&&this.p.form===3&&(this.room.id===50||this.room.id===51)){
        this.rolls.strides=0;this.p.stun=this.p.lock=(n+4)*FRAME-this.age-1e-8
      }
      if(b.patrol&&this.p.form===3&&this.rolls.hit){
        // A hit during the tank volley cancels a pending shell and
        // breaks the current stride. Fire or movement resumes four ticks later.
        const p=this.p;
        this.rolls.strides=0;p.attack=0;p.stun=p.lock=(n+4)*FRAME-this.age-1e-8;
        for(const shot of this.shots)if(shot.sentryAt>=n)shot.life=0
      }
      return
    }
    b.x+=b.vx*FRAME;b.y+=b.vy*FRAME;b.vy-=b.gravity*2.2/FRAME;
    if(t>36||b.y>436)b.life=0
  }
  roloStep(e,n){
    if(n<5||e.hp<=0)return;
    if(e.contact){
      this.hit(e,1);return
    }
    if(!e.phase){
      e.top=100+this.nextRandom(50);
      e.origin=this.rolls.pilotX??this.p.x;e.side=e.origin<KX(160)?1:-1;
      e.outer=this.nextRandom(2);
      e.travel=e.outer?e.top-30:0;
      e.alt=175;e.phase='fall';e.acc=0
    }
    const span=e.top-30,previous=e.phase;
    const go=phase=>{
      e.phase=phase;e.acc=0;
      // Rolo picks a new lane when it changes direction. It cannot
      // follow the pilot during an attack or drag a projectile sideways.
      if(previous!=='fall'&&phase==='out'||phase==='in'){
        const x=e.origin+KX(e.side*e.travel);
        e.origin=this.p.x;e.side=e.origin<KX(160)?1:-1;
        e.travel=(x-e.origin)/KX(e.side)
      }
    };
    if(e.phase==='fall'&&e.alt<=e.top){
      e.alt=e.top;go(!e.outer?'out':this.nextRandom(2)?'down':'in')
    }else if(e.phase==='out'&&e.travel>=span){
      e.travel=span;go(this.nextRandom(2)?'down':'high')
    }else if(e.phase==='in'&&e.travel<=0){
      e.travel=0;go('near')
    }else if(e.phase==='down'&&e.alt<=52){
      e.alt=52;go('low')
    }else if(e.phase==='up'&&e.alt>=e.top){
      e.alt=e.top;go(this.nextRandom(2)?'in':'high')
    }
    // The initial descent enters the firing loop immediately. Later moves
    // spend one frame settling at the new anchor before the next check.
    if(['high','near','low'].includes(e.phase)&&(!e.docked||previous===e.phase)){
      e.docked=true;
      const roll=this.nextRandom(35);
      if(roll===4||roll===5)go(e.phase==='near'?'out':e.phase==='low'?'up':this.nextRandom(2)?'down':'in');
      else if(roll>0&&roll<4){
        const low=e.phase==='low',near=e.phase==='near';
        const x=e.origin/KX(1)+e.side*(e.travel-(near?6:11));
        this.arcShot(n,x,e.alt-(low?3:6),near?0:-e.side*(low?15:10),low?0:-10,2)
      }
    }
    if(e.phase==='out'||e.phase==='in')e.travel+=(e.phase==='out'?1:-1)*(e.acc+=5);
    else if(['up','down','fall'].includes(e.phase))e.alt+=(e.phase==='up'?1:-1)*(e.acc+=2);
    e.x=e.origin+KX(e.side*e.travel);e.y=KZ(e.alt);
    for(const b of this.shots){
      if(!b.life||b.loft==null)continue;
      const i=n-b.loft-1;
      if(i<1)continue;
      const dx=(b.origin-e.x)/KX(1)+i*10*b.side,dz=(e.y-b.alt)/2.2+i*10;
      if(Math.abs(dx)<=16&&dz>=-5.001&&dz<=12.001){
        e.contact=true;b.life=0;break
      }
    }
  }
  roloWave(n){
    const q=this.rolls;
    if(!this.foes.length&&this.pack.length){
      // Each subsequent patrol waits for a new column to be crossed.
      const column=23*(6-this.pack.length);
      if(q.wake==null&&q.pilotX>KX(column))q.wake=n+3+this.nextRandom(10);
      if(n===q.wake){
        this.spawn();delete q.wake
      }
    }
  }
  cracouzakStep(e,n){
    const p=this.p,px=p.x/KX(1),pz=Math.round((436-p.y)/2.2);
    const q=this.rolls,charge=q.action==='jupiter'?n-q.z8:-1;
    if(!e.hp){
      if(n===e.retire-1){
        this.foes.shift();this.spawn();this.cracouzakStep(this.foes[0],n)
      }
      return
    }
    // The pulse checks the previous frame's hull and raised snout separately.
    // A survivor coasts for two frames before choosing its next flight.
    if(charge===55){
      const dir=e.phase==='back'||e.phase==='approach'&&n<e.next?-e.dir:e.dir;
      const dx=(px-e.col)*dir,dz=e.z-pz;
      const [left,right,bottom,top]=KReach.jupiter;
      if(dx>=left-13&&dx<=right+19&&dz>=bottom-13&&dz<=top||dx>=left+19&&dx<=right+37&&dz>=bottom-21&&dz<=top-9){
        this.hit(e,15);
        if(!e.hp)return;
        e.resume=e.phase==='approach'&&n>=e.next?'approach':'decide';
        if(e.phase==='back'){e.lastMove=3;e.lastRise=0}
        e.dir=dir;
        e.phase='stagger';e.next=n+2
      }
    }
    if(e.phase==='stagger'){
      if(n>=e.next){e.phase=e.resume;if(n===e.strikeAt+2)e.next++}
      else{
        e.col+=e.dir*(Math.abs(e.lastMove)||3);
        e.z+=e.lastRise||0
      }
    }
    const oldX=e.col,oldZ=e.z;
    if(!e.phase){
      e.dir=-1;
      e.col=this.nextRandom(2)?-40:360;
      e.z=(this.room.id===109?64:90)+this.nextRandom(25);
      e.phase='decide';e.next=n
    }
    if(n>=e.next){
      if((e.col<-64&&e.dir<0)||(e.col>384&&e.dir>0)){
        e.dir*=-1;e.phase='approach'
      }
      const distance=(px-e.col)*e.dir;
      if(e.phase==='decide'){
        if(this.nextRandom(2)){
          const flip=!this.nextRandom(5);
          if(flip)e.dir*=-1;
          e.phase='flight';e.next=n+(flip?3:0)
        }else{
          // First face the pilot, then turn away if the run-up is too short.
          const aligned=distance===0&&e.dir<0;
          if(distance<0||aligned)e.dir*=-1;
          const retreat=Math.abs(distance)<65||e.col>340&&(n===4||this.room.id===109);
          e.phase=retreat?'back':'approach';
          e.next=n+(aligned?0:(distance<0?3:0)+(retreat?3:0))
        }
      }
      if(e.phase==='flight'&&n>=e.next){
        e.dz=e.dir*3*(1-this.nextRandom(3));e.duration=n+8+this.nextRandom(10);
        e.phase='glide'
      }
      if(e.phase==='glide'&&n>=e.next){
        // A turn at the edge takes three frames, with the flight timer paused.
        if(e.col<-20&&e.dir<0||e.col>340&&e.dir>0){
          e.dir*=-1;e.next=n+3;e.duration+=3;e.x=KX(e.col);e.y=KZ(e.z);return
        }
        e.col+=3*e.dir;
        const low=this.room.id===109?33:59;
        if(e.z>=low+57&&e.dz>0||e.z<=low&&e.dz<0)e.dz*=-1;
        e.z+=e.dz;
        if(n+1>=e.duration)e.phase='decide'
      }else if(e.phase==='back'&&n>=e.next){
        e.col-=3*e.dir;
        if(distance+3>=65){e.phase='approach';e.next=n+4}
      }else if(e.phase==='approach'&&n>=e.next){
        if(distance<0){e.dir*=-1;e.phase='decide';e.next=n+3}
        else if(distance<=40&&e.z-pz>=15&&e.z-pz<=56&&!p.morph&&n!==q.shift?.at+7){
          e.phase='decide';e.next=n+1;e.strikeAt=n+1;e.strikeCol=px;e.strikeZ=e.z+11;e.strikeDir=e.dir
        }else{
          e.col+=e.dir*(distance<60?6:3);
          e.z+=e.z>pz+29?-3:e.z<pz+15?3:0
        }
      }
    }
    if(n===e.strikeAt&&!(charge>=51&&charge<=60)&&this.touches(KX(e.strikeCol),KZ(e.strikeZ),KX(7),11.00001)&&!p.guard){
      this.damage(1,true);
      if(this.rolls.action==='jupiter'){
        this.rolls.action=null;p.attack=p.lock=p.discharge=0;
        p.stun=(n+4)*FRAME-this.age-1e-8
      }
      if(!p.air&&p.x+KX(8*e.strikeDir)>0&&p.x+KX(8*e.strikeDir)<1000)p.x+=KX(8*e.strikeDir)
    }
    if(e.col!==oldX&&oldX!=null){
      e.lastMove=e.col-oldX;e.lastRise=e.z-oldZ
    }
    e.x=KX(e.col);e.y=KZ(e.z)
  }
  nestStep(e,n){
    const q=this.rolls;
    if(n<e.next||q.shaft&&n<24)return;
    e.next=n+2;
    if(e.eaten){
      this.hit(e,e.hp);e.eaten=false;
      e.retire=n+(this.pack.length?6+2*this.nextRandom(10):2)
    }
    const launch=()=>{
      if(!this.pack.length||this.foes.length>=3)return;
      this.spawn();
      const child=this.foes.pop();
      Object.assign(child,{col:e.col,next:n,dir:-e.dir});
      this.foes.splice(this.foes.indexOf(e)+1,0,child)
    };
    if(e.retire){
      if(n===e.retire-2)launch()
    }else if(!e.active||q.shaft&&n<=80){
      e.active=true;
    }else if(e.drax){
      const p=this.p,x=(q.pilotX??p.x)/KX(1),z=Math.round((436-p.y)/2.2);
      if(!e.ready){
        e.ready=true;
        if(this.room.id===44){
          e.col=211+this.nextRandom(10);e.z=18+this.nextRandom(40);
          if(this.nextRandom(2)){
            e.x=KX(e.col);e.y=KZ(e.z+6);
            e.next=n+1;
            if(!this.nextRandom(15))this.nextRandom(2);
            return
          }
        }else{
          e.col=(e.dir===1?-40:290)+this.nextRandom(70);e.z=160
        }
      }
      if(!this.nextRandom(60))launch();
      if(e.flee&&(!this.nextRandom(20)||e.col< -20||e.col>340))e.flee=false;
      if(e.flee){
        e.col+=8*e.dir;
        const dz=5*(1-this.nextRandom(3))*(e.col<x?-1:1);
        e.z+=e.z+dz<z+35||e.z+dz>155?-dz:dz
      }else{
        const toward=e.col<x?1:-1;
        e.col+=Math.abs(e.col-x)>20?8*toward:-8*toward;e.z+=e.z<z+35||e.z===z+35&&toward>0?5:-5;
        const tip=e.col+23*toward;
        const blocked=this.foes.some(a=>a!==e&&a.ready&&a.hp&&(a.col-tip)*toward>=-26&&(a.col-tip)*toward<=20&&Math.abs(a.z-e.z)<15);
        if(!blocked&&this.touches(KX(tip),KZ(e.z+4),KX(2),4.4,{x:KX(x),y:p.y,form:p.form,dir:p.dir})){
          this.damage(2,true);
          e.flee=true;e.dir=toward;
          if(q.hit){
            q.strides=0;p.attack=0;p.stun=p.lock=(n+4)*FRAME-this.age-1e-8;
            const to=KX(x)+e.dir*KX(p.form===3?4:8);
            if(to>0&&to<KX(320))p.x=to
          }
        }
      }
      e.x=KX(e.col);e.y=KZ(e.z+6)
    }else{
      if(!e.ready)e.col=this.room.id===43?20:this.p.x<KX(160)?350:-30;
      e.ready=true;
      if(!this.nextRandom(30))launch();
      const d=this.p.x<KX(e.col)?-1:1;
      if(this.nextRandom(15)){
        e.dir=this.nextRandom(3)?d:-d;
        if(Math.abs(e.col-this.p.x/KX(1))<55)e.dir=-d;
        if(e.col*e.dir<340)e.col+=10*e.dir
      }else if(!this.foes.some(a=>a!==e&&(a.col-e.col)*d>0)){
        this.arcShot(n,e.col+17*d,e.z+18,15*d,0,2);
        this.shots.at(-1).carryl=true
      }
      e.x=KX(e.col);e.y=KZ(e.z+15)
    }
    if(!this.nextRandom(15))this.nextRandom(e.drax?2:6)
  }
  caveStep(e,n){
    if(n<e.next||e.freeze>0)return;
    const p=this.p,x=p.x/KX(1),z=Math.round((KZ(0)-p.y)/2.2);
    if(e.eaten||e.retire){
      if(e.eaten){
        this.hit(e,e.hp);e.eaten=false;
        e.retire=n+(this.pack.length?6+2*this.nextRandom(10):2)
      }
      if(n===e.retire-2&&this.pack.length){
        this.spawn();
        const child=this.foes.pop();
        Object.assign(child,{col:e.col,next:n,dir:-e.dir});
        this.foes.splice(this.foes.indexOf(e)+(this.room.id===42?0:1),0,child);
        if(this.room.id===42)this.caveStep(child,n)
      }
      if(!this.nextRandom(15)&&e.type==='Carryl')this.nextRandom(6);
      e.next=n+2;return
    }
    const first=!e.active;
    e.active=true;e.next=n+2;
    if(e.type==='Carryl'){
      if(!first){
        this.nextRandom(30);
        if(this.nextRandom(15)){
          e.dir=(x>e.col?1:-1)*(this.nextRandom(3)?1:-1);
          if(Math.abs(e.col-x)<55)e.dir=e.col<x?-1:1;
          if(e.col*e.dir<340)e.col+=10*e.dir
        }else{
          // Carryl holds fire while Razor is between it and the pilot.
          const d=x>e.col?1:-1;
          if(e.ready&&!this.foes.some(f=>f.type==='Razor'&&f.dir===d&&(f.col-e.col)*d>0)){
            this.arcShot(n,e.col+17*d,e.z+18,15*d,0,2);this.shots.at(-1).carryl=true
          }
        }
        e.ready=true
      }
      if(!this.nextRandom(15))this.nextRandom(6);
      e.x=KX(e.col);e.y=KZ(17);
      if(this.touches(e.x,e.y,33,31))this.damage(2)
    }else{
      if(first)e.z=z+40;
      else if(!e.flying){e.z=z+40;e.flying=true;e.col=e.dir<0?350:-30}
      else if((this.room.id!==40||!e.passed&&!e.dash)&&(e.col<-40||e.col>360)){
        if(this.room.id===40&&this.foes.length===4){
          this.foes.splice(this.foes.indexOf(e),1);
          this.pack.unshift(e.type);return
        }
        e.dir*=-1;e.flying=false;e.struck=false
      }
      else if(e.dash){
        if(e.dash===5)this.nextRandom(2);
        e.dash+=5;e.col+=e.dir*e.dash;
        if(this.room.id===40){
          // The leading edge (7..31, 2..9) can only strike the pilot
          // if another Razor's body does not occupy the same space.
          const tip=e.col+19*e.dir;
          const blocked=this.foes.some(f=>f!==e&&f.flying&&
            Math.abs(f.col+8*f.dir-tip)<=35&&f.z>=e.z-8&&f.z<=e.z+9);
          if(!blocked&&this.touches(KX(tip),KZ(e.z+5.5),KX(12),7.70001)){
            this.damage(2,true);
            if(p.form===3&&this.rolls.hit){this.rolls.strides=0;p.attack=0;p.stun=p.lock=(n+4)*FRAME-this.age-1e-8}
            const knock=p.x+KX(p.form===3?4:8)*e.dir;
            if(!p.air&&!p.guard&&knock>0&&knock<1000)p.x=knock;
            e.dash=0;e.passed=true;e.struck=true
          }else if(e.dash===40){e.dash=0;e.passed=true;e.struck=true}
        }else if((x-e.col)*e.dir<=36||e.dash===30){
          if(this.rolls.carrylHit!==n&&this.touches(KX(e.col+8*e.dir),KZ(e.z+5),KX(30),11.00001)){
            this.damage(2,true);
            if(p.form===3&&this.rolls.hit){
              this.rolls.strides=0;p.attack=0;p.stun=p.lock=(n+4)*FRAME-this.age-1e-8;
              if(p.x+KX(4*e.dir)>0&&p.x+KX(4*e.dir)<1000)p.x+=KX(4*e.dir)
            }else if(!p.air&&p.x+KX(8*e.dir)>0&&p.x+KX(8*e.dir)<1000)p.x+=KX(8*e.dir)
          }
          e.dash=0;e.passed=true;e.struck=true
        }
      }else{
        if(!e.passed){
          // In the warrens the new Razor takes its first turn immediately
          // after its parent, before the other members of the flight.
          if(!this.nextRandom(50)&&this.room.id===40&&this.foes.length<4&&this.pack.length){
            this.spawn();
            const child=this.foes.pop();
            Object.assign(child,{dir:-e.dir,col:e.col,next:n});
            this.foes.splice(this.foes.indexOf(e)+1,0,child)
          }
          const gap=(x-e.col)*e.dir;
          if(!e.struck&&gap>=30&&gap<(this.room.id===40?110:111))e.dash=5
        }
        if(!e.dash){
          e.passed=false;
          const dz=this.nextRandom(20)-10,h=e.z+dz-z;
          e.z+=h<15||h>55?-dz:dz;
          e.col+=5*e.dir;
          if(this.room.id!==40&&(e.col<-50||e.col>370))e.dir*=-1
        }
      }
      e.x=KX(e.col);e.y=KZ(e.z+5);this.nextRandom(15)
    }
  }
  sentryShot(b,n){
    if(!b.life||n<=b.sentryAt)return;
    const e=this.foes[0];
    if(e?.col!=null&&e.hp>0){
      // The hull and elevated turret overlap. The horizontal shell
      // spans five columns on either side and checks before advancing.
      const dx=(b.x/KX(1)-e.col)*e.dir,dz=Math.round((436-b.y)/2.2)-e.z;
      if(dz>=2&&dz<=50&&(dx>=-14&&dx<=16||dz>=29&&dx>=-17&&dx<=27)){
        e.sentryHit=n+1;b.life=0;return
      }
    }
    b.x+=b.vx*FRAME
  }
  xylStep(e,n){
    const id=this.room.id;
    const [lo,hi,z,barrel,level]=id===22?[135,290,35,46,26]:id===23?[150,300,77,43,28]:[100,260,97,0,0];
    // The first two rolls pick the heading and start column of the patrol.
    if(n===4){
      if(!e&&id===25)return;
      const dir=this.nextRandom(2)?1:-1;
      const col=this.nextRandom(id===22?135:id===23?130:140)+(id===25?105:lo+10);
      if(e)Object.assign(e,{dir,col,z,next:n+2,turn:true})
    }
    if(!e||e.freeze>0)return;
    if(e.sentryHit===n){
      this.hit(e,1);
      if(!e.hp)return;
      if(id===25){
        e.dir=-1;e.col+=e.alert?1:-1;e.recoil=n+2;e.next=n+4;
        e.alert=true;e.speed=2
      }else{
        e.col-=e.dir;e.recoil=n+2;e.next=n+5
      }
    }
    if(id===25&&e.alert){
      if(e.recoil===n)e.col+=e.hp===5?1:-1;
      if(n>=e.next){
        if(e.col>=hi){
          if(e.col===hi){
            this.shots.push({kind:'counter',counter:n,x:KX(hi-35),y:KZ(z+28),vx:-KX(4)/FRAME,vy:0,life:2,hit:5,owner:false});
            e.next=n+20
          }
        }else{
          e.speed+=2;e.col=Math.min(hi,e.col+e.speed);
          e.next=n+(e.col===hi?6:1)
        }
      }
      e.x=KX(e.col);e.y=KZ(z+18);return
    }
    if(e.recoil===n)e.col+=e.dir;
    const p=this.p,x=p.x/KX(1),h=Math.round((436-p.y)/2.2);
    // XYL4 watches the lower floor. XYL5 checks its facing as well.
    // The overhead XYLO1 continues its patrol over the floor of room 025.
    const sees=n>=16&&(id===22?h===33:id===23&&h>=35&&h<=96);
    if(n>=e.next){
      if(e.firing){
        if(sees){
          this.arcShot(n,e.col+barrel*e.dir,z+level,15*e.dir,0,3);
          this.shots.at(-1).patrol=true;e.next=n+10
        }else{e.firing=false;e.next=n+2}
      }else if(e.flee){
        // Accelerate toward the opposite end before firing down the lane.
        e.speed+=2;e.col-=e.dir*e.speed;
        if(e.col>hi||e.col<lo){
          e.col=e.dir>0?lo:hi;e.firing=true;e.next=n+1;e.flee=false
        }
      }else if(!e.turn&&sees&&(id===22||(x-e.col)*e.dir>=-10)){
        const dir=x>(lo+hi)/2?1:-1;
        e.next=n+1+(e.dir===dir?0:dir>0?1:id===22?14:3);
        e.dir=dir;e.flee=true;e.speed=2
      }else{
        e.turn=!e.turn&&(e.col<lo||e.col>hi);
        if(e.turn)e.dir*=-1;
        else e.col+=4*e.dir;
        e.next=n+2
      }
    }
    e.x=KX(e.col);e.y=KZ(z+(id===22?11:id===23?16:18))
  }
  zombieHit(hit){
    const p=this.p,hp=p.hp;
    this.damage(hit,true);
    const push=KX(p.form===3?4:8);
    if(p.hp<hp&&!p.air&&!this.probe&&p.x>push)p.x-=push
  }
  zombieStep(e,n){
    const q=this.rolls,p=this.p,id=this.room.id;
    e.z??=Math.round((436-KGround(this.room,KX(160)))/2.2);
    e.col??=330;
    const launch=()=>{
      this.arcShot(n,e.col+5,e.z+38,-6,0,1);
      this.shots.at(-1).spore=true
    };
    // The volley lasts until the last spore clears. Check for another
    // launch every two frames, including the recovery after a hit.
    if(q.spit){
      if(n===q.spit+2)launch();
      if(n>=q.spit+4&&(n-q.spit)%2===0){
        if(!this.nextRandom(15)&&q.spitCount>0){q.spitCount--;launch()}
        if(q.spent!==n&&!this.shots.some(b=>b.spore&&!(n+1>=b.cleared))){q.spit=null;q.shamble=n+2}
      }
      return
    }
    const stride=back=>{
      const steps=back?Math.max(1,Math.min(1+this.nextRandom(4),Math.ceil((300-e.col)/28))):1;
      q.pace=back?7:-7;q.shamble=n+8*steps;q.stride=n
    };
    const advance=()=>{
      const retreat=!this.nextRandom(5);
      stride(n===4||retreat&&e.col<300)
    };
    const inReach=()=>e.col-p.x/KX(1)<=60;
    // A melee hit interrupts the current stride. The two five-column
    // recoil steps are followed by a counterstrike or a new approach.
    if(e.pending){
      this.hit(e,e.pending);e.pending=0;
      if(!e.hp)return;
      q.stride=q.shamble=q.resume=q.melee=null;
      e.col+=5;
      this.nextRandom(2);
      q.recoil=n+2
    }else if(n===q.recoil){
      e.col+=5;
      if(inReach()){q.melee=n+3;q.shamble=n+5}
      else stride(false)
    }
    if(n===q.resume)advance();
    if(n===q.melee&&this.touches(KX(e.col-44),KZ(e.z+33),KX(9),11)){
      if(q.forkCycle||q.axeCycle)this.cityImpact(n,2,-1);
      else this.zombieHit(2)
    }
    if(n===(q.shamble??4)){
      q.stride=null;
      const spit=!this.nextRandom(5)&&id!==73&&e.col-p.x/KX(1)>80&&n>4&&!q.oddStride;
      if(inReach()){
        if(this.nextRandom(2))stride(true);
        else{q.melee=n+3;q.shamble=n+5}
      }else if(spit){
        q.spitCount=this.nextRandom(4);q.spit=n;q.shamble=-1
      }else if(this.nextRandom(6))advance();
      else{q.resume=n+5;q.shamble=-1}
    }
    if(q.stride!=null&&(n-q.stride)%2===0){
      e.col+=q.pace;
      if((n-q.stride)%8===6)q.oddStride=!q.oddStride
    }
    e.x=KX(e.col);e.y=KZ(e.z+29);e.dir=-1
  }
  cityImpact(n,amount,dir){
    const p=this.p,q=this.rolls;
    if(p.guard||p.morph||q.hit)return;
    this.damage(amount,true);
    const x=p.x+dir*KX(p.form===3?4:8);
    if(!p.air&&x>0&&x<KX(320))p.x=x;
    q.strides=0;q.action=null;q.forkCycle=false;q.axeCycle=false;
    p.attack=0;p.stun=p.lock=(n+4)*FRAME-this.age-1e-8
  }
  perimeterStep(n){
    const q=this.rolls,p=this.p;
    const body=q.previous||p;
    const beyond=body.x>=KX(91);
    if(this.room.id!==31&&(this.room.id!==30||!(n%2))&&beyond!==!!q.beyond){
      q.beyond=beyond;
      this.nextRandom(2)
    }
    for(const press of this.presses){
      if(!press.phase&&Math.abs(body.x-KX(press.col))<=KX(12))press.phase='drop';
      if(press.phase==='drop'){
        if(press.next==null)press.next=n+1;
        else if(n>=press.next){
          if(press.contact){
            if(p.arc?.at>n){p.air=false;p.arc=null;q.landing=null;p.vy=p.vx=0}
            if(p.air)this.damage(3,true);
            else{p.x=body.x;this.cityImpact(n,3,-1)}
            press.contact=false;press.phase='rise';press.next=n+1
          }else if(press.z<=20){
            press.phase='rise';press.next=n+1
          }else{
            press.z=Math.max(20,press.z-40);
            press.contact=this.touches(press.x+KX(1),KZ(press.z),KX(1),2.2,body)
          }
        }
      }else if(press.phase==='rise'&&n>=press.next){
        if(press.z>141){
          press.z=141;press.phase=null;press.next=null;
          if(Math.abs(body.x-press.x)<=KX(12)){press.phase='drop';press.next=n+1}
        }
        else press.z+=40
      }
      press.y=KZ(press.z)
    }
  }
  guardStep(e,n){
    // A walking cycle moves 17 then 19 columns. Backsteps reverse that order.
    const chic=e.type==='Chic',heavy=e.type==='Grouch';
    const px=this.p.x/KX(1),limit=chic?68:50;
    if(e.defeat!=null){
      if(n===e.defeat+(chic||heavy||this.room.id===60?2:3))this.run.score+=e.rank;
      return
    }
    if(e.pending){
      this.hit(e,e.pending);e.pending=0;
      if(!e.hp)return
    }
    const atRange=x=>e.type==='Harp'?Math.abs(px-x)>=30&&Math.abs(px-x)<=62:Math.abs(px-x)<=limit;
    const place=x=>{
      e.col=x;e.x=KX(x);e.y=KGround(this.room,e.x)-64
    };
    if(e.stepAt===n)place(e.mid);
    if(e.landAt===n)place(e.end);
    if(e.cue===n)this.nextRandom(6);
    if(e.fireAt===n){
      const x=e.col+e.dir*(chic?64:heavy?54:53);
      const y=e.y+64-2.2*(heavy?36:40);
      this.burst(KX(x),y,'#ffb452',6);sound.play('pulse');
      if(e.type==='Harp'){
        if(atRange(e.col))this.cityImpact(n,5,e.dir)
      }else if(this.touches(KX(x),y,KX(17),19)){
        this.cityImpact(n,5,e.dir)
      }
    }
    if(n<e.next)return;
    const dir=px<e.col?-1:1;e.dir=dir;
    let back=false;
    if(e.recover){
      e.recover=false;
      const choice=this.nextRandom(4);
      if(choice===2){e.next=n+14;return}
      back=choice<2
    }
    if(!back&&atRange(e.col)){
      if(this.nextRandom(4)<2){e.next=n+6;return}
      if(chic||heavy){
        e.cue=n+(chic?3:0);
        if(heavy)this.nextRandom(6)
      }
      e.fireAt=n+(heavy?3:6);e.next=e.fireAt+3;e.recover=true;return
    }
    if(!back&&!this.nextRandom(3)){
      if(!this.nextRandom(2)){e.next=n+2;return}
      back=true
    }
    if(this.room.id===60&&this.rolls.fromSky&&e.col===306&&(this.p.air||px<133||this.rolls.landing>=n)){e.next=n+2;return}
    const step=back?-dir:dir,end=e.col+step*36;
    if(end<(this.room.id===60?133:14)||end>(heavy?270:306)){e.next=n+2;return}
    e.mid=e.col+step*(back?19:17);e.stepAt=n+2;
    if(!back&&atRange(e.mid)){e.next=n+8;return}
    e.end=end;e.landAt=n+6;e.next=n+12
  }
  khoelmosHit(n,amount){
    const p=this.p,q=this.rolls;
    if(p.guard||p.morph||q.hit)return;
    this.damage(amount,true);
    if(!p.air&&p.x>KX(p.form===3?4:8))p.x-=KX(p.form===3?4:8);
    q.strides=0;q.action=null;q.axeCycle=false;
    p.attack=0;p.stun=p.lock=(n+4)*FRAME-this.age-1e-8
  }
  khoelmosStep(e,n){
    const p=this.p,q=this.rolls;
    if(n%2)return;
    if(e.pending){
      this.hit(e,e.pending);e.pending=0;
      if(!e.hp)return
    }
    if(n===16||n===e.volley)this.arcShot(n,155,63,-10,-6,7,1);
    if(n===e.swipe&&this.touches(KX(177.5),KZ(58),KX(12.5),4.4))this.khoelmosHit(n,5);
    if(n<(e.aim??22))return;
    // The head throws a pod at distance and lashes out at close range.
    const range=this.touches(KX(174),KZ(58),KX(6),4.4)?17:p.x>KX(186)?6:24;
    if(!this.nextRandom(range)){
      if(range===24)e.volley=n+8;
      else e.swipe=n+6;
      e.aim=n+16
    }
  }
  boardZlorus(frame){
    const e=this.foes[0],p=this.p,q=this.rolls;
    if(!e||e.buried||p.air||p.form!==1||p.dir!==1)return false;
    // The back is offset relative to the head. Sample it before the next
    // creature tick, on the landing frame of the Cyborg jump.
    const centre=e.x+KX(e.dir===1?7:-12);
    if(Math.abs(p.x-centre)>KX(12))return false;
    q.riding=true;q.mountAt=frame+3;q.strides=0;
    p.y=KZ(29);p.vy=0;p.move=0;
    return true
  }
  zlorusStep(e,n){
    const p=this.p,q=this.rolls;
    if(q.riding||e.carrying){
      e.dir=1;e.y=KZ(21)-27;
      if(q.mountAt!=null){
        if(n>=q.mountAt)e.x=p.x-KX(n===q.mountAt?21:26)
      }else if(n===4)e.x=p.x-KX(13);
      else if(n>=8&&n%2===0)e.x+=KX(n===8?12:6);
      if(!q.riding&&n>(q.tarEnd??q.landing)-3){e.carrying=false;e.next=n+2}
      return
    }
    if(n===4){
      e.y=KZ(21)-27;
      if(e.submerged){
        e.x=KX(-5);e.buried=true;e.surface=31
      }else{
        this.nextRandom(100);
        e.x=KX(210+this.nextRandom(100));e.dir=this.nextRandom(2)?-1:1;
        e.next=10
      }
    }
    if(e.buried){
      if(this.room.id===20&&!p.air&&p.x<KX(120)&&p.y<=KZ(25)){
        // A missed jump is recoverable. Return to the bank to draw the
        // creature out and wait for its next pass.
        e.buried=false;e.windup=false;e.x=KX(280);e.dir=-1;e.next=n+3;
        return
      }
      if(n===e.surface){
        // The ambush is set on the side towards the centre. Moving
        // past the target during the four-frame windup avoids it.
        e.dir=p.x<=KX(160)?-1:1;e.x=p.x-e.dir*KX(20);
        e.swipe=n+4;e.windup=true
      }
      if(n===e.swipe){
        e.windup=false;e.surface=n+35;
        if(!p.morph&&!p.guard&&this.touches(e.x+e.dir*KX(18.5),KZ(51),KX(15.5),19.80001)){
          this.damage(22,true);
          this.rolls.strides=0;p.stun=(n+4)*FRAME-this.age-1e-8
        }
      }
      return
    }
    if(n!==e.next)return;
    e.next+=3;
    if(p.step&&p.y>=KZ(6)){
      e.x+=KX(16)*e.dir;e.buried=true;e.surface=n+33
    }else if(e.x<=KX(188)&&e.dir<0||e.x>=KX(375)&&e.dir>0){
      e.dir=-e.dir
    }else e.x+=KX(n===10?22:6)*e.dir
  }
  encounterRolls(n){
    const id=this.room.id,q=this.rolls,e=this.foes[0];
    if(!e||n<4||this.intercept)return;
    // In the original these actors update between the ambient effects
    // and Kenrae. Preserve that ordering for subsequent encounters.
    if(e.cave){
      if(e.nest){
        for(const a of this.foes)this.nestStep(a,n)
      }else if(id===40){
        for(let i=0;i<this.foes.length;){
          const actor=this.foes[i];this.caveStep(actor,n);
          if(actor===this.foes[i])i++
        }
      }else for(let i=this.foes.length-1;i>=0;i--)this.caveStep(this.foes[i],n)
      for(const b of this.shots){
        if(b.caveAt==null||b.caveAt>=n||!b.life)continue;
        const target=this.foes.find(a=>{
          if(a.hp<=0||a.eaten||a.col<0||a.col>320)return false;
          const dx=(b.x/KX(1)-a.col)*a.dir,dz=Math.round((436-b.y)/2.2)-a.z;
          return a.drax&&a.ready?Math.abs(dx)<=26&&Math.abs(6-dz)<=12:
            a.type==='Razor'&&n>b.caveAt+1&&dx>=-20&&dx<=36&&dz>=-1&&dz<=11
        });
        if(target){target.eaten=true;target.next=n+1;b.life=0}
        else b.x+=b.vx*FRAME
      }
      if(q.jaws===n){
        const p=this.p,target=this.foes.find(a=>a.hp>0&&a.ready&&Math.abs((a.col-p.x/KX(1))*p.dir-64)<=20);
        if(target){target.eaten=true;target.next=n+1}
      }
    }else if(e.type==='Khoelmos'){
      this.khoelmosStep(e,n)
    }
    else if(e.type==='Zlorus'){
      this.zlorusStep(e,n)
    }else if(e.guardPost){
      this.guardStep(e,n)
    }else if(e.type==='Rolo'){
      this.roloStep(e,n)
    }else if(e.type==='Blinzx'){
      if(e.impact!=null){
        if(n===e.impact){
          this.hit(e,1);
          if(this.pack.length){
            this.foes.shift();this.spawn();q.reverse=!q.reverse;
            q.ready=n+2;q.swoop=null
          }
        }
        return
      }
      const first=q.ready??(id===56?6:8);
      if(n<first)return;
      if((n-first)%2===0){
        if(!q.swoop||n>=q.again){
          const d=(id===56?1:-1)*(q.reverse?-1:1);
          q.swoop=n;q.airX=this.p.x/KX(1)+d*(200+this.nextRandom(130));
          q.fire=2+this.nextRandom(3);q.diveSpeed=7+this.nextRandom(5);this.nextRandom(5000);
          q.again=n+34+4*(q.diveSpeed-7)
        }
        const t=(n-q.swoop)/2+1,d=(id===56?-1:1)*(q.reverse?-1:1);
        const x=q.airX+d*20*t,z=165-t*q.diveSpeed+t*(t-1)/2;
        if(this.nextRandom(2)&&t>2&&q.fire<4&&x>-10&&x<330){
          q.fire+=3+this.nextRandom(5);
          this.arcShot(n,x,z,3*d,-9,2);this.shots.at(-1).turnY=this.p.y-29*2.2
        }
        e.x=KX(x);e.y=KZ(z)
      }
      for(const b of this.shots){
        if(!b.life||b.loft==null)continue;
        const i=n-b.loft-1;
        if(i<1)continue;
        const dx=(b.origin-e.x)/KX(1)+i*10*b.side,dz=(e.y-b.alt)/2.2+i*10;
        if(Math.abs(dx)<=19&&dz>=-.001&&dz<=12.001){
          e.impact=n+1;b.life=0;break
        }
      }
    }else if(e.type==='Zombie'){
      this.zombieStep(e,n)
    }else if(e.type==='Cracouzak'){
      this.cracouzakStep(e,n)
    }else if(e.type==='Cervax'){
      if(e.bioHit!=null){
        const t=n-e.bioHit;
        if(!e.hp){
          if(n===e.retire-1)this.run.score+=e.rank;
          return
        }
        if(t<=2){
          q.cz=e.z=59;e.y=KZ(59);
          this.hit(e,1);return
        }
        e.bioHit=null;
        q.orient=q.home=q.dash=q.approach=undefined;
        q.scan=n+12;q.bolt=n
      }
      if(n<18){q.cx=n===4?0:270;q.cz=n===4?0:220-10*n}
      else if(n===18)q.cz=59;
      if(n===(q.approach??18)){
        if(!!this.nextRandom(2)===(n===18)){
          if(n===18){q.scan=n+13;q.bolt=n+1}
          else q.home=n
        }
        else q.orient=n
      }
      // Steer back toward a firing lane relative to the pilot.
      if(n>=q.home){
        const offset=q.cx-this.p.x/KX(1);
        const up=q.cz<59||q.cz===59&&(offset<=160||n>q.home);
        if(n>q.home&&q.cz===59&&offset>150){
          this.nextRandom(20);q.cz=60;q.scan=n+14;q.bolt=n+2;q.home=undefined
        }else{
          q.cz+=up?6:-6;
          if(offset!==160||!up)q.cx+=offset>160?-8:8
        }
      }else if(q.cz===60&&n>18)q.cz=59;
      if(n===q.scan){
        if(this.nextRandom(3)||q.bio&&q.bio.at<n){q.scan=n+12;q.bolt=n}
        else q.orient=n+1
      }
      if(n===q.bolt){
        // Cervax alternates its two launch tubes while hovering.
        this.arcShot(n,q.cx-(q.inner?36:17),67,-20,0,4);this.shots.at(-1).cervax=true;q.inner=!q.inner
      }
      if(n===q.orient){
        const direction=this.nextRandom(8);
        if(direction===2||direction===6)q.orient=n+1;
        else{
          q.dash=n+1;q.cx??=270;q.cz??=59;
          q.vx=[0,8,0,8,0,-8,0,-8][direction];
          q.vz=[6,6,0,-6,-6,-6,0,6][direction]
        }
      }
      if(n===q.dash){
        q.approach=n+5+this.nextRandom(20)
      }
      if(n>=q.dash&&n<q.approach){
        this.nextRandom(20);
        if(q.cx<10&&q.vx<0||q.cx>310&&q.vx>0)q.vx*=-1;
        if(q.cz<27&&q.vz<0||q.cz>147&&q.vz>0)q.vz*=-1;
        q.cx+=q.vx;q.cz+=q.vz
      }
      e.col=q.cx;e.z=q.cz;
      if(n>4){e.x=KX(q.cx);e.y=KZ(q.cz);e.dir=-1}
    }
  }
  // Areas with discrete movement use whole strides on pilot polls. Collision and
  // aiming see the landed foot. The renderer follows the stride between polls.
  pyramidPad(){return [113,116,119,122].includes(this.room.id)}
  wetlandSteps(){
    const id=this.room.id;
    return id<=29||!this.intercept&&id<=33||id>=34&&id<=49||id>=111&&id<=127&&(id!==126||this.p.form!==1)||id===129||id===130||!this.intercept&&(id>=50&&id<=110)
  }
  playerRolls(n){
    const p=this.p,q=this.rolls,id=this.room.id;
    if(q.portal){
      if(n===4||n===25||n===35)this.nextRandom(10);
      if(n===4){p.x=KX(96);p.y=KGround(this.room,p.x);p.dir=1}
      if(n<37)return;
      q.hero=n;q.portal=false
    }
    if(q.isaak){
      if(n===4)p.x=KX(132);
      if([4,25,35,37,39].includes(n))this.nextRandom(10);
      return
    }
    if(id===127||this.pyramidPad()&&!this.foes.length&&!this.pack.length){
      if(id===127){
        if(this.terminalIdle(n,2,224,14))q.transport=n
      }else if(q.transport==null&&p.form===1&&!p.air&&!p.move&&!p.attack&&!p.morph&&!q.strides&&
        p.x>=KX(224)&&p.x<KX(256)&&n%2===0&&(!p.step||this.time-p.step.at>2.5*FRAME)){
        q.transport=n;q.tap=0;sound.play('switch')
      }
      if(q.transport!=null){
        const t=n-q.transport;
        if(id!==127&&t===2){p.x=KX(240);p.step=null;this.burst(p.x,p.y-64,'#8af5ec',32)}
        if(!t||t>=2&&t<=12||t===29)this.nextRandom(10);
        return
      }
    }
    if(id===115){
      const twin=this.mirror();
      if(twin&&twin.boot==null&&n%2===1&&p.form===1&&!p.move&&!p.air&&!p.attack&&!p.morph&&!q.strides&&
        Math.abs(p.x-KX(80))<KX(16)&&(!p.step||this.time-p.step.at>4.5*FRAME)){
        p.x=KX(80);p.step=null;this.startMirror(twin)
      }
      if(twin?.boot!=null&&n<twin.sync+100){
        const t=n-twin.sync;
        if(!t||t===2)this.nextRandom(10);
        if(t===90){this.nextRandom(10);this.nextRandom(10)}
        q.hero=twin.sync+100;
        return
      }
      // During the eight-frame collapse the double runs its own two-frame clock.
      if(n>=q.hero&&twin?.boot!=null||n>=q.twinDown&&n<q.twinDown+8&&(n-q.twinDown)%2===0)this.nextRandom(10)
    }
    if(q.track)return this.trackRolls(n,q.track);
    if(q.belt||q.mini){
      if(n>=q.hero){
        this.nextRandom(10);q.hero=n+2;
        const t=n-q.compress;
        if(t>=0&&t<32&&t%8===0){this.nextRandom(8);this.nextRandom(10)}
      }
      return
    }
    if(n>=5&&(id>=48&&id<=52||id===67))this.nextRandom(10);
    if(this.presses.length&&!this.intercept&&n>=4)this.perimeterStep(n);
    if(id===28){this.wxStep(n);if(this.menu)return}
    if(n>=6&&p.odometer>0&&(this.room.device==='valve'||this.room.device==='pair')){
      const col=Math.round((this.room.pair?.[Number(p.x>500)]??this.room.x)/KX(1));
      if(this.terminalIdle(n,id===96?5:id===90&&p.x<500?2:3,col,16)){
        this.nextRandom(10);this.interact();
        if(this.menu){this.menu.link=n;this.menu.kind='valve'}
        return
      }
    }
    if(id===70&&this.done('stomach')&&!this.done('underworld')&&this.terminalIdle(n,4)){
      this.nextRandom(10);
      const m=this.panel(T(...this.room.name),T('POL4 offline. Connect to the underground lift?', 'ПОЛ4 отключён. Подключиться к подземному лифту?'),[
        [T('Connect','Подключиться'),()=>this.liftControl(m.line??this.nextRandom(8))],[T('Disconnect','Отключиться'),null]
      ]);
      m.link=n;
      return
    }
    if(id===61&&this.terminalIdle(n,4,191)){
      this.nextRandom(10);this.interact();
      if(this.menu)this.menu.link=n;
      return
    }
    if(id===67&&this.terminalIdle(n,3)){
      q.examLink=n;
      this.nextRandom(10);
      this.panel(T('Stalker exam','Экзамен Странника'),T('Connect to the test terminal?','Подключиться к терминалу?'),[
        [T('Connect','Подключиться'),()=>this.exam(0,0,true)],[T('Leave','Выйти'),null]],'exam');
      return
    }
    if(id===48&&!this.has(5)&&this.terminalIdle(n,3)){
      this.nextRandom(10);this.kafkaPanel(n);return
    }
    if(id===44&&q.hatchAt===n){
      q.breached=true;this.burst(KX(216),KZ(38),'#ffa952',23);sound.play('break');
      this.pack=['Drax','Drax','Drax'];
      while(this.pack.length){
        this.spawn();Object.assign(this.foes.at(-1),{col:216,z:38,next:n,x:KX(216),y:KZ(44)})
      }
    }
    if(q.boots&&n!==q.boots.at)return;
    if(this.room.device==='return')this.padStep(n);
    if(id===51)this.roloWave(n);
    this.encounterRolls(n);
    if(id===79||id===89)this.hypnotixStep(n);
    if(id===50||id===51)q.pilotX=p.x;
    if(this.presses.length)q.previous={x:p.x,y:p.y,form:p.form,dir:p.dir};
    if(q.cracScore?.at===n){
      this.run.score+=q.cracScore.points;
      if(this.pack.length)this.foes[0].retire=n+3+this.nextRandom(10)
    }
    if(q.defeatScore?.at===n)this.run.score+=q.defeatScore.points;
    if(q.listen!=null&&n>=q.listen+5){
      if(n===q.listen+5){p.x=KX(160);p.step=null;this.nextRandom(10)}
      return
    }
    if(n>=q.liftAt&&n>=q.hero){
      delete q.liftAt;q.hero=n+19;return
    }
    if(n>=q.hero||q.hit){
      if(q.pendingForm){p.form=q.pendingForm;q.pendingForm=null}
      const action=q.action;
      let t=n-q.started;
      if(q.forkCycle&&action==='fork'){
        const e=this.foes[0];
        if(t===7&&e?.type==='Vopapiersvp'&&p.dir===1&&p.x>=KX(84)&&p.x<=this.bossEdge()){
          e.counter=n+4;e.impact=null;e.next=e.counter
        }
        if(t===7&&(e?.type==='Harp'||e?.type==='Grouch'||e?.type==='Robodroop'||e?.type==='Zombie')&&e.hp){
          const dx=(e.x-p.x)*p.dir;
          if(dx>=KX(e.type==='Zombie'?32:34)&&dx<=KX(e.type==='Zombie'||e.type==='Robodroop'?80:76))e.pending=6
        }
        if(t===10&&this.pressed('attack','shift')){
          q.started=n;t=0;
          p.attack=p.lock=(n+12)*FRAME-this.age-1e-8
        }else if(t===12)q.forkCycle=false
      }
      if(q.axeCycle&&action==='axe'){
        if(t===10){
          const e=this.foes[0];
          if(e?.drax&&e.hp>0&&Math.abs((e.x-p.x)*p.dir-KX(57))<=KX(23)&&Math.abs(e.y-p.y+2.2*44)<55){
            e.eaten=true;e.next=n+1
          }
          if(e?.type==='Zombie')for(const b of this.shots){
            if(b.spore&&Math.abs((b.x-p.x)*p.dir-KX(57))<=KX(23)&&Math.abs(b.y-p.y+2.2*44)<55){
              b.cleared=n+3;this.burst(b.x,b.y,'#ffb86e',5)
            }
          }
          if((e?.type==='Chic'||e?.type==='Harp'||e?.type==='Zombie')&&Math.abs((e.x-p.x)*p.dir-KX(57))<=KX(23))e.pending=5;
          if(e?.type==='AK48'&&p.dir===1&&p.x>=KX(80)&&p.x<=this.bossEdge())e.cut=n+3;
          if(e?.type==='Khoelmos'&&p.dir===1&&p.x>=KX(151)&&p.x<=KX(215))e.pending=5
        }
        if(t===12&&this.pressed('attack','shift')){
          q.started=n-5;t=5;
          p.attack=p.lock=(n+10)*FRAME-this.age-1e-8
        }else if(t===15)q.axeCycle=false
      }
      if(action==='jupiter'&&t>=10&&t<=42&&(t-10)%4===0){
        this.nextRandom(85);this.nextRandom(16)
      }
      const roll=this.nextRandom(10);
      if(!roll&&id!==126&&p.form===1&&!p.air&&!p.swing&&p.move&&!p.hiccup&&this.has(35))p.hiccup=6*FRAME;
      // Z35 interrupts the next stride in the bubble chamber, two ticks after the roll.
      if(id===126&&p.form===1&&!p.air&&!p.swing&&p.move&&!p.hiccup&&n>4){
        const dx=p.move*KX(8);
        p.x+=dx;p.odometer+=dx*p.dir;p.walk+=Math.abs(dx)*.05;p.stride=1;
        p.step={at:this.time,dx,dy:0,dir:p.dir,length:2*FRAME};
        if(!roll&&this.has(35))q.hiccup=n+2;
        if(p.x>=KX(328)||p.x<=0){q.cross={at:n+1,side:p.move};q.crossing=n+1}
      }
      if(action==='jump'&&t===0)this.nextRandom(3);
      if((action==='axe'&&t===5||action==='fork'&&t===3)&&!this.nextRandom(3))this.nextRandom(3);
      if(action==='jupiter'&&t>=52&&t<=58)this.nextRandom(4);
      const changing=q.morph>0&&(!q.shift||n>=q.shift.at);
      const fast=q.landing===n+2&&p.arc?.drop!=null||q.airEntry&&n===4||n>=q.descent+2&&n<q.landing||n===q.tarEnd-1||(p.swing?.rail&&action==='fall'||n===q.touchdown)||q.entryHiccup&&n===4||changing&&!q.slowMorph||action==='jump'&&t<8&&n!==q.landing||action==='fork'&&t<12||
        action==='axe'&&(t<6||t>=12&&t<15)||(action==='flame'||action==='tail')&&t>=2&&t<11;
      q.hit=false;
      q.hero=n+(fast?1:p.guard?4:2);
      if(changing)q.morph--;
      if(this.drone)q.launch??=n+(p.guard?16:8)
    }
    if(!this.drone)q.launch=null;
    if(this.drone&&q.launch!=null&&n>=q.launch){
      const d=this.drone;
      // In the throne room Cyberstyx backs away for 16 frames. Flying
      // forward or recalling it reconnects the pilot after the docking run.
      if(d.sweep){
        this.sweepFlight(n,d);
        if(this.drone)this.nextRandom(2);
        return
      }
      if(d.final){
        const t=n-q.launch;
        if(t<16)d.x=p.x-p.dir*KX(4+t*2);
        else if(d.dock==null&&(d.recalled||this.vector()[0]===p.dir))d.dock=n;
        if(d.dock!=null){
          const f=n-d.dock;
          if(f===12){
            if(this.mode?.pick!=null)this.mode.pick=Math.max(this.mode.pick,n+11);
            this.recall(true);q.launch=null;return
          }
          d.x=p.x-p.dir*KX(f?30-f*2:34)
        }
      }
      if(n>=q.launch+16&&d.dock==null&&!this.vector().some(Boolean)){this.nextRandom(3);this.nextRandom(3)}
      this.nextRandom(2)
    }
  }
  // WX01 transfers use the same stream as encounters. A quick download
  // consumes the entire burst, while a confirmed keyboard transfer clocks it.
  wxTransfer(k,quick=false){
    this.acquire(k);
    const q=this.rolls;
    q.transfer=q.frame+37;q.sent=0;
    if(quick)this.wxBurst()
  }
  wxBurst(n=Infinity){
    const q=this.rolls;
    while(q.transfer!=null&&q.sent<24&&n>=q.transfer+q.sent){
      this.nextRandom(900);q.sent++;
      if(q.sent===24)delete q.transfer
    }
  }
  padStep(n){
    const q=this.rolls,p=this.p;
    // The pad polls once per three ticks. The first poll after the
    // confirmation locks out walking until the lift materializes.
    if(q.depart!=null){
      if(n>=q.depart-12&&n<q.depart)q.hero=q.depart;
      if(n===q.depart){
        q.shift={at:n,from:p.form};q.morph=8;
        p.morph=(q.depart+8)*FRAME-this.age-1e-8
      }
      return
    }
    if(p.move||p.air||p.attack||p.morph||q.strides||Math.abs(p.x-KX(159))>KX(14)){
      q.padIdle=q.padReady=null;return
    }
    q.padIdle??=n;
    if(n===q.padIdle+4)q.hero=n;
    if(n===q.padIdle+6){
      p.x=KX(159);p.step=null;q.padReady=n+4
    }
  }
  warp(){
    const q=this.rolls,p=this.p;
    if(q.depart!=null)return;
    if(!this.run.systems[0])return this.tell(T('Teleporter offline. Enable at floor 4.','Включи телепорты на этаже 4.'));
    const next=q.frame+1,ready=q.padReady??next;
    const poll=ready+3*Math.max(0,Math.ceil((next-ready)/3));
    q.depart=poll+12;q.strides=0;q.tap=0;
    p.x=KX(159);p.step=null;p.lock=(q.depart+8)*FRAME-this.age;
    this.keys.clear();sound.play('switch')
  }
  terminalIdle(n,delay=4,col=159,radius=14){
    const q=this.rolls,p=this.p;
    if(Math.abs(p.x-KX(col))>KX(radius)){q.wxAway=false;q.wxIdle=null;return false}
    if(q.wxAway||p.move||p.air||p.form!==1||p.attack||p.morph||q.strides){
      q.wxIdle=null;return false
    }
    q.wxIdle??=n;
    if(n-q.wxIdle<delay)return false;
    q.wxAway=true;p.x=KX(col);p.step=null;
    return true
  }
  wxStep(n){
    if(!this.terminalIdle(n))return;
    this.nextRandom(10);this.interact();
    if(this.menu)this.menu.link=n
  }
  kafkaPanel(link=this.rolls.frame,confirm=false){
    const q=this.rolls;
    q.wxAway=true;
    const title=T(...this.room.name),close=[T('Disconnect','Отключиться'),null];
    const copy=confirm?T('Install Cyberstyx 007 in Dino?','Установить разведчика Киберстикс 007 в Дино?'):
      T('Connect the Cyborg to the flight terminal?','Подключить Киборга к терминалу управления полётом?');
    const label=confirm?T('Download Z5','Загрузить Z5'):T('Connect','Подключиться');
    const m=this.panel(title,copy,[[label,()=>{
      if(!confirm)return this.kafkaPanel(link,true);
      const loading=this.panel(title,T('Z5 • Transferring flight control to Dino','Z5 • Передача управления разведчиком Дино'),[],'kafka');
      loading.link=link;loading.loading=true;loading.release=q.frame+1;
    }],close],'kafka');
    m.link=link;m.confirm=confirm
  }
  transferTick(n){
    const q=this.rolls,m=this.menu;
    this.nextRandom(10);
    if(!m.loading)return;
    // Key release starts the download. The animation samples the effects
    // stream 24 times, then hands control back on a three-frame poll.
    if(this.pressed('shift')){m.release=n+1;return}
    const elapsed=n-m.release;
    if(!m.installed&&elapsed>=1){
      if(m.kind==='exam')this.acquire(6);
      else{this.acquire(5);this.flag('kafka')}
      m.installed=true
    }
    if(elapsed>=32&&elapsed<56)this.nextRandom(900);
    m.progress=clamp(elapsed/60,0,1);
    if(elapsed>=60&&(n-m.link)%3===1){
      this.menu=null;this.keys.clear();this.nextRandom(10);q.hero=n+2;
      this.tell(m.kind==='exam'?T('Z6 installed • Dino + S for the shield','Z6 установлен • Щит Дино включается клавишей S'):T('Z5 installed • Dino + V to launch','Z5 установлен • Дино + V для запуска'))
    }
  }
  wxKey(m){
    const q=this.rolls;
    if(m.link!=null&&q.frame<m.link+6||q.transfer!=null)return;
    if(m.cursor===4){
      this.select(4);q.hero=q.frame+9;return
    }
    if(m.confirm!=null){
      if(!m.cursor)this.wxTransfer(m.confirm);
      this.menu=null;this.interact();return
    }
    const id=[41,35,21,64][m.cursor];
    const yes=T('Download','Загрузить'),no=T('Back','Назад');
    const panel=this.panel('WX01',m.options[m.cursor][0],[
      [yes,()=>this.wxTransfer(id,true)],[no,()=>this.interact()]],'wx');
    panel.confirm=id
  }
  acquire(k){
    if(!this.has(k)){this.pickup={id:k,t:this.time};this.run.gear.push(k);if(!['wx','kafka','exam'].includes(this.room.device))this.run.score+=100;sound.play('get')}
    this.tell('KYO Z'+k+'  ·  '+T(...KYO[k])+(k===41?T(' • Left and right reversed',' • Вправо и влево поменялись местами'):''))
  }
  enter(id,x){
    const r=this.room=Atlas[id],s=this.run,p=this.p;
    this.presses=({26:[101,222],30:[195,286],31:[50,134,207,294]}[id]||[]).map(col=>({col,x:KX(col),z:141,y:KZ(141)}));
    this.chargedAt=null;
    this.rolls={frame:-1,hero:4,lights:[7,8,9]};p.step=null;this.notes=null;
    if(!s.visits.includes(id))s.visits.push(id);
    this.probe=null;this.age=0;this.dropX=r.drop&&s.cleared.includes(id)?(id===25?KX(258):640):null;this.shots=[];this.sparks=[];this.mode=null;this.drone=null;this.menu=null;
    this.impacts=[];this.gromAttack=null;this.vents=new Map();this.barrel=null;
    this.message='';this.until=0;this.lastAction='';this.arrow=0;
    Object.assign(p,{charging:null,discharge:0,x,y:KFLOOR,vy:0,vx:0,air:false,move:0,arc:null,stride:0,odometer:0,attack:0,stun:0,lock:0,swing:null,inv:.7,guard:0,
      hiccup:0,hiccupLift:0});
    this.pack=s.cleared.includes(id)?[]:[...r.foes];this.foes=[];this.spawnWait=0;
    if(x===46){
      if(id===129)p.x=KX(6);
      if(id===126||id===128)p.x=KX(8);
      if(id===130||id===2)p.x=KX(2)
    }
    if(id===10&&!this.has(8))this.tell(T('Return to 009 for Jupiter Alpha. You will need it at the fifth pyramid.','Вернись на 009 за «Юпитером». Без него не пройти пятую пирамиду.'),8);
    if(id===1)this.tell(T('Kenrae online. Reach the city beyond the marsh.','Кенрай на связи. За болотами нас ждёт город.'),4);
    if(id===29)this.tell(T('Use ↑ ↓ to select a floor. Walk left or right to exit.','Выбери этаж стрелками ↑ ↓ и выйди влево или вправо.'),4);
    if(id===71)p.dir=-1;
    if(id===108)s.bulkhead??=3;
    this.bubble=id===126&&!this.has(99)?{x:500,y:KZ(130),col:160,z:130,fall:0}:null;
    if(id===128&&!this.done('arod'))this.finale();
    if(id===54)this.tell(T('Jump from the edge into the space boots','Прыгни с края к космоботинкам'),3);
    if(id===91&&airState(s.pressure).raised)this.flag('pressure');
    if(id===34&&x===500)p.x=310;
    if(id===14&&x<90)p.x=17;
    if(id===71)p.x=KX(282);
    if(id===54&&x>850)p.x=88;
    if(id===63&&x<100){
      p.jet=true;p.y=KZ(68);p.air=true;p.vy=0;
      this.rolls.boots={at:0,col:p.x/KX(1),z:68,dx:0,dz:0}
    }
    else{
      p.jet=false;p.y=KGround(r,p.x);
      if(p.y>555){const deck=r.decks.find(([,b])=>b>p.x)||r.decks.at(-1);p.x=clamp(p.x,deck[0]+4,deck[1]-4);p.y=deck[2]}
    }
    if(this.underRoof(p.x,p.y,p.form)&&!this.underRoof(p.x,p.y,3))p.form=3;
    this.intercept=false;this.pit=false;this.radarUntil=0;this.helmet=false;this.podX=id===107&&this.done('cap')?s.capX:null;
    this.targets=(r.targets||[]).map(([x,z,hp,loot])=>{
      const key=id+'-'+x;
      return {key,x:KX(x),y:KZ(z),hp:s.targets[key]??hp,loot,points:hp*5,
        bounds:hp===2?[-7,8,-9,6]:[-4,5,-6,6]}
    });
    // Buzzy guards the nests. Only the destructible nests count towards the exit.
    this.swarm=null;
    if(r.targets){
      this.pack=[];
      this.swarm={frame:-1,ready:0,source:-1,flame:-1,first:id===8?[14]:[13,11,9,6]}
    }
    this.spawn();
    if(id===42)this.spawn();
    this.jupiter=id===9&&s.jupiterDown&&!this.has(8)?{x:KX(111),y:KZ(25)}:null;
    this.crossfire=id===65?[{lane:0,z:36},{lane:1,z:68}]:null;
    if(this.crossfire)this.sweepStep(0,false);
    if(r.unknown)this.tell(T('Colony detected • count unknown','Колония • число врагов неизвестно'));
    this.edgeWait=.25;this.platformX=this.ferry();this.platformY=KZ(21);
  }
  spawn(){
    if(!this.pack.length)return;
    if(this.room.id===43)this.pack.push('Carryl');
    const type=this.pack.shift(),rank=KRank[type],aerial=['Gromlo','Buzzy','Drax','Blinzx','Rolo','Cervax','Boozl','Gosby'].includes(type);
    const staticGun=['XYL4','XYL5','XYLO1','Djabame','Blacky','Robodroop','Vopapiersvp','Sauron7','AK48','Skudar','Boozl','Termitator','POL4','Cervax'].includes(type);
    const max=type==='Double'?100:Math.round((type==='Robodroop'||rank>500?65:rank>160?42:rank>65?26:rank>20?16:10)*(1+.14*(this.run.level-1)));
    const anchor=({Djabame:772,Gromx:778,Rolo:253,Carryl:735,Blacky:847,Robodroop:772,
      Vopapiersvp:500,AK48:500,Sauron7:500,Boozl:500,Skudar:813,Polyglot:900,POL4:KX(this.intercept?330:60)})[type]||800;
    const x=this.p.x>540&&type!=='POL4'?1000-anchor:anchor;
    this.foes.push({type,rank,x,origin:x,y:aerial?244:KFLOOR-64,dir:x>this.p.x?-1:1,clock:0,aerial,staticGun,max,hp:max,
      fire:1.4,flash:0,delay:0,freeze:0,serial:0,form:1});
    if(type==='Rolo'||type==='Blinzx')Object.assign(this.foes.at(-1),{hp:1,max:1,rank:10});
    if(type==='Chic'){
      const hp=this.room.id===69?45:40;
      Object.assign(this.foes.at(-1),{hp,max:hp,rank:100})
    }
    if(type==='Termitator')Object.assign(this.foes.at(-1),{hp:3,max:3});
    if(type==='Vopapiersvp')Object.assign(this.foes.at(-1),{hp:24,max:24});
    if(type==='Grouch')Object.assign(this.foes.at(-1),{hp:55,max:55,rank:200});
    if(type==='Harp')Object.assign(this.foes.at(-1),{hp:36,max:36,rank:150});
    if(type==='Khoelmos')Object.assign(this.foes.at(-1),{hp:41,max:41,rank:500});
    if(['Gromx','Gromlo','Gromalin'].includes(type)){
      const id=this.room.id,i=this.room.foes.length-this.pack.length-1;
      const elder=type==='Gromalin',strong=({3:[1,2],5:[1],16:[2],17:[2,5]})[id]?.includes(i);
      const hp=elder?17:aerial?4:strong?9:6;
      const n=Math.floor(this.age/FRAME+1e-8);
      Object.assign(this.foes.at(-1),{grom:true,elder,strong,buried:true,rise:0,side:0,
        x:KX(elder?300:id===2?249:160),y:KZ(elder?25:17)-40,feet:KZ(elder?25:17),
        hp,max:hp,rank:elder?100:aerial?10:strong?30:20,phase:'start',next:i?n+1:elder?5:7})
    }
    if(type==='Carryl'&&(this.room.id<=35||this.room.id===43)||type==='Drax'&&(this.room.id<=38||this.room.id===44)){
      const e=this.foes.at(-1),col=e.dir<0?350:-30,z=this.room.id===34?61:this.room.id===43?84:45;
      Object.assign(e,{cave:true,nest:true,drax:type==='Drax',col,x:KX(col),z,y:KZ(z+15),rank:10,next:4})
    }
    if([39,40,42].includes(this.room.id)&&type==='Razor'||this.room.id===42&&type==='Carryl'){
      const e=this.foes.at(-1),col=e.dir<0?350:-30;
      Object.assign(e,{cave:true,rank:10,col,x:KX(col),z:3,y:KZ(8),next:Math.floor(this.age/FRAME)+4})
    }
    if(type.startsWith('XYL')){
      const [hp,rank]=type==='XYL4'?[5,50]:type==='XYL5'?[4,100]:[6,200];
      Object.assign(this.foes.at(-1),{hp,max:hp,rank})
    }
    if(['Harp','Chic','Grouch'].includes(type)){
      const col=this.p.x>KX(160)?14:type==='Grouch'?270:306;
      Object.assign(this.foes.at(-1),{guardPost:true,col,x:KX(col),y:KGround(this.room,KX(col))-64,next:6})
    }
    if(type==='Boozl')Object.assign(this.foes.at(-1),{hp:15,max:15});
    if(type==='Sauron7')Object.assign(this.foes.at(-1),{hp:20,max:20});
    if(type==='Cervax')Object.assign(this.foes.at(-1),{x:KX(270),y:KZ(180)});
    if(type==='Cracouzak')Object.assign(this.foes.at(-1),{hp:21,max:21,rank:50});
    // The pressure guard survives a zero counter. Count the last hit as 1 HP.
    if(type==='Cervax'&&this.room.id===89)Object.assign(this.foes.at(-1),{hp:11,max:11,rank:100});
    if(type==='Cervax'&&this.room.id===79)Object.assign(this.foes.at(-1),{hp:5,max:5,rank:50});
    if(type==='Zombie'){
      this.foes.at(-1).x=KX(330);
      const hp=({73:30,78:60,93:50,98:40,102:70})[this.room.id];
      if(hp)Object.assign(this.foes.at(-1),{hp,max:hp,rank:(hp-20)*5})
    }
    if(type==='POL4')this.foes.at(-1).clock=-(this.intercept?6:4)*FRAME;
    if(type==='Djabame')Object.assign(this.foes.at(-1),{
      x:KX(247),y:KZ(56),dir:-1,hp:16,max:16,rank:50,next:4
    });
  }
  burst(x,y,color,n=12){
    for(let i=0;i<n;i++){
      const a=Math.random()*6.28,v=60+Math.random()*220;
      this.sparks.push({x,y,dx:v*Math.cos(a),dy:v*Math.sin(a)-55,color,life:.25+Math.random()*.33})
    }
  }
  ferry(){
    const r=this.room;if(!r.platform)return -1000;
    if(this.rolls.skyLift)return this.rolls.skyLift.x;
    const f=Math.floor(this.age/(2*FRAME)+1e-8)%32;
    return KX(161+Math.abs(f-17)*6)
  }
  underRoof(x,y,form){
    const height=[0,62,59,49][form]*2.2;
    return this.room.ledges.some(([l,r,b,t])=>x+KX(6)>=l&&x-KX(6)<r&&y>t&&y-height<b-1)
  }
  hazard(h){return h[0]==='fire'?(this.vents.get(h[1])??.94):((this.age+h[3])%h[2])/h[2]}
  mirror(){
    const e=this.foes[0];return e?.type==='Double'?e:null
  }
  startMirror(e){
    if(e.boot!=null||this.p.air)return;
    if(this.p.x<KX(70)||this.p.x>=KX(90))return this.tell(this.weakness(e));
    e.boot=e.clock;e.sync=this.rolls.frame;e.x=1000-this.p.x;e.form=this.p.form;
    this.keys.clear();this.shots=[];this.until=0;sound.play('switch')
  }
  change(n){
    if(this.rolls.frame+1<this.rolls.salvoEnd){this.rolls.nextForm=n;return}
    if(this.rolls.transit||this.rolls.track||this.rolls.belt||this.rolls.mini||this.rolls.frame<this.rolls.hypnoEnd)return;
    const p=this.p;
    if(this.rolls.bio&&this.rolls.bio.held)return;
    const recover=this.probe?.resume;
    if((this.room.id===18||this.room.id===121)&&this.rolls.action==='jupiter'&&this.rolls.hero<this.rolls.started+68){
      this.rolls.nextForm=n;return
    }
    if(p.discharge>0||p.morph>0||(p.stun>0&&!(recover<=Math.floor(this.age/FRAME+1e-8)+2))||p.air||p.swing||this.drone||this.menu||p.form===n||p.charging)return;
    if(this.mirror()?.online)this.rolls.strides=0;
    if(this.wetlandSteps()&&this.rolls.strides>0||this.rolls.frame+1<this.rolls.remount){this.rolls.nextForm=n;return}
    if(this.underRoof(p.x,p.y,n))return this.tell(T('Low passage','Низкий проход'));
    if(n!==3&&this.room.id===91&&p.x>=714&&p.x<=880)return this.tell(T('Clear the hatch first','Сначала выезжай из-под затвора'));
    if(this.helmet){
      this.helmet=false;this.podX=p.x+KX(10);
      this.flag('cap');this.run.capX=this.podX;
      if(this.rolls.cap)this.rolls.cap.release=this.rolls.hero
      this.tell(T('Visor clear • move on','Обзор свободен • можно идти дальше'))
    }
    const r=this.rolls;
    r.morph=7;r.slowMorph=false;if(!this.room.targets&&this.room.id!==118||r.action!=='flame')r.action=null;p.morphLength=.24;
    if(this.mode?.type==='final'){
      if(p.guard)this.mode.shieldStored=true;
      r.slowMorph=n===2&&this.mode.shieldStored;
      if(n===2)this.mode.shieldStored=false
    }
    if(this.room.id===125&&p.guard)this.run.shieldStored=true;
    if((this.room.id===74||this.room.id===128)&&n===2&&this.run.shieldStored)r.slowMorph=true;
    if(n===2)this.run.shieldStored=false;
    const timed=Number.isFinite(this.bossEdge())||this.room.id===121||this.wetlandSteps();
    if(timed){
      const ready=this.wetlandSteps()?Math.max(r.arriving?(r.airEntry?7:6):0,(r.endBite||0)+2,r.gromFireEnd||0,r.volleyEnd||0,r.flameEnd||0):0;
      const at=Math.max(ready,r.hero,Math.floor(this.age/FRAME+1e-8)+1);
      r.shift={at,from:p.form,guard:p.guard,duration:r.slowMorph?14:7};
      if(this.wetlandSteps()){
        // Switching directly from a lofted shot to Dino passes through
        // the Cyborg stance for the two frames of cannon recovery.
        r.shift.to=n;r.shift.viaCyborg=this.room.id!==42&&this.room.id!==115&&p.form===3&&n===2&&(r.gromFireEnd===at||r.volleyEnd===at);
        // Finishing a bite while switching back to Cyborg crosses the
        // Tank stance for the last two recovery frames.
        r.shift.viaTank=(this.room.id>=34&&this.room.id<=43||this.room.id===81)&&p.form===2&&n===1&&r.endBite+2===at;
        if(r.shift.viaCyborg&&this.room.targets)r.shift.bridge=r.started+4
      }
      p.morph=(at+r.shift.duration)*FRAME-this.age-1e-8
    }else if(this.room.id===128){
      const stop=r.hero+(r.slowMorph?14:7);
      r.pendingForm=n;r.morphEnd=stop;r.shift={at:r.hero,from:p.form,duration:stop-r.hero};
      p.morph=stop*FRAME-this.age-1e-8;
      p.morphLength=p.morph;
      if(this.mode?.pick!=null)this.mode.pick=Math.max(this.mode.pick,stop+1)
    }else p.morph=.24;
    p.guard=0;p.oldForm=p.form;if(!r.shift?.to&&!r.pendingForm)p.form=n;p.lock=p.morph;p.attack=0;sound.play('switch');
    if(this.mirror()?.online)this.mirror().form=n;
    this.burst(p.x,p.y-78,'#8af5ec',22)
  }
  morphing(){
    const s=this.rolls.shift;
    if(!this.p.morph)return null;
    if(!s)return 1-this.p.morph/(this.p.morphLength||.24);
    return clamp((this.age/FRAME-s.at)/(s.duration||7),0,1)
  }
  bossEdge(){
    const edge=KBossEdge[this.room.id];
    return edge&&this.foes.some(e=>e.hp>0)?KX(edge):Infinity
  }
  sampleCombat(dir,dt){
    // DOS resolves attacks against the last completed step, not a partial stride.
    const p=this.p,edge=this.bossEdge();
    if(!Number.isFinite(edge)&&this.room.id!==121){this.probe=null;return dir}
    const q=this.probe??={},frame=Math.floor(this.age/FRAME+1e-8);
    const start=2*Math.floor((this.age-dt)/(2*FRAME)+1e-8);
    const change=this.rolls.shift;
    if(change&&frame>change.at+7)this.rolls.shift=null;
    if([81,94,113,116,118,119,121,122,125].includes(this.room.id)&&this.rolls.frame===frame)return dir;
    q.x=p.x;q.y=p.y;q.dir=p.dir;q.form=p.form;q.air=p.air;
    if(change&&frame<=change.at+7){
      q.form=frame<=change.at?change.from:0;q.walk=null;
      return 0
    }
    if([81,94,113,116,118,119,121,122,125].includes(this.room.id))return dir;
    if(p.arc)q.jump??={x:p.x,y:p.y,dir:p.arc.dir,start};
    if(q.jump){
      const j=q.jump,t=frame-j.start-2;
      if(t<=8){
        const [x,z]=jumpAt(t);
        q.x=j.x+j.dir*x;q.y=j.y-z;q.air=z>0;q.walk=null;
        return dir
      }
      q.jump=null
    }
    if(!dir||p.air||this.wetlandSteps()){q.walk=null;return dir}
    if(q.walk?.dir!==dir||q.walk.form!==p.form){
      const first=q.resume===frame?frame-2:start;
      q.walk={x:p.x,start:first,form:p.form,dir,turn:p.dir!==dir?8:0}
    }
    const w=q.walk,t=frame-w.start;
    const stride=KX(p.form===3?4:8);
    const count=Math.max(0,Math.floor((t-w.turn-1)/2));
    const steps=dir<0?count:Math.min(count,Math.max(0,Math.floor((edge-w.x)/stride)));
    q.x=w.x+dir*stride*steps;
    q.dir=w.turn&&t<=6?-dir:dir;
    // Complete the pivot in place. Facing changes during the last two frames.
    if(w.turn&&t<=w.turn){p.dir=q.dir;return 0}
    return dir
  }
  touches(x,y,hw=0,hh=0,p=this.p){
    const dx=(x-p.x)*p.dir,dy=p.y-y;
    return KBody[p.form].some(([l,r,b,t])=>dx+hw>=l&&dx-hw<=r&&dy+hh>=b&&dy-hh<=t)
  }
  damage(amount,timed=false,source=null){
    const p=this.p,q=this.probe,r=this.rolls;
    if(this.menu||!timed&&p.inv>0||(!timed||!q)&&p.guard>0)return;
    const frame=Math.floor(this.age/FRAME+1e-8);
    const t=frame-r.started;
    if(timed&&q&&r.action==='jupiter'&&t>=51&&t<=60){this.burst(p.x,p.y-84,'#fff4ad',12);return}
    const breathing=timed&&q&&r.action==='flame'&&frame>r.started&&frame<r.started+12;
    if(timed){
      if(q?.form===0||q&&(r.hit||r.burnHit===frame))return;
      if(this.barrel?.loft>=frame){
        this.barrel=null;p.lock=(frame+4)*FRAME-this.age-1e-7
      }
      const s=r.shift;
      if(s&&frame<=s.at){
        p.form=s.from;r.shift=null;r.morph=0;p.lock=p.morph=0
      }
      p.guard=0;
      if(this.room.id===122){
        r.strides=0;p.attack=0;r.hypnoEnd=null;p.lock=0
      }
      if(q&&!breathing){
        if(this.room.id===121&&r.action==='jupiter')p.discharge=p.attack=p.lock=0;
        if(r.forkCycle||r.axeCycle){r.axeCycle=r.forkCycle=false;r.strides=0;p.attack=0;p.lock=(frame+4)*FRAME-this.age-1e-8}
        if(source==='AK48'||this.room.id===113)r.strides=0;
        if(this.room.id===113)r.queuedAim=null;
        if(source==='Blacky'){
          r.strides=0;
          if(r.action==='bite'){r.jaws=r.endBite=null;r.action=null;p.attack=0}
        }
        if(['axe','fork','tail','flame','jupiter'].includes(r.action))r.action=null;
        if(r.mountSwing?.at>frame)r.mountSwing=null;
        if(r.launcher?.at>=frame)r.launcher=null;
        if(r.mountShell?.start>=frame)r.mountShell=null;
        const stride=KX(p.form===3?4:8);
        const knock=!source||source==='Blacky'||source==='Termitator';
        const dir=this.room.id===121?this.foes[0]?.punchDir||-1:-1;
        if(!p.air)p.x=q.x+(knock&&q.x+dir*stride>0?dir*stride:0);
        p.dir=q.dir;q.walk=null;q.resume=frame+4
      }
    }
    // A flame already in progress keeps its cadence, even when Dino takes damage.
    if(breathing)r.burnHit=frame;else r.hit=true;
    p.hp=Math.max(0,p.hp-Math.round(amount*(.86+this.run.level*.14)));
    if(!timed)p.inv=.93;
    if(!breathing)p.stun=source==='vent'?(frame+2)*FRAME-this.age-1e-9:timed&&q?(frame+4)*FRAME-this.age-1e-9:.15;
    sound.play('hurt');this.burst(p.x,p.y-76,'#ff6535');
    if(!p.hp)this.lose()
  }
  lose(){
    this.p.hp=0;this.drone=null;
    const last=KSave();
    this.panel('ALOG 11',T('Signal lost.','Связь потеряна.'),[
      ...(last?[[T('Restore station save','Загрузить станцию'),'load']]:[]),
      [T('Restart expedition','Начать заново'),'restart'],[T('Main menu','В меню'),'home']],'end')
  }
  panel(title,copy,options,kind='panel'){
    this.keys.clear();this.menu={title,copy,options,cursor:0,kind};return this.menu
  }
  select(i){
    const option=this.menu?.options[i];if(!option)return;
    if(this.menu.kind==='wx')this.wxBurst();
    if(this.menu.kind==='valve'){
      // The control panel returns on its next three-frame polling cycle.
      const q=this.rolls,start=this.menu.link;
      q.valvePause=q.frame+2;
      q.hero=start+1+3*Math.ceil((q.valvePause-start)/3)
    }
    this.menu=null;this.keys.clear();sound.play('tap');
    if(typeof option[1]==='function')option[1]();else if(option[1])this.command=option[1]
  }
  cancel(){
    if(this.menu?.kind==='exam'&&this.menu.loading)return true;
    if(this.menu?.kind==='manifold')return true;
    if(this.menu?.kind==='valve'){this.select(1);return true}
    if(this.menu?.kind==='end')return false;
    if(this.menu?.kind==='kafka'&&this.menu.loading)return true;
    if(this.menu?.kind==='wx')this.wxBurst();
    if(this.menu){this.menu=null;this.keys.clear();return true}
    if(this.drone){this.recall();return true}
    return false
  }
  pressed(...k){return k.some(code=>this.keys.has(code))}
  key(code,down){
    const test=this.menu;
    if(test?.kind==='piano'||test?.kind==='exam'||test?.kind==='manifold'||test?.kind==='valve'||this.room.id===70&&test?.kind==='panel'){
      if(test.loading)return;
      if(code==='shift'){
        if(down)test.held=true;
        else if(test.held)this.select(test.cursor);
        return
      }
    }
    if(!down){this.keys.delete(code);if(['shift','sw','se','attack','down'].includes(code))this.rolls.connected=false;if(code==='down'||code==='shift')this.cycled=false;return}
    if(this.menu){
      const m=this.menu,l=m.options.length;
      if(this.room.id===61&&m.kind==='panel'&&code==='shift'){
        if(m.link==null||this.rolls.frame>=m.link+8)this.select(m.cursor);
        return
      }
      if(m.kind==='kafka'){
        if(m.loading)return;
        if(code==='shift'){
          this.select(m.cursor);
          if(this.menu?.loading)this.keys.add(code);
          return
        }
      }
      if(m.kind==='wx'&&code==='shift')return this.wxKey(m);
      if(['up','left','right','down'].includes(code))m.cursor=(m.cursor+(code==='up'||code==='left'?-1:1)+l)%l;
      if(['use','attack','jump'].includes(code))this.select(m.cursor);
      if(m.kind==='piano'&&+code>=1&&+code<=7)this.select(+code-1);
      return
    }
    if(this.rolls.transit||this.rolls.transport!=null||(this.rolls.track||this.rolls.isaak)&&!['left','right'].includes(code))return;
    if(this.keys.has(code))return;
    if(this.rolls.depart!=null||this.rolls.padEntry&&this.rolls.frame<15)return;
    if(this.room.device==='return'&&this.rolls.padReady!=null&&(code==='shift'||code==='attack'))return this.warp();
    this.keys.add(code);
    if(!this.drone&&this.wetlandSteps()&&(code==='right'||code==='left')&&!this.pressed('shift','attack'))this.rolls.tap=code==='right'?1:-1;
    if(this.drone){
      if(code==='use'||code==='scout')this.recall();
      if(code==='attack'&&!this.drone.sweep)this.dronePulse();
      return
    }
    const mirror=this.mirror();
    if(mirror&&!mirror.online){
      if(mirror.boot!=null)return;
      if(code==='attack'||code==='use')return this.startMirror(mirror)
    }
    if(['1','2','3'].includes(code)){this.change(+code);return}
    if(this.helmet){
      if((code==='down'&&this.pressed('shift'))||(code==='shift'&&this.pressed('down')))this.change(3);
      return
    }
    if(code==='use'){this.interact();return}
    if(code==='scout'){this.scout();return}
    if(code==='radar'){this.radar();return}
    if(this.p.jet)return;
    if(['punch','shield','hypno','jupiter','fork','cable','tail','torpedo','flame'].includes(code)){
      const form={punch:1,shield:2,hypno:2,jupiter:1,fork:1,cable:1,tail:2,torpedo:3,flame:2}[code];
      if(this.p.form!==form)return this.tell(MachineNames()[form-1]+'  ·  '+form);
      this.action(code);return
    }
    if(code==='jump'){this.action('jump');return}
    if(['up','down'].includes(code)&&!this.pressed('shift','attack')){
      if(this.room.id===29){
        const f=this.run.floor+(code==='up'?1:-1);
        if(f< -1||f>4)return this.tell(T('End of shaft','Конец шахты'));
        if(f===-1&&!this.done('underworld'))return this.tell(T('Stalker authorization required','Требуется допуск Странника'));
        this.run.floor=f;
        // The lift polls the controls every third tick. A trip suspends
        // the next pilot update for nineteen ticks.
        const q=this.rolls;
        q.liftAt=q.padEntry?3*Math.ceil((q.frame+(code==='up'?2:0))/3):1+3*Math.ceil(q.frame/3);sound.play('switch');this.tell(this.floorText());return
      }
      if(this.room.device!=='branch'&&this.room[code]&&Math.abs(this.p.x-this.room.x)<114){this.vertical(code);return}
      if(code==='up'&&this.p.form===1){this.action('jump');return}
    }
    if(code==='attack'||(['left','right','up','down','nw','ne','sw','se'].includes(code)&&this.pressed('shift')))this.directional()
  }
  vector(){
    const invert=this.has(41)&&!this.drone?-1:1;
    return [invert*(Number(this.pressed('right','ne','se'))-Number(this.pressed('left','nw','sw'))),
      Number(this.pressed('down','sw','se'))-Number(this.pressed('up','nw','ne'))]
  }
  directional(){
    // A held direction is sampled on the first poll after the morph finishes.
    if(this.rolls.hero<=this.rolls.morphEnd)return;
    let [x,y]=this.rolls.queuedAim||this.vector(),p=this.p;
    if(!x&&!y&&!this.pressed('attack'))return;
    const q=this.rolls;
    if(this.room.id===59&&this.age<(q.landing+2)*FRAME-1e-8)return;
    if((this.room.id===60||this.room.id===80||this.room.id===86)&&(p.air||q.frame<q.landing))return;
    if(q.arriving&&q.frame<5||q.strides>0||(this.room.id===43||this.room.id===103||this.room.id===109)&&q.turn&&this.age<(q.turn.at+8)*FRAME-1e-8||q.frame<q.tarEnd||q.frame<q.landing&&q.descent!=null||this.wetlandSteps()&&q.shift&&q.frame<q.shift.at+(q.shift.duration||7)){q.queuedAim=[x,y];return}
    this.rolls.queuedAim=null;
    if(!x&&y===1){if(!this.cycled){this.cycled=true;this.change(p.form%3+1)}return}
    if(p.form===1){
      if(y>0&&x===-p.dir){
        if(this.room.device==='alog'&&Math.abs(p.x-this.room.x)<108&&!p.air){
          if(!p.charging&&!q.connected){
            q.connected=true;p.charging={at:q.hero};
            this.tell(T('ALOG • Recharging…','ALOG • Зарядка…'),8)
          }
          return
        }
        if(this.room.device)return this.interact();
        return this.tell(T('Connect under an ALOG 11 or at a console','Подключайся под ALOG 11 или у пульта'))
      }
      if(y<0&&x===0)return this.action('jump');
      if(y<0&&x)return this.action(x===p.dir?'jupiter':'cable',p.dir);
      if(y>0)return this.action('fork',p.dir);
      if(x)return this.action(x===p.dir?'axe':'punch',p.dir);
      return this.action(this.has(1)?'axe':'punch',p.dir)
    }
    if(p.form===2){
      if(x&&y<0)return x===-p.dir?this.scout():this.action('hypno');
      if(x&&y>0)return this.action(x===p.dir?'shield':'tail');
      if(y<0)return this.action('flame');
      return this.action(x===-p.dir?'tail':'bite')
    }
    if(y>0&&x){
      if(this.mirror()?.online){
        if(this.has(41))return this.action('torpedo',x);
        return x===p.dir?this.action('torpedo'):this.radar()
      }
      return x===-p.dir?this.radar():this.action('torpedo')
    }
    const turn=x&&x!==p.dir;
    if(x)p.dir=x;
    return this.action('cannon',x,y,turn)
  }
  radar(){
    if(this.mode?.type==='final'&&this.p.lock>0)return;
    if(this.p.form!==3||!this.has(21))return this.tell(T('Tank • Requires radar Z21','Танк • Нужен радар Z21'));
    if(this.mode?.type==='final'){this.answer('radar',this.rolls.hero);sound.play('pulse');return}
    sound.play('pulse');this.radarUntil=this.time+6;
    this.tell(this.done('stomach')?'POL4   ×':'Z21   /   POL4   •   '+T('Floor ','Этаж ')+this.patrol(),4)
  }
  action(kind,x=0,y=0,turn=false){
    if(this.rolls.transit||this.rolls.track||this.rolls.belt||this.rolls.mini||this.rolls.frame<this.rolls.hypnoEnd)return;
    const p=this.p,r=this.room;
    const recovering=this.probe?.resume<=this.rolls.frame+(this.pressed('attack','shift')?1:2);
    if(this.helmet||p.lock>0||p.stun>0&&!recovering||p.swing||p.charging||this.menu||this.drone)return;
    const twin=this.mirror();
    if(twin&&!twin.online&&twin.boot!=null)return;
    const gear={axe:1,cable:2,torpedo:3,shield:6,hypno:7,jupiter:8}[kind];
    if(gear&&!this.has(gear))return this.tell(T('Requires ','Нужен ')+ 'KYO Z'+gear);
    if(kind==='jump'){
      if(p.form!==1||p.air||this.rolls.frame<this.rolls.landing)return;
      if(r.id===110)return this.tell(this.hint());
      if(this.underRoof(p.x,p.y-18,1)||r.id===91&&!this.done('pressure'))return this.tell(T('Not enough headroom','Низкий потолок'));
      if(p.dir>0&&p.x+KX(129)>this.bossEdge())return this.tell(T('No room to land','Нет места для приземления'));
      if(r.id===21&&!this.rolls.riding&&p.dir>0&&p.y>KZ(62)&&p.x>=KX(40))return this.tell(T('Jump from the back of Zlorus','Прыгай со спины Злоруса'));
      const ferry=r.platform&&Math.abs(p.x-this.platformX)<55;
      if(this.wetlandSteps()){
        const at=this.rolls.hero;
        if(this.rolls.riding){
          this.rolls.riding=false;
          this.foes[0].carrying=true
        }
        if(this.rolls.frame>=this.rolls.landing)this.rolls.descent=undefined;
        this.rolls.landing=at+8;
        p.arc={at,x:p.x,start:p.y,dir:p.dir}
      }else p.arc=r.platform?null:{frame:0,dir:p.dir,start:p.y};
      if(this.mode?.type==='final')p.arc.poll=this.rolls.hero;
      p.vy=ferry?-745:-579;p.air=true;p.vx=p.dir*(ferry?272:503);p.lock=.2;sound.play('jump');
    }else if(kind==='cable'){
      if(p.form!==1)return;
      if(r.id===128&&this.mode){
        p.hook=.54;p.lock=.54;this.lastAction=kind;this.answer(kind,this.rolls.hero);sound.play('dash');return
      }
      if((((r.id===37||r.id===38)&&p.dir===1)||r.id===43&&p.dir===-1)&&p.y===KZ(3)&&this.catchRail(true)){
        p.swing.slack=11;p.swing.rise=49;
        return
      }
      if(r.id===23&&p.dir===1&&p.y===KZ(33)){
        if(this.catchRail(true))return;
        return this.tell(T('Step closer to the rail','Подойди ближе к балке'))
      }
      if(r.id===15&&p.dir===1){
        if(p.arc){p.arc.grab=true;return}
        if(p.air&&this.catchRail())return;
        return this.tell(T('Jump first • press G over the gap','Сначала прыгни • нажми G над разломом'))
      }
      if(r.id===101&&p.dir===-1&&!p.air&&p.y===KZ(40)&&this.catchRail(true))return;
      if(r.id===110){
        if(!this.has(7)||!this.has(8))return this.tell('KYO  Z7 • Z8');
        if(p.dir===1&&!p.air&&p.y===KZ(14)&&this.catchRail(true))return;
        return this.tell(this.hint())
      }
      if(((r.id===55||r.id===58)&&p.y>=KZ(22)||r.id>=74&&r.id<=76&&p.y>=KZ(51))&&p.dir===1&&!p.air){
        if(this.catchRail(true))return;
        return this.tell(T('Step closer to the rail','Подойди ближе к балке'))
      }
      if(!r.cable&&!r.ledges.length&&r.device!=='hatch'&&![58,74,76].includes(r.id))return this.tell(T('No magnetic rail overhead','Наверху нет магнитной балки'));
      if(r.device==='hatch'){
        if(!this.done('latch')||Math.abs(p.x-KX(159))>KX(20))return this.tell(this.latchHint());
        const at=this.rolls.hero;
        p.swing={shaft:true,rail:155,at,anchor:p.x+KX(16)*p.dir,slack:8,rise:56};
        p.lock=(at+63)*FRAME-this.age;p.step=null;p.move=0;
        this.until=0;sound.play('dash');return
      }
      p.dir=x||p.dir;
      const target=r.decks.find(([l,b,h])=>h<p.y-105&&(p.dir>0?l>p.x&&l-p.x<407:b<p.x&&p.x-b<407));
      let to=target?clamp((target[0]+target[1])/2,40,960):clamp(p.x+p.dir*(r.cable?607:428),30,970);
      p.swing={from:p.x,start:p.y,to,end:Math.min(KGround(r,to),425),t:0};p.lock=1.09;sound.play('dash');
    }else if(kind==='shield'){
      if(p.form!==2)return this.tell(T('Select Dino','Выбери Дино'));
      if(p.guard&&this.mode?.type!=='final')return;
      if(r.id===71)this.run.shieldStored=true;
      p.guard=1;this.rolls.guardedAt=this.rolls.hero;p.lock=.2;sound.play('switch')
    }else{
      if(kind==='hypno'&&p.form!==2||kind==='jupiter'&&p.form!==1)return;
      p.guard=0;
      if(twin?.online&&kind==='torpedo'){
        const inverted=this.has(41);
        // Both launchers receive the command. The inverter separates the two diagonals.
        const own=!inverted||!x||x===p.dir,enemy=!inverted||!own;
        const at=this.rolls.hero;
        this.rolls.volleyEnd=at+14;
        p.lock=(at+14)*FRAME-this.age-1e-8;
        twin.launch={at:at+6,own,enemy};
        if(own){this.lastAction=kind;p.attack=p.animLength=.54}
        if(enemy){twin.attack=twin.animLength=.54;twin.action=kind}
        sound.play('switch');return
      }
      const missile=kind==='torpedo',gun=kind==='cannon',hyp=kind==='hypno';
      p.lock=({punch:.26,fork:.39,axe:.49,tail:.35,bite:.42,flame:.19,cannon:.25,torpedo:.91,hypno:.62,jupiter:.72})[kind]||.25;
      if(this.has(99)&&this.mode)p.lock*=.76;
      if(hyp&&this.mode?.type==='final')p.lock=(this.rolls.hero+4)*FRAME-this.age;
      if((kind==='flame'||kind==='tail')&&this.mode?.type==='final')p.lock=(this.rolls.hero+11)*FRAME-this.age;
      p.attack=Math.min(.31,p.lock);p.animLength=p.attack;
      if(missile||gun||hyp){
        let angle=y<0?(x?(r.id===118?-.57:-.60):-Math.PI/2):0;
        p.angle=angle;const dx=Math.cos(angle)*p.dir,dy=Math.sin(angle);
        if((r.id===79||r.id===89)&&hyp){
          const q=this.rolls,at=q.hero;
          q.bio={at,dir:p.dir,held:this.pressed('shift','attack')};
          p.attack=p.lock=p.animLength=(at+4)*FRAME-this.age-1e-8
        }else if((r.id===44||r.id===108||r.id===115)&&missile){
          const at=this.rolls.hero;
          this.rolls.volleyEnd=at+14;
          p.attack=p.animLength=p.lock=(at+14)*FRAME-this.age-1e-8;
          this.barrel={at:(at+6)*FRAME,breach:at+6,kind,x:p.x+KX(5)*p.dir,y:p.y-49*2.2,
            vx:p.dir*KX(4)/FRAME,vy:0,life:2,owner:true}
        }else if(r.id===32&&missile){
          const q=this.rolls;
          q.airlockLaunch=q.hero+6;q.volleyEnd=q.hero+14;
          p.attack=p.animLength=p.lock=q.volleyEnd*FRAME-this.age-1e-8
        }else if(r.id===25&&missile){
          const at=this.rolls.hero;
          p.attack=p.animLength=p.lock=(at+14)*FRAME-this.age-1e-8;
          this.barrel={at:(at+6)*FRAME,kind,x:p.x+KX(5)*p.dir,y:p.y-49*2.2,
            vx:p.dir*KX(15)/FRAME,vy:0,life:2,hit:18,owner:true}
        }else if(r.id===122&&hyp||r.id===121&&missile){
          const at=this.rolls.hero+(hyp?2:6);
          if(hyp){
            this.rolls.hypnoEnd=at+58;
            p.attack=p.animLength=p.lock=this.rolls.hypnoEnd*FRAME-this.age-1e-8
          }
          this.rolls.launcher={kind,at,dir:p.dir,x:p.x+KX(hyp?31:5)*p.dir,y:p.y-2.2*(hyp?52:49)};
        }else if(gun&&!y&&(r.id>=36&&r.id<=42||r.id===44||r.id===118)){
          const at=this.rolls.hero;
          p.attack=p.animLength=p.lock=(at+6)*FRAME-this.age-1e-7;
          this.rolls.volleyEnd=at+6;
          this.shots.push({kind,caveAt:at,x:p.x+KX(22)*p.dir,y:p.y-66,vx:KX(15)*p.dir/FRAME,vy:0,hit:1,life:2,owner:true})
        }else if(gun&&!y&&[22,23,25,129].includes(r.id)){
          const at=this.rolls.hero;
          p.attack=p.animLength=p.lock=(at+6)*FRAME-this.age-1e-7;
          this.shots.push({kind,bank:r.id===129,at,sentryAt:r.id===129?null:at,
            x:p.x+KX(22)*p.dir,y:p.y-66,vx:KX(15)*p.dir/FRAME,vy:0,
            hit:1,life:2,owner:true})
        }else if(gun&&r.id===126&&!x&&y<0){
          const at=this.rolls.hero;
          this.rolls.salvoEnd=at+14;
          p.attack=p.animLength=p.lock=(at+6)*FRAME-this.age-1e-8;
          this.shots.push({kind,loft99:at+4,x:p.x-KX(4)*p.dir,y:p.y-2.2*52,vx:0,vy:-22/FRAME,life:1,owner:true})
        }else if(gun&&(r.id===33||r.id===50||r.id===51||r.id===56||r.id===57||r.id===118||r.targets||this.foes[0]?.type==='Gromlo')&&y<0){
          const side=x?p.dir:0,start=this.rolls.hero+(turn?8:0);
          const at=start+(side?2:4);
          p.attack=p.animLength=p.lock=(start+6)*FRAME-this.age-1e-8;
          const repeated=this.rolls.previousLoft===at-6;
          if(r.targets||r.id===118)this.rolls.volleyEnd=start+8;
          this.rolls.previousLoft=at;
          this.barrel={at:at*FRAME,loft:at,repeated,kind,x:p.x+KX((side?10:-4)*p.dir),y:p.y-(side?42:52)*2.2,
            vx:side*KX(10)/FRAME,vy:-22/FRAME,side,life:2,hit:1,owner:true}
        }else this.shots.push({kind,x:p.x+dx*48,y:p.y-65+dy*42,vx:dx*(missile?493:735),vy:dy*735,
          life:2,hit:missile?18:hyp?9:5,owner:true});
        sound.play(missile?'break':'shot')
      }else{
        const reach={punch:117,axe:161,fork:217,tail:255,bite:209,flame:268,jupiter:345}[kind],dir=kind==='tail'?-p.dir:p.dir;
        sound.play(kind==='flame'||kind==='tail'?'fire':kind==='jupiter'?'pulse':'axe');
        if(this.foes[0]?.grom){
          const start=this.rolls.hero,aim=this.gromAim(this.foes[0],kind);
          const swing={kind,at:start+aim.frames};
          if(kind==='bite')this.rolls.endBite=start+aim.period;
          if(kind==='jupiter'&&this.room.id===18){
            this.rolls.z8=start;p.discharge=54*FRAME
          }
          if(this.gromAttack)this.gromAttack.follow=swing;else this.gromAttack=swing;
          p.attack=p.animLength=p.lock=(start+aim.period)*FRAME-this.age-1e-7
        }
        if(kind==='bite'&&(r.id===34||r.id===35||r.id===42||r.id===43||r.id===81)){
          const q=this.rolls;
          q.jaws=q.hero+8;q.endBite=q.hero+12;
          p.attack=p.animLength=p.lock=q.endBite*FRAME-this.age-1e-7
        }
        if(kind==='flame'&&r.id===118){
          const at=this.rolls.hero;
          this.rolls.flameEnd=at+13;
          p.attack=p.animLength=p.lock=(at+13)*FRAME-this.age-1e-8
        }
        if(kind==='flame'&&(this.swarm||r.id===89)){
          // The next input poll starts the 13-frame cycle, even when held.
          const start=this.rolls?.hero??Math.floor(this.age/FRAME+1e-8)+1;
          p.attack=p.animLength=p.lock=(start+13)*FRAME-this.age-1e-7;
          if(this.swarm)this.swarm.flame=start+8;
          this.rolls.flameEnd=start+13
        }
        if((r.id===103||r.id===109||r.id===121)&&kind==='jupiter'){
          const start=this.rolls.z8=this.rolls.hero;
          p.attack=p.animLength=p.lock=(start+68)*FRAME-this.age-1e-8;
          p.discharge=54*FRAME
        }
        if(r.id===85&&kind==='fork'){
          this.rolls.forkCycle=true;
          p.attack=p.animLength=p.lock=(this.rolls.hero+12)*FRAME-this.age-1e-8
        }
        for(let e of this.foes){
          const dx=(e.x-p.x)*dir;
          if(e.type==='Blacky'&&kind==='bite'||(r.id===103||r.id===109||r.id===121)&&kind==='jupiter')continue;
          if((e.type==='Harp'||e.type==='Vopapiersvp'||e.type==='Grouch'||e.type==='Robodroop'||e.type==='Zombie')&&kind==='fork'){
            this.rolls.forkCycle=true;
            p.attack=p.animLength=p.lock=(this.rolls.hero+12)*FRAME-this.age-1e-8;
            continue
          }
          if((e.type==='Khoelmos'||e.type==='Chic'||e.type==='AK48'||e.type==='Zombie'||e.type==='Harp'&&r.id===60||e.drax)&&kind==='axe'){
            this.rolls.axeCycle=true;
            p.attack=p.animLength=p.lock=(this.rolls.hero+15)*FRAME-this.age-1e-8;
            continue
          }
          if(e.type==='Djabame'){
            const start=this.rolls.hero,[,,,,frames,period]=KReach[kind]||KReach.punch;
            const swing={kind,dir,at:start+frames};
            if(e.melee)e.melee.follow=swing;else e.melee=swing;
            p.attack=p.animLength=p.lock=(start+period)*FRAME-this.age-1e-7;continue
          }
          if(e.type==='Sauron7'&&['axe','fork'].includes(kind)){
            this.rolls[kind+'Cycle']=true;
            p.attack=p.animLength=p.lock=(this.rolls.hero+(kind==='axe'?15:12))*FRAME-this.age-1e-7;
            continue
          }
          if(e.type==='Gosby'&&kind==='flame'){
            e.breath=this.rolls.hero+8;
            p.attack=p.animLength=p.lock=(this.rolls.hero+13)*FRAME-this.age-1e-7;
            continue
          }
          if(e.type==='Skudar'&&kind==='jupiter'){
            const start=this.rolls.z8=this.rolls.hero;
            p.attack=p.animLength=p.lock=(start+68)*FRAME-this.age;
            p.discharge=54*FRAME;continue
          }
          if(e.type==='Buzzy'||e.grom||(e.nest||e.type==='Carryl')&&kind==='bite')continue;
          if(dx>=-46&&dx<reach+39&&Math.abs(e.y-(p.y-93))<(kind==='flame'||kind==='jupiter'?176:118))
            this.strike(e,kind,({punch:7,axe:11,fork:6,tail:7,bite:12,flame:5,jupiter:21})[kind])
        }
        if((kind==='axe'||kind==='fork')&&r.id!==12){
          this.shots=this.shots.filter(b=>b.owner||b.timed||b.bank||b.execution||Math.abs(b.x-p.x)>reach)
        }
      }
    }
    if(r.id===118&&p.dir>0){
      const boss=this.foes[0],x=p.x/KX(1),start=this.rolls.hero;
      // The two launchers can be destroyed before hitting the heart.
      if(boss&&kind==='cannon'&&!y){
        const at=start+3+Math.ceil((155-x)/15);
        this.rolls.mountShell={start,at}
      }else if(kind==='bite'&&x>=129&&x<=149)this.rolls.mountSwing={key:'lowerHit',at:start+9};
      else if((kind==='flame'&&x>=141||['axe','fork'].includes(kind)&&x>=149)){
        this.rolls.mountSwing={key:'upperHit',at:start+({flame:9,axe:11,fork:8})[kind]}
      }
    }
    this.lastAction=kind;
    this.rolls.action=kind;this.rolls.started=this.rolls.hero;
    if(twin?.online&&p.attack>0){
      twin.attack=twin.animLength=p.attack;twin.action=kind;twin.angle=p.angle||0;
      if(['cannon','hypno'].includes(kind)){
        const shot=this.shots.at(-1);
        this.shots.push({...shot,x:1000-shot.x,vx:-shot.vx,owner:false})
      }else if(twin.flash===.15)this.damage(({punch:7,axe:11,fork:6,tail:7,bite:12,flame:5,jupiter:21})[kind])
    }
    if(this.mode?.type==='final')this.answer(kind,this.rolls.hero)
  }
  strike(e,kind,amount){
    if(e.type==='Zlorus'&&e.buried)return;
    if(e.type==='Djabame'){
      const damage=({bite:4,tail:2,axe:5,fork:6,flame:2,jupiter:15,torpedo:101,cannon:1})[kind];
      if(!damage)return this.block(e);
      e.pending=damage;return
    }
    if(e.grom){
      if(e.buried||e.hp<=0)return;
      const strength=({bite:4,tail:2,axe:5,fork:6,flame:e.aerial?1:2,jupiter:15,cannon:e.aerial?1:0})[kind];
      if(!strength)return this.block(e);
      this.hit(e,strength);return
    }
    const armored={Gromx:['bite','tail','flame'],Gromlo:['fork','flame','tail','axe'],Buzzy:['flame'],
      Zlorus:['bite','tail'],Gromalin:['axe','bite'],XYLO1:['axe','fork','cannon'],Chic:['axe','bite','tail'],
      Carryl:['bite','flame','tail'],Cervax:['hypno'],Cracouzak:['torpedo','jupiter'],Vopapiersvp:['fork','axe','jupiter'],
      Termitator:['cannon','torpedo'],Boozl:['hypno'],Skudar:['jupiter'],POL4:[]};
    if(e.hp<=0)return;
    const closed=!exposed(e)||(e.type==='Gromx'&&e.buried)||
      (e.type==='Blacky'&&Math.abs(e.x-this.p.x)>275);
    if(closed||armored[e.type]&&!armored[e.type].includes(kind)){
      return this.block(e)
    }
    if(kind==='hypno'&&!['Robodroop','AK48','Gosby','Boozl'].includes(e.type))e.freeze=1.15;
    this.hit(e,amount)
  }
  block(e){
    this.impact(e,0);
    if(e.type!=='Gromx')this.tell(this.weakness(e),1.1);
    this.burst(e.x,e.y,'#a5d7e9',4)
  }
  impact(e,amount){
    const t=this.time;
    if(!amount&&t-(e.blockedAt??-1)<.32)return;
    if(amount)e.damagedAt=t;else e.blockedAt=t;
    const log=this.impacts;
    log.push({t,x:e.x,y:e.y,type:e.type,amount:Math.min(amount,e.hp),points:amount>=e.hp?e.rank:0});
    if(log.length>8)log.shift()
  }
  hit(e,amount){
    if(e.hp<=0)return;
    this.impact(e,amount);
    e.hp=Math.max(0,e.hp-amount);e.flash=.15;this.burst(e.x,e.y,'#ffb86e',7);
    if(e.hp<=0){if(this.room.drop&&!this.has(this.room.drop))this.dropX=e.type==='XYLO1'?e.x-KX(2):clamp(e.x,145,755);
      if(e.type==='Cervax'){
        // Both ticks of the finishing pulse score in the pressure gallery.
        e.retire=this.rolls.frame+2;
        if(this.room.id===89)this.run.score+=e.rank
      }
      else if(e.type==='Cracouzak'){
        const at=this.rolls.frame+1;
        this.rolls.cracScore={at,points:e.rank};e.retire=this.pack.length?Infinity:at
      }
      else if(['Khoelmos','Robodroop','Sauron7','Gosby','Boozl'].includes(e.type)){
        const delay=({Robodroop:4,Boozl:1})[e.type]||2;
        this.rolls.defeatScore={at:this.rolls.frame+delay,points:e.rank}
      }
      else if(e.type==='Gromx'||e.type==='Harp'||e.type==='Grouch'||e.type==='Chic'||e.elder||e.wingFall)e.defeat=this.rolls.frame;
      else this.run.score+=e.rank;
      this.burst(e.x,e.y,'#ff8635',26);sound.play('break')}
  }
  weakness(e){
    const type=e.type;
    if(type==='Djabame')return T('3  ·  Tank     Hold Space to interrupt its spit attack','3  ·  Танк     Зажми Пробел, чтобы сбить подготовку к плевку');
    if(type==='Gromx'&&e.grom){
      const p=this.p;
      if(e.defeat!=null)return T('Gromx down','Громкс повержен');
      if(e.buried)return this.room.id===2&&p.y<=KZ(25)?T('Step down off the ledge • 2 for Dino','Спустись с уступа • 2 — Дино'):T('Watch the ground • 2 for Dino','Следи за землёй • 2 — Дино');
      if(p.form!==2)return T('2  ·  Dino     Face Gromx and hold Space to bite','2  ·  Дино     Повернись к Громксу и зажми Пробел для укуса');
      const a=this.gromAim(e);
      if(this.gromAim(e,'tail').inRange)return T('B  ·  Strike behind you with the tail','B  ·  Бей хвостом за спину');
      if((e.x-p.x)*p.dir<0)return e.x>p.x?T('Turn right  →  to bite','Повернись вправо  →  для укуса'):T('Turn left  ←  to bite','Повернись влево  ←  для укуса');
      if(a.inRange)return T('In reach  ·  Hold Space to bite','Цель рядом  ·  Зажми Пробел для укуса');
      if(Math.abs(e.x-p.x)<a.min)return T('Too close  ·  Step back to the mark, turn and bite','Слишком близко  ·  Отойди до метки, развернись и укуси');
      return T('Move to the mark  ·  Hold Space to bite','Встань на метку  ·  Зажми Пробел для укуса')
    }
    if(type==='Grouch')return T('1  ·  Cyborg     Face Grouch and strike with F','1  ·  Киборг     Встань лицом к Граучу и бей вилкой • F');
    if(type==='Zlorus')return T('Watch the tar • Keep moving past the ambush','Следи за смолой • Пройди мимо засады');
    if(type==='Carryl')return T('2  ·  Dino     Face the pack and hold Space to bite','2  ·  Дино     Повернись к стае и зажми Пробел для укуса');
    if(type==='Drax'&&this.room.id===37)return T('1  ·  Cyborg     Hold Space to swing the axe','1  ·  Киборг     Зажми Пробел, чтобы рубить топором');
    if(type==='Drax'||type==='Razor')return T('3  ·  Tank     Hold Space to fire straight ahead','3  ·  Танк     Зажми Пробел для стрельбы прямо');
    if(type==='Gromlo')return T('1  ·  Cyborg     Face the dive and strike with F','1  ·  Киборг     Встреть пикирующего врага ударом вилки — F');
    if(type==='Gromalin')return this.has(8)&&e.hp>4?T('1 + J  ·  Use Jupiter close up, then finish with Dino','1 + J  ·  Ударь «Юпитером» вблизи и добей Дино'):T('2  ·  Dino     Hold Space to bite','2  ·  Дино     Зажми Пробел для укуса');
    if(type==='Rolo'){
      if(this.p.form!==3)return T('3  ·  Tank     Fire straight up or diagonally at Rolo','3  ·  Танк     Бей по Роло вверх или по диагонали');
      if(Math.abs(e.x-this.p.x)<KX(18))return T('Hold Shift + ↑ to fire straight up','Зажми Shift + ↑ и стреляй вверх');
      if(e.y>this.p.y-111)return T('Rolo is low  ·  Face it and hold Space','Роло внизу  ·  Повернись к нему и зажми Пробел');
      return e.x>this.p.x?T('Hold Shift + ↗ to intercept Rolo','Зажми Shift + ↗ и стреляй по Роло'):T('Hold Shift + ↖ to intercept Rolo','Зажми Shift + ↖ и стреляй по Роло')
    }
    if(type==='Buzzy')return T('Use the flame from Dino’s mouth','Используй огонь из пасти Дино');
    if(type==='Vopapiersvp')return T('Cyborg • Close in and press F to counter with the fork','Киборг • Подойди вплотную и контратакуй вилкой на F');
    if(type==='Chic')return T('Close in with the axe','Подойди для удара топором');
    if(['Cervax','Boozl'].includes(type))return 'Z7  ·  '+T('Dino + H','Дино + H');
    if(type==='POL4')return this.intercept?T('POL4 • Airlock sealed','ПОЛ4 • Шлюз заблокирован'):T('Dino • S then V • upper left switch','Дино • S, затем V • выключатель слева вверху');
    if(type==='Double'){
      if(e.boot==null)return T('Cyborg • Stop on the left plate','Киборг • Остановись на левой площадке');
      if(!e.online)return T('Synchronizing…','Синхронизация…');
      return this.has(41)?T('Z41 • Tank • invert the diagonal to isolate your launcher','Z41 • Танк • смени диагональ, чтобы стрелять одному'):
        T('Linked weapons • use Z41 from WX01','Общее оружие • нужен Z41 из WX01')
    }
    if(type==='Termitator'&&this.p.form===2&&!(e.upperHit<=e.frame))return T('Shift + ↑  ·  Burn the upper launcher at close range','Shift + ↑  ·  Сожги верхнюю пушку вблизи');
    if(type==='Termitator')return T('Tank • from the centre aim up at the heart','Танк • из центра бей по сердцу вверх по диагонали');
    if(type==='Sauron7')return T('Close in until the visor rises','Приблизься, чтобы часовой поднял забрало');
    if(type==='Skudar'&&this.p.x>=KX(159))return T('Deflect with S  ·  Switch to 1 and discharge J before the next hit','Отрази выстрел клавишей S  ·  Нажми 1 и разряди J до следующего удара');
    if(type==='Skudar')return T('Cross the centre • shield a shot with S • then 1 and J','Пройди за центр • прими выстрел щитом S • затем 1 и J');
    if(type==='Cracouzak'&&this.has(8))return T('Hold Jupiter Alpha nearby or fire an X44 torpedo','Зажми «Юпитер Альфа» рядом с целью или выпусти торпеду X44');
    if(type==='Cracouzak')return T('Use an X44 torpedo','Примени торпеду X44');
    if(type.startsWith('XYL'))return T('Tank • hold Space on the sentry’s level','Танк • держи Пробел на высоте часового');
    if(type==='Blacky')return T('Block, then advance between shots • bite up close','Прикройся, иди между выстрелами • вблизи кусай');
    if(type==='AK48')return T('Shield the bursts • advance on reload','Прикройся щитом • наступай при перезарядке');
    if(type==='Gosby')return T('Strike when the ghost takes shape','Бей призрака, когда он обретёт плоть');
    if(e.aerial)return T('Catch it in Dino’s fire','Подожги цель огнём Дино');
    return T('Tank • Space to shoot. Cyborg • F to parry.','Танк • Пробел для стрельбы. Киборг • F для парирования.')
  }
  patrol(){return this.run.patrolLevel}
  patrolRandom(n){return this.nextRandom(n)}
  relocate(){
    if(this.done('stomach'))return;
    this.run.patrolLevel=[1,2,4,3,0][this.patrolRandom(5)]
  }
  floorText(){
    const f=this.run.floor;
    return T('Floor ','Этаж ')+f+'   /   '+[T('Foundry','Завод'),T('Control','Управление'),T('WX01 • Caverns','WX01 • Пещеры'),T('Silmacom','Силмаком'),T('Assessment','Экзамен'),T('Skyport','Небесный порт')][f+1]
  }
  latchHint(){
    return this.done('latch')?
      T('Stand under the hatch • Cyborg + G to climb','Под люком • Киборг + G, чтобы подняться'):
      T('Under the hatch • Tank + Shift + ↑ to break the lock','Встань под люком • Танк + Shift + ↑, чтобы сбить замок')
  }
  shaftStep(){
    const p=this.p,q=this.rolls,a=p.swing,n=Math.floor(this.age/FRAME+1e-8);
    if(n===q.frame)return;
    const before=p.x,y=p.y,t=n-a.at;
    if(!q.shaft){
      if(t>=18)p.y=KZ(23+5*Math.min(20,Math.floor((t-18)/2)));
      if(t>=62){q.crossing=n+1;q.climbing=true}
    }else{
      if(n>=24)p.y=KZ(-41+5*Math.min(24,Math.floor((n-24)/2)));
      if(n>=78){p.x=KX(102);p.y=KZ(n<80?74:61)}
      if(n===80)q.touchdown=n;
      if(n>=81){p.swing=null;p.lock=0;p.step=null;return}
    }
    if(p.x!==before||p.y!==y)p.step={at:this.time,dx:p.x-before,dy:p.y-y,length:2*FRAME}
  }
  vertical(d){
    const r=this.room;
    if(this.foes.length||this.pack.length||!r[d])return;
    if(r.id===33&&d==='up')return this.action('cable');
    if(r.device==='return')return this.warp();
    this.enter(r[d],500)
  }
  exit(dir){
    const r=this.room,p=this.p,s=this.run;
    if(this.edgeWait>0)return;
    this.edgeWait=.32;
    let dest=dir===1?r.right:r.left;
    if(r.id===29){
      if(dir===1&&s.floor===-1&&(!this.has(21)||!this.has(41))&&!this.warned){
        this.warned=true;
        return this.panel('WX01',T('Missing Z21 or Z41. You may get stuck in the pyramids. Visit WX01 to the left on floor 1 before leaving.','Не хватает Z21 или Z41. В пирамидах можно застрять. Загрузи оба модуля в WX01 слева на этаже 1.'),
          [[T('Return to lift','К лифту'),()=>{this.warned=false;p.x=500}],[T('Continue','Продолжить'),()=>{this.edgeWait=0;this.exit(1)}]])
      }
      dest=dir===1?[72,68,30,50,64,53][s.floor+1]:s.floor===1?28:s.floor===0?71:0;
      if(dest===71&&!s.systems[1])return this.tell(T('Airlock closed. Master control is on floor 4.','Шлюз закрыт. Главный пульт на этаже 4.'));
    }
    if(this.intercept||r.id===71&&!this.done('stomach'))return this.tell(T('POL4 locked the airlocks','ПОЛ4 запер шлюзы'));
    if(!dest)return this.tell(r.id===29?this.floorText():T('No exit here','Здесь нет выхода'),1);
    if(r.targets&&dir>0&&this.targets.some(t=>t.hp))return this.tell(T('Use the tank to break the hives','Разрушь ульи из пушки Танка'));
    if(r.id!==43&&r.id!==44&&!r.targets&&!r.mud&&(this.foes.length||this.pack.length)&&(dir>0||r.id===71&&dir<0))return this.tell(T('Clear the area','Зачисти территорию'));
    if(dir>0){
      if(this.pyramidPad())return this.tell(this.hint());
      if(r.device==='pressure'&&p.form!==3)return this.tell(T('Switch to Tank','Прими форму Танка'));
      if(r.item&&!this.has(r.item))return this.tell(T('Collect the cartridge','Подбери картридж'));
      const condition={25:'seal',48:'kafka',85:'words',91:'pressure',
        106:'blind',108:'bulkhead',110:'h4',112:'piano'}[r.id];
      if(condition&&!this.done(condition)||r.device==='isaak'&&!this.done(r.id))return this.tell(this.hint());
      if(r.id===61&&!s.systems[0])return this.tell(T('Enable the return pad at master control','Включи телепорты на главном пульте'));
    }
    if(dest===29)s.floor=r.id===28||r.id===30?1:r.id===50?2:r.id===53?4:r.id===64?3:r.id===72?-1:0;
    if(s.training&&dest===6)return this.panel(T('Training complete','Тренировка пройдена'),T('Ready for Kronox?','Готов к Кроноксу?'),[[T('Start','Начать'),'restart'],[T('Main menu','В меню'),'home']],'end');
    const submerged=r.mud&&this.foes[0]?.buried,riding=this.rolls.riding;
    this.enter(dest,dir>0?46:954);
    if(submerged&&this.room.mud&&this.foes[0])this.foes[0].submerged=true;
    if(riding&&this.room.mud&&this.foes[0])this.rolls.riding=true;
    if(r.id===25&&dest===26||r.id===44&&dest===45||r.id===47&&dest===48||r.id===60&&dest===61||r.id===66&&dest===67||r.id===67&&dest===66)this.rolls.cityEntry=true;
    if(dest===29&&r.id!==28&&r.id!==71){
      if(r.id===50||r.id===53||r.id===68||r.id===64)this.rolls.liftEntry=true;
      else this.relocate()
    }
    if(r.id===29&&dir===1&&s.floor>=0&&!this.done('stomach')&&this.patrol()===s.floor){
      this.intercept=true;this.pack=['POL4'];this.foes=[];this.spawn();
      p.x=KX(30);p.y=KGround(this.room,p.x);p.dir=1;
      this.tell(T('POL4 has locked all entrances','ПОЛ4 перекрыл все входы'),4)
    }
  }
  isaakLines(){
    const i=(this.room.id-111)/3;
    return T([
      ['Isaak here.','The first gate listens.','Remember the five notes in order.','Play them back on the seven keys.','The gate will open.'],
      ['Your double is waiting.','It moves when you move.','Both launchers share a trigger.','Z41 reverses the diagonal commands.','Fire your X44 alone.'],
      ['The colony is one creature.','Silence its lower gun first.','Burn the upper launcher.','Watch for the shell to open.','Aim for the heart.'],
      ['A spirit guards the tower.','It can vanish between strikes.','Watch for the outline.','Wait until its body is solid.','Strike before it fades.'],
      ['Find the bubble.','Shoot straight up from below.','Catch the Z99 cartridge.','It slows the clock inside AROD-7.','Prepare for thirteen signals.']
    ],[
      ['Говорит Исаак.','Первые врата слышат музыку.','Запомни пять нот по порядку.','Повтори мелодию на семи клавишах.','Врата откроются.'],
      ['Тебя ждёт двойник.','Он повторяет твои движения.','У вас общий спусковой крючок.','Z41 меняет местами команды по диагонали.','Запусти только свою X44.'],
      ['Колония — единое существо.','Сначала разбей нижнее орудие.','Сожги верхнюю пушку.','Дождись, когда панцирь раскроется.','Бей в сердце.'],
      ['Башню охраняет дух.','Между ударами он исчезает.','Следи за контуром.','Дождись, когда дух обретёт плоть.','Ударь до его исчезновения.'],
      ['Найди пузырь.','Встань под ним и выстрели вверх.','Поймай картридж Z99.','Он замедлит отсчёт внутри АРОД-7.','Впереди тринадцать сигналов.']
    ])[i]
  }
  hint(){
    const r=this.room,k=r.device,p=this.p;
    if(this.rolls.frame<=this.rolls.relight)return T('Sequence accepted • Opening the gate…','Мелодия верна • Врата открываются…');
    if(this.mode?.type==='final')return this.drone&&!this.drone.recalled&&this.drone.dock==null?T('Recall Cyberstyx • V','Верни Киберстикса • V'):this.orderText();
    if(this.rolls.isaak){
      const part=this.rolls.signal;
      return part?T('ISAAK','ИСААК')+'  '+part+' / 5   ·   '+this.isaakLines()[part-1]:T('Connecting to Isaak…','Связь с Исааком…')
    }
    if(this.rolls.transport!=null)return T('Transferring…','Телепортация…');
    if(this.pyramidPad()&&!this.foes.length&&!this.pack.length)return T('Cyborg • Stop on the right pad','Киборг • Остановись на правой площадке');
    if(r.id===51&&!this.foes.length&&this.pack.length)return this.rolls.wake==null?
      T('Advance to draw out the next Rolo','Двигайся вправо, чтобы выманить следующего Роло'):
      T('Rolo approaching • aim up or diagonally','Роло приближается • целься вверх или по диагонали');
    if(this.until>this.time)return this.message;
    if(k==='h4')return this.rolls.transit?T('H4 • Entering transit','Н4 • В пути'):T('Cyborg • Walk to the ledge and press G','Киборг • Подойди к уступу и нажми G');
    if(k==='bulkhead')return this.done(k)?T('Gate open →','Ворота открыты →'):T('Tank • breach the gate with X44 • R','Танк • разбей ворота торпедами X44 • R')+'  × '+this.run.bulkhead;
    if(k==='bubble'&&!this.bubble&&!this.has(99))return T('Missed • re-enter the chamber','Мимо • войди в зал ещё раз');
    if(this.bubble)return this.bubble.fall?T('Catch the cartridge','Поймай картридж'):T('Tank • stand below the bubble and fire straight up','Танк • встань под пузырём и выстрели вверх');
    if(k==='bubble')return T('Turbo Mutant • approach AROD-7 →','Турбомутант • к АРОД-7 →');
    if(k==='arod'&&this.done(k))return T('The throne is yours • E to continue','Трон твой • E для продолжения');
    if(this.helmet)return T('Dino is stuck • change form with 1 or 3','Дино застрял • смени форму клавишей 1 или 3');
    if(r.id===107&&this.done('cap'))return T('Visor clear →','Обзор свободен →');
    if(this.jupiter&&!this.targets.some(t=>t.hp))return T('Recover Jupiter Alpha','Забери «Юпитер Альфа»');
    if(r.targets){
      const hive=this.targets.find(t=>t.hp>0&&this.tankAim(t));
      const swarm=this.foes.some(e=>e.type==='Buzzy'&&!e.phased&&!e.disperse);
      if(!this.targets.some(t=>t.hp))return swarm?T('Exit open →   Bees • Dino  Shift + ↑','Выход открыт →   Пчёлы • Дино  Shift + ↑'):T('Passage open →','Проход открыт →');
      if(swarm&&this.time-(this.swarm.blockedAt??-10)<1.8)return T('Bees blocked the shot • 2  Dino • Shift + ↑','Пчёлы перехватили снаряд • 2  Дино • Shift + ↑');
      if(p.form===3)return hive?T('Hive in sight • Shift + ↑','Улей на прицеле • Shift + ↑')+'  × '+hive.hp+T('     Bees • 2  Dino','     Пчёлы • 2  Дино'):
        T('Tank • line up below a hive   /   Bees • 2  Dino','Танк • встань под улей   /   Пчёлы • 2  Дино');
      if(p.form===2&&swarm)return T('Face the bees • Shift + ↑ to breathe fire   /   Hives • 3  Tank','Повернись к пчёлам • Shift + ↑ огонь   /   Ульи • 3  Танк');
      return T('Bees • 2  Dino     /     Hives • 3  Tank     /     Shift + ↑','Пчёлы • 2  Дино     /     Ульи • 3  Танк     /     Shift + ↑')
    }
    if(this.drone?.blind&&this.drone.returning&&this.drone.x>KX(63))return T('Retrace the pipe to the left entrance','Вернись через трубу к левому входу');
    if(this.drone?.sweep&&this.drone.returning){
      if(this.drone.dock!=null)return T('Cyberstyx docking…','Стыковка разведчика…');
      return T('Fly behind Dino’s tail, then turn toward the socket','Залети за хвост Дино и развернись к разъёму')
    }
    if(this.crossfire){
      if(this.drone?.task)return T('Fly between the charges to the switch on the right','Лети между зарядами к кнопке справа');
      if(this.crossfire.some(b=>!b.stopped)){
        if(p.x>KX(285))return T('Touch the wall switch','Коснись кнопки на стене');
        if(!this.has(5))return T('← Floor 1 • hatch 033 • download Z5 at Kafka 048','← Этаж 1 • люк 033 • загрузи Z5 у Кафки на 048');
        return T('Dino • V to send Cyberstyx to the far switch','Дино • V • отправь разведчика к дальней кнопке')
      }
    }
    if(this.drone?.cache||this.drone?.coil){
      const d=this.drone;
      if(d.dock!=null)return T('Cyberstyx docking…','Стыковка разведчика…');
      if(d.coil&&d.returning)return T('Approach the tail from behind, facing Dino','Подлети к хвосту сзади, лицом к Дино');
      if(d.returning)return T('Z7 • Approach the tail from behind, facing Dino','Z7 • Подлети к хвосту сзади, лицом к Дино');
      if(d.contact!=null)return T('Sensor linked…','Датчик сработал…');
      if(d.task)return T('Fly to the sensor at the upper left','Лети к датчику вверху слева')
    }
    if(this.drone?.returning)return T('Dock with Dino • below the neck','Вернись к Дино • под шею');
    if(this.drone?.task&&!this.drone.blind)return T('Fly into the upper left sensor','Коснись датчика слева вверху');
    if(this.drone)return this.drone.blind?T('High tone • steer up    Low tone • steer down','Высокий звук — вверх, низкий — вниз'):T('Arrows to fly • Space to discharge • V to recall','Стрелки — полёт • Пробел — разряд • V — вернуть');
    if(r.id===20||r.id===21){
      if(this.rolls.riding)return r.id===20?T('Stay on the back • jump on the next screen','Езжай на спине • прыгай на следующем экране'):
        p.x<KX(112)?T('Wait for the bank • get ready to jump','Дождись берега • приготовься прыгнуть'):T('↑  Jump to the bank now','↑  Прыгай на берег');
      if(r.id===21&&p.y<=KZ(62))return T('Head right to the watchtowers','Вправо, к дозорным башням');
      if(r.id===21)return T('Missed the bank? Go left and ride Zlorus again','Не допрыгнул? Вернись влево и снова оседлай Злоруса');
      if(this.foes[0]?.buried)return T('Jump left onto dry ground, then try again','Прыгни влево на сушу и попробуй снова');
      return T('Cyborg • jump from the bank onto the approaching Zlorus','Киборг • прыгни с берега на спину встречного Злоруса')
    }
    if(r.id===43){
      if(this.rolls.gallery)return T('The nest keeps spawning • jump right from the shelf','Колония возрождается • прыгни с полки вправо');
      return T('Cyborg • stand by the right wall, face left and press G','Киборг • у правой стены повернись влево и нажми G')
    }
    if(r.id===44)return this.rolls.breached?
      T('Passage open • keep moving right past the swarm','Проход открыт • двигайся вправо мимо роя'):
      T('Drop down • Tank • fire X44 to the right with R','Спустись вниз • Танк • выстрели X44 вправо клавишей R');
    if(r.id===23&&p.y>=KZ(34))return T('Stand at the edge • G to climb','Встань у края • G, чтобы подняться');
    if(r.id===24&&!this.has(3))return T('Jump from the high bank onto the bridge','Прыгни с высокого берега на мост');
    if(r.id===25&&p.y<=KZ(96)&&this.has(3))return T('Return left and drop below the bridge','Вернись влево и спустись под мост');
    if(r.id===25&&p.y>KZ(96)&&!this.has(3))return T('Go left • reach the top of the bridge for X44','Вернись влево • X44 наверху, на мосту');
    if(this.foes[0])return this.weakness(this.foes.find(e=>e.hp>0)||this.foes[0]);
    if((r.id===37||r.id===38)&&p.y===KZ(3))return T('Cyborg • face the right wall and climb with G','Киборг • встань лицом к правой стене и нажми G');
    if(r.suspended&&!this.has(2))return T('Jump for the suspended cartridge','Подпрыгни за подвешенным картриджем');
    if(k==='kafka')return this.has(5)?T('Z5 online • Continue right →','Z5 установлен • Иди вправо →'):T('Cyborg • Stop under Kafka and confirm twice with Shift','Киборг • Встань под Кафкой и дважды нажми Shift');
    if(r.id===74&&this.rolls.z7&&!this.has(7))return T('Z7 released • Pick up the cartridge under the dispenser','Z7 выпал • Подбери картридж под раздатчиком');
    if(r.id===83)return T('Drop into the pit, then jump onto the conveyor','Спустись в приямок и прыгни на конвейер');
    if(r.id===74&&!this.has(7))return T('Dino under the dispenser • V • Touch the upper left sensor','Дино под раздатчиком • V • Коснись датчика вверху слева');
    if(r.droneId&&!this.has(r.item))return T('Dino under the dispenser • V • fly to the upper left sensor','Дино под раздатчиком • V • лети к датчику слева вверху');
    if(r.drop&&!this.has(r.drop)&&this.dropX)return T('Recover X44 from the wreck','Забери X44 из обломков');
    if(r.item&&!this.has(r.item))return 'KYO Z'+r.item+' • '+T(...KYO[r.item]);
    if(r.id===15)return T('Jump at the edge • press G in midair to catch the rail','Прыгни с края и в полёте нажми G, чтобы зацепиться за балку');
    if(r.cable)return T('Cyborg • grapple from the edge with G','Киборг • у края забрось трос клавишей G');
    if(p.jet)return T('Space for thrust • hold → to fly right','Пробел — тяга • держи → для полёта вправо');
    if(r.id===54)return T('Jump into the boots from the edge • ↑','Прыгни к ботинкам от края • ↑');
    if(r.id===63)return T('Boots released • Z41 reverses steering again','Ботинки сняты • Z41 снова меняет направление');
    if((r.id===55&&p.x<KX(148)||r.id===58&&p.x<KX(199))&&p.y>=KZ(22))
      return T('Face the ledge • Cyborg + G to climb','Встань лицом к уступу • Киборг + G для подъёма');
    if(r.platform&&k!=='alog')return this.rolls.skyLift?
      T('Jump right when the lift reaches the upper ledge','Прыгай вправо, когда лифт поднимется до уступа'):
      T('Jump onto the moving lift • ↑','Прыгни на движущийся лифт • ↑');
    if(r.id===29)return this.floorText()+'  ↑ ↓  ·  ← →'+(this.has(21)&&!this.done('stomach')?T('    Tank + T • radar','    Танк + T • радар'):'');
    if(k==='stomach'&&this.done(k))return T('Return to the floor 0 console →','Вернись к пульту на этаже 0 →');
    if(k==='piano'&&!this.done(k))return T('Cyborg • Stand still at the keyboard','Киборг • Остановись у клавиш');
    if(this.rolls.belt)return T('Conveyor engaged • Compaction cycle','Конвейер включён • Идёт уплотнение');
    if(this.rolls.mini)return T('Dodge Polyglot until your body recovers','Уклоняйся от Полиглота до восстановления')+'  ·  '+Math.max(1,Math.ceil((366-this.rolls.frame)/64));
    if(k==='words'&&!this.done(k))return T('Face Polyglot as Cyborg • F for fork','Повернись к Полиглоту Киборгом • F для удара вилкой');
    if(k==='pair'||k==='valve')return T('Stop at a wheel • Shift to confirm • Watch the pressure','Остановись у вентиля • Shift для выбора • Следи за давлением');
    if(k==='pressure')return this.done(k)?T('Hatch raised • Tank only →','Затвор поднят • Проедет только Танк →'):T('Back pressure • E for the circuit','Противодавление • E для схемы');
    if(this.underRoof(p.x+38*p.dir,p.y,1))return T('Low clearance • Tank','Низкий проход • Танк');
    if(r.id===76&&p.x>=KX(135)&&p.x<KX(206))return T('Cyborg • Jump across the shaft from the edge','Киборг • Перепрыгни шахту от края уступа');
    if([74,75,76].includes(r.id))return T('High ledge • Cyborg + G','Высокий уступ • Киборг + G');
    if(k==='branch'){
      if(this.rolls.track)return T('Conveyor engaged','На конвейере');
      if(r.id>=92&&p.dir>0)return T('Continue to the valves →','Дальше к вентилям →');
      return T('Cyborg • Jump onto the conveyor','Киборг • Запрыгни на конвейер')
    }
    if(r.id===127&&p.x>610)return T('Cyborg • Stop on the right pad to enter the pyramid','Киборг • Остановись на правой площадке, чтобы войти в пирамиду');
    if(k==='alog')return p.form===1&&Math.abs(p.x-r.x)<108&&!p.air?
      T('E  ·  Restore power and save','E  ·  Восстановить энергию и сохраниться'):
      T('Stand below the station as Cyborg • E to save','Встань под станцией Киборгом • E для сохранения');
    if(k==='seal'&&!this.done(k))return T('Sakaspa armor • Tank + X44 [R]','Броня Сакас-па • Танк + X44 [R]');
    if(k==='control'&&this.done('underworld'))return T('Lift • Floor −1','Лифт • Этаж −1');
    if(r.id===32&&!this.rolls.airlockHits&&p.x<KX(272))return T('Tank • face right and fire X44 with R to disable the gun','Танк • повернись вправо и выпусти X44 клавишей R');
    if(k==='hatch')return this.latchHint()
    if(k==='return')return this.rolls.depart!=null?T('Transferring to the lift…','Переход к лифту…'):T('Stand on the pad • Shift or E to return','Встань на платформу • Shift или E для возврата');
    if(['pipe','blind','stomach'].includes(k)&&!this.done(k))return T('Dino • launch Cyberstyx with V','Дино • выпусти Киберстикса клавишей V');
    if(k==='master')return T('Cyborg • E for the four switches','Киборг • E для настройки четырёх переключателей');
    if(k==='cache'&&this.has(r.item))return T('Cartridge installed →','Картридж установлен →');
    if(k==='coil'){
      if(p.y<=KZ(100))return T('Follow the upper deck →','Иди по верхнему ярусу →');
      if(this.onCoil())return T('Dino • V • Guide Cyberstyx to the upper left sensor','Дино • V • Направь разведчика к датчику вверху слева');
      return T('Cyborg • Jump onto the spring','Киборг • Прыгни на пружину')
    }
    if(k&&(k==='isaak'?!this.done(r.id):!this.done(k)))return T('Approach the console • E to connect','Подойди к пульту • E для связи');
    if(r.holes.length)return T('Cyborg • ↑ to jump at the edge','Киборг • ↑ для прыжка от края');
    if(r.risks.length)return T('Watch the cycle before crossing','Проследи за циклом, прежде чем идти');
    return (r.right?'→  ':'←  ')+T('Passage clear','Проход свободен')
  }
  liftControl(line){
    const title=T(...this.room.name);
    const lead=line==null?'':T('Line ','Линия ')+(line+1)+' · ';
    return this.panel(title,lead+T('Stalker recognized. Release the underground lift?','Странник опознан. Открыть лифт в подземелье?'),[
      [T('Release lift','Открыть лифт'),()=>{
        this.flag('underworld');
        if(line==null)return this.tell(T('Floor −1 accessible','Этаж −1 доступен'));
        this.panel(title,T('Floor −1 unlocked. Head left to the lift, go down one floor and exit on the right.','Этаж −1 открыт. Иди влево к лифту, спустись на один этаж и выйди вправо.'),[
          [T('Disconnect','Отключиться'),()=>{this.rolls.hero=this.rolls.frame+3}]
        ])
      }],
      [T('Disconnect','Отключиться'),null]
    ])
  }
  interact(){
    const r=this.room,p=this.p,d=r.device,s=this.run;
    if(!this.menu&&d==='arod'&&this.done(d))return this.throne();
    if(this.drone||this.menu||this.mode||p.air||p.morph>0||p.charging)return;
    const near=r.pair?r.pair.some(x=>Math.abs(x-p.x)<84):Math.abs(p.x-r.x)<108;
    if(['stomach','pipe','blind','cache'].includes(d))return this.scout();
    if(!d||!near&&d!=='lift')return this.tell(d?T('Move closer to the marker','Подойди ближе к метке'):T('No terminal here','Здесь нет терминала'));
    const leave=[T('Disconnect','Отключиться'),null],ok=T('Confirm','Подтвердить'),pick=(k)=>['Z'+k+'  '+T(...KYO[k])+(this.has(k)?'  ✓':''),()=>this.acquire(k)];
    const panel=(text,choices)=>this.panel(T(...r.name),text,choices);
    if(d==='lift')return panel(T('Choose a floor, then walk out.','Выбери этаж и выйди из лифта.'),[-1,0,1,2,3,4].filter(n=>n>=0||this.done('underworld')).map(n=>[String(n)+'   '+T(['Foundry','Control / POL4','WX01 / caves','Silmacom','Exam','Skyport'],['Завод','Пульт / ПОЛ4','WX01 / пещеры','Силмаком','Экзамен','Порт'])[n+1],()=>{s.floor=n;p.x=500;this.tell(this.floorText())}]));
    if(d==='return')return this.vertical('down');
    if(d==='hatch')return this.action('cable');
    if(d==='branch')return this.tell(this.hint());
    if(d==='coil')return this.tell(this.hint());
    if(d==='isaak'){
      this.flag(r.id);
      return panel(this.isaakLines().join(' '),[[T('Enter pyramid','Войти в пирамиду'),null]])
    }
    if(d==='piano'&&!this.done(d)){
      if(p.form!==1||p.x<KX(144)||p.x>=KX(176))
        return this.tell(T('Stop at the keys as Cyborg','Остановись у клавиш в форме Киборга'));
      if(this.notes)return this.piano();
      return this.tell(T('Hold still and listen','Стой и слушай'),.9)
    }
    if(d==='arod'&&!this.done(d))return this.finale();

    if(d==='seal')return this.tell(T('Use Tank and launch an X44 with R','Выбери Танк и запусти X44 клавишей R'));
    if(p.form!==1)return this.tell(T('Connect as Cyborg','Подключись Киборгом'));
    if(d==='alog'){
      p.hp=100;s.at=r.id;const ok=storeLocal('kronox.3',s);this.chargedAt=ok?this.time:null;sound.play('get');
      return this.tell(ok?T('ALOG • Power restored and game saved','ALOG • Энергия восстановлена, игра сохранена'):T('Storage unavailable • Power restored','Нет доступа к хранилищу • Энергия восстановлена'))
    }
    if(d==='wx'){
      this.rolls.wxAway=true;
      return this.panel(T(...r.name),T('Z41 swaps left and right. Take it for the double. Take Z21 for POL4 and the last pyramid. Shift confirms, E downloads directly.','Z41 меняет местами лево и право. Он пригодится против двойника. Z21 нужен для ПОЛ4 и последней пирамиды. Shift подтверждает выбор. E скачивает сразу.'),[...[41,35,21,64].map(id=>[pick(id)[0],()=>this.wxTransfer(id,true)]),leave],'wx')
    }
    if(d==='kafka'){
      if(p.form!==1)return this.tell(T('Connect as Cyborg','Подключайся за Киборга'));
      if(this.has(5))return this.tell(T('Z5 online • Dino + V','Z5 установлен • Дино + V'));
      return this.kafkaPanel()
    }
    if(d==='archive')return panel('SILMACOM   /   C--',[
      [T('Language','Язык'),()=>panel(T('ZWYKX is permitted. Migou means enemy, Goumi means friend, Gob means eat.','Разрешено ZWYKX. Migou означает врага, Goumi — друга, Gob — еду.'),[leave])],
      ['AROD-7',()=>panel(T('Isaak built the computer. Its seat is in the fifth pyramid. Kenrae leads the resistance on Kronox. The studio Silmarils is French.','Исаак построил компьютер. Он внутри пятой пирамиды. Сопротивление Кронокса возглавляет Кенрай. Студия Silmarils из Франции.'),[leave])],
      ['POL4',()=>panel(T('POL4 is two months old. The stomach airlock is on floor 0. Enable it on 4. Raise Z6 and guide the scout to the upper left switch. Rolo ranks 50.','ПОЛ4 два месяца. Шлюз желудка на этаже 0. Включи его на этаже 4. Включи Z6 и направь разведчика к выключателю слева вверху. Ранг Роло — 50.'),[leave])],leave]);
    if(d==='exam'){this.rolls.wxAway=true;return this.exam(0,0)}
    if(d==='master'){
      this.rolls.wxAway=true;
      const switches=[T('Teleporters','Телепорты'),T('Stomach room','Зал-желудок'),'Spot','Temposo'];
      const next=[...s.systems];
      const show=()=>panel(T('Spot controls the lights here and at the return pad. Temposo slows the simulation to 60%.','Spot управляет светом здесь и у телепорта. Temposo снижает скорость игры до 60%.'),
        [...switches.map((label,i)=>[label+'   '+(next[i]?T('ON','ВКЛ'):T('OFF','ВЫКЛ')),()=>{next[i]=!next[i];show();this.menu.cursor=i}]),
        [T('Apply and exit','Применить и выйти'),()=>{s.systems=next;this.rolls.hero=this.rolls.frame+8;this.flag('master');this.tell(next[1]?T('Stomach airlock • 0 ←','Шлюз зала-желудка • 0 ←'):T('Airlock closed','Шлюз закрыт'))}]]);
      return show()
    }
    if(d==='control'){
      this.rolls.wxAway=true;
      if(!this.done('stomach'))return this.tell(T('Stalker access only. Neutralize POL4 in the stomach.','Только для Странника. Обезвредь ПОЛ4 в зале-желудке.'));
      return this.liftControl()
    }
    if(d==='words')return this.tell(this.hint());
    if(d==='valve'||d==='pair'){
      const n=d==='pair'?Number(p.x>500):r.bit,bit=1<<n;
      return panel(this.gauges()+'   /   '+['M1','M2','A1','A2','B1','B2','C1','C2'][n]+'   '+(s.pressure&bit?T('Valve open. Close it?','Вентиль открыт. Закрыть?'):T('Valve closed. Open it?','Вентиль закрыт. Открыть?')),[[ok,()=>{
        s.pressure^=bit;s.done=s.done.filter(key=>key!=='pressure');sound.play('switch');
        const flow=airState(s.pressure);
        if(flow.rupture){this.lose();this.menu.copy=T('Overpressure. The upper line burst.','Избыточное давление. Верхнюю трубу разорвало.');return}
        if(flow.raised)this.flag('pressure');
        this.tell(this.gauges()+(flow.raised?'    ✓':''))
      }],leave])
    }
    if(d==='pressure'){
      if(!airState(s.pressure).raised)return panel(T('● open   ○ closed. Feed the left main through A2 to the far end of C. Keep the return lines isolated. Never open A2 against pressure from A1 or B.','● открыт   ○ закрыт. Подай воздух от левого главного вентиля через A2 к дальнему концу C. Перекрой обратные линии. Не открывай A2 под давлением от A1 или B.')+'  '+this.gauges(),[leave]);
      this.flag(d);return sound.play('break')
    }
    if(d==='h4')return this.tell(this.hint())
  }
  gauges(){return [0,1,2,3,4,5,6,7].map(i=>(i%2?'':'  '+'MABC'[i>>1]+' ')+(this.run.pressure&(1<<i)?'●':'○')).join('')}
  examDownload(){
    const m=this.panel('UNDO',T('Installing Z6 • Globos shield for Dino and Cyberstyx','Установка Z6 • Щит «Глобос» для Дино и Киберстикса'),[],'exam');
    m.link=this.rolls.examLink;m.loading=true;m.release=this.rolls.frame+1
  }
  exam(index,score,linked=false){
    const list=[
      [T('Who commands the resistance?','Кто возглавляет сопротивление?'),['Isaak','AROD-7','Kenrae'],2],
      [T('Which word is allowed in Bug code?','Какое слово разрешено в Bug-коде?'),['WYKXZ','ZWYKX','WKYXZ'],1],
      [T('Which country is Silmarils from?','Откуда студия Silmarils?'),T(['France','UK','Germany'],['Франция','Британия','Германия']),0],
      [T('Where did you land?','Где ты высадился?'),['Borgula','Kronox','Kheops'],1],
      [T('What is Rolo’s rank?','Каков ранг Роло?'),['50','70','80'],0],
      [T('How old is POL4?','Сколько лет ПОЛ4?'),T(['Two months','Two years','Two eras'],['Два месяца','Два года','Две эпохи']),0]];
    if(index===6){
      if(score===6){
        this.flag('exam');
        if(linked){
          const next=T('Continue','Дальше');
          const download=()=>this.panel('UNDO',T('Install Globos for Dino and Cyberstyx?','Установить «Глобос» для Дино и Киберстикса?'),[
            [T('Download Z6','Загрузить Z6'),()=>this.examDownload()],[T('Exit','Выйти'),null]],'exam');
          const undo=()=>this.panel('UNDO',T('Transfer terminal online.','Терминал загрузки подключён.'),[[next,download]],'exam');
          return this.panel('6 / 6',T('Qualified. Access granted.','Экзамен сдан. Доступ открыт.'),[[next,undo]],'exam')
        }
        return this.panel('6 / 6   ·   UNDO',T('Qualified. Install Globos to protect Dino and Cyberstyx.','Экзамен сдан. Загрузи «Глобос» для защиты Дино и Киберстикса.'),[
          [T('Download Z6','Загрузить Z6'),()=>this.acquire(6)],[T('Exit','Выйти'),null]])
      }
      return this.panel(score+' / 6',T('Review the archive on floor 2.','Повтори материал в архиве этажа 2.'),[['OK',null]],linked?'exam':'panel')
    }
    const [question,answers,correct]=list[index];
    this.panel((index+1)+' / 6',question,answers.map((a,i)=>[a,()=>this.exam(index+1,score+Number(i===correct),linked)]),linked?'exam':'panel')
  }
  piano(){
    if(!this.notes)this.notes=Array.from({length:5},()=>this.nextRandom(7));
    let progress=0,cursor=0;
    const show=()=>{
      let m=this.panel(T('Resonance','Резонанс'),T('Repeat the five notes • 1–7 or ← → and Shift','Повтори пять нот • 1–7 или ← → и Shift')+'   '+'●'.repeat(progress)+'○'.repeat(5-progress),
        ['C','D','E','F','G','A','B'].map((n,i)=>[i+1+'  '+n,()=>{
          cursor=i;sound.tone(i);if(this.notes[progress]!==i){progress=0;sound.play('bad')}else progress++;
          if(progress===5){this.flag('piano');this.rolls.hero=this.rolls.frame+75;this.rolls.relight=this.rolls.hero-1;sound.play('get');return}
          show()
        }]),'piano');
      m.cursor=cursor;
      m.options.push([T('Listen again','Слушать ещё'),()=>this.piano()])
    };
    show();this.menu.playback=true;this.notes.forEach((n,i)=>sound.tone(n,i*.53+.18))
  }
  throne(){
    const s=this.run;
    s.score=9999;
    return this.panel('AROD-8',T('AROD-7 falls silent. The throne recognizes the mind of Kenrae. The next name on the console is yours.','АРОД-7 умолкает. Трон распознаёт сознание Кенрая. На пульте загорается твоё новое имя.')+'  ·  '+s.visits.length+'/130  ·  '+s.score,[[T('Main menu','Главное меню'),'home']],'end');
  }
  finale(){
    const order=['cable','fork','hypno','scout','shield','cannon','torpedo','radar','bite','flame','axe','jupiter','jump'];
    const tick=FRAME*(this.has(99)?4:1);
    this.mode={type:'final',order,index:0,stride:this.has(99)?4:1,remain:28*tick,tick,pick:4,pause:4*FRAME+3*tick};
    this.until=0;this.p.dir=1
  }
  orderText(){
    const m=this.mode,key=m.order[m.index],names={
      cable:T('Grapple','Трос'),fork:T('Fork','Вилка'),hypno:T('Hypnosis','Гипноз'),scout:T('Scout','Разведчик'),
      shield:T('Shield','Щит'),cannon:T('Cannon','Пушка'),torpedo:'X44',radar:T('Radar','Радар'),bite:T('Bite','Укус'),
      flame:T('Flame','Огонь'),axe:T('Axe','Топор'),jupiter:T('Jupiter Alpha','Юпитер Альфа'),jump:T('Jump','Прыжок')
    };
    if(m.pick!=null&&this.p.guard)return T('Lower the shield • change form with 1 or 3','Сними щит • смени форму клавишей 1 или 3');
    if(m.remain<=0)return T('Time expired','Время истекло');
    if(m.pause>0&&(m.pick!=null||this.rolls.frame<m.reveal))return m.index?T('Signal accepted','Сигнал принят'):'AROD-7';
    return 'AROD-7   /   '+(m.index+1)+' · 13     '+names[key]+'    '+m.remain.toFixed(1)
  }
  orderStep(dt){
    const m=this.mode;
    if(m.pause>0){
      m.pause=m.pause<=dt+1e-8?(m.pick==null?0:dt):m.pause-dt;
      if(!m.pause)sound.play('tap');
      return
    }
    m.remain-=dt;
    if(m.remain<=0&&m.remain<=(m.next??0)){
      m.next=m.remain-4*FRAME;
      this.shots.push({x:KX(260),y:KZ(43),vx:-KX(4)/FRAME,vy:0,hit:101,life:2,owner:false,execution:true,
        launch:Math.floor(this.age/FRAME+1e-8)+1});
      sound.play('pulse')
    }
  }
  answer(kind,start){
    const m=this.mode;
    if(m.pick!=null||this.rolls.frame<m.reveal||m.remain<=0)return;
    if(kind!==m.order[m.index]&&!(kind==='tail'&&m.order[m.index]==='flame')){sound.play('bad');return}
    // The console samples the current action before the next player poll.
    // Z99 slows the console alone. The signal pool waits for the pilot to
    // recover, then draws on the next console tick. The last slot is fixed.
    const stride=m.stride;
    const sampled=start==null?this.age/FRAME-1e-8:start+(kind==='jump'?3:1);
    if(Math.ceil(sampled/stride)*stride>=m.reveal+(29-m.index)*stride)return;
    const recovery={cannon:6,radar:40,torpedo:12,bite:12,flame:11,tail:11,hypno:4,
      axe:15,jump:8,jupiter:66,cable:42,fork:12,scout:46,shield:4};
    const ready=start==null?0:start+recovery[kind]+1;
    m.pick=Math.ceil(Math.max(sampled+4*stride,ready)/stride)*stride;
    m.index++;m.remain=(28-m.index)*m.tick;m.pause=3*m.tick;sound.play('get');
    if(m.index===m.order.length){
      // After the last console pulse the score caps, the pilot is
      // withdrawn, and the succession screen appears four frames later.
      this.rolls.award=Math.ceil(sampled/stride)*stride+38;
      this.mode=null;this.flag('arod');this.burst(770,230,'#fff2cd',85);sound.play('win');
      this.tell(T('Core offline • Connecting to the throne…','Ядро отключено • Подключение к трону…'))
    }
  }
  onCoil(){
    const p=this.p;
    return p.x>=KX(115)&&p.x<=KX(171)&&p.y>=KZ(41)&&p.y<=KZ(38)
  }
  // The spring samples the switch before Cyberstyx moves. After compression
  // it lifts the pilot in four poses while the scout stays under manual control.
  coilStep(n,d){
    const p=this.p,q=this.rolls;
    if(d.dock!=null||!d.task||q.launch==null||n<q.launch+16||!(n%2))return;
    if(d.contact==null&&this.scoutContact(d)){
      d.contact=n;d.origin=p.x;
      this.burst(...d.target,'#60ffdf',24);sound.play('switch')
    }
    if(d.contact==null)return;
    const phase=(n-d.contact-6)/2;
    if(phase<0||phase>3)return;
    const [dx,z]=[[0,83],[32,114],[69,129],[96,null]][phase];
    const x=d.origin+KX(dx),y=phase===3?support(this.room,x):KZ(z);
    if(!phase)sound.play('jump');
    p.step={at:this.time,dx:x-p.x,dy:y-p.y,length:2*FRAME};
    p.x=x;p.y=y;
    if(phase===3){d.returning=true;d.target=[x-p.dir*KX(28),y-2.2*26]}
  }
  scout(){
    const r=this.room,p=this.p;
    if(p.form!==2||!this.has(5))return this.tell(T('Dino requires Z5 from Kafka','Дино нужен Z5 из терминала Кафка'));
    if(r.id===115)return this.tell(T('Cyberstyx refuses to face the double.','Киберстикс боится двойника.'));
    if(p.lock>0||p.air||this.helmet||this.podX)return;
    if(this.mode?.type==='final'){
      this.lastAction='scout';this.answer('scout',this.rolls.hero);
      if(!this.mode)p.lock=(this.rolls.hero+46)*FRAME-this.age;
      this.drone={x:p.x-p.dir*KX(4),y:p.y-2.2*26,life:24,buzz:0,final:true,recalled:!this.mode};
      this.keys.clear();return
    }
    const switchRun=r.id===65&&this.crossfire.some(b=>!b.stopped);
    const coil=r.id===82;
    const task=coil?this.onCoil():switchRun?true:r.id===107?!this.done('cap'):r.droneId?!this.has(r.item)&&!this.rolls.z7:['stomach','blind'].includes(r.device)&&!this.done(r.device);
    const trap=r.id===71,duct=r.id===106;
    if(task&&r.launch&&(p.x<KX(r.launch[0])||p.x>KX(r.launch[1])))return this.tell(T('Wrong position • stand below the hopper','Неверная позиция • встань под раздатчиком'));
    if(task&&duct&&p.x>KX(104))return this.tell(T('Launch to the left of the pipe','Запускай слева от трубы'));
    const target=coil?[KX(36),KZ(143)]:switchRun?[KX(304),KZ(52)]:trap?[KX(16),KZ(137)]:duct?[KX(262),KZ(143)]:[KX(16),KZ(143)];
    const cache=r.id===74||r.id===107,sweep=switchRun||trap&&task||cache||coil||duct;
    this.drone={x:sweep?p.x-p.dir*KX(duct?5:4):p.x,
      cache,coil,sweep,duct,dir:-p.dir,y:cache||coil||duct?p.y-2.2*26:sweep?KZ(43):p.y-64,blind:task&&duct,task,target,life:this.has(6)?35:24,buzz:0};
    if(!trap&&!cache&&!coil&&!duct)this.keys.clear();
    this.until=0;sound.play('switch')
    if(trap&&task&&!p.guard)this.tell(T('Dino is exposed • Recall with V and raise Z6 with S','Дино без защиты • Верни разведчика клавишей V и включи Z6 клавишей S'));
  }
  // The visor has its own clock. Landing on Dino starts the pressure
  // exhaust, which keeps drawing from the same stream after docking.
  visorStep(n){
    const q=this.rolls,d=this.drone;
    if(d?.cache&&d.task&&n>=q.launch+16&&n%2&&d.dock==null&&!d.returning&&this.scoutContact(d)){
      d.returning=true;d.target=[this.p.x-this.p.dir*KX(28),this.p.y-2.2*26];
      q.visor=n+6;this.burst(KX(16),KZ(143),'#60ffdf',28);sound.play('switch')
    }
    if(n===q.visor){
      q.cap={x:KX(193),y:KZ(160)};
      if(d)d.pod=true
    }
    const c=q.cap;
    if(!c)return;
    const t=n-q.visor;
    if(t>=4&&!(t%2)){this.nextRandom(25);this.nextRandom(120)}
    const i=Math.floor((n-c.release)/2);
    c.y=KZ(i>=2?i===2?64:i===3?44:29:[160,145,125,100,79][Math.min(4,Math.floor(t/2))])
  }
  // The sensor releases Z7 above the floor, independent of Cyberstyx's
  // return. On re-entry an uncollected cartridge is already on the ground.
  z7Step(n){
    const q=this.rolls,d=this.drone,p=this.p;
    if(n===4&&this.done('z7Released'))q.z7={x:KX(95),y:KZ(14),start:n-11};
    if(!q.z7){
      if(d?.cache&&d.task&&d.dock==null&&n>=q.launch+16&&n%2&&this.scoutContact(d)){
        q.z7Contact??=n;d.contact=q.z7Contact
      }
      if(n!==q.z7Contact+6)return;
      this.flag('z7Released');
      q.z7={x:KX(95),y:KZ(154),start:n};
      this.burst(KX(16),KZ(143),'#60ffdf',28);sound.play('switch');
      if(d?.cache){d.returning=true;d.target=[p.x-p.dir*KX(28),p.y-2.2*26]}
    }
    const drop=q.z7,t=n-drop.start;
    drop.y=KZ(Math.max(14,154-t*(t+6)));
    // The body can pick it up one tick after landing, even during flight.
    if(t>=11&&this.touches(drop.x,drop.y,KX(12),11)){
      q.z7=null;this.acquire(7)
    }
  }
  // Cyberstyx backs out of the tail for sixteen frames. The facing change
  // uses one sample, then the scout flies six columns or four rows per poll.
  sweepFlight(n,d){
    const p=this.p,q=this.rolls,t=n-q.launch;
    if(t<16){d.x=p.x-p.dir*KX((d.duct?5:4)+2*t);return}
    if(d.dock!=null){
      if(n>=d.dock+11){this.recall(true);q.launch=null}
      else d.x+=KX(2*p.dir);
      return
    }
    const [x,y]=this.vector(),oldX=d.x,oldY=d.y,oldDir=d.dir;
    if(!x&&!y){
      d.x+=KX(this.nextRandom(3)-1);
      d.y-=2.2*(this.nextRandom(3)-1)
    }else{
      if(x===d.dir)d.x+=KX(6*x);
      if(!x||d.dir===x||this.room.id!==71&&this.room.id!==107&&!d.coil)d.y+=2.2*y*4;
      if(x)d.dir=x;
    }
    if(d.blind){
      const solid=(x,y)=>KDuct.some(([l,r,z,t])=>x>KX(l-8)&&x<KX(r+8)&&y>KZ(t+5)&&y<KZ(z-5));
      if(solid(d.x,d.y)){
        const hint=d.x!==oldX?(solid(d.x,d.y-19)?'↓':'↑'):(solid(d.x-28,d.y)?'→':'←');
        d.x=oldX;d.y=oldY;
        if(this.time>=d.buzz){
          sound.tone(({'↑':6,'↓':0,'←':2,'→':4})[hint]);d.buzz=this.time+.24;
          if(this.has(64))this.tell(hint,.24)
        }
      }
      if(!d.returning&&this.scoutContact(d)){
        this.burst(...d.target,'#60ffdf',28);sound.play('switch');d.returning=true;
        d.target=[p.x-p.dir*KX(28),p.y-2.2*26]
      }
    }
    if(d.cache||d.coil||d.duct){
      if(d.x<KX(-36)||d.x>KX(350)||d.y<KZ(168)-1e-6||d.y>KZ(-8)+1e-6){d.x=oldX;d.y=oldY}
      const tail=(p.x-d.x)*p.dir/KX(1),z=(p.y-d.y)/2.2;
      if(oldDir===p.dir&&d.dir===p.dir&&tail>=21&&tail<=35&&z>=24-1e-6&&z<=27+1e-6)d.dock=n;
      return
    }
    d.x=clamp(d.x,KX(-20),KX(340));d.y=clamp(d.y,KZ(166),KZ(5));
    if(!d.returning&&this.scoutContact(d))this.dronePulse();
    else if(d.returning&&this.scoutContact(d)&&d.dir===p.dir)d.dock=n
  }
  droneStep(dt){
    const d=this.drone,[x,y]=this.vector(),r=this.room;
    if(d.final){
      if((d.life-=dt)<=0)d.recalled=true;
      return
    }
    if(d.cache||d.coil||d.duct)return;
    if(d.sweep){
      if(r.id===71)for(const s of this.shots)if(!s.owner&&Math.hypot(s.x-d.x,s.y-d.y)<28){
        s.life=0;d.life-=2;this.burst(d.x,d.y,'#feb651',6)
      }
      if((d.life-=dt)<=0){if(d.returning)return this.lose();this.recall();this.damage(12)}
      return
    }
    d.x=clamp(d.x+x*dt*KX(100),KX(8),KX(312));
    d.y=clamp(d.y+y*dt*146.67,KZ(154),KZ(5));d.life-=dt;
    if(d.task&&this.scoutContact(d))return this.dronePulse();
    if(d.life<=0){if(d.returning)return this.lose();this.recall();this.damage(12)}
  }
  scoutContact(d){
    if(d.returning&&d.sweep)return Math.abs(d.x-d.target[0])<=KX(5)&&Math.abs(d.y-d.target[1])<=11;
    if(d.returning)return Math.abs(d.x-d.target[0])<KX(11)&&Math.abs(d.y-d.target[1])<22;
    const [l,b,z,t]=this.room.id===65?[301,306,48,55]:this.room.id===71?[9,22,131,142]:d.coil?[32,41,140,147]:d.blind?[258,267,140,147]:[12,21,140,147];
    return d.x>=KX(l-8)&&d.x<=KX(b+8)&&d.y>=KZ(t+5)&&d.y<=KZ(z-5)
  }
  recall(docked=false){
    if(this.drone?.final&&!docked){this.drone.recalled=true;return}
    if((this.drone?.returning||this.drone?.coil&&this.drone.contact!=null)&&!docked)return this.tell(T("Fly back to Dino","Возвращайся к Дино"));
    if(docked&&(this.room.id===71||this.drone?.cache||this.drone?.coil||this.drone?.duct)){
      const q=this.rolls;
      q.remount=q.hero+(this.p.guard?20:10);
      this.p.lock=q.remount*FRAME-this.age-1e-8
    }
    if(docked&&this.drone?.blind&&this.drone.returning)this.flag("blind");
    if(this.drone?.pod)this.helmet=true;
    this.drone=null;this.keys.clear();this.until=0
  }
  dronePulse(){
    const d=this.drone,r=this.room;
    if(d.task&&this.scoutContact(d)){
      if(d.returning)return this.recall(true);
      this.burst(...d.target,'#60ffdf',28);sound.play('switch');
      d.returning=true;d.target=[this.p.x-KX(31),this.p.y-42];
      if(d.sweep){
        if(this.crossfire)for(const b of this.crossfire)b.stopped=true;
        d.target=[clamp(this.p.x-this.p.dir*KX(r.id===71?28:32),KX(-20),KX(340)),KZ(43)]
      }
      if(r.id===71){
        // The floor panel retracts over one POL4 movement cycle.
        this.pit=true;this.rolls.openPit=this.rolls.frame+3
      }
      return
    }
    for(let e of this.foes)if(Math.hypot(e.x-d.x,e.y-d.y)<64&&e.type!=='POL4')e.freeze=1.5;
    d.life-=1;this.burst(d.x,d.y,'#69ecff',9);sound.play('pulse')
  }
  hiccupStep(dt){
    const p=this.p;
    if(!this.has(35)||p.form!==1||p.air||p.morph>0||p.attack>0){
      p.hiccup=0;return false
    }
    if(p.hiccup>0){
      p.hiccup=Math.max(0,p.hiccup-dt);
      if(p.hiccup<1e-8)p.hiccup=0;
      return true
    }
    return false
  }
  catchRail(grounded=false){
    const p=this.p,q=this.rolls,anchor=p.x+p.dir*KX(16);
    const rail=this.room.id>=74&&this.room.id<=76&&this.room.ledges.some(([l,r])=>anchor>=l&&anchor<r)?[0,0,KZ(151)]:
      this.room.id===55&&anchor>=KX(120)&&anchor<KX(169)?[0,0,KZ(150)]:
      this.room.id===58&&anchor>=KX(25)&&anchor<KX(119)?[0,0,KZ(135)]:
      this.room.id===58&&anchor>=KX(170)&&anchor<KX(280)?[0,0,KZ(158)]:
      this.room.id===43&&anchor>=KX(169)&&anchor<KX(215)?[0,0,KZ(158)]:this.room.ledges.find(([l,r])=>anchor>=l&&anchor<r);
    if(!rail||!this.has(2)||p.swing)return false;
    const top=Math.round((436-rail[2])/2.2);
    const z=Math.round((436-p.y)/2.2);
    if(top-z>160||z<0)return false;
    const slack=grounded?2*Math.floor((top-z-66)/10):2*Math.ceil((top-z-66)/9);
    const rise=slack+1+2*Math.ceil((top-71-z+(grounded?2:2*slack))/5);
    p.swing={rail:top,anchor,grounded,at:grounded?q.hero:Math.floor(this.age/FRAME+1e-8),from:p.x,z,slack,rise};
    if(this.room.id>=74&&this.room.id<=76){
      q.descent=undefined;
      // Height of the service platform determines how much cable unwinds.
      p.swing.rise=z>=50?23:z>=29?33:39;
      p.swing.hoist=z>=50?11:z>=29?13:14
    }else if(this.room.id===101||this.room.id===110){
      p.swing.rise=23;p.swing.hoist=11
    }else if(this.room.id===55||this.room.id===58){
      q.descent=undefined;
      const low=top===135;
      p.swing.rise=low?29:39;
      p.swing.hoist=low?12:14
    }
    q.strides=0;
    p.air=true;p.arc=null;p.move=0;q.action='cable';
    this.lastAction='cable';sound.play('dash');return true
  }
  winch(a){
    const p=this.p,q=this.rolls,n=Math.floor(this.age/FRAME+1e-8);
    if(n===q.frame)return;
    const t=n-a.at,u=t-a.rise,peak=a.rail-(a.grounded?67:71);
    if(t<0)return;
    const paid=a.grounded?0:Math.min(Math.floor(t/2),a.slack/2);
    let lift=Math.max(0,Math.floor((t-a.slack-1)/2));
    if(a.grounded&&a.z===3&&lift===1)lift=0;
    const x=p.x,y=p.y;
    p.y=KZ(Math.min(peak,a.z-4*paid+5*lift-(a.grounded&&lift?2:0)));
    if(a.hoist){
      const remaining=Math.max(0,Math.ceil((a.rise-(a.hoist%2?0:1)-t)/2));
      p.y=t<a.hoist?KZ(a.z):KZ(peak-5*remaining)
    }
    if(u>=5){
      const deck=x=>this.room.id===43&&x>=KX(27)&&x<KX(169)?KZ(84):support(this.room,x);
      const overDeck=deck(a.from+p.dir*KX(37))<=KZ(peak-24);
      p.x=a.from+p.dir*KX(u<7||overDeck?37:49);
      p.y=u>=7&&overDeck?deck(p.x):KZ(peak-(u<7?5:24));
      const shortDrop=this.room.id===76&&deck(a.from+p.dir*KX(37))>KZ(peak-24);
      if(shortDrop){
        p.x=a.from+p.dir*KX(37);
        if(u===8)p.y=deck(p.x)
      }
      if(u===7&&this.room.id===110&&overDeck){
        p.swing=null;p.air=false;q.action=null;q.hero=n+1;q.transit=true;
        p.step={at:this.time,dx:p.x-x,dy:p.y-y,length:FRAME};this.nextRandom(10);return
      }
      if(u===7&&this.room.id===101&&overDeck){
        p.swing=null;p.air=false;q.track={dir:-1};q.hero=n+1;q.action=null;
        p.step={at:this.time,dx:p.x-x,dy:p.y-y,length:FRAME};this.nextRandom(10);return
      }
      if(u===7)q.action='fall';
      if(u>=(shortDrop?9:8)){
        p.swing=null;q.action=null;p.y=deck(p.x);p.air=false;
        if(this.room.id===43&&p.y===KZ(84)&&!q.gallery){
          q.gallery=true;this.pack=['Carryl'];this.spawn();this.foes[0].next=n
        }
        if(p.y===625)return this.lose();
        if(!overDeck&&!shortDrop)q.touchdown=n;
        q.landing=n+1
      }
    }
    if(p.x!==x||p.y!==y)p.step={at:this.time,dx:p.x-x,dy:p.y-y,length:(u>=7?1:2)*FRAME}
  }
  // Once attached the boots take over the controls and leave the pilot
  // suspended. Z41 reverses the pilot's controls, not the boot thrusters.
  bootStep(){
    const p=this.p,q=this.rolls,b=q.boots,n=Math.floor(this.age/FRAME+1e-8);
    if(n===q.frame||n<=b.at||q.crossing)return;
    const x=p.x,y=p.y;
    if(b.landed!=null){
      if(n>=b.landed+2){
        q.boots=null;q.hero=n;q.landing=n+17;
        p.jet=false;p.air=false;p.vx=p.vy=0;
        p.x=KX(clamp(b.col-5,286,311));p.y=KZ(22);p.dir=1;
        this.tell(T('Boots released','Ботинки сняты'))
      }
      return
    }
    if(n<b.at+4){if(this.room.id===54)b.z=Math.min(22,b.z+1)}
    else{
      const dx=Number(this.pressed('right','ne','se'))-Number(this.pressed('left','nw','sw'));
      b.dx=clamp(dx?b.dx+3*dx:b.dx-Math.sign(b.dx),-25,25);
      b.dz=clamp(b.dz+(this.pressed('attack','up','shift')?1:-1),-5,5);
      b.col+=b.dx;b.z+=b.dz;
      if(b.z>95){b.z=95;b.dz=0}
      if(b.col<4){b.col=4;b.dx=0}
      if(this.room.id===54&&b.col>320)q.crossing=n+2;
      if(this.room.id===63&&b.col>=280&&b.z<=22)b.landed=n;
      if(this.room.id===63&&b.col>310){b.col=310;b.dx=0}
      if(b.z< -6&&b.landed==null)return this.lose()
    }
    p.x=KX(b.col);p.y=KZ(b.z);p.vy=-b.dz*2.2/FRAME;
    p.step={at:this.time,dx:p.x-x,dy:p.y-y,length:FRAME}
  }
  // The lower conveyor runs through three independent compression chambers.
  // The upper decks automatically send a returning pilot back down.
  conveyorPrompt(track,branch){
    const label=T(...this.room.name),q=this.rolls,p=this.p;
    if(branch){
      const level=branch===92?1:branch===97?2:3;
      const ask=T('Ride up to level ','Подняться на уровень ')+level+'?';
      this.panel(label,ask,[
        [T('Yes','Да'),()=>{
          track.dest=branch;track.pulse=q.frame+2;
          track.leave=track.pulse+(branch===101?57:65);
          sound.play('switch')
        }],
        [T('No','Нет'),()=>{track.resume=q.frame+2}]
      ],'manifold')
    }else{
      const steer=dir=>()=>{
        p.dir=dir;track.dir=dir;
        q.hero=q.frame+(dir>0?3:2);track.resume=q.hero+2
      };
      this.panel(label,T('Which way on the conveyor?','Куда ехать по конвейеру?'),[
        [T('← Left','← Влево'),steer(-1)],[T('Right →','Вправо →'),steer(1)]
      ],'manifold')
    }
  }
  trackRolls(n,t){
    const q=this.rolls,p=this.p,id=this.room.id;
    if(t.from){
      if(n===4){
        p.x=KX(t.column);p.y=KGround(this.room,p.x);p.dir=t.dir;
        this.nextRandom(10)
      }
      if(id>=92&&n===6)this.nextRandom(10);
      const age=n-t.start;
      if(id<92&&age>=0&&age<32&&!(age%8)){this.nextRandom(8);this.nextRandom(10)}
      if(age<34)return;
      t.from=null;
      if(id<92){this.conveyorPrompt(t);q.hero=Infinity;return}
    }
    if(n===t.pulse)q.hero=n;
    if(n<q.hero)return;
    this.nextRandom(10);q.hero=n+2;
    const elapsed=n-t.pulse;
    if(elapsed>=0&&elapsed<32&&elapsed%8===0){this.nextRandom(8);this.nextRandom(10)}
    if(t.ask){
      const level=t.ask;t.ask=null;this.conveyorPrompt(t,level)
    }
  }
  conveyorStep(n,t){
    const p=this.p,q=this.rolls,id=this.room.id;
    if(n===q.frame||n<q.hero||n<t.resume||q.arriving&&n<6||t.dest)return;
    if(t.from&&(id<92||n<t.start+34))return;
    const x=p.x,y=p.y;
    if(x>KX(320)||x<0){q.crossing=n+1;q.left=x<0;return}
    const col=x/KX(1);
    if(id===88&&t.dir>0&&col>=243){
      const i=t.drop=(t.drop||0)+1;
      p.x+=KX(i===2?4:9);p.y=KZ([43,39,28,14][i]);
      if(i===3){q.track=null;p.move=1;q.strides=3}
    }else if(id>=92){
      if(t.dir<0&&col<=(id===101?160:128)){
        t.pulse=n;t.leave=n+(id===92?47:57);t.dest=this.room.down;
        sound.play('switch');return
      }
      if(t.dir>0&&col>=(id===101?236:204)){
        const i=t.drop=(t.drop||0)+1;
        p.x+=KX(i===2?4:9);p.y=KZ([66,62,51,40][i]);
        if(i===3){q.track=null;p.move=1;q.strides=3}
      }else p.x+=KX(t.dir*4)
    }else{
      p.x+=KX(t.dir*4);
      const next=p.x/KX(1);
      for(const [at,level] of (id===87?[[176,92],[300,101]]:[[156,97]])){
        if(level===t.passed)continue;
        if((next-at)*t.dir>=0&&(col-at)*t.dir<0){
          t.passed=level;t.ask=level;break
        }
      }
    }
    p.step={at:this.time,dx:p.x-x,dy:p.y-y,length:2*FRAME,ride:true}
  }
  conveyorTransfer(t){
    const p=this.p,from=this.room.id,to=t.dest,x=p.x,y=p.y;
    const extra=this.age-(t.leave+1)*FRAME;
    this.enter(to,x);this.age=extra;p.x=x;p.y=y;
    const q=this.rolls;
    const start=to===92?28:from===92?46:to===88?43:37;
    const column=to>=92?(to===101?168:136):(from===97?157:from===101?302:177);
    q.track={from,start,column,dir:to>=92?1:-1,passed:from};
    q.hero=start+34
  }
  // The press packs the pilot for transport. The belt moves independently
  // of steering until the short chute empties into the next chamber.
  inChute(){
    const q=this.rolls;
    return q.belt&&q.frame<6||q.mini&&q.frame<16
  }
  compactorStep(n,dir){
    const p=this.p,q=this.rolls,id=this.room.id;
    if(n===q.frame||n<q.hero||q.arriving&&n<6)return;
    const x=p.x,y=p.y;
    if(q.belt){
      if(p.x<=KX(320))p.x+=KX(4);
      p.move=0;p.stride=0;
      if(id===84&&p.x>=KX(136)&&q.compress==null){q.compress=n;sound.play('switch')}
      if(x>KX(320))q.crossing=n+1
    }else if(n<18){
      if(n>=12){
        const [col,z]=[[25,36],[29,25],[30,14]][(n-12)/2];p.x=KX(col);p.y=KZ(z)
      }else p.x+=KX(4)
    }else if(n<366){
      if(dir&&dir!==p.dir)p.dir=dir;
      else p.x=clamp(p.x+KX(4*dir),KX(30),KX(286));
      p.move=dir;p.odometer+=Math.abs(p.x-x);p.stride=Number(p.x!==x)
    }else{
      q.mini=false;q.strides=0;q.tap=0;p.move=0;p.form=1;
      q.shift={at:n,from:1,to:1};q.morph=7;
      p.lock=p.morph=(n+7)*FRAME-this.age-1e-8;sound.play('switch')
    }
    if(p.x!==x||p.y!==y)p.step={at:this.time,dx:p.x-x,dy:p.y-y,length:FRAME*2,ride:!!q.belt}
  }
  polyglotStep(n){
    const q=this.rolls,p=this.p;
    if(n===4&&!this.done('words')){
      q.poly={x:KX(270),y:KZ(15),dir:-1,hp:1,vx:0,stride:-6,steps:0,inward:0,pilotX:p.x};
      return
    }
    const e=q.poly;
    if(!e)return;
    if(!e.hp){q.poly=null;return}
    if(n===e.hit){
      e.hp=0;e.vx=0;this.flag('words');this.run.score+=50;
      this.burst(e.x,e.y-46,'#ff8635',24);sound.play('break');return
    }
    // Polyglot acts before the pilot. Its decisions use the previous footfall.
    const dx=(e.pilotX-e.x)/KX(1);
    e.pilotX=p.x;e.vx=0;
    if(e.turn!=null&&n===e.turn+(e.wall?3:2))e.dir=-e.dir;
    if(e.swing!=null&&n===e.swing+4&&q.mini&&dx*e.dir>=8&&dx*e.dir<=24){
      p.hp=Math.max(0,p.hp-1);
      this.burst(e.x+KX(17)*e.dir,e.y-48,'#ff6535',5);sound.play('hurt');
      if(!p.hp)return this.lose()
    }
    if(e.wait==null||n>=e.wait){
      e.turn=e.swing=null;e.wall=false;
      if(!e.steps&&!e.pending){
        let face;
        if(q.mini){
          // At close range either strike or continue the previous stride.
          const range=Math.abs(dx),pass=range<16&&this.nextRandom(4)!==0;
          if(range>=26)e.stride=dx>=0?6:-6;
          e.steps=pass||range>=26?3:0;
          face=dx>=(e.steps?e.stride:0)?1:-1
        }else{
          // When Kenrae regains his size, flee. A wall forces three strides
          // back into the room before the next attempt to get away.
          if(!e.inward)e.stride=dx>=0?-6:6;
          face=Math.sign(e.stride);e.steps=3
        }
        if(face!==e.dir){e.turn=n;e.wait=n+4;e.pending=true}
      }
      if(e.turn==null){
        e.pending=false;
        if(!e.steps){e.swing=n;e.wait=n+5}
        else{
          const next=e.x+KX(e.stride);
          if(!q.mini&&(next<KX(22)&&e.stride<0||next>KX(289)&&e.stride>0)){
            e.wall=true;e.turn=n;e.wait=n+5;e.steps=0;e.inward=9;e.stride=-e.stride
          }else{
            e.x=next;e.vx=e.stride;e.steps--;
            if(e.inward)e.inward--
          }
        }
      }
    }
    if(!q.mini&&q.action==='fork'&&n===q.started+7){
      const reach=(e.x-p.x)*p.dir/KX(1);
      if(reach>=39&&reach<=73&&Math.abs(p.y-e.y)<2.2*12)e.hit=n+1
    }
  }
  move(dt){
    const p=this.p,r=this.room;
    if(p.swing?.shaft)return this.shaftStep();
    if(p.swing?.rail)return this.winch(p.swing);
    if(p.swing){
      const a=p.swing,q=Math.min(1,(a.t+=dt)/1.09);
      p.x=a.from+(a.to-a.from)*(.5-.5*Math.cos(Math.PI*q));
      p.y=a.start+(a.end-a.start)*q-91*Math.sin(Math.PI*q);
      if(q===1){p.swing=null;p.y=a.end}
      return
    }
    const [dx]=this.vector(),was=p.y,before=p.x;
    if(this.rolls.boots)return this.bootStep();
    const twin=this.mirror();
    if(twin&&twin.boot!=null&&!twin.online){p.move=0;return}
    let dir=this.pressed('shift','attack')||p.stun>0||p.morph>0||p.attack>0||this.helmet||this.drone?0:dx;
    const q=this.rolls,frame=Math.floor(this.age/FRAME+1e-8);
    const step=this.wetlandSteps()&&!p.air;
    const poll=step&&frame!==q.frame&&frame>=q.hero&&(!q.arriving||frame>=6)&&!(frame>=q.liftAt);
    if(q.isaak){
      if(!q.broadcastEnd||frame<q.broadcastEnd)return;
      q.isaak=false;q.hero=frame;this.flag(r.id)
    }
    if(this.drone?.coil||q.portal||q.transport!=null)return;
    if(frame<q.remount||q.crossing||r.id===45&&q.cityEntry&&q.arriving)return;
    if((r.id===56||r.id===57)&&q.frame!==frame)q.flightX=before;
    if(r.id===44&&q.frame!==frame)q.pilotX=before;
    if(q.liftSide&&frame>=q.liftSide.at){
      q.left=q.liftSide.dir<0;q.liftSide=null;
      p.x=KX(q.left?-1:321);q.crossing=frame+1;q.hero=frame;return
    }
    if(r.id===83&&!p.air&&p.x>=KX(202)&&!q.belt&&frame>q.landing-1&&p.y===KZ(40)){
      q.belt=true;q.strides=0;q.action=null;q.tap=0;p.attack=p.lock=0;
      q.hero=frame
    }
    if(q.belt||q.mini)return this.compactorStep(frame,dx);
    if(r.device==='branch'&&!p.air&&!q.track&&frame>=q.landing&&p.y===KZ(r.id<92?43:66)){
      q.track={dir:p.dir};q.strides=0;q.tap=0;q.action=q.queuedAim=null;
      q.hero=frame+(r.id>=92?1:0);
      if(r.id>=92)this.nextRandom(10);
      p.move=p.stride=p.attack=p.lock=0
    }
    if(q.track)return this.conveyorStep(frame,q.track);
    if(q.transit){
      if(poll&&p.x<KX(212)){
        p.x+=KX(4);p.step={at:this.time,dx:KX(4),dy:0,length:2*FRAME,ride:true};
        if(p.x>=KX(212))q.arrival=frame+23
      }
      return
    }
    if(q.airCross!=null){
      if(frame>q.airCross)q.crossing=q.airCross+2;
      return
    }
    if(q.riding&&poll&&r.id===21&&p.x+KX(6)>=KX(169)){
      // The ride ends against the high bank. Only a jump clears the lip.
      q.riding=false;q.tarEnd=frame+5;q.tap=0;
      this.foes[0].carrying=true
    }
    if(q.riding){
      p.dir=1;p.move=0;p.stride=0;p.y=KZ(29);
      // The rider sits for one poll while the beast changes direction
      // and one more during the handoff into the second stretch of tar.
      if(poll&&(q.mountAt!=null?frame>q.mountAt:frame!==8)){
        p.x+=KX(6);p.step={at:this.time,dx:KX(6),dy:0,length:2*FRAME,ride:true};
        if(p.x>KX(320))q.crossing=frame+1
      }
      return
    }
    if(step&&q.strides&&(!p.morph&&!p.stun&&!p.attack))dir=p.dir;
    if(step&&(q.endBite===frame||frame<q.gromFireEnd||frame<q.volleyEnd||q.axeCycle&&q.action==='axe'||q.forkCycle&&q.action==='fork'))dir=0;
    if(step&&poll){
      if(!dx&&q.tap&&!this.pressed('shift','attack')&&!p.stun&&!p.morph&&!p.attack)dir=q.tap;
      q.tap=0
    }
    if(step&&(q.shift&&frame===q.shift.at+(q.shift.duration||7)||frame<=q.landing||frame<=q.tarEnd))dir=0;
    if(step&&([24,25,74,81,103,109,113,116,118,119,121,122,125].includes(r.id)||r.device==='valve'||r.device==='pair')){
      if(q.turn){
        if(frame>=q.turn.at+(r.id===81||r.id>=113?5:4))p.dir=q.turn.dir;
        if(frame<q.turn.at+8)dir=0;else q.turn=null
      }else if(dir&&dir!==p.dir){
        if(poll)q.turn={at:frame,dir};
        dir=0
      }
    }
    if(p.charging||this.hiccupStep(dt)&&(r.id!==126||p.hiccup>0))dir=0;
    if(this.rolls.hiccup!=null&&this.rolls.hiccup*FRAME<=this.age+1e-8){
      const at=this.rolls.hiccup;delete this.rolls.hiccup;
      if(p.form===1&&!p.air&&!p.morph){p.hiccup=(at+6)*FRAME-this.age;dir=0}
    }
    if(step&&(r.id===29||r.id===43||r.id>=50&&r.id<=53||r.id>=64&&r.id<=71)&&p.form===1){
      if(dir&&dir!==p.dir&&!q.turn){
        if(poll)q.turn={at:frame,dir};
        else dir=0
      }
      if(q.turn){
        if(frame>=q.turn.at+4)p.dir=q.turn.dir;
        if(frame<q.turn.at+8)dir=0;
        else q.turn=null
      }
    }
    // Skudar tests the field until Dino actually takes the next step.
    if(dir&&(r.id!==125||poll))p.guard=0;
    dir=this.sampleCombat(dir,dt);
    const v=KX(p.form===3?2:4)/FRAME*(this.has(99)?1.23:1);
    if(dir&&!p.air)p.dir=dir;
    const moving=this.ferry(),ride=r.platform&&!q.skyLift&&!p.air&&Math.abs(p.x-this.platformX)<52&&Math.abs(was-KZ(21))<2;
    if(ride)p.x+=moving-this.platformX;
    this.platformX=moving;
    if(r.platform){
      // On contact the shuttle locks its horizontal carriage and cycles the lift.
      const z=q.skyLift?21+3*(21-Math.abs(21-(Math.floor((frame-q.skyLift.at)/2)+1)%42)):21;
      this.platformY=KZ(z);
      if(q.skyLift&&Math.abs(p.x-moving)<52&&p.arc?.at===frame)p.arc.start=this.platformY
    }
    if(p.air){
      if(p.arc?.at!=null){
        const a=p.arc,t=clamp(frame-a.at+1,0,8),[x,h]=jumpAt(t);
        p.x=a.x+x*a.dir;
        // The drowned trail is compressed below the waterline.
        const depth=r.id===7?38:0,z=436-a.start-depth;
        p.y=KZ(z/(z<0?.61:2.2)+h/2.2)-depth;
        p.vy=t<8?-1:0;
        if(frame!==q.frame&&t>=3)p.step={at:this.time,dx:p.x-before,dy:p.y-was,length:FRAME};
        if(r.id===54&&t>=6&&t<=8&&Math.abs(p.x-KX(166))<=KX(24)&&p.y>=KZ(35)){
          if(!a.catchAt)a.catchAt=frame+1;
          if(frame<a.catchAt)return;
          q.boots={at:frame,col:166,z:20,dx:0,dz:0};
          this.flag('boots');p.arc=null;p.jet=true;p.x=KX(166);p.y=KZ(20);p.vy=0;p.step=null;
          this.until=0;sound.play('get');return
        }
        if((r.id===30||r.id===31||r.id===86)&&p.x>KX(320)){
          if(t===6&&a.x+KX(85)>KX(320)){
            // A boundary in the long central stride ends the jump at
            // the intermediate contact instead of the second footfall.
            p.x=a.x+KX(85);p.y=a.start-28*2.2;
            q.airCross=frame-1;q.crossing=frame+1
          }else q.airCross=frame;
          return
        }
        if(r.id===85&&p.x>KX(320)&&this.done('words')){
          q.airCross=frame;return
        }
        if(r.id===21&&p.x>KX(320)){
          q.airCross=frame;return
        }
        if((r.mud||r.id===80||r.id===87)&&t===6&&a.start>KZ(62)){
          // The high bank breaks the descending arc halfway through a step.
          const ledge=a.x+KX(85)*a.dir;
          const landing=support(r,ledge);
          if(landing<a.start&&a.start-2.2*28>=landing){
            p.x=ledge;p.y=landing;p.arc=null;p.vx=p.vy=0;p.air=false;
            q.landing=frame+1;
            p.step={at:this.time,dx:p.x-before,dy:p.y-was,length:FRAME};
            return
          }
        }
        if((r.id===56||r.id===60)&&t===8&&support(r,p.x)-p.y>47*2.2&&support(r,p.x)<500){
          // A full lower deck needs a second descending stride.
          if(a.drop==null){a.drop=frame;q.landing=frame+3;q.touchdown=frame+2}
          const down=frame-a.drop;
          p.x+=KX(down===0?5:10)*a.dir;
          if(down<2)p.y+=(down?47:19)*2.2;
          else{p.y=support(r,p.x);p.arc=null;p.vx=p.vy=0;p.air=false}
          if(frame!==q.frame)p.step={at:this.time,dx:p.x-before,dy:p.y-was,length:FRAME};
          return
        }
        if((r.id===45||r.id===46||r.id===59||r.id===76||r.id===82||r.id===83||r.id===86||r.device==='branch')&&t>=6){
          // The sky bridge has two different landing heights. Check the
          // raised shelf before completing the last stride. For a lower
          // shelf the first drop is 19 rows and can carry five columns.
          const floor=support(r,p.x),drop=floor-p.y;
          if(floor<500&&drop<=(t===8?19*2.2:0)+1e-6){
            p.y=floor;p.arc=null;p.vx=p.vy=0;p.air=false;q.landing=frame+1;
            p.step={at:this.time,dx:p.x-before,dy:p.y-was,length:FRAME};return
          }
          if(t===8&&floor<500&&drop<=47*2.2&&support(r,p.x+KX(5)*a.dir)<500){
            p.x+=KX(5)*a.dir;p.y+=19*2.2;
            if(a.drop==null){a.drop=frame;q.landing=frame+2;q.touchdown=frame+1}
            if(frame!==a.drop){p.y=support(r,p.x);p.arc=null;p.vx=p.vy=0;p.air=false}
            if(frame!==q.frame)p.step={at:this.time,dx:p.x-before,dy:p.y-was,length:FRAME};
            return
          }
        }
        if(r.id===43&&t>=6&&p.x>=KX(215)&&was<=KZ(99)&&p.y>=KZ(99)){
          p.y=KZ(99);p.arc=null;p.vx=p.vy=0;p.air=false;q.landing=frame+1;
          p.step={at:this.time,dx:p.x-before,dy:p.y-was,length:FRAME};return
        }
        if(r.id===24&&t>=6&&p.x>=KX(171)&&was<=KZ(96)&&p.y>=KZ(96)){
          p.y=KZ(96);p.arc=null;p.vx=p.vy=0;p.air=false;q.landing=frame+1;
          p.step={at:this.time,dx:p.x-before,dy:p.y-was,length:FRAME};return
        }
        if(t===8){
          p.arc=null;p.vx=0;
          if(r.id===15&&support(r,p.x)===625){
            p.x+=KX(5)*a.dir;p.y+=14*2.2;q.action='fall';
            if(a.grab||this.pressed('shift')&&this.pressed(a.dir===1?'nw':'ne'))this.catchRail();
            return
          }
        }
      }else if(p.arc){
        const a=p.arc,[x,z]=jumpAt(a.frame);
        a.frame=a.poll==null?Math.min(8,a.frame+dt/FRAME):clamp(frame-a.poll+1,0,8);
        const [u,h]=jumpAt(a.frame);
        p.x+=(u-x)*a.dir;p.y=a.start-h;
        p.vy=a.frame<=2?-1:(z-h)/dt;
        p.vx=a.dir*v;
        if(a.frame>=8){p.arc=null;if(support(r,p.x)===625)p.vx=0}
      }else{
        if(dir&&p.vx)p.vx=dir*Math.max(Math.abs(p.vx),v);
        p.x+=p.vx*dt;p.vy+=1450*dt;p.y+=dt*p.vy
      }
    }else{
      if(!step&&(r.id!==126||p.form!==1))p.x+=dir*v*dt;
      else if(poll&&dir)p.x+=dir*KX(p.form===3?4:8);
      const edge=this.bossEdge();
      const chic=this.foes[0];
      if(chic?.type==='Chic'&&chic.hp>0&&dir===p.dir&&p.form===1&&
        (chic.x-before)*dir>0&&(chic.x-p.x)*dir<KX(60)){p.x=before;q.strides=0}
      if(r.id===12&&this.foes.length&&p.x>KX(190)&&p.x>before){p.x=before;q.strides=0}
      if([94,113,118,119,122,125].includes(r.id)&&p.x>edge&&edge-before>=KX(2)){
        p.x=before;q.strides=r.id===118&&p.form===3?Math.max(0,(q.strides||0)-1):0
      }
      else if(before<=edge&&(p.x>edge||[81,94,113,116,118,119,122,125].includes(r.id)&&dir===1&&edge-p.x<KX(2)))p.x=edge
    }
    p.move=dir;
    let surface=support(r,p.x);
    if(r.id===20&&p.air&&!p.arc&&q.landing===frame+1){
      p.air=false;
      if(this.boardZlorus(frame)){
        p.step={at:this.time,dx:p.x-before,dy:p.y-was,length:FRAME};return
      }
      p.air=true
    }
    if(this.wetlandSteps()&&(p.step||p.x!==before))surface=Math.min(KGround(r,clamp(p.x-KX(6),0,999)),KGround(r,clamp(p.x+KX(6),0,999)));
    // The bridge doubles as the ceiling over the Sakaspa gate.
    if(r.id===43&&was<=KZ(84)&&p.x>=KX(27)&&p.x<KX(175))surface=KZ(84);
    const bridge=r.id===24||r.id===25;
    if(bridge&&was<=KZ(96)&&p.x>=KX(r.id===24?171:0))surface=KZ(96);
    if(p.y>surface+19&&was>surface+19){
      if([37,38,43,55,58,74,75,76,82,83,101,110].includes(r.id))q.strides=0;
      p.x=before;surface=support(r,before);
      if(!p.air)this.tell(r.id===82?T('Jump onto the spring, then launch Cyberstyx','Запрыгни на пружину, затем запусти разведчика'):T('Jump or use the grapple','Прыгни или используй трос'),.32)
    }
    if(this.underRoof(p.x,Math.min(surface,p.y),p.form)){
      if(this.underRoof(p.x,was,p.form)&&!this.underRoof(before,was,p.form)){
        p.x=before;surface=support(r,before);this.tell(T('Low clearance • Tank','Низкий проход • Танк'),.35)
      }else if(p.arc){
        for(const [l,b,y] of r.ledges)if(p.x+KX(6)>=l&&p.x-KX(6)<b)p.y=Math.max(p.y,y+62*2.2)
      }else if(p.vy<0){p.y=was;p.vy=0}
    }
    if(r.platform&&Math.abs(p.x-moving)<52&&was<=this.platformY+7){
      surface=this.platformY;
      if(!q.skyLift&&p.y>=surface&&p.vy>=0)q.skyLift={x:moving,at:frame+1}
    }
    if(surface===625&&!p.air&&r.holes.some(([l,b])=>p.x>l&&p.x<b&&b-l<20))surface=was;
    // Falling off a ledge releases the walking cycle. The first drop
    // takes two frames. The following drops are one frame apart.
    if((r.id===22||r.id===24||r.id===36||r.id===38||r.id===41||r.id===44||r.id===58||r.id>=75&&r.id<=77||r.id===80||r.id===82||r.id===83||r.id===86)&&step&&surface<500&&surface-was>19&&q.descent==null){
      q.descent=frame;q.fallFrom=was;
      q.landing=frame+(surface-was>83*2.2?5:surface-was>47*2.2?4:3)
    }
    if(q.descent!=null&&frame<=q.landing){
      const t=frame-q.descent;
      if(frame<q.landing)surface=q.fallFrom+(t<2?0:t===2?19:t===3?47:83)*2.2;
      p.y=surface
    }
    if(r.id===21&&step&&frame<=q.tarEnd){
      surface=frame<q.tarEnd-1?KZ(29):frame===q.tarEnd-1?KZ(10):KZ(5);
      p.y=surface
    }
    if(r.id===20&&step&&surface===KZ(25))q.tarEnd=undefined;
    if(r.id===20&&step&&surface===KZ(5)&&was<surface){
      q.tarEnd??=frame+3;
      if(frame<q.tarEnd)surface=frame===q.tarEnd-1?KZ(6):was;
      p.y=surface
    }
    if(p.y>=surface&&p.vy>=0){p.y=surface;p.vy=0;p.air=false;p.arc=null}
    else if(p.y<surface&&!p.air&&surface-was<=19){p.y=surface}
    else if(p.y<surface&&!p.air){p.air=true;p.vx=v*dir;p.vy=0}
    if(r.id===34&&p.x<KX(95)&&dir<0){this.vertical('down');if(this.room===r){p.x=KX(95);p.y=KZ(61);p.air=false}return}
    if(p.y>510||(r.water&&p.x>=r.water[0]&&p.x<r.water[1]&&p.y>=r.water[2])){this.lose();return}
    for(const hazard of r.risks){
      const [type,x]=hazard,z=this.hazard(hazard);
      if(type==='fire'){
        // On stepped terrain a vent reads the last completed footfall.
        const timed=this.wetlandSteps(),px=timed?before:p.x;
        if(timed&&q.frame===frame)continue;
        if(Math.abs(px-x)<=KX(56)||this.vents.has(x)){
          const last=this.vents.get(x)??(timed?-1/18:0),phase=last+(timed?FRAME:dt)/hazard[2];
          if(phase>=(r.id===77?17/18:1)-1e-8)this.vents.delete(x);else this.vents.set(x,phase);
          if(Math.abs(px-x)>=KX(22)||(timed?was:p.y)<=KZ(65))continue;
          if(r.id===77){
            // Each furnace vents twice in its 18-frame cycle. The burst
            // stops a stride without knocking the pilot off the floor.
            const tick=Math.round(phase*18);
            if((tick===3||tick===11)&&!p.guard&&!p.morph){
              if(!p.air){p.x=before;p.step=null;p.move=0}
              this.cityImpact(frame,4,0)
            }
          }else if(last<2/18&&phase>=2/18)this.damage(4,false,timed?'vent':null)
        }
        continue
      }
      if(Math.abs(p.x-x)<(type==='press'?52:29)&&z<.43){
        if(type==='beam'&&this.has(41)&&p.form===3)continue;
        this.damage(type==='press'?41:20)
      }
    }
    // The airborne coupler checks the leading edge of the next jump step.
    if(r.suspended&&p.arc?.at!=null&&!this.has(r.item)){
      const a=p.arc,[x]=jumpAt(clamp(frame-a.at+2,0,8));
      if(this.touches(r.x,KZ(115),KX(12),11,{...p,x:a.x+x*a.dir}))this.acquire(r.item)
    }
    if(r.item&&!r.droneId&&this.touches(r.x,r.suspended?236:KGround(r,r.x)-21,r.id===130?KX(10):24,24)&&!this.has(r.item))this.acquire(r.item);
    if(this.jupiter){
      const j=this.jupiter;
      if(j.age!=null){
        j.age+=dt;
        const n=Math.max(0,j.age/FRAME-3);
        j.y=KZ(Math.max(25,103-n*(n+6)))
      }
      if(this.touches(j.x,j.y,KX(12),11)){this.jupiter=null;this.acquire(8)}
    }
    if(r.drop&&this.dropX&&!this.has(r.drop)&&this.touches(this.dropX,r.id===25?KZ(96):KGround(r,this.dropX)-18,r.id===25?KX(12):30,18))this.acquire(r.drop);
    if(r.id===44&&!q.breached&&p.x>KX(145)&&p.x>before){
      p.x=before;q.strides=0
    }
    if(r.id===25&&(!this.done('seal')||p.y<=KZ(96))){
      const limit=KX(p.y<=KZ(96)?304:260);
      if(p.x>limit){p.x=limit;q.strides=0}
    }
    if(twin)p.x=clamp(p.x,twin.online?KX(64):KX(2),KX(256));
    if(this.mode?.type==='final'){
      p.x=clamp(p.x,KX(8),580)
    }
    if(r.id===108&&!this.done('bulkhead'))p.x=Math.min(KX(252),p.x);
    if(r.id===106&&!this.done('blind')&&p.x>KX(166)&&p.x>before){p.x=before;q.strides=0}
    if(r.id===71&&!this.done('stomach'))p.x=Math.max(KX(234),p.x);
    if(r.device==='pressure'&&(!this.done('pressure')||p.form!==3)){
      if(p.x>=719&&p.x<=880)p.x=p.x<800?718:881
    }
    const travel=!p.air&&dir&&!ride?(p.x-before)*p.dir:0;
    p.odometer+=travel;p.walk+=Math.abs(travel)*.05;
    p.stride=Math.abs(travel)>.0001?1:Math.max(0,p.stride-9*dt);
    if(step&&travel){
      q.strides=(q.strides|| (p.form===1?4:3))-1;
      // Cycling a moving Cyborg directly to Tank goes through Dino for
      // the last planted footfall, before the transformation itself.
      if(!q.strides&&r.id===32&&q.nextForm===3&&p.form===1)p.form=2;
      // Cyborg commits the next stride on its fourth footfall.
      if(!q.strides&&p.form===1&&dx===p.dir&&!this.pressed('shift','attack')&&!q.nextForm)q.strides=4;
      if(frame<q.tarEnd||frame===q.descent)q.strides=0;
      // A direct Cyborg-to-Tank command queues Dino on the final footfall.
      if(!q.strides&&q.nextForm===3&&p.form===1&&r.id>=34&&r.id<=44)p.form=2;
      p.step={at:this.time,dx:p.x-before,dy:p.y-was,length:2*FRAME}
    }
    if(r.id===29&&travel&&(p.x>KX(232)&&dir>0||p.x<KX(this.run.floor===0?72:88)&&dir<0)){
      q.liftSide={at:frame+1,dir};return
    }
    if(r.id===44&&p.x>=0&&p.x<KX(2)&&dir>=0)return;
    if(step&&(r.id>=50&&r.id<=53||r.id>=64&&r.id<=71||r.id>=89&&r.id<=105)&&p.x<KX(6)&&dir<0){
      if(p.x<0){q.crossing=frame+1;q.left=true}
      return
    }
    if(r.id===25&&p.x<KX(6)&&dir<0){
      if(p.x<0){q.crossing=frame+1;q.left=true}
      return
    }
    if(step&&p.x>KX(320)&&dir===1&&travel>0){
      if(!q.crossing)q.crossing=frame+1;
      return
    }
    const bank=r.id===130||r.id===2;
    const rightEdge=this.wetlandSteps()?Infinity:984;
    if((p.x<=16||p.x>=rightEdge)&&!(r.id===126&&p.form===1&&!p.air)){
      const side=p.x<500?-1:1;
      // A hit can push the hero inside the exit margin, one world unit from zero.
      const minimum=before>0&&Number.isFinite(this.bossEdge())?Math.min(16,before):this.wetlandSteps()||bank||r.id===40?KX(2):16;
      p.x=clamp(p.x,minimum,rightEdge);
      if(!p.air&&dir===side&&!(side<0&&this.probe?.x>=0&&Number.isFinite(this.bossEdge())))this.exit(side)
    }
  }
  ghostStep(e,n){
    const p=this.probe||this.p;
    e.phased??=true;
    if(n===e.appear){
      e.phased=false;
      e.vanish=n+(e.close?10:20+4*this.nextRandom(5));
      e.next=e.vanish+10
    }
    if(n===e.vanish)e.phased=true;
    if(!e.phased){
      if(e.close&&n===e.appear+4)this.nextRandom(2);
      if(e.close?n===e.appear+2:(n-e.appear)%2===0){
        e.x+=KX(this.nextRandom(3)-1);e.altitude-=2.2*(this.nextRandom(3)-1)
      }
      if(n===e.impact){
        const strike=e.high?this.touches(e.x+e.punchDir*KX(11.5),e.altitude-2.2*6,KX(4.5),2.2*2,p):
          this.touches(e.x+e.punchDir*KX(9.5),e.altitude+2.2*7.5,KX(5.5),2.2*3.5,p);
        if(strike)this.damage(3,true)
      }
    }
    if(n<(e.next??4))return;
    // The ghost checks for overlap two frames after choosing a distant point.
    if(e.retry&&!(Math.abs(p.x-e.x)<=KX(40)&&e.altitude>=p.y-2.2*82)){
      e.retry=false;e.appear=n+6;e.next=e.appear;return
    }
    e.next=n+2;
    const r=e.retry?4:this.nextRandom(20);
    if(r>=10)return;
    e.close=r<4;
    if(e.close){
      e.high=r<2;e.punchDir=this.nextRandom(2)?1:-1;
      const dx=-10*e.punchDir+this.nextRandom(12);
      const dz=r<2?35+this.nextRandom(14):41+this.nextRandom(23);
      e.x=p.x+KX(dx);e.altitude=p.y-2.2*dz;e.impact=n+12
    }else{
      e.x=KX(30+this.nextRandom(260));e.altitude=KZ(50+this.nextRandom(90));
      e.retry=true;return
    }
    e.appear=n+6;e.next=e.appear
  }
  patrolStep(e,n){
    const d=e.dir=this.intercept?-1:1,z=this.room.id===53?22:17;
    if(e.fall!=null){
      const t=n-e.fall;
      if(t>=15){
        e.hp=0;this.flag('stomach');this.run.score+=e.rank;this.shots=[];
        this.burst(e.x,409,'#ffaa55',42);sound.play('win')
      }else if(t>=5){
        const height=[5,-15,-43,-79,-123][Math.floor((t-5)/2)];
        e.y=KZ(17)-64+(17-height)*2.2
      }
      return
    }
    e.y=KZ(z)-64;
    // A blocked stride uses one slot. A complete stride uses four.
    e.next??=4;
    if(n<4||(n-4)%3)return;
    if(n>=e.next){
      if(e.volley){
        e.rounds??=1+this.patrolRandom(3);
        this.shots.push({x:e.x+d*KX(50),y:KZ(z+50),vx:d*KX(22)/FRAME,vy:4.4/FRAME,
          hit:103,life:2,owner:false,pol4:true,launch:this.rolls.frame,origin:e.x+d*KX(50),height:KZ(z+50)});
        sound.play('pulse');
        if(--e.rounds)e.next=n+6;
        else{e.next=n+12;e.volley=false;e.rounds=null}
      }else{
        if(!e.footsteps){
          if(!e.steps)e.steps=1+this.patrolRandom(3);
          e.steps--;
          const advance=this.patrolRandom(2);
          if(advance&&(this.p.x-e.x)*d>=KX(110))e.footsteps=[13,21,4,16];
          else if((!advance||this.patrolRandom(2))&&(d===1?e.x>=KX(90):e.x<=KX(260)))e.footsteps=[-16,-4,-21,-13]
        }
        if(e.footsteps){
          e.x+=d*KX(e.footsteps.shift());
          if(!e.footsteps.length)e.footsteps=null
        }
        e.next=n+3;
        if(!e.footsteps&&!e.steps){e.volley=true;e.next+=6}
      }
    }
    // Floor ends at 143 and resumes at 184. The foot sensor extends six pixels.
    if(this.pit&&this.rolls.frame>=(this.rolls.openPit??-1)&&e.x>=KX(150)&&e.x<=KX(177))e.fall=n
  }
  bossStep(e){
    const p=this.probe||this.p,n=Math.floor(e.clock/FRAME+1e-8);
    if(n===e.frame)return;
    e.frame=n;
    const zone=(l,r,b,t)=>this.touches(KX((l+r)/2),KZ((b+t)/2),KX((r-l)/2),1.1*(t-b),p);
    const shot=(x,z,speed,hit,accel=0,delay=0)=>{
      this.shots.push({x:KX(x),y:KZ(z),vx:-KX(speed)/FRAME,vy:0,hit,life:3,owner:false,
        timed:true,speed,accel,delay,source:e.type,startX:KX(x),phase:e.clock-n*FRAME});sound.play('pulse')
    };
    if(e.type==='Double'&&e.boot!=null){
      e.phase=Math.floor((e.clock-e.boot)/FRAME);
      if(e.phase>=104)e.online=true;
      if(e.launch&&n>=e.launch.at){
        const {own,enemy,at}=e.launch;e.launch=null;
        for(const side of [true,false])if(side?own:enemy){
          const dir=(side?1:-1)*p.dir,x=(side?p.x:e.x)+dir*KX(5);
          this.shots.push({kind:'torpedo',at,dir,origin:x,x,y:p.y-49*2.2,vx:dir*KX(4)/FRAME,
            vy:0,hit:100,life:2,owner:side,arena:true,paired:true})
        }
        sound.play('break')
      }
    }else if(e.type==='Blacky'){
      // Dino closes its jaws on the barrel, one poll before the mount responds.
      if(this.rolls.jaws!=null&&n===this.rolls.jaws+1&&p.form===2&&p.dir===1&&e.x-p.x<=275&&p.x<=this.bossEdge()){
        this.hit(e,e.hp);return
      }
      if(n<(e.next??13))return;
      if(this.nextRandom(5)&&n!==13)e.next=n+3;
      else{shot(246,35,4,10,5,4);e.next=n+18}
    }else if(e.type==='Robodroop'){
      if(e.pending){this.hit(e,e.pending);e.pending=0;if(!e.hp)return}
      const low=zone(133,174,71,77)||zone(174,197,78,85);
      const high=zone(174,190,90,96)||zone(189,210,95,102);
      if(n===e.impact&&(e.pattern===1?low:high)){
        const amount=e.pattern===1?20:1;
        this.damage(amount,true)
      }
      if(n<(e.next??4))return;
      if(!this.nextRandom(6)&&low&&!high){e.pattern=1;e.impact=n+12;e.next=n+16}
      else if(!this.nextRandom(6)&&high){e.pattern=2;e.impact=n+6;e.next=n+10}
      else{
        e.pattern=0;
        if(!this.nextRandom(15))e.next=n+6;
        else if(!this.nextRandom(15)&&!low&&!p.air){e.pattern=1;e.impact=n+12;e.next=n+16}
        else e.next=n+2
      }
    }else if(e.type==='Vopapiersvp'){
      const close=zone(78,130,34,51);
      if(n===e.counter){
        this.hit(e,6);
        if(!e.hp)return;
        this.nextRandom(2);e.chain=e.retaliate=true;e.impact=n+3;e.next=n+6;return
      }
      if(n===e.impact&&close)this.damage(1,true);
      if(n<(e.next??6))return;
      if(e.chain){
        if(this.nextRandom(2)){e.chain=false;e.next=n+(e.retaliate?3:6);e.retaliate=false}
        else{e.impact=n+3;e.next=n+6}
      }else if(close&&!this.nextRandom(5)){
        e.chain=true;e.impact=n+6;e.next=n+9
      }else e.next=n+3
    }else if(e.type==='Sauron7'){
      const close=zone(90,124,36,46);
      if(e.open>0)e.open--;
      const {action,started}=this.rolls;
      if((action==='fork'&&n===started+8||action==='axe'&&n===started+11)&&e.open&&p.dir>0&&p.x>=KX(88)){
        this.strike(e,action,action==='axe'?5:6);
        e.next=n+4;e.impact=null;e.open=0
      }
      if(n===e.impact&&close)this.damage(3,true);
      if(n<(e.next??6))return;
      const t=n-this.rolls.started;
      const launching=this.rolls.action==='torpedo'&&t>0&&t<=12;
      if(close&&!this.nextRandom(10)&&!launching){
        const raised=this.nextRandom(2);
        e.open=raised?24:0;e.impact=n+(raised?22:12);e.next=e.impact+4
      }else e.next=n+2
    }else if(e.type==='AK48'){
      if(n===e.cut){this.hit(e,e.hp);return}
      if(e.reload>0)e.reload--;
      if(n<(e.next??6))return;
      if(e.rounds===0){
        e.reload=p.x<KX(74)?10+2*this.nextRandom(6):32;e.next=n+e.reload;e.rounds=null
      }else{
        e.rounds??=3+this.nextRandom(10);
        shot(132,48,15,1);e.rounds--;e.next=n+3
      }
    }else if(e.type==='Termitator'){
      const beam=zone(157,182,51,62),claw=zone(122,150,51,66)||zone(134,167,66,81);
      if(e.destroy===n){this.hit(e,e.hp);return}
      if(e.closed>0)e.closed--;
      if(e.pattern===0&&(n===e.impact||n===e.impact+2)&&claw)this.damage(4,true);
      if(e.pattern===4&&n===e.impact&&beam)this.damage(3,true);
      if(n>=(e.next??8)){
        e.pattern=!this.nextRandom(3)&&beam?4:!this.nextRandom(5)&&claw?0:this.nextRandom(20);
        e.next=n+([18,20,20,13,19][e.pattern]??4);
        if(e.pattern===3)e.closed=9;
        e.impact=e.pattern===0?n+8:e.pattern===4?n+6:null
      }
      // Both gun mounts run independently of the central attack cycle.
      const launch=this.rolls.mountShell;
      if(launch&&launch.start<n){
        e.lowerHit=Math.min(e.lowerHit??Infinity,launch.at);this.rolls.mountShell=null
      }
      if(this.rolls.action==='jupiter'&&n===this.rolls.started+55){
        if(p.x>=KX(144)&&!e.upperHit)e.upperHit=n;
        else if(p.x>=KX(128)&&!e.lowerHit)e.lowerHit=n
      }
      const swing=this.rolls.mountSwing;
      if(swing&&swing.at===n){
        e[swing.key]??=n;this.rolls.mountSwing=null
      }
      if(n===e.lowerHit)this.burst(KX(200),KZ(33),'#ffbc75',22);
      if(n===e.upperHit)this.burst(KX(215),KZ(54),'#ffbc75',22);
      if(n>=4&&n%4===0){
        if(!(e.upperHit<=n)&&!this.nextRandom(20))shot(208,54,9,5,2);
        if(!(e.lowerHit<=n)&&!this.nextRandom(20))shot(193,33,9,5,2)
      }
    }else if(e.type==='Gosby'){
      this.ghostStep(e,n);
      if(this.rolls.action==='jupiter'&&n===this.rolls.started+55&&!e.phased){
        const dx=Math.abs(e.x-p.x);
        if(dx<=KX(79)&&p.y-e.altitude<=2.2*110)this.strike(e,'jupiter',e.hp)
      }
      if(n===e.breath&&!e.phased){
        const dx=(e.x-p.x)*p.dir,dz=(p.y-e.altitude)/2.2;
        if(dx>=KX(11)&&dx<=KX(82)&&dz>=30&&dz<=63){
          this.strike(e,'flame',Math.ceil(e.max/3));e.phased=true;
          e.appear=e.vanish=e.impact=null;e.next=n+11
        }
      }
    }else if(e.type==='Boozl'){
      if(n===e.pulse)this.strike(e,'hypno',Math.ceil(e.max/4));
      if(e.hp>0&&n>=10&&n%10===0)shot(141,61,20,4)
    }else if(e.type==='Skudar'){
      // Jupiter reaches the core 55 frames after the command is sampled.
      // The blast stops new shots. The body disappears three frames later.
      if(n===this.rolls.z8+55){
        if(p.x>=KX(159)&&p.x<=KX(172)){
          e.collapse=n+3;this.burst(e.x,e.y,'#fff4ad',24)
        }else this.tell(T('Move closer before charging Z8','Заряди Z8 ближе к боссу'))
      }
      if(e.collapse){
        if(n===e.collapse)this.strike(e,'jupiter',e.hp);
        return
      }
      // Entering the core's range slows the launch cycle already in progress.
      if(n<(e.next??9)+(e.next&&p.x>=KX(159)?48:0))return;
      if(!this.nextRandom(4)||n===9){
        shot(226,48,4,101,5,4);e.next=n+18
      }else e.next=n+3
    }else if(e.type==='POL4')this.patrolStep(e,n)
  }
  nestContact(t,x,y,side){
    const [l,r,bottom,top]=t.bounds;
    return t.hp>0&&x+KX(side<0?2:1)>=t.x+KX(l)&&x-KX(side>0?2:1)<=t.x+KX(r)
      &&y+4.40001>=t.y-2.2*top&&y-4.40001<=t.y-2.2*bottom
  }
  tankAim(t){
    // The upright muzzle sits four columns behind the tank's centre.
    const p=this.p;
    return p.form===3&&this.nestContact(t,p.x-KX(4)*p.dir,t.y,0)
  }
  breakNest(target){
    target.hitAt=this.time;target.impact=null;this.run.targets[target.key]=--target.hp;
    this.burst(target.x,target.y,'#ff9842',target.hp?8:27);sound.play(target.hp?'tap':'break');
    if(!target.hp){
      this.run.score+=target.points;
      if(target.loot&&!this.has(target.loot)){
        this.run.jupiterDown=true;this.jupiter={x:target.x,y:target.y,age:0}
      }
      if(!this.targets.some(t=>t.hp)){
        if(!this.run.cleared.includes(this.room.id))this.run.cleared.push(this.room.id);
        this.pack=[];
        this.tell(T('Passage open →','Проход открыт →'))
      }
    }
  }
  loftShot(b,n,tick){
    b.origin??=b.x;b.alt??=b.y;
    const elapsed=Math.max(0,this.age-b.at);
    b.x=b.origin+b.vx*elapsed;b.y=b.alt+b.vy*elapsed;
    // The shell arms after one step. Its impulse reaches the nest one frame later.
    const i=n-b.loft-1;
    if(!tick||i<1)return;
    const x=b.origin+KX(i*10*b.side),y=b.alt-i*22;
    if(x<KX(-20)||x>KX(339)||y<KZ(175)-1e-6){b.life=0;return}
    const left=x-KX(b.side>0?2:1),right=x+KX(b.side<0?2:1);
    const e=this.foes[0];
    if(this.room.id===33&&!b.side&&!this.done('latch')&&Math.abs(x-KX(159))<=KX(16)&&y<=KZ(119)+1e-6){
      this.flag('latch');b.life=0;sound.play('dash');this.burst(x,y,'#ffda92',14);return
    }
    if(e?.type==='Termitator'&&Math.abs(x-KX(227))<=KX(6)&&y>=KZ(104)&&y<=KZ(96)){
      b.life=0;
      if(!exposed(e))this.block(e);
      else if(e.hp>1)this.hit(e,1);
      else e.destroy??=n+2;
      return
    }
    if(e?.type==='Buzzy'&&!e.phased&&!e.disperse){
      const cx=e.x+e.dir*KX(.5);
      if(right>=cx-KX(20.5)&&left<=cx+KX(20.5)&&Math.abs(y-e.y)<=13.20001){
        this.swarm.blockedAt=this.time;this.burst(x,y,'#ffb051',6);b.life=0;return
      }
    }
    if(e?.type==='Gromlo'&&!e.buried&&e.hp>0){
      const cx=e.x+e.dir*KX(1);
      if(right>=cx-KX(7)&&left<=cx+KX(7)&&y<=e.feet-2.2*7+1e-6&&y>=e.feet-2.2*40-1e-6){
        b.life=0;e.contact='cannon';return
      }
    }
    const target=this.targets.find(t=>this.nestContact(t,x,y,b.side));
    if(target){target.impact=n+1;b.life=0}
  }
  swarmStep(n){
    const s=this.swarm,p=this.p,e=this.foes[0];
    if(!e){
      if(n<s.ready)return;
      // Each nest checks every fourth frame, right to left. The old swarm
      // releases its slot immediately after its own nest's turn.
      for(let i=this.targets.length-1;i>=0;i--){
        const t=this.targets[i],start=s.first[i];
        if(!t.hp||n<start||(n-start)%4||n===s.ready&&i>=s.source)continue;
        this.pack.push('Buzzy');this.spawn();
        const large=t.points===10,x=t.x+KX(large?1:0),y=t.y+(large?11:8)*2.2;
        const dir=p.x>x?1:-1;
        Object.assign(this.foes[0],{born:n,x,y,dir,phased:true,hp:5,max:5});
        s.source=i;break
      }
      return
    }
    if(e.disperse!=null){
      if(n>=e.disperse){
        s.ready=n+2*(5+this.nextRandom(140));
        this.foes.length=0;
        this.burst(e.x,e.y,'#ff963c',15);sound.play('break')
      }
      return
    }
    const age=n-e.born;
    if(age<8)return;
    if(age===8){e.phased=false;e.x+=e.dir*KX(30);e.y+=6.6}
    // Contact tests use the position just before the next move.
    const center=()=>e.x+e.dir*KX(.5);
    if(age>=18&&(age-18)%10===0&&this.touches(center(),e.y,KX(20.5),8.8+1e-6))this.damage(3,true);
    if(!(age%2)){
      e.fromX=e.x;e.fromY=e.y;e.shift=n;
      const dx=p.x+(p.form===2?p.dir*KX(20):0)-e.x;
      const dz=e.y-(p.y-52*2.2);
      const right=dx>=0;
      if(dx||dz<-.00001)e.x+=right?KX(5):-KX(5);
      e.y+=(dz>.00001||right&&dz>=-.00001)?-2.2:2.2
    }
    // The fire extends 16..72 columns in the facing direction and 46..54
    // above the floor. Buzzy spans -21..20 columns and ±4 vertically.
    // Its hitbox remains mirrored according to its original launch direction.
    if(n===s.flame&&p.form===2&&Math.abs(center()-p.x-p.dir*KX(44))<=KX(48.5)
        &&Math.abs(e.y-p.y+110)<=17.6+.00001){
      e.disperse=n+3;e.flash=3*FRAME
    }
  }
  djabameBox(left,right,top,bottom){
    return left<=KX(274)&&right>=KX(233)&&top<=KZ(44)&&bottom>=KZ(95)||
      left<=KX(298)&&right>=KX(220)&&top<=KZ(19)&&bottom>=KZ(45)
  }
  djabameStep(n){
    const e=this.foes[0],p=this.p;
    if(!e||e.hp<=0)return;
    // A hit interrupts the windup and shifts the next check onto its own parity.
    if(e.pending){
      this.hit(e,e.pending);e.pending=0;e.windup=false;e.launch=null;e.next=n+2;
      if(e.hp<=0)return
    }else if(e.launch===n){
      e.windup=false;e.launch=null;
      this.shots.push({bank:true,at:n,x:KX(212),y:KZ(78),vx:-KX(10)/FRAME,vy:0,owner:false,life:2,hit:7})
    }else if(n>=e.next){
      e.next=n+2;
      if(!this.nextRandom(21)){e.windup=true;e.launch=n+2;e.next=n+10}
    }
    if(e.melee?.at===n){
      const {kind,dir}=e.melee,[l,r,b,t]=KReach[kind]||KReach.punch;
      e.melee=e.melee.follow;
      if(this.djabameBox(p.x+KX(dir>0?l:-r),p.x+KX(dir>0?r:-l),p.y-2.2*t,p.y-2.2*b))
        this.strike(e,kind,0)
    }
  }
  bankShot(b,n){
    const i=n-b.at,e=this.foes[0],p=this.p;
    if(i<1)return;
    if(i>28){b.life=0;return}
    if(b.owner){
      if(i>=2&&e?.hp>0&&this.djabameBox(b.x-KX(5),b.x+KX(5),b.y,b.y+2.2)){
        b.life=0;this.strike(e,b.kind,b.hit);return
      }
      b.x+=b.vx*FRAME;return
    }
    if(i<2)return;
    if(this.touches(b.x-KX(.5),b.y,KX(8.5),15.4,this.probe||p)){
      b.life=0;
      if(p.guard)return;
      this.damage(b.hit,true);
      p.attack=0;p.lock=(n+4)*FRAME-this.age-1e-7;
      if(e)e.melee=null;
      for(const shot of this.shots)if(shot.bank&&shot.owner&&shot.at>=n)shot.life=0;
      return
    }
    b.x+=b.vx*FRAME;
    b.y-=2.2*(Math.floor((i-1)/3)-3)
  }
  gromAim(e,kind='bite'){
    // Horizontal and vertical limits measured from the player's feet.
    const [l,r,z,t,frames,period]=KReach[kind]||KReach.punch;
    const p=this.p,d=kind==='tail'?-p.dir:p.dir;
    const front=e.aerial?8:17,back=e.aerial?6:5,same=e.dir===d;
    const min=KX(l-(same?front:back)),max=KX(r+(same?back:front));
    const left=e.x-(d>0?max:-min),right=e.x-(d>0?min:-max);
    const aligned=p.x>=left&&p.x<=right;
    const vertical=p.y-t*2.2<=e.feet-(e.aerial?9:0)*2.2+.001&&p.y-z*2.2>=e.feet-(e.aerial?38:36)*2.2-.001;
    const ready=!e.buried&&e.hp>0;
    return {min,max,left,right,frames,period,ready,aligned,inRange:ready&&aligned&&vertical}
  }
  gromStep(e,n){
    const p=this.p,id=this.room.id,low=p.y>KZ(25)+.001;
    if(e.defeat!=null){
      if(n===e.defeat+(e.aerial?4:3))this.run.score+=e.rank;
      return
    }
    // The burrower reacts on the next enemy tick. An interrupted swipe
    // must not hit the player while its attacker is recoiling.
    if(e.contact){
      this.nextRandom(3);
      const kind=e.contact;e.contact=null;e.windup=false;e.cue=null;
      if(e.aerial){
        e.wingFall=e.hp===1;e.escape=0;e.phase='seek';e.next=n+2
      }else{e.phase='recoil';e.next=n+5}
      this.strike(e,kind,0);return
    }
    if(n<e.next)return;
    const wait=(phase,delay)=>{e.phase=phase;e.next=n+delay};
    const emerge=()=>{
      if(id!==2)e.x=KX(id===16?50+this.nextRandom(251):20+this.nextRandom(281));
      e.dir=p.x>=e.x?1:-1;
      this.nextRandom(5);wait('rise',3)
    };
    if(e.phase==='recoil'){
      e.phase='seek';
      if(!this.nextRandom(3))return wait('seek',2)
    }
    if(e.phase==='start'){
      if(e.elder){e.buried=false;e.rise=1;e.phase='seek';e.dir=-1}
      else if(e.aerial){
        const x=1+this.nextRandom(320);e.x=KX(x);e.feet=KZ(165);e.dir=p.x>=e.x?1:-1;
        e.buried=false;e.rise=1;e.phase='seek'
      }else if(id===2){
        this.nextRandom(2);const delay=5+4*this.nextRandom(3);
        this.nextRandom(5);return wait('listen',delay)
      }else if(id===16&&this.pack.length===2)return wait('ledge',1);
      else return emerge()
    }
    if(e.phase==='listen')return wait('surface',2+this.nextRandom(12));
    if(e.phase==='surface'){
      if(!low){e.phase='start';return this.gromStep(e,n)}
      return wait('dig',1)
    }
    if(e.phase==='ledge'){if(low)wait('dig',6);return}
    if(e.phase==='dig')return emerge();
    if(e.phase==='rise'){
      if(e.rise<1){
        e.rise+=.25;e.y=e.feet-40+(1-e.rise)*88;return
      }
      e.buried=false;e.phase='seek'
    }
    if(e.aerial)return this.gromFlight(e,n);
    const step=e.elder?2:3;
    const s=this.rolls.shift;
    const visible=!s||n<=s.at||n>s.at+7;
    const zone=()=>visible&&this.touches(e.x+e.dir*KX(59.5),e.feet-41.8,KX(1.5),8.8);
    const stride=back=>{
      const [a,b]=back?(e.side?[6,10]:[4,7]):e.side?[7,4]:[10,6];
      e.side^=1;
      const d=back?-e.dir:e.dir;
      e.x=clamp(e.x+KX(a)*d,KX(8),KX(312));e.second=KX(b)*d;
      e.retreat=back;wait('stride',step)
    };
    if(e.phase==='stride'){
      e.x=clamp(e.x+e.second,KX(8),KX(312));return wait('seek',step)
    }
    if(e.phase==='strike'){
      e.windup=false;
      if(!visible)return stride(false);
      if(zone())this.gromHurt(e);
      if(this.nextRandom(5)<3)return stride(true);
      return wait('seek',e.elder?6:15)
    }
    const face=p.x>e.x?1:p.x<e.x?-1:e.dir;
    if(face!==e.dir){e.dir=face;e.retreat=false;return wait('seek',step)}
    if(zone()){
      e.windup=true;e.retreat=false;
      const quick=this.nextRandom(2);
      if(e.elder||quick){if(!this.nextRandom(2))this.nextRandom(3)}
      else e.cue=n+6;
      return wait('strike',e.elder||quick?6:12)
    }
    const close=visible&&this.touches(e.x+KX(6)*e.dir,e.feet-39.6,KX(11),39.6);
    if(close||e.retreat&&Math.abs(p.x-e.x)<KX(59))return stride(true);
    stride(false)
  }
  gromHurt(e){
    const p=this.p;if(p.guard)return;
    this.damage(4,true);
    // The swipe interrupts a pending bite before the player's contact
    // pass. Knockback cannot push the pilot through the screen boundary.
    this.gromAttack=null;
    if(this.barrel){
      this.barrel=null;
      p.attack=p.lock=(this.rolls.frame+4)*FRAME-this.age-1e-8
    }
    const x=p.x+KX(p.form===3?4:8)*e.dir;
    if(!p.air&&x>0&&x<KX(320))p.x=x
  }
  gromFlight(e,n){
    const p=this.p,x=p.x;
    const zone=()=>this.touches(e.x+e.dir*KX(58.5),e.feet-34.1,KX(1.5),3.3+1e-6);
    if(e.phase==='dive'){
      e.windup=false;
      if(zone())this.gromHurt(e);
      if(this.nextRandom(2))e.escape=3+this.nextRandom(4)
    }
    if(e.escape&&e.phase!=='wing'){
      e.escape--;e.dx=KX(3)*[0,1,-1][this.nextRandom(3)];e.dy=-6.6
    }else if(e.phase!=='wing'){
      const d=x>=e.x?1:-1;
      if(d!==e.dir){e.dir=d;e.phase='seek';e.next=n+2;return}
      if(e.phase!=='dive'&&zone()){
        if(!this.nextRandom(2))this.nextRandom(3);
        e.windup=true;e.phase='dive';e.next=n+6;return
      }
      const dx=x-e.x-d*KX(59),dy=p.y-28*2.2-e.feet;
      e.dx=KX(3)*(dx>=0?1:-1);e.dy=6.6*(dy>.001||Math.abs(dy)<.001&&dx<0?1:-1)
    }
    e.x+=e.dx;e.feet+=e.dy;e.y=e.feet-2.2*24;
    e.phase=e.phase==='wing'?'seek':'wing';e.next=n+2
  }
  enemy(e,dt){
    const p=this.p;
    e.flash=Math.max(0,e.flash-dt);e.freeze-=dt;if(e.freeze>0)return;
    e.clock=e.type==='Blacky'&&e.frame==null||['Robodroop','Vopapiersvp','Double','AK48','Termitator','Sauron7','Gosby','Boozl','Skudar'].includes(e.type)&&this.rolls.arriving?this.age:e.clock+dt;
    if(e.type==='Buzzy'||e.type==='Djabame')return;
    if(e.type==='Rolo'){e.dir=p.x>=e.x?1:-1;return}
    if(e.type.startsWith('XYL')||e.type==='Cervax'||e.type==='Cracouzak'||e.type==='Blinzx'||e.type==='Zombie')return
    if(e.type==='Khoelmos'){e.x=KX(239);e.y=KFLOOR-57;e.dir=-1;return}
    if(e.grom||e.cave||e.guardPost||e.type==='Zlorus')return;
    let k=e.clock,face=Math.sign(p.x-e.x)||1;
    if(e.type!=='POL4')e.dir=face;
    const ranged=e.staticGun||['AK48','Rolo','Blinzx','Sauron7','Skudar','Robodroop','Gosby'].includes(e.type);
    let dist=Math.abs(p.x-e.x);
    const name=e.type;
    const timed=['Blacky','Robodroop','Vopapiersvp','Sauron7','Termitator','AK48','Boozl','Skudar','Gosby'].includes(name);
    this.bossStep(e);
    if(name==='Carryl'){
      e.x=clamp(e.x+face*dt*(dist>98?145:0),40,960);e.y=340-120*Math.max(0,1-k/1.85)
    }else if(name==='Razor'){
      e.x=clamp(e.x+face*dt*(dist>49?(k%1.7<.45?340:120):0),35,965);
      e.y=KFLOOR-39-49*Math.max(0,Math.sin(k*4))
    }else if(e.type==='Double'){
      e.form=this.rolls.shift?.to||p.form;e.x=1000-p.x;e.y=p.y-65;e.dir=-p.dir;
      e.attack=Math.max(0,(e.attack||0)-dt);
    }else if(e.type==='Gosby'){
      e.y=e.altitude??KZ(60)
    }else if(e.type==='Termitator'){
      e.x=KX(227);e.y=KZ(68);
    }else if(e.aerial){
      if(!e.staticGun)e.x=clamp(e.x+face*dt*(dist<65?-61:116),50,950);
      e.y=253+Math.sin(k*2.9)*52
    }else if(!e.staticGun){
      let speed=101;
      e.x=clamp(e.x+face*dt*speed*(dist>(ranged?282:53)?1:0),42,958);
    }
    if(ranged&&!timed&&name!=='Cervax'&&name!=='POL4'&&(e.fire-=dt)<=0){
      const angle=name==='Blinzx'?Math.PI/2:Math.atan2(p.y-74-e.y,p.x-e.x),speed=(e.rank>=150?284:207)+this.run.level*16;
      this.shots.push({x:e.x,y:e.y,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),hit:e.rank>=160?13:7,life:5,owner:false});
      e.fire=(name==='Blinzx'?.47:1.85)-.08*(this.run.level-1);sound.play('pulse')
    }
    if(!e.aerial&&['Carryl','Djabame','Gromx','Gromalin','Razor','Zlorus'].includes(name)){
      const surface=KGround(this.room,clamp(e.x,0,999));if(surface<500)e.y+=surface-KFLOOR
    }
    if(!timed&&name!=='POL4'&&e.type!=='Double'&&!e.phased&&!e.buried&&this.touches(e.x,e.y,e.aerial?24:33,e.aerial?22:36)&&e.clock>.5)this.damage(e.rank>=150?15:7)
  }
  // Z7 and X44 travel in columns. A pair of opposing pulses can collide
  // on either half of a step, before or after the enemy projectile moves.
  // The Z7 pulse travels horizontally. In the firing lane, the sentry's
  // bolts move first, then each active pulse tests its previous position.
  hypnotixStep(n){
    const p=this.p,q=this.rolls,e=this.foes[0];
    if(q.bioInterrupted){q.bio=null;q.bioInterrupted=false}
    const a=q.bio;
    if(a&&n===a.at+2){
      this.shots.push({kind:'hypno',bio:true,at:n,dir:a.dir,owner:true,life:2,
        x:p.x+KX(31)*a.dir,y:p.y-52*2.2,vx:KX(20)*a.dir/FRAME,vy:0})
    }
    if(a&&n>=a.at+2&&n>=q.hero){
      if(a.held&&[...this.keys].some(k=>k!=='shift')){
        p.attack=p.lock=(n+4)*FRAME-this.age-1e-8
      }else q.bio=null
    }
    for(const s of this.shots){
      if(!s.bio||!s.life||n<=s.at)continue;
      const bolt=this.shots.find(b=>b.cervax&&b.life>0&&!b.spent&&Math.abs(b.x-s.x)<=KX(19));
      if(bolt){
        s.life=0;bolt.spent=true;this.burst(s.x,s.y,'#8af5ec',10);continue
      }
      if(e?.hp&&e.bioHit==null&&n-s.at>=2){
        const dx=(s.x-e.x)/KX(1),dz=(e.y-s.y)/2.2;
        if(dx>=-21&&dx<=15&&dz>=-14.0001&&dz<=16.0001){
          s.life=0;e.bioHit=n;this.burst(s.x,s.y,'#8af5ec',10);continue
        }
      }
      s.x+=s.vx*FRAME
    }
  }
  arenaShot(b,dt){
    const t=this.age/FRAME-b.at,i=Math.floor(t+1e-8);
    const pulse=b.kind==='hypno';
    const distance=f=>{
      if(pulse)return f*20;
      const a=Math.max(0,f-4),k=Math.floor(a);
      return f*4+5*k*(a-(k+1)*.5)+(b.paired?5*a:0)
    };
    b.life-=dt;b.x=b.origin+b.dir*KX(distance(t));
    if(i<1||b.checked===i||b.life<=0)return;
    b.checked=i;
    const x=b.origin+b.dir*KX(distance(i-1)),e=this.foes[0];
    if(b.paired){
      const target=b.owner?e:this.p;
      if(target&&Math.abs(target.x-x)<=KX(12)){
        b.life=0;
        if(b.owner){this.rolls.twinDown=this.rolls.frame;this.hit(e,e.hp)}
        else this.lose()
      }
      return
    }
    if(!e)return;
    if(pulse){
      if(b.dir<0)return;
      for(const bolt of this.shots)if(bolt.life>0&&bolt.source==='Boozl'){
        const right=bolt.startX-KX(bolt.checked*20);
        const incoming=bolt.checked>=2&&Math.abs(x-right-KX(20))<=KX(18);
        const outgoing=i>=2&&x<KX(133)&&Math.abs(x-right)<=KX(18);
        if(incoming||outgoing){
          bolt.life=b.life=0;this.burst(x,b.y,'#8af5ec',10);return
        }
      }
      if(x>=KX(133)){b.life=0;e.pulse=this.rolls.frame+1;this.burst(x,b.y,'#8af5ec',10);return}
    }else if(!e.phased){
      const dx=(e.x-x)*b.dir,z=(b.y-e.altitude)/2.2;
      if(dx>=-KX(11)&&dx<=KX(34)&&z>=-18&&z<=11){b.life=0;this.strike(e,'torpedo',e.hp)}
    }
  }
  sweepStep(n,tick){
    // The two tracks reverse independently. Collision uses the last completed sweep.
    // The switch can be touched by the pilot on the way back from the exam.
    if(this.crossfire.some(b=>!b.stopped)&&this.touches(KX(303.5),KZ(51.5),KX(2.5),7.7+1e-7)){
      for(const b of this.crossfire)b.stopped=true;
      this.burst(KX(304),KZ(52),'#60ffdf',18);sound.play('switch')
    }
    const paths=[[216,171,151,171,216,261],[152,172,217,262,217,172]];
    const a=n%6,t=clamp(this.age/FRAME-n,0,1);
    for(const b of this.crossfire){
      if(b.stopped)continue;
      const path=paths[b.lane],u=path[a],v=path[(a+1)%6];
      b.x=KX(u+(v-u)*t);b.vx=KX(v-u)/FRAME;b.y=KZ(b.z);
      if(!tick||n<4)continue;
      // A 45-column sweep is live. Its short braking step is safe.
      const before=path[(a+5)%6],delta=u-before;
      if(Math.abs(delta)<45)continue;
      const center=before-14.5*Math.sign(delta);
      const d=this.drone;
      if(d&&Math.abs(d.x-KX(center))<=KX(27.5)&&Math.abs(d.y-b.y)<=17.6+1e-7){
        this.burst(d.x,d.y,'#f79157',15);this.recall();
        this.tell(T('Cyberstyx offline • V to try again','Связь прервана • V для нового запуска'),1.2)
      }
      if(this.touches(KX(center),b.y,KX(19.5),6.6+1e-7))this.damage(111,true)
    }
  }
  volleyShot(b,n,tick){
    // POL4 and AROD-7 test the position from the previous completed frame.
    const t=Math.max(0,this.age/FRAME-b.launch);
    const path=f=>{
      if(b.pol4)return b.origin+f*FRAME*b.vx;
      const a=Math.max(0,f-4),k=Math.floor(a);
      return KX(260-4*f-5*(k+1)*(a-k*.5))
    };
    b.x=path(t);
    if(b.pol4)b.y=b.height+4.4*t;
    else b.vx=-KX(4+5*Math.max(0,Math.floor(t)-3))/FRAME;
    const i=n-b.launch-1;
    if(!tick||i<0)return;
    // POL4 rounds arm after one full step. The tail extends five columns
    // behind the centre and the nose extends four columns ahead of it.
    if(b.pol4&&i===0)return;
    const y=b.pol4?b.height+4.4*i:b.y;
    const x=path(i)+(b.pol4?-Math.sign(b.vx)*KX(.5):KX(7));
    if(this.touches(x,y,KX(b.pol4?4.5:22),4.4)){
      b.life=0;
      if(b.execution)this.p.guard=0;
      this.damage(b.hit,true)
    }
  }
  timedShot(b,dt){
    // A collision probe runs once per animation frame. Interpolate only its artwork.
    b.elapsed=b.elapsed==null?b.phase:b.elapsed+dt;
    const t=b.elapsed/FRAME,i=Math.floor(t+1e-8);
    const distance=f=>{
      const a=Math.max(0,f-Math.max(0,b.delay-1)),k=Math.floor(a);
      return b.speed*f+b.accel*k*(a-(k+1)*.5)
    };
    b.x=b.startX-KX(distance(t));b.life-=dt;
    if(i===b.checked)return;
    b.checked=i;
    const gun=b.source==='Termitator';
    const skudar=b.source==='Skudar';
    if(i<(gun?3:skudar?1:2))return;
    // The central mounts test after moving. The other guns test before moving.
    const x=b.startX-KX(distance(gun?i:i-1));
    let box;
    switch(b.source){
      case 'AK48':box=[-5,5,-1,0];break;
      case 'Boozl':box=[-9,10,-6,6];break;
      case 'Termitator':box=[-8,31,-1,1];break;
      case 'Blacky':box=i<6?[-17,-12,-2,2]:[-11,33,-2,2];break;
      case 'Skudar':box=i<6?[-15,-10,-2,2]:[-15,29,-2,2];break
    }
    const [l,r,z,h]=box,p=this.probe||this.p;
    const guard=this.p.guard||this.rolls.shift?.guard;
    const shieldX=skudar?b.startX-KX(distance(i)):x;
    // Boozl pierces Globos. The two central launchers arm their shield check
    // after the fourth low step or the fifth high step.
    const armed=this.rolls.frame-this.rolls.guardedAt;
    if(guard&&p.form===2&&armed>(b.source==='AK48'?1:0)&&b.source!=='Boozl'&&(!gun||i>=(b.startX===KX(193)?5:6))&&
      shieldX+KX(l)<=p.x+KX(p.dir>0?44:46)&&shieldX+KX(r)>=p.x-KX(p.dir>0?46:44)){
      b.life=0;this.burst(p.x+p.dir*KX(41),b.y,'#8af5ec',4);return
    }
    if(i>=2&&this.touches(x+KX((l+r)*.5),b.y-1.1*(z+h),KX((r-l)*.5),1.1*(h-z),p)){
      b.life=0;
      // An incoming bolt can survive Skudar. Only the active discharge stops it.
      const t=this.rolls.frame-this.rolls.z8;
      if(skudar&&t>=51&&t<=60){this.burst(p.x,b.y,'#fff4ad',12);return}
      this.damage(b.hit,true,b.source)
    }
  }
  update(dt){
    if(this.menu?.kind==='piano'||this.menu?.kind==='valve'||this.menu?.kind==='manifold'||this.menu?.kind==='wx'&&this.room.id===28||this.menu?.kind==='kafka'||this.menu?.kind==='exam'||(this.room.id===61||this.room.id===70)&&this.menu?.kind==='panel'){
      this.run.playTime+=dt;
      if(this.run.systems[3])dt*=3/5;
      this.age+=dt;this.time+=dt;
      const q=this.rolls,n=Math.floor(this.age/FRAME+1e-8);
      if(n!==q.frame){
        q.frame=n;
        if(this.menu.kind==='valve'||this.menu.kind==='piano')this.roomRolls(n);
        else if(this.menu.kind==='manifold')this.trackRolls(n,q.track);
        else if(this.menu.kind==='wx')this.wxBurst(n);
        else if(this.menu.kind!=='panel')this.transferTick(n);
        else if(this.room.id===70&&n===this.menu.link+4)this.menu.line=this.nextRandom(8)
      }
      return
    }
    if(this.menu||this.command)return;
    const p=this.p;
    this.run.playTime+=dt;
    if(this.run.systems[3])dt*=3/5;
    this.age+=dt;this.time+=dt;this.edgeWait-=dt;
    for(let k of ['morph','lock','stun','attack','inv','hook'])p[k]=Math.max(0,(p[k]||0)-dt);
    const cross=this.rolls.cross;
    if(cross&&this.age>=cross.at*FRAME-1e-8){
      const extra=this.age-cross.at*FRAME;
      const entryHiccup=this.rolls.hiccup!=null;
      this.exit(cross.side);this.age=extra-FRAME;p.step=null;
      if(this.room.id===128)this.rolls.arriving=true;
      if(entryHiccup){
        this.rolls.entryHiccup=true;this.rolls.hero=0;this.rolls.hiccup=0
      }
      return
    }
    const q=this.rolls;
    if(q.award!=null){
      const n=Math.floor(this.age/FRAME+1e-8);
      if(n>=q.award)this.run.score=9999;
      if(n>=q.award+17){
        q.retired=true;q.frame=n;
        if(n>=q.award+21)this.throne();
        return
      }
    }
    if(q.transport!=null&&this.age>=(q.transport+30)*FRAME-1e-8){
      const extra=this.age-(q.transport+31)*FRAME;
      this.enter(this.room.id===127?111:this.room.id+1,p.x);this.age=extra;this.rolls.isaak=true;return
    }
    if(q.track&&this.age>=q.track.leave*FRAME-1e-8)return this.conveyorTransfer(q.track);
    if(q.transit&&this.age>=q.arrival*FRAME-1e-8){
      const extra=this.age-(q.arrival+1)*FRAME;
      this.flag('h4');this.enter(127,KX(212));p.y=KZ(40);
      this.rolls.portal=true;this.age=extra;return
    }
    if(q.depart!=null&&this.age>=(q.depart+8)*FRAME-1e-8){
      const extra=this.age-(q.depart+9)*FRAME;
      this.run.floor=this.room.id===49?1:4;
      this.enter(29,KX(158));this.age=extra;
      const r=this.rolls;
      p.x=KX(159);r.padEntry=true;r.liftEntry=this.run.floor===1;r.shift={at:-1,from:p.form};r.morph=7;
      p.lock=p.morph=15*FRAME-extra-1e-8;
      return
    }
    if(q.climbing&&this.age>=q.crossing*FRAME-1e-8){
      const extra=this.age-(q.crossing+1)*FRAME;
      this.enter(34,KX(65));this.age=extra;
      this.rolls.shaft=true;
      p.swing={shaft:true,rail:143,at:4,anchor:KX(81),slack:10,rise:68};
      p.lock=81*FRAME-extra;p.y=KZ(-50);p.dir=1;
      return
    }
    if(q.crossing&&this.age>=q.crossing*FRAME-1e-8){
      const previous=this.room,overflow=p.x+KX(q.left?320:-320),upper=p.y<=KZ(96),offset=this.age-(q.crossing+1)*FRAME;
      q.crossing=0;this.exit(q.left?-1:1);
      if(this.room!==previous){
        if(this.wetlandSteps()||this.rolls.cityEntry||previous.id===65&&this.room.id===66||previous.id===68&&this.room.id===69||previous.id===91&&this.room.id===106){
          this.age=offset;
          this.rolls.arriving=true;
          p.x=this.room.id===29?KX(q.left?226:94):(this.rolls.cityEntry&&q.left||this.room.id===71)?KX(282):this.rolls.cityEntry||previous.id===29&&!q.left||this.room.id===33?KX(30):overflow;
          const bridge=upper&&(previous.id===24&&this.room.id===25||previous.id===25&&this.room.id===24);
          p.y=bridge?KZ(96):this.rolls.riding?KZ(29):support(this.room,p.x);
          if(q.track&&(this.room.id===87||this.room.id===88)){
            this.rolls.beltEntry=true;this.rolls.track={dir:q.track.dir}
          }
          if([92,97,101].includes(this.room.id))this.rolls.arrivingUpper=true;
          if(this.room.id===84&&previous.id===83)this.rolls.belt=true;
          if(this.room.id===85&&previous.id===84){
            this.rolls.mini=true;p.y=KZ(40)
          }
          if(previous.id===59&&this.room.id===60)this.rolls.fromSky=true;
          if(q.boots&&this.room.id===63){
            const b=this.rolls.boots=q.boots;
            b.col-=320;b.at=0;p.x=KX(b.col);p.y=KZ(b.z)
          }
          if(q.airCross!=null)this.rolls.airEntry=true
        }
        return
      }
      p.x=previous.id===29?KX(q.left?94:226):KX(312);p.step=null;q.strides=0
    }
    if(this.age<0)return;
    if(q.bioResume!=null&&q.frame+1>=q.bioResume){
      q.bioResume=null;
      const next=['1','2','3'].find(k=>this.pressed(k));
      if(next){p.stun=0;this.change(+next)}
    }
    if(q.arriving&&q.frame>=(q.beltEntry?6:5))q.arriving=false;
    if(q.nextForm&&!q.strides&&!(q.frame+1<q.remount)){
      const form=q.nextForm;q.nextForm=null;this.change(form)
    }
    if(q.shift?.to&&p.morph){
      const n=Math.floor(this.age/FRAME+1e-8),s=q.shift;
      if(n>=s.at)p.form=s.to;
      else if(s.viaTank&&n>=s.at-2)p.form=3;
      else if(s.viaCyborg&&n>=(s.bridge??s.at-2))p.form=1
    }
    if(q.queuedAim&&!q.arriving&&!q.strides&&!p.morph&&!(q.frame<q.tarEnd)&&!(q.descent!=null&&q.frame<q.landing))this.directional();
    if(this.mode?.type==='final'&&!this.drone)this.orderStep(dt);
    if(p.air&&this.room.id===15&&!p.arc&&!p.swing&&this.pressed('shift')&&this.pressed('nw'))this.catchRail();
    if(this.drone)this.droneStep(dt);
    else if(!p.jet&&this.pressed('attack','shift')&&!p.air&&!p.morph&&!p.charging)this.directional();
    if(this.menu)return;
    p.y+=p.hiccupLift;p.hiccupLift=0;
    this.move(dt);
    if(!this.age)return; // A crossing starts both room and enemy clocks at zero.
    if(p.hiccup>2*FRAME+1e-8&&p.hiccup<=4*FRAME+1e-8){
      p.hiccupLift=6*2.2;p.y-=p.hiccupLift
    }
    if(this.menu)return;
    if(p.discharge>0)p.discharge=clamp((this.rolls.z8+55)*FRAME-this.age,0,54*FRAME);
    const frame=Math.floor(this.age/FRAME+1e-8),tick=frame!==this.rolls.frame;
    if(tick){
      this.rolls.frame=frame;this.roomRolls(frame);
      const elder=this.foes[0];
      if(elder?.elder&&frame>=4){
        elder.before=elder.x;elder.frame=frame;
        this.gromStep(elder,frame)
      }
    }
    if(this.menu)return;
    if(tick&&p.charging){
      const c=p.charging;
      if(frame===c.at+2)p.x=this.room.id===53?KX(190):this.room.id===80?KX(172):this.room.x;
      if(frame>=c.at+10){
        p.hp=Math.min(100,p.hp+1);
        if(p.hp===100)c.full??=frame;
        if(frame>=c.full+(this.room.id===127?14:this.room.id===80?12:10)&&frame===q.hero){
          p.charging=null;this.interact()
        }
      }
    }
    if(this.crossfire)this.sweepStep(frame,tick);
    if(tick&&this.room.id===32){
      if(frame>=47&&(frame-47)%25===0&&!q.airlockHits)this.arcShot(frame,310,66,-15,0,2);
      if(q.airlockLaunch===frame){
        this.shots.push({x:p.x+KX(5)*p.dir,y:KZ(66),vx:KX(4)*p.dir/FRAME,vy:0,life:2,owner:true,
          kind:'torpedo',launcher:frame,dir:p.dir});delete q.airlockLaunch
      }
    }
    if(tick&&this.swarm){
      for(const t of this.targets)if(t.impact===frame)this.breakNest(t);
      this.swarmStep(frame)
    }
    for(const e of this.foes){
      const x=e.before??e.x;e.before=null;this.enemy(e,dt);
      const travel=(e.x-x)*e.dir;
      if(e.grom&&travel&&Math.abs(travel)<KX(18))e.slide={x,at:this.age,duration:FRAME*(e.elder||e.aerial?2:3)};
      e.odometer=(e.odometer||0)+travel;
      e.stride=Math.abs(travel)>.0001?1:Math.max(0,(e.stride||0)-9*dt)
    }
    if(tick&&this.gromAttack&&frame>=this.gromAttack.at){
      const e=this.foes[0],{kind}=this.gromAttack;this.gromAttack=this.gromAttack.follow;
      if(e?.grom){
        const aim=this.gromAim(e,kind);
        if(aim.inRange){
          if(!e.aerial)e.contact=kind;
          else this.strike(e,kind,0)
        }
        else if(aim.ready&&aim.aligned)this.block(e)
      }
    }
    if(this.barrel&&this.age>=this.barrel.at-1e-8){
      if(this.barrel.repeated&&!this.pressed('shift','attack')){
        if(!p.morph)p.attack=p.lock=(frame+2)*FRAME-this.age-1e-8
      }else{
        if(this.barrel.loft!=null&&(this.room.id===33||this.room.id===50||this.room.id===51||this.room.id===56||this.room.id===57))q.volleyEnd=frame+(this.barrel.side?8:10);
        else if(!this.room.targets&&this.barrel.loft!=null)this.rolls.gromFireEnd=frame+8;
        else if(this.room.targets&&this.pressed('shift','attack'))q.volleyEnd=frame+10;
        this.shots.push(this.barrel)
      }
      this.barrel=null
    }
    for(const b of this.shots){
      if(b.arena||b.bio)continue;
      if(b.launcher!=null){
        const t=frame-b.launcher;
        if(tick&&t>0){
          if(t>=5)b.vx+=KX(5)*b.dir/FRAME;
          const x=b.x;b.x+=b.vx*FRAME;
          if(b.dir>0&&!q.airlockHits&&x<KX(280)&&b.x>=KX(266)){
            q.airlockHits=1;b.life=0;
            this.burst(KX(272),KZ(66),'#ff8635',20);
            this.tell(T('Launcher disabled','Орудие отключено'))
          }
        }
        continue
      }
      if(b.loft!=null){this.loftShot(b,frame,tick);continue}
      if(b.breach!=null){
        if(tick&&frame>b.breach){
          if(frame-b.breach>4)b.vx+=Math.sign(b.vx)*KX(5)/FRAME;
          if(this.room.id===108){
            if(!this.done('bulkhead')&&b.vx>0&&b.x>=KX(259)){
              b.life=0;if(!--this.run.bulkhead)this.flag('bulkhead');
              this.burst(KX(260),b.y,'#ffa347',28)
            }else b.x+=b.vx*FRAME
          }else if(this.room.id===44&&!q.breached&&b.x>=KX(185)&&b.x<=KX(247)){
            b.life=0;q.hatchAt=frame+1
          }else{
            b.x+=b.vx*FRAME;
            const e=this.foes.find(e=>e.drax&&e.ready&&e.hp>0&&Math.abs(e.x-b.x)<=KX(24)&&Math.abs(e.y-b.y)<=6*2.2);
            if(e){e.eaten=true;e.next=frame+1;b.life=0}
          }
        }
        continue
      }
      if(b.counter!=null){
        b.life-=dt;
        if(tick&&frame>b.counter){
          const old=b.x;
          if(frame-b.counter>4)b.vx-=KX(5)/FRAME;
          b.x+=b.vx*FRAME;
          if(!p.morph&&this.touches((old+b.x)/2,b.y,(old-b.x)/2+KX(3),6)){
            b.life=0;this.damage(b.hit,true)
          }
        }
        continue
      }
      if(b.bank){if(tick)this.bankShot(b,frame);continue}
      if(b.sentryAt!=null){if(tick)this.sentryShot(b,frame);continue}
      if(b.caveAt!=null){if(tick&&frame>b.caveAt&&(!this.foes.length||this.room.id===118))b.x+=b.vx*FRAME;continue}
      if(b.loft99!=null){
        if(tick&&frame>=b.loft99){
          b.y=KZ(60+10*(frame-b.loft99));b.life-=FRAME;
          const orb=this.bubble;
          if(orb&&!orb.fall&&!orb.burst&&Math.abs(orb.x-b.x)<=KX(14)&&Math.abs(b.y-orb.y)<=22){
            orb.burst=frame+2;b.life=0
          }
        }
        continue
      }
      if(b.arcAt!=null){if(tick)this.arcImpact(b,frame);continue}
      if(b.timed){this.timedShot(b,dt);continue}
      if(b.pol4||b.execution){
        this.volleyShot(b,frame,tick);
        continue
      }
      if(b.rocket)b.vx=Math.sign(b.vx)*Math.min(1250,Math.abs(b.vx)+dt*1740);
      b.x+=dt*b.vx;b.y+=dt*b.vy;b.life-=dt;
      if(b.owner){
        if(this.bubble&&!this.bubble.fall&&Math.hypot(this.bubble.x-b.x,this.bubble.y-b.y)<43){
          this.bubble.fall=frame;b.life=0;this.burst(this.bubble.x,this.bubble.y,'#95fdfc',33);sound.play('break')
        }
        if(this.room.id===108&&!this.done('bulkhead')&&b.vx>0&&b.x>=KX(260)){
          this.burst(KX(260),b.y,'#ffa347',5);b.life=0
        }
        if(this.room.id===25&&b.kind==='torpedo'&&b.y>KZ(90)&&b.vx>0&&b.x>=884&&!this.done('seal')){
          this.flag('seal');this.burst(881,321,'#ffaa66',44);sound.play('break');b.life=0
        }
        for(const e of this.foes){
          if(e.type==='Buzzy'||e.grom&&e.buried)continue;
          if(e.grom){
            const dx=(b.x-e.x)*e.dir,dz=e.feet-b.y;
            if(dx>=KX(e.aerial?-6:-5)-5&&dx<=KX(e.aerial?8:17)+5&&dz>=2.2*(e.aerial?9:0)-3&&dz<=2.2*(e.aerial?38:36)+3){
              this.strike(e,b.kind,b.hit);b.life=0;break
            }
            continue
          }
          if(e.type==='Termitator'){
            if(b.x>=KX(225)&&b.x<=KX(233)&&b.y>=KZ(104)&&b.y<=KZ(97)){
              this.strike(e,b.kind,b.hit);b.life=0;break
            }
            continue
          }
          if(Math.abs(b.x-e.x)<48&&Math.abs(b.y-e.y)<(e.aerial?61:59)){
            this.strike(e,b.kind,b.hit);b.life=0;break
          }
        }
      }else if(this.touches(b.x,b.y,4,4)){
        if(b.rocket)this.lose();else this.damage(b.hit);b.life=0
      }
    }
    const launch=this.rolls.launcher;
    if(tick&&launch?.at===frame){
      this.shots.push({...launch,owner:true,origin:launch.x,arena:true,life:2,vx:launch.dir,vy:0});
      this.rolls.launcher=null
    }
    for(const b of this.shots)if(b.arena)this.arenaShot(b,dt);
    this.shots=this.shots.filter(b=>b.life>0&&b.x>(b.timed||b.execution||b.pol4||b.loft!=null||b.turnY!=null?-310:-5)&&b.x<(b.pol4||b.loft!=null||b.turnY!=null?1120:b.spore?KX(360):b.caveAt!=null?KX(345):b.carryl?KX(340):1005)&&b.y>0&&b.y<500);
    for(const b of this.sparks){b.x+=b.dx*dt;b.y+=b.dy*dt;b.dy+=520*dt;b.life-=dt}
    this.sparks=this.sparks.filter(b=>b.life>0);
    const expired=e=>e.hp<=0&&(e.retire==null||frame>=e.retire)&&(e.defeat==null||frame>=e.defeat+6);
    const deadGrom=this.foes.some(e=>e.grom&&expired(e));
    const dead=this.foes.some(expired);this.foes=this.foes.filter(e=>!expired(e));
    if(dead&&!this.foes.length&&!this.room.targets){
      if(this.pack.length)this.spawnWait=deadGrom?6*FRAME:.61;
      else{if(!this.run.cleared.includes(this.room.id))this.run.cleared.push(this.room.id);this.tell(T('Sector clear','Сектор чист'),1)}
    }
    if(this.room.id!==51&&!this.foes.length&&this.pack.length&&(this.spawnWait-=dt)<=0)this.spawn()
    if(tick)this.playerRolls(frame)
  }
}
