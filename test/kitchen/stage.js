import * as T from './three.module.min.js';
import {createChef} from './chef.js?v=sip-1';
import {vegetable} from './vegetables.js';
import {makeSoup} from './soup.js?v=sip-1';
import {makeBite} from './bite.js?v=sip-1';
import {makeCup} from './cup.js?v=sip-1';

const PI=Math.PI, tau=PI*2, sin=Math.sin, cos=Math.cos;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=p=>{p=clamp(p);return p*p*(3-2*p)};
const ink=0x673722;
// Fixed framing, parallel projection. All meshes use the same small paint palette.
export function makeStage(canvas, onLost, onRestore) {
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setClearColor(0,0);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,7,-7,.1,60);
 camera.position.z=22;
 const sun=new T.DirectionalLight(0xfff3db,2);
 sun.position.set(-6,9,5);
 scene.add(sun,new T.HemisphereLight(0xfffcf0,0xf1b688,1.78));
 const chef=createChef();
 scene.add(chef.group);
 // Hide only the part of the apron below the back edge of the illustrated table.
 const rim=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({colorWrite:false}));
 rim.renderOrder=-10;scene.add(rim);
 const palette=new Map();
 const tones=new T.DataTexture(new Uint8Array([26,91,163,239]),4,1,T.RedFormat);
 tones.minFilter=tones.magFilter=T.NearestFilter;tones.needsUpdate=true;
 const outline=new T.MeshBasicMaterial({color:ink,side:T.BackSide});
 function material(color,flat=false) {
   const id=color+'-'+flat;
   if(!palette.has(id))palette.set(id,flat?new T.MeshBasicMaterial({color}):new T.MeshToonMaterial({color,gradientMap:tones}));
   return palette.get(id);
 }
 function group(root,x=0,y=0,z=0){
   const o=new T.Group();root.add(o);o.position.set(x,y,z);return o;
 }
 const sphere=new T.SphereGeometry(1,16,10);
 const shells=new Map();
 function mesh(root,g,c,x,y,z,stroke=.034,flat=false) {
   const o=new T.Mesh(g,material(c,flat));o.position.set(x,y,z);root.add(o);
   if(stroke){
     const key=g.uuid+':'+stroke;
     if(!shells.has(key)){
       const h=g.clone(),pos=h.attributes.position,n=h.attributes.normal;
       for(let i=0;i<pos.count;i++)pos.setXYZ(i,pos.getX(i)+stroke*n.getX(i),pos.getY(i)+stroke*n.getY(i),pos.getZ(i)+stroke*n.getZ(i));
       shells.set(key,h);
     }
     o.add(new T.Mesh(shells.get(key),outline));
   }
   return o;
 }
 function ball(root,c,x,y,z,a,b=a,d=a,edge=.04,flat=false){
   const o=mesh(root,sphere,c,x,y,z,edge,flat);o.scale.set(a,b,d);return o;
 }
 function cord(root,c,pts,r,stroke=.028){
   const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
   return mesh(root,new T.TubeGeometry(curve,24,r,10),c,0,0,0,stroke);
 }
 function rounded(root,c,width,depth,high,rad,y=0) {
   const s=new T.Shape(),w=width/2,h=depth/2,r=rad;
   s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);
   s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);
   s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);
   const g=new T.ExtrudeGeometry(s,{depth:high,bevelEnabled:true,bevelSegments:3,bevelSize:.08,bevelThickness:.08,curveSegments:7});
   g.rotateX(-PI/2);return mesh(root,g,c,0,y,0,.042);
 }
 function shadow(root,x,z,a,b,y=-.08){
   const o=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:0x8e4318,transparent:true,opacity:.29,depthWrite:false}));
   o.rotation.x=-PI/2;o.position.set(x,y,z);o.scale.set(a,b,1);root.add(o);return o;
 }
 const table=group(scene), props=group(table),board=group(props),sink=group(props);
 shadow(board,.12,.2,4.16,2.64);
 rounded(board,0xc2793f,7.55,4.35,.33,.66);
 rounded(board,0xffcd82,7.52,4.32,.09,.64,.32);
 for(let i=0;i<8;i++){
   const z=-1.8+i*.5,x=i%2?-3.32:2.1;
   cord(board,0xd99959,[[x,.5,z],[x+.25,.5,z+.03],[x+.73,.5,z-.03],[x+1.18,.5,z]],.015,0);
 }
 ball(board,0x965827,-3.26,.51,-1.61,.18,.024,.18,0,true);
 // Enamel sink, with a rolled rim and a brass tap.
 const aqua=0x69cfbe;
 shadow(sink,.15,.22,3.63,2.5);
 rounded(sink,aqua,6.42,3.68,1.02,.93);
 rounded(sink,0xfff2c8,6.64,3.89,.18,1.03,1.02);
 rounded(sink,0x52b4ad,6.12,3.4,.045,.91,1.20);
 rounded(sink,0x89dce0,5.87,3.13,.025,.88,1.29);
 for(let k=0;k<3;k++){
   const x=(k-1)*1.43;
   for(let j=0;j<5;j++)ball(sink,0xfff8d7,x+.205*sin(j*tau/5),.55+.2*cos(j*tau/5),1.931,.134,.145,.032,0,true);
   ball(sink,0xffae32,x,.55,1.964,.105,.113,.04,0,true);
 }
 for(let i=0;i<5;i++){
  const x=i%2?1.54:-2.39,z=-.94+.52*i;
  cord(sink,0xe2ffef,[[x,1.41,z],[x+.24,1.41,z-.02],[x+.52,1.41,z+.04],[x+.8,1.41,z]],.028,0);
 }
 const brass=0xffb445;
 cord(sink,brass,[[-2.34,1.24,-1.32],[-2.34,3.39,-1.32],[-2.23,3.89,-1.29],[-1.89,4.12,-1.25],[-1.43,4.08,-1.17],[-.46,3.9,-.42],[-.21,3.7,-.24],[-.21,3.44,-.24]],.165,.045);
 ball(sink,0xffe18a,-2.34,1.52,-1.32,.43,.26,.39,.1);
 ball(sink,0xffcc5c,-2.34,2.38,-1.24,.33,.32,.41,.09);
 const handle=ball(sink,0xf87554,-2.34,2.38,-.77,.55,.15,.14,.11);
 ball(sink,0xffdc84,-.21,3.48,-.24,.27,.18,.27,.13);
 const drops=Array.from({length:12},()=>ball(sink,0x59c6ef,0,0,0,.1,.15,.1,.09,true));
 const tomato=vegetable('tomato'),onion=vegetable('onion'),carrot=vegetable('carrot');
 const veg=[tomato,onion,carrot];props.add(...veg);
 const skin=onion.getObjectByName('skin'),tip=carrot.getObjectByName('tip'),middle=carrot.getObjectByName('middle');
 const foodShadow=shadow(props,0,.1,1,.72,.53);
 const slicer=group(props),peeler=group(props);
 // A rounded toy knife held across the carrot, perpendicular to its length.
 const steel=0xd5e6ed;
 const blade=new T.Shape();
 blade.moveTo(-1.58,.55);blade.lineTo(1.23,.55);blade.lineTo(1.23,-.09);
 blade.quadraticCurveTo(-1.52,-.23,-1.58,.55);
 const bladeMesh=mesh(slicer,new T.ExtrudeGeometry(blade,{depth:.12,bevelSize:.043,bevelThickness:.04,bevelSegments:2}),steel,0,0,0,.035);
 bladeMesh.rotation.y=-PI/2;
 cord(slicer,0xce5944,[[0,.38,1.24],[0,.38,1.98],[0,.38,2.73]],.21,.04);
 ball(slicer,0xd75437,0,.38,2.73,.21);
 slicer.rotation.y=.19;
 cord(peeler,0x61beaa,[[-.62,.2,0],[-.52,-.42,0],[0,-.71,0],[.52,-.42,0],[.62,.2,0]],.105);
 cord(peeler,steel,[[-.61,.14,0],[.61,.14,0]],.105);
 ball(peeler,0xffac45,0,-1.24,0,.25,.74,.25,.075);
 const pot=makeSoup(false),bowl=makeSoup(true);
 props.add(pot.group,bowl.group);
 const soupShadow=shadow(props,.12,.21,2.86,2.66);
 const parcel=group(props);
 const bubbles=Array.from({length:12},(_,i)=>ball(parcel,i%2?0xfffadb:0xb1ebfa,0,0,0,.15,.15,.15,.04,true));
 const bite=makeBite(scene,chef,bowl);
 const drink=makeCup(scene,chef,table);
 const all=[...veg,sink,board,slicer,peeler,pot.group,bowl.group,foodShadow,soupShadow,parcel,bite.cup,drink.group];
 let aspect=1.4,shown=true,ended=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function resize(){
   const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
   aspect=height/width;
   camera.top=aspect*5;camera.bottom=-camera.top;camera.updateProjectionMatrix();
   renderer.setPixelRatio(Math.min(1.65,devicePixelRatio||1,740/width));
   renderer.setSize(width,height,false);
   table.scale.setScalar(Math.min(1.04,aspect*.74));
   table.position.set(0,-aspect*3.10,1);
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 function render(s,time,anim,p){
   if(!shown||ended)return;
   const t=reduced?0:time,down=sin(p*PI),cut=anim==='cut',wash=anim==='wash',peel=anim==='peel',feed=anim==='serve';
   const st=s.step,drinking=s.sip&&anim==='drink';
   const size=chef.place(aspect,feed||drinking?p:0,reduced);
   rim.position.set(0,aspect*.19-6,chef.group.position.z+.865*chef.group.scale.x);
   // A small invitation during a hint. The action still waits for a touch.
   const pulse=s.hint&&!anim&&!reduced?sin(t*3.5)**2:0;
   const react=anim===['wash','peel','cut','stir'][st]&&s.taps===[1,1,2,3][st];
   const expression=s.sip?(drinking?'drink':s.drank?'yum':'idle'):s.done?'yum':feed?'eat':react?'happy':'idle';
   chef.update(t,expression,p,s.look||0);
   all.forEach(o=>o.visible=false);
   table.rotation.x=st===0?.40:st<3?.73:.54;
   const lifting=anim==='place'?1-ease(p):0;
   const bounce=lifting*.45;
   if(st===0){
     sink.visible=true;
     sink.position.y=-.81;
     handle.rotation.z=pulse*.29;
     for(let i=0;i<drops.length;i++){
       const a=(t*(wash?3.65:.84)+i*.157)%1,o=drops[i];
       o.visible=wash||i===0;
       o.position.set(-.21+(wash?.106*sin(i*3):0),3.3-1.8*a*a,-.24+.16*a);
       o.scale.set(.096,.138+.08*a,.10);
     }
     if(s.food){
       tomato.visible=true;tomato.scale.setScalar(1.07);
       tomato.position.set(-.03,.5+bounce+down*.15,.23);
       tomato.rotation.z=wash?sin(p*tau*2)*.36:.08;
       tomato.rotation.y=wash?p*tau:0;
       foodShadow.visible=true;foodShadow.position.set(0,.61,.24);
       if(wash){
         parcel.visible=true;
         bubbles.forEach((o,i)=>{
           const f=(3*p+i*.34)%1;
           o.position.set(cos(i*2.4)*(1+f),.88+sin(PI*f)*(1.35+i%3*.31),.37+sin(i*2.4)*1.3);
           o.scale.setScalar(.045+.10*sin(PI*f));
         });
       }
     }
   }else if(st<3){
     board.visible=true;
     const o=veg[st];o.visible=s.food;
     foodShadow.visible=s.food;foodShadow.position.set(0,.53,.14);
     foodShadow.scale.set(st===1?1.27:2.57,.77,1);
     if(st===1){
       onion.position.set(0,.56+(s.tool?0:bounce),.35);onion.scale.setScalar(1.24);
       onion.rotation.y=peel?p*PI:0;
       onion.rotation.z=pulse*.09;
       skin.visible=!(peel&&p>.77);
       skin.position.y=peel?ease(p*1.3)*1.42:0;
       skin.scale.setScalar(peel?1+down*.18:1);
       peeler.visible=s.tool;
       peeler.position.set(peel?1.9-1.35*down:1.91,2.17+(peel?1.05*cos(p*tau):bounce),1.23);
       peeler.rotation.z=peel?-.46+down*1.5:-.61;
     }else{
       carrot.position.set(.29,.54+(s.tool?0:bounce),.18);
       carrot.scale.setScalar(1.18);
       const split=cut?ease((p-.30)/.48):1;
       const a=s.taps>=2?1:s.taps===1?split:0,b=s.taps===2?split:0;
       tip.position.x=1.45+a*.32+b*.16;tip.rotation.y=a*.80;tip.position.z=-.17*a;
       middle.position.x=.25+b*.29;middle.rotation.y=.51*b;middle.position.z=.12*b;
       slicer.visible=s.tool;
       const x=.29+1.18*((s.taps-(cut?1:0))===0?.9:-.4);
       slicer.position.set(x+.48*(1-(cut?sin(PI*clamp(p/.72)):0)),2.49+(cut?-1.75*sin(PI*clamp(p/.72)):bounce),-.68);
       slicer.rotation.z=-.43+(cut?.40*down:.09*pulse);
     }
   }else if(s.sip){
     const lift=drink.pose(drinking?p:s.drank?1:0,s.filled,t,reduced);
     soupShadow.visible=true;
     soupShadow.position.z=.81;
     soupShadow.scale.set(1.93-lift*.48,1.42-lift*.42,1);
   }else{
     const cooking=st===3,dish=cooking?pot:bowl;
     dish.group.visible=true;soupShadow.visible=true;
     dish.group.position.set(0,-.21+(cooking?0:pulse*.14),0);
     if(cooking){
       pot.update(t,anim==='stir',p);
       pot.ladle.visible=s.tool;pot.ladle.rotation.z+=pulse*.17;
     }else bite.pose(s.done?1:feed?p:0,t,size,reduced);
     const footprint=cooking?1:dish.group.scale.x/1.07;
     soupShadow.position.z=.21+dish.group.position.z;
     soupShadow.scale.set(2.86*footprint,2.66*footprint,1);
   }
   renderer.render(scene,camera);
 }
 function cleanup(){
   if(ended)return;ended=true;observer.disconnect();
   const disposable=new Set();
   scene.traverse(o=>{if(!o.isMesh)return;disposable.add(o.geometry);for(const m of [].concat(o.material)){disposable.add(m);if(m.gradientMap)disposable.add(m.gradientMap)}});
   disposable.forEach(item=>item.dispose());renderer.dispose();
 }
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();shown=false;onLost()});
 canvas.addEventListener('webglcontextrestored',()=>{if(!ended){shown=true;onRestore();resize()}});
 return {render,cleanup};
}
