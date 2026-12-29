'use strict';
// Immediate vector foreground over a cached, location-specific matte.
const KPaint=(()=>{
  let g,ctx,cache,cacheKey;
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
    if(swamp||cave){
      if(cave)box(0,0,1000,430,'#180729bc');
      for(let j=0;j<(cave?96:26);j++){
        let x=rand()*1050,y=cave?90+rand()*78:rand()*66,tall=cave?40+rand()*89:15+rand()*97;
        if(cave){
          circle(x,y-65,73,'#210d33',100,'#442553',2);
          path([x-25,y,x+27,y-18,x+4,y+tall],grad(y,tall,'#220735','#4f2763','#ba5fac'));
          lamp(x+3,y+tall,'#ff7bee',1.75)
        }else{
          ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+10,40,x-31,66,x-21,tall+44);
          ctx.lineWidth=rand()*5+1;ctx.strokeStyle='#06232acf';ctx.stroke();
          for(let k=0;k<5;k++)local(x-21+Math.sin(k)*5,tall+24-k*8,()=>path([0,0,12,-4,22,2,6,5],'#285443'),rand()*3)
        }
      }
      if(!cave){
        for(let j=0;j<3;j++){
          const x=rand()*960;
          path([x,32,x+20,22,x-52,400,x-198,400],grad(30,367,'#bcffe226','#a5ffe60a'))
        }
        for(let j=0;j<165;j++){
          const x=rand()*1030,y=341+rand()*72,H=rand()*55;
          path([x,y,x-8,y-H,x+rand()*29-12,y-H*1.65,x+7,y],['#0b3238','#10464b','#092633','#4e8766'][j%4]);
          if(rand()<.14)lamp(x,y-H,'#f7a349',2)
        }
        if(id===10||id===11){
          local(481,304,()=>{
            path([-282,0,-213,-86,71,-111,220,-61,305,17,305,104,-277,118],grad(-97,140,'#a36c4a','#324754','#122332'),ink,5);
            for(let i=-207;i<160;i+=47){rod(i,-73,i+6,47,14);lamp(i+25,-45,red,3)}
            text('KX  /  07',84,-22,19,ivory)
          },.17)
        }
      }
    }
    if(city){
      const interior=[29,30,31,32,33,48,49,50,51,52,61,62,64,65,66,67,71].includes(id);
      if(interior){
        box(0,0,1000,414,grad(0,420,'#0c1a39','#293050','#081624'));
        for(let j=-1;j<11;j++)for(let k=0;k<6;k++){
          const x=j*102+k%2*51,y=k*83;
          path([x-48,y-22,x,y-50,x+48,y-22,x+48,y+22,x,y+50,x-48,y+22],rand()>.6?'#14233c':'#182d48','#324568',2);
          if(rand()<.15)line([x-36,y-20,x,y-39,x+31,y-23],'#6c8bba',2)
        }
      }
      for(let j=0;j<11;j++){
        const x=rand()*1050,y=135+rand()*223;
        if(!interior){
          path([x-28,416,x-27,y,x,y-52,x+18,y,x+23,418],'#0f1e39ca');
          for(let k=y;k<400;k+=14)box(x-15,k,22,2,color+'75')
        }
      }
      for(let x of [18,945,...(interior?[167,815]:[])]){
        box(x,46,36,367,'#071529');box(x+4,50,8,350,'#354664');box(x+31,70,2,303,color)
      }
      if(id===29){
        for(let x of [315,661]){rod(x,35,x,411,26);for(let j=68;j<419;j+=22)box(x-9,j,18,5,ink)}
        beam(268,106,454,39,color);beam(274,363,452,40,color)
      }
    }
    if(forge){
      box(0,0,1000,416,grad(0,420,'#060c16d9','#3c211ac9','#ff601843'));
      for(let j=0;j<7;j++){
        const x=rand()*1000;
        rod(x,0,x,401,33+rand()*37,'#382a2a');glow(x,340,106,'#ff520d',.44);
        rod(x-10,0,x-10,401,6,'#ab5931')
      }
      for(let j=0;j<4;j++){
        const y=106+rand()*246,x=rand()*930,d=rand()>.5?1000:0;
        line([d,y,x,y,x,y+65,x+120,y+65,x+120,412],ink,28);
        line([d,y,x,y,x,y+65,x+120,y+65,x+120,412],'#774038',21);
        line([d,y-6,x,y-6,x,y+59,x+120,y+59,x+120,412],'#dd7942',2);cog(x,y,19)
      }
      beam(-2,72,1004,32,color);
      if(id>=92&&id<=105)for(let x of [79,902]){rod(x,78,x,418,7);cog(x,376)}
      for(let j=0;j<27;j++)box(j*39,348,19,18,rand()<.4?'#ff822a93':'#060f19')
    }
    if(space){
      box(0,0,1000,419,'#220e32a0');
      for(let j=0;j<375;j++)circle(rand()*1000,rand()*390,rand()*1.5,'#ffeac5a0');
      const center=405+rand()*185,sky=58+rand()*61;
      glow(center,sky,157,'#c16dff',.65);circle(center,sky,58,'#140e24',58,'#ffb86b',2.5);
      for(let d of [-1,1]){
        let x=center+365*d;
        path([x-92*d,409,x+38*d,409,center+40*d,29,center+22*d,35],grad(40,366,'#221832','#544866','#100f24'),ink,4);
        for(let j=0;j<18;j++){
          const y=80+j*18;
          line([center+d*(y*.71),y,center+d*(y*.93),y],'#d5b7ea88',3)
        }
        line([center+37*d,49,x+25*d,396],color,2)
      }
    }
    if(r.cable){beam(0,84,1000,26,sea);for(let i=0;i<9;i++)cog(64+i*109,112,8,sea)}
    for(const [a,b,under,top] of r.ledges){
      const edge=Math.max(65,top),len=b-a;
      if(cave){
        box(a,edge,len,under-edge,grad(edge,under-edge,'#091023','#282749','#633b80'));
        for(let x=a;x<b;x+=36){
          let w=Math.min(36,b-x);
          path([x,edge,x+w,edge,x+w,under-7,x+w*.7,under+6,x,under-5],
            grad(edge,under-edge,'#0a1321','#292542',rand()>.5?'#805083':'#5d486d'),ink,2);
          line([x,under-5,x+w*.7,under+6,x+w,under-7],sea,1)
        }
      }else{
        box(a,edge,len,under-edge,'#09131db8');
        beam(a,Math.max(62,under-17),len,17,color)
      }
    }
    for(const [start,end,y] of r.decks){
      const len=end-start;
      if(swamp||cave){
        box(start,y,len,465-y,grad(y,Math.max(12,465-y),cave?'#714276':'#466759','#172f31','#080f19'));
        for(let i=0;i<len;i+=16){
          const a=start+i,w=Math.min(16,end-a);
          path([a,y+3,a+w*.5,y-2-rand()*2,a+w,y+4,a+w*.72,y+27+rand()*14,a+1,y+23],
            cave?'#33153d':'#203c3a','#07191d',1)
        }
        line([start,y,end,y],color,2);
        for(let j=0;j<len/4;j++){
          const X=start+rand()*len;line([X,y+3,X+rand()*11-5,y-rand()*7],cave?'#9858ab':'#68945e',1.3)
        }
      }else{
        box(start,y,len,466-y,grad(y,Math.max(12,466-y),'#284154','#061421','#0a1722'));
        if(len>=32)beam(start,y,len,26,color);else box(start,y,len,5,color);
        for(let j=start+16;j<end-32;j+=70){
          box(j,y+32,27,3,color);rod(j+15,y+42,j+15,458,14,'#172837')
        }
      }
    }
    box(0,426,1000,30,grad(426,30,'#06141e00','#06141eed'));
    for(let i=0;i<3600;i++)box(rand()*1000,rand()*450,rand()*2,1,'#ecece510')
  }
  function objects(){
    let r=g.room,d=r.device,x=r.x,t=g.time;
    for(const [a,b] of r.water?[r.water]:r.holes){
      for(let i=0;i<9;i++){
        const w=(b-a)*(i%3+1)*.15;
        box(a+(b-a-w)*(.5+.48*Math.sin(i+t)),408+3*i,w,1.25,'#91fbfb9b')
      }
    }
    if(r.platform){beam(g.platformX-33,KZ(21),66,16,sea);for(let i of [-23,23])glow(g.platformX+i,KZ(21)+16,16,sea)}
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
    if(r.suspended&&!g.has(2))rod(x,170,x,228,4);
    if(loot&&!r.droneId&&(!r.drop||g.dropX)&&!g.has(loot))local(r.drop?g.dropX:x,(r.suspended?236:332)+6*Math.sin(3*t),()=>{
      glow(0,2,70,red,.74);path([-26,-23,15,-23,26,-12,26,24,-26,24],ink,red,2);
      box(-21,-18,37,6,red);text('Z'+loot,0,2,17,ivory);
      for(let j=0;j<6;j++)box(j*7-19,15,4,11,'#ffd288')
    });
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
      const b=g.bubble;
      if(b)local(b.x,b.y,()=>{
        glow(0,0,66,sea,.39);
        if(!b.fall){
          circle(0,0,43,'#8be7ff39',41,'#bbffff',1.6);
          circle(-18,-23,12,'#e7fffd',4);circle(20,24,7,'#c69bff',3)
        }
        path([-21,-17,15,-17,21,-10,21,16,-21,16],ink,sea,2);
        for(let i=-2;i<=2;i++)box(6*i-2,15,4,7,'#ffce54');
        text('Z99',0,0,15,ivory)
      });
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
      const active=r.droneId?g.has(loot):g.done(d);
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
            lamp(KX(16),KZ(143),red,10);text('007',KX(16),98,12,ivory)
          }
          if(!g.drone&&!g.helmet&&!g.podX)text('2 + V',x,153,17,inside?sea:ivory)
        }
      }
      if(d==='stomach'&&g.pit){
        const l=KX(133),w=KX(54);
        box(l,392,w,65,ink);
        for(let x of [l,l+w]){rod(x,393,x,452,6,red);lamp(x,393,red,6)}
        glow(l+w/2,450,w/2,'#fb711f',.5)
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
    circle(p.x,p.y+1,p.form===1?48:83,'#02131ac9',6);
    ctx.save();ctx.translate(p.x,p.y);
    const compact=g.room.ledges.some(([l,b,y])=>p.x>=l-28&&p.x<=b+28&&p.y-y<188);
    const scale=compact?[0,.73,.74,.78][p.form]:.92;ctx.scale(p.dir*scale,scale);
    if(p.jet)for(const d of [-1,1]){
      const power=g.pressed('attack','up','shift')?64:20;
      path([d*20-11,0,d*20+11,0,d*20,11+power+Math.sin(g.time*52)*9],sea);glow(d*20,6,power*.72,sea)
    }
    if(p.inv>0&&p.hp<100&&Math.sin(g.time*32)<0&&!pref.calm)ctx.globalAlpha=.63;
    Armor.paint(ctx,{...p,action:a,angle:a==='cannon'?p.angle:0,mirror,axe:g.has(1),
      progress:a?1-p.attack/p.animLength:0},g.time);
    ctx.restore()
  }
  function monster(e){
    const name=e.type,k=e.clock,boss=e.rank>=200,large=boss?1.29:e.rank<20?.72:1;
    const color=e.freeze>0?'#55daff':e.flash>0?'#fffafa':e.rank>200?'#e54c6e':'#f26135';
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
      player({...e,y:g.p.y,oldForm:g.p.oldForm,morph:g.p.morph,walk:g.p.walk,move:-g.p.move},true)
    }else local(e.x,e.y,()=>{
      const shell=grad(-54,89,e.flash?'#fff':'#ffbb7d',color,'#783341','#1f2437');
      const skin=grad(-47,91,'#c9e27d','#698852','#245359','#101c29');
      if(e.buried){
        for(let j=0;j<9;j++)circle(j*14-56,58+Math.sin(k*13+j)*5,14,skin,9,ink,2);
        lamp(12,47,red,4);return
      }
      if(['XYL4','XYL5','XYLO1','Blacky','Robodroop','POL4'].includes(name)){
        const scout=name.startsWith('XYL'),pol=name==='POL4',r=scout?30:43;
        if(scout){
          const track=name==='XYLO1'?96:name==='XYL5'?73:48;
          rod(-track,25,track,25,9);
          for(let j=-1;j<=1;j++)cog(j*(track-15),26,12,color);
          path([-38,-2,-52,-19,-37,-38,2,-47,34,-33,52,-9,35,21,-24,20],shell,ink,3)
        }else{
          for(let s of [-1,1]){
            path([s*18,5,s*56,1,s*78,49,s*26,49],shell,ink,3);
            for(let j=0;j<4;j++)line([s*(44+j*4),14+j*8,s*(24+j*4),15+j*8],ink,4)
          }
          if(pol)for(let j=0;j<6;j++){
            const h=16*Math.sin(k*2+j);
            rod(-36,0,-60-j*6,h-68-j*4,7);rod(-60-j*6,h-68-j*4,-124,h-28-j*8,6);
            lamp(-124,h-28-j*8,red,5)
          }
        }
        circle(0,-8,r+8,ink,r+8,color,2);
        for(let j=0;j<12;j++)local(0,-8,()=>box(r-6,-4,13,8,shell),k*1.5+j*Math.PI/6);
        circle(0,-8,r-6,shell,r-6,ink,3);
        const a=Math.atan2(g.p.y-76-e.y,Math.abs(g.p.x-e.x));
        local(0,-8,()=>{
          if(!pol){
            rod(6,0,r+39,0,15,'#98acb4');box(r+12,-11,19,22,ink);
            for(let j=0;j<4;j++)box(r+j*5,-8,2,16,color);
            lamp(r+40,0,e.fire<.31?ivory:red,6)
          }
          circle(0,0,r*.48,ink);lamp(5,0,pol?red:ivory,r*.24)
        },a);
        if(pol)for(let j=0;j<3;j++)circle(0,-7,55+7*j+Math.sin(k*6)*7,null,61+j*4,'#fa56546b',2)
      }else if(['Djabame','Zlorus','Gromx','Gromalin','Carryl','Razor','Cracouzak'].includes(name)){
        const tall=name==='Djabame',h=tall?62:27;
        if(name==='Cracouzak'||name==='Carryl'||tall){
          for(const sign of [-1,1])for(let i=0;i<3;i++){
            const x=sign*(39+i*21),y=7+i*5+Math.sin(k*10+i)*6;
            rod(sign*12,6,x,y-19,9,'#8f4930');rod(x,y-19,x+sign*16,51,6);cog(x,y-19,6,color)
          }
        }
        path([-75,55,-41,9,-38,-h+4,-12,-h-21,13,-h-13,36,-h+7,59,13,73,57],skin,ink,4);
        for(let i=0;i<7;i++){
          let x=-49+i*14,y=15-Math.sin(i*.53)*h;
          path([x-13,y,x-18,y-33,x+5,y-13],color,ink,2);circle(x,y,11,skin,13,ink,2)
        }
        circle(0,10,44,skin,29,ink,3);circle(17,6,29,ink,12+Math.sin(k*6)*5);
        for(let i=0;i<6;i++)path([-6+i*9,-3,2+i*9,-3,-3+i*9,6+Math.sin(i)*4],ivory);
        lamp(23,-19,red,6);if(tall)lamp(-12,-53,red,8);
      }else if(e.aerial||['Polyglot','Buzzy','Khoelmos'].includes(name)){
        if(name==='Gosby'){
          if(e.phased)ctx.globalAlpha=.25;
          for(let j=0;j<8;j++)circle(-j*6,8+j*7,33-j*3,'#d7b5ff40',31-j*2);
          circle(0,0,39,'#caaaff8a',44,'#e7caff',2);lamp(-11,-4);lamp(12,-4);
          for(let i=-1;i<=1;i++)line([i*7,10,i*6,26],ink,4)
        }else{
          for(const s of [-1,1])local(0,0,()=>{
            path([0,0,-69,-52,-47,-61,2,-20,16,-10],'#a8ebefa0',ink,2);
            line([-62,-53,-24,-26,0,-8],ivory,1)
          },.51*Math.sin(k*24),s,1);
          circle(-9,1,39,shell,22,ink,3);circle(19,-6,22,skin,22,ink,3);lamp(30,-11,red,6);
          for(let j=0;j<4;j++)line([-36+j*10,13,-24+j*10,31,1+j*10,37],ink,3)
        }
      }else{
        let h=boss?62:48;
        for(let s of [-1,1]){
          const stride=Math.sin(k*8)*s*(e.staticGun?0:14);
          rod(s*11,10,18*s+stride,31,14);rod(18*s+stride,31,s*22-stride,61/large,10);cog(18*s+stride,31,8,color)
        }
        path([-39,-29,-28,-h+2,18,-h,39,-31,32,9,14,22,-26,13],shell,ink,3);
        for(let i=0;i<4;i++)line([-28,i*6-15,18,i*6-18],ink,3);
        if(name==='Termitator'){
          circle(0,0,62,ink,58,'#ef884a',4);
          for(let j=0;j<10;j++)local(0,0,()=>{rod(21,0,57,0,12);cog(51,0,9,color)},k*.85+j*.628);
          cog(0,0,27)
        }else{
          circle(1,-h,25,shell,21,ink,3);line([-6,-h,26,-h],ink,11);lamp(16,-h,red,5);
          rod(-13,-23,7,0,17);rod(7,0,54,-2,13);cog(6,0,12,color);lamp(52,-2,color,5)
        }
      }
    },0,e.dir*large,large);
    if(name==='Termitator'){
      const x=KX(229),y=KZ(100);rod(e.x,e.y,x,y,19);
      circle(x,y,23,ink,21,exposed(e)?red:sea,3);
      if(exposed(e))lamp(x,y,'#ff4919',13);else cog(x,y,16,sea)
    }
    if(!exposed(e)){
      circle(e.x,e.y-26,94,'#c583ff24',109,'#ddb2fc',2.5)
    }
    const x=clamp(e.x,83,912),y=clamp(e.y-(boss?137:107),109,265);
    box(x-65,y-17,130,32,'#05131edb');text(name+'  '+e.rank,x,y-4,11,ivory);
    box(x-57,y+6,114,3,'#552533');box(x-57,y+6,114*e.hp/e.max,3,color)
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
    if(d.blind&&g.until>g.time)text(g.message,82,319,22,ivory);
    box(419,81,162,26,ink);text('007  /  '+d.life.toFixed(1)+' s',500,94,14)
  }
  function draw(game){
    g=game;
    const canvas=$('expedition'),w=clamp(Math.round(canvas.clientWidth*(devicePixelRatio||1)),1100,3456);
    if(canvas.width!==w){canvas.width=w;canvas.height=Math.round(w*.5625)}
    let key=g.room.id+'-'+w+'-'+$('forest').naturalWidth;
    if(cacheKey!==key){
      cacheKey=key;cache=document.createElement('canvas');cache.width=w;cache.height=canvas.height;
      ctx=cache.getContext('2d');ctx.scale(w/1000,w/1000);background()
    }
    ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(cache,0,0);ctx.scale(w/1000,w/1000);
    ctx.lineCap='round';ctx.lineJoin='round';
    const p=g.p,r=g.room,s=g.run;
    for(let i=0;i<64;i++){
      const tick=pref.calm?0:g.time,a=(i*157+13*tick)%1000,b=418-(i*79+tick*(4+i%11))%360;
      circle(a,b,.6+i%3*.41,r.zone==='forge'?'#ff923dcc':'#ffeda17e')
    }
    objects();for(let e of g.foes)monster(e);player(p);
    for(let b of g.shots){
      const c=b.owner?(b.kind==='hypno'?'#bd67ff':sea):'#ff5826';
      line([b.x,b.y,b.x-b.vx*.04,b.y-b.vy*.04],c,b.kind==='torpedo'?11:4);glow(b.x,b.y,20,c);circle(b.x,b.y,4,ivory)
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
    if(g.drone)drone(g.drone);
    if(p.jet){
      const x=clamp(p.x,90,910);
      box(x-76,143,152,42,ink);text(T('THRUST','ТЯГА'),x,158,14,ivory);
      box(x-68,172,136*clamp(.5-p.vy/600,0,1),7,p.vy<0?sea:red)
    }
    if(g.has(6)&&p.recharge>0&&!g.drone){
      const x=clamp(p.x,78,922);
      box(x-46,195,92,19,ink);text('Z6  '+(p.guard||p.recharge).toFixed(1),x,205,12,p.guard?sea:red)
    }
    box(0,0,1000,69,grad(0,70,'#06151b','#05121be6'));box(0,68,1000,1,'#9efbee40');
    text('VR   /   '+zoneTitle(r.zone).toUpperCase(),23,20,11,sea,'left');
    text(T(...r.name),22,45,21,ivory,'left',false,344);
    text(('00'+r.id).slice(-3)+'    /    130',448,23,14,ivory);
    text(T('SCREEN','ЭКРАН'),448,46,10,sea);
    text('KYO   '+s.gear.length+' / 12',573,23,12,ivory);text(String(s.score).padStart(6,'0'),573,46,13,red);
    text(MachineNames()[p.form-1]+'   '+p.hp+'%',664,24,14,ivory,'left',false);
    for(let i=0;i<20;i++)box(664+i*8,41,6.5,7,p.hp>5*i?p.hp<27?red:sea:'#233e48');
    box(0,448,1000,115,'#05141d');box(0,448,1000,1,'#72969c88');
    text(g.hint(),500,472,17,ivory,'center',false,944);
    if(['valve','pair','pressure'].includes(r.device))text(g.gauges(),768,426,15,sea);
    if(g.has(41)&&!g.drone){
      box(788,407,202,31,'#07111cef');
      text('Z41   ←  ⇄  →',889,423,16,'#ffc76b')
    }
    if(s.gear.length)text(s.gear.map(k=>'Z'+k).join('  '),24,430,11,sea,'left');
    if(g.pack.length&&!r.unknown)text('× '+(g.pack.length+g.foes.length),956,97,15,red);
  }
  return {draw}
})();
