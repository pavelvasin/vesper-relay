'use strict';
const canvas=$('scene'), ctx=canvas.getContext('2d',{alpha:true}),PI=Math.PI,TAU=PI*2;
let c=ctx,dpr=1,unit=1,sceneCache=new Map(),cacheLevel=-1;
function resize(){
  dpr=Math.min(devicePixelRatio||1,3,Math.sqrt(11500000/(innerWidth*innerHeight)));
  canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);
  W=clamp(innerWidth/innerHeight*H,850,1980);
  unit=Math.min(canvas.width/W,canvas.height/H);
  sceneCache.clear();
}
window.addEventListener('resize',resize);resize();
function poly(col,...points){
  c.fillStyle=col;c.beginPath();c.moveTo(...points.slice(0,2));
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fill();
}
function line(col,w,...a){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(a[0],a[1]);
  for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.stroke();
}
function box(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function disc(col,x,y,r,ry=r){c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);c.fill()}
function ring(col,x,y,r,w=2,a=0,b=TAU){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,a,b);c.stroke()}
function glow(x,y,r,color,a=.7){
  const grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,color+'00');
  c.save();c.globalAlpha*=a;c.globalCompositeOperation='lighter';box(grad,x-r,y-r,r*2,r*2);c.restore();
}
function tint(y,h,...colors){
  let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
}
function label(str,x,y,size=14,col='#eefffa'){
  c.font='700 '+size+'px Menlo, monospace';c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y);
}
function rng(s){let a=s|0;return ()=>((a=(Math.imul(a,1664525)+1013904223)>>>0)/4294967296)}
const dark='#0a1920',iron='#344957',mid='#83949a',ivory='#e9e4cc',light='#ffffeb',orange='#fc6126',cyan='#62fff3',red='#ff4545';
function joint(x,y,r){
  disc(dark,x,y,r+1.5);disc(tint(y-r,r*2,'#dfeede','#6e8593','#142738','#90a8a8'),x,y,r);
  ring(iron,x,y,r*.8,1);disc(dark,x,y,r*.59);ring(orange,x,y,r*.41,.92,.18,4.9);disc('#acccc6',x,y,r*.21);
  line('#effdf9',.7,x-r*.5,y-r*.65,x,y-r*.83,x+r*.42,y-r*.67);
}
function armor(x,y,a,len,w,back=false){
  c.save();c.translate(x,y);c.rotate(a);
  box(dark,-w*.44,0,w*.88,len);box(mid,-2,0,4,len);
  poly(dark,-w*.62,-4,w*.49,-5,w*.58,len*.5,w*.28,len-2,-w*.43,len-4,-w*.61,len*.57);
  poly(back?iron:tint(-4,len,'#839baa','#fff5df','#a9c0c4','#537388'),-w*.49,-4,w*.4,-3,w*.5,len*.49,w*.17,len-6,-w*.25,len-7,-w*.48,len*.38);
  poly(back?'#1a303a':'#89969b',-w*.48,-2,w*.18,1,-w*.04,len*.5,w*.2,len-6,-w*.24,len-7,-w*.48,len*.4);
  line(back?mid:light,1.6,-w*.46,-3,w*.41,-3,w*.45,4);
  line(orange,2,w*.4,4,w*.45,9);line(dark,1,-w*.35,4,-w*.04,6);
  line('#e8fffb',.7,-w*.27,2,-w*.16,len*.45);line(iron,1,w*.39,len*.43,w*.08,len*.56,w*.11,len*.7);
  for(let i=0;i<3;i++)line(dark,.7,-w*.31+i*2,len*.55,-w*.31+i*2,len*.72);
  joint(0,len,4.3);c.restore();
}
function actor(p){
  let motion=clamp(abs(p.vx)/290,0,1),phase=Math.sin(p.walk)*motion;
  c.save();c.translate(p.x,p.y);c.scale(p.dir,1);
  if(p.grounded)Terrain.flare(c,0,2,64,'#00141b',.92,9);
  if(p.dash)for(let i=0;i<11;i++)box(colors[p.form]+'a0',-45-i*8,-9-i*6,52+i*4,2);
  if(p.hp<maxHP()&&p.inv>0&&p.inv<1&&Math.sin(t*28)>.1&&!pref.calm)c.globalAlpha=.54;
  c.scale(.56,.56);
  Armor.paint(c,{form:[1,3,2][p.form],walk:p.walk,stride:p.stride,travel:(p.odometer||0)/.56,move:motion>.06,air:!p.grounded,angle:p.angle||0,axe:true,
    morph:p.transform,action:p.attack?['axe','cannon','flame'][p.form]:'',
    progress:1-p.attack/[.26,.18,.16][p.form]},t);
  if(world.drone)ring(cyan,0,-40,62,2);
  c.restore();
}
function enemy(u){
  if(isGuardian(u)){drawGuardian(u);return}
  const x=u.x,y=center(u),a=u.anim;
  c.save();c.translate(x,y);
  const hot=u.fire<.48&&u.kind!=='crawler';
  const shell=u.flash>0?'#fffbd5':'#9f4743',trim=u.flash?'#ffffff':'#ed8055';
  if(u.kind!=='boss'){
    const [type,s]=({fly:['Buzzy',.69],crawler:['Carryl',.48],guard:['Grouch',.57],tower:['Blacky',.72]})[u.kind];
    c.save();c.scale(s,s);
    Armor.foe(c,{...u,x:0,y:u.kind==='fly'?0:-4,odometer:(u.odometer||0)/s,clock:a,type,rank:40},(u.y-y)/s,a);
    c.restore();c.scale(u.dir,1)
  }else{
    c.scale(u.dir,1);
    for(let i=0;i<3;i++){
      c.save();c.rotate(t*(i%2?-.4:.48)+i*2.3);
      ring(dark,0,0,99+i*14,11,0,4.8);ring(trim,0,0,102+i*14,2,0,4.75);
      for(let j=0;j<8;j++){c.rotate(.55);box('#f05d40',96+i*14,-3,6,7)}c.restore();
    }
    for(let i=0;i<8;i++){
      c.save();c.rotate(i*PI/4+Math.sin(t)*.25);
      let k=7*Math.sin(i*30+t*2);c.translate(0,k);
      poly(dark,-35,-45,-39,-90,-19,-117,0,-154,14,-89,37,-72,30,-35);
      poly(shell,-31,-50,-35,-87,-7,-126,6,-83,28,-71,20,-50);
      poly('#63313d',-31,-50,-35,-87,-6,-124,-11,-71);
      line(trim,3,-34,-87,-5,-129,-1,-99);box('#ff7a49',-24,-82,4,22);
      c.restore();
    }
    disc('#190f1c',0,0,77);ring('#a64245',0,0,66,6);
    for(let i=0;i<9;i++)ring('#ff7739',0,0,57,3,i*.7+t,i*.7+t+.55);
    disc('#ec3928',0,0,43);disc('#36162a',0,0,33);
    glow(0,0,98,red);disc('#ffeac4',0,0,26,hot?19:10);disc('#24172c',0,0,7,13);glow(0,0,38,'#ff5e18');
  }
  if(hot){glow(26,0,46,'#ff541b');ring('#ffdc88',0,0,38+u.fire*36,2.6)}
  if(u.hp<u.max&&u.kind!=='boss'){
    c.scale(u.dir,1);Instruments.rail(c,-29,-58,60,6,clamp(u.hp/u.max,0,1),u.max,'#ff7840',u.flash/.09)
  }
  c.restore();
}

