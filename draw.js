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
function legs(x,y,phase,air,back=false,dino=false){
  c.save();c.translate(x,y);
  let k=air?(back?-.75:.55):phase;
  let thigh=-k*.76-(back?-.18:.23),shin=.36+Math.max(0,k)*.64+(air?.5:0);
  let len=dino?16:24,h=dino?18:25;
  armor(0,0,thigh,len,dino?17:18,back);c.translate(-Math.sin(thigh)*len,Math.cos(thigh)*len);
  armor(0,0,shin,h,15,back);c.translate(-Math.sin(shin)*h,Math.cos(shin)*h);
  poly(dark,-8,-4,3,-6,13,0,14,5,-8,5);poly(back?iron:ivory,-5,-4,2,-5,10,0,-5,1);box(orange,7,0,5,2);c.restore();
}
function scarf(x,y,time,scale){
  for(let j=0;j<2;j++){
    c.beginPath();c.moveTo(x,y);
    for(let k=0;k<=18;k++)c.lineTo(x-k*scale*(3.35-j*.7),y+Math.sin(k*.45-time*8+j)*k*.45-k*(.4-j*1.1)+j*3);
    for(let k=18;k>=0;k--)c.lineTo(x-k*scale*(3.35-j*.7),y+Math.sin(k*.45-time*8+j)*k*.45-k*(.4-j*1.1)+j*3+8-k*.41);
    c.fillStyle=j?'#b43313':'#ff501b';c.fill();
  }
}
function cyborg(p,phase,motion){
  const strike=p.attack>0?1-p.attack/.26:0;
  const lean=!!p.dash||!p.grounded;
  c.save();c.translate(0,-52+abs(phase)*3+(lean?3:0));
  legs(-4,1,-phase,lean,true);
  armor(11,-25,phase*.45-.28,19,14,true);
  armor(16-Math.sin(phase*.45)*19,-9,-.86,18,10,true);
  legs(5,0,phase,lean);
  c.rotate(motion*.13+(p.dash?.35:0));
  poly(dark,-12,1,-23,-29,-7,-39,13,-35,21,-24,12,-8,11,3,-6,6);
  box(iron,-19,-25,7,21);line(mid,3,-9,-20,-5,-5,5,-3);
  for(let i=0;i<3;i++)line('#819398',2,0,-15+4*i,11,-18+4*i);
  poly(ivory,-13,-31,7,-37,20,-27,13,-18,2,-13,-13,-19);
  poly('#738991',-13,-31,1,-28,5,-17,2,-13,-13,-19);
  line(light,2,1,-34,9,-35,19,-27);line(cyan,3,7,-22,16,-25);
  poly(dark,-17,-38,-11,-52,4,-57,17,-51,17,-40,10,-32,-6,-31);
  poly(ivory,-15,-41,-9,-51,5,-54,16,-49,7,-46,-1,-40);
  poly('#90a1a4',-12,-40,-5,-50,4,-53,-1,-42);
  line(light,1.8,-6,-51,6,-54,14,-50);line(cyan,3,6,-40,17,-44);
  poly(tint(-56,19,'#758f97','#ffffed','#77949e','#1e3946'),-17,-41,-13,-51,-5,-56,5,-56,13,-52,19,-46,8,-46,0,-44,-9,-39);
  line(light,1.15,-13,-51,-5,-55,4,-55);line(iron,1.35,-12,-47,-5,-51,3,-50,9,-47);
  line(orange,1.6,-16,-45,-13,-50,-9,-53);
  poly(iron,0,-42,18,-45,16,-38,10,-34,1,-35);line(cyan,2.7,3,-41,17,-43);
  line(light,.85,9,-42,15,-43);
  for(let j=0;j<4;j++)line(dark,.88,j*2.2,-39,j*2.2+2,-35);
  glow(13,-42,11,cyan,.83);joint(-6,-40,4.5);
  scarf(-6,-34,t,1+motion*.3);poly(orange,-13,-35,12,-36,10,-30,-3,-27,-15,-31);
  c.save();c.translate(-6,-25);
  let arm=strike?2.65-3.1*strike:phase*.45+.04;
  c.rotate(-arm);armor(0,0,.28,19,16);armor(-5,19,-1.08,22,15);
  poly(dark,-13,-7,-6,-14,7,-12,12,-4,7,8,-11,10,-16,6);
  poly(ivory,-13,4,-10,-6,-5,-11,5,-10,10,-3,4,4,-7,7);
  line(light,2,-9,-6,-4,-11,5,-10);line(orange,4,-12,2,-7,-7);
  joint(-4,-3,4.3);line(iron,.87,-10,3,-6,5,3,2);joint(13,29,6);
  if(strike){
    line(iron,6,2,41,44,-8);line(cyan,2,9,34,44,-8);
    poly(dark,29,-11,63,-15,69,4,64,18,49,2,34,1);
    poly(ivory,32,-9,61,-12,65,11,47,-2);
    line(cyan,5,59,-13,65,-2,66,13);glow(58,-5,23,cyan);
  }else{
    poly(dark,4,23,10,14,39,9,34,23,21,29,10,30);
    poly(ivory,8,21,12,16,35,12,28,19);line(cyan,2,14,25,32,19);
  }
  c.restore();c.restore();
  if(strike){
    c.save();c.translate(0,-52);c.scale(1,.86);
    for(let k=0;k<8;k++)ring(k?'#64ffec55':'#eaffff',0,0,116-k*3,3,-1.98+strike*2.4+k*.034,-.6+strike*2.35);
    c.restore();
  }
}
function tank(p){
  c.save();c.translate(0,-21);
  poly(dark,-53,0,-43,-17,37,-17,55,-4,43,19,-39,19);
  for(let i=-2;i<3;i++){joint(19*i,2,12);ring(orange,19*i,2,8,2,p.walk,p.walk+2)}
  for(let i=-4;i<=4;i++)box('#617681',i*10+((p.walk*22)%10)-5,15,7,4);
  poly(dark,-57,-5,-46,-26,-18,-40,20,-36,53,-14,56,-6,27,-3,-42,-3);
  poly(ivory,-53,-8,-42,-24,-2,-30,33,-22,50,-10,5,-11,-23,-6);
  poly(mid,-52,-8,-16,-24,34,-19,3,-18,-23,-6);
  for(let i=0;i<4;i++)line(dark,3,-36+6*i,-18,-31+6*i,-12);
  line(orange,5,14,-16,43,-14);joint(-6,-24,12);
  for(let i=-4;i<5;i++)line('#aabeaf',1.3,i*10-3,17,i*10+2,17);
  poly(tint(-44,29,'#fcf5db','#9dbdc6','#354e65'),-44,-25,-25,-43,-12,-44,3,-33,22,-34,36,-24,12,-19);
  line(dark,2,-41,-25,-23,-39,-14,-39,-5,-30,14,-29);line(cyan,2,-31,-30,-17,-34,-11,-30);
  for(let j=0;j<5;j++)line(iron,1.3,-16+4*j,-25,-14+4*j,-21);
  for(let j=0;j<3;j++)disc(light,-34+6*j,-21,1);
  line(dark,2,-27,-38,-34,-54);disc(orange,-34,-54,2);glow(-34,-54,6,orange);
  c.translate(3,-20);c.rotate(p.angle);
  let x=-p.attack*42;
  box(dark,x+4,-9,64,18);box('#637d83',x+18,-6,47,10);box(ivory,x+13,-7,45,5);box('#11252e',x+54,-10,15,20);box(orange,x+57,-9,5,17);box(cyan,x+67,-7,3,14);
  poly(dark,-30,-2,-20,-21,-8,-24,18,-19,27,7,1,13,-19,8);poly(ivory,-26,-6,-17,-18,-9,-21,16,-17,20,-9,0,-6,-18,0);
  line(cyan,3,1,-4,18,-7);glow(15,-6,12,cyan);joint(-9,-5,7);
  for(let j=0;j<5;j++)line(iron,1.45,x+31+j*4,-6,x+29+j*4,-1);
  line(light,1,x+28,-7,x+53,-7);line(dark,1.5,x+22,2,x+52,2);joint(6,-13,3.5);
  if(p.attack>.08)glow(72,0,43,'#ffb536');
  c.restore();
}
function dino(p,phase){
  c.save();c.translate(0,-37+abs(phase)*3);
  const dy=Math.sin(t*5)*9;
  poly(dark,9,-23,-46,-20,-98,-36+dy,-50,1,-18,9,13,6,33,-13);
  poly(ivory,-6,-15,-48,-17,-91,-33+dy,-49,-5,-13,1);line(orange,3,-82,-27+dy,-50,-11,-17,-7);
  for(let j=0;j<6;j++){
    let x=-86+j*10,y=-30+j*3.1+dy*(1-j/6);
    line(dark,1.5,x,y-2,x-2,y+6+j);line('#e4f6ea',1,x+2,y-2,x,y+3+j);
  }
  legs(-12,0,-phase,!p.grounded,true,true);
  poly(dark,-30,-8,-18,-30,12,-29,34,-51,56,-44,32,-8,18,4,-16,9);
  poly(ivory,-26,-11,-15,-27,13,-25,34,-46,51,-41,21,-10,-7,-6);
  poly(mid,-18,-15,19,-20,41,-38,21,-10,-7,-6);
  for(let k=0;k<6;k++)poly(k%2?'#ed571e':orange,-53+k*12,-18-k*1.5,-59+k*12,-27-k*2,-44+k*12,-19-k*1.5);
  legs(1,-1,phase,!p.grounded,false,true);joint(-1,-6,11);line(orange,3,-12,-14,-2,-21,7,-20);
  line(dark,8,29,-14,31,-3,42,2);line(ivory,4,28,-13,31,-5,42,0);
  for(let j=0;j<4;j++){
    let x=19+j*5.2,y=-27-j*5.5;
    line(iron,2,x-5,y-2,x+4,y+5,x+11,y+6);line(light,1,x-4,y-4,x+5,y+3);
  }
  for(let j=0;j<3;j++)line('#b5c7c6',1.4,41,2,45+j*3,1,48+j*3,5);
  c.translate(33,-43);c.save();c.rotate(p.attack?.29:.05);
  poly(dark,3,2,43,4,34,16,13,17,-1,9);line(ivory,4,8,12,34,13);c.restore();
  poly(dark,-9,0,1,-16,19,-21,44,-14,47,0,12,5,3,12);
  poly(ivory,-6,-1,2,-13,19,-18,41,-12,43,-6,17,-7,9,0);
  for(let i=0;i<5;i++)poly(light,16+6*i,1,21+6*i,1,17+6*i,7);
  poly(tint(-20,17,'#eefdf5','#8ea6ac','#335269'),-3,-10,5,-16,17,-20,32,-16,44,-9,32,-9,21,-12,11,-9);
  line(light,1,3,-14,17,-19,31,-15);line(orange,2,-6,-7,7,-14,16,-16);
  line(dark,2,31,-7,42,-5);disc(dark,40,-7,1.5);line(cyan,3,11,-4,23,-8);glow(18,-6,10,cyan);joint(3,1,6);
  if(p.attack){
    for(let i=0;i<9;i++){
      const x=40+i*13,y=4+Math.sin(t*41+i)*i;
      glow(x,y,18+i*2,'#ff6c12',.84);
      poly(i%2?'#ff8924cd':'#ffe99bdc',x,y-3-i*.8,x+31,y+Math.sin(i+t*35)*13,x,y+6+i);
    }
  }
  c.restore();
}
function actor(p){
  let motion=clamp(abs(p.vx)/290,0,1),phase=Math.sin(p.walk)*motion;
  c.save();c.translate(p.x,p.y);c.scale(p.dir,1);
  if(p.grounded)disc('#00141bb0',0,2,47,6);
  if(p.dash)for(let i=0;i<11;i++)box(colors[p.form]+'a0',-45-i*8,-9-i*6,52+i*4,2);
  if(p.hp<maxHP()&&p.inv>0&&p.inv<1&&Math.sin(t*28)>.1&&!pref.calm)c.globalAlpha=.54;
  if(p.transform)c.scale(1+p.transform*.68,1-p.transform*.84);
  if(!p.form)cyborg(p,phase,motion);else if(p.form===1)tank(p);else dino(p,phase);
  if(world.drone)ring(cyan,0,-40,62,2);
  c.restore();
}
function enemy(u){
  if(isGuardian(u)){drawGuardian(u);return}
  const x=u.x,y=center(u),a=u.anim;
  c.save();c.translate(x,y);c.scale(u.dir,1);
  let hot=u.fire<.48&&u.kind!=='crawler';
  const shell=u.flash>0?'#fffbd5':'#9f4743',trim=u.flash?'#ffffff':'#ed8055';
  if(u.kind==='fly'){
    for(let d of [-1,1]){
      c.save();c.scale(d,1);c.rotate(-.35+Math.sin(a*13)*.38);
      poly(dark,0,0,24,-20,56,-24,32,1,18,15);poly(shell,9,0,25,-18,50,-21,29,-4);line(trim,2,28,-17,49,-21);
      line('#ff5f4f',3,22,1,38,-8);c.restore();
    }
    disc(dark,0,0,22);ring(shell,0,0,20,4,1,5.6);disc(red,3,0,9);disc(light,5,-1,4);glow(4,0,22,red);
    for(const dx of [-1,1])line(dark,4,dx*10,11,dx*16,22,dx*10,32);
  }else if(u.kind==='boss'){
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
  }else{
    if(u.kind==='crawler'){
      for(let i=0;i<6;i++){
        let d=i<3?-1:1,h=(i%3)*9,v=Math.sin(a*12+i*3);
        line(dark,6,d*h,1,d*(h+13),-12+v*4,d*(h+24+v*6),22);line(shell,3,d*(h+13),-12+v*4,d*(h+21+v*4),10);
      }
    }else if(u.kind==='tower'){
      poly(dark,-37,47,-26,33,-15,20,-14,0,16,-7,24,36,38,47);
      box(iron,-14,18,28,25);box(trim,-5,23,10,16);
    }else{
      for(let j of [-1,1]){armor(j*11,0,j*.45*Math.sin(a*8),25,19,true);armor(j*13,23,0,20,14,true)}
      poly(dark,-33,-6,-24,-31,9,-40,28,-27,37,15,-6,20,-29,15);
      poly(shell,-22,-12,-17,-31,8,-37,30,-20,12,-11);line(trim,2,-13,-30,10,-36,25,-26);
    }
    poly(dark,-34,5,-27,-19,-8,-31,24,-22,36,-1,19,17,-22,14);
    poly(shell,-30,-2,-24,-17,-8,-28,20,-20,25,-10,1,-12,-14,1);
    line(trim,2,-24,-18,-8,-28,19,-20);
    joint(-15,2,9);line(red,5,6,0,28,-5);line(light,2,11,0,21,-3);glow(19,-3,16,red);
    if(u.kind!=='crawler'){box(dark,14,6,37,13);box(iron,22,8,28,4);box(red,47,8,4,11)}
  }
  if(hot){glow(26,0,46,'#ff541b');ring('#ffdc88',0,0,38+u.fire*36,2.6)}
  if(u.hp<u.max&&u.kind!=='boss'){box(dark,-22,-51,44,5);box('#ff7146',-21,-50,42*u.hp/u.max,3)}
  c.restore();
}

