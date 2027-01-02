'use strict';
const canvas=$('scene'), ctx=canvas.getContext('2d',{alpha:true}),PI=Math.PI,TAU=PI*2;
let c=ctx,dpr=1,unit=1,sceneCache=new Map(),cacheLevel=-1;
let arcadeScene, dustAt=-Infinity;
function resize(){
  const play=state==='play';
  const dormant=state==='kronox'||(!play&&pref.calm);
  dpr=Math.min(devicePixelRatio||1,3,Math.sqrt(11500000/(innerWidth*innerHeight)));
  const w=dormant?1:Math.round(innerWidth*dpr),h=dormant?1:Math.round(innerHeight*dpr);
  W=clamp(innerWidth/innerHeight*H,850,1980);
  const scale=clamp(unit,1,2);
  unit=Math.min(w/W,h/H);
  if(!play||scale!==clamp(unit,1,2))sceneCache.clear();
  if(!play){arcadeScene=null;cacheLevel=-1;dustAt=-Infinity}
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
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
  if(p.dash){
    for(let i=0;i<7;i++)lens(-42-i*6,-12-i*9,63+21*Math.sin(i*4),4,colors[p.form],.51);
    Terrain.haze(c,-69,-41,90,38,colors[p.form],.33)
  }
  if(p.hp<maxHP()&&p.inv>0&&p.inv<1&&Math.sin(t*28)>.1&&!pref.calm)c.globalAlpha=.54;
  c.scale(.56,.56);
  Armor.paint(c,{form:[1,3,2][p.form],walk:p.walk,stride:p.stride,travel:(p.odometer||0)/.56,move:motion>.06,air:!p.grounded,angle:p.angle||0,axe:true,
    morph:p.transform,action:p.attack?['axe','cannon','flame'][p.form]:'',
    progress:1-p.attack/[.26,.18,.16][p.form]},t);
  if(world.drone)ring(cyan,0,-40,62,2);
  c.restore();
}
// Atlas coordinates exclude the outer bleed. The pivots are in local rig space.
const ArcadeArt=(()=>{
  const seals=new Image(),titans=new Image(),decks=new Image();
  const shared=()=>Promise.all([GameArt.load('sluices',seals),GameArt.load('titans',titans)]);
  const platforms=()=>GameArt.load('breakers',decks);
  const gates={ice:[8,338],metal:[397,689],bug:[730,1065],code:[1110,1428]};
  const atlas={
    crab:[0,10,421,361],moth:[419,12,850,373],ghost:[854,0,1254,413],
    swarm:[0,365,396,799],boss:[394,365,885,822],scout:[894,428,1248,750],
    door:[0,800,420,1194],chest:[430,858,826,1135],node:[830,800,1241,1188]
  };
  function gate(type,y,h,surface=c){
    if(!seals.naturalWidth)return;
    const [a,b]=gates[type],w=h*(b-a)/1078;
    surface.drawImage(seals,a,3,b-a,1075,-w/2,y-h,w,h)
  }
  function paint(name,x,y,w,anchor=.5,surface=c){
    if(!titans.naturalWidth)return;
    const [l,u,r,b]=atlas[name],h=w*(b-u)/(r-l);
    surface.drawImage(titans,l,u,r-l,b-u,x-w*.5,y-h*anchor,w,h)
  }
  // Align every deck’s walkable surface to the same line as its collision plane.
  function deck(x,y,w,level){
    if(!decks.naturalWidth)return;
    const [u,v,s]=[[82,289,135],[427,657,456],[758,940,780]][level];
    const k=w/880;
    c.drawImage(decks,26,u,890,v-u,x-5*k,y-(s-u)*k,890*k,(v-u)*k);
    for(const side of [-1,1]){
      const a=level===0?.34:level===1?.36:.3;
      lens(x+w*(.5+side*a),y+w*.039,12,4,level===2?'#ff8026':'#91ffe6',.6)
    }
  }
  const banks=new Map();
  function rim(x,y,side,level){
    if(!decks.naturalWidth)return;
    const [u,v,s]=[[9,328,99],[343,687,417],[694,1017,728]][level];
    if(!banks.has(level)){
      const el=document.createElement('canvas');el.width=535;el.height=v-u;
      const a=el.getContext('2d');
      a.drawImage(decks,975,u,535,v-u,0,0,535,v-u);
      a.globalCompositeOperation='destination-in';
      const fade=(x,y)=>{
        const f=a.createLinearGradient(0,0,x,y);
        f.addColorStop(0,'transparent');f.addColorStop(1,'white');
        a.fillStyle=f;a.fillRect(0,0,535,v-u)
      };
      fade(185,0);a.translate(0,v-u);a.scale(1,-1);fade(0,97);
      banks.set(level,el)
    }
    c.save();c.translate(x,y);c.scale(side*.345,.345);
    c.drawImage(banks.get(level),-516,u-s);c.restore()
  }
  return {get shared(){return shared()},get platforms(){return platforms()},
    get ready(){return Promise.all([shared(),platforms()]).then(groups=>groups.flat())},
    gate,paint,deck,rim}
})();
function corona(x,y,r,color,alpha=1){
  c.save();c.translate(x,y);c.globalAlpha*=alpha;
  Terrain.flare(c,0,0,r,color,.56,r*.36);
  for(let i=0;i<3;i++){
    c.rotate(PI*2/3);
    ring(color,0,0,r*.66,1.8,t*1.3,t*1.3+1.33);
    ring(light,0,0,r*.71,.8,t*1.3,t*1.3+.25)
  }
  c.restore()
}
function lens(x,y,w,h,col,alpha=1){
  Terrain.flare(c,x,y,w,col,alpha,h);
  Terrain.flare(c,x,y,w*.7,'#fffae5',alpha*.9,h*.24)
}
function coreEnemy(u){
  const pulse=1-clamp(u.fire/.68,0,1);
  glow(0,0,162,'#ff240b',.36+pulse*.48);
  // The central lens stays fixed while the eight-bladed rotor spins around it.
  c.save();c.rotate((pref.calm?0:u.anim)*(.48+(1-u.hp/u.max)*.31));
  ArcadeArt.paint('boss',0,16,284);c.restore();
  lens(0,0,66+pulse*113,17+28*pulse,'#ff3011',.82);
  if(pulse>0)corona(0,0,95-36*pulse,'#ffb634',pulse);
  if(u.flash)glow(0,0,129,'#ffce8b',.85)
}
function enemy(u){
  if(isGuardian(u)){drawGuardian(u);return}
  const x=u.x,y=center(u),a=u.anim;
  c.save();c.translate(x,y);
  const hot=u.fire<.48&&u.kind!=='crawler';
  if(u.kind==='boss')coreEnemy(u);
  else {
    const [type,s]=({fly:['Buzzy',.77],crawler:['Carryl',.58],guard:['Grouch',.62],tower:['Blacky',.72]})[u.kind];
    c.save();c.scale(s,s);
    Armor.foe(c,{...u,x:0,y:u.kind==='fly'?0:-4,odometer:(u.odometer||0)/s,clock:a,type,rank:40},(u.y-y)/s,a);
    c.restore();
    if(guarding(u)){
      c.save();c.scale(u.dir,1);
      ring('#68eefc49',0,-1,55,8,-1.11,1.08);ring('#c7ffff',0,-1,56,1.4,-1.11,1.08);
      lens(56,-3,11,35,'#5de7ff',.76);c.restore()
    }
    if(hot){lens(35*u.dir,-2,37,19,'#ff451b');corona(35*u.dir,-2,24+u.fire*38,'#ffb476',.78)}
    if(u.hp<u.max)Instruments.rail(c,-29,u.kind==='fly'?-52:-74,60,6,clamp(u.hp/u.max,0,1),u.max,'#ff7840',u.flash/.09)
  }
  c.restore()
}

