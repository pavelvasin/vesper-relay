'use strict';
// Art is stored in transparent sheets. Each movable link has two measured joint
// centres. Solve the skeleton in stage coordinates before placing the artwork.
const Armor=(()=>{
  const {PI,sin,cos,abs,min,max,hypot,atan2}=Math,tau=PI*2;
  const ice='#80ffff',fire='#ff762f',steel='#364752';
  const sheets=[
    ['rider',[[24,17,380,353],[450,5,803,409],[857,65,1219,377],[86,418,329,812],[516,419,715,814],[832,488,1254,763],[94,833,328,1245],[524,832,717,1254],[837,931,1226,1176]]],
    ['chassis',[[0,75,415,341],[433,166,816,323],[831,70,1254,369],[2,522,420,714],[499,417,742,833],[837,471,1254,789],[0,921,414,1148],[422,920,827,1144],[831,955,1254,1108]]],
    ['fauna',[[0,7,411,395],[413,67,826,365],[827,44,1254,343],[0,427,419,785],[417,424,818,789],[822,416,1254,798],[0,819,419,1218],[419,796,823,1210],[821,800,1254,1254]]],
    ['imperial',[[7,0,408,415],[438,0,792,413],[820,61,1254,301],[0,425,419,754],[419,418,831,779],[833,372,1254,791],[0,785,416,1254],[417,783,828,1239],[830,791,1254,1254]]]
  ];
  const atlas=[],tints=new Map();
  // Contours are in hundredths of the source rectangle. Keep the sockets
  // overlapping so a rotating claw or heel never exposes a seam.
  const cutouts={
    18:[[36,[0,48,20,41,39,43,47,51,42,64,26,71,18,74,60,83,58,100,0,100]],
        [37,[0,0,100,0,100,100,57,100,55,79,46,71,27,66,18,49,0,59]]],
    19:[[38,[0,0,100,0,100,67,81,63,71,70,62,77,50,73,31,75,20,84,0,77]],
        [39,[28,64,32,51,45,46,62,58,72,72,72,100,44,97,38,81,37,70]],
        [40,[71,70,74,61,90,65,97,85,98,100,72,100]]],
    20:[[41,[0,0,100,0,100,100,89,100,83,81,74,62,55,66,32,57,24,52,0,50]],
        [42,[39,55,53,43,64,43,65,53,55,62,65,79,83,85,85,100,59,100,53,79,45,73]],
        [43,[0,61,19,59,25,41,31,39,38,49,32,57,27,75,15,74,12,83,17,100,0,100]]],
    24:[[44,[0,0,100,0,100,44,82,46,71,54,50,61,29,67,19,66,0,58]],
        [45,[45,65,49,50,70,48,86,53,100,71,100,100,49,100]],
        [46,[27,65,34,56,41,65,45,100,31,100]],
        [47,[0,61,15,51,26,59,18,95,0,100]]]
  };
  function split(id,tile){
    for(const [part,points] of cutouts[id]||[]){
      const w=tile.width,h=tile.height,bit=document.createElement('canvas');bit.width=w;bit.height=h;
      const x=bit.getContext('2d');x.beginPath();
      for(let i=0;i<points.length;i+=2)x.lineTo(w*points[i]/100,h*points[i+1]/100);
      x.closePath();x.clip();x.drawImage(tile,0,0);atlas[part]=bit
    }
  }
  function prepare(count){
    return Promise.all(sheets.slice(0,count).map(([name,rects],index)=>GameArt.load(name,image=>{
      for(const [j,[x,y,r,b]] of rects.entries()){
        const tile=document.createElement('canvas');tile.width=r-x;tile.height=b-y;
        tile.getContext('2d').drawImage(image,x,y,r-x,b-y,0,0,r-x,b-y);
        atlas[index*9+j]=tile;split(index*9+j,tile)
      }
    })))
  }
  function plate(index,tint){
    const tile=atlas[index];if(!tile||!tint)return tile;
    const key=index+tint;
    if(!tints.has(key)){
      const copy=document.createElement('canvas');copy.width=tile.width;copy.height=tile.height;
      const x=copy.getContext('2d');x.drawImage(tile,0,0);x.globalCompositeOperation='source-atop';
      x.fillStyle=tint;x.fillRect(0,0,copy.width,copy.height);
      if(tints.size>=48)tints.delete(tints.keys().next().value);
      tints.set(key,copy)
    }
    return tints.get(key)
  }
  let c,v,t,accent,action,fraction,power,move,travel,phase,fold,shade;
  function at(x,y,angle,draw,sx=1,sy=sx){
    c.save();c.translate(x,y);if(angle)c.rotate(angle);if(sx!==1||sy!==1)c.scale(sx,sy);draw();c.restore()
  }
  function sprite(id,x,y,width,height,angle=0,ax=.5,ay=.5,tint=shade){
    const pic=plate(id,tint);if(!pic)return;
    at(x,y,angle,()=>c.drawImage(pic,-ax*width,-ay*height,width,height))
  }
  // a,b are source pivots relative to the atlas tile. Joint spacing stays exact even on bent limbs.
  function bone(id,a,b,x,y,X,Y,width,tint=shade){
    const img=plate(id,tint);if(!img)return;
    const angle=atan2(b[1]-a[1],b[0]-a[0]);
    c.save();c.translate(x,y);c.rotate(atan2(Y-y,X-x));
    c.scale(hypot(X-x,Y-y)/hypot(b[0]-a[0],b[1]-a[1]),width/img.width);
    c.rotate(-angle);c.drawImage(img,-a[0],-a[1]);c.restore()
  }
  function rod(x,y,X,Y,w,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  function glow(x,y,r,color,alpha=.8){
    if(r<=0)return;
    const k=c.createRadialGradient(x,y,0,x,y,r);
    k.addColorStop(0,'#fffff4');k.addColorStop(.18,color);k.addColorStop(1,color+'00');
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=alpha;c.fillStyle=k;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
  }
  function circle(x,y,r,col,wide=0,h=r){
    c.beginPath();c.ellipse(x,y,r,h,0,0,tau);
    if(wide){c.lineWidth=wide;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
  }
  function piston(x,y,X,Y,w){
    rod(x,y,X,Y,w+3,'#060e17');rod(x,y,X,Y,w,'#475365');
    rod(x-1,y,X-1,Y,w*.33,'#c5cbca');rod(x,y,(x+X)/2,(y+Y)/2,w+1,'#383842')
  }
  function hinge(x,y,X,Y,a,b,bend=1){
    const u=X-x,w=Y-y,s=max(.01,hypot(u,w));
    const k=(a*a-b*b+s*s)/(s*2),h=Math.sqrt(max(0,a*a-k*k))*bend;
    return [x+(k*u+h*w)/s,y+(k*w-h*u)/s]
  }
  // Travel is signed distance relative to the supporting surface in rig units.
  // For exactly half a cycle, d(sole position)/d(travel) = -1.
  function contact(distance,length,other=false){
    const f=((distance/length+(other?.5:0))%1+1)%1;
    const u=f<.5?0:(f-.5)*2;
    const arc=sin(u*PI);
    return {x:f<.5?length*(.25-f):length*(-.25+.5*u-.16*sin(tau*u)),lift:arc*arc,angle:sin(u*tau)*.42}
  }
  function leg(x,y,far,dino=false,enemy=false){
    const stride=dino?144:118;
    const foot=contact(travel,stride,far),tint=far?'#06152585':enemy?'#81210868':shade;
    const ankle=dino?22:10;
    let X=foot.x*move+(far?1:-1)*(14-11*move),Y=-ankle-foot.lift*move*(dino?35:29);
    if(v.air){X=far?-32:34;Y=far?-22:-38}
    if(v.swing){X=far?13:40;Y=far?-17:-36}
    const angle=v.air?(far?.48:-.2):foot.angle*move;
    if(dino){
      const heel=X-16+foot.lift*5,Yh=Y-14;
      const [k,u]=hinge(x,y,heel,Yh,37,34);
      piston(k,u,heel,Yh,12);piston(heel,Yh,X,Y,9);
      bone(7,[77,53],[89,379],k,u,heel,Yh,20,tint);
      bone(13,[181,64],[80,365],x,y,k,u,37,tint);
      sprite(14,X,Y,49,31,angle,.21,.25,tint)
    }else{
      const [k,u]=hinge(x,y,X,Y,43,44);
      piston(x,y,k,u,15);piston(k,u,X,Y,10);
      sprite(8,X,Y,43,30,angle,.23,.69,tint);
      bone(7,[77,53],[89,379],k,u,X,Y,24,tint);
      bone(6,[101,49],[88,359],x,y,k,u,30,tint);
      if(!far)glow(k,u,5,enemy?fire:accent,.54)
    }
    if(!v.air&&!v.swing&&foot.lift<.08)circle(X+7,0,22,'#00091365',0,2.6)
  }
  function sash(x,y,far=false){
    const amplitude=4+move*6;
    for(let j=0;j<2;j++){
      const px=[],py=[];
      for(let i=0;i<19;i++){
        const f=i/18;
        px.push(x-(54+move*41-j*14)*f);
        py.push(y+f*(37-move*32+j*14)+Math.sin(8*f-8*t+j)*amplitude*f)
      }
      c.beginPath();c.moveTo(x,y);
      for(let i=1;i<19;i++)c.lineTo(px[i],py[i]);
      for(let i=18;i>=0;i--)c.lineTo(px[i],py[i]+(1-i/19)*11);
      c.closePath();c.fillStyle=far?'#750e22':j?'#b93318':'#fa5925';c.fill();
      c.strokeStyle='#561d16';c.lineWidth=.9;c.stroke();
      for(let i=1;i<18;i++)rod(px[i-1],py[i-1],px[i],py[i],1,'#ffbd68')
    }
  }
  function beam(x,y,X,Y,col,w){
    const pts=[[x,y]];
    for(let i=1;i<=17;i++)pts.push([x+(X-x)*i/17,y+(Y-y)*i/17+sin(i*9.1+t*67)*sin(PI*i/17)*7]);
    c.save();c.globalCompositeOperation='lighter';
    for(let j=0;j<3;j++)for(let i=1;i<pts.length;i++)
      rod(...pts[i-1],...pts[i],w*[3,1,.24][j],[col+'31',col,'#fffadd'][j]);
    glow(X,Y,24,col);c.restore()
  }
  function arm(sx,sy,far){
    const sweep=cos(phase)*move*(far?1:-1),tint=far?'#09172c80':shade;
    const strike=!far&&['punch','fork','jupiter'].includes(action);
    let X=sx+16+sweep*35,Y=sy+56-abs(sweep)*9,theta=-.74;
    if(far&&move<.1){X+=25;Y-=18}
    if(v.air){X+=far?25:-35;Y-=18}
    if(strike){X+=power*63;Y-=power*55}
    if(!far&&action==='axe'){
      const a=-1.94+3.1*(.5-.5*cos(PI*min(1,fraction*1.34)));
      X+=(sx+76*cos(a)-X)*power;Y+=(sy+76*sin(a)-Y)*power;theta=a-.22;
    }
    if(v.hook>0||v.swing){X=sx+22;Y=sy-68}
    const [ex,ey]=hinge(sx,sy,X,Y,36,42,-1);
    piston(sx,sy,ex,ey,12);piston(ex,ey,X,Y,10);
    if(!far&&v.axe&&action==='axe'){
      sprite(5,X,Y,120,80,theta,.17,.44);
      if(fraction<.75){
        c.save();c.globalCompositeOperation='lighter';
        for(let j=0;j<3;j++){
          c.beginPath();c.arc(sx,sy,142+j*6,theta-.86*power,theta+.05);
          c.strokeStyle=['#72ffff20','#72ffee7a','#ebffffae'][j];c.lineWidth=5-j;c.stroke()
        }
        c.restore()
      }
    }
    bone(4,[74,52],[122,322],ex,ey,X,Y,26,tint);
    bone(3,[136,100],[132,341],sx,sy,ex,ey,36,tint);
    if(strike&&action==='fork'){
      piston(X,Y,210*power+X*(1-power),Y,8);
      for(let s of [-1,1]){rod(197*power+X*(1-power),Y,222*power+X*(1-power),Y+12*s,4,ice)}
    }
    if(strike&&action==='jupiter'){
      if(v.discharge>0){
        const f=1-v.discharge/3.24;
        for(let i=0;i<9;i++){
          const r=(i/9+f*3)%1*60,a=i*2.4+t*5;
          glow(X+cos(a)*r,Y+sin(a)*r,8,accent,.72)
        }
        glow(X,Y,12+41*f,ice)
      }else{
        const ray=v.animLength>2?sin(PI*max(0,(fraction-.794)/.206)):power;
        beam(X,Y,X+271*ray,Y-7,accent,6);glow(X,Y,36,ice)
      }
    }
    if(!far)glow(sx+1,sy,4,accent,.54)
  }
  function cyborg(){
    const attack=['axe','fork','jupiter','punch'].includes(action)?power:0;
    const bob=move*3.6*cos(2*phase),breath=sin(3.4*t)*1.1;
    const hipX=6*attack,hipY=-85+bob+fold*29+(v.air?6:0);
    const lean=6+move*8+attack*10+(v.stun>0?-11:0);
    const shoulder=hipY-40+breath+fold*15+attack*4;
    leg(hipX+4,hipY,true);
    arm(lean+8,shoulder+2,true);sash(lean-9,shoulder-21);
    leg(hipX-6,hipY,false);
    sprite(2,hipX,hipY-7,48,37,.05,.48,.55);
    sprite(1,hipX+lean*.7,shoulder+13,60,66,.04+lean*.005,.49,.5);
    const hx=lean+6+hipX,hy=shoulder-29+attack*3;
    piston(hipX+lean*.65,shoulder-9,hx-5,hy+8,14);
    sprite(2,hx-4,hy+15,27,13,.18);
    sprite(0,hx,hy,45,41,move*.04+attack*.1,.48,.55);
    glow(hx+14,hy+1,10,accent,.7);
    arm(lean-11,shoulder+2,false)
  }

  function raptor(){
    const bite=action==='bite'?power:0,flame=action==='flame'?power:0;
    const tail=action==='tail'?power:0,breath=sin(3*t)*1.8;
    const x=-20+17*bite,y=-76+move*4*cos(2*phase)+fold*24;
    const lunge=v.reach!=null&&v.reach>0;
    const hx=x+59+(32+(v.reach||0))*bite+9*move,hy=y-53+breath+(lunge?66:23)*bite-8*flame;
    leg(x+5,y,true,true);
    at(x,y-1,.13*move*sin(phase)-.16+.06*sin(3*t)+tail*.79,()=>{
      sprite(12,0,0,141,56,0,.95,.55);
      if(tail>0)beam(-125,0,-125-94*tail,-8,ice,5)
    });
    for(let s of [-1,1])piston(x+44+s*6,y-19,hx-4+s*6,hy+8,11);
    for(let i=1;i<5;i++)sprite(2,(x+42)*(1-i/5)+hx*i/5,(y-21)*(1-i/5)+hy*i/5,39,22,.29);
    sprite(11,x,y,117,76,.09+.05*cos(phase)*move,.21,.65);
    at(hx,hy,-.06+move*.13+sin(4*t)*.034+bite*.23,()=>{
      const open=.03+max(0,sin(4*t))*.07+.63*((lunge?bite*max(.05,1-10*max(0,fraction-.39)):bite)+flame);
      if(flame)beam(53,4,209*flame+55,3,fire,17);
      sprite(10,0,0,82,30,open,.14,.36);
      sprite(9,0,0,99,62,-open*.26,.22,.68);
      glow(36,-15,10,accent,.83);
      if(action==='hypno')for(let i=0;i<4;i++)circle(70+20*i*power,4,4+i*3,'#c98cff',2,9+i*7)
    });
    leg(x-3,y,false,true);
    glow(x,y,10,accent,.64)
  }
  function tank(){
    // Track coordinates run leftwards on the lower, load-bearing section.
    const a=v.angle||0,recoil=action==='cannon'||action==='torpedo'?power:0;
    const y=-85+move*1.15*sin(travel*.23)+fold*22+recoil*3;
    sprite(16,-5,y+8,127,68,0,.5,.68);
    at(12,y+4,a,()=>{
      sprite(17,-13*recoil,0,113,36,0,.12,.5);
      if(recoil>.5)glow(94-13*recoil,0,35*recoil,fire)
    });
    sprite(15,0,-39,173,83);
    for(const [x,r] of [[-67,9],[-48,13],[-18,13],[12,13],[41,13],[66,9]]){
      at(x,r===9?-26:-19,travel/r,()=>{
        circle(0,0,r,'#0b1421ab');circle(0,0,r-1,'#9da09b',1.2);
        for(let i=0;i<6;i++){
          const u=i*PI/3;
          rod(4*cos(u),4*sin(u),(r-2)*cos(u),(r-2)*sin(u),2,'#707887')
        }
        circle(0,0,r*.38,'#293a45');circle(0,0,2,accent)
      })
    }
    c.beginPath();c.moveTo(58,-3);c.lineTo(-57,-3);c.lineTo(-77,-23);c.lineTo(-70,-38);
    c.lineTo(70,-38);c.lineTo(78,-23);c.closePath();
    c.save();c.setLineDash([5,3]);c.lineDashOffset=-travel;c.lineWidth=4;c.strokeStyle='#6d7374';c.stroke();c.restore();
    glow(-70,-48,12+sin(31*t)*2,fire,.55);glow(65,-49,10,accent)
  }
  function setup(ctx,spec,time){
    c=ctx;v=spec;t=time;action=v.action;accent=v.mirror?'#e789ff':ice;
    shade=v.mirror?'#952fed52':null;
    fraction=max(0,min(1,v.progress||0));power=sin(PI*fraction);
    move=v.stride??(v.move?1:0);travel=v.travel??(v.walk||0)*118/tau;
    phase=travel*tau/(v.form===2?144:118);
    fold=sin(PI*min(1,(v.morph||0)/.24));
    c.save();c.lineJoin=c.lineCap='round';c.imageSmoothingEnabled=true
  }
  function paint(ctx,spec,time){
    setup(ctx,spec,time);
    const form=v.morph>.12&&v.oldForm?v.oldForm:v.form;
    if(v.guard>0){
      circle(0,-78,155,'#72fdff28',0,115);
      circle(0,-78,155,accent,2.6,115);
      for(let i=0;i<7;i++)glow(155*cos(i*tau/7+2*t),-78+115*sin(i*tau/7+2*t),15,accent)
    }
    if(form===1)cyborg();else if(form===2)raptor();else tank();
    if(fold>.01){
      for(let i=0;i<8;i++){
        const x=cos(i*tau/8+10*t)*112*fold,y=-81+sin(i*tau/8+10*t)*82*fold;
        glow(x,y,30*fold,accent)
      }
    }
    c.restore()
  }
  function trooper(e,id){
    const hip=-78+cos(phase*2)*move*4,y=hip-31+sin(3*t)*1.5;
    const firing=(e.fire??1)<.29?1:0;
    leg(6,hip,true,false,true);
    leg(-6,hip,false,false,true);
    sprite(id,0,y,116,116,.06*move,.5,.55);
    if(id===27||id===28){
      sprite(29,-13-8*firing,y+6,111,54,move*.17*cos(phase)-.06,.22,.42);
      glow(63,y-1,9+firing*7,fire)
    }else{
      at(-29,y-15,.35+cos(phase)*move*.56,()=>{
        sprite(4,0,0,35,64,0,.5,.1,'#53033261');sprite(5,5,52,108,67,-1.23,.15,.48)
      })
    }
  }
  const species={Djabame:18,Gromx:19,Gromalin:19,Khoelmos:20,Gromlo:21,Buzzy:21,Harp:21,
    Rolo:21,Drax:23,Blinzx:23,Cervax:23,Carryl:24,Cracouzak:24,Zlorus:25,Gosby:26,
    Chic:27,Zombie:27,Grouch:28,Polyglot:28,XYL4:30,XYL5:30,XYLO1:30,Blacky:31,AK48:31,
    POL4:32,Termitator:33,Vopapiersvp:34,Skudar:34,Razor:34,Boozl:35,Robodroop:28,Sauron7:31};
  const sizes={Djabame:202,Gromx:111,Gromalin:171,Khoelmos:182,Zlorus:163,Buzzy:99,Gromlo:92,Harp:126,
    Rolo:124,Blinzx:126,Drax:113,Carryl:130,Cracouzak:201,Cervax:185,Gosby:185,POL4:212,Termitator:243,Boozl:214,
    AK48:194,Sauron7:196,Blacky:155,XYL4:116,XYL5:151,XYLO1:175};
  function wildlife(e,id,w,ground,bottom){
    const h=w*({18:.92,19:.71,20:.71,24:.86}[id]);
    const ph=travel/(w*.41)*tau,air=max(0,ground-bottom);
    const bob=sin(3*t)*1.1+move*cos(2*ph)*2;
    function pivot(part,x,y,angle,dx=0,dy=0,tint=shade){
      sprite(part,(x-.5)*w+dx,(y-1)*h+dy,w,h,angle,x,y,tint)
    }
    function paw(part,x,y,toe,far,back,offset=0){
      const f=contact(travel+offset*w,w*.41,far);
      const swipe=part===39&&e.windup;
      const X=move*f.x+(swipe?w*(.56*(e.lunge||0)-.06):0),Y=-move*f.lift*w*.087-(swipe?13:0);
      const footX=({39:.61,40:.84,42:.71,43:.09,46:.42,47:.1})[part];
      const ax=(footX-x)*w,ay=(toe-y)*h;
      const a=-X*ay/(ax*ax+ay*ay)*(back?.82:.91);
      const dx=X+ay*sin(a)+ax*(1-cos(a)),dy=Y+ay*(1-cos(a))-ax*sin(a)+(1-toe)*h;
      pivot(part,x,y,a,dx,dy,far?'#0f091e5c':shade)
    }
    if(id===18){
      const k=min(1,air/90),rise=cos(e.clock*1.848)*k+(e.windup?.94:0);
      pivot(37,.5,.72,-rise*.12,0,5+bob);
      pivot(36,.34,.54,k*.52,0,4);
      glow(w*.21,-h*.42+bob,15+5*sin(5*t),'#ff9412',.34);
      if(e.windup)glow(w*.34,-h*.69,24,'#b2fc77',.83)
    }else if(id===19){
      circle(-.08*w,-h*.29,w*.35,'#331928',0,.128*h);
      paw(40,.75,.68,.91,true,false);
      const wind=e.windup?1:0,attack=e.lunge||0;
      pivot(38,.33,.64,.02*cos(ph)*move-wind*.14+attack*.29,attack*w*.2-wind*4,bob+1-3*wind);
      if(wind)glow(w*(.32+attack*.19),-h*.54,11+attack*11,'#ff772f',.77);
      paw(39,.44,.56,.96,false,false)
    }else if(id===20){
      for(const far of [true,false]){
        if(!far)pivot(41,.45,.51,-.025+.035*sin(ph),0,bob);
        const x=far?w*.071:0;
        at(x,0,0,()=>{
          paw(43,.28,.48,.935,!far,true);
          paw(42,.54,.5,.962,far,false)
        })
      }
    }else{
      circle(-w*.11,-h*.416,w*.33,'#4a2723',0,h*.164);
      for(let j=0;j<2;j++)at(j===0?w*.26:0,0,0,()=>{
        paw(47,.16,.56,.94,j===0,false,j*.14);
        paw(46,.36,.62,.975,j!==0,false,j*.1)
      });
      for(let i=0;i<3;i++)pivot(46,.36,.62,-.42+i*.38,(-.13+i*.14)*w,-h*.19,'#160e19a1');
      pivot(44,.5,.4,.02*sin(t*3.5),0,bob);
      pivot(45,.56,.56,-.08+.12*sin(3.4*t)+.08*sin(ph),0,bob+1);
      glow(0,-h*.73+bob,18+5*sin(t*3),'#ffc334',.44)
    }
  }
  function foe(ctx,e,ground,time){
    const id=species[e.type],w=sizes[e.type]||151;
    const human=[27,28,34].includes(id),scale=human?(e.rank>=200?1.28:e.rank<10?.66:1):1;
    setup(ctx,{...e,travel:(e.odometer||0)/scale},time);
    if(e.buried){c.beginPath();c.rect(0,0,1000,ground);c.clip()}
    const air=e.aerial||id===30||id===21||id===26||id===35;
    const bottom=id===33?e.y-70.4+w*.533:air?e.y+42:id===32?e.y+64:e.buried?ground+84*(1-(e.rise??0)):id===18?ground:id===20?Math.min(e.y+57,ground):id===24&&e.type==='Carryl'?Math.min(e.y+60,ground):e.type==='Razor'?e.y+39:ground;
    if(ground<500&&!e.buried)circle(e.x,ground+2,w*(air?.28:.42),'#040d1977',0,7);
    if(id===33){
      for(let j=-3;j<=3;j++){
        const root=e.x+j*18;
        c.beginPath();c.moveTo(root,bottom-101);
        c.bezierCurveTo(root+j*36+18*sin(4*t),bottom-40,root-j*16,ground-46,root+j*26,ground);
        c.lineWidth=11;c.strokeStyle='#270f27';c.stroke();
        c.lineWidth=6;c.strokeStyle='#704052';c.stroke();
        c.lineWidth=1.3;c.strokeStyle='#f78c50';c.stroke()
      }
    }
    c.translate(id===33?e.x+6.25-.115*w*e.dir:e.x,bottom);c.scale(e.dir*scale,scale);
    if(e.phased)c.globalAlpha*=.33;
    if(e.freeze>0)shade='#1acaff9c';else if(e.flash>0)shade='#fffce8ad';
    else shade=({Gromalin:'#7635b542',Harp:'#003aff55',Rolo:'#00daaf55',Blinzx:'#f8712442',Cervax:'#fb113648',XYL5:'#abc9f35c',XYLO1:'#d0233750',Sauron7:'#962cd650',Zombie:'#8ec13342',Robodroop:'#77051355',Skudar:'#842d9c55'})[e.type]||null;
    const breathe=sin(t*3.7),tread=sin(phase*2)*move;
    if(human)trooper(e,id);
    else if([18,19,20,24].includes(id))wildlife(e,id,w,ground,bottom);
    else if(id===21){
      const a=.46*sin(t*49),h=w*.81;
      for(let i=0;i<2;i++){
        c.save();c.globalAlpha*=i?.86:.38;
        sprite(22,-.14*w,-h*.63,w*.77,w*.54,a+i*.49,.94,.89);
        c.restore()
      }
      sprite(id,0,-h*.48,w,h,.09*sin(9*t));
      glow(w*.29,-h*.52,w*.095,'#ffbd42')
    }else if(id===30){
      for(let j=-1;j<=1;j+=2)glow(w*j*.25,0,w*(.14+.04*cos(t*33)),fire,.72);
      sprite(id,0,-w*.36,w,w*.76,.07*sin(t*5))
    }else if(id===23||id===26||id===35){
      const col=id===23?fire:'#d568ff';
      glow(0,-w*.5,w*.61,col,.26);
      if(id===35)for(let i=0;i<7;i++)glow(w*.4*cos(i*tau/7+t),-w*.72+w*.38*sin(i*tau/7+t),10,col);
      sprite(id,0,-w*.47+breathe*6,w,w*1.04,.045*sin(t*2));
      if(id===23)glow(2,-w*.66+breathe*6,19+5*breathe,col,.65)
    }else if(id===32){
      sprite(id,0,0,w,w*1.06,tread*.04,.5,1);
      glow(0,-w*.41,17+4*breathe,'#ff330d',.56);
      for(let j=0;j<4;j++){
        const a=j*PI/2+t;
        glow(28*cos(a),-w*.41+28*sin(a),6,fire)
      }
      if(e.rounds>0)glow(w*.36,-107,20,fire);
      for(let i=-1;i<=1;i+=2)glow(i*54,-9,14+4*breathe,fire,.6)
    }else if(id===31||id===33){
      const h=w*(id===33?1:.88);
      sprite(id,0,0,w,h,.008*breathe,.5,1);
      if(id===33){
        const h=-w*.533;
        glow(w*.115,h,40+9*breathe,fire,e.closed?.06:.38);
        if(e.pattern===0&&e.impact>e.frame){
          const f=1-min(1,(e.impact-e.frame)/8);
          sprite(45,w*.24,-45,188,153,-f*.55,.55,.61)
        }
      }
      if(id===31){
        sprite(29,-w*.13,-h*.56,w*.74,w*.31,-.07+.09*breathe,.26,.5);
        glow(w*.39,-h*.61,e.reload?4:11,fire,.74);
        if(e.open)glow(0,-h*.76,28,ice,.8)
      }
    }else{
      sprite(id,0,1,w,w,.055*breathe+.065*sin(phase),.5,1)
    }
    c.restore()
  }

  function exhibit(canvas,form,time=0){
    const x=canvas.getContext('2d');x.save();x.clearRect(0,0,canvas.width,canvas.height);
    const s=canvas.width/[1,240,348,299][form];
    x.translate(canvas.width*(form===3?.435:.5),canvas.height*.5+[0,88,76,68][form]*s);x.scale(s,s);
    const cycle=time%5,act=cycle>3.95&&cycle<4.8;
    paint(x,{form,walk:time*5,move:cycle<3.5,angle:form===3?-.17+.13*sin(time*2):0,action:act?['','axe','bite','cannon'][form]:'',progress:(cycle-3.95)/.85,axe:true},time);
    x.restore()
  }
  // Crop the actual face on each sheet so the target display matches the creature.
  const faces={18:[.74,.29,.57],19:[.76,.43,.59],20:[.79,.53,.57],21:[.79,.39,.56],
    23:[.78,.35,.62],24:[.62,.42,.66],25:[.74,.26,.59],26:[.78,.27,.57],
    27:[.6,.24,.57],28:[.6,.26,.64],30:[.73,.53,.67],31:[.47,.27,.66],
    32:[.5,.56,.71],33:[.52,.42,.68],34:[.51,.25,.61],35:[.54,.23,.53]};
  function portrait(context,type,size){
    const id=species[type]??0,tile=atlas[id];
    if(!tile)return;
    const [x,y,k]=faces[id]||[.5,.47,1],s=size/(Math.max(tile.width,tile.height)*k);
    context.drawImage(tile,-x*tile.width*s,-y*tile.height*s,tile.width*s,tile.height*s)
  }
  return {paint,exhibit,foe,contact,get ready(){return prepare(4)},get models(){return prepare(2)},portrait}
})();
