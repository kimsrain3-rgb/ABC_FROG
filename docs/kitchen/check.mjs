// Offline geometry and package checks. No browser, network, SDK or audio calls.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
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
const carrot=vegetable('carrot'),onion=vegetable('onion'),tomato=vegetable('tomato');
for(const part of ['tip','middle','base'])assert.ok(carrot.getObjectByName(part));
assert.ok(onion.getObjectByName('skin'));
const chef=createChef(),pot=makeSoup(),bowl=makeSoup(true);
assert.ok(pot.ladle&&!bowl.ladle);
let meshes=0,triangles=0;
for(const rootObject of [chef.group,carrot,onion,tomato,pot.group,bowl.group]){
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
 bowl.update(i/10,false,0);bowl.empty(mode==='yum');
 for(const {group} of [chef,pot,bowl]){
  group.updateMatrixWorld(true);
  group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name));
 }
}
console.log('Kitchen offline checks passed',{bytes,meshes,triangles});
