'use strict';
// Shared articulated machines. All anchor points are measured from the contact patch.
// The same drawing paths drive the hangar, expedition, reflection and arcade.
const Armor=(()=>{
  const I='#071018',N='#172837',G='#526879',A='#ff5823',W='#fff7cf',C='#69fcfc';
  const PI=Math.PI,{cos,sin,abs,max,min}=Math;
  let c,clock,cycle,stride,v,hot,chrome,snow,black,ember,shadow,flux;
  const paths=new Map();
  function path(d,f,b=I,w=1.75){
    let p=paths.get(d);
    if(!p){p=new Path2D(d);paths.set(d,p)}
    if(f){c.fillStyle=f;c.fill(p)}
    if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke(p)}
  }
  function arc(x,y,r,f,b=I,w=1.5,h=r){
    c.beginPath();c.ellipse(x,y,r,h,0,0,2*PI);
    if(f){c.fillStyle=f;c.fill()}
    if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke()}
  }
  function line(x,y,X,Y,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
  function adj(x,y,a,fn,sx=1,sy=sx){c.save();c.translate(x,y);c.rotate(a);c.scale(sx,sy);fn();c.restore()}
  function grad(x,y,u,b,...colors){
    const g=c.createLinearGradient(x,y,u,b);colors.forEach((s,j)=>g.addColorStop(j/(colors.length-1),s));return g
  }
  function light(x,y,r,col=C){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(.3,col+'71');g.addColorStop(1,col+'00');
    c.save();c.globalCompositeOperation='lighter';arc(x,y,r,g,null);arc(x,y,r*.15,'#fff',null);c.restore()
  }
  function bolt(x,y,r,active=false){
    arc(x,y,r,I,G,1);arc(x,y,.74*r,black,'#9ab6c2',.7);arc(x,y,.46*r,active?A:G,I,.8);
    line(x-r*.23,y+r*.17,x+r*.25,y-r*.15,active?W:I,.85)
  }
  function stripes(x,y,n,s=1){
    adj(x,y,0,()=>{for(let j=0;j<n;j++)line(j*4,0,j*4+2,-5,j%2?G:I,2)},s)
  }
  function decal(x,y,s,label){
    adj(x,y,0,()=>{c.font='900 10px Menlo, monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle=I;c.fillText(label,0,0)},s)
  }
  function link(x,y,X,Y,r,near,accent=false){
    const d=Math.hypot(X-x,Y-y);
    adj(x,y,Math.atan2(Y-y,X-x),()=>{
      line(0,0,d,0,I,r*1.28);line(0,-r*.32,d,-r*.32,near?'#a5c9d2':G,r*.27);
      line(0,1,d,.8,G,r*.34);line(2,r*.62,d-2,r*.62,I,3);
      line(2,r*.62,d*.69,r*.62,near?W:G,1.4);
      adj(0,0,0,()=>{
        path('M1 -6 L8 -11 L23 -10 L33 -5 L28 4 L19 9 L3 7Z',near?snow:shadow);
        path('M1 -6 L8 -11 L23 -10 L33 -5 L18 -5 L7 -2Z',near?'#f9f4db':'#5c7582',null);
        path('M6 3 L17 -2 L32 -4 L28 4 L20 9 L5 7Z',near?chrome:N,I,.65);
        if(accent)path('M15 -11 L21 -10 L16 7 L11 8 Z',near?A:'#884433',null);
        line(23,-6,31,-4,W,.65);
        if(near)stripes(19,4,2,.77)
      },d/40,r/15);
      bolt(0,0,r*.48,near&&accent)
    })
  }
  function boot(x,y,r,a=0,near=true){
    adj(x,y,a,()=>{
      path('M-10 -11 L1 -15 L8 -10 L19 -6 L22 -1 L17 0 L-12 0Z',near?snow:shadow);
      path('M-11 -3 L-5 -6 L6 -4 L16 -5 L22 -2 L20 1 L-12 1Z',black);
      line(3,-7,16,-6,near?A:G,2);bolt(-3,-9,3);
      for(let k=0;k<4;k++)line(-8+k*7,0,-6+k*7,0,G,1.5)
    },r)
  }
  function leg(x,y,near,dino=false){
    let phi=cycle+(near?0:PI),drive=stride*cos(phi),lift=max(0,sin(phi))*stride;
    let X=(near?-11:13)+drive*(dino?37:29),Y=-11-lift*(dino?29:22);
    if(v.air){X=near?30:-37;Y=near?-31:-21}
    if(v.swing){X=near?41:13;Y=near?-29:-17}
    const dx=X-x,dy=Y-y,d=max(1,Math.hypot(dx,dy)),l=dino?40:41;
    const h=Math.sqrt(max(6,l*l-d*d*.25));
    let k=(x+X)*.5+h*dy/d,u=(y+Y)*.5-h*dx/d;
    if(dino){
      k+=10;u-=9;
      link(x,y,k,u,26,near,true);
      const heel=X-19-6*lift;
      link(k,u,heel,Y-16,15,near);link(heel,Y-16,X,Y,9,near);
      adj(X,Y,0,()=>{
        path('M-13 6 L-8 -6 L4 -6 L23 2 L30 11 L13 6 L10 11 L-12 11Z',near?chrome:shadow);
        for(let i=0;i<3;i++)adj(3+i*7,2-i,.07*i,()=>path('M0 0 Q11 -2 14 10 L0 6Z',near?snow:G))
      })
    }else{
      link(x,y,k,u,20,near,true);link(k,u,X,Y,17,near);
      adj(k,u,Math.atan2(Y-u,X-k)-PI/2,()=>{
        path('M-5 -7 L5 -10 L11 -5 L8 10 L1 20 L-6 4Z',near?chrome:shadow);
        line(6,-6,4,6,near?C:G,1.6);bolt(0,0,4,near)
      });
      boot(X,Y+10,1,drive*lift*.62,near)
    }
  }
  function fist(x,y,a=0){
    adj(x,y,a,()=>{
      path('M-8 -4 L1 -10 L10 -7 L12 3 L6 9 L-7 7Z',black);
      for(let i=0;i<4;i++)line(5,-6+3.8*i,10,-5+3.8*i,i===0?W:'#91aaba',2.6);
      bolt(1,1,4)
    })
  }
  function lash(x,y,end,h=false){
    for(let i=0;i<3;i++){
      let X=x,Y=y;
      for(let j=1;j<=16;j++){
        const u=x+(end-x)*j/16,w=y+sin(23*j+i*9+clock*79)*min(j*2,16)*(17-j)/16;
        line(X,Y,u,w,i===0?'#eefeff':h?'#ff94ef':'#67eaff',i===0?2.8:1.4);X=u;Y=w
      }
    }
    light(end,y,29,h?'#af61ff':C)
  }
  function blade(x,y,a){
    adj(x,y,a,()=>{
      line(-17,0,79,0,I,9);line(-17,-2,79,-2,G,3);line(-17,-3,79,-3,W,.8);
      for(let j=0;j<7;j++)line(12+j*5,-3,10+j*5,2,I,1.7);
      path('M39 -7 L56 -17 L76 -13 L95 -28 Q112 4 90 32 L64 15 L39 8 L48 0Z',black);
      path('M51 -11 L69 -20 L87 -18 L90 -25 Q108 5 90 32 L76 21 L64 12 L69 2Z',ember);
      path('M87 -19 L96 -29 Q115 4 90 33 L81 26 Q101 5 87 -19Z',snow);
      path('M97 -26 Q111 4 91 31',null,C,3.7);
      line(54,-2,80,3,flux,2);bolt(66,0,8,true);light(97,4,22)
    })
  }
  function humanoid(fold){
    const q=sin(clock*2.5),b=sin(cycle),a=v.action,
      forward=['punch','axe','fork','jupiter'].includes(a)?hot:0;
    const x=forward*14,y=-84+abs(b)*stride*6+(v.charging?12:0)+fold*32;
    leg(x+7,y+5,false);leg(x-6,y+5,true);
    adj(x,y,.06+stride*.13+forward*.17,()=>{
      // Far arm and elbow cables.
      const elbow=9-b*stride*23;
      link(11,-52,elbow,-24,15,false);link(elbow,-24,elbow+22,-6,14,false);fist(elbow+22,-5);
      // Split backpack, exhaust petals and two lengths of fabric.
      adj(-17,-60+q,0,()=>{
        path('M-10 34 L-21 27 L-17 -6 L-11 -12 L7 -8 L4 26Z',black);
        for(let j=0;j<4;j++)line(-17,j*5,-8,j*5+3,j===0?A:G,2);
        for(let f=1;f>=0;f--){
          let a=0,h=0;
          for(let j=1;j<=11;j++){
            const u=-j*(5.5+stride*3.5-f*1.2);
            const w=sin(j*.68-clock*6+f)*j*.65+j*(2.9+f*.8-3.2*stride);
            line(a,h,u,w,f?'#a73322':'#f65824',(12-j)*.92);
            line(a,h-2,u,w-2,f?'#fa733a':'#ffac57',.95);a=u;h=w
          }
        }
      });
      path('M-19 -46 L22 -47 L18 -26 L10 -8 L15 4 L-6 13 L-21 4 L-13 -14Z',black);
      for(let i=0;i<5;i++)adj(0,-30+i*6,0,()=>{
        path('M-12 -3 L6 1 L15 -4 L13 1 L6 5 L-14 2Z',i===4?ember:chrome,I,1)
      });
      path('M-21 -58 L-11 -69 L13 -68 L28 -58 L25 -38 L17 -28 L-8 -33 L-22 -44Z',snow);
      path('M-7 -62 L18 -64 L30 -56 L24 -49 L10 -50Z','#fff5d6',I,.9);
      path('M0 -55 L18 -49 L27 -52 L22 -36 L10 -31 L-9 -39Z',black);
      line(10,-44,24,-48,flux,3);light(20,-46,12);
      line(-2,-63,10,-57,A,4);
      adj(6,-66+1.7*q,.045*q-.11*forward,()=>{
        path('M-10 -12 L9 -14 L9 8 L-8 8Z',black);
        path('M-20 -8 L-19 -22 Q-10 -38 6 -34 L17 -31 L25 -21 L18 -16 L12 -2 L4 0Z',snow);
        path('M-18 -23 Q-5 -37 9 -32 L19 -26 L2 -27 L-9 -22Z',W,null);
        path('M-14 -28 L-9 -31 L-3 -30 L-8 -23 L-15 -19Z',ember,null);
        path('M-7 -18 L6 -23 L24 -21 L18 -12 L16 -1 L8 3 L-1 -1Z',black);
        path('M-1 -17 L8 -20 L23 -19 L17 -14 L3 -13Z',A,I,1);
        line(5,-17,19,-18,W,1.65);light(16,-17,13,'#ff6518');
        path('M0 -11 L9 -8 L17 -11 L14 -1 L8 4 L-1 -4Z',chrome);
        for(let i=0;i<3;i++)line(6+i*3,-6,8+i*3,-3,I,1.1);
        bolt(-11,-12,7,true);line(-18,-15,-22,-37,I,2);line(-22,-37,-21,-30,A,1.6)
      });
      const swing=stride*b*27;
      const k=-26+swing+42*forward,u=-24-forward*12;
      let X=-1+swing+forward*57,Y=-9-forward*36;
      if(a==='axe'){X=13+43*hot;Y=-61+32*hot}
      if(v.swing){X=29;Y=-99}
      link(-13,-49,k,u,17,true);
      link(k,u,X,Y,21,true,true);fist(X,Y,-.4);
      if(a==='fork'){
        const L=62+hot*82;
        for(let j=-1;j<=1;j++){
          line(X,Y,X+L-20,Y+j*9,I,5);line(X,Y-1,X+L-20,Y+j*9,W,1.5);
          line(X+L-20,Y+j*9,X+L,Y+j*9,flux,2)
        }
        light(X+L,Y,14)
      }
      if(a==='axe'||(!a&&v.axe&&!v.swing&&!v.air)){
        const angle=a==='axe'?-1.81+v.progress*2.65:-1.07+sin(clock*3)*.06;
        adj(X,Y,0,()=>blade(0,0,angle),a?.99:.55)
      }
      if(a==='jupiter')lash(X,Y,330);
      adj(-16,-53,-.11+stride*b*.18,()=>{
        path('M-19 -5 L-12 -17 L6 -18 L19 -11 L20 1 L13 13 L-10 16 L-21 10Z',snow);
        path('M-18 -6 L-9 -16 L2 -17 L-8 1 L-19 6Z',ember,I,1);
        path('M-21 9 L2 3 L16 4 L12 13 L-9 16Z',chrome,I,1);
        decal(7,-6,.83,'01');bolt(-8,6,5,true);line(-17,-7,-11,-14,W,1.4)
      })
    })
  }
  function fire(x,y,sign){
    adj(x,y,0,()=>{
      c.save();c.globalCompositeOperation='lighter';
      for(let j=0;j<6;j++){
        const u=(j+clock*15)%6/6,d=47+u*125,h=sin(j*8+clock*37)*u*22;
        c.fillStyle=grad(0,0,d,h,'#fffbb6','#ff9028ba','#fd4119aa','#de281100');
        c.beginPath();c.moveTo(0,-5);c.quadraticCurveTo(d*.52,-8-22*u,d,h);
        c.quadraticCurveTo(d*.6,h+23,0,4);c.fill()
      }
      for(let n=0;n<16;n++){
        const u=(n*.241+clock*2.85)%1;arc(12+159*u,sin(n*12+u*6)*24*u,1.9*(1-u),n%2?A:W,null)
      }
      light(9,0,41,'#ff7530');c.restore()
    },sign,1)
  }
  function reptile(fold){
    const a=v.action,bite=a==='bite'?hot:0,breath=a==='flame',q=sin(clock*3);
    const y=-82+stride*abs(sin(cycle))*6+22*fold;
    leg(-6,y+11,false,true);
    let X=-19,Y=y-5;
    for(let i=0;i<10;i++){
      const theta=.46*cos(i*.57+clock*2)-.17+stride*.33*sin(cycle-i*.38);
      const x=X-14*cos(theta),z=Y+14*sin(theta),w=18-i*1.25;
      link(X,Y,x,z,w,true,i===2||i===6);
      adj(X,Y,-theta,()=>path('M-11 -5 L-24 -20 L1 -8 L8 -1Z',i%3?chrome:ember),w/19);
      X=x;Y=z
    }
    adj(X,Y,0,()=>{path('M5 -5 L-14 -9 L-26 -6 L-29 4 L-10 8 L5 5Z',chrome);line(-25,-4,-26,3,A,4)});
    if(a==='tail')fire(X-26,Y,-1);
    adj(0,y,.04*q+.14*bite,()=>{
      path('M-44 0 L-32 -22 L-2 -33 L35 -25 L52 -9 L39 14 L15 26 L-23 17Z',black);
      for(let j=0;j<6;j++)adj(-34+j*13,-9-sin(j*.57)*16,.14*j,()=>{
        path('M-6 -3 L-22 -24 L-6 -21 L10 -4 L10 13 L-3 16Z',j===2||j===5?ember:snow);
        line(-15,-19,-7,-17,W,1);line(0,8,5,5,flux,2)
      });
      for(let i=0;i<5;i++)adj(5+i*7,-10+i,.14,()=>path('M-4 -3 L2 -8 L7 4 L1 18 L-4 14Z',i%2?chrome:shadow,I,1.25));
      link(37,3,32,21,9,false);link(32,21,49,35,7,true);
      path('M46 31 L61 27 L53 35 L62 39 L47 39Z',snow);
      const head=65+bite*38,top=-43+4*q+28*bite+(breath?14:0);
      link(26,-6,head-17,top+5,27,true,true);
      for(let j=0;j<3;j++)adj(39+j*5+13*bite,-23-j*8+22*bite,0,()=>path('M4 -2 L-21 -15 L-5 0 L5 8Z',ember));
      adj(head,top,a==='hypno'?-.16:.055*q,()=>{
        path('M-24 -4 L-17 -23 L2 -28 L21 -21 L43 -20 L59 -11 L55 1 L22 4 L-2 14 L-22 6Z',black);
        adj(-6,6,(breath?.47:a==='bite'?(.57-.55*hot):.12+.035*q),()=>{
          for(let i=0;i<6;i++)adj(13+8*i,0,0,()=>path('M0 4 L4 -5 L7 4Z',W,I,.8));
          path('M-3 2 L34 4 L58 -1 L54 8 L10 17 L-6 11Z',chrome);
          line(25,9,47,5,A,2);stripes(4,12,4,.84)
        });
        for(let j=0;j<6;j++)adj(8+j*8,-2,0,()=>path('M0 0 L7 -2 L5 10Z',W,I,.8));
        path('M-26 -10 L-22 -22 L-32 -36 L-9 -28 L11 -32 L23 -24 L37 -23 L23 -13 L-1 -8 L-8 6 L-20 7Z',snow);
        path('M-27 -34 L-8 -27 L10 -31 L19 -26 L-3 -21Z',ember,I,1);
        path('M16 -9 L35 -20 L51 -19 L62 -10 L59 -3 L49 0 L18 -1Z',snow);
        path('M29 -6 L43 -15 L48 -13 L39 -5Z',ember,null);
        bolt(-12,0,9,true);bolt(53,-10,3);line(-1,-14,16,-17,I,7);
        line(0,-14,15,-17,flux,3);light(10,-16,14);
        if(breath)fire(49,6,1);
        if(a==='hypno'){light(11,-14,34,'#cd68ff');for(let j=0;j<3;j++)arc(52+j*19,-14,4,null,'#e6adff',2,9+j*6)}
      })
    });
    leg(-12,y+6,true,true);bolt(-11,y+6,15,true);
    adj(-17,y-6,-.13,()=>{path('M-22 -5 L6 -15 L24 -7 L9 3 L-16 10Z',snow);decal(3,-6,.84,'02')})
  }
  function tank(fold){
    const a=v.action,q=sin(clock*2.3),kick=['cannon','torpedo'].includes(a)?hot:0;
    const turn=v.walk*1.4;
    adj(0,-27,0,()=>{
      path('M-75 3 L-77 -13 L-58 -25 L51 -25 L78 -13 L77 4 L55 26 L-52 26Z',I,'#698392',2);
      for(let j=0;j<6;j++){
        const x=j*23-58,y=j===0||j===5?-4:8;
        adj(x,y,turn,()=>{
          arc(0,0,15,black,I);arc(0,0,12,chrome,I);
          for(let k=0;k<5;k++)adj(0,0,2*PI*k/5,()=>line(4,0,10,0,I,3.7));
          bolt(0,0,6,j===0||j===5)
        })
      }
      for(let j=0;j<26;j++){
        const t=(j*13+turn*13%338+338)%338;
        let x,y,z;
        if(t<112){x=-56+t;y=-24;z=0}
        else if(t<169){z=(t-112)*PI/57;x=56+22*sin(z);y=1-24*cos(z)}
        else if(t<281){x=56-(t-169);y=25;z=PI}
        else{z=PI+(t-281)*PI/57;x=-56+22*sin(z);y=1-24*cos(z)}
        adj(x,y,z,()=>{line(-5,0,5,0,I,5);line(-4,-1,4,-1,G,2.5)})
      }
    });
    adj(-4,-51+q*.7+fold*4,0,()=>{
      path('M-80 -7 L-69 -23 L-36 -33 L43 -30 L76 -17 L90 2 L80 11 L50 8 L25 2 L-67 5Z',snow);
      path('M-78 -8 L-51 -15 L29 -19 L76 -9 L85 5 L64 2 L41 -3 L-27 0 L-65 -1 Z',black);
      path('M38 -22 L68 -18 L86 -2 L61 -5Z',ember);
      path('M-78 -9 L-43 -22 L-36 -9 L-62 4 L-80 3Z',chrome);
      for(let j=0;j<3;j++)adj(-36+24*j,-5,0,()=>{
        path('M-13 -11 L6 -13 L16 -5 L9 12 L-8 14 L-15 3Z',j===1?ember:chrome);
        line(-10,-8,6,-10,W,1);bolt(0,5,4)
      });
      line(57,0,76,2,flux,3);light(71,0,13);
      path('M-58 -30 L-51 -54 L-38 -61 L-11 -59 L-8 -39 L-27 -26Z',black);
      for(let j=0;j<3;j++){line(-52,-35-j*6,-31,-39-j*6,G,3.6);line(-49,-36-j*6,-33,-39-j*6,A,1.3)}
      line(-39,-58,-47,-87,I,3);light(-47,-87,6,A);
      // The barrel and the recoil carriage share the same elevation pivot.
      adj(12,-34+fold*12,v.angle||0,()=>{
        adj(-17*kick,0,0,()=>{
          path('M12 -15 L34 -19 L64 -13 L69 -6 L106 -6 L106 6 L58 7 L33 16 L12 14Z',black);
          path('M24 -14 L43 -16 L64 -12 L59 2 L19 6Z',snow);
          line(56,-4,92,-4,W,2);line(54,4,101,4,G,2);
          line(27,-4,52,-6,A,4);stripes(28,3,5);
          for(let j=0;j<4;j++)line(69+j*5,-7,69+j*5,6,I,2.8);
          path('M88 -9 L107 -11 L115 -7 L115 9 L93 10 L88 4Z',chrome);
          line(110,-7,110,6,A,3);line(116,-5,116,6,flux,2);
          if(kick){light(122,0,9+30*kick,'#ff8f2d');adj(118,0,0,()=>path('M0 -2 L21 -10 L15 -4 L47 0 L18 6 L25 11 L0 3Z',W,null),kick)}
        })
      });
      adj(-5,-35+fold*10,-kick*.072,()=>{
        path('M-32 -8 L-21 -29 L8 -35 L32 -22 L40 -6 L32 9 L17 17 L-21 14 L-35 6Z',snow);
        path('M-20 -28 L7 -34 L20 -28 L9 -21 L-27 -15Z',ember);
        path('M2 -19 L25 -20 L37 -11 L22 -7 L6 -9Z',I);
        line(13,-15,30,-15,A,3);light(25,-15,11,A);
        bolt(-12,0,14,true);bolt(-12,0,7);
        decal(17,4,.99,'03');line(27,9,34,-1,G,2)
      })
    })
  }
  function paint(ctx,spec,time){
    c=ctx;v=spec;clock=time;cycle=v.walk||0;stride=v.move?1:0;
    flux=v.mirror?'#ee63ff':C;
    hot=v.action?max(0,sin(PI*(v.progress||0))):0;
    snow=grad(-10,-17,5,15,'#f3e7c6','#fff9dc','#c5ceca','#78929b','#394d5a','#1a2b39');
    chrome=grad(-5,-12,4,11,'#477080','#d4f1f3','#68909f','#263d52','#0a202c');
    black=grad(0,-12,1,11,'#344f61','#162c3b','#0a1a27','#112533');
    shadow=grad(-8,-7,9,6,'#7c969f','#344a58','#1b2d3b','#0a1623');
    ember=grad(-5,-14,1,10,'#ffb44e','#ff7027','#ec4515','#8e2615');
    c.save();c.lineJoin='round';c.lineCap='round';
    let phase=v.morph>0?min(1,v.morph/.24):0,fold=sin(PI*phase);
    let variant=phase>.5&&v.oldForm?v.oldForm:v.form;
    if(v.stun>0)c.rotate(-.092);
    if(variant===1)humanoid(fold);else if(variant===2)reptile(fold);else tank(fold);
    if(fold>.03){
      adj(0,-80,phase*PI,()=>{
        for(let j=0;j<10;j++)adj(0,0,j*PI/5,()=>{
          const x=fold*58;
          line(0,0,x,0,flux,1.8);adj(x,0,phase*4,()=>path('M-11 -11 L18 -8 L24 5 L4 8 L-14 4Z',j%3?chrome:ember),fold)
        });
        light(0,0,fold*119)
      })
    }
    if(v.guard>0){
      const col=flux;arc(0,-81,variant===2?149:118,'#75eafb18',col,2,111);
      for(let i=0;i<5;i++){const a=i*1.256+time*1.5;light((variant===2?149:118)*cos(a),-81+111*sin(a),11)}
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
  return {paint,exhibit}
})();
