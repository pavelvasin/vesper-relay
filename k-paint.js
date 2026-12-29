'use strict';
// Cache room architecture independently of moving foliage, water and actors.
const KPaint=(()=>{
  let g,ctx,cache,cacheKey,scene;
  const ink='#06141e',sea='#70f2e1',red='#ff793f',ivory='#fff2d7';
  const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  function path(pts,fill,stroke,w=1){
    ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  const line=(a,s,w=1)=>path(a,null,s,w);
  function circle(x,y,r,c,h=r,s,w=1){
    ctx.beginPath();ctx.ellipse(x,y,r,h,0,0,Math.PI*2);
    if(c){ctx.fillStyle=c;ctx.fill()}if(s){ctx.lineWidth=w;ctx.strokeStyle=s;ctx.stroke()}
  }
  function local(x,y,fn,a=0,sx=1,sy=sx){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(sx,sy);fn();ctx.restore()}
  function glow(x,y,r,c,alpha=.7){
    const h=ctx.createRadialGradient(x,y,0,x,y,r);h.addColorStop(0,c);h.addColorStop(1,c+'00');
    ctx.save();ctx.globalAlpha*=alpha;ctx.globalCompositeOperation='lighter';box(x-r,y-r,r*2,r*2,h);ctx.restore()
  }
  function grad(y,H,...colors){
    const h=ctx.createLinearGradient(0,y,0,y+H);colors.forEach((k,i)=>h.addColorStop(i/(colors.length-1),k));return h
  }
  function text(str,x,y,size=14,color=ivory,align='center',mono=true,width=840){
    ctx.font=(mono?'600 ':'700 ')+size+'px '+(mono?'Menlo,Consolas,monospace':'-apple-system,BlinkMacSystemFont,Arial,sans-serif');
    ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,x,y,width)
  }
  function lamp(x,y,c=sea,r=4){
    circle(x,y,r+2,ink);circle(x,y,r,c);glow(x,y,r*4,c,.66);circle(x,y,r*.42,ivory)
  }
  function rod(x,y,X,Y,w=10,tint='#5d7884'){
    line([x,y,X,Y],ink,w+4);line([x,y,X,Y],tint,w);line([x,y-w*.26,X,Y-w*.26],'#e2e9d6aa',w*.13)
  }
  function cog(x,y,r=11,c=red){
    circle(x,y,r,ink,r,'#9fbbbd',1.3);circle(x,y,r*.68,'#193442',r*.68,c,1);
    circle(x,y,r*.33,c);line([x-2,y,x+2,y],ink,1.4)
  }
  function beam(x,y,len,h,c){
    box(x,y,len,h,ink);box(x+2,y+2,len-4,h-6,grad(y,h,'#536572','#0e2534','#365566'));
    for(let j=x+5;j<x+len-24;j+=35){
      line([j,y+h-5,j+18,y+4,j+34,y+h-5],'#081b26',4);
      circle(j+18,y+5,1.4,'#91a7aa')
    }
    box(x,y,len,2,c);box(x+4,y+h-6,len-8,1,c+'66')
  }
  function background(){
    let r=g.room,z=r.zone,id=r.id,rand=rng(9011+id*913);
    const swamp=z==='marsh',cave=z==='cave',city=z==='city',forge=z==='forge',space=z==='kheops';
    const stock=$(swamp?(id===20||id===21||id===22||id===23?'coast':'forest'):cave?'forest':'tower');
    const color=swamp?'#7cfcce':city?'#96aaff':cave?'#e981ff':forge?'#ff7840':'#edc385';
    const w=stock.naturalWidth,h=stock.naturalHeight;
    box(0,0,1000,562,ink);
    const crop=.66+rand()*.32;
    ctx.save();if(id%2===0){ctx.translate(1000,0);ctx.scale(-1,1)}
    if(w)ctx.drawImage(stock,(w-w*crop)*rand(),(1-crop)*h*rand(),w*crop,h*crop,0,0,1000,439);
    ctx.restore();
    box(0,0,1000,450,grad(0,440,'#031823a8',swamp?'#0071710e':city?'#22237359':space?'#52105935':'#1a1114ae','#04111c8a'));
    const m=Terrain.material(r);
    Terrain.landscape(ctx,r);
    if(id===29){
      for(const x of [315,661]){
        rod(x,35,x,411,14,'#163244');
        for(let j=68;j<419;j+=22)box(x-7,j,14,3,'#698488')
      }
      Terrain.strip(ctx,4,274,364,726,0,.53);
      Terrain.strip(ctx,4,274,115,726,0,.53,true)
    }
    if(r.cable){
      Terrain.strip(ctx,m<3?7:4,0,105,1000,173,.46,true);
      for(let i=0;i<9;i++)cog(64+i*109,108,6,sea)
    }
    for(const [a,b,under,top] of r.ledges)Terrain.ledge(ctx,r,m,a,b,under,top);
    for(const [a,b,y] of r.decks)Terrain.shelf(ctx,m,a,y,b,463,Math.floor(id*174.97));
    box(0,428,1000,28,grad(428,28,'#06141e00','#06141eba'))
  }
  function objects(){
    let r=g.room,d=r.device,x=r.x,t=g.time;
    if(g.crossfire)for(const b of g.crossfire){
      const l=KX(151+b.lane),h=l+KX(110),y=b.y,c=b.stopped?'#5c7983':'#ff7244';
      line([l,y,h,y],'#36171f80',3);
      for(const a of [l,h]){
        local(a,y,()=>{
          path([-10,-12,4,-12,11,-4,11,8,4,12,-8,12,-12,6,-12,-7],
            grad(-12,24,'#cedadc','#475062','#101b26','#79655a'),'#060d18',2);
          cog(0,0,8,c);if(!b.stopped)lamp(0,0,c,3)
        })
      }
      if(b.stopped)continue;
      local(b.x,y,()=>{
        const trail=ctx.createLinearGradient(-92,0,10,0);
        trail.addColorStop(0,'#ff652100');trail.addColorStop(.75,'#ff592cbb');trail.addColorStop(1,'#fffeaf');
        path([-99,-2,-5,-10,25,0,-5,9,-73,5,-20,0],trail);
        glow(0,0,45,c,.8);
        for(let i=0;i<3;i++){
          ctx.beginPath();ctx.ellipse(-8,0,24,5+i,Math.sin(t*18+i*2)*.32,0,Math.PI*2);
          ctx.strokeStyle=i?'#ff9b47':'#fff5ab';ctx.lineWidth=1.2;ctx.stroke()
        }
        circle(0,0,21,'#fff5c7',3.2);circle(4,0,7,'#fff',5)
      },0,Math.sign(b.vx),1)
    }
    for(const o of g.targets){
      if(o.hp<=0)continue;
      const w=o.points===10?23:16;
      local(o.x,o.y,()=>{
        for(let a of [-1,1])rod(a*9,-o.y+53,a*6,-13,5,'#2a343f');
        beam(-w,-19,w*2,14,'#8498a6');
        circle(0,0,w,ink,w*.81,'#87a4a9',2);
        cog(0,0,w*.75,'#a94628');lamp(0,0,o.loot?sea:red,6+Math.sin(7*t));
        for(let i=0;i<o.hp;i++)box((i-(o.hp-1)*.5)*10-4,22,8,3,ivory)
      })
    }
    if(g.jupiter){
      const {x,y}=g.jupiter,floor=KGround(r,x);
      Instruments.floating(ctx,8,x,y-16,t,48,'Z8',floor-y<42?floor:null)
    }
    if(r.platform){
      Terrain.strip(ctx,4,g.platformX-34,KZ(21),g.platformX+34,313-g.platformX,.45);
      for(const i of [-23,23])glow(g.platformX+i,KZ(21)+12,16,sea)
    }
    if(r.id===54&&!g.p.jet){
      const x=KX(155),y=KZ(31)+5*Math.sin(t*2);
      for(let d of [-1,1]){beam(x+d*25-18,y-12,37,23,sea);lamp(x+d*25,y+12,sea,7)}
      text('↑',x,y-44,34,sea)
    }
    if(r.id===63)text(g.has(41)?'←':'→',926,354,36,sea);
    for(let [i,h] of r.risks.entries()){
      let [type,u]=h,q=g.hazard(h),on=q<.43,warn=q>.75,c=on?'#ff5321':warn?'#ffaf44':sea;
      if(type==='press'){
        let Y=on?380:132+Math.pow((q-.715)/.285,6)*244;
        rod(u,46,u,Y-30,58);beam(u-69,Y-41,138,49,c);
        for(let j=-51;j<63;j+=22)line([u+j,Y+4,u+j+9,Y-10],c,7)
      }else if(type==='fire'){
        const live=q<14/18;
        c=live?red:sea;beam(u-39,397,78,14,c);
        if(live)for(let j=0;j<19;j++){
          const h=(66+Math.sin(t*18+j)*31+j*2)*Math.sin(q*18/14*Math.PI);
          path([u-29+j*2,396,u+Math.cos(t*5+j)*12,390-h,u+20,396],grad(260,144,'#ff2e0600','#ff7b22a0','#ffe681'))
        }
      }else{
        if(on)for(let k=-1;k<=1;k++){
          line([u+k*5,106,u+Math.sin(44*t)*7+k*6,224,u+k*3,396],k===0?ivory:c,3);
          glow(u,254+k*92,48,c,.3)
        }
        beam(u-24,87,48,20,c);beam(u-24,391,48,14,c)
      }
      lamp(u,397,c,5)
    }
    const loot=r.drop||r.item;
    if(loot&&!r.droneId&&(!r.drop||g.dropX)&&!g.has(loot)){
      const u=r.drop?g.dropX:x,floor=KGround(r,u);
      if(r.suspended)rod(x,110,x,212,4);
      Instruments.floating(ctx,loot,u,r.suspended?236:floor-48,t,62,'Z'+loot,r.suspended?null:floor)
    }
    if(!d)return;
    if(d==='bulkhead'){
      const locks=g.run.bulkhead;
      for(let x of [KX(260),KX(296)])rod(x,105,x,410,14,'#4c6071');
      for(let j=0;j<locks;j++){
        const y=131+j*91;
        beam(KX(260),y,117,87,'#d0804e');
        cog(KX(279),y+43,25,red);lamp(KX(279),y+43,red,7)
      }
      lamp(KX(279),112,locks?red:sea);return
    }
    if(d==='bubble'){
      if(g.bubble)Instruments.bubble(ctx,g.bubble,t);
      return
    }
    if(d==='arod'&&g.mode){
      const m=g.mode,c=m.remain<=0?'#ff3836':m.pause>0?sea:'#ffab57';
      const x=753,y=228,beat=pref.calm?0:Math.sin(g.time*3);
      for(let i=-2;i<=2;i++){
        const u=x+57*i;
        rod(u,66,u,193,22,'#16202e');rod(u-4,66,u-4,180,5,'#766377');
        rod(u,355,u+22*i,427,26,'#1c2930');rod(u-4,355,u+22*i-4,427,7,'#887266')
      }
      local(x,y,()=>{
        circle(0,0,152,ink,152,'#7e5045',5);
        for(let j=0;j<14;j++)local(0,0,()=>{
          path([-27,-108,-31,-136,-15,-149,14,-149,31,-136,26,-108],grad(-149,41,'#aa8475','#384654','#182433'),ink,2);
          lamp(0,-136,j<13&&j<m.index?sea:'#563d46',4);
          box(-17,-122,34,4,'#090d1b')
        },j*Math.PI/7);
        for(let j=0;j<28;j++)local(0,0,()=>{
          box(-8,-109,16,13,j*m.tick<m.remain?c:'#3b2431')
        },j*Math.PI/14);
        circle(0,0,86,'#291a26',86,'#73483f',2);
        for(let j=0;j<12;j++)local(0,0,()=>{
          path([0,-84,39,-73,46,-3,21,-30,-13,-50],grad(-84,80,'#99796c','#2d4246','#081423'),ink,2)
        },j*Math.PI/6+beat*.18);
        const dx=(g.p.x-550)*.03;
        circle(dx,0,44,ink,46,c,3);glow(dx,0,89,c,.57);
        circle(dx,0,26+beat*4,c,31);circle(dx,0,6,ink,26);circle(dx-12,-10,5,'#fff');
        box(-42,157,84,26,ink);text('AROD-7',0,170,16,c)
      });
      const key=m.order[m.index],code={cable:'G',fork:'F',hypno:'H',scout:'V',shield:'S',cannon:'SPACE',
        torpedo:'R',radar:'T',bite:'SPACE',flame:'SHIFT + ↑',axe:'SPACE',jupiter:'J',jump:'↑'}[key];
      const f=['cannon','torpedo','radar'].includes(key)?3:['hypno','scout','shield','bite','flame'].includes(key)?2:1;
      const ready=!m.pause&&m.remain>0;
      box(306,101,268,94,'#06151ff0');box(306,101,4,94,c);
      text(String(m.index).padStart(2,'0')+' / 13     '+(g.has(99)?'Z99  ×4':'×1'),440,124,15,c);
      text(g.drone?'007   /   V':ready?f+'   /   '+code:'···',440,163,25,ivory);
      return
    }
    const c=g.done(d)?sea:red;
    if(d==='seal'||d==='pressure'||d==='blind'&&!g.drone){
      const X=d==='seal'?KX(283):x,down=!g.done(d),width=d==='pressure'?KX(40):98;
      for(let i=0;i<10;i++)beam(X-width/2,73+33*i-(down?0:d==='pressure'?127:298),width,31,c);
      lamp(X,down?232:97,c,8);if(d!=='blind')text(d==='seal'?'X44':'AIR',X,174,16,ivory)
    }
    if(['blind','stomach','cache'].includes(d)){
      const active=r.id===107?g.done('cap'):r.droneId?g.has(loot):g.done(d);
      if(d==='blind'&&!active){
        for(const [l,b,z,h] of KDuct){
          const X=KX(l),Y=KZ(h),w=KX(b-l),H=(h-z)*2.2;
          box(X,Y,w,H,'#101e28');box(X,Y,w,2,red);box(X,Y,2,H,'#df7742');
          box(X+w-2,Y,2,H,'#833b2c');box(X,Y+H-2,w,2,'#833b2c');
          if(w>44&&H>29)for(let j=Y+9;j<Y+H-3;j+=13)line([X+5,j,X+w-5,j],'#2b414a',3)
        }
        lamp(KX(262),KZ(143),g.drone?.returning?sea:red,8);text('007 →',115,KZ(91),14,sea)
      }
      if(d==='cache'){
        const [l,b]=r.launch;
        beam(x-56,78,112,45,active?sea:red);lamp(x,121,active?sea:red,8);
        if(!active){
          const inside=g.p.x>=KX(l)&&g.p.x<=KX(b);
          box(KX(l),KZ(14)-5,KX(b-l),6,inside?sea:red);
          line([x-16,380,x,389,x+16,380],sea,3);
          if(!g.drone?.pod&&!g.helmet&&!g.podX){
            if(r.id===74){if(!g.drone?.returning)Instruments.floating(ctx,7,KX(16),KZ(143),t,43,'')}
            else{lamp(KX(16),KZ(143),red,10);text('007',KX(16),98,12,ivory)}
          }
          if(!g.drone&&!g.helmet&&!g.podX)text('2 + V',x,153,17,inside?sea:ivory)
        }
      }
      if(d==='stomach'&&g.pit){
        const l=KX(144),w=KX(40);
        Terrain.wall(ctx,5,l,397,l+w,456,138,149);
        box(l,396,w,61,grad(396,61,'#000514','#080b1ae8','#43182b7d'));
        for(let x of [l,l+w]){
          rod(x,396,x,452,3,'#b44321');lamp(x,395,red,5);
          Terrain.haze(ctx,x,418,17,53,'#ff4f18',.57)
        }
        Terrain.haze(ctx,l+w*.5,453,68,39,'#ff5a14',.61+.2*Math.sin(t*7))
      }
      if(d==='stomach'&&!active&&!g.drone){lamp(KX(16),KZ(137),red,10);text('2  /  S + V',866,169,16,sea)}
      return
    }
    if(d==='seal')return;
    if(d==='words'){
      if(!g.done(d)){
        const pos=814+83*Math.cos(t*1.8);
        local(pos,329+7*Math.sin(t*5),()=>{
          for(let j=0;j<4;j++)line([0,0,-18+j*12,43+4*Math.sin(6*t+j),-42+j*15,54],sea,3);
          circle(0,0,42,grad(-39,83,'#fac474','#699394','#1b2748'),38,ink,3);
          line([-19,-23,-39,-54,-21,-61],ink,4);lamp(-21,-61,sea,6);
          circle(-20,-1,24,ink,24,sea,2);lamp(-27,0,sea,9);
          for(let j=0;j<3;j++)line([9,2+j*5,32,2+j*5],ink,3);
          box(-73,-112,154,28,ink);text('POLYGLOT   05',3,-98,13,ivory)
        });
        box(x-47,166,94,30,ink);text('C--   /   E',x,181,14,sea)
      }
      return
    }
    if(d==='alog')local(x,152+3*Math.sin(t*1.75),()=>{
      for(let k=-2;k<=2;k++)line([k*18,30,k*29,230],'#94ffe042',1);
      path([-88,2,-52,-27,47,-27,87,1,58,31,-61,31],grad(-28,61,'#f8f3d6','#7a99a7','#284255','#071623'),ink,4);
      box(-51,-13,102,29,ink);text('ALOG 11',0,1,16,sea);
      lamp(-65,4,sea,5);lamp(65,4,sea,5);glow(0,47,92,sea,.42)
    });
    else if(d==='valve'){
      rod(x,68,x,395,30);let active=g.run.pressure&(1<<r.bit);
      local(x,260,()=>{
        circle(0,0,45,ink,45,active?sea:red,6);
        for(let i=0;i<6;i++)local(0,0,()=>rod(0,0,0,41,4),Math.PI*i/3);
        cog(0,0,14,active?sea:red)
      },active?.61:0)
    }else if(d==='pair'){
      for(let j=0;j<2;j++){
        const X=r.pair[j],active=g.run.pressure&(1<<j),hue=active?sea:red;
        rod(X,72,X,398,32);rod(X,210,j?1000:0,210,28);cog(X,210,25,hue);
        local(X,283,()=>{
          circle(0,0,52,ink,52,hue,7);
          for(let k=0;k<6;k++)local(0,0,()=>rod(0,0,0,45,6),Math.PI*k/3);
          cog(0,0,17,hue)
        },active?.51:0);
        box(X-32,145,64,30,ink);text('M'+(j+1),X,160,18,hue)
      }
      if(g.p.x>500)x=r.pair[1];
      box(414,107,252,98,ink);
      for(let j=0;j<3;j++){
        text('ABC'[j],437,127+28*j,14,ivory);
        line([468,127+28*j,627,127+28*j],'#685143',3);
        for(let k=0;k<2;k++){
          const active=g.run.pressure&(1<<(j*2+k+2));
          lamp(508+k*74,127+28*j,active?sea:red,8)
        }
      }
    }else if(d==='branch'||d==='lift'||d==='hatch'){
      text((r.up||d==='lift'?'↑ ':'')+(r.down||d==='lift'?'↓':''),x,191,35,sea);
      if(d==='lift'){
        text(String(g.run.floor).padStart(2,'0'),500,255,66,ivory);
        if(g.has(21)&&g.radarUntil>g.time&&!g.done('stomach')){
          box(711,160,210,99,ink);text('Z21   /   POL4',816,182,15,ivory);
          const floor=g.patrol();
          for(let n=0;n<=4;n++){
            const c=n===floor?red:sea;
            if(n===floor)box(723+38*n,200,32,29,red);
            text(n,739+38*n,215,18,n===floor?ink:c)
          }
          box(724+38*floor,239,30,3,red)
        }
      }
    }else if(d==='piano'){
      for(let j=0;j<7;j++){
        box(339+j*46,196,43,115,ivory);text(j+1,361+j*46,285,16,ink);
        if(![2,6].includes(j))box(374+j*46,195,18,52,ink)
      }
    }else if(d==='coil'){
      for(const sx of [x,905])for(let j=0;j<4;j++)circle(sx,KGround(r,sx)-j*6,38,ink,6,sea,2)
    }else{
      local(x,Math.min(308,KGround(r,x)-111),()=>{
        path([-54,110,-35,29,-61,17,-57,-52,43,-52,64,-29,64,24,34,39,54,110],grad(-62,180,'#a8bbbe','#456171','#101c2b'),ink,4);
        box(-49,-40,101,58,ink);
        let names={kafka:'KAFKA',wx:'WX01',master:'MASTER',archive:'C--',exam:'POL4',control:'POL4',h4:'H4',isaak:'ISAAK',arod:'AROD-8',blind:'007',pipe:'007',cache:'007',words:'C--'};
        text(names[d]||'//',2,-13,18,sea);for(let k=0;k<4;k++)line([-17,56+k*9,19,56+k*9],ink,3);
        lamp(39,32,c)
      })
    }
    if(d==='coil'&&g.p.x>500)x=905;
    if((r.pair?r.pair.some(v=>Math.abs(v-g.p.x)<84):Math.abs(g.p.x-x)<108)&&!g.drone){
      box(x-17,112,34,31,ink);text('E',x,128,17,sea)
    }
  }
  function player(p,mirror=false){
    const a=p.attack>0?(mirror?p.action:g.lastAction):'';
    if(p.hook>0){
      const x=g.room.x,y=109+Math.pow(1-p.hook/.43,2)*118;
      rod(p.x+24*p.dir,p.y-156,x,y,4,'#8197ab');cog(x,y,12,sea)
    }
    if(p.swing){
      const x=(p.swing.from+p.swing.to)/2;
      rod(p.x+24*p.dir,p.y-156,x,109,3,'#8197ab');cog(x,111,9,sea)
    }
    const floor=KGround(g.room,p.x),radius=p.form===1?61:97;
    if(floor<500){
      const strength=clamp(1-(floor-p.y)*.004,0,1);
      Terrain.flare(ctx,p.x,floor+2,radius*1.28,'#010913',strength*.88,12);
      Terrain.flare(ctx,p.x,floor,radius,'#02091a',strength,6)
    }
    ctx.save();ctx.translate(p.x,p.y);
    const compact=g.room.ledges.some(([l,b,y])=>p.x>=l-28&&p.x<=b+28&&p.y-y<188);
    const scale=compact?[0,.73,.74,.78][p.form]:.92;ctx.scale(p.dir*scale,scale);
    if(p.jet)for(const d of [-1,1]){
      const power=g.pressed('attack','up','shift')?64:20;
      path([d*20-11,0,d*20+11,0,d*20,11+power+Math.sin(g.time*52)*9],sea);glow(d*20,6,power*.72,sea)
    }
    if(p.inv>0&&p.hp<100&&Math.sin(g.time*32)<0&&!pref.calm)ctx.globalAlpha=.63;
    const morph=mirror?null:g.morphing();
    const enemy=g.foes[0],lunging=enemy?.grom&&a==='bite'&&!mirror;
    const reach=lunging?clamp((enemy.x-p.x)*p.dir/scale-144,0,92):0;
    const strikeTime=lunging?4*.06:0;
    Armor.paint(ctx,{...p,morph:morph==null?p.morph:.24*(1-morph),travel:(p.odometer||0)/scale,action:a,angle:a==='cannon'?p.angle:0,mirror,axe:g.has(1),
      reach,progress:!a?0:!lunging?1-p.attack/p.animLength:p.attack>=strikeTime?
        .5*(p.animLength-p.attack)/(p.animLength-strikeTime):1-.5*p.attack/strikeTime},g.time);
    ctx.restore()
  }
  function monster(e){
    const name=e.type;
    if(e.defeat!=null){
      const left=1-(g.age/.06-e.defeat)/4;
      if(left>0){
        ctx.save();ctx.globalAlpha=left;
        Armor.foe(ctx,e,KGround(g.room,e.x),g.time);
        ctx.restore()
      }
      return
    }
    if(e.grom&&e.buried){
      if(e.elder||e.aerial)return;
      if(g.room.id===2||e.phase==='rise')Terrain.plant(ctx,7,e.x,e.feet+6,94,33,false,.96);
      if(!e.rise)return;
      if(!pref.calm)for(let i=0;i<16;i++){
        const f=(i*.3+g.time*3)%1;
        circle(e.x+Math.sin(i*7)*(26+f*37),e.feet-67*f*(1-f)*2,3*(1-f),i%2?'#78664f':'#342012')
      }
    }
    if(name==='Buzzy'){
      const launch=clamp((g.age/.06-e.born)/8,0,1);
      if(e.phased){
        const f=launch*launch*(3-2*launch);
        e={...e,x:e.x+e.dir*KX(30)*f,y:e.y+6.6*f+Math.sin(launch*Math.PI)*8}
      }else if(e.fromX!=null){
        const f=clamp((g.age/.06-e.shift)/2,0,1);
        e={...e,x:e.fromX+(e.x-e.fromX)*f,y:e.fromY+(e.y-e.fromY)*f}
      }
    }
    if(e.grom&&!e.buried&&e.slide){
      const f=clamp((g.age-e.slide.at)/e.slide.duration,0,1);
      const dx=(e.slide.x-e.x)*(1-f);
      e={...e,x:e.x+dx,odometer:e.odometer+dx*e.dir,stride:f<1?1:e.stride}
    }
    if(e.grom&&e.windup){
      const z=clamp((e.next-e.frame)-(g.age/.06%1),0,6),s=1-z/6;
      e={...e,lunge:s**4};
      if(!pref.calm&&s>.61){
        ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.dir,1);
        const reach=62+134*s**4;
        for(let i=0;i<3;i++){
          const Y=-8+i*9;
          path([41,Y+2,reach-16,Y-10,reach,Y-6,reach-16,Y-5],grad(Y-10,12,'#ff964a31','#fff6cece','#ff58261c'))
        }
        ctx.restore()
      }
    }
    if(name==='Double'){
      if(!e.online){
        const phase=e.phase??0,charge=phase/104;
        for(const x of [250,750]){
          const c=x===250?sea:'#d291ff';
          beam(x-35,KZ(8),70,10,c);
          if(e.boot!=null){
            const h=196*Math.min(1,charge*2.4);
            for(let i=-1;i<=1;i+=2)rod(x+i*83,KZ(8),x+i*83,KZ(8)-h,7,c);
            const y=KZ(8)-h*(.5+.49*Math.cos(phase*.17));
            line([x-83,y,x+83,y],c,3);glow(x,y,85,c,.48)
          }
        }
        if(e.boot==null)text('SPACE',250,207,15,ivory);
        else text(Math.min(100,Math.floor(charge*100))+'%',500,253,18,sea);
        if(phase<92)return
      }
      player({...e,y:g.p.y,oldForm:g.p.oldForm,morph:g.p.morph,walk:g.p.walk,stride:g.p.stride,odometer:g.p.odometer,move:-g.p.move},true)
    }else Armor.foe(ctx,e,KGround(g.room,clamp(e.x,0,999)),g.time);
    if(name==='Termitator'){
      if(e.pattern===4&&Math.abs(e.frame-e.impact)<2){
        line([KX(219),KZ(57),KX(157),KZ(57)],'#ff462e74',15);
        line([KX(219),KZ(57),KX(157),KZ(57)],'#ffddac',3)
      }
      for(const [key,sx,sz] of [['upperHit',208,54],['lowerHit',193,33]]){
        const x=KX(sx),y=KZ(sz),dark=e[key]<=e.frame;
        local(x,y,()=>{
          rod(0,0,63,12,12,'#493234');rod(0,0,43,-5,8,'#9a5640');
          circle(12,0,17,grad(-17,34,'#d19765','#492227','#251728','#934e38'),15,ink,1.5);
          circle(0,0,11,ink,13,dark?'#62433c':'#e18c55',2);
          if(dark){
            line([-5,5,-1,0,-4,-4,3,-8],'#9d7553',1.2);
            Terrain.flare(ctx,1,0,18,'#170f1f',.68)
          }else lamp(0,0,'#ff5729',4+Math.sin(g.time*9))
        })
      }
      const x=KX(229),y=KZ(100);
      if(exposed(e)){
        glow(x,y,25+8*Math.sin(g.time*6),'#ff3518',.86);
        for(let i=0;i<4;i++)local(x,y,()=>line([8,-15,15,-15,15,-8],ivory,2),i*Math.PI/2+g.time)
      }else cog(x,y,22,sea)
    }
    if(name==='Buzzy'&&e.phased)return;
    if(!exposed(e)&&name!=='Gosby'&&name!=='Termitator'){
      circle(e.x,e.y-26,94,'#c583ff24',109,'#ddb2fc',2.5)
    }
    if(!e.buried)return e
  }
  function reach(e){
    if(e.type!=='Gromx'||e.buried||g.p.form!==2||g.drone)return;
    const a=g.gromAim(e),mid=(a.left+a.right)/2;
    if(mid<0||mid>1000)return;
    const y=KGround(g.room,mid)+5,col=a.inRange?sea:'#ffc567';
    const pts=[a.left,y-5,a.left+6,y,a.right-6,y,a.right,y-5];
    line(pts,ink,4);line(pts,col,1.6);
    if(a.inRange)Terrain.haze(ctx,g.p.x,y,49,5,col,.66)
  }
  function drone(d){
    const hidden=d.blind&&d.x>KX(63)&&d.x<KX(265);
    if(d.task){
      lamp(...d.target,d.returning?sea:red,7);
      if(!d.blind)text(d.returning?'↙  007':'007',clamp(d.target[0],84,900),d.target[1]-23,12,ivory)
    }
    if(!hidden||g.has(64)){
      if(hidden){circle(d.x,d.y,12,'#61ffe948',9,sea,1);glow(d.x,d.y,14,sea)}
      else{
        for(let s of [-1,1])line([d.x,d.y,d.x+19*s,d.y+Math.sin(g.time*28)*9],ivory,3);
        circle(d.x,d.y,12,ink,8,sea,2);lamp(d.x+3,d.y-1,sea,4)
      }
    }
    if(g.room.id===74&&d.returning)Instruments.icon(ctx,7,d.x,d.y+19,29);
    if(d.blind&&g.until>g.time)text(g.message,82,319,22,ivory);
    box(419,81,162,26,ink);text('007  /  '+d.life.toFixed(1)+' s',500,94,14)
  }
  function draw(game){
    g=game;
    const canvas=$('expedition'),w=clamp(Math.round(canvas.clientWidth*(devicePixelRatio||1)),1100,3456);
    if(canvas.width!==w){canvas.width=w;canvas.height=Math.round(w*.5625)}
    let key=[g.room.id,w,Terrain.revision,$('forest').naturalWidth,$('coast').naturalWidth,$('tower').naturalWidth].join('-');
    if(cacheKey!==key){
      cacheKey=key;scene=Terrain.make(g.room);cache=document.createElement('canvas');cache.width=w;cache.height=canvas.height;
      ctx=cache.getContext('2d');ctx.scale(w/1000,w/1000);background()
    }
    ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(cache,0,0);ctx.scale(w/1000,w/1000);
    ctx.lineCap='round';ctx.lineJoin='round';
    const p=g.p,r=g.room,s=g.run;
    Terrain.behind(ctx,scene,p,g.time);
    objects();
    const targets=g.foes.map(monster).filter(Boolean);
    player(p);
    for(let b of g.shots){
      if(b.bank&&!b.owner){
        const f=clamp(g.age/.06%1,0,1),x=b.x-(b.at+1<=g.rolls.frame?f*KX(10):0);
        const y=b.y;
        glow(x,y,25,'#a5fc6b',.68);
        for(let j=3;j>0;j--)circle(x+j*8,y+Math.sin(j+g.time*21)*j,6-j,'#c3f95686',5-j);
        circle(x,y,11,'#709235',8,'#eaffe1',1);circle(x-3,y-2,6,'#e8ff8d',4);continue
      }
      const c=b.owner?(b.kind==='hypno'?'#bd67ff':sea):'#ff5826';
      if(b.bank&&g.rolls.frame<b.at)continue;
      const x=b.bank?b.x+(g.age%.06)*b.vx:b.x;
      line([x,b.y,x-b.vx*.04,b.y-b.vy*.04],c,b.kind==='torpedo'?11:4);glow(x,b.y,20,c);circle(x,b.y,4,ivory)
    }
    for(let b of g.sparks)circle(b.x,b.y,Math.max(.2,b.life*6),b.color);
    if(g.helmet||g.drone?.pod||g.podX){
      const x=g.podX||p.x+p.dir*52,y=g.podX?KZ(29):p.y-132;
      local(x,y,()=>{
        path([-30,8,-27,-11,-11,-22,15,-22,29,-10,32,7,16,17,-17,17],grad(-20,22,'#fdd572','#f57142','#6f303d','#251a32'),ink,3);
        for(let j=-1;j<=1;j++)box(j*12-3,-17,6,15,ink);
        box(-32,4,64,10,ink);lamp(0,8,sea,6)
      })
    }
    Terrain.front(ctx,scene,p,g.time);
    if(!s.systems[2]&&(r.id===61||r.id===62)){
      ctx.save();ctx.globalCompositeOperation='multiply';box(0,68,1000,381,'#202020');ctx.restore()
    }
    for(const e of targets){reach(e);Instruments.target(ctx,e,g)}
    Instruments.feedback(ctx,g);
    Instruments.reward(ctx,g);
    if(r.id===125&&g.rolls.frame-g.rolls.z8>=51&&g.rolls.frame-g.rolls.z8<=60){
      const x=p.x+p.dir*41;
      glow(x,p.y-80,130,'#fff080',.6);
      if(p.x>=KX(159)&&p.x<=KX(172)){
        const end=KX(260);
        line([x,p.y-75,end,p.y-78],'#ff832e99',18);
        for(let i=-1;i<=1;i++){
          const y=p.y-77+i*11;
          line([x,p.y-75,x+60,y+Math.sin(g.time*107)*13,end-70,y-10,end,p.y-78],i?'#ffd160':'#fffcef',i?2:5)
        }
      }
    }
    if(p.discharge>0){
      const x=clamp(p.x,94,906);
      box(x-62,p.y-203,124,16,ink);box(x-58,p.y-198,116*(1-p.discharge/3.24),6,sea)
    }
    if(g.drone)drone(g.drone);
    if(p.jet){
      const x=clamp(p.x,90,910);
      box(x-76,143,152,42,ink);text(T('THRUST','ТЯГА'),x,158,14,ivory);
      box(x-68,172,136*clamp(.5-p.vy/600,0,1),7,p.vy<0?sea:red)
    }
    if(p.guard&&!g.drone){
      const x=clamp(p.x,78,922);
      box(x-46,195,92,19,ink);text('Z6  ◆',x,205,12,sea)
    }
    box(0,0,1000,69,grad(0,70,'#06151b','#05121be6'));box(0,68,1000,1,'#9efbee40');
    text('VR   /   '+zoneTitle(r.zone).toUpperCase(),23,20,11,sea,'left');
    text(T(...r.name),22,45,21,ivory,'left',false,344);
    text(('00'+r.id).slice(-3)+'  /  130',432,23,14,ivory);
    text(T('SCREEN','ЭКРАН'),432,46,10,sea);
    if(s.gear.length)Instruments.icon(ctx,s.gear.at(-1),525,32,30);
    else{box(516,22,18,20,'#213d46');text('I',525,32,12,sea)}
    text('KYO  '+s.gear.length+' / 12',581,23,12,ivory);text(String(s.score).padStart(6,'0'),573,46,13,red);
    text(MachineNames()[p.form-1]+'   '+p.hp+'%',664,24,14,ivory,'left',false);
    for(let i=0;i<20;i++)box(664+i*8,41,6.5,7,p.hp>5*i?p.hp<27?red:sea:'#233e48');
    box(0,448,1000,115,'#05141d');box(0,448,1000,1,'#72969c88');
    text(g.hint(),500,472,17,ivory,'center',false,944);
    if(['valve','pair','pressure'].includes(r.device))text(g.gauges(),768,426,15,sea);
    if(g.has(41)&&!g.drone){
      box(788,407,202,31,'#07111cef');
      text('Z41   ←  ⇄  →',889,423,16,'#ffc76b')
    }
    Instruments.collection(ctx,g);
    if(g.targets.length)text('× '+g.targets.filter(t=>t.hp>0).length,956,97,15,red);
    else if(g.pack.length&&!r.unknown)text('× '+(g.pack.length+g.foes.length),956,97,15,red);
  }
  return {draw}
})();
