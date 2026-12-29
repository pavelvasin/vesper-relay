'use strict';
// All decoration lives outside the simulation. Every room owns its visual seed.
// The same material coordinates are used by the screen graph and scrolling mode.
const Terrain=(()=>{
  const {sin,cos,min,max,abs,PI,floor}=Math,tau=PI*2;
  const sheets={},halo=new Map();
  let revision=0;
  const ready=Promise.all(Object.entries({banks:'assets/banks.png',decks:'assets/decks.png',
    strata:'assets/strata.png',flora:'assets/flora.png',landmarks:'assets/landmarks.png'}).map(([name,path])=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{sheets[name]=image;revision++;resolve(true)};
    image.onerror=()=>resolve(false);
    image.src=path
  })));
  const foliage=[[22,0,387,414],[400,0,839,405],[845,0,1254,403],
    [0,415,416,826],[420,419,834,816],[836,406,1254,820],
    [0,838,406,1221],[410,860,846,1205],[858,835,1254,1220]];
  const structures=[[1,74,768,424],[771,12,1535,423],[2,488,765,983],[769,510,1536,988]];
  // Source row: top, walking surface, last pixel, design width.
  const rows=[[41,105,280,786],[298,345,514,790],[533,592,761,809],[767,844,1016,761],
    [94,101,215,752],[341,347,467,765],[590,597,712,698],[825,846,1000,818]];
  const light=['#6fffe1','#65e9cb','#ffab72','#f3a1ff','#7eefff','#ff792e','#ffcf86','#75efc2'];
  function material(r){
    if(r.zone==='marsh')return r.id>=20&&r.id<=23?2:r.id===1||r.id===129?0:r.id%2;
    return {city:4,forge:5,cave:3,kheops:6}[r.zone]
  }
  function sprite(c,img,coords,x,y,w,h,flip=false,opacity=1,rot=0,ax=.5,ay=1){
    if(!img)return;
    const [l,t,r,b]=coords;
    c.save();c.globalAlpha*=opacity;c.translate(x,y);if(rot)c.rotate(rot);
    if(flip)c.scale(-1,1);
    c.drawImage(img,l,t,r-l,b-t,-w*ax,-h*ay,w,h);c.restore()
  }
  function plant(c,id,x,y,w,h,flip=false,opacity=1,rot=0){
    sprite(c,sheets.flora,foliage[id],x,y,w,h,flip,opacity,rot,.5,id<3?0:1)
  }
  function prop(c,id,x,y,w,h,opacity=1,flip=false){
    sprite(c,sheets.landmarks,structures[id],x,y,w,h,flip,opacity)
  }
  function fill(c,x,y,w,h,a,b){
    const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);
    c.fillStyle=g;c.fillRect(x,y,w,h)
  }
  function flare(c,x,y,r,col,p=1,h=r){
    if(p<=.001||r<.1||h<.1)return;
    if(!halo.has(col)){
      const s=document.createElement('canvas');s.width=s.height=112;
      const a=s.getContext('2d'),g=a.createRadialGradient(56,56,0,56,56,56);
      g.addColorStop(0,col);g.addColorStop(.16,col+'ad');g.addColorStop(.46,col+'3d');g.addColorStop(1,col+'00');
      a.fillStyle=g;a.fillRect(0,0,112,112);halo.set(col,s)
    }
    const f=c.globalAlpha;c.globalAlpha*=min(p,1);
    c.drawImage(halo.get(col),x-r,y-h,r*2,h*2);c.globalAlpha=f
  }
  function strip(c,m,left,y,right,offset=0,sy=1,ceiling=false){
    if(right<=left)return;
    const img=m<4?sheets.banks:sheets.decks;
    const [a,b,d,len]=rows[m],k=len/1536*sy;
    c.save();c.translate(0,y);if(ceiling)c.scale(1,-1);
    c.beginPath();c.rect(left,-(b-a)*k,right-left,(d-a)*k);c.clip();
    if(!img){
      fill(c,left,0,right-left,65,'#213344','#09111d');
      c.fillStyle=light[m];c.fillRect(left,0,right-left,1.2)
    }else{
      const first=floor((left+offset)/len);
      for(let i=first;i*len-offset<right;i++){
        c.save();c.translate(i*len-offset,0);
        if(i%2){c.translate(len,0);c.scale(-1,1)}
        c.drawImage(img,0,a,1536,d-a,-.2,(a-b)*k,len+.4,(d-a)*k);
        c.restore()
      }
    }
    c.restore()
  }
  // Sample the same wall across adjacent steps so the underlying strata stay continuous.
  function wall(c,m,left,y,right,bottom,offset,size=324,opacity=1){
    if(!sheets.strata||bottom<=y)return;
    const i=m===3?1:m===4?3:m>=5?2:0,l=(i%2)*627+3,t=floor(i/2)*627+3;
    c.save();c.beginPath();c.rect(left,y,right-left+.3,bottom-y);c.clip();c.globalAlpha*=opacity;
    for(let j=floor((left+offset)/size);j*size-offset<right;j++){
      for(let k=floor((y+offset)/size);k*size-offset<bottom;k++){
        c.save();c.translate((j+(j%2?1:0))*size-offset,(k+(k%2?1:0))*size-offset);
        c.scale(j%2?-1:1,k%2?-1:1);
        c.drawImage(sheets.strata,l,t,621,621,-.2,-.2,size+.4,size+.4);c.restore()
      }
    }
    c.restore()
  }
  function shelf(c,m,x,y,end,bottom,offset){
    if(y>=bottom)return;
    const width=end-x,h=bottom-y,organic=m<4;
    c.save();c.beginPath();c.rect(x-.23,y-42,width+.46,h+43);c.clip();
    fill(c,x-.23,y+3,width+.46,h,organic?'#102321':'#11202e','#071020');
    if(h>48)wall(c,m,x-.23,y+4,end,bottom,offset,organic?348:246,.84);
    strip(c,m,x-.23,y,end+.23,offset,organic?1.04:.93);
    fill(c,x,y+19,width,max(10,h-18),'#04121d00','#02111cca');
    c.restore()
  }
  function ledge(c,r,m,x,end,under,top){
    const mat=m<3?7:m,edge=max(62,top),depth=under-edge;
    if(depth<=0)return;
    c.save();c.beginPath();c.rect(x,edge,end-x,depth+5);c.clip();
    fill(c,x,edge,end-x,depth,'#040d1a','#182634');
    wall(c,m,x,edge,end,under,r.id*47,245);
    fill(c,x,edge,end-x,depth,'#0c0b1933','#0c0b19ce');
    strip(c,mat,x,under,end,r.id*47,clamp(depth/(m===3?96:76),.32,1.13),true);
    c.restore()
  }
  function haze(c,x,y,w,h,col,alpha){
    c.save();c.globalCompositeOperation='screen';flare(c,x,y,w,col,alpha,h);c.restore()
  }
  function shaft(c,x,y,w,len,slant,color,strength){
    c.save();c.translate(x,y);c.transform(1,0,slant,1,0,0);c.globalCompositeOperation='screen';
    const g=c.createLinearGradient(-w,0,w,0);g.addColorStop(0,color+'00');
    g.addColorStop(.41,color+'a0');g.addColorStop(.6,color);g.addColorStop(1,color+'00');
    c.fillStyle=g;c.globalAlpha*=strength;c.fillRect(-w,0,w,len);
    c.fillRect(0,0,w,len);c.restore()
  }
  function landscape(c,r){
    const m=material(r),id=r.id,rand=rng(4137+id*977);
    if(m<3){
      // Group silhouettes at the edges, leaving the walking line legible.
      const sun=260+rand()*642,slant=-.6+rand()*.38;
      for(let i=0;i<9;i++)shaft(c,sun+rand()*357-144,5,6+rand()**2*60,450,slant,m===2?'#ffd986':'#ffe198',.023+rand()*.06);
      haze(c,sun,130,248,200,m===2?'#ffd384':'#ffe4aa',.18);
      haze(c,sun-126,337,461,69,m===2?'#fa9274':'#8bffe9',.21);
      if(id===10||id===11){
        prop(c,0,id===10?580:298,411,745,304,.85,id===11);
        fill(c,0,136,1000,310,'#04212911','#08282c86')
      }
      if(id===25)prop(c,1,880,430,638,318,.85);
    }else if(m===3){
      fill(c,0,0,1000,440,'#120928f0','#29123989');
      wall(c,m,0,55,1000,451,id*81,655,.52);
      for(let i=0;i<5;i++){
        const w=108+rand()*143;
        plant(c,8,rand()*1000,480,w,w*.75,i%2===0,.32)
      }
      fill(c,0,70,1000,362,'#080c24c4','#370d5d50');
      for(let x of [21,903,493])haze(c,x,150+rand()*210,214,167,'#ba3bff',.27);
      for(let i=0;i<3;i++)shaft(c,787-241*i,10,31+rand()*40,432,-.34,'#f098ff',.07)
    }else if(m===4){
      const interior=[29,30,31,32,33,48,49,50,51,52,61,62,64,65,66,67,71].includes(id);
      fill(c,0,0,1000,449,'#0c1b45a1','#021e36b0');
      if(interior){
        const center=id===71?509:id===29?498:356+rand()*262;
        wall(c,m,0,30,1000,450,id*117,422+id%5*55,.78);
        if(id%3===0&&id!==30){
          for(const x of [center-275,center+275])prop(c,1,x,408,558,271,.85)
        }else prop(c,1,center,413,682+id%5*66,320+id%4*35,.98);
        fill(c,0,0,1000,451,'#041e338e','#000f2a98');
        haze(c,center,188,123,107,'#18fff3',.26);
        for(const dx of [-147,146])shaft(c,center+dx,12,19,430,-.05,'#12ffef',.1)
      }else{
        prop(c,1,rand()>.45?965:35,432,686,342,.5);
        haze(c,470,369,505,144,'#37a6fc',.23)
      }
    }else if(m===5){
      fill(c,0,0,1000,448,'#130d1bc0','#6b140b88');
      if(id%4===0)wall(c,5,0,40,1000,450,id*197,508,.62);
      for(let i=0;i<3;i++){
        const x=(i-.22)*400+rand()*206;
        prop(c,2,x,409,574,251+rand()*197,.84,i%2===0)
      }
      fill(c,0,0,1000,445,'#14082183','#23131c94');
      for(let i=0;i<6;i++)haze(c,rand()*1000,381,120+rand()*56,38+rand()*116,'#ff4306',.49);
      if(id>90)strip(c,5,0,95,1000,id*37,.54,true)
    }else{
      fill(c,0,0,1000,441,'#190b32b5','#2605254c');
      for(let i=0;i<180;i++){
        const x=rand()*1000,y=rand()*303+50;
        flare(c,x,y,.9+rand()*1.7,'#ffeabc',.45+rand()*.5)
      }
      const x=244+rand()*545,y=119+rand()*42;
      haze(c,x,y,164,164,'#ee6c61',.48);
      const g=c.createRadialGradient(x,y,28,x,y,51);
      g.addColorStop(0,'#160e21');g.addColorStop(.94,'#360e28');g.addColorStop(.97,'#ffae73');g.addColorStop(1,'#ffd889');
      c.fillStyle=g;c.beginPath();c.arc(x,y,51,0,tau);c.fill();
      for(const side of [-1,1])prop(c,3,x+side*290,421,489,244,.55);
      prop(c,3,x,422,701,328,.84);
      fill(c,0,83,1000,364,'#290d2a6a','#130d26b1');
      haze(c,x,191,55,51,'#ff9b38',.34)
    }
  }
  function make(r){
    const id=r.id,m=material(r),rand=rng(2783321+id*937),plants=[],pools=[],motes=[],drops=[];
    const put=(i,x,y,w,h,front=false,opacity=1)=>plants.push({i,x,y,w,h,front,opacity,phase:rand()*tau,flip:rand()>.5});
    if(m<2){
      for(const s of [1,-1]){
        const edge=s===1?0:1000;
        put(2,edge+s*(136+rand()*115),28,165+rand()*116,85+rand()*98,false,.62);
        const leaf=id%3===0?1:0;
        put(s>0?leaf:(leaf+1+floor(rand()*2))%3,edge+s*(rand()*71-7),11,178+rand()*139,149+rand()*123,false,.98);
        if(id%2===(s>0?1:0))put(1,edge+s*194,23,233,132)
      }
    }
    if(m<=3){
      for(const [a,b,y] of r.decks){
        const len=b-a;
        if(id===7){
          if(y<=401){
            const dir=a<500?1:-1,x=dir>0?b:a;
            put(7,x-dir*19,y+17,98+rand()*30,42+rand()*9);
            put((a+b)%3===0?6:dir>0?3:4,x-dir*33,y+10,78+rand()*28,36+rand()*40)
          }
          continue
        }
        if(len<43||y>435)continue;
        for(const l of [true,false]){
          const x=l?a:b,dir=l?1:-1;
          const w=min(len*.39,(x===0||x===1000?112:45)+rand()*68);
          if(m===3){
            if(w>31)put(8,x+dir*.24*w,y+3,w,(.39+rand()*.5)*w,false,.86);
            continue
          }
          // The silhouettes next to a jump are deliberately short.
          put(7,x+dir*.19*w,y+8,w,w*.48,false,.82);
          put(m===2?4:l?3:[3,4,5][id%3],x+dir*.2*w,y+6,w*.89,w*(.48+rand()*.4));
          if(len>170)put(rand()<.53?5:6,x+dir*w*.6,y+5,w*.53,w*.44);
          if(x===0||x===1000)put(m===2?4:l?4:3,x+dir*8,y+36,w*.9,min(w*.52,95),true)
        }
        if(len<150)continue;
        for(let j=0;j<floor(len/(m===3?247:164));j++){
          const x=a+(j+.6+rand()*.44)*len/(floor(len/(m===3?247:164))+.4);
          const h=21+rand()**2*49;
          put(m===3?8:m===2?4:[3,5,3,6,4,5][floor(rand()*6)],x,y+5,h*(.94+rand()*.63),h,false,.95);
          if(m!==3)put(3,x-22,y+5,h*.87,h*.63,false,.94)
        }
        if(len>=229&&m!==3){
          const w=min(len*.48,118+rand()*134),x=a+len*(.43+rand()*.16);
          pools.push({x:x-w*.5,y:y-3,w,h:7+rand()*5,deep:false});
          if(len>730)pools.push({x:a+len*.72,y:y-2,w:len*.12,h:8,deep:false})
        }
      }
      if(id===7)pools.push({x:191,y:405,w:612,h:58,deep:true});
      if(m<3)for(const [a,b] of r.holes)if(b-a>33)pools.push({x:a-3,y:414,w:b-a+6,h:52,deep:true});
      for(const {x,y,w,deep} of pools)if(deep){
        for(const s of [1,-1]){
          const start=x+(s<0?w:0);
          put(7,start-s*17,y+36,125,58,true);
          put(7,start+s*12,y+50,78,56,true);
          put(s>0?5:3,start-s*18,y+12,75,51,true)
        }
      }
    }
    for(let i=0;i<(m===5?89:65);i++){
      const x=rand()*1000,fly=m<2&&i<22,l=KGround(r,x);
      motes.push({x,y:fly?min(l,414)-27-rand()*177:rand()*354+77,
        fly,phase:rand()*tau,rate:.41+rand()*.91,r:.47+rand()**2*1.58,v:rand()*53})
    }
    return {id,m,plants,pools,motes,drops,last:0,step:null,canvas:null}
  }
  function foliagePass(c,scene,p,t,front){
    for(const a of scene.plants){
      if(a.front!==front)continue;
      const fixed=a.i===7||a.i===8,near=a.i>=3&&a.i<7&&abs(p.y-a.y)<64;
      const nudge=near?max(0,1-abs(p.x-a.x)/(a.w*.47+22)):0;
      const gust=sin(t*.9+a.phase+a.x*.01)+.5*sin(t*2.19+a.x*.013);
      const angle=pref.calm||fixed?0:gust*(a.i<3?.023:.036)+nudge*nudge*(p.dir*(p.stride||0)*.32);
      plant(c,a.i,a.x,a.y,a.w,a.h,a.flip,a.opacity,angle);
      if(a.i===6)haze(c,a.x,a.y-a.h*.67,a.w*.47,a.h*.5,'#ff972d',.26+.1*sin(t*2.3+a.phase))
    }
  }
  function air(c,scene,t,cam=0){
    const {m,motes}=scene;
    c.save();c.globalCompositeOperation='lighter';
    for(const a of motes){
      const f=a.phase+t*a.rate;
      if(a.fly){
        const x=((a.x-cam*a.rate+36)%1072+1072)%1072-36+sin(f*1.51)*23+cos(f*3.23)*6,y=a.y+cos(f)*18+sin(f*2.9)*6;
        const v=.09+.91*(.5+.5*sin(f*2.9+sin(3.7*f)))**3;
        if(a.r>1.25){
          const span=Math.sin(f*39)*a.r*1.44;
          for(const s of [-1,1])flare(c,x+s*span,y-a.r,a.r*1.2,'#ffeebc',.24*v,a.r*.58)
        }
        flare(c,x,y,11+a.r*4,'#ffb332',v*.7);
        flare(c,x,y,2.2*a.r,'#fff4ae',v);
        c.fillStyle='#fffed7';c.globalAlpha=.15+.8*v;
        c.beginPath();c.ellipse(x,y,a.r*.85,a.r*.59,f,0,tau);c.fill();c.globalAlpha=1
      }else{
        const x=(((a.x-cam-t*(5+9*a.rate))%1024)+1024)%1024-12+6*sin(f*2.4);
        const progress=((a.y+t*a.v*(m===5?1.4:.26))%355)/355;
        const y=429-355*progress;
        const col=m===5?'#ff741e':m===3?'#fd80ff':m===4?'#85dbff':'#ffe6ab';
        const p=(.27+.21*cos(f*3.24))*sin(PI*progress);
        flare(c,x,y,a.r*1.38,col,p*1.9,m===5?a.r*3.7:a.r*1.5)
      }
    }
    c.restore()
  }
  function leaves(c,scene,t){
    if(scene.m>2)return;
    for(let i=0;i<6;i++){
      const p=(t*(.056+i*.009)+i*.27)%1,f=i*23+t*(1.6+i*.13);
      const x=(scene.id*97+i*299)%1067+sin(f)*38-91*p,y=62+p*338+cos(f*2)*6;
      c.save();c.translate(x,y);c.rotate(.35+cos(f)*.87);
      c.scale(.46+i*.06,(.42+i*.05)*cos(f*2.2));
      c.globalAlpha=sin(p*PI)*.84;
      c.beginPath();c.moveTo(-7,0);c.bezierCurveTo(-3,-4,0,-4,8,0);c.quadraticCurveTo(1,4,-7,0);
      c.fillStyle=i%2?'#e7a34b':'#89bd5e';c.fill();
      c.beginPath();c.moveTo(-7,0);c.quadraticCurveTo(-1,-.7,6,0);c.strokeStyle='#fff0a5';c.lineWidth=.82;c.stroke();c.restore()
    }
  }
  function poolShape(c,w,h,deep){
    c.beginPath();
    if(deep)c.rect(0,-1,w,h+2);
    else{
      // Different shore on each side, with isolated patches of wet stone.
      const rim=(i,s)=>{
        const u=i/36;
        return [w*u,h*(.4+sin(PI*u)**.55*(s*(.305+.055*sin(i*2.7)+.053*cos(i*.85))+.04*sin(i*1.7)))]
      };
      c.moveTo(0,h*.4);
      for(let i=1;i<=36;i++)c.lineTo(...rim(i,1));
      for(let i=35;i>=0;i--)c.lineTo(...rim(i,-1));
      c.closePath()
    }
  }
  function ripples(c,w,h,t,deep){
    c.save();c.globalCompositeOperation='lighter';
    // Fine wavelets in patches of reflected sky. Narrow ripples near the rear bank.
    const bands=deep?8:3;
    for(let j=0;j<bands;j++){
      const f=j*45.33+w;
      const base=w*(.5+.43*sin(f))+.02*w*sin(t*.6+f);
      const col=j%3===0?'#ffde90':'#87ffea';
      const d0=(j*.419+.22)%1;
      if(deep)flare(c,base,d0*h,28+26*cos(2*f)**2,col,.12,27);
      for(let i=0;i<(deep?13:5);i++){
        const q=f+i*27.38,phase=t*(1.5+sin(q)*.49)+q;
        const d=deep?(d0+.27*sin(q)+.03*sin(phase)):.46+.26*sin(q);
        const L=(1.2+14*sin(q*2)**2)*(.67+max(d,0));
        const b=base+(deep?32:15)*cos(q*3)+5*sin(phase);
        const a=(.35+.34*cos(phase*1.52))*(1-d*.56);
        flare(c,b,d*h,L,col,a,deep?.62+max(0,d):.66)
      }
    }
    if(deep)for(let i=0;i<5;i++){
      const u=(t*(.48+.08*i)+.37*i)%1,x=(.09+.81*((i*.42+.37)%1))*w,y=(.13+.57*((i*.79)%1))*h;
      c.globalAlpha=.71*(1-u)**2;c.lineWidth=.84;c.strokeStyle='#a9f5ef';
      c.beginPath();c.ellipse(x,y,1+u*27,.25+u*5,0,0,tau);c.stroke();
      if(u<.24)flare(c,x,y-34*u*(1-u*4),1.3,'#e1fff5',1,2.3)
    }
    c.restore()
  }
  function water(c,scene,t,source){
    const {a:s,e:tx,f:ty}=c.getTransform();
    for(const {x,y,w,h,deep} of scene.pools){
      if((x+w)*s+tx<0||x*s+tx>source.width)continue;
      const samples=deep?36:11,reflect=deep?192:88;
      // Snapshot only the narrow band above the pool. No CPU pixel readback.
      if(!scene.canvas){
        const el=scene.canvas=document.createElement('canvas');el.width=1344;el.height=192
      }
      const layer=scene.canvas.getContext('2d'),u=min(1344,Math.ceil(w*1.6));
      layer.clearRect(0,0,u,192);
      layer.drawImage(source,x*s+tx,(y-reflect)*s+ty,w*s,reflect*s,0,0,u,192);
      c.save();c.translate(x,y);
      poolShape(c,w,h,deep);c.clip();
      fill(c,0,-1,w,h+2,deep?'#063f4c':'#144851','#041625');
      c.globalAlpha=deep?.63:.73;
      for(let j=0;j<samples;j++){
        const d=j/samples;
        const sway=sin(j*1.4+2.7*t)+.68*cos(j*.65-2.1*t);
        const wave=deep?d*9:1.6;
        const h1=h/samples;
        c.drawImage(scene.canvas,0,192-(j+1)*192/samples,u,192/samples,
          sway*wave-(deep?16:3),d*h,w+(deep?32:6),h1+.3)
      }
      c.globalAlpha=1;
      fill(c,0,0,w,h,'#31d9ca13',deep?'#031428ee':'#0c1a29a5');
      ripples(c,w,h,t,deep);
      c.restore();
      c.save();c.translate(x,y);
      c.strokeStyle=deep?'#aaffea77':'#b9eed75e';c.lineWidth=deep?1:.58;
      if(deep){
        c.beginPath();c.moveTo(0,0);
        for(let j=0;j<=w;j+=3)c.lineTo(j,.87*sin(t*2.1+j*.089)+.32*sin(j*.37-t*3));
      }else poolShape(c,w,h,false);
      c.stroke();c.restore()
    }
  }
  function contact(c,scene,p,t){
    const drops=scene.drops;
    const reset=t<scene.last||abs(t-scene.last)>.22;
    const step=floor((p.odometer||0)/([0,54,66,39][p.form]||54));
    if(reset){drops.length=0;scene.step=step}
    if(!p.air&&!p.jet&&!p.swing&&scene.step!=null&&(step!==scene.step||scene.airborne)){
      const x=p.x+(p.form===3?-45:26)*p.dir,y=p.y;
      const pool=scene.pools.find(a=>x>=a.x&&x<=a.x+a.w&&abs(a.y-y)<(a.deep?24:13));
      const wet=!!pool,level=pool?.deep?pool.y+1:y;
      const rand=rng(scene.id*873+step*1231);
      if(wet)drops.push({start:t,x,y:level,wet,ring:true});
      if(wet||scene.m<4||p.form===3)for(let j=0;j<(wet?10:6);j++){
        drops.push({start:t,x,y:level,wet,dx:-p.dir*(30+rand()*86),dy:-(wet?46:24)-rand()*(wet?91:63),r:.5+rand()*1.1})
      }
    }
    scene.airborne=p.air||p.swing;scene.step=step;scene.last=t;
    for(let i=drops.length-1;i>=0;i--){
      const a=drops[i],dt=t-a.start;
      if(dt>.5){drops.splice(i,1);continue}
      if(a.ring){
        c.save();c.beginPath();c.ellipse(a.x,a.y,2+dt*78,.1+dt*9,0,0,tau);c.lineWidth=.95;
        c.globalAlpha=.78*(1-2*dt);c.strokeStyle='#a7fff1';c.stroke();c.restore()
      }else{
        const x=a.x+dt*a.dx,y=a.y+a.dy*dt+319*dt*dt;
        if(y<a.y)flare(c,x,y,a.r*1.55,a.wet?'#c6fcff':scene.m<3?'#c28b4a':light[scene.m],1-2*dt,a.r*(a.wet?2.7:1.5))
      }
    }
  }
  function behind(c,scene,p,t){
    const f=pref.calm?0:t;
    if(scene.m<3){
      for(let i=0;i<3;i++){
        const x=i*393+84+sin(f*.27+i*1.37)*86;
        haze(c,x,371+sin(f*.42+i)*10,284,31,scene.m===2?'#ffd896':'#82efcb',.11)
      }
    }
    foliagePass(c,scene,p,f,false);air(c,scene,f)
  }
  function front(c,scene,p,time){
    const t=pref.calm?0:time;
    if(scene.pools.length)water(c,scene,t,c.canvas);
    if(!pref.calm){contact(c,scene,p,t);leaves(c,scene,t)}
    foliagePass(c,scene,p,t,true)
  }
  return {ready,material,make,landscape,prop,plant,strip,shelf,ledge,behind,front,air,water,wall,haze,flare,get revision(){return revision}}
})();