// Cache the static, faceted cliff geometry at the current backing resolution.
let arcadeScene;
function platform(start,y,len,level){
  const rock=y===ground,step=740,scale=clamp(unit,1,2);
  const material=rock?[2,0,6][level]:[7,7,6][level];
  for(let x=start;x<start+len;x+=step){
    const width=Math.min(step,start+len-x);
    if(x+width<world.cam-8||x>world.cam+W+8)continue;
    const id=[start,y,x,width].join('-');
    if(!sceneCache.has(id)){
      const tile=document.createElement('canvas');
      tile.width=Math.ceil(width*scale);tile.height=Math.ceil((rock?283:142)*scale);
      const surface=tile.getContext('2d');
      surface.scale(tile.width/width,scale);surface.translate(-x,109-y);
      const rand=rng(x*3371+level);
      if(rock){
        Terrain.shelf(surface,material,x,y,x+width,H+8,103+level*137);
        if(level!==2)for(let j=x+58;j<x+width-53;j+=92+rand()*119){
          const h=26+rand()**2*56;
          Terrain.plant(surface,level===0?4:3,j,y+6,h*1.32,h,rand()>.5);
          Terrain.plant(surface,rand()>.5?6:5,j-28,y+5,h*.74,h*.74);
          if(rand()<.56)Terrain.plant(surface,7,j+18,y+16,h*1.3,h*.49,true)
        }
      }else{
        Terrain.strip(surface,material,x,y,x+width,24,.53);
        for(const edge of [start+8,start+len-8])Terrain.flare(surface,edge,y+3,18,level===2?'#ff8c35':'#75ffe2',.94,6)
      }
      if(sceneCache.size>12)sceneCache.delete(sceneCache.keys().next().value);
      sceneCache.set(id,tile)
    }
    const tile=sceneCache.get(id);
    c.drawImage(tile,x-.17,y-109,width+.34,tile.height/scale)
  }
}
function atmosphere(g){
  const img=$(g.map.art),level=g.run.level;
  let scale=Math.max((W+200)/img.naturalWidth,720/img.naturalHeight);
  if(img.naturalWidth)c.drawImage(img,-(img.naturalWidth*scale-W)*g.cam/(g.map.end-W),Math.min(0,(720-img.naturalHeight*scale)*.46),img.naturalWidth*scale,img.naturalHeight*scale);
  box(tint(20,700,'#05111c4f','#081a2300','#05162766'),0,0,W,H);
  const f=pref.calm?0:t;
  const mist=['#63dbd3','#55e2c4','#f6784d'][level];
  if(level===2){
    for(const [i,px] of [4900,6280,7820,9210,10660].entries()){
      const x=(px-g.cam-W*.5)*.8+W*.5;
      if(x< -460||x>W+460)continue;
      Terrain.prop(c,3,x,579,876,406,.94);
      glow(x,179,88,'#ff5c21',.7);disc('#161831',x,178,26);ring('#ffab55',x,178,26,2);
      label(['I','II','III','IV','V'][i],x,178,20,'#ffdec3')
    }
  }else{
    for(let i=0;i<8;i++){
      const x=i*1150+163-g.cam*.68;
      if(x< -450||x>W+450)continue;
      if(level===1||i%2===0)Terrain.prop(c,level,x,599,801,302+58*(i%3),.64,i%2===0);
      if(level===1)Terrain.plant(c,i%3,x+269,-42,362,264+i*16,i%2>0,.92,.025*Math.sin(i+f))
    }
  }
  box(tint(430,290,mist+'00',mist+'71',dark),0,430,W,290);
  c.save();c.scale(W/1000,1.26);
  Terrain.air(c,arcadeScene,f,g.cam*.38);c.restore()
}
function checkpoint(x,on,portal=false){
  if(!portal){
    Instruments.station(c,x,ground-268,ground,203,t,on,Infinity,true);return
  }
  c.save();c.translate(x,ground);
  const col=portal?'#ffbd63':on?cyan:'#effaf4';
  if(portal){
    for(let j=0;j<4;j++)ring(col+'ba',0,-90,63+11*j,3,t*.85+2*j,t*.85+2*j+4);
    glow(0,-94,110,col,.6);box(col,-3,-178,6,177);
  }
  poly(dark,-39,0,-22,-22,-19,-127,-8,-154,15,-133,20,-19,38,0);
  poly(iron,-17,-36,-14,-126,-6,-145,11,-130,10,-23);
  box(dark,-10,-128,20,95);box(col,-4,-112,8,67);glow(0,-84,40,col);
  disc(dark,0,-125,22);ring(col,0,-125,17,2);
  line(col,3,-8,-125,8,-125);if(!portal)line(col,3,0,-133,0,-117);else line(col,3,1,-132,8,-125,1,-118);
  box(dark,-34,-188,68,24);label(portal?T('EXIT','ВЫХОД'):'ALOG',0,-175,15,col);c.restore();
}
function gateDraw(a){
  const x=a.x,f=a.type,col={ice:'#70ecff',metal:'#ffba56',bug:'#78fadc',code:'#ffe6a2'}[f];
  c.save();c.translate(x,ground);
  for(let d of [-1,1]){
    poly(dark,0,0,34*d,0,d*23,-43,15*d,-53,0,-55);
    box(iron,9*d,-39,6*d,35);
  }
  if(!a.open){
    box('#07191fdc',-14,-340,28,289);
    if(f==='ice')for(let j=0;j<6;j++){
      let v=(j-2)*10,h=-125-(j*73%194);
      poly(j%2?'#5099ab':'#8cddff',v,-7,v-7,h+38,v+5,h,v+13,h+93,v+7,-6);
      line('#ddffff',2,v-6,h+56,v+4,h,v+10,h+52);
    }else for(let y=-320;y<-60;y+=31){
      poly('#324550',-19,y,14,y,20,y+12,20,y+27,-14,y+27,-19,y+22);
      line(col,3,-17,y+3,0,y+18,17,y+3);
    }
    for(let d of [-1,1]){box(col,d*20,-340,2,282);box(dark,d*18,-365,6,24)}
    if(f==='bug'){
      ring(dark,78,-390,31,9);ring(col,78,-390,30,4);glow(78,-390,48,col);
      disc(light,78,-390,7);
    }
    if(f==='code'){
      if(a.music){box(dark,-120,-459,240,32);label(T('I  /  SOUND','I  /  ЗВУК'),0,-442,16,'#ffda8d')}
      const w=a.seq.length*50+14;box(dark,-w/2,-420,w,60);
      a.seq.forEach((v,j)=>{
        const sx=-w/2+32+j*50,flash=a.note===j;
        const hidden=a.music&&a.playback!==undefined&&a.playback!==-1&&!flash;
        const question=a.music&&!flash&&(a.playback===undefined||pref.diff>0&&a.playback===-1);
        const lit=flash||j===a.step&&!hidden;
        box(j<a.step?'#187769':lit?ivory:'#293844',sx-20,-413,40,45);
        label(j<a.step?'✓':question?'?':hidden?'·':v+1,sx,-389,25,lit?dark:light);
        if(flash)glow(sx,-390,62,colors[v],.5);
      });
    }
    disc(dark,0,-115,31);ring(col,0,-115,26,2);label(({bug:'007',code:'?',metal:'2',ice:'3'})[f],0,-114,22,col);
    glow(0,-115,57,col,.22);
  }else box(cyan,-22,-12,44,4);
  c.restore();
}
function drawWorld(){
  const g=world;
  const level=g.run.level;
  if(cacheLevel!==level||arcadeScene.revision!==Terrain.revision){
    sceneCache.clear();cacheLevel=level;
    arcadeScene=Terrain.make(Atlas[[21,1,118][level]]);
    arcadeScene.revision=Terrain.revision;
    arcadeScene.pools=level===2?[]:g.map.gaps.map(([x,b])=>({x,y:ground+79,w:b-x,h:86,deep:true}))
  }
  ctx.setTransform(1,0,0,1,0,0);box('#041218',0,0,canvas.width,canvas.height);
  ctx.setTransform(unit,0,0,unit,(canvas.width-W*unit)/2,(canvas.height-H*unit)/2);
  c.save();c.beginPath();c.rect(0,0,W,H);c.clip();
  c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  atmosphere(g);c.translate(-g.cam,0);
  for(let [x,h,l] of g.terrain)if(x+l>g.cam-60&&x<g.cam+W+60)platform(x,h,l,g.run.level);
  for(let x of g.map.checkpoints)if(abs(x-g.cam-W/2)<W/2+100)checkpoint(x,x<=g.run.cp);
  if(g.run.level<2&&g.cam+W>g.map.end-280)checkpoint(g.map.end-79,true,true);
  for(let a of g.gates)if(abs(a.x-g.cam-W/2)<W/2+200)gateDraw(a);
  g.map.cores.forEach(([x,y],i)=>{
    if(g.run.cores.includes(g.run.level*2+i))return;
    Instruments.floating(c,[1,2,3,5,6,8][g.run.level*2+i],x,y,t,51,'KYO')
  });
  for(let l of g.loot){
    c.save();c.translate(l.x,l.y);glow(0,0,39,'#4bffb7');
    poly('#b9ffe9',-8,-14,8,-14,14,-8,14,8,8,14,-8,14,-14,8,-14,-8);
    poly('#123743',-7,-12,7,-12,12,-7,12,7,7,12,-7,12,-12,7,-12,-7);
    box('#2adb94',-9,-2,18,6);box('#2adb94',-3,-8,6,18);
    box('#bcffcd',-8,-3,16,4);box('#bcffcd',-2,-9,4,16);c.restore()
  }
  for(let u of g.units)if(abs(u.x-g.cam-W/2)<W/2+160)enemy(u);
  if(g.boss?.beam>0&&!g.won){
    const live=g.boss.beam<.26;
    box(live?'#ff4935aa':'#ff543333',9700,ground-66,1530,65);
    for(let y=ground-60;y<ground;y+=12)line(live?'#fff2be':'#ff5933',live?5:1,9700,y,11300,y);
  }
  if(!g.dead)actor(g.p);
  Terrain.water(c,arcadeScene,pref.calm?0:t,canvas);
  for(const {x,w,y} of arcadeScene.pools){
    if(x+w<g.cam-72||x>g.cam+W+72)continue;
    for(const dir of [-1,1]){
      const edge=dir>0?x:x+w;
      Terrain.plant(c,7,edge-dir*19,y+36,102,63,dir<0);
      Terrain.plant(c,7,edge-dir*27,ground+14,71,39,dir>0);
      Terrain.plant(c,5,edge-dir*43,ground+4,48,46,dir<0)
    }
  }
  if(g.drone){
    let {x,y}=g.drone;
    c.save();c.setLineDash([6,7]);line('#88fff8af',2,x,y,g.p.x,g.p.y-38);c.restore();
    disc(dark,x,y,16,10);disc(cyan,x+8,y,6);line(ivory,4,x-11,y-3,x-23,y-13-Math.sin(t*48)*6,x+2,y-12,x+17,y-18);glow(x,y,26,cyan);
  }
  for(const b of g.shots){
    let col=b.own?'#ffcd6b':'#ff3828';glow(b.x,b.y,26,col);line(col,b.own?7:5,b.x,b.y,b.x-b.vx*.035,b.y-b.vy*.035);disc(b.own?light:'#ff491c',b.x,b.y,b.own?5:11);disc('#fff7d6',b.x,b.y,4);
  }
  for(const s of g.sparks)line(s.c,s.r*s.life*2,s.x,s.y,s.x-s.vx*.038,s.y-s.vy*.038);
  for(const v of g.waves){c.globalAlpha=clamp(v.life*3,0,1);ring(v.c,v.x,v.y,(.35-v.life)*3*v.r,v.life*12);c.globalAlpha=1}
  c.translate(g.cam,0);box(tint(560,160,'#02121c00','#02121cbf'),0,560,W,160);
  if(!pref.calm&&g.p.inv>.82&&g.p.hp<maxHP())box('#ff49231e',0,0,W,H);
  c.restore();
}
function dust(){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  if(pref.calm)return;
  c.setTransform(dpr,0,0,dpr,0,0);const rand=rng(81922);
  for(let j=0;j<86;j++){
    let x=(rand()*innerWidth+t*rand()*31)%innerWidth,y=innerHeight-(rand()*innerHeight+t*(5+rand()*19))%innerHeight;
    let r=rand()*1.6+.4;disc(j%4?'#ffbe7ca6':'#fff0ab9a',x,y,r,r*.67);if(j%6===0)glow(x,y,8,'#ff7020',.45);
  }
}

