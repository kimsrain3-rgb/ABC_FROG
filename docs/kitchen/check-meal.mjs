// Node-only checks for a complete meal and replay in both renderers.
import assert from 'node:assert/strict';
import {Scene,Group,Vector3} from '../../test/kitchen/three.module.min.js';
import {createChef} from '../../test/kitchen/chef.js';
import {makeSoup} from '../../test/kitchen/soup.js';
import {makeBite} from '../../test/kitchen/bite.js';
import {makeFlatBite} from '../../test/kitchen/flat-bite.js';
import {mealAt,tasteTimes} from '../../test/kitchen/meal.js';

const scene=new Scene(),chef=createChef(),bowl=makeSoup(true),table=new Group();
scene.add(chef.group,table);
table.add(bowl.group);
const {cup,pose}=makeBite(scene,chef,bowl);
const find=name=>scene.getObjectByName(name);
const right=chef.group.children.find(n=>n.name==='Three little fingers'&&n.position.x>0);
const grip=find('Spoon grip'),bite=find('A spoonful'),broth=find('Golden broth');
const veg=find('Garden vegetables'),eye=find('Laughing eye'),patch=find('Peach cheek');
const world=o=>o.getWorldPosition(new Vector3());
const nodes=new Set(),geometries=new Set();
scene.traverse(n=>{nodes.add(n);if(n.isMesh)geometries.add(n.geometry)});
const visibleVeg=()=>veg.children.filter(part=>part.visible).length;
assert.equal(tasteTimes.length,3);
for(const aspect of [1.31,1.71])for(const reduced of [false,true]){
  table.rotation.x=.54;
  table.scale.setScalar(Math.min(1.04,aspect*.74));
  table.position.set(0,-aspect*3.1,1);
  function frame(p){
    const time=reduced?0:p*9.6;
    const size=chef.place(aspect,p,reduced);
    chef.update(time,p===0?'idle':p===1?'yum':'eat',p);
    bowl.group.position.set(0,-.21,0);
    pose(p,time,size,reduced);
    scene.updateMatrixWorld(true);
    if(p>=.05&&p<=.97)assert(world(right).distanceTo(world(grip))<1e-5,'handle stays in hand');
    return world(cup).distanceTo(world(chef.lips))/size;
  }
  frame(0);
  const rest=world(cup);
  let previous=0;
  for(let i=0;i<=300;i++){
    const p=i/300;
    frame(p);
    let count=0;
    scene.traverse(n=>{
      assert(nodes.has(n)&&n.matrixWorld.elements.every(Number.isFinite),n.name);
      if(n.isMesh)assert(geometries.has(n.geometry));
      count++;
    });
    assert.equal(count,nodes.size);
    const served=mealAt(p).eaten;
    assert(served>=previous && served<=1,'soup only decreases');
    assert(Math.abs(broth.position.y+served*.597)<1e-8);
    previous=served;
  }
  for(const [i,at] of tasteTimes.entries()){
    const t=x=>(i+x)/3;
    frame(t(.26));
    const dip=bowl.group.worldToLocal(world(cup));
    assert(dip.y<1.667+broth.position.y+.035 && !bite.visible,'dip into remaining soup');
    assert.equal(visibleVeg(),3-i);
    const loaded=frame(t(.34));assert(bite.visible);
    const lifted=frame(t(.48));assert(bite.visible && lifted<loaded);
    assert(frame(at)<.6 && bite.visible && broth.visible,'each taste at the lips');
    frame(t(.745));assert(!bite.visible&&eye.visible&&patch.scale.y>1.2,'chew with eyes closed');
    frame(t(.955));assert.equal(visibleVeg(),2-i);
    assert.equal(broth.visible,i<2);
    if(i<2){
      frame(t(.99999));const from=world(cup);
      frame(t(1));assert(from.distanceTo(world(cup))<.003,'next scoop starts at same position');
    }
  }
  frame(1);assert(!broth.visible && !bite.visible && eye.visible);
  frame(0);assert(world(cup).distanceTo(rest)<1e-6 && broth.visible && visibleVeg()===3);
  assert.equal(patch.scale.y,1);
}

// Capture SVG attributes without depending on a browser implementation.
const elements=new Map();
function part(name){
  if(!elements.has(name))elements.set(name,{style:{},setAttribute(k,v){this[k]=v}});
  return elements.get(name);
}
const draw=makeFlatBite({querySelector:part,querySelectorAll:s=>[part(s+'1'),part(s+'2')]});
for(let i=0;i<3;i++){
  draw((i+.51)/3,false);assert.equal(part('[data-bite]').transform,'scale(1)');
  draw((i+.75)/3,false);assert.equal(part('[data-bite]').transform,'scale(0)');
  assert.equal(part('.awake1').style.display,'none');
  assert(part('.cheek1').ry>8);
  draw((i+.98)/3,false);
  assert.equal(part('[data-broth]').transform.endsWith('scale(0)'),i===2);
}
draw(0,true);assert.equal(part('[data-broth]').transform,'translate(0 8) scale(0)');
draw(0,false);assert.equal(part('[data-broth]').transform,'translate(0 0) scale(1)');
console.log('PASS: three scoops, grip, lip contact, decreasing soup, chewing, stable meshes, SVG and replay');
