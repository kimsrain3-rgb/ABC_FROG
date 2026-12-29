// Offline geometry and package checks. No browser, network, SDK or audio calls.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {Scene,Group,Vector3} from '../../test/kitchen/three.module.min.js';
import {makeBite} from '../../test/kitchen/bite.js';
import {createChef} from '../../test/kitchen/chef.js';
import {vegetable} from '../../test/kitchen/vegetables.js';
import {makeSoup} from '../../test/kitchen/soup.js';
import {recordings,clipUrl} from '../../test/kitchen/recordings.js';
const root=new URL('../../test/',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const manifest=JSON.parse(read('manifest.json'));
for(const base of ['https://abcfrog.kr/test/','https://kimsrain3-rgb.github.io/ABC_FROG/test/']){
 for(const key of ['start_url','scope'])assert.equal(new URL(manifest[key],base+'manifest.json').href,base);
}
for(const icon of manifest.icons)assert.ok(existsSync(new URL(icon.src,root)));
assert.match(read('index.html'),/location\.replace\('kitchen\.html\?b=/);
// The normal phone launch starts with a tomato, with two optional shortcuts.
const kitchen=read('kitchen.html');
assert.match(kitchen,/<main id="book"[^>]*data-preview="kitchen"/);
assert.match(kitchen,/id="quickStir"/);
assert.match(kitchen,/id="sipPreview"[^>]*aria-label="Play Sip"/);
assert.match(kitchen,/import\('\.\/kitchen\/game\.js\?b='\+Date\.now\(\)\)/);
for(const file of ['kitchen.html','cook.html','cook.js','cook.css','cook-voice.js','cook-art.js']){
 assert.ok(read(file).length>100);
}
const folder=new URL('kitchen/',root);
let bytes=0;
for(const filename of readdirSync(folder,{recursive:true})){
 const relative=filename.replaceAll('\\','/');
 if(!statSync(new URL(relative,folder)).isFile())continue;
 const file=new URL(relative,folder);
 bytes+=statSync(file).size;
 if(filename.endsWith('.js'))assert.ok(readFileSync(file,'utf8').length>0,fileURLToPath(file));
}
assert.ok(bytes<1500000);
assert.equal(recordings.size,27);
assert.equal(new Set(recordings.values()).size,27);
const names=readdirSync(new URL('voice/',folder));
assert.equal(names.length,recordings.size);
for(const [line,id] of recordings){
 assert.ok(names.includes(id+'.mp3'));
 const mp3=readFileSync(new URL(clipUrl(line),root));
 assert.ok(mp3.length>3000 && mp3[0]===0xff && (mp3[1]&0xe0)===0xe0,line);
}
assert.ok(read('kitchen.html').includes('href="'+clipUrl('Wash the tomato!')+'"'));
assert.ok(read('kitchen.html').includes('AI-generated voice'));
const voiceVersion=new URL(clipUrl('Wash the tomato!'),root).search;
assert.ok(voiceVersion.startsWith('?v=') && voiceVersion.length>3);
assert.ok(read('kitchen/game.js').includes('./audio.js'+voiceVersion));
assert.ok(read('kitchen/audio.js').includes('./recordings.js'+voiceVersion));
// Keep the long loop shared with the main game, outside the startup preload.
const bgm=read('../script.js').match(/\bbgm:\s*'([^']+)'/)?.[1];
assert.ok(bgm && read('kitchen/audio.js').includes("'../"+bgm+"'"));
assert.ok(statSync(new URL('../'+bgm,root)).size>0);
assert.doesNotMatch(read('kitchen.html'),/bgm\.mp3/);
for(const base of ['https://abcfrog.kr/','https://kimsrain3-rgb.github.io/ABC_FROG/']){
 assert.equal(new URL('../'+bgm,base+'test/kitchen.html').href,new URL(bgm,base).href);
}
assert.equal((read('kitchen.html').match(/href="kitchen\/voice\//g)||[]).length,1);
for(const line of recordings.keys())assert.equal(new URL(clipUrl(line),root).search,voiceVersion);
const stageVersion=read('kitchen/game.js').match(/'\.\/stage\.js(\?v=[^']+)'/)?.[1];
const sharedVersion=kitchen.match(/href="kitchen\/book\.css(\?v=[^"]+)"/)?.[1];
assert.ok(stageVersion && sharedVersion);
for(const module of ['game','chef','cup','sip'])assert.ok(read('kitchen/'+module+'.js').includes('./drink.js'+stageVersion));
for(const module of ['cup','chef'])assert.ok(read('kitchen/stage.js').includes('./'+module+'.js'+stageVersion));
assert.ok(read('kitchen/game.js').includes('./sip.js'+stageVersion));
assert.ok(read('kitchen/game.js').includes('./audio.js'+voiceVersion+'&gulp=1'));
for(const module of ['guide','meal','words','flat-prep','flat-bite'])assert.ok(read('kitchen/game.js').includes('./'+module+'.js'+sharedVersion));
for(const module of ['bite','soup','prep','vegetables'])assert.ok(read('kitchen/stage.js').includes('./'+module+'.js'+sharedVersion));
for(const module of ['cup','bite'])assert.ok(read('kitchen/'+module+'.js').includes('./soup.js'+sharedVersion));
const carrot=vegetable('carrot'),onion=vegetable('onion'),tomato=vegetable('tomato');
for(const part of ['tip','middle','base'])assert.ok(carrot.getObjectByName(part));
assert.ok(onion.getObjectByName('skin'));
const chef=createChef(),pot=makeSoup(),bowl=makeSoup(true);
assert.ok(pot.ladle&&!bowl.ladle);
const scene=new Scene(),table=new Group();
scene.add(chef.group,table);table.add(bowl.group);
const {cup,pose}=makeBite(scene,chef,bowl);
let meshes=0,triangles=0;
for(const rootObject of [chef.group,carrot,onion,tomato,pot.group,bowl.group,cup]){
 let shaded=false;
 rootObject.traverse(o=>{
   if(!o.isMesh)return;
   meshes++;
   const geometry=o.geometry;
   const vertices=geometry.attributes.position;
   assert.ok(vertices.count>0 && vertices.array.every(Number.isFinite));
   if(geometry.index)assert.ok(geometry.index.array.every(i=>i<vertices.count));
   triangles+=(geometry.index?.count??vertices.count)/3;
   if(o.material.isMeshToonMaterial)shaded=true;
 });
 assert.ok(shaded,rootObject.name);
}
for(const mode of ['idle','eat','happy','yum'])for(let i=0;i<=20;i++){
 chef.update(i/10,mode,i/20,.7);
 pot.update(i/10,true,i/20);
 bowl.update(i/10,false,0,mode==='yum'?1:0);
 for(const {group} of [chef,pot,bowl]){
  group.updateMatrixWorld(true);
  group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name));
 }
}

// The spoon travels between the rotated table and the moving chef. Test the
// short and tall phone canvas proportions, with and without camera motion.
const food=cup.getObjectByName('A spoonful'),grip=cup.getObjectByName('Spoon grip');
const hand=chef.group.children.find(o=>o.name==='Three little fingers' && o.position.x>0);
const broth=bowl.group.getObjectByName('Golden broth'),greens=bowl.group.getObjectByName('Garden vegetables');
const world=o=>o.getWorldPosition(new Vector3());
const nodes=new Set();
scene.traverse(o=>nodes.add(o));
for(const aspect of [1.35,1.71])for(const reduced of [false,true]){
 const size=Math.min(1.04,aspect*.705);
 table.scale.setScalar(Math.min(1.04,aspect*.74));
 table.position.set(0,-aspect*3.1,1);table.rotation.x=.54;
 function frame(p){
  const eating=p>0 && p<1;
  assert.equal(chef.place(aspect,p,reduced),size);
  chef.update(p,eating?'eat':p===1?'yum':'idle',p,.6);
  bowl.group.position.set(0,-.21,0);
  cup.visible=false;pose(p,p,size,reduced);
  scene.updateMatrixWorld(true);
  const apronMaskZ=chef.group.position.z+.865*chef.group.scale.x;
  const back=bowl.group.localToWorld(new Vector3(0,1.78,-2.49));
  assert.ok(back.z>apronMaskZ,'table mask must not cut into the back of the bowl');
  for(const arm of chef.group.children.filter(o=>o.visible&&o.name==='Reaching arm')){
    assert.ok(arm.localToWorld(new Vector3(0,-.5,0)).z>apronMaskZ,'arm above table');
  }
  let seen=0;
  scene.traverse(o=>{
   assert.ok(nodes.has(o) && o.matrixWorld.elements.every(Number.isFinite),o.name);
   seen++;
  });
  assert.equal(seen,nodes.size);
  assert.ok(cup.visible);
  if(p>=.14&&p<=.92)assert.ok(world(hand).distanceTo(world(grip))<1e-5,'hand must hold the handle');
  return world(cup).distanceTo(world(chef.lips));
 }
 frame(0);assert.ok(broth.visible && greens.visible && !food.visible);
 const rest=world(cup);
 frame(.26/3);
 const dip=bowl.group.worldToLocal(world(cup));
 assert.ok(Math.hypot(dip.x,dip.z)<1 && dip.y<1.75 && !food.visible,'dip into soup');
 const loaded=frame(.34/3);assert.ok(food.visible);
 const raised=frame(.48/3);assert.ok(food.visible && raised<loaded);
 const sip=frame(.60/3);assert.ok(food.visible && sip<raised && sip<.75*size);
 frame(.69/3);assert.ok(!food.visible);
 for(let i=0;i<=100;i++)frame(i/100);
 frame(1);assert.ok(!broth.visible && !greens.visible && !food.visible);
 frame(0);assert.ok(broth.visible && greens.visible && !food.visible && world(cup).distanceTo(rest)<1e-5);
}
console.log('Kitchen offline checks passed',{bytes,meshes,triangles});