function drawGuardian(u){
  const x=u.x,y=center(u),air=u.kind==='moth',k=u.anim;
  if(u.kind==='echo'){
    c.save();c.translate(x,u.y);c.scale(u.dir*1.34,1.34);
    const mirror={...world.p,walk:k*6,form:u.form??0,dir:1,angle:0,attack:u.fire>1.38?.12:0,dash:0};
    glow(0,-51,93,'#f51f42',.67);
    c.save();c.scale(.56,.56);
    Armor.paint(c,{form:[1,3,2][mirror.form],walk:k*6,stride:u.stride,travel:(u.odometer||0)/(.56*1.34),mirror:true,axe:true,
      action:mirror.attack?['axe','cannon','flame'][mirror.form]:'',progress:.46},k);c.restore();
    for(let j=0;j<16;j++)box('#ff214964',-54,-103+j*7,109,2);
    poly(red,-12,-135,12,-135,0,-120);glow(0,-130,31,red);c.restore();return;
  }
  if(u.kind==='ghost'){
    c.save();c.translate(x,y);if(u.brace>0)c.globalAlpha=.38;
    glow(0,0,148,'#9966fc',.72);
    for(let i=-4;i<=4;i++){
      const v=i*13,b=Math.cos(k*3.6+i)*26;
      poly(i%2?'#4f3c82':'#866acc',v-12,-7,v+16,-18,v+14,58,v+b,123-abs(i)*9,v-12,55);
      line('#bfaafa',1.5,v-11,24,v-12,55,v+b,123-abs(i)*9);
    }
    poly('#1b1232',-86,-10,-47,-72,0,-115,46,-78,86,0,33,38,0,61,-47,40);
    poly('#a186e0',-78,-11,-41,-71,0,-104,32,-65,70,-19,0,-42);
    poly('#775193',-79,-11,-41,-71,0,-104,-18,-42);
    for(const d of [-1,1]){
      line('#af9de4',6,d*13,24,d*33,1,d*45,-10);
      line('#ffc6ff',5,d*5,-7,d*32,-17);
    }
    glow(0,-13,43,'#e857fa');c.restore();return;
  }
  if(u.kind==='swarm'){
    c.save();c.translate(x,y);
    for(let i=0;i<10;i++){
      const a=t*2.3+i*TAU/10;
      c.save();c.translate(Math.cos(a)*100,Math.sin(a)*50);c.rotate(a);
      poly('#18152a',-22,0,6,-21,15,-11,29,0,15,12,3,20);
      poly('#efa843',-13,0,7,-16,18,-4,6,7);disc('#fffbc4',10,2,4);c.restore();
    }
    disc(dark,0,0,53);ring('#f99233',0,0,44,4);
    for(let j=0;j<6;j++)ring('#f7cb64',0,0,35,7,j*PI/3-k,j*PI/3-k+.7);
    disc('#ffe5ac',0,0,u.flash?36:19);glow(0,0,57,'#ff4223',.9);
    if(u.brace>0)ring(cyan,0,0,112,3);c.restore();return;
  }
  const col=u.flash?'#fff8e3':air?'#47c9c3':'#d14d2b',edge=air?'#c6ffdb':'#ffab69';
  if(u.fire<.63&&u.cycle%2===0&&Number.isFinite(u.target)){
    c.save();c.setLineDash([10,9]);line('#ff4030',4,x,y,u.target,ground-60);c.restore();
    ring('#ff451f',u.target,ground-60,34+u.fire*48,3);
    ring('#ffdeb0',u.target,ground-60,29,2);
  }
  c.save();c.translate(x,y);
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    if(air){
      c.save();c.rotate(Math.sin(k*8)*.16);
      poly(dark,8,-20,93,-112,166,-127,140,-33,92,3,136,31,109,108,77,112,18,35);
      poly(col,17,-3,98,-106,156,-117,128,-34,72,0,116,34,93,92,32,26);
      poly('#125462',32,-5,148,-107,120,-45,80,-32,61,-5,103,35,87,72,43,17);
      poly(dark,17,0,109,-74,76,-13,113,9,67,8,88,54);
      line(edge,3,23,-26,97,-105,152,-116);
      disc('#081d32',103,-62,20);ring('#dfffd4',103,-62,13,3);disc(red,103,-62,7);
      line(orange,5,44,23,91,83,107,43);
      for(let j=0;j<10;j++)disc(edge,136-j*4,-77+j*6,2.4);
      c.restore();
      line(dark,5,13,-46,31,-81,55,-90);disc(orange,56,-90,6);
    }else{
      for(let j=0;j<3;j++){
        const ax=39+j*21,ay=-26+j*16,offs=Math.sin(k*6+j*4)*10;
        line(dark,19,20,6,ax+24,ay,ax+45+offs,58,ax+60,68);
        line(col,11,23,-3,ax+25,ay,ax+41+offs,37);
        line(edge,2,ax+30,ay,ax+45+offs,36);joint(ax+26,ay,10);
      }
      c.translate(58,-5);c.rotate(Math.sin(k*3.4)*.29);
      poly(dark,0,-17,38,-51,98,-48,57,-27,48,-3,98,-13,79,18,35,28,1,19);
      poly(col,5,-16,40,-46,74,-43,46,-32,33,3,84,-6,70,14,36,20);
      line(edge,3,10,-16,41,-45,68,-44);joint(18,-3,13);
    }
    c.restore();
  }
  poly(dark,-78,-21,-41,-66,0,-77,42,-66,78,-21,55,36,0,55,-55,36);
  poly(col,-70,-24,-38,-60,1,-70,40,-59,70,-21,12,-10,0,7,-14,-10);
  poly('#10283799',-35,-38,0,-68,34,-38,0,-14);
  line(edge,3,-62,-27,-34,-60,0,-68,39,-57,63,-29);
  for(let i=0;i<3;i++)line(col,6,-39+i*5,13+i*9,0,27+i*9,39-i*5,13+i*9);
  disc(dark,0,-6,30);ring(edge,0,-6,21,2);disc(red,0,-6,16);disc('#ffeeb9',0,-6,8);
  glow(0,-6,52,red,.8);
  if(u.brace>0)ring('#7efffe',0,0,111,4);
  c.restore();
}
