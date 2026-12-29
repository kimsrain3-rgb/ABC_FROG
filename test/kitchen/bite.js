import * as T from './three.module.min.js';
import {makeTastingSpoon} from './soup.js?v=taste-1';
import {mealAt,ease} from './meal.js?v=taste-1';

// All positions come from the same progress clock as the recipe. The bowl
// and the chef have different parents, so do the reach in world space.
export function makeBite(scene,chef,bowl){
  const spoon=makeTastingSpoon();
  const cup=spoon.group;
  scene.add(cup);
  const rim=new T.Vector3(),lip=new T.Vector3(),grip=new T.Vector3();
  const rest=new T.Vector3(),scoop=new T.Vector3();
  function pose(progress,time,size,reduced){
    const {index,p,full,eaten}=mealAt(progress);
    // Keep both hands in place while the spoon returns for the next bite.
    const hold=ease(progress,.005,.068)*(1-ease(progress,.945,.999));
    const dip=ease(p,.14,.26)*(1-ease(p,.28,.37));
    const lift=ease(p,.30,.598)*(1-ease(p,.72,.967));
    const sip=ease(p,.575,.656)*(1-ease(p,.68,.773));
    const dish=bowl.group;
    cup.visible=true;
    dish.position.z=-hold*(reduced ? .65 : 2.19);
    dish.scale.setScalar(1.07-.105*hold);
    bowl.update(time,false,0,eaten);
    dish.localToWorld(rim.set(-2.09,1.83,-.91));
    chef.reach(0,rim,hold);

    // The spoon lies on the right rim until the hand reaches it. Sweep
    // through the surface, lift the vegetables clear, then tip at the lip.
    dish.localToWorld(rest.set(1.14,1.825-.31*eaten,-.48));
    dish.localToWorld(scoop.set(index===0?-.4:index===1?.56:.07,1.81-(.292+.19*index)*dip,index===1?.31:-.15));
    chef.lips.getWorldPosition(lip);
    lip.x+=(.255-.14*sip)*size;
    lip.y-=(.125-.068*sip)*size;
    lip.z+=(.56-.20*sip)*size;
    const scale=size*(1.02+.16*hold);
    cup.scale.setScalar(scale);
    const sweep=ease(p,.133,.294)*(1-ease(p,.72,.922));
    cup.position.lerpVectors(rest,scoop,sweep).lerp(lip,lift);
    const arc=4*lift*(1-lift);
    cup.position.y+=size*(arc*.32+.195*Math.sin(Math.PI*sweep)*(1-lift));
    cup.position.x+=size*arc*(p<.7?-.20:.61);
    const tilt=.276+.23*dip-.55*lift+.23*sip-.154*eaten*(1-lift);
    cup.rotation.set(.535-.25*lift-.23*sip,-.34*lift,tilt,'ZXY');
    spoon.food.visible=full>0;
    spoon.food.rotation.y=index*2.23;
    spoon.food.scale.setScalar(Math.max(.001,full));
    spoon.food.position.set(-sip*.134,.015,-sip*.171);
    spoon.grip.getWorldPosition(grip);
    // Grip before the dip, release only after resting the spoon on the rim.
    chef.reach(1,grip,ease(progress,0,.044)*(1-ease(progress,.973,1)));
  }
  return {cup,pose};
}
