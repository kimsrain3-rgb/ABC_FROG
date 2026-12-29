// CPU-only geometry checks for the washing and peeling scenes.
import assert from 'node:assert/strict';
import {Group,Box3,Raycaster,Vector3} from '../../test/kitchen/three.module.min.js';
import {vegetable} from '../../test/kitchen/vegetables.js';
import {makePeel,makeWash} from '../../test/kitchen/prep.js';

function group(parent,x=0,y=0,z=0){
 const node=new Group();
 parent.add(node);node.position.set(x,y,z);return node;
}
const tomato=vegetable('tomato'),onion=vegetable('onion');
const sink=new Group(),handle=group(sink),tool=new Group();
const wash=makeWash(tomato,sink,handle,(o,c,x,y,z)=>group(o,x,y,z),group);
const peel=makePeel(onion,tool,(o,x,z,a,b,y)=>group(o,x,y,z));
onion.position.set(0,.56,.35);onion.scale.setScalar(1.24);
const leaves=[1,2,3].map(i=>onion.getObjectByName('Onion peel '+i));
const counts=[onion,tomato,sink].map(o=>o.children.length);
const marks=tomato.children.filter(o=>o.children.length===3);
assert.equal(marks.length,3);
for(const [p,n] of [[0,3],[.23,2],[.55,1],[.81,0],[1,0],[0,3]]){
 wash(p,0,0,0,false);
 assert.equal(marks.filter(o=>o.visible).length,n);
}
const center=onion.getObjectByName('core').children[0];
const view=new Raycaster(new Vector3(),new Vector3(0,-Math.sin(.73),-Math.cos(.73)));
const box=new Box3(),bladeHeights=[];
for(let i=0;i<=200;i++){
 const p=i/200;
 wash(p,0,0,i/10,i%2===0);peel(p,0);
 bladeHeights.push(tool.position.y);
 for(const root of [onion,tomato,sink,tool]){
   root.updateMatrixWorld(true);
   root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
 }
 view.ray.origin.copy(tool.position).addScaledVector(view.ray.direction,-10);
 const hit=view.intersectObject(center,false)[0];
 if(hit)assert.ok(hit.distance>10.10,'blade hidden behind onion '+p);
 leaves.forEach((leaf,k)=>{
   const {position,normal}=leaf.geometry.attributes;
   assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
   box.setFromObject(leaf,true);
   if(p<.08+k*.28)assert.ok(box.max.y>3.3,'unpeeled petal');
   if(p>.345+k*.28){
     assert.ok(box.min.y>=.49&&box.min.y<.54,'peel on chopping board');
     assert.ok(box.max.x<-1.3||box.min.x>1.3,'peel clear of onion');
     assert.ok(box.min.x>-3.75&&box.max.x<3.75&&box.min.z>-2.16&&box.max.z<2.16);
   }
 });
}
for(const start of [16,72,128])assert.ok(bladeHeights[start]-bladeHeights[start+34]>2.2);
peel(0,0);wash(0,0,0,0,false);
for(const leaf of leaves)assert.ok(box.setFromObject(leaf,true).max.y>3.3);
assert.deepEqual([onion,tomato,sink].map(o=>o.children.length),counts);
console.log('PASS: wash, 3 peel strokes, blade visibility, peel landing, reset and geometry reuse');
