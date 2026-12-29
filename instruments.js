'use strict';
// Presentation only. These timings never advance the encounter clock or the game RNG.
const Instruments=(()=>{
  const {sin,cos,PI,min,max,abs}=Math,tau=PI*2;
  const sheet=new Image(),ids=[1,2,3,5,6,7,8,21,35,41,64,99];
  const colours=['#ff823e','#43f8dd','#ff633b','#3effeb','#5ecbff','#dc86ff',
    '#ffd160','#c0ff43','#ffac46','#4bdbff','#ff5caa','#ffdd59'];
  const tint=id=>colours[ids.indexOf(id)]||'#7df4ea';
  const images=new Map();
  const ready=new Promise(resolve=>{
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
  });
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
    const y=clamp(e.y-(lift[name]||110)-close*23,101,341);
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
      label(c,name==='POL4'?T('ARMORED','БРОНЯ'):T('FLAME','ОГОНЬ'),40,8,8.6,col,'left',w-54,true);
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
  return {ready,ids,tint,icon,showcase,floating,bubble,collection,reward,target,feedback,rail}
})();
