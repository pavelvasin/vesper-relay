'use strict';
// Presentation only. These timings never advance the encounter clock or the game RNG.
const Instruments=(()=>{
  const {sin,cos,PI,min,max,abs}=Math,tau=PI*2;
  const sheet=new Image(),ids=[1,2,3,5,6,7,8,21,35,41,64,99];
  const colours=['#ff823e','#43f8dd','#ff633b','#3effeb','#5ecbff','#dc86ff',
    '#ffd160','#c0ff43','#ffac46','#4bdbff','#ff5caa','#ffdd59'];
  const tint=id=>colours[ids.indexOf(id)]||'#7df4ea';
  const images=new Map();
  const alog=new Image(),hive=new Image(),rig=new Image();
  const load=(image,url)=>new Promise(resolve=>{
    image.onload=()=>resolve(true);image.onerror=()=>resolve(false);image.src=url
  });
  const ready=Promise.all([load(alog,'assets/alog.png'),load(hive,'assets/hive.png'),load(rig,'assets/rig.png'),new Promise(resolve=>{
    sheet.onerror=()=>resolve(false);
    sheet.onload=()=>{
      // The gutters are a little wider at the outer edges.
      ids.forEach((id,i)=>{
        const x=[51,406,760,1116][i%4],y=[0,362,724][Math.floor(i/4)];
        const icon=document.createElement('canvas');icon.width=295;icon.height=360;
        icon.getContext('2d').drawImage(sheet,x,y,295,360,0,0,295,360);
        images.set(id,icon)
      });
      resolve(true)
    };
    sheet.src='assets/kyo.png'
  })]).then(values=>values.every(Boolean));
  function poly(c,pts,fill,edge,width=1){
    c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function grad(c,y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
  }
  function label(c,s,x,y,size,colour,align='center',limit=300,mono=false){
    c.font='700 '+size+'px '+(mono?'Menlo,Consolas,monospace':'-apple-system,BlinkMacSystemFont,Arial,sans-serif');
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=colour;c.fillText(s,x,y,limit)
  }
  function icon(c,id,x,y,h){
    const a=images.get(id),w=h*.819;
    if(a)c.drawImage(a,x-w/2,y-h/2,w,h);
    else label(c,'Z'+id,x,y,h*.38,tint(id))
  }
  function orbit(c,x,y,w,h,t,col){
    c.strokeStyle=col;c.lineWidth=1.1;
    for(let j=0;j<3;j++){
      const f=j*tau/3+t;
      c.beginPath();c.ellipse(x,y,w,h,0,f,f+1.58);c.stroke()
    }
  }
  function floating(c,id,x,y,time,size=62,tag='Z'+id,floor=null){
    const t=pref.calm?0:time,col=tint(id),bob=pref.calm?0:sin(2.45*t+id)*3;
    c.save();c.translate(x,y);
    if(floor!=null){
      const z=floor-y;
      Terrain.flare(c,0,z,51,'#031827',.87,8);
      Terrain.haze(c,0,z,47,10,col,.71);
      orbit(c,0,z,size*.59,4.5,t,col+'cd');
      poly(c,[-size*.57,-5,size*.57,-5,size*.39,z,-size*.39,z],grad(c,0,max(2,z),col+'00',col+'5c'))
    }
    Terrain.haze(c,0,bob,size*.96,size*.96,col,.63);
    if(!pref.calm)for(let j=0;j<9;j++){
      const life=(j*.719+t*(.49+j*.022))%1;
      const dx=(.35+sin(j*3.51)*.23)*size*(j%2?-1:1);
      Terrain.flare(c,dx,size*(.52-1.3*life),1.55,col,sin(life*PI),3.4)
    }
    c.translate(0,bob);c.rotate(pref.calm?0:.044*sin(t*1.7));
    icon(c,id,0,0,size);
    if(tag){
      const w=tag.length>2?20:16,z=-size*.5-11;
      poly(c,[-w-3,z-4,-w+1,z-9,w+3,z-9,w+3,z+4,w,z+9,-w-3,z+9],'#04141ef5',col+'ce',.9);
      label(c,tag,0,z+.5,12,'#fff5dc','center',w*2,true)
    }
    c.restore()
  }
  function bubble(c,b,t){
    c.save();c.translate(b.x,b.y);
    if(!b.fall){
      const g=c.createRadialGradient(-7,-7,7,0,0,44);
      ['#76f9ff0c','#61accf21','#6638c538','#95eeff96','#eee8ffeb'].forEach((col,i)=>g.addColorStop([0,.6,.83,.94,1][i],col));
      c.fillStyle=g;c.beginPath();c.arc(0,0,44,0,tau);c.fill();
      orbit(c,0,0,45,45,pref.calm?0:t*.63,'#bdfaff');
      Terrain.haze(c,-24,-33,12,9,'#dcffff',.91)
    }
    floating(c,99,0,0,t,49,'');c.restore()
  }
  function showcase(){
    ready.then(()=>document.querySelectorAll('canvas[data-kyo]').forEach(el=>{
      const c=el.getContext('2d'),id=+el.dataset.kyo;
      c.clearRect(0,0,el.width,el.height);icon(c,id,el.width/2,el.height/2,el.height*.96)
    }))
  }
  function collection(c,g){
    const gear=g.run.gear,notice=g.pickup;
    if(!gear.length)return;
    c.save();c.translate(17,429);
    for(const [i,id] of gear.entries()){
      const dx=i*35,col=tint(id),active=notice?.id===id&&g.time-notice.t<2;
      poly(c,[dx,-9,dx+30,-9,dx+33,-6,dx+33,8,dx,8],'#04111ced',active?col:'#95bec144',.65);
      c.fillStyle=col;c.fillRect(dx+4,7,25,1.35);
      label(c,'Z'+id,dx+16,.4,10.6,active?col:'#e5f2ed','center',28,true)
    }
    c.restore()
  }
  function reward(c,g){
    const v=g.pickup;
    if(!v)return;
    const u=(g.time-v.t)/2.15;
    if(u<0||u>1)return;
    const col=tint(v.id);
    c.save();c.globalAlpha=min(1,(1-u)*6);
    c.translate(g.p.x>500?145:855,111-(pref.calm?0:17*(1-clamp(u*8,0,1))**2));
    poly(c,[-121,-23,104,-23,119,-8,119,18,114,23,-121,23],'#071b25f7',col+'8f',.85);
    Terrain.haze(c,-91,0,48,34,col,.41);icon(c,v.id,-91,0,56);
    label(c,'Z'+v.id+'   /   '+T('INSTALLED','УСТАНОВЛЕН'),-58,-8,10,col,'left',159,true);
    label(c,T(...KYO[v.id]),-58,9,14,'#fffaee','left',163);c.restore()
  }
  // Each notch is a life point for small enemies. Larger health pools use ten divisions.
  function rail(c,x,y,w,h,ratio,units,accent,flash=0,ghost=ratio){
    c.save();c.translate(x,y);c.transform(1,0,-.28,1,0,0);
    c.fillStyle='#010b13';c.fillRect(-1,-1,w+2,h+2);
    c.fillStyle='#384553';c.fillRect(0,0,w,h);
    c.fillStyle='#ffebbb';c.fillRect(0,0,w*ghost,h);
    c.fillStyle=grad(c,0,h,flash>.4?'#fff7e7':'#ffe0ae',accent,accent,'#b53231');
    c.fillRect(0,0,w*ratio,h);
    const n=units<=12?units:10;
    c.fillStyle='#081724dd';
    for(let i=1;i<n;i++)c.fillRect(i*w/n-.53,0,1.06,h);
    c.restore()
  }
  const lift={Gromx:129,Gromalin:147,Djabame:141,Carryl:121,Cracouzak:147,Khoelmos:107,
    Buzzy:84,Gromlo:90,Chic:155,Harp:104,Grouch:153,Zombie:163,Polyglot:142,Blacky:104,
    POL4:173,Robodroop:164,Sauron7:186,Termitator:206,AK48:172,Gosby:135,Boozl:127,Double:141,
    Vopapiersvp:160,Skudar:167,Zlorus:119,XYLO1:126};
  function target(c,e,g){
    const name=e.type,boss=e.rank>=200,w=boss?196:name.length>6?181:159;
    const p=g.p,side=Math.sign(e.x-p.x)||1,close=max(0,1-abs(e.x-p.x)/191);
    const x=clamp(e.x+side*close*76,w/2+22,978-w/2);
    const y=name==='Buzzy'?104:clamp(e.y-(lift[name]||110)-close*23,101,341);
    const last=g.time-(e.damagedAt??-10),blocked=g.time-(e.blockedAt??-10);
    const immune=name==='POL4'||e.buried||!exposed(e)||e.phased||blocked<.48;
    const accent=e.freeze>0?'#56dbff':immune?'#9fcfea':boss?'#fe5473':'#ff7644';
    const edge=immune?accent:boss?'#f2ac68':'#c09074';
    const info=name==='POL4'?'007':name==='Buzzy'?T('SWARM','РОЙ'):e.hp+'/'+e.max+' HP';
    const flash=clamp(1-last*5,0,1),ratio=clamp(e.hp/e.max,0,1);
    c.save();c.translate(x-w*.5,y);c.lineJoin='round';
    // Dark glass over a narrow metal chassis. Keep the portrait out of the firing line.
    poly(c,[10,-17,w-8,-17,w,-9,w,9,w-8,17,10,17],grad(c,-17,34,'#31424af7','#13232ef9','#071019fa'),grad(c,-17,34,edge+'ed','#ffffff33',edge+'72'),1);
    poly(c,[w-13,-17,w-7,-17,w,-10,w,-5],edge);
    const hx=10;
    c.save();c.translate(hx,0);
    const frame=[-22,-10,-10,-21,12,-21,22,-11,22,10,11,21,-11,21,-22,10];
    poly(c,frame,'#04131b',grad(c,-21,42,'#ffdfae','#987153','#231a20','#cf9b66'),2.3);
    c.clip();Terrain.flare(c,1,2,30,accent,.73);
    Armor.portrait(c,name,45);
    c.restore();
    const gauge=name==='POL4'||name==='Buzzy',col=immune?'#a2d6ec':'#ffdfbb';
    label(c,name,39,-5,12,'#fff2db','left',w-107);
    label(c,info,w-11,-5,10.5,col,'right',54,true);
    if(gauge){
      label(c,name==='POL4'?T('ARMORED','БРОНЯ'):T('DINO  SHIFT + ↑','ДИНО  SHIFT + ↑'),40,8,8.6,col,'left',w-54,true);
      const l=w-36;c.fillStyle=col;for(let i=0;i<3;i++)c.fillRect(l+8*i,6,5,3)
    }else{
      const dmg=g.impacts.findLast(a=>a.type===name&&a.amount&&a.t===e.damagedAt&&g.time-a.t<.55);
      const tail=dmg&&!pref.calm?min(1,ratio+dmg.amount/e.max*clamp(1.7-(g.time-dmg.t)*3.1,0,1)):ratio;
      rail(c,41,5,w-53,6,ratio,e.max,accent,flash,tail)
    }
    if(immune||e.freeze>0){
      c.translate(26,12);poly(c,[-9,-7,0,-10,9,-7,8,2,0,9,-8,2],'#071b2a',accent,1.3);
      poly(c,[-4,-4,0,-5,4,-4,3,1,0,4,-3,1],accent)
    }
    c.restore()
  }
  function feedback(c,g){
    for(const [index,a] of g.impacts.entries()){
      const u=(g.time-a.t)/.72;if(u<0||u>1)continue;
      const block=!a.amount,kill=a.points>0;
      const str=block?T('BLOCK','БЛОК'):kill?'+'+a.points:'−'+a.amount;
      const x=clamp(a.x+(a.x>g.p.x?1:-1)*(23+index%2*19),44,956);
      const y=clamp(a.y-18-(pref.calm?0:48*(1-(1-u)**2)),90,411);
      c.save();c.globalAlpha=min(1,(1-u)*4);c.translate(x,y);
      const size=block?11:kill?16:17;
      c.font='bold '+size+'px Menlo,Consolas,monospace';c.textAlign='center';c.textBaseline='middle';
      c.lineWidth=3.5;c.lineJoin='round';c.strokeStyle='#041724';c.strokeText(str,0,0);
      c.fillStyle=block?'#b2eaff':kill?'#ffdf80':'#fff4d9';c.fillText(str,0,0);c.restore()
    }
  }
  function station(c,x,top,ground,width,clock,active,elapsed=Infinity,arcade=false){
    const t=pref.calm?0:clock,y=top+(pref.calm?0:sin(t*1.62)*3);
    const h=width*.5,pulse=elapsed>=0&&elapsed<1.45?1-elapsed/1.45:0;
    const intensity=(active?.75:.32)+pulse*.2,mint='#51ffe0';
    c.save();c.translate(x,y);
    const base=ground-y,end=h*.895,radius=width*.34;
    Terrain.haze(c,0,base,radius*1.35,14,mint,intensity*.86);
    orbit(c,0,base,radius,7,t*.9,active?'#a7fff5':'#86f4efae');
    orbit(c,0,base+.6,radius*.78,5,-t*1.1,'#ffffff84');
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=intensity;
    const span=base-end;
    for(const s of [-1,0,1]){
      const sx=radius*s,ex=radius*.83*s,start=s?end:h*.78;
      const spread=s?13:radius*.84;
      poly(c,[sx-4,start,sx+4,start,ex+spread,base,ex-spread,base],
        grad(c,start,base-start,'#45efdbb5','#0e847938','#67ffe71e','#00e2c458'));
      Terrain.flare(c,sx,start,10,'#77fffe',.88,20)
    }
    if(!pref.calm)for(let j=0;j<26;j++){
      const u=(t*(.37+j*.009)+j*.618)%1;
      const dx=sin(j*34)*radius*(.37+u*.48);
      Terrain.flare(c,dx,end+span*u,1.25,'#affff5',sin(u*PI),2+j%5)
    }
    if(pulse&&span>0){
      const u=pref.calm?.94:1-pulse;
      Terrain.haze(c,0,end+span*u,radius,6,'#befff5',.9);
      orbit(c,0,end+span*u,radius,6,t,'#cdffff')
    }
    c.restore();
    if(alog.naturalWidth)c.drawImage(alog,-width*.5,0,width,h);
    else Terrain.flare(c,0,h*.45,width*.23,mint,.63,h*.43);
    for(const s of [-1,1]){
      Terrain.haze(c,radius*s,end,20,10,'#8bffff',intensity);
      Terrain.flare(c,radius*s,end,16,'#cfffff',intensity,2);
      Terrain.flare(c,s*width*.24,.287*h,9,'#ffa847',.65+.32*sin(t*4),7)
    }
    Terrain.haze(c,0,h*.45,h*.26,h*.26,mint,intensity*(.54+.28*cos(3*t)));
    Terrain.flare(c,0,h*.11,16,'#ffba3b',.7+.27*cos(t*4),10);
    if(!arcade){
      const use=active||pulse;
      c.translate(ground<330?width*1.04:0,ground<330?h*.35:top-y-9);
      const w=use?55:41;
      poly(c,[-w+6,-11,w-6,-11,w,-5,w,5,w-6,11,-w+6,11,-w,5,-w,-5],
        grad(c,-11,22,'#14373ffc','#00171af2'),use?'#98ffea':'#6cafaa',.9);
      if(use){
        poly(c,[-50,-8,-30,-8,-30,8,-50,8,-52,5,-52,-5],pulse?'#ffe7a7':'#85fae9');
        label(c,pulse?'✓':'E',-41,1,12,'#061d24')
      }
      label(c,'ALOG 11',use?10:0,.8,13,'#eefff9','center',69,true)
    }
    c.restore()
  }
  function brood(c,o,clock,locked){
    const t=pref.calm?0:clock,large=o.points===10;
    const size=large?71:51,swing=pref.calm?0:sin(t*1.91+o.x)*.025;
    const flash=clamp(1-(clock-(o.hitAt??-1))*4.5,0,1);
    c.save();c.translate(o.x,o.y);
    for(let i=0;i<4;i++){
      const d=(i%2?1:-1),w=i<2?6:2,dx=d*(i<2?14:36);
      const stroke=grad(c,-o.y,o.y,'#05131a','#203523','#483324','#301f26');
      c.beginPath();c.moveTo(dx,-o.y+54);
      c.bezierCurveTo(-dx*.6,-o.y*.6,dx*1.62,-size*.83,0,-size*.29);
      c.strokeStyle=stroke;c.lineWidth=w;c.stroke();
      c.strokeStyle=i<2?'#ab935c':'#75ab75';c.lineWidth=.76;c.stroke()
    }
    const hue=locked?'#68ffea':o.loot?'#ffe36e':'#ffac51';
    Terrain.haze(c,0,0,size*.82,size*.72,hue,locked?.76:.35);
    c.save();c.rotate(swing);
    if(hive.naturalWidth)c.drawImage(hive,-size*.5,-size*.55,size,size);
    Terrain.flare(c,0,1,size*.23,hue,flash+.21+.12*sin(5*t),size*.22);
    c.restore();
    const y=size*.48;
    if(locked){
      for(let d of [-1,1])for(let v of [-1,1]){
        c.beginPath();c.moveTo(d*(y-7),v*y);c.lineTo(d*y,v*y);c.lineTo(d*y,v*(y-8));
        c.strokeStyle='#08242b';c.lineWidth=4;c.stroke();c.strokeStyle=hue;c.lineWidth=2;c.stroke()
      }
    }
    for(let i=0;i<o.points/5;i++){
      const x=(i-(o.points/5-1)*.5)*12;
      poly(c,[x-6,y+5,x-3,y,x+3,y,x+6,y+5,x+3,y+10,x-3,y+10],'#0b121b',hue,.9);
      if(i<o.hp)poly(c,[x-4,y+5,x-2,y+2,x+2,y+2,x+4,y+5,x+2,y+8,x-2,y+8],hue)
    }
    c.restore()
  }
  const parts={
    console:[23,8,370,396],valve:[432,10,384,384],gate:[844,53,401,297],
    bot:[54,421,300,384],lift:[419,428,410,370],boots:[852,440,390,347],
    pad:[4,916,407,227],switch:[427,827,395,384],core:[841,832,404,381]
  };
  function prop(c,name,x,y,w,h){
    if(!rig.naturalWidth)return;
    const [u,v,a,b]=parts[name];h??=w*b/a;
    c.drawImage(rig,u,v,a,b,x-w*.5,y-h*.5,w,h)
  }
  return {prop,ready,ids,tint,icon,showcase,floating,bubble,collection,reward,target,feedback,rail,station,brood}
})();
