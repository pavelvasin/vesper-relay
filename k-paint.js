'use strict';
// Cache room architecture independently of moving foliage, water and actors.
const KPaint=(()=>{
  let g,ctx,cache,scene,roomId,revision,cssWidth=0;
  const canvas=$('expedition');
  const invalidateSize=()=>{cssWidth=0};
  window.addEventListener('resize',invalidateSize);
  if(typeof ResizeObserver==='function')new ResizeObserver(invalidateSize).observe(canvas);
  function release(){
    if(!cache)return;
    canvas.width=canvas.height=cache.width=cache.height=1;
    g=ctx=cache=scene=roomId=revision=null;invalidateSize();
  }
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
    for(const [a,b,under,top] of r.ledges){
      Terrain.ledge(ctx,r,m,a,b,under,top);
      if(id===24||id===25){
        Terrain.strip(ctx,7,a,top-2,b,id*1000+a,.38);
        for(let x=a+14;x<b;x+=166)Terrain.flare(ctx,x,top+4,30,sea,.86,5)
      }
    }
    for(const [a,b,y] of r.decks)Terrain.shelf(ctx,m,a,y,b,463,Math.floor(id*174.97));
    box(0,428,1000,28,grad(428,28,'#06141e00','#06141eba'))
  }
  function prop(name,x,y,w,h){Instruments.prop(ctx,name,x,y,w,h)}
  function badge(x,y,title,light=sea,w=66){
    local(x,y,()=>{
      path([7-w/2,-13,w/2-7,-13,w/2,-6,w/2,6,w/2-7,13,7-w/2,13,-w/2,6,-w/2,-6],
        grad(-13,26,'#293c48','#071723','#07111a'),light,1);
      text(title,0,1,14,light,'center',true,w-14)
    })
  }
  function wheel(x,y,on,size,t){
    const color=on?sea:'#ff804c';
    local(x,y,()=>{
      circle(0,0,size*.46,'#091620e8');
      for(let side of [-1,1]){
        rod(0,side*size*.44,0,side*size*.61,27);
        lamp(0,side*size*.57,color,5)
      }
      local(0,0,()=>prop('valve',0,0,size),on?.58:0);
      circle(0,0,size*.097,ink,size*.097,color,1.6);
      if(on)line([-6,0,-2,4,6,-5],color,3);else line([-5,0,5,0],ivory,2.6);
      glow(0,0,19,color,.33+.13*Math.cos(t*4))
    })
  }
  function conveyor(r){
    const q=g.rolls,branch=r.device==='branch',rise=r.id<92?43:66;
    const [left,right,y]=branch?r.decks.find(a=>a[2]===KZ(rise)):[r.id===83?KX(202):0,r.id===85?KX(16):1000,KZ(40)];
    const t=pref.calm?0:g.time*(q.track?.dir||1);
    ctx.save();ctx.beginPath();ctx.rect(left,y-2,right-left,35);ctx.clip();
    Terrain.strip(ctx,4,left,y,right,0,.51);
    for(let x=left+13;x<right+26;x+=38){
      local(x,y+13,()=>{prop('switch',0,0,29,29);cog(0,0,6,sea)},t*3.5)
    }
    for(let x=left-20+(t*104)%38;x<right+12;x+=38)line([x-4,y-1,x+11,y-1],ivory,2);
    ctx.restore();
    if(r.id===83){
      prop('valve',left+8,y+17,64);
      badge(left+104,y-88,'»  »  »',sea,89)
    }else if(r.id===84){
      const x=KX(150),lit=q.compress!=null&&q.frame<q.compress+32;
      for(const i of [-1,1]){
        rod(x+i*63,54,x+i*63,125,27);prop('valve',x+i*63,111,58)
      }
      prop('pad',x,146,221,97);
      const c=lit?'#ff8d54':sea;
      glow(x,182,68,c,lit?.84:.37);
      if(lit){
        const scan=(q.frame-q.compress)/32;
        for(let i=0;i<5;i++)circle(x,192+(y-194)*((scan*2+i/5)%1),66,null,9,c,1.15);
        Terrain.flare(ctx,x,y,109,c,.89,8)
      }
    }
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
          prop('switch',0,0,28);
          if(!b.stopped)lamp(0,0,c,3)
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
    if(g.crossfire){
      const off=g.crossfire.every(b=>b.stopped),hue=off?sea:'#ffb05b';
      local(KX(304),KZ(54),()=>{
        for(let s of [-1,1]){
          rod(15,14*s,59,14*s,8,'#495563');
          line([17,14*s,46,14*s],hue,1.6)
        }
        path([-18,-25,16,-25,28,-13,28,15,14,26,-17,26,-27,17,-27,-16],
          grad(-26,52,'#cfb695','#403844','#1c2e3e','#8a786d'),ink,2);
        prop('switch',0,0,62);
        circle(0,0,19,ink,19,hue,1.5);circle(0,0,14,grad(-16,31,hue,'#2b4550','#051822'),14,ink);
        glow(0,0,32,hue,off?.45:.66+.22*Math.sin(5*t));
        if(off)line([-7,1,-2,6,8,-6],ivory,3);
        else{
          ctx.beginPath();ctx.arc(0,1,7,-1,Math.PI+1);ctx.strokeStyle=ivory;ctx.lineWidth=2.6;ctx.stroke();
          line([0,-10,0,0],ivory,2.5)
        }
      })
    }
    if(g.targets.length){
      const tank=g.p.form===3&&!g.p.morph;
      for(const o of g.targets)if(o.hp>0){
        const locked=tank&&g.tankAim(o);
        Instruments.brood(ctx,o,t,locked);
        if(tank){
          const x=o.x+g.p.dir*KX(4),y=KGround(r,x)+3;
          line([x-15,y-5,x-10,y,x+10,y,x+15,y-5],ink,5);
          line([x-15,y-5,x-10,y,x+10,y,x+15,y-5],locked?sea:'#ffbe57',2);
          if(locked){
            ctx.save();ctx.setLineDash([3,5]);ctx.lineDashOffset=pref.calm?0:t*24;
            line([o.x,o.y+48,o.x,g.p.y-107],'#8bfff3cf',1.8);ctx.restore()
          }
        }
      }
    }
    if(g.jupiter){
      const {x,y}=g.jupiter,floor=KGround(r,x);
      Instruments.floating(ctx,8,x,y-16,t,48,'Z8',floor-y<42?floor:null)
    }
    if(r.platform){
      const y=g.platformY??KZ(21);
      Terrain.strip(ctx,4,g.platformX-43,y,g.platformX+43,313-g.platformX,.45);
      for(const i of [-23,23])glow(g.platformX+i,y+12,16,sea)
    }
    if(r.id===54&&!g.p.jet){
      const x=KX(166),y=KZ(31)+5*Math.sin(t*2);
      Terrain.haze(ctx,x,y+41,68,11,sea,.45);
      prop('boots',x,y-5,99);
      for(const d of [-31,11])Terrain.flare(ctx,x+d,y+29,14,sea,.85,23);
      badge(x,y-67,'↑',sea,36)
    }
    if(r.id===63)text(!g.p.jet&&g.has(41)?'←':'→',926,354,36,sea);
    if(r.id===44){
      const x=KX(158),floor=KZ(3),lair=KX(216),z=KZ(38);
      const open=g.rolls.breached;
      Terrain.haze(ctx,lair,z,82,73,'#25072e',.87);
      for(let i=0;i<5;i++){
        const a=t*.62+i*1.2566;
        Terrain.flare(ctx,lair+39*Math.sin(a),z+36*Math.cos(a),16,open?'#9556be':'#ff7030',.64,10)
      }
      local(lair,z,()=>{
        ArcadeArt.paint('node',0,0,89,.5,ctx);
        Terrain.haze(ctx,0,0,47,47,open?'#180a25':'#ff6935',open?.94:.58)
      });
      if(!open){
        local(x,floor,()=>{
          Terrain.haze(ctx,0,-78,58,98,'#240a2c',.85);
          ArcadeArt.gate('bug',2,165,ctx);
          Terrain.flare(ctx,0,-65,43,'#f79a19',.54+.27*Math.sin(6*t),13)
        });
        badge(x,floor-108,'X44',ivory,72)
      }
    }
    if(r.id===32){
      const x=KX(272),y=KZ(66),live=!g.rolls.airlockHits;
      const n=Math.floor(g.age/.06);
      const fire=n<47?47-n:(47-n%25)%25;
      Terrain.haze(ctx,x,y,78,56,ink,.86);
      prop('gate',x+38,y,123,88);
      if(live){
        local(x+16,y,()=>prop('bot',0,0,62,82),-Math.PI*.5);
        prop('valve',x,y,66);
        const col=fire<7?red:'#ffbc61';
        Terrain.flare(ctx,x-3,y,fire<7?79:37,col,.91,10);
        lamp(x,y,col,7);
        if(g.p.x<x-110)badge(x,y-60,'X44',ivory)
      }else{
        prop('switch',x,y,55);lamp(x,y,sea,4)
      }
    }
    for(const press of g.presses){
      const {x,y}=press,base=KZ(20),hot=press.phase==='drop'||Math.abs(g.p.x-x)<132;
      const hue=hot?'#ff512c':'#ffbd61';
      Terrain.haze(ctx,x,base+8,68,12,ink,.96);
      for(const side of [-1,1]){
        const u=x+side*28;
        rod(u,48,u,y-9,11,'#818d93');
        rod(u,31,u,Math.max(48,y-70),17,'#3c505e');
        if(hot)line([u,y,u,base],'#ff421c84',1.2);
        Terrain.flare(ctx,u,base+3,22,hue,.67,3)
      }
      prop('gate',x,y-33,105,71);
      prop('pad',x,84,143,57);
      lamp(x,y-31,hue,5);
      Terrain.flare(ctx,x,y-3,54,hue,hot?.91:.43,9);
      if(hot)Terrain.haze(ctx,x,base,60,24,hue,.25+.13*Math.sin(t*17))
    }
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
      const u=r.drop?g.dropX:x,floor=r.id===25?KZ(96):KGround(r,u);
      if(r.suspended)rod(x,110,x,212,4);
      Instruments.floating(ctx,loot,u,r.suspended?236:floor-48,t,62,'Z'+loot,r.suspended?null:floor)
    }
    if(r.id>=83&&r.id<=85||r.device==='branch')conveyor(r);
    if(g.pyramidPad()){
      const cx=KX(240),floor=KGround(r,cx),q=g.rolls;
      const armed=!g.foes.length&&!g.pack.length,live=q.transport!=null;
      const c=armed?sea:'#d87644';
      prop('pad',cx,floor+7,156,64);
      for(const dx of [-38,0,38])lamp(cx+dx,floor-5,c,live?6:3);
      Terrain.flare(ctx,cx,floor-10,68,c,armed?.83:.27,5);
      if(armed){
        const h=live?194:65;
        Terrain.haze(ctx,cx,floor-h*.5,64,h*.65,c,live?.55:.23);
        for(let j=0;j<4;j++){
          const u=pref.calm?.14+j*.2:(t*(live?1.2:.4)+j*.25)%1;
          ctx.save();ctx.globalAlpha=(1-u)*.8;
          circle(cx,floor-14-h*u,48-u*10,'#8dffff14',6,c,1.5);
          ctx.restore()
        }
        if(!live)badge(cx,floor-87,['II','III','IV','V'][(r.id-113)/3]+'  →',c,74)
      }
    }
    if(!d)return;
    if(d==='bulkhead'){
      const locks=g.run.bulkhead;
      for(let x of [KX(260),KX(296)])rod(x,105,x,410,14,'#4c6071');
      for(let j=0;j<locks;j++){
        const y=131+j*91;
        prop('gate',KX(279),y+44,124,91);
        lamp(KX(279),y+45,red,6)
      }
      lamp(KX(279),112,locks?red:sea);return
    }
    if(d==='bubble'){
      if(g.bubble)Instruments.bubble(ctx,g.bubble,t);
      return
    }
    if(d==='arod'&&g.rolls.award!=null){
      const t0=clamp((g.rolls.frame-g.rolls.award+38)/55,0,1);
      const cx=746,cy=225,light='#ffcd79';
      for(let i=-2;i<=2;i++)rod(cx+48*i,48,cx+54*i,412,16,'#392938');
      Terrain.flare(ctx,cx,cy,221,light,.58*t0,19);
      prop('core',cx,cy,210,203);
      for(let i=0;i<13;i++){
        const a=i*Math.PI*2/13-Math.PI/2;
        const u=cx+Math.cos(a)*133,v=cy+Math.sin(a)*133;
        lamp(u,v,light,6);
        if(t0>i/15)Terrain.flare(ctx,u,v,22,light,.91,5)
      }
      badge(cx,cy+78,t0>=.69?'AROD-8':'AROD-7',ivory,110);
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
        circle(0,0,93,'#151327',93,'#674049',3);
        ctx.save();ctx.beginPath();ctx.arc(0,0,92,0,2*Math.PI);ctx.clip();
        prop('core',0,0,200,194);
        const dx=clamp((g.p.x-x)*.013,-8,8);
        Terrain.flare(ctx,dx,-2,43,c,.64+beat*.27,34);
        Terrain.flare(ctx,dx,-2,37,ivory,.96,3);
        ctx.restore();
        box(-42,157,84,26,ink);text('AROD-7',0,170,16,c)
      });
      const key=m.order[m.index],code={cable:'G',fork:'F',hypno:'H',scout:'V',shield:'S',cannon:'SPACE',
        torpedo:'R',radar:'T',bite:'SPACE',flame:'SHIFT + ↑',axe:'SPACE',jupiter:'J',jump:'↑'}[key];
      const f=['cannon','torpedo','radar'].includes(key)?3:['hypno','scout','shield','bite','flame'].includes(key)?2:1;
      const ready=!m.pause&&m.remain>0;
      box(306,101,268,94,'#06151ff0');box(306,101,4,94,c);
      text(String(m.index).padStart(2,'0')+' / 13     '+(g.has(99)?'Z99  ×4':'×1'),440,124,15,c);
      text(g.drone?'007   /   V':m.pick!=null&&g.p.guard?'1  /  3':ready?f+'   /   '+code:'···',440,163,25,ivory);
      return
    }
    const c=g.done(d)?sea:red;
    if(d==='seal'||d==='pressure'||d==='blind'&&!g.drone){
      const X=d==='seal'?KX(283):x,down=!g.done(d),width=d==='pressure'?KX(40):98;
      const lower=d==='seal',y=lower?KZ(90)+6:down?75:d==='pressure'?-52:-223;
      for(let side of [-1,1])rod(X+side*width*.49,lower?y:67,X+side*width*.49,403,11);
      for(let i=0;i<(lower?(down?2:0):4);i++){
        prop('gate',X,y+41+i*82,width+7,89);
        lamp(X,y+41+i*82,c,4)
      }
      if(lower){if(down)badge(X,y+82,'X44',ivory)}
      else if(d!=='blind')badge(X,down?158:97,'AIR',down?ivory:sea)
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
      if(d==='cache'&&r.id===74){
        const drop=g.rolls.z7,open=active||!!drop||g.done('z7Released');
        const sx=KX(16),sy=KZ(143),cx=KX(95),base=KZ(14);
        const pulse=pref.calm?0:Math.sin(t*4);
        local(cx,96,()=>prop('pad',0,0,127,60),Math.PI);
        lamp(cx,119,open?sea:red,6);
        prop('switch',sx,sy,68,62);lamp(sx,sy,open?sea:red,6);
        if(!open){
          glow(sx,sy,42,red,.24+.12*pulse);
          if(!g.drone)badge(sx,sy-42,'007',ivory,58);
          const lined=g.p.form===2&&g.touches(cx,base,KX(12),11);
          const tint=lined?sea:red;
          circle(cx,base-1,49,tint+'24',7,tint,1.3);
          Terrain.flare(ctx,cx,base-3,52,tint,.5,1);
          if(!g.drone)badge(cx,175,'2 + V',lined?sea:ivory,78)
        }
        if(drop){
          const h=Math.min(drop.y-21,base-22);
          glow(cx,h,48,sea,.38+.08*pulse);
          Instruments.icon(ctx,7,cx,h,48);
          if(!g.drone)badge(cx,h-45,'Z7',sea,56)
        }
      }
      if(d==='cache'&&r.id===107){
        const [l,b]=r.launch;
        local(x,98,()=>prop('pad',0,0,122,59),Math.PI);
        lamp(x,121,active?sea:red,6);
        if(!active){
          const inside=g.p.x>=KX(l)&&g.p.x<=KX(b);
          box(KX(l),KZ(14)-5,KX(b-l),6,inside?sea:red);
          line([x-16,380,x,389,x+16,380],sea,3);
          if(!g.drone?.pod&&!g.helmet&&!g.podX&&!g.rolls.cap){
            lamp(KX(16),KZ(143),red,10);text('007',KX(16),98,12,ivory)
          }
          if(!g.drone&&!g.helmet&&!g.podX&&!g.rolls.cap)badge(x,153,'2 + V',inside?sea:ivory,78)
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
      const e=g.rolls.poly;
      if(e?.hp){
        const f=g.rolls.frame,phase=(g.age/.06-f),strike=e.swing==null?0:Math.sin(Math.PI*clamp((f-e.swing+phase)/5,0,1));
        const cx=e.x-KX(e.vx)*(1-phase)+strike*e.dir*14;
        local(cx,e.y-54,()=>{
          Terrain.haze(ctx,0,56,47,6,ink,.68);
          local(0,pref.calm?0:3*Math.sin(t*9),()=>{
            prop('bot',0,0,83);
            Terrain.flare(ctx,12,-26,18,strike?red:sea,.84,7);
            if(strike)Terrain.flare(ctx,41,-2,29,red,strike,6)
          },strike*e.dir*.16,e.dir,1);
          badge(0,-80,'POLYGLOT  05',strike?red:ivory,134)
        })
      }
      return
    }
    if(d==='alog'){
      const floor=KGround(r,x),active=g.p.form===1&&Math.abs(g.p.x-x)<108&&!g.p.air&&!g.drone;
      const high=floor<330,width=high?130:clamp((floor-257)*2,158,252);
      if(r.id===127){
        for(const col of [96,224]){
          const pad=KX(col),live=col===96?g.rolls.portal:g.rolls.transport!=null;
          const tint=col===96?'#fbb363':sea;
          prop('pad',pad,floor+7,150,64);
          for(const offset of [-37,0,37])lamp(pad+offset,floor-5,tint,live?6:3);
          Terrain.flare(ctx,pad,floor-11,70,tint,live?.95:.38,5);
          if(live)Terrain.haze(ctx,pad,floor-76,72,116,tint,.48);
          if(col===224&&!live)badge(pad,floor-49,'I  →',tint,62)
        }
      }
      Instruments.station(ctx,x,high?73:100,floor,width,t,active,t-(g.chargedAt??-10));
      return
    }
    else if(d==='valve'){
      rod(x,68,x,395,30);let active=g.run.pressure&(1<<r.bit);
      wheel(x,258,active,112,t)
    }else if(d==='pair'){
      for(let j=0;j<2;j++){
        const X=r.pair[j],active=g.run.pressure&(1<<j),hue=active?sea:red;
        rod(X,72,X,398,32);rod(X,210,j?1000:0,210,28);cog(X,210,25,hue);
        wheel(X,290,active,110,t);
        badge(X,158,'M'+(j+1),hue,58)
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
    }else if(d==='branch'){
      const stations=r.id===87?[[176,1],[300,3]]:r.id===88?[[156,2]]:[[r.id===101?160:128,0]];
      for(const [col,level] of stations){
        const cx=KX(col),y=KGround(r,cx),pulse=g.rolls.track?.pulse;
        const lit=pulse!=null&&Math.abs(g.p.x-cx)<KX(20);
        const w=col===300?126:184;
        prop('lift',cx,y-107,w,214);
        prop('pad',cx,y-6,w*.74,38);
        Terrain.haze(ctx,cx,y-96,w*.26,104,sea,lit?.52:.17);
        if(lit)for(let j=0;j<4;j++){
          const u=pref.calm?.2+j*.18:(t*.81+j*.25)%1;
          Terrain.flare(ctx,cx,y-30-u*139,w*.24,sea,1-u,6)
        }
        badge(cx,y-234,level?'↑  '+level:'↓',sea,78)
      }
      return
    }else if(['lift','hatch','return'].includes(d)){
      const floor=KGround(r,x),lift=d==='lift',locked=d==='hatch'&&!g.done('latch');
      const h=Math.min(lift?286:244,floor-105),w=h*1.11,top=floor-h+8;
      Terrain.haze(ctx,x,floor,w*.6,16,ink,.94);
      prop('lift',x,top+h*.5,w,h);
      const hue=locked?red:sea;
      Terrain.haze(ctx,x,top+h*.68,w*.25,h*.38,hue,.22);
      for(const side of [-1,1]){
        Terrain.flare(ctx,x+side*w*.253,top+h*.322,12,hue,.62,24);
        Terrain.flare(ctx,x+side*w*.251,top+h*.526,12,hue,.67,26)
      }
      if(locked)prop('gate',x,top+h*.46,w*.418,h*.58);
      const near=Math.abs(g.p.x-x)<114;
      const arrows=(r.up||lift?'↑ ':'')+(r.down||lift?'↓':'');
      if(d==='hatch'){
        const aligned=Math.abs(g.p.x-KX(159))<=KX(16);
        const cy=KZ(119);
        prop('valve',KX(159),cy,54);
        lamp(KX(159),cy,locked?aligned?'#ffe287':red:sea,6);
        badge(x,top-16,locked?'3  ·  ⇧ ↑':'1  ·  G',hue,106)
      }else badge(x,top-15,(near?'E  ·  ':'')+(lift?String(g.run.floor).padStart(2,'0')+'  '+arrows:arrows),hue,lift?128:86);
      if(lift){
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
      return
    }else if(d==='piano'){
      // The lid and keys sit high enough to see over a docked Cyborg.
      const lit=g.done('piano')?sea:'#efad55';
      for(const s of [-1,1])rod(x+s*142,68,x+s*142,141,15);
      prop('gate',x,191,394,182);
      box(x-166,129,332,120,'#151522');
      for(let j=0;j<7;j++){
        const X=x-161+j*46;
        box(X,134,43,111,grad(134,111,'#5a616f','#c7c1b0','#fffbda','#995536'));
        box(X+2,137,39,100,grad(137,100,'#746f6d','#c3c6b8','#fffced'));
        text(j+1,X+22,216,17,ink);
        if(![0,3].includes(j))box(X-11,133,18,61,grad(133,61,'#040a11','#242c38','#090c18','#59473b'));
        lamp(X+21,260,lit,3)
      }
    }else if(d==='coil'){
      const sx=KX(36),sy=KZ(143),y=KGround(r,x);
      const contact=g.drone?.contact,lit=contact!=null||g.p.y<=KZ(100);
      const color=lit?sea:red;
      prop('switch',sx,sy,68,62);lamp(sx,sy,color,6);
      glow(sx,sy,42,color,pref.calm?.24:.24+.12*Math.sin(t*4));
      if(!lit)badge(sx,sy-42,'007',ivory,58);
      prop('pad',x,y-11,144,52);
      Terrain.haze(ctx,x,y-32,57,25,sea,.37);
      for(let j=0;j<4;j++){
        const u=pref.calm?.2+j*.19:(t*.52+j*.25)%1;
        ctx.save();ctx.globalAlpha=(1-u)*.86;circle(x,y-27-u*97,44-u*7,'#8dffff19',7,sea,1.7);ctx.restore()
      }
      if(!g.drone&&!lit)badge(x,y-182,'2 + V',g.onCoil()?sea:ivory,78);
      return
    }else{
      const names={kafka:'KAFKA',wx:'WX01',master:'MASTER',archive:'C--',exam:'POL4',control:'POL4',h4:'H4',isaak:'ISAAK',arod:'AROD-8'};
      const Y=KGround(r,x),h=Math.min(242,Y-132),w=h*.94;
      Terrain.haze(ctx,x,Y,w*.58,16,ink,.89);
      local(x,Y-h*.5,()=>{
        prop('console',0,0,w,h);
        const color=(d==='isaak'?g.rolls.isaak||g.done(r.id):g.done(d))?sea:'#ffbe69';
        Terrain.flare(ctx,0,-h*.435,26,sea,.7,6);
        local(0,-h*.215,()=>{
          box(-w*.281,-h*.125,w*.562,h*.25,grad(-h*.12,h*.24,'#08232d','#021017','#0b303a'));
          Terrain.haze(ctx,0,0,w*.32,h*.14,color,.19);
          for(let j=-22;j<=22;j+=3)box(-w*.275,j,w*.55,1,'#96fff90e');
          text(names[d]||'//',0,-1,20,color,'center',true,w*.49);
          for(let k=-3;k<=3;k++)box(10*k-3,16,7,2,k<=1+Math.sin(t*3)*2?color:'#275058')
        });
        for(let s of [-1,1])Terrain.flare(ctx,s*w*.154,h*.3,15,sea,.78,5)
      });
      if(d==='isaak'&&g.rolls.isaak){
        const n=g.rolls.signal||0;
        for(let i=0;i<5;i++)lamp(x+(i-2)*19,Y-h-16,i<n?sea:'#28545a',4)
      }else if(Math.abs(g.p.x-x)<108)badge(x,Y-h-14,'E  ·  '+names[d],ivory,130);
      return
    }
    if((r.pair?r.pair.some(v=>Math.abs(v-g.p.x)<84):Math.abs(g.p.x-x)<108)&&!g.drone){
      badge(x,d==='piano'?91:114,'E',sea,38)
    }
  }
  function player(p,mirror=false){
    // Collisions use whole steps. Interpolate feet, shadow and gait with
    // the same distance so the planted foot stays fixed on the ground.
    if(p.step&&(!p.air||p.arc?.at!=null||p.swing?.rail)){
      const {at,dx,dy,length}=p.step,f=clamp(1-(g.time-at)/length,0,1);
      if(f>0)p={...p,x:p.x-f*dx,y:p.y-f*dy,
        odometer:(p.odometer||0)-(p.step.ride?0:f*Math.abs(dx)),stride:p.step.ride?0:1}
    }
    const a=p.attack>0?(mirror?p.action:g.lastAction):'';
    if(p.hook>0){
      const x=g.room.x,y=109+Math.pow(1-p.hook/.43,2)*118;
      rod(p.x+24*p.dir,p.y-156,x,y,4,'#8197ab');cog(x,y,12,sea)
    }
    if(p.swing?.rail){
      const a=p.swing,n=g.age/FRAME-a.at;
      const y=KZ(a.rail),u=clamp(n/a.slack,0,1),x=a.anchor;
      if(n<a.rise+6){
        const tip=p.y-145+(y-p.y+145)*u;
        rod(p.x+24*p.dir,p.y-145,x,tip,4,'#90adbc');cog(x,tip,9,sea)
      }
    }else if(p.swing){
      const x=(p.swing.from+p.swing.to)/2;
      rod(p.x+24*p.dir,p.y-156,x,109,3,'#8197ab');cog(x,111,9,sea)
    }
    const q=g.rolls,tiny=!mirror&&(q.mini||q.compress!=null);
    const floor=KGround(g.room,p.x),radius=tiny?29:p.form===1?61:97;
    if(floor<500){
      const strength=clamp(1-(floor-p.y)*.004,0,1);
      Terrain.flare(ctx,p.x,floor+2,radius*1.28,'#010913',strength*.88,12);
      Terrain.flare(ctx,p.x,floor,radius,'#02091a',strength,6)
    }
    ctx.save();ctx.translate(p.x,p.y);
    const compact=g.room.ledges.some(([l,b,y])=>p.x>=l-28&&p.x<=b+28&&p.y-y<188);
    const mini=tiny?(q.mini?1:clamp((q.frame-q.compress+1)/7,0,1)):0;
    const scale=(compact?[0,.73,.74,.78][p.form]:.92)*(1-.69*mini);
    if(tiny){
      glow(0,-26,52,sea,.25);
      circle(0,-25,27,'#48d9ff0d',33,'#77ffe4aa',1.1);
      if(q.mini)for(let i=0;i<5;i++)lamp((i-2)*9,-68,i*64<366-q.frame?sea:'#37505a',2.2)
    }
    ctx.scale(p.dir*scale,scale);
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
    if(name==='Zlorus'){
      const {p,rolls:q,time:t}=g,water=KZ(14);
      const left=g.room.id===20?KX(120):0,right=g.room.id===21?KX(175):1000;
      let x=e.x+KX(e.dir===1?7:-12);
      if(q.riding){
        const s=p.step;
        x=p.x-(s?.ride?s.dx*clamp(1-(t-s.at)/s.length,0,1):0)
      }
      ctx.save();ctx.beginPath();ctx.rect(left,0,right-left,water+3);ctx.clip();
      if(!e.buried||e.windup){
        const floor=(q.riding?KZ(29):KZ(28)+Math.sin(3*t)*3)+(e.buried?25:0)+149;
        Armor.foe(ctx,{...e,x,buried:false},floor,t)
      }
      for(let i=0;i<4;i++){
        const v=(t*1.22+i*.25)%1;
        ctx.globalAlpha=.74*(1-v);
        circle(x-40*e.dir*v,water,37+76*v,null,1+v*6,'#f6d9ac',1.1);
        Terrain.flare(ctx,x-61*e.dir,water,38,'#ffcc80',.54,4)
      }
      ctx.restore();
      if(!q.riding&&!e.buried&&g.room.id===20&&e.dir<0){
        Terrain.flare(ctx,x,KZ(29),36,sea,.87,5)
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
          prop('pad',x,KZ(8)+7,144,60);
          Terrain.flare(ctx,x,KZ(8)-7,60,c,.64,4);
          if(e.boot!=null){
            const h=196*Math.min(1,charge*2.4);
            for(let i=-1;i<=1;i+=2)rod(x+i*83,KZ(8),x+i*83,KZ(8)-h,7,c);
            const y=KZ(8)-h*(.5+.49*Math.cos(phase*.17));
            line([x-83,y,x+83,y],c,3);glow(x,y,85,c,.48)
          }
        }
        if(e.boot==null)badge(250,205,T('CYBORG','КИБОРГ'),sea,105);
        else text(Math.min(100,Math.floor(charge*100))+'%',500,253,18,sea);
        if(phase<92)return
      }
      player({...e,y:g.p.y,oldForm:g.p.oldForm,morph:g.p.morph,walk:g.p.walk,stride:g.p.stride,odometer:g.p.odometer,move:-g.p.move},true)
    }else{
      const gallery=name==='Carryl'&&g.room.id===43;
      Armor.foe(ctx,e,gallery?KZ(84):KGround(g.room,clamp(e.x,0,999)),g.time)
    }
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
    if(d.sweep&&(g.rolls.launch==null||g.rolls.frame<g.rolls.launch))return;
    const hidden=d.blind&&d.x>KX(63)&&d.x<KX(265);
    if((d.cache||d.coil)&&d.returning&&d.dock==null){
      const [x,y]=d.target,dir=g.p.dir;
      const lined=Math.abs(d.y-y)<=4.5;
      const tint=lined?sea:ivory;
      circle(x,y,18,ink+'aa',12,tint,1.5);
      glow(x,y,32,sea,.35);
      local(x,y,()=>{
        line([-6,-5,1,0,-6,5],tint,2);line([1,-5,8,0,1,5],tint,2)
      },0,dir,1)
    }else if(d.task&&!d.cache&&!d.coil){
      lamp(...d.target,d.returning?sea:red,7);
      if(!d.blind)badge(clamp(d.target[0],45,955),d.target[1]-(g.crossfire?51:26),d.returning?'↙  007':'007',ivory,74)
    }
    if(!hidden||g.has(64)){
      if(hidden){circle(d.x,d.y,12,'#61ffe948',9,sea,1);glow(d.x,d.y,14,sea)}
      else{
        local(d.x,d.y,()=>{
          const t=pref.calm?0:g.time,wing=Math.sin(t*31);
          for(const s of [-1,1])local(0,0,()=>{
            path([5,0,13,-7,24,-6,17,-1,7,2],grad(-7,10,'#ffecc5','#ab693b','#233445'),ink,1);
            line([12,-4,19,-5],ivory,1);
            glow(17,2,6,sea,.88)
          },s*wing*.22,s,1);
          prop('switch',0,0,24,22);
          circle(0,-.3,6,ink,5,sea,1);lamp(0,0,sea,3);
          Terrain.flare(ctx,0,-1,18,sea,.66,2)
        })
      }
    }
    if(d.cache||d.coil)return;
    if(d.blind&&g.until>g.time)text(g.message,82,319,22,ivory);
    box(419,81,162,26,ink);text('007  /  '+d.life.toFixed(1)+' s',500,94,14)
  }
  function draw(game){
    g=game;
    if(!cssWidth)cssWidth=canvas.clientWidth;
    const w=clamp(Math.round(cssWidth*(devicePixelRatio||1)),1100,3456);
    if(canvas.width!==w){canvas.width=w;canvas.height=Math.round(w*.5625)}
    if(!cache||cache.width!==w||roomId!==g.room.id||revision!==Terrain.revision){
      roomId=g.room.id;revision=Terrain.revision;scene=Terrain.make(g.room);
      if([20,21].includes(g.room.id)){
        const first=g.room.id===20;
        scene.pools=[{x:first?KX(120):0,y:KZ(14),w:KX(first?200:175),h:55,deep:true}]
      }
      cache??=document.createElement('canvas');
      if(cache.width!==w){cache.width=w;cache.height=canvas.height}
      ctx=cache.getContext('2d');ctx.clearRect(0,0,w,canvas.height);
      ctx.save();ctx.scale(w/1000,w/1000);background();ctx.restore()
    }
    ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(cache,0,0);ctx.scale(w/1000,w/1000);
    ctx.lineCap='round';ctx.lineJoin='round';
    const p=g.p,r=g.room,s=g.run;
    Terrain.behind(ctx,scene,p,g.time);
    objects();
    const targets=g.foes.map(monster).filter(Boolean);
    if(!g.rolls.retired)player(p);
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
    if(g.helmet||g.drone?.pod||g.podX||g.rolls.cap){
      const x=g.rolls.cap?.x??(g.podX||p.x+p.dir*52),y=g.rolls.cap?.y??(g.podX?KZ(29):p.y-132);
      local(x,y,()=>{
        prop('pad',0,0,74,46);
        lamp(0,0,red,4)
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
    if(g.has(41)&&!g.drone&&!p.jet){
      box(788,407,202,31,'#07111cef');
      text('Z41   ←  ⇄  →',889,423,16,'#ffc76b')
    }
    Instruments.collection(ctx,g);
    if(g.targets.length)text('× '+g.targets.filter(t=>t.hp>0).length,956,97,15,red);
    else if(g.pack.length&&!r.unknown)text('× '+(g.pack.length+g.foes.length),956,97,15,red);
  }
  return {draw,release}
})();
