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
    if(r.ceiling){
      for(let i=0;i<17;i++){
        const x=i*60,y=r.ceiling-22-28*rand()-Math.max(0,Math.abs(x-470)-170)*.37;
        path([x-10,65,x+74,65,x+67,y-19,x+31,y+12,x-5,y-2],grad(80,215,'#050b18','#1e1841','#633b80','#37adad'),ink,3);
        line([x+5,y-6,x+32,y+8,x+60,y-14],sea,1.4)
      }
    }
    for(const [a,b,y] of r.ledges){
      for(const x of [a+10,b-14]){box(x-8,y,16,KFLOOR-y,'#06141aaa');box(x-7,y,2,KFLOOR-y,'#406672')}
      beam(a,y,b-a,20,'#91b6ae')
    }
    box(0,398,1000,60,grad(398,58,forge?'#ff672b':'#357b83',ink));
    let start=0;
    for(let [x,y] of [...r.holes,[1000,1000]]){
      const len=x-start;
      if(swamp||cave){
        box(start,399,len,66,grad(399,66,cave?'#714276':'#466759','#172f31','#080f19'));
        for(let i=0;i<len;i+=12){
          const a=start+i;
          path([a,403,a+12,396-rand()*3,a+24,405,a+16,435,a+1,427],cave?'#33153d':'#203c3a','#07191d',1)
        }
        line([start,400,x,400],color,2);
        for(let j=0;j<len/3;j++){
          const X=start+rand()*len;
          line([X,402,X+rand()*15-6,402-rand()*10],cave?'#9858ab':'#68945e',1.3)
        }
      }else{
        beam(start,399,len,33,color);box(start,431,len,22,'#091421');
        for(let j=start+16;j<x-18;j+=82)box(j,435,37,3,color)
      }
      start=y
    }
    for(const [a,b,y] of r.steps||[]){
      rod((a+b)/2,y,(a+b)/2,432,41);beam(a,y,b-a,27,color)
    }
    box(0,416,1000,43,grad(416,43,'#06141e00','#06141eed'));
    for(let i=0;i<3600;i++)box(rand()*1000,rand()*450,rand()*2,1,'#ecece510')
  }
  function objects(){
    let r=g.room,d=r.device,x=r.x,t=g.time;
    for(const [a,b] of r.holes){
      for(let i=0;i<9;i++){
        const w=(b-a)*(i%3+1)*.15;
        box(a+(b-a-w)*(.5+.48*Math.sin(i+t)),408+3*i,w,1.25,'#91fbfb9b')
      }
    }
    if(r.platform){beam(g.platformX-96,377,192,22,sea);for(let i of [-68,68])glow(g.platformX+i,402,29,sea)}
    for(let [i,h] of r.risks.entries()){
      let [type,u]=h,q=g.hazard(h),on=q<.43,warn=q>.75,c=on?'#ff5321':warn?'#ffaf44':sea;
      if(type==='press'){
        let Y=on?380:132+Math.pow((q-.715)/.285,6)*244;
        rod(u,46,u,Y-30,58);beam(u-69,Y-41,138,49,c);
        for(let j=-51;j<63;j+=22)line([u+j,Y+4,u+j+9,Y-10],c,7)
      }else if(type==='fire'){
        beam(u-39,397,78,14,c);
        if(on)for(let j=0;j<19;j++){
          const h=45+Math.sin(t*18+j)*42+j*2;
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
    const c=g.done(d)?sea:red;
    if(d==='seal'||d==='pressure'||d==='blind'||d==='pipe'){
      let X=d==='blind'||d==='pipe'?761:x;
      const down=!g.done(d);
      for(let i=0;i<9;i++)beam(X-45,73+33*i-(down?0:d==='pressure'?118:272),90,31,c);
      lamp(X,down?232:97,c,8);if(d!=='pipe'&&d!=='blind')text(d==='seal'?'X44':'AIR',X,174,16,ivory)
    }
    if(['pipe','blind','stomach','cache'].includes(d)){
      const reverse=d==='stomach',active=r.droneId?g.has(loot):g.done(d);
      if(!g.drone&&!active){
        const f=reverse?870:160;
        box(f-62,133,124,35,ink);text('007  /  2 + V',f,151,14,sea);
        for(let j=0;j<3;j++)line([f-14,176+j*12,f,183+j*12,f+14,176+j*12],sea,2)
      }
      if(d==='cache'){
        cog(x,266,32,active?sea:red);lamp(x,266,active?sea:red,11);
        text(active?'✓':'007',x,216,17,ivory)
      }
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
          const floor=g.done('trap')?4:g.patrol();
          for(let n=0;n<=4;n++){
            const c=n===floor?red:sea;
            if(n===floor)box(723+38*n,200,32,29,red);
            text(n,739+38*n,215,18,n===floor?ink:c)
          }
          if(!g.done('trap'))box(724,239,184*(1-g.run.playTime%8/8),4,red)
        }
      }
    }else if(d==='piano'){
      for(let j=0;j<7;j++){
        box(339+j*46,196,43,115,ivory);text(j+1,361+j*46,285,16,ink);
        if(![2,6].includes(j))box(374+j*46,195,18,52,ink)
      }
    }else if(d==='coil'||d==='boots'){
      for(const sx of d==='coil'?[x,905]:[x])for(let j=0;j<4;j++)circle(sx,385-j*6,38,ink,6,sea,2)
    }else{
      local(x,286,()=>{
        path([-54,110,-35,29,-61,17,-57,-52,43,-52,64,-29,64,24,34,39,54,110],grad(-62,180,'#a8bbbe','#456171','#101c2b'),ink,4);
        box(-49,-40,101,58,ink);
        let names={kafka:'KAFKA',wx:'WX01',undo:'UNDO',archive:'C--',exam:'POL4',control:'POL4',h4:'H4',isaak:'ISAAK',arod:'AROD-7',throne:'AROD-8',blind:'007',pipe:'007',cache:'007',words:'C--'};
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
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.dir,1);
    if(p.inv>0&&p.hp<100&&Math.sin(g.time*32)<0&&!pref.calm)ctx.globalAlpha=.63;
    Armor.paint(ctx,{...p,action:a,angle:a==='cannon'?p.angle:0,mirror,axe:g.has(1),
      progress:a?1-p.attack/p.animLength:0},g.time);
    ctx.restore()
  }
  function monster(e){
    const name=e.type,k=e.clock,boss=e.rank>=200,large=boss?1.29:e.rank<20?.72:1;
    const color=e.freeze>0?'#55daff':e.flash>0?'#fffafa':e.rank>200?'#e54c6e':'#f26135';
    if(name==='Double'){
      player({...e,y:399,walk:k*6,move:Math.abs(e.x+g.p.x-1000)>8},true)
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
          if(k%3.4>=1.6)lamp(0,0,'#ff3a15',17);else cog(0,0,27)
        }else{
          circle(1,-h,25,shell,21,ink,3);line([-6,-h,26,-h],ink,11);lamp(16,-h,red,5);
          rod(-13,-23,7,0,17);rod(7,0,54,-2,13);cog(6,0,12,color);lamp(52,-2,color,5)
        }
      }
    },0,e.dir*large,large);
    if((name==='Sauron7'&&k%3.5<2)||(name==='AK48'&&k%3.9<2.3)||(name==='Robodroop'&&k%3<1.15)
      ||(name==='Gosby'&&Math.sin(k*2)<-.22)||(name==='Double'&&e.form===g.p.form)){
      circle(e.x,e.y-26,94,'#c583ff24',109,'#ddb2fc',2.5)
    }
    const x=clamp(e.x,83,912),y=clamp(e.y-(boss?137:107),109,265);
    box(x-65,y-17,130,32,'#05131edb');text(name+'  '+e.rank,x,y-4,11,ivory);
    box(x-57,y+6,114,3,'#552533');box(x-57,y+6,114*e.hp/e.max,3,color)
  }
  function drone(d){
    if(d.task){
      for(let [x,y] of d.walls){
        for(let [a,b] of [[73,y-43],[y+43,400]])if(b>a)rod(x,a,x,b,25,'#778f90')
      }
      lamp(...d.target,red,13);
      text('007  /  SPACE',d.target[0],d.target[1]-31,11,ivory)
    }
    const hidden=d.blind&&d.x>309&&d.x<775;
    if(!hidden){
      circle(d.x,d.y,9,ink,6,sea,2);glow(d.x,d.y,19,sea);
      for(let s of [-1,1])line([d.x,d.y,d.x+14*s,d.y+Math.sin(g.time*28)*11],ivory,2)
    }else{
      box(279,90,518,282,ink);beam(269,74,538,29,red);beam(269,354,538,29,red);
      text('007   /   '+(g.until>g.time?g.message:'◌  ◌  ◌'),538,208,21,sea);
      text(T('HIGH ↑    LOW ↓','ВЫСОКИЙ ↑    НИЗКИЙ ↓'),538,248,14,ivory)
    }
    text(d.life.toFixed(1)+' s',500,96,15)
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
    if(g.drone)drone(g.drone);
    if(p.charging){
      const x=clamp(p.x,90,910);
      box(x-76,143,152,42,ink);text('KYO   '+Math.round(p.power*100)+'%',x,158,14,ivory);
      box(x-68,172,136*p.power,7,p.power>.95?sea:red)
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
    if(s.gear.length)text(s.gear.map(k=>'Z'+k).join('  '),24,430,11,sea,'left');
    if(g.pack.length&&!r.unknown)text('× '+(g.pack.length+g.foes.length),956,97,15,red);
  }
  return {draw}
})();
