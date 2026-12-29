'use strict';
// Coordinates are local to a pose. The interpreter owns facing, placement,
// timing and contacts. A rig is only substituted for a recognized assembly.
const Armor=(()=>{
  const ink='#05111b',dark='#19303e',trim='#ff7136',glass='#8ffff9',light='#fff7e6';
  let c,shine,steel,shadow,copper;
  function grad(x,y,X,Y,...stops){
    let g=c.createLinearGradient(x,y,X,Y);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
  }
  function finish(fill,stroke,w){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function panel(points,f=steel,s=ink,w=.68){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();finish(f,s,w)
  }
  function line(points,s=ink,w=.56){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    finish(null,s,w)
  }
  function oval(x,y,r,h=r,f=steel,s=ink,w=.6){
    c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);finish(f,s,w)
  }
  function place(x,y,a,fn){c.save();c.translate(x,y);c.rotate(a);fn();c.restore()}
  function pin(x,y,r){
    oval(x,y,r,r,shadow,ink,.6);oval(x,y,r*.72,r*.72,dark,'#a7cdd5',.28);
    oval(x,y,r*.39,r*.39,copper,ink,.27);line([x-r*.22,y+.18,x+r*.22,y-.18],ink,.26)
  }
  function bulb(x,y,r,color=trim){
    const halo=c.createRadialGradient(x,y,0,x,y,r*4);
    halo.addColorStop(0,color);halo.addColorStop(1,color+'00');
    c.save();c.globalCompositeOperation='lighter';oval(x,y,r*4,r*4,halo,null);c.restore();
    oval(x,y,r,r*.6,light,null)
  }
  function strut(x,y,X,Y,w,back=false){
    const d=Math.hypot(Y-y,X-x);
    place(x,y,Math.atan2(Y-y,X-x),()=>{
      const plate=grad(0,-w/2,0,w/2,...(back?['#a0bcc0','#436172','#192836','#071522']:['#e6ffff','#65899d','#e1e3d8','#758d9b','#233b4c']));
      line([0,0,d,0],ink,w*.72);line([0,-w*.09,d,-w*.09],back?'#495969':'#b5d7da',w*.24);
      panel([0,-w*.31,d*.17,-w*.57,d*.59,-w*.47,d*.86,-w*.15,d*.69,w*.36,d*.26,w*.55,0,w*.32],plate);
      line([d*.17,-w*.51,d*.55,-w*.43],back?'#7094a0':light,.36);
      line([d*.59,-w*.41,d*.48,0,d*.53,w*.29],ink,.38);
      if(!back)line([d*.21,w*.26,d*.42,w*.2],trim,.65);
      pin(0,0,w*.41)
    })
  }
  function limb(x,y,k,l,u,v,back=false,w=6){
    strut(x,y,k,l,w,back);strut(k,l,u,v,w*.81,back);
    pin(u,v,w*.24)
  }
  function boot(x,y,b=false){
    panel([x-2,y-3,x+1,y-3.5,x+3.6,y-2.6,x+7,y-1.7,x+7.6,y-.1,x+1,y-.1,x-.6,y-.7,x-2.8,y-.3],b?shadow:steel);
    line([x+1,y-1,x+6,y-1],b?'#608191':trim,.5)
  }
  function helmet(x,y,a=0){
    place(x,y,a,()=>{
      // Multi-shell helmet and the exposed cooling vanes behind the visor.
      const shell=grad(-5,0,4,14,'#2c5067','#7693a6','#fffdec','#bed7d8','#57798e','#07182a');
      oval(-.6,7,9.6,7.6,shadow);
      panel([-10,10,-10.5,6,-8,2.9,-4,.7,1,.2,5,1.2,10.5,5.7,8,6.8,1,4.7,-3,5,-6,7,-7,11],shell);
      line([-9.8,6,-7.7,3,-4.1,1,1.2,.6,4,1.35],light,.52);
      panel([-4,6.2,.4,4,6.3,5.1,9.3,7,7.8,12.7,4.4,15,1,12.5,-3,11],steel);
      panel([-2,7.1,2,6.4,9,6.8,8.3,9.9,3,10,-1,9.1],ink);
      line([1,7.65,7.9,7.66,6.2,8.6],trim,1);
      bulb(6.5,7.9,.87);line([1.9,10.7,5,11.4,7.6,10.55],ink,.55);
      line([4,12.1,6.5,12.3],dark,.55);
      for(let i=0;i<4;i++)line([-7+i*1.48,7.8,-6+i*1.48,11.8],i%2?light:'#60758c',.67);
      pin(-3.7,8.5,2.25);line([-9.4,5.6,-6.3,2.75,-1.8,2],trim,.65)
    })
  }
  function torso(x,y,tilt=0){
    place(x,y,tilt,()=>{
      panel([-6,6,5,4,6,14,3,22,-5,22,-7,14],shadow);
      for(let j=0;j<4;j++){
        let h=12+j*2.5;
        panel([-6,h-2,1,h,6,h-2,5.4,h,1,h+2.25,-5.5,h+1],j===3?copper:steel,ink,.54)
      }
      panel([-7,-1,2.7,-1.5,8,1,7.4,5.6,4,10,1,12.2,-5,9.5,-8,4],shine);
      panel([-1.6,2,6.9,2.1,5.2,6.4,1,9,-3,7.8],shadow);
      line([.2,4.2,4.8,4.4],glass,.85);line([.7,5.5,3.1,5.6],'#33d3df',.37);
      for(let i=0;i<3;i++)line([-8.6+i,4,-9+i,11],i===1?trim:ink,.68)
    })
  }
  // Each step has independent hip, knee and ankle placement.
  const gait={
    0:[24,44,15,59,12,46,8,60],1:[29,47,34,59,11,46,5,58],
    2:[28,46,30,60,16,45,5,54],4:[13,46,9,60,25,44,16,59],
    5:[12,46,6,58,29,47,33,59],6:[16,45,5,54,28,46,30,60],
    3:[18,45,14.5,60,14,46,13,60],184:[17,45,13,60,23,40,12,51],185:[22,40,14,51,15,46,12,60]
  };
  function cyborg(id){
    const rest=id===3||id>=184, X=rest?15.5:[21,21,25,0,21,23,24][id],H=id===1||id===5?62:63;
    const [a,b,d,e,f,g,h,i]=gait[id];
    limb(X+1,30,a,b,d,e,true,7.1);boot(d,Math.min(H,e+3),true);
    const arm=id===1||id===5;
    limb(X+3,16,X+9,22,X+(arm?22:12),arm?27:30,true,5.7);
    if(arm)bulb(X+22,27,1.05);
    torso(X,11);
    limb(X-1,30,f,g,h,i,false,7.8);boot(h,Math.min(H,i+3));
    panel([X-6,28,X+2,27,X+5,30,X+1,35,X-6,33],steel);
    pin(X-3,31,2.9);
    helmet(X,0);
    let [u,v,j,k]=arm?[X-14,24,X-15,33]:id===0||id===2?[X-4,23,X+11,30]:[X-5,24,X+6,33];
    limb(X-5,15,u,v,j,k,false,6.5);
    oval(X-5,15.3,6.1,4.35,shine);
    panel([X-11,15,X-8,11.5,X-3,11.1,X+1,14,X-1,15.7,X-7,15.2],steel);
    pin(X-6,16.5,2.3);
    line([X-8.5,13.25,X-4.7,12.9,X-2.8,13.7],light,.49);
    let theta=Math.atan2(k-v,j-u);
    place(j,k,theta,()=>{
      panel([-3,-2,0,-1.7,3,-.4,1,1,-2,1.45],copper);
      line([-2.2,-.7,2,.1],trim,.7);bulb(2.6,0,.82)
    })
  }
  const dinoLeg={
    9:[21,18,6,27,23,21,16,38],10:[14,21,10,26,36,15,26,27],
    11:[14,23,6,35,33,22,27,30],12:[15,22,11,30,33,22,28,38],
    13:[7,22,15,29,40,14,31,27],14:[30,24,29,32,16,24,8,34]
  };
  function reptile(parts){
    const leg=parts.find(p=>dinoLeg[p.id]), head=parts.find(p=>[125,126,127,77,78].includes(p.id));
    const tail=parts.find(p=>p.id===8||p.id===75);
    const [a,b,d,e,f,g,h,i]=dinoLeg[leg.id],x=leg.x+leg.w/2,y=leg.y+8;
    const X=head.x+14,Y=head.y+10;
    const tx=tail.x+4,ty=tail.y+5;
    limb(x,y,leg.x+a,leg.y+b,leg.x+d,leg.y+e,true,6.8);boot(leg.x+d,leg.y+e+2,true);
    let lunge=head.id===77||head.id===78;
    function spine(x,y,X,Y,H,r,n){
      let a=x,b=y;
      for(let j=1;j<=n;j++){
        const t=j/n,u=x+(X-x)*t,v=y+(Y-y)*t+H*4*t*(1-t);
        let w=r*(1.18-.64*t);
        line([a,b,u,v],ink,w+1);line([a,b,u,v],shadow,w);
        line([a,b-1,u,v-1],steel,w*.53);
        place(u,v,Math.atan2(v-b,u-a),()=>{
          panel([-w*.44,-w*.52,0,-w*.71,w*.22,-w*.4,0,w*.32,-w*.27,w*.4],shine,ink,.42);
          line([-w*.18,-w*.49,0,-w*.55],j%3?glass:trim,.57)
        });a=u;b=v;
      }
    }
    spine(x,y,tx,ty,lunge?3:9,7.2,9);
    panel([tx-3,ty-5,tx+1,ty-4,tx+4,ty+3,tx-2,ty+1],copper);bulb(tx-1,ty-2,.87);
    spine(x,y,X,Y,lunge?-4:-2,11,8);
    oval(x+2,y,10,7.75,steel);pin(x+1,y,6.6);
    panel([x-9,y,x-6,y-6,x+2,y-8,x+10,y-5,x+8,y-2,x,y-3],shine);
    limb(x,y+1,leg.x+f,leg.y+g,leg.x+h,leg.y+i,false,8);pin(x,y+1,4.8);
    const toe=leg.x+h,foot=leg.y+i;
    boot(toe,foot+3);
    for(let j=0;j<3;j++)panel([toe+3+j*2,foot+.7,toe+6+j*2,foot+1.2,toe+7+j*2,foot+3,toe+4+j*2,foot+2.2],steel,ink,.38);
    let ax=x+(X-x)*.49,ay=y+(Y-y)*.49;
    limb(ax,ay,ax+8,ay+5,ax+15,ay+2,false,3.1);
    for(let k=0;k<3;k++)line([ax+15,ay+2,ax+18+k,ay+3,ax+19+k,ay+5.2],light,.49);
    place(X,Y,lunge?.3:head.id===126?-.36:0,()=>{
      const open=head.id===126||head.id===77;
      panel([-12,3,-9,-5,-4,-9,4,-9,11,-6,16,-1,14,3,8,1,1,1,-6,5],shine);
      panel([-11,0,-4,-6,5,-6,10,-3,2,-4,-5,0,-10,5],shadow);
      line([-8,-5,-4,-8,3,-8,10,-5],light,.6);
      panel([-2,-2,8,-3,3,0,-1,0],ink);line([.2,-1,4.7,-1.8],trim,1.14);bulb(3,-1.6,.91);
      pin(-6,2,2.45);
      for(let j=0;j<6;j++)panel([2+j*2,1,3.6+j*2,1,2.5+j*2,j%2?3.3:4.4],light,ink,.29);
      place(-4,3,open?.57:.13,()=>{
        panel([0,0,8,2,18,1,16,4,7,5,-2,2],steel);
        line([6,2.8,14,2.6],trim,.5);
        for(let j=0;j<4;j++)panel([8+j*2,2,9+j*2,.5,9.5+j*2,2],light,ink,.15)
      })
    })
  }
  function tracks(id){
    panel([1,5,7,0,39,0,45,4,45,8,39,12.6,8,12.6,1,8],shadow);
    for(let k=0;k<6;k++)pin(7+6.25*k,6.4,k===0||k===5?3.15:3.68);
    for(let k=0;k<10;k++){
      let x=5+k*3.6+(id-15)*1.17;
      line([x,11.3,x+2.4,11.3],'#89a7ac',.9);line([x,1.8,x+2.4,1.8],'#c1dbe2',.86)
    }
    panel([1,5,7,0,16,0,20,3,8,3,5,6],steel);
    panel([27,3,31,0,39,0,45,4,42,6,38,3],steel);line([6.7,1.8,13,1.8],trim,1)
  }
  function tank(parts){
    const t=parts.find(p=>p.id>=15&&p.id<=17),head=parts.find(p=>p.id===18||p.id===19);
    const X=t.x+23,Y=t.y;
    place(t.x,Y,0,()=>tracks(t.id));
    place(X,Y,0,()=>{
      panel([-11,0,-9,-8,-3,-11,7,-10,11,-6,11,0],steel);
      for(let i=0;i<3;i++)line([-6,-6+i*2,7,-6+i*2],dark,1.2);
      line([-4,-4,5,-4],glass,.56)
    });
    const angle=head.id===18?0:parts.some(p=>p.id===62)?-Math.PI/2:-Math.PI/4;
    // The upper housing rotates independently of the caterpillar chassis.
    place(X,Y-11,angle,()=>{
      panel([-10,4,-14,-1,-14,-14,-11,-19,6,-19,12,-14,11,1,7,5],shadow);
      for(let i=0;i<6;i++)line([-12+i*3,-9,-10+i*3,-3],steel,1.2);
      const hood=grad(-4,-31,3,-12,'#517581','#ccdcd9','#fffae5','#758fa1','#314a65');
      const muzzle=grad(0,-14,0,-6,'#e8ede5','#738c9c','#b5cfd0','#315574','#192a3c');
      panel([-13,-12,-10,-25,-6,-30,8,-30,13,-27,12,-18,6,-15,1,-10],hood);
      line([-8,-27,-5,-29,8,-29],light,.46);
      line([-11,-23,-8,-27,-2,-28],trim,.6);
      panel([-5,-30,-4,-31,4,-31,6,-30],shadow,ink,.46);
      panel([-10,-23,-6,-27,13,-27,13,-22,9,-18,1,-18],ink);
      for(let j=0;j<5;j++)line([-6+j*2.4,-25,-6+j*2.4,-21.1],steel,1.15);
      line([6,-24,12.5,-24],trim,1.5);bulb(10,-24,1);
      panel([-13,-16,-9,-21,-2,-21,2,-18,1,-12,-8,-10,-13,-12],grad(-9,-21,-8,-10,'#b0c4c8','#f2f4e7','#4b7186','#213950'));
      line([-10,-18,-6,-19,-2,-18],light,.58);
      line([-11,-14,-5,-14],trim,1.12);
      pin(-3,-16,2.3);
      for(let i=0;i<3;i++)line([-10+i*1.4,-17.4,-9.6+i*1.4,-15.6],ink,.43);
      pin(-4,-5,6);pin(-4,-5,3.7);
      panel([-1,-11,2,-14,15,-14,16,-12,22,-12,23,-7,14,-7,10,-5,1,-6],muzzle);
      line([4,-11,21,-11],light,.62);line([3,-7.9,21,-7.9],dark,1.1);
      for(let j=0;j<5;j++)line([4+j*2,-12.5,5+j*2,-8],dark,.6);
      panel([19,-13,24,-13,25,-11,25,-7,19,-7],shadow);
      line([21,-12,21,-8],trim,.95);
      line([15,-12,15,-7],ink,.36);line([17,-11,17,-8],ink,.36);
      line([0,-6,7,-5.6],glass,.38);
      if(parts.some(p=>[54,55,56].includes(p.id)))bulb(24,-10,.74)
    })
  }
  function leap(id){
    if(id===37){
      limb(6,24,19,36,10,52,true,7);boot(11,55,true);
      torso(11,9,.69);limb(18,14,25,13,28,21,true,6);
      limb(5,26,14,38,7,52,false,7.6);boot(7,55);
      helmet(20,1,.34);limb(15,15,24,20,32,17,false,7);
      bulb(32,17,.88)
    }else if(id===38){
      limb(7,30,6,44,3,57,true,7);boot(3,60,true);
      torso(16,14,.48);helmet(21,12,-.4);
      limb(7,30,4,45,2,57,false,7.7);
      limb(16,20,31,11,44,1,false,7);bulb(44,1,1.1);
      pin(15,21,4);boot(2,60)
    }else{
      limb(10,16,26,25,42,30,true,7.7);
      torso(26,10,1.25);helmet(30,1,.54);
      limb(9,14,22,27,39,32,false,7.8);
      limb(30,13,43,18,58,19,true,6.2);bulb(59,19,1.2);
      limb(26,15,38,24,51,31,false,6.4);bulb(51,31,1.1)
    }
  }
  function fork(parts){
    // Braced stance. The extension and its active tips stay attached to
    // the source nodes, so a retracting tool never looks like a hit.
    const body=parts.find(p=>[44,45].includes(p.id));
    const tip=parts.find(p=>p.id===48||p.id===46);
    const ready=body.id===44,x=ready?21:27;
    limb(24,1,38,13,34,31,true,7.1);boot(34,34,true);
    torso(x,-17,ready?-.25:.15);
    limb(23,2,15,14,7,31,false,7.7);boot(7,34);
    limb(x+4,-11,x+8,-3,x+2,2,true,6.3);
    helmet(x,-26);
    if(ready)limb(16,-11,10,-4,14,4,false,7);
    else{
      limb(x-4,-12,x+6,-13,45,-12,false,6.4);
      const end=tip?tip.x+(tip.id===48?24:8):54;
      line([44,-12,end,-12],ink,3.3);line([44,-12,end,-12],steel,1.9);
      for(let i=46;i<end-1;i+=4)line([i,-13,i,-11],dark,.7);
      if(tip){
        for(let s of [-1,1]){
          panel([end-4,-12,end+1,-12+s*4.2,end+10,-12+s*3,end+2,-12+s*2.7,end,-12],shine);
          bulb(end+9,-12+s*3,.65)
        }
        pin(end-2,-12,1.6)
      }
    }
    pin(x-4,-12,3.6)
  }
  function aboutFace(id){
    // A short front-facing assembly between left and right poses.
    if(id===223||id===224){
      place(-23,42,0,()=>tracks(15));
      panel([-14,39,-16,13,-9,4,9,4,16,13,14,39,9,43,-9,43],steel);
      for(let i=0;i<3;i++)line([-11,29+i*4,11,29+i*4],ink,2);
      pin(0,20,7);oval(0,20,4,4,ink);bulb(0,20,1.3);
      line([-7,8,7,8],trim,1);return
    }
    const dino=id===225||id===226;
    for(let side of [-1,1]){
      c.save();c.scale(side,1);
      limb(3,31,dino?13:6,46,dino?10:6,dino?64:60,false,7);
      boot(dino?10:5,dino?67:63);
      limb(6,14,12,22,10,dino?24:34,false,dino?4:6);
      if(!dino)bulb(10,34,.8);
      c.restore()
    }
    torso(0,10);oval(0,7,8.5,7.2,shine);
    panel([-8,6,-3,7,0,8,3,7,8,6,6,12,0,15,-6,12],shadow);
    line([-6,8,0,9,6,8],trim,1);bulb(0,9,.8);
    for(let i=-2;i<=2;i++)line([i,11,i,13],light,.36)
  }
  function plan(parts){
    const find=(...ids)=>parts.find(p=>ids.includes(p.id));
    const jump=find(37,38,39);
    if(jump)return {root:jump,code:1,hidden:[jump],draw:()=>leap(jump.id)};
    const stance=find(43);
    if(stance&&find(44,45))return {root:stance,code:1,hidden:parts.filter(p=>p.id>=43&&p.id<=48),draw:fork};
    const pivot=find(194,199,223,224,225,226);
    if(pivot){
      const hidden=parts.filter(p=>[194,190,199,223,224,225,226].includes(p.id));
      const code=pivot.id>=225?2:pivot.id>=223?3:1;
      const x=(Math.min(...hidden.map(p=>p.x))+Math.max(...hidden.map(p=>p.x+p.w)))/2;
      return {root:{...pivot,x,flip:false},code,hidden,draw:()=>aboutFace(pivot.id)}
    }
    const cy=find(0,1,2,4,5,6,93),leg=find(3,184,185);
    if(cy&&(cy.id!==93||leg)){
      return {root:cy,code:1,hidden:leg?[cy,leg]:[cy],draw:()=>cyborg(cy.id===93?leg.id:cy.id)}
    }
    const crawler=find(15,16,17),turret=find(18,19);
    if(crawler&&turret)return {root:crawler,code:3,hidden:parts.filter(p=>[15,16,17,18,19,20,54,55,56,62].includes(p.id)),draw:tank};
    const legs=find(9,10,11,12,13,14),jaw=find(125,126,127,77,78),tail=find(8,75);
    if(legs&&jaw&&tail)return {root:legs,code:2,hidden:parts.filter(p=>[7,8,9,10,11,12,13,14,74,75,76,77,78,125,126,127].includes(p.id)),draw:reptile};
    return null
  }
  function paint(context,rig){
    const p=rig.root;
    c=context;c.save();c.lineJoin='round';c.lineCap='round';
    c.translate(p.x+(p.flip?p.w:0),p.y);if(p.flip)c.scale(-1,1);
    const parts=rig.hidden.map(o=>({...o,x:p.flip?p.x+p.w-o.x-o.w:o.x-p.x,y:o.y-p.y}));
    steel=grad(0,-6,0,8,'#fdf8de','#bbd9dc','#4e7489','#8bb0bb','#3f637b');
    shine=grad(-4,-7,2,6,'#6591ad','#f9f9e3','#cae1da','#6d8da6','#283b54');
    shadow=grad(0,-10,0,10,'#143146','#506977','#182d42','#071423');
    copper=grad(-1,-1,1,2,'#f6d08b','#fe7942','#c4411b','#70261e');
    rig.draw(parts);c.restore()
  }
  // The handbook uses the same assemblies and paint as the live renderer.
  function exhibit(canvas,form){
    let ctx=canvas.getContext('2d'),model=[
      [[93,-16,-63],[3,-6,-32]],
      [[10,-23,-30,48],[8,-45,-22],[7,-12,-43],[74,-30,-29],[125,0,-61]],
      [[17,-23,-13,48],[18,-14,-55],[54,9,-36]]
    ][form-1].map(([id,x,y,w=32])=>({id,x,y,w}));
    ctx.save();ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.translate(canvas.width*.5,canvas.height*.9);
    let scale=Math.min(canvas.width/92,canvas.height/82);ctx.scale(scale,scale*1.03);
    if(form===2)ctx.translate(7,0);
    paint(ctx,plan(model));ctx.restore()
  }
  return {plan,paint,exhibit}
})();
