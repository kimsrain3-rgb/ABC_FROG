import * as T from './three.module.min.js';
import {sculpt} from './soup.js?v=taste-1';

const ink=0x57352a,white=0xfffbea,aqua=0x60cfea;
function ease(p,a,b){
  const t=Math.max(0,Math.min(1,(p-a)/(b-a)));
  return t*t*(3-2*t);
}

export function makeCup(scene,chef,table){
  const group=new T.Group();
  group.name='Water cup';scene.add(group);
  // Paint the far wall and just the edges of the near wall so the water
  // stays legible even on devices without transparent glass shaders.
  const glass=new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide});
  sculpt(group,'Sky glass',({shape,lathe,band,tube,oval,dab})=>{
    const amber=[[1.1,1.91,0],[1.72,1.91,0],[2.02,1.58,0],[1.98,1.11,0],[1.62,.72,0],[1.11,.69,0]];
    tube(amber,.183,0xff9a38,.042);
    tube([[1.24,1.994,.137],[1.72,1.992,.143],[1.952,1.79,.146]],.045,0xffdc86);
    shape(new T.CylinderGeometry(1.184,1.184,2.08,48,1,true),0xd6f7fc,[0,1.29,0],undefined,undefined,0,glass);
    lathe([[0,0],[.93,0],[1.11,.064],[1.19,.19],[1.19,.265],[0,.265]],aqua,.04);
    for(const s of [-1,1]){
      tube([[1.16*s,.228,0],[1.16*s,1.24,0],[1.16*s,2.28,0]],.043,aqua,.039);
      tube([[s*.992,.37,.66],[s*.992,1.2,.66],[s*.992,2.16,.66]],.037,0xc7faff);
    }
    band(1.163,.257,.064,0x47b6db,.018);
    band(1.177,2.34,.109,aqua,.04);
    band(1.209,2.358,.084,0xb7faff);
    tube([[-1.095,2.406,.58],[-.89,2.404,.883],[-.591,2.399,1.107]],.04,white);
    tube([[-.83,2.033,.891],[-.83,1.846,.891],[-.83,1.55,.891]],.08,white);
    dab([-.83,1.268,.89],[.068,.087,.067],white);
    dab([.779,.886,.938],[.061,.114,.063],white);

    // A little froggy stamp on the front of the cup.
    oval([0,1.126,1.19],[.578,.365,.103],0xb5e75a,.034);
    for(const s of [-1,1]){
      oval([s*.317,1.393,1.175],[.21,.207,.102],0xb5e75a,.031);
      dab([s*.317,1.405,1.282],[.128,.125,.037],white);
      dab([s*.311,1.389,1.316],[.076,.085,.031],ink);
      dab([s*.311-.017,1.43,1.344],[.026,.026,.008],white);
      dab([s*.367,1.12,1.282],[.101,.071,.028],0xff8368);
    }
    tube([[-.181,1.123,1.297],[0,1.052,1.304],[.181,1.123,1.297]],.028,ink);
  });
  const water=sculpt(group,'Water',({lathe,dab,band,tube})=>{
    lathe([[1.141,0],[1.141,1],[0,1]],0x41b8fc);
    dab([0,.994,0],[1.141,.018,1.141],0x66e6ff);
    band(1.125,1,.031,0xc5fdfd);
    tube([[.21,1.028,.823],[.481,1.028,.713],[.636,1.028,.556]],.026,white);
    dab([-.74,1.035,.123],[.146,.028,.081],white);
  });
  water.position.y=.26;
  const surfaces=water.children.map(({geometry})=>{
    const pos=geometry.attributes.position;
    return {pos,rest:pos.array.slice()};
  });
  let lastHeight=-1,lastSlope=0;
  function fill(height,slope){
    water.visible=height>.025;
    if(!water.visible||height===lastHeight&&slope===lastSlope)return;
    lastHeight=height;lastSlope=slope;
    // Shear only the top ring as the cup tips. The floor stays put.
    for(const {pos,rest} of surfaces){
      for(let j=1;j<rest.length;j+=3)if(rest[j]>.5){
        pos.array[j]=height+rest[j]-1+rest[j+1]*slope;
      }
      pos.needsUpdate=true;
    }
  }

  const lip=new T.Vector3(),seat=new T.Vector3(),target=new T.Vector3();
  const rim=new T.Vector3(),grip=new T.Vector3();
  function pose(p,filled,time,reduced){
    const hold=ease(p,0,.135)*(1-ease(p,.844,.98));
    const lift=ease(p,.136,.421)*(1-ease(p,.65,.842));
    const tip=ease(p,.413,.572)*(1-ease(p,.631,.728));
    const swallow=ease(p,.488,.645);
    const h=Math.max(0,Math.min(3,filled||0))*.585*(1-swallow);
    const slope=Math.min(h*.69,(2.005-h)*.77,.64*tip);
    fill(h,-slope);

    group.visible=true;
    const scale=table.scale.x*(1.17-.385*lift);
    group.scale.setScalar(scale);
    group.rotation.set(.412-.262*lift-.443*tip,0,-.061*tip,'ZXY');
    table.localToWorld(seat.set(-.346,-.28,.649));
    chef.lips.getWorldPosition(lip);
    // Keep the back edge at the lip throughout the sip, even as the head nods.
    rim.set(0,2.34,-1.177).applyQuaternion(group.quaternion).multiplyScalar(scale);
    target.copy(lip).sub(rim);
    target.z+=.092*scale;target.y-=.046*scale;
    group.position.lerpVectors(seat,target,lift);
    if(!reduced)group.position.x-=.31*lift*(1-lift)*4;
    group.localToWorld(grip.set(-1.053,1.032,.719));
    chef.reach(0,grip,hold);
    group.localToWorld(grip.set(2.017,1.383,.112));
    chef.reach(1,grip,hold);
    return lift;
  }
  return {group,pose};
}