// Cache the static, faceted cliff geometry at the current backing resolution.
function platform(start,y,len,level){
  const rock=y===ground,step=740,scale=clamp(unit,1,2);
  if(!rock){ArcadeArt.deck(start,y,len,level);return}
  const material=[2,0,6][level];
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
      Terrain.shelf(surface,material,x,y,x+width,H+8,103+level*137);
      if(level!==2)for(let j=x+58;j<x+width-53;j+=92+rand()*119){
        const h=26+rand()**2*56;
        Terrain.plant(surface,level===0?4:3,j,y+6,h*1.32,h,rand()>.5);
        Terrain.plant(surface,rand()>.5?6:5,j-28,y+5,h*.74,h*.74);
        if(rand()<.56)Terrain.plant(surface,7,j+18,y+16,h*1.3,h*.49,true)
      }
      if(sceneCache.size>12)sceneCache.delete(sceneCache.keys().next().value);
      sceneCache.set(id,tile)
    }
    const tile=sceneCache.get(id);
    const first=x===start,last=x+width===start+len;
    if(first||last){
      c.save();
      const l=x-.5,r=x+width+.5,tip=y+171;
      c.beginPath();c.moveTo(l,y-109);c.lineTo(r,y-109);c.lineTo(r,y+1);
      if(last){
        c.lineTo(r-16,y+9);c.lineTo(r-29,y+38);c.lineTo(r-48,y+56);c.lineTo(r-45,y+82);c.lineTo(r-58,tip)
      }else c.lineTo(r,tip);
      if(first){
        c.lineTo(l+60,tip);c.lineTo(l+45,y+60);c.lineTo(l+28,y+35);c.lineTo(l+16,y+10)
      }else c.lineTo(l,tip);
      c.lineTo(l,y+1);c.closePath();c.clip()
    }
    c.drawImage(tile,x-.17,y-109,width+.34,tile.height/scale);
    if(first||last)c.restore();
    if(first)ArcadeArt.rim(x,y,-1,level);
    if(last)ArcadeArt.rim(x+width,y,1,level)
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
      glow(x,179,88,'#ff5c21',.64);Instruments.prop(c,'valve',x,178,67);
      disc('#140e1fef',x,178,18);label(['I','II','III','IV','V'][i],x,179,17,'#ffe5c3')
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
  const y=ground-91;
  Terrain.haze(c,x,ground,121,16,dark,.97);
  glow(x,y,120,'#ff8429',.58);
  ArcadeArt.paint('door',x,ground+5,211,1);
  for(let i=0;i<9;i++){
    const f=(i/9+(pref.calm?0:t*.38))%1,a=i*2.39+f*3.2;
    const r=53*(1-f);
    lens(x+Math.cos(a)*r,y+Math.sin(a)*r,6,4,'#ffc757',1-f)
  }
  corona(x,y,85,'#ffcd71',.68);
  sign(T('EXIT','ВЫХОД'),x,y-130,83,'#ffcd71')
}
function sign(text,x,y,w,col){
  c.save();c.translate(x,y);
  c.fillStyle='#051720ec';c.strokeStyle=col+'9c';c.lineWidth=1;
  c.beginPath();c.roundRect(-w*.5,-14,w,28,9);c.fill();c.stroke();
  label(text,0,1,14,col);c.restore()
}
function dials(a){
  const w=a.seq.length*51;
  if(a.music)sign(T('I  /  SOUND','I  /  ЗВУК'),0,-452,131,'#ffe399');
  a.seq.forEach((v,j)=>{
    const x=-w*.5+26+j*51,flash=a.note===j;
    const hidden=a.music&&a.playback!==undefined&&a.playback!==-1&&!flash;
    const question=a.music&&!flash&&(a.playback===undefined||pref.diff>0&&a.playback===-1);
    const lit=flash||j===a.step&&!hidden,done=j<a.step,col=done?cyan:lit?'#ffdf87':'#7fa0aa';
    c.save();c.translate(x,-404);
    if(lit)glow(0,0,43,flash?colors[v]:col,.75);
    ArcadeArt.paint('node',0,0,53);
    disc('#061520',0,0,17);ring(col,0,0,17,1.6);
    label(done?'✓':question?'?':hidden?'·':v+1,0,1,21,lit?light:col);
    c.restore()
  })
}
function scoutNodes(a){
  const pts=a.nodes;
  if(!pts)return;
  pts.forEach(({x,y},j)=>{
    x-=a.x;y-=ground;
    const lit=j===a.node,done=j<a.node;
    if(lit&&world.drone){
      c.save();c.setLineDash([1,10]);c.lineCap='round';c.lineDashOffset=-t*22;
      line('#e3ffefb5',2,world.drone.x-a.x,world.drone.y-ground,x,y);c.restore()
    }
    c.save();c.globalAlpha=lit?1:done?.33:.63;
    if(lit)corona(x,y,57+4*Math.sin(t*5),cyan,.95);
    ArcadeArt.paint('node',x,y,lit?62:42);
    disc('#05202aeb',x,y,lit?16:12);
    label(done?'✓':j+1,x,y+1,lit?19:13,lit?light:cyan);c.restore()
  })
}
function gateDraw(a){
  const f=a.type,ice=f==='ice',clock=pref.calm?0:t;
  const col={ice:'#6bf3ff',metal:'#ff6129',bug:'#c7ff63',code:'#ffc75b'}[f];
  c.save();c.translate(a.x,ground);
  const left=a.open?(pref.calm?0:clamp(1-(world.time-(a.openedAt??-1))/.58,0,1)):1;
  if(left>0){
    Terrain.haze(c,0,0,86,13,dark,left);
    c.save();c.globalAlpha*=left;
    c.beginPath();c.rect(-104,-398,208,403);c.clip();
    const y=5+(ice?93:363)*(1-left)**2;
    ArcadeArt.gate(f,y,363);
    if(ice){
      for(let j=0;j<12;j++){
        const k=(j*.277+clock*.28)%1;
        const x=40*Math.sin(j*8+k),v=1-k;
        Terrain.haze(c,x,-k*303,36,20,'#a4fcff',v*.24);
        lens(x,-k*303,1+6*v,1+2*v,'#b1ffff',v)
      }
      for(let j=0;j<4;j++){
        const v=Math.max(0,Math.sin(clock*2.45+5*j))**9;
        const x=[-18,24,-24,16][j],y=-307+j*76;
        lens(x,y,22,6,'#d5ffff',v);lens(x,y,3,20,'#dfffff',v)
      }
    }else if(f==='bug'){
      for(let j=0;j<14;j++)glow(1,y-69-j*18,20,col,.17+.16*Math.sin(j*.8-clock*3))
    }else lens(0,y-(f==='code'?259:191),50,29,col,.42+.34*Math.sin(clock*3));
    c.restore();
    if(a.open){
      const k=1-left;
      for(let j=0;j<22;j++){
        const side=j%2?1:-1,x=side*k*(20+j*3.1),y=-(j*89%311)+k*(117*k-j*3);
        if(y<0)lens(x,y,14*left,9*left,col,left)
      }
      Terrain.haze(c,0,-52,111,132,col,.49*left)
    }else if(f==='bug')scoutNodes(a);
    else if(f==='code')dials(a)
  }
  if(a.open)lens(0,1,64,7,col,.77);
  c.restore()
}
function liftDeck(x,y,w){
  ArcadeArt.deck(x,y,w,2);
  for(const end of [x+w*.251,x+w*.764]){
    Terrain.haze(c,end,y+w*.23,11,29,'#ff8131',.55);
    lens(end,y+w*.14,21,7,'#ff8332',.95);lens(end,y+w*.175,6,14+Math.sin(15*t)*3,'#ffb365',.86)
  }
}
function trap(v){
  const {x,y,w,h,active,warn,kind}=v,arc=kind==='arc',ray=kind==='ray';
  const col=arc?'#86dfff':ray?'#ff4139':'#ff8320',k=pref.calm?0:t;
  Terrain.haze(c,x+w/2,y,w*.83,12,dark,.85);
  for(let j=0;j<=1;j++){
    const u=x+j*w;
    Instruments.prop(c,'pad',u,y-2,43,21);
    lens(u,y-8,19,10,col,active?1:warn?.63+.37*Math.sin(k*27):.21)
  }
  if(!active&&!warn)return;
  const base=y-3;
  c.save();c.beginPath();c.rect(x-3,base-h-3,w+6,h+6);c.clip();
  box(tint(base-h,h,col+'00',col+(active?'5e':'29'),col+'c2'),x,base-h,w,h);
  if(!active){
    c.setLineDash([3,6]);line('#fff2ad',1.5,x,base,x,base-h,x+w,base-h,x+w,base);
    for(let i=0;i<3;i++){
      const u=x+w*(i+1)/4,b=base-7-((k*1.55+i*.3)%1)*(h-10);
      line('#ffe8bf',2,u-4,b+5,u,b,u+4,b+5)
    }
  }else if(ray||arc){
    for(let j=0;j<3;j++){
      const linePts=[];
      for(let i=0;i<=16;i++)linePts.push(x+w*i/16,base-h*(.06+j*.43)+(arc?Math.sin(i*31+j*4+Math.floor(k*22))*6:0));
      line(col+'6b',10,...linePts);line(col,4,...linePts);line('#fff6db',1.6,...linePts)
    }
  }else for(let j=0;j<18;j++){
    const u=x+w*((j*.619)%1),p=(k*(.83+(j%5)*.14)+j*.43)%1;
    Terrain.haze(c,u+Math.sin(j+k*8)*3,y-p*h,12,29,col,(1-p)*.93);
    lens(u,y-p*h,4,18,'#ffce62',1-p)
  }
  c.restore()
}
function cacheDraw(v){
  const x=v.x,y=v.y+Math.sin((pref.calm?0:t)*2+x)*3;
  glow(x,y,54,'#ff962c',.62);corona(x,y,63,'#ffc867',.87);
  ArcadeArt.paint('chest',x,y,68);
  lens(x,y+5,14,8,cyan,.84)
}
function drawWorld(){
  const g=world;
  const level=g.run.level;
  if(cacheLevel!==level||arcadeScene.revision!==Terrain.revision){
    sceneCache.clear();cacheLevel=level;
    arcadeScene=Terrain.make(Atlas[[21,1,118][level]]);
    arcadeScene.revision=Terrain.revision;
    arcadeScene.pools=level===2?[]:g.map.gaps.map(([x,b])=>({x:x-58,y:ground+79,w:b-x+116,h:86,deep:true}))
  }
  ctx.setTransform(1,0,0,1,0,0);box('#041218',0,0,canvas.width,canvas.height);
  ctx.setTransform(unit,0,0,unit,(canvas.width-W*unit)/2,(canvas.height-H*unit)/2);
  c.save();c.beginPath();c.rect(0,0,W,H);c.clip();
  c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  atmosphere(g);c.translate(-g.cam,0);
  for(let [x,h,l,kind] of g.terrain)if(x+l>g.cam-60&&x<g.cam+W+60){
    if(kind==='lift')liftDeck(x,h,l);else platform(x,h,l,level)
  }
  for(const v of g.hazards||[])if(v.x+v.w>g.cam-36&&v.x<g.cam+W+36)trap(v);
  for(const v of g.caches||[])if(!v.found&&abs(v.x-g.cam-W/2)<W/2+76)cacheDraw(v);
  for(let x of g.map.checkpoints)if(abs(x-g.cam-W/2)<W/2+100)checkpoint(x,x<=g.run.cp);
  if(g.run.level<2&&g.cam+W>g.map.end-280)checkpoint(g.map.end-79,true,true);
  for(let a of g.gates)if(abs(a.x-g.cam-W/2)<W/2+284)gateDraw(a);
  g.map.cores.forEach(([x,y],i)=>{
    if(g.run.cores.includes(g.run.level*2+i))return;
    Instruments.floating(c,[1,2,3,5,6,8][g.run.level*2+i],x,y,t,51,'KYO')
  });
  for(let l of g.loot){
    glow(l.x,l.y,37,'#4bffb7',.64);ArcadeArt.paint('chest',l.x,l.y,37);
    lens(l.x,l.y+3,9,7,cyan,.77)
  }
  for(let u of g.units)if(abs(u.x-g.cam-W/2)<W/2+160)enemy(u);
  if(g.boss?.beam>0&&!g.won){
    const live=g.boss.beam<.26;
    box(live?'#ff4935aa':'#ff543333',9700,ground-66,1530,65);
    for(let y=ground-60;y<ground;y+=12)line(live?'#fff2be':'#ff5933',live?5:1,9700,y,11300,y);
  }
  if(!g.dead){
    actor(g.p);
    if(g.p.inv>1.1)corona(g.p.x,g.p.y-45,110,cyan,.74)
  }
  Terrain.water(c,arcadeScene,pref.calm?0:t,canvas);
  for(const {x,w,y} of arcadeScene.pools){
    if(x+w<g.cam-72||x>g.cam+W+72)continue;
    for(const dir of [-1,1]){
      const edge=dir>0?x+58:x+w-58;
      Terrain.plant(c,7,edge-dir*19,y+36,102,63,dir<0);
      Terrain.plant(c,7,edge-dir*27,ground+14,71,39,dir>0);
      Terrain.plant(c,5,edge-dir*43,ground+4,48,46,dir<0)
    }
  }
  if(g.drone){
    let {x,y}=g.drone;
    c.save();c.setLineDash([6,7]);line('#88fff8af',2,x,y,g.p.x,g.p.y-38);c.restore();
    c.save();c.translate(x,y);c.rotate(.05*Math.sin(t*21));
    ArcadeArt.paint('scout',0,0,51);lens(21,0,14,11,cyan);c.restore()
  }
  for(const b of g.shots){
    const col=b.reflected?cyan:b.own?'#ffbd46':'#ff4136',r=b.own?6:10;
    c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));
    Terrain.flare(c,-r,0,r*4,col,.84,r*1.85);
    line(col,r*1.36,1,0,-r*2,0);line('#fff9be',r*.46,1,0,-r*1.8,0);
    disc(col,0,0,r);disc('#fff7d6',1,0,r*.58);c.restore()
  }
  c.lineCap='round';
  for(const s of g.sparks){
    const f=clamp(s.life*3,0,1);
    c.globalAlpha=f;line(s.c,Math.max(.25,s.r*s.life*1.62),s.x,s.y,s.x-s.vx*.033,s.y-s.vy*.033);
    if(s.r>4)disc('#fff7d5',s.x,s.y,1)
  }
  c.globalAlpha=1;
  for(const v of g.waves){c.globalAlpha=clamp(v.life*3,0,1);ring(v.c,v.x,v.y,(.35-v.life)*3*v.r,v.life*12);c.globalAlpha=1}
  c.translate(g.cam,0);box(tint(560,160,'#02121c00','#02121cbf'),0,560,W,160);
  if(!pref.calm&&g.p.inv>.82&&g.p.hp<maxHP())box('#ff49231e',0,0,W,H);
  c.restore();
}
// Decorative menu particles are independent of both simulation clocks.
const motes=(()=>{
  const rand=rng(81922);
  return Array.from({length:86},()=>[rand(),rand()*31,rand(),5+rand()*19,rand()*1.6+.4])
})();
function dust(now){
  if(now-dustAt<1000/30-1)return;
  dustAt=now;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  c.setTransform(dpr,0,0,dpr,0,0);
  const w=innerWidth,h=innerHeight;
  for(let j=0;j<motes.length;j++){
    const [a,dx,b,dy,r]=motes[j],x=(a*w+t*dx)%w,y=h-(b*h+t*dy)%h;
    disc(j%4?'#ffbe7ca6':'#fff0ab9a',x,y,r,r*.67);if(j%6===0)glow(x,y,8,'#ff7020',.45);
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
  if((air||u.kind==='crab')&&u.fire<.63&&u.cycle%2===0&&Number.isFinite(u.target)){
    c.save();c.setLineDash([10,9]);line('#ff5836',2,x,y,u.target,ground-60);c.restore();
    corona(u.target,ground-60,53+u.fire*48,'#ff562c');
    lens(u.target,ground-60,32,12,'#ff310f',.83)
  }
  c.save();c.translate(x,y);
  const hovering=pref.calm?0:k,wind=clamp((.62-u.fire)/.62,0,1);
  if(u.kind==='ghost'){
    if(u.brace>0)c.globalAlpha=.48;
    glow(0,0,153,'#9966fc',.63);
    for(let j=0;j<9;j++){
      const v=(j*.39+hovering*.41)%1;
      lens(Math.sin(j*7+v)*95,108-v*183,5,6,'#da91ff',1-v)
    }
    c.rotate(Math.sin(hovering*2.4)*.087);
    ArcadeArt.paint('ghost',0,16,224);
    lens(-1,-31,53,19,'#f544e8',.8)
  }else if(u.kind==='swarm'){
    const brood=front=>{
      for(let j=0;j<7;j++){
        const a=hovering*2.3+j*TAU/7;
        if((Math.sin(a)>0)!==front)continue;
        c.save();c.translate(Math.cos(a)*104,35*Math.sin(a)+Math.sin(a*4)*16-19);
        c.scale(front?-1:1,1);
        ArcadeArt.paint('scout',0,0,front?31:24);
        lens(11,0,8,6,'#72eaff',.8);c.restore()
      }
    };
    brood(false);
    ArcadeArt.paint('swarm',0,-15,167);lens(5,19,47,30,'#ff792a',.68+wind*.32);
    brood(true)
  }else if(air){
    const beat=Math.sin(hovering*11.5);
    c.rotate(Math.sin(hovering*2.1)*.09);
    // Hinge each wing about the thorax. The body stays on the collision centre.
    const width=288;
    for(const side of [-1,1]){
      c.save();c.translate(16*side,0);c.rotate(side*(beat*.146-.063));c.translate(-16*side,0);
      c.beginPath();c.rect(side>0?16:-163,-137,147,277);c.clip();
      ArcadeArt.paint('moth',0,12,width);
      lens(side*74,-46,24,15,'#ff882f',.64+wind*.32);c.restore()
    }
    c.save();c.beginPath();c.rect(-17,-136,34,266);c.clip();
    ArcadeArt.paint('moth',0,12,width);c.restore();
    lens(-2,-41,19,12,cyan)
  }else{
    Terrain.haze(c,0,69,120,13,dark,.92);
    const lift=u.lunge>0?Math.sin(clamp(u.lunge/.62,0,1)*PI)*18:0;
    c.translate(0,-lift);
    c.rotate(.029*Math.sin(hovering*5)*(u.stride||0));
    ArcadeArt.paint('crab',0,75,214,1);
    for(let d of [-1,1])lens(d*16,-19,14+wind*17,9,'#ff4717',.72+wind*.27)
  }
  if(u.flash>0)glow(0,0,127,'#fff9bb',.68);
  if(u.brace>0)corona(0,0,160,cyan,.75);
  c.restore()
}
