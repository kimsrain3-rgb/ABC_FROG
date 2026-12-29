import * as T from './three.module.min.js';

const {PI,sin,cos}=Math;
const mix=(a,b,f)=>a+(b-a)*f;
function ramp(x,a,b){
 const u=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return u*u*(3-2*u);
}

// Local positions follow the lobes of the baked tomato. The little patches
// ride the fruit until each passes under the jet, then wash down the skin.
export function makeWash(tomato,sink,handle,ball,group){
 const mud=[[-.64,1.04,.99,.13],[.61,.84,1,.42],[.06,1.25,.91,.68]].map(([a,y,r,at])=>{
   const patch=group(tomato,sin(a)*r,y,cos(a)*r*.965);
   patch.rotation.y=a;
   patch.rotation.x=-(y-.8)*.85;
   ball(patch,0x974a25,0,0,.008,.185,.109,.053,0,true);
   ball(patch,0xb76630,.097,.06,.01,.107,.118,.057,0,true);
   ball(patch,0x9a522c,-.18,.14,-.01,.055,.056,.052,0,true);
   return {patch,y,at};
 });
 const water=group(sink,-.21,3.57,.04);
 ball(water,0x5dcaff,0,-.60,0,.123,.76,.11,.06,true);
 ball(water,0xd4ffff,-.048,-.50,.094,.034,.56,.025,0,true);
 const drops=Array.from({length:14},(_,i)=>ball(sink,i%3?0x8ce8ff:0xfffce6,0,0,0,.1,.1,.1,.055,true));
 const beads=[-.49,0,.48].map(a=>{
   const drop=group(tomato);
   ball(drop,0x6ed8f6,0,0,0,.083,.16,.065,0,true);
   ball(drop,0xfffee8,-.02,.046,.049,.026,.06,.022,0,true);
   return {drop,a};
 });
 const sparkles=[-1,1].map(side=>{
   const g=group(sink,side*1.32,2.24+side*.23,.66);
   ball(g,0xfffde0,0,0,0,.066,.31,.07,0,true);
   ball(g,0xfffde0,0,0,0,.23,.066,.07,0,true);
   return g;
 });
 return (p,bounce,pulse,time,reduced)=>{
   const rinse=ramp(p,0,.08)*(1-ramp(p,.77,.84)),roll=p*7.55;
   water.visible=rinse>0;
   water.scale.set(rinse,rinse,rinse);
   handle.rotation.z=.29*pulse+.73*rinse;
   tomato.scale.setScalar(1.09);
   tomato.position.set((-.20+.49*cos(roll))*rinse,.54+bounce,.12);
   tomato.rotation.set(-.12,.28*sin(roll)*rinse,-.05-.12*rinse*cos(roll));
   for(const {patch,at,y} of mud){
     const clean=ramp(p,at-.04,at+.085);
     patch.visible=clean<1;
     patch.scale.setScalar(1-clean);
     patch.position.y=y-clean*.11;
   }
   for(const {drop,a} of beads){
     drop.visible=rinse>0;
     if(!drop.visible)continue;
     const f=(p*3.9+a+1)%1,h=1.48-f*1.12;
     const r=1.06*Math.sqrt(1-((h-.82)/.87)**2);
     drop.position.set(sin(a)*r,h,cos(a)*r*.965);
     drop.rotation.set((f-.52)*1.51,a,0,'YXZ');
     drop.scale.setScalar(rinse*sin(PI*f));
   }
   drops.forEach((o,i)=>{
     if(!i){
       const a=time*.84%1;
       o.visible=!p;
       o.position.set(-.21,3.53-2.08*a*a,.04);
       o.scale.set(.088,.128+.06*a,.088);
       return;
     }
     o.visible=rinse>0;
     if(!o.visible)return;
     const f=(p*6.3+i*.347)%1,side=i%2?1:-1;
     const jump=reduced?0:.45*sin(PI*f);
     const size=rinse*(.043+.056*sin(PI*f));
     o.position.set(-.21+side*f*(.68+i%4*.33),3.09+jump-1.66*f*f,.16+f*(i%3?.53:1.55));
     o.scale.set(size,size*(1+f*.8),size);
   });
   sparkles.forEach((o,i)=>{
     const a=p-.76-i*.07;
     o.visible=a>0;
     if(o.visible)o.scale.setScalar(.35+.77*sin(PI*Math.min(a/.2,1)));
   });
 };
}

