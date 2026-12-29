// Exercise the letter board without a browser or sound device.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {drinkMs,gulpTimes} from '../../test/kitchen/drink.js';
import {cupIcon,makeDrops,makeFlatCup,mixDrops,showWord} from '../../test/kitchen/sip.js';

for(const value of [0,.25,.5,.75,.999]){
  const order=mixDrops('',()=>value);
  assert.equal([...order].sort().join(''),'ipst');
  assert.notEqual(mixDrops(order,()=>value),order);
}
const pointer={style:{},hidden:true};
function item(letter){
  const classes=new Set();
  return {dataset:{letter},textContent:'',disabled:false,
    classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},
    append(p){p.parent=this}};
}
const slots={
  set innerHTML(text){this.children=Array.from(text.matchAll(/<span>/g),()=>item())}
};
const root={
  children:[],
  set innerHTML(text){this.children=Array.from(text.matchAll(/data-letter="(.)"/g),m=>item(m[1]))},
  contains(el){return this.children.includes(el===pointer?el.parent:el)},
  querySelector(selector){
    return this.children.find(el=>selector==='.hint'?el.classList.contains('hint'):selector==='[data-letter="'+el.dataset.letter+'"]');
  }
};
const board=makeDrops(slots,root,pointer);
const get=c=>root.children.find(el=>el.dataset.letter===c);
const spelling=()=>slots.children.map(el=>el.textContent).join('');
board.open();
board.update(3799);assert.ok(pointer.hidden);
board.update(1);assert.equal(pointer.parent,get('s'));
const old=get('s');
assert.equal(board.choose(old).count,1);
assert.ok(pointer.hidden);
assert.equal(board.choose(old),undefined);
assert.equal(board.choose(get('t')).correct,false);
assert.equal(spelling(),'s');
board.update(600);assert.equal(pointer.parent,get('i'));
assert.equal(board.choose(get('i')).count,2);
assert.ok(board.choose(get('p')).last);
assert.equal(spelling(),'sip');
assert.ok(root.children.every(el=>el.disabled));
assert.equal(board.choose(get('t')),undefined);
root.hidden=true;
board.open();assert.ok(!root.hidden);
assert.equal(board.choose(old),undefined);
assert.equal(spelling(),'');
const label={replaceChildren(){this.innerHTML=''}};
showWord(label,'stir',true);
assert.equal(label.className,'drift');
assert.equal(label.innerHTML,'<b>s</b><span>tir</span>');
showWord(label,'');assert.ok(label.hidden&&!label.innerHTML);

// Exercise the SVG fallback with the real frog art and the same clock as WebGL.
const art=readFileSync(new URL('../../test/cook-art.js',import.meta.url),'utf8');
globalThis.CookArt=runInNewContext(art+'\nCookArt');
assert.match(cupIcon(),/#ff7454/,'keep the heart on the menu cup');
assert.doesNotMatch(cupIcon(true),/#ff7454/,'clear drinking cup');
const chef={style:{}},water={style:{}},surface={setAttribute(k,v){this[k]=v}};
const glass={
  style:{setProperty(k,v){this[k]=v}},
  querySelector:key=>({'.level':surface,'.water':water})[key]
};
const flat={querySelector:key=>({'.glass':glass,'.chef':chef})[key]};
const draw=makeFlatCup(flat);
function progress(ms,filled=3){
  draw(ms/drinkMs,filled);
  for(const value of [glass.style.transform,chef.style.transform,surface.transform])
    assert.doesNotMatch(value,/NaN|undefined|Infinity/);
  return glass.style['--level']*3;
}
for(const level of [0,.5,1,2,3])assert.equal(progress(0,level),level);
for(const [i,at] of gulpTimes.entries()){
  assert.equal(progress(at-200),3-i);
  assert.ok(Math.abs(progress(at+200)-(2.5-i))<1e-6);
  assert.match(chef.innerHTML,/M31 41q/,'smiling eyes while sipping');
  assert.match(glass.style.transform,/rotate\(-[1-9]/,'tilted while swallowing');
  assert.equal(progress(at+480),2-i);
  assert.equal(progress(at+800),2-i,'stable level between sips');
  assert.match(glass.style.transform,/rotate\(0deg\)/,'upright between sips');
  if(i<2)assert.equal(chef.innerHTML,CookArt.frog(false),'eyes reopen');
}
assert.equal(progress(drinkMs),0);
assert.equal(water.style.opacity,0);
assert.equal(progress(0,0),0);
assert.equal(chef.innerHTML,CookArt.frog(false));
assert.equal(progress(0,3),3);
console.log('PASS: steam, shuffled drops, hints, wrong taps, completion, three SVG sips and replay');
