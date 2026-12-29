// Run with node docs/kitchen/check-cup.mjs. No browser or audio required.
import assert from 'node:assert/strict';
import {Scene,Group,Vector3} from '../../test/kitchen/three.module.min.js';
import {createChef} from '../../test/kitchen/chef.js';
import {makeCup} from '../../test/kitchen/cup.js';
import {drinkAt,drinkMs,gulpTimes,hicAt} from '../../test/kitchen/drink.js';

const scene=new Scene(),table=new Group(),chef=createChef();
scene.add(table,chef.group);
const cup=makeCup(scene,chef,table),water=cup.group.getObjectByName('Water');
// Leave the middle of the near wall clear as the water rises and falls.
const glass=cup.group.getObjectByName('Sky glass');
assert.ok(glass.children.length);
glass.traverse(o=>{
  if(!o.isMesh)return;
  const v=o.geometry.attributes.position;
  for(let i=0;i<v.count;i++){
    const front=Math.abs(v.getX(i))<.64 && v.getY(i)>.55 && v.getY(i)<1.9 && v.getZ(i)>.95;
    assert.ok(!front,'Keep the front of the water glass free of decorations');
  }
});
const hands=chef.group.children.filter(o=>o.name==='Three little fingers');
const eye=chef.group.getObjectByName('Laughing eye'),cheek=chef.group.getObjectByName('Peach cheek');
assert.equal(gulpTimes.length,3);
assert.ok(hicAt>gulpTimes.at(-1)+400 && hicAt<drinkMs);
const nodes=new Set(),geometry=new Set();
scene.traverse(o=>{nodes.add(o);if(o.isMesh)geometry.add(o.geometry)});
const world=o=>o.getWorldPosition(new Vector3());
function level(){
  if(!water.visible)return 0;
  let high=0;
  for(const o of water.children){
    const v=o.geometry.attributes.position;
    for(let i=0;i<v.count;i++)high=Math.max(high,v.getY(i));
  }
  return high;
}
for(const aspect of [1.3,1.71])for(const reduced of [false,true]){
  table.rotation.x=.54;
  table.scale.setScalar(Math.min(1.04,aspect*.74));
  table.position.set(0,-aspect*3.1,1);
  function frame(p,filled){
    const time=reduced?0:drinkMs*p/1000;
    chef.place(aspect,p,reduced);
    chef.update(time,p===0?'idle':p===1?'yum':'drink',p);
    cup.pose(p,filled,time,reduced);
    scene.updateMatrixWorld(true);
    let count=0;
    scene.traverse(o=>{
      assert(nodes.has(o)&&o.matrixWorld.elements.every(Number.isFinite),o.name);
      if(o.isMesh)assert(geometry.has(o.geometry));
      count++;
    });
    assert.equal(count,nodes.size);
    for(const o of water.children)assert(o.geometry.attributes.position.array.every(Number.isFinite));
  }
  frame(0,0);
  const rest=world(cup.group);
  assert.equal(level(),0);
  let previous=0;
  for(const filled of [.5,1,1.5,2,2.5,3]){
    frame(0,filled);
    assert(level()>previous,'water rises with each letter');
    previous=level();
  }
  let consumed=0;
  for(let i=0;i<=360;i++){
    const p=i/360;
    frame(p,3);
    const {swallowed}=drinkAt(p);
    assert.ok(swallowed>=consumed && swallowed<=3,'the cup never refills on its way down');
    consumed=swallowed;
    const edge=cup.group.localToWorld(new Vector3(0,2.34,-1.177));
    assert(edge.z>chef.group.position.z+.865*chef.group.scale.x,'cup clear of table mask');
    if(p>=.07&&p<=.9){
      const left=cup.group.worldToLocal(world(hands[0])),right=cup.group.worldToLocal(world(hands[1]));
      assert(left.distanceTo(new Vector3(-1.05,1.03,.72))<.15,'left hand on glass');
      assert(right.distanceTo(new Vector3(2.02,1.38,.11))<.15,'right hand on handle');
    }
    if(gulpTimes.some(t=>p*drinkMs>=t-200&&p*drinkMs<=t+400))
      assert(world(chef.lips).distanceTo(edge)<.11,'rim at mouth during each sip');
    if(p*drinkMs<gulpTimes.at(-1)+320)assert(water.visible);
    if(p*drinkMs>gulpTimes.at(-1)+400)assert(!water.visible);
  }
  assert(rest.distanceTo(world(cup.group))<1e-5,'cup back on table');
  let tilt=0;
  const full=previous;
  for(const [i,at] of gulpTimes.entries()){
    frame((at+110)/drinkMs,3);
    assert(eye.visible && cheek.scale.x>1.2,'happy eyes and full cheeks');
    assert(cup.group.rotation.x<tilt,'tilt further as less water remains');
    tilt=cup.group.rotation.x;
    frame((at+800)/drinkMs,3);
    const height=level();
    assert.equal(water.visible,i<2);
    assert.ok(Math.abs(height-full*(2-i)/3)<.05,'one portion per drink');
    if(i<2)assert.ok(!eye.visible && cup.group.rotation.x>0,'open eyes between sips');
    assert.equal(cheek.scale.x,1);
  }
  frame(0,0);assert.equal(level(),0);
  frame(0,1);assert(level()>0,'can refill on replay');
}
console.log('Cup checks passed: fill, grip, three sips, cheeks, rests, return, replay and mesh reuse.');