// Sweep the same 40-sided bulb profile as the Blender source. Each third of
// the skin is a double-sided leaf, with an ink edge and pale raised seams.
const heights=[2.26,2.195,2.045,1.915,1.75,1.62,1.45,1.291,1.098,.89,.666,.455,.26,.118,.05,0];
const radii=[0,.069,.142,.235,.407,.57,.747,.881,.964,1,.978,.906,.759,.555,.33,0];
function sample(values,v){
 const f=15*v,i=Math.min(14,Math.floor(f));
 return mix(values[i],values[i+1],f-i);
}
function layer(onion,material,index,shadow){
 const shape=new T.PlaneGeometry(1,1,18,30);
 const pos=shape.attributes.position,colors=[];
 for(let i=0;i<pos.count;i++){
   const x=i%19;
   const c=x===0||x===18?0x904068:x%6===3?0xfabde0:x%6===2?0xb56290:i>350?0xb06294:0xd17eb0;
   new T.Color(c).toArray(colors,3*i);
 }
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const leaf=new T.Mesh(shape,material);
 leaf.name='Onion peel '+(index+1);
 leaf.frustumCulled=false;
 onion.add(leaf);
 pos.setUsage(T.DynamicDrawUsage);
 const side=index===1?1:-1;
 const endX=side*1.84+(index===2?-.25:0),endZ=index===2?-1.05:.43;
 const shade=shadow(onion,endX,endZ+.12,0,0,-.046);
 return (p,rotation)=>{
   const q=p-index*.28,blade=ramp(q,.08,.25);
   const fly=ramp(q,.23,.345);
   shade.visible=fly>.4;
   shade.scale.set(.46*fly,.56*fly,1);
   const angle=index*2*PI/3+rotation;
   for(let j=0;j<=30;j++){
     const v=j/30,loose=Math.max(0,blade-v);
     const r=sample(radii,v),y=sample(heights,v);
     const open=ramp(loose,0,.27),bend=loose*5.4;
     for(let k=0;k<=18;k++){
       const u=(k-9)/9,a=u*PI/3+angle;
       const radius=r*(1+.014*cos(a*10+.45*y));
       let x=radius*sin(a)+.54*Math.max(0,y-1.74)**2;
       let h=y,z=radius*cos(a);
       if(loose>0){
         // Fold from the moving blade, keeping the unpeeled end attached.
         x=mix(x,side*loose*1.36+u*r*.54,open);
         h=mix(y,sample(heights,blade)+.38*sin(bend)+.43*loose,open);
         z=mix(z,sample(radii,blade)+.53*(1-cos(bend))+.21*loose-.12*u*u*r,open);
       }
       // The released strip settles on the board, independent of the next turn.
       const curl=v*5.1;
       x=mix(x,endX+side*.37*sin(curl),fly);
       h=mix(h,-.045+.24*(1+cos(curl))+.085*u*u*r,fly)+.45*sin(PI*fly);
       z=mix(z,endZ+u*r*.51+.24*v,fly);
       pos.setXYZ(j*19+k,x,h,z);
     }
   }
   pos.needsUpdate=true;
   shape.computeVertexNormals();
 };
}

export function makePeel(onion,peeler,shadow){
 const skin=onion.getObjectByName('skin'),core=onion.getObjectByName('core');
 skin.visible=false;
 const mat=skin.children[0].material.clone();
 mat.side=T.DoubleSide;
 const layers=[0,1,2].map(i=>layer(onion,mat,i,shadow));
 let previous=-1;
 // The origin of this tool is the centre of its cutting edge.
 for(const part of peeler.children)part.position.y-=.14;
 return (p,bounce)=>{
   const rotation=-2*PI/3*(ramp(p,.25,.36)+ramp(p,.53,.64));
   if(previous!==p){
     core.rotation.y=rotation;
     layers.forEach(move=>move(p,rotation));
     previous=p;
   }
   const q=p-.28*Math.max(0,Math.min(2,Math.floor((p-.08)/.28)));
   const stroke=ramp(q,.08,.25),back=p>.81?0:ramp(q,.25,.36);
   const blade=stroke*(1-back),lift=sin(PI*back);
   const contact=ramp(p,0,.08)*(1-ramp(p,.81,.93));
   // Clear the lower shoulder instead of following the rind under the bulb.
   const edge=Math.min(.72,blade),release=ramp(blade,.70,1);
   const y=sample(heights,edge),r=sample(radii,edge);
   peeler.position.set(mix(2.16,.13+.82*lift+.50*release,contact),
     mix(2.28+bounce,.67+1.24*y+.58*lift-.24*release,contact),
     mix(1.23,.47+1.24*r+1.09*lift+.28*release,contact));
   peeler.rotation.set((-1.06-.78*blade)*contact,0,mix(-.61,.24+.38*blade,contact));
 };
}