// Cache the static, faceted cliff geometry at the current backing resolution.
function platform(start,y,len,level){
  const id=start+'-'+y;
  if(!sceneCache.has(id)){
    const rock=y===ground;
    const scale=clamp(unit,1,2),tile=document.createElement('canvas'),depth=rock?170:75;
    tile.width=Math.ceil((len+90)*scale);tile.height=Math.ceil((depth+120)*scale);
    c=tile.getContext('2d');c.scale(scale,scale);c.translate(45,120);
    const rand=rng(start*3389+level),base=['#0a2028','#071d25','#100f22'][level],face=['#21414a','#14383f','#352539'][level],
      rim=['#d79861','#60aca3','#ae675f'][level],grass=['#e16026','#32b9a3','#d7483b'][level];
    if(rock){
      for(let i=0;i<len/3;i++){
        const x=rand()*len,h=6+rand()**3*46,a=rand()*14;
        poly(rand()>.56?grass:face,x-3,2,x-a+11,-h*.72,x+12,-h,x+5,2);
      }
      for(let i=0;i<len/110;i++){
        const x=rand()*len,h=rand()*52+23;
        line(face,2,x,3,x-4,-h*.55,x+8,-h);
        for(let k=0;k<9;k++){
          const d=(k%2?1:-1),b=-h*k/10;
          poly(k%3?face:grass,x,b,x+d*(rand()*25+11),b-22,x+4,b-7);
        }
      }
      box(base,0,0,len,depth);
      for(let x=0;x<len;){
        let w=Math.min(len-x,27+rand()*78),h=rand()*103+36,edge=rand()*.52*w;
        poly(face,x,0,x+w,-1,x+w-edge,h*.72,x+3,h);
        poly('#020d18a6',x+w*.6,0,x+w,5,x+w-edge,h*.86,x+w*.36,h,x+w*.61,h*.47);
        poly('#77989133',x,0,x+w*.45,1,x+w*.38,h*.45,x+2,h*.73);
        line('#030d1988',2,x+w,0,x+w-edge,h*.68,x+w*.3,h);
        x+=w;
      }
      box(tint(31,112,'#03121d00','#03121de6'),0,31,len,depth-31);
      for(let i=0;i<len/2;i++){
        let x=rand()*len,h=rand()*68;
        poly(rand()>.37?'#04172283':'#9eb2a62c',x,h,x+rand()*14,h-2,x-4,h+rand()*11);
      }
    }else{
      poly(dark,0,1,len,1,len-14,20,len*.62,30,len*.48,44,18,28);
      poly(face,5,7,len-7,8,len-25,17,30,23);line(rim,2,17,24,len-19,17);
      for(let j=0;j<3;j++)box(cyan,len*.5-10+7*j,24,4,3);
      glow(len*.5,29,22,cyan,.5);
    }
    box(dark,0,-3,len,11);
    for(let x=0;x<len;){
      const w=Math.min(len-x,25+rand()*65),dep=8+rand()*12;
      poly(face,x,-3,x+w,-4,x+w-4,dep,x+8,dep-2);
      poly(rim,x,-4,x+w-2,-4,x+w-8,0,x+rand()*w*.65,2);
      line('#ffe7a7a1',1,x,-4,x+w-6,-4);x+=w;
    }
    for(let x of [0,len-28]){box('#111d25',x,-6,28,13);box(rock?orange:cyan,x+3,-4,22,3)}
    sceneCache.set(id,{tile,scale});c=ctx;
  }
  const {tile,scale}=sceneCache.get(id);c.drawImage(tile,start-45,y-120,tile.width/scale,tile.height/scale);
}
function atmosphere(g){
  const img=$(g.map.art),level=g.run.level;
  let scale=Math.max((W+200)/img.naturalWidth,720/img.naturalHeight);
  if(img.naturalWidth)c.drawImage(img,-(img.naturalWidth*scale-W)*g.cam/(g.map.end-W),Math.min(0,(720-img.naturalHeight*scale)*.46),img.naturalWidth*scale,img.naturalHeight*scale);
  box(tint(20,700,'#05111c4f','#081a2300','#05162766'),0,0,W,H);
  const rand=rng(523+level);
  const heights=Array.from({length:22},()=>505-rand()*94);
  for(let k=0;k<20;k++){
    let x=k*355-g.cam*.56,y=heights[k];
    if(x< -350||x>W+140)continue;
    c.save();c.globalAlpha=.73;c.translate(x,y);
    const col=level===2?'#261933':'#0a343d';
    poly(col,-93,355,-66,88,-43,75,-36,42,3,28,39,69,99,98,124,365);
    if(k%3!==0){
      poly(col,-22,60,-19,-64,0,-100,15,-85,23,68);
      line('#091c25',5,-9,24,-7,-71);box('#ffbf7a',4,-73,3,20);
      const endY=heights[k+1]-y+((k+1)%3===0?53:-41);
      c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(3,-51);c.quadraticCurveTo(162,149+endY*.5,355,endY);c.stroke();
      c.beginPath();c.moveTo(3,-33);c.quadraticCurveTo(178,162+endY*.5,355,endY+11);c.stroke();
    }
    c.restore();
  }
  const mist=['#63dbd3','#55e2c4','#f6784d'][level];box(tint(485,240,mist+'00',mist+'8a',dark),0,485,W,240);
  if(level===2){
    for(let [i,px] of [4900,6280,7820,9210,10660].entries()){
      const x=(px-g.cam-W*.5)*.8+W*.5;
      if(x< -460||x>W+460)continue;
      c.save();c.globalAlpha=.78;
      poly('#211933',x-400,560,x,174,x+408,560);
      poly('#583048',x,174,x+408,560,x+29,560);
      for(let j=0;j<9;j++)line('#170f2785',6,x-j*16,188+j*16,x+16,214+j*34,x+j*16,188+j*16);
      line('#f49158',3,x-385,547,x,174,x+402,554);
      glow(x,179,88,'#ff5c21',.7);disc('#161831',x,178,26);ring('#ffab55',x,178,26,2);
      label(['I','II','III','IV','V'][i],x,178,20,'#ffdec3');c.restore();
    }
  }
  if(level!==1)for(let i=0;i<13;i++){
    let x=((i*27+360+t*21-g.cam*.17)%(W+420)+W+420)%(W+420)-230,y=176+Math.sin(i*335)*21+i*4;
    const h=Math.sin(t*4+i)*5;line('#1125339a',1.45,x-7,y-h,x,y,x+7,y-h);
  }
  for(let i=0;i<85;i++){
    const x=((rand()*12000-g.cam*.8-t*15)%(W+30)+W+30)%(W+30);
    let y=rand()*680+Math.sin(t+i)*14;
    disc(i%2?'#ffffd8b3':'#ffb96bbb',x,y,rand()*1.9);
  }
}
function checkpoint(x,on,portal=false){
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
  if(cacheLevel!==g.run.level){sceneCache.clear();cacheLevel=g.run.level}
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
    y+=Math.sin(t*2.5)*6;glow(x,y,50,'#fca224');poly(dark,x-20,y,x,y-27,x+20,y,x,y+27);
    poly('#ffb234',x-15,y,x,y-21,x+15,y,x,y+21);poly('#fff9bb',x-9,y,x,y-14,x+9,y,x,y+14);
    box(dark,x-20,y-52,40,19);label('KYO',x,y-42,12,'#ffdb72');
  });
  for(let l of g.loot){glow(l.x,l.y,23,cyan);box(cyan,l.x-7,l.y-2,14,4);box(cyan,l.x-2,l.y-7,4,14)}
  for(let u of g.units)if(abs(u.x-g.cam-W/2)<W/2+160)enemy(u);
  if(g.boss?.beam>0&&!g.won){
    const live=g.boss.beam<.26;
    box(live?'#ff4935aa':'#ff543333',9700,ground-66,1530,65);
    for(let y=ground-60;y<ground;y+=12)line(live?'#fff2be':'#ff5933',live?5:1,9700,y,11300,y);
  }
  if(!g.dead)actor(g.p);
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
    if(mirror.form===0)cyborg(mirror,Math.sin(k*6),.75);
    if(mirror.form===1)tank(mirror);
    if(mirror.form===2)dino(mirror,Math.sin(k*6));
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
